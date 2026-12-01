import { categories as categoriesData, menuItems as itemsData } from '@/lib/mockData';
import { fetchPublicPromotions } from '@/api/operations';

const LIVE_STRAPI_URL = 'https://restaurant-menu-cms-s0ac.onrender.com';
const LIVE_RESTAURANT_ID = '47da0aad-679c-48b4-91e7-ef38d92c8ad0';

function isLocalUrl(value) {
  try {
    return ['localhost', '127.0.0.1', '[::1]'].includes(new URL(value).hostname);
  } catch {
    return false;
  }
}

const configuredMenuApiUrl = import.meta.env.VITE_MENU_API_URL?.trim();
const menuApiUrl = import.meta.env.PROD && (
  !configuredMenuApiUrl || isLocalUrl(configuredMenuApiUrl)
) ? '' : configuredMenuApiUrl;
const configuredStrapiUrl = import.meta.env.VITE_STRAPI_URL?.trim().replace(/\/+$/, '');
const strapiUrl = import.meta.env.PROD && (
  !configuredStrapiUrl || isLocalUrl(configuredStrapiUrl)
) ? LIVE_STRAPI_URL : configuredStrapiUrl;
const restaurantId = import.meta.env.VITE_MENU_RESTAURANT_ID?.trim() || (
  import.meta.env.PROD ? LIVE_RESTAURANT_ID : ''
);

function getStrapiConfig() {
  if (!strapiUrl && !restaurantId) return null;
  if (!strapiUrl || !restaurantId) {
    throw new Error('Set both VITE_STRAPI_URL and VITE_MENU_RESTAURANT_ID to load the live CMS menu.');
  }
  return { baseUrl: strapiUrl, restaurantId };
}

async function requestJson(url, signal) {
  let response;
  try {
    response = await fetch(url, { signal, headers: { Accept: 'application/json' } });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('Could not connect to the menu service. Check the API URL, CORS settings, and that the API is running.');
  }

  if (!response.ok) {
    let detail = '';
    try {
      const body = await response.json();
      detail = typeof body.detail === 'string'
        ? body.detail
        : typeof body.error?.message === 'string' ? body.error.message : '';
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
    }
    throw new Error(detail || `Menu backend returned HTTP ${response.status}.`);
  }

  return response.json();
}

function getStrapiEntity(entity) {
  if (!entity || typeof entity !== 'object') return {};
  const attributes = entity.attributes;
  return attributes && typeof attributes === 'object'
    ? { ...attributes, id: entity.id, documentId: entity.documentId }
    : entity;
}

function getRelationEntries(value) {
  if (value && typeof value === 'object' && 'data' in value) {
    value = value.data;
  }
  if (value == null) return [];
  return (Array.isArray(value) ? value : [value])
    .filter((entry) => entry && typeof entry === 'object')
    .map(getStrapiEntity);
}

function mapCategory(entity) {
  const category = getStrapiEntity(entity);
  const id = String(category.documentId || category.id || '');
  return {
    id,
    documentId: String(category.documentId || category.id || ''),
    name: String(category.name || ''),
    icon_emoji: category.icon_emoji || null,
    sort_order: Number.isFinite(category.sort_order) ? category.sort_order : null,
    restaurant_id: String(category.restaurant_id || ''),
  };
}

function mapImage(value, baseUrl, size = 'medium') {
  const [image] = getRelationEntries(value);
  if (!image) return null;

  const formats = image.formats && typeof image.formats === 'object' ? image.formats : {};
  const imageUrl = [formats[size]?.url, formats.medium?.url, formats.small?.url, image.url]
    .find((candidate) => typeof candidate === 'string' && candidate.trim());
  if (!imageUrl) return null;

  return {
    url: new URL(imageUrl, `${baseUrl}/`).toString(),
    label: 'Main View',
    alternative_text: image.alternativeText || null,
  };
}

