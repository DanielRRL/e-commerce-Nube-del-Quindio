# 14 — QA del frontend

**Proyecto:** Nube Quindío

**Alcance:** tienda pública y panel administrativo

**Fecha:** 2026-12-01

---

## 1. Entorno validado

- Frontend de producción local: `http://localhost:3001` (Docker Compose).
- API: `http://localhost:8080`.
- PostgreSQL: `localhost:5434`.
- Build: Next.js 16.4 con Turbopack.
- Navegador: Chromium vía Playwright.

El frontend de desarrollo puede correr en otro puerto, pero las mutaciones administrativas exigen que el origen coincida con `APP_URL` del backend.

---

## 2. Comandos ejecutados

```bash
cd frontend
npm run test
npm run lint
npm run typecheck
npm run build
npm run test:e2e
npm run smoke -- http://localhost:3001

cd ..
docker compose build web
docker compose up -d web
```

Resultado: lint sin warnings, TypeScript sin errores, build de producción correcto y contenedor sirviendo la tienda y el panel.

---

## 3. Rutas verificadas

### Tienda

- `/`
- `/productos` y filtros por medida, precio, firmeza y orden.
- `/categoria/colchones` y demás categorías.
- `/producto/[slug]`.
- `/combos`.
- `/carrito`.
- `/checkout`.
- `/pedido/[number]?token=...`.
- `/envios`.
- `/guia-de-medidas`.
- `/contacto`.
- `/privacidad`.
- `/terminos`.
- `/sitemap.xml`.
- `/robots.txt`.
- Ruta inexistente → 404 con layout de tienda.

### Admin

- `/admin/login`.
- `/admin`.
- `/admin/pedidos`.
- `/admin/pedidos/[id]`.
- `/admin/productos`.
- `/admin/productos/nuevo`.
- `/admin/productos/[id]`.
- `/admin/categorias`.
- `/admin/inventario`.
- `/admin/entregas`.
- `/admin/configuracion`.

Sin sesión, las rutas del panel redirigen a `/admin/login`.

---

## 4. Flujos probados

### Compra

1. Abrir producto.
2. Elegir medida.
3. Ajustar cantidad.
4. Agregar al carrito.
5. Ver carrito persistente.
6. Continuar al checkout.
7. Elegir municipio y cotizar envío.
8. Crear pedido como invitado.
9. Confirmar página de pedido con token.
10. Verificar carrito vacío y enlace de WhatsApp sin apertura automática.

También se probó:

- Recogida en tienda (envío en cero).
- Validación de nombre, celular, dirección y privacidad.
- Falta de stock detectada en la cotización.
- Error `OUT_OF_STOCK` al confirmar el pedido desde la API.
- Pedido con token inválido → 404.
- Pedido público con datos enmascarados: sin correo, dirección completa, teléfono completo ni `public_token`.
- Rate limiting en consulta pública: la solicitud 31 en un minuto responde `429`.
- Cabeceras CSP, `Referrer-Policy: no-referrer`, `X-Content-Type-Options` y `X-Frame-Options` verificadas con `curl -I`.

### Admin

- Login y logout con cookie HttpOnly.
- Dashboard con métricas y pedidos recientes.
- Confirmar pedido con descuento de stock.
- Cambiar estado del pago y guardar referencia.
- Guardar nota interna.
- Crear producto, crear variante y archivar producto.
- Editar producto existente.
- Ajustar stock con motivo y movimiento.
- Guardar configuración de tienda.
- Ver categorías y zonas de entrega.

---

## 5. Responsive

Probado a 1440 px y 390 px de ancho. Sin scroll horizontal en:

- Home, catálogo, producto, combos.
- Carrito, checkout, pedido.
- Dashboard, pedidos, productos, inventario, configuración y entregas.

Se corrigieron:

- Tarjetas de producto a dos columnas con disponibilidad apilada.
- Resumen de checkout antes del botón de crear pedido.
- Menú móvil de tienda y panel.
- Tablas convertidas en tarjetas en móvil.

---

## 6. SEO y metadatos

- Títulos y descripciones por página.
- Canonical en home, catálogo, categoría, producto y combos.
- `noindex` en carrito, checkout, pedido y admin.
- Open Graph en producto y home.
- JSON-LD:
  - `FurnitureStore` y `WebSite` en home.
  - `FAQPage` en home.
  - `Product` + `AggregateOffer` en producto.
  - `BreadcrumbList` en producto y pedido.
- `sitemap.xml` dinámico con categorías con productos y productos activos.
- `robots.txt` bloquea admin, API, carrito, checkout y pedidos.
- `manifest.webmanifest`.
- JSON-LD serializado con escape de `<`, `>`, `&` y separadores Unicode; prueba unitaria incluida.
- `Cache-Control: no-store` y `X-Robots-Tag: noindex` en pedidos y API administrativa.

---

## 7. Analytics

- Los parámetros `utm_source`, `utm_medium` y `utm_campaign` se capturan en la primera visita con UTM y se guardan en `sessionStorage`.
- El checkout los envía al backend al crear el pedido.
- No se cargan scripts de terceros ni cookies de analítica en el MVP.

---

## 8. Pendientes antes de producción

- Reemplazar datos demo locales por catálogo real administrado desde el panel.
- Validar imágenes reales de Google Drive compartidas como públicas.
- Revisar textos legales con abogado.
- Configurar `NEXT_PUBLIC_SITE_URL` con el dominio real.
- Configurar `APP_URL` del backend con el dominio real.
- Definir número de WhatsApp y datos del negocio en Configuración.
- Probar pago real/transferencia y logística según el negocio.
- Suite E2E smoke con `@playwright/test` incluida para home, catálogo y protección de rutas admin. Ampliarla con compra completa cuando el catálogo real esté cargado.
