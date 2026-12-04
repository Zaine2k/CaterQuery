import DishPhoto from './DishPhoto';
import TagBadges from './TagBadges';

// Clickable dish summary: name, description and tags on the left, photo on the right.
// `selected` highlights it (used by the menu builder).
export default function DishCard({ dish, tags, onClick, selected }) {
  return (
    <div className={`dish-card ${selected ? 'selected' : ''}`}>
      <button type="button" className="dish-main" onClick={onClick} aria-pressed={selected}>
        <div className="dish-body">
          <strong>{dish.name}</strong>
          {dish.description && <p className="muted clamp">{dish.description}</p>}
          <TagBadges tagIds={dish.tagIds} tags={tags} />
        </div>
        <DishPhoto dish={dish} />
      </button>
    </div>
  );
}
