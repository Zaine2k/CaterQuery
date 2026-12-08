import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CalendarDays, CalendarX, ChefHat, ChevronDown, Mail, Pencil, Phone, Plus, SearchX, Trash2, UserRound, Users, Wallet } from 'lucide-react';
import { api } from '../api';
import { useFeedback } from '../lib/feedback';
import { formatDate, formatMoney } from '../lib/format';
import {
  Avatar, Banner, Button, Card, EmptyState, ErrorText, Field, IconText, Loading, Modal, PillTabs, SearchInput,
} from '../components';

const EMPTY = { firstName: '', lastName: '', email: '', phone: '', password: '' };

const SORTS = {
  az: { label: 'First name, A to Z', compare: (a, b) => a.name.localeCompare(b.name) },
  za: { label: 'First name, Z to A', compare: (a, b) => b.name.localeCompare(a.name) },
  last: { label: 'Last name, A to Z', compare: (a, b) => a.lastName.localeCompare(b.lastName) || a.name.localeCompare(b.name) },
};

// Matches a name, email or phone number. Phone numbers match however they are typed.
function matches(person, search) {
  const text = search.trim().toLowerCase();
  if (`${person.name} ${person.email}`.toLowerCase().includes(text)) return true;
  const digits = text.replace(/[\s()+.-]/g, '');
  return /^\d+$/.test(digits) && (person.phone ?? '').replace(/\D/g, '').includes(digits);
}

// Add or edit one client or staff member, in a dialog.
function PersonForm({ kind, person, onSaved, onClose }) {
  const [form, setForm] = useState(person ? { ...EMPTY, ...person, password: '' } : EMPTY);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const editing = Boolean(person);
  const noun = kind === 'staff' ? 'staff member' : 'client';

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const saved = await (kind === 'staff' ? api.saveStaff(form) : api.saveClient(form));
      onSaved(saved);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <Modal label={editing ? `Edit ${noun}` : `Add a ${noun}`} onClose={onClose}>
      <form className="stack" onSubmit={submit}>
        <h2>{editing ? `Edit ${noun}` : `Add a ${noun}`}</h2>
        <Field label="First name">
          <input value={form.firstName} onChange={set('firstName')} required maxLength={50} />
        </Field>
        <Field label="Last name">
          <input value={form.lastName} onChange={set('lastName')} required maxLength={50} />
        </Field>
        <Field label="Email">
          <input type="email" value={form.email} onChange={set('email')} required maxLength={255} />
        </Field>
        <Field label="Phone (optional)">
          <input type="tel" value={form.phone} onChange={set('phone')} maxLength={20} />
        </Field>
        <Field label={editing ? 'New password (leave empty to keep theirs)' : 'Temporary password (8 characters or more)'}>
          <input
            type="text" value={form.password} onChange={set('password')} autoComplete="off"
            required={!editing} minLength={editing && !form.password ? undefined : 8} maxLength={72}
          />
        </Field>
        {!editing && <p className="muted">Give them this password. They can change it under My account.</p>}
        <ErrorText>{error}</ErrorText>
        <div className="actions">
          <Button type="submit" variant="primary" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save' : 'Add'}</Button>
          <Button onClick={onClose}>Cancel</Button>
        </div>
      </form>
    </Modal>
  );
}

