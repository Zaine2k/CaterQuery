import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../lib/auth';
import { coverNeeds } from '../lib/dietary';
import { useFeedback } from '../lib/feedback';
import { formatDate, formatMoney, toggle } from '../lib/format';
import { Button, ButtonLink, Card, Chip, ChipGroup, DietaryNeedsInput, DietaryNeedsList, DishBrowser, ErrorText, Field, FormActions, Loading, PageHeader, ServiceStyleInput } from '../components';

const EMPTY = { name: '', clientId: '', date: '', venue: '', guestCount: '', startTime: '', endTime: '', dishIds: [], staffIds: [], dietaryNeeds: [], serviceStyle: null, quotedPricePerGuest: '' };

// A new event that starts as a copy of another (/events/new?from=12). The date and staff are
// left out, since those are different every time.
const copyOf = (event) => ({
  ...Object.fromEntries(Object.keys(EMPTY).map((key) => [key, event[key]])),
  dishIds: event.dishIds.length ? event.dishIds : event.requestedDishIds,
  date: '',
  staffIds: [],
});

export default function EventForm() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const from = id ? null : params.get('from');
  const { toast } = useFeedback();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [form, setForm] = useState(null);
  const [options, setOptions] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([id ? api.event(id) : from ? api.event(from).then(copyOf) : EMPTY, api.dishes(), api.tags(), api.staff(), api.clients(), api.events()]).then(
      ([event, dishes, tags, staff, clients, events]) => {
        // A request with no menu yet starts with the dishes the client asked for.
        const wished = event?.status === 'REQUESTED' && !event.dishIds.length ? event.requestedDishIds : null;
        setForm(event ? {
          ...event,
          dishIds: wished ?? event.dishIds,
          startTime: event.startTime ?? '',
          endTime: event.endTime ?? '',
          quotedPricePerGuest: event.quotedPricePerGuest ?? '',
        } : EMPTY);
        // Menus that can be copied: every other event with dishes, newest first.
        const menus = events.filter((e) => e.dishIds.length && e.id !== Number(id)).reverse();
        setOptions({ dishes, tags, clients, staff, menus });
      },
    ).catch((err) => setError(err.message));
  }, [id, from]);

  if (!form || !options) return error ? <ErrorText>{error}</ErrorText> : <Loading />;

  const backTo = id || from ? `/events/${id ?? from}` : '/events';
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const toggleDish = (dish) => setForm({ ...form, dishIds: toggle(form.dishIds, dish.id) });
  const selected = options.dishes.filter((d) => form.dishIds.includes(d.id));

  // What one guest costs: the quote or, without one, every dish on the menu added up.
  const dishTotal = selected.reduce((sum, d) => sum + Number(d.pricePerGuest ?? 0), 0);
  const perGuest = form.quotedPricePerGuest === '' ? dishTotal : Number(form.quotedPricePerGuest);

  // Adds another event's dishes to the ones already picked. Nothing is saved until Save event.
  function copyMenu(e) {
    const from = options.menus.find((m) => m.id === Number(e.target.value));
    if (from) setForm({ ...form, dishIds: [...new Set([...form.dishIds, ...from.dishIds])] });
  }

  async function save(e) {
    e.preventDefault();
    setError('');
    try {
      const saved = await api.saveEvent({
        ...form,
        adminId: user.roleId,
        clientId: Number(form.clientId),
        guestCount: Number(form.guestCount),
        startTime: form.startTime || null,
        endTime: form.endTime || null,
      });
      toast(id ? 'Event saved' : 'Event created');
      navigate(`/events/${saved.id}`);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form onSubmit={save} className="stack">
      <PageHeader title={id ? 'Edit event' : 'New event'} back={{ to: backTo }} />
      {from && <p className="muted">Copied from an earlier event. Pick a date and staff, and change anything else you need.</p>}

      <Card as="section" className="form-grid">
        <Field label="Event name" wide>
          <input value={form.name} onChange={set('name')} required />
        </Field>
        <Field label="Client">
          <select value={form.clientId} onChange={set('clientId')} required>
            <option value="" disabled>Select a client</option>
            {options.clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="Date">
          <input type="date" value={form.date} onChange={set('date')} required />
        </Field>
        <Field label="Start time (optional)">
          <input type="time" value={form.startTime} onChange={set('startTime')} />
        </Field>
        <Field label="End time (optional)">
          <input type="time" value={form.endTime} onChange={set('endTime')} />
        </Field>
        <Field label="Venue">
          <input value={form.venue} onChange={set('venue')} required />
        </Field>
        <Field label="Expected guests">
          <input type="number" min="1" value={form.guestCount} onChange={set('guestCount')} required />
        </Field>
      </Card>

      <Card as="section" title="Staff" className="stack">
        <ChipGroup options={options.staff} value={form.staffIds} onChange={(staffIds) => setForm({ ...form, staffIds })} />
      </Card>

      <Card as="section" title="Service style">
        <ServiceStyleInput value={form.serviceStyle} onChange={(serviceStyle) => setForm({ ...form, serviceStyle })} />
      </Card>

      <Card as="section" title="Guests' dietary needs" className="stack">
        <DietaryNeedsInput tags={options.tags} value={form.dietaryNeeds} max={form.guestCount} onChange={(dietaryNeeds) => setForm({ ...form, dietaryNeeds })} />
      </Card>

      <Card as="section" title={`Menu (${selected.length} selected)`} className="stack">
        {form.requestedDishIds?.length > 0 && (
          <p className="muted">
            The client asked for: {options.dishes.filter((d) => form.requestedDishIds.includes(d.id)).map((d) => d.name).join(', ')}.
          </p>
        )}
        {options.menus.length > 0 && (
          <Field label="Add the dishes from another event">
            <select value="" onChange={copyMenu}>
              <option value="">Choose an event</option>
              {options.menus.map((m) => <option key={m.id} value={m.id}>{m.name}, {formatDate(m.date)} ({m.dishIds.length} {m.dishIds.length === 1 ? 'dish' : 'dishes'})</option>)}
            </select>
          </Field>
        )}
        {form.dietaryNeeds.length > 0 && <DietaryNeedsList needs={coverNeeds(form.dietaryNeeds, selected, options.tags)} showCoverage />}
        {selected.length > 0 && (
          <div className="chip-row">
            {selected.map((d) => <Chip key={d.id} on onClick={() => toggleDish(d)}>{d.name} ×</Chip>)}
          </div>
        )}
        <DishBrowser byCourse dishes={options.dishes} tags={options.tags} onSelect={toggleDish} isSelected={(d) => form.dishIds.includes(d.id)} />
      </Card>

      <Card as="section" title="Price" className="stack">
        <Field label="Quoted price per guest (CAD, optional)">
          <input
            type="number" inputMode="decimal" min="0" step="0.01" placeholder={dishTotal.toFixed(2)}
            value={form.quotedPricePerGuest} onChange={set('quotedPricePerGuest')}
          />
        </Field>
        <p className="muted">
          The dishes add up to {formatMoney(dishTotal)} per guest if everyone has one of each. Enter your own price when guests choose between dishes.
        </p>
        <p><strong>Estimate: {formatMoney(perGuest * (Number(form.guestCount) || 0))}</strong></p>
      </Card>

      <ErrorText>{error}</ErrorText>
      <FormActions>
        <Button type="submit" variant="primary">Save event</Button>
        <ButtonLink to={backTo}>Cancel</ButtonLink>
      </FormActions>
    </form>
  );
}
