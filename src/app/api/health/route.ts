import { sql } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

type ErrorTrace = { name: string; code?: string; message?: string; cause?: unknown; errors?: unknown[]; originalError?: unknown };

function traceErrors(error: unknown, depth = 0, seen = new Set<unknown>()): ErrorTrace[] {
  if (!error || typeof error !== 'object' || depth > 5 || seen.has(error)) return [];
  seen.add(error);
  const value = error as ErrorTrace;
  const current: ErrorTrace = {
    name: typeof value.name === 'string' ? value.name : 'Error',
    ...(typeof value.code === 'string' ? { code: value.code } : {}),
    ...(typeof value.message === 'string' ? { message: value.message } : {}),
  };
  const nested = [value.cause, value.originalError, ...(Array.isArray(value.errors) ? value.errors : [])]
    .flatMap((entry) => traceErrors(entry, depth + 1, seen));
  return [current, ...nested];
}

function classifyFailure(traces: ErrorTrace[]) {
  const codes = traces.map((entry) => entry.code).filter((code): code is string => Boolean(code));
  const messages = traces.map((entry) => entry.message ?? '').join(' ').toLowerCase();
  const code = codes[0] ?? traces[0]?.name ?? 'unknown';
  if (codes.includes('DATABASE_TARGET_MISMATCH')) return { database: 'wrong_database_target', code, causes: codes };
  if (codes.includes('INVALID_DATABASE_URL')) return { database: 'invalid_connection_config', code, causes: codes };
  if (codes.some((entry) => ['28P01', '28000'].includes(entry))) return { database: 'authentication_failed', code, causes: codes };
  if (codes.includes('42501') || /permission denied|insufficient privilege/.test(messages)) return { database: 'permission_denied', code, causes: codes };
  if (codes.includes('42P01') || /relation .* does not exist/.test(messages)) return { database: 'missing_table', code, causes: codes };
  if (codes.some((entry) => ['ENOTFOUND', 'EAI_AGAIN', 'ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT', 'EHOSTUNREACH', 'ENETUNREACH'].includes(entry)) || /getaddrinfo|connect(?:ion)? (?:timed out|refused)|network is unreachable|socket hang up/.test(messages)) {
    return { database: 'connection_failed', code, causes: codes };
  }
  if (codes.some((entry) => entry.startsWith('ERR_TLS') || entry.startsWith('CERT_')) || /certificate|tls handshake/.test(messages)) return { database: 'tls_failed', code, causes: codes };
  if (codes.includes('3D000') || /database .* does not exist/.test(messages)) return { database: 'database_not_found', code, causes: codes };
  if (codes.some((entry) => entry.startsWith('ERR_INVALID')) || /invalid connection string|invalid url/.test(messages)) return { database: 'invalid_connection_config', code, causes: codes };
  return { database: 'driver_error', code, causes: codes };
}

export async function GET() {
  if (!process.env.DATABASE_URL) {
    return Response.json({ ok: false, database: 'not_configured' }, { status: 503 });
  }

  try {
    const [{ db }] = await Promise.all([import('@/db')]);
    // Check the same tables and grants the admin panel needs, not just a bare TCP connection.
    await db.execute(sql`
      SELECT
        (SELECT count(*) FROM public.products),
        (SELECT count(*) FROM public.inventory),
        (SELECT count(*) FROM public.orders),
        (SELECT count(*) FROM public.admin_users)
    `);
    return Response.json({ ok: true, database: 'connected' });
  } catch (error) {
    const diagnosis = classifyFailure(traceErrors(error));
    console.error('Database health check failed:', JSON.stringify(diagnosis));
    return Response.json({ ok: false, ...diagnosis }, { status: 503 });
  }
}
