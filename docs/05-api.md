# 05 — API HTTP

**Proyecto:** Nube Quindío
**Documento:** contratos de API del MVP
**Versión:** 1.0
**Base URL:** `/api/v1`

---

## 1. Convenciones

- JSON en `snake_case`.
- Fechas ISO 8601 en UTC.
- Dinero en pesos colombianos enteros (`int64`).
- IDs UUID.
- Respuestas de error uniformes.
- No se usa GraphQL.
- No hay API pública de clientes ni autenticación de compradores.
- El frontend llama rutas relativas `/api/v1/...`; Next.js las reescribe hacia Go.
- Las imágenes se sirven fuera de `/api/v1`, en `/media/drive/{file_id}`.

---

## 2. Autenticación del administrador

### 2.1 Cookie

- Nombre: `nq_admin_session`.
- `HttpOnly`.
- `Secure` en producción.
- `SameSite=Lax`.
- `Path=/`.
- Duración: 7 días.

### 2.2 Reglas

- No hay JWT en `localStorage`.
- No hay registro público.
- No hay roles en el MVP.
- Las mutaciones administrativas verifican `Origin` contra `APP_URL`.
- Login limitado a 5 intentos por 15 minutos por IP.
- Logout elimina la sesión en base.
- Cambio de contraseña elimina todas las sesiones del administrador.

---

## 3. Formato de error

```json
{
  "error": {
    "code": "OUT_OF_STOCK",
    "message": "No hay stock suficiente para completar el pedido.",
    "fields": {},
    "details": {
      "variant_id": "8c2f...",
      "available": 1,
      "requested": 2
    },
    "request_id": "req_01J..."
  }
}
```

| HTTP | Código típico | Uso |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Datos inválidos. |
| 401 | `UNAUTHORIZED` | Sin sesión o sesión expirada. |
| 403 | `ORIGIN_NOT_ALLOWED` | Origen no permitido. |
| 404 | `NOT_FOUND` | Recurso inexistente. |
| 409 | `OUT_OF_STOCK` | Stock insuficiente. |
| 409 | `QUOTE_CHANGED` | El total cambió durante el checkout. |
| 409 | `INVALID_TRANSITION` | Cambio de estado no permitido. |
| 422 | `IMAGE_UNREACHABLE` | Imagen de Drive inválida o privada. |
| 429 | `RATE_LIMITED` | Demasiadas solicitudes. |
| 500 | `INTERNAL_ERROR` | Error no controlado. |

---

## 4. Paginación

```json
{
  "data": [],
  "pagination": {
    "page": 1,
    "limit": 24,
    "total": 57,
    "total_pages": 3
  }
}
```

Parámetros: `page` (desde 1), `limit` (máximo 100).

---

## 5. API pública

### 5.1 Health

```http
GET /api/v1/health
```

```json
{
  "status": "ok",
  "db": "ok",
  "version": "1.0.0"
}
```

### 5.2 Configuración de tienda

```http
GET /api/v1/store
```

```json
{
  "business_name": "Nube Quindío",
  "whatsapp_number": "573001234567",
  "phone": "573001234567",
  "email": "hola@nubequindio.com",
  "address": "Armenia, Quindío",
  "city": "Armenia",
  "department": "Quindío",
  "opening_hours": "Lun–Sáb 9:00–18:00",
  "instagram_url": "https://instagram.com/...",
  "facebook_url": "https://facebook.com/...",
  "tiktok_url": "https://tiktok.com/@...",
  "maps_url": "https://maps.google.com/...",
  "announcement": "Envío gratis en Armenia por compras superiores a $2.000.000",
  "hero_title": "Tu descanso, más cerca de casa",
  "hero_subtitle": "Colchones, bases y combos con entrega local.",
  "hero_cta_label": "Ver colchones",
  "hero_cta_url": "/categoria/colchones",
  "accept_orders": true,
  "closed_message": null,
  "cash_on_delivery_enabled": false,
  "transfer_enabled": true
}
```