// One person, with their contact details, Edit and Remove. Clients expand to show their events.
function PersonCard({ kind, person, onEdit, onRemove }) {
  const [open, setOpen] = useState(false);
  const [events, setEvents] = useState(null);
  const [error, setError] = useState('');
  const query = kind === 'staff' ? { staffId: person.id } : { clientId: person.id };

  async function toggle() {
    const next = !open;
    setOpen(next);
    if (next && !events) {
      try {
        setEvents(await api.events(query));
      } catch (err) {
        setError(err.message);
      }
    }
  }

  const count = kind === 'staff' ? person.upcomingCount : person.eventCount;

  return (
    <Card className="person-card">
      <div className="person-head">
        <Avatar name={person.name} size={52} />
        <div className="list-body">
          <strong>{person.name}</strong>
          <IconText icon={Mail}><a href={`mailto:${person.email}`}>{person.email}</a></IconText>
          {person.phone && <IconText icon={Phone}><a href={`tel:${person.phone}`}>{person.phone}</a></IconText>}
          {kind === 'client' && <IconText icon={Wallet}>{formatMoney(person.totalPaid)} paid</IconText>}
        </div>
      </div>
      <div className="actions">
        <Button className={open ? 'open' : ''} onClick={toggle} aria-expanded={open}>
          <CalendarDays size={16} aria-hidden="true" />
          {count} {kind === 'staff' ? 'upcoming' : count === 1 ? 'event' : 'events'}
          <ChevronDown className="turn" size={16} aria-hidden="true" />
        </Button>
        <Button onClick={() => onEdit(person)}><Pencil size={14} aria-hidden="true" />Edit</Button>
        <Button variant="danger" onClick={() => onRemove(person)}><Trash2 size={14} aria-hidden="true" />Remove</Button>
      </div>
      {open && (
        <>
          <ErrorText>{error}</ErrorText>
          {!events && !error && <Loading rows={1} />}
          {events && events.length === 0 && <EmptyState icon={CalendarX} title="No events yet" />}
          {events && events.length > 0 && (
            <ul className="event-list">
              {events.map((e) => (
                <li key={e.id}>
                  <Link to={`/events/${e.id}`} className="event-row">
                    <div className="date-block">{formatDate(e.date)}</div>
                    <div>
                      <strong>{e.name}</strong>
                      <div className="muted">
                        {e.venue} · {e.status.toLowerCase()}
                        {kind === 'client' && e.status === 'CONFIRMED' && Number(e.balance) > 0 && (
                          <span className="balance-due"> · {formatMoney(e.balance)} due</span>
                        )}
                      </div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Card>
  );
}

// Admin: everyone with an account. Add, edit and remove clients and staff.
export default function PeopleList() {
  const [params, setParams] = useSearchParams();
  const { toast, ask } = useFeedback();
  const kind = params.get('show') === 'staff' ? 'staff' : 'client';
  const [people, setPeople] = useState(null);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('az');
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(undefined); // undefined: closed, null: adding, object: editing

  const load = useCallback(() => {
    setPeople(null);
    (kind === 'staff' ? api.staff() : api.clients())
      .then((p) => { setPeople(p ?? []); setError(''); })
      .catch((err) => { setError(err.message); setPeople([]); });
  }, [kind]);
  useEffect(() => { load(); }, [load]);

  async function remove(person) {
    if (!(await ask({ title: `Remove ${person.name}?`, text: 'They will no longer be able to sign in.', action: 'Remove' }))) return;
    setError('');
    try {
      await (kind === 'staff' ? api.deleteStaff(person.id) : api.deleteClient(person.id));
      toast(`${person.name} removed`);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  const noun = kind === 'staff' ? 'staff member' : 'client';
  const shown = (people ?? []).filter((p) => matches(p, search)).sort(SORTS[sort].compare);
  return (
    <>
      <Banner title="People" text="Everyone with an account." plate={<Users size={44} />}>
        <Button variant="primary" onClick={() => setEditing(null)}><Plus size={16} aria-hidden="true" />Add {noun}</Button>
      </Banner>
      <PillTabs
        label="Show" value={kind} onChange={(k) => setParams(k === 'staff' ? { show: 'staff' } : {})}
        options={[
          { id: 'client', label: 'Clients', icon: <UserRound size={18} /> },
          { id: 'staff', label: 'Staff', icon: <ChefHat size={18} /> },
        ]}
      />
      <div className="people-tools">
        <SearchInput placeholder={`Search ${kind === 'staff' ? 'staff' : 'clients'} by name, email or phone`} value={search} onChange={setSearch} />
        <select aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value)}>
          {Object.entries(SORTS).map(([id, { label }]) => <option key={id} value={id}>{label}</option>)}
        </select>
      </div>
      <ErrorText>{error}</ErrorText>
      {!people ? <Loading /> : people.length === 0 && !error ? (
        <EmptyState icon={Users} title={`No ${kind === 'staff' ? 'staff' : 'clients'} yet`}>
          {kind === 'staff' ? 'Add your staff here so they can be assigned to events.' : 'Clients appear here when they sign up, or you can add one.'}
        </EmptyState>
      ) : people.length > 0 && shown.length === 0 ? (
        <EmptyState icon={SearchX} title={`No ${kind === 'staff' ? 'staff' : 'clients'} match "${search.trim()}"`} />
      ) : (
        <div className="people-grid">
          {shown.map((p) => <PersonCard key={p.id} kind={kind} person={p} onEdit={setEditing} onRemove={remove} />)}
        </div>
      )}
      {editing !== undefined && (
        <PersonForm
          kind={kind}
          person={editing}
          onClose={() => setEditing(undefined)}
          onSaved={() => { toast(editing ? 'Changes saved' : 'Account added'); setEditing(undefined); load(); }}
        />
      )}
    </>
  );
}
