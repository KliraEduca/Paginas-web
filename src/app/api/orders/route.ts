import { products as fallbackProducts, sizes, type Item } from '../../catalog';

export async function POST(request: Request) {
  if (!process.env.DATABASE_URL) return Response.json({ error: 'Pedidos no configurados.' }, { status: 503 });
  const bad = () => Response.json({ error: 'Datos no válidos.' }, { status: 400 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') return bad();
  const { name, email, address, items } = body as Record<string, unknown>;
  if (![name, email, address].every((value) => typeof value === 'string' && value.trim().length >= 2 && value.length <= 300) || !/^\S+@\S+\.\S+$/.test(String(email)) || !Array.isArray(items) || !items.length || items.length > 33) return bad();

  try {
    const [{ db }, { orders, products }] = await Promise.all([import('@/db'), import('@/db/schema')]);
    const storedProducts = await db.select().from(products);
    const catalog = storedProducts.length ? storedProducts.map((product) => ({ id: product.id, name: product.name, price: product.price })) : fallbackProducts;
    const lines: { model: string; size: number; qty: number; price: number }[] = [];
    let total = 0;
    for (const item of items as Item[]) {
      if (!item || typeof item.model !== 'string' || !Number.isInteger(item.size) || !sizes.includes(item.size) || !Number.isInteger(item.qty) || item.qty < 1 || item.qty > 10) return bad();
      const product = catalog.find((entry) => entry.id === item.model);
      if (!product) return bad();
      total += product.price * item.qty;
      lines.push({ model: product.name, size: item.size, qty: item.qty, price: product.price });
    }
    const [order] = await db.insert(orders).values({ name: String(name).trim(), email: String(email).trim(), address: String(address).trim(), items: lines, total }).returning({ id: orders.id });
    return Response.json(order);
  } catch {
    return Response.json({ error: 'No se pudo registrar el pedido.' }, { status: 503 });
  }
}
