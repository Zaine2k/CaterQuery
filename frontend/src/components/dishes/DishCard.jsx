import CourseIcon from '../ui/CourseIcon';
import SpiceMeter from '../ui/SpiceMeter';
import DishPhoto from './DishPhoto';
import TagBadges from './TagBadges';
import { pricePerGuestLabel } from '../../lib/format';
import { courseKey } from './courses';

// Clickable dish summary: name, description and tags on the left, photo on the right.
// `selected` highlights it (used by the menu builder). `showPrice` adds the price per guest
// (admins, and a client looking at their own event). `actions` go in a row under the card's content.
export default function DishCard({ dish, tags, onClick, selected, showPrice = false, actions }) {
  const course = courseKey(dish);
  const spiced = Number(dish.spiceLevel) > 0;
  const hasMeta = showPrice || spiced;
  return (
    <div className={`dish-card ${selected ? 'selected' : ''}`}>
      <button type="button" className="dish-main" onClick={onClick} aria-pressed={selected}>
        <div className={`dish-body ${hasMeta ? 'has-meta' : ''}`}>
          <div className="dish-title">
            {course && <CourseIcon course={course} size={16} />}
            <strong>{dish.name}</strong>
          </div>
          {hasMeta && (
            <div className="dish-meta">
              {showPrice && <span className="dish-price">{pricePerGuestLabel(dish.pricePerGuest)}</span>}
              {spiced && <SpiceMeter level={dish.spiceLevel} />}
            </div>
          )}
          {dish.description ? <p className="muted clamp">{dish.description}</p> : <span />}
          <TagBadges tagIds={dish.tagIds} tags={tags} />
        </div>
        <DishPhoto dish={dish} />
      </button>
      {actions && <div className="dish-actions">{actions}</div>}
    </div>
  );
}
