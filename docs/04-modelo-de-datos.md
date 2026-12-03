# 04 — Modelo de datos

**Proyecto:** Nube Quindío
**Documento:** modelo relacional, DDL, structs Go y políticas de datos
**Versión:** 1.0
**Motor:** PostgreSQL 18

---

## 1. Convenciones

- IDs `UUID` generados por PostgreSQL con `gen_random_uuid()`.
- Dinero en `BIGINT` de pesos colombianos enteros.
- Fechas en `TIMESTAMPTZ`; visualización en `America/Bogota`.
- Nombres en `snake_case`.
- Estados con `TEXT + CHECK`, no `ENUM` de PostgreSQL, para facilitar migraciones.
- Productos y variantes se archivan; no se borran si tienen pedidos.
- `updated_at` se actualiza explícitamente en cada `UPDATE`; no hay triggers en el MVP.
- Imágenes: solo enlaces y metadatos; nunca binarios en la base.

---

## 2. Diagrama entidad-relación

```mermaid
erDiagram
    CATEGORIES ||--o{ PRODUCTS : clasifica
    PRODUCTS ||--o{ PRODUCT_VARIANTS : tiene
    PRODUCTS ||--o{ PRODUCT_IMAGES : muestra
    PRODUCT_VARIANTS ||--o{ PRODUCT_IMAGES : "puede tener"
    PRODUCT_VARIANTS ||--o{ BUNDLE_COMPONENTS : "es combo"
    PRODUCT_VARIANTS ||--o{ BUNDLE_COMPONENTS : "es componente"
    PRODUCT_VARIANTS ||--o{ INVENTORY_MOVEMENTS : audita
    DELIVERY_ZONES ||--o{ ORDERS : "zona de entrega"
    ORDERS ||--|{ ORDER_ITEMS : contiene
    ORDER_ITEMS ||--o{ ORDER_ITEM_COMPONENTS : "snapshot combo"
    ORDERS ||--o{ ORDER_STATUS_HISTORY : historial
    ADMIN_USERS ||--o{ ADMIN_SESSIONS : sesiones
    ADMIN_USERS ||--o{ ORDER_STATUS_HISTORY : registra
    ADMIN_USERS ||--o{ INVENTORY_MOVEMENTS : registra
```

---

## 3. DDL completo

> Este DDL es la referencia del MVP. Las migraciones reales se dividen en archivos versionados.

