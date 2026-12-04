// Real backend calls for dish profiles, tags and ingredients (backend/src/routes/dishes.js).
import { http } from './http.js';

export const dishesApi = {
  // filters: { diet: [tagIds], free: [allergen tagIds], search }
  dishes({ diet = [], free = [], search = '' } = {}) {
    const params = new URLSearchParams();
    if (diet.length) params.set('diet', diet.join(','));
    if (free.length) params.set('free', free.join(','));
    if (search.trim()) params.set('search', search.trim());
    const qs = params.toString();
    return http('GET', `/dishes${qs ? `?${qs}` : ''}`);
  },
  dish: (id) => http('GET', `/dishes/${id}`),
  saveDish: (dish) => (dish.id ? http('PUT', `/dishes/${dish.id}`, dish) : http('POST', '/dishes', dish)),
  deleteDish: (id) => http('DELETE', `/dishes/${id}`),

  // [{ id, name, kind: 'diet' | 'allergen' }]. Allergen ids start at 1001.
  tags: () => http('GET', '/tags'),
  // [{ id, name, allergenIds }]
  ingredients: () => http('GET', '/ingredients'),
  // Returns the existing ingredient (unchanged) if the name is already taken.
  addIngredient: (name, allergenIds = []) => http('POST', '/ingredients', { name, allergenIds }),
};
