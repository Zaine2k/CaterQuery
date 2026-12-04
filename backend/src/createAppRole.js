import { randomBytes } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { pool } from './db.js';

// Creates (or resets the password of) a restricted login for teammates and the app.
// Run it as the database OWNER:   npm run db:app-role
//
// The role can read and write rows and call the stored procedures, so the whole app works,
// but it cannot DROP, TRUNCATE, ALTER or CREATE anything. db:reset and db:seed fail with it.
// Default privileges make the grants carry over when the owner rebuilds the schema.
//
// The teammate connection string is written to backend/.env.teammate (gitignored) and is
// never printed. Running this again rotates the password, which locks out the old one.
const ROLE = 'caterquery_app';
const OUT = new URL('../.env.teammate', import.meta.url);

const client = await pool.connect();
try {
  const { rows } = await client.query('SELECT current_user AS owner, current_database() AS db');
  const { owner, db } = rows[0];
  if (owner === ROLE) throw new Error(`Run this with the owner's DATABASE_URL, not ${ROLE}.`);

  // Hex only, so it is safe to put inside the SQL literal below (CREATE ROLE takes no parameters).
  const password = randomBytes(24).toString('hex');
  const exists = (await client.query('SELECT 1 FROM pg_roles WHERE rolname = $1', [ROLE])).rowCount > 0;

  await client.query('BEGIN');
  // A non-superuser owner (as on Neon) may set these attributes when creating a role, but
  // ALTER ROLE refuses them, so an existing role only gets a new password.
  await client.query(
    exists
      ? `ALTER ROLE ${ROLE} LOGIN PASSWORD '${password}'`
      : `CREATE ROLE ${ROLE} LOGIN PASSWORD '${password}'
           NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS`,
  );
  await client.query(`
    GRANT CONNECT ON DATABASE "${db}" TO ${ROLE};
    GRANT USAGE ON SCHEMA public TO ${ROLE};
    REVOKE CREATE ON SCHEMA public FROM PUBLIC, ${ROLE};

    GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO ${ROLE};
    GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO ${ROLE};
    GRANT EXECUTE ON ALL ROUTINES IN SCHEMA public TO ${ROLE};

    -- Tables, views and procedures the owner creates later (e.g. db:reset) get the same grants.
    ALTER DEFAULT PRIVILEGES FOR ROLE "${owner}" IN SCHEMA public
      GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO ${ROLE};
    ALTER DEFAULT PRIVILEGES FOR ROLE "${owner}" IN SCHEMA public
      GRANT USAGE, SELECT ON SEQUENCES TO ${ROLE};
    ALTER DEFAULT PRIVILEGES FOR ROLE "${owner}" IN SCHEMA public
      GRANT EXECUTE ON ROUTINES TO ${ROLE};
  `);
  await client.query('COMMIT');

  const url = new URL(process.env.DATABASE_URL);
  url.username = ROLE;
  url.password = password;
  await writeFile(
    OUT,
    [
      '# Restricted database login for teammates. Share privately; never commit.',
      '# Copy the DATABASE_URL line into your own backend/.env.',
      `DATABASE_URL=${url}`,
      '',
    ].join('\n'),
  );

  console.log(`${exists ? 'Reset password for' : 'Created'} role ${ROLE} on ${url.hostname}/${db} (owner: ${owner}).`);
  console.log('Teammate connection string saved to backend/.env.teammate');
} catch (err) {
  await client.query('ROLLBACK').catch(() => {});
  console.error(`Failed: ${err.message}`);
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
}