### 5.3 Categorías

```http
GET /api/v1/categories
```

```json
{
  "data": [
    {
      "id": "uuid",
      "name": "Colchones",
      "slug": "colchones",
      "description": "Colchones para cada medida y firmeza.",
      "sort_order": 10,
      "product_count": 12
    }
  ]
}
```

Solo devuelve categorías activas.

### 5.4 Catálogo

```http
GET /api/v1/products
```

Parámetros:

| Parámetro | Tipo | Ejemplo |
|---|---|---|
| `q` | texto | `colchon ortopedico` |
| `category` | slug | `colchones` |
| `tag` | texto | `ortopedico` |
| `size` | texto | `Doble` |
| `firmness_min` | int | `7` |
| `firmness_max` | int | `10` |
| `core_type` | texto | `resortes` |
| `price_min` | int | `500000` |
| `price_max` | int | `2000000` |
| `featured` | bool | `true` |
| `is_bundle` | bool | `true` |
| `sort` | texto | `featured`, `price_asc`, `price_desc`, `newest` |
| `page` | int | `1` |
| `limit` | int | `24` |

Respuesta:

```json
{
  "data": [
    {
      "id": "uuid",
      "name": "Colchón Ortopédico Comfort",
      "slug": "colchon-ortopedico-comfort",
      "short_description": "Soporte firme con resortes pocket.",
      "brand": "Nube",
      "category": {"name": "Colchones", "slug": "colchones"},
      "price_from_cop": 1250000,
      "price_to_cop": 1850000,
      "compare_at_from_cop": 1450000,
      "available": true,
      "availability_label": "Disponible",
      "is_bundle": false,
      "image": {
        "url": "/media/drive/abc123",
        "url_600": "/media/drive/abc123?w=600",
        "url_1200": "/media/drive/abc123?w=1200",
        "url_1600": "/media/drive/abc123?w=1600",
        "alt": "Colchón Ortopédico Comfort"
      },
      "tags": ["ortopedico", "resortes"]
    }
  ],
  "pagination": {"page": 1, "limit": 24, "total": 1, "total_pages": 1}
}
```

### 5.5 Detalle de producto

```http
GET /api/v1/products/{slug}
```

```json
{
  "id": "uuid",
  "name": "Colchón Ortopédico Comfort",
  "slug": "colchon-ortopedico-comfort",
  "description": "Texto de producto...",
  "brand": "Nube",
  "firmness": 8,
  "core_type": "resortes_pocket",
  "tags": ["ortopedico", "resortes"],
  "specs": [
    {"label": "Altura", "value": "28 cm"},
    {"label": "Garantía", "value": "5 años"}
  ],
  "is_bundle": false,
  "category": {"id": "uuid", "name": "Colchones", "slug": "colchones"},
  "images": [
    {
      "id": "uuid",
      "variant_id": null,
      "alt": "Colchón Ortopédico Comfort",
      "sort_order": 0,
      "url": "/media/drive/abc123",
      "url_600": "/media/drive/abc123?w=600",
      "url_1200": "/media/drive/abc123?w=1200",
      "url_1600": "/media/drive/abc123?w=1600"
    }
  ],
  "variants": [
    {
      "id": "uuid",
      "sku": "COL-ORT-140",
      "name": "Doble 140 × 190 cm",
      "size_label": "Doble",
      "configuration": "Entera",
      "color": null,
      "finish": null,
      "width_cm": 140,
      "length_cm": 190,
      "height_cm": 28,
      "price_cop": 1450000,
      "compare_at_price_cop": 1650000,
      "stock_quantity": 3,
      "track_stock": true,
      "shipping_class": "standard",
      "requires_assembly": false,
      "package_count": 1,
      "available": true,
      "availability_label": "Últimas 3 unidades"
    }
  ],
  "related": []
}
```

Para combos se agrega:

