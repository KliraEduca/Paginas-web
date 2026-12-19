import { and, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { currentAdmin, hashPassword, hasRole, type AdminRole } from '@/lib/admin-auth';

const validRoles: AdminRole[] = ['owner', 'manager', 'inventory', 'sales'];
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const session = await currentAdmin(request);
  if (!session) return NextResponse.json({ error: 'Inicia sesión para continuar.' }, { status: 401 });
  if (!hasRole(session.role, ['owner'])) return NextResponse.json({ error: 'Solo el propietario puede gestionar el equipo.' }, { status: 403 });
  if (!process.env.DATABASE_URL) return NextResponse.json({ error: 'El equipo de esta demo es ilustrativo. Conecta PostgreSQL para guardar usuarios reales.' }, { status: 503 });

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') return NextResponse.json({ error: 'Datos no válidos.' }, { status: 400 });
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const role = body.role as AdminRole;
  if (name.length < 2 || name.length > 100 || !/^[a-z0-9._-]{3,60}$/.test(username) || password.length < 10 || password.length > 200 || !validRoles.includes(role)) {
    return NextResponse.json({ error: 'Comprueba nombre, usuario, rol y contraseña (mínimo 10 caracteres).' }, { status: 400 });
  }

  try {
    const [{ db }, { adminUsers }] = await Promise.all([import('@/db'), import('@/db/schema')]);
    const [created] = await db.insert(adminUsers).values({ name, username, role, passwordHash: hashPassword(password) }).returning({ id: adminUsers.id, name: adminUsers.name, username: adminUsers.username, role: adminUsers.role, active: adminUsers.active });
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === '23505') return NextResponse.json({ error: 'Ese usuario ya existe.' }, { status: 409 });
    return NextResponse.json({ error: 'No se pudo crear la cuenta. Comprueba las migraciones.' }, { status: 503 });
  }
}

export async function PATCH(request: Request) {
  const session = await currentAdmin(request);
  if (!session) return NextResponse.json({ error: 'Inicia sesión para continuar.' }, { status: 401 });
  if (!hasRole(session.role, ['owner'])) return NextResponse.json({ error: 'Solo el propietario puede gestionar el equipo.' }, { status: 403 });
  if (!process.env.DATABASE_URL) return NextResponse.json({ error: 'La gestión persistente del equipo necesita PostgreSQL.' }, { status: 503 });

  const body = await request.json().catch(() => null);
  const id = Number(body?.id);
  const role = body?.role as AdminRole;
  const active = body?.active;
  if (!Number.isInteger(id) || id < 1 || !validRoles.includes(role) || typeof active !== 'boolean') return NextResponse.json({ error: 'Datos no válidos.' }, { status: 400 });
  if (String(id) === session.id && (role !== 'owner' || !active)) return NextResponse.json({ error: 'No puedes retirar tu propio acceso de propietario.' }, { status: 409 });
  try {
    const [{ db }, { adminUsers }] = await Promise.all([import('@/db'), import('@/db/schema')]);
    const [current] = await db.select({ role: adminUsers.role, active: adminUsers.active }).from(adminUsers).where(eq(adminUsers.id, id)).limit(1);
    if (current?.role === 'owner' && current.active && (role !== 'owner' || !active)) {
      const owners = await db.select({ id: adminUsers.id }).from(adminUsers).where(and(eq(adminUsers.role, 'owner'), eq(adminUsers.active, true)));
      if (owners.length <= 1) return NextResponse.json({ error: 'Debe quedar al menos un propietario activo.' }, { status: 409 });
    }
    const [updated] = await db.update(adminUsers).set({ role, active }).where(eq(adminUsers.id, id)).returning({ id: adminUsers.id, name: adminUsers.name, username: adminUsers.username, role: adminUsers.role, active: adminUsers.active });
    return updated ? NextResponse.json(updated) : NextResponse.json({ error: 'Cuenta no encontrada.' }, { status: 404 });
  } catch {
    return NextResponse.json({ error: 'No se pudo actualizar la cuenta.' }, { status: 503 });
  }
}
