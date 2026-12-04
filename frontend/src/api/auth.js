// Login, sign up and sign out (backend/src/routes/auth.js).
// Signing in sets an HttpOnly session cookie, which the browser then sends with
// every /api call on its own. Nothing about the session is kept in page scripts.
import { http } from './http.js';

export const authApi = {
  // Each resolves to the user: { id, email, roleId, name, role }.
  login: (email, password) => http('POST', '/auth/login', { email, password }),
  // account: { firstName, lastName, email, phone, password }. Creates a client account.
  register: (account) => http('POST', '/auth/register', account),
  me: () => http('GET', '/auth/me'),
  logout: () => http('POST', '/auth/logout'),
};
