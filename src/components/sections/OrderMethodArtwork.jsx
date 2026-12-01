import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Clock3, MapPin, PackageCheck, Truck } from 'lucide-react';

const ORDER_PHOTO = '/drip-order-burger.jpg';
const PRODUCT_ROTATION_INTERVAL_MS = 20_000;
const floatTransition = { duration: 5, repeat: Infinity, ease: 'easeInOut' };

function pickRandomProduct(products, currentId) {
  const choices = products.filter((product) => product.id !== currentId);
  const pool = choices.length ? choices : products;
  return pool[Math.floor(Math.random() * pool.length)] || null;
}

function ProductPhoto({ src, className = '' }) {
  const [imageSource, setImageSource] = useState(src || ORDER_PHOTO);

  useEffect(() => {
    setImageSource(src || ORDER_PHOTO);
  }, [src]);

  return (
    <img
      src={imageSource}
      alt=""
      loading="lazy"
      decoding="async"
      className={`h-full w-full object-cover ${className}`}
      onError={() => setImageSource((currentSource) => (
        currentSource === ORDER_PHOTO ? currentSource : ORDER_PHOTO
      ))}
    />
  );
}

export function DineInArtwork({
  reduceMotion,
  photoUrl,
  products = [],
  rotationPaused,
}) {
  const [activeProduct, setActiveProduct] = useState(null);

  useEffect(() => {
    setActiveProduct((currentProduct) => (
      products.some((product) => product.id === currentProduct?.id)
        ? currentProduct
        : pickRandomProduct(products)
    ));
  }, [products]);

  useEffect(() => {
    if (reduceMotion || rotationPaused || products.length < 2) return undefined;

    const intervalId = window.setInterval(() => {
      setActiveProduct((currentProduct) => pickRandomProduct(products, currentProduct?.id));
    }, PRODUCT_ROTATION_INTERVAL_MS);

    return () => window.clearInterval(intervalId);
  }, [products, reduceMotion, rotationPaused]);

  const activePhotoUrl = activeProduct?.photoUrl || photoUrl;

  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="absolute bottom-7 left-1/2 h-12 w-[72%] -translate-x-1/2 rounded-full bg-amber-500/10 blur-2xl" />
      <div className="absolute inset-0 flex items-center justify-center px-6 pb-2 pt-8">
        <motion.figure
          animate={reduceMotion ? undefined : { y: [0, -3, 0], rotateY: [-2, 1, -2] }}
          transition={floatTransition}
          className="relative aspect-[1.65] w-[90%] max-w-[380px] overflow-hidden rounded-[1.35rem] border border-white/15 bg-neutral-900 shadow-[0_24px_70px_-24px_rgba(0,0,0,.85)]"
          style={{ transformStyle: 'preserve-3d', transformOrigin: 'center center' }}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeProduct?.id || activePhotoUrl || 'order-photo'}
              initial={{ opacity: 0, scale: 1.025 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.99 }}
              transition={{ duration: 0.4, ease: 'easeOut' }}
              className="absolute inset-0"
            >
              <ProductPhoto src={activePhotoUrl} />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/10" />
              <figcaption className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-amber-300">
                    {activeProduct ? 'Available now' : 'The dine-in experience'}
                  </p>
                  <p className="mt-1 truncate text-sm font-semibold tracking-tight text-white">
                    {activeProduct?.name || 'Made fresh, enjoyed here.'}
                  </p>
                </div>
                <span className="shrink-0 rounded-lg border border-white/15 bg-black/35 px-2.5 py-1.5 text-[9px] font-semibold tracking-wide text-white backdrop-blur-md">
                  T–04
                </span>
              </figcaption>
            </motion.div>
          </AnimatePresence>
        </motion.figure>
      </div>
    </div>
  );
}

