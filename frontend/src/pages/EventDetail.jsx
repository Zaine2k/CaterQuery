import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../lib/auth';
import { CalendarDays, ChefHat, Check, ClipboardList, Clock, Copy, MapPin, Pencil, Receipt, Trash2, User, Users, X } from 'lucide-react';
import { useFeedback } from '../lib/feedback';
import { byId, formatDate, formatMoney } from '../lib/format';
import {
  Avatar, AvatarGroup, Button, ButtonLink, Card, DietaryNeedsList, EmptyState, ErrorText, FactList, IconText, Loading, MenuView,
  PageHeader, ProgressBar, QrCard, SERVICE_STYLES, StatusBadge, Timeline,
} from '../components';
import { Countdown } from '../components/events/EventRow';

const money = formatMoney;
const ico = (Icon) => <Icon size={16} aria-hidden="true" focusable="false" />;
const STEPS = ['Requested', 'Approved', 'Confirmed', 'Completed'];

// Which step of the booking the event has reached (0-3) and whether it was stopped there.
function progressOf(event) {
  if (event.status === 'COMPLETED') return { current: 3, cancelled: false };
  if (event.status === 'CONFIRMED') return { current: 2, cancelled: false };
  if (event.status === 'CANCELLED') {
    const current = event.bookingStatus === 'REJECTED' ? 1 : event.bookingStatus === 'APPROVED' ? 2 : 0;
    return { current, cancelled: true };
  }
  return { current: 0, cancelled: false };
}