function mapImages(value, baseUrl, size = 'medium') {
  return getRelationEntries(value)
    .map((entry, index) => {
      const image = mapImage(entry, baseUrl, size);
      return image ? { ...image, label: index === 0 ? 'Main View' : `View ${index + 1}` } : null;
    })
    .filter(Boolean)
    .slice(0, 3);
}

function mapCategoryReference(value) {
  const [category] = getRelationEntries(value);
  return category ? mapCategory(category) : null;
}

function mapMenuItem(entity, baseUrl) {
  const item = getStrapiEntity(entity);
  const documentId = String(item.documentId || item.id || '');
  const image = mapImage(item.image, baseUrl, 'large');
  const gallery = mapImages(item.gallery, baseUrl, 'large');
  const images = gallery.length > 0 ? gallery : image ? [image] : [];
  const inclusions = getRelationEntries(item.inclusions)
    .filter((inclusion) => typeof inclusion.label === 'string' && inclusion.label)
    .map((inclusion) => ({ label: inclusion.label }));
  const suggestedAddons = getRelationEntries(item.suggested_addons).map((addon) => {
    const addonDocumentId = String(addon.documentId || addon.id || '');
    return {
      id: addonDocumentId,
      documentId: addonDocumentId,
      name: String(addon.name || ''),
      price: Number.isFinite(Number(addon.price)) && addon.price !== null && addon.price !== ''
        ? Number(addon.price)
        : null,
      image: mapImage(addon.image, baseUrl),
    };
  });

  return {
    id: documentId,
    documentId,
    name: String(item.name || ''),
    description: String(item.description || ''),
    price: Number.isFinite(Number(item.price)) && item.price !== null && item.price !== ''
      ? Number(item.price)
      : null,
    is_available: item.is_available === true,
    status_badge: ['best_seller', 'chefs_choice'].includes(item.status_badge) ? item.status_badge : 'none',
    spice_level: ['mild', 'medium', 'hot'].includes(item.spice_level) ? item.spice_level : null,
    is_halal: item.is_halal === true,
    is_vegetarian: item.is_vegetarian === true,
    is_vegan: item.is_vegan === true,
    restaurant_id: String(item.restaurant_id || ''),
    category: mapCategoryReference(item.category),
    image: image || images[0] || null,
    images,
    inclusions,
    suggested_addons: suggestedAddons,
  };
}

async function fetchStrapiCollection(collection, config, signal, populate) {
  const records = [];
  let page = 1;
  let pageCount = 1;

  do {
    const url = new URL(`/api/${collection}`, `${config.baseUrl}/`);
    url.searchParams.set('filters[restaurant_id][$eq]', config.restaurantId);
    url.searchParams.set('pagination[page]', String(page));
    url.searchParams.set('pagination[pageSize]', '100');
    url.searchParams.set(
      'sort[0]',
      collection === 'categories' ? 'sort_order:asc' : 'name:asc'
    );
    populate.forEach((value) => {
      if (value === 'suggested_addons.image') {
        url.searchParams.set('populate[suggested_addons][populate][0]', 'image');
      } else {
        url.searchParams.set(`populate[${value}]`, 'true');
      }
    });

    const result = await requestJson(url.toString(), signal);
    if (!result || !Array.isArray(result.data)) {
      throw new Error(`The CMS returned an unexpected ${collection} response.`);
    }

    records.push(...result.data);
    const receivedPageCount = result.meta?.pagination?.pageCount;
    pageCount = Number.isInteger(receivedPageCount) && receivedPageCount > 0
      ? receivedPageCount
      : page;
    page += 1;
  } while (page <= pageCount);

  return records;
}

async function fetchStrapiMenu(config, signal) {
  const categories = await fetchStrapiCollection('categories', config, signal, []);
  let items;
  try {
    items = await fetchStrapiCollection(
      'menu-items',
      config,
      signal,
      ['category', 'image', 'gallery', 'inclusions', 'suggested_addons.image']
    );
  } catch (error) {
    if (!(error instanceof Error) || !error.message.includes('Invalid key gallery')) {
      throw error;
    }

    items = await fetchStrapiCollection(
      'menu-items',
      config,
      signal,
      ['category', 'image', 'inclusions', 'suggested_addons.image']
    );
  }

  return {
    categories: categories.map(mapCategory),
    items: items.map((item) => mapMenuItem(item, config.baseUrl)),
  };
}

