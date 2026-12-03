# 03 — Arquitectura

**Proyecto:** Nube Quindío
**Documento:** arquitectura definitiva del MVP
**Versión:** 1.0

---

## 1. Principios

1. **Monolito modular.** Un binario Go, una app Next.js, una base PostgreSQL.
2. **Un solo dominio.** Next.js recibe el tráfico y hace rewrite de `/api` y `/media` hacia Go. Sin CORS.
3. **SQL explícito.** `pgx` y consultas escritas a mano. Sin ORM.
4. **Paquetes por feature.** `catalog`, `orders`, `shipping`, `settings`, `admin`, `platform`.
5. **Sin interfaces innecesarias.** No hay un repositorio abstracto por entidad.
6. **Transacciones en servicios.** Los handlers no abren transacciones.
7. **Imágenes sin storage pago.** Google Drive como origen + caché local.
8. **Operación simple.** Docker Compose local, Railway o VPS en producción.
9. **Sin infraestructura que no se use.** No Redis, colas, microservicios, Kubernetes ni CDN externo.

---

### 1.1 Lecciones de Variedades Danii

Variedades Danii se tomó como referencia de dominio, no como plantilla de código. Su implementación es Express + Prisma + React/Vite, no Go.

**Se conserva:**

- Checkout invitado.
- Precio calculado en backend.
- Snapshot de ítems y componentes.
- Descuento atómico de stock con condición.
- Número de pedido legible.
- Historial de estados.
- Composición manual.

**Se evita:**

- 157 interfaces y un repositorio por entidad.
- Un caso de uso por operación.
- Fidelización, juegos, referidos, POS y facturación en el MVP.
- Dinero en `float`.
- Envío fijo y booleanos de envío gratis por producto.
- SPA con SEO débil.

---

## 2. Diagrama de contexto

```mermaid
flowchart LR
    C[Cliente<br/>móvil / desktop] -->|HTTPS| N[Next.js<br/>tienda + admin]
    A[Administrador] -->|HTTPS| N
    N -->|rewrite /api| G[Go API<br/>monolito modular]
    N -->|rewrite /media| G
    G -->|pgx| P[(PostgreSQL)]
    G -->|thumbnail público| D[Google Drive]
    G -->|caché de imágenes| V[(Volumen local)]
    C -->|wa.me| W[WhatsApp Business]
    A -->|WhatsApp Web/App| W
```

**No hay S3, Cloudinary, Redis ni servicios de cola.**

---

## 3. Diagrama de contenedores

```mermaid
flowchart TB
    subgraph Cliente
        B[Navegador]
    end

    subgraph Servidor
        N[Next.js 16<br/>App Router]
        G[Go 1.26<br/>net/http]
        P[(PostgreSQL 18)]
        V[(Volumen de caché<br/>/data/media-cache)]
    end

    subgraph Externo
        D[Google Drive<br/>imágenes públicas]
        W[WhatsApp]
    end

    B --> N
    N -->|SSR / fetch interno| G
    N -->|rewrite /api y /media| G
    G --> P
    G -->|cache miss| D
    G --> V
    B -->|wa.me| W
```

Next.js y Go corren en la misma red privada. El navegador solo habla con el dominio de Next.js.

---

## 4. Flujos principales

### 4.1 Catálogo renderizado en servidor

```mermaid
sequenceDiagram
    participant B as Navegador
    participant N as Next.js
    participant G as Go API
    participant P as PostgreSQL

    B->>N: GET /producto/colchon-ortopedico
    N->>G: GET /api/v1/products/colchon-ortopedico
    G->>P: SELECT producto, variantes, imágenes, componentes
    P-->>G: datos
    G-->>N: JSON
    N-->>B: HTML + metadatos + JSON-LD
```

- La página se renderiza en servidor para SEO.
- El selector de variante es un Client Component que ya tiene todas las variantes.
- No se hace una petición por variante.

### 4.2 Imagen de Google Drive

