import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ChevronRight, Pause, Play } from 'lucide-react';
import { Link } from 'react-router-dom';

function getButtonDestination(value) {
  try {
    const url = new URL(value || '/menu', window.location.origin);
    if (!['http:', 'https:'].includes(url.protocol)) return { href: '/menu', external: false };
    if (url.origin === window.location.origin) {
      return { href: `${url.pathname}${url.search}${url.hash}`, external: false };
    }
    return { href: url.href, external: true };
  } catch {
    return { href: '/menu', external: false };
  }
}

const DEFAULT_SLIDES = [
  {
    id: 'signature-burgers',
    tab_label: 'Signature burgers',
    eyebrow: 'Built for the first bite',
    headline: 'Juicy. Saucy. Impossible to ignore.',
    body: 'Smashed-to-order patties, toasted buns, and signature sauces stacked into a burger worth remembering.',
    media_url: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=1400&q=88',
    button_label: 'Explore burgers',
    button_link: '/menu',
    accent: 'amber',
    layout: 'media-left',
  },
  {
    id: 'combos',
    tab_label: 'Combos & deals',
    eyebrow: 'More flavor, together',
    headline: 'Big appetite? Get the full spread.',
    body: 'Pair crowd-favorite burgers and loaded sides in combos designed for maximum satisfaction.',
    media_url: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=1400&q=88',
    button_label: 'View combo deals',
    button_link: '/menu',
    accent: 'pink',
    layout: 'media-right',
  },
  {
    id: 'shakes',
    tab_label: 'Shakes & drinks',
    eyebrow: 'The coolest finish',
    headline: 'Turn every bite into a celebration.',
    body: 'Creamy shakes and ice-cold drinks bring the perfect sweet finish to your meal.',
    media_url: 'https://images.unsplash.com/photo-1579954115545-a95591f28bfc?auto=format&fit=crop&w=1400&q=88',
    button_label: 'Browse drinks',
    button_link: '/menu',
    accent: 'sky',
    layout: 'media-left',
  },
];

const ACCENTS = {
  amber: {
    glow: 'bg-amber-400',
    text: 'text-amber-300',
    border: 'border-amber-400/40',
    button: 'bg-amber-400 text-neutral-950 hover:bg-amber-300',
  },
  pink: {
    glow: 'bg-pink-500',
    text: 'text-pink-300',
    border: 'border-pink-400/40',
    button: 'bg-pink-500 text-white hover:bg-pink-400',
  },
  lime: {
    glow: 'bg-lime-400',
    text: 'text-lime-300',
    border: 'border-lime-400/40',
    button: 'bg-lime-400 text-neutral-950 hover:bg-lime-300',
  },
  sky: {
    glow: 'bg-sky-400',
    text: 'text-sky-300',
    border: 'border-sky-400/40',
    button: 'bg-sky-400 text-neutral-950 hover:bg-sky-300',
  },
};

function getHeadlineContent(headline, highlightWord, accentClass) {
  const text = headline || 'Discover the Drip experience.';
  if (!highlightWord) return text;
  const index = text.toLowerCase().indexOf(highlightWord.toLowerCase());
  if (index < 0) return text;
  return (
    <>
      {text.slice(0, index)}
      <span className={accentClass}>{text.slice(index, index + highlightWord.length)}</span>
      {text.slice(index + highlightWord.length)}
    </>
  );
}

