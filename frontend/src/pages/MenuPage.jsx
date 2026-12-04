import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getPublicMenu } from '../api/publicMenu';
import { filterDishes, formatDate, toggle } from '../lib/format';
import { DishDetail, DishGrid, EmptyState, Loading, LogoMark } from '../components';
import './MenuPage.css';

// Courses, in the order they are shown.
const COURSES = [
  ['appetizer', 'Appetizers'],
  ['main', 'Mains'],
  ['side', 'Sides'],
  ['dessert', 'Desserts'],
  ['drink', 'Drinks'],
];

// 'Mains', 'main', 'MAIN' -> 'main'
const courseOf = (dish) =>
  String(dish.course ?? '').trim().toLowerCase().replace(/s$/, '');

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

// One group of filters ("Diet" or "Free from"): a label, then a text button per tag.
function FilterSet({ id, label, kind, options, value, onChange }) {
  return (
    <div className={`filter-set ${kind}`} role="group" aria-labelledby={id}>
      <span id={id} className="filter-set-label">{label}</span>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          className="filter-item"
          aria-pressed={value.includes(o.id)}
          onClick={() => onChange(toggle(value, o.id))}
        >
          {o.name}
        </button>
      ))}
    </div>
  );
}

// Diet and Free from filters. On phones a bar that slides sideways and sticks to the top of
// the screen; on wider screens a column to the left of the dishes (see MenuPage.css).
function MenuFilters({ tags, value, onChange }) {
  const active = value.diet.length + value.free.length > 0;
  return (
    <aside className="menu-filters" aria-label="Filter dishes">
      <FilterSet
        id="filter-diet"
        label="Diet"
        kind="diet"
        options={tags.filter((t) => t.kind === 'diet')}
        value={value.diet}
        onChange={(diet) => onChange({ ...value, diet })}
      />
      <FilterSet
        id="filter-free"
        label="Free from"
        kind="free"
        options={tags.filter((t) => t.kind === 'allergen')}
        value={value.free}
        onChange={(free) => onChange({ ...value, free })}
      />
      {active && (
        <button type="button" className="filter-clear" onClick={() => onChange({ ...value, diet: [], free: [] })}>
          Clear
        </button>
      )}
    </aside>
  );
}

// The loaded menu: filters, the event header, then one section per course. Tapping a dish
// opens its details. All three are siblings so MenuPage.css can place them per screen size:
// on phones the filter bar sits above the event title, on wider screens beside the dishes.
function CourseMenu({ event, dishes, tags, ingredients }) {
  const [filter, setFilter] = useState({ diet: [], free: [] });
  const [open, setOpen] = useState(null);

  const groups = groupByCourse(filterDishes(dishes, filter));
  return (
    <div className="menu-body">
      {dishes.length > 0 && <MenuFilters tags={tags} value={filter} onChange={setFilter} />}
      <header className="menu-head">
        <h1>{event.name}</h1>
        <hr className="menu-rule" />
        <p className="muted">{formatDate(event.date)}{event.venue && ` · ${event.venue}`}</p>
      </header>
      <div className="menu-courses">
        {!dishes.length ? (
          <EmptyState>No dishes on this menu yet.</EmptyState>
        ) : groups.length ? (
          groups.map((g) => (
            <section key={g.key} className="course" aria-labelledby={`course-${g.key}`}>
              <h2 id={`course-${g.key}`}>{g.label}</h2>
              <DishGrid dishes={g.dishes} tags={tags} onSelect={setOpen} />
            </section>
          ))
        ) : (
          <EmptyState>No dishes match these filters.</EmptyState>
        )}
      </div>
      {open && <DishDetail dish={open} tags={tags} ingredients={ingredients} onClose={() => setOpen(null)} />}
    </div>
  );
}

// Public page opened from an event's QR code. No sign-in required. View only.
export default function MenuPage() {
  const { token } = useParams();
  const [data, setData] = useState(undefined); // undefined: loading, null: invalid link
  const [failed, setFailed] = useState(false);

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
      {/* Wordmark only: the signed-in app's logo links to a sign-in page guests can't use */}
      <header className="topbar">
        <span className="brand brand-logo">
          <LogoMark width={40} label="" />
          <span className="brand-word">Cater<span>Query</span></span>
        </span>
      </header>
      <main className="menu-page">
        {failed ? (
          <p>Menu unavailable. Try again.</p>
        ) : data === undefined ? (
          <Loading />
        ) : data === null ? (
          <p>This menu link isn't valid.</p>
        ) : (
          <CourseMenu event={data.event} dishes={data.dishes} tags={data.tags} ingredients={data.ingredients} />
        )}
      </main>
    </div>
  );
}
