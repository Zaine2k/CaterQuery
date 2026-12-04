import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../lib/auth';
import { byId, formatDate } from '../lib/format';
import { Button, ButtonLink, Card, EmptyState, ErrorText, FactList, Loading, MenuView, PageHeader, QrCard, StatusBadge } from '../components';

const money = (n) => Number(n).toLocaleString('en-CA', { style: 'currency', currency: 'CAD' });
const when = (iso) => (iso ? new Date(iso).toLocaleString() : '');

export default function EventDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const isAdmin = user.role === 'admin';
  const isClient = user.role === 'client';
  const canSeeRequests = user.role !== 'client';
  const canSeePayments = user.role !== 'staff'; // admins, and the client the event belongs to

  async function load() {
    try {
      const [event, dishes, tags, ingredients, staff, payments, requests] = await Promise.all([
        api.event(id), api.dishes(), api.tags(), api.ingredients(), api.staff(),
        canSeePayments ? api.eventPayments(id) : [],
        canSeeRequests ? api.eventRequests(id) : [],
      ]);
      setData({ event, dishes, tags, ingredients, staff: byId(staff), payments, requests });
    } catch (err) {
      setData({ event: null });
      setError(err.message);
    }
  }

  useEffect(() => { load(); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!data) return <Loading />;
  const { event, dishes, tags, ingredients, staff, payments, requests } = data;
  if (!event || (user.role === 'client' && event.clientId !== user.roleId)) {
    return <><ErrorText>{error}</ErrorText><p>Event not found. <Link to="/events">Back to events</Link></p></>;
  }

  async function run(action) {
    setError('');
    try {
      await action();
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove() {
    if (!confirm(`Delete "${event.name}"?`)) return;
    setError('');
    try {
      await api.deleteEvent(event.id);
      navigate('/events');
    } catch (err) {
      setError(err.message);
    }
  }

  const changeStatus = (status, text) => {
    if (confirm(text)) run(() => api.setEventStatus(event.id, status));
  };

  const cancelRequest = () => {
    if (confirm(`Cancel your request for "${event.name}"?`)) run(() => api.cancelBooking(event.id));
  };
  const canPay = isClient && event.bookingStatus === 'APPROVED';

  const showPeople = user.role !== 'client';
  const time = event.startTime && (event.endTime ? `${event.startTime} – ${event.endTime}` : event.startTime);
  const totalPaid = payments.filter((p) => p.status === 'PAID' || p.status === 'COMPLETED').reduce((s, p) => s + Number(p.amount), 0);
  const total = payments.reduce((s, p) => s + Number(p.amount), 0);

  return (
    <>
      <PageHeader title={event.name} back={{ to: '/events', label: 'Events' }}>
        {isAdmin && (
          <>
            {event.status === 'REQUESTED' && (
              <>
                <Button variant="primary" onClick={() => run(() => api.approveEvent(event.id, user.roleId))}>Approve</Button>
                <Button variant="danger" onClick={() => run(() => api.rejectEvent(event.id, user.roleId))}>Reject</Button>
              </>
            )}
            {event.status === 'CONFIRMED' && (
              <>
                <Button onClick={() => changeStatus('COMPLETED', `Mark "${event.name}" as completed?`)}>Mark completed</Button>
                <Button onClick={() => changeStatus('CANCELLED', `Cancel "${event.name}"?`)}>Cancel event</Button>
              </>
            )}
            <ButtonLink to={`/events/${event.id}/edit`}>Edit</ButtonLink>
            <Button variant="danger" onClick={remove}>Delete</Button>
          </>
        )}
        {canPay && <ButtonLink variant="primary" to={`/events/${event.id}/pay`}>Make a payment</ButtonLink>}
        {isClient && event.status === 'REQUESTED' && <Button variant="danger" onClick={cancelRequest}>Cancel request</Button>}
      </PageHeader>
      <ErrorText>{error}</ErrorText>

      <div className="detail-layout">
        <FactList
          className="card"
          items={[
            ['Status', <StatusBadge key="s" status={event.status} />],
            ['Date', formatDate(event.date)],
            time && ['Time', time],
            ['Venue', event.venue],
            ['Guests', event.guestCount],
            showPeople && ['Client', event.clientName ?? '—'],
            showPeople && ['Staff', event.staffIds.map((s) => staff[s]?.name).filter(Boolean).join(', ') || 'None assigned'],
            event.bookingDescription && ['Booking', event.bookingDescription],
          ]}
        />
        {event.qrToken ? (
          <QrCard token={event.qrToken} name={event.name} />
        ) : (
          <p className="muted no-print">QR code is created when the booking is approved</p>
        )}
      </div>

      {canSeePayments && (isAdmin || event.bookingStatus === 'APPROVED') && (
        <Card title="Payments" className="stack no-print">
          {payments.length === 0 ? <EmptyState>No payments yet.</EmptyState> : (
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

      {canSeeRequests && (
        <Card title="Food requests" className="stack no-print">
          {requests.length === 0 ? <EmptyState>No food requests.</EmptyState> : (
            <ul className="event-list">
              {requests.map((r) => (
                <li key={r.id} className="event-row">
                  <div>
                    <strong>{r.dishName} × {r.quantity}</strong>
                    <div className="muted">
                      {r.requesterName}{r.requestedAt && ` · ${when(r.requestedAt)}`}
                    </div>
                    {r.note && <div>{r.note}</div>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      <div className="stack no-print">
        <h2>Menu</h2>
        <MenuView dishes={dishes.filter((d) => event.dishIds.includes(d.id))} tags={tags} ingredients={ingredients} />
      </div>
    </>
  );
}
