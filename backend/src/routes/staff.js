import { Router } from 'express';
import { toId } from './dishes.js';
import {
  checkPassword, getPerson, parsePerson, query, sendProcedureError, updatePerson,
} from './people.js';

// Staff and clients for the admin's People page.
// Default export is mounted at /api/staff (anyone signed in may read, only an admin may change),
// clientsRouter at /api/clients (admins only). See index.js.
const router = Router();

// Shared create / edit / remove for one role. `create` is the stored function that makes the account.
function personRoutes(r, role, create) {
  // POST { firstName, lastName, email, phone, password } -> the new person
  r.post('/', async (req, res) => {
    const { person, error } = parsePerson(req.body);
    if (error) return res.status(400).json({ error });
    const pw = checkPassword(req.body?.password);
    if (pw.error) return res.status(400).json({ error: pw.error });
    try {
      const { rows } = await query(`SELECT ${create}($1, $2, $3, $4, $5) AS id`, [
        person.firstName, person.lastName, person.email, person.phone || null, pw.password,
      ]);
      res.status(201).json(await getPerson({ query }, rows[0].id));
    } catch (err) {
      sendProcedureError(res, err);
    }
  });

  // Looks up the user behind a staff_id or client_id. null if there is none.
  async function userIdOf(roleId) {
    const { rows } = await query('SELECT user_id FROM user_account WHERE role = $1 AND role_id = $2', [role, roleId]);
    return rows[0]?.user_id ?? null;
  }

  // PUT /:id { firstName, lastName, email, phone, password? } (password optional: resets it)
  r.put('/:id', async (req, res) => {
    const userId = toId(req.params.id) && (await userIdOf(toId(req.params.id)));
    if (!userId) return res.status(404).json({ error: 'Person not found.' });
    const { person, error } = parsePerson(req.body);
    if (error) return res.status(400).json({ error });
    const newPassword = typeof req.body?.password === 'string' && req.body.password !== '' ? checkPassword(req.body.password) : null;
    if (newPassword?.error) return res.status(400).json({ error: newPassword.error });
    try {
      const updated = await updatePerson(userId, person);
      // NULL current password: an admin resetting someone else's password.
      if (newPassword) await query('CALL change_password($1, NULL, $2)', [userId, newPassword.password]);
      res.json(updated);
    } catch (err) {
      sendProcedureError(res, err);
    }
  });

  // DELETE /:id -> refused for a client with events on record (see delete_account).
  r.delete('/:id', async (req, res) => {
    const userId = toId(req.params.id) && (await userIdOf(toId(req.params.id)));
    if (!userId) return res.status(404).json({ error: 'Person not found.' });
    try {
      await query('CALL delete_account($1)', [userId]);
      res.json({ ok: true });
    } catch (err) {
      sendProcedureError(res, err);
    }
  });
}

router.get('/', async (req, res) => {
  // Clients do not see staff contact details. The event page still loads for them with an empty list.
  if (req.user.role === 'client') return res.json([]);

  const { rows } = await query(
    `SELECT ua.role_id AS id, ua.user_id AS "userId",
            ua.fname AS "firstName", ua.lname AS "lastName",
            ua.fname || ' ' || ua.lname AS name,
            ua.email, COALESCE(ua.phone_number, '') AS phone,
            (SELECT COUNT(*)::int FROM staff_assigned_to_event s
               JOIN event e ON e.event_id = s.event_id
              WHERE s.staff_id = ua.role_id AND e.event_status = 'CONFIRMED') AS "upcomingCount"
       FROM user_account ua
      WHERE ua.role = 'staff'
      ORDER BY ua.fname || ' ' || ua.lname, ua.role_id`,
  );
  res.json(rows);
});
personRoutes(router, 'staff', 'create_staff_account');

export const clientsRouter = Router();

clientsRouter.get('/', async (_req, res) => {
  const { rows } = await query(
    `SELECT ua.role_id AS id, ua.user_id AS "userId",
            ua.fname AS "firstName", ua.lname AS "lastName",
            ua.fname || ' ' || ua.lname AS name,
            ua.email, COALESCE(ua.phone_number, '') AS phone,
            (SELECT COUNT(*)::int FROM booking b WHERE b.client_id = ua.role_id) AS "eventCount",
            (SELECT COALESCE(SUM(p.amount), 0) FROM payment p
              WHERE p.client_id = ua.role_id AND p.payment_status = 'COMPLETED') AS "totalPaid"
       FROM user_account ua
      WHERE ua.role = 'client'
      ORDER BY ua.fname || ' ' || ua.lname, ua.role_id`,
  );
  res.json(rows.map((r) => ({ ...r, totalPaid: Number(r.totalPaid) })));
});
personRoutes(clientsRouter, 'client', 'register_client');

export default router;
