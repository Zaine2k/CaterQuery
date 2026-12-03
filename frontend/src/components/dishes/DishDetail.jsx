import DishPhoto from './DishPhoto';
import FactList from '../ui/FactList';
import Modal from '../ui/Modal';

// Popup with a dish's allergens, dietary tags and ingredients.
export default function DishDetail({ dish, tags, ingredients, onClose }) {
  const names = (kind) => tags.filter((t) => t.kind === kind && dish.tagIds.includes(t.id)).map((t) => t.name);
  const allergens = names('allergen');
  const ingredientNames = ingredients.filter((i) => dish.ingredientIds.includes(i.id)).map((i) => i.name);

  return (
    <Modal label={dish.name} onClose={onClose}>
      <DishPhoto dish={dish} />
      <h2>{dish.name}</h2>
      {dish.description && <p>{dish.description}</p>}
      <FactList
        items={[
          ['Contains', allergens.join(', ') || 'No listed allergens', { warn: allergens.length > 0 }],
          ['Dietary', names('diet').join(', ') || '—'],
          ['Ingredients', ingredientNames.join(', ') || '—'],
        ]}
      />
    </Modal>
  );
}
