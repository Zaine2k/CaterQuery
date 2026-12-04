import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { formatDate } from '../lib/format';
import { Card, EmptyState, ErrorText, Loading, PageHeader } from '../components';

const money = (n) => Number(n ?? 0).toLocaleString('en-CA', { style: 'currency', currency: 'CAD' });

function ClientCard({ client }) {
  const [open, setOpen] = useState(false);
  const [events, setEvents] = useState(null);
  const [error, setError] = useState('');

  async function toggle() {
    const next = !open;
    setOpen(next);
    if (next && !events) {
      try {
        setEvents(await api.events({ clientId: client.id }));
      } catch (err) {
        setError(err.message);
      }
    }
  }

  return (
    <Card className="stack">
      <button type="button" className="event-row" onClick={toggle} aria-expanded={open} style={{ width: '100%', textAlign: 'left', cursor: 'pointer' }}>
        <div>
          <strong>{client.name}</strong>
          <div className="muted">{client.email}{client.phone && ` · ${client.phone}`}</div>
          <div className="muted">{client.eventCount} events · {money(client.totalPaid)} paid</div>
        </div>
      </button>
      {open && (
        <>
          <ErrorText>{error}</ErrorText>
          {!events && !error && <Loading />}
          {events && events.length === 0 && <EmptyState>No events.</EmptyState>}
          {events && events.length > 0 && (
            <ul className="event-list">
              {events.map((e) => (
                <li key={e.id}>
                  <Link to={`/events/${e.id}`} className="event-row">
                    <div className="date-block">{formatDate(e.date)}</div>
                    <div>
                      <strong>{e.name}</strong>
                      <div className="muted">{e.venue} · {e.status}</div>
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

export default function ClientList() {
  const [clients, setClients] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.clients().then(setClients).catch((err) => { setError(err.message); setClients([]); });
  }, []);

  if (!clients) return <Loading />;
  return (
    <>
      <PageHeader title="Clients" />
      <ErrorText>{error}</ErrorText>
      {clients.length === 0 && !error && <EmptyState>No clients yet.</EmptyState>}
      <div className="stack">
        {clients.map((c) => <ClientCard key={c.id} client={c} />)}
      </div>
    </>
  );
}
