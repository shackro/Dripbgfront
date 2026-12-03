const LIVE_OPERATIONS_API_URL = 'https://dripengine-1ync.onrender.com/api/v1';
const configuredOperationsApiUrl = import.meta.env.VITE_OPERATIONS_API_URL?.trim().replace(/\/+$/, '');
const usesLocalOperationsApi = configuredOperationsApiUrl
  && /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(?::|\/|$)/i.test(configuredOperationsApiUrl);
const operationsApiUrl = import.meta.env.PROD && (
  !configuredOperationsApiUrl || usesLocalOperationsApi
) ? LIVE_OPERATIONS_API_URL : configuredOperationsApiUrl;
const STAFF_TOKEN_KEY = 'drip-operations-access-token';
const STAFF_USER_KEY = 'drip-operations-user';

function requireOperationsApi() {
  if (!operationsApiUrl) {
    throw new Error('Operations API is not configured. Set VITE_OPERATIONS_API_URL and restart the frontend.');
  }
  return operationsApiUrl;
}

function getToken() {
  return window.sessionStorage.getItem(STAFF_TOKEN_KEY);
}

function saveSession(accessToken, user) {
  window.sessionStorage.setItem(STAFF_TOKEN_KEY, accessToken);
  window.sessionStorage.setItem(STAFF_USER_KEY, JSON.stringify(user));
}

export function clearStaffSession() {
  window.sessionStorage.removeItem(STAFF_TOKEN_KEY);
  window.sessionStorage.removeItem(STAFF_USER_KEY);
}

export async function operationsRequest(path, { method = 'GET', body, signal, idempotencyKey } = {}) {
  const headers = { Accept: 'application/json' };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;

  let response;
  try {
    response = await fetch(`${requireOperationsApi()}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('Could not connect to the operations service. Start the backend and check its configured URL.');
  }

  if (response.status === 204) return null;
  const result = await response.json();
  if (!response.ok) {
    if (response.status === 401) clearStaffSession();
    const message = typeof result.detail === 'string'
      ? result.detail
      : typeof result.error === 'string' ? result.error : `Operations request failed (HTTP ${response.status}).`;
    throw new Error(message);
  }
  return result;
}

export async function loginStaff(identifier, password) {
  const session = await operationsRequest('/auth/login', {
    method: 'POST',
    body: { identifier, password },
  });
  saveSession(session.accessToken, session.user);
  return session.user;
}

export async function getCurrentStaff(options = {}) {
  return operationsRequest('/auth/me', options);
}

export async function fetchStaffOrders(options = {}) {
  const orders = await operationsRequest('/ops/orders', options);
  return orders.map(normalizeOrder);
}

export async function streamStaffOrderEvents({ signal, onReady, onOrderChange }) {
  const headers = { Accept: 'text/event-stream' };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${requireOperationsApi()}/ops/events`, { headers, signal });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('Could not connect to live order updates.');
  }

  if (!response.ok) {
    if (response.status === 401) clearStaffSession();
    let message = `Live order updates failed (HTTP ${response.status}).`;
    try {
      const result = await response.json();
      if (typeof result.error === 'string') message = result.error;
    } catch {
      // The service may return a non-JSON error body.
    }
    throw new Error(message);
  }
  if (!response.body) throw new Error('Live order updates are not supported by this browser.');

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  const dispatchEvent = (block) => {
    let eventName = 'message';
    const dataLines = [];
    for (const rawLine of block.split('\n')) {
      const line = rawLine.replace(/\r$/, '');
      if (!line || line.startsWith(':')) continue;
      const separator = line.indexOf(':');
      const field = separator < 0 ? line : line.slice(0, separator);
      const value = separator < 0 ? '' : line.slice(separator + 1).replace(/^ /, '');
      if (field === 'event') eventName = value;
      if (field === 'data') dataLines.push(value);
    }
    if (!dataLines.length) return;
    const data = dataLines.join('\n');
    if (eventName === 'ready') {
      onReady();
      return;
    }
    if (eventName !== 'order') return;

    const change = JSON.parse(data);
    if (
      typeof change.orderId !== 'string'
      || !['INSERT', 'UPDATE', 'DELETE'].includes(change.operation)
    ) {
      throw new Error('Received an invalid live order update.');
    }
    onOrderChange(change);
  };

  try {
    while (!signal.aborted) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const blocks = buffer.split(/\r?\n\r?\n/);
      buffer = blocks.pop() || '';
      blocks.forEach(dispatchEvent);
    }
    if (!signal.aborted) throw new Error('The live order connection ended unexpectedly.');
  } finally {
    try {
      await reader.cancel();
    } catch (error) {
      if (!signal.aborted) console.warn('Could not close the live order stream cleanly.', error);
    }
    reader.releaseLock();
  }
}

