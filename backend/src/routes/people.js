import { query, transaction } from '../db.js';

// Shared by "My account" (account.js) and the admin's People page (staff.js):
// checking a person's details, and turning stored-procedure errors into 400s.

export const RAISE_EXCEPTION = 'P0001';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const text = (value) => (typeof value === 'string' ? value.trim() : '');

// Validates { firstName, lastName, email, phone }. Returns { person } or { error }.
export function parsePerson(body = {}) {
  const firstName = text(body.firstName);
  const lastName = text(body.lastName);
  const email = text(body.email).toLowerCase();
  const phone = text(body.phone);
  if (!firstName || !lastName) return { error: 'First and last name are required.' };
  if (firstName.length > 50 || lastName.length > 50) return { error: 'Names must be 50 characters or fewer.' };
  if (!EMAIL_RE.test(email) || email.length > 255) return { error: 'Enter a valid email address.' };
  if (phone.length > 20) return { error: 'Phone number must be 20 characters or fewer.' };
  return { person: { firstName, lastName, email, phone } };
}

// A new password, or an error message.
export function checkPassword(value) {
  const password = typeof value === 'string' ? value : '';
  if (password.length < 8) return { error: 'Password must be at least 8 characters.' };
  if (password.length > 72) return { error: 'Password must be 72 characters or fewer.' };
  return { password };
}

// Sends the stored procedure's own message ("An account with that email already exists") as a 400.
export function sendProcedureError(res, err) {
  if (err.code === RAISE_EXCEPTION) return res.status(400).json({ error: `${err.message}.` });
  throw err;
}

// One person in the shape the frontend uses.
export async function getPerson(db, userId) {
  const { rows } = await db.query(
    `SELECT user_id AS "userId", role_id AS id, role,
            fname AS "firstName", lname AS "lastName",
            fname || ' ' || lname AS name, email, COALESCE(phone_number, '') AS phone
       FROM user_account WHERE user_id = $1`,
    [userId],
  );
  return rows[0] ?? null;
}

// Stored procedure: update_account(user_id, fname, lname, email, phone).
export async function updatePerson(userId, person) {
  return transaction(async (client) => {
    await client.query('CALL update_account($1, $2, $3, $4, $5)', [
      userId, person.firstName, person.lastName, person.email, person.phone,
    ]);
    return getPerson(client, userId);
  });
}

export { query };
