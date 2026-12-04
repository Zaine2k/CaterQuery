import { Router } from 'express';
import { query, transaction } from '../db.js';

// Dish profiles plus the lookup lists the dish form needs (tags, ingredients).
// Mounted at /api, so paths below are /api/dishes, /api/tags and /api/ingredients.
// Responses use the same camelCase shape as frontend/src/api/mockData.js.
const router = Router();

const FK_VIOLATION = '23503';
const RESTRICT_VIOLATION = '23001';

export const toId = (value) => {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
};

// "1,2,3" or ["1","2"] -> [1, 2, 3]. Returns null if any entry is not a valid id.
export function toIdList(value) {
  if (value === undefined || value === '') return [];
  const raw = Array.isArray(value) ? value : String(value).split(',');
  const ids = raw.map(toId);
  return ids.includes(null) ? null : [...new Set(ids)];
}

const DISH_COLUMNS = `
  d.dish_id AS id,
  d.name,
  COALESCE(d.description, '') AS description,
  COALESCE(d.photo_url, '') AS "photoUrl",
  ARRAY(SELECT ingredient_id FROM dish_ingredient WHERE dish_id = d.dish_id ORDER BY ingredient_id) AS "ingredientIds",
  ARRAY(SELECT tag_id FROM dish_tag WHERE dish_id = d.dish_id ORDER BY tag_id) AS "tagIds"`;

export async function getDishes(db, { ids, diet = [], free = [], search = '' } = {}) {
  const { rows } = await db.query(
    `SELECT ${DISH_COLUMNS}
       FROM dish d
      WHERE ($1::int[] IS NULL OR d.dish_id = ANY($1))
        -- has every selected diet tag
        AND NOT EXISTS (
          SELECT 1 FROM unnest($2::int[]) AS want(tag_id)
           WHERE NOT EXISTS (SELECT 1 FROM dish_tag dt WHERE dt.dish_id = d.dish_id AND dt.tag_id = want.tag_id))
        -- has none of the selected allergens
        AND NOT EXISTS (SELECT 1 FROM dish_tag dt WHERE dt.dish_id = d.dish_id AND dt.tag_id = ANY($3::int[]))
        AND ($4::text = '' OR d.name ILIKE '%' || $4::text || '%')
      ORDER BY d.name`,
    [ids ?? null, diet, free, search.trim()],
  );
  return rows;
}

const getDish = async (db, id) => (await getDishes(db, { ids: [id] }))[0] ?? null;

// Validates a dish body. Returns { dish } or { error }.
function parseDish(body = {}) {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!name) return { error: 'Name is required.' };
  if (name.length > 150) return { error: 'Name must be 150 characters or fewer.' };

  const ingredientIds = toIdList(body.ingredientIds);
  const tagIds = toIdList(body.tagIds);
  if (!ingredientIds || !tagIds) return { error: 'ingredientIds and tagIds must be lists of ids.' };

  const text = (v) => (typeof v === 'string' && v.trim() ? v.trim() : null);
  return { dish: { name, description: text(body.description), photoUrl: text(body.photoUrl), ingredientIds, tagIds } };
}

async function replaceLinks(client, dishId, { ingredientIds, tagIds }) {
  await client.query('DELETE FROM dish_ingredient WHERE dish_id = $1', [dishId]);
  await client.query('DELETE FROM dish_tag WHERE dish_id = $1', [dishId]);
  await client.query(
    'INSERT INTO dish_ingredient (dish_id, ingredient_id) SELECT $1, unnest($2::int[])',
    [dishId, ingredientIds],
  );
  await client.query('INSERT INTO dish_tag (dish_id, tag_id) SELECT $1, unnest($2::int[])', [dishId, tagIds]);
}