export async function createStaffOrder(order) {
  return normalizeOrder(await operationsRequest('/ops/orders', { method: 'POST', body: order }));
}

export async function createCustomerOrder(order, idempotencyKey) {
  const result = await operationsRequest('/orders/checkout', {
    method: 'POST',
    body: order,
    idempotencyKey,
  });
  return {
    ...normalizeOrder(result),
    trackingToken: result.trackingToken,
    paymentMessage: result.paymentMessage || '',
  };
}

async function tabRequest(path, { method = 'GET', body, trackingToken, idempotencyKey, signal } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (trackingToken) headers['X-Order-Tracking-Token'] = trackingToken;
  if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;

  let response;
  try {
    response = await fetch(`${requireOperationsApi()}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('Could not connect to the operations service. Start the backend and check its configured URL.');
  }

  const result = await response.json();
  if (!response.ok) {
    throw new Error(typeof result.error === 'string' ? result.error : `Tab request failed (HTTP ${response.status}).`);
  }
  return result;
}

export async function openDineInTab(order, idempotencyKey) {
  const result = await tabRequest('/tabs/open', {
    method: 'POST',
    body: order,
    idempotencyKey,
  });
  return { ...normalizeOrder(result), trackingToken: result.trackingToken };
}

export async function fetchDineInTab(orderId, trackingToken, { signal } = {}) {
  const result = await tabRequest(`/tabs/${encodeURIComponent(orderId)}`, { trackingToken, signal });
  return { ...normalizeOrder(result), trackingToken };
}

export async function appendToDineInTab(orderId, trackingToken, order, idempotencyKey) {
  await tabRequest(`/tabs/${encodeURIComponent(orderId)}/append`, {
    method: 'POST',
    body: order,
    trackingToken,
    idempotencyKey,
  });
  return fetchDineInTab(orderId, trackingToken);
}

export const settleDineInTab = (orderId, trackingToken, payment) => tabRequest(
  `/tabs/${encodeURIComponent(orderId)}/settle`,
  { method: 'POST', body: payment, trackingToken }
);

export const fetchPublicPromotions = (options = {}) => operationsRequest('/promotions', options);

export async function updateStaffOrderStatus(orderId, status, rider) {
  return normalizeOrder(await operationsRequest(`/ops/orders/${encodeURIComponent(orderId)}/status`, {
    method: 'PATCH',
    body: { status, ...rider },
  }));
}

export async function recordStaffPayment(orderId, method, receiptReference = '') {
  return normalizeOrder(await operationsRequest(`/ops/orders/${encodeURIComponent(orderId)}/payment`, {
    method: 'POST',
    body: { method, receiptReference },
  }));
}

export const fetchInventory = (options = {}) => operationsRequest('/ops/inventory', options);

export const updateInventory = (itemId, changes) => operationsRequest(
  `/ops/inventory/${encodeURIComponent(itemId)}`,
  { method: 'PATCH', body: changes }
);

export const fetchAdminCatalog = (options = {}) => operationsRequest('/ops/catalog', options);
export const createMenuCategory = (category) => operationsRequest('/ops/catalog/categories', {
  method: 'POST',
  body: category,
});
export const updateMenuCategory = (documentId, category) => operationsRequest(
  `/ops/catalog/categories/${encodeURIComponent(documentId)}`,
  { method: 'PATCH', body: category },
);
export const deleteMenuCategory = (documentId) => operationsRequest(
  `/ops/catalog/categories/${encodeURIComponent(documentId)}`,
  { method: 'DELETE' },
);
export const createMenuItem = (item) => operationsRequest('/ops/catalog/items', {
  method: 'POST',
  body: item,
});
export const updateMenuItem = (documentId, item) => operationsRequest(
  `/ops/catalog/items/${encodeURIComponent(documentId)}`,
  { method: 'PATCH', body: item },
);
export const deleteMenuItem = (documentId) => operationsRequest(
  `/ops/catalog/items/${encodeURIComponent(documentId)}`,
  { method: 'DELETE' },
);

export async function uploadMenuImage(file, alternativeText = '') {
  if (!file || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('Choose a JPEG, PNG, or WebP image.');
  }
  if (file.size < 1 || file.size > 8 * 1024 * 1024) {
    throw new Error('Image files must be no larger than 8 MiB.');
  }
  let response;
  try {
    response = await fetch(
      `${requireOperationsApi()}/ops/catalog/media?alt=${encodeURIComponent(alternativeText)}`,
      {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
          'Content-Type': file.type,
          'X-File-Name': encodeURIComponent(file.name),
        },
        body: file,
      }
    );
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('Could not upload the image to the restaurant database.');
  }
  let result;
  try {
    result = await response.json();
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    result = {};
  }
  if (!response.ok) {
    if (response.status === 401) clearStaffSession();
    throw new Error(typeof result.error === 'string' ? result.error : `Image upload failed (HTTP ${response.status}).`);
  }
  return result;
}

export const fetchAdminShowcase = (options = {}) => operationsRequest('/ops/content/showcase', options);

export const createAdminShowcase = (slide) => operationsRequest('/ops/content/showcase', {
  method: 'POST',
  body: slide,
});

export const updateAdminShowcase = (documentId, slide) => operationsRequest(
  `/ops/content/showcase/${encodeURIComponent(documentId)}`,
  { method: 'PATCH', body: slide }
);

export const deleteAdminShowcase = (documentId) => operationsRequest(
  `/ops/content/showcase/${encodeURIComponent(documentId)}`,
  { method: 'DELETE' }
);

export const fetchAdminPromotions = (options = {}) => operationsRequest('/ops/promotions', options);

export const saveAdminPromotion = (promotion, id) => operationsRequest(
  id ? `/ops/promotions/${encodeURIComponent(id)}` : '/ops/promotions',
  { method: id ? 'PATCH' : 'POST', body: promotion }
);

export const fetchPaymentLedger = (options = {}) => operationsRequest('/ops/payments', options);
export const fetchAdminDarajaSettings = (options = {}) => operationsRequest('/ops/payments/daraja', options);
export const saveAdminDarajaSettings = (settings) => operationsRequest('/ops/payments/daraja', {
  method: 'PUT',
  body: settings,
});
export const fetchPaymentOptions = (options = {}) => operationsRequest('/payments/options', options);
export const fetchStaffAccounts = (options = {}) => operationsRequest('/ops/staff', options);
export const createStaffAccount = (staff) => operationsRequest('/ops/staff', { method: 'POST', body: staff });
export const updateStaffAccess = (staffId, access) => operationsRequest(
  `/ops/staff/${encodeURIComponent(staffId)}/access`,
  { method: 'PATCH', body: access }
);
export const updateStaffAccount = (staffId, active) => operationsRequest(
  `/ops/staff/${encodeURIComponent(staffId)}/active`,
  { method: 'PATCH', body: { active } }
);

export async function fetchCustomerOrder(orderId, trackingToken, { signal } = {}) {
  let response;
  try {
    response = await fetch(
      `${requireOperationsApi()}/orders/${encodeURIComponent(orderId)}/track`,
      {
        signal,
        headers: {
          Accept: 'application/json',
          'X-Order-Tracking-Token': trackingToken,
        },
      }
    );
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('Could not refresh this order. Check your connection and try again.');
  }
  const result = await response.json();
  if (!response.ok) {
    throw new Error(typeof result.error === 'string' ? result.error : `Order tracking failed (HTTP ${response.status}).`);
  }
  return normalizeOrder({ ...result, trackingToken });
}

function normalizeOrder(order) {
  return {
    ...order,
    createdAt: typeof order.createdAt === 'number' ? order.createdAt : Date.parse(order.createdAt),
    servedAt: order.servedAt ? Date.parse(order.servedAt) : null,
    items: order.items.map((item) => ({
      ...item,
      quantity: item.qty,
      addons: (item.addons || []).map((addon) => ({
        ...addon,
        quantity: addon.quantity,
      })),
    })),
  };
}
