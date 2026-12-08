import { Link } from 'react-router-dom';
import { CalendarDays, MapPin, Users } from 'lucide-react';
import DishPhoto from '../dishes/DishPhoto';
import IconText from '../ui/IconText';
import { formatDate, photoAt } from '../../lib/format';
import { Countdown } from './EventRow';

// The event coming up soonest, with photos of the food being served. children: action buttons.
export default function NextEvent({ event, dishes, children }) {
  const menu = dishes.filter((d) => event.dishIds.includes(d.id)).slice(0, 4);
  return (
    <article className="next-event">
      {menu.length > 0 && (
        <div className="next-photos" aria-hidden="true">
          {menu.map((d) => <DishPhoto key={d.id} dish={photoAt(d, 500)} />)}
        </div>
      )}
      <div className="next-body">
        <h3><Link to={`/events/${event.id}`}>{event.name}</Link> <Countdown date={event.date} status={event.status} /></h3>
        <div className="meta-row">
          <IconText icon={CalendarDays}>{formatDate(event.date)}{event.startTime && `, ${event.startTime}`}</IconText>
          {event.venue && <IconText icon={MapPin}>{event.venue}</IconText>}
          <IconText icon={Users}>{event.guestCount} guests</IconText>
        </div>
        <div className="actions">{children}</div>
      </div>
    </article>
  );
}
