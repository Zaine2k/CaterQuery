import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { Receipt } from 'lucide-react';
import { formatDate, formatMoney } from '../lib/format';
import { ButtonLink, EmptyState, ErrorText, Loading, PageHeader } from '../components';

const money = formatMoney;
const STATUS = { COMPLETED: 'Paid', PENDING: 'Pending', FAILED: 'Failed', REFUNDED: 'Refunded' };

// Every payment the signed-in client has made, across all of their events.
export default function PaymentHistory() {
  const [payments, setPayments] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.myPayments().then((p) => setPayments(p ?? [])).catch((err) => { setError(err.message); setPayments([]); });
  }, []);

  if (!payments) return <Loading />;
  const total = payments.filter((p) => p.status === 'COMPLETED').reduce((sum, p) => sum + p.amount, 0);

  return (
    <>
      <PageHeader title="My payments" />
      <ErrorText>{error}</ErrorText>
      {payments.length === 0 && !error ? (
        <EmptyState
          icon={Receipt}
          title="No payments yet"
          action={<ButtonLink to="/events">View my events</ButtonLink>}
        >
          Open an approved event to make one.
        </EmptyState>
      ) : (
        <>
          <ul className="event-list">
            {payments.map((p) => (
              <li key={p.id}>
                <Link to={`/events/${p.eventId}`} className="event-row">
                  <div className="date-block">{formatDate(String(p.date).slice(0, 10))}</div>
                  <div>
                    <strong>{money(p.amount)}</strong>
                    <div className="muted">
                      {p.eventName} · {p.method}{p.lastFour && ` ····${p.lastFour}`} · {STATUS[p.status] ?? p.status}
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          <p><strong>Total paid: {money(total)}</strong></p>
        </>
      )}
    </>
  );
}
