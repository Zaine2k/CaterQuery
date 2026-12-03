import { useState } from 'react';
import DishBrowser from './DishBrowser';
import DishDetail from './DishDetail';
import EmptyState from '../ui/EmptyState';

// Read-only, filterable menu where tapping a dish opens its details.
export default function MenuView({ dishes, tags, ingredients }) {
  const [open, setOpen] = useState(null);
  if (!dishes.length) return <EmptyState>No dishes on this menu yet.</EmptyState>;

  return (
    <>
      <DishBrowser dishes={dishes} tags={tags} onSelect={setOpen} searchable={false} />
      {open && <DishDetail dish={open} tags={tags} ingredients={ingredients} onClose={() => setOpen(null)} />}
    </>
  );
}
