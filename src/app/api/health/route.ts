import { sql } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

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
    const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : 'unknown';
    console.error('Database health check failed:', code);
    return Response.json({ ok: false, database: 'query_failed' }, { status: 503 });
  }
}
