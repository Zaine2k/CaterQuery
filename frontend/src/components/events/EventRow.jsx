import { Link } from 'react-router-dom';
import { formatDate } from '../../lib/format';

// One line in an event list. clientName is optional.
export default function EventRow({ event, clientName }) {
  return (
    <Link to={`/events/${event.id}`} className="event-row">
      <div className="date-block">{formatDate(event.date)}</div>
      <div>
        <strong>{event.name}</strong>
        <div className="muted">
          {event.venue} · {event.guestCount} guests · {event.dishIds.length} dishes
          {clientName && ` · ${clientName}`}
        </div>
      </div>
    </Link>
  );
}