export function PickupArtwork({ reduceMotion, photoUrl }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center overflow-hidden px-5 pb-2 pt-10" aria-hidden="true">
      <motion.div
        animate={reduceMotion ? undefined : { y: [0, -3, 0] }}
        transition={floatTransition}
        className="grid w-full max-w-[420px] grid-cols-[minmax(108px,40%)_1fr] overflow-hidden rounded-2xl border border-white/10 bg-[#181512]/95 shadow-[0_22px_60px_-22px_rgba(0,0,0,.9)]"
      >
        <div className="relative min-h-[148px] overflow-hidden">
          <ProductPhoto src={photoUrl} />
          <div className="absolute inset-0 bg-gradient-to-t from-black/35 to-transparent" />
        </div>
        <div className="flex min-w-0 flex-col justify-center p-3.5 sm:p-4">
          <div className="flex items-center gap-1.5 text-emerald-300">
            <PackageCheck className="h-3.5 w-3.5" strokeWidth={1.8} />
            <span className="text-[8px] font-bold uppercase tracking-[0.18em]">Pickup order</span>
          </div>
          <p className="mt-2 text-sm font-semibold leading-tight tracking-tight text-white sm:text-base">Packed fresh.</p>
          <p className="mt-1 text-[10px] leading-relaxed text-stone-400">Collect when ready.</p>
          <div className="mt-3 flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              {!reduceMotion && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400/60" />
              )}
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            <span className="text-[8px] font-semibold uppercase tracking-[0.14em] text-emerald-200">Ready to collect</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export function DeliveryArtwork({ reduceMotion, isDark, photoUrl }) {
  const routeColor = isDark ? '#77716A' : '#A8A29E';

  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
      <svg className="absolute inset-x-7 bottom-7 h-32 w-[calc(100%-3.5rem)]" viewBox="0 0 440 150" fill="none">
        <path d="M25 119C89 53 131 63 185 99s97 28 130-8 59-42 101-64" stroke={routeColor} strokeOpacity=".6" strokeWidth="1.5" strokeDasharray="3 7" />
        <motion.path
          d="M25 119C89 53 131 63 185 99s97 28 130-8 59-42 101-64"
          stroke="#F5A623"
          strokeWidth="2"
          strokeDasharray="4 9"
          strokeLinecap="round"
          initial={{ strokeDashoffset: 0 }}
          animate={reduceMotion ? undefined : { strokeDashoffset: -52 }}
          transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
        />
        <circle cx="25" cy="119" r="8" fill={isDark ? '#211C17' : '#FFFCF5'} stroke="#F5A623" strokeWidth="1.5" />
        <path d="M22 117h6v5h-6zm-1 0 4-4 4 4" stroke="#E89B22" strokeWidth="1" strokeLinejoin="round" />
        <circle cx="416" cy="27" r="8" fill={isDark ? '#211C17' : '#FFFCF5'} stroke="#F5A623" strokeWidth="1.5" />
        <path d="M412 27a4 4 0 1 1 8 0c0 3-4 7-4 7s-4-4-4-7Z" fill="#E89B22" />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center px-5 pb-2 pt-9">
        <motion.div
          animate={reduceMotion ? undefined : { x: [-4, 5, -4], y: [0, -2, 0] }}
          transition={floatTransition}
          className="flex w-[88%] max-w-[420px] items-center gap-3 rounded-2xl border border-white/10 bg-[#181512]/95 p-2.5 shadow-[0_22px_60px_-22px_rgba(0,0,0,.9)]"
        >
          <div className="h-[82px] w-[76px] shrink-0 overflow-hidden rounded-xl border border-white/10 sm:h-[86px] sm:w-[94px]">
            <ProductPhoto src={photoUrl} />
          </div>
          <div className="min-w-0 flex-1 py-1">
            <div className="flex items-center gap-1.5 text-amber-300">
              <Truck className="h-3.5 w-3.5" strokeWidth={1.8} />
              <span className="text-[8px] font-bold uppercase tracking-[0.16em]">On the way</span>
            </div>
            <p className="mt-2 truncate text-xs font-semibold tracking-tight text-white sm:text-sm">Out for delivery</p>
            <div className="mt-2 flex items-center gap-1.5 text-[8px] text-stone-400">
              <MapPin className="h-3 w-3 text-amber-400" />
              <span>Kitchen</span>
              <span className="h-px flex-1 bg-gradient-to-r from-amber-400/80 to-amber-400/20" />
              <Clock3 className="h-3 w-3 text-amber-400" />
              <span>Destination</span>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
