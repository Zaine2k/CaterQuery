// The app's data calls. Dishes, events, staff and clients come from the Express API
// (dishes.js, events.js). What is left below still runs on localStorage mock data:
// login and users, plus the mock menu the QR page falls back to.
import seed from './mockData.js';
import { eventsApi } from './events.js';
import { dishesApi } from './dishes.js';

const KEY = 'caterquery-data-v2';
let db = JSON.parse(localStorage.getItem(KEY) || 'null') ?? structuredClone(seed);

const persist = () => localStorage.setItem(KEY, JSON.stringify(db));
const respond = (value) => new Promise((r) => setTimeout(() => r(structuredClone(value)), 80));
const fail = (message) => Promise.reject(new Error(message));

export const api = {
  login(email, password) {
    const user = db.users.find((u) => u.email === email.trim().toLowerCase());
    return user && password === 'password' ? respond(user) : fail('Invalid email or password');
  },

  users: (role) => respond(role ? db.users.filter((u) => u.role === role) : db.users),

  ...dishesApi,
  ...eventsApi,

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
