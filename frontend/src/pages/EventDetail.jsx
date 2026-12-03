import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../lib/auth';
import { byId, formatDate } from '../lib/format';
import { Button, ButtonLink, FactList, Loading, MenuView, PageHeader, QrCard } from '../components';

export default function EventDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);

  useEffect(() => {
    Promise.all([api.event(id), api.dishes(), api.tags(), api.ingredients(), api.users()]).then(
      ([event, dishes, tags, ingredients, users]) => setData({ event, dishes, tags, ingredients, users: byId(users) }),
    );
  }, [id]);

  if (!data) return <Loading />;
  const { event, dishes, tags, ingredients, users } = data;
  if (!event || (user.role === 'client' && event.clientId !== user.id)) {
    return <p>Event not found. <Link to="/events">Back to events</Link></p>;
  }

  async function remove() {
    if (!confirm(`Delete "${event.name}"?`)) return;
    await api.deleteEvent(event.id);
    navigate('/events');
  }

  const showPeople = user.role !== 'client';

  return (
    <>
      <PageHeader title={event.name} back={{ to: '/events', label: 'Events' }}>
        {user.role === 'admin' && (
          <>
            <ButtonLink to={`/events/${event.id}/edit`}>Edit</ButtonLink>
            <Button variant="danger" onClick={remove}>Delete</Button>
          </>
        )}
      </PageHeader>

      <div className="detail-layout">
        <FactList
          className="card"
          items={[
            ['Date', formatDate(event.date)],
            ['Venue', event.venue],
            ['Guests', event.guestCount],
            showPeople && ['Client', users[event.clientId]?.name ?? '—'],
            showPeople && ['Staff', event.staffIds.map((s) => users[s]?.name).join(', ') || 'None assigned'],
          ]}
        />
        <QrCard token={event.qrToken} name={event.name} />
      </div>

      <div className="stack no-print">
        <h2>Menu</h2>
        <MenuView dishes={dishes.filter((d) => event.dishIds.includes(d.id))} tags={tags} ingredients={ingredients} />
      </div>
    </>
  );
}