```sql
CREATE EXTENSION IF NOT EXISTS unaccent;

-- ---------------------------------------------------------------------------
-- CATÁLOGO
-- ---------------------------------------------------------------------------

CREATE TABLE categories (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    parent_id   UUID REFERENCES categories(id) ON DELETE SET NULL,
    name        TEXT NOT NULL,
    slug        TEXT NOT NULL UNIQUE,
    description TEXT,
    sort_order  INT NOT NULL DEFAULT 0,
    active      BOOLEAN NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX categories_parent_idx ON categories(parent_id);
CREATE INDEX categories_active_sort_idx ON categories(active, sort_order);

CREATE TABLE products (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id       UUID NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    name              TEXT NOT NULL,
    slug              TEXT NOT NULL UNIQUE,
    short_description TEXT,
    description       TEXT,
    brand             TEXT,
    firmness          SMALLINT CHECK (firmness BETWEEN 1 AND 10),
    core_type         TEXT,
    tags              TEXT[] NOT NULL DEFAULT '{}',
    specs             JSONB NOT NULL DEFAULT '[]'::JSONB
                      CHECK (jsonb_typeof(specs) = 'array'),
    is_bundle         BOOLEAN NOT NULL DEFAULT FALSE,
    status            TEXT NOT NULL DEFAULT 'draft'
                      CHECK (status IN ('draft', 'active', 'archived')),
    featured          BOOLEAN NOT NULL DEFAULT FALSE,
    meta_title        TEXT,
    meta_description  TEXT,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX products_category_status_idx ON products(category_id, status);
CREATE INDEX products_status_idx ON products(status);
CREATE INDEX products_featured_idx ON products(featured) WHERE featured = TRUE;
CREATE INDEX products_tags_gin_idx ON products USING GIN(tags);

CREATE TABLE product_variants (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id            UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    sku                   TEXT NOT NULL UNIQUE,
    name                  TEXT NOT NULL,
    size_label            TEXT,
    configuration         TEXT,
    color                 TEXT,
    finish                TEXT,
    width_cm              INT CHECK (width_cm IS NULL OR width_cm > 0),
    length_cm             INT CHECK (length_cm IS NULL OR length_cm > 0),
    height_cm             INT CHECK (height_cm IS NULL OR height_cm > 0),
    price_cop             BIGINT NOT NULL CHECK (price_cop > 0),
    compare_at_price_cop  BIGINT CHECK (
                              compare_at_price_cop IS NULL
                              OR compare_at_price_cop > price_cop
                          ),
    stock_quantity        INT NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
    low_stock_threshold   INT NOT NULL DEFAULT 2 CHECK (low_stock_threshold >= 0),
    track_stock           BOOLEAN NOT NULL DEFAULT TRUE,
    shipping_class        TEXT NOT NULL DEFAULT 'standard'
                          CHECK (shipping_class IN ('boxed', 'standard', 'oversized', 'split')),
    requires_assembly     BOOLEAN NOT NULL DEFAULT FALSE,
    package_count         INT NOT NULL DEFAULT 1 CHECK (package_count > 0),
    weight_kg             NUMERIC(6,2) CHECK (weight_kg IS NULL OR weight_kg > 0),
    specs                 JSONB NOT NULL DEFAULT '[]'::JSONB
                          CHECK (jsonb_typeof(specs) = 'array'),
    active                BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order            INT NOT NULL DEFAULT 0,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX product_variants_product_idx ON product_variants(product_id, active);
CREATE INDEX product_variants_stock_idx ON product_variants(stock_quantity);

-- ---------------------------------------------------------------------------
-- IMÁGENES: Google Drive + metadatos
-- ---------------------------------------------------------------------------

CREATE TABLE product_images (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id     UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    variant_id     UUID REFERENCES product_variants(id) ON DELETE SET NULL,
    source_type    TEXT NOT NULL DEFAULT 'drive'
                   CHECK (source_type IN ('drive', 'external')),
    source_url     TEXT NOT NULL
                   CHECK (char_length(source_url) <= 1000),
    drive_file_id  TEXT CHECK (
                       drive_file_id IS NULL
                       OR drive_file_id ~ '^[A-Za-z0-9_-]+$'
                   ),
    alt            TEXT NOT NULL DEFAULT ''
                   CHECK (char_length(alt) <= 300),
    sort_order     INT NOT NULL DEFAULT 0,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (
        (source_type = 'drive' AND drive_file_id IS NOT NULL)
        OR
        (source_type = 'external' AND drive_file_id IS NULL)
    )
);

CREATE INDEX product_images_product_idx ON product_images(product_id, sort_order);
CREATE INDEX product_images_variant_idx ON product_images(variant_id);

-- ---------------------------------------------------------------------------
-- ADMINISTRACIÓN
-- ---------------------------------------------------------------------------

CREATE TABLE admin_users (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email         TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    name          TEXT NOT NULL DEFAULT 'Administrador',
    active        BOOLEAN NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE admin_sessions (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    admin_user_id UUID NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
    token_hash    TEXT NOT NULL UNIQUE,
    expires_at    TIMESTAMPTZ NOT NULL,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX admin_sessions_user_idx ON admin_sessions(admin_user_id);
CREATE INDEX admin_sessions_expires_idx ON admin_sessions(expires_at);

-- ---------------------------------------------------------------------------
-- INVENTARIO
-- ---------------------------------------------------------------------------

CREATE TABLE inventory_movements (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    variant_id    UUID NOT NULL REFERENCES product_variants(id) ON DELETE RESTRICT,
    delta         INT NOT NULL CHECK (delta <> 0),
    stock_after   INT NOT NULL CHECK (stock_after >= 0),
    reason        TEXT NOT NULL
                  CHECK (reason IN ('initial', 'purchase', 'sale', 'return', 'adjustment', 'damage')),
    reference_type TEXT,
    reference_id  UUID,
    note          TEXT,
    admin_user_id UUID REFERENCES admin_users(id) ON DELETE SET NULL,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX inventory_movements_variant_idx
    ON inventory_movements(variant_id, created_at DESC);

-- ---------------------------------------------------------------------------
-- COMBOS
-- ---------------------------------------------------------------------------

CREATE TABLE bundle_components (
    bundle_variant_id    UUID NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
    component_variant_id UUID NOT NULL REFERENCES product_variants(id) ON DELETE RESTRICT,
    quantity             INT NOT NULL CHECK (quantity > 0),
    PRIMARY KEY (bundle_variant_id, component_variant_id),
    CHECK (bundle_variant_id <> component_variant_id)
);

CREATE INDEX bundle_components_component_idx
    ON bundle_components(component_variant_id);

-- ---------------------------------------------------------------------------
-- ENVÍOS
-- ---------------------------------------------------------------------------

CREATE TABLE delivery_zones (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    department              TEXT NOT NULL,
    city                    TEXT NOT NULL,
    zone_name               TEXT,
    base_fee_cop            BIGINT NOT NULL CHECK (base_fee_cop >= 0),
    oversize_fee_cop        BIGINT NOT NULL DEFAULT 0 CHECK (oversize_fee_cop >= 0),
    free_shipping_from_cop  BIGINT CHECK (
                                free_shipping_from_cop IS NULL
                                OR free_shipping_from_cop >= 0
                            ),
    eta_text                TEXT,
    active                  BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order              INT NOT NULL DEFAULT 0,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (department, city)
);

CREATE INDEX delivery_zones_active_idx ON delivery_zones(active, department, city);

-- ---------------------------------------------------------------------------
-- PEDIDOS
-- ---------------------------------------------------------------------------

CREATE TABLE orders (
    id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_number           BIGINT GENERATED BY DEFAULT AS IDENTITY (START WITH 1001) UNIQUE,
    public_token           UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
    idempotency_key        UUID UNIQUE,

    status                 TEXT NOT NULL DEFAULT 'pending_confirmation'
                           CHECK (status IN (
                               'pending_confirmation',
                               'confirmed',
                               'preparing',
                               'ready',
                               'in_transit',
                               'delivered',
                               'cancelled'
                           )),
    payment_status         TEXT NOT NULL DEFAULT 'pending'
                           CHECK (payment_status IN ('pending', 'paid', 'partial', 'refunded')),
    payment_method         TEXT NOT NULL
                           CHECK (payment_method IN ('whatsapp', 'transfer', 'cash_on_delivery')),
    payment_reference      TEXT,

    fulfillment_type       TEXT NOT NULL DEFAULT 'delivery'
                           CHECK (fulfillment_type IN ('delivery', 'pickup')),

    customer_name          TEXT NOT NULL,
    customer_phone         TEXT NOT NULL,
    customer_email         TEXT,

    delivery_zone_id       UUID REFERENCES delivery_zones(id) ON DELETE SET NULL,
    shipping_department    TEXT,
    shipping_city          TEXT,
    shipping_neighborhood  TEXT,
    shipping_address       TEXT,
    shipping_notes         TEXT,
    scheduled_delivery_date DATE,

    subtotal_cop           BIGINT NOT NULL CHECK (subtotal_cop >= 0),
    shipping_cop           BIGINT NOT NULL CHECK (shipping_cop >= 0),
    total_cop              BIGINT NOT NULL CHECK (total_cop = subtotal_cop + shipping_cop),

    internal_notes         TEXT,
    customer_notes         TEXT,

    utm_source             TEXT,
    utm_medium             TEXT,
    utm_campaign           TEXT,

    privacy_accepted_at    TIMESTAMPTZ NOT NULL,
    stock_committed_at     TIMESTAMPTZ,
    confirmed_at           TIMESTAMPTZ,
    paid_at                TIMESTAMPTZ,
    delivered_at           TIMESTAMPTZ,

    created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX orders_status_created_idx ON orders(status, created_at DESC);
CREATE INDEX orders_created_idx ON orders(created_at DESC);
CREATE INDEX orders_phone_idx ON orders(customer_phone);

CREATE TABLE order_items (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id       UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    variant_id     UUID REFERENCES product_variants(id) ON DELETE SET NULL,
    product_name   TEXT NOT NULL,
    variant_name   TEXT NOT NULL,
    sku            TEXT NOT NULL,
    product_slug   TEXT,
    quantity       INT NOT NULL CHECK (quantity > 0),
    unit_price_cop BIGINT NOT NULL CHECK (unit_price_cop >= 0),
    line_total_cop BIGINT NOT NULL CHECK (line_total_cop = unit_price_cop * quantity),
    is_bundle      BOOLEAN NOT NULL DEFAULT FALSE,
    sort_order     INT NOT NULL DEFAULT 0
);

CREATE INDEX order_items_order_idx ON order_items(order_id);
CREATE INDEX order_items_variant_idx ON order_items(variant_id);

CREATE TABLE order_item_components (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_item_id        UUID NOT NULL REFERENCES order_items(id) ON DELETE CASCADE,
    component_variant_id UUID REFERENCES product_variants(id) ON DELETE SET NULL,
    component_name       TEXT NOT NULL,
    component_sku        TEXT NOT NULL,
    quantity             INT NOT NULL CHECK (quantity > 0),
    unit_price_cop       BIGINT NOT NULL CHECK (unit_price_cop >= 0)
);

CREATE INDEX order_item_components_item_idx
    ON order_item_components(order_item_id);

CREATE TABLE order_status_history (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id      UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    from_status   TEXT CHECK (
                      from_status IS NULL OR from_status IN (
                          'pending_confirmation', 'confirmed', 'preparing',
                          'ready', 'in_transit', 'delivered', 'cancelled'
                      )
                  ),
    to_status     TEXT NOT NULL CHECK (
                      to_status IN (
                          'pending_confirmation', 'confirmed', 'preparing',
                          'ready', 'in_transit', 'delivered', 'cancelled'
                      )
                  ),
    note          TEXT,
    admin_user_id UUID REFERENCES admin_users(id) ON DELETE SET NULL,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX order_status_history_order_idx
    ON order_status_history(order_id, created_at);

CREATE TABLE admin_audit_events (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    admin_user_id UUID REFERENCES admin_users(id) ON DELETE SET NULL,
    action        TEXT NOT NULL,
    entity_type   TEXT NOT NULL,
    entity_id     UUID,
    metadata      JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX admin_audit_events_entity_idx
    ON admin_audit_events(entity_type, entity_id, created_at DESC);
CREATE INDEX admin_audit_events_admin_idx
    ON admin_audit_events(admin_user_id, created_at DESC);

-- ---------------------------------------------------------------------------
-- CONFIGURACIÓN DE TIENDA
-- ---------------------------------------------------------------------------

CREATE TABLE store_settings (
    id                        SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    business_name             TEXT NOT NULL DEFAULT 'Nube Quindío',
    whatsapp_number           TEXT NOT NULL,
    phone                     TEXT,
    email                     TEXT,
    address                   TEXT,
    city                      TEXT NOT NULL DEFAULT 'Armenia',
    department                TEXT NOT NULL DEFAULT 'Quindío',
    opening_hours             TEXT,
    instagram_url             TEXT,
    facebook_url              TEXT,
    tiktok_url                TEXT,
    maps_url                  TEXT,
    announcement              TEXT,
    hero_title                TEXT,
    hero_subtitle             TEXT,
    hero_cta_label            TEXT,
    hero_cta_url              TEXT,
    accept_orders             BOOLEAN NOT NULL DEFAULT TRUE,
    closed_message            TEXT,
    cash_on_delivery_enabled  BOOLEAN NOT NULL DEFAULT FALSE,
    transfer_enabled          BOOLEAN NOT NULL DEFAULT TRUE,
    created_at                TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at                TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

---

## 4. Modelos Go

```go
package catalog