```json
{
  "bundle_components": [
    {
      "bundle_variant_id": "uuid",
      "component_variant_id": "uuid",
      "component_name": "Colchón Ortopédico Comfort",
      "component_sku": "COL-ORT-140",
      "quantity": 1
    }
  ],
  "savings_cop": 160000
}
```

### 5.6 Zonas de entrega

```http
GET /api/v1/delivery-zones
```

```json
{
  "data": [
    {
      "id": "uuid",
      "department": "Quindío",
      "city": "Armenia",
      "base_fee_cop": 25000,
      "oversize_fee_cop": 20000,
      "free_shipping_from_cop": 2000000,
      "eta_text": "24–72 horas"
    }
  ]
}
```

### 5.7 Cotización de checkout

```http
POST /api/v1/checkout/quote
```

```json
{
  "items": [
    {"variant_id": "uuid", "quantity": 1},
    {"variant_id": "uuid-combo", "quantity": 1}
  ],
  "fulfillment_type": "delivery",
  "delivery_zone_id": "uuid"
}
```

Respuesta:

```json
{
  "items": [
    {
      "variant_id": "uuid",
      "product_name": "Colchón Ortopédico Comfort",
      "variant_name": "Doble 140 × 190 cm",
      "quantity": 1,
      "unit_price_cop": 1450000,
      "line_total_cop": 1450000,
      "available": true,
      "available_quantity": 3,
      "is_bundle": false,
      "shipping_class": "standard",
      "issue": null
    }
  ],
  "subtotal_cop": 1450000,
  "shipping_cop": 25000,
  "free_shipping_applied": false,
  "total_cop": 1475000,
  "zone": {
    "id": "uuid",
    "city": "Armenia",
    "department": "Quindío",
    "eta_text": "24–72 horas"
  },
  "issues": []
}
```

Si no hay stock:

```json
{
  "items": [
    {
      "variant_id": "uuid",
      "available": false,
      "available_quantity": 0,
      "issue": "OUT_OF_STOCK"
    }
  ],
  "issues": [
    {"code": "OUT_OF_STOCK", "variant_id": "uuid", "message": "Agotado"}
  ]
}
```

### 5.8 Crear pedido

```http
POST /api/v1/orders
```

```json
{
  "idempotency_key": "uuid-v4",
  "items": [
    {"variant_id": "uuid", "quantity": 1}
  ],
  "fulfillment_type": "delivery",
  "delivery_zone_id": "uuid",
  "customer": {
    "name": "Laura Gómez",
    "phone": "3001234567",
    "email": "laura@example.com"
  },
  "shipping": {
    "department": "Quindío",
    "city": "Armenia",
    "neighborhood": "El Poblado",
    "address": "Calle 10 # 20-30",
    "notes": "Entregar en la tarde"
  },
  "payment_method": "whatsapp",
  "customer_notes": "Timbre azul",
  "expected_total_cop": 1475000,
  "privacy_accepted": true,
  "utm": {
    "source": "instagram",
    "medium": "social",
    "campaign": "colchones-agosto"
  }
}
```

Respuesta `201`:

```json
{
  "id": "uuid",
  "order_number": 1001,
  "public_token": "uuid",
  "status": "pending_confirmation",
  "subtotal_cop": 1450000,
  "shipping_cop": 25000,
  "total_cop": 1475000,
  "whatsapp_url": "https://wa.me/573001234567?text=...",
  "created_at": "2026-08-01T15:00:00Z"
}
```

Reglas:

- El servidor recalcula precios y envío.
- Si `expected_total_cop` no coincide, responde `409 QUOTE_CHANGED` con la nueva cotización.
- Si la `idempotency_key` ya existe, devuelve el pedido existente con `200`.
- Si no hay stock, `409 OUT_OF_STOCK`.
- Si el municipio no está configurado, `422 ZONE_NOT_AVAILABLE`.
- Si falta la aceptación de privacidad, `400 VALIDATION_ERROR`.
- El pedido se guarda antes de devolver el enlace de WhatsApp.

