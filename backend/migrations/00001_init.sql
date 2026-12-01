-- +goose Up
CREATE EXTENSION IF NOT EXISTS unaccent;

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

CREATE TABLE inventory_movements (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    variant_id     UUID NOT NULL REFERENCES product_variants(id) ON DELETE RESTRICT,
    delta          INT NOT NULL CHECK (delta <> 0),
    stock_after    INT NOT NULL CHECK (stock_after >= 0),
    reason         TEXT NOT NULL
                   CHECK (reason IN ('initial', 'purchase', 'sale', 'return', 'adjustment', 'damage')),
    reference_type TEXT,
    reference_id   UUID,
    note           TEXT,
    admin_user_id  UUID REFERENCES admin_users(id) ON DELETE SET NULL,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX inventory_movements_variant_idx
    ON inventory_movements(variant_id, created_at DESC);

CREATE TABLE bundle_components (
    bundle_variant_id    UUID NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
    component_variant_id UUID NOT NULL REFERENCES product_variants(id) ON DELETE RESTRICT,
    quantity             INT NOT NULL CHECK (quantity > 0),
    PRIMARY KEY (bundle_variant_id, component_variant_id),
    CHECK (bundle_variant_id <> component_variant_id)
);

CREATE INDEX bundle_components_component_idx
    ON bundle_components(component_variant_id);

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

-- +goose Down
DROP TABLE IF EXISTS store_settings;
DROP TABLE IF EXISTS order_status_history;
DROP TABLE IF EXISTS order_item_components;
DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS delivery_zones;
DROP TABLE IF EXISTS bundle_components;
DROP TABLE IF EXISTS inventory_movements;
DROP TABLE IF EXISTS admin_sessions;
DROP TABLE IF EXISTS admin_users;
DROP TABLE IF EXISTS product_images;
DROP TABLE IF EXISTS product_variants;
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS categories;
