import { Router } from 'express';
import { startSession } from '../auth.js';
import {
  checkPassword, getPerson, parsePerson, query, sendProcedureError, updatePerson,
} from './people.js';

// The signed-in user's own account ("My account"). Mounted at /api/account, any role.
const router = Router();

// GET /api/account -> { userId, id, role, firstName, lastName, name, email, phone }
router.get('/', async (req, res) => {
  const person = await getPerson({ query }, req.user.id);
  if (!person) return res.status(404).json({ error: 'Account not found.' });
  res.json(person);
});

// PUT /api/account { firstName, lastName, email, phone } -> the updated account.
// The session cookie is renewed so the new name shows at once.
router.put('/', async (req, res) => {
  const { person, error } = parsePerson(req.body);
  if (error) return res.status(400).json({ error });
  try {
    const updated = await updatePerson(req.user.id, person);
    startSession(res, { id: updated.userId, role: updated.role, roleId: updated.id, name: updated.name, email: updated.email });
    res.json(updated);
  } catch (err) {
    sendProcedureError(res, err);
  }
});

// POST /api/account/password { currentPassword, newPassword }
router.post('/password', async (req, res) => {
  const current = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
  if (!current) return res.status(400).json({ error: 'Enter your current password.' });
  const { password, error } = checkPassword(req.body?.newPassword);
  if (error) return res.status(400).json({ error });
  try {
    // Stored procedure: checks the current password against its bcrypt hash, then sets the new one.
    await query('CALL change_password($1, $2, $3)', [req.user.id, current, password]);
    res.json({ ok: true });
  } catch (err) {
    sendProcedureError(res, err);
  }
});

export default router;
