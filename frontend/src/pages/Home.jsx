import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LayoutDashboard, SlidersHorizontal } from 'lucide-react';
import { getPublicDishes } from '../api/publicMenu';
import { useAuth } from '../lib/auth';
import { suits } from '../lib/dietary';
import { photoAt, toggle } from '../lib/format';
import {
  AllergenIcon, Button, ButtonLink, DietIcon, DishDetail, DishPhoto, EmptyState, Loading, LogoMark, PillTabs, ProfileMenu, SearchInput,
  SpiceMeter, TextButton,
} from '../components';
import { courseKey, groupByCourse } from '../components/dishes/courses';
import { courseTabs } from '../components/dishes/courseTabs';
import './Home.css';

const FIRST = 9;
const SPICE = [[0, 'Not spicy'], [1, 'Mild'], [2, 'Medium'], [3, 'Hot']];
const NO_FILTERS = { tags: [], spice: [] };

// One dish from each course in turn, so the first cards show the whole range.
function mixCourses(dishes) {
  const groups = groupByCourse(dishes).map((g) => g.dishes);
  const longest = Math.max(0, ...groups.map((g) => g.length));
  return Array.from({ length: longest }, (_, i) => groups.map((g) => g[i]).filter(Boolean)).flat();
}

// Photo on top, then the name. `note` is a line under the name.
function FoodCard({ dish, note, onOpen }) {
  return (
    <button type="button" className="food-card" onClick={() => onOpen(dish)}>
      <span className="food-photo"><DishPhoto dish={photoAt(dish, 500)} /></span>
      <span className="food-name">{dish.name}</span>
      {note && <span className="food-note">{note}</span>}
      <SpiceMeter level={dish.spiceLevel ?? 0} />
    </button>
  );
}

// The dishes on the most event menus.
function Popular({ dishes, onOpen }) {
  const top = dishes
    .filter((d) => d.timesChosen > 0)
    .sort((a, b) => b.timesChosen - a.timesChosen || a.name.localeCompare(b.name))
    .slice(0, 4);
  if (!top.length) return null;
  return (
    <section id="popular" className="home-section" aria-labelledby="popular-title">
      <h2 id="popular-title">Popular dishes</h2>
      <ul className="popular-row">
        {top.map((d) => (
          <li key={d.id}>
            <FoodCard dish={d} onOpen={onOpen} note={`On ${d.timesChosen} event ${d.timesChosen === 1 ? 'menu' : 'menus'}`} />
          </li>
        ))}
      </ul>
    </section>
  );
}

