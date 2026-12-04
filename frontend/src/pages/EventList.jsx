import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../lib/auth';
import { today } from '../lib/format';
import { Button, ButtonLink, Card, Chip, EmptyState, ErrorText, EventRow, Loading, PageHeader, TextButton } from '../components';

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

  const group = (items, old) => (
    <ul className={`event-list ${old ? 'past' : ''}`}>
      {items.map((e) => <li key={e.id}><EventRow event={e} /></li>)}
    </ul>
  );

  return (
    <>
      <PageHeader title={user.role === 'client' ? 'My events' : 'Events'}>
        {isAdmin && <ButtonLink variant="primary" to="/events/new">New event</ButtonLink>}
        {user.role === 'client' && <ButtonLink variant="primary" to="/bookings/new">Request an event</ButtonLink>}
      </PageHeader>
      <ErrorText>{error}</ErrorText>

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
                <EventRow event={e} />
                <div className="actions">
                  <Button variant="primary" size="small" disabled={busyId === e.id} onClick={() => decide(e, 'approve')}>Approve</Button>
                  <Button variant="danger" size="small" disabled={busyId === e.id} onClick={() => decide(e, 'reject')}>Reject</Button>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {upcoming.length ? group(upcoming) : (
        <EmptyState>{user.role === 'client' ? 'No upcoming events yet. Use "Request an event" to book one.' : 'No upcoming events.'}</EmptyState>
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
