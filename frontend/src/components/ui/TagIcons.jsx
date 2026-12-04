import { Leaf, Moon, Star, Check, Nut, Milk, Wheat, Egg, Shrimp, Bean, Sprout, TriangleAlert } from 'lucide-react';

const DIET = { vegan: Leaf, vegetarian: Leaf, halal: Moon, kosher: Star };
const ALLERGEN = {
  nuts: Nut, 'tree nuts': Nut, peanuts: Nut, dairy: Milk, milk: Milk, gluten: Wheat, wheat: Wheat,
  eggs: Egg, egg: Egg, shellfish: Shrimp, soy: Bean, sesame: Sprout,
};
const key = (n) => String(n || '').trim().toLowerCase();

export function DietIcon({ name, size = 16 }) {
  const Icon = DIET[key(name)] || Check;
  return <Icon className="tag-icon diet" size={size} strokeWidth={2} aria-hidden="true" />;
}

export function AllergenIcon({ name, size = 16 }) {
  const Icon = ALLERGEN[key(name)] || TriangleAlert;
  return <Icon className="tag-icon allergen" size={size} strokeWidth={2} aria-hidden="true" />;
}