```mermaid
sequenceDiagram
    participant B as Navegador
    participant N as Next.js
    participant G as Go API
    participant V as Caché local
    participant D as Google Drive

    B->>N: GET /media/drive/FILE_ID?w=1600
    N->>G: rewrite
    G->>V: ¿existe FILE_ID-1600?
    alt cache hit
        V-->>G: bytes
    else cache miss
        G->>D: GET /thumbnail?id=FILE_ID&sz=w1600
        D-->>G: imagen
        G->>V: guardar atómicamente
    end
    G-->>B: image/jpeg + Cache-Control largo
```

Detalle completo en `docs/06-imagenes-y-medios.md`.

### 4.3 Checkout y WhatsApp

```mermaid
sequenceDiagram
    participant B as Navegador
    participant N as Next.js
    participant G as Go API
    participant P as PostgreSQL

    B->>N: POST /api/v1/checkout/quote
    N->>G: rewrite
    G->>P: precios, stock, zona
    G-->>B: subtotal, envío, total
    B->>N: POST /api/v1/orders
    N->>G: rewrite + idempotency_key
    G->>P: INSERT order + items + snapshots
    G-->>B: order_number, public_token, whatsapp_url
    B->>B: redirigir a /pedido/{numero}?token=...
    B->>B: abrir WhatsApp con el resumen
```

El pedido existe antes de abrir WhatsApp. Si el cliente no envía el mensaje, el admin igual lo ve en el panel.

### 4.4 Confirmación de pedido y stock

```mermaid
sequenceDiagram
    participant A as Admin
    participant G as Go API
    participant P as PostgreSQL

    A->>G: PATCH /admin/orders/{id}/status {confirmed}
    G->>P: BEGIN
    G->>P: SELECT order FOR UPDATE
    G->>P: SELECT variantes ORDER BY id FOR UPDATE
    G->>P: validar stock de componentes
    G->>P: UPDATE stock WHERE stock >= cantidad
    G->>P: INSERT inventory_movements
    G->>P: UPDATE order status + stock_committed_at
    G->>P: INSERT order_status_history
    G->>P: COMMIT
    G-->>A: 200 confirmed
```

Si no hay stock: `ROLLBACK` y `409 OUT_OF_STOCK` con el detalle de las variantes faltantes.

---

## 5. Backend

### 5.1 Estructura

```text
backend/
├── cmd/
│   ├── api/main.go              # composición, router, servidor, migraciones
│   └── adminpass/main.go        # recuperación de contraseña del admin
├── internal/
│   ├── config/config.go         # env validado
│   ├── catalog/
│   │   ├── model.go             # Product, Variant, Bundle, Category, Image
│   │   ├── service.go           # reglas de catálogo y combos
│   │   ├── postgres.go          # SQL de catálogo
│   │   └── handler.go           # endpoints públicos y admin
│   ├── orders/
│   │   ├── model.go             # Order, OrderItem, Status
│   │   ├── service.go           # quote, create, confirm, cancel
│   │   ├── postgres.go          # SQL y transacciones
│   │   └── handler.go
│   ├── shipping/
│   │   ├── model.go             # Zone, Quote
│   │   ├── service.go           # cálculo puro de tarifas
│   │   ├── postgres.go
│   │   └── handler.go
│   ├── settings/
│   │   ├── model.go
│   │   ├── service.go
│   │   ├── postgres.go
│   │   └── handler.go
│   ├── admin/
│   │   ├── auth.go              # login, logout, sesión, cambio de contraseña
│   │   ├── middleware.go        # requireAdmin, CSRF/origen
│   │   └── handler.go           # dashboard y endpoints administrativos
│   └── platform/
│       ├── db.go                # pgxpool, health, transacciones
│       ├── httpserver.go        # servidor, middleware, request ID
│       ├── media.go             # Drive + caché
│       ├── validate.go
│       └── response.go          # JSON, errores
├── migrations/
│   ├── 00001_init.sql
│   └── 00002_seed.sql
├── go.mod
└── Dockerfile
```

### 5.2 Reglas de dependencia

```text
handler → service → postgres
              ↘ platform
```

- `handler` solo traduce HTTP: lee JSON, valida forma, llama al servicio y responde.
- `service` contiene reglas de negocio y transacciones.
- `postgres.go` contiene SQL y mapeo de filas.
- `platform` es infraestructura compartida: DB, HTTP, media, validación, respuestas.
- `orders` puede usar funciones puras de `shipping` para calcular el envío.
- `admin` compone servicios de catálogo, pedidos, envíos y settings.
- No hay interfaces de repositorio si solo existe PostgreSQL.
- No hay un caso de uso por endpoint.

