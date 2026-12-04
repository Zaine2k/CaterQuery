import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { CalendarX, Users } from 'lucide-react';
import { formatDate, formatMoney } from '../lib/format';
import { Avatar, Card, EmptyState, ErrorText, Loading, PageHeader } from '../components';

const money = formatMoney;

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
        <div className="person">
          <Avatar name={client.name} size={40} />
          <div>
            <strong>{client.name}</strong>
            <div className="muted">{client.email}{client.phone && ` · ${client.phone}`}</div>
            <div className="muted">
              {client.eventCount} events · {money(client.totalPaid)} paid
              {Number(client.balance) > 0 && <span className="balance-due"> · {money(client.balance)} due</span>}
            </div>
          </div>
        </div>
      </button>
      {open && (
        <>
          <ErrorText>{error}</ErrorText>
          {!events && !error && <Loading />}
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
                        {e.venue} · {e.status}
                        {e.status === 'CONFIRMED' && Number(e.balance) > 0 && <span className="balance-due"> · {money(e.balance)} due</span>}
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
      {clients.length === 0 && !error && (
        <EmptyState icon={Users} title="No clients yet">Clients appear here once they register and request an event.</EmptyState>
      )}
      <div className="stack">
        {clients.map((c) => <ClientCard key={c.id} client={c} />)}
      </div>
    </>
  );
}
