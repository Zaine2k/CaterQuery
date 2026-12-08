import { Router } from 'express';
import { query, transaction } from '../db.js';
import { toId, toIdList } from './dishes.js';
import { getNeeds, parseNeeds, saveNeeds } from '../dietaryNeeds.js';
import { getRequestedDishIds, parseExtras, saveExtras } from '../eventExtras.js';
import { emailBookingDecision } from '../email.js';

// Events with their booking, client, assigned staff and menu. Mounted at /api/events.
// Responses use the same camelCase shape as frontend/src/api/mockData.js.
const router = Router();

const FK_VIOLATION = '23503';
const RESTRICT_VIOLATION = '23001';
const RAISE_EXCEPTION = 'P0001';
const INVALID_VALUE_CODES = ['22007', '22008', '22P02', '23514'];

const STATUSES = ['REQUESTED', 'CONFIRMED', 'COMPLETED', 'CANCELLED'];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;

const notFound = (res) => res.status(404).json({ error: 'Event not found.' });
const badRequest = (res, error) => res.status(400).json({ error });

// Turns known database errors into 400s. Anything else is rethrown (-> 500 handler).
function sendDbError(res, err) {
  if (err.code === RAISE_EXCEPTION) return res.status(400).json({ error: err.message });
  if (err.code === FK_VIOLATION) return badRequest(res, 'Unknown client, staff or dish id.');
  if (INVALID_VALUE_CODES.includes(err.code)) return badRequest(res, 'Invalid value.');
  throw err;
}

const EVENT_SELECT = `
  SELECT e.event_id AS id,
         e.event_name AS name,
         to_char(e.event_date, 'YYYY-MM-DD') AS date,
         to_char(e.start_time, 'HH24:MI') AS "startTime",
         to_char(e.end_time, 'HH24:MI') AS "endTime",
         e.venue,
         e.expected_guest_count AS "guestCount",
         e.event_status AS status,
         -- Read through to_jsonb so this works before db/migrations/005_booking_choices.sql has run.
         to_jsonb(e)->>'service_style' AS "serviceStyle",
         (to_jsonb(e)->>'quoted_price_per_guest')::float8 AS "quotedPricePerGuest",
         b.booking_id AS "bookingId",
         b.booking_status AS "bookingStatus",
         b.description AS "bookingDescription",
         b.client_id AS "clientId",
         u.fname || ' ' || u.lname AS "clientName",
         ARRAY(SELECT sae.staff_id FROM staff_assigned_to_event sae
                WHERE sae.event_id = e.event_id ORDER BY sae.staff_id) AS "staffIds",
         ARRAY(SELECT mid.dish_id FROM menu_includes_dish mid
                WHERE mid.event_id = e.event_id ORDER BY mid.dish_id) AS "dishIds",
         m.qr_token::text AS "qrToken",
         -- Money: price_per_guest is read through to_jsonb so this still works before
         -- db/migrations/003_dish_price_spice.sql has run (estimate is then 0).
         est.estimate,
         COALESCE(pd.paid, 0)::float8 AS paid,
         GREATEST(est.estimate - COALESCE(pd.paid, 0), 0)::float8 AS balance,
         est."unpricedCount"
    FROM event e
    LEFT JOIN booking b ON b.event_id = e.event_id
    LEFT JOIN client c ON c.client_id = b.client_id
    LEFT JOIN app_user u ON u.user_id = c.user_id
    LEFT JOIN menu m ON m.event_id = e.event_id
    CROSS JOIN LATERAL (
      -- estimate = price per guest x guests. The price per guest is the admin's quote or, without
      -- one, the sum of the menu's priced dishes. unpricedCount = menu dishes still "on request",
      -- which only matters when there is no quote.
      SELECT ROUND(COALESCE((to_jsonb(e)->>'quoted_price_per_guest')::numeric,
                            SUM((to_jsonb(d)->>'price_per_guest')::numeric), 0) * e.expected_guest_count, 2)::float8 AS estimate,
             CASE WHEN to_jsonb(e)->>'quoted_price_per_guest' IS NULL
                  THEN COUNT(*) FILTER (WHERE to_jsonb(d)->>'price_per_guest' IS NULL) ELSE 0 END::int AS "unpricedCount"
        FROM menu_includes_dish mid
        JOIN dish d ON d.dish_id = mid.dish_id
       WHERE mid.event_id = e.event_id
    ) est
    LEFT JOIN LATERAL (
      SELECT SUM(p.amount) AS paid
        FROM payment p
       WHERE p.booking_id = b.booking_id AND p.payment_status = 'COMPLETED'
    ) pd ON TRUE`;