### 5.9 Consultar pedido por token

```http
GET /api/v1/orders/1001?token=uuid
```

Devuelve un resumen público con datos personales enmascarados:

```json
{
  "order_number": 1001,
  "status": "pending_confirmation",
  "payment_status": "pending",
  "payment_method": "whatsapp",
  "fulfillment_type": "delivery",
  "customer_name": "Laura G.",
  "customer_phone": "•••• 67",
  "shipping_city": "Armenia",
  "shipping_neighborhood": "El Nogal",
  "items": [
    {
      "product_name": "Colchón Ortopédico Comfort",
      "variant_name": "Doble 140 × 190 cm",
      "sku": "COL-ORT-140",
      "quantity": 1,
      "unit_price_cop": 1450000,
      "line_total_cop": 1450000,
      "is_bundle": false
    }
  ],
  "subtotal_cop": 1450000,
  "shipping_cop": 25000,
  "total_cop": 1475000,
  "created_at": "2026-08-01T15:00:00Z",
  "whatsapp_url": "https://wa.me/..."
}
```

Reglas:

- No devuelve correo, dirección completa, notas, IDs internos ni `public_token`.
- Responde con `Cache-Control: no-store` y `X-Robots-Tag: noindex, nofollow`.
- Sin token válido: `404`.

### 5.10 Imagen de Drive

```http
GET /media/drive/{file_id}?w=1600
```

- `w` permitido: `600`, `1200`, `1600`, `2000`. Por defecto `1600`.
- Respuesta: bytes de imagen.
- `Cache-Control: public, max-age=31536000, immutable`.
- `X-Content-Type-Options: nosniff`.
- Si la imagen no existe o no es pública: `404` o `502`.
- No requiere autenticación; solo sirve imágenes públicas de producto.

---

## 6. API administrativa

Todas las rutas requieren sesión, excepto `login`.

### 6.1 Autenticación

```http
POST /api/v1/admin/auth/login
```

```json
{"email": "admin@nubequindio.com", "password": "..."}
```

Respuesta `200` y cookie `nq_admin_session`.

```http
POST /api/v1/admin/auth/logout
GET  /api/v1/admin/auth/me
POST /api/v1/admin/auth/change-password
```

```json
{
  "current_password": "...",
  "new_password": "..."
}
```

### 6.2 Dashboard

```http
GET /api/v1/admin/dashboard
```

```json
{
  "orders_today": 3,
  "pending_confirmation": 2,
  "preparing": 1,
  "ready_or_in_transit": 1,
  "orders_month": 18,
  "revenue_month_cop": 24500000,
  "low_stock_count": 4,
  "recent_orders": [],
  "low_stock_variants": []
}
```

### 6.3 Categorías

```http
GET    /api/v1/admin/categories
POST   /api/v1/admin/categories
PUT    /api/v1/admin/categories/{id}
DELETE /api/v1/admin/categories/{id}
```

`DELETE` archiva (`active=false`), no borra.

### 6.4 Productos

```http
GET    /api/v1/admin/products
POST   /api/v1/admin/products
GET    /api/v1/admin/products/{id}
PUT    /api/v1/admin/products/{id}
DELETE /api/v1/admin/products/{id}
```

`DELETE` archiva (`status='archived'`).

La exportación CSV neutraliza celdas que empiezan por `=`, `+`, `-`, `@`, tabulación o retorno de carro para evitar inyección de fórmulas en Excel.

Ejemplo de creación:

```json
{
  "category_id": "uuid",
  "name": "Colchón Ortopédico Comfort",
  "slug": "colchon-ortopedico-comfort",
  "short_description": "Soporte firme con resortes pocket.",
  "description": "Descripción completa...",
  "brand": "Nube",
  "firmness": 8,
  "core_type": "resortes_pocket",
  "tags": ["ortopedico", "resortes"],
  "specs": [{"label": "Altura", "value": "28 cm"}],
  "is_bundle": false,
  "status": "active",
  "featured": true,
  "meta_title": "Colchón ortopédico en Armenia | Nube Quindío",
  "meta_description": "Colchón ortopédico con entrega local en Armenia y Quindío."
}
```

