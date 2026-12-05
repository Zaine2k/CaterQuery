import { Router } from 'express';
import { query } from '../db.js';
import { getDishes } from './dishes.js';

// The public, view-only menu behind an event's QR code. Mounted at /api/public/menus.
// No login: the menu's qr_token is the only key. Guests can browse dishes, photos,
// ingredients, allergens and dietary tags; ordering is done in person with staff.
// The response has the same shape as the mock api.menu() the menu page was built on.
const router = Router();

// menu.qr_token is a UUID column. Checking the format first means a bad link gets a
// 404 instead of a Postgres "invalid input syntax for type uuid" error (a 500).
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const notValid = (res) => res.status(404).json({ error: 'This menu link is not valid.' });

// GET /api/public/menus/:token
// -> { event: { name, date: 'YYYY-MM-DD', venue }, dishes, tags, ingredients }
router.get('/:token', async (req, res) => {
  const { token } = req.params;
  if (!UUID.test(token)) return notValid(res);

  const { rows } = await query(
    `SELECT e.event_name AS name,
            to_char(e.event_date, 'YYYY-MM-DD') AS date,
            COALESCE(e.venue, '') AS venue,
            e.event_status AS status
       FROM menu m
       JOIN event e ON e.event_id = m.event_id
      WHERE m.qr_token = $1`,
    [token],
  );
  const event = rows[0];
  // A cancelled event's menu is no longer served.
  if (!event || event.status === 'CANCELLED') return notValid(res);

  // Stored procedure: the dishes on the menu behind this QR token.
  const menu = await query('SELECT dish_id FROM get_public_menu($1)', [token]);
  const ids = menu.rows.map((r) => r.dish_id);
  // Guests see spiceLevel but never the price: strip pricePerGuest here, whatever getDishes returns.
  const dishes = ids.length
    ? (await getDishes({ query }, { ids })).map(({ pricePerGuest, ...dish }) => dish)
    : [];

  const [tags, ingredients] = await Promise.all([
    query('SELECT tag_id AS id, name, kind FROM tag_list ORDER BY kind, name'),
    // Only the ingredients of dishes on this menu.
    query(
      `SELECT DISTINCT i.ingredient_id AS id, i.ingredient_name AS name
         FROM ingredient i
         JOIN dish_contains_ingredient dci ON dci.ingredient_id = i.ingredient_id
        WHERE dci.dish_id = ANY($1::int[])
        ORDER BY i.ingredient_name`,
      [ids],
    ),
  ]);

  const { name, date, venue } = event;
  res.json({ event: { name, date, venue }, dishes, tags: tags.rows, ingredients: ingredients.rows });
});

export default router;
