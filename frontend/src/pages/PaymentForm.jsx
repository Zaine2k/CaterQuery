import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { useFeedback } from '../lib/feedback';
import { formatDate } from '../lib/format';
import { Button, ButtonLink, Card, Chip, ErrorText, Field, FormActions, Loading, PageHeader } from '../components';

const TEST_CARD = '4242 4242 4242 4242';
const money = (n) => Number(n).toLocaleString('en-CA', { style: 'currency', currency: 'CAD' });

// A client pays towards one of their approved bookings.
// Demo only: nothing is charged, and the API only accepts published test card numbers.
export default function PaymentForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useFeedback();
  const [event, setEvent] = useState(undefined);
  const [paid, setPaid] = useState(0);
  const [method, setMethod] = useState('card');
  const [form, setForm] = useState({ amount: '', cardNumber: '', expiry: '', cvv: '', cardHolderName: '', lastFour: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // The save bar sticks to the bottom of the screen, so bring a new error into view.
  const errorRef = useRef(null);
  useEffect(() => {
    if (error) errorRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [error]);

  useEffect(() => {
    Promise.all([api.event(id), api.eventPayments(id)])
      .then(([e, payments]) => {
        setEvent(e);
        setPaid((payments ?? []).filter((p) => p.status === 'COMPLETED').reduce((sum, p) => sum + p.amount, 0));
      })
      .catch((err) => { setEvent(null); setError(err.message); });
  }, [id]);

  if (event === undefined) return <Loading />;
  if (!event) return <><ErrorText>{error}</ErrorText><p>Event not found. <Link to="/events">Back to events</Link></p></>;

  const backTo = `/events/${event.id}`;
  if (event.bookingStatus !== 'APPROVED') {
    return (
      <>
        <PageHeader title="Make a payment" back={{ to: backTo, label: event.name }} />
        <p>This booking has not been approved, so there is nothing to pay yet.</p>
      </>
    );
  }

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const { amount, lastFour, ...card } = form;
      await api.pay(
        method === 'card'
          ? { eventId: event.id, amount: Number(amount), method, ...card }
          : { eventId: event.id, amount: Number(amount), method, lastFour },
      );
      toast(`Payment of ${money(form.amount)} received`);
      navigate(backTo);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="stack">
      <PageHeader title="Make a payment" back={{ to: backTo, label: event.name }} />
      <p className="muted">
        {event.name} · {formatDate(event.date)} · {money(paid)} paid so far
      </p>

      <Card as="section" className="form-grid">
        <Field label="Amount (CAD)" wide>
          <input type="number" min="0.01" step="0.01" inputMode="decimal" value={form.amount} onChange={set('amount')} required />
        </Field>
        <div className="chip-row span-2">
          <span className="label">Pay with</span>
          <Chip on={method === 'card'} onClick={() => setMethod('card')}>Credit card</Chip>
          <Chip on={method === 'applePay'} onClick={() => setMethod('applePay')}>Apple Pay</Chip>
        </div>

        {method === 'card' ? (
          <>
            <Field label="Card number" wide>
              <input value={form.cardNumber} onChange={set('cardNumber')} required inputMode="numeric" autoComplete="off" maxLength={23} placeholder={TEST_CARD} />
            </Field>
            <Field label="Expiry (MM/YY)">
              <input value={form.expiry} onChange={set('expiry')} required inputMode="numeric" autoComplete="off" maxLength={7} placeholder="12/29" />
            </Field>
            <Field label="Security code">
              <input value={form.cvv} onChange={set('cvv')} required inputMode="numeric" autoComplete="off" maxLength={4} placeholder="123" />
            </Field>
            <Field label="Name on card" wide>
              <input value={form.cardHolderName} onChange={set('cardHolderName')} required maxLength={100} autoComplete="off" />
            </Field>
            <p className="muted span-2">
              Demo only: no money is charged and real cards are refused.{' '}
              <button
                type="button"
                className="link"
                onClick={() => setForm({ ...form, cardNumber: TEST_CARD, expiry: '12/29', cvv: '123' })}
              >
                Fill in the test card
              </button>
            </p>
          </>
        ) : (
          <>
            <Field label="Last 4 digits of the card in your wallet" wide>
              <input value={form.lastFour} onChange={set('lastFour')} required inputMode="numeric" autoComplete="off" maxLength={4} pattern="[0-9]{4}" placeholder="4821" />
            </Field>
            <p className="muted span-2">Demo only: this stands in for the Apple Pay sheet. No money is charged.</p>
          </>
        )}
      </Card>

      <div ref={errorRef}><ErrorText>{error}</ErrorText></div>
      <FormActions>
        <Button type="submit" variant="primary" disabled={busy}>{busy ? 'Paying…' : 'Pay'}</Button>
        <ButtonLink to={backTo}>Cancel</ButtonLink>
      </FormActions>
    </form>
  );
}
