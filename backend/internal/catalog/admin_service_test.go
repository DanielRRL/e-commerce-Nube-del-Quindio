package catalog

import (
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/internal/platform"
	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/internal/testutil"
)

func newAdminService(t *testing.T, withMedia bool) (*AdminService, catalogFixture) {
	t.Helper()
	pool := testutil.DB(t)
	fixture := seedCatalog(t, pool)
	var media *platform.MediaService
	if withMedia {
		server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
			w.Header().Set("Content-Type", "image/jpeg")
			_, _ = w.Write([]byte{0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 'J', 'F', 'I', 'F', 0x00, 0x01})
		}))
		t.Cleanup(server.Close)
		media = platform.NewMediaServiceWithClient(t.TempDir(), server.URL, server.Client())
	}
	return NewAdminService(pool, media), fixture
}

func TestAdminCategoryAndProductCRUD(t *testing.T) {
	service, fixture := newAdminService(t, false)
	ctx := context.Background()

	category, err := service.CreateCategory(ctx, CategoryInput{
		Name: "Camas", Slug: "camas", Description: "Camas", Active: true,
	})
	if err != nil {
		t.Fatalf("CreateCategory() error = %v", err)
	}
	if category.ID == "" {
		t.Fatal("category ID empty")
	}

	product, err := service.CreateProduct(ctx, ProductInput{
		CategoryID: category.ID,
		Name:       "Cama Nube",
		Slug:       "cama-nube",
		Status:     "draft",
		Specs:      []Spec{},
		Tags:       []string{"cama"},
	})
	if err != nil {
		t.Fatalf("CreateProduct() error = %v", err)
	}
	if product.Status != "draft" {
		t.Fatalf("status = %q, want draft", product.Status)
	}

	product, err = service.UpdateProduct(ctx, product.ID, ProductInput{
		CategoryID: category.ID,
		Name:       "Cama Nube Actualizada",
		Slug:       "cama-nube-actualizada",
		Status:     "active",
		Specs:      []Spec{},
		Tags:       []string{"cama"},
	})
	if err != nil {
		t.Fatalf("UpdateProduct() error = %v", err)
	}
	if product.Name != "Cama Nube Actualizada" {
		t.Fatalf("name = %q", product.Name)
	}

	list, err := service.ListProducts(ctx, AdminProductFilter{Status: "active"})
	if err != nil {
		t.Fatalf("ListProducts() error = %v", err)
	}
	if list.Total < 1 {
		t.Fatalf("admin products total = %d", list.Total)
	}

	if err := service.ArchiveCategory(ctx, fixture.CategoryMattress); !errors.Is(err, ErrCategoryHasProducts) {
		t.Fatalf("ArchiveCategory(active products) error = %v", err)
	}
	if err := service.ArchiveProduct(ctx, product.ID); err != nil {
		t.Fatalf("ArchiveProduct() error = %v", err)
	}
}

func TestAdminVariantAndInitialMovement(t *testing.T) {
	service, fixture := newAdminService(t, false)
	ctx := context.Background()

	variant, err := service.CreateVariant(ctx, fixture.ProductBase, VariantInput{
		SKU: "BASE-160", Name: "Queen 160 × 190 cm", SizeLabel: "Queen",
		WidthCM: intPtr(160), LengthCM: intPtr(190), HeightCM: intPtr(30),
		PriceCOP: 800000, StockQuantity: 4, LowStockThreshold: 2,
		TrackStock: true, ShippingClass: "split", RequiresAssembly: true,
		PackageCount: 2, Active: true,
	}, "")
	if err != nil {
		t.Fatalf("CreateVariant() error = %v", err)
	}
	if variant.ID == "" || variant.StockQuantity != 4 {
		t.Fatalf("variant = %+v", variant)
	}
	var movements int
	if err := service.pool.QueryRow(ctx, `SELECT COUNT(*) FROM inventory_movements WHERE variant_id = $1`, variant.ID).Scan(&movements); err != nil {
		t.Fatal(err)
	}
	if movements != 1 {
		t.Fatalf("movements = %d, want 1", movements)
	}
	variant, err = service.UpdateVariant(ctx, variant.ID, VariantInput{
		SKU: "BASE-160", Name: "Queen 160 × 190 cm", SizeLabel: "Queen",
		WidthCM: intPtr(160), LengthCM: intPtr(190), HeightCM: intPtr(30),
		PriceCOP: 850000, LowStockThreshold: 2, TrackStock: true,
		ShippingClass: "split", RequiresAssembly: true, PackageCount: 2, Active: true,
	})
	if err != nil {
		t.Fatalf("UpdateVariant() error = %v", err)
	}
	if variant.PriceCOP != 850000 {
		t.Fatalf("price = %d", variant.PriceCOP)
	}
	if err := service.ArchiveVariant(ctx, variant.ID); err != nil {
		t.Fatalf("ArchiveVariant() error = %v", err)
	}
}

func TestAdminImageCRUD(t *testing.T) {
	service, fixture := newAdminService(t, true)
	ctx := context.Background()

	validation, err := service.ValidateImageURL(ctx, "https://drive.google.com/file/d/abc123/view")
	if err != nil {
		t.Fatalf("ValidateImageURL() error = %v", err)
	}
	if validation.FileID != "abc123" {
		t.Fatalf("file ID = %q", validation.FileID)
	}

	image, err := service.CreateImage(ctx, fixture.ProductBase, ImageInput{
		SourceURL: "https://drive.google.com/file/d/abc123/view",
		Alt:       "Base cama",
		SortOrder: 1,
	})
	if err != nil {
		t.Fatalf("CreateImage() error = %v", err)
	}
	if image.URL != "/media/drive/abc123" {
		t.Fatalf("image URL = %q", image.URL)
	}

	image, err = service.UpdateImage(ctx, fixture.ProductBase, image.ID, ImageUpdateInput{
		Alt: "Base cama actualizada", SortOrder: 2,
	})
	if err != nil {
		t.Fatalf("UpdateImage() error = %v", err)
	}
	if image.Alt != "Base cama actualizada" {
		t.Fatalf("alt = %q", image.Alt)
	}

	if err := service.ReorderImages(ctx, fixture.ProductBase, []string{image.ID}); err != nil {
		t.Fatalf("ReorderImages() error = %v", err)
	}
	if err := service.DeleteImage(ctx, fixture.ProductBase, image.ID); err != nil {
		t.Fatalf("DeleteImage() error = %v", err)
	}
	if err := service.RefreshImage("abc123"); err != nil {
		t.Fatalf("RefreshImage() error = %v", err)
	}
}

func intPtr(value int) *int {
	return &value
}