type Spec struct {
    Label string `json:"label"`
    Value string `json:"value"`
}

type Category struct {
    ID          string `json:"id"`
    ParentID    *string `json:"parent_id,omitempty"`
    Name        string `json:"name"`
    Slug        string `json:"slug"`
    Description string `json:"description,omitempty"`
    SortOrder   int    `json:"sort_order"`
    Active      bool   `json:"active"`
}

type Product struct {
    ID               string     `json:"id"`
    CategoryID       string     `json:"category_id"`
    Category         *Category  `json:"category,omitempty"`
    Name             string     `json:"name"`
    Slug             string     `json:"slug"`
    ShortDescription string     `json:"short_description,omitempty"`
    Description      string     `json:"description,omitempty"`
    Brand            string     `json:"brand,omitempty"`
    Firmness         *int       `json:"firmness,omitempty"`
    CoreType         string     `json:"core_type,omitempty"`
    Tags             []string   `json:"tags"`
    Specs            []Spec     `json:"specs"`
    IsBundle         bool       `json:"is_bundle"`
    Status           string     `json:"status"`
    Featured         bool       `json:"featured"`
    MetaTitle        string     `json:"meta_title,omitempty"`
    MetaDescription  string     `json:"meta_description,omitempty"`
    Variants         []Variant  `json:"variants,omitempty"`
    Images           []Image    `json:"images,omitempty"`
    BundleComponents []BundleComponent `json:"bundle_components,omitempty"`
}