function getRelatedApiUrl(endpoint) {
  const url = new URL(menuApiUrl, window.location.origin);
  const menuPath = url.pathname.replace(/\/+$/, '');
  if (!menuPath.endsWith('/menu')) {
    throw new Error('VITE_MENU_API_URL must point to the menu endpoint ending in /api/v1/menu.');
  }
  url.pathname = `${menuPath.slice(0, -'/menu'.length)}/${endpoint}`;
  url.search = '';
  url.hash = '';
  return url.toString();
}

export async function fetchMenuData({ signal } = {}) {
  if (menuApiUrl) {
    const result = await requestJson(menuApiUrl, signal);
    if (
      !result
      || typeof result !== 'object'
      || !Array.isArray(result.categories)
      || !Array.isArray(result.items)
    ) {
      throw new Error('Menu service returned data in an unexpected format.');
    }
    return result;
  }

  const config = getStrapiConfig();
  return config ? fetchStrapiMenu(config, signal) : { categories: categoriesData, items: itemsData };
}

// Compatibility functions preserve the existing component API.
export async function fetchCategories(options) {
  const result = await fetchMenuData(options);
  return result.categories;
}

export async function fetchMenuItems(options) {
  const result = await fetchMenuData(options);
  return result.items;
}

function selectShowcaseItems(items) {
  const availableItems = items.filter((item) => item.is_available);
  const photoItems = availableItems.filter(
    (item) => item.image || (Array.isArray(item.images) && item.images.length > 0)
  );
  const explicitlyFeatured = photoItems.filter(
    (item) => ['best_seller', 'chefs_choice'].includes(item.status_badge)
  );
  return (explicitlyFeatured.length > 0 ? explicitlyFeatured : photoItems).slice(0, 3);
}

export async function fetchMenuShowcase({ signal } = {}) {
  if (!menuApiUrl) {
    const items = getStrapiConfig()
      ? await fetchMenuItems({ signal })
      : itemsData;
    return selectShowcaseItems(items);
  }

  const items = await requestJson(getRelatedApiUrl('showcase'), signal);
  if (!Array.isArray(items)) {
    throw new Error('Menu service returned showcase data in an unexpected format.');
  }
  const showcaseItems = selectShowcaseItems(items);
  return showcaseItems.length > 0
    ? showcaseItems
    : selectShowcaseItems(await fetchMenuItems({ signal }));
}

export async function fetchHomepageShowcase({ signal } = {}) {
  if (!menuApiUrl) return [];
  const slides = await requestJson(getRelatedApiUrl('homepage-showcase'), signal);
  if (!Array.isArray(slides)) {
    throw new Error('Menu service returned homepage showcase data in an unexpected format.');
  }
  return slides;
}

export async function fetchPromotions({ signal } = {}) {
  const promotions = await fetchPublicPromotions({ signal });
  if (
    !Array.isArray(promotions)
    || promotions.some((promotion) => (
      !promotion
      || typeof promotion !== 'object'
      || typeof promotion.id !== 'string'
      || typeof promotion.title !== 'string'
      || (promotion.imageUrl !== null && promotion.imageUrl !== undefined
        && (typeof promotion.imageUrl !== 'string' || !promotion.imageUrl.trim()))
    ))
  ) {
    throw new Error('Menu service returned promotion data in an unexpected format.');
  }
  return promotions.map((promotion) => ({
    ...promotion,
    image: promotion.imageUrl
      ? { url: promotion.imageUrl, alternative_text: promotion.title }
      : null,
  }));
}

export async function fetchMenuItemByDocId(documentId) {
  const items = await fetchMenuItems();
  return items.find((item) => item.documentId === documentId || String(item.id) === documentId) || null;
}

export async function fetchBrandData() {
  return Promise.resolve(brandData);
}

