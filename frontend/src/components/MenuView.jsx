import { useState } from 'react';
import DishCard from './DishCard';
import DishDetail from './DishDetail';
import TagFilter from './TagFilter';
import { filterDishes } from '../lib/format';

// Filterable menu grid with a dish detail popup. Shared by staff, admin, client and the QR page.
export default function MenuView({ dishes, tags, ingredients }) {
  const [filter, setFilter] = useState({ diet: [], free: [] });
  const [open, setOpen] = useState(null);
  const shown = filterDishes(dishes, filter);

  if (!dishes.length) return <p className="muted">No dishes on this menu yet.</p>;

  return (
    <>
      <TagFilter tags={tags} value={filter} onChange={setFilter} />
      <div className="grid">
        {shown.map((d) => (
          <DishCard key={d.id} dish={d} tags={tags} onClick={() => setOpen(d)} />
        ))}
      </div>
      {!shown.length && <p className="muted">No dishes match these filters.</p>}
      {open && <DishDetail dish={open} tags={tags} ingredients={ingredients} onClose={() => setOpen(null)} />}
    </>
  );
}
