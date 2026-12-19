# STRATA® — tienda de zapatillas

Tienda construida con Next.js y PostgreSQL/Drizzle. El sitio incluye datos de catálogo de respaldo, por lo que la portada y el catálogo se pueden explorar incluso antes de conectar la base de datos.

## Base de datos y productos

1. Configura `DATABASE_URL` en el entorno local o en Vercel con la cadena de conexión PostgreSQL de Supabase.
2. Ejecuta una vez el SQL `src/db/migrations/0001_products.sql` en el editor SQL de Supabase. Crea las tablas `products` y `orders`, carga los tres modelos iniciales y se puede volver a ejecutar sin duplicar productos.
3. Define `PRODUCTS_ADMIN_TOKEN` como secreto largo en el entorno del servidor para permitir altas protegidas de producto.

`GET /api/products` devuelve el catálogo de la base de datos y, si no está configurada o aún no contiene artículos, devuelve los modelos de respaldo.

Para añadir un producto, manda `POST /api/products` con `Authorization: Bearer <PRODUCTS_ADMIN_TOKEN>` y un JSON como:

```json
{
  "id": "nueva-silhueta",
  "name": "Nueva Silueta",
  "photo": "/images/nueva-silhueta.jpg",
  "photos": ["/images/nueva-silhueta.jpg", "/images/nueva-silhueta-lateral.jpg"],
  "price": 179,
  "type": "Running",
  "color": "Azul / Blanco",
  "description": "Malla ligera y amortiguación para el día a día.",
  "popular": false,
  "features": ["Malla ligera", "Amortiguación", "Uso diario"]
}
```

Las imágenes locales deben estar dentro de `public/images`. El catálogo `/catalogo` incluye búsqueda por nombre y características, filtros por tipo/color/popularidad y orden por precio.

## Desarrollo

```bash
npm install
cp .env.example .env.local
npm run dev
```

Sin variables de base de datos, la tienda se ejecuta con el catálogo de respaldo; el registro de pedidos requiere PostgreSQL configurado.