### 6.5 Variantes

```http
POST   /api/v1/admin/products/{product_id}/variants
PUT    /api/v1/admin/variants/{id}
DELETE /api/v1/admin/variants/{id}
PUT    /api/v1/admin/variants/{id}/components
GET    /api/v1/admin/variants/{id}/movements
```

`DELETE` de variante la desactiva (`active=false`), no la borra si tiene pedidos.

Crear variante:

```json
{
  "sku": "COL-ORT-140",
  "name": "Doble 140 × 190 cm",
  "size_label": "Doble",
  "configuration": "Entera",
  "color": null,
  "finish": null,
  "width_cm": 140,
  "length_cm": 190,
  "height_cm": 28,
  "price_cop": 1450000,
  "compare_at_price_cop": 1650000,
  "stock_quantity": 3,
  "low_stock_threshold": 2,
  "track_stock": true,
  "shipping_class": "standard",
  "requires_assembly": false,
  "package_count": 1,
  "weight_kg": 24.5,
  "specs": [],
  "active": true,
  "sort_order": 0
}
```

### 6.6 Imágenes (Google Drive)

```http
POST   /api/v1/admin/media/drive/validate
POST   /api/v1/admin/products/{product_id}/images
PUT    /api/v1/admin/products/{product_id}/images/{image_id}
DELETE /api/v1/admin/products/{product_id}/images/{image_id}
PUT    /api/v1/admin/products/{product_id}/images/order
POST   /api/v1/admin/media/drive/{file_id}/refresh
```

Validar antes de guardar:

```http
POST /api/v1/admin/media/drive/validate
```

```json
{"url": "https://drive.google.com/file/d/1AbC.../view?usp=sharing"}
```

Respuesta:

```json
{
  "drive_file_id": "1AbC...",
  "source_url": "https://drive.google.com/file/d/1AbC.../view?usp=sharing",
  "preview_url": "/media/drive/1AbC...?w=600",
  "content_type": "image/jpeg",
  "size_bytes": 842000
}
```

Crear imagen:

```http
POST /api/v1/admin/products/{product_id}/images
```

```json
{
  "source_url": "https://drive.google.com/file/d/1AbC.../view?usp=sharing",
  "alt": "Colchón Ortopédico Comfort de frente",
  "variant_id": null,
  "sort_order": 0
}
```

Respuesta:

```json
{
  "id": "uuid",
  "variant_id": null,
  "alt": "Colchón Ortopédico Comfort de frente",
  "sort_order": 0,
  "source_type": "drive",
  "drive_file_id": "1AbC...",
  "url": "/media/drive/1AbC...",
  "url_600": "/media/drive/1AbC...?w=600",
  "url_1200": "/media/drive/1AbC...?w=1200",
  "url_1600": "/media/drive/1AbC...?w=1600"
}
```

Reglas:

- El backend normaliza el enlace y valida que sea público.
- No se acepta un host distinto de `drive.google.com` o `docs.google.com` para `source_type=drive`.
- `source_type=external` solo se acepta como fallback y no se proxea.
- La imagen se cachea al guardar.
- Si el archivo no es público o no es una imagen: `422 IMAGE_UNREACHABLE`.
- `POST /refresh` borra la caché y vuelve a descargar; útil si se reemplazó el contenido del mismo archivo.

Reordenar:

```http
PUT /api/v1/admin/products/{product_id}/images/order
```

```json
{"image_ids": ["uuid-1", "uuid-2", "uuid-3"]}
```

### 6.7 Inventario

```http
POST /api/v1/admin/variants/{id}/stock
GET  /api/v1/admin/variants/{id}/movements
```

