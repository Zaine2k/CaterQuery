import { Utensils } from 'lucide-react';
import DishCard from './DishCard';
import EmptyState from '../ui/EmptyState';

// Grid of dish cards. isSelected(dish) is optional. showPrice adds each dish's price per guest.
// actions(dish) is optional: buttons for the bottom of each card.
export default function DishGrid({ dishes, tags, onSelect, isSelected, showPrice = false, actions, empty = 'No dishes match these filters.' }) {
  if (!dishes.length) return <EmptyState icon={Utensils} title={empty} />;
  return (
    <div className="grid">
      {dishes.map((d) => (
        <DishCard key={d.id} dish={d} tags={tags} selected={isSelected?.(d)} showPrice={showPrice} onClick={() => onSelect(d)} actions={actions?.(d)} />
      ))}
    </div>
  );
}
