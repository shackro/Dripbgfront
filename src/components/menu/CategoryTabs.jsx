import { useRef, useEffect } from 'react';

const CATEGORY_ICONS = {
  'breakfast': '🍳', 'lunch': '☀️', 'dinner': '🍽️', 'desserts': '🍰',
  'bar & cocktails': '🍸', 'coffee & drinks': '☕', 'spa & wellness': '💆‍♀️',
  'room service': '🛎️', 'concierge & events': '🥂', 'drinks & bar': '🍹'
};

const getCategoryIcon = (name) => {
  if (!name) return '🍽️';
  const normalizedName = name.toLowerCase().trim();
  return CATEGORY_ICONS[normalizedName] || '🍽️';
};

export default function CategoryTabs({ categories, activeCategory, onCategoryChange }) {
  const scrollRef = useRef(null);

  // Auto-scroll to active category when it changes
  useEffect(() => {
    if (scrollRef.current && activeCategory !== 'all') {
      const activeBtn = [...scrollRef.current.querySelectorAll('[data-id]')]
        .find((button) => button.dataset.id === activeCategory);
      if (activeBtn) {
        const container = scrollRef.current;
        const containerRect = container.getBoundingClientRect();
        const buttonRect = activeBtn.getBoundingClientRect();
        const buttonCenter = container.scrollLeft + buttonRect.left - containerRect.left + buttonRect.width / 2;
        container.scrollTo({
          left: buttonCenter - container.clientWidth / 2,
          behavior: 'smooth',
        });
      }
    }
  }, [activeCategory]);

  return (
    <div 
      ref={scrollRef}
      className="flex gap-2.5 overflow-x-auto pb-1 scrollbar-hide -mx-3 px-3 sm:-mx-4 sm:px-4 sm:gap-3"
    >
      <button
        type="button"
        onClick={() => onCategoryChange('all')}
        data-id="all"
        aria-pressed={activeCategory === 'all'}
        className={`px-4 py-2 rounded-full font-semibold whitespace-nowrap transition-all flex items-center gap-2 shrink-0 sm:px-5 sm:py-2.5 ${
          activeCategory === 'all' 
            ? 'bg-primary text-neutral-950 shadow-lg shadow-primary/30 scale-105'
            : 'bg-[#fffdf7] dark:bg-dark-card text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700'
        }`}
      >
        <span>🍽️</span> All
      </button>
      
      {categories.map((cat) => (
        <button
          key={cat.documentId || cat.id}
          type="button"
          data-id={cat.documentId || cat.name}
          onClick={() => onCategoryChange(cat.documentId || cat.name)}
          aria-pressed={activeCategory === (cat.documentId || cat.name)}
          className={`px-4 py-2 rounded-full font-semibold whitespace-nowrap transition-all flex items-center gap-2 shrink-0 sm:px-5 sm:py-2.5 ${
            activeCategory === (cat.documentId || cat.name)
              ? 'bg-primary text-neutral-950 shadow-lg shadow-primary/30 scale-105'
              : 'bg-[#fffdf7] dark:bg-dark-card text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700'
          }`}
        >
          <span>{cat.icon_emoji || getCategoryIcon(cat.name)}</span> 
          {cat.name}
        </button>
      ))}
    </div>
  );
}