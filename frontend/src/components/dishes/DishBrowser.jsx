import { useState } from 'react';
import DishGrid from './DishGrid';
import TagFilter from './TagFilter';
import PillTabs from '../ui/PillTabs';
import SearchInput from '../ui/SearchInput';
import { courseKey } from './courses';
import { courseTabs } from './courseTabs';
import { filterDishes } from '../../lib/format';

// Search + diet/allergen filter + dish grid. Used by the dish list, menu builder and menus.
// byCourse: show one course at a time, so a form does not list every dish. Searching looks in all of them.
export default function DishBrowser({ dishes, tags, onSelect, isSelected, searchable = true, showPrice = false, actions, byCourse = false }) {
  const [filter, setFilter] = useState({ diet: [], free: [], search: '' });
  const [picked, setPicked] = useState(undefined); // undefined: not chosen yet, so the first course
  const [everything, ...courses] = courseTabs(dishes);
  const tabs = [...courses, everything];
  const course = picked === undefined ? tabs[0].id : picked;
  const inCourse = byCourse && course && !filter.search.trim() ? dishes.filter((d) => courseKey(d) === course) : dishes;
  const shown = filterDishes(inCourse, filter).sort((a, b) => a.name.localeCompare(b.name));

  return (
    <>
      {searchable && (
        <SearchInput placeholder="Search dishes" value={filter.search} onChange={(search) => setFilter({ ...filter, search })} />
      )}
      <TagFilter tags={tags} value={filter} onChange={setFilter} />
      {byCourse && !filter.search.trim() && <PillTabs label="Course" options={tabs} value={course} onChange={setPicked} />}
      <DishGrid dishes={shown} tags={tags} onSelect={onSelect} isSelected={isSelected} showPrice={showPrice} actions={actions} />
    </>
  );
}
