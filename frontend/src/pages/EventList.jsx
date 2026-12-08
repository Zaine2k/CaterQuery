import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../lib/auth';
import { useFeedback } from '../lib/feedback';
import {
  CalendarClock, CalendarDays, ChefHat, Check, CreditCard, History, Inbox, List, Plus, SearchX, Receipt, Users, Wallet, X,
} from 'lucide-react';
import { formatDate, formatMoney, relativeDays, today } from '../lib/format';
import {
  Banner, Button, ButtonLink, EmptyState, ErrorText, EventCalendar, EventRow, Loading, NextEvent, PillTabs, SearchInput, StatGrid, StatTile, TextButton,
} from '../components';

// The first page after signing in: a dashboard for each role.
export default function EventList() {
  const { user } = useAuth();
  const { toast, ask } = useFeedback();
  const [events, setEvents] = useState(null);
  const [dishes, setDishes] = useState([]); // only for the food photos, so the page works without them
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [mineOnly, setMineOnly] = useState(user.role === 'staff');
  const [showOld, setShowOld] = useState(false);
  const [search, setSearch] = useState('');
  const [view, setView] = useState('list');

  const load = useCallback(
    () => api.events().then((e) => { setEvents(e ?? []); setError(''); }).catch((err) => setError(err.message)),
    [],
  );
  useEffect(() => { load(); }, [load]);
  useEffect(() => { api.dishes().then((d) => setDishes(d ?? [])).catch(() => {}); }, []);

  async function decide(event, action) {
    if (action === 'reject' && !(await ask({ title: `Reject ${event.name}?`, action: 'Reject' }))) return;
    setBusyId(event.id);
    setError('');
    try {
      await (action === 'approve' ? api.approveEvent(event.id, user.roleId) : api.rejectEvent(event.id, user.roleId));
      toast(action === 'approve' ? 'Request approved' : 'Request rejected');
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  if (!events) return error ? <ErrorText>{error}</ErrorText> : <Loading banner />;

  let list = events;
  if (user.role === 'client') list = list.filter((e) => e.clientId === user.roleId);
  if (user.role === 'staff' && mineOnly) list = list.filter((e) => e.staffIds.includes(user.roleId));

  const now = today();
  const isAdmin = user.role === 'admin';
  const byDate = (a, b) => a.date.localeCompare(b.date);
  // Admins handle requests in their own section; everyone else sees them inline (clients) or not at all (staff).
  const requests = list.filter((e) => e.status === 'REQUESTED');
  const pending = isAdmin ? [] : user.role === 'client' ? requests : [];
  const upcoming = [
    ...list.filter((e) => e.status === 'CONFIRMED' && e.date >= now),
    ...pending,
  ].sort(byDate);
  const rest = list
    .filter((e) => !upcoming.includes(e) && !(isAdmin && e.status === 'REQUESTED'))
    .filter((e) => user.role === 'client' || e.status !== 'REQUESTED')
    .sort((a, b) => b.date.localeCompare(a.date));

  // Summary tiles. "Mine" is every event for an admin, the assigned ones for staff, and a client's own.
  const isClient = user.role === 'client';
  const mine = user.role === 'staff' ? events.filter((e) => e.staffIds.includes(user.roleId)) : isClient ? list : events;
  const confirmed = mine.filter((e) => e.status === 'CONFIRMED' && e.date >= now).sort(byDate);
  const soonest = confirmed[0];
  const pendingCount = mine.filter((e) => e.status === 'REQUESTED').length;
  const paid = mine.reduce((sum, e) => sum + Number(e.paid ?? 0), 0);
  const owed = mine.filter((e) => e.status === 'CONFIRMED').reduce((sum, e) => sum + Number(e.balance ?? 0), 0);

  // The soonest confirmed event gets the big card; the others are listed below it.
  const next = upcoming.find((e) => e.status === 'CONFIRMED');
  const others = upcoming.filter((e) => e !== next);
  const nextFood = dishes.filter((d) => next?.dishIds.includes(d.id));

  // Search and calendar cover everything this person can see, past events included.
  const visible = list.filter((e) => user.role !== 'staff' || e.status !== 'REQUESTED');
  const q = search.trim().toLowerCase();
  const found = q
    ? visible.filter((e) => `${e.name} ${e.clientName ?? ''} ${e.venue ?? ''}`.toLowerCase().includes(q)).sort((a, b) => b.date.localeCompare(a.date))
    : [];

  const group = (items, old) => (
    <ul className={`event-list ${old ? 'past' : ''}`}>
      {items.map((e) => <li key={e.id}><EventRow event={e} showBalance={isAdmin || isClient} /></li>)}
    </ul>
  );

  return (
    <>
      <Banner
        title={`Hi, ${user.name.split(' ')[0]}`}
        text={soonest ? `Your next event is ${relativeDays(soonest.date).toLowerCase()}.` : 'Nothing is coming up yet.'}
        dishes={nextFood.length ? nextFood : dishes}
        plate={<CalendarDays size={44} />}
      >
        {isAdmin && <ButtonLink variant="primary" to="/events/new"><Plus size={18} aria-hidden="true" />New event</ButtonLink>}
        {isClient && <ButtonLink variant="primary" to="/bookings/new"><Plus size={18} aria-hidden="true" />Request an event</ButtonLink>}
      </Banner>
      <ErrorText>{error}</ErrorText>

      <StatGrid>
        <StatTile
          icon={CalendarDays} tone="accent" label="Upcoming events" value={confirmed.length}
          hint={soonest ? `Next: ${formatDate(soonest.date)}` : 'Nothing scheduled'}
        />
        {user.role === 'staff' ? (
          <StatTile icon={Users} label="Guests to serve" value={confirmed.reduce((sum, e) => sum + e.guestCount, 0)} hint="At your upcoming events" />
        ) : (
          <>
            <StatTile
              icon={Inbox} label="Pending requests" value={pendingCount} tone={pendingCount > 0 ? 'warn' : undefined}
              hint={!pendingCount ? 'All answered' : isAdmin ? 'Waiting for your answer' : 'Waiting for our answer'}
            />
            <StatTile icon={Wallet} label={isAdmin ? 'Collected' : 'Paid'} value={formatMoney(paid)} hint="Across all events" />
            <StatTile
              icon={Receipt} label={isAdmin ? 'Balance owed' : 'Balance due'} value={formatMoney(owed)}
              tone={owed > 0 ? 'warn' : undefined} hint="On confirmed events"
            />
          </>
        )}
      </StatGrid>

      {user.role === 'staff' && (
        <PillTabs
          label="Which events" value={mineOnly} onChange={setMineOnly}
          options={[{ id: true, label: 'Assigned to me' }, { id: false, label: 'All events' }]}
        />
      )}

      <div className="event-tools">
        <SearchInput placeholder={isClient ? 'Search by event or venue' : 'Search by event, client or venue'} value={search} onChange={setSearch} />
        <PillTabs
          label="View" value={view} onChange={(v) => { setView(v); setSearch(''); }}
          options={[{ id: 'list', label: 'List', icon: <List size={18} /> }, { id: 'calendar', label: 'Calendar', icon: <CalendarDays size={18} /> }]}
        />
      </div>

      {q ? (
        found.length ? group(found) : <EmptyState icon={SearchX} title={`No events match "${search.trim()}"`} />
      ) : view === 'calendar' ? (
        <EventCalendar events={visible.filter((e) => e.status !== 'CANCELLED')} showBalance={isAdmin || isClient} />
      ) : (
      <>
      {isAdmin && requests.length > 0 && (
        <section className="dash-section">
          <h2><Inbox size={22} aria-hidden="true" />Booking requests</h2>
          <ul className="event-list">
            {requests.sort(byDate).map((e) => (
              <li key={e.id} className="request">
                <EventRow event={e} showBalance />
                <div className="actions">
                  <Button variant="primary" disabled={busyId === e.id} onClick={() => decide(e, 'approve')}>
                    <Check size={18} aria-hidden="true" />Approve
                  </Button>
                  <Button variant="danger" disabled={busyId === e.id} onClick={() => decide(e, 'reject')}>
                    <X size={18} aria-hidden="true" />Reject
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {next && (
        <section className="dash-section">
          <h2><CalendarClock size={22} aria-hidden="true" />Next event</h2>
          <NextEvent event={next} dishes={dishes}>
            <ButtonLink to={`/events/${next.id}`}><CalendarDays size={18} aria-hidden="true" />View event</ButtonLink>
            {isClient
              ? <ButtonLink to={`/events/${next.id}/pay`}><CreditCard size={18} aria-hidden="true" />Make a payment</ButtonLink>
              : <ButtonLink to={`/events/${next.id}/prep`}><ChefHat size={18} aria-hidden="true" />Prep sheet</ButtonLink>}
          </NextEvent>
        </section>
      )}

      {others.length > 0 && (
        <section className="dash-section">
          <h2><CalendarDays size={22} aria-hidden="true" />{next ? 'More events' : 'Your requests'}</h2>
          {group(others)}
        </section>
      )}

      {!upcoming.length && (
        <EmptyState icon={CalendarDays} title="No upcoming events">
          {isClient && 'Tap "Request an event" to book one.'}
        </EmptyState>
      )}

      {rest.length > 0 && (
        <section className="dash-section">
          <TextButton className="icon-link" aria-expanded={showOld} onClick={() => setShowOld(!showOld)}>
            <History size={18} aria-hidden="true" />{showOld ? 'Hide' : 'Show'} past and cancelled ({rest.length})
          </TextButton>
          {showOld && group(rest, true)}
        </section>
      )}
      </>
      )}
    </>
  );
}
