export function hasConfirmedMenuPrice(item) {
  return Number.isFinite(item?.price);
}

export function formatMenuPrice(item, format) {
  if (hasConfirmedMenuPrice(item)) return format(item.price);
  return 'Price update pending';
}
