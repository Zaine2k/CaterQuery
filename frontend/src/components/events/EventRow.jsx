import { Link } from 'react-router-dom';
import { formatDate } from '../../lib/format';

const STATUS_LABEL = { REQUESTED: 'Pending', CONFIRMED: 'Confirmed', COMPLETED: 'Completed', CANCELLED: 'Cancelled' };

// Coloured badge for an event status (styles in index.css: .badge.status-*).
export function StatusBadge({ status }) {
  return <span className={`badge status-${status.toLowerCase()}`}>{STATUS_LABEL[status] ?? status}</span>;
}

// One line in an event list. clientName falls back to the name on the event.
export default function EventRow({ event, clientName }) {
  const client = clientName ?? event.clientName;
  return (
    <Link to={`/events/${event.id}`} className="event-row">
      <div className="date-block">{formatDate(event.date)}</div>
      <div>
        <strong>{event.name}</strong>{' '}
        {event.status && <StatusBadge status={event.status} />}
        <div className="muted">
          {event.venue} · {event.guestCount} guests · {event.dishIds?.length ?? 0} dishes
          {client && ` · ${client}`}
        </div>
      </div>
    </Link>
  );
}
