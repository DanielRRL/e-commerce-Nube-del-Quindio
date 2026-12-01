package catalog

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"strings"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Postgres struct {
	pool *pgxpool.Pool
}

func NewPostgres(pool *pgxpool.Pool) *Postgres {
	return &Postgres{pool: pool}
}

func (p *Postgres) ListCategories(ctx context.Context) ([]Category, error) {
	rows, err := p.pool.Query(ctx, `
		SELECT c.id, c.parent_id, c.name, c.slug, COALESCE(c.description, ''),
		       c.sort_order,
		       COUNT(p.id) FILTER (WHERE p.status = 'active') AS product_count
		FROM categories c
		LEFT JOIN products p ON p.category_id = c.id
		WHERE c.active = TRUE
		GROUP BY c.id
		ORDER BY c.sort_order, c.name
	`)
	if err != nil {
		return nil, fmt.Errorf("list categories: %w", err)
	}
	defer rows.Close()

	categories := make([]Category, 0)
	for rows.Next() {
		var category Category
		if err := rows.Scan(
			&category.ID, &category.ParentID, &category.Name, &category.Slug,
			&category.Description, &category.SortOrder, &category.ProductCount,
		); err != nil {
			return nil, fmt.Errorf("scan category: %w", err)
		}
		categories = append(categories, category)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate categories: %w", err)
	}
	return categories, nil
}

func (p *Postgres) ListProducts(ctx context.Context, filter ListFilter) (ProductPage, error) {
	filter = filter.normalized()
	where := []string{"p.status = 'active'", "c.active = TRUE"}
	args := make([]any, 0, 12)
	addArg := func(value any) string {
		args = append(args, value)
		return fmt.Sprintf("$%d", len(args))
	}

	if query := strings.TrimSpace(filter.Query); query != "" {
		placeholder := addArg("%" + query + "%")
		where = append(where, fmt.Sprintf(`(
			unaccent(p.name) ILIKE unaccent(%s)
			OR unaccent(COALESCE(p.brand, '')) ILIKE unaccent(%s)
			OR EXISTS (
				SELECT 1 FROM unnest(p.tags) tag
				WHERE unaccent(tag) ILIKE unaccent(%s)
			)
		)`, placeholder, placeholder, placeholder))
	}
	if category := strings.TrimSpace(filter.Category); category != "" {
		where = append(where, fmt.Sprintf("c.slug = %s", addArg(category)))
	}
	if tag := strings.TrimSpace(filter.Tag); tag != "" {
		where = append(where, fmt.Sprintf("%s = ANY(p.tags)", addArg(tag)))
	}
	if size := strings.TrimSpace(filter.Size); size != "" {
		placeholder := addArg("%" + size + "%")
		where = append(where, fmt.Sprintf(`
			EXISTS (
				SELECT 1 FROM product_variants sv
				WHERE sv.product_id = p.id
				  AND sv.active = TRUE
				  AND unaccent(COALESCE(sv.size_label, '')) ILIKE unaccent(%s)
			)
		`, placeholder))
	}
	if filter.FirmnessMin != nil {
		where = append(where, fmt.Sprintf("p.firmness >= %s", addArg(*filter.FirmnessMin)))
	}
	if filter.FirmnessMax != nil {
		where = append(where, fmt.Sprintf("p.firmness <= %s", addArg(*filter.FirmnessMax)))
	}
	if coreType := strings.TrimSpace(filter.CoreType); coreType != "" {
		where = append(where, fmt.Sprintf("p.core_type = %s", addArg(coreType)))
	}
	if filter.PriceMin != nil {
		where = append(where, fmt.Sprintf(`
			EXISTS (
				SELECT 1 FROM product_variants pv
				WHERE pv.product_id = p.id AND pv.active = TRUE AND pv.price_cop >= %s
			)
		`, addArg(*filter.PriceMin)))
	}
	if filter.PriceMax != nil {
		where = append(where, fmt.Sprintf(`
			EXISTS (
				SELECT 1 FROM product_variants pv
				WHERE pv.product_id = p.id AND pv.active = TRUE AND pv.price_cop <= %s
			)
		`, addArg(*filter.PriceMax)))
	}
	if filter.Featured != nil {
		where = append(where, fmt.Sprintf("p.featured = %s", addArg(*filter.Featured)))
	}
	if filter.IsBundle != nil {
		where = append(where, fmt.Sprintf("p.is_bundle = %s", addArg(*filter.IsBundle)))
	}

	orderBy := "p.featured DESC, p.created_at DESC"
	switch filter.Sort {
	case "price_asc":
		orderBy = "prices.min_price ASC NULLS LAST, p.created_at DESC"
	case "price_desc":
		orderBy = "prices.max_price DESC NULLS LAST, p.created_at DESC"
	case "newest":
		orderBy = "p.created_at DESC"
	case "featured":
	default:
		return ProductPage{}, fmt.Errorf("invalid sort %q", filter.Sort)
	}

	offset := (filter.Page - 1) * filter.Limit
	limitPlaceholder := addArg(filter.Limit)
	offsetPlaceholder := addArg(offset)

	cards, total, err := p.queryCards(ctx, strings.Join(where, " AND "), args, orderBy, limitPlaceholder, offsetPlaceholder)
	if err != nil {
		return ProductPage{}, err
	}
	page := ProductPage{
		Items: cards,
		Page:  filter.Page,
		Limit: filter.Limit,
		Total: total,
	}
	page.TotalPages = page.TotalPagesCount()
	return page, nil
}