type Variant struct {
    ID                 string   `json:"id"`
    ProductID          string   `json:"product_id"`
    SKU                string   `json:"sku"`
    Name               string   `json:"name"`
    SizeLabel          string   `json:"size_label,omitempty"`
    Configuration      string   `json:"configuration,omitempty"`
    Color              string   `json:"color,omitempty"`
    Finish             string   `json:"finish,omitempty"`
    WidthCM            *int     `json:"width_cm,omitempty"`
    LengthCM           *int     `json:"length_cm,omitempty"`
    HeightCM           *int     `json:"height_cm,omitempty"`
    PriceCOP           int64    `json:"price_cop"`
    CompareAtPriceCOP  *int64   `json:"compare_at_price_cop,omitempty"`
    StockQuantity      int      `json:"stock_quantity"`
    LowStockThreshold  int      `json:"low_stock_threshold"`
    TrackStock         bool     `json:"track_stock"`
    ShippingClass      string   `json:"shipping_class"`
    RequiresAssembly   bool     `json:"requires_assembly"`
    PackageCount       int      `json:"package_count"`
    WeightKG           *float64 `json:"weight_kg,omitempty"`
    Specs              []Spec   `json:"specs"`
    Active             bool     `json:"active"`
    SortOrder          int      `json:"sort_order"`
}

