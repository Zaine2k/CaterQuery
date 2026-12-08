import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useFeedback } from '../lib/feedback';
import { formatMoney, today, toggle } from '../lib/format';
import { Button, ButtonLink, Card, Chip, DietaryNeedsInput, DishBrowser, ErrorText, Field, FormActions, PageHeader, ServiceStyleInput } from '../components';

const EMPTY = { name: '', date: '', startTime: '', endTime: '', guestCount: '', venue: '', description: '', dietaryNeeds: [], serviceStyle: null, requestedDishIds: [] };

// Common event types, so the name can be picked with one tap and then adjusted.
const TYPES = ['Wedding', 'Corporate lunch', 'Birthday', 'Engagement', 'Graduation', 'Holiday party'];

// A client asks for an event. It shows up on their events list as Pending until an admin answers.
export default function BookingForm() {
  const navigate = useNavigate();
  const { toast } = useFeedback();
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [tags, setTags] = useState([]);
  const [dishes, setDishes] = useState([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([api.tags(), api.dishes()]).then(([t, d]) => { setTags(t); setDishes(d); }).catch((err) => setError(err.message));
  }, []);

  // The save bar sticks to the bottom of the screen, so bring a new error into view.
  const errorRef = useRef(null);
  useEffect(() => {
    if (error) errorRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [error]);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const picked = dishes.filter((d) => form.requestedDishIds.includes(d.id));
  const rough = picked.reduce((sum, d) => sum + Number(d.pricePerGuest ?? 0), 0) * (Number(form.guestCount) || 0);
  const toggleDish = (dish) => setForm({ ...form, requestedDishIds: toggle(form.requestedDishIds, dish.id) });

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (form.endTime <= form.startTime) return setError('End time must be after start time.');

    setBusy(true);
    try {
      const event = await api.requestBooking({ ...form, guestCount: Number(form.guestCount) });
      toast('Request sent');
      navigate(`/events/${event.id}`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="stack">
      <PageHeader title="Request an event" back={{ to: '/events', label: 'Dashboard' }} />
      <p className="muted">Tell us about your event. We will review the request, and once it is approved you can see its menu and pay here.</p>

      <Card as="section" className="form-grid">
        <Field label="Event name" wide>
          <input value={form.name} onChange={set('name')} required maxLength={150} placeholder="For example: Patel Wedding Reception" />
        </Field>
        <div className="chip-row span-2">
          <span className="label">Type</span>
          {TYPES.map((type) => (
            <Chip key={type} on={form.name === type} onClick={() => setForm({ ...form, name: type })}>{type}</Chip>
          ))}
        </div>
        <Field label="Date">
          <input type="date" value={form.date} onChange={set('date')} min={today()} required />
        </Field>
        <Field label="Expected guests">
          <input type="number" min="1" step="1" inputMode="numeric" value={form.guestCount} onChange={set('guestCount')} required />
        </Field>
        <Field label="Start time">
          <input type="time" value={form.startTime} onChange={set('startTime')} required />
        </Field>
        <Field label="End time">
          <input type="time" value={form.endTime} onChange={set('endTime')} required />
        </Field>
        <Field label="Venue" wide>
          <input value={form.venue} onChange={set('venue')} required maxLength={200} placeholder="Where is it being held?" />
        </Field>
        <Field label="Anything we should know? (optional)" wide>
          <textarea value={form.description} onChange={set('description')} rows={4} maxLength={1000} placeholder="Other allergies, the kind of food you have in mind, setup details" />
        </Field>
      </Card>

      <Card as="section" title="Dietary needs" className="stack">
        <p className="muted">Tap any that apply to your guests, and tell us how many.</p>
        <DietaryNeedsInput tags={tags} value={form.dietaryNeeds} max={form.guestCount} onChange={(dietaryNeeds) => setForm({ ...form, dietaryNeeds })} />
      </Card>

      <Card as="section" title="How should we serve it?">
        <ServiceStyleInput value={form.serviceStyle} onChange={(serviceStyle) => setForm({ ...form, serviceStyle })} />
      </Card>

      <Card as="section" title={picked.length ? `Dishes you would like (${picked.length})` : 'Dishes you would like'} className="stack">
        <p className="muted">Tap any you want, or leave it to us. We confirm the menu and the final price when we approve your event.</p>
        {picked.length > 0 && (
          <div className="chip-row">
            {picked.map((d) => <Chip key={d.id} on onClick={() => toggleDish(d)}>{d.name} ×</Chip>)}
          </div>
        )}
        {rough > 0 && (
          <p><strong>About {formatMoney(rough)}</strong> <span className="muted">if all {form.guestCount} guests have one of each.</span></p>
        )}
        <DishBrowser byCourse showPrice dishes={dishes} tags={tags} onSelect={toggleDish} isSelected={(d) => form.requestedDishIds.includes(d.id)} />
      </Card>

      <div ref={errorRef}><ErrorText>{error}</ErrorText></div>
      <FormActions>
        <Button type="submit" variant="primary" disabled={busy}>{busy ? 'Sending…' : 'Send request'}</Button>
        <ButtonLink to="/events">Cancel</ButtonLink>
      </FormActions>
    </form>
  );
}