// filters: { statuses: string[] (upper case), staffId, clientId } - all optional.
export async function listEvents(db, { statuses = [], staffId = null, clientId = null } = {}) {
  const { rows } = await db.query(
    `${EVENT_SELECT}
      WHERE (cardinality($1::text[]) = 0 OR e.event_status = ANY($1::text[]))
        AND ($2::int IS NULL OR EXISTS (
              SELECT 1 FROM staff_assigned_to_event s WHERE s.event_id = e.event_id AND s.staff_id = $2))
        AND ($3::int IS NULL OR b.client_id = $3)
      ORDER BY e.event_date, e.start_time, e.event_id`,
    [statuses, staffId, clientId],
  );
  return rows;
}

// One event, with its guests' dietary needs and the dishes the client asked for (the list above leaves those out).
export async function getEvent(db, id) {
  const { rows } = await db.query(`${EVENT_SELECT} WHERE e.event_id = $1`, [id]);
  if (!rows[0]) return null;
  return { ...rows[0], dietaryNeeds: await getNeeds(db, id), requestedDishIds: await getRequestedDishIds(db, id) };
}

// The event as this user is allowed to see it: admins and staff see every event,
// a client only their own. Returns null if it does not exist or is not theirs.
async function visibleEvent(user, id) {
  const event = await getEvent({ query }, id);
  if (!event) return null;
  if (user.role === 'client' && event.clientId !== user.roleId) return null;
  return event;
}

// Validates an event body. Returns { event } or { error }.
// staffIds / dishIds are null when omitted (PUT leaves them unchanged; POST treats them as empty).
function parseEvent(body = {}) {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!name) return { error: 'Name is required.' };
  if (name.length > 150) return { error: 'Name must be 150 characters or fewer.' };

  const date = typeof body.date === 'string' ? body.date.trim() : '';
  if (!DATE_RE.test(date)) return { error: 'Date is required (YYYY-MM-DD).' };

  const guestCount = Number(body.guestCount);
  if (!Number.isInteger(guestCount) || guestCount <= 0) return { error: 'Guest count must be a whole number above 0.' };

  const venue = typeof body.venue === 'string' && body.venue.trim() ? body.venue.trim() : null;
  if (venue && venue.length > 200) return { error: 'Venue must be 200 characters or fewer.' };

  const times = {};
  for (const key of ['startTime', 'endTime']) {
    const v = typeof body[key] === 'string' ? body[key].trim() : '';
    if (v && !TIME_RE.test(v)) return { error: `${key} must look like HH:MM.` };
    times[key] = v || null;
  }
  if (times.startTime && times.endTime && times.endTime <= times.startTime) {
    return { error: 'End time must be after start time.' };
  }

  const staffIds = body.staffIds === undefined ? null : toIdList(body.staffIds);
  const dishIds = body.dishIds === undefined ? null : toIdList(body.dishIds);
  if (body.staffIds !== undefined && !staffIds) return { error: 'staffIds must be a list of staff ids.' };
  if (body.dishIds !== undefined && !dishIds) return { error: 'dishIds must be a list of dish ids.' };

  const { needs, error } = parseNeeds(body.dietaryNeeds);
  if (error) return { error };
  const { extras, error: extrasError } = parseExtras(body);
  if (extrasError) return { error: extrasError };

  return { event: { name, date, guestCount, venue, ...times, staffIds, dishIds, needs, extras } };
}

// GET /api/events?status=confirmed,requested&staffId=3&clientId=2
router.get('/', async (req, res) => {
  let statuses = [];
  if (req.query.status !== undefined && req.query.status !== '') {
    const raw = Array.isArray(req.query.status) ? req.query.status : String(req.query.status).split(',');
    statuses = raw.map((s) => String(s).trim().toUpperCase()).filter(Boolean);
    if (statuses.some((s) => !STATUSES.includes(s))) {
      return badRequest(res, `status must be one of ${STATUSES.join(', ')}.`);
    }
  }
  const staffId = req.query.staffId === undefined ? null : toId(req.query.staffId);
  let clientId = req.query.clientId === undefined ? null : toId(req.query.clientId);
  if (req.query.staffId !== undefined && !staffId) return badRequest(res, 'staffId must be an id.');
  if (req.query.clientId !== undefined && !clientId) return badRequest(res, 'clientId must be an id.');
  // A client's list is always limited to their own events, whatever the query says.
  if (req.user.role === 'client') clientId = req.user.roleId;

  await query('CALL complete_past_events()');
  res.json(await listEvents({ query }, { statuses, staffId, clientId }));
});

