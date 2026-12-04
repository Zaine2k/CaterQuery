import { Link } from 'react-router-dom';
import { formatDate } from '../../lib/format';

const STATUS_LABEL = { REQUESTED: 'Pending', CONFIRMED: 'Confirmed', COMPLETED: 'Completed', CANCELLED: 'Cancelled' };

// One line in an event list. clientName falls back to the name on the event.
export default function EventRow({ event, clientName }) {
  const client = clientName ?? event.clientName;
  return (
    <Link to={`/events/${event.id}`} className="event-row">
      <div className="date-block">{formatDate(event.date)}</div>
      <div>
        <strong>{event.name}</strong>{' '}
        {event.status && (
          <span className={`badge ${event.status === 'CONFIRMED' ? 'diet' : 'allergen'}`}>
            {STATUS_LABEL[event.status] ?? event.status}
          </span>
        )}
        <div className="muted">
          {event.venue} · {event.guestCount} guests · {event.dishIds?.length ?? 0} dishes
          {client && ` · ${client}`}
        </div>
      </div>
    </Link>
  );
}