type Image struct {
    ID          string  `json:"id"`
    ProductID   string  `json:"product_id"`
    VariantID   *string `json:"variant_id,omitempty"`
    SourceType  string  `json:"source_type"`
    SourceURL   string  `json:"-"`
    DriveFileID string  `json:"drive_file_id,omitempty"`
    Alt         string  `json:"alt"`
    SortOrder   int     `json:"sort_order"`
    URL         string  `json:"url"`
    URL600      string  `json:"url_600"`
    URL1200     string  `json:"url_1200"`
    URL1600     string  `json:"url_1600"`
}

type BundleComponent struct {
    BundleVariantID    string `json:"bundle_variant_id"`
    ComponentVariantID string `json:"component_variant_id"`
    ComponentName      string `json:"component_name,omitempty"`
    ComponentSKU       string `json:"component_sku,omitempty"`
    Quantity           int    `json:"quantity"`
}
```

```go
package orders

type Status string

const (
    StatusPendingConfirmation Status = "pending_confirmation"
    StatusConfirmed           Status = "confirmed"
    StatusPreparing           Status = "preparing"
    StatusReady               Status = "ready"
    StatusInTransit           Status = "in_transit"
    StatusDelivered           Status = "delivered"
    StatusCancelled           Status = "cancelled"
)

type PaymentStatus string

const (
    PaymentPending  PaymentStatus = "pending"
    PaymentPaid     PaymentStatus = "paid"
    PaymentPartial  PaymentStatus = "partial"
    PaymentRefunded PaymentStatus = "refunded"
)

type Order struct {
    ID                   string         `json:"id"`
    OrderNumber          int64          `json:"order_number"`
    PublicToken          string         `json:"public_token,omitempty"`
    Status               Status         `json:"status"`
    PaymentStatus        PaymentStatus  `json:"payment_status"`
    PaymentMethod        string         `json:"payment_method"`
    FulfillmentType      string         `json:"fulfillment_type"`
    CustomerName         string         `json:"customer_name"`
    CustomerPhone        string         `json:"customer_phone"`
    CustomerEmail        string         `json:"customer_email,omitempty"`
    ShippingDepartment   string         `json:"shipping_department,omitempty"`
    ShippingCity         string         `json:"shipping_city,omitempty"`
    ShippingNeighborhood string         `json:"shipping_neighborhood,omitempty"`
    ShippingAddress      string         `json:"shipping_address,omitempty"`
    ShippingNotes        string         `json:"shipping_notes,omitempty"`
    SubtotalCOP          int64          `json:"subtotal_cop"`
    ShippingCOP          int64          `json:"shipping_cop"`
    TotalCOP             int64          `json:"total_cop"`
    Items                []OrderItem    `json:"items"`
    CreatedAt            string         `json:"created_at"`
}

type OrderItem struct {
    ID           string               `json:"id"`
    VariantID    *string              `json:"variant_id,omitempty"`
    ProductName  string               `json:"product_name"`
    VariantName  string               `json:"variant_name"`
    SKU          string               `json:"sku"`
    Quantity     int                  `json:"quantity"`
    UnitPriceCOP int64                `json:"unit_price_cop"`
    LineTotalCOP int64                `json:"line_total_cop"`
    IsBundle     bool                 `json:"is_bundle"`
    Components   []OrderItemComponent `json:"components,omitempty"`
}

type OrderItemComponent struct {
    ComponentVariantID *string `json:"component_variant_id,omitempty"`
    ComponentName      string  `json:"component_name"`
    ComponentSKU       string  `json:"component_sku"`
    Quantity           int     `json:"quantity"`
    UnitPriceCOP       int64   `json:"unit_price_cop"`
}
```

---

## 5. Política de inventario

### 5.1 Crear pedido

1. Validar cliente, zona, ítems y cantidades.
2. Cargar variantes y componentes de combos.
3. Verificar que estén activos y que el stock alcance.
4. Calcular precios y envío en el servidor.
5. Insertar `orders`, `order_items` y `order_item_components`.
6. Insertar historial `NULL → pending_confirmation`.
7. **No descontar stock.**
8. Responder con número, token y URL de WhatsApp.

### 5.2 Confirmar pedido

Pseudocódigo obligatorio:

```text
BEGIN
  SELECT * FROM orders WHERE id = $1 FOR UPDATE
  SI status != pending_confirmation -> error de transición
  SI stock_committed_at IS NOT NULL -> devolver éxito idempotente
  cargar componentes requeridos desde order_items/order_item_components
  SELECT id, stock_quantity, track_stock
    FROM product_variants
   WHERE id = ANY($ids)
   ORDER BY id
   FOR UPDATE
  para cada variante con track_stock:
      SI stock_quantity < requerido -> ROLLBACK + 409 OUT_OF_STOCK
  para cada variante con track_stock:
      UPDATE product_variants
         SET stock_quantity = stock_quantity - $qty,
             updated_at = NOW()
       WHERE id = $id AND stock_quantity >= $qty
      SI filas = 0 -> ROLLBACK + 409 OUT_OF_STOCK
      INSERT inventory_movements (delta = -$qty, stock_after, reason = 'sale', reference_type='order', reference_id=$order)
  UPDATE orders
     SET status = 'confirmed',
         stock_committed_at = NOW(),
         confirmed_at = NOW(),
         updated_at = NOW()
   WHERE id = $1
  INSERT order_status_history (from='pending_confirmation', to='confirmed')
