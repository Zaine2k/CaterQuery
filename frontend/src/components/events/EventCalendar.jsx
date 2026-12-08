import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { today } from '../../lib/format';
import { Button } from '../ui/Button';
import EmptyState from '../ui/EmptyState';
import EventRow from './EventRow';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const pad = (n) => String(n).padStart(2, '0');

// One month of events. Days with events are buttons: tapping one lists only that day below.
export default function EventCalendar({ events, showBalance }) {
  const now = today();
  const [month, setMonth] = useState(now.slice(0, 7)); // 'YYYY-MM'
  const [day, setDay] = useState(null); // 'YYYY-MM-DD', or null for the whole month

  const [year, m] = month.split('-').map(Number);
  const first = new Date(year, m - 1, 1);
  const dayCount = new Date(year, m, 0).getDate();
  const title = first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  const inMonth = events.filter((e) => e.date.startsWith(month)).sort((a, b) => a.date.localeCompare(b.date));
  const listed = day ? inMonth.filter((e) => e.date === day) : inMonth;

  function move(by) {
    const d = new Date(year, m - 1 + by, 1);
    setMonth(`${d.getFullYear()}-${pad(d.getMonth() + 1)}`);
    setDay(null);
  }

  return (
    <section className="dash-section" aria-label="Calendar">
      <div className="calendar">
        <div className="calendar-head">
          <Button onClick={() => move(-1)} aria-label="Previous month"><ChevronLeft size={20} aria-hidden="true" /></Button>
          <h2 aria-live="polite">{title}</h2>
          <Button onClick={() => move(1)} aria-label="Next month"><ChevronRight size={20} aria-hidden="true" /></Button>
        </div>
        <div className="calendar-grid">
          {WEEKDAYS.map((w) => <span key={w} className="calendar-weekday" aria-hidden="true">{w}</span>)}
          {Array.from({ length: dayCount }, (_, i) => {
            const date = `${month}-${pad(i + 1)}`;
            const that = inMonth.filter((e) => e.date === date);
            const start = i === 0 ? { gridColumnStart: first.getDay() + 1 } : undefined;
            const className = `calendar-day${date === now ? ' today' : ''}`;
            if (!that.length) return <span key={date} className={className} style={start}><b>{i + 1}</b></span>;
            return (
              <button
                key={date} type="button" className={className} style={start} aria-pressed={day === date}
                aria-label={`${title.split(' ')[0]} ${i + 1}: ${that.map((e) => e.name).join(', ')}`}
                onClick={() => setDay(day === date ? null : date)}
              >
                <b>{i + 1}</b>
                {that.slice(0, 2).map((e) => <span key={e.id} className={`calendar-event ${e.status.toLowerCase()}`}>{e.name}</span>)}
                {that.length > 2 && <span className="calendar-more">+{that.length - 2}</span>}
              </button>
            );
          })}
        </div>
      </div>
      {listed.length ? (
        <ul className="event-list">
          {listed.map((e) => <li key={e.id}><EventRow event={e} showBalance={showBalance} /></li>)}
        </ul>
      ) : <EmptyState>No events in {title}.</EmptyState>}
    </section>
  );
}
