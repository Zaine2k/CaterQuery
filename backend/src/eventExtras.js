// How an event's food is served, its quoted price per guest, and the dishes the client asked for
// (db/migrations/005_booking_choices.sql).

const SERVICE_STYLES = ['DROP_OFF', 'BUFFET', 'ON_SITE'];
const blank = (v) => v === null || (typeof v === 'string' && v.trim() === '');

// Validates { serviceStyle, quotedPricePerGuest }. Returns { extras } or { error }.
// A value that was not sent stays undefined and is left unchanged; null or '' clears it.
export function parseExtras(body = {}) {
  let { serviceStyle, quotedPricePerGuest: quote } = body;
  if (serviceStyle !== undefined) {
    if (blank(serviceStyle)) serviceStyle = null;
    else if (!SERVICE_STYLES.includes(serviceStyle)) return { error: `serviceStyle must be one of ${SERVICE_STYLES.join(', ')}.` };
  }
  if (quote !== undefined) {
    if (blank(quote)) {
      quote = null;
    } else {
      const n = typeof quote === 'number' || typeof quote === 'string' ? Number(quote) : NaN;
      const cents = n * 100;
      if (!Number.isFinite(n) || n < 0 || n >= 100000 || Math.abs(cents - Math.round(cents)) > 1e-6) {
        return { error: 'Quoted price per guest must be a number from 0 to 99999.99 with at most 2 decimals, or empty.' };
      }
      quote = Math.round(cents) / 100;
    }
  }
  return { extras: { serviceStyle, quote } };
}

// Whether the migration has been run yet. Remembered once it has.
let ready = false;
async function extrasReady(db) {
  if (!ready) {
    const { rows } = await db.query("SELECT to_regclass('booking_requests_dish') IS NOT NULL AS ready");
    ready = rows[0].ready;
  }
  return ready;
}

// Saves what was sent. Nothing is dropped silently: if the database cannot store a value yet,
// the whole save fails with a message.
export async function saveExtras(db, eventId, { serviceStyle, quote, requestedDishIds = [] }) {
  if (!(await extrasReady(db))) {
    if (serviceStyle == null && quote == null && !requestedDishIds.length) return;
    throw Object.assign(new Error('This cannot be saved until the database is updated (npm run db:migrate)'), { code: 'P0001' });
  }
  if (serviceStyle !== undefined) await db.query('UPDATE event SET service_style = $2 WHERE event_id = $1', [eventId, serviceStyle]);
  if (quote !== undefined) await db.query('UPDATE event SET quoted_price_per_guest = $2 WHERE event_id = $1', [eventId, quote]);
  if (requestedDishIds.length) {
    await db.query(
      `INSERT INTO booking_requests_dish (booking_id, dish_id)
       SELECT booking_id, unnest($2::int[]) FROM booking WHERE event_id = $1`,
      [eventId, requestedDishIds],
    );
  }
}

// Ids of the dishes the client asked for when booking.
export async function getRequestedDishIds(db, eventId) {
  if (!(await extrasReady(db))) return [];
  const { rows } = await db.query(
    `SELECT r.dish_id AS id FROM booking_requests_dish r JOIN booking b ON b.booking_id = r.booking_id
      WHERE b.event_id = $1 ORDER BY r.dish_id`,
    [eventId],
  );
  return rows.map((r) => r.id);
}
