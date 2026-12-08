export const today = () => new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD

export const formatDate = (iso) =>
  new Date(`${iso}T00:00`).toLocaleDateString(undefined, {
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
  });

export const byId = (list) => Object.fromEntries(list.map((x) => [x.id, x]));

// diet: dish must have every selected diet tag. free: dish must have none of the selected allergens.
export function filterDishes(dishes, { diet = [], free = [], search = '' } = {}) {
  const q = search.trim().toLowerCase();
  return dishes.filter(
    (d) =>
      diet.every((t) => d.tagIds.includes(t)) &&
      free.every((t) => !d.tagIds.includes(t)) &&
      (!q || d.name.toLowerCase().includes(q)),
  );
}

export const toggle = (list, value) =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

// Wikimedia photos come in fixed widths (250, 330, 500, 960). Asks for the one that fits.
export const photoAt = (dish, width) => ({ ...dish, photoUrl: (dish.photoUrl ?? '').replace('/960px-', `/${width}px-`) });

export const formatMoney = (n) =>
  n == null ? '' : new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD' }).format(n);

// Whole-day difference between local dates: 'Today', 'Tomorrow', 'In 9 days', '3 days ago'.
export function relativeDays(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const [ty, tm, td] = today().split('-').map(Number);
  const diff = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(ty, tm - 1, td)) / 86400000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  return diff > 0 ? `In ${diff} days` : `${-diff} days ago`;
}

export const pricePerGuestLabel = (p) => (p == null ? 'Price on request' : `${formatMoney(p)} / guest`);
