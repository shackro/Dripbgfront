import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Coffee, Plus, X } from 'lucide-react';
import { fetchMenuItems, getCmsImageUrl } from '@/api/cms';
import { useCurrency } from '@/context/CurrencyContext';
import { formatMenuPrice } from '@/lib/menuPrice';
import { chooseMenuShakes } from '@/lib/menuShakes';

function ShakeOption({ item, onAdd }) {
  const { format } = useCurrency();
  const [imageFailed, setImageFailed] = useState(false);
  const image = item.image || item.images?.[0];
  const imageUrl = image ? getCmsImageUrl(image, 'medium') : '';

  return (
    <article className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/80">
      <div className="flex h-32 items-center justify-center overflow-hidden bg-gradient-to-br from-amber-500/10 to-pink-500/10">
        {imageUrl && !imageFailed ? (
          <img
            src={imageUrl}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <Coffee className="h-10 w-10 text-amber-300" aria-hidden="true" />
        )}
      </div>
      <div className="p-3">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-sm font-bold text-white">{item.name}</h3>
          <span className="shrink-0 text-xs font-black text-amber-300">{formatMenuPrice(item, format)}</span>
        </div>
        <button
          type="button"
          onClick={() => onAdd(item)}
          className="mt-3 inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-amber-400 px-3 py-2 text-xs font-black uppercase tracking-wide text-zinc-950 transition hover:bg-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200 active:scale-[0.98]"
        >
          <Plus className="h-3.5 w-3.5" /> Add to order
        </button>
      </div>
    </article>
  );
}

export default function CartShakeUpsell({ isOpen, onClose, onAddShake }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const shakes = useMemo(() => chooseMenuShakes(items), [items]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const controller = new AbortController();
    setLoading(true);
    setError('');
    fetchMenuItems({ signal: controller.signal })
      .then(setItems)
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <button
            type="button"
            aria-label="Close shake suggestions"
            className="absolute inset-0 cursor-default"
            onClick={onClose}
          />
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-shake-upsell-title"
            className="relative z-10 max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl border border-zinc-800 bg-zinc-950 p-5 text-white shadow-2xl sm:p-6"
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 16 }}
            onClick={(event) => event.stopPropagation()}
          >
            <header className="mb-4 flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-300">A little extra</p>
                <h2 id="cart-shake-upsell-title" className="mt-1 text-xl font-black tracking-tight">
                  Add a shake?
                </h2>
                <p className="mt-1 text-xs text-zinc-400">Choose from currently available menu items at their listed prices.</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close shake suggestions"
                className="rounded-full p-2 text-zinc-400 transition hover:bg-zinc-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              >
                <X className="h-5 w-5" />
              </button>
            </header>

            {loading ? (
              <p role="status" className="py-8 text-center text-sm text-zinc-400">Loading available shakes…</p>
            ) : error ? (
              <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
                Shakes could not be loaded: {error}
              </p>
            ) : shakes.length ? (
              <div className="grid grid-cols-2 gap-3">
                {shakes.map((item) => (
                  <ShakeOption key={item.documentId || item.id} item={item} onAdd={onAddShake} />
                ))}
              </div>
            ) : (
              <p role="status" className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 text-sm text-zinc-300">
                There are no available milkshakes with confirmed prices right now.
              </p>
            )}

            <button
              type="button"
              onClick={onClose}
              className="mt-4 min-h-11 w-full rounded-xl px-4 py-2 text-xs font-bold uppercase tracking-wider text-zinc-400 transition hover:bg-zinc-900 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-500"
            >
              No thanks, continue with my order
            </button>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
