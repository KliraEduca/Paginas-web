# STRATA® — tienda de zapatillas

Tienda construida con Next.js y PostgreSQL/Drizzle. El sitio incluye datos de catálogo de respaldo, por lo que la portada y el catálogo se pueden explorar incluso antes de conectar la base de datos.

## Base de datos y productos

1. Configura `DATABASE_URL` en el entorno local o en Vercel con la cadena de conexión PostgreSQL de Supabase.
2. Ejecuta en orden `src/db/migrations/0001_products.sql` a `0005_service_role_access.sql` en el editor SQL. Crean catálogo, pedidos, stock y cuentas por rol; cargan modelos y pedidos sintéticos de ejemplo (marcados `example.com`), restauran el acceso del rol privado `service_role` y mantienen bloqueado el acceso de `anon` y `authenticated`. Elimina los pedidos `pedido-demo-*@example.com` antes de cargar pedidos reales.
3. Define `ADMIN_SESSION_SECRET` como secreto largo en Vercel y `ADMIN_DEMO_MODE=false` cuando la tienda vaya a operar con cuentas reales. Antes, entra como dueño demo y crea una cuenta propietaria real en Equipo. No uses los accesos de muestra para datos reales.
4. Define `PRODUCTS_ADMIN_TOKEN` solo si también quieres habilitar altas de catálogo vía API con token.

`GET /api/products` devuelve el catálogo PostgreSQL cuando está conectado y los datos de respaldo cuando no lo está. El panel de muestra persiste sus cambios en el navegador actual; no son datos compartidos entre usuarios.

## Administración y permisos

Entra por `/admin`. Los accesos directos de muestra están marcados como temporales:

- `dueno.demo` / `StrataOwner26!` — propietario: todo el panel, catálogo, stock, pedidos, usuarios y ajustes.
- `gerente.demo` / `StrataGerente26!` — encargado: productos, stock y pedidos, sin usuarios ni ajustes.
- `stock.demo` / `StrataStock26!` — equipo de stock: consulta catálogo y actualiza unidades; no ve pedidos/clientes ni administra productos o equipo.
- `ventas.demo` / `StrataVentas26!` — ventas: consulta catálogo y pedidos y actualiza estados; sin cambios de stock, personal o configuración.

Las contraseñas reales se almacenan con hash scrypt. El propietario asigna roles desde Equipo; la API vuelve a comprobar permisos en el servidor, no solo en la interfaz.

Para añadir un producto desde el panel, entra a Productos > Añadir un modelo. También existe `POST /api/products` con sesión de propietario/encargado o con `Authorization: Bearer <PRODUCTS_ADMIN_TOKEN>` y un JSON como:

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
