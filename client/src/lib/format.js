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
