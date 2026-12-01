import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  Utensils, Sun, Cake, Coffee, X, MessageCircle, RefreshCw, ShoppingBag,
  ArrowRight, BookOpen, Star, CheckCircle2,
  MapPin, Truck, Store, ChefHat, PackageCheck,
  Share2, Quote, Camera, Send, Instagram, Twitter, ExternalLink, Pause, Play
} from 'lucide-react';
import { DeliveryArtwork, DineInArtwork, PickupArtwork } from '@/components/sections/OrderMethodArtwork';
import DripBrandLogo from '@/components/brand/DripBrandLogo';
import { fetchHomepageShowcase, fetchMenuItems, fetchMenuShowcase, getCmsImageUrl } from '@/api/cms';
import { useCurrency } from '@/context/CurrencyContext';
import { useCartStore } from '@/store/useCart';
import HeroSection from '@/components/sections/HeroSection';
import HeroBottomFeatures from '@/components/sections/HeroBottomFeatures';
import DripPromoAd from '@/components/sections/DripPromoAd';
import SplitFeatureShowcase from '@/components/sections/SplitFeatureShowcase';
import MenuBoard from '@/components/sections/MenuBoard';
import { HomePageSkeleton } from '@/components/layout/PageShellSkeleton';
import { usePageLoading } from '@/context/PageLoadingContext';
import { formatMenuPrice, hasConfirmedMenuPrice } from '@/lib/menuPrice';
import { getAvailableMenuShakes } from '@/lib/menuShakes';

function getHeroCombo(items) {
  return items.find((item) => (
    item.name.toLowerCase() === 'that deadly duo'
    && item.is_available
    && !item.is_demo
    && hasConfirmedMenuPrice(item)
  )) || null;
}

function getOrderGuideImageSource(item) {
  const imageCandidates = [
    ...(Array.isArray(item.images) ? item.images : []),
    item.image,
  ];

  return imageCandidates.find((image) => {
    const url = typeof image === 'string' ? image : image?.url;
    return typeof url === 'string'
      && url.trim()
      && !url.includes('photo-1504674900247-0877df9cc836');
  }) || null;
}

function getBrowseCategories(items) {
  const categories = new Map();
  items.forEach((item) => {
    const category = item.category;
    if (!category?.name) return;
    const id = category.documentId || category.name;
    if (!categories.has(id)) {
      const name = category.name;
      const normalizedName = name.toLowerCase();
      const icon = /drink|shake|mojito|soda|juice|coffee|beverage/.test(normalizedName)
        ? Coffee
        : /dessert|waffle|sweet/.test(normalizedName)
          ? Cake
          : Utensils;
      categories.set(id, {
        id,
        name,
        icon,
        sort_order: Number.isFinite(category.sort_order) ? category.sort_order : null,
      });
    }
  });

  return [...categories.values()].sort((first, second) => (
    (first.sort_order ?? Number.MAX_SAFE_INTEGER) - (second.sort_order ?? Number.MAX_SAFE_INTEGER)
    || first.name.localeCompare(second.name)
  ));
}

const ORDER_METHODS = [
  {
    id: 'dine-in',
    label: 'Dine in',
    icon: Utensils,
    title: 'Make yourself comfortable.',
    description: 'Order from your table and enjoy your meal fresh from the kitchen.',
    steps: [
      { title: 'Choose your food', detail: 'Add burgers, sides, and shakes to your cart.', icon: ShoppingBag },
      { title: 'Enter your table', detail: 'Choose Dine in at checkout and enter the table number.', icon: MapPin },
      { title: 'Enjoy your meal', detail: 'Pay now, or open a tab and settle after you eat.', icon: ChefHat },
    ],
    action: 'Start a dine-in order',
  },
  {
    id: 'pickup',
    label: 'Pickup',
    icon: Store,
    title: 'Order ahead. Pick up hot.',
    description: 'Choose takeaway and collect your freshly prepared order from the restaurant.',
    steps: [
      { title: 'Build your order', detail: 'Pick your favorites and review your cart.', icon: ShoppingBag },
      { title: 'Choose takeaway', detail: 'Select Takeaway at checkout and add your contact details.', icon: Store },
      { title: 'Collect your food', detail: 'Track progress, then pick up when your order is ready.', icon: PackageCheck },
    ],
    action: 'Order for pickup',
  },
  {
    id: 'delivery',
    label: 'Delivery',
    icon: Truck,
    title: 'Your favorites, to your door.',
    description: 'Place your order online and follow its progress while the restaurant prepares it.',
    steps: [
      { title: 'Choose your food', detail: 'Add what you love and continue to checkout.', icon: ShoppingBag },
      { title: 'Add your address', detail: 'Choose Delivery and enter your address and phone number.', icon: MapPin },
      { title: 'Follow your order', detail: 'Use your order receipt to check its latest status.', icon: Truck },
    ],
    action: 'Order delivery',
  },
];

