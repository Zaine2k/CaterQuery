import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../lib/auth';
import { toggle } from '../lib/format';
import { Button, ButtonLink, Card, Chip, ChipGroup, DishBrowser, ErrorText, Field, FormActions, Loading, PageHeader } from '../components';

const EMPTY = { name: '', clientId: '', date: '', venue: '', guestCount: '', startTime: '', endTime: '', dishIds: [], staffIds: [] };

export default function EventForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [form, setForm] = useState(null);
  const [options, setOptions] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([id ? api.event(id) : EMPTY, api.dishes(), api.tags(), api.staff(), api.clients()]).then(
      ([event, dishes, tags, staff, clients]) => {
        setForm(event ? { ...event, startTime: event.startTime ?? '', endTime: event.endTime ?? '' } : EMPTY);
        setOptions({ dishes, tags, clients, staff });
      },
    ).catch((err) => setError(err.message));
  }, [id]);

  if (!form || !options) return error ? <ErrorText>{error}</ErrorText> : <Loading />;

  const backTo = id ? `/events/${id}` : '/events';
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const toggleDish = (dish) => setForm({ ...form, dishIds: toggle(form.dishIds, dish.id) });
  const selected = options.dishes.filter((d) => form.dishIds.includes(d.id));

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
      navigate(`/events/${saved.id}`);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form onSubmit={save} className="stack">
      <PageHeader title={id ? 'Edit event' : 'New event'} back={{ to: backTo }} />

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

      <Card as="section" title={`Menu (${selected.length} selected)`} className="stack">
        {selected.length > 0 && (
          <div className="chip-row">
            {selected.map((d) => <Chip key={d.id} on onClick={() => toggleDish(d)}>{d.name} ×</Chip>)}
          </div>
        )}
        <DishBrowser dishes={options.dishes} tags={options.tags} onSelect={toggleDish} isSelected={(d) => form.dishIds.includes(d.id)} />
      </Card>

      <ErrorText>{error}</ErrorText>
      <FormActions>
        <Button type="submit" variant="primary">Save event</Button>
        <ButtonLink to={backTo}>Cancel</ButtonLink>
      </FormActions>
    </form>
  );
}
