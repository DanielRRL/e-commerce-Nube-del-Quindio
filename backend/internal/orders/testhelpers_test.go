package orders

import (
	"context"
	"testing"

	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/internal/testutil"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"
)

type orderFixture struct {
	VariantID string
	ComboID   string
	ZoneID    string
}

func seedOrderFixture(t *testing.T, pool *pgxpool.Pool) orderFixture {
	t.Helper()
	ctx := context.Background()
	testutil.Truncate(t, pool, "orders")
	testutil.Truncate(t, pool, "categories")

	categoryID := uuid.NewString()
	productID := uuid.NewString()
	comboProductID := uuid.NewString()
	variantID := uuid.NewString()
	comboID := uuid.NewString()

	exec := func(query string, args ...any) {
		t.Helper()
		if _, err := pool.Exec(ctx, query, args...); err != nil {
			t.Fatalf("seed order fixture: %v\n%s", err, query)
		}
	}
	exec(`INSERT INTO categories (id, name, slug) VALUES ($1, 'Colchones', 'colchones')`, categoryID)
	exec(`INSERT INTO products (id, category_id, name, slug, short_description, brand, is_bundle, status, featured)
	      VALUES ($1, $2, 'Colchón Test', 'colchon-test', 'Colchón de prueba', 'Nube', FALSE, 'active', TRUE)`,
		productID, categoryID)
	exec(`INSERT INTO products (id, category_id, name, slug, short_description, brand, is_bundle, status, featured)
	      VALUES ($1, $2, 'Combo Test', 'combo-test', 'Combo de prueba', 'Nube', TRUE, 'active', TRUE)`,
		comboProductID, categoryID)
	exec(`INSERT INTO product_variants
	      (id, product_id, sku, name, size_label, price_cop, stock_quantity, track_stock,
	       shipping_class, package_count, specs, active, sort_order)
	      VALUES ($1, $2, 'COL-TEST-140', 'Doble 140 × 190 cm', 'Doble', 1450000, 3, TRUE,
	              'standard', 1, '[]'::jsonb, TRUE, 10)`, variantID, productID)
	exec(`INSERT INTO product_variants
	      (id, product_id, sku, name, size_label, price_cop, stock_quantity, track_stock,
	       shipping_class, package_count, specs, active, sort_order)
	      VALUES ($1, $2, 'COMBO-TEST-140', 'Combo Doble', 'Doble', 1900000, 0, TRUE,
	              'split', 2, '[]'::jsonb, TRUE, 10)`, comboID, comboProductID)
	exec(`INSERT INTO bundle_components (bundle_variant_id, component_variant_id, quantity)
	      VALUES ($1, $2, 1)`, comboID, variantID)
	exec(`UPDATE store_settings SET accept_orders = TRUE, transfer_enabled = TRUE,
	      cash_on_delivery_enabled = FALSE WHERE id = 1`)

	var zoneID string
	if err := pool.QueryRow(ctx, `SELECT id FROM delivery_zones WHERE city = 'Armenia' ORDER BY sort_order LIMIT 1`).Scan(&zoneID); err != nil {
		t.Fatalf("find delivery zone: %v", err)
	}
	return orderFixture{VariantID: variantID, ComboID: comboID, ZoneID: zoneID}
}
