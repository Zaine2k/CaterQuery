// Public QR menu, read from the API (backend/src/routes/publicMenu.js). No sign-in needed.
// Resolves to { event, dishes, tags, ingredients }, or null when the link is not valid.
// Throws when the API cannot be reached, so the page can show "Menu unavailable. Try again."
export async function getPublicMenu(token) {
  const res = await fetch(`/api/public/menus/${encodeURIComponent(token)}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error('Menu unavailable.');
  return res.json();
}

// The homepage's dishes (backend/src/routes/publicDishes.js): { dishes, tags, ingredients }. No prices.
export async function getPublicDishes() {
  const res = await fetch('/api/public/dishes');
  if (!res.ok) throw new Error('Dishes unavailable.');
  return res.json();
}
