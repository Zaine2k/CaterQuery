import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { filterDishes, toggle } from '../lib/format';
import Chip from '../components/Chip';
import DishCard from '../components/DishCard';
import Loading from '../components/Loading';
import TagFilter from '../components/TagFilter';

const EMPTY = { name: '', clientId: '', date: '', venue: '', guestCount: '', dishIds: [], staffIds: [] };

export default function EventForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(null);
  const [ref, setRef] = useState(null);
  const [filter, setFilter] = useState({ diet: [], free: [], search: '' });
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([id ? api.event(id) : EMPTY, api.dishes(), api.tags(), api.users()]).then(([event, dishes, tags, users]) => {
      setForm(event ?? EMPTY);
      setRef({
        dishes,
        tags,
        clients: users.filter((u) => u.role === 'client'),
        staff: users.filter((u) => u.role === 'staff'),
      });
    });
  }, [id]);

  if (!form) return <Loading />;

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const shown = filterDishes(ref.dishes, filter);
  const selected = ref.dishes.filter((d) => form.dishIds.includes(d.id));

  async function save(e) {
    e.preventDefault();
    setError('');
    try {
      const saved = await api.saveEvent({ ...form, clientId: Number(form.clientId), guestCount: Number(form.guestCount) });
      navigate(`/events/${saved.id}`);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form onSubmit={save} className="stack">
      <Link to={id ? `/events/${id}` : '/events'} className="back">← Back</Link>
      <h1>{id ? 'Edit event' : 'New event'}</h1>

      <section className="card form-grid">
        <label className="span-2">
          Event name
          <input value={form.name} onChange={set('name')} required />
        </label>
        <label>
          Client
          <select value={form.clientId} onChange={set('clientId')} required>
            <option value="" disabled>Select a client</option>
            {ref.clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label>
          Date
          <input type="date" value={form.date} onChange={set('date')} required />
        </label>
        <label>
          Venue
          <input value={form.venue} onChange={set('venue')} required />
        </label>
        <label>
          Expected guests
          <input type="number" min="1" value={form.guestCount} onChange={set('guestCount')} required />
        </label>
      </section>

      <section className="card stack">
        <h2>Staff</h2>
        <div className="chip-row">
          {ref.staff.map((s) => (
            <Chip key={s.id} on={form.staffIds.includes(s.id)} onClick={() => setForm({ ...form, staffIds: toggle(form.staffIds, s.id) })}>
              {s.name}
            </Chip>
          ))}
        </div>
      </section>

      <section className="card stack">
        <h2>Menu <span className="muted">({selected.length} selected)</span></h2>
        {selected.length > 0 && (
          <div className="chip-row">
            {selected.map((d) => (
              <Chip key={d.id} on onClick={() => setForm({ ...form, dishIds: toggle(form.dishIds, d.id) })}>
                {d.name} ×
              </Chip>
            ))}
          </div>
        )}
        <input type="search" placeholder="Search dishes" value={filter.search} onChange={(e) => setFilter({ ...filter, search: e.target.value })} />
        <TagFilter tags={ref.tags} value={filter} onChange={(v) => setFilter({ ...filter, ...v })} />
        <div className="grid">
          {shown.map((d) => {
            const on = form.dishIds.includes(d.id);
            return (
              <DishCard
                key={d.id}
                dish={d}
                tags={ref.tags}
                selected={on}
                onClick={() => setForm({ ...form, dishIds: toggle(form.dishIds, d.id) })}
              />
            );
          })}
        </div>
        {!shown.length && <p className="muted">No dishes match these filters.</p>}
      </section>

      {error && <p className="error">{error}</p>}
      <div className="actions sticky-actions">
        <button className="btn primary">Save event</button>
        <Link className="btn" to={id ? `/events/${id}` : '/events'}>Cancel</Link>
      </div>
    </form>
  );
}
