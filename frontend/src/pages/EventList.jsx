import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../lib/auth';
import { byId, today } from '../lib/format';
import { ButtonLink, Chip, EmptyState, EventRow, Loading, PageHeader, TextButton } from '../components';

export default function EventList() {
  const { user } = useAuth();
  const [events, setEvents] = useState(null);
  const [users, setUsers] = useState({});
  const [mineOnly, setMineOnly] = useState(user.role === 'staff');
  const [showPast, setShowPast] = useState(false);

  useEffect(() => {
    Promise.all([api.events(), api.users()]).then(([e, u]) => {
      setEvents(e);
      setUsers(byId(u));
    });
  }, []);

  if (!events) return <Loading />;

  let list = events;
  if (user.role === 'client') list = list.filter((e) => e.clientId === user.id);
  if (user.role === 'staff' && mineOnly) list = list.filter((e) => e.staffIds.includes(user.id));

  const now = today();
  const upcoming = list.filter((e) => e.date >= now).sort((a, b) => a.date.localeCompare(b.date));
  const past = list.filter((e) => e.date < now).sort((a, b) => b.date.localeCompare(a.date));
  const clientName = (e) => (user.role !== 'client' ? users[e.clientId]?.name : undefined);

  const group = (items, past) => (
    <ul className={`event-list ${past ? 'past' : ''}`}>
      {items.map((e) => <li key={e.id}><EventRow event={e} clientName={clientName(e)} /></li>)}
    </ul>
  );

  return (
    <>
      <PageHeader title={user.role === 'client' ? 'My events' : 'Events'}>
        {user.role === 'admin' && <ButtonLink variant="primary" to="/events/new">New event</ButtonLink>}
      </PageHeader>

      {user.role === 'staff' && (
        <div className="chip-row">
          <Chip on={mineOnly} onClick={() => setMineOnly(true)}>Assigned to me</Chip>
          <Chip on={!mineOnly} onClick={() => setMineOnly(false)}>All events</Chip>
        </div>
      )}

      {upcoming.length ? group(upcoming) : <EmptyState>No upcoming events.</EmptyState>}

      {past.length > 0 && (
        <>
          <TextButton onClick={() => setShowPast(!showPast)}>
            {showPast ? 'Hide' : 'Show'} past events ({past.length})
          </TextButton>
          {showPast && group(past, true)}
        </>
      )}
    </>
  );
}
