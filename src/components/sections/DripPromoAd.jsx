import { motion } from 'framer-motion';
import { ArrowRight, Tag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCurrency } from '@/context/CurrencyContext';
import usePromotions from '@/hooks/usePromotions';

export default function DripPromoAd() {
  const { promotions, loading, error } = usePromotions();
  const { format } = useCurrency();

  if (loading) {
    return (
      <section className="mx-auto max-w-7xl px-4 py-8 md:px-6" aria-label="Featured promotion">
        <div className="h-52 animate-pulse rounded-3xl bg-stone-200 dark:bg-neutral-900" />
      </section>
    );
  }

  if (error) {
    return null;
  }

  const promotion = promotions[0];
  if (!promotion) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 md:px-6" aria-label="Featured promotion">
      <motion.article
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ type: 'spring', stiffness: 240, damping: 24 }}
        className="relative isolate overflow-hidden rounded-3xl border border-amber-500/30 bg-stone-100 p-6 shadow-xl dark:bg-neutral-900 md:flex md:items-center md:justify-between md:gap-8 md:p-9"
      >
        <div className="pointer-events-none absolute -right-20 -top-24 -z-10 h-72 w-72 rounded-full bg-amber-400/20 blur-3xl dark:bg-amber-500/10" />
        <div className="relative z-10 flex-1">
          <span className="inline-flex items-center gap-2 rounded-full border border-amber-500/40 bg-amber-100 px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-amber-900 dark:bg-amber-400/10 dark:text-amber-300">
            <Tag className="h-3.5 w-3.5" />
            {promotion.badge_text || 'Featured drop'}
          </span>
          <h2 className="mt-4 text-2xl font-black uppercase leading-tight tracking-tight text-stone-950 dark:text-white md:text-4xl">
            {promotion.title}
          </h2>
          {promotion.description && (
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-stone-600 dark:text-neutral-300">
              {promotion.description}
            </p>
          )}
          <div className="mt-5 flex flex-wrap items-center gap-4">
            {typeof promotion.price === 'number' && (
              <span className="font-mono text-lg font-black text-amber-800 dark:text-amber-300">
                {format(promotion.price)}
              </span>
            )}
            <Link
              to="/menu"
              className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-xs font-black uppercase tracking-wider text-stone-950 transition-colors hover:bg-amber-300 active:scale-[0.98]"
            >
              Explore the menu <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {promotion.image?.url && (
          <motion.img
            src={promotion.image.url}
            alt={promotion.image.alternative_text || promotion.title}
            loading="lazy"
            decoding="async"
            animate={{ y: [0, -5, 0] }}
            transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
            className="mt-6 aspect-[4/3] w-full rounded-2xl border border-stone-300 object-cover shadow-lg dark:border-neutral-700 md:mt-0 md:max-h-56 md:w-72"
            onError={(event) => {
              event.currentTarget.hidden = true;
            }}
          />
        )}
      </motion.article>
    </section>
  );
}