export default function SplitFeatureShowcase({ slides: cmsSlides = [], interval = 6500 }) {
  const slides = cmsSlides.length
    ? cmsSlides.map((slide, index) => ({
      ...DEFAULT_SLIDES[index % DEFAULT_SLIDES.length],
      ...slide,
      id: slide.id || `cms-slide-${index}`,
      media_url: slide.media_url || slide.mediaUrl || DEFAULT_SLIDES[index % DEFAULT_SLIDES.length].media_url,
      headline: slide.headline || DEFAULT_SLIDES[index % DEFAULT_SLIDES.length].headline,
    }))
    : DEFAULT_SLIDES;
  const shouldReduceMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [progressPaused, setProgressPaused] = useState(false);
  const timerRef = useRef(null);
  const active = slides[activeIndex] || slides[0];
  const activeInterval = Math.min(30, Math.max(
    3,
    Number(active.autoplay_seconds) || interval / 1000
  )) * 1000;
  const pauseOnHover = active.pause_on_hover !== false;
  const scrollTargetId = active.scroll_target_id || active.scrollTargetId || '';

  useEffect(() => {
    setActiveIndex(0);
  }, [slides.length]);

  useEffect(() => {
    if (paused || progressPaused || shouldReduceMotion || slides.length < 2) return undefined;
    timerRef.current = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % slides.length);
    }, activeInterval);
    return () => window.clearInterval(timerRef.current);
  }, [paused, progressPaused, shouldReduceMotion, activeInterval, slides.length]);

  const accent = ACCENTS[active.accent] || ACCENTS[active.accentColor] || ACCENTS.amber;
  const mediaFirst = active.layout !== 'media-right';
  const destination = getButtonDestination(active.button_link);
  const isVideo = active.visual_type === 'video'
    || active.visualType === 'video'
    || /\.(mp4|webm|ogg)(\?|$)/i.test(active.media_url);
  const heightPreset = {
    compact: 'min-h-[420px] md:min-h-[460px]',
    standard: 'min-h-[520px] md:min-h-[560px]',
    tall: 'min-h-[640px] md:min-h-[720px]',
  }[active.height_preset || active.heightPreset] || 'min-h-[520px] md:min-h-[560px]';

  const selectSlide = (index) => {
    setPaused(true);
    setActiveIndex(index);
  };

  const handleCtaClick = (event) => {
    if (!scrollTargetId) return;
    const target = document.getElementById(scrollTargetId);
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({ behavior: shouldReduceMotion ? 'auto' : 'smooth', block: 'start' });
  };

  return (
    <section
      className="mx-auto max-w-7xl px-4 py-10 md:px-6 md:py-16"
      aria-label="Featured experiences"
      onMouseEnter={() => {
        if (pauseOnHover) setProgressPaused(true);
      }}
      onMouseLeave={() => setProgressPaused(false)}
    >
      <div className="mb-6 flex items-end justify-between gap-4 px-1">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.24em] text-amber-500">The Drip experience</p>
          <h2 className="mt-2 text-2xl font-black uppercase tracking-tight text-neutral-950 dark:text-white md:text-4xl">
            Choose your craving
          </h2>
        </div>
        <button
          type="button"
          onClick={() => setPaused((value) => !value)}
          className="flex h-11 items-center gap-2 rounded-full border border-neutral-300 bg-white px-4 text-xs font-bold text-neutral-700 shadow-sm dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
          aria-label={paused ? 'Resume showcase' : 'Pause showcase'}
        >
          {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          <span className="hidden sm:inline">{paused ? 'Play' : 'Pause'}</span>
        </button>
      </div>

      <div className="relative isolate overflow-hidden rounded-[1.75rem] border border-neutral-200 bg-neutral-100 shadow-[0_24px_80px_-30px_rgba(0,0,0,0.45)] dark:border-neutral-800 dark:bg-neutral-950 md:rounded-[2.25rem]">
        <div className={`absolute -z-10 h-64 w-64 rounded-full opacity-20 blur-3xl ${accent.glow} ${mediaFirst ? '-left-24 -top-32' : '-right-24 -top-32'}`} />

        <div className={`grid ${heightPreset} md:grid-cols-[1.08fr_0.92fr]`}>
          <div className={mediaFirst ? 'order-1' : 'order-1 md:order-2'}>
            <AnimatePresence mode="wait">
              <motion.div
                key={active.id}
                initial={shouldReduceMotion ? false : { opacity: 0, scale: 1.04 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={shouldReduceMotion ? undefined : { opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.58, ease: [0.22, 1, 0.36, 1] }}
                className="relative h-[260px] overflow-hidden md:h-full"
              >
                {isVideo ? (
                  <video
                    src={active.media_url}
                    autoPlay
                    muted
                    loop
                    playsInline
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <img
                    src={active.media_url}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-neutral-950/50 via-transparent to-transparent md:bg-gradient-to-r md:from-transparent md:to-neutral-950/10" />
                <div className="absolute bottom-5 left-5 flex items-center gap-2 rounded-full border border-white/20 bg-black/35 px-3 py-2 text-[10px] font-black uppercase tracking-[0.16em] text-white backdrop-blur-md">
                  <span className={`h-2 w-2 rounded-full ${accent.glow}`} />
                  Drip Burgers
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className={`flex min-h-[260px] flex-col justify-between p-7 md:min-h-0 md:p-12 ${mediaFirst ? 'order-2 md:order-2' : 'order-2 md:order-1'}`}>
            <AnimatePresence mode="wait">
              <motion.div
                key={active.id}
                initial={shouldReduceMotion ? false : { opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={shouldReduceMotion ? undefined : { opacity: 0, y: -18 }}
                transition={{ duration: 0.42, delay: 0.08 }}
                className="my-auto"
              >
                {(active.eyebrow || active.badge) && (
                  <p className={`mb-5 text-[10px] font-black uppercase tracking-[0.22em] ${accent.text}`}>
                  {active.eyebrow || active.badge}
                  </p>
                )}
                <h3 className="max-w-xl text-3xl font-black uppercase leading-[0.96] tracking-tight text-neutral-950 dark:text-white md:text-5xl lg:text-6xl">
                {getHeadlineContent(active.headline, active.highlight_word || active.highlightWord, accent.text)}
                </h3>
                {(active.body || active.description) && (
                  <p className="mt-5 max-w-lg text-sm leading-7 text-neutral-600 dark:text-neutral-300 md:text-base">
                  {active.body || active.description}
                  </p>
                )}
                {(active.price_or_tag || active.priceOrTag) && (
                <p className={`mt-4 inline-flex rounded-full border px-3 py-1 text-[10px] font-black uppercase tracking-wider ${accent.border} ${accent.text}`}>
                  {active.price_or_tag || active.priceOrTag}
                </p>
                )}
                {destination.external ? (
                  <a
                    href={destination.href}
                    target="_blank"
                    rel="noreferrer"
                    onClick={handleCtaClick}
                    className={`mt-7 inline-flex items-center gap-3 rounded-full px-5 py-3 text-xs font-black uppercase tracking-[0.12em] transition-transform hover:-translate-y-0.5 active:scale-[0.98] ${accent.button}`}
                  >
                    {active.button_label || active.ctaLabel || 'Explore menu'}
                    <ArrowRight className="h-4 w-4" />
                  </a>
                ) : (
                  <Link
                    to={destination.href}
                    onClick={handleCtaClick}
                    className={`mt-7 inline-flex items-center gap-3 rounded-full px-5 py-3 text-xs font-black uppercase tracking-[0.12em] transition-transform hover:-translate-y-0.5 active:scale-[0.98] ${accent.button}`}
                  >
                    {active.button_label || active.ctaLabel || 'Explore menu'}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
              </motion.div>
            </AnimatePresence>

            <div className="mt-8 grid grid-cols-1 gap-2 sm:grid-cols-3 md:grid-cols-1 lg:grid-cols-3">
              {slides.map((slide, index) => (
                <button
                  type="button"
                  key={slide.id}
                  onClick={() => selectSlide(index)}
                  className={`group relative overflow-hidden rounded-xl border px-3 py-3 text-left transition-all ${
                    index === activeIndex
                      ? `${accent.border} bg-white dark:bg-neutral-900`
                      : 'border-neutral-200 bg-neutral-50 hover:border-neutral-300 dark:border-neutral-800 dark:bg-neutral-950'
                  }`}
                  aria-current={index === activeIndex ? 'true' : undefined}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className={`text-[10px] font-black uppercase tracking-[0.12em] ${
                      index === activeIndex ? accent.text : 'text-neutral-500 dark:text-neutral-400'
                    }`}>
                      {slide.tab_label || slide.tabLabel || `Feature ${index + 1}`}
                    </span>
                    <ChevronRight className="h-3.5 w-3.5 text-neutral-400 transition-transform group-hover:translate-x-0.5" />
                  </span>
                  <span className="mt-2 block h-0.5 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
                    {index === activeIndex && !paused && (
                      <motion.span
                        key={`${active.id}-${paused}`}
                        initial={{ width: '0%' }}
                        animate={{ width: '100%' }}
                        transition={{ duration: shouldReduceMotion ? 0 : activeInterval / 1000, ease: 'linear' }}
                        className={`block h-full ${accent.glow}`}
                      />
                    )}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
