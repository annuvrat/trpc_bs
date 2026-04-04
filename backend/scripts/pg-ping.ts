/**
 * Run on your machine: npm run db:ping
 * Tries a few URL shapes so you can see which one connects.
 */
import 'dotenv/config';
import pg from 'pg';

function redact(conn: string): string {
  return conn.replace(/:([^:@/]+)@/, ':***@');
}

async function test(label: string, connectionString: string): Promise<boolean> {
  const pool = new pg.Pool({
    connectionString,
    connectionTimeoutMillis: 5000,
  });
  try {
    const r = await pool.query('SELECT 1 AS ok, current_database() AS db');
    console.log(`OK   [${label}]`, r.rows[0]);
    return true;
  } catch (e) {
    const err = e as Error;
    console.log(`FAIL [${label}]`, err.message);
    return false;
  } finally {
    await pool.end().catch(() => {});
  }
}

function variants(raw: string): [string, string][] {
  const out: [string, string][] = [['as in .env', raw]];
  const seen = new Set<string>([raw]);

  const add = (label: string, s: string) => {
    if (!seen.has(s)) {
      seen.add(s);
      out.push([label, s]);
    }
  };

  try {
    const u = new URL(raw);

    const disable = new URL(u.href);
    disable.searchParams.set('sslmode', 'disable');
    add('sslmode=disable', disable.href);

    const requireSsl = new URL(u.href);
    requireSsl.searchParams.set('sslmode', 'require');
    add('sslmode=require', requireSsl.href);

    if (u.port === '6543') {
      const p5432 = new URL(u.href);
      p5432.port = '5432';
      p5432.searchParams.set('sslmode', 'disable');
      add('port 5432 + sslmode=disable', p5432.href);
    }
  } catch {
    console.error(
      'Could not parse DATABASE_URL — encode special characters in the password (e.g. @ → %40).',
    );
  }

  return out;
}

const raw = process.env.DATABASE_URL;
if (!raw) {
  console.error('DATABASE_URL is not set');
  process.exit(1);
}

console.log('Redacted DATABASE_URL:', redact(raw));
console.log('---');

let anyOk = false;
for (const [label, conn] of variants(raw)) {
  if (await test(label, conn)) anyOk = true;
}

if (!anyOk) {
  console.log('\nNone connected. Check:');
  console.log('- Postgres running?   sudo systemctl status postgresql  (or Docker compose)');
  console.log('- Listening port?     ss -tlnp | rg -E "5432|6543"');
  console.log('- Manual test:        psql "postgresql://USER@127.0.0.1:PORT/DB" -c "select 1"');
  console.log('- Local Postgres:      usually port 5432 + sslmode=disable');
  console.log('- Cloud / pooler:      often sslmode=require and provider’s host/port');
  process.exit(1);
}
