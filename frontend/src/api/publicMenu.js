// Public QR menu, read from the real API (backend/src/routes/publicMenu.js).
// Resolves to { event, dishes, tags, ingredients }, or null when the link is not valid.
import { api } from './index.js';

// Real API. Returns the menu, null when the API says the link is not valid,
// or undefined when the API cannot be reached or fails.
async function fromApi(token) {
  try {
    const res = await fetch(`/api/public/menus/${encodeURIComponent(token)}`);
    if (res.status === 404) return null;
    if (!res.ok) return undefined;
    return await res.json();
  } catch {
    return undefined;
  }
}

export async function getPublicMenu(token) {
  const menu = await fromApi(token);
  if (menu) return menu;

  // TEMPORARY mock fallback: delete this block (and the import above) once the event
  // pages and QR codes come from the API. Until then, when the API is down or does not
  // know the link, use the existing mock menu so mock links like /menu/7d1c2f0a-demo-wedding
  // keep working.
  const mock = await api.menu(token);
  if (mock) {
    console.info('[public menu] API unavailable or link not in the database; showing mock data.');
    return mock;
  }
  // End of temporary mock fallback.

  return null;
}
