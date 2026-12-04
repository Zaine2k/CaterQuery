import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getPublicMenu } from '../api/publicMenu';
import { filterDishes, formatDate } from '../lib/format';
import { DishDetail, DishGrid, EmptyState, Loading, TagFilter } from '../components';
import './MenuPage.css';

// Brand fonts, loaded only when the public menu is opened.
const FONTS_URL =
  'https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600&family=Cormorant+Garamond:wght@700&family=Cormorant+SC:wght@700&display=swap';

function useMenuTheme() {
  useEffect(() => {
    if (!document.querySelector(`link[href="${FONTS_URL}"]`)) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = FONTS_URL;
      document.head.appendChild(link);
    }
    // Dark page background behind the menu (also shows when a phone overscrolls).
    const root = document.documentElement;
    const previous = root.style.background;
    root.style.background = '#131716';
    return () => {
      root.style.background = previous;
    };
  }, []);
}

// Courses, in the order they are shown.
const COURSES = [
  ['appetizer', 'Appetizers'],
  ['main', 'Mains'],
  ['side', 'Sides'],
  ['dessert', 'Desserts'],
  ['drink', 'Drinks'],
];

// TEMPORARY: the database has no course for a dish yet (a `course` column on `dish` has
// been requested from Divakar). Until the API sends dish.course, it comes from this map by
// dish name. Delete the map once the column exists.
const TEMP_COURSE_BY_NAME = {
  'Garden Salad': 'appetizer',
  'Garlic Butter Shrimp': 'appetizer',
  'Hummus Platter': 'appetizer',
  'Beef Stew': 'main',
  'Chicken Biryani': 'main',
  'Teriyaki Tofu Bowl': 'main',
  'Mashed Potatoes': 'side',
  'Almond Cake': 'dessert',
};

// 'Mains', 'main', 'MAIN' -> 'main'
const courseOf = (dish) =>
  String(dish.course ?? TEMP_COURSE_BY_NAME[dish.name] ?? '').trim().toLowerCase().replace(/s$/, '');

// Dishes grouped by course, each group in alphabetical order. Dishes with no known course
// go last, under "Other" (or "Menu" if no dish has a course).
function groupByCourse(dishes) {
  const sorted = [...dishes].sort((a, b) => a.name.localeCompare(b.name));
  const groups = COURSES.map(([key, label]) => ({ key, label, dishes: sorted.filter((d) => courseOf(d) === key) }));
  const rest = sorted.filter((d) => !COURSES.some(([key]) => key === courseOf(d)));
  const anyCourse = groups.some((g) => g.dishes.length);
  groups.push({ key: 'other', label: anyCourse ? 'Other' : 'Menu', dishes: rest });
  return groups.filter((g) => g.dishes.length);
}

// Filters on top, then one section per course. Tapping a dish opens its details.
function CourseMenu({ dishes, tags, ingredients }) {
  const [filter, setFilter] = useState({ diet: [], free: [] });
  const [open, setOpen] = useState(null);
  if (!dishes.length) return <EmptyState>No dishes on this menu yet.</EmptyState>;

  const groups = groupByCourse(filterDishes(dishes, filter));
  return (
    <>
      <TagFilter tags={tags} value={filter} onChange={setFilter} />
      {groups.length ? (
        groups.map((g) => (
          <section key={g.key} className="course" aria-labelledby={`course-${g.key}`}>
            <h2 id={`course-${g.key}`}>{g.label}</h2>
            <DishGrid dishes={g.dishes} tags={tags} onSelect={setOpen} />
          </section>
        ))
      ) : (
        <EmptyState>No dishes match these filters.</EmptyState>
      )}
      {open && <DishDetail dish={open} tags={tags} ingredients={ingredients} onClose={() => setOpen(null)} />}
    </>
  );
}

// Public page opened from an event's QR code. No sign-in required. View only.
export default function MenuPage() {
  const { token } = useParams();
  const [data, setData] = useState(undefined); // undefined: loading, null: invalid link
  const [failed, setFailed] = useState(false);
  useMenuTheme();

  useEffect(() => {
    let current = true;
    setData(undefined);
    setFailed(false);
    getPublicMenu(token)
      .then((menu) => current && setData(menu))
      .catch(() => current && setFailed(true));
    return () => {
      current = false;
    };
  }, [token]);

  return (
    <div className="qr-menu">
      <main className="menu-page">
        {failed ? (
          <p>Menu unavailable. Try again.</p>
        ) : data === undefined ? (
          <Loading />
        ) : data === null ? (
          <p>This menu link isn't valid.</p>
        ) : (
          <>
            <header className="menu-head">
              <h1>{data.event.name}</h1>
              <hr className="menu-rule" />
              <p className="muted">{formatDate(data.event.date)}{data.event.venue && ` · ${data.event.venue}`}</p>
            </header>
            <CourseMenu dishes={data.dishes} tags={data.tags} ingredients={data.ingredients} />
          </>
        )}
      </main>
    </div>
  );
}
