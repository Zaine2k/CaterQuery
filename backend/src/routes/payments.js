import { randomBytes } from 'node:crypto';
import { Router } from 'express';
import { query } from '../db.js';
import { toId } from './dishes.js';

// A client's own payments. Mounted at /api/payments, clients only (see index.js).
//
// This is a course project: there is no payment processor and no money moves.
// To make sure a real card is never stored, a card payment is only accepted for one of
// the published test card numbers below. Responses never include a full card number or CVV.
const router = Router();

const RAISE_EXCEPTION = 'P0001';

const TEST_CARDS = new Set([
  '4242424242424242', // Visa
  '4000056655665556', // Visa (debit)
  '5555555555554444', // Mastercard
  '2223003122003222', // Mastercard (2-series)
  '5200828282828210', // Mastercard (debit)
  '5105105105105100', // Mastercard (prepaid)
  '378282246310005',  // American Express
  '371449635398431',  // American Express
  '6011111111111117', // Discover
]);

const PAYMENT_SELECT = `
  SELECT p.payment_id AS id,
         p.payment_date AS date,
         p.payment_status AS status,
         p.amount,
         CASE WHEN cc.payment_id IS NOT NULL THEN 'Credit card' ELSE 'Apple Pay' END AS method,
         COALESCE(right(cc.card_number, 4), ap.four_digits_of_card::text) AS "lastFour",
         e.event_id AS "eventId",
         e.event_name AS "eventName"
    FROM payment p
    JOIN booking b ON b.booking_id = p.booking_id
    JOIN event e ON e.event_id = b.event_id
    LEFT JOIN credit_card cc ON cc.payment_id = p.payment_id
    LEFT JOIN apple_pay ap ON ap.payment_id = p.payment_id`;

const withNumbers = (row) => ({ ...row, amount: Number(row.amount) });
const text = (value) => (typeof value === 'string' ? value.trim() : '');
const bad = (res, error) => res.status(400).json({ error });

// "MM/YY" or "MM/YYYY" -> the last day of that month as 'YYYY-MM-DD', or null.
function expiryDate(value) {
  const match = /^(0[1-9]|1[0-2])\s*\/\s*(\d{2}|\d{4})$/.exec(text(value));
  if (!match) return null;
  const month = Number(match[1]);
  const year = match[2].length === 2 ? 2000 + Number(match[2]) : Number(match[2]);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return `${year}-${match[1]}-${String(lastDay).padStart(2, '0')}`;
}

// GET /api/payments -> every payment the signed-in client has made, newest first.
router.get('/', async (req, res) => {
  const { rows } = await query(
    `${PAYMENT_SELECT} WHERE p.client_id = $1 ORDER BY p.payment_date DESC, p.payment_id DESC`,
    [req.user.roleId],
  );
  res.json(rows.map(withNumbers));
});

// POST /api/payments
//   { eventId, amount, method: 'card', cardNumber, expiry: 'MM/YY', cvv, cardHolderName }
//   { eventId, amount, method: 'applePay', lastFour }
// Records a payment towards one of the client's own approved bookings.
router.post('/', async (req, res) => {
  const eventId = toId(req.body?.eventId);
  if (!eventId) return bad(res, 'eventId is required.');

  const amount = Number(req.body?.amount);
  if (!Number.isFinite(amount) || amount <= 0) return bad(res, 'Enter an amount above 0.');
  if (Math.abs(Math.round(amount * 100) - amount * 100) > 1e-6) {
    return bad(res, 'Amount can have at most 2 decimal places.');
  }
  if (amount > 99999999.99) return bad(res, 'That amount is too large.');

  // The booking must belong to the signed-in client.
  const owned = await query('SELECT booking_id FROM booking WHERE event_id = $1 AND client_id = $2', [
    eventId, req.user.roleId,
  ]);
  if (!owned.rows[0]) return res.status(404).json({ error: 'Event not found.' });
  const bookingId = owned.rows[0].booking_id;

  let paymentId;
  try {
    if (req.body?.method === 'card') {
      const cardNumber = text(req.body.cardNumber).replace(/[\s-]/g, '');
      if (!/^\d{13,19}$/.test(cardNumber)) return bad(res, 'Enter the card number.');
      if (!TEST_CARDS.has(cardNumber)) {
        return bad(res, 'This demo only accepts test cards, such as 4242 4242 4242 4242. Do not enter a real card.');
      }
      const expiry = expiryDate(req.body.expiry);
      if (!expiry) return bad(res, 'Enter the expiry date as MM/YY.');
      const cvv = text(req.body.cvv);
      if (!/^\d{3,4}$/.test(cvv)) return bad(res, 'Enter the 3 or 4 digit security code.');
      const cardHolderName = text(req.body.cardHolderName);
      if (!cardHolderName) return bad(res, 'Enter the name on the card.');
      if (cardHolderName.length > 100) return bad(res, 'Name on card must be 100 characters or fewer.');

      // Stored function: writes the payment row and its credit_card row in one transaction.
      const { rows } = await query('SELECT record_credit_card_payment($1, $2, $3, $4, $5, $6) AS id', [
        bookingId, amount, cardNumber, expiry, cvv, cardHolderName,
      ]);
      paymentId = rows[0].id;
    } else if (req.body?.method === 'applePay') {
      const lastFour = text(req.body.lastFour);
      if (!/^\d{4}$/.test(lastFour)) return bad(res, 'Enter the last 4 digits of the card in your wallet.');
      // Real Apple Pay hands over a device account number in place of the card number.
      // There is no real wallet here, so a stand-in is generated.
      const deviceAccountNumber = `DAN-${randomBytes(8).toString('hex').toUpperCase()}`;

      // Stored function: writes the payment row and its apple_pay row in one transaction.
      const { rows } = await query('SELECT record_apple_pay_payment($1, $2, $3, $4) AS id', [
        bookingId, amount, deviceAccountNumber, lastFour,
      ]);
      paymentId = rows[0].id;
    } else {
      return bad(res, 'Choose how to pay: card or Apple Pay.');
    }
  } catch (err) {
    // The functions refuse an expired card and a booking that is not approved.
    if (err.code === RAISE_EXCEPTION) return bad(res, `${err.message}.`);
    throw err;
  }

  const { rows } = await query(`${PAYMENT_SELECT} WHERE p.payment_id = $1`, [paymentId]);
  res.status(201).json(withNumbers(rows[0]));
});

export default router;