router.get('/:id', async (req, res) => {
  const id = toId(req.params.id);
  const event = id && (await visibleEvent(req.user, id));
  if (!event) return notFound(res);
  res.json(event);
});

// POST /api/events { clientId, name, date, guestCount, venue, startTime, endTime, staffIds, dishIds, dietaryNeeds,
//                    serviceStyle, quotedPricePerGuest }
// An admin creates a confirmed event (with its approved booking and menu) for a client.
// The admin is the signed-in user (index.js only lets admins reach this route).
router.post('/', async (req, res) => {
  const adminId = req.user.roleId;
  const clientId = toId(req.body?.clientId);
  if (!clientId) return badRequest(res, 'clientId is required.');
  const { event, error } = parseEvent(req.body);
  if (error) return badRequest(res, error);

  try {
    const created = await transaction(async (client) => {
      const { rows } = await client.query(
        'SELECT create_event_for_client($1, $2, $3, $4, $5, $6, $7, $8) AS id',
        [adminId, clientId, event.name, event.date, event.guestCount, event.venue, event.startTime, event.endTime],
      );
      const eventId = rows[0].id;
      for (const staffId of event.staffIds ?? []) {
        await client.query('CALL assign_staff_to_event($1, $2)', [staffId, eventId]);
      }
      await client.query('CALL set_menu_dishes($1, $2)', [eventId, event.dishIds ?? []]);
      await saveNeeds(client, eventId, event.needs);
      await saveExtras(client, eventId, event.extras);
      return getEvent(client, eventId);
    });
    res.status(201).json(created);
  } catch (err) {
    sendDbError(res, err);
  }
});

// PUT /api/events/:id - same body as POST (adminId not needed).
// staffIds / dishIds / dietaryNeeds / serviceStyle / quotedPricePerGuest are only changed when present in the body.
router.put('/:id', async (req, res) => {
  const id = toId(req.params.id);
  if (!id) return notFound(res);
  const clientId = req.body?.clientId === undefined ? null : toId(req.body.clientId);
  if (req.body?.clientId !== undefined && !clientId) return badRequest(res, 'clientId must be an id.');
  const { event, error } = parseEvent(req.body);
  if (error) return badRequest(res, error);

  try {
    const updated = await transaction(async (client) => {
      const locked = await client.query('SELECT 1 FROM event WHERE event_id = $1 FOR UPDATE', [id]);
      if (!locked.rowCount) return null;

      await client.query(
        `UPDATE event
            SET event_name = $2, event_date = $3, start_time = $4, end_time = $5,
                venue = $6, expected_guest_count = $7
          WHERE event_id = $1`,
        [id, event.name, event.date, event.startTime, event.endTime, event.venue, event.guestCount],
      );
      if (clientId) {
        await client.query('UPDATE booking SET client_id = $2 WHERE event_id = $1', [id, clientId]);
      }

      if (event.staffIds) {
        const { rows } = await client.query('SELECT staff_id FROM staff_assigned_to_event WHERE event_id = $1', [id]);
        const current = rows.map((r) => r.staff_id);
        await client.query(
          'DELETE FROM staff_assigned_to_event WHERE event_id = $1 AND staff_id <> ALL($2::int[])',
          [id, event.staffIds],
        );
        // Only call the procedure for newly added staff: it refuses completed/cancelled events,
        // so re-assigning existing staff would make those events impossible to edit.
        for (const staffId of event.staffIds.filter((s) => !current.includes(s))) {
          await client.query('CALL assign_staff_to_event($1, $2)', [staffId, id]);
        }
      }
      if (event.dishIds) {
        await client.query('CALL set_menu_dishes($1, $2)', [id, event.dishIds]);
      }
      await saveNeeds(client, id, event.needs);
      await saveExtras(client, id, event.extras);
      return getEvent(client, id);
    });
    if (!updated) return notFound(res);
    res.json(updated);
  } catch (err) {
    sendDbError(res, err);
  }
});

