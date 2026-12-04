import { Router } from 'express';
import { query } from '../db.js';

// Read-only lists of staff and clients for the admin pages.
// Default export is mounted at /api/staff, clientsRouter at /api/clients.
const router = Router();

router.get('/', async (req, res) => {
  // Clients do not see staff contact details. The event page still loads for them with an empty list.
  if (req.user.role === 'client') return res.json([]);

  const { rows } = await query(
    `SELECT role_id AS id, user_id AS "userId",
            fname || ' ' || lname AS name,
            email, phone_number AS phone
       FROM user_account
      WHERE role = 'staff'
      ORDER BY fname || ' ' || lname, role_id`,
  );
  res.json(rows);
});

export const clientsRouter = Router();

clientsRouter.get('/', async (_req, res) => {
  const { rows } = await query(
    `SELECT ua.role_id AS id, ua.user_id AS "userId",
            ua.fname || ' ' || ua.lname AS name,
            ua.email, ua.phone_number AS phone,
            (SELECT COUNT(*)::int FROM booking b WHERE b.client_id = ua.role_id) AS "eventCount",
            (SELECT COALESCE(SUM(p.amount), 0) FROM payment p
              WHERE p.client_id = ua.role_id AND p.payment_status = 'COMPLETED') AS "totalPaid"
       FROM user_account ua
      WHERE ua.role = 'client'
      ORDER BY ua.fname || ' ' || ua.lname, ua.role_id`,
  );
  res.json(rows.map((r) => ({ ...r, totalPaid: Number(r.totalPaid) })));
});

export default router;
