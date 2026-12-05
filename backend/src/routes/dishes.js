import { Router } from 'express';
import { query, transaction } from '../db.js';

// Dish profiles plus the lookup lists the dish form needs (tags, ingredients).
// Mounted at /api, so paths below are /api/dishes, /api/tags and /api/ingredients.
// Responses use the same camelCase shape as frontend/src/api/mockData.js.
const router = Router();

const FK_VIOLATION = '23503';
const RESTRICT_VIOLATION = '23001';
const UNIQUE_VIOLATION = '23505';

// Tag ids come from the tag_list view: dietary categories keep their own id,
// allergens are offset by 1000 (see db/procedures.sql).
const ALLERGEN_OFFSET = 1000;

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
  d.dish_name AS name,
  COALESCE(d.description, '') AS description,
  COALESCE(d.photo, '') AS "photoUrl",
  -- Read through to_jsonb so this still works on a database that has not run
  -- db/migrations/001_dish_course.sql yet (course is then null).
  to_jsonb(d)->>'course' AS course,
  -- Same for price_per_guest / spice_level (db/migrations/003_dish_price_spice.sql).
  -- pricePerGuest is null when the price is on request. Never send it on public routes.
  (to_jsonb(d)->>'price_per_guest')::float8 AS "pricePerGuest",
  COALESCE((to_jsonb(d)->>'spice_level')::int, 0) AS "spiceLevel",
  ARRAY(SELECT ingredient_id FROM dish_contains_ingredient WHERE dish_id = d.dish_id ORDER BY ingredient_id) AS "ingredientIds",
  ARRAY(SELECT tag_id FROM dish_tag_list WHERE dish_id = d.dish_id ORDER BY tag_id) AS "tagIds"`;

export async function getDishes(db, { ids, diet = [], free = [], search = '' } = {}) {
  const { rows } = await db.query(
    `SELECT ${DISH_COLUMNS}
       FROM dish d
      WHERE ($1::int[] IS NULL OR d.dish_id = ANY($1))
        -- has every selected diet tag
        AND NOT EXISTS (
          SELECT 1 FROM unnest($2::int[]) AS want(tag_id)
           WHERE NOT EXISTS (SELECT 1 FROM dish_tag_list dt WHERE dt.dish_id = d.dish_id AND dt.tag_id = want.tag_id))
        -- has none of the selected allergens
        AND NOT EXISTS (SELECT 1 FROM dish_tag_list dt WHERE dt.dish_id = d.dish_id AND dt.tag_id = ANY($3::int[]))
        AND ($4::text = '' OR d.dish_name ILIKE '%' || $4::text || '%')
      ORDER BY d.dish_name`,
    [ids ?? null, diet, free, search.trim()],
  );
  return rows;
}

const getDish = async (db, id) => (await getDishes(db, { ids: [id] }))[0] ?? null;

const COURSES = ['APPETIZER', 'MAIN', 'SIDE', 'DESSERT', 'DRINK'];

// Whether dish.course exists yet (added by db/migrations/001_dish_course.sql).
// Remembered once it does, so the check stops after the migration has been run.
let courseColumn = false;
async function hasCourseColumn() {
  if (!courseColumn) {
    const { rowCount } = await query(
      "SELECT 1 FROM information_schema.columns WHERE table_name = 'dish' AND column_name = 'course'",
    );
    courseColumn = rowCount > 0;
  }
  return courseColumn;
}

// Whether dish.price_per_guest and spice_level exist yet (db/migrations/003_dish_price_spice.sql).
let priceColumns = false;
async function hasPriceColumns() {
  if (!priceColumns) {
    const { rowCount } = await query(
      "SELECT 1 FROM information_schema.columns WHERE table_name = 'dish' AND column_name = 'spice_level'",
    );
    priceColumns = rowCount > 0;
  }
  return priceColumns;
}

// Validates a dish body. Returns { dish } or { error }.
function parseDish(body = {}) {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!name) return { error: 'Name is required.' };
  if (name.length > 150) return { error: 'Name must be 150 characters or fewer.' };

  const ingredientIds = toIdList(body.ingredientIds);
  const tagIds = toIdList(body.tagIds);
  if (!ingredientIds || !tagIds) return { error: 'ingredientIds and tagIds must be lists of ids.' };

  // course is optional: a dish saved without one keeps what it has (new dishes start as MAIN).
  const course = typeof body.course === 'string' && body.course.trim() ? body.course.trim().toUpperCase() : null;
  if (course && !COURSES.includes(course)) return { error: `course must be one of ${COURSES.join(', ')}.` };

  // pricePerGuest: optional. null / '' means price on request; otherwise 0 or more, at most 2 decimals.
  // undefined means "not sent": a PUT then leaves the saved price alone.
  let pricePerGuest;
  if (body.pricePerGuest !== undefined) {
    const raw = body.pricePerGuest;
    if (raw === null || (typeof raw === 'string' && raw.trim() === '')) {
      pricePerGuest = null;
    } else {
      const n = typeof raw === 'number' || typeof raw === 'string' ? Number(raw) : NaN;
      const cents = n * 100;
      if (!Number.isFinite(n) || n < 0 || n >= 100000 || Math.abs(cents - Math.round(cents)) > 1e-6) {
        return { error: 'Price per guest must be a number from 0 to 99999.99 with at most 2 decimals, or empty.' };
      }
      pricePerGuest = Math.round(cents) / 100;
    }
  }

  // spiceLevel: optional, a whole number 0 (not spicy) to 3 (hot). Not sent = unchanged on PUT, 0 on POST.
  let spiceLevel;
  if (body.spiceLevel !== undefined && body.spiceLevel !== null && body.spiceLevel !== '') {
    const n = typeof body.spiceLevel === 'number' || typeof body.spiceLevel === 'string' ? Number(body.spiceLevel) : NaN;
    if (!Number.isInteger(n) || n < 0 || n > 3) return { error: 'Spice level must be a whole number from 0 to 3.' };
    spiceLevel = n;
  }

  const text = (v) => (typeof v === 'string' && v.trim() ? v.trim() : null);
  return { dish: { name, description: text(body.description), photoUrl: text(body.photoUrl), course, pricePerGuest, spiceLevel, ingredientIds, tagIds } };
}

// Only dietary categories are stored against the dish. Allergen tags are not saved:
// a dish's allergens are derived from its ingredients (ingredient_can_be_allergen).
async function replaceLinks(client, dishId, { ingredientIds, tagIds }) {
  const dietIds = tagIds.filter((id) => id < ALLERGEN_OFFSET);
  await client.query('DELETE FROM dish_contains_ingredient WHERE dish_id = $1', [dishId]);
  await client.query('DELETE FROM dish_has_dietary_category WHERE dish_id = $1', [dishId]);
  await client.query(
    'INSERT INTO dish_contains_ingredient (dish_id, ingredient_id) SELECT $1, unnest($2::int[])',
    [dishId, ingredientIds],
  );
  await client.query(
    'INSERT INTO dish_has_dietary_category (dish_id, dietary_category_id) SELECT $1, unnest($2::int[])',
    [dishId, dietIds],
  );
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
          'UPDATE dish SET dish_name = $2, description = $3, photo = $4 WHERE dish_id = $1',
          [dishId, dish.name, dish.description, dish.photoUrl],
        );
        if (!rowCount) return null;
      } else {
        const { rows } = await client.query(
          'INSERT INTO dish (dish_name, description, photo) VALUES ($1, $2, $3) RETURNING dish_id',
          [dish.name, dish.description, dish.photoUrl],
        );
        dishId = rows[0].dish_id;
      }
      if (dish.course && (await hasCourseColumn())) {
        await client.query('UPDATE dish SET course = $2 WHERE dish_id = $1', [dishId, dish.course]);
      }
      if ((dish.pricePerGuest !== undefined || dish.spiceLevel !== undefined) && (await hasPriceColumns())) {
        if (dish.pricePerGuest !== undefined) {
          await client.query('UPDATE dish SET price_per_guest = $2 WHERE dish_id = $1', [dishId, dish.pricePerGuest]);
        }
        if (dish.spiceLevel !== undefined) {
          await client.query('UPDATE dish SET spice_level = $2 WHERE dish_id = $1', [dishId, dish.spiceLevel]);
        }
      }
      await replaceLinks(client, dishId, dish);
      return getDish(client, dishId);
    });
    if (!saved) return res.status(404).json({ error: 'Dish not found.' });
    res.status(id ? 200 : 201).json(saved);
  } catch (err) {
    if (err.code === FK_VIOLATION) return res.status(400).json({ error: 'Unknown ingredient or tag id.' });
    if (err.code === UNIQUE_VIOLATION) return res.status(409).json({ error: 'A dish with that name already exists.' });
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
    const { rows } = await query('SELECT COUNT(*)::int AS n FROM menu_includes_dish WHERE dish_id = $1', [id]);
    const n = rows[0].n;
    return `This dish is on ${n} event menu${n === 1 ? '' : 's'}. Remove it from those first.`;
  };

  try {
    const { rowCount } = await query('DELETE FROM dish WHERE dish_id = $1', [id]);
    if (!rowCount) return res.status(404).json({ error: 'Dish not found.' });
    res.status(204).end();
  } catch (err) {
    // menu_includes_dish.dish_id is ON DELETE RESTRICT (23001); a NO ACTION FK would raise 23503 instead.
    if (err.code === RESTRICT_VIOLATION || err.code === FK_VIOLATION) return res.status(409).json({ error: await inUse() });
    throw err;
  }
});

// GET /api/tags -> diet categories and allergens: [{ id, name, kind: 'diet' | 'allergen' }]
router.get('/tags', async (_req, res) => {
  const { rows } = await query('SELECT tag_id AS id, name, kind FROM tag_list ORDER BY kind, name');
  res.json(rows);
});

// Ingredients with the allergens they carry, as allergen tag ids (the same ids as /api/tags),
// so the dish form can show a dish's allergens as soon as its ingredients are picked.
const INGREDIENT_SELECT = `
  SELECT i.ingredient_id AS id,
         i.ingredient_name AS name,
         ARRAY(SELECT $1::int + a.allergen_id FROM ingredient_can_be_allergen a
                WHERE a.ingredient_id = i.ingredient_id ORDER BY a.allergen_id) AS "allergenIds"
    FROM ingredient i`;

// GET /api/ingredients -> [{ id, name, allergenIds }]
router.get('/ingredients', async (_req, res) => {
  const { rows } = await query(`${INGREDIENT_SELECT} ORDER BY i.ingredient_name`, [ALLERGEN_OFFSET]);
  res.json(rows);
});

// POST /api/ingredients { name, allergenIds? } -> creates the ingredient with the allergens it carries.
// If the name already exists (any case), returns that ingredient unchanged.
router.post('/ingredients', async (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  if (!name) return res.status(400).json({ error: 'Name is required.' });
  if (name.length > 100) return res.status(400).json({ error: 'Name must be 100 characters or fewer.' });
  const allergenIds = toIdList(req.body?.allergenIds);
  if (!allergenIds || allergenIds.some((id) => id <= ALLERGEN_OFFSET)) {
    return res.status(400).json({ error: 'allergenIds must be allergen tag ids.' });
  }

  const existing = await query(`${INGREDIENT_SELECT} WHERE lower(i.ingredient_name) = lower($2)`, [ALLERGEN_OFFSET, name]);
  if (existing.rows[0]) return res.json(existing.rows[0]);

  try {
    const created = await transaction(async (client) => {
      const { rows } = await client.query(
        'INSERT INTO ingredient (ingredient_name) VALUES ($1) RETURNING ingredient_id',
        [name],
      );
      const id = rows[0].ingredient_id;
      await client.query(
        'INSERT INTO ingredient_can_be_allergen (ingredient_id, allergen_id) SELECT $1, unnest($2::int[])',
        [id, allergenIds.map((tagId) => tagId - ALLERGEN_OFFSET)],
      );
      return (await client.query(`${INGREDIENT_SELECT} WHERE i.ingredient_id = $2`, [ALLERGEN_OFFSET, id])).rows[0];
    });
    res.status(201).json(created);
  } catch (err) {
    if (err.code === FK_VIOLATION) return res.status(400).json({ error: 'Unknown allergen id.' });
    // Someone added the same name a moment ago: return theirs.
    if (err.code === UNIQUE_VIOLATION) {
      const again = await query(`${INGREDIENT_SELECT} WHERE lower(i.ingredient_name) = lower($2)`, [ALLERGEN_OFFSET, name]);
      return res.json(again.rows[0]);
    }
    throw err;
  }
});

export default router;
