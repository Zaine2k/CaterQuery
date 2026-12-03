import pg from 'pg';

// Shared connection pool. Reads DATABASE_URL from the environment.
export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});

export const query = (text, params) => pool.query(text, params);