COMMIT
```

### 5.3 Cancelar pedido

- Si `stock_committed_at IS NULL`: solo cambiar estado, sin tocar stock.
- Si `stock_committed_at IS NOT NULL`: devolver stock de cada componente con movimiento `return` y luego cambiar a `cancelled`.
- La operación es idempotente: si ya está cancelado, no vuelve a devolver.
- No se permite cancelar un pedido `delivered`; se maneja como garantía o devolución manual.

### 5.4 Por qué no reservar stock al crear

Para un negocio que cierra por WhatsApp, reservar stock en cada pedido pendiente bloquea inventario y genera ventas perdidas. La política del MVP es:

- validar disponibilidad al crear,
- descontar al confirmar,
- resolver el conflicto con `409` si alguien más confirmó primero.

Si en Fase 3D se integra pago online, se agrega una reserva con vencimiento (`stock_reservations`) antes de iniciar el pago.

---

## 6. Disponibilidad de combos

```sql
SELECT
    bv.id AS bundle_variant_id,
    MIN(FLOOR(cv.stock_quantity::numeric / bc.quantity))::int AS available_quantity
FROM product_variants bv
JOIN bundle_components bc ON bc.bundle_variant_id = bv.id
JOIN product_variants cv ON cv.id = bc.component_variant_id
WHERE bv.id = ANY($1)
  AND cv.track_stock = TRUE
  AND cv.active = TRUE
GROUP BY bv.id;
```

- Si no hay componentes rastreados, el combo se considera “bajo pedido”.
- Si un componente está inactivo, el combo no se puede vender.
- La disponibilidad se muestra como “Agotado”, “Disponible” o “Bajo pedido”.

---

## 7. Imágenes en el modelo

`product_images` no almacena archivos. Guarda:

- `source_type`: `drive` o `external`.
- `source_url`: el enlace pegado por el admin.
- `drive_file_id`: el ID extraído de Google Drive.
- `alt`: texto alternativo.
- `variant_id`: opcional, si la imagen es específica de una variante.
- `sort_order`: orden de la galería.

La URL pública se calcula en el servicio:

```text
Drive:    /media/drive/{drive_file_id}?w=1600
External: source_url
```

El API devuelve `url`, `url_600`, `url_1200` y `url_1600`. Para Drive, las tres últimas agregan `?w=...`; para external, son la misma URL.

La caché local vive en `MEDIA_CACHE_DIR/drive/{file_id}-{width}.jpg`. Es descartable y se reconstruye desde Drive.

Detalle: `docs/06-imagenes-y-medios.md`.

---

## 8. Búsqueda y filtros

- Búsqueda por nombre, marca y etiquetas con `unaccent` e `ILIKE`.
- Filtros por categoría, `size_label`, `firmness`, `core_type`, `tags`, precio y disponibilidad.
- Índice GIN en `tags`.
- Para el volumen del MVP no se necesita full-text search ni Elasticsearch.

Ejemplo:

```sql
SELECT DISTINCT p.*
FROM products p
JOIN product_variants v ON v.product_id = p.id
WHERE p.status = 'active'
  AND v.active = TRUE
  AND unaccent(p.name) ILIKE '%' || unaccent($1) || '%'
  AND ($2::uuid IS NULL OR p.category_id = $2)
  AND ($3::text IS NULL OR v.size_label = $3)
  AND ($4::int IS NULL OR p.firmness >= $4)
  AND ($5::text IS NULL OR p.core_type = $5)