### 5.3 Router y middleware

Se usa `http.ServeMux` con patrones de método de Go 1.22+:

```go
mux.HandleFunc("GET /api/v1/products/{slug}", h.GetProduct)
mux.HandleFunc("POST /api/v1/orders", h.CreateOrder)
mux.HandleFunc("PATCH /api/v1/admin/orders/{id}/status", adminHandler.UpdateStatus)
```

Middleware:

1. Request ID.
2. Recuperación de pánico.
3. Logging estructurado con `slog`.
4. Límite de body.
5. Security headers.
6. Rate limit en rutas sensibles.
7. Autenticación de admin.
8. Verificación de `Origin` en mutaciones administrativas.

No se usa Gin, Echo ni Chi.

### 5.4 Errores

Formato único:

```json
{
  "error": {
    "code": "OUT_OF_STOCK",
    "message": "No hay stock suficiente para completar el pedido.",
    "fields": {},
    "details": {
      "variant_id": "uuid",
      "available": 1,
      "requested": 2
    },
    "request_id": "..."
  }
}
```

- `400` validación.
- `401` no autenticado.
- `403` origen no permitido.
- `404` no encontrado.
- `409` conflicto de stock, precio o idempotencia.
- `422` imagen de Drive inválida.
- `500` error interno; no se exponen detalles SQL.

---

## 6. Autenticación del administrador

### 6.1 Modelo

- Un solo `admin_users`.
- Contraseña con `bcrypt` coste 12.
- Sesión en `admin_sessions` con token aleatorio de 32 bytes; en base se guarda SHA-256.
- Cookie: `nq_admin_session`, `HttpOnly`, `Secure` en producción, `SameSite=Lax`, `Path=/`, 7 días.
- Logout elimina la sesión.
- Cambio de contraseña elimina todas las sesiones del usuario.
- No hay JWT en `localStorage`.
- No hay registro público.
- No hay roles en el MVP.

### 6.2 CSRF

- `SameSite=Lax` bloquea la mayoría de POST cross-site.
- Además, las mutaciones administrativas verifican que `Origin` coincida con `APP_URL`.
- No se usa un token CSRF separado en el MVP.

### 6.3 Rate limit

- Login: 5 intentos por 15 minutos por IP.
- Creación de pedidos: 5 por 10 minutos por IP.
- Validación de imágenes: 30 por minuto por admin.
- Cotización: 60 por minuto por IP.

El rate limit es en memoria porque hay una sola instancia. Si se escala horizontalmente, se mueve a PostgreSQL o a un servicio externo.

---

## 7. Imágenes y medios

La arquitectura completa está en `docs/06-imagenes-y-medios.md`. Resumen:

1. El admin pega un enlace de Google Drive.
2. El backend extrae el `file_id` y valida que el host sea `drive.google.com` o `docs.google.com`.
3. Descarga `https://drive.google.com/thumbnail?id={id}&sz=w1600`.
4. Verifica `Content-Type: image/*`, tamaño máximo y timeout.
5. Guarda en caché local.
6. Expone `GET /media/drive/{file_id}?w=1600` con `Cache-Control` largo.
7. La base guarda `source_url`, `drive_file_id`, `alt`, `variant_id` y `sort_order`.

No se suben archivos al servidor. No se usa S3 ni Cloudinary. La caché es descartable.

---

## 8. Frontend

### 8.1 Estructura

