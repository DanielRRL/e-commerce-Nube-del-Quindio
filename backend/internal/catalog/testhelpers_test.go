package catalog

import (
	"context"
	"testing"

	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/internal/testutil"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"
)

type catalogFixture struct {
	CategoryMattress string
	CategoryBases    string
	CategoryCombos   string
	CategoryPillows  string

	ProductMattress    string
	ProductMadeToOrder string
	ProductBase        string
	ProductCombo       string
	ProductPillow      string

	VariantMattress140 string
	VariantMattress160 string
	VariantMadeToOrder string
	VariantBase140     string
	VariantCombo140    string
	VariantPillow      string

	ImageMattress string
}

func seedCatalog(t *testing.T, pool *pgxpool.Pool) catalogFixture {
	t.Helper()
	ctx := context.Background()
	testutil.Truncate(t, pool, "categories")

	f := catalogFixture{
		CategoryMattress:   uuid.NewString(),
		CategoryBases:      uuid.NewString(),
		CategoryCombos:     uuid.NewString(),
		CategoryPillows:    uuid.NewString(),
		ProductMattress:    uuid.NewString(),
		ProductMadeToOrder: uuid.NewString(),
		ProductBase:        uuid.NewString(),
		ProductCombo:       uuid.NewString(),
		ProductPillow:      uuid.NewString(),
		VariantMattress140: uuid.NewString(),
		VariantMattress160: uuid.NewString(),
		VariantMadeToOrder: uuid.NewString(),
		VariantBase140:     uuid.NewString(),
		VariantCombo140:    uuid.NewString(),
		VariantPillow:      uuid.NewString(),
		ImageMattress:      uuid.NewString(),
	}

	exec := func(query string, args ...any) {
		t.Helper()
		if _, err := pool.Exec(ctx, query, args...); err != nil {
			t.Fatalf("seed query failed: %v\nquery: %s", err, query)
		}
	}

	exec(`INSERT INTO categories (id, name, slug, sort_order) VALUES
		($1, 'Colchones', 'colchones', 10),
		($2, 'Bases cama', 'bases-cama', 20),
		($3, 'Combos', 'combos', 30),
		($4, 'Almohadas', 'almohadas', 40)`,
		f.CategoryMattress, f.CategoryBases, f.CategoryCombos, f.CategoryPillows)

	exec(`INSERT INTO products
		(id, category_id, name, slug, short_description, description, brand, firmness, core_type, tags, specs, is_bundle, status, featured, meta_title)
		VALUES ($1, $2, 'Colchón Ortopédico Comfort', 'colchon-ortopedico-comfort',
		        'Soporte firme con resortes pocket.', 'Descripción del colchón.',
		        'Nube', 8, 'resortes_pocket', ARRAY['ortopedico','resortes'],
		        '[{"label":"Altura","value":"28 cm"}]'::jsonb, FALSE, 'active', TRUE,
		        'Colchón ortopédico en Armenia')`,
		f.ProductMattress, f.CategoryMattress)

	exec(`INSERT INTO products
		(id, category_id, name, slug, short_description, brand, firmness, core_type, tags, specs, is_bundle, status, featured)
		VALUES ($1, $2, 'Colchón Bajo Pedido', 'colchon-bajo-pedido',
		        'Fabricado a pedido.', 'Nube', 6, 'espuma', ARRAY['espuma'],
		        '[]'::jsonb, FALSE, 'active', FALSE)`,
		f.ProductMadeToOrder, f.CategoryMattress)

	exec(`INSERT INTO products
		(id, category_id, name, slug, short_description, brand, tags, specs, is_bundle, status, featured)
		VALUES ($1, $2, 'Base Cama Lino', 'base-cama-lino',
		        'Base tapizada en lino.', 'Nube', ARRAY['lino'],
		        '[{"label":"Material","value":"Lino"}]'::jsonb, FALSE, 'active', FALSE)`,
		f.ProductBase, f.CategoryBases)

	exec(`INSERT INTO products
		(id, category_id, name, slug, short_description, brand, tags, specs, is_bundle, status, featured)
		VALUES ($1, $2, 'Combo Doble', 'combo-doble',
		        'Colchón, base y almohadas.', 'Nube', ARRAY['combo'],
		        '[]'::jsonb, TRUE, 'active', TRUE)`,
		f.ProductCombo, f.CategoryCombos)

	exec(`INSERT INTO products
		(id, category_id, name, slug, short_description, brand, tags, specs, is_bundle, status, featured)
		VALUES ($1, $2, 'Almohada Nube', 'almohada-nube',
		        'Almohada suave.', 'Nube', ARRAY['almohada'],
		        '[]'::jsonb, FALSE, 'active', FALSE)`,
		f.ProductPillow, f.CategoryPillows)

	exec(`INSERT INTO product_variants
		(id, product_id, sku, name, size_label, configuration, width_cm, length_cm, height_cm,
		 price_cop, compare_at_price_cop, stock_quantity, track_stock, shipping_class,
		 requires_assembly, package_count, specs, sort_order)
		VALUES ($1,$2,'COL-ORT-140','Doble 140 × 190 cm','Doble','Entera',140,190,28,
		        1450000,1650000,3,TRUE,'standard',FALSE,1,'[]'::jsonb,10)`,
		f.VariantMattress140, f.ProductMattress)

	exec(`INSERT INTO product_variants
		(id, product_id, sku, name, size_label, width_cm, length_cm, height_cm,
		 price_cop, stock_quantity, track_stock, shipping_class, package_count, specs, sort_order)
		VALUES ($1,$2,'COL-ORT-160','Queen 160 × 190 cm','Queen',160,190,28,
		        1750000,0,TRUE,'standard',1,'[]'::jsonb,20)`,
		f.VariantMattress160, f.ProductMattress)

	exec(`INSERT INTO product_variants
		(id, product_id, sku, name, size_label, width_cm, length_cm, height_cm,
		 price_cop, stock_quantity, track_stock, shipping_class, package_count, specs, sort_order)
		VALUES ($1,$2,'COL-ESP-140','Doble 140 × 190 cm','Doble',140,190,24,
		        990000,0,FALSE,'standard',1,'[]'::jsonb,10)`,
		f.VariantMadeToOrder, f.ProductMadeToOrder)

	exec(`INSERT INTO product_variants
		(id, product_id, sku, name, size_label, width_cm, length_cm, height_cm,
		 price_cop, stock_quantity, track_stock, shipping_class, requires_assembly,
		 package_count, specs, sort_order)
		VALUES ($1,$2,'BASE-140','Doble 140 × 190 cm','Doble',140,190,30,
		        650000,5,TRUE,'split',TRUE,2,'[]'::jsonb,10)`,
		f.VariantBase140, f.ProductBase)

	exec(`INSERT INTO product_variants
		(id, product_id, sku, name, size_label, width_cm, length_cm, height_cm,
		 price_cop, stock_quantity, track_stock, shipping_class, requires_assembly,
		 package_count, specs, sort_order)
		VALUES ($1,$2,'COMBO-140','Combo Doble 140 × 190 cm','Doble',140,190,30,
		        1900000,0,TRUE,'split',TRUE,3,'[]'::jsonb,10)`,
		f.VariantCombo140, f.ProductCombo)

	exec(`INSERT INTO product_variants
		(id, product_id, sku, name, size_label, price_cop, stock_quantity, track_stock,
		 shipping_class, package_count, specs, sort_order)
		VALUES ($1,$2,'ALM-UNI','Almohada Nube','Única',50000,20,TRUE,'boxed',1,'[]'::jsonb,10)`,
		f.VariantPillow, f.ProductPillow)

	exec(`INSERT INTO product_images
		(id, product_id, variant_id, source_type, source_url, drive_file_id, alt, sort_order)
		VALUES ($1,$2,NULL,'drive','https://drive.google.com/file/d/abc123/view','abc123',
		        'Colchón Ortopédico Comfort',0)`,
		f.ImageMattress, f.ProductMattress)

	exec(`INSERT INTO bundle_components (bundle_variant_id, component_variant_id, quantity) VALUES
		($1,$2,1), ($1,$3,1), ($1,$4,2)`,
		f.VariantCombo140, f.VariantMattress140, f.VariantBase140, f.VariantPillow)

	return f
}
