// The app's data calls. Login, dishes, events, staff and clients come from the Express API
// (auth.js, dishes.js, events.js, client.js). What is left below still runs on localStorage mock data:
// the mock menu the QR page falls back to.
import seed from './mockData.js';
import { eventsApi } from './events.js';
import { dishesApi } from './dishes.js';
import { authApi } from './auth.js';
import { clientApi } from './client.js';

const KEY = 'caterquery-data-v2';
let db = JSON.parse(localStorage.getItem(KEY) || 'null') ?? structuredClone(seed);

const persist = () => localStorage.setItem(KEY, JSON.stringify(db));
const respond = (value) => new Promise((r) => setTimeout(() => r(structuredClone(value)), 80));

export const api = {
  ...authApi,
  ...dishesApi,
  ...eventsApi,
  ...clientApi,

  // Public menu lookup used by the QR code page.
  menu(token) {
    const event = db.events.find((e) => e.qrToken === token);
    if (!event) return respond(null);
    const { name, date, venue } = event;
    return respond({
      event: { name, date, venue },
      dishes: db.dishes.filter((d) => event.dishIds.includes(d.id)),
      tags: db.tags,
      ingredients: db.ingredients,
    });
  },

  resetDemo() {
    db = structuredClone(seed);
    persist();
  },
};
