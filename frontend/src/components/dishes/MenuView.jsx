import { useState } from 'react';
import CourseIcon from '../ui/CourseIcon';
import DishDetail from './DishDetail';
import DishGrid from './DishGrid';
import TagFilter from './TagFilter';
import EmptyState from '../ui/EmptyState';
import { filterDishes } from '../../lib/format';
import { groupByCourse } from './courses';
import { UtensilsCrossed } from 'lucide-react';

// Read-only, filterable menu: one section per course, and tapping a dish opens its details.
// showPrice adds the price per guest (admins, and the client the event belongs to; never staff or the public).
export default function MenuView({ dishes, tags, ingredients, showPrice = false }) {
  const [filter, setFilter] = useState({ diet: [], free: [] });
  const [open, setOpen] = useState(null);
  if (!dishes.length) return <EmptyState icon={UtensilsCrossed} title="No dishes on this menu yet" />;

  const groups = groupByCourse(filterDishes(dishes, filter));
  return (
    <>
      <TagFilter tags={tags} value={filter} onChange={setFilter} />
      {groups.length ? (
        groups.map((g) => (
          <section key={g.key} className="course" aria-labelledby={`course-${g.key}`}>
            <h2 id={`course-${g.key}`}>
              {g.key !== 'OTHER' && <CourseIcon course={g.key} size={22} />}
              {g.label}
            </h2>
            <DishGrid dishes={g.dishes} tags={tags} onSelect={setOpen} showPrice={showPrice} />
          </section>
        ))
      ) : (
        <EmptyState icon={UtensilsCrossed} title="No dishes match these filters" />
      )}
      {open && <DishDetail dish={open} tags={tags} ingredients={ingredients} showPrice={showPrice} onClose={() => setOpen(null)} />}
    </>
  );
}
