// Courses in the order a menu shows them: [KEY, section heading].
export const COURSES = [
  ['APPETIZER', 'Appetizers'],
  ['MAIN', 'Mains'],
  ['SIDE', 'Sides'],
  ['DESSERT', 'Desserts'],
  ['DRINK', 'Drinks'],
];

// 'Mains', 'main', 'MAIN' -> 'MAIN'. Anything unknown stays as given (upper-cased).
export const courseKey = (dish) => String(dish.course ?? '').trim().toUpperCase().replace(/S$/, '');

// Dishes grouped by course, each group in alphabetical order. Dishes with no known course
// go last, under "Other" (or "Menu" if no dish has a course). Empty groups are dropped.
export function groupByCourse(dishes) {
  const sorted = [...dishes].sort((a, b) => a.name.localeCompare(b.name));
  const groups = COURSES.map(([key, label]) => ({ key, label, dishes: sorted.filter((d) => courseKey(d) === key) }));
  const rest = sorted.filter((d) => !COURSES.some(([key]) => key === courseKey(d)));
  const anyCourse = groups.some((g) => g.dishes.length);
  groups.push({ key: 'OTHER', label: anyCourse ? 'Other' : 'Menu', dishes: rest });
  return groups.filter((g) => g.dishes.length);
}
