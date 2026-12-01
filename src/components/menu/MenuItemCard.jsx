import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Image, Leaf } from 'lucide-react';
import { getCmsImageUrl } from '@/api/cms';
import { useCurrency } from '@/context/CurrencyContext';
import { formatMenuPrice } from '@/lib/menuPrice';
import { useState } from 'react';

export default function MenuItemCard({ item }) {
  const { format } = useCurrency();
  const [imageFailed, setImageFailed] = useState(false);
  const gallery = Array.isArray(item.images) ? item.images : [];
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const imageData = gallery[activeImageIndex] || item.image || null;
  const hasMultipleImages = gallery.length > 1;
  const primaryImage = imageData ? getCmsImageUrl(imageData, 'large') : '';
  const hasStatusBadge = item.is_demo || item.status_badge === 'best_seller' || item.status_badge === 'chefs_choice';

  const spiceEmojis = { mild: '🌶️', medium: '🌶️🌶️', hot: '🌶️🌶️🌶️' };
  const hasDietaryTags = item.is_halal || item.is_vegetarian;
  const description = item.description?.trim();

  return (
    <motion.div className={`group flex h-full flex-col overflow-hidden rounded-3xl border border-stone-200 bg-[#fffdf7] shadow-md transition-all hover:border-yellow-600/40 hover:shadow-xl dark:border-zinc-800 dark:bg-zinc-900/70 ${item.is_available ? '' : 'opacity-75'}`}>
        
      <Link to={`/dish/${item.documentId || item.id}`} className="block">
        <div className="relative aspect-[4/3] overflow-hidden bg-stone-200 dark:bg-zinc-950">
          {primaryImage && !imageFailed ? (
            <img
              src={primaryImage}
              alt={imageData?.alternative_text || item.name}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-contain"
              onError={() => setImageFailed(true)}
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-stone-500 dark:text-zinc-500">
              <Image className="h-10 w-10" aria-hidden="true" />
              <span className="text-xs font-semibold">Image coming soon</span>
            </div>
          )}
          {!item.is_available && (
            <span className="absolute inset-x-0 bottom-0 bg-black/75 px-3 py-2 text-center text-xs font-bold uppercase tracking-wide text-white">
              Currently unavailable
            </span>
          )}

          {/* Status Badge */}
          {item.status_badge === 'best_seller' && (
            <span className="absolute left-3 top-3 flex items-center gap-1 rounded-lg bg-yellow-400 px-3 py-1 text-xs font-bold text-neutral-950 shadow-lg">
              🔥 Best Seller
            </span>
          )}
          {item.status_badge === 'chefs_choice' && (
            <span className="absolute left-3 top-3 flex items-center gap-1 rounded-lg bg-yellow-400 px-3 py-1 text-xs font-bold text-neutral-950 shadow-lg">
              ⭐ Chef's Choice
            </span>
          )}
          {item.is_demo && (
            <span className="absolute right-3 top-3 rounded-lg bg-black/75 px-3 py-1 text-xs font-bold text-white shadow-lg">
              Preview
            </span>
          )}

        </div>
      </Link>

      {hasMultipleImages && (
        <div className="grid grid-cols-3 gap-1.5 border-b border-stone-200 bg-stone-100 p-2 dark:border-zinc-800 dark:bg-zinc-950">
          {gallery.slice(0, 3).map((image, index) => (
            <button
              key={`${image.url}-${index}`}
              type="button"
              onClick={() => {
                setActiveImageIndex(index);
                setImageFailed(false);
              }}
              aria-label={`Show ${index === 0 ? 'main' : `gallery`} photo ${index + 1} of ${item.name}`}
              aria-pressed={activeImageIndex === index}
              className={`h-14 overflow-hidden rounded-lg border-2 transition ${
                activeImageIndex === index
                  ? 'border-pink-500 opacity-100'
                  : 'border-transparent opacity-65 hover:opacity-100'
              }`}
            >
              <img
                src={getCmsImageUrl(image, 'thumbnail')}
                alt={`${item.name} view ${index + 1}`}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}

        {/* Content Area */}
      <Link to={`/dish/${item.documentId || item.id}`} className="flex flex-grow flex-col p-4 sm:p-5">
          <div className="mb-2 flex items-start justify-between gap-2">
            <h3 className="text-xl font-bold leading-tight text-gray-900 transition-colors group-hover:text-yellow-800 dark:text-white dark:group-hover:text-yellow-300">
              {item.name}
            </h3>
            <span className="whitespace-nowrap text-sm font-black text-yellow-800 dark:text-yellow-300 sm:text-base">
              {formatMenuPrice(item, format)}
            </span>
          </div>
          
          {description && (
            <p className="mb-3 line-clamp-2 flex-grow text-sm text-gray-600 dark:text-gray-400">
              {description}
            </p>
          )}

          {/* Dietary Tags */}
          {hasDietaryTags && (
            <div className="mb-3 flex flex-wrap gap-2">
              {item.is_halal && (
                <span className="rounded-full bg-green-100 px-2 py-1 text-[10px] font-semibold text-green-700 dark:bg-green-900/30 dark:text-green-400">
                  ☪️ Halal
                </span>
              )}
              {item.is_vegetarian && (
                <span className="flex items-center gap-1 rounded-full bg-green-100 px-2 py-1 text-[10px] font-semibold text-green-700 dark:bg-green-900/30 dark:text-green-400">
                  <Leaf className="h-3 w-3" /> Veg
                </span>
              )}
            </div>
          )}

          {/* Spice Level */}
          {item.spice_level && item.spice_level !== 'none' && spiceEmojis[item.spice_level] && (
            <div className="text-sm flex items-center gap-1 mt-auto">
              <span>{spiceEmojis[item.spice_level]}</span> 
              <span className="text-xs text-gray-500 capitalize">{item.spice_level}</span>
            </div>
          )}
      </Link>
    </motion.div>
  );
}