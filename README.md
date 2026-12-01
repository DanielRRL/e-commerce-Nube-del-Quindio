# Nube Quindío

E-commerce local de colchones, bases cama, combos y mobiliario de descanso para Armenia, Quindío y municipios cercanos.

> **Estado:** documentación funcional y técnica del MVP. Aún no contiene la implementación.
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
| Estilos | Tailwind CSS | 4.3 |
| Estado del carrito | Zustand + `localStorage` | 5.1 |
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

**No incluye (fase 2 o posterior):**

- Pasarela de pagos online (Wompi, PSE, Nequi, tarjetas, Addi).
- Cuentas de cliente, fidelización, puntos, referidos, cupones, reseñas o blog.
- Facturación electrónica, POS, múltiples bodegas, roles o aplicación móvil.
- Integración con transportadoras nacionales, motor de volumetría u optimización de rutas.
- S3, Cloudinary u otro servicio de almacenamiento de imágenes en el MVP.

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
| [`docs/09-plan-de-entrega.md`](docs/09-plan-de-entrega.md) | Nodos N0–N6, criterios de aceptación, estimaciones y fase 2. |
| [`docs/10-decisiones-tecnicas.md`](docs/10-decisiones-tecnicas.md) | ADRs y decisiones de arquitectura. |
| [`AGENTS.md`](AGENTS.md) | Reglas y mapa de contexto para futuros agentes o desarrolladores. |

---

## Estructura del repositorio (objetivo)

```text
nube-quindio/
├── backend/
│   ├── cmd/
│   │   ├── api/main.go
│   │   └── adminpass/main.go
│   ├── internal/
│   │   ├── config/
│   │   ├── catalog/
│   │   ├── orders/
│   │   ├── shipping/
│   │   ├── settings/
│   │   ├── admin/
│   │   └── platform/
│   ├── migrations/
│   ├── go.mod
│   └── Dockerfile
├── frontend/
│   ├── src/app/
│   ├── src/components/
│   ├── src/lib/
│   ├── src/stores/
│   ├── src/types/
│   ├── next.config.ts
│   └── Dockerfile
├── docs/
├── compose.yml
├── .env.example
├── AGENTS.md
└── README.md
```

---

## Comandos previstos

Cuando exista la implementación:

```bash
# Base de datos local
docker compose up -d db

# Backend
cd backend
go run ./cmd/api

# Frontend
cd frontend
npm install
npm run dev

# Migraciones y pruebas
go run ./cmd/api -migrate
go test ./...
```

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
