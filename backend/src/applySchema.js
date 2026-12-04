import { readFile } from 'node:fs/promises';
import { pool } from './db.js';

// Runs SQL files from db/ against DATABASE_URL, in the order given.
//   node src/applySchema.js schema procedures seed
// With no arguments it runs schema and procedures.
const files = process.argv.slice(2);
if (files.length === 0) files.push('schema', 'procedures');

try {
  for (const name of files) {
    const sql = await readFile(new URL(`../../db/${name}.sql`, import.meta.url), 'utf8');
    await pool.query(sql);
    console.log(`Applied db/${name}.sql`);
  }
} catch (err) {
  console.error(`Failed: ${err.message}`);
  process.exitCode = 1;
} finally {
  await pool.end();
}
