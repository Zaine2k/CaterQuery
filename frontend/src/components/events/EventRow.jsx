import { Link } from 'react-router-dom';
import { ChevronRight, MapPin, User, Users, UtensilsCrossed } from 'lucide-react';
import IconText from '../ui/IconText';
import { formatMoney, relativeDays, today } from '../../lib/format';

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

// The date on a round plate: month over day.
export function DatePlate({ date }) {
  const d = new Date(`${date}T00:00`);
  const full = d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  return (
    <time className="date-plate" dateTime={date} title={full}>
      <span className="sr-only">{full}</span>
      <span aria-hidden="true">{d.toLocaleDateString(undefined, { month: 'short' })}</span>
      <strong aria-hidden="true">{d.getDate()}</strong>
    </time>
  );
}

// One event in a list. clientName falls back to the name on the event.
// showBalance adds "Balance due" for admins and the client the event belongs to.
export default function EventRow({ event, clientName, showBalance = false }) {
  const client = clientName ?? event.clientName;
  const due = showBalance && event.status === 'CONFIRMED' && Number(event.balance) > 0;
  const dishCount = event.dishIds?.length ?? 0;
  return (
    <Link to={`/events/${event.id}`} className="list-item">
      <DatePlate date={event.date} />
      <div className="list-body">
        <div className="list-title">
          <strong>{event.name}</strong>
          {event.status && <StatusBadge status={event.status} />}
          <Countdown date={event.date} status={event.status} />
        </div>
        <div className="meta-row">
          {event.venue && <IconText icon={MapPin}>{event.venue}</IconText>}
          <IconText icon={Users}>{event.guestCount} guests</IconText>
          <IconText icon={UtensilsCrossed}>{dishCount} {dishCount === 1 ? 'dish' : 'dishes'}</IconText>
          {client && <IconText icon={User}>{client}</IconText>}
        </div>
        {due && <div className="balance-due">Balance due {formatMoney(event.balance)}</div>}
      </div>
      <ChevronRight className="list-arrow" size={20} aria-hidden="true" />
    </Link>
  );
}