func (p *Postgres) GetProduct(ctx context.Context, slug string) (Product, error) {
	var product Product
	var specs []byte
	var tags []string
	var categoryName, categorySlug string

	err := p.pool.QueryRow(ctx, `
		SELECT p.id, p.category_id, p.name, p.slug,
		       COALESCE(p.short_description, ''), COALESCE(p.description, ''),
		       COALESCE(p.brand, ''), p.firmness, COALESCE(p.core_type, ''),
		       p.tags, p.specs, p.is_bundle, p.status, p.featured,
		       COALESCE(p.meta_title, ''), COALESCE(p.meta_description, ''),
		       c.name, c.slug
		FROM products p
		JOIN categories c ON c.id = p.category_id
		WHERE p.slug = $1 AND p.status = 'active' AND c.active = TRUE
	`, slug).Scan(
		&product.ID, &product.CategoryID, &product.Name, &product.Slug,
		&product.ShortDescription, &product.Description, &product.Brand,
		&product.Firmness, &product.CoreType, &tags, &specs, &product.IsBundle,
		&product.Status, &product.Featured, &product.MetaTitle, &product.MetaDescription,
		&categoryName, &categorySlug,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return Product{}, ErrNotFound
	}
	if err != nil {
		return Product{}, fmt.Errorf("get product: %w", err)
	}

	product.Category = CategoryRef{Name: categoryName, Slug: categorySlug}
	product.Tags = tags
	if err := json.Unmarshal(specs, &product.Specs); err != nil {
		return Product{}, fmt.Errorf("decode product specs: %w", err)
	}

	variants, err := p.loadVariants(ctx, []string{product.ID})
	if err != nil {
		return Product{}, err
	}
	product.Variants = variants[product.ID]

	images, err := p.loadImages(ctx, []string{product.ID})
	if err != nil {
		return Product{}, err
	}
	product.Images = images[product.ID]

	if product.IsBundle {
		bundleVariantIDs := make([]string, 0, len(product.Variants))
		for _, variant := range product.Variants {
			bundleVariantIDs = append(bundleVariantIDs, variant.ID)
		}
		components, err := p.loadBundleComponents(ctx, bundleVariantIDs)
		if err != nil {
			return Product{}, err
		}
		for _, component := range components {
			product.BundleComponents = append(product.BundleComponents, component)
		}
		applyAvailability(&product, components)
	} else {
		applyAvailability(&product, nil)
	}

	related, err := p.ListRelated(ctx, product.ID, product.CategoryID, 4)
	if err != nil {
		return Product{}, err
	}
	product.Related = related
	return product, nil
}

