import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Coffee, Minus, PackageOpen, Phone, Plus, Utensils } from 'lucide-react';
import { useCartStore } from '@/store/useCart';
import { useCurrency } from '@/context/CurrencyContext';
import { useTheme } from '@/context/ThemeContext';
import { formatMenuPrice, hasConfirmedMenuPrice } from '@/lib/menuPrice';

const DRINK_CATEGORY = /drink|shake|mojito|beverage|soda|juice|coffee|water|lemonade|minute\s*maid/i;
const EXTRA_CATEGORY = /sauce/i;
const CATALOG_URL = 'https://dripburgers.africa.restaurant/';
const MENU_HIGHLIGHTS = [
  {
    name: '"Smokin" Burger',
    category: 'Classic Burgers',
    image: 'https://res.cloudinary.com/dbdlvvsd2/image/upload/images/1644/pi4pzidonndyuemgah9l.jpg',
  },
  {
    name: 'Beef Loaded Fries',
    category: 'Loaded Fries',
    image: 'https://res.cloudinary.com/dbdlvvsd2/image/upload/images/1644/uq1j7fpjltloixxyogjh.jpg',
  },
  {
    name: 'BBQ Wings',
    category: 'Wings',
    image: 'https://res.cloudinary.com/dbdlvvsd2/image/upload/images/1644/rxb7i1xnwx4e3q4wsfgy.jpg',
  },
];

function groupItemsByCategory(menuItems) {
  const groups = { Meals: new Map(), Drinks: new Map(), Extras: new Map() };

  menuItems.forEach((item) => {
    const categoryName = item.category?.name || 'Other';
    const section = EXTRA_CATEGORY.test(categoryName)
      ? 'Extras'
      : DRINK_CATEGORY.test(categoryName) ? 'Drinks' : 'Meals';
    const categoryMap = groups[section];

    if (!categoryMap.has(categoryName)) {
      categoryMap.set(categoryName, {
        name: categoryName,
        sortOrder: Number.isFinite(item.category?.sort_order)
          ? item.category.sort_order
          : Number.MAX_SAFE_INTEGER,
        items: [],
      });
    }
    categoryMap.get(categoryName).items.push(item);
  });

  return Object.fromEntries(Object.entries(groups).map(([section, categoryMap]) => [
    section,
    [...categoryMap.values()].sort((first, second) => (
      first.sortOrder - second.sortOrder || first.name.localeCompare(second.name)
    )),
  ]));
}

