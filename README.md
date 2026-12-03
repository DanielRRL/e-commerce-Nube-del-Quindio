# Nube Quindío

E-commerce local de colchones, bases cama, combos y mobiliario de descanso para Armenia, Quindío y municipios cercanos.

> **Estado:** documentación del MVP, **backend B0–B5 implementado** y **frontend F0–F4 implementado** (tienda, carrito, checkout, pedidos, WhatsApp manual, panel administrativo, SEO local, UTM y QA). La Fase 3 (WhatsApp oficial, copiloto, agente y Wompi) sigue documentada como futuro.
>
> **Objetivo:** vender por WhatsApp y web sin construir una plataforma empresarial innecesaria.

---

## Qué es

Nube Quindío es una tienda online pensada para recibir tráfico de Instagram, Facebook, TikTok, Google y WhatsApp, mostrar productos con sus medidas y variantes reales, permitir armar un pedido como invitado y cerrar la venta con un asesor.

El sistema resuelve cuatro problemas concretos:

1. **Variantes físicas:** un colchón o una base cama cambia de precio, stock, empaque y logística según la medida, configuración y acabado.
2. **Combos:** un combo debe descontar inventario de sus componentes reales, no tener stock propio.
3. **Entrega local:** Armenia y municipios cercanos tienen tarifas y condiciones distintas; no se necesita un motor de volumetría.
4. **Operación del negocio:** el propietario debe administrar catálogo, stock, pedidos y zonas sin depender del desarrollador.

---

## Stack

| Capa | Tecnología | Versión objetivo |
|---|---|---|
| Backend | Go + `net/http` + `pgx` | Go 1.26 |
| Base de datos | PostgreSQL | 18 |
| Frontend | Next.js App Router + React + TypeScript | Next.js 16.4 / React 19.3 |
| Tipografía | Fraunces + Nunito Sans con `next/font` | Google Fonts self-hosted |
| Estilos | Tailwind CSS | 4.3 |
| Estado del carrito | Zustand + `localStorage` | 5.1 |
| Iconos | `lucide-react` | 1.85 |
| Migraciones | `goose` con SQL embebido | 3.30 |
| Imágenes | Google Drive + caché local en Go | Sin S3 ni Cloudinary en el MVP |
| Despliegue | Railway (recomendado) o VPS con Docker Compose | Un solo dominio |

No se usarán microservicios, Redis, colas, Kubernetes, ORM, GraphQL ni un CMS externo.

---

## Alcance del MVP

**Incluye:**

- Catálogo de productos, categorías, variantes por medida/configuración/color, precios y stock.
- Combos compuestos por variantes reales, con precio especial y disponibilidad calculada.
- Imágenes administradas desde Google Drive y servidas desde el dominio de la tienda con caché local.
- Carrito persistente y checkout como invitado.
- Cotización de envío por municipio, recargo por voluminoso/divisible y envío gratis configurable.
- Creación del pedido antes de abrir WhatsApp.
- Panel administrativo para productos, variantes, combos, imágenes, inventario, pedidos, zonas y configuración.
- SEO técnico y local, metadatos para redes, sitemap y datos estructurados.
- Políticas de privacidad, términos, envíos y garantía.

**No incluye (futuro):**

- Pasarela de pagos online (Wompi, PSE, Nequi, tarjetas, Addi).
- WhatsApp Cloud API oficial, bandeja de conversaciones, copiloto, agente de IA o MCP.
- Cuentas de cliente, fidelización, puntos, referidos, cupones, reseñas o blog.
- Facturación electrónica, POS, múltiples bodegas, roles o aplicación móvil.
- Integración con transportadoras nacionales, motor de volumetría u optimización de rutas.
- S3, Cloudinary u otro servicio de almacenamiento de imágenes en el MVP.

> **Decisión actual:** el MVP usa WhatsApp manual (`wa.me` + WhatsApp Business). La API oficial, la bandeja humana, el copiloto, el agente y Wompi se documentan como **Fase 3**, después de validar ventas y de registrar la empresa. Ver `docs/11-whatsapp-oficial-y-agente.md` y `docs/12-mcp-whatsapp.md`.

---

## Roadmap resumido

| Etapa | Qué incluye | Estado |
|---|---|---|
| **MVP** | Tienda, catálogo, combos, stock, pedidos, envíos, panel admin y WhatsApp manual. | En desarrollo documental. |
| **Fase 3A** | WhatsApp Cloud API oficial + bandeja de atención humana + plantillas + opt-in. Sin IA. | Futuro. |
| **Fase 3B** | Copiloto de IA: sugiere respuestas, el humano aprueba. MCP de solo lectura. | Futuro. |
| **Fase 3C** | Agente autónomo controlado: responde, cotiza y crea pedido pendiente; handoff. | Futuro. |
| **Fase 3D** | Cierre con Wompi, webhook idempotente y pruebas de concurrencia. | Futuro. |

