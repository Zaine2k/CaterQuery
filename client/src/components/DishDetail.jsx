import { useEffect } from 'react';
import { DishPhoto } from './DishCard';

export default function DishDetail({ dish, tags, ingredients, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const names = (kind) => tags.filter((t) => t.kind === kind && dish.tagIds.includes(t.id)).map((t) => t.name);
  const allergens = names('allergen');
  const diet = names('diet');
  const ingredientNames = ingredients.filter((i) => dish.ingredientIds.includes(i.id)).map((i) => i.name);

  return (
    <div className="backdrop" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={dish.name} onClick={(e) => e.stopPropagation()}>
        <button className="close" onClick={onClose} aria-label="Close">×</button>
        <DishPhoto dish={dish} />
        <h2>{dish.name}</h2>
        {dish.description && <p>{dish.description}</p>}
        <dl className="facts">
          <dt>Contains</dt>
          <dd className={allergens.length ? 'warn' : ''}>{allergens.join(', ') || 'No listed allergens'}</dd>
          <dt>Dietary</dt>
          <dd>{diet.join(', ') || '—'}</dd>
          <dt>Ingredients</dt>
          <dd>{ingredientNames.join(', ') || '—'}</dd>
        </dl>
      </div>
    </div>
  );
}