// PATCH /api/events/:id/status { status: 'COMPLETED' | 'CANCELLED' } - only from CONFIRMED.
// REQUESTED events change only through approve / reject.
router.patch('/:id/status', async (req, res) => {
  const id = toId(req.params.id);
  if (!id) return notFound(res);
  const next = typeof req.body?.status === 'string' ? req.body.status.trim().toUpperCase() : '';
  if (next !== 'COMPLETED' && next !== 'CANCELLED') {
    return badRequest(res, 'status must be COMPLETED or CANCELLED.');
  }

  try {
    const result = await transaction(async (client) => {
      const { rows } = await client.query('SELECT event_status FROM event WHERE event_id = $1 FOR UPDATE', [id]);
      if (!rows[0]) return { missing: true };
      const current = rows[0].event_status;
      if (current !== 'CONFIRMED') {
        const hint = current === 'REQUESTED' ? ' Requested events are changed by approving or rejecting the booking.' : '';
        return { error: `Only a confirmed event can be marked ${next.toLowerCase()} (this one is ${current.toLowerCase()}).${hint}` };
      }
      await client.query('UPDATE event SET event_status = $2 WHERE event_id = $1', [id, next]);
      if (next === 'CANCELLED') {
        await client.query("UPDATE booking SET booking_status = 'CANCELLED' WHERE event_id = $1", [id]);
      }
      return { event: await getEvent(client, id) };
    });
    if (result.missing) return notFound(res);
    if (result.error) return badRequest(res, result.error);
    res.json(result.event);
  } catch (err) {
    sendDbError(res, err);
  }
});

// Shared by approve and reject: calls the stored procedure for the event's booking.
async function decideBooking(req, res, procedure) {
  const id = toId(req.params.id);
  if (!id) return notFound(res);
  const adminId = req.user.roleId; // the signed-in admin

  try {
    const result = await transaction(async (client) => {
      const exists = await client.query('SELECT 1 FROM event WHERE event_id = $1', [id]);
      if (!exists.rowCount) return { missing: true };
      const { rows } = await client.query('SELECT booking_id FROM booking WHERE event_id = $1', [id]);
      if (!rows[0]) return { noBooking: true };
      await client.query(`CALL ${procedure}($1, $2)`, [rows[0].booking_id, adminId]);
      return { event: await getEvent(client, id) };
    });
    if (result.missing) return notFound(res);
    if (result.noBooking) return res.status(404).json({ error: 'This event has no booking.' });
    await emailBookingDecision(result.event, procedure === 'approve_booking');
    res.json(result.event);
  } catch (err) {
    sendDbError(res, err);
  }
}

router.post('/:id/approve', (req, res) => decideBooking(req, res, 'approve_booking'));
router.post('/:id/reject', (req, res) => decideBooking(req, res, 'reject_booking'));

// Deleting the event cascades to its booking, but payment.booking_id is ON DELETE RESTRICT.
router.delete('/:id', async (req, res) => {
  const id = toId(req.params.id);
  if (!id) return notFound(res);
  try {
    const { rowCount } = await query('DELETE FROM event WHERE event_id = $1', [id]);
    if (!rowCount) return notFound(res);
    res.json({ ok: true });
  } catch (err) {
    if (err.code === RESTRICT_VIOLATION || err.code === FK_VIOLATION) {
      return badRequest(res, "This event has payments and can't be deleted.");
    }
    sendDbError(res, err);
  }
});

// GET /api/events/:id/payments - never includes full card numbers or cvv.
// For admins, and for the client the event belongs to.
router.get('/:id/payments', async (req, res) => {
  const id = toId(req.params.id);
  if (!id) return notFound(res);
  if (req.user.role === 'staff') return res.status(403).json({ error: 'Your account cannot do that.' });
  if (!(await visibleEvent(req.user, id))) return notFound(res);

  const { rows } = await query(
    `SELECT p.payment_id AS id,
            p.payment_date AS date,
            p.payment_status AS status,
            p.amount,
            CASE WHEN cc.payment_id IS NOT NULL THEN 'Credit card' ELSE 'Apple Pay' END AS method,
            COALESCE(right(cc.card_number, 4), ap.four_digits_of_card::text) AS "lastFour"
       FROM booking b
       JOIN payment p ON p.booking_id = b.booking_id
       LEFT JOIN credit_card cc ON cc.payment_id = p.payment_id
       LEFT JOIN apple_pay ap ON ap.payment_id = p.payment_id
      WHERE b.event_id = $1
      ORDER BY p.payment_date, p.payment_id`,
    [id],
  );
  res.json(rows.map((r) => ({ ...r, amount: Number(r.amount) })));
});

export default router;
