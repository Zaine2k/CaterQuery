import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { CalendarDays, ChevronRight, CreditCard, Receipt, Smartphone, Wallet } from 'lucide-react';
import { formatDate, formatMoney } from '../lib/format';
import { Banner, ButtonLink, EmptyState, ErrorText, IconText, Loading, StatGrid, StatTile } from '../components';

const money = formatMoney;
const STATUS = { COMPLETED: 'Paid', PENDING: 'Pending', FAILED: 'Failed', REFUNDED: 'Refunded' };

// Every payment the signed-in client has made, across all of their events.
export default function PaymentHistory() {
  const [payments, setPayments] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.myPayments().then((p) => setPayments(p ?? [])).catch((err) => { setError(err.message); setPayments([]); });
  }, []);

  if (!payments) return <Loading banner />;
  const total = payments.filter((p) => p.status === 'COMPLETED').reduce((sum, p) => sum + p.amount, 0);

  return (
    <>
      <Banner title="My payments" text="Everything you have paid towards your events." plate={<Wallet size={44} />} />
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
          <StatGrid>
            <StatTile icon={Wallet} tone="accent" label="Total paid" value={money(total)} />
            <StatTile icon={Receipt} label="Payments" value={payments.length} />
          </StatGrid>
          <ul className="event-list">
            {payments.map((p) => (
              <li key={p.id}>
                <Link to={`/events/${p.eventId}`} className="list-item">
                  <span className="icon-plate" aria-hidden="true">{p.method === 'Apple Pay' ? <Smartphone size={22} /> : <CreditCard size={22} />}</span>
                  <div className="list-body">
                    <div className="list-title">
                      <strong>{money(p.amount)}</strong>
                      <span className={`badge status-${p.status === 'COMPLETED' ? 'confirmed' : 'requested'}`}>{STATUS[p.status] ?? p.status}</span>
                    </div>
                    <div>{p.eventName}</div>
                    <div className="meta-row">
                      <IconText icon={CalendarDays}>{formatDate(String(p.date).slice(0, 10))}</IconText>
                      <span>{p.method}{p.lastFour && ` ending ${p.lastFour}`}</span>
                    </div>
                  </div>
                  <ChevronRight className="list-arrow" size={20} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