function SourcingIllustration({ isDark }) {
  const reduceMotion = useReducedMotion();
  const sourcingSteps = [
    { label: 'Ingredient selection', Icon: MapPin },
    { label: 'Kitchen preparation', Icon: CheckCircle2 },
    { label: 'Ready to serve', Icon: ChefHat },
  ];

  return (
    <div
      role="group"
      aria-label="Sourcing journey from local growers to freshly prepared food"
      className={`relative isolate mt-4 flex h-[210px] overflow-hidden rounded-2xl border shadow-inner sm:h-[224px] ${
        isDark ? 'border-white/[0.07]' : 'border-emerald-950/[0.08]'
      }`}
    >
      <motion.img
        src="https://images.unsplash.com/photo-1551649001-7a2482d98d05?auto=format&fit=crop&w=800&h=1000&q=85"
        alt="Illustrative stock photo of fresh produce growing in a field"
        loading="lazy"
        decoding="async"
        className="absolute inset-y-0 left-0 h-full w-[49%] object-cover object-[35%_center] sm:w-[48%]"
        animate={reduceMotion ? undefined : { scale: [1.02, 1.1] }}
        transition={{ duration: 18, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' }}
      />
      <div className="absolute inset-y-0 left-[30%] w-[22%] bg-gradient-to-r from-transparent to-[#10160f]" />
      <div className="absolute inset-y-0 right-0 w-[58%] bg-gradient-to-br from-[#182118] via-[#111713] to-[#0d110e]" />
      <div className="absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/10" />

      <div className="absolute bottom-0 left-0 top-0 z-10 w-[49%] bg-gradient-to-t from-black/65 via-transparent to-black/10 sm:w-[48%]" />
      <div className="absolute bottom-2 left-2 z-20 text-[6px] text-white/70 sm:bottom-2.5 sm:left-3">
        Photo: <a href="https://unsplash.com/@heathergill" target="_blank" rel="noreferrer" className="underline decoration-white/35 underline-offset-2 hover:text-white">Heather Gill / Unsplash</a>
      </div>

      <div className="relative z-10 ml-auto flex w-[62%] flex-col justify-between py-3 pl-1 pr-3 sm:w-[61%] sm:py-4 sm:pr-4">
        <div className="flex items-center justify-between gap-1">
          <span className="inline-flex items-center gap-1.5 text-[7px] font-bold uppercase tracking-[0.17em] text-amber-200/90 sm:text-[8px]">
            <motion.span
              className="size-1.5 rounded-full bg-amber-300 shadow-[0_0_10px_rgba(252,211,77,0.9)]"
              animate={reduceMotion ? undefined : { opacity: [.5, 1, .5], scale: [.85, 1.15, .85] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
            />
            Source journey
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 text-[7px] font-medium text-white/65 sm:text-[8px]">
            <MapPin size={9} aria-hidden="true" />
            Nairobi
          </span>
        </div>

        <div className="relative">
          <p className="font-serif text-[18px] italic leading-[1.05] text-white drop-shadow sm:text-[21px]">
            Good food,<br />thoughtfully prepared.
          </p>
          <p className="mt-1.5 max-w-[190px] text-[8px] leading-relaxed text-white/60 sm:text-[9px]">
            A quick look at the journey from ingredients to the table.
          </p>
        </div>

        <div className="relative space-y-1.5">
          <span className="absolute bottom-2.5 left-[9px] top-2.5 w-px bg-white/20" />
          {!reduceMotion && (
            <motion.span
              aria-hidden="true"
              className="absolute left-[6px] top-2 z-10 size-1.5 rounded-full bg-amber-200 shadow-[0_0_9px_rgba(253,230,138,0.95)]"
              animate={{ top: ['8px', '25px', '42px'] }}
              transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut' }}
            />
          )}
          {sourcingSteps.map(({ label, Icon }) => (
            <div key={label} className="relative flex items-center gap-2">
              <span className="relative z-[1] flex size-[19px] shrink-0 items-center justify-center rounded-full border border-amber-100/20 bg-[#151a14] text-amber-100">
                <Icon size={10} strokeWidth={1.8} aria-hidden="true" />
              </span>
              <span className="text-[8px] font-medium tracking-wide text-white/80 sm:text-[9px]">
                {label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function OrderMethodGuide({ isDark, photoUrl, products }) {
  const [activeMethod, setActiveMethod] = useState(ORDER_METHODS[0]);
  const [rotationPaused, setRotationPaused] = useState(false);
  const reduceMotion = useReducedMotion();

  return (
    <section
      id="dine-in-section"
      className={`relative mx-auto mt-10 max-w-6xl overflow-hidden rounded-[2rem] border ${
        isDark
          ? 'border-amber-500/20 bg-neutral-950 text-white'
          : 'border-amber-200 bg-[#fffaf0] text-stone-900'
      }`}
      aria-labelledby="order-method-heading"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <motion.span
          animate={reduceMotion ? undefined : { x: [0, 28, 0], y: [0, -18, 0], scale: [1, 1.12, 1] }}
          transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -right-20 -top-32 h-80 w-80 rounded-full bg-amber-400/10 blur-3xl"
        />
        <motion.span
          animate={reduceMotion ? undefined : { x: [0, -22, 0], y: [0, 14, 0] }}
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -bottom-36 left-1/4 h-72 w-72 rounded-full bg-pink-500/10 blur-3xl"
        />
      </div>

      <div className="relative grid gap-3 p-3 sm:p-4 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:gap-3 lg:p-2">
        <div className="flex flex-col justify-center">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[8px] font-black uppercase tracking-[0.2em] text-amber-500">
                Order your way
              </p>
              <h2 id="order-method-heading" className="mt-0.5 text-[17px] font-black uppercase leading-tight tracking-tight sm:text-xl">
                Good food, your way.
              </h2>
            </div>
            <div className="hidden shrink-0 grid-cols-3 gap-1 lg:grid">
              {ORDER_METHODS.map((method) => {
                const Icon = method.icon;
                const selected = method.id === activeMethod.id;
                return (
                  <button
                    key={method.id}
                    type="button"
                    aria-label={method.label}
                    aria-pressed={selected}
                    onClick={() => setActiveMethod(method)}
                    className={`flex h-8 items-center justify-center gap-1 rounded-lg border px-2 text-[9px] font-black ${
                      selected
                        ? 'border-amber-400 bg-amber-400 text-neutral-950'
                        : isDark
                          ? 'border-white/10 bg-white/5 text-neutral-300'
                          : 'border-stone-200 bg-white text-stone-600'
                    }`}
                  >
                    <Icon className="h-3 w-3" />
                    {method.label}
                  </button>
                );
              })}
            </div>
            <Link
              to="/menu"
              aria-label={activeMethod.action}
              className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-full bg-amber-400 px-3 py-1.5 text-[9px] font-black uppercase tracking-wide text-neutral-950 transition hover:bg-amber-300"
            >
              <span className="sm:hidden">Order</span>
              <span className="hidden sm:inline">{activeMethod.action}</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="mt-2 grid grid-cols-3 gap-1.5 sm:gap-2 lg:hidden" role="group" aria-label="Choose an order type">
            {ORDER_METHODS.map((method) => {
              const Icon = method.icon;
              const selected = method.id === activeMethod.id;
              return (
                <button
                  key={method.id}
                  type="button"
                  id={`order-method-tab-${method.id}`}
                  aria-pressed={selected}
                  onClick={() => setActiveMethod(method)}
                  className={`flex min-h-9 items-center justify-center gap-1.5 rounded-xl border px-1.5 py-2 text-[10px] font-black transition-colors sm:gap-2 sm:px-3 sm:text-xs ${
                    selected
                      ? 'border-amber-400 bg-amber-400 text-neutral-950'
                      : isDark
                        ? 'border-white/10 bg-white/5 text-neutral-300 hover:border-amber-400/50'
                        : 'border-stone-200 bg-white/80 text-stone-600 hover:border-amber-400'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                  {method.label}
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeMethod.id}
              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="mt-2"
            >
              <p className={`hidden text-[10px] leading-tight sm:block lg:hidden ${isDark ? 'text-neutral-300' : 'text-stone-600'}`}>
                {activeMethod.description}
              </p>
              <ol className="grid grid-cols-3 gap-1.5 sm:mt-2 sm:gap-2">
                {activeMethod.steps.map((step, index) => {
                  const StepIcon = step.icon;
                  return (
                    <li key={step.title} className={`min-w-0 rounded-lg border p-1.5 ${
                      isDark ? 'border-white/10 bg-white/[0.04]' : 'border-stone-200 bg-white/70'
                    }`}>
                      <span className={`mb-1 flex h-5 w-5 items-center justify-center rounded-md ${
                        isDark ? 'bg-amber-400/10 text-amber-300' : 'bg-amber-100 text-amber-800'
                      }`}>
                        <StepIcon className="h-3 w-3" />
                      </span>
                      <span className="block">
                        <span className="block text-[9px] font-black leading-tight">
                          <span className="mr-1 font-mono text-[8px] text-amber-500">0{index + 1}</span>
                          {step.title}
                        </span>
                        <span className={`mt-0.5 line-clamp-1 block text-[8px] leading-tight lg:hidden ${isDark ? 'text-neutral-400' : 'text-stone-600'}`}>
                          {step.detail}
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ol>
            </motion.div>
          </AnimatePresence>

        </div>

        <div
          id="order-method-panel"
          role="region"
          aria-label={`${activeMethod.label} animated ordering scene`}
          className={`relative min-h-[205px] overflow-hidden rounded-2xl border sm:min-h-[235px] ${
            isDark ? 'border-white/10 bg-[#111113]' : 'border-stone-200 bg-[#fffdf7]'
          }`}
        >
          <div aria-hidden="true" className={`absolute inset-0 ${
            isDark
              ? 'bg-[radial-gradient(ellipse_at_55%_45%,rgba(245,158,11,0.16),transparent_58%)]'
              : 'bg-[radial-gradient(ellipse_at_55%_45%,rgba(245,158,11,0.18),transparent_58%)]'
          }`} />
          <AnimatePresence mode="wait">
            <motion.div
              key={activeMethod.id}
              initial={reduceMotion ? false : { opacity: 0, scale: 0.94, rotateY: -10 }}
              animate={{ opacity: 1, scale: 1, rotateY: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, scale: 1.04, rotateY: 8 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0"
            >
              <OrderMethodScene
                methodId={activeMethod.id}
                isDark={isDark}
                reduceMotion={reduceMotion}
                photoUrl={photoUrl}
                products={products}
                rotationPaused={rotationPaused}
              />
            </motion.div>
          </AnimatePresence>
          {activeMethod.id === 'dine-in' && products.length > 1 && !reduceMotion && (
            <button
              type="button"
              aria-label={rotationPaused ? 'Resume product photo rotation' : 'Pause product photo rotation'}
              aria-pressed={rotationPaused}
              title={rotationPaused ? 'Resume 20-second rotation' : 'Pause 20-second rotation'}
              onClick={() => setRotationPaused((paused) => !paused)}
              className={`absolute right-3 top-3 z-30 inline-flex min-h-8 items-center gap-1.5 rounded-full border px-2.5 text-[9px] font-semibold tracking-wide backdrop-blur-md transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-400 ${
                isDark
                  ? 'border-white/15 bg-black/55 text-white hover:bg-black/75'
                  : 'border-stone-300 bg-white/80 text-stone-900 hover:bg-white'
              }`}
            >
              {rotationPaused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
              <span>{rotationPaused ? 'Resume' : 'Pause'} photos</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

function OrderMethodScene({ methodId, isDark, reduceMotion, photoUrl, products, rotationPaused }) {
  const sceneLabels = {
    'dine-in': { eyebrow: 'DINE IN', status: 'TABLE T–04', icon: Utensils },
    pickup: { eyebrow: 'PICKUP', status: 'COUNTER COLLECTION', icon: Store },
    delivery: { eyebrow: 'DELIVERY', status: 'TO YOUR DOOR', icon: Truck },
  };
  const scene = sceneLabels[methodId] || sceneLabels['dine-in'];
  const SceneIcon = scene.icon;
  const darkGlass = isDark
    ? 'border-white/10 bg-neutral-900/85 text-white'
    : 'border-stone-200 bg-white/90 text-stone-900';

  return (
    <div className="relative h-full min-h-[205px] overflow-hidden" aria-hidden="true">
      <motion.div
        aria-hidden="true"
        animate={reduceMotion ? undefined : { scale: [1, 1.08, 1], opacity: [0.45, 0.75, 0.45] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute inset-x-0 top-[54%] mx-auto h-40 w-64 -translate-y-1/2 rounded-full bg-amber-400/15 blur-3xl sm:h-52 sm:w-80"
      />
      <div className={`absolute left-3 top-3 z-20 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[8px] font-black uppercase tracking-[0.16em] backdrop-blur-md sm:left-4 sm:top-4 ${darkGlass}`}>
        <SceneIcon className="h-3 w-3 text-amber-400" />
        {scene.eyebrow}
      </div>
      {methodId !== 'dine-in' && (
        <div className={`absolute right-3 top-3 z-20 rounded-full border px-2.5 py-1 text-[8px] font-black uppercase tracking-[0.12em] backdrop-blur-md sm:right-4 sm:top-4 ${darkGlass}`}>
          <span className="mr-1.5 text-amber-400">●</span>{scene.status}
        </div>
      )}
      {methodId === 'dine-in' && (
        <DineInArtwork
          reduceMotion={reduceMotion}
          photoUrl={photoUrl}
          products={products}
          rotationPaused={rotationPaused}
        />
      )}
      {methodId === 'pickup' && <PickupArtwork reduceMotion={reduceMotion} photoUrl={photoUrl} />}
      {methodId === 'delivery' && (
        <DeliveryArtwork reduceMotion={reduceMotion} isDark={isDark} photoUrl={photoUrl} />
      )}
    </div>
  );
}

const SOCIAL_REVIEWS = [
  {
    id: 1,
    author: "Developer",
    handle: "@techNinja254",
    avatar: "👨‍💻",
    platform: "Twitter",
    text: "The double smash burger with extra sauce is my new favorite. Crispy edges, soft bun, and the fries were gone in seconds.",
    likes: 1203,
    replies: 45,
    timestamp: "2h ago",
    rating: 5
  },
  {
    id: 2,
    author: "Business Professional",
    handle: "@EntrepreneurKE",
    avatar: "👨‍💼",
    platform: "LinkedIn",
    text: "Ordered lunch for the team and everyone found a favorite. The loaded fries and stacked burgers arrived hot and packed with flavor.",
    likes: 856,
    replies: 32,
    timestamp: "1d ago",
    rating: 5
  },
  {
    id: 3,
    author: "Food Blogger",
    handle: "@TasteOfKenya",
    avatar: "👩‍🍳",
    platform: "Instagram",
    text: "That signature sauce is unreal. The burger was juicy, the bun held up, and the whole meal hit the spot.",
    likes: 2451,
    replies: 127,
    timestamp: "3d ago",
    rating: 5
  },
  {
    id: 4,
    author: "Student",
    handle: "@UnivLife_Nai",
    avatar: "👩‍🎓",
    platform: "TikTok",
    text: "Late-night burger cravings sorted. Great portions, quick pickup, and the shakes are dangerously good.",
    likes: 3842,
    replies: 289,
    timestamp: "5d ago",
    rating: 5
  },
  {
    id: 5,
    author: "Family Dad",
    handle: "@FamilyFirst_KE",
    avatar: "👨‍👩‍👧‍👦",
    platform: "Facebook",
    text: "The whole family found something they loved. Crispy chicken, classic cheeseburgers, and sides everyone happily shared.",
    likes: 645,
    replies: 78,
    timestamp: "1w ago",
    rating: 5
  }
];

const COMMUNITY_PREVIEW_REVIEWS = [
  {
    id: 1,
    name: 'Sarah M.',
    rating: 5,
    comment: 'Crispy edges, a soft bun, and the signature sauce made this an instant favorite.',
    dish: 'Double Drip',
    socials: { instagram: 'sarah.eats.nbi', twitter: null }
  },
  {
    id: 2,
    name: 'James K.',
    rating: 5,
    comment: 'The loaded fries were generous, full of flavor, and perfect for sharing.',
    dish: 'Loaded Drip Fries',
    socials: { instagram: null, twitter: 'jamesk_foodie' }
  },
  {
    id: 3,
    name: 'Amina H.',
    rating: 4,
    comment: 'The crispy chicken burger was fresh, filling, and packed with flavor.',
    dish: 'Crispy Chicken Burger',
    socials: { instagram: 'amina.h', twitter: 'amina_h' }
  }
];

export default function HomePage() {
  const [whatsappToast, setWhatsappToast] = useState(() => {
    if (typeof window !== 'undefined') {
      const savedNumber = localStorage.getItem('userWhatsappNumber');
      const dismissed = sessionStorage.getItem('whatsappDismissed');
      return !savedNumber && !dismissed;
    }
    return true;
  });
  const [showWhatsappModal, setShowWhatsappModal] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [showStoryModal, setShowStoryModal] = useState(false);
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [whatsappSubmitted, setWhatsappSubmitted] = useState(false);
  const [menuItems, setMenuItems] = useState([]);
  const [showcaseItems, setShowcaseItems] = useState([]);
  const [homepageShowcase, setHomepageShowcase] = useState([]);
  const [menuLoadError, setMenuLoadError] = useState('');
  const [showcaseLoadError, setShowcaseLoadError] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const [reviewRating, setReviewRating] = useState(0);
  const [hoverReviewRating, setHoverReviewRating] = useState(0);
  const [reviewInstagram, setReviewInstagram] = useState('');
  const [reviewTwitter, setReviewTwitter] = useState('');
  const [storyCaption, setStoryCaption] = useState('');
  const [storyHandle, setStoryHandle] = useState('');
  const [storyTwitter, setStoryTwitter] = useState('');
  const [storyName, setStoryName] = useState('');
  const [loading, setLoading] = useState(true);
  const [breakfastPage, setBreakfastPage] = useState(1);
  const [lunchPage, setLunchPage] = useState(1);
  const itemsPerPage = 6;
  const { format } = useCurrency();
  const { markPageLoading, markPageReady } = usePageLoading();
  const addItem = useCartStore((state) => state.addItem);
  const heroCombo = getHeroCombo(menuItems);
  const heroShakes = useMemo(() => getAvailableMenuShakes(menuItems), [menuItems]);
  const orderGuideProducts = useMemo(() => (
    menuItems
      .filter((item) => (
        !item.is_demo
        && item.is_available === true
        && getOrderGuideImageSource(item)
      ))
      .map((item, index) => ({
        id: String(item.documentId || item.id || `${item.name}-${index}`),
        name: item.name,
        photoUrl: getCmsImageUrl(getOrderGuideImageSource(item), 'large'),
      }))
      .filter((product) => product.photoUrl)
      .filter((product, index, products) => (
        products.findIndex((candidate) => candidate.photoUrl === product.photoUrl) === index
      ))
  ), [menuItems]);
  const orderGuidePhoto = orderGuideProducts[0]?.photoUrl || null;

  const handleQuickAddHeroCombo = (item) => {
    if (!item || item.is_demo || !item.is_available || !hasConfirmedMenuPrice(item)) return;
    addItem({
      dishId: item.documentId || item.id,
      name: item.name,
      price: item.price,
      image: getCmsImageUrl(item.images || item.image, 'thumbnail'),
      quantity: 1,
      spiceLevel: item.spice_level
        ? item.spice_level.charAt(0).toUpperCase() + item.spice_level.slice(1)
        : 'Menu',
      specialInstructions: '',
    });
  };

  const handleQuickAddHeroShake = (item) => {
    if (!item || item.is_demo || !item.is_available || !hasConfirmedMenuPrice(item)) return;
    addItem({
      dishId: item.documentId || item.id,
      name: item.name,
      price: item.price,
      image: getCmsImageUrl(item.images || item.image, 'thumbnail'),
      quantity: 1,
      spiceLevel: 'Drink',
      specialInstructions: '',
    });
    window.dispatchEvent(new Event('savanna:open-cart'));
  };

  // Track theme changes
  const [isDark, setIsDark] = useState(() => {
    if (typeof window !== 'undefined') {
      return document.documentElement.classList.contains('dark');
    }
    return true;
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const el = document.documentElement;
    const updateTheme = () => setIsDark(el.classList.contains('dark'));
    updateTheme();

    const observer = new MutationObserver(updateTheme);
    observer.observe(el, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  // Handle WhatsApp number submission
  const handleWhatsappSubmit = (e) => {
    e.preventDefault();
    if (whatsappNumber.trim()) {
      // Store in localStorage
      localStorage.setItem('userWhatsappNumber', whatsappNumber);
      setWhatsappSubmitted(true);
      setShowWhatsappModal(false);
      setWhatsappToast(false);
      // Reset after 3 seconds
      setTimeout(() => setWhatsappSubmitted(false), 3000);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadData() {
      markPageLoading();
      setLoading(true);
      setMenuLoadError('');
      setShowcaseLoadError('');
      const [menuResult, showcaseResult, homepageShowcaseResult] = await Promise.allSettled([
        fetchMenuItems({ signal: controller.signal }),
        fetchMenuShowcase({ signal: controller.signal }),
        fetchHomepageShowcase({ signal: controller.signal }),
      ]);
      if (!active) return;

      if (menuResult.status === 'fulfilled') {
        setMenuItems(menuResult.value);
      } else {
        setMenuItems([]);
        if (menuResult.reason?.name !== 'AbortError') {
          setMenuLoadError(menuResult.reason?.message || 'Could not load menu data.');
        }
      }

      if (showcaseResult.status === 'fulfilled') {
        setShowcaseItems(showcaseResult.value);
      } else {
        setShowcaseItems([]);
        if (showcaseResult.reason?.name !== 'AbortError') {
          setShowcaseLoadError(showcaseResult.reason?.message || 'Could not load featured dishes.');
        }
      }
      setHomepageShowcase(
        homepageShowcaseResult.status === 'fulfilled'
          ? homepageShowcaseResult.value
          : []
      );
      setLoading(false);
      markPageReady();
    }

    loadData();
    return () => {
      active = false;
      controller.abort();
    };
  }, [markPageLoading, markPageReady, retryCount]);

  // Filter items by category
  const getCategoryItems = (categoryId) => {
    return menuItems.filter((item) => (
      item.is_available
      && (item.category?.documentId === categoryId || item.category?.name === categoryId)
    ));
  };

  // Get paginated items
  const getPaginatedItems = (categoryId, page) => {
    const items = getCategoryItems(categoryId);
    const startIdx = (page - 1) * itemsPerPage;
    return items.slice(startIdx, startIdx + itemsPerPage);
  };

  // Get total pages
  const getTotalPages = (categoryId) => {
    const items = getCategoryItems(categoryId);
    return Math.ceil(items.length / itemsPerPage);
  };

  // Get best sellers (limit to 3)
  const fadeUp = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5 } }
  };

  if (loading) return <HomePageSkeleton />;

  return (
    <div className={`min-h-screen bg-[#09090b] pb-14 font-sans selection:bg-pink-500 antialiased overflow-x-hidden transition-colors duration-300 ${
      isDark
        ? 'bg-neutral-950 text-neutral-50 selection:text-white'
        : 'bg-stone-50 text-stone-900 selection:text-white'
    }`}>

      {/* HERO SECTION - Full screen animated hero with threads and chef profile */}
      <HeroSection shakes={heroShakes} onAddShake={handleQuickAddHeroShake} />
      <motion.nav
        aria-label="Quick navigation"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
        className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex h-[calc(3rem+env(safe-area-inset-bottom))] items-end justify-between"
      >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-1/2 backdrop-blur-md"
              style={{
                backgroundImage: `linear-gradient(to right, ${isDark ? 'rgba(9, 9, 11, 0.78)' : 'rgba(250, 250, 249, 0.82)'}, ${isDark ? 'rgba(9, 9, 11, 0.42)' : 'rgba(250, 250, 249, 0.45)'} 48%, transparent)`,
                maskImage: 'linear-gradient(to top, black 0%, transparent 100%)',
              }}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 w-1/2 backdrop-blur-md"
              style={{
                backgroundImage: `linear-gradient(to left, ${isDark ? 'rgba(9, 9, 11, 0.78)' : 'rgba(250, 250, 249, 0.82)'}, ${isDark ? 'rgba(9, 9, 11, 0.42)' : 'rgba(250, 250, 249, 0.45)'} 48%, transparent)`,
                maskImage: 'linear-gradient(to top, black 0%, transparent 100%)',
              }}
            />
            <Link
              to="/brand?tab=posts"
              aria-label="Go to Our Stories"
              title="Our Stories"
              className="pointer-events-auto relative z-10 inline-flex h-12 items-center justify-center gap-1 px-3 text-primary transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary active:scale-95"
            >
              <BookOpen className="h-4 w-4" />
              <span className="text-[10px] font-bold uppercase tracking-wider">Stories</span>
            </Link>
            <Link
              to="/menu"
              aria-label="Go to Explore Menu"
              title="Explore Menu"
              className="pointer-events-auto relative z-10 inline-flex h-12 items-center justify-center gap-1 px-3 text-primary transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary active:scale-95"
            >
              <span className="text-[10px] font-bold uppercase tracking-wider">Menu</span>
              <Utensils className="h-4 w-4" />
            </Link>
      </motion.nav>
      <SplitFeatureShowcase slides={homepageShowcase} />
      <DripPromoAd />
      {(menuLoadError || showcaseLoadError) && (
        <div className="mx-auto mt-6 flex max-w-6xl flex-col gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200 md:flex-row md:items-center md:justify-between" role="alert">
          <p>
            {menuLoadError && `Menu: ${menuLoadError} `}
            {showcaseLoadError && `Featured dishes: ${showcaseLoadError}`}
          </p>
          <button
            type="button"
            onClick={() => setRetryCount((count) => count + 1)}
            className="shrink-0 rounded-lg bg-red-500/20 px-4 py-2 font-semibold hover:bg-red-500/30"
          >
            Retry menu
          </button>
        </div>
      )}

      {/* 1. FLOATING HOUSE IDENTIFIER NOTIFICATION TOAST */}
      <AnimatePresence>
        {whatsappToast && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            className={`relative z-50 mx-auto mt-4 w-[calc(100%-2rem)] max-w-xs backdrop-blur-md p-4 rounded-xl shadow-2xl flex flex-col gap-3 border transition-all duration-300 sm:fixed sm:top-24 sm:right-4 sm:mx-0 sm:mt-0 sm:w-full ${
              isDark
                ? 'bg-neutral-900/95 border-neutral-800'
                : 'bg-[#fffdf7] border-stone-300 shadow-xl'
            }`}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg transition-colors duration-300 ${
                  isDark ? 'bg-red-500/10' : 'bg-red-50'
                }`}>
                  <span className="text-xl">🍽️</span>
                </div>
                <div>
                  <h4 className={`text-[10px] font-black uppercase tracking-wider transition-colors duration-300 ${
                    isDark ? 'text-neutral-500' : 'text-stone-500'
                  }`}>Welcome to:</h4>
                  <p className={`text-sm font-extrabold transition-colors duration-300 ${
                    isDark ? 'text-amber-400' : 'text-amber-600'
                  }`}>Drip Burgers</p>
                </div>
              </div>
              <button
                onClick={() => setWhatsappToast(false)}
                className={`p-1 transition-colors duration-300 ${
                  isDark
                    ? 'text-neutral-500 hover:text-neutral-300'
                    : 'text-stone-400 hover:text-stone-600'
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <button
              onClick={() => setShowWhatsappModal(true)}
              className={`w-full text-white text-[11px] font-bold py-2.5 px-3 rounded-lg uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-lg ${
                isDark
                  ? 'bg-gradient-to-r from-amber-700 to-amber-600 hover:from-amber-600 hover:to-amber-500 shadow-amber-900/20'
                  : 'bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 shadow-amber-500/20'
              }`}>
              <MessageCircle className="w-3.5 h-3.5" /> Add WhatsApp for Updates
            </button>
            <button className={`text-[10px] flex items-center justify-center gap-1 mt-[-4px] transition-colors duration-300 ${
              isDark
                ? 'text-neutral-500 hover:text-neutral-300'
                : 'text-stone-500 hover:text-stone-700'
            }`}
            onClick={() => {
              setWhatsappToast(false);
              // Optionally store a flag to not show again for this session
              sessionStorage.setItem('whatsappDismissed', 'true');
            }}>
              <RefreshCw className="w-2.5 h-2.5" /> Dismiss
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* WHATSAPP MODAL POPUP */}
      <AnimatePresence>
        {showWhatsappModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowWhatsappModal(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-md rounded-2xl p-6 shadow-2xl transition-colors duration-300 ${
                isDark
                  ? 'bg-neutral-900 border border-neutral-800'
                  : 'bg-[#fffdf7] border border-stone-300'
              }`}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className={`text-xl font-bold transition-colors duration-300 ${
                  isDark ? 'text-white' : 'text-gray-900'
                }`}>
                  Join Our WhatsApp
                </h3>
                <button
                  onClick={() => setShowWhatsappModal(false)}
                  className={`p-1 rounded-lg transition-colors duration-300 ${
                    isDark
                      ? 'text-neutral-400 hover:bg-neutral-800 hover:text-white'
                      : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                  }`}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <p className={`mb-6 transition-colors duration-300 ${
                isDark ? 'text-neutral-400' : 'text-gray-700'
              }`}>
                Get instant updates on special offers, new menu items, and exclusive deals!
              </p>

              <form onSubmit={handleWhatsappSubmit} className="space-y-4">
                <div>
                  <label className={`block text-sm font-semibold mb-2 transition-colors duration-300 ${
                    isDark ? 'text-neutral-300' : 'text-gray-800'
                  }`}>
                    WhatsApp Number
                  </label>
                  <input
                    type="tel"
                    placeholder="+254 7XX XXX XXX"
                    value={whatsappNumber}
                    onChange={(e) => setWhatsappNumber(e.target.value)}
                    className={`w-full px-4 py-2 rounded-lg border transition-colors duration-300 ${
                      isDark
                        ? 'bg-neutral-800 border-neutral-700 text-white placeholder-neutral-500 focus:border-amber-500 focus:outline-none'
                        : 'bg-gray-100 border-gray-300 text-gray-900 placeholder-gray-500 focus:border-amber-500 focus:outline-none'
                    }`}
                    required
                  />
                </div>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setShowWhatsappModal(false)}
                    className={`flex-1 px-4 py-2 rounded-lg font-semibold transition-colors duration-300 ${
                      isDark
                        ? 'bg-neutral-800 hover:bg-neutral-700 text-white'
                        : 'bg-gray-200 hover:bg-gray-300 text-gray-900'
                    }`}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className={`flex-1 px-4 py-2 rounded-lg font-semibold text-white flex items-center justify-center gap-2 transition-all duration-300 ${
                      isDark
                        ? 'bg-gradient-to-r from-green-600 to-green-700 hover:from-green-500 hover:to-green-600'
                        : 'bg-gradient-to-r from-green-500 to-green-600 hover:from-green-400 hover:to-green-500'
                    }`}
                  >
                    <MessageCircle className="w-4 h-4" /> Join Now
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* SUCCESS NOTIFICATION */}
      <AnimatePresence>
        {whatsappSubmitted && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-6 right-6 z-50"
          >
            <div className={`px-6 py-3 rounded-full shadow-lg flex items-center gap-2 transition-colors duration-300 ${
              isDark
                ? 'bg-green-600 text-white'
                : 'bg-green-500 text-white'
            }`}>
              <CheckCircle2 className="w-5 h-5" />
              <span className="font-semibold">WhatsApp number saved!</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 2. DYNAMIC BROWSE CATEGORIES BLOCK */}
      <section className="mx-auto max-w-7xl px-4 pb-4 pt-8 md:px-6 md:pb-16 md:pt-12">
        <motion.div
          initial="hidden" whileInView="visible" viewport={{ once: true }}
          className="mb-5 space-y-2 text-center md:mb-8"
        >
          <span className={`text-[11px] font-black tracking-[0.2em] uppercase transition-colors duration-300 ${
            isDark ? 'text-amber-500' : 'text-amber-600'
          }`}>Discover the Flow</span>
          <h2 className={`text-xl md:text-2xl font-black uppercase tracking-tight transition-colors duration-300 ${
            isDark ? 'text-neutral-200' : 'text-stone-900'
          }`}>Choose Where to Begin</h2>
          <p className={`mx-auto max-w-xl text-sm transition-colors duration-300 ${
            isDark ? 'text-neutral-400' : 'text-stone-600'
          }`}>
            Pick a category to open its menu and start your order.
          </p>
        </motion.div>

        <motion.div
          initial="hidden" whileInView="visible" viewport={{ once: true }}
          variants={{ visible: { transition: { staggerChildren: 0.05 } } }}
          className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-5 xl:grid-cols-6"
        >
          {getBrowseCategories(menuItems).map((cat) => {
            const Icon = cat.icon;
            const itemCount = menuItems.filter((item) =>
              item.is_available
              && (item.category?.documentId === cat.id || item.category?.name === cat.name)
            ).length;
            return (
              <motion.div
                key={cat.id}
                variants={fadeUp}
                whileHover={{ y: -4 }}
                whileTap={{ scale: 0.97 }}
              >
                <Link
                  to={`/menu?category=${encodeURIComponent(cat.id)}`}
                  aria-label={`Browse ${cat.name}, ${itemCount} available items`}
                  className={`group flex min-h-16 items-center gap-3 rounded-xl border p-2.5 text-left transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 sm:min-h-32 sm:flex-col sm:justify-center sm:gap-0 sm:p-3 sm:text-center ${
                    isDark
                      ? 'border-neutral-800 bg-neutral-900/40 text-neutral-300 hover:border-amber-500/50 hover:bg-amber-500/10 hover:text-amber-300'
                      : 'border-stone-200 bg-white text-stone-700 hover:border-amber-500/50 hover:bg-amber-50 hover:text-amber-800'
                  }`}
                >
                  <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors sm:mb-2 sm:h-10 sm:w-10 ${
                    isDark
                      ? 'bg-neutral-800 text-amber-400 group-hover:bg-amber-500 group-hover:text-black'
                      : 'bg-stone-100 text-amber-700 group-hover:bg-amber-500 group-hover:text-white'
                  }`}>
                    <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                  </div>
                  <span className="min-w-0 flex-1 sm:w-full sm:flex-none">
                    <span className="block text-[11px] font-bold leading-tight tracking-tight">{cat.name}</span>
                    <span className={`mt-1 inline-flex items-center gap-1 text-[9px] font-semibold ${
                      isDark ? 'text-neutral-500 group-hover:text-amber-400' : 'text-stone-500 group-hover:text-amber-700'
                    }`}>
                      {loading ? 'Explore menu' : `${itemCount} available`}
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </span>
                  </span>
                </Link>
              </motion.div>
            );
          })}
        </motion.div>
        {menuItems.some((item) => item.is_demo) && (
          <p role="status" className="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-center text-xs font-semibold text-amber-800 dark:text-amber-300">
            Preview menu only — connect the published CMS menu to enable ordering.
          </p>
        )}
      </section>

      {false && (
      <section className="max-w-6xl mx-auto px-4 md:px-6 py-12">
        <motion.div
          initial="hidden" whileInView="visible" viewport={{ once: true }}
          className="text-center space-y-2 mb-12"
        >
          <h2 className={`text-3xl md:text-4xl font-black uppercase tracking-tighter transition-colors duration-300 ${
            isDark ? 'text-neutral-100' : 'text-gray-900'
          }`}>Full Weekend Menu</h2>
          <p className={`text-sm transition-colors duration-300 ${
            isDark ? 'text-neutral-500' : 'text-gray-600'
          }`}>Browse our complete culinary timeline by meal hour</p>
        </motion.div>

        {/* The Weekend Menu Container */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className={`relative rounded-3xl p-6 md:p-10 shadow-2xl backdrop-blur-sm overflow-hidden border transition-all duration-300 ${
            isDark
              ? 'bg-neutral-900/30 border-amber-500/20'
              : 'bg-gray-50/80 border-amber-500/30'
          }`}
        >
          {/* Subtle background glow */}
          <div className={`absolute top-0 right-0 w-96 h-96 rounded-full blur-[100px] pointer-events-none transition-colors duration-300 ${
            isDark ? 'bg-amber-500/5' : 'bg-amber-500/10'
          }`} />

          {/* Header */}
          <div className={`flex flex-col md:flex-row items-center justify-between border-b pb-8 mb-10 gap-6 relative z-10 transition-colors duration-300 ${
            isDark ? 'border-neutral-800/80' : 'border-gray-300/60'
          }`}>
            <div className="text-center md:text-left">
              <div className="flex items-center gap-2 justify-center md:justify-start mb-2">
                <Utensils className={`w-4 h-4 transition-colors duration-300 ${
                  isDark ? 'text-amber-500' : 'text-amber-600'
                }`} />
                <span className={`text-sm font-serif italic tracking-wide transition-colors duration-300 ${
                  isDark ? 'text-amber-500' : 'text-amber-600'
                }`}>Drip Burgers</span>
              </div>
              <h3 className={`text-4xl md:text-5xl font-serif tracking-tight transition-colors duration-300 ${
                isDark ? 'text-neutral-100' : 'text-gray-900'
              }`}>
                Weekend <span className={`font-sans font-black block text-5xl md:text-6xl uppercase mt-1 transition-colors duration-300 ${
                  isDark ? 'text-neutral-300' : 'text-gray-800'
                }`}>Menu</span>
              </h3>
              <div className="flex items-center gap-2 mt-4 justify-center md:justify-start">
                <div className={`h-px w-12 transition-colors duration-300 ${
                  isDark ? 'bg-amber-500/50' : 'bg-amber-600/50'
                }`} />
                <div className="flex gap-1">
                  <div className={`w-1.5 h-1.5 rounded-full transition-colors duration-300 ${
                    isDark ? 'bg-amber-500' : 'bg-amber-600'
                  }`} />
                  <div className={`w-1.5 h-1.5 rounded-full transition-colors duration-300 ${
                    isDark ? 'bg-amber-500/50' : 'bg-amber-600/50'
                  }`} />
                  <div className={`w-1.5 h-1.5 rounded-full transition-colors duration-300 ${
                    isDark ? 'bg-amber-500/20' : 'bg-amber-600/20'
                  }`} />
                </div>
                <div className={`h-px w-12 transition-colors duration-300 ${
                  isDark ? 'bg-amber-500/50' : 'bg-amber-600/50'
                }`} />
              </div>
            </div>

            {/* Feature Image */}
            <div className="relative w-48 h-32 rounded-xl overflow-hidden border shadow-xl rotate-2 group transition-all duration-300" style={{
              borderColor: isDark ? 'rgb(38 38 38)' : 'rgb(209 213 219)'
            }}>
              <img
                src="https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=400&q=80"
                alt="Signature Dish"
                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
              <span className="absolute bottom-2 left-3 text-[10px] font-black text-amber-400 uppercase tracking-widest">Chef's Feature</span>
            </div>
          </div>

          {/* Menu Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 relative z-10">
            {/* Breakfast */}
            <div className="space-y-6">
              <div className={`flex items-center gap-3 border-b pb-3 transition-colors duration-300 ${
                isDark ? 'border-neutral-800' : 'border-gray-300'
              }`}>
                <div className={`p-2 rounded-lg transition-colors duration-300 ${
                  isDark ? 'bg-amber-500/10' : 'bg-amber-500/20'
                }`}>
                  <Utensils className={`w-5 h-5 transition-colors duration-300 ${
                    isDark ? 'text-amber-500' : 'text-amber-600'
                  }`} />
                </div>
                <h4 className={`text-xl font-serif tracking-wide transition-colors duration-300 ${
                  isDark ? 'text-neutral-200' : 'text-gray-900'
                }`}>Breakfast</h4>
              </div>
              <div className="space-y-5">
                {loading ? (
                  <p className={`text-xs transition-colors duration-300 ${
                    isDark ? 'text-neutral-500' : 'text-gray-600'
                  }`}>Loading breakfast items...</p>
                ) : getPaginatedItems("breakfast", breakfastPage).length > 0 ? (
                  getPaginatedItems("breakfast", breakfastPage).map((item) => (
                    <MenuItemRow key={item.documentId} item={item} format={format} addItem={addItem} isDark={isDark} />
                  ))
                ) : (
                  <p className={`text-xs transition-colors duration-300 ${
                    isDark ? 'text-neutral-500' : 'text-gray-600'
                  }`}>No breakfast items available</p>
                )}
              </div>
              {/* Breakfast Pagination */}
              {getTotalPages("breakfast") > 1 && (
                <div className="flex items-center justify-center gap-2 pt-4 border-t" style={{
                  borderColor: isDark ? 'rgb(38 38 38)' : 'rgb(209 213 219)'
                }}>
                  <button
                    onClick={() => setBreakfastPage(p => Math.max(1, p - 1))}
                    disabled={breakfastPage === 1}
                    className={`px-3 py-1 rounded text-xs font-semibold transition-all duration-300 ${
                      breakfastPage === 1
                        ? isDark
                          ? 'bg-neutral-800 text-neutral-600 cursor-not-allowed'
                          : 'bg-gray-200 text-gray-500 cursor-not-allowed'
                        : isDark
                          ? 'bg-amber-500/20 text-amber-500 hover:bg-amber-500/30'
                          : 'bg-amber-500/20 text-amber-600 hover:bg-amber-500/30'
                    }`}
                  >
                    ← Prev
                  </button>
                  <span className={`px-3 py-1 text-xs font-semibold transition-colors duration-300 ${
                    isDark ? 'text-neutral-400' : 'text-gray-700'
                  }`}>
                    {breakfastPage} / {getTotalPages("breakfast")}
                  </span>
                  <button
                    onClick={() => setBreakfastPage(p => Math.min(getTotalPages("breakfast"), p + 1))}
                    disabled={breakfastPage === getTotalPages("breakfast")}
                    className={`px-3 py-1 rounded text-xs font-semibold transition-all duration-300 ${
                      breakfastPage === getTotalPages("breakfast")
                        ? isDark
                          ? 'bg-neutral-800 text-neutral-600 cursor-not-allowed'
                          : 'bg-gray-200 text-gray-500 cursor-not-allowed'
                        : isDark
                          ? 'bg-amber-500/20 text-amber-500 hover:bg-amber-500/30'
                          : 'bg-amber-500/20 text-amber-600 hover:bg-amber-500/30'
                    }`}
                  >
                    Next →
                  </button>
                </div>
              )}
            </div>

            {/* Lunch */}
            <div className="space-y-6">
              <div className={`flex items-center gap-3 border-b pb-3 transition-colors duration-300 ${
                isDark ? 'border-neutral-800' : 'border-gray-300'
              }`}>
                <div className={`p-2 rounded-lg transition-colors duration-300 ${
                  isDark ? 'bg-amber-500/10' : 'bg-amber-500/20'
                }`}>
                  <Sun className={`w-5 h-5 transition-colors duration-300 ${
                    isDark ? 'text-amber-500' : 'text-amber-600'
                  }`} />
                </div>
                <h4 className={`text-xl font-serif tracking-wide transition-colors duration-300 ${
                  isDark ? 'text-neutral-200' : 'text-gray-900'
                }`}>Lunch</h4>
              </div>
              <div className="space-y-5">
                {loading ? (
                  <p className={`text-xs transition-colors duration-300 ${
                    isDark ? 'text-neutral-500' : 'text-gray-600'
                  }`}>Loading lunch items...</p>
                ) : getPaginatedItems("lunch", lunchPage).length > 0 ? (
                  getPaginatedItems("lunch", lunchPage).map((item) => (
                    <MenuItemRow key={item.documentId} item={item} format={format} addItem={addItem} isDark={isDark} />
                  ))
                ) : (
                  <p className={`text-xs transition-colors duration-300 ${
                    isDark ? 'text-neutral-500' : 'text-gray-600'
                  }`}>No lunch items available</p>
                )}
              </div>
              {/* Lunch Pagination */}
              {getTotalPages("lunch") > 1 && (
                <div className="flex items-center justify-center gap-2 pt-4 border-t" style={{
                  borderColor: isDark ? 'rgb(38 38 38)' : 'rgb(209 213 219)'
                }}>
                  <button
                    onClick={() => setLunchPage(p => Math.max(1, p - 1))}
                    disabled={lunchPage === 1}
                    className={`px-3 py-1 rounded text-xs font-semibold transition-all duration-300 ${
                      lunchPage === 1
                        ? isDark
                          ? 'bg-neutral-800 text-neutral-600 cursor-not-allowed'
                          : 'bg-gray-200 text-gray-500 cursor-not-allowed'
                        : isDark
                          ? 'bg-amber-500/20 text-amber-500 hover:bg-amber-500/30'
                          : 'bg-amber-500/20 text-amber-600 hover:bg-amber-500/30'
                    }`}
                  >
                    ← Prev
                  </button>
                  <span className={`px-3 py-1 text-xs font-semibold transition-colors duration-300 ${
                    isDark ? 'text-neutral-400' : 'text-gray-700'
                  }`}>
                    {lunchPage} / {getTotalPages("lunch")}
                  </span>
                  <button
                    onClick={() => setLunchPage(p => Math.min(getTotalPages("lunch"), p + 1))}
                    disabled={lunchPage === getTotalPages("lunch")}
                    className={`px-3 py-1 rounded text-xs font-semibold transition-all duration-300 ${
                      lunchPage === getTotalPages("lunch")
                        ? isDark
                          ? 'bg-neutral-800 text-neutral-600 cursor-not-allowed'
                          : 'bg-gray-200 text-gray-500 cursor-not-allowed'
                        : isDark
                          ? 'bg-amber-500/20 text-amber-500 hover:bg-amber-500/30'
                          : 'bg-amber-500/20 text-amber-600 hover:bg-amber-500/30'
                    }`}
                  >
                    Next →
                  </button>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </section>
      )}

      <MenuBoard menuItems={menuItems} />
      <OrderMethodGuide
        isDark={isDark}
        photoUrl={orderGuidePhoto}
        products={orderGuideProducts}
      />
      <HeroBottomFeatures comboItem={heroCombo} onQuickAddCombo={handleQuickAddHeroCombo} />

      <section className="max-w-7xl mx-auto px-4 md:px-6 py-12 border-t text-center" style={{
        borderColor: isDark ? 'rgb(23 23 23)' : 'rgb(229 231 235)'
      }}>
        <p className={`mb-4 text-sm ${isDark ? 'text-neutral-400' : 'text-stone-600'}`}>
          Guest reviews and stories from the Drip Burgers community.
        </p>
        <Link
          to="/brand?tab=posts"
          className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-6 py-3 text-xs font-bold uppercase tracking-wide text-white transition-colors hover:bg-amber-600"
        >
          <MessageCircle className="h-4 w-4" /> Our Stories <ArrowRight className="h-4 w-4" />
        </Link>
      </section>

      <section id="our-stories" className="hidden" style={{
        borderColor: isDark ? 'rgb(23 23 23)' : 'rgb(229 231 235)'
      }}>
        <div className="flex flex-col md:flex-row items-start md:items-end justify-between mb-12 gap-4">
          <div>
            <span className={`text-[11px] font-black tracking-[0.2em] uppercase flex items-center gap-2 ${
              isDark ? 'text-amber-500' : 'text-amber-600'
            }`}>
              <MessageCircle className="w-3 h-3 fill-current" /> Our Stories
            </span>
            <h2 className={`text-3xl md:text-4xl font-black uppercase tracking-tighter mt-2 ${
              isDark ? 'text-neutral-100' : 'text-stone-900'
            }`}>
              Community Voices & Top Reviews
            </h2>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => setShowStoryModal(true)}
              className={`px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2 ${
                isDark
                  ? 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                  : 'bg-stone-200 text-stone-700 hover:bg-stone-300'
              }`}
            >
              <Camera className="w-4 h-4" /> Share Story
            </button>
            <button
              onClick={() => setShowReviewModal(true)}
              className="px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider bg-amber-500 hover:bg-amber-600 text-white shadow-lg shadow-amber-500/20 transition-all flex items-center gap-2"
            >
              <Star className="w-4 h-4 fill-current" /> Leave a Review
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5 md:gap-6">
          {COMMUNITY_PREVIEW_REVIEWS.map((review, index) => (
            <motion.div
              key={review.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 }}
              className={`relative min-w-0 rounded-2xl p-5 md:p-6 hover:border-amber-500/30 transition-all group border flex flex-col ${
                isDark
                  ? 'bg-neutral-900/50 border-neutral-800'
                  : 'bg-white border-stone-200 shadow-sm'
              }`}
            >
              <Quote className={`absolute top-4 right-4 w-8 h-8 transition-colors ${
                isDark ? 'text-amber-500/10 group-hover:text-amber-500/20' : 'text-amber-500/15 group-hover:text-amber-500/25'
              }`} />

              <div className="flex items-center gap-1 mb-4">
                {[...Array(5)].map((_, idx) => (
                  <Star
                    key={idx}
                    className={`w-4 h-4 ${idx < review.rating ? 'text-amber-500 fill-current' : isDark ? 'text-neutral-700' : 'text-stone-300'}`}
                  />
                ))}
              </div>

              <p className={`text-sm leading-relaxed mb-6 italic flex-grow break-words ${
                isDark ? 'text-neutral-400' : 'text-stone-600'
              }`}>
                "{review.comment}"
              </p>

              <div className={`pt-4 border-t ${
                isDark ? 'border-neutral-800' : 'border-stone-100'
              }`}>
                <div className="mb-3">
                  <p className={`text-sm font-bold break-words ${isDark ? 'text-neutral-100' : 'text-stone-900'}`}>{review.name}</p>
                  <p className={`text-[10px] uppercase tracking-wider break-words ${isDark ? 'text-neutral-500' : 'text-stone-500'}`}>
                    Ordered: {review.dish}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <SocialBadge platform="instagram" handle={review.socials.instagram} isDark={isDark} />
                  <SocialBadge platform="twitter" handle={review.socials.twitter} isDark={isDark} />
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        <div className="mt-16">
          <div className="text-center mb-8">
            <h3 className={`text-2xl md:text-3xl font-black uppercase tracking-tight ${
              isDark ? 'text-neutral-100' : 'text-stone-900'
            }`}>Top Social Reviews</h3>
            <p className={`mt-2 text-sm ${isDark ? 'text-neutral-500' : 'text-stone-600'}`}>
              Real experiences shared by our community
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 md:gap-5">
            {SOCIAL_REVIEWS.map((review, index) => (
              <motion.article
                key={review.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.08 }}
                className={`min-w-0 rounded-2xl border p-5 md:p-6 ${
                  isDark
                    ? 'bg-neutral-900/50 border-neutral-800'
                    : 'bg-white border-stone-200 shadow-sm'
                }`}
              >
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-3xl shrink-0" aria-hidden="true">{review.avatar}</span>
                    <div className="min-w-0">
                      <p className={`text-xs font-bold break-words ${isDark ? 'text-neutral-200' : 'text-stone-800'}`}>
                        {review.author}
                      </p>
                      <p className={`text-[10px] break-all ${isDark ? 'text-neutral-500' : 'text-stone-500'}`}>
                        {review.handle}
                      </p>
                    </div>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-[9px] font-bold uppercase ${
                    isDark ? 'bg-amber-500/15 text-amber-400' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {review.platform}
                  </span>
                </div>

                <div className="flex gap-1 mb-3" aria-label={`${review.rating} out of 5 stars`}>
                  {Array.from({ length: review.rating }).map((_, starIndex) => (
                    <Star key={starIndex} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  ))}
                </div>

                <p className={`text-sm leading-relaxed break-words ${isDark ? 'text-neutral-300' : 'text-stone-700'}`}>
                  “{review.text}”
                </p>
                <p className={`mt-4 text-[10px] ${isDark ? 'text-neutral-500' : 'text-stone-500'}`}>
                  Posted {review.timestamp}
                </p>
              </motion.article>
            ))}
          </div>

          <div className="flex justify-center mt-8">
            <a
              href="#"
              className={`px-6 py-3 rounded-xl font-bold text-sm flex flex-wrap justify-center items-center gap-2 text-center transition-all ${
                isDark
                  ? 'bg-amber-600 hover:bg-amber-500 text-white'
                  : 'bg-amber-500 hover:bg-amber-600 text-white'
              }`}
            >
              <Share2 className="w-4 h-4" />
              <span>Follow Our Social Media</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </div>

        <AnimatePresence>
          {showReviewModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
              onClick={() => setShowReviewModal(false)}
            >
              <motion.div
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.9, y: 20 }}
                onClick={(e) => e.stopPropagation()}
                className={`border rounded-2xl w-full max-w-md p-6 shadow-2xl max-h-[90vh] overflow-y-auto ${
                  isDark ? 'bg-neutral-900 border-neutral-800' : 'bg-white border-stone-200'
                }`}
              >
                <div className="flex justify-between items-center mb-6">
                  <h3 className={`text-xl font-black ${isDark ? 'text-neutral-100' : 'text-stone-900'}`}>Rate Your Experience</h3>
                  <button onClick={() => setShowReviewModal(false)} className={`p-2 rounded-full transition-colors ${isDark ? 'hover:bg-neutral-800' : 'hover:bg-stone-100'}`}>
                    <X className="w-5 h-5 text-stone-500" />
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className={`text-xs font-bold uppercase tracking-wider mb-2 block ${isDark ? 'text-neutral-400' : 'text-stone-500'}`}>Your Rating</label>
                    <div className="flex gap-2">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setReviewRating(star)}
                          onMouseEnter={() => setHoverReviewRating(star)}
                          onMouseLeave={() => setHoverReviewRating(0)}
                        >
                          <Star className={`w-8 h-8 transition-all ${
                            star <= (hoverReviewRating || reviewRating)
                              ? 'text-amber-500 fill-current scale-110'
                              : isDark ? 'text-neutral-700' : 'text-stone-300'
                          }`} />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className={`text-xs font-bold uppercase tracking-wider mb-2 block ${isDark ? 'text-neutral-400' : 'text-stone-500'}`}>Your Name</label>
                    <input className={`w-full px-4 py-3 rounded-xl border focus:outline-none ${isDark ? 'bg-neutral-800 border-neutral-700 text-white placeholder-neutral-500 focus:border-amber-500' : 'bg-stone-50 border-stone-200 text-stone-900 placeholder-stone-400 focus:border-amber-500'}`} placeholder="Jane W." />
                  </div>

                  <div>
                    <label className={`text-xs font-bold uppercase tracking-wider mb-2 block ${isDark ? 'text-neutral-400' : 'text-stone-500'}`}>Dish You Ordered</label>
                    <input className={`w-full px-4 py-3 rounded-xl border focus:outline-none ${isDark ? 'bg-neutral-800 border-neutral-700 text-white placeholder-neutral-500 focus:border-amber-500' : 'bg-stone-50 border-stone-200 text-stone-900 placeholder-stone-400 focus:border-amber-500'}`} placeholder="Double Drip" />
                  </div>

                  <div>
                    <label className={`text-xs font-bold uppercase tracking-wider mb-2 block ${isDark ? 'text-neutral-400' : 'text-stone-500'}`}>Review</label>
                    <textarea rows="4" className={`w-full px-4 py-3 rounded-xl border resize-none focus:outline-none ${isDark ? 'bg-neutral-800 border-neutral-700 text-white placeholder-neutral-500 focus:border-amber-500' : 'bg-stone-50 border-stone-200 text-stone-900 placeholder-stone-400 focus:border-amber-500'}`} placeholder="Tell us about your experience..." />
                  </div>

                  <div className={`pt-2 border-t ${isDark ? 'border-neutral-800' : 'border-stone-100'}`}>
                    <label className={`text-xs font-bold uppercase tracking-wider mb-3 block ${isDark ? 'text-neutral-400' : 'text-stone-500'}`}>
                      Connect your socials (optional)
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="relative">
                        <Instagram className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                        <input
                          value={reviewInstagram}
                          onChange={(e) => setReviewInstagram(e.target.value)}
                          aria-label="Instagram handle"
                          className={`w-full px-4 py-3 pl-10 rounded-xl border focus:outline-none ${isDark ? 'bg-neutral-800 border-neutral-700 text-white placeholder-neutral-500 focus:border-pink-500' : 'bg-stone-50 border-stone-200 text-stone-900 placeholder-stone-400 focus:border-pink-500'}`}
                          placeholder="Instagram handle"
                        />
                      </div>
                      <div className="relative">
                        <Twitter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                        <input
                          value={reviewTwitter}
                          onChange={(e) => setReviewTwitter(e.target.value)}
                          aria-label="X or Twitter handle"
                          className={`w-full px-4 py-3 pl-10 rounded-xl border focus:outline-none ${isDark ? 'bg-neutral-800 border-neutral-700 text-white placeholder-neutral-500 focus:border-sky-500' : 'bg-stone-50 border-stone-200 text-stone-900 placeholder-stone-400 focus:border-sky-500'}`}
                          placeholder="X / Twitter handle"
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowReviewModal(false)}
                    className="w-full bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold py-3 rounded-xl uppercase tracking-wider transition-all flex items-center justify-center gap-2"
                  >
                    <Send className="w-4 h-4" /> Submit Review
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showStoryModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
              onClick={() => setShowStoryModal(false)}
            >
              <motion.div
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.9, y: 20 }}
                onClick={(e) => e.stopPropagation()}
                className={`w-full max-w-lg rounded-2xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto ${
                  isDark ? 'bg-neutral-900 border border-neutral-800' : 'bg-white border border-stone-200'
                }`}
              >
                <div className="flex justify-between items-center mb-6">
                  <h3 className={`text-xl font-black ${isDark ? 'text-neutral-100' : 'text-stone-900'}`}>Share Your Story</h3>
                  <button onClick={() => setShowStoryModal(false)} className={`p-2 rounded-full transition-colors ${isDark ? 'hover:bg-neutral-800' : 'hover:bg-stone-100'}`}>
                    <X className="w-5 h-5 text-stone-500" />
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className={`text-xs font-bold uppercase tracking-wider mb-2 block ${isDark ? 'text-neutral-400' : 'text-stone-500'}`}>Your Name</label>
                    <input value={storyName} onChange={(e) => setStoryName(e.target.value)} className={`w-full px-4 py-3 rounded-xl border focus:outline-none ${isDark ? 'bg-neutral-800 border-neutral-700 text-white placeholder-neutral-500 focus:border-amber-500' : 'bg-stone-50 border-stone-200 text-stone-900 placeholder-stone-400 focus:border-amber-500'}`} placeholder="Your name" />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={`text-xs font-bold uppercase tracking-wider mb-2 block ${isDark ? 'text-neutral-400' : 'text-stone-500'}`}>Instagram Handle</label>
                      <input value={storyHandle} onChange={(e) => setStoryHandle(e.target.value)} className={`w-full px-4 py-3 rounded-xl border focus:outline-none ${isDark ? 'bg-neutral-800 border-neutral-700 text-white placeholder-neutral-500 focus:border-amber-500' : 'bg-stone-50 border-stone-200 text-stone-900 placeholder-stone-400 focus:border-amber-500'}`} placeholder="@yourhandle" />
                    </div>
                    <div>
                      <label className={`text-xs font-bold uppercase tracking-wider mb-2 block ${isDark ? 'text-neutral-400' : 'text-stone-500'}`}>X / Twitter Handle</label>
                      <input value={storyTwitter} onChange={(e) => setStoryTwitter(e.target.value)} className={`w-full px-4 py-3 rounded-xl border focus:outline-none ${isDark ? 'bg-neutral-800 border-neutral-700 text-white placeholder-neutral-500 focus:border-sky-500' : 'bg-stone-50 border-stone-200 text-stone-900 placeholder-stone-400 focus:border-sky-500'}`} placeholder="@yourhandle" />
                    </div>
                  </div>

                  <div>
                    <label className={`text-xs font-bold uppercase tracking-wider mb-2 block ${isDark ? 'text-neutral-400' : 'text-stone-500'}`}>Story Caption</label>
                    <textarea value={storyCaption} onChange={(e) => setStoryCaption(e.target.value)} rows="4" className={`w-full px-4 py-3 rounded-xl border resize-none focus:outline-none ${isDark ? 'bg-neutral-800 border-neutral-700 text-white placeholder-neutral-500 focus:border-amber-500' : 'bg-stone-50 border-stone-200 text-stone-900 placeholder-stone-400 focus:border-amber-500'}`} placeholder="Share the moment that made your visit memorable..." />
                  </div>

                  <div className={`rounded-xl border border-dashed p-4 flex items-center justify-center gap-2 ${isDark ? 'border-neutral-700 bg-neutral-800/60 text-neutral-300' : 'border-stone-300 bg-stone-50 text-stone-600'}`}>
                    <Camera className="w-4 h-4" /> Add a photo moment
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowStoryModal(false)}
                    className="w-full bg-stone-900 hover:bg-stone-700 dark:bg-amber-500 dark:hover:bg-amber-600 text-white text-xs font-bold py-3 rounded-xl uppercase tracking-wider transition-all flex items-center justify-center gap-2"
                  >
                    <Send className="w-4 h-4" /> Submit Story
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* Featured dishes */}
      <section className="max-w-7xl mx-auto px-4 md:px-6 py-16 border-t border-neutral-900">
        <motion.div
          initial="hidden" whileInView="visible" viewport={{ once: true }}
          className="flex items-center justify-between mb-10"
        >
          <div>
            <span className="text-[11px] font-black tracking-[0.2em] text-pink-500 uppercase flex items-center gap-2">
              <Star className="w-3 h-3 fill-current" /> Culture Cravings
            </span>
            <h2 className="text-3xl font-black uppercase tracking-tighter text-neutral-100 mt-2">Featured Menu</h2>
          </div>
          <Link to="/menu" className="text-xs font-bold text-pink-500 hover:text-pink-400 flex items-center gap-1 transition-colors">
            View All <ArrowRight className="w-3 h-3" />
          </Link>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {loading ? (
            <p className="text-neutral-500">Loading featured dishes...</p>
          ) : showcaseItems.length > 0 ? (
            showcaseItems.map((item, i) => (
              <motion.div
                key={item.documentId}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                whileHover={{ y: -8 }}
                style={{ contentVisibility: 'auto' }}
                className="group relative flex flex-col overflow-hidden rounded-3xl border border-zinc-800/80 bg-zinc-900/40 transition-all hover:border-pink-500/40 hover:shadow-[0_0_25px_rgba(236,72,153,0.08)]"
              >
                <div className="relative aspect-[530/480] overflow-hidden bg-zinc-950/60">
                  <img
                    src={getCmsImageUrl(item.images || item.image, 'medium')}
                    alt={item.image?.alternative_text || item.name}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-contain opacity-90"
                    onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&q=80'; }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/80 via-transparent to-transparent" />
                  <div className="absolute top-3 left-3 rounded-lg bg-pink-500 px-2.5 py-1 text-[9px] font-black uppercase tracking-widest text-white shadow-lg">
                    {item.status_badge === 'chefs_choice'
                      ? "Chef's Choice"
                      : item.status_badge === 'best_seller' ? 'Best Seller' : 'Featured'}
                  </div>
                </div>
                <div className="flex flex-1 flex-col justify-between gap-4 bg-zinc-950/60 p-5">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="text-base font-black tracking-tight text-white transition-colors group-hover:text-pink-300">{item.name}</h3>
                    <span className="shrink-0 font-mono text-sm font-black text-pink-400">
                      {formatMenuPrice(item, format)}
                    </span>
                  </div>
                  <p className="mb-4 line-clamp-2 text-xs font-medium leading-relaxed text-zinc-400">
                    {item.description}
                  </p>
                  <button
                    disabled={item.is_demo || !hasConfirmedMenuPrice(item)}
                    onClick={() => {
                      addItem({
                        dishId: item.documentId || item.id,
                        name: item.name,
                        price: item.price,
                        image: getCmsImageUrl(item.images || item.image, 'thumbnail'),
                        quantity: 1,
                        spiceLevel: item.spice_level ? item.spice_level.charAt(0).toUpperCase() + item.spice_level.slice(1) : 'Mild',
                        specialInstructions: '',
                      });
                    }}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900 py-3 text-xs font-black uppercase tracking-widest text-zinc-200 transition-all group-hover:border-pink-500 group-hover:bg-pink-500 group-hover:text-white active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    {item.is_demo ? 'Preview only' : hasConfirmedMenuPrice(item) ? 'Add to Order' : formatMenuPrice(item, format)}
                  </button>
                </div>
              </motion.div>
            ))
          ) : (
            <p className="text-neutral-500">{showcaseLoadError ? 'Featured dishes could not be loaded.' : 'No featured dishes available'}</p>
          )}
        </div>
      </section>

      {/* Customer-facing restaurant information */}
      <footer className={`border-t pt-16 pb-8 px-4 md:px-6 mt-20 transition-colors duration-300 ${
        isDark
          ? 'bg-neutral-950 border-neutral-900'
          : 'bg-stone-100 border-stone-200'
      }`}>
        <div className="max-w-7xl mx-auto grid grid-cols-1 gap-10 md:grid-cols-2 mb-12">
          <div className={`space-y-3 rounded-2xl border p-4 sm:p-5 ${
            isDark ? 'border-white/10 bg-white/[0.025]' : 'border-stone-200 bg-white/70'
          }`}>
            <h3 className="inline-flex"><DripBrandLogo size="footer" /></h3>
            <p className={`text-xs leading-relaxed ${isDark ? 'text-neutral-500' : 'text-stone-600'}`}>
              Juicy burgers, saucy sides, and big flavor. Order your favorites for pickup, delivery, or your table.
            </p>
          </div>

          <div className={`space-y-3 rounded-2xl border p-4 sm:p-5 ${
            isDark ? 'border-white/10 bg-white/[0.025]' : 'border-stone-200 bg-white/70'
          }`}>
            <h4 className={`text-xs font-black uppercase tracking-wider ${isDark ? 'text-neutral-300' : 'text-stone-800'}`}>Our sourcing</h4>
            <p className={`text-xs leading-relaxed ${isDark ? 'text-neutral-500' : 'text-stone-600'}`}>
              Our poultry and beef are Halal certified and sourced from verified local providers in Nairobi County.
            </p>
            <SourcingIllustration isDark={isDark} />
          </div>
        </div>

        <div className={`max-w-7xl mx-auto pt-8 border-t flex flex-col md:flex-row items-center justify-between gap-4 ${
          isDark ? 'border-neutral-900 text-neutral-600' : 'border-stone-300 text-stone-600'
        }`}>
          <p className="text-[11px]">
            © {new Date().getFullYear()} Drip Burgers. All rights reserved.
          </p>
        </div>
      </footer>

    </div>
  );
}

function SocialBadge({ platform, handle, isDark }) {
  if (!handle) return null;

  const cleanHandle = handle.trim().replace(/^@+/, '');
  const isInstagram = platform === 'instagram';
  const isValidHandle = isInstagram
    ? /^[a-zA-Z0-9._]{1,30}$/.test(cleanHandle)
    : /^[a-zA-Z0-9_]{1,15}$/.test(cleanHandle);
  if (!isValidHandle) return null;

  const Icon = isInstagram ? Instagram : Twitter;
  const profileUrl = isInstagram
    ? `https://instagram.com/${cleanHandle}`
    : `https://x.com/${cleanHandle}`;

  return (
    <a
      href={profileUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`View ${isInstagram ? 'Instagram' : 'X'} profile for @${cleanHandle}`}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold transition-transform hover:scale-105 ${
        isInstagram
          ? 'bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-600 text-white'
          : isDark
            ? 'bg-white text-neutral-900'
            : 'bg-neutral-900 text-white'
      }`}
    >
      <Icon className="w-3 h-3" />
      <span>@{cleanHandle}</span>
      <ExternalLink className="w-2.5 h-2.5 opacity-70" />
    </a>
  );
}

// --- REUSABLE MENU ITEM ROW COMPONENT ---
function MenuItemRow({ item, format, addItem, isDark }) {
  return (
    <motion.div
      whileHover={{ x: 4 }}
      className={`group flex items-start gap-4 p-3 rounded-xl transition-all duration-300 ${
        isDark
          ? 'hover:bg-neutral-800/30'
          : 'hover:bg-gray-200/50'
      }`}
    >
      <div className={`w-16 h-16 rounded-lg overflow-hidden flex-shrink-0 border transition-colors duration-300 ${
        isDark ? 'border-neutral-800' : 'border-gray-300'
      }`}>
        <img
          src={getCmsImageUrl(item.images || item.image, 'thumbnail')}
          alt={item.name}
          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
          onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=100&q=80'; }}
        />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline justify-between gap-2 mb-1">
          <h5 className={`text-sm font-bold truncate transition-colors duration-300 ${
            isDark
              ? 'text-neutral-200 group-hover:text-amber-400'
              : 'text-gray-900 group-hover:text-amber-600'
          }`}>
            {item.name}
          </h5>
          <span className={`text-sm font-black whitespace-nowrap transition-colors duration-300 ${
            isDark ? 'text-amber-500' : 'text-amber-600'
          }`}>
            {formatMenuPrice(item, format)}
          </span>
        </div>
        <p className={`text-[11px] leading-relaxed line-clamp-2 mb-2 transition-colors duration-300 ${
          isDark ? 'text-neutral-500' : 'text-gray-700'
        }`}>
          {item.description}
        </p>
        <div className="flex items-center gap-2">
          <button
            disabled={item.is_demo || !hasConfirmedMenuPrice(item)}
            onClick={() => {
              addItem({
                dishId: item.documentId || item.id,
                name: item.name,
                price: item.price,
                image: getCmsImageUrl(item.images || item.image, 'thumbnail'),
                quantity: 1,
                spiceLevel: item.spice_level ? item.spice_level.charAt(0).toUpperCase() + item.spice_level.slice(1) : 'Mild',
                specialInstructions: '',
              });
            }}
            className={`w-6 h-6 rounded-full flex items-center justify-center transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-40 ${
              isDark
                ? 'bg-neutral-800 hover:bg-amber-500 hover:text-black text-neutral-400'
                : 'bg-gray-300 hover:bg-amber-600 hover:text-white text-gray-700'
            }`}
          >
            <ShoppingBag className="w-3 h-3" />
          </button>
          <Link
            to={`/dish/${item.documentId || item.id}`}
            className={`w-6 h-6 rounded-full flex items-center justify-center transition-all duration-300 ${
              isDark
                ? 'bg-neutral-800 hover:bg-neutral-700 text-neutral-400'
                : 'bg-gray-300 hover:bg-gray-400 text-gray-700'
            }`}
          >
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      </div>
    </motion.div>
  );
}
