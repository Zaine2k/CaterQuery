import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../lib/auth';
import { CalendarDays, Check, Inbox, Plus, Receipt, Wallet, X } from 'lucide-react';
import { formatDate, formatMoney, today } from '../lib/format';
import {
  Button, ButtonLink, Card, Chip, EmptyState, ErrorText, EventRow, Loading, PageHeader, StatGrid, StatTile, TextButton,
} from '../components';

export default function EventList() {
  const { user } = useAuth();
  const [events, setEvents] = useState(null);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [mineOnly, setMineOnly] = useState(user.role === 'staff');
  const [showOld, setShowOld] = useState(false);

  const load = useCallback(
    () => api.events().then((e) => { setEvents(e ?? []); setError(''); }).catch((err) => setError(err.message)),
    [],
  );
  useEffect(() => { load(); }, [load]);

  async function decide(event, action) {
    if (action === 'reject' && !confirm(`Reject "${event.name}"?`)) return;
    setBusyId(event.id);
    setError('');
    try {
      await (action === 'approve' ? api.approveEvent(event.id, user.roleId) : api.rejectEvent(event.id, user.roleId));
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  if (!events) return error ? <ErrorText>{error}</ErrorText> : <Loading />;

  let list = events;
  if (user.role === 'client') list = list.filter((e) => e.clientId === user.roleId);
  if (user.role === 'staff' && mineOnly) list = list.filter((e) => e.staffIds.includes(user.roleId));

  const now = today();
  const isAdmin = user.role === 'admin';
  const byDate = (a, b) => a.date.localeCompare(b.date);
  // Admins handle requests in their own section; everyone else sees them inline (clients) or not at all (staff).
  const requests = list.filter((e) => e.status === 'REQUESTED');
  const pending = isAdmin ? [] : user.role === 'client' ? requests : [];
  const upcoming = [
    ...list.filter((e) => e.status === 'CONFIRMED' && e.date >= now),
    ...pending,
  ].sort(byDate);
  const rest = list
    .filter((e) => !upcoming.includes(e) && !(isAdmin && e.status === 'REQUESTED'))
    .filter((e) => user.role === 'client' || e.status !== 'REQUESTED')
    .sort((a, b) => b.date.localeCompare(a.date));

  // Admin summary. Counts use every event, not the filtered list.
  const upcomingConfirmed = events.filter((e) => e.status === 'CONFIRMED' && e.date >= now).sort(byDate);
  const pendingCount = events.filter((e) => e.status === 'REQUESTED').length;
  const collected = events.reduce((sum, e) => sum + Number(e.paid ?? 0), 0);
  const owed = events.filter((e) => e.status === 'CONFIRMED').reduce((sum, e) => sum + Number(e.balance ?? 0), 0);

  const group = (items, old) => (
    <ul className={`event-list ${old ? 'past' : ''}`}>
      {items.map((e) => <li key={e.id}><EventRow event={e} showBalance={isAdmin || user.role === 'client'} /></li>)}
    </ul>
  );

  return (
    <>
      <PageHeader title={user.role === 'client' ? 'My events' : 'Events'}>
        {isAdmin && <ButtonLink variant="primary" to="/events/new"><Plus size={16} aria-hidden="true" />New event</ButtonLink>}
        {user.role === 'client' && <ButtonLink variant="primary" to="/bookings/new"><Plus size={16} aria-hidden="true" />Request an event</ButtonLink>}
      </PageHeader>
      <ErrorText>{error}</ErrorText>

      {isAdmin && (
        <StatGrid>
          <StatTile
            icon={CalendarDays}
            label="Upcoming events"
            value={upcomingConfirmed.length}
            hint={upcomingConfirmed.length ? `Next: ${formatDate(upcomingConfirmed[0].date)}` : 'Nothing scheduled'}
          />
          <StatTile
            icon={Inbox}
            label="Pending requests"
            value={pendingCount}
            hint={pendingCount ? 'Waiting for your answer' : 'All answered'}
            tone={pendingCount > 0 ? 'warn' : undefined}
          />
          <StatTile icon={Wallet} label="Collected" value={formatMoney(collected)} hint="Paid across all events" />
          <StatTile icon={Receipt} label="Balance owed" value={formatMoney(owed)} hint="On confirmed events" />
        </StatGrid>
      )}

      {user.role === 'staff' && (
        <div className="chip-row">
          <Chip on={mineOnly} onClick={() => setMineOnly(true)}>Assigned to me</Chip>
          <Chip on={!mineOnly} onClick={() => setMineOnly(false)}>All events</Chip>
        </div>
      )}

      {isAdmin && requests.length > 0 && (
        <Card as="section" title={`Booking requests (${requests.length})`}>
          <ul className="event-list">
            {requests.sort(byDate).map((e) => (
              <li key={e.id}>
                <EventRow event={e} showBalance />
                <div className="actions">
                  <Button variant="primary" size="small" disabled={busyId === e.id} onClick={() => decide(e, 'approve')}>
                    <Check size={16} aria-hidden="true" />Approve
                  </Button>
                  <Button variant="danger" size="small" disabled={busyId === e.id} onClick={() => decide(e, 'reject')}>
                    <X size={16} aria-hidden="true" />Reject
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {upcoming.length ? group(upcoming) : (
        <EmptyState
          icon={CalendarDays}
          title="No upcoming events"
          action={
            isAdmin ? <ButtonLink variant="primary" to="/events/new"><Plus size={16} aria-hidden="true" />New event</ButtonLink>
            : user.role === 'client' ? <ButtonLink variant="primary" to="/bookings/new"><Plus size={16} aria-hidden="true" />Request an event</ButtonLink>
            : undefined
          }
        >
          {user.role === 'client' && 'Use "Request an event" to book one.'}
        </EmptyState>
      )}

      {rest.length > 0 && (
        <>
          <TextButton onClick={() => setShowOld(!showOld)}>
            {showOld ? 'Hide' : 'Show'} completed &amp; cancelled ({rest.length})
          </TextButton>
          {showOld && group(rest, true)}
        </>
      )}
    </>
  );
}
