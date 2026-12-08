// The dietary needs of an event's guests: [{ tagId, guestCount }].

// 'Halal' for a diet, 'No nuts' for an allergen to avoid.
export const needLabel = (tag) => (tag.kind === 'allergen' ? `No ${tag.name.toLowerCase()}` : tag.name);

// Whether a dish suits one need. A dish with no ingredients entered never counts as free from
// an allergen. Same rule as get_menu_coverage in db/procedures.sql.
export const suits = (dish, tag) =>
  tag.kind === 'allergen'
    ? dish.ingredientIds.length > 0 && !dish.tagIds.includes(tag.id)
    : dish.tagIds.includes(tag.id);

// Counts the mains and dishes that suit each need, for a menu that has not been saved yet.
// Same shape as event.dietaryNeeds from the API.
export function coverNeeds(needs, dishes, tags) {
  return needs.flatMap((need) => {
    const tag = tags.find((t) => t.id === need.tagId);
    if (!tag) return [];
    const fits = dishes.filter((d) => suits(d, tag));
    return [{ ...need, name: tag.name, kind: tag.kind, dishes: fits.length, mains: fits.filter((d) => d.course === 'MAIN').length }];
  });
}
