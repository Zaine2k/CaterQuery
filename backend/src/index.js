import express from 'express';
import cors from 'cors';
import healthRouter from './routes/health.js';
import authRouter from './routes/auth.js';
import dishesRouter from './routes/dishes.js';
import menusRouter from './routes/menus.js';
import publicMenuRouter from './routes/publicMenu.js';

import eventsRouter from './routes/events.js';
import staffRouter, { clientsRouter } from './routes/staff.js';
import bookingsRouter from './routes/bookings.js';
import paymentsRouter from './routes/payments.js';
import { adminWrites, requireAuth, requireRole } from './auth.js';

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json());

// Open to everyone: health check, login and sign up, and the QR menu.
app.use('/api/health', healthRouter);
app.use('/api/auth', authRouter);
app.use('/api/public/menus', publicMenuRouter); // QR menu, no login

// Everything below needs a signed-in user (sets req.user).
app.use('/api', requireAuth);

// adminWrites: anyone signed in can read, only an admin can create, edit or delete.
app.use('/api/menus', requireRole('admin', 'staff'), adminWrites, menusRouter);
app.use('/api/events', adminWrites, eventsRouter); // clients only get their own events (see events.js)
app.use('/api/staff', staffRouter);
app.use('/api/clients', requireRole('admin'), clientsRouter);
app.use('/api/bookings', requireRole('client'), bookingsRouter); // a client's own booking requests
app.use('/api/payments', requireRole('client'), paymentsRouter); // a client's own payments
app.use('/api', adminWrites, dishesRouter); // /api/dishes, /api/tags, /api/ingredients

// Unhandled errors (Express 5 forwards rejected async handlers here) -> JSON 500.
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Something went wrong.' });
});

app.listen(PORT, () => {
  console.log(`CaterQuery API listening on http://localhost:${PORT}`);
});
