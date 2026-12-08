import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getPublicMenu } from '../api/publicMenu';
import { filterDishes, formatDate, photoAt, toggle } from '../lib/format';
import { DishDetail, DishGrid, EmptyState, Loading, LogoMark } from '../components';
import '../styles/pages-extras.css';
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
// the screen, with a tab under it that opens the bar into a list of every tag; on wider screens
// a column to the left of the dishes, and the tab is hidden (see MenuPage.css).
// While the bar is one row, an arrow shows at each end that has tags scrolled out of view;
// tapping it slides the bar that way (swiping still works too).
function MenuFilters({ tags, value, onChange }) {
  const [expanded, setExpanded] = useState(false);
  const [more, setMore] = useState({ left: false, right: false });
  const listRef = useRef(null);
  const active = value.diet.length + value.free.length > 0;

  // Which ends have hidden tags. Checked on scroll, when the bar changes size, and when its
  // contents change (opening or closing the list, the Clear button coming and going).
  useEffect(() => {
    const list = listRef.current;
    if (!list) return undefined;
    const update = () => {
      const scrollable = !expanded && list.scrollWidth > list.clientWidth;
      setMore({
        left: scrollable && list.scrollLeft > 1,
        right: scrollable && list.scrollLeft + list.clientWidth < list.scrollWidth - 1,
      });
    };
    update();
    list.addEventListener('scroll', update, { passive: true });
    const resize = new ResizeObserver(update);
    resize.observe(list);
    return () => {
      list.removeEventListener('scroll', update);
      resize.disconnect();
    };
  }, [expanded, tags, active]);

  // Slide most of a screen's width, so the last tag partly in view stays in view
  const slide = (direction) => {
    const list = listRef.current;
    list.scrollBy({ left: direction * list.clientWidth * 0.7, behavior: 'smooth' });
  };

  return (
    <aside className={`menu-filters${expanded ? ' expanded' : ''}`} aria-label="Filter dishes">
      {/* Out of the tab order: keyboard users reach every tag with Tab, which scrolls it into view */}
      {more.left && (
        <button type="button" className="filter-scroll left" tabIndex={-1} aria-hidden="true" onClick={() => slide(-1)}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
          <path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        </button>
      )}
      {more.right && (
        <button type="button" className="filter-scroll right" tabIndex={-1} aria-hidden="true" onClick={() => slide(1)}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
          <path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        </button>
      )}
      <div className="menu-filters-list" id="menu-filters-list" ref={listRef}>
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
      </div>
      <button
        type="button"
        className="filter-toggle"
        aria-expanded={expanded}
        aria-controls="menu-filters-list"
        aria-label={expanded ? 'Show filters in one row' : 'Show all filters'}
        onClick={() => setExpanded((e) => !e)}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </aside>
  );
}

// The loaded menu: filters, the event header, then one section per course. Tapping a dish
// opens its details. These are siblings so MenuPage.css can place them per screen size:
// on phones the filter bar sits above the event title, on wider screens beside the dishes.
function CourseMenu({ event, dishes, tags, ingredients }) {
  const [filter, setFilter] = useState({ diet: [], free: [] });
  const [open, setOpen] = useState(null);

  const groups = groupByCourse(filterDishes(dishes, filter));
  const plates = dishes.filter((d) => d.photoUrl && courseOf(d) !== 'drink').slice(0, 4);
  return (
    <div className="menu-body">
      {dishes.length > 0 && <MenuFilters tags={tags} value={filter} onChange={setFilter} />}
      <header className="menu-head">
        {/* Plates of this event's food in the corners, like the homepage */}
        <div className="menu-plates" aria-hidden="true">
          {plates.map((d) => <img key={d.id} src={photoAt(d, 330).photoUrl} alt="" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />)}
        </div>
        <h1>{event.name}</h1>
        <hr className="menu-rule" />
        <p className="muted">{formatDate(event.date)}{event.venue && ` · ${event.venue}`}</p>
      </header>
      <p className="menu-label">Event menu</p>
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

// Public page opened from an event's QR code. No sign-in required. View only, and never shows prices.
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