```text
frontend/
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── globals.css
│   │   ├── (store)/
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx
│   │   │   ├── productos/page.tsx
│   │   │   ├── categoria/[slug]/page.tsx
│   │   │   ├── producto/[slug]/page.tsx
│   │   │   ├── combos/page.tsx
│   │   │   ├── carrito/page.tsx
│   │   │   ├── checkout/page.tsx
│   │   │   ├── pedido/[number]/page.tsx
│   │   │   ├── envios/page.tsx
│   │   │   ├── guia-de-medidas/page.tsx
│   │   │   ├── contacto/page.tsx
│   │   │   ├── privacidad/page.tsx
│   │   │   └── terminos/page.tsx
│   │   ├── admin/
│   │   │   ├── login/page.tsx
│   │   │   └── (panel)/
│   │   │       ├── layout.tsx
│   │   │       ├── page.tsx
│   │   │       ├── pedidos/
│   │   │       ├── productos/
│   │   │       ├── categorias/
│   │   │       ├── inventario/
│   │   │       ├── entregas/
│   │   │       └── configuracion/
│   │   ├── sitemap.ts
│   │   └── robots.ts
│   ├── components/
│   │   ├── ui/
│   │   ├── store/
│   │   └── admin/
│   ├── lib/
│   │   ├── api.ts
│   │   ├── money.ts
│   │   ├── whatsapp.ts
│   │   ├── drive.ts
│   │   ├── validation.ts
│   │   └── utm.ts
│   ├── stores/cart.ts
│   └── types/api.ts
├── next.config.ts
├── package.json
└── Dockerfile
```

### 8.2 Renderizado

- Server Components para home, catálogo, producto, categoría, combos, páginas legales y admin.
- Client Components para:
  - selector de variante,
  - galería,
  - carrito,
  - checkout,
  - botones de WhatsApp con evento de analytics,
  - formularios y acciones del admin.
- Sin React Query, Redux ni Axios.
- `fetch` nativo con wrapper `api.ts`.
- Filtros y paginación en `searchParams`.
- Catálogo con `cache: 'no-store'` para reflejar stock y precios actuales. El catálogo es pequeño; no se necesita ISR.

### 8.3 Rewrites

`next.config.ts`:

```ts
async rewrites() {
  return [
    { source: '/api/:path*', destination: `${process.env.API_INTERNAL_URL}/api/:path*` },
    { source: '/media/:path*', destination: `${process.env.API_INTERNAL_URL}/media/:path*` },
  ];
}
```

- El navegador solo ve el dominio de la tienda.
- Sin CORS.
- La cookie del admin funciona same-origin.
- Las previews sociales usan URLs del dominio de la tienda.

---

## 9. Despliegue

### 9.1 Local

```text
docker compose up -d db
cd backend && go run ./cmd/api
cd frontend && npm run dev
```

- PostgreSQL en `localhost:5434` (el contenedor usa 5432 internamente; 5434 evita conflictos con un PostgreSQL local).
- Go en `localhost:8080`.
- Next en `localhost:3000`.
- Next rewrite `/api` y `/media` a `localhost:8080`.

### 9.2 Railway (recomendado)

Servicios:

1. **PostgreSQL** gestionado.
2. **api** (Go) con volumen `/data` y `MEDIA_CACHE_DIR=/data/media-cache`.
3. **web** (Next.js) con dominio personalizado.

Variables críticas:

```text
# api
DATABASE_URL=postgres://...
HTTP_ADDR=:8080
APP_URL=https://tienda.com
MEDIA_CACHE_DIR=/data/media-cache
ADMIN_EMAIL=...
ADMIN_PASSWORD=...
COOKIE_SECURE=true
TRUST_PROXY=true

# web
API_INTERNAL_URL=http://api.railway.internal:8080
NEXT_PUBLIC_SITE_URL=https://tienda.com
```

- Next rewrite envía `/api` y `/media` a la red privada de Railway.
- El volumen conserva la caché de imágenes.
- Si el volumen se pierde, la caché se reconstruye desde Drive.

### 9.3 VPS con Docker Compose

El repositorio incluye `compose.prod.yml` y un `Caddyfile` de referencia:

```bash
cp .env.production.example .env.production
docker compose -f compose.yml -f compose.prod.yml --env-file .env.production up -d --build
```

- Caddy publica solo `80/443` y gestiona TLS.
- PostgreSQL y API no se publican al host.
- `/` → Next.
- `/api` y `/media` → Next rewrite hacia la red privada.
- PostgreSQL en volumen.
- Caché de imágenes en volumen con límite y TTL.
- Backups con `pg_dump` y copia del volumen.

### 9.4 Migraciones

- `goose` con SQL embebido.
- Al arrancar, `cmd/api` ejecuta migraciones bajo un advisory lock.
- Si falla una migración, el proceso termina.
- En producción con una sola instancia es seguro.
- Si hay múltiples instancias, el advisory lock evita carreras.

