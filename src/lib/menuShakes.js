import { hasConfirmedMenuPrice } from '@/lib/menuPrice';

export function getAvailableMenuShakes(items) {
  const available = items.filter((item) => (
    item.is_available
    && !item.is_demo
    && hasConfirmedMenuPrice(item)
    && (/milkshake/i.test(item.category?.name || '') || /milkshake/i.test(item.name))
  ));
  const preferredNames = ['chocolate milkshake', 'strawberry milkshake'];
  const preferred = preferredNames
    .map((name) => available.find((item) => item.name.toLowerCase() === name))
    .filter(Boolean);

  return [
    ...preferred,
    ...available.filter((item) => !preferred.includes(item)),
  ];
}

export function chooseMenuShakes(items) {
  return getAvailableMenuShakes(items).slice(0, 2);
}
