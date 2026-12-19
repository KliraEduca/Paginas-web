import { and, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { products as fallbackProducts } from '@/app/catalog';
import { currentAdmin, demoModeEnabled, hasRole } from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';

const demoInventory = [
  { productId: 'aero-flux', product: 'Aero Flux', quantity: 18 },
  { productId: 'basalt', product: 'Basalt', quantity: 7 },
  { productId: 'vector', product: 'Vector', quantity: 3 },
];
const demoOrders = [
  { id: 1048, name: 'Lucía Fernández', email: 'lucia@example.com', items: [{ model: 'Aero Flux', size: 38, qty: 1 }], total: 149, status: 'new', created: '2026-12-17T13:25:00.000Z' },
  { id: 1047, name: 'Mateo Ríos', email: 'mateo@example.com', items: [{ model: 'Basalt', size: 42, qty: 1 }], total: 169, status: 'processing', created: '2026-12-17T11:10:00.000Z' },
  { id: 1046, name: 'Inés Vidal', email: 'ines@example.com', items: [{ model: 'Vector', size: 37, qty: 2 }], total: 318, status: 'sent', created: '2026-12-16T16:40:00.000Z' },
];
const demoTeam = [
  { id: 'demo-owner', name: 'Alex · Propietario', username: 'dueno.demo', role: 'owner', active: true },
  { id: 'demo-manager', name: 'Marina · Encargada', username: 'gerente.demo', role: 'manager', active: true },
  { id: 'demo-inventory', name: 'Leo · Stock', username: 'stock.demo', role: 'inventory', active: true },
  { id: 'demo-sales', name: 'Sofía · Ventas', username: 'ventas.demo', role: 'sales', active: true },
];

export async function GET(request: Request) {
  const session = await currentAdmin(request);
  if (!session) return NextResponse.json({ error: 'Inicia sesión para continuar.' }, { status: 401 });
  const includeOrders = hasRole(session.role, ['owner', 'manager', 'sales']);
  const includeTeam = session.role === 'owner';

  if (!process.env.DATABASE_URL) {
    return NextResponse.json({
      demoMode: true,
      demoAccess: demoModeEnabled(),
      products: fallbackProducts,
      inventory: demoInventory,
      orders: includeOrders ? demoOrders : [],
      team: includeTeam ? demoTeam : [],
    });
  }

  try {
    const [{ db }, schema] = await Promise.all([import('@/db'), import('@/db/schema')]);
    const [productRows, stockRows] = await Promise.all([db.select().from(schema.products), db.select().from(schema.inventory)]);
    const products = productRows.length ? productRows.map((row) => ({ id: row.id, name: row.name, photo: row.photo, photos: row.photos, price: row.price, type: row.type, color: row.color, text: row.description, popular: row.popular, features: row.features })) : fallbackProducts;
    const stockMap = new Map(stockRows.map((row) => [row.productId, row.quantity]));
    const inventory = products.map((product) => ({ productId: product.id, product: product.name, quantity: stockMap.get(product.id) ?? 0 }));
    const orders = includeOrders ? await db.select({ id: schema.orders.id, name: schema.orders.name, email: schema.orders.email, items: schema.orders.items, total: schema.orders.total, status: schema.orders.status, created: schema.orders.created }).from(schema.orders).orderBy(schema.orders.created) : [];
    const team = includeTeam ? await db.select({ id: schema.adminUsers.id, name: schema.adminUsers.name, username: schema.adminUsers.username, role: schema.adminUsers.role, active: schema.adminUsers.active }).from(schema.adminUsers).orderBy(schema.adminUsers.created) : [];
    return NextResponse.json({ demoMode: false, demoAccess: demoModeEnabled(), products, inventory, orders, team });
  } catch {
    return NextResponse.json({ error: 'No se pudieron cargar los datos del panel. Comprueba que ejecutaste las migraciones.' }, { status: 503 });
  }
}

export async function PATCH(request: Request) {
  const session = await currentAdmin(request);
  if (!session) return NextResponse.json({ error: 'Inicia sesión para continuar.' }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') return NextResponse.json({ error: 'Datos no válidos.' }, { status: 400 });

  if (body.action === 'inventory') {
    if (!hasRole(session.role, ['owner', 'manager', 'inventory'])) return NextResponse.json({ error: 'Tu rol no permite ajustar el stock.' }, { status: 403 });
    const productId = typeof body.productId === 'string' ? body.productId : '';
    const quantity = body.quantity;
    if (!productId || !Number.isInteger(quantity) || quantity < 0 || quantity > 100000) return NextResponse.json({ error: 'La cantidad no es válida.' }, { status: 400 });
    if (!process.env.DATABASE_URL) return NextResponse.json({ ok: true, demoMode: true, productId, quantity });
    try {
      const [{ db }, schema] = await Promise.all([import('@/db'), import('@/db/schema')]);
      const [product] = await db.select({ id: schema.products.id }).from(schema.products).where(eq(schema.products.id, productId)).limit(1);
      if (!product) return NextResponse.json({ error: 'El producto no existe.' }, { status: 404 });
      await db.insert(schema.inventory).values({ productId, quantity }).onConflictDoUpdate({ target: schema.inventory.productId, set: { quantity, updated: new Date() } });
      return NextResponse.json({ ok: true, demoMode: false, productId, quantity });
    } catch {
      return NextResponse.json({ error: 'No se pudo guardar el stock.' }, { status: 503 });
    }
  }

  if (body.action === 'order-status') {
    if (!hasRole(session.role, ['owner', 'manager', 'sales'])) return NextResponse.json({ error: 'Tu rol no permite gestionar pedidos.' }, { status: 403 });
    const orderId = Number(body.orderId);
    const status = body.status;
    const validStatuses = ['new', 'processing', 'sent', 'cancelled'];
    if (!Number.isInteger(orderId) || orderId < 1 || !validStatuses.includes(status)) return NextResponse.json({ error: 'El estado del pedido no es válido.' }, { status: 400 });
    if (!process.env.DATABASE_URL) return NextResponse.json({ ok: true, demoMode: true, orderId, status });
    try {
      const [{ db }, { orders }] = await Promise.all([import('@/db'), import('@/db/schema')]);
      const [updated] = await db.update(orders).set({ status }).where(eq(orders.id, orderId)).returning({ id: orders.id });
      return updated ? NextResponse.json({ ok: true, demoMode: false }) : NextResponse.json({ error: 'Pedido no encontrado.' }, { status: 404 });
    } catch (error) {
      const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : 'unknown';
      console.error('Admin order database write failed:', code);
      return NextResponse.json({ error: 'No se pudo guardar el estado. Comprueba la conexión PostgreSQL.' }, { status: 503 });
    }
  }

  return NextResponse.json({ error: 'Acción no válida.' }, { status: 400 });
}
