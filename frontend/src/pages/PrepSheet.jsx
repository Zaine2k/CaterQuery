import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Printer } from 'lucide-react';
import { api } from '../api';
import { byId, formatDate } from '../lib/format';
import { Button, DietaryNeedsList, EmptyState, ErrorText, Loading, PageHeader, SERVICE_STYLES } from '../components';
import { groupByCourse } from '../components/dishes/courses';

const byName = (a, b) => a.name.localeCompare(b.name);

// Everything the kitchen needs for one event, made to be printed. Admins and staff only.
export default function PrepSheet() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api.event(id), api.dishes(), api.tags(), api.ingredients(), api.staff()])
      .then(([event, dishes, tags, ingredients, staff]) => setData({ event, dishes, tags, ingredients, staff: byId(staff) }))
      .catch((err) => setError(err.message));
  }, [id]);

  if (error) return <ErrorText>{error}</ErrorText>;
  if (!data) return <Loading />;
  const { event, tags, ingredients, staff } = data;
  if (!event) return <p>Event not found. <Link to="/events">Back to events</Link></p>;

  const menu = data.dishes.filter((d) => event.dishIds.includes(d.id));
  const ingredientNames = (dish) => ingredients.filter((i) => dish.ingredientIds.includes(i.id)).map((i) => i.name).join(', ');
  const allergens = (dish) => tags.filter((t) => t.kind === 'allergen' && dish.tagIds.includes(t.id)).map((t) => t.name).join(', ');
  const shopping = ingredients
    .map((i) => ({ ...i, usedIn: menu.filter((d) => d.ingredientIds.includes(i.id)).sort(byName) }))
    .filter((i) => i.usedIn.length)
    .sort(byName);
  const time = event.startTime && (event.endTime ? `${event.startTime} to ${event.endTime}` : event.startTime);
  const staffNames = event.staffIds.map((s) => staff[s]?.name).filter(Boolean).join(', ');

  return (
    <div className="prep-sheet">
      <PageHeader title={event.name} back={{ to: `/events/${event.id}`, label: 'Event' }}>
        <Button variant="primary" onClick={() => window.print()}><Printer size={16} aria-hidden="true" />Print prep sheet</Button>
      </PageHeader>

      <div className="prep-facts">
        <p><strong>{event.guestCount} guests</strong></p>
        <p>{formatDate(event.date)}{time && `, ${time}`}</p>
        {event.venue && <p>{event.venue}</p>}
        {event.serviceStyle && <p><strong>{SERVICE_STYLES[event.serviceStyle].label}:</strong> {SERVICE_STYLES[event.serviceStyle].hint}</p>}
        <p>Staff: {staffNames || 'none assigned'}</p>
        {event.bookingDescription && <p>Notes: {event.bookingDescription}</p>}
      </div>

      {event.dietaryNeeds.length > 0 && (
        <section className="stack">
          <h2>Dietary needs</h2>
          <DietaryNeedsList needs={event.dietaryNeeds} showCoverage />
        </section>
      )}

      {!menu.length ? <EmptyState>No dishes on this menu yet.</EmptyState> : (
        <>
          {groupByCourse(menu).map((g) => (
            <section key={g.key} className="stack">
              <h2>{g.label}</h2>
              <ul className="prep-list">
                {g.dishes.map((d) => (
                  <li key={d.id}>
                    <span className="prep-box" aria-hidden="true" />
                    <div>
                      <strong>{d.name}</strong>
                      <p>{ingredientNames(d) || 'No ingredients entered'}</p>
                      <p className="prep-allergens">
                        {!d.ingredientIds.length ? 'Allergens not known' : allergens(d) ? `Contains: ${allergens(d)}` : 'No listed allergens'}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <section className="stack">
            <h2>All ingredients</h2>
            <ul className="prep-list prep-ingredients">
              {shopping.map((i) => (
                <li key={i.id}>
                  <span className="prep-box" aria-hidden="true" />
                  <div><strong>{i.name}</strong><p>{i.usedIn.map((d) => d.name).join(', ')}</p></div>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