La Fase 3A no reemplaza el MVP: lo complementa cuando el volumen de conversaciones lo justifique. Wompi y el cierre automático llegan después de tener empresa registrada y validar la concurrencia.

---

## Estrategia de imágenes: Google Drive + caché local

Para reducir costos, las imágenes no se suben a S3 ni a un servicio externo. El administrador las sube a Google Drive, las comparte como públicas y pega el enlace en el panel.

El sistema:

1. Extrae el `file_id` de cualquier formato común de Google Drive.
2. Normaliza la imagen al endpoint de thumbnail de Google.
3. Valida que el archivo sea público y que realmente sea una imagen.
4. La sirve a través de `https://tienda.com/media/drive/{file_id}`.
5. Guarda una copia en el volumen local para evitar depender de Drive en cada visita.
6. Usa esa URL misma-origen para las vistas previas de WhatsApp, Facebook y Google.

Esto conserva la idea implementada en Variedades Danii, pero corrige sus debilidades: enlaces directos de Drive que fallan, interstitiales de Google, problemas de CORS y previews sociales rotas.

**No se guardan archivos binarios en PostgreSQL.** Solo se guarda el enlace, el `file_id` y los metadatos de la imagen.

Detalle completo: [`docs/06-imagenes-y-medios.md`](docs/06-imagenes-y-medios.md).

---

## Documentación

| Documento | Para qué sirve |
|---|---|
| [`docs/01-vision-y-alcance.md`](docs/01-vision-y-alcance.md) | Contexto, propuesta de valor, alcance, métricas y supuestos. |
| [`docs/02-requisitos.md`](docs/02-requisitos.md) | Requisitos funcionales y no funcionales con criterios de aceptación. |
| [`docs/03-arquitectura.md`](docs/03-arquitectura.md) | Monolito modular, diagramas, carpetas, auth, despliegue y CI. |
| [`docs/04-modelo-de-datos.md`](docs/04-modelo-de-datos.md) | ERD, DDL completo, structs Go, política de stock y queries críticas. |
| [`docs/05-api.md`](docs/05-api.md) | Contratos HTTP, ejemplos JSON, errores, auth y estados. |
| [`docs/06-imagenes-y-medios.md`](docs/06-imagenes-y-medios.md) | Google Drive, normalización, validación, proxy, caché y operación. |
| [`docs/07-frontend-y-ux.md`](docs/07-frontend-y-ux.md) | Rutas, páginas, componentes, diseño, SEO, analytics y admin. |
| [`docs/08-operacion-y-logistica.md`](docs/08-operacion-y-logistica.md) | Ciclo del pedido, envíos, WhatsApp, rutina, backups y lanzamiento. |
| [`docs/09-plan-de-entrega.md`](docs/09-plan-de-entrega.md) | Nodos N0–N6 del MVP y Fase 3 posterior. |
| [`docs/10-decisiones-tecnicas.md`](docs/10-decisiones-tecnicas.md) | ADRs y decisiones de arquitectura. |
| [`docs/11-whatsapp-oficial-y-agente.md`](docs/11-whatsapp-oficial-y-agente.md) | WhatsApp Cloud API, precios, requisitos, atención humana, copiloto y agente. **Fase 3.** |
| [`docs/12-mcp-whatsapp.md`](docs/12-mcp-whatsapp.md) | Servidor MCP, tools, seguridad, idempotencia y pruebas. **Fase 3.** |
| [`AGENTS.md`](AGENTS.md) | Reglas y mapa de contexto para futuros agentes o desarrolladores. |

---

## Estructura del repositorio (objetivo)

```text
nube-quindio/
├── backend/
│   ├── cmd/
│   │   ├── api/main.go
│   │   ├── migrate/main.go
│   │   └── adminpass/main.go
│   ├── internal/
│   │   ├── config/
│   │   ├── platform/
│   │   └── testutil/
│   ├── migrations/
│   ├── .env.example
│   ├── go.mod
│   ├── go.sum
│   └── Dockerfile
├── frontend/
│   ├── src/app/
│   ├── src/components/
│   ├── src/lib/
│   ├── src/stores/
│   ├── src/types/
│   ├── public/images/
│   ├── next.config.ts
│   └── Dockerfile
├── design/
│   ├── moodboard/
│   ├── referencias/
│   ├── mockups/
│   └── logos/
├── docs/
├── .github/workflows/backend.yml
├── .github/workflows/frontend.yml
├── compose.yml
├── compose.prod.yml
├── Caddyfile
├── .env.production.example
├── go.work
├── Makefile
├── AGENTS.md
└── README.md
```

La Fase 3 añadirá `internal/whatsapp`, `internal/agent` y `cmd/mcp`; no forman parte del MVP.

---

## Comandos

