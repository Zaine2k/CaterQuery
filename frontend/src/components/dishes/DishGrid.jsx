import DishCard from './DishCard';
import EmptyState from '../ui/EmptyState';

// Grid of dish cards. isSelected(dish) is optional.
export default function DishGrid({ dishes, tags, onSelect, isSelected, empty = 'No dishes match these filters.' }) {
  if (!dishes.length) return <EmptyState>{empty}</EmptyState>;
  return (
    <div className="grid">
      {dishes.map((d) => (
        <DishCard key={d.id} dish={d} tags={tags} selected={isSelected?.(d)} onClick={() => onSelect(d)} />
      ))}
    </div>
  );
}
