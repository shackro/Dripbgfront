import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft, Check, CheckCircle2, Clock3, MapPin, MessageCircle, Truck, Utensils,
} from 'lucide-react';
import { fetchCustomerOrder, fetchDineInTab, settleDineInTab } from '@/api/operations';
import { useOrderStore } from '@/store/useOrderStore';
import { useCurrency } from '@/context/CurrencyContext';

const STANDARD_STATUS_STEPS = [
  { id: 'pending', label: 'Order received' },
  { id: 'preparing', label: 'Preparing' },
  { id: 'ready', label: 'Ready' },
  { id: 'served', label: 'Served' },
];
const DELIVERY_STATUS_STEPS = [
  { id: 'pending', label: 'Order received' },
  { id: 'preparing', label: 'Preparing' },
  { id: 'ready', label: 'Packed' },
  { id: 'out_for_delivery', label: 'On the way' },
  { id: 'delivered', label: 'Delivered' },
];

export default function ReceiptPage() {
  const { orderId } = useParams();
  const order = useOrderStore((state) => state.orders.find((item) => item.id === orderId));
  const upsertRemoteOrder = useOrderStore((state) => state.upsertRemoteOrder);
  const { format } = useCurrency();
  const [trackingError, setTrackingError] = useState('');
  const [settlementMethod, setSettlementMethod] = useState('cash');
  const [settlementPhone, setSettlementPhone] = useState('');
  const [settlementReference, setSettlementReference] = useState('');
  const [settlementMessage, setSettlementMessage] = useState('');
  const [settlementError, setSettlementError] = useState('');
  const [settling, setSettling] = useState(false);

  useEffect(() => {
    if (
      !order?.trackingToken
      || (!order.tabStatus && ['served', 'delivered', 'cancelled'].includes(order.status))
      || order.tabStatus === 'settled'
    ) return undefined;
    const controller = new AbortController();
    const refresh = async () => {
      try {
        const latest = order.tabStatus
          ? await fetchDineInTab(order.id, order.trackingToken, { signal: controller.signal })
          : await fetchCustomerOrder(order.id, order.trackingToken, { signal: controller.signal });
        upsertRemoteOrder(latest);
        setTrackingError('');
      } catch (error) {
        if (error.name !== 'AbortError') setTrackingError(error.message);
      }
    };
    refresh();
    const pollId = window.setInterval(refresh, 10000);
    return () => {
      controller.abort();
      window.clearInterval(pollId);
    };
  }, [order?.id, order?.trackingToken, order?.status, order?.tabStatus, upsertRemoteOrder]);

  const requestTabSettlement = async (event) => {
    event.preventDefault();
    if (!order?.tabStatus || !order.trackingToken || settling) return;
    setSettling(true);
    setSettlementError('');
    setSettlementMessage('');
    try {
      const request = {
        paymentMethod: settlementMethod,
        ...(settlementMethod === 'stk_push' ? { customerPhone: settlementPhone.trim() } : {}),
        ...(settlementMethod === 'manual_mpesa' ? { paymentReference: settlementReference.trim().toUpperCase() } : {}),
      };
      const result = await settleDineInTab(order.id, order.trackingToken, request);
      setSettlementMessage(result.message || 'Settlement request received.');
      if (settlementMethod === 'manual_mpesa') setSettlementReference('');
      const latest = await fetchDineInTab(order.id, order.trackingToken);
      upsertRemoteOrder(latest);
    } catch (requestError) {
      setSettlementError(requestError.message);
    } finally {
      setSettling(false);
    }
  };

  if (!order) {
    return (
      <main className="min-h-screen bg-stone-50 px-4 pb-20 pt-28 text-center text-stone-900 dark:bg-neutral-950 dark:text-neutral-100">
        <h1 className="text-2xl font-black">Receipt not found</h1>
        <p className="mt-2 text-sm text-stone-500 dark:text-neutral-400">This order may be from a different browser session.</p>
        <Link to="/orders" className="mt-5 inline-flex items-center gap-2 font-bold text-amber-600 dark:text-amber-400">
          <ArrowLeft className="h-4 w-4" /> Go to order history
        </Link>
      </main>
    );
  }

  const statusSteps = order.fulfillment === 'delivery'
    ? DELIVERY_STATUS_STEPS
    : STANDARD_STATUS_STEPS;
  const currentStep = order.status === 'cancelled'
    ? -1
    : Math.max(0, statusSteps.findIndex((step) => step.id === order.status));
  const fulfillmentLabel = order.fulfillment === 'dine-in'
    ? `Dine in · Table ${order.tableId}`
    : order.fulfillment === 'delivery' ? 'Delivery' : 'Takeaway';
  const FulfillmentIcon = order.fulfillment === 'dine-in' ? Utensils : order.fulfillment === 'delivery' ? Truck : MapPin;
  const receiptMessage = [
    `Drip Burgers digital receipt`,
    `Order: ${order.id}`,
    `Customer: ${order.customerName}`,
    `Fulfillment: ${fulfillmentLabel}`,
    ...order.items.flatMap((item) => [
      `${item.qty} x ${item.name}${item.spiceLevel ? ` (${item.spiceLevel})` : ''}`,
      ...(item.addons || []).map((addon) => `  + ${addon.quantity} x ${addon.name}`),
      ...(item.specialInstructions ? [`  Note: ${item.specialInstructions}`] : []),
    ]),
    `Total: ${format(order.total)}`,
    `Payment: ${order.paymentStatus === 'paid' ? 'Paid' : 'To be confirmed by restaurant staff'}`,
  ].join('\n');
  const whatsappPhone = (order.customerPhone || '').replace(/\D/g, '');
  const whatsappUrl = `https://wa.me/${whatsappPhone}?text=${encodeURIComponent(receiptMessage)}`;

  return (
    <main className="min-h-screen bg-stone-50 px-4 pb-20 pt-28 text-stone-900 dark:bg-neutral-950 dark:text-neutral-100">
      <div className="mx-auto max-w-2xl">
        <Link to="/orders" className="inline-flex items-center gap-2 text-sm font-bold text-stone-600 hover:text-amber-600 dark:text-neutral-400 dark:hover:text-amber-400">
          <ArrowLeft className="h-4 w-4" /> Order history
        </Link>

        <section className="mt-5 overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-lg dark:border-neutral-800 dark:bg-neutral-900">
          <header className="bg-amber-500 px-5 py-6 text-neutral-950 sm:px-7">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.2em]">Drip Burgers</p>
                <h1 className="mt-2 text-2xl font-black">Digital receipt</h1>
                <p className="mt-1 font-mono text-sm font-bold">{order.id}</p>
              </div>
              <CheckCircle2 className="h-9 w-9 shrink-0" />
            </div>
          </header>

          <div className="space-y-6 p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-bold">{order.customerName}</p>
                <p className="mt-1 text-xs text-stone-500 dark:text-neutral-400">{new Date(order.createdAt).toLocaleString()}</p>
              </div>
              <div className="flex items-center gap-2 rounded-xl bg-stone-100 px-3 py-2 text-sm font-bold dark:bg-neutral-800">
                <FulfillmentIcon className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                {fulfillmentLabel}
              </div>
            </div>

            {order.fulfillment === 'delivery' && order.deliveryAddress && (
              <p className="rounded-xl bg-stone-100 p-3 text-sm dark:bg-neutral-800">
                <span className="font-bold">Delivery address:</span> {order.deliveryAddress}
              </p>
            )}
            {order.status === 'cancelled' && (
            <p role="status" className="rounded-xl border border-red-500/30 bg-red-500/5 p-3 text-sm text-red-700 dark:text-red-300">
              This order was cancelled. Contact the restaurant if you need help with payment.
            </p>
            )}

            <section id="order-tracker-section" aria-label="Order status">
              <h2 className="mb-4 text-sm font-black uppercase tracking-wide">Order progress</h2>
              <ol className={`grid gap-2 ${statusSteps.length === 5 ? 'grid-cols-5' : 'grid-cols-4'}`}>
                {statusSteps.map((step, index) => {
                  const complete = index <= currentStep;
                  return (
                    <li key={step.id} className={`border-t-2 pt-2 text-[9px] font-semibold sm:text-xs ${complete ? 'border-emerald-500 text-emerald-700 dark:text-emerald-400' : 'border-stone-200 text-stone-400 dark:border-neutral-700'}`}>
                      <span className={`mb-1 flex h-6 w-6 items-center justify-center rounded-full ${complete ? 'bg-emerald-500 text-white' : 'bg-stone-200 dark:bg-neutral-700'}`}>
                        {complete ? <Check className="h-3.5 w-3.5" /> : index + 1}
                      </span>
                      {step.label}
                    </li>
                  );
                })}
              </ol>
              {order.fulfillment === 'delivery' && order.riderName && (
                <p className="mt-4 rounded-xl bg-sky-500/10 p-3 text-sm text-sky-800 dark:text-sky-300">
                  Your rider is {order.riderName}{order.riderPhone ? ` · ${order.riderPhone}` : ''}.
                </p>
              )}
              {trackingError && (
                <p role="status" className="mt-3 text-xs text-amber-700 dark:text-amber-300">
                  Live updates paused: {trackingError}
                </p>
              )}
            </section>

            <section>
              <h2 className="mb-3 text-sm font-black uppercase tracking-wide">Items</h2>
              <ul className="space-y-3">
                {order.items.map((item, index) => (
                  <li key={`${item.name}-${index}`} className="flex justify-between gap-4 text-sm">
                    <span className="min-w-0">
                      <strong>{item.qty}×</strong> {item.name}{item.spiceLevel ? ` · ${item.spiceLevel}` : ''}
                      {item.addons?.length > 0 && <span className="mt-1 block text-xs text-stone-500 dark:text-neutral-400">Extras: {item.addons.map((addon) => `${addon.quantity}× ${addon.name}`).join(', ')}</span>}
                      {item.specialInstructions && <span className="mt-1 block text-xs italic text-stone-500 dark:text-neutral-400">Note: {item.specialInstructions}</span>}
                    </span>
                    <span className="shrink-0 font-semibold">{format(((item.price || 0) + (item.addons || []).reduce((sum, addon) => sum + addon.price * addon.quantity, 0)) * item.qty)}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex justify-between border-t border-stone-200 pt-4 text-lg font-black dark:border-neutral-700">
                <span>Total</span><span>{format(order.total)}</span>
              </div>
            </section>

            <section className="rounded-2xl border border-stone-200 p-4 dark:border-neutral-700">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-black">Payment</h2>
                  <p className="mt-1 text-xs text-stone-500 dark:text-neutral-400">
                    {order.paymentStatus === 'paid'
                      ? order.paymentMethod === 'stk_push'
                        ? 'Payment confirmed automatically by M-Pesa.'
                        : 'Payment confirmed by restaurant staff.'
                      : order.paymentStatus === 'verification_pending'
                        ? 'Your manual M-Pesa receipt is waiting for staff verification.'
                      : order.paymentStatus === 'verification_required'
                        ? 'M-Pesa needs additional verification. Contact the restaurant; payment is not confirmed yet.'
                        : order.paymentStatus === 'failed'
                          ? 'The M-Pesa prompt failed. Contact the restaurant to arrange payment.'
                          : order.paymentMethod === 'stk_push'
                            ? order.paymentMessage || 'Waiting for M-Pesa payment confirmation.'
                            : 'Payment is waiting for restaurant staff confirmation.'}
                  </p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${order.paymentStatus === 'paid' ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' : 'bg-amber-500/10 text-amber-700 dark:text-amber-400'}`}>
                  {order.paymentStatus === 'paid'
                    ? 'Paid'
                    : order.paymentStatus === 'verification_required' ? 'Needs review' : 'Unpaid'}
                </span>
              </div>
              {order.paymentMethod === 'manual_mpesa' && order.paymentReference && (
                <p className="mt-3 text-xs text-stone-500 dark:text-neutral-400">
                  Submitted receipt code: <span className="font-mono font-bold">{order.paymentReference}</span>
                </p>
              )}
              {order.paymentStatus === 'pending' && !order.paymentMethod && (
                <p className="mt-3 text-[11px] leading-relaxed text-stone-500 dark:text-neutral-400">
                  Online payment and automatic M-Pesa confirmation are not available. Do not send payment details through this receipt.
                </p>
              )}
            </section>

            {order.tabStatus && (
              <section className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="font-black">Dine-in tab</h2>
                    <p className="mt-1 text-xs text-stone-600 dark:text-neutral-300">
                      {order.tabStatus === 'settled'
                        ? 'This tab is settled.'
                        : order.tabStatus === 'payment_requested'
                          ? 'Settlement is awaiting staff verification or M-Pesa confirmation.'
                          : 'Add another round from the menu, or request settlement when finished.'}
                    </p>
                  </div>
                  <span className="rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold uppercase text-amber-800 dark:text-amber-300">
                    {order.tabStatus.replaceAll('_', ' ')}
                  </span>
                </div>
                {order.tabStatus === 'open' && (
                  <>
                    <Link
                      to={`/menu?table=${encodeURIComponent(order.tableId || '')}&tabOrderId=${encodeURIComponent(order.id)}`}
                      className="mt-4 inline-flex rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-black text-neutral-950 hover:bg-amber-400"
                    >
                      Add another round
                    </Link>
                    <form onSubmit={requestTabSettlement} className="mt-4 space-y-3 border-t border-amber-500/20 pt-4">
                      <label className="block text-xs font-bold">
                        Settle using
                        <select
                          value={settlementMethod}
                          onChange={(event) => setSettlementMethod(event.target.value)}
                          className="mt-1 block w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm dark:border-neutral-700 dark:bg-neutral-900"
                        >
                          <option value="cash">Cash (request staff confirmation)</option>
                          <option value="manual_mpesa">Manual M-Pesa</option>
                          <option value="stk_push">M-Pesa prompt</option>
                        </select>
                      </label>
                      {settlementMethod === 'stk_push' && (
                        <label className="block text-xs font-bold">
                          M-Pesa phone
                          <input
                            type="tel"
                            required
                            value={settlementPhone}
                            onChange={(event) => setSettlementPhone(event.target.value)}
                            className="mt-1 block w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm dark:border-neutral-700 dark:bg-neutral-900"
                            placeholder="+254 7XX XXX XXX"
                          />
                        </label>
                      )}
                      {settlementMethod === 'manual_mpesa' && (
                        <label className="block text-xs font-bold">
                          M-Pesa receipt code
                          <input
                            required
                            minLength={6}
                            maxLength={20}
                            value={settlementReference}
                            onChange={(event) => setSettlementReference(event.target.value.toUpperCase())}
                            className="mt-1 block w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 font-mono text-sm uppercase dark:border-neutral-700 dark:bg-neutral-900"
                          />
                        </label>
                      )}
                      {settlementError && <p role="alert" className="text-sm text-red-600">{settlementError}</p>}
                      {settlementMessage && <p role="status" className="text-sm text-emerald-700 dark:text-emerald-300">{settlementMessage}</p>}
                      <button
                        type="submit"
                        disabled={settling}
                        className="w-full rounded-xl bg-neutral-900 px-4 py-3 text-sm font-bold text-white disabled:opacity-50 dark:bg-white dark:text-neutral-950"
                      >
                        {settling ? 'Submitting…' : 'Request tab settlement'}
                      </button>
                    </form>
                  </>
                )}
              </section>
            )}

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-3.5 text-sm font-bold text-white transition hover:bg-green-500"
            >
              <MessageCircle className="h-5 w-5" /> Share receipt on WhatsApp
            </a>
            <p className="text-center text-[11px] text-stone-500 dark:text-neutral-400">
              WhatsApp opens a prefilled receipt; you must tap Send.
            </p>
          </div>
        </section>
        <p className="mt-4 text-center text-xs text-stone-500 dark:text-neutral-400">
          The restaurant order is saved on its operations service. This receipt view is available only in the browser session where it was placed.
        </p>
      </div>
    </main>
  );
}