ORDER BY p.featured DESC, p.created_at DESC;
```

---

## 9. Seeds

### 9.1 Categorías iniciales

```sql
INSERT INTO categories (name, slug, sort_order) VALUES
('Colchones', 'colchones', 10),
('Bases cama', 'bases-cama', 20),
('Camas y cabeceros', 'camas-y-cabeceros', 30),
('Combos', 'combos', 40),
('Almohadas', 'almohadas', 50),
('Protectores', 'protectores', 60),
('Accesorios de descanso', 'accesorios-de-descanso', 70)
ON CONFLICT (slug) DO NOTHING;
```

### 9.2 Zonas de entrega (valores de ejemplo)

```sql
INSERT INTO delivery_zones
(department, city, base_fee_cop, oversize_fee_cop, free_shipping_from_cop, eta_text, sort_order)
VALUES
('Quindío', 'Armenia',       25000, 20000, 2000000, '24–72 horas', 10),
('Quindío', 'Calarcá',       35000, 25000, 2500000, '24–72 horas', 20),
('Quindío', 'Circasia',      35000, 25000, 2500000, '24–72 horas', 30),
('Quindío', 'Montenegro',    35000, 25000, 2500000, '24–72 horas', 40),
('Quindío', 'La Tebaida',    35000, 25000, 2500000, '24–72 horas', 50),
('Quindío', 'Quimbaya',      35000, 25000, 2500000, '24–72 horas', 60),
('Quindío', 'Filandia',      40000, 30000, 2500000, '48–72 horas', 70)
ON CONFLICT (department, city) DO NOTHING;
```

> Los valores son placeholders. El propietario debe validarlos antes de lanzar.

### 9.3 Configuración inicial

```sql
INSERT INTO store_settings (id, whatsapp_number, phone, city, department)
VALUES (1, '573000000000', '573000000000', 'Armenia', 'Quindío')
ON CONFLICT (id) DO NOTHING;
```

### 9.4 Administrador

El administrador no se crea en SQL. `cmd/api` verifica si existe y, si no, lo crea con `ADMIN_EMAIL` y `ADMIN_PASSWORD` usando `bcrypt`. Si ya existe, no lo sobrescribe.

---

## 10. Migraciones

- `migrations/00001_init.sql`: tablas, índices y restricciones.
- `migrations/00002_seed.sql`: categorías, zonas y settings.
- Cambios futuros: nuevas migraciones, nunca editar una aplicada.
- Añadir columnas con `DEFAULT` o nullable para no romper despliegues.
- Antes de una migración destructiva: backup y ventana de mantenimiento.
- `goose` ejecuta las migraciones al arrancar bajo advisory lock.

---

## 11. Retención y backups

- Los pedidos se conservan según obligación contable/legal (revisar con contador).
- Los datos personales se minimizan: solo nombre, teléfono, email opcional y dirección.
- No se crean cuentas de cliente.
- Backup diario de PostgreSQL.
- La caché de imágenes no se respalda; se reconstruye desde Drive.
- Los enlaces de Drive deben estar respaldados en la base y en una carpeta de Drive del negocio.
- Probar restauración antes del lanzamiento.

---

## Anexo A — Fase 3: WhatsApp oficial y agente (no MVP)

> Estas tablas y columnas **no forman parte de `00001_init.sql`**. Se agregan solo cuando la Fase 3 sea aprobada.

### A.1 Tablas propuestas

| Tabla | Propósito |
|---|---|
| `whatsapp_contacts` | Contacto, `wa_id`, opt-in, opt-out y última interacción. |
| `whatsapp_conversations` | Estado `bot`/`human`/`closed`, ventana 24 h, FEP, asesor y resumen. |
| `whatsapp_messages` | Mensajes, `wamid` único, estado, pricing y costo. |
| `whatsapp_templates` | Plantillas, categoría, idioma, estado y componentes. |
| `webhook_events` | Idempotencia de webhooks y payload crudo. |
| `agent_jobs` | Cola de trabajos del agente en PostgreSQL. |
| `agent_runs` | Modelo, tokens, costo, tools, latencia y resultado. |
| `agent_handoffs` | Motivo, resumen, asesor y resolución. |
| `whatsapp_rates` | Tarifas por mercado/categoría/vigencia en micros de COP. |

### A.2 Campos clave

```sql
-- Contacto de WhatsApp
whatsapp_contacts(
    id UUID PK,
    wa_id TEXT UNIQUE NOT NULL,
    phone TEXT,
    name TEXT,
    opt_in_marketing_at TIMESTAMPTZ,
    opt_in_source TEXT,
    opt_out_at TIMESTAMPTZ,
    last_seen_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ
)

-- Conversación
whatsapp_conversations(
    id UUID PK,
    contact_id UUID REFERENCES whatsapp_contacts(id),
    status TEXT CHECK (status IN ('bot', 'human', 'closed')),
    csw_expires_at TIMESTAMPTZ,
    fep_expires_at TIMESTAMPTZ,
    assigned_admin_id UUID REFERENCES admin_users(id),
    summary TEXT,
    last_user_message_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ
)

