import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

// Sessions for the API.
//
// Logging in sets a signed session cookie. The cookie holds who the user is
// ({ id, role, roleId, name, email }) plus an expiry, signed with HMAC-SHA256 so it
// cannot be edited. Nothing is stored in the database, and passwords never leave
// Postgres: checking them is done by the authenticate_user stored function.
//
// The cookie is HttpOnly, so page scripts cannot read it. The browser sends it
// with every /api request on its own, so the frontend fetch helpers need no changes.

const COOKIE = 'cq_session';
const MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

let secret = process.env.AUTH_SECRET;
if (!secret) {
  secret = randomBytes(32).toString('hex');
  console.warn(
    'AUTH_SECRET is not set in backend/.env. Using a temporary one: everyone is signed out each time the server restarts.',
  );
}

const sign = (payload) => createHmac('sha256', secret).update(payload).digest('base64url');

function createToken(user) {
  const { id, role, roleId, name, email } = user;
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE_SECONDS;
  const payload = Buffer.from(JSON.stringify({ id, role, roleId, name, email, exp })).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

// Returns the user in the token, or null if it is missing, edited or expired.
function readToken(token) {
  if (typeof token !== 'string') return null;
  const [payload, signature] = token.split('.');
  if (!payload || !signature) return null;

  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;

  try {
    const { exp, ...user } = JSON.parse(Buffer.from(payload, 'base64url').toString());
    return exp > Date.now() / 1000 ? user : null;
  } catch {
    return null;
  }
}

function cookieValue(req, name) {
  for (const part of (req.headers.cookie || '').split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return rest.join('=');
  }
  return null;
}

const cookieFlags = () =>
  `Path=/api; HttpOnly; SameSite=Lax${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`;

export function startSession(res, user) {
  res.setHeader('Set-Cookie', `${COOKIE}=${createToken(user)}; Max-Age=${MAX_AGE_SECONDS}; ${cookieFlags()}`);
}

export function endSession(res) {
  res.setHeader('Set-Cookie', `${COOKIE}=; Max-Age=0; ${cookieFlags()}`);
}

// The signed-in user for this request, or null.
export const currentUser = (req) => readToken(cookieValue(req, COOKIE));

// Middleware: the request must come from a signed-in user. Sets req.user.
export function requireAuth(req, res, next) {
  const user = currentUser(req);
  if (!user) return res.status(401).json({ error: 'Sign in to continue.' });
  req.user = user;
  next();
}

// Middleware: the signed-in user must have one of these roles. Use after requireAuth.
export const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ error: 'Your account cannot do that.' });
  }
  next();
};

// Middleware: anyone signed in may read (GET), only an admin may change anything.
export function adminWrites(req, res, next) {
  if (req.method === 'GET' || req.method === 'HEAD') return next();
  return requireRole('admin')(req, res, next);
}

// Middleware: staff never receive money. Strips prices and event totals from any JSON
// this route sends to a staff member, so the rule holds for every endpoint it is mounted on.
const MONEY_KEYS = new Set(['pricePerGuest', 'quotedPricePerGuest', 'estimate', 'paid', 'balance', 'unpricedCount']);
const stripMoney = (value) => {
  if (Array.isArray(value)) return value.map(stripMoney);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).filter(([k]) => !MONEY_KEYS.has(k)).map(([k, v]) => [k, stripMoney(v)]));
  }
  return value;
};
export function hideMoneyFromStaff(req, res, next) {
  if (req.user?.role === 'staff') {
    const send = res.json.bind(res);
    res.json = (body) => send(stripMoney(body));
  }
  next();
}
