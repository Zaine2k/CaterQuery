import { Router } from 'express';
import { query, transaction } from '../db.js';
import { toId, toIdList } from './dishes.js';

// An event's menu: which dish profiles are served at it. Mounted at /api/menus.
// The QR code is drawn on the client from qrToken (see QrCard.jsx); it links to /menu/:qrToken.
const router = Router();

const FK_VIOLATION = '23503';
const notFound = (res) => res.status(404).json({ error: 'Event not found.' });

// Returns { eventId, qrToken, dishIds } or null if the event does not exist.
// qrToken is null until the event has a menu (a booking that is still pending has none).
async function getMenu(db, eventId) {
  const { rows } = await db.query(
    `SELECT e.event_id AS "eventId",
            m.qr_token AS "qrToken",
            ARRAY(SELECT dish_id FROM menu_includes_dish WHERE event_id = e.event_id ORDER BY dish_id) AS "dishIds"
       FROM event e
       LEFT JOIN menu m ON m.event_id = e.event_id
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
      // Stored procedure: creates the menu if needed, then makes its dishes exactly dishIds.
      await client.query('CALL set_menu_dishes($1, $2)', [eventId, dishIds]);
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
    const menu = await transaction(async (client) => {
      // Make sure the event has a menu row, then add the dish to it.
      await client.query(
        `INSERT INTO menu (event_id, menu_title)
         SELECT event_id, event_name || ' Menu' FROM event WHERE event_id = $1
         ON CONFLICT (event_id) DO NOTHING`,
        [eventId],
      );
      await client.query(
        `INSERT INTO menu_includes_dish (menu_id, event_id, dish_id)
         SELECT menu_id, event_id, $2 FROM menu WHERE event_id = $1
         ON CONFLICT DO NOTHING`,
        [eventId, dishId],
      );
      return getMenu(client, eventId);
    });
    if (!menu) return notFound(res);
    res.json(menu);
  } catch (err) {
    if (err.code === FK_VIOLATION) return res.status(400).json({ error: 'Unknown dish id.' });
    throw err;
  }
});

// DELETE /api/menus/:eventId/dishes/:dishId -> removes one dish from the menu.
router.delete('/:eventId/dishes/:dishId', async (req, res) => {
  const eventId = toId(req.params.eventId);
  const dishId = toId(req.params.dishId);
  if (!eventId) return notFound(res);
  if (dishId) await query('DELETE FROM menu_includes_dish WHERE event_id = $1 AND dish_id = $2', [eventId, dishId]);
  const menu = await getMenu({ query }, eventId);
  if (!menu) return notFound(res);
  res.json(menu);
});

export default router;
