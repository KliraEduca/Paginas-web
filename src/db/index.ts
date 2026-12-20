import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

const databaseUrl = process.env.DATABASE_URL;
const storeProjectRef = 'qvybktsherzqhxwomjst';
const directDatabaseHost = `db.${storeProjectRef}.supabase.co`;
const poolerHost = 'aws-0-sa-east-1.pooler.supabase.com';

if (!databaseUrl) {
  throw new Error('DATABASE_URL is required');
}

function getRuntimeConnectionString(value: string): string {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw Object.assign(new Error('DATABASE_URL is not a valid PostgreSQL URL'), {
      code: 'INVALID_DATABASE_URL',
    });
  }

  // Supabase direct database endpoints are IPv6-only. Vercel's serverless
  // runtime needs the project's IPv4-compatible pooler endpoint instead.
  if (url.hostname === directDatabaseHost) {
    const username = decodeURIComponent(url.username);
    url.hostname = poolerHost;
    url.port = '6543'; // Supavisor transaction mode
    url.username = username.endsWith(`.${storeProjectRef}`)
      ? username
      : `${username}.${storeProjectRef}`;
    url.searchParams.set('sslmode', 'require');
  } else if (url.hostname === poolerHost) {
    const username = decodeURIComponent(url.username);
    if (!username.endsWith(`.${storeProjectRef}`)) {
      throw Object.assign(new Error('DATABASE_URL pooler user does not match the store database'), {
        code: 'DATABASE_TARGET_MISMATCH',
      });
    }
    url.port = '6543';
    url.searchParams.set('sslmode', 'require');
  } else if (url.hostname.endsWith('.supabase.co') || url.hostname.endsWith('.pooler.supabase.com')) {
    // Keep the shop isolated from the separate education Supabase project.
    throw Object.assign(new Error('DATABASE_URL must point to the dedicated store database'), {
      code: 'DATABASE_TARGET_MISMATCH',
    });
  }

  return url.toString();
}

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
};

export const pool =
  globalForDb.__arenaNextJsPostgresqlPool ??
  new Pool({
    connectionString: getRuntimeConnectionString(databaseUrl),
    max: 3,
    connectionTimeoutMillis: 10_000,
    idleTimeoutMillis: 10_000,
    keepAlive: true,
  });

if (process.env.NODE_ENV !== 'production') {
  globalForDb.__arenaNextJsPostgresqlPool = pool;
}

export const db = drizzle(pool);
