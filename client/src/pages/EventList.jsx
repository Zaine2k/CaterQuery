import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../lib/auth';
import { byId, formatDate, today } from '../lib/format';
import Chip from '../components/Chip';
import Loading from '../components/Loading';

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

  return (
    <>
      <div className="page-head">
        <h1>{user.role === 'client' ? 'My events' : 'Events'}</h1>
        {user.role === 'admin' && <Link className="btn primary" to="/events/new">New event</Link>}
      </div>

      {user.role === 'staff' && (
        <div className="chip-row">
          <Chip on={mineOnly} onClick={() => setMineOnly(true)}>Assigned to me</Chip>
          <Chip on={!mineOnly} onClick={() => setMineOnly(false)}>All events</Chip>
        </div>
      )}

      <EventGroup events={upcoming} users={users} showClient={user.role !== 'client'} empty="No upcoming events." />

      {past.length > 0 && (
        <>
          <button className="link" onClick={() => setShowPast(!showPast)}>
            {showPast ? 'Hide' : 'Show'} past events ({past.length})
          </button>
          {showPast && <EventGroup events={past} users={users} showClient={user.role !== 'client'} past />}
        </>
      )}
    </>
  );
}

function EventGroup({ events, users, showClient, past, empty }) {
  if (!events.length) return empty ? <p className="muted">{empty}</p> : null;
  return (
    <ul className={`event-list ${past ? 'past' : ''}`}>
      {events.map((e) => (
        <li key={e.id}>
          <Link to={`/events/${e.id}`} className="event-row">
            <div className="date-block">{formatDate(e.date)}</div>
            <div>
              <strong>{e.name}</strong>
              <div className="muted">
                {e.venue} · {e.guestCount} guests · {e.dishIds.length} dishes
                {showClient && users[e.clientId] && ` · ${users[e.clientId].name}`}
              </div>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
