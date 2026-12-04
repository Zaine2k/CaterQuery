import { readFile } from 'node:fs/promises';
import { pool } from './db.js';

// Runs SQL files from db/ against DATABASE_URL, in the order given.
//   node src/applySchema.js schema procedures seed
// With no arguments it runs schema and procedures.
const files = process.argv.slice(2);
if (files.length === 0) files.push('schema', 'procedures');

// Guard rail: schema.sql drops every table and seed.sql empties them. Against anything
// other than a database on this machine (e.g. the shared Neon database), refuse unless
// CONFIRM_DB_HOST is set to that database's host name.
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);
const destructive = files.some((f) => f === 'schema' || f === 'seed');
const host = (() => {
  try {
    return new URL(process.env.DATABASE_URL).hostname;
  } catch {
    return '';
  }
})();

if (destructive && !LOCAL_HOSTS.has(host) && process.env.CONFIRM_DB_HOST !== host) {
  console.error(
    [
      `Refusing to run ${files.join(', ')} against ${host || 'an unknown host'}.`,
      'This would DROP or EMPTY every table in a shared database.',
      '',
      'If you really mean it (database owner only), run it again with the host confirmed:',
      `  CONFIRM_DB_HOST=${host || '<host>'} npm run db:reset`,
    ].join('\n'),
  );
  process.exit(1);
}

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
