import { useState } from 'react';
import DishGrid from './DishGrid';
import TagFilter from './TagFilter';
import SearchInput from '../ui/SearchInput';
import { filterDishes } from '../../lib/format';

// Search + diet/allergen filter + dish grid. Used by the dish list, menu builder and menus.
export default function DishBrowser({ dishes, tags, onSelect, isSelected, searchable = true, showPrice = false }) {
  const [filter, setFilter] = useState({ diet: [], free: [], search: '' });
  const shown = filterDishes(dishes, filter).sort((a, b) => a.name.localeCompare(b.name));

  return (
    <>
      {searchable && (
        <SearchInput placeholder="Search dishes" value={filter.search} onChange={(search) => setFilter({ ...filter, search })} />
      )}
      <TagFilter tags={tags} value={filter} onChange={setFilter} />
      <DishGrid dishes={shown} tags={tags} onSelect={onSelect} isSelected={isSelected} showPrice={showPrice} />
    </>
  );
}
