import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { api } from '../api';
import { useAuth } from '../lib/auth';
import { byId, formatDate } from '../lib/format';
import Loading from '../components/Loading';
import MenuView from '../components/MenuView';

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

  const menu = dishes.filter((d) => event.dishIds.includes(d.id));
  const isAdmin = user.role === 'admin';

  async function remove() {
    if (!confirm(`Delete "${event.name}"?`)) return;
    await api.deleteEvent(event.id);
    navigate('/events');
  }

  return (
    <>
      <Link to="/events" className="back no-print">← Events</Link>
      <div className="page-head">
        <h1>{event.name}</h1>
        {isAdmin && (
          <div className="actions no-print">
            <Link className="btn" to={`/events/${event.id}/edit`}>Edit</Link>
            <button className="btn danger" onClick={remove}>Delete</button>
          </div>
        )}
      </div>

      <div className="detail-layout">
        <dl className="facts card">
          <dt>Date</dt><dd>{formatDate(event.date)}</dd>
          <dt>Venue</dt><dd>{event.venue}</dd>
          <dt>Guests</dt><dd>{event.guestCount}</dd>
          {user.role !== 'client' && (
            <>
              <dt>Client</dt><dd>{users[event.clientId]?.name ?? '—'}</dd>
              <dt>Staff</dt><dd>{event.staffIds.map((s) => users[s]?.name).join(', ') || 'None assigned'}</dd>
            </>
          )}
        </dl>
        <QrCard token={event.qrToken} name={event.name} />
      </div>

      <h2 className="no-print">Menu</h2>
      <div className="no-print">
        <MenuView dishes={menu} tags={tags} ingredients={ingredients} />
      </div>
    </>
  );
}

function QrCard({ token, name }) {
  const url = `${window.location.origin}/menu/${token}`;
  return (
    <div className="card qr-card">
      <QRCodeSVG value={url} size={136} />
      <div className="print-only"><strong>{name}</strong><br />Scan to view the menu</div>
      <div className="stack no-print">
        <a href={url} target="_blank" rel="noreferrer">Open menu page</a>
        <button className="btn small" onClick={() => window.print()}>Print QR</button>
      </div>
    </div>
  );
}