// One titled group of checkboxes. options: [{ id, label, icon }]
function FilterGroup({ title, options, value, onChange }) {
  return (
    <fieldset>
      <legend>{title}</legend>
      <div className="filter-options">
        {options.map((o) => (
          <label key={o.id}>
            <input type="checkbox" checked={value.includes(o.id)} onChange={() => onChange(toggle(value, o.id))} />
            {o.icon}
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

// Every dish, narrowed by course, search, and what the guests need. On phones the filters
// open from a button; on wider screens they stay beside the dishes.
function Menu({ dishes, tags, onOpen }) {
  const [course, setCourse] = useState(null);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState(NO_FILTERS);
  const [showFilters, setShowFilters] = useState(false);
  const [all, setAll] = useState(false);

  const count = filters.tags.length + filters.spice.length;
  const needs = tags.filter((t) => filters.tags.includes(t.id));
  const q = search.trim().toLowerCase();
  const found = mixCourses(dishes.filter((d) =>
    (!course || courseKey(d) === course)
    && (!q || d.name.toLowerCase().includes(q))
    && needs.every((t) => suits(d, t))
    && (!filters.spice.length || filters.spice.includes(d.spiceLevel ?? 0))));
  const shown = all ? found : found.slice(0, FIRST);

  const options = (kind, Icon) =>
    tags.filter((t) => t.kind === kind).map((t) => ({ id: t.id, label: t.name, icon: <Icon name={t.name} size={18} /> }));
  const setTags = (ids) => setFilters({ ...filters, tags: ids });

  return (
    <section id="menu" className="home-section" aria-labelledby="menu-title">
      <h2 id="menu-title">What do your guests need?</h2>
      <PillTabs label="Course" options={courseTabs(dishes)} value={course} onChange={setCourse} />
      <div className="menu-layout">
        <div className={`home-filters${showFilters ? ' open' : ''}`}>
          <SearchInput value={search} onChange={setSearch} placeholder="Search dishes" />
          <Button className="filters-toggle" aria-expanded={showFilters} aria-controls="home-filters" onClick={() => setShowFilters(!showFilters)}>
            <SlidersHorizontal size={18} aria-hidden="true" />{count ? `Filters (${count})` : 'Filters'}
          </Button>
          <div id="home-filters" className="filters-body">
            <FilterGroup title="Diet" options={options('diet', DietIcon)} value={filters.tags} onChange={setTags} />
            <FilterGroup title="Free from" options={options('allergen', AllergenIcon)} value={filters.tags} onChange={setTags} />
            <FilterGroup
              title="Spice"
              options={SPICE.map(([id, label]) => ({ id, label, icon: <SpiceMeter level={id} /> }))}
              value={filters.spice}
              onChange={(spice) => setFilters({ ...filters, spice })}
            />
          </div>
        </div>
        <div className="menu-results">
          <p className="results-line" role="status">
            {found.length} {found.length === 1 ? 'dish' : 'dishes'}
            {count > 0 && <TextButton onClick={() => setFilters(NO_FILTERS)}>Clear filters</TextButton>}
          </p>
          {found.length ? (
            <ul className="food-grid">
              {shown.map((d) => <li key={d.id}><FoodCard dish={d} onOpen={onOpen} /></li>)}
            </ul>
          ) : (
            <EmptyState>No dish fits all of these. Tell us when you book and we will plan around it.</EmptyState>
          )}
          {found.length > FIRST && (
            <Button onClick={() => setAll(!all)}>{all ? 'Show fewer dishes' : `Show all ${found.length} dishes`}</Button>
          )}
        </div>
      </div>
    </section>
  );
}

// Homepage for everyone. Signed-in users also get a Dashboard button and their profile menu.
export default function Home() {
  const { user } = useAuth();
  const [menu, setMenu] = useState(null); // stays null if the dishes cannot be loaded; the rest of the page still works
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(null);

  useEffect(() => {
    getPublicDishes().then(setMenu).catch(() => setFailed(true));
  }, []);

  // Clients book straight away. Visitors sign up (or in) first, then land on the booking form.
  const canBook = !user || user.role === 'client';
  const book = user
    ? <ButtonLink to="/bookings/new" variant="primary">Book an event</ButtonLink>
    : <ButtonLink to="/register" state={{ from: '/bookings/new' }} variant="primary">Book an event</ButtonLink>;

  const dishes = menu?.dishes ?? [];
  const plates = mixCourses(dishes.filter((d) => d.photoUrl && courseKey(d) !== 'DRINK')).slice(0, 6);

  return (
    <div className="home">
      <header className="topbar">
        <span className="brand brand-logo">
          <LogoMark width={44} label="" />
          <span className="brand-word">Cater<span>Query</span></span>
        </span>
        {dishes.length > 0 && (
          <nav aria-label="On this page">
            <a href="#menu">Menu</a>
            <a href="#booking">How booking works</a>
          </nav>
        )}
        <div className="actions push">
          {user ? (
            <>
              <ButtonLink to="/events" variant="primary"><LayoutDashboard size={18} aria-hidden="true" />Dashboard</ButtonLink>
              <ProfileMenu />
            </>
          ) : (
            <>
              <ButtonLink to="/login">Sign in</ButtonLink>
              <ButtonLink to="/register" variant="primary">Sign up</ButtonLink>
            </>
          )}
        </div>
      </header>

      <section className="hero">
        <div className="hero-plates" aria-hidden="true">
          {/* Each plate slides onto the table once its photo has loaded (see .served in Home.css) */}
          {plates.map((d) => (
            <img
              key={d.id} src={photoAt(d, 500).photoUrl} alt=""
              onLoad={(e) => e.currentTarget.classList.add('served')}
              onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
            />
          ))}
        </div>
        <div className="hero-text">
          <LogoMark width={150} bg="var(--hero)" label="" />
          <h1 className="brand">Cater<span>Query</span></h1>
          <div className="actions">
            {canBook ? book : <ButtonLink to="/events" variant="primary">Go to dashboard</ButtonLink>}
            {dishes.length > 0 && <a className="btn" href="#menu">See the menu</a>}
          </div>
        </div>
      </section>

      <main>
        {!menu && !failed && <Loading rows={3} />}
        <Popular dishes={dishes} onOpen={setOpen} />
        {dishes.length > 0 && <Menu dishes={dishes} tags={menu.tags} onOpen={setOpen} />}

        <section id="booking" className="home-section" aria-labelledby="booking-title">
          <h2 id="booking-title">How booking works</h2>
          <ol className="steps">
            <li><strong>Send a request</strong>Tell us the date and place, pick the dishes you like, and add your guests' dietary needs.</li>
            <li><strong>We plan the menu</strong>Once we approve your event, see its dishes and cost in your account.</li>
            <li><strong>Guests scan and eat</strong>A QR code on the table opens the menu, with ingredients and allergens.</li>
          </ol>
          {canBook && book}
        </section>
      </main>

      <footer className="home-footer">
        <span className="brand brand-logo">
          <LogoMark width={40} label="" />
          <span className="brand-word">Cater<span>Query</span></span>
        </span>
        <nav aria-label="Account">
          {user ? (
            <>
              <Link to="/events">Dashboard</Link>
              <Link to="/account">My account</Link>
            </>
          ) : (
            <>
              <Link to="/login">Sign in</Link>
              <Link to="/register">Create an account</Link>
            </>
          )}
        </nav>
      </footer>
      {open && <DishDetail dish={open} tags={menu.tags} ingredients={menu.ingredients} onClose={() => setOpen(null)} />}
    </div>
  );
}