Ajuste:

```json
{
  "mode": "delta",
  "quantity": 5,
  "reason": "purchase",
  "note": "Compra a proveedor"
}
```

o

```json
{
  "mode": "set",
  "quantity": 12,
  "reason": "adjustment",
  "note": "Conteo físico"
}
```

- `mode=set` calcula el delta y registra el movimiento.
- No se permite un resultado negativo.
- La respuesta devuelve el stock resultante y el movimiento.

### 6.8 Pedidos

```http
GET   /api/v1/admin/orders?status=&q=&from=&to=&page=&limit=
GET   /api/v1/admin/orders/{id}
PATCH /api/v1/admin/orders/{id}/status
PATCH /api/v1/admin/orders/{id}/payment
PATCH /api/v1/admin/orders/{id}/delivery
PATCH /api/v1/admin/orders/{id}/notes
GET   /api/v1/admin/orders/export.csv
```

Cambiar estado:

```json
{"status": "confirmed", "note": "Pago confirmado por transferencia"}
```

- `confirmed` ejecuta la transacción de stock.
- `cancelled` devuelve stock si estaba confirmado.
- Las transiciones inválidas devuelven `409 INVALID_TRANSITION`.
- La operación es idempotente.

Pago:

```json
{"status": "paid", "reference": "TRX-123456"}
```

Entrega:

```json
{
  "customer_name": "Laura Gómez",
  "customer_phone": "3001234567",
  "shipping_department": "Quindío",
  "shipping_city": "Armenia",
  "shipping_neighborhood": "El Poblado",
  "shipping_address": "Calle 10 # 20-30",
  "shipping_notes": "Entregar en la tarde",
  "scheduled_delivery_date": "2026-08-03"
}
```

Notas:

```json
{"internal_notes": "Cliente pidió llamada antes de entregar."}
```

### 6.9 Zonas de entrega

```http
GET    /api/v1/admin/delivery-zones
POST   /api/v1/admin/delivery-zones
PUT    /api/v1/admin/delivery-zones/{id}
DELETE /api/v1/admin/delivery-zones/{id}
```

`DELETE` desactiva (`active=false`).

### 6.10 Configuración

```http
GET /api/v1/admin/settings
PUT /api/v1/admin/settings
```

Incluye datos del negocio, WhatsApp, redes, hero, pagos y estado de la tienda.

---

## 7. Estados y transiciones

### 7.1 Pedido

```text
pending_confirmation → confirmed → preparing → ready → in_transit → delivered
        │                 │           │          │
        └─────────────────┴───────────┴──────────┴──→ cancelled
```

- `ready → delivered` es válido para recogida en tienda.
- `in_transit → ready` es válido si falla la entrega y se reprograma.
- `delivered` no se puede cancelar; se maneja como garantía/devolución.
- `cancelled` es terminal.

### 7.2 Pago

```text
pending → paid
pending → partial → paid
paid    → refunded
partial → refunded
```

El estado de pago no bloquea el estado logístico; el admin puede confirmar un pedido con pago pendiente si la operación lo permite.

---

## 8. Rate limits

| Ruta | Límite |
|---|---|
| `POST /admin/auth/login` | 5 / 15 min por IP |
| `POST /orders` | 5 / 10 min por IP |
| `GET /orders/{number}` | 30 / min por IP |
| `POST /checkout/quote` | 60 / min por IP |
| `POST /admin/media/drive/validate` | 30 / min por IP |
| `GET /media/drive/*` | 120 / min por IP |

Los límites son en memoria y asumen una sola instancia. Detrás de un proxy, `TRUST_PROXY=true` debe activarse solo si el proxy elimina y reescribe `X-Forwarded-For`.

---

## 9. Idempotencia

- `POST /orders` requiere `idempotency_key` UUID.
- Si la clave existe, devuelve el pedido original con `200` y `duplicate: true`.
- `PATCH /admin/orders/{id}/status` es idempotente para `confirmed` y `cancelled`.
- En Fase 3D, los webhooks de pago usarán una tabla `payment_events` con `provider_event_id` único.