// Also export as direct constants
export { categoriesData as categories, itemsData as menuItems };

export function getCmsImageUrl(imageData, size = 'medium') {
  if (!imageData) return 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&q=80';
  // Handle mock data: array of { url, label } objects
  if (Array.isArray(imageData)) {
    return imageData[0]?.url || 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&q=80';
  }
  // Handle CMS data: direct URL string or object with url property
  return imageData?.url || imageData || 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&q=80';
}

export function getDishImages(imageArray = []) {
  return imageArray || [];
}

// ============================================================================
// 🏢 BRAND & ABOUT PAGE DATA (Static Mock Data)
// ============================================================================

export const brandData = {
  about: {
    heroImage: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1200&q=80',
    title: 'Our Heritage',
    subtitle: 'Smashed fresh, stacked bold, and dripping with flavor',
    stats: [
      { value: '10+', label: 'Years of Excellence' },
      { value: '50k+', label: 'Happy Guests' },
      { value: '4.9', label: 'Google Rating' }
    ],
    story: [
      'Drip Burgers is built around a simple idea: make crave-worthy burgers with bold flavor, quality ingredients, and a little extra drip.',
      'From smashed patties and crispy chicken to loaded fries and shakes, we keep the menu focused on comfort-food favorites made fresh.'
    ],
    mission: 'To make bold, satisfying burgers and sides worth coming back for.',
    values: [
      { title: 'Freshness', desc: 'We prepare favorites fresh and made to order.', icon: 'Leaf' },
      { title: 'Community', desc: 'We support local artists, musicians, and cultural events.', icon: 'Users' },
      { title: 'Quality', desc: 'Every dish is crafted with the finest ingredients and care.', icon: 'Award' }
    ],
    team: [
      { name: 'Chef Marcus', role: 'Head Chef', image: 'https://images.unsplash.com/photo-1581299894007-aaa50297cf16?auto=format&fit=crop&w=400&q=80' },
      { name: 'Grace Wanjiku', role: 'Restaurant Manager', image: 'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?auto=format&fit=crop&w=400&q=80' },
      { name: 'David Ochieng', role: 'Head Bartender', image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80' }
    ],
    reviews: [
      { name: 'Sarah M.', rating: 5, text: 'Crispy edges, a soft bun, and the signature sauce made this an instant favorite.', date: '1 week ago' },
      { name: 'James K.', rating: 5, text: 'The loaded fries were generous and packed with flavor.', date: '2 weeks ago' },
      { name: 'Amina H.', rating: 4, text: 'Fresh, satisfying, and a great meal to share.', date: '3 weeks ago' }
    ]
  },
  posts: [
    {
      id: 1,
      image: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80',
      caption: 'Fresh off the griddle and stacked high. #DripBurgers #BurgerTime',
      likes: 247,
      comments: 18,
      time: '2 hours ago'
    },
    {
      id: 2,
      image: 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?auto=format&fit=crop&w=800&q=80',
      caption: 'Friday nights hit different with a burger, loaded fries, and a shake.',
      likes: 189,
      comments: 12,
      time: '1 day ago'
    },
    {
      id: 3,
      image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=800&q=80',
      caption: 'The crispy chicken stack, made fresh and ready for your next craving.',
      likes: 432,
      comments: 34,
      time: '3 days ago'
    }
  ],
  contact: {
    phone: '+254 750 000100',
    email: '',
    whatsapp: '254750000100',
    socials: {
      instagram: 'https://www.instagram.com/dripburgerske',
      facebook: 'https://www.facebook.com/profile.php?id=100088228102941',
      twitter: 'https://www.tiktok.com/@dripburgers'
    }
  },
  directions: {
    address: 'Mombasa Road near Big Square, Nairobi, Kenya',
    hours: [
      { days: 'Monday - Sunday', time: '10:00 AM - 9:45 PM' }
    ],
    parking: 'Contact the outlet to confirm current parking details.',
    mapLink: 'https://www.google.com/maps/search/?api=1&query=Mombasa+Road+near+Big+Square+Nairobi'
  }
};
