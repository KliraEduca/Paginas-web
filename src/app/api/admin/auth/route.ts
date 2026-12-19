import { NextResponse } from 'next/server';
import { ADMIN_COOKIE, SESSION_SECONDS, authenticateAdmin, currentAdmin, demoModeEnabled, signSession } from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const session = await currentAdmin(request);
  if (!session) return NextResponse.json({ user: null, demoMode: demoModeEnabled() }, { status: 401 });
  return NextResponse.json({ user: { id: session.id, username: session.username, name: session.name, role: session.role }, demoMode: demoModeEnabled() });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const username = typeof body?.username === 'string' ? body.username.trim().toLowerCase() : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  if (!username || username.length > 100 || !password || password.length > 200) {
    return NextResponse.json({ error: 'Escribe tu usuario y contraseña.' }, { status: 400 });
  }

  try {
    const user = await authenticateAdmin(username, password);
    if (!user) return NextResponse.json({ error: 'Usuario o contraseña incorrectos.' }, { status: 401 });
    const response = NextResponse.json({ user, demoMode: demoModeEnabled() });
    response.cookies.set(ADMIN_COOKIE, signSession(user), {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/',
      maxAge: SESSION_SECONDS,
    });
    return response;
  } catch {
    return NextResponse.json({ error: 'No se pudo validar el acceso. Revisa la conexión de la base de datos.' }, { status: 503 });
  }
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true, user: null });
  response.cookies.set(ADMIN_COOKIE, '', { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/', maxAge: 0 });
  return response;
}