-- Mensaje
whatsapp_messages(
    id UUID PK,
    conversation_id UUID REFERENCES whatsapp_conversations(id),
    wamid TEXT UNIQUE,
    direction TEXT CHECK (direction IN ('in', 'out')),
    type TEXT,
    body TEXT,
    media_id TEXT,
    template_name TEXT,
    status TEXT,
    pricing_category TEXT,
    pricing_billable BOOLEAN,
    pricing_model TEXT,
    cost_micros_cop BIGINT,
    error_code TEXT,
    created_at TIMESTAMPTZ
)

-- Plantilla
whatsapp_templates(
    id UUID PK,
    name TEXT NOT NULL,
    language TEXT NOT NULL,
    category TEXT CHECK (category IN ('marketing', 'utility', 'authentication')),
    status TEXT,
    components JSONB,
    last_synced_at TIMESTAMPTZ,
    UNIQUE (name, language)
)

-- Idempotencia de webhooks
webhook_events(
    id UUID PK,
    provider TEXT NOT NULL,
    event_key TEXT UNIQUE NOT NULL,
    payload JSONB NOT NULL,
    processed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ
)

-- Cola del agente
agent_jobs(
    id UUID PK,
    conversation_id UUID REFERENCES whatsapp_conversations(id),
    inbound_message_id UUID REFERENCES whatsapp_messages(id),
    status TEXT CHECK (status IN ('pending', 'processing', 'done', 'failed')),
    attempts INT NOT NULL DEFAULT 0,
    available_at TIMESTAMPTZ NOT NULL,
    locked_at TIMESTAMPTZ,
    last_error TEXT,
    created_at TIMESTAMPTZ
)

-- Ejecución del agente
agent_runs(
    id UUID PK,
    conversation_id UUID REFERENCES whatsapp_conversations(id),
    trigger_message_id UUID REFERENCES whatsapp_messages(id),
    model TEXT,
    input_tokens INT,
    output_tokens INT,
    cost_micros_cop BIGINT,
    latency_ms INT,
    tool_calls JSONB,
    status TEXT,
    created_at TIMESTAMPTZ
)

-- Handoff
agent_handoffs(
    id UUID PK,
    conversation_id UUID REFERENCES whatsapp_conversations(id),
    reason TEXT NOT NULL,
    summary TEXT,
    assigned_admin_id UUID REFERENCES admin_users(id),
    resolved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ
)

-- Tarifas de Meta (fracciones en micros de COP)
whatsapp_rates(
    id UUID PK,
    market TEXT NOT NULL,
    currency TEXT NOT NULL DEFAULT 'COP',
    category TEXT NOT NULL,
    rate_micros_cop BIGINT NOT NULL,
    effective_from DATE NOT NULL,
    effective_to DATE,
    source_url TEXT,
    created_at TIMESTAMPTZ
)
```

### A.3 Cambios en `orders`

```sql
ALTER TABLE orders
    ADD COLUMN source TEXT NOT NULL DEFAULT 'web'
        CHECK (source IN ('web', 'whatsapp_agent', 'whatsapp_human')),
    ADD COLUMN whatsapp_conversation_id UUID
        REFERENCES whatsapp_conversations(id) ON DELETE SET NULL,
    ADD COLUMN payment_provider TEXT,
    ADD COLUMN payment_link_url TEXT;
```

### A.4 Reglas

- `wamid` es único para evitar duplicados.
- `webhook_events.event_key` es único.
- `agent_jobs` se procesa con `FOR UPDATE SKIP LOCKED`; no requiere Redis.
- `whatsapp_rates.rate_micros_cop` evita floats en tarifas fraccionarias.
- El agente no puede confirmar pagos ni modificar stock/precios.
- Las tablas de Fase 3 no se crean en el MVP.
- No se agrega búsqueda vectorial: el catálogo se consulta con tools y SQL.

### A.5 Tablas Wompi (Fase 3D)

```sql
payment_events(
    id UUID PK,
    provider TEXT NOT NULL DEFAULT 'wompi',
    provider_event_id TEXT UNIQUE NOT NULL,
    order_id UUID REFERENCES orders(id),
    payload JSONB NOT NULL,
    processed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ
)

stock_reservations(
    id UUID PK,
    variant_id UUID REFERENCES product_variants(id),
    order_id UUID REFERENCES orders(id),
    quantity INT NOT NULL CHECK (quantity > 0),
    expires_at TIMESTAMPTZ NOT NULL,
    released_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ
)
```

- `payment_events.provider_event_id` único garantiza idempotencia.
- La reserva de stock se usa solo cuando se inicia un pago online.
- Al confirmar el pago, la reserva se convierte en movimiento `sale`.
- Al expirar o cancelar, se libera.
- Wompi no se integra hasta empresa registrada y pruebas de concurrencia.