// Shared by create and update. Unknown ingredient or tag ids -> 400.
async function saveDish(res, id, body) {
  const { dish, error } = parseDish(body);
  if (error) return res.status(400).json({ error });

  try {
    const saved = await transaction(async (client) => {
      let dishId = id;
      if (dishId) {
        const { rowCount } = await client.query(
          'UPDATE dish SET name = $2, description = $3, photo_url = $4 WHERE dish_id = $1',
          [dishId, dish.name, dish.description, dish.photoUrl],
        );
        if (!rowCount) return null;
      } else {
        const { rows } = await client.query(
          'INSERT INTO dish (name, description, photo_url) VALUES ($1, $2, $3) RETURNING dish_id',
          [dish.name, dish.description, dish.photoUrl],
        );
        dishId = rows[0].dish_id;
      }
      await replaceLinks(client, dishId, dish);
      return getDish(client, dishId);
    });
    if (!saved) return res.status(404).json({ error: 'Dish not found.' });
    res.status(id ? 200 : 201).json(saved);
  } catch (err) {
    if (err.code === FK_VIOLATION) return res.status(400).json({ error: 'Unknown ingredient or tag id.' });
    throw err;
  }
}

// GET /api/dishes?diet=1,2&free=10,11&search=rice
// diet: must have every listed diet tag. free: must have none of the listed allergens.
router.get('/dishes', async (req, res) => {
  const diet = toIdList(req.query.diet);
  const free = toIdList(req.query.free);
  if (!diet || !free) return res.status(400).json({ error: 'diet and free must be comma-separated ids.' });
  const search = typeof req.query.search === 'string' ? req.query.search : '';
  res.json(await getDishes({ query }, { diet, free, search }));
});

router.get('/dishes/:id', async (req, res) => {
  const id = toId(req.params.id);
  const dish = id && (await getDish({ query }, id));
  if (!dish) return res.status(404).json({ error: 'Dish not found.' });
  res.json(dish);
});

router.post('/dishes', (req, res) => saveDish(res, null, req.body));

router.put('/dishes/:id', (req, res) => {
  const id = toId(req.params.id);
  if (!id) return res.status(404).json({ error: 'Dish not found.' });
  return saveDish(res, id, req.body);
});

// Refuses to delete a dish that is still on an event menu.
router.delete('/dishes/:id', async (req, res) => {
  const id = toId(req.params.id);
  if (!id) return res.status(404).json({ error: 'Dish not found.' });

  const inUse = async () => {
    const { rows } = await query('SELECT COUNT(*)::int AS n FROM event_dish WHERE dish_id = $1', [id]);
    const n = rows[0].n;
    return `This dish is on ${n} event menu${n === 1 ? '' : 's'}. Remove it from those first.`;
  };

  try {
    const { rowCount } = await query('DELETE FROM dish WHERE dish_id = $1', [id]);
    if (!rowCount) return res.status(404).json({ error: 'Dish not found.' });
    res.status(204).end();
  } catch (err) {
    // event_dish.dish_id is ON DELETE RESTRICT (23001); a NO ACTION FK would raise 23503 instead.
    if (err.code === RESTRICT_VIOLATION || err.code === FK_VIOLATION) return res.status(409).json({ error: await inUse() });
    throw err;
  }
});

// GET /api/tags -> diet categories and allergens: [{ id, name, kind: 'diet' | 'allergen' }]
router.get('/tags', async (_req, res) => {
  const { rows } = await query('SELECT tag_id AS id, name, kind FROM dietary_tag ORDER BY kind, name');
  res.json(rows);
});

router.get('/ingredients', async (_req, res) => {
  const { rows } = await query('SELECT ingredient_id AS id, name FROM ingredient ORDER BY name');
  res.json(rows);
});

// POST /api/ingredients { name } -> returns the existing ingredient if the name matches (any case).
router.post('/ingredients', async (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  if (!name) return res.status(400).json({ error: 'Name is required.' });
  if (name.length > 100) return res.status(400).json({ error: 'Name must be 100 characters or fewer.' });

  const existing = await query('SELECT ingredient_id AS id, name FROM ingredient WHERE lower(name) = lower($1)', [name]);
  if (existing.rows[0]) return res.json(existing.rows[0]);

  const { rows } = await query(
    `INSERT INTO ingredient (name) VALUES ($1)
     ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
     RETURNING ingredient_id AS id, name`,
    [name],
  );
  res.status(201).json(rows[0]);
});

export default router;
