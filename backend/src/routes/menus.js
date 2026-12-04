import { Router } from 'express';
import { query, transaction } from '../db.js';
import { toId, toIdList } from './dishes.js';

// An event's menu: which dish profiles are served at it. Mounted at /api/menus.
// The QR code is drawn on the client from qrToken (see QrCard.jsx); it links to /menu/:qrToken.
const router = Router();

const FK_VIOLATION = '23503';
const notFound = (res) => res.status(404).json({ error: 'Event not found.' });

// Returns { eventId, qrToken, dishIds } or null if the event does not exist.
async function getMenu(db, eventId) {
  const { rows } = await db.query(
    `SELECT e.event_id AS "eventId",
            e.qr_token AS "qrToken",
            ARRAY(SELECT dish_id FROM event_dish WHERE event_id = e.event_id ORDER BY dish_id) AS "dishIds"
       FROM event e
      WHERE e.event_id = $1`,
    [eventId],
  );
  return rows[0] ?? null;
}

router.get('/:eventId', async (req, res) => {
  const eventId = toId(req.params.eventId);
  const menu = eventId && (await getMenu({ query }, eventId));
  if (!menu) return notFound(res);
  res.json(menu);
});

// PUT /api/menus/:eventId { dishIds: [1, 2, 3] } -> replaces the whole menu (used when saving the menu builder).
router.put('/:eventId', async (req, res) => {
  const eventId = toId(req.params.eventId);
  if (!eventId) return notFound(res);
  const dishIds = toIdList(req.body?.dishIds);
  if (!dishIds) return res.status(400).json({ error: 'dishIds must be a list of dish ids.' });

  try {
    const menu = await transaction(async (client) => {
      // Lock the event row so two saves of the same menu cannot interleave.
      const { rowCount } = await client.query('SELECT 1 FROM event WHERE event_id = $1 FOR UPDATE', [eventId]);
      if (!rowCount) return null;
      await client.query('DELETE FROM event_dish WHERE event_id = $1', [eventId]);
      await client.query('INSERT INTO event_dish (event_id, dish_id) SELECT $1, unnest($2::int[])', [eventId, dishIds]);
      return getMenu(client, eventId);
    });
    if (!menu) return notFound(res);
    res.json(menu);
  } catch (err) {
    if (err.code === FK_VIOLATION) return res.status(400).json({ error: 'Unknown dish id.' });
    throw err;
  }
});

// POST /api/menus/:eventId/dishes { dishId } -> adds one dish (no-op if already on the menu).
router.post('/:eventId/dishes', async (req, res) => {
  const eventId = toId(req.params.eventId);
  if (!eventId) return notFound(res);
  const dishId = toId(req.body?.dishId);
  if (!dishId) return res.status(400).json({ error: 'dishId is required.' });

  try {
    await query(
      'INSERT INTO event_dish (event_id, dish_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [eventId, dishId],
    );
  } catch (err) {
    if (err.code !== FK_VIOLATION) throw err;
    const event = await query('SELECT 1 FROM event WHERE event_id = $1', [eventId]);
    return event.rowCount ? res.status(400).json({ error: 'Unknown dish id.' }) : notFound(res);
  }
  res.json(await getMenu({ query }, eventId));
});

// DELETE /api/menus/:eventId/dishes/:dishId -> removes one dish from the menu.
router.delete('/:eventId/dishes/:dishId', async (req, res) => {
  const eventId = toId(req.params.eventId);
  const dishId = toId(req.params.dishId);
  if (!eventId) return notFound(res);
  if (dishId) await query('DELETE FROM event_dish WHERE event_id = $1 AND dish_id = $2', [eventId, dishId]);
  const menu = await getMenu({ query }, eventId);
  if (!menu) return notFound(res);
  res.json(menu);
});

export default router;
