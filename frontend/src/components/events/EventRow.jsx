import { Link } from 'react-router-dom';
import { formatDate, formatMoney, relativeDays, today } from '../../lib/format';

const STATUS_LABEL = { REQUESTED: 'Pending', CONFIRMED: 'Confirmed', COMPLETED: 'Completed', CANCELLED: 'Cancelled' };

// Coloured badge for an event status (styles in index.css: .badge.status-*).
export function StatusBadge({ status }) {
  return <span className={`badge status-${status.toLowerCase()}`}>{STATUS_LABEL[status] ?? status}</span>;
}

// "In 9 days", "Tomorrow" or "Today" for an event that has not happened yet; nothing otherwise.
export function Countdown({ date, status }) {
  if (!date || date < today() || status === 'COMPLETED' || status === 'CANCELLED') return null;
  return <span className="countdown">{relativeDays(date)}</span>;
}

// One line in an event list. clientName falls back to the name on the event.
// showBalance adds "Balance due" for admins and the client the event belongs to.
export default function EventRow({ event, clientName, showBalance = false }) {
  const client = clientName ?? event.clientName;
  const due = showBalance && event.status === 'CONFIRMED' && Number(event.balance) > 0;
  return (
    <Link to={`/events/${event.id}`} className="event-row">
      <div className="date-block">
        {formatDate(event.date)}
        <Countdown date={event.date} status={event.status} />
      </div>
      <div>
        <strong>{event.name}</strong>{' '}
        {event.status && <StatusBadge status={event.status} />}
        <div className="muted">
          {event.venue} · {event.guestCount} guests · {event.dishIds?.length ?? 0} dishes
          {client && ` · ${client}`}
        </div>
        {due && <div className="balance-due">Balance due {formatMoney(event.balance)}</div>}
      </div>
    </Link>
  );
}
