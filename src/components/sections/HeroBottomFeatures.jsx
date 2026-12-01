import { Award, ArrowUpRight, Flame, Plus, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCurrency } from '@/context/CurrencyContext';
import { formatMenuPrice } from '@/lib/menuPrice';

const REVIEW_URL = 'https://www.feedthelion.co.uk/drip-burger-burnage-manchester/';

export default function HeroBottomFeatures({ comboItem, onQuickAddCombo }) {
  const { format } = useCurrency();

  return (
    <div className="relative z-20 mx-auto mt-auto w-full max-w-7xl px-4 pb-5 pt-4 sm:px-6 sm:pb-7">
      <div className="grid grid-cols-1 items-stretch gap-3 md:grid-cols-2 md:gap-5">
        <article className="flex flex-col justify-between gap-3 rounded-2xl border border-zinc-700/80 bg-zinc-950/85 p-4 shadow-2xl backdrop-blur-md transition-colors hover:border-pink-500/60 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" /> Halal status noted
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-pink-300">
              <Award className="h-3.5 w-3.5" /> Feed the Lion · 2024
            </span>
          </div>
          <div>
            <h2 className="text-sm font-black tracking-tight text-white sm:text-base">An independent Drip spotlight</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">
              Feed the Lion’s feature covers Drip in Manchester, lists that restaurant as fully halal, and recommends its Philly Cheese. Read the article for its location and review context.
            </p>
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-3">
            <span className="text-[10px] font-medium text-zinc-500">Manchester, UK · March 2024</span>
            <a
              href={REVIEW_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1 text-xs font-black uppercase tracking-wide text-pink-300 transition hover:text-pink-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-400"
            >
              Read the review <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </article>

        <article className="flex flex-col justify-between gap-3 rounded-2xl border border-zinc-700/80 bg-zinc-950/85 p-4 shadow-2xl backdrop-blur-md transition-colors hover:border-amber-400/60 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-zinc-950">
              <Flame className="h-3.5 w-3.5" /> Menu combo
            </span>
            {comboItem && (
              <span className="font-mono text-sm font-black text-amber-300">
                {formatMenuPrice(comboItem, format)}
              </span>
            )}
          </div>
          <div>
            <h2 className="text-sm font-black tracking-tight text-white sm:text-base">
              {comboItem?.name || 'Explore our combo menu'}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">
              {comboItem?.description || 'Browse the current combos and deals, with prices and availability from the live menu.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
            <span className="text-[10px] font-medium text-zinc-500">
              {comboItem ? 'Published menu item · Live price' : 'Current items and prices'}
            </span>
            {comboItem ? (
              <button
                type="button"
                onClick={() => onQuickAddCombo(comboItem)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-black uppercase tracking-wide text-zinc-950 shadow-lg shadow-amber-400/10 transition hover:bg-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200 active:scale-95"
              >
                <Plus className="h-3.5 w-3.5" /> Quick add
              </button>
            ) : (
              <Link
                to="/menu"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-black uppercase tracking-wide text-zinc-950 transition hover:bg-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200"
              >
                Browse menu <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </article>
      </div>
    </div>
  );
}
