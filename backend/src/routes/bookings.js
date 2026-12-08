import { Router } from 'express';
import { transaction } from '../db.js';
import { toId, toIdList } from './dishes.js';
import { getEvent } from './events.js';
import { parseNeeds, saveNeeds } from '../dietaryNeeds.js';
import { parseExtras, saveExtras } from '../eventExtras.js';

// A client's own booking requests. Mounted at /api/bookings, clients only (see index.js).
// The client is always the signed-in user (req.user.roleId is their client_id), never
// something sent in the request. Responses are events in the same shape as /api/events.
const router = Router();

const RAISE_EXCEPTION = 'P0001';
const FK_VIOLATION = '23503';
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

const text = (value) => (typeof value === 'string' ? value.trim() : '');

// Validates a booking request body. Returns { booking } or { error }.
function parseBooking(body = {}) {
  const name = text(body.name);
  if (!name) return { error: 'Give the event a name.' };
  if (name.length > 150) return { error: 'Event name must be 150 characters or fewer.' };

  const date = text(body.date);
  if (!DATE_RE.test(date) || Number.isNaN(Date.parse(date))) return { error: 'Pick the event date.' };

  const startTime = text(body.startTime);
  const endTime = text(body.endTime);
  if (!TIME_RE.test(startTime) || !TIME_RE.test(endTime)) return { error: 'Pick a start and end time.' };
  if (endTime <= startTime) return { error: 'End time must be after start time.' };

  const guestCount = Number(body.guestCount);
  if (!Number.isInteger(guestCount) || guestCount <= 0) return { error: 'Guests must be a whole number above 0.' };
  if (guestCount > 100000) return { error: 'That guest count is too large.' };

  const venue = text(body.venue);
  if (!venue) return { error: 'Tell us where the event is.' };
  if (venue.length > 200) return { error: 'Venue must be 200 characters or fewer.' };

  const description = text(body.description) || null;
  if (description && description.length > 1000) return { error: 'Notes must be 1000 characters or fewer.' };

  const { needs, error } = parseNeeds(body.dietaryNeeds);
  if (error) return { error };
  // Only the service style: a client never sets the price.
  const { extras, error: extrasError } = parseExtras({ serviceStyle: body.serviceStyle });
  if (extrasError) return { error: extrasError };
  const requestedDishIds = toIdList(body.requestedDishIds);
  if (!requestedDishIds) return { error: 'requestedDishIds must be a list of dish ids.' };

  return { booking: { name, date, startTime, endTime, guestCount, venue, description, needs, extras: { ...extras, requestedDishIds } } };
}

// POST /api/bookings { name, date, startTime, endTime, guestCount, venue, description?, dietaryNeeds?,
//                      serviceStyle?, requestedDishIds? }
// Sends a booking request. It stays pending until an admin approves or rejects it.
router.post('/', async (req, res) => {
  const { booking, error } = parseBooking(req.body);
  if (error) return res.status(400).json({ error });

  try {
    const event = await transaction(async (client) => {
      // Stored function: creates the event (REQUESTED) and its booking (PENDING) together.
      const { rows } = await client.query(
        'SELECT request_booking($1, $2, $3, $4, $5, $6, $7, $8) AS id',
        [req.user.roleId, booking.name, booking.date, booking.startTime, booking.endTime,
          booking.guestCount, booking.venue, booking.description],
      );
      const created = await client.query('SELECT event_id FROM booking WHERE booking_id = $1', [rows[0].id]);
      await saveNeeds(client, created.rows[0].event_id, booking.needs);
      await saveExtras(client, created.rows[0].event_id, booking.extras);
      return getEvent(client, created.rows[0].event_id);
    });
    res.status(201).json(event);
  } catch (err) {
    // For example a date in the past, or a dietary need for more guests than are coming.
    if (err.code === RAISE_EXCEPTION) return res.status(400).json({ error: `${err.message}.` });
    if (err.code === FK_VIOLATION) return res.status(400).json({ error: 'Unknown dietary need or dish.' });
    throw err;
  }
});

// POST /api/bookings/:eventId/cancel
// A client withdraws their own request while it is still pending.
router.post('/:eventId/cancel', async (req, res) => {
  const eventId = toId(req.params.eventId);
  const notFound = () => res.status(404).json({ error: 'Event not found.' });
  if (!eventId) return notFound();

  const result = await transaction(async (client) => {
    const { rows } = await client.query(
      'SELECT booking_id, booking_status FROM booking WHERE event_id = $1 AND client_id = $2 FOR UPDATE',
      [eventId, req.user.roleId],
    );
    if (!rows[0]) return { missing: true };
    if (rows[0].booking_status !== 'PENDING') {
      return { error: 'Only a pending request can be cancelled here. Contact us to change a confirmed event.' };
    }
    await client.query("UPDATE booking SET booking_status = 'CANCELLED' WHERE booking_id = $1", [rows[0].booking_id]);
    await client.query("UPDATE event SET event_status = 'CANCELLED' WHERE event_id = $1", [eventId]);
    return { event: await getEvent(client, eventId) };
  });

  if (result.missing) return notFound();
  if (result.error) return res.status(400).json({ error: result.error });
  res.json(result.event);
});

export default router;