export default function EventDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast, ask } = useFeedback();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const isAdmin = user.role === 'admin';
  const isClient = user.role === 'client';
  const canSeePayments = user.role !== 'staff'; // admins, and the client the event belongs to

  async function load() {
    try {
      const [event, dishes, tags, ingredients, staff, payments] = await Promise.all([
        api.event(id), api.dishes(), api.tags(), api.ingredients(), api.staff(),
        canSeePayments ? api.eventPayments(id) : [],
      ]);
      setData({ event, dishes, tags, ingredients, staff: byId(staff), payments });
    } catch (err) {
      setData({ event: null });
      setError(err.message);
    }
  }

  useEffect(() => { load(); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!data) return <Loading />;
  const { event, dishes, tags, ingredients, staff, payments } = data;
  if (!event || (user.role === 'client' && event.clientId !== user.roleId)) {
    return <><ErrorText>{error}</ErrorText><p>Event not found. <Link to="/events">Back to events</Link></p></>;
  }

  async function run(action, done) {
    setError('');
    try {
      await action();
      toast(done);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove() {
    if (!(await ask({ title: `Delete ${event.name}?`, text: 'This cannot be undone.', action: 'Delete' }))) return;
    setError('');
    try {
      await api.deleteEvent(event.id);
      toast('Event deleted');
      navigate('/events');
    } catch (err) {
      setError(err.message);
    }
  }

  // Asks first, then does it. question: see lib/feedback.jsx
  const confirmThen = async (question, action, done) => {
    if (await ask(question)) run(action, done);
  };
  const complete = () => confirmThen(
    { title: `Mark ${event.name} as completed?`, action: 'Mark completed', danger: false },
    () => api.setEventStatus(event.id, 'COMPLETED'), 'Event completed',
  );
  const cancelEvent = () => confirmThen(
    { title: `Cancel ${event.name}?`, text: 'Its QR menu will stop working.', action: 'Cancel event', cancel: 'Keep event' },
    () => api.setEventStatus(event.id, 'CANCELLED'), 'Event cancelled',
  );
  const reject = () => confirmThen(
    { title: `Reject ${event.name}?`, action: 'Reject' },
    () => api.rejectEvent(event.id, user.roleId), 'Request rejected',
  );
  const cancelRequest = () => confirmThen(
    { title: `Cancel your request for ${event.name}?`, action: 'Cancel request', cancel: 'Keep request' },
    () => api.cancelBooking(event.id), 'Request cancelled',
  );
  const canPay = isClient && event.bookingStatus === 'APPROVED';

  // Until the admin builds a menu, a request shows the dishes the client asked for.
  const wished = event.status === 'REQUESTED' && !event.dishIds.length && event.requestedDishIds.length > 0;

  // Without a menu or a quote there is no price yet, only a rough one from the requested dishes.
  const noPrice = !event.dishIds.length && event.quotedPricePerGuest == null;
  const roughPrice = wished
    ? dishes.filter((d) => event.requestedDishIds.includes(d.id)).reduce((sum, d) => sum + Number(d.pricePerGuest ?? 0), 0) * event.guestCount
    : 0;
  const showPeople = user.role !== 'client';
  const staffNames = event.staffIds.map((s) => staff[s]?.name).filter(Boolean);
  const showPrice = isAdmin || isClient; // never staff
  const time = event.startTime && (event.endTime ? `${event.startTime} – ${event.endTime}` : event.startTime);
  const totalPaid = payments.filter((p) => p.status === 'PAID' || p.status === 'COMPLETED').reduce((s, p) => s + Number(p.amount), 0);
  const total = payments.reduce((s, p) => s + Number(p.amount), 0);

  return (
    <>
      <PageHeader title={event.name} back={{ to: '/events', label: 'Dashboard' }}>
        {isAdmin && (
          <>
            {event.status === 'REQUESTED' && (
              <>
                <Button variant="primary" onClick={() => run(() => api.approveEvent(event.id, user.roleId), 'Request approved')}>{ico(Check)}Approve</Button>
                <Button variant="danger" onClick={reject}>{ico(X)}Reject</Button>
              </>
            )}
            {event.status === 'CONFIRMED' && (
              <>
                <Button onClick={complete}>Mark completed</Button>
                <Button onClick={cancelEvent}>Cancel event</Button>
              </>
            )}
            <ButtonLink to={`/events/${event.id}/edit`}>{ico(Pencil)}Edit</ButtonLink>
            <ButtonLink to={`/events/new?from=${event.id}`}>{ico(Copy)}Duplicate</ButtonLink>
            <Button variant="danger" onClick={remove}>{ico(Trash2)}Delete</Button>
          </>
        )}
        {!isClient && <ButtonLink to={`/events/${event.id}/prep`}>{ico(ChefHat)}Prep sheet</ButtonLink>}
        {canPay && <ButtonLink variant="primary" to={`/events/${event.id}/pay`}>Make a payment</ButtonLink>}
        {isClient && event.status === 'REQUESTED' && <Button variant="danger" onClick={cancelRequest}>Cancel request</Button>}
      </PageHeader>
      <ErrorText>{error}</ErrorText>

      <Card className="no-print">
        <Timeline steps={STEPS} {...progressOf(event)} />
      </Card>

      <div className="detail-layout">
        <FactList
          className="card"
          items={[
            ['Status', <StatusBadge key="s" status={event.status} />],
            ['Date', <IconText key="d" icon={CalendarDays}>{formatDate(event.date)}<Countdown date={event.date} status={event.status} /></IconText>],
            time && ['Time', <IconText key="t" icon={Clock}>{time}</IconText>],
            ['Venue', <IconText key="v" icon={MapPin}>{event.venue}</IconText>],
            event.serviceStyle && ['Service', <IconText key="ss" icon={SERVICE_STYLES[event.serviceStyle].Icon}>{SERVICE_STYLES[event.serviceStyle].label}</IconText>],
            ['Guests', <IconText key="g" icon={Users}>{event.guestCount}</IconText>],
            showPeople && ['Client', (
              <span key="c" className="person">
                {event.clientName && <Avatar name={event.clientName} size={28} />}
                <IconText icon={User}>{event.clientName ?? '—'}</IconText>
              </span>
            )],
            showPeople && ['Staff', staffNames.length ? (
              <span key="st" className="person">
                <AvatarGroup names={staffNames} max={4} />
                <span>{staffNames.join(', ')}</span>
              </span>
            ) : 'None assigned'],
            event.bookingDescription && ['Booking', <IconText key="b" icon={ClipboardList}>{event.bookingDescription}</IconText>],
          ]}
        />
        {event.qrToken ? (
          <QrCard token={event.qrToken} name={event.name} />
        ) : (
          <p className="muted no-print">QR code is created when the booking is approved</p>
        )}
      </div>

      {event.dietaryNeeds.length > 0 && (
        <Card title="Dietary needs" className="stack no-print">
          <DietaryNeedsList needs={event.dietaryNeeds} showCoverage={!isClient && event.dishIds.length > 0} />
        </Card>
      )}

      {canSeePayments && noPrice && (event.status !== 'CANCELLED' || event.paid > 0) && (
        <Card title="Cost" className="stack no-print">
          {roughPrice > 0 ? (
            <>
              <p><strong>About {money(roughPrice)}</strong></p>
              <p className="muted">If all {event.guestCount} guests have one of each dish requested. The price is confirmed when the request is approved.</p>
            </>
          ) : <p>{isClient ? "We'll confirm your price once the menu is planned." : 'No price yet. Add dishes to the menu, or a quoted price per guest.'}</p>}
          {event.paid > 0 && <p>Paid so far: {money(event.paid)}</p>}
        </Card>
      )}

      {canSeePayments && !noPrice && event.estimate != null && (
        <Card title="Cost" className="stack no-print">
          <dl className="cost-grid">
            <div><dt>Estimate</dt><dd>{money(event.estimate)}</dd></div>
            <div><dt>Paid</dt><dd>{money(event.paid ?? 0)}</dd></div>
            <div className={Number(event.balance) > 0 ? 'due' : undefined}><dt>Balance due</dt><dd>{money(event.balance ?? 0)}</dd></div>
          </dl>
          <ProgressBar value={Number(event.paid ?? 0)} max={Number(event.estimate) || 1} label={`${money(event.paid ?? 0)} paid of ${money(event.estimate)}`} />
          {event.quotedPricePerGuest != null && <p className="muted">Quoted at {money(event.quotedPricePerGuest)} per guest for {event.guestCount} guests.</p>}
          {event.unpricedCount > 0 && (
            <p className="muted">{event.unpricedCount} {event.unpricedCount === 1 ? 'dish is' : 'dishes are'} not priced yet, so the estimate may go up.</p>
          )}
        </Card>
      )}

      {canSeePayments && (isAdmin || event.bookingStatus === 'APPROVED') && (
        <Card title="Payments" className="stack no-print">
          {payments.length === 0 ? <EmptyState icon={Receipt} title="No payments yet" /> : (
            <>
              <ul className="event-list">
                {payments.map((p) => (
                  <li key={p.id} className="event-row">
                    <div className="date-block">{formatDate(String(p.date).slice(0, 10))}</div>
                    <div>
                      <strong>{money(p.amount)}</strong>
                      <div className="muted">
                        {p.method}{p.lastFour && ` ····${p.lastFour}`} · {p.status}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
              <p><strong>Total paid: {money(totalPaid)}</strong>{total !== totalPaid && <span className="muted"> (of {money(total)} recorded)</span>}</p>
            </>
          )}
        </Card>
      )}

      <div className="stack no-print">
        <h2>{wished ? 'Dishes requested' : 'Menu'}</h2>
        <MenuView dishes={dishes.filter((d) => (wished ? event.requestedDishIds : event.dishIds).includes(d.id))} tags={tags} ingredients={ingredients} showPrice={showPrice} />
      </div>
    </>
  );
}
