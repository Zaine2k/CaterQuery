import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { today } from '../lib/format';
import { Button, ButtonLink, Card, Chip, ErrorText, Field, FormActions, PageHeader } from '../components';

const EMPTY = { name: '', date: '', startTime: '', endTime: '', guestCount: '', venue: '', description: '' };

// Common event types, so the name can be picked with one tap and then adjusted.
const TYPES = ['Wedding', 'Corporate lunch', 'Birthday', 'Engagement', 'Graduation', 'Holiday party'];

// A client asks for an event. It shows up on their events list as Pending until an admin answers.
export default function BookingForm() {
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // The save bar sticks to the bottom of the screen, so bring a new error into view.
  const errorRef = useRef(null);
  useEffect(() => {
    if (error) errorRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [error]);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (form.endTime <= form.startTime) return setError('End time must be after start time.');

    setBusy(true);
    try {
      const event = await api.requestBooking({ ...form, guestCount: Number(form.guestCount) });
      navigate(`/events/${event.id}`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="stack">
      <PageHeader title="Request an event" back={{ to: '/events', label: 'My events' }} />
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
          <textarea value={form.description} onChange={set('description')} rows={4} maxLength={1000} placeholder="Dietary needs, the kind of food you have in mind, setup details" />
        </Field>
      </Card>

      <div ref={errorRef}><ErrorText>{error}</ErrorText></div>
      <FormActions>
        <Button type="submit" variant="primary" disabled={busy}>{busy ? 'Sending…' : 'Send request'}</Button>
        <ButtonLink to="/events">Cancel</ButtonLink>
      </FormActions>
    </form>
  );
}
