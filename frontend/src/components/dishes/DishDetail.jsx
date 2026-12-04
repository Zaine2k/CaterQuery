import CourseIcon from '../ui/CourseIcon';
import SpiceMeter from '../ui/SpiceMeter';
import DishPhoto from './DishPhoto';
import FactList from '../ui/FactList';
import Modal from '../ui/Modal';
import TagBadges from './TagBadges';
import { pricePerGuestLabel } from '../../lib/format';
import { courseKey } from './courses';

// Popup with a dish's allergens, dietary tags and ingredients. `showPrice` adds the price per guest.
export default function DishDetail({ dish, tags, ingredients, onClose, showPrice = false }) {
  const names = (kind) => tags.filter((t) => t.kind === kind && dish.tagIds.includes(t.id)).map((t) => t.name);
  const allergens = names('allergen');
  const ingredientNames = ingredients.filter((i) => dish.ingredientIds.includes(i.id)).map((i) => i.name);
  const course = courseKey(dish);

  return (
    <Modal label={dish.name} onClose={onClose}>
      <DishPhoto dish={dish} />
      <h2>{dish.name}</h2>
      <div className="dish-detail-meta">
        {course && <CourseIcon course={course} size={18} withLabel />}
        <SpiceMeter level={dish.spiceLevel ?? 0} showLabel />
        {showPrice && <strong className="dish-price">{pricePerGuestLabel(dish.pricePerGuest)}</strong>}
      </div>
      {dish.description && <p>{dish.description}</p>}
      <TagBadges tagIds={dish.tagIds} tags={tags} />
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
