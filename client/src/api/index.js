// Mock API backed by localStorage. Replace these bodies with fetch('/api/...')
// calls once the Express endpoints exist; the function signatures stay the same.
import seed from './mockData.js';

const KEY = 'caterquery-data-v1';
let db = JSON.parse(localStorage.getItem(KEY) || 'null') ?? structuredClone(seed);

const persist = () => localStorage.setItem(KEY, JSON.stringify(db));
const respond = (value) => new Promise((r) => setTimeout(() => r(structuredClone(value)), 80));
const fail = (message) => Promise.reject(new Error(message));
const nextId = (list) => Math.max(0, ...list.map((x) => x.id)) + 1;
const find = (list, id) => list.find((x) => x.id === Number(id));

function upsert(list, item) {
  if (item.id) {
    const i = list.findIndex((x) => x.id === item.id);
    list[i] = item;
  } else {
    item = { ...item, id: nextId(list) };
    list.push(item);
  }
  persist();
  return respond(item);
}

export const api = {
  login(email, password) {
    const user = db.users.find((u) => u.email === email.trim().toLowerCase());
    return user && password === 'password' ? respond(user) : fail('Invalid email or password');
  },

  users: (role) => respond(role ? db.users.filter((u) => u.role === role) : db.users),
  tags: () => respond(db.tags),
  ingredients: () => respond(db.ingredients),
  addIngredient(name) {
    const existing = db.ingredients.find((i) => i.name.toLowerCase() === name.toLowerCase());
    return existing ? respond(existing) : upsert(db.ingredients, { name });
  },

  dishes: () => respond(db.dishes),
  dish: (id) => respond(find(db.dishes, id) ?? null),
  saveDish: (dish) => upsert(db.dishes, dish),
  deleteDish(id) {
    const used = db.events.filter((e) => e.dishIds.includes(Number(id))).length;
    if (used) return fail(`This dish is on ${used} event menu${used > 1 ? 's' : ''}. Remove it from those first.`);
    db.dishes = db.dishes.filter((d) => d.id !== Number(id));
    persist();
    return respond(true);
  },

  events: () => respond(db.events),
  event: (id) => respond(find(db.events, id) ?? null),
  saveEvent: (event) => upsert(db.events, { qrToken: crypto.randomUUID(), ...event }),
  deleteEvent(id) {
    db.events = db.events.filter((e) => e.id !== Number(id));
    persist();
    return respond(true);
  },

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
