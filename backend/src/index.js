import express from 'express';
import cors from 'cors';
import healthRouter from './routes/health.js';
import dishesRouter from './routes/dishes.js';
import menusRouter from './routes/menus.js';
import publicMenuRouter from './routes/publicMenu.js';

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json());

app.use('/api/health', healthRouter);
app.use('/api/menus', menusRouter);
app.use('/api/public/menus', publicMenuRouter); // QR menu, no login
app.use('/api', dishesRouter); // /api/dishes, /api/tags, /api/ingredients

// Unhandled errors (Express 5 forwards rejected async handlers here) -> JSON 500.
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Something went wrong.' });
});

app.listen(PORT, () => {
  console.log(`CaterQuery API listening on http://localhost:${PORT}`);
});
