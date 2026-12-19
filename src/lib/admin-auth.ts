import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { eq } from 'drizzle-orm';

export const ADMIN_COOKIE = 'strata_admin';
export const SESSION_SECONDS = 60 * 60 * 8;
export const roleNames = {
  owner: 'Propietario',
  manager: 'Encargado',
  inventory: 'Equipo de stock',
  sales: 'Ventas',
} as const;

export type AdminRole = keyof typeof roleNames;
export type AdminUser = { id: string; username: string; name: string; role: AdminRole };
export type AdminSession = AdminUser & { exp: number };

const demoUsers: (AdminUser & { password: string })[] = [
  { id: 'demo-owner', username: 'dueno.demo', name: 'Alex · Propietario', role: 'owner', password: 'StrataOwner26!' },
  { id: 'demo-manager', username: 'gerente.demo', name: 'Marina · Encargada', role: 'manager', password: 'StrataGerente26!' },
  { id: 'demo-inventory', username: 'stock.demo', name: 'Leo · Stock', role: 'inventory', password: 'StrataStock26!' },
  { id: 'demo-sales', username: 'ventas.demo', name: 'Sofía · Ventas', role: 'sales', password: 'StrataVentas26!' },
];

export function demoModeEnabled() {
  return process.env.ADMIN_DEMO_MODE !== 'false';
}

function sessionSecret() {
  return process.env.ADMIN_SESSION_SECRET || process.env.DATABASE_URL || 'strata-demo-only-change-before-real-use';
}

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(password, salt, 64).toString('hex')}`;
}

export function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash || !/^[a-f0-9]{32}$/.test(salt) || !/^[a-f0-9]{128}$/.test(hash)) return false;
  const actual = scryptSync(password, salt, 64);
  return timingSafeEqual(actual, Buffer.from(hash, 'hex'));
}

export async function authenticateAdmin(username: string, password: string): Promise<AdminUser | null> {
  if (demoModeEnabled()) {
    const demo = demoUsers.find((user) => user.username === username && user.password === password);
    if (demo) return { id: demo.id, username: demo.username, name: demo.name, role: demo.role };
  }

  if (!process.env.DATABASE_URL) return null;
  const [{ db }, { adminUsers }] = await Promise.all([import('@/db'), import('@/db/schema')]);
  const [user] = await db.select().from(adminUsers).where(eq(adminUsers.username, username)).limit(1);
  if (!user || !user.active || !verifyPassword(password, user.passwordHash)) return null;
  if (!(user.role in roleNames)) return null;
  return { id: String(user.id), username: user.username, name: user.name, role: user.role as AdminRole };
}

export async function currentAdmin(request: Request): Promise<AdminSession | null> {
  const session = sessionFromRequest(request);
  if (!session) return null;
  if (session.id.startsWith('demo-')) return demoModeEnabled() ? session : null;
  if (!process.env.DATABASE_URL) return null;
  try {
    const [{ db }, { adminUsers }] = await Promise.all([import('@/db'), import('@/db/schema')]);
    const [user] = await db.select().from(adminUsers).where(eq(adminUsers.id, Number(session.id))).limit(1);
    if (!user || !user.active || !(user.role in roleNames)) return null;
    return { id: String(user.id), username: user.username, name: user.name, role: user.role as AdminRole, exp: session.exp };
  } catch {
    return null;
  }
}

export function signSession(user: AdminUser) {
  const payload: AdminSession = { ...user, exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = createHmac('sha256', sessionSecret()).update(encoded).digest('base64url');
  return `${encoded}.${signature}`;
}

export function readSession(value: string | undefined): AdminSession | null {
  if (!value) return null;
  const [encoded, suppliedSignature] = value.split('.');
  if (!encoded || !suppliedSignature) return null;
  const expected = createHmac('sha256', sessionSecret()).update(encoded).digest();
  let supplied: Buffer;
  try { supplied = Buffer.from(suppliedSignature, 'base64url'); } catch { return null; }
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return null;
  try {
    const session = JSON.parse(Buffer.from(encoded, 'base64url').toString()) as AdminSession;
    if (!session.id || !session.username || !session.name || !(session.role in roleNames) || session.exp < Math.floor(Date.now() / 1000)) return null;
    return session;
  } catch {
    return null;
  }
}

export function sessionFromRequest(request: Request) {
  const cookieHeader = request.headers.get('cookie') ?? '';
  const token = cookieHeader.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${ADMIN_COOKIE}=`))?.slice(ADMIN_COOKIE.length + 1);
  try { return readSession(token ? decodeURIComponent(token) : undefined); } catch { return null; }
}

export function hasRole(role: AdminRole, allowed: AdminRole[]) {
  return allowed.includes(role);
}

export const DEMO_ACCESS = demoUsers.map(({ username, name, role }) => ({ username, name, role }));
