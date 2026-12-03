import { Router } from 'express';
import { query } from '../db.js';

const router = Router();

// GET /api/health -> confirms the API is up and whether the database is reachable.
router.get('/', async (_req, res) => {
  try {
    await query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch {
    res.json({ status: 'ok', database: 'unavailable' });
  }
});

export default router;
