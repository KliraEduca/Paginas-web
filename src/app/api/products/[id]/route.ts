import { eq } from 'drizzle-orm';
import { currentAdmin } from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';

function validImages(value: unknown): value is string[] {
  return Array.isArray(value) && value.length > 0 && value.length <= 12 && value.every((url) => typeof url === 'string' && url.length <= 500 && ((/^\/images\/[\w./-]+$/.test(url) && !url.includes('..')) || /^https:\/\/[\w.-]+\.[a-z]{2,}(?:\/[^\s]*)?$/i.test(url)));
}
function validFeatures(value: unknown): value is string[] {
  return Array.isArray(value) && value.length <= 12 && value.every((entry) => typeof entry === 'string' && entry.trim().length > 0 && entry.length <= 80);
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await currentAdmin(request);
  if (!session) return Response.json({ error: 'Inicia sesión para continuar.' }, { status: 401 });
  if (!['owner', 'manager'].includes(session.role)) return Response.json({ error: 'Tu rol no puede editar productos.' }, { status: 403 });
  if (!process.env.DATABASE_URL) return Response.json({ error: 'La edición persistente requiere PostgreSQL.' }, { status: 503 });
  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') return Response.json({ error: 'Datos no válidos.' }, { status: 400 });
  const { name, photo, photos, price, type, color, description, popular, features } = body as Record<string, unknown>;
  if (typeof name !== 'string' || name.trim().length < 2 || name.length > 100 || typeof photo !== 'string' || !validImages([photo]) || !validImages(photos) || !Number.isInteger(price) || Number(price) < 1 || Number(price) > 10000 || typeof type !== 'string' || type.trim().length < 2 || type.length > 60 || typeof color !== 'string' || color.length > 100 || typeof description !== 'string' || description.trim().length < 5 || description.length > 500 || typeof popular !== 'boolean' || !validFeatures(features)) {
    return Response.json({ error: 'Revisa los campos del producto.' }, { status: 400 });
  }
  try {
    const [{ db }, { products }] = await Promise.all([import('@/db'), import('@/db/schema')]);
    const [updated] = await db.update(products).set({ name: name.trim(), photo, photos, price: Number(price), type: type.trim(), color: color.trim(), description: description.trim(), popular, features: features.map((feature) => feature.trim()) }).where(eq(products.id, id)).returning();
    if (!updated) return Response.json({ error: 'Producto no encontrado.' }, { status: 404 });
    return Response.json({ id: updated.id, name: updated.name, photo: updated.photo, photos: updated.photos, price: updated.price, type: updated.type, color: updated.color, text: updated.description, popular: updated.popular, features: updated.features });
  } catch {
    return Response.json({ error: 'No se pudo actualizar el producto.' }, { status: 503 });
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await currentAdmin(request);
  if (!session) return Response.json({ error: 'Inicia sesión para continuar.' }, { status: 401 });
  if (session.role !== 'owner') return Response.json({ error: 'Solo el propietario puede retirar productos.' }, { status: 403 });
  if (!process.env.DATABASE_URL) return Response.json({ error: 'La eliminación persistente requiere PostgreSQL.' }, { status: 503 });
  const { id } = await context.params;
  try {
    const [{ db }, { products }] = await Promise.all([import('@/db'), import('@/db/schema')]);
    const [removed] = await db.delete(products).where(eq(products.id, id)).returning({ id: products.id });
    return removed ? Response.json({ ok: true }) : Response.json({ error: 'Producto no encontrado.' }, { status: 404 });
  } catch {
    return Response.json({ error: 'No se pudo retirar el producto.' }, { status: 503 });
  }
}
