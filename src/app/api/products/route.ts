import { products as fallbackProducts, type Product } from '../../catalog';
import { currentAdmin } from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';

function toProduct(row: {
  id: string;
  name: string;
  photo: string;
  photos: string[] | null;
  price: number;
  type: string;
  color: string;
  description: string;
  popular: boolean;
  features: string[] | null;
}): Product {
  return {
    id: row.id,
    name: row.name,
    photo: row.photo,
    photos: row.photos?.length ? row.photos : [row.photo],
    price: row.price,
    type: row.type,
    color: row.color,
    text: row.description,
    popular: row.popular,
    features: row.features ?? [],
  };
}

export async function GET() {
  if (!process.env.DATABASE_URL) return Response.json(fallbackProducts);
  try {
    const [{ db }, { products }] = await Promise.all([import('@/db'), import('@/db/schema')]);
    const rows = await db.select().from(products).orderBy(products.created);
    return Response.json(rows.length ? rows.map(toProduct) : fallbackProducts);
  } catch {
    return Response.json({ error: 'No se pudo cargar el catálogo.' }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const adminToken = process.env.PRODUCTS_ADMIN_TOKEN;
  const session = await currentAdmin(request);
  const allowedByRole = session && ['owner', 'manager'].includes(session.role);
  const allowedByToken = Boolean(adminToken) && request.headers.get('authorization') === `Bearer ${adminToken}`;
  if (!process.env.DATABASE_URL) return Response.json({ error: 'La base de datos no está configurada.' }, { status: 503 });
  if (!allowedByRole && !allowedByToken) return Response.json({ error: 'No autorizado.' }, { status: 401 });

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') return Response.json({ error: 'Datos no válidos.' }, { status: 400 });
  const { id, name, photo, photos, price, type, color, description, popular, features } = body as Record<string, unknown>;
  const safeId = typeof id === 'string' && id.trim() ? id.trim().toLowerCase() : typeof name === 'string' ? name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') : '';
  const validImages = (value: unknown): value is string[] => Array.isArray(value) && value.length > 0 && value.length <= 12 && value.every((url) => typeof url === 'string' && url.length <= 500 && ((/^\/images\/[\w./-]+$/.test(url) && !url.includes('..')) || /^https:\/\/[\w.-]+\.[a-z]{2,}(?:\/[^\s]*)?$/i.test(url)));
  const validStrings = (value: unknown): value is string[] => Array.isArray(value) && value.length <= 12 && value.every((entry) => typeof entry === 'string' && entry.trim().length > 0 && entry.length <= 80);
  if (safeId.length > 80 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(safeId) || typeof name !== 'string' || name.trim().length < 2 || name.length > 100 || typeof photo !== 'string' || !validImages([photo]) || !validImages(photos) || !Number.isInteger(price) || Number(price) < 1 || Number(price) > 10000 || typeof type !== 'string' || type.trim().length < 2 || type.length > 60 || typeof color !== 'string' || color.length > 100 || typeof description !== 'string' || description.trim().length < 5 || description.length > 500 || typeof popular !== 'boolean' || !validStrings(features)) {
    return Response.json({ error: 'Revisa los campos del producto.' }, { status: 400 });
  }

  try {
    const [{ db }, schema] = await Promise.all([import('@/db'), import('@/db/schema')]);
    const created = await db.transaction(async (transaction) => {
      const [product] = await transaction.insert(schema.products).values({
        id: safeId,
        name: name.trim(),
        photo,
        photos,
        price: Number(price),
        type: type.trim(),
        color: color.trim(),
        description: description.trim(),
        popular,
        features: features.map((feature) => feature.trim()),
      }).returning();
      await transaction.insert(schema.inventory).values({ productId: safeId, quantity: 0 });
      return product;
    });
    return Response.json(toProduct(created), { status: 201 });
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === '23505') {
      return Response.json({ error: 'Ya existe un producto con ese identificador.' }, { status: 409 });
    }
    return Response.json({ error: 'No se pudo guardar el producto.' }, { status: 503 });
  }
}