func (p *Postgres) ListRelated(ctx context.Context, productID, categoryID string, limit int) ([]ProductCard, error) {
	if limit <= 0 || limit > 12 {
		limit = 4
	}
	where := "p.status = 'active' AND c.active = TRUE AND p.category_id = $1 AND p.id <> $2"
	args := []any{categoryID, productID}
	limitPlaceholder := fmt.Sprintf("$%d", len(args)+1)
	args = append(args, limit)
	offsetPlaceholder := fmt.Sprintf("$%d", len(args)+1)
	args = append(args, 0)

	cards, _, err := p.queryCards(ctx, where, args, "p.featured DESC, p.created_at DESC", limitPlaceholder, offsetPlaceholder)
	if err != nil {
		return nil, err
	}
	return cards, nil
}

func (p *Postgres) queryCards(
	ctx context.Context,
	where string,
	args []any,
	orderBy string,
	limitPlaceholder string,
	offsetPlaceholder string,
) ([]ProductCard, int64, error) {
	query := fmt.Sprintf(`
		SELECT p.id, p.name, p.slug, COALESCE(p.short_description, ''),
		       COALESCE(p.brand, ''), p.is_bundle, p.featured, p.tags,
		       c.name, c.slug,
		       prices.min_price, prices.max_price, prices.min_compare,
		       COUNT(*) OVER() AS total
		FROM products p
		JOIN categories c ON c.id = p.category_id
		LEFT JOIN LATERAL (
			SELECT MIN(v.price_cop) AS min_price,
			       MAX(v.price_cop) AS max_price,
			       MIN(v.compare_at_price_cop) FILTER (WHERE v.compare_at_price_cop IS NOT NULL) AS min_compare
			FROM product_variants v
			WHERE v.product_id = p.id AND v.active = TRUE
		) prices ON TRUE
		WHERE %s
		ORDER BY %s
		LIMIT %s OFFSET %s
	`, where, orderBy, limitPlaceholder, offsetPlaceholder)

	rows, err := p.pool.Query(ctx, query, args...)
	if err != nil {
		return nil, 0, fmt.Errorf("list products: %w", err)
	}
	defer rows.Close()

	cards := make([]ProductCard, 0)
	var total int64
	for rows.Next() {
		var card ProductCard
		var categoryName, categorySlug string
		var tags []string
		var minPrice, maxPrice, minCompare *int64
		if err := rows.Scan(
			&card.ID, &card.Name, &card.Slug, &card.ShortDescription,
			&card.Brand, &card.IsBundle, &card.Featured, &tags,
			&categoryName, &categorySlug,
			&minPrice, &maxPrice, &minCompare, &total,
		); err != nil {
			return nil, 0, fmt.Errorf("scan product card: %w", err)
		}
		card.Tags = tags
		card.Category = CategoryRef{Name: categoryName, Slug: categorySlug}
		card.PriceFromCOP = minPrice
		card.PriceToCOP = maxPrice
		card.CompareAtFromCOP = minCompare
		cards = append(cards, card)
	}
	if err := rows.Err(); err != nil {
		return nil, 0, fmt.Errorf("iterate product cards: %w", err)
	}
	if err := p.decorateCards(ctx, cards); err != nil {
		return nil, 0, err
	}
	return cards, total, nil
}

func (p *Postgres) decorateCards(ctx context.Context, cards []ProductCard) error {
	if len(cards) == 0 {
		return nil
	}
	productIDs := make([]string, 0, len(cards))
	for _, card := range cards {
		productIDs = append(productIDs, card.ID)
	}
	variantsByProduct, err := p.loadVariants(ctx, productIDs)
	if err != nil {
		return err
	}
	imagesByProduct, err := p.loadImages(ctx, productIDs)
	if err != nil {
		return err
	}

	bundleVariantIDs := make([]string, 0)
	for _, card := range cards {
		if !card.IsBundle {
			continue
		}
		for _, variant := range variantsByProduct[card.ID] {
			bundleVariantIDs = append(bundleVariantIDs, variant.ID)
		}
	}
	components, err := p.loadBundleComponents(ctx, bundleVariantIDs)
	if err != nil {
		return err
	}

	for i := range cards {
		card := &cards[i]
		card.Image = firstImage(imagesByProduct[card.ID])
		product := Product{
			IsBundle: card.IsBundle,
			Variants: variantsByProduct[card.ID],
		}
		applyAvailability(&product, components)
		card.Available = productAvailability(product)
		card.AvailabilityLabel = productAvailabilityLabel(product)
	}
	return nil
}

func (p *Postgres) loadVariants(ctx context.Context, productIDs []string) (map[string][]Variant, error) {
	result := make(map[string][]Variant, len(productIDs))
	if len(productIDs) == 0 {
		return result, nil
	}
	rows, err := p.pool.Query(ctx, `
		SELECT id, product_id, sku, name,
		       COALESCE(size_label, ''), COALESCE(configuration, ''),
		       COALESCE(color, ''), COALESCE(finish, ''),
		       width_cm, length_cm, height_cm,
		       price_cop, compare_at_price_cop, stock_quantity,
		       track_stock, shipping_class, requires_assembly,
		       package_count, specs, sort_order
		FROM product_variants
		WHERE product_id = ANY($1) AND active = TRUE
		ORDER BY sort_order, price_cop
	`, productIDs)
	if err != nil {
		return nil, fmt.Errorf("load variants: %w", err)
	}
	defer rows.Close()

	for rows.Next() {
		var variant Variant
		var specs []byte
		if err := rows.Scan(
			&variant.ID, &variant.ProductID, &variant.SKU, &variant.Name,
			&variant.SizeLabel, &variant.Configuration, &variant.Color, &variant.Finish,
			&variant.WidthCM, &variant.LengthCM, &variant.HeightCM,
			&variant.PriceCOP, &variant.CompareAtPriceCOP, &variant.StockQuantity,
			&variant.TrackStock, &variant.ShippingClass, &variant.RequiresAssembly,
			&variant.PackageCount, &specs, &variant.SortOrder,
		); err != nil {
			return nil, fmt.Errorf("scan variant: %w", err)
		}
		if err := json.Unmarshal(specs, &variant.Specs); err != nil {
			return nil, fmt.Errorf("decode variant specs: %w", err)
		}
		variant.Active = true
		result[variant.ProductID] = append(result[variant.ProductID], variant)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate variants: %w", err)
	}
	return result, nil
}

func (p *Postgres) loadImages(ctx context.Context, productIDs []string) (map[string][]Image, error) {
	result := make(map[string][]Image, len(productIDs))
	if len(productIDs) == 0 {
		return result, nil
	}
	rows, err := p.pool.Query(ctx, `
		SELECT id, product_id, variant_id, source_type, source_url, drive_file_id,
		       alt, sort_order
		FROM product_images
		WHERE product_id = ANY($1)
		ORDER BY product_id, (variant_id IS NOT NULL), sort_order, created_at
	`, productIDs)
	if err != nil {
		return nil, fmt.Errorf("load images: %w", err)
	}
	defer rows.Close()

	for rows.Next() {
		var image Image
		var driveFileID *string
		if err := rows.Scan(
			&image.ID, &image.ProductID, &image.VariantID, &image.SourceType,
			&image.SourceURL, &driveFileID, &image.Alt, &image.SortOrder,
		); err != nil {
			return nil, fmt.Errorf("scan image: %w", err)
		}
		if driveFileID != nil {
			image.DriveFileID = *driveFileID
		}
		image.buildURLs()
		result[image.ProductID] = append(result[image.ProductID], image)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate images: %w", err)
	}
	return result, nil
}

func (p *Postgres) loadBundleComponents(ctx context.Context, bundleVariantIDs []string) ([]BundleComponent, error) {
	if len(bundleVariantIDs) == 0 {
		return nil, nil
	}
	rows, err := p.pool.Query(ctx, `
		SELECT bc.bundle_variant_id, bc.component_variant_id,
		       cv.name, cv.sku, bc.quantity, cv.price_cop,
		       cv.stock_quantity, cv.track_stock, cv.active
		FROM bundle_components bc
		JOIN product_variants cv ON cv.id = bc.component_variant_id
		WHERE bc.bundle_variant_id = ANY($1)
		ORDER BY bc.bundle_variant_id, cv.name
	`, bundleVariantIDs)
	if err != nil {
		return nil, fmt.Errorf("load bundle components: %w", err)
	}
	defer rows.Close()

	components := make([]BundleComponent, 0)
	for rows.Next() {
		var component BundleComponent
		if err := rows.Scan(
			&component.BundleVariantID, &component.ComponentVariantID,
			&component.ComponentName, &component.ComponentSKU, &component.Quantity,
			&component.UnitPriceCOP, &component.ComponentStock,
			&component.ComponentTrackStock, &component.ComponentActive,
		); err != nil {
			return nil, fmt.Errorf("scan bundle component: %w", err)
		}
		components = append(components, component)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate bundle components: %w", err)
	}
	return components, nil
}

func firstImage(images []Image) *Image {
	if len(images) == 0 {
		return nil
	}
	return &images[0]
}

func productAvailability(product Product) bool {
	for _, variant := range product.Variants {
		if variant.Available {
			return true
		}
	}
	return false
}

func productAvailabilityLabel(product Product) string {
	if len(product.Variants) == 0 {
		return "Agotado"
	}
	hasStock := false
	hasMadeToOrder := false
	for _, variant := range product.Variants {
		if variant.AvailabilityLabel == "Bajo pedido" {
			hasMadeToOrder = true
			continue
		}
		if variant.Available {
			hasStock = true
		}
	}
	switch {
	case hasStock:
		return "Disponible"
	case hasMadeToOrder:
		return "Bajo pedido"
	default:
		return "Agotado"
	}
}

func applyAvailability(product *Product, components []BundleComponent) {
	componentsByBundle := make(map[string][]BundleComponent)
	for _, component := range components {
		componentsByBundle[component.BundleVariantID] = append(componentsByBundle[component.BundleVariantID], component)
	}

	var maxSavings *int64
	for i := range product.Variants {
		variant := &product.Variants[i]
		if !variant.Active {
			continue
		}
		if product.IsBundle {
			variant.Available, variant.AvailabilityLabel, variant.SavingsCOP = bundleVariantAvailability(*variant, componentsByBundle[variant.ID])
		} else {
			variant.Available, variant.AvailabilityLabel = simpleVariantAvailability(*variant)
		}
		if variant.SavingsCOP != nil && (maxSavings == nil || *variant.SavingsCOP > *maxSavings) {
			maxSavings = variant.SavingsCOP
		}
	}
	product.SavingsCOP = maxSavings
}

func simpleVariantAvailability(variant Variant) (bool, string) {
	if !variant.TrackStock {
		return true, "Bajo pedido"
	}
	switch {
	case variant.StockQuantity <= 0:
		return false, "Agotado"
	case variant.StockQuantity <= 3:
		return true, fmt.Sprintf("Últimas %d unidades", variant.StockQuantity)
	default:
		return true, "Disponible"
	}
}

func bundleVariantAvailability(variant Variant, components []BundleComponent) (bool, string, *int64) {
	if len(components) == 0 {
		return false, "Agotado", nil
	}
	minAvailable := -1
	allUntracked := true
	for _, component := range components {
		if !component.ComponentActive {
			return false, "Agotado", nil
		}
		if !component.ComponentTrackStock {
			continue
		}
		allUntracked = false
		available := component.ComponentStock / component.Quantity
		if minAvailable == -1 || available < minAvailable {
			minAvailable = available
		}
	}
	if allUntracked {
		return true, "Bajo pedido", bundleSavings(variant, components)
	}
	switch {
	case minAvailable <= 0:
		return false, "Agotado", bundleSavings(variant, components)
	case minAvailable <= 3:
		return true, fmt.Sprintf("Últimas %d unidades", minAvailable), bundleSavings(variant, components)
	default:
		return true, "Disponible", bundleSavings(variant, components)
	}
}

func bundleSavings(variant Variant, components []BundleComponent) *int64 {
	var componentTotal int64
	for _, component := range components {
		componentTotal += component.UnitPriceCOP * int64(component.Quantity)
	}
	savings := componentTotal - variant.PriceCOP
	if savings <= 0 {
		return nil
	}
	return &savings
}
