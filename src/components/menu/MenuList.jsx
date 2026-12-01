import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { fetchMenuItems, getCmsImageUrl } from '@/api/cms';
import { useCurrency } from '@/context/CurrencyContext';
import { useCartStore } from '@/store/useCart';
import { ShoppingBag, ArrowRight } from 'lucide-react';
import Skeleton from '@/components/ui/Skeleton';

// ==========================================
// Compact Component specifically for the Weekend Menu List
// (This does NOT affect your main MenuItemCard.jsx)
// ==========================================
function MenuListItem({ item, format, onQuickAdd }) {
  const imageData = Array.isArray(item.images) && item.images.length > 0
    ? item.images
    : item.image;

  return (
    <div className="flex items-start gap-3 py-3  border-b border-dotted border-[rgba(219,165,60,0.35)] last:border-0">
      {/* Tiny Picture: 32x32px */}
      {imageData && (
        <div className="flex-shrink-0 w-8 h-8 rounded overflow-hidden bg-[#1c1c1c] border border-[rgba(219,165,60,0.2)]">
          <img 
            src={getCmsImageUrl(imageData, 'thumbnail')} 
            alt={item.name} 
            className="w-full h-full object-cover" 
            loading="lazy" 
          />
        </div>
      )}
      
      <div className="flex-1 min-w-0">
        {/* Name and Price with Dotted Leader */}
        <div className="flex items-baseline gap-2">
          <span className="font-semibold text-sm text-[#f3efe6] truncate">
            {item.name}
          </span>
          <span className="flex-1 min-w-4 border-b border-dotted border-pink-500/35 translate-y-[-3px]" />
          <span className="text-sm text-pink-400 font-bold whitespace-nowrap">
            {format(item.price)}
          </span>
        </div>
        
        {/* Description */}
        <p className="mt-1 text-xs leading-relaxed text-[#a8a29a] line-clamp-2">
          {item.description}
        </p>
        
        {/* Micro Icon Buttons: 24x24px (Minimum usable tap target) */}
        <div className="flex gap-2 mt-2">
          <button
            onClick={(e) => {
              e.preventDefault();
              onQuickAdd(item);
            }}
            className="w-6 h-6 flex items-center justify-center rounded-full bg-pink-500 hover:bg-pink-400 text-[#09090b] transition-colors active:scale-95"
            aria-label="Add to cart"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
          </button>
          <a
            href={`/dish/${item.documentId || item.id}`}
            className="w-6 h-6 flex items-center justify-center rounded-full bg-pink-500/15 hover:bg-pink-500/25 text-pink-400 transition-colors active:scale-95"
            aria-label="See more details"
          >
            <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// Main MenuList Component
// ==========================================
export default function MenuList() {
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const { format } = useCurrency();
  const addItem = useCartStore((state) => state.addItem);

  useEffect(() => {
    async function loadData() {
      try {
        const allItems = await fetchMenuItems();
        const grouped = new Map();
        allItems.filter((item) => item.is_available).forEach((item) => {
          const category = item.category;
          const key = category?.documentId || category?.name || 'menu';
          if (!grouped.has(key)) {
            grouped.set(key, {
              id: key,
              title: category?.name || 'Menu',
              icon: category?.icon_emoji || '🍽️',
              sortOrder: Number.isFinite(category?.sort_order) ? category.sort_order : Number.MAX_SAFE_INTEGER,
              items: [],
            });
          }
          grouped.get(key).items.push(item);
        });

        const nextSections = [...grouped.values()];
        nextSections.forEach((section) => (
          section.items.sort((a, b) => a.name.localeCompare(b.name))
        ));
        nextSections.sort((a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title));
        setSections(nextSections);
      } catch (error) {
        console.error('Failed to load weekend menu:', error);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleQuickAdd = (item) => {
    addItem({
      dishId: item.documentId || item.id,
      name: item.name,
      price: item.price,
      image: item.images?.length
        ? getCmsImageUrl(item.images, 'thumbnail')
        : item.image ? getCmsImageUrl(item.image, 'thumbnail') : undefined,
      quantity: 1,
      spiceLevel: item.spice_level ? item.spice_level.charAt(0).toUpperCase() + item.spice_level.slice(1) : 'Mild',
      specialInstructions: '',
    });
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {[1, 2, 3].map(i => (
          <div key={i} className="space-y-6">
            <Skeleton className="h-8 w-40" />
            {[1, 2, 3, 4].map(j => <Skeleton key={j} className="h-32 rounded-2xl" />)}
          </div>
        ))}
      </div>
    );
  }

  const heroItem = sections.find((section) => section.items.length > 0)?.items[0];

  return (
    <div className="min-h-screen bg-[#09090b] px-4 py-4 font-sans text-[#f4f4f5] sm:px-6">
      <div className="mx-auto max-w-[900px] overflow-hidden rounded-xl border border-pink-500/30 bg-[radial-gradient(ellipse_at_15%_0%,rgba(236,72,153,0.10),transparent_55%),radial-gradient(ellipse_at_100%_100%,rgba(236,72,153,0.08),transparent_55%),#141416] shadow-[0_30px_70px_rgba(0,0,0,0.65),0_0_0_1px_rgba(0,0,0,0.4)]">
        <div className="p-5 sm:p-8 md:p-12">
          
          {/* Brand Header */}
          <div className="flex items-center gap-3 mb-4 sm:mb-6">
            <svg viewBox="0 0 48 48" fill="none" className="h-8 w-8 flex-shrink-0 text-pink-400">
              <circle cx="24" cy="24" r="22" fill="currentColor" opacity="0.15"/>
              <path d="M9 22a15 11 0 0 1 30 0v2H9z" fill="currentColor"/>
              <rect x="8" y="26" width="32" height="4" rx="2" fill="#fde047"/>
              <path d="M7 32h34l-3 4H10z" fill="currentColor"/>
            </svg>
            <span className="text-[clamp(1.5rem,4vw,2.1rem)] font-black uppercase tracking-tight text-pink-400">Drip Burgers</span>
          </div>

          {/* Hero Section */}
          <section className="flex flex-col items-center gap-4 pb-6 sm:pb-8 text-center sm:text-left sm:flex-row sm:justify-between">
            <div className="flex-1">
              <div className="mb-[-10px] text-[clamp(1.7rem,5vw,2.6rem)] font-black text-pink-400">Smashed. Stacked. Sauced.</div>
              <h1 className="font-['Playfair_Display'] tracking-[0.08em] text-[clamp(2.6rem,11vw,4.6rem)] leading-none">MENU</h1>
              <svg viewBox="0 0 220 24" fill="none" className="w-[clamp(150px,40vw,220px)] text-pink-400 mt-3 mx-auto sm:mx-0">
                <line x1="0" y1="12" x2="80" y2="12" stroke="currentColor" strokeWidth="1.5"/>
                <circle cx="95" cy="12" r="2.5" fill="currentColor"/>
                <circle cx="110" cy="12" r="2.5" fill="currentColor"/>
                <circle cx="125" cy="12" r="2.5" fill="currentColor"/>
                <line x1="140" y1="12" x2="220" y2="12" stroke="currentColor" strokeWidth="1.5"/>
              </svg>
            </div>
            <div className="hidden md:block">
              {heroItem?.images?.length > 0 && (
                <img
                  src={getCmsImageUrl(heroItem.images, 'medium')}
                  alt={heroItem.name}
                  className="w-[230px] aspect-[4/3] object-cover rounded-lg border border-[rgba(219,165,60,0.2)] shadow-lg"
                />
              )}
            </div>
          </section>

          {/* Menu Categories - Desktop */}
          <div className="hidden lg:grid lg:grid-cols-3 gap-x-6">
            {sections.map((section) => (
              <div key={section.id} className="py-4 px-2">
                <h2 className="font-['Yellowtail'] text-yellow-300 text-[clamp(1.5rem,4vw,1.9rem)] text-center mb-4">
                  {section.icon} {section.title}
                </h2>
                {section.items.length > 0 ? (
                  section.items.map((item) => (
                    <MenuListItem 
                      key={item.documentId || item.id} 
                      item={item} 
                      format={format}
                      onQuickAdd={handleQuickAdd}
                    />
                  ))
                ) : (
                  <p className="text-gray-500 text-center py-4">No items available</p>
                )}
              </div>
            ))}
          </div>

          {/* Mobile View - Stacked Sections */}
          <div className="lg:hidden space-y-8">
            {sections.map((section, sectionIdx) => (
              <div key={section.id}>
                <h2 className="font-['Yellowtail'] text-yellow-300 text-[clamp(1.5rem,4vw,1.9rem)] text-center mb-4">
                  {section.icon} {section.title}
                </h2>
                <div className="space-y-1">
                  {section.items.length > 0 ? (
                    section.items.map((item) => (
                      <MenuListItem 
                        key={item.documentId || item.id} 
                        item={item} 
                        format={format}
                        onQuickAdd={handleQuickAdd}
                      />
                    ))
                  ) : (
                    <p className="text-gray-500 text-center py-4">No items available</p>
                  )}
                </div>
                
                {/* Mobile horizontal divider */}
                {sectionIdx < sections.length - 1 && (
                  <div className="flex items-center gap-2.5 py-4 text-pink-400">
                    <div className="flex-1 h-px bg-pink-500/35" />
                    <svg viewBox="0 0 24 24" className="w-4 h-4 flex-shrink-0">
                      <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" strokeWidth="1.5"/>
                    </svg>
                    <div className="flex-1 h-px bg-pink-500/35" />
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Footer */}
          <footer className="border-t border-pink-500/35 pt-5 sm:pt-7 text-center mt-4">
            <p className="font-bold tracking-[0.16em] text-pink-400 text-[clamp(0.78rem,2.4vw,0.9rem)] mb-1.5">DELIVERY AVAILABLE</p>
            <p className="font-['Playfair_Display'] font-bold text-[clamp(1.15rem,4vw,1.6rem)]">CALL +254 750 000100</p>
          </footer>

        </div>
      </div>
    </div>
  );
}