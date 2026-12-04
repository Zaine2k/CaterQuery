import { Router } from 'express';
import { query } from '../db.js';
import { currentUser, endSession, startSession } from '../auth.js';

// Login, sign up and sign out. Mounted at /api/auth. None of these need a session.
// The user object has the shape the frontend already uses: { id, email, roleId, name, role }.
// roleId is the admin_id, staff_id or client_id, which is what the other tables reference.
const router = Router();

const RAISE_EXCEPTION = 'P0001';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const USER_COLUMNS = `user_id AS id, email, role_id AS "roleId", fname || ' ' || lname AS name, role`;

const text = (value) => (typeof value === 'string' ? value.trim() : '');

// POST /api/auth/login { email, password } -> the user, and sets the session cookie.
router.post('/login', async (req, res) => {
  const email = text(req.body?.email);
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!email || !password) return res.status(400).json({ error: 'Email and password are required.' });

  // Stored function: compares the password with the bcrypt hash inside Postgres.
  // It returns no rows for a wrong email and for a wrong password alike.
  const { rows } = await query(`SELECT ${USER_COLUMNS} FROM authenticate_user($1, $2)`, [email, password]);
  const user = rows[0];
  if (!user) return res.status(401).json({ error: 'Invalid email or password.' });

  startSession(res, user);
  res.json(user);
});

// POST /api/auth/register { firstName, lastName, email, phone?, password }
// Creates a client account and signs it in. Staff and admin accounts are not self-service.
router.post('/register', async (req, res) => {
  const firstName = text(req.body?.firstName);
  const lastName = text(req.body?.lastName);
  const email = text(req.body?.email).toLowerCase();
  const phone = text(req.body?.phone) || null;
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  const bad = (error) => res.status(400).json({ error });
  if (!firstName || !lastName) return bad('First and last name are required.');
  if (firstName.length > 50 || lastName.length > 50) return bad('Names must be 50 characters or fewer.');
  if (!EMAIL_RE.test(email) || email.length > 255) return bad('Enter a valid email address.');
  if (phone && phone.length > 20) return bad('Phone number must be 20 characters or fewer.');
  if (password.length < 8) return bad('Password must be at least 8 characters.');
  if (password.length > 72) return bad('Password must be 72 characters or fewer.');

  let userId;
  try {
    // Stored function: inserts the app_user and client rows together and hashes the password.
    const created = await query('SELECT register_client($1, $2, $3, $4, $5) AS id', [
      firstName, lastName, email, phone, password,
    ]);
    userId = created.rows[0].id;
  } catch (err) {
    if (err.code !== RAISE_EXCEPTION) throw err;
    const taken = /already exists/.test(err.message);
    return res.status(taken ? 409 : 400).json({ error: `${err.message}.` });
  }

  const { rows } = await query(`SELECT ${USER_COLUMNS} FROM user_account WHERE user_id = $1`, [userId]);
  startSession(res, rows[0]);
  res.status(201).json(rows[0]);
});

// POST /api/auth/logout -> clears the session cookie.
router.post('/logout', (_req, res) => {
  endSession(res);
  res.json({ ok: true });
});

// GET /api/auth/me -> the signed-in user, read fresh from the database.
// 401 if there is no session or the account no longer exists.
router.get('/me', async (req, res) => {
  const session = currentUser(req);
  const { rows } = session
    ? await query(`SELECT ${USER_COLUMNS} FROM user_account WHERE user_id = $1 AND role = $2`, [
        session.id, session.role,
      ])
    : { rows: [] };
  if (!rows[0]) {
    endSession(res);
    return res.status(401).json({ error: 'Sign in to continue.' });
  }
  res.json(rows[0]);
});

export default router;