function MenuSection({
  title,
  icon: Icon,
  categories,
  cartItems,
  addItem,
  updateQuantity,
  removeItem,
  format,
  isDark,
}) {
  const [activeCategory, setActiveCategory] = useState('');
  const selectedCategory = categories.find((category) => category.name === activeCategory)
    || categories[0];
  const isComboCategory = /combo|deal/i.test(selectedCategory?.name || '');
  const sectionId = title === 'Meals'
    ? 'menu-burgers'
    : title === 'Drinks' ? 'menu-shakes' : 'menu-extras';

  const addToCart = (item) => {
    if (item.is_demo || !item.is_available || !hasConfirmedMenuPrice(item)) return;
    addItem({
      dishId: item.documentId || item.id,
      name: item.name,
      price: item.price,
      quantity: 1,
      spiceLevel: 'Menu',
      specialInstructions: '',
    });
  };

  const changeQuantity = (item, quantity, delta) => {
    const dishId = item.documentId || item.id;
    if (delta < 0 && quantity === 1) {
      removeItem(dishId, 'Menu');
      return;
    }
    updateQuantity(dishId, 'Menu', delta);
  };

  const renderCartAction = (item, isCombo = false) => {
    const dishId = item.documentId || item.id;
    const cartItem = cartItems.find((entry) => (
      entry.dishId === dishId && entry.spiceLevel === 'Menu'
    ));
    const quantity = cartItem?.quantity || 0;
    const canAdd = !item.is_demo && item.is_available && hasConfirmedMenuPrice(item);

    if (quantity > 0) {
      return (
        <div className={`flex shrink-0 items-center gap-1 rounded-lg border border-amber-500/40 px-1 ${
          isCombo ? 'w-full justify-between' : ''
        }`}>
          <button
            type="button"
            onClick={() => changeQuantity(item, quantity, -1)}
            aria-label={`Remove one ${item.name} from cart`}
            className="flex h-11 w-11 items-center justify-center rounded-md"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <span className="min-w-5 text-center text-xs font-bold">{quantity}</span>
          <button
            type="button"
            onClick={() => changeQuantity(item, quantity, 1)}
            aria-label={`Add one ${item.name} to cart`}
            className="flex h-11 w-11 items-center justify-center rounded-md"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
      );
    }

    return (
      <button
        type="button"
        onClick={() => addToCart(item)}
        disabled={!canAdd}
        aria-label={`Add ${item.name} to cart`}
        className={`flex h-11 shrink-0 items-center justify-center gap-1 rounded-lg bg-amber-500 px-3 text-[10px] font-black uppercase tracking-wide text-zinc-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400 ${
          isCombo ? 'w-full' : ''
        }`}
      >
        {item.is_demo ? 'Preview' : item.is_available
          ? <><Plus className="h-3.5 w-3.5" /> {isCombo ? 'Add combo' : 'Add'}</>
          : 'Unavailable'}
      </button>
    );
  };

  return (
    <section
      id={sectionId}
      className={`min-w-0 rounded-2xl border p-4 sm:p-5 ${
        isDark ? 'border-zinc-800 bg-zinc-950/80' : 'border-stone-200 bg-white/80'
      }`}
      aria-labelledby={`${title.toLowerCase()}-menu-heading`}
    >
      <header className={`mb-4 flex items-center gap-2 border-b pb-3 ${
        isDark ? 'border-zinc-800' : 'border-stone-200'
      }`}>
        <Icon className={`h-4 w-4 ${isDark ? 'text-amber-400' : 'text-amber-800'}`} />
        <h3 id={`${title.toLowerCase()}-menu-heading`} className="text-sm font-black uppercase tracking-widest">
          {title}
        </h3>
      </header>

      {categories.length > 1 && (
        <nav
          aria-label={`${title} categories`}
          className="scrollbar-hide mb-4 flex gap-2 overflow-x-auto pb-2"
        >
          {categories.map((category) => (
            <button
              key={category.name}
              type="button"
              aria-pressed={selectedCategory?.name === category.name}
              onClick={() => setActiveCategory(category.name)}
              className={`min-h-10 shrink-0 rounded-lg border px-3 text-[10px] font-bold uppercase tracking-wide transition ${
                selectedCategory?.name === category.name
                  ? 'border-pink-500 bg-pink-500/15 text-pink-300'
                  : isDark
                    ? 'border-zinc-800 text-zinc-400 hover:border-amber-400/50'
                    : 'border-stone-300 text-stone-600 hover:border-pink-500'
              }`}
            >
              {category.name}
            </button>
          ))}
        </nav>
      )}

      {selectedCategory ? (
        <>
          {isComboCategory ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <PackageOpen className={`h-4 w-4 ${isDark ? 'text-amber-400' : 'text-amber-800'}`} />
                <div>
                  <p className={`text-[9px] font-bold uppercase tracking-[0.2em] ${
                    isDark ? 'text-amber-300' : 'text-amber-800'
                  }`}>
                    Bundled meals
                  </p>
                  <h4 className="text-sm font-black uppercase tracking-wide">Drip combo platters</h4>
                </div>
              </div>
              <div className="max-h-[34rem] space-y-3 overflow-y-auto pr-1">
                {selectedCategory.items.map((item) => {
                  const inclusions = Array.isArray(item.inclusions)
                    ? item.inclusions
                      .map((inclusion) => (
                        typeof inclusion === 'string' ? inclusion : inclusion?.label
                      ))
                      .filter(Boolean)
                    : [];
                  const badge = item.status_badge === 'best_seller'
                    ? 'Best seller'
                    : item.status_badge === 'chefs_choice' ? "Chef's choice" : 'Combo deal';

                  return (
                    <article
                      key={item.documentId || item.id}
                      className={`rounded-xl border p-3 ${
                        isDark
                          ? 'border-zinc-800 bg-zinc-900/70'
                          : 'border-stone-200 bg-white'
                      }`}
                    >
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className={`rounded-md px-2 py-1 text-[9px] font-black uppercase tracking-wide ${
                          isDark ? 'bg-amber-400/15 text-amber-300' : 'bg-amber-100 text-amber-900'
                        }`}>
                          {badge}
                        </span>
                        <span className={`text-xs font-black ${
                          isDark ? 'text-amber-300' : 'text-amber-800'
                        }`}>
                          {formatMenuPrice(item, format)}
                        </span>
                      </div>
                      <Link
                        to={`/dish/${item.documentId || item.id}`}
                        className={`text-xs font-black uppercase tracking-wide hover:text-amber-500 ${
                          isDark ? 'text-zinc-100' : 'text-stone-800'
                        }`}
                      >
                        {item.name}
                      </Link>
                      {item.description && (
                        <p className={`mt-1 text-[10px] leading-relaxed ${
                          isDark ? 'text-zinc-400' : 'text-stone-600'
                        }`}>
                          {item.description}
                        </p>
                      )}
                      {inclusions.length > 0 && (
                        <div className={`mt-3 rounded-lg border p-2.5 ${
                          isDark ? 'border-zinc-800 bg-zinc-950/70' : 'border-stone-200 bg-stone-50'
                        }`}>
                          <p className={`mb-2 text-[8px] font-black uppercase tracking-[0.18em] ${
                            isDark ? 'text-zinc-500' : 'text-stone-500'
                          }`}>
                            What's included
                          </p>
                          <ul className="space-y-1">
                            {inclusions.map((inclusion, index) => (
                              <li
                                key={`${item.documentId || item.id}-inclusion-${index}`}
                                className={`flex items-start gap-1.5 text-[10px] ${
                                  isDark ? 'text-zinc-300' : 'text-stone-700'
                                }`}
                              >
                                <Check className="mt-0.5 h-3 w-3 shrink-0 text-amber-500" />
                                <span>{inclusion}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      <div className="mt-3">{renderCartAction(item, true)}</div>
                    </article>
                  );
                })}
              </div>
            </div>
          ) : (
            <>
              {categories.length === 1 && (
                <p className={`mb-3 text-[10px] font-bold uppercase tracking-widest ${
                  isDark ? 'text-amber-300' : 'text-amber-800'
                }`}>
                  {selectedCategory.name}
                </p>
              )}
              <ul className="space-y-1">
                {selectedCategory.items.map((item) => {
                  const dishId = item.documentId || item.id;

                  return (
                    <li
                      key={dishId}
                      className={`flex min-h-14 items-center justify-between gap-3 rounded-lg px-2.5 py-2 ${
                        isDark ? 'hover:bg-zinc-900' : 'hover:bg-stone-50'
                      }`}
                    >
                      <div className="min-w-0">
                        <Link
                          to={`/dish/${dishId}`}
                          className={`text-xs font-extrabold uppercase tracking-wide hover:text-pink-500 ${
                            isDark ? 'text-zinc-100' : 'text-stone-800'
                          }`}
                        >
                          {item.name}
                        </Link>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <span className={`text-xs font-black ${
                            isDark ? 'text-amber-300' : 'text-amber-800'
                          }`}>
                            {formatMenuPrice(item, format)}
                          </span>
                          {!item.is_available && (
                            <span className="text-[9px] font-bold uppercase text-red-500">Unavailable</span>
                          )}
                        </div>
                      </div>

                      {renderCartAction(item)}
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </>
      ) : (
        <p className={`rounded-lg p-5 text-center text-xs ${
          isDark ? 'bg-zinc-900 text-zinc-400' : 'bg-stone-100 text-stone-600'
        }`}>
          No {title.toLowerCase()} published yet.
        </p>
      )}
    </section>
  );
}

export default function MenuBoard({ menuItems = [] }) {
  const cartItems = useCartStore((state) => state.items);
  const addItem = useCartStore((state) => state.addItem);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const removeItem = useCartStore((state) => state.removeItem);
  const { format } = useCurrency();
  const { isDark } = useTheme();
  const groupedMenu = useMemo(() => groupItemsByCategory(menuItems), [menuItems]);
  const sections = [
    { title: 'Meals', icon: Utensils },
    { title: 'Drinks', icon: Coffee },
    { title: 'Extras', icon: PackageOpen },
  ];

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 md:px-6" aria-labelledby="menu-board-heading">
      <div className={`relative overflow-hidden rounded-3xl border shadow-2xl ${
        isDark ? 'border-pink-500/20 bg-zinc-950 text-white' : 'border-stone-200 bg-[#fffdf7] text-stone-900'
      }`}>
        <header className={`flex items-center justify-between gap-4 border-b px-5 py-5 sm:px-7 ${
          isDark ? 'border-zinc-800' : 'border-stone-200'
        }`}>
          <div>
            <h2 id="menu-board-heading" className="text-lg font-black leading-none tracking-tight">
              DRIP <span className={isDark ? 'text-amber-400' : 'text-amber-800'}>BURGERS</span>
            </h2>
            <p className={`mt-1 text-[9px] font-bold uppercase tracking-[0.25em] ${
              isDark ? 'text-pink-400' : 'text-pink-700'
            }`}>
              Meals & refreshments board
            </p>
          </div>
          <div className={`flex h-14 w-14 rotate-6 items-center justify-center rounded-full border-2 border-amber-500/80 p-1 text-center text-[7px] font-black uppercase leading-tight tracking-wide sm:h-16 sm:w-16 ${
            isDark ? 'bg-amber-400/10 text-amber-200' : 'bg-amber-100 text-amber-900'
          }`}>
            Changing the burger game
          </div>
        </header>

        <div className="grid grid-cols-3 gap-2 px-4 pt-4 sm:gap-3 sm:px-6">
          {MENU_HIGHLIGHTS.map((highlight) => (
            <a
              key={highlight.name}
              href={CATALOG_URL}
              target="_blank"
              rel="noreferrer"
              className="group relative aspect-[1.35] overflow-hidden rounded-xl border border-white/10 bg-zinc-900"
              aria-label={`${highlight.name}, from the Drip Burgers online menu`}
            >
              <img
                src={highlight.image}
                alt={highlight.name}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-contain"
              />
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-2 pb-2 pt-6 text-[8px] font-black uppercase tracking-wide text-white sm:px-3 sm:pb-3 sm:text-[10px]">
                {highlight.category}
              </span>
            </a>
          ))}
        </div>

        <div className="px-4 pt-3 sm:px-6">
          <p className={`rounded-xl border px-3 py-2 text-[10px] leading-relaxed sm:text-xs ${
            isDark
              ? 'border-amber-400/20 bg-amber-400/[0.06] text-zinc-300'
              : 'border-amber-300 bg-amber-50 text-stone-700'
          }`}>
            <span className="font-black text-amber-500">Make it a meal:</span>{' '}
            selected classic burgers can be paired with a listed soda and Boring Fries
            for <strong>KES 200 extra</strong>.
          </p>
        </div>

        <div className="grid gap-5 p-4 sm:p-6 md:grid-cols-2 xl:grid-cols-3">
          {sections.map(({ title, icon }) => (
            <MenuSection
              key={title}
              title={title}
              icon={icon}
              categories={groupedMenu[title]}
              cartItems={cartItems}
              addItem={addItem}
              updateQuantity={updateQuantity}
              removeItem={removeItem}
              format={format}
              isDark={isDark}
            />
          ))}
        </div>

        <div className={`border-t px-5 py-3 text-center text-[9px] font-bold uppercase tracking-widest ${
          isDark ? 'border-zinc-800 text-zinc-500' : 'border-stone-200 text-stone-500'
        }`}>
          <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
            <span>Mombasa Road near Big Square · Daily, 10:00 AM–9:45 PM · Base prices in KES</span>
            <span aria-hidden="true">·</span>
            <a href="tel:+254750000100" className="inline-flex items-center gap-1 underline underline-offset-2 hover:text-amber-400">
              <Phone className="h-3 w-3" aria-hidden="true" />
              +254 750 000100
            </a>
            <span aria-hidden="true">·</span>
            <a href={CATALOG_URL} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-amber-400">
              Verify menu with Drip Burgers
            </a>
          </div>
          <span className="mt-1 block normal-case tracking-normal">
            Online menu snapshot; availability, customizations, delivery charges, and other branch prices may differ.
          </span>
        </div>
      </div>
    </section>
  );
}
