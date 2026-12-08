import { toId } from './routes/dishes.js';

// The dietary needs of an event's guests: [{ tagId, guestCount }], where tagId is a tag from
// /api/tags (a diet such as Halal, or an allergen to avoid). Stored against the booking.

// Validates the list. Returns { needs } or { error }. needs is null when it was not sent.
export function parseNeeds(value) {
  if (value === undefined) return { needs: null };
  if (!Array.isArray(value)) return { error: 'dietaryNeeds must be a list.' };
  const needs = value.map((n) => ({ tagId: toId(n?.tagId), guestCount: toId(n?.guestCount) }));
  if (needs.some((n) => !n.tagId)) return { error: 'Unknown dietary need.' };
  if (needs.some((n) => !n.guestCount)) return { error: 'Enter how many guests have each dietary need.' };
  if (new Set(needs.map((n) => n.tagId)).size !== needs.length) return { error: 'Each dietary need can only be listed once.' };
  return { needs };
}

// Whether db/migrations/004_dietary_needs.sql and procedures.sql have been run yet.
// Remembered once they have.
let ready = false;
async function needsReady(db) {
  if (!ready) {
    const { rows } = await db.query("SELECT to_regprocedure('get_menu_coverage(integer)') IS NOT NULL AS ready");
    ready = rows[0].ready;
  }
  return ready;
}

// Replaces an event's dietary needs. Never drops them silently: if the database
// cannot store them yet, the whole save fails with a message.
export async function saveNeeds(db, eventId, needs) {
  if (!needs) return;
  if (!(await needsReady(db))) {
    if (!needs.length) return;
    throw Object.assign(new Error('Dietary needs cannot be saved until the database is updated (npm run db:migrate)'), { code: 'P0001' });
  }
  await db.query('CALL set_dietary_needs($1, $2, $3)', [
    eventId, needs.map((n) => n.tagId), needs.map((n) => n.guestCount),
  ]);
}

// [{ tagId, name, kind, guestCount, mains, dishes }]: each need, with how many mains and how
// many dishes in all on the event's menu suit it.
export async function getNeeds(db, eventId) {
  if (!(await needsReady(db))) return [];
  const { rows } = await db.query(
    `SELECT tag_id AS "tagId", name, kind, guest_count AS "guestCount",
            suitable_mains AS mains, suitable_dishes AS dishes
       FROM get_menu_coverage($1)`,
    [eventId],
  );
  return rows;
}