### 9.5 CI

GitHub Actions:

```text
backend: go vet ./... && go test ./...
frontend: npm ci && npm run lint && npm run build
```

- Tests de integración con PostgreSQL de servicio.
- `go test -race` y `govulncheck` en backend.
- Frontend: tests unitarios, lint, typecheck y build.
- Build de Docker opcional.

---

## 10. Observabilidad y backups

- Logs JSON con `slog`: request ID, método, ruta, estado, duración.
- No loggear teléfono, dirección ni email completos.
- `/api/v1/health` verifica PostgreSQL.
- UptimeRobot o similar para monitoreo externo.
- Backup diario de PostgreSQL.
- Backup del volumen de caché no es crítico; se reconstruye desde Drive.
- Backup de la base incluye los enlaces de Drive.
- Probar restauración antes del lanzamiento.

---

## 11. Arquitectura futura — Fase 3 (no implementada)

Esta sección describe cómo se agregaría WhatsApp Cloud API, la bandeja humana, el copiloto y el agente. **No forma parte del MVP.**

```mermaid
flowchart LR
    C[Cliente WhatsApp] --> M[Meta WhatsApp Cloud API]
    M -->|webhook| API[Go API<br/>internal/whatsapp]
    API --> DB[(PostgreSQL)]
    API --> Q[agent_jobs]
    Q --> AG[Agent worker<br/>internal/agent]
    AG --> LLM[LLM con tool calling]
    AG -->|MCP client| MCP[MCP Server<br/>cmd/mcp]
    MCP -->|API interna| API
    MCP -->|Graph API| M
    ADMIN[Admin Next.js] --> API
    ADMIN -->|inbox / handoff| DB
```

### Componentes futuros

| Componente | Fase | Responsabilidad |
|---|---|---|
| `internal/whatsapp` | 3A | Webhook, firma HMAC, envío, plantillas, ventana 24 h, opt-in. |
| `/admin/conversaciones` | 3A | Bandeja humana, historial, respuestas y handoff. |
| `internal/mcp` + `cmd/mcp` | 3B | Servidor MCP con tools de catálogo, stock y envío. |
| `internal/agent` | 3B/3C | Worker que construye contexto, llama al LLM y ejecuta tools. |
| `agent_jobs` | 3B/3C | Cola en PostgreSQL con `FOR UPDATE SKIP LOCKED`. Sin Redis. |
| Wompi | 3D | Link de pago, webhook idempotente y conciliación. |

### Flujo futuro

1. Meta envía el webhook.
2. Go verifica `X-Hub-Signature-256`.
3. Guarda el mensaje con `wamid` único y responde `200`.
4. Actualiza la ventana de 24 h, el FEP y el opt-in.
5. Si la conversación está en modo humano, no responde el bot.
6. Si está en modo bot, encola un trabajo.
7. El worker llama al LLM con las tools MCP.
8. El MCP ejecuta contra la API interna o Graph API.
9. Se guarda respuesta, costo y traza.
10. Si hay handoff, se pausa el bot y se notifica al admin.

### Reglas

- El MCP no expone un `graph_api_request` genérico.
- El token de WhatsApp no llega al LLM.
- El agente no confirma pagos, stock ni precios.
- La cola es PostgreSQL; no se agrega Redis.
- Wompi solo se integra después de empresa registrada y pruebas de concurrencia.
- La Fase 3A puede operar no verificada con 250 destinatarios/24 h, pero no se escala desde ahí.

Detalle: `docs/11-whatsapp-oficial-y-agente.md` y `docs/12-mcp-whatsapp.md`.

---

## 12. Decisiones relacionadas

- `docs/10-decisiones-tecnicas.md` — ADRs.
- `docs/06-imagenes-y-medios.md` — Drive y caché.
- `docs/04-modelo-de-datos.md` — tablas y transacciones.
- `docs/05-api.md` — contratos.
- `docs/08-operacion-y-logistica.md` — operación.
- `docs/11-whatsapp-oficial-y-agente.md` — Fase 3.
- `docs/12-mcp-whatsapp.md` — MCP y tools.