---

## 10. Ejemplos cURL

```bash
curl -s http://localhost:8080/api/v1/products?category=colchones

curl -s -X POST http://localhost:8080/api/v1/checkout/quote \
  -H 'Content-Type: application/json' \
  -d '{"items":[{"variant_id":"uuid","quantity":1}],"fulfillment_type":"delivery","delivery_zone_id":"uuid"}'

curl -s -X POST http://localhost:8080/api/v1/admin/auth/login \
  -H 'Content-Type: application/json' \
  -c cookies.txt \
  -d '{"email":"admin@nubequindio.com","password":"..."}'

curl -s -X POST http://localhost:8080/api/v1/admin/media/drive/validate \
  -H 'Content-Type: application/json' \
  -b cookies.txt \
  -d '{"url":"https://drive.google.com/file/d/FILE_ID/view"}'
```

---

## 11. API futura — Fase 3 (no implementada)

> **Fase 3 — diseño futuro. No implementar en el MVP.**
> Detalle de negocio: `docs/11-whatsapp-oficial-y-agente.md`.
> Detalle de tools: `docs/12-mcp-whatsapp.md`.

### 11.1 Webhook de WhatsApp

```http
GET  /api/v1/webhooks/whatsapp
POST /api/v1/webhooks/whatsapp
```

`GET` verifica:

- `hub.mode=subscribe`
- `hub.verify_token` contra `WHATSAPP_WEBHOOK_VERIFY_TOKEN`
- responde `hub.challenge`

`POST`:

- Verifica `X-Hub-Signature-256` con `WHATSAPP_APP_SECRET`.
- Responde `200` rápido.
- Guarda el evento con `wamid` / `event_key` único.
- Procesa de forma asíncrona.

### 11.2 Bandeja de conversaciones

```http
GET  /api/v1/admin/conversations
GET  /api/v1/admin/conversations/{id}
POST /api/v1/admin/conversations/{id}/takeover
POST /api/v1/admin/conversations/{id}/release
POST /api/v1/admin/conversations/{id}/messages
POST /api/v1/admin/conversations/{id}/handoff
```

- `takeover`: pasa a `human` y pausa el bot.
- `release`: devuelve a `bot` si el humano lo decide.
- `messages`: envía texto o plantilla.
- `handoff`: registra motivo y resumen.

### 11.3 Plantillas

```http
GET  /api/v1/admin/whatsapp/templates
POST /api/v1/admin/whatsapp/templates/sync
```

- `sync` consulta Meta y actualiza estado/categoría.
- No se envía una plantilla sin estado `APPROVED`.

### 11.4 Opt-in / opt-out

```http
POST /api/v1/admin/contacts/{wa_id}/opt-in
POST /api/v1/admin/contacts/{wa_id}/opt-out
```

Guardan fuente, fecha y evidencia. El opt-out bloquea marketing.

### 11.5 Link de pago (Fase 3D)

```http
POST /api/v1/admin/orders/{id}/payment-link
```

- Solo pedido pendiente.
- Crea link Wompi.
- No marca pagado.
- El webhook de Wompi confirma el pago.

### 11.6 Webhook de Wompi (Fase 3D)

```http
POST /api/v1/webhooks/wompi
```

- Verifica firma.
- Idempotente por `provider_event_id`.
- Confirma el pedido y descuenta stock en una transacción.
- Responde `200` rápido.

### 11.7 Reglas

- No se implementan en el MVP.
- El MCP es un servicio separado, no una ruta pública de esta API.
- El token de WhatsApp no se expone al frontend.
- Los webhooks no usan cookies de admin; usan firma HMAC.
- Los endpoints de conversaciones requieren sesión de admin.
- Wompi solo se activa después de empresa registrada y pruebas de concurrencia.