```bash
# Base de datos local (PostgreSQL en localhost:5434)
docker compose up -d db

# Backend
cd backend
cp .env.example .env
set -a; source .env; set +a
go run ./cmd/migrate
go run ./cmd/api

# Health check
curl http://localhost:8080/api/v1/health

# Pruebas backend
cd ..
make test
make test-integration

# Frontend
cd frontend
cp .env.example .env.local
npm install
npm run dev
npm run test
npm run test:e2e
npm run smoke -- http://localhost:3001
```

El frontend de desarrollo corre en `http://localhost:3000` por defecto. Para probar las acciones administrativas, el origen del navegador debe coincidir con `APP_URL` del backend. En Docker Compose el valor por defecto es `http://localhost:3001`; si usas otro puerto, ajusta `APP_URL` en `.env` y reinicia la API.

Con Docker Compose:

```bash
docker compose up -d
```

- Frontend: `http://localhost:3001`
- API: `http://localhost:8080`
- PostgreSQL: `localhost:5434`

### Producción

El compose base es de desarrollo. Para producción usa el override y un archivo de variables real:

```bash
cp .env.production.example .env.production
# Edita DOMAIN, APP_URL, NEXT_PUBLIC_SITE_URL, contraseñas y correo.
docker compose -f compose.yml -f compose.prod.yml --env-file .env.production up -d --build
```

En producción:

- Caddy publica solo `80/443` y gestiona TLS.
- PostgreSQL y la API no se publican al host.
- `APP_ENV=production`, `COOKIE_SECURE=true` y `TRUST_PROXY=true`.
- El build del frontend recibe `NEXT_PUBLIC_SITE_URL` real.
- El volumen `media_cache` conserva la caché descartable.
- Configura backups de PostgreSQL y prueba una restauración antes de abrir la tienda.
- El CI ejecuta backend (`go test -race`) y frontend (tests, lint, typecheck y build).

Para crear o cambiar la contraseña del administrador:

```bash
make adminpass
```

El API aplica migraciones al arrancar. `make test-integration` crea `nube_test` y ejecuta los tests contra PostgreSQL real.

### Endpoints disponibles

```text
GET /api/v1/health
GET /api/v1/categories
GET /api/v1/products
GET /api/v1/products/{slug}
GET /api/v1/delivery-zones
POST /api/v1/checkout/quote
POST /api/v1/orders
GET /api/v1/orders/{number}?token=...
GET /media/drive/{file_id}?w=1600

POST /api/v1/admin/auth/login
GET /api/v1/admin/auth/me
POST /api/v1/admin/auth/logout
POST /api/v1/admin/auth/change-password

GET/POST/PUT/DELETE /api/v1/admin/categories
GET/POST/PUT/DELETE /api/v1/admin/products
POST/PUT/DELETE /api/v1/admin/variants
POST /api/v1/admin/variants/{id}/stock
GET /api/v1/admin/variants/{id}/movements
PUT /api/v1/admin/variants/{id}/components
POST/PUT/DELETE /api/v1/admin/products/{id}/images
POST /api/v1/admin/media/drive/validate
GET/PUT /api/v1/admin/settings
GET/POST/PUT/DELETE /api/v1/admin/delivery-zones

GET /api/v1/admin/dashboard
GET /api/v1/admin/orders
GET /api/v1/admin/orders/{id}
PATCH /api/v1/admin/orders/{id}/status
PATCH /api/v1/admin/orders/{id}/payment
PATCH /api/v1/admin/orders/{id}/delivery
PATCH /api/v1/admin/orders/{id}/notes
GET /api/v1/admin/orders/export.csv
```

El catálogo público ya soporta filtros por categoría, texto, etiqueta, medida, firmeza, precio, destacados y combos. Las imágenes de Google Drive se sirven con caché local. El panel admin ya tiene autenticación con cookie, CRUD de catálogo, imágenes por enlace de Drive, configuración de tienda, movimientos de inventario, componentes de combos y zonas de entrega. El checkout público cotiza envío y crea pedidos sin descontar stock. El admin confirma pedidos con descuento atómico de stock, cancela con devolución, gestiona pagos/entregas/notas y exporta CSV. Dashboard y confirmación de pedidos ya están implementados.

---

## Convenciones

- **Dinero:** enteros en pesos colombianos (`BIGINT`). Nunca `float`.
- **Fechas:** `TIMESTAMPTZ` en UTC; visualización en `America/Bogota`.
- **Idioma:** interfaz y documentación en español; código y API en inglés.
- **API:** JSON en `snake_case`.
- **Precios:** se calculan siempre en el backend; el frontend nunca es la fuente de verdad.
- **Stock:** se descuenta al confirmar el pedido, no al crearlo.
- **Imágenes:** Google Drive como origen; caché local; sin S3/Cloudinary.

---

## Licencia

Proyecto privado. Todos los derechos reservados.
