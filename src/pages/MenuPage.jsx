import { useEffect, useState, useMemo, useRef } from 'react';
import { motion } from 'framer-motion';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';

import MenuItemCard from '@/components/menu/MenuItemCard';
import CategoryTabs from '@/components/menu/CategoryTabs';
import Skeleton from '@/components/ui/Skeleton';
import { usePageLoading } from '@/context/PageLoadingContext';
import useMenuData from '@/hooks/useMenuData';

export default function MenuPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { categories, menuItems, loading, error, retry } = useMenuData();
  const { markPageLoading, markPageReady } = usePageLoading();
  
  const [activeCategory, setActiveCategory] = useState(searchParams.get('category') || 'all');
  const [searchQuery, setSearchQuery] = useState('');
  const categorySectionRefs = useRef({});

  useEffect(() => {
    if (loading) {
      markPageLoading();
    } else {
      markPageReady();
    }
  }, [loading, markPageLoading, markPageReady]);
  
  // Keep the selected filter in sync with browser back/forward navigation.
  useEffect(() => {
    const urlCategory = searchParams.get('category') || 'all';
    if (urlCategory !== activeCategory) {
      setActiveCategory(urlCategory);
    }
  }, [searchParams]);

  useEffect(() => {
    if (loading || !categories.length) return undefined;

    const observer = new IntersectionObserver((entries) => {
      const visibleSections = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      const currentSection = visibleSections[0];

      if (currentSection) {
        setActiveCategory(currentSection.target.dataset.categoryId);
      }
    }, {
      rootMargin: '-170px 0px -55% 0px',
      threshold: 0,
    });

    Object.values(categorySectionRefs.current).forEach((section) => {
      if (section) observer.observe(section);
    });
    return () => {
      observer.disconnect();
    };
  }, [categories, loading, searchQuery]);

  useEffect(() => {
    if (loading) return;
    const category = categories.find((item) => (
      (item.documentId || item.name) === activeCategory
    ));

    if (category) {
      categorySectionRefs.current[activeCategory]?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }
  }, [loading]);

  const handleCategoryChange = (category) => {
    setActiveCategory(category);
    const nextSearchParams = new URLSearchParams(searchParams);
    if (category === 'all') {
      nextSearchParams.delete('category');
    } else {
      nextSearchParams.set('category', category);
    }

    if (nextSearchParams.toString() !== searchParams.toString()) {
      setSearchParams(nextSearchParams, { replace: true });
    }

    if (category === 'all') {
      document.getElementById('menu-categories')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    categorySectionRefs.current[category]?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  // Search across all categories; the category controls jump to sections.
  const filteredItems = useMemo(() => {
    return menuItems.filter(item => {
      const matchesSearch = searchQuery === '' || 
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        item.description?.toLowerCase().includes(searchQuery.toLowerCase());
        
      return matchesSearch;
    });
  }, [menuItems, searchQuery]);

  const categorySections = useMemo(() => categories.map((category) => ({
    category,
    id: category.documentId || category.name,
    items: filteredItems.filter((item) => (
      (category.documentId && item.category?.documentId === category.documentId) ||
      item.category?.name === category.name
    )),
  })).filter((section) => section.items.length > 0), [categories, filteredItems]);

  if (loading) {
    return (
      <div
        role="status"
        aria-label="Loading menu"
        aria-busy="true"
        className="mx-auto max-w-7xl space-y-6 px-4 pt-32"
      >
        <Skeleton className="h-12 w-full rounded-full" />
        <div className="flex gap-2"><Skeleton className="h-10 w-24 rounded-full" /><Skeleton className="h-10 w-24 rounded-full" /></div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
          {[1, 2, 3, 4, 5, 6].map(i => <Skeleton key={i} className="h-64 rounded-2xl" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f0e6] dark:bg-dark pt-16">
      
      {/* ================= STICKY SEARCH & CATEGORY TABS ================= */}
      <div className="sticky top-16 z-40 border-b border-stone-300/80 bg-[#f4f0e6]/95 p-3 backdrop-blur-lg dark:border-gray-800 dark:bg-dark/95 sm:p-4">
        <div className="max-w-7xl mx-auto space-y-3 sm:space-y-4">
          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input 
              type="text" 
              placeholder="Search dishes, drinks, or services..." 
              value={searchQuery} 
              onChange={(e) => setSearchQuery(e.target.value)} 
              className="w-full pl-12 pr-4 py-2.5 sm:py-3 bg-[#fffdf7] dark:bg-dark-card rounded-full border border-stone-300 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-primary transition-all"
            />
          </div>
          
          {/* Horizontal Scrolling Category Tabs */}
          <CategoryTabs 
            categories={categories}
            activeCategory={activeCategory}
            onCategoryChange={handleCategoryChange}
          />
        </div>
      </div>

      {/* ================= MENU GRID ================= */}
      <div id="menu-categories" className="max-w-7xl mx-auto px-4 py-6 scroll-mt-48 sm:py-8">
        {menuItems.some((item) => item.is_demo) && (
          <p role="status" className="mb-6 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm font-semibold text-amber-800 dark:text-amber-300">
            Preview menu only — connect the published CMS menu to enable ordering.
          </p>
        )}
        {error && (
          <div role="alert" className="mb-6 rounded-2xl border border-red-500/30 bg-red-500/5 p-5 text-center">
            <p className="font-semibold text-red-600 dark:text-red-400">{error}</p>
            <button type="button" onClick={retry} className="mt-3 rounded-lg bg-primary px-4 py-2 text-sm font-bold text-white">
              Retry menu
            </button>
          </div>
        )}
        {categorySections.map(({ category, id, items }) => (
          <section
            key={id}
            id={`menu-category-${id}`}
            data-category-id={id}
            ref={(element) => { categorySectionRefs.current[id] = element; }}
            className="mb-10 scroll-mt-48 sm:mb-12"
          >
            <h2 className="mb-4 flex items-center gap-3 text-2xl font-black text-gray-900 dark:text-white sm:mb-5 sm:text-3xl">
              <span aria-hidden="true">{category.icon_emoji || '🍽️'}</span>
              {category.name}
              <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
                ({items.length})
              </span>
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6 lg:grid-cols-3">
              {items.map((item, index) => (
                <motion.div
                  key={`${item.documentId || item.id || 'item'}-${index}`}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.1 }}
                  transition={{ delay: Math.min(index * 0.04, 0.2), duration: 0.35 }}
                  whileHover={{ y: -5 }}
                >
                  <MenuItemCard item={item} />
                </motion.div>
              ))}
            </div>
          </section>
        ))}
        
        {/* Empty State */}
        {filteredItems.length === 0 && !error && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-20">
            <div className="text-6xl mb-4">🔍</div>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">No items found</h3>
            <p className="text-gray-500">Try adjusting your search or category filters.</p>
          </motion.div>
        )}
      </div>
    </div>
  );
}