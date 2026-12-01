package catalog

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net/url"
	"strings"

	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/internal/platform"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
)

type AdminService struct {
	pool  *pgxpool.Pool
	media *platform.MediaService
}

func NewAdminService(pool *pgxpool.Pool, media *platform.MediaService) *AdminService {
	return &AdminService{pool: pool, media: media}
}

func (s *AdminService) ListCategories(ctx context.Context) ([]Category, error) {
	rows, err := s.pool.Query(ctx, `
		SELECT c.id, c.parent_id, c.name, c.slug, COALESCE(c.description, ''),
		       c.sort_order, c.active,
		       COUNT(p.id) AS product_count
		FROM categories c
		LEFT JOIN products p ON p.category_id = c.id
		GROUP BY c.id
		ORDER BY c.sort_order, c.name
	`)
	if err != nil {
		return nil, fmt.Errorf("admin list categories: %w", err)
	}
	defer rows.Close()
	categories := make([]Category, 0)
	for rows.Next() {
		var category Category
		var active bool
		if err := rows.Scan(&category.ID, &category.ParentID, &category.Name, &category.Slug,
			&category.Description, &category.SortOrder, &active, &category.ProductCount); err != nil {
			return nil, fmt.Errorf("scan admin category: %w", err)
		}
		categories = append(categories, category)
	}
	return categories, rows.Err()
}

func (s *AdminService) CreateCategory(ctx context.Context, input CategoryInput) (Category, error) {
	if err := validateCategoryInput(&input); err != nil {
		return Category{}, err
	}
	var category Category
	err := s.pool.QueryRow(ctx, `
		INSERT INTO categories (parent_id, name, slug, description, sort_order, active)
		VALUES ($1, $2, $3, $4, $5, $6)
		RETURNING id, parent_id, name, slug, COALESCE(description, ''), sort_order
	`, input.ParentID, input.Name, input.Slug, input.Description, input.SortOrder, input.Active).Scan(
		&category.ID, &category.ParentID, &category.Name, &category.Slug,
		&category.Description, &category.SortOrder,
	)
	if isUniqueViolation(err) {
		return Category{}, ErrConflict
	}
	if err != nil {
		return Category{}, fmt.Errorf("create category: %w", err)
	}
	return category, nil
}

func (s *AdminService) UpdateCategory(ctx context.Context, id string, input CategoryInput) (Category, error) {
	if err := validateCategoryInput(&input); err != nil {
		return Category{}, err
	}
	var category Category
	err := s.pool.QueryRow(ctx, `
		UPDATE categories
		SET parent_id = $1, name = $2, slug = $3, description = $4,
		    sort_order = $5, active = $6, updated_at = NOW()
		WHERE id = $7
		RETURNING id, parent_id, name, slug, COALESCE(description, ''), sort_order
	`, input.ParentID, input.Name, input.Slug, input.Description, input.SortOrder, input.Active, id).Scan(
		&category.ID, &category.ParentID, &category.Name, &category.Slug,
		&category.Description, &category.SortOrder,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return Category{}, ErrNotFound
	}
	if isUniqueViolation(err) {
		return Category{}, ErrConflict
	}
	if err != nil {
		return Category{}, fmt.Errorf("update category: %w", err)
	}
	return category, nil
}

func (s *AdminService) ArchiveCategory(ctx context.Context, id string) error {
	var activeProducts int
	if err := s.pool.QueryRow(ctx, `
		SELECT COUNT(*) FROM products WHERE category_id = $1 AND status = 'active'
	`, id).Scan(&activeProducts); err != nil {
		return fmt.Errorf("count category products: %w", err)
	}
	if activeProducts > 0 {
		return ErrCategoryHasProducts
	}
	tag, err := s.pool.Exec(ctx, `UPDATE categories SET active = FALSE, updated_at = NOW() WHERE id = $1`, id)
	if err != nil {
		return fmt.Errorf("archive category: %w", err)
	}
	if tag.RowsAffected() == 0 {
		return ErrNotFound
	}
	return nil
}

func (s *AdminService) ListProducts(ctx context.Context, filter AdminProductFilter) (AdminProductPage, error) {
	filter = filter.normalized()
	where := []string{"1 = 1"}
	args := make([]any, 0, 8)
	addArg := func(value any) string {
		args = append(args, value)
		return fmt.Sprintf("$%d", len(args))
	}
	if query := strings.TrimSpace(filter.Query); query != "" {
		placeholder := addArg("%" + query + "%")
		where = append(where, fmt.Sprintf("(unaccent(p.name) ILIKE unaccent(%s) OR unaccent(p.slug) ILIKE unaccent(%s))", placeholder, placeholder))
	}
	if status := strings.TrimSpace(filter.Status); status != "" {
		where = append(where, fmt.Sprintf("p.status = %s", addArg(status)))
	}
	if category := strings.TrimSpace(filter.Category); category != "" {
		where = append(where, fmt.Sprintf("c.slug = %s", addArg(category)))
	}
	offset := (filter.Page - 1) * filter.Limit
	limitPlaceholder := addArg(filter.Limit)
	offsetPlaceholder := addArg(offset)

	query := fmt.Sprintf(`
		SELECT p.id, p.name, p.slug, p.status, p.featured, p.is_bundle,
		       c.name, c.slug,
		       COUNT(v.id) FILTER (WHERE v.active = TRUE) AS variant_count,
		       COALESCE(SUM(v.stock_quantity) FILTER (WHERE v.active = TRUE), 0) AS total_stock,
		       MIN(v.price_cop) FILTER (WHERE v.active = TRUE) AS price_from,
		       MAX(v.price_cop) FILTER (WHERE v.active = TRUE) AS price_to,
		       COUNT(*) OVER() AS total
		FROM products p
		JOIN categories c ON c.id = p.category_id
		LEFT JOIN product_variants v ON v.product_id = p.id
		WHERE %s
		GROUP BY p.id, c.name, c.slug
		ORDER BY p.created_at DESC
		LIMIT %s OFFSET %s
	`, strings.Join(where, " AND "), limitPlaceholder, offsetPlaceholder)

	rows, err := s.pool.Query(ctx, query, args...)
	if err != nil {
		return AdminProductPage{}, fmt.Errorf("admin list products: %w", err)
	}
	defer rows.Close()
	items := make([]AdminProduct, 0)
	var total int64
	for rows.Next() {
		var item AdminProduct
		var totalStock int64
		if err := rows.Scan(&item.ID, &item.Name, &item.Slug, &item.Status, &item.Featured,
			&item.IsBundle, &item.Category.Name, &item.Category.Slug,
			&item.VariantCount, &totalStock, &item.PriceFromCOP, &item.PriceToCOP, &total); err != nil {
			return AdminProductPage{}, fmt.Errorf("scan admin product: %w", err)
		}
		item.TotalStock = int(totalStock)
		items = append(items, item)
	}
	if err := rows.Err(); err != nil {
		return AdminProductPage{}, fmt.Errorf("iterate admin products: %w", err)
	}
	page := AdminProductPage{Items: items, Page: filter.Page, Limit: filter.Limit, Total: total}
	if page.Limit > 0 {
		page.TotalPages = int((page.Total + int64(page.Limit) - 1) / int64(page.Limit))
	}
	return page, nil
}

func (s *AdminService) GetProduct(ctx context.Context, id string) (Product, error) {
	var product Product
	var specs []byte
	var tags []string
	err := s.pool.QueryRow(ctx, `
		SELECT p.id, p.category_id, p.name, p.slug,
		       COALESCE(p.short_description, ''), COALESCE(p.description, ''),
		       COALESCE(p.brand, ''), p.firmness, COALESCE(p.core_type, ''),
		       p.tags, p.specs, p.is_bundle, p.status, p.featured,
		       COALESCE(p.meta_title, ''), COALESCE(p.meta_description, ''),
		       c.name, c.slug
		FROM products p
		JOIN categories c ON c.id = p.category_id
		WHERE p.id = $1
	`, id).Scan(
		&product.ID, &product.CategoryID, &product.Name, &product.Slug,
		&product.ShortDescription, &product.Description, &product.Brand,
		&product.Firmness, &product.CoreType, &tags, &specs, &product.IsBundle,
		&product.Status, &product.Featured, &product.MetaTitle, &product.MetaDescription,
		&product.Category.Name, &product.Category.Slug,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return Product{}, ErrNotFound
	}
	if err != nil {
		return Product{}, fmt.Errorf("admin get product: %w", err)
	}
	product.Tags = tags
	if err := json.Unmarshal(specs, &product.Specs); err != nil {
		return Product{}, fmt.Errorf("decode admin product specs: %w", err)
	}
	variants, err := s.loadVariants(ctx, product.ID)
	if err != nil {
		return Product{}, err
	}
	product.Variants = variants
	images, err := s.loadImages(ctx, product.ID)
	if err != nil {
		return Product{}, err
	}
	product.Images = images
	if product.IsBundle {
		ids := make([]string, 0, len(variants))
		for _, variant := range variants {
			ids = append(ids, variant.ID)
		}
		components, err := s.loadBundleComponents(ctx, ids)
		if err != nil {
			return Product{}, err
		}
		product.BundleComponents = components
		applyAvailability(&product, components)
	} else {
		applyAvailability(&product, nil)
	}
	return product, nil
}

func (s *AdminService) CreateProduct(ctx context.Context, input ProductInput) (Product, error) {
	if err := validateProductInput(&input); err != nil {
		return Product{}, err
	}
	if err := s.ensureCategory(ctx, input.CategoryID); err != nil {
		return Product{}, err
	}
	specs, _ := json.Marshal(input.Specs)
	var id string
	err := s.pool.QueryRow(ctx, `
		INSERT INTO products (category_id, name, slug, short_description, description,
		                      brand, firmness, core_type, tags, specs, is_bundle, status,
		                      featured, meta_title, meta_description)
		VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11,$12,$13,$14,$15)
		RETURNING id
	`, input.CategoryID, input.Name, input.Slug, input.ShortDescription, input.Description,
		input.Brand, input.Firmness, input.CoreType, input.Tags, string(specs), input.IsBundle,
		input.Status, input.Featured, input.MetaTitle, input.MetaDescription).Scan(&id)
	if isUniqueViolation(err) {
		return Product{}, ErrConflict
	}
	if err != nil {
		return Product{}, fmt.Errorf("create product: %w", err)
	}
	return s.GetProduct(ctx, id)
}

func (s *AdminService) UpdateProduct(ctx context.Context, id string, input ProductInput) (Product, error) {
	if err := validateProductInput(&input); err != nil {
		return Product{}, err
	}
	if err := s.ensureCategory(ctx, input.CategoryID); err != nil {
		return Product{}, err
	}
	specs, _ := json.Marshal(input.Specs)
	tag, err := s.pool.Exec(ctx, `
		UPDATE products
		SET category_id = $1, name = $2, slug = $3, short_description = $4,
		    description = $5, brand = $6, firmness = $7, core_type = $8,
		    tags = $9, specs = $10::jsonb, is_bundle = $11, status = $12,
		    featured = $13, meta_title = $14, meta_description = $15,
		    updated_at = NOW()
		WHERE id = $16
	`, input.CategoryID, input.Name, input.Slug, input.ShortDescription, input.Description,
		input.Brand, input.Firmness, input.CoreType, input.Tags, string(specs), input.IsBundle,
		input.Status, input.Featured, input.MetaTitle, input.MetaDescription, id)
	if isUniqueViolation(err) {
		return Product{}, ErrConflict
	}
	if err != nil {
		return Product{}, fmt.Errorf("update product: %w", err)
	}
	if tag.RowsAffected() == 0 {
		return Product{}, ErrNotFound
	}
	return s.GetProduct(ctx, id)
}

func (s *AdminService) ArchiveProduct(ctx context.Context, id string) error {
	tag, err := s.pool.Exec(ctx, `UPDATE products SET status = 'archived', updated_at = NOW() WHERE id = $1`, id)
	if err != nil {
		return fmt.Errorf("archive product: %w", err)
	}
	if tag.RowsAffected() == 0 {
		return ErrNotFound
	}
	return nil
}

func (s *AdminService) CreateVariant(ctx context.Context, productID string, input VariantInput, adminID string) (Variant, error) {
	if err := validateVariantInput(&input); err != nil {
		return Variant{}, err
	}
	var exists int
	if err := s.pool.QueryRow(ctx, `SELECT COUNT(*) FROM products WHERE id = $1`, productID).Scan(&exists); err != nil {
		return Variant{}, fmt.Errorf("check product: %w", err)
	}
	if exists == 0 {
		return Variant{}, ErrNotFound
	}
	specs, _ := json.Marshal(input.Specs)
	var id string
	err := s.pool.QueryRow(ctx, `
		INSERT INTO product_variants
			(product_id, sku, name, size_label, configuration, color, finish,
			 width_cm, length_cm, height_cm, price_cop, compare_at_price_cop,
			 stock_quantity, low_stock_threshold, track_stock, shipping_class,
			 requires_assembly, package_count, weight_kg, specs, active, sort_order)
		VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20::jsonb,$21,$22)
		RETURNING id
	`, productID, input.SKU, input.Name, input.SizeLabel, input.Configuration, input.Color, input.Finish,
		input.WidthCM, input.LengthCM, input.HeightCM, input.PriceCOP, input.CompareAtPriceCOP,
		input.StockQuantity, input.LowStockThreshold, input.TrackStock, input.ShippingClass,
		input.RequiresAssembly, input.PackageCount, input.WeightKG, string(specs), input.Active, input.SortOrder).Scan(&id)
	if isUniqueViolation(err) {
		return Variant{}, ErrConflict
	}
	if err != nil {
		return Variant{}, fmt.Errorf("create variant: %w", err)
	}
	if input.StockQuantity > 0 {
		var userID any
		if adminID != "" {
			userID = adminID
		}
		if _, err := s.pool.Exec(ctx, `
			INSERT INTO inventory_movements
				(variant_id, delta, stock_after, reason, admin_user_id, note)
			VALUES ($1, $2, $2, 'initial', $3, 'Stock inicial')
		`, id, input.StockQuantity, userID); err != nil {
			return Variant{}, fmt.Errorf("create initial stock movement: %w", err)
		}
	}
	return s.getVariant(ctx, id)
}

func (s *AdminService) UpdateVariant(ctx context.Context, id string, input VariantInput) (Variant, error) {
	if err := validateVariantInput(&input); err != nil {
		return Variant{}, err
	}
	specs, _ := json.Marshal(input.Specs)
	tag, err := s.pool.Exec(ctx, `
		UPDATE product_variants
		SET sku = $1, name = $2, size_label = $3, configuration = $4,
		    color = $5, finish = $6, width_cm = $7, length_cm = $8,
		    height_cm = $9, price_cop = $10, compare_at_price_cop = $11,
		    low_stock_threshold = $12, track_stock = $13, shipping_class = $14,
		    requires_assembly = $15, package_count = $16, weight_kg = $17,
		    specs = $18::jsonb, active = $19, sort_order = $20, updated_at = NOW()
		WHERE id = $21
	`, input.SKU, input.Name, input.SizeLabel, input.Configuration, input.Color, input.Finish,
		input.WidthCM, input.LengthCM, input.HeightCM, input.PriceCOP, input.CompareAtPriceCOP,
		input.LowStockThreshold, input.TrackStock, input.ShippingClass, input.RequiresAssembly,
		input.PackageCount, input.WeightKG, string(specs), input.Active, input.SortOrder, id)
	if isUniqueViolation(err) {
		return Variant{}, ErrConflict
	}
	if err != nil {
		return Variant{}, fmt.Errorf("update variant: %w", err)
	}
	if tag.RowsAffected() == 0 {
		return Variant{}, ErrNotFound
	}
	return s.getVariant(ctx, id)
}

func (s *AdminService) ArchiveVariant(ctx context.Context, id string) error {
	tag, err := s.pool.Exec(ctx, `UPDATE product_variants SET active = FALSE, updated_at = NOW() WHERE id = $1`, id)
	if err != nil {
		return fmt.Errorf("archive variant: %w", err)
	}
	if tag.RowsAffected() == 0 {
		return ErrNotFound
	}
	return nil
}

func (s *AdminService) ValidateImageURL(ctx context.Context, raw string) (ImageValidation, error) {
	if s.media == nil {
		return ImageValidation{}, errors.New("media service is not configured")
	}
	fileID, previewURL, contentType, err := s.media.ValidateDriveURL(ctx, raw)
	if err != nil {
		return ImageValidation{}, err
	}
	return ImageValidation{FileID: fileID, PreviewURL: previewURL, ContentType: contentType}, nil
}

func (s *AdminService) CreateImage(ctx context.Context, productID string, input ImageInput) (Image, error) {
	if err := s.ensureProduct(ctx, productID); err != nil {
		return Image{}, err
	}
	if input.VariantID != nil {
		if err := s.ensureVariantBelongs(ctx, productID, *input.VariantID); err != nil {
			return Image{}, err
		}
	}
	if strings.TrimSpace(input.Alt) == "" {
		return Image{}, fmt.Errorf("alt is required")
	}
	sourceType := strings.TrimSpace(input.SourceType)
	if sourceType == "" {
		sourceType = "drive"
	}
	var driveFileID *string
	switch sourceType {
	case "drive":
		if s.media == nil {
			return Image{}, errors.New("media service is not configured")
		}
		fileID, _, _, err := s.media.ValidateDriveURL(ctx, input.SourceURL)
		if err != nil {
			return Image{}, err
		}
		driveFileID = &fileID
	case "external":
		if err := validateExternalURL(input.SourceURL); err != nil {
			return Image{}, err
		}
	default:
		return Image{}, fmt.Errorf("source_type must be drive or external")
	}

	var image Image
	var variantID *string
	err := s.pool.QueryRow(ctx, `
		INSERT INTO product_images
			(product_id, variant_id, source_type, source_url, drive_file_id, alt, sort_order)
		VALUES ($1,$2,$3,$4,$5,$6,$7)
		RETURNING id, product_id, variant_id, source_type, source_url, drive_file_id, alt, sort_order
	`, productID, input.VariantID, sourceType, input.SourceURL, driveFileID, input.Alt, input.SortOrder).Scan(
		&image.ID, &image.ProductID, &variantID, &image.SourceType, &image.SourceURL,
		&driveFileID, &image.Alt, &image.SortOrder,
	)
	if err != nil {
		return Image{}, fmt.Errorf("create image: %w", err)
	}
	image.VariantID = variantID
	if driveFileID != nil {
		image.DriveFileID = *driveFileID
	}
	image.buildURLs()
	return image, nil
}

func (s *AdminService) UpdateImage(ctx context.Context, productID, imageID string, input ImageUpdateInput) (Image, error) {
	var sourceType, sourceURL string
	var driveFileID *string
	err := s.pool.QueryRow(ctx, `
		SELECT source_type, source_url, drive_file_id
		FROM product_images
		WHERE id = $1 AND product_id = $2
	`, imageID, productID).Scan(&sourceType, &sourceURL, &driveFileID)
	if errors.Is(err, pgx.ErrNoRows) {
		return Image{}, ErrNotFound
	}
	if err != nil {
		return Image{}, fmt.Errorf("find image: %w", err)
	}
	if input.VariantID != nil {
		if err := s.ensureVariantBelongs(ctx, productID, *input.VariantID); err != nil {
			return Image{}, err
		}
	}
	if strings.TrimSpace(input.SourceURL) != "" {
		sourceURL = input.SourceURL
	}
	switch sourceType {
	case "drive":
		if s.media == nil {
			return Image{}, errors.New("media service is not configured")
		}
		fileID, _, _, err := s.media.ValidateDriveURL(ctx, sourceURL)
		if err != nil {
			return Image{}, err
		}
		driveFileID = &fileID
	case "external":
		if err := validateExternalURL(sourceURL); err != nil {
			return Image{}, err
		}
		driveFileID = nil
	}
	var image Image
	var variantID *string
	err = s.pool.QueryRow(ctx, `
		UPDATE product_images
		SET source_url = $1, drive_file_id = $2, alt = $3, variant_id = $4, sort_order = $5
		WHERE id = $6 AND product_id = $7
		RETURNING id, product_id, variant_id, source_type, source_url, drive_file_id, alt, sort_order
	`, sourceURL, driveFileID, input.Alt, input.VariantID, input.SortOrder, imageID, productID).Scan(
		&image.ID, &image.ProductID, &variantID, &image.SourceType, &image.SourceURL,
		&driveFileID, &image.Alt, &image.SortOrder,
	)
	if err != nil {
		return Image{}, fmt.Errorf("update image: %w", err)
	}
	image.VariantID = variantID
	if driveFileID != nil {
		image.DriveFileID = *driveFileID
	}
	image.buildURLs()
	return image, nil
}

func (s *AdminService) DeleteImage(ctx context.Context, productID, imageID string) error {
	tag, err := s.pool.Exec(ctx, `DELETE FROM product_images WHERE id = $1 AND product_id = $2`, imageID, productID)
	if err != nil {
		return fmt.Errorf("delete image: %w", err)
	}
	if tag.RowsAffected() == 0 {
		return ErrNotFound
	}
	return nil
}

func (s *AdminService) ReorderImages(ctx context.Context, productID string, imageIDs []string) error {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return fmt.Errorf("begin reorder images: %w", err)
	}
	defer func() { _ = tx.Rollback(ctx) }()
	for index, imageID := range imageIDs {
		tag, err := tx.Exec(ctx, `UPDATE product_images SET sort_order = $1 WHERE id = $2 AND product_id = $3`, index, imageID, productID)
		if err != nil {
			return fmt.Errorf("reorder image: %w", err)
		}
		if tag.RowsAffected() == 0 {
			return ErrNotFound
		}
	}
	if err := tx.Commit(ctx); err != nil {
		return fmt.Errorf("commit reorder images: %w", err)
	}
	return nil
}

func (s *AdminService) RefreshImage(fileID string) error {
	if s.media == nil {
		return errors.New("media service is not configured")
	}
	return s.media.RefreshDrive(fileID)
}

func (s *AdminService) loadVariants(ctx context.Context, productID string) ([]Variant, error) {
	rows, err := s.pool.Query(ctx, `
		SELECT id, product_id, sku, name, COALESCE(size_label, ''),
		       COALESCE(configuration, ''), COALESCE(color, ''), COALESCE(finish, ''),
		       width_cm, length_cm, height_cm, price_cop, compare_at_price_cop,
		       stock_quantity, low_stock_threshold, track_stock, shipping_class,
		       requires_assembly, package_count, specs, active, sort_order
		FROM product_variants
		WHERE product_id = $1
		ORDER BY sort_order, price_cop
	`, productID)
	if err != nil {
		return nil, fmt.Errorf("admin load variants: %w", err)
	}
	defer rows.Close()
	variants := make([]Variant, 0)
	for rows.Next() {
		var variant Variant
		var specs []byte
		if err := rows.Scan(&variant.ID, &variant.ProductID, &variant.SKU, &variant.Name,
			&variant.SizeLabel, &variant.Configuration, &variant.Color, &variant.Finish,
			&variant.WidthCM, &variant.LengthCM, &variant.HeightCM, &variant.PriceCOP,
			&variant.CompareAtPriceCOP, &variant.StockQuantity, &variant.LowStockThreshold,
			&variant.TrackStock, &variant.ShippingClass, &variant.RequiresAssembly,
			&variant.PackageCount, &specs, &variant.Active, &variant.SortOrder); err != nil {
			return nil, fmt.Errorf("admin scan variant: %w", err)
		}
		if err := json.Unmarshal(specs, &variant.Specs); err != nil {
			return nil, fmt.Errorf("decode admin variant specs: %w", err)
		}
		variants = append(variants, variant)
	}
	return variants, rows.Err()
}

func (s *AdminService) loadImages(ctx context.Context, productID string) ([]Image, error) {
	rows, err := s.pool.Query(ctx, `
		SELECT id, product_id, variant_id, source_type, source_url, drive_file_id, alt, sort_order
		FROM product_images
		WHERE product_id = $1
		ORDER BY (variant_id IS NOT NULL), sort_order, created_at
	`, productID)
	if err != nil {
		return nil, fmt.Errorf("admin load images: %w", err)
	}
	defer rows.Close()
	images := make([]Image, 0)
	for rows.Next() {
		var image Image
		var driveFileID *string
		if err := rows.Scan(&image.ID, &image.ProductID, &image.VariantID, &image.SourceType,
			&image.SourceURL, &driveFileID, &image.Alt, &image.SortOrder); err != nil {
			return nil, fmt.Errorf("admin scan image: %w", err)
		}
		if driveFileID != nil {
			image.DriveFileID = *driveFileID
		}
		image.buildURLs()
		images = append(images, image)
	}
	return images, rows.Err()
}

func (s *AdminService) loadBundleComponents(ctx context.Context, bundleVariantIDs []string) ([]BundleComponent, error) {
	if len(bundleVariantIDs) == 0 {
		return nil, nil
	}
	rows, err := s.pool.Query(ctx, `
		SELECT bc.bundle_variant_id, bc.component_variant_id, cv.name, cv.sku,
		       bc.quantity, cv.price_cop, cv.stock_quantity, cv.track_stock, cv.active
		FROM bundle_components bc
		JOIN product_variants cv ON cv.id = bc.component_variant_id
		WHERE bc.bundle_variant_id = ANY($1)
		ORDER BY bc.bundle_variant_id, cv.name
	`, bundleVariantIDs)
	if err != nil {
		return nil, fmt.Errorf("admin load bundle components: %w", err)
	}
	defer rows.Close()
	components := make([]BundleComponent, 0)
	for rows.Next() {
		var component BundleComponent
		if err := rows.Scan(&component.BundleVariantID, &component.ComponentVariantID,
			&component.ComponentName, &component.ComponentSKU, &component.Quantity,
			&component.UnitPriceCOP, &component.ComponentStock,
			&component.ComponentTrackStock, &component.ComponentActive); err != nil {
			return nil, fmt.Errorf("admin scan bundle component: %w", err)
		}
		components = append(components, component)
	}
	return components, rows.Err()
}

func (s *AdminService) getVariant(ctx context.Context, id string) (Variant, error) {
	var variant Variant
	var specs []byte
	err := s.pool.QueryRow(ctx, `
		SELECT id, product_id, sku, name, COALESCE(size_label, ''),
		       COALESCE(configuration, ''), COALESCE(color, ''), COALESCE(finish, ''),
		       width_cm, length_cm, height_cm, price_cop, compare_at_price_cop,
		       stock_quantity, low_stock_threshold, track_stock, shipping_class,
		       requires_assembly, package_count, specs, active, sort_order
		FROM product_variants WHERE id = $1
	`, id).Scan(&variant.ID, &variant.ProductID, &variant.SKU, &variant.Name,
		&variant.SizeLabel, &variant.Configuration, &variant.Color, &variant.Finish,
		&variant.WidthCM, &variant.LengthCM, &variant.HeightCM, &variant.PriceCOP,
		&variant.CompareAtPriceCOP, &variant.StockQuantity, &variant.LowStockThreshold,
		&variant.TrackStock, &variant.ShippingClass, &variant.RequiresAssembly,
		&variant.PackageCount, &specs, &variant.Active, &variant.SortOrder)
	if errors.Is(err, pgx.ErrNoRows) {
		return Variant{}, ErrNotFound
	}
	if err != nil {
		return Variant{}, fmt.Errorf("get variant: %w", err)
	}
	if err := json.Unmarshal(specs, &variant.Specs); err != nil {
		return Variant{}, fmt.Errorf("decode variant specs: %w", err)
	}
	return variant, nil
}

func (s *AdminService) ensureCategory(ctx context.Context, id string) error {
	var count int
	if err := s.pool.QueryRow(ctx, `SELECT COUNT(*) FROM categories WHERE id = $1`, id).Scan(&count); err != nil {
		return fmt.Errorf("check category: %w", err)
	}
	if count == 0 {
		return ErrNotFound
	}
	return nil
}

func (s *AdminService) ensureProduct(ctx context.Context, id string) error {
	var count int
	if err := s.pool.QueryRow(ctx, `SELECT COUNT(*) FROM products WHERE id = $1`, id).Scan(&count); err != nil {
		return fmt.Errorf("check product: %w", err)
	}
	if count == 0 {
		return ErrNotFound
	}
	return nil
}

func (s *AdminService) ensureVariantBelongs(ctx context.Context, productID, variantID string) error {
	var count int
	if err := s.pool.QueryRow(ctx, `SELECT COUNT(*) FROM product_variants WHERE id = $1 AND product_id = $2`, variantID, productID).Scan(&count); err != nil {
		return fmt.Errorf("check variant: %w", err)
	}
	if count == 0 {
		return ErrNotFound
	}
	return nil
}

func validateCategoryInput(input *CategoryInput) error {
	input.Name = strings.TrimSpace(input.Name)
	input.Slug = strings.TrimSpace(input.Slug)
	if err := platform.ValidateString(input.Name, 2, 100); err != nil {
		return fmt.Errorf("name: %w", err)
	}
	if err := platform.ValidateSlug(input.Slug); err != nil {
		return fmt.Errorf("slug: %w", err)
	}
	return nil
}

func validateProductInput(input *ProductInput) error {
	input.Name = strings.TrimSpace(input.Name)
	input.Slug = strings.TrimSpace(input.Slug)
	if err := platform.ValidateUUID(input.CategoryID); err != nil {
		return fmt.Errorf("category_id: %w", err)
	}
	if err := platform.ValidateString(input.Name, 2, 200); err != nil {
		return fmt.Errorf("name: %w", err)
	}
	if err := platform.ValidateSlug(input.Slug); err != nil {
		return fmt.Errorf("slug: %w", err)
	}
	if input.Status == "" {
		input.Status = "draft"
	}
	if err := platform.ValidateEnum(input.Status, "draft", "active", "archived"); err != nil {
		return fmt.Errorf("status: %w", err)
	}
	if input.Firmness != nil {
		if err := platform.ValidateIntRange(*input.Firmness, 1, 10); err != nil {
			return fmt.Errorf("firmness: %w", err)
		}
	}
	if input.Tags == nil {
		input.Tags = []string{}
	}
	if input.Specs == nil {
		input.Specs = []Spec{}
	}
	return nil
}

func validateVariantInput(input *VariantInput) error {
	input.SKU = strings.TrimSpace(input.SKU)
	input.Name = strings.TrimSpace(input.Name)
	if err := platform.ValidateString(input.SKU, 1, 50); err != nil {
		return fmt.Errorf("sku: %w", err)
	}
	if err := platform.ValidateString(input.Name, 1, 150); err != nil {
		return fmt.Errorf("name: %w", err)
	}
	if input.PriceCOP <= 0 {
		return fmt.Errorf("price_cop must be greater than zero")
	}
	if input.CompareAtPriceCOP != nil && *input.CompareAtPriceCOP <= input.PriceCOP {
		return fmt.Errorf("compare_at_price_cop must be greater than price_cop")
	}
	if input.StockQuantity < 0 || input.LowStockThreshold < 0 {
		return fmt.Errorf("stock values must not be negative")
	}
	if input.ShippingClass == "" {
		input.ShippingClass = "standard"
	}
	if err := platform.ValidateEnum(input.ShippingClass, "boxed", "standard", "oversized", "split"); err != nil {
		return fmt.Errorf("shipping_class: %w", err)
	}
	if input.PackageCount <= 0 {
		input.PackageCount = 1
	}
	if input.Specs == nil {
		input.Specs = []Spec{}
	}
	return nil
}

func validateExternalURL(raw string) error {
	parsed, err := url.Parse(strings.TrimSpace(raw))
	if err != nil || parsed.Host == "" || (parsed.Scheme != "http" && parsed.Scheme != "https") {
		return fmt.Errorf("source_url must be an absolute http(s) URL")
	}
	return nil
}

func isUniqueViolation(err error) bool {
	var pgErr *pgconn.PgError
	return errors.As(err, &pgErr) && pgErr.Code == "23505"
}
