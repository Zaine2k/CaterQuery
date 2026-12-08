import { Router } from 'express';
import { query } from '../db.js';
import { getDishes } from './dishes.js';

// The dishes shown on the homepage. Mounted at /api/public/dishes. No login, and never prices.
const router = Router();

// GET /api/public/dishes -> { dishes, tags, ingredients }
// timesChosen: how many confirmed or completed events have the dish on their menu.
router.get('/', async (_req, res) => {
  const [dishes, tags, ingredients, chosen] = await Promise.all([
    getDishes({ query }),
    query('SELECT tag_id AS id, name, kind FROM tag_list ORDER BY kind, name'),
    query('SELECT ingredient_id AS id, ingredient_name AS name FROM ingredient ORDER BY ingredient_name'),
    query(
      `SELECT mid.dish_id AS id, COUNT(*)::int AS times
         FROM menu_includes_dish mid
         JOIN event e ON e.event_id = mid.event_id
        WHERE e.event_status IN ('CONFIRMED', 'COMPLETED')
        GROUP BY mid.dish_id`,
    ),
  ]);
  const times = new Map(chosen.rows.map((r) => [r.id, r.times]));
  res.json({
    dishes: dishes.map(({ pricePerGuest, ...dish }) => ({ ...dish, timesChosen: times.get(dish.id) ?? 0 })),
    tags: tags.rows,
    ingredients: ingredients.rows,
  });
});

export default router;
