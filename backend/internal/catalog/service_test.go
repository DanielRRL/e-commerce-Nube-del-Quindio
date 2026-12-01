package catalog

import (
	"context"
	"errors"
	"testing"

	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/internal/testutil"
)

func TestListCategories(t *testing.T) {
	pool := testutil.DB(t)
	seedCatalog(t, pool)
	service := NewService(pool)

	categories, err := service.ListCategories(context.Background())
	if err != nil {
		t.Fatalf("ListCategories() error = %v", err)
	}
	if len(categories) != 4 {
		t.Fatalf("categories = %d, want 4", len(categories))
	}
	if categories[0].Slug != "colchones" || categories[0].ProductCount != 2 {
		t.Fatalf("first category = %+v, want colchones with 2 products", categories[0])
	}
}

func TestListProductsFilters(t *testing.T) {
	pool := testutil.DB(t)
	f := seedCatalog(t, pool)
	service := NewService(pool)
	ctx := context.Background()

	page, err := service.ListProducts(ctx, ListFilter{Category: "colchones"})
	if err != nil {
		t.Fatalf("ListProducts(category) error = %v", err)
	}
	if page.Total != 2 {
		t.Fatalf("category total = %d, want 2", page.Total)
	}

	page, err = service.ListProducts(ctx, ListFilter{Query: "colchon"})
	if err != nil {
		t.Fatalf("ListProducts(query) error = %v", err)
	}
	if page.Total != 2 {
		t.Fatalf("query total = %d, want 2", page.Total)
	}

	page, err = service.ListProducts(ctx, ListFilter{Tag: "ortopedico"})
	if err != nil {
		t.Fatalf("ListProducts(tag) error = %v", err)
	}
	if page.Total != 1 || page.Items[0].ID != f.ProductMattress {
		t.Fatalf("tag result = %+v", page.Items)
	}

	page, err = service.ListProducts(ctx, ListFilter{Size: "Doble"})
	if err != nil {
		t.Fatalf("ListProducts(size) error = %v", err)
	}
	if page.Total != 4 {
		t.Fatalf("size total = %d, want 4", page.Total)
	}

	firmness := 7
	page, err = service.ListProducts(ctx, ListFilter{FirmnessMin: &firmness})
	if err != nil {
		t.Fatalf("ListProducts(firmness) error = %v", err)
	}
	if page.Total != 1 || page.Items[0].ID != f.ProductMattress {
		t.Fatalf("firmness result = %+v", page.Items)
	}

	maxPrice := int64(1000000)
	page, err = service.ListProducts(ctx, ListFilter{PriceMax: &maxPrice})
	if err != nil {
		t.Fatalf("ListProducts(price) error = %v", err)
	}
	if page.Total < 2 {
		t.Fatalf("price total = %d, want at least 2", page.Total)
	}

	isBundle := true
	page, err = service.ListProducts(ctx, ListFilter{IsBundle: &isBundle})
	if err != nil {
		t.Fatalf("ListProducts(bundle) error = %v", err)
	}
	if page.Total != 1 || page.Items[0].ID != f.ProductCombo {
		t.Fatalf("bundle result = %+v", page.Items)
	}
}

func TestGetProduct(t *testing.T) {
	pool := testutil.DB(t)
	f := seedCatalog(t, pool)
	service := NewService(pool)

	product, err := service.GetProduct(context.Background(), "colchon-ortopedico-comfort")
	if err != nil {
		t.Fatalf("GetProduct() error = %v", err)
	}
	if product.ID != f.ProductMattress {
		t.Fatalf("product ID = %s, want %s", product.ID, f.ProductMattress)
	}
	if len(product.Variants) != 2 {
		t.Fatalf("variants = %d, want 2", len(product.Variants))
	}
	if len(product.Images) != 1 || product.Images[0].URL != "/media/drive/abc123" {
		t.Fatalf("images = %+v", product.Images)
	}
	if len(product.Specs) != 1 || product.Specs[0].Label != "Altura" {
		t.Fatalf("specs = %+v", product.Specs)
	}
	if product.Category.Slug != "colchones" {
		t.Fatalf("category = %+v", product.Category)
	}
	if product.Variants[0].AvailabilityLabel != "Últimas 3 unidades" {
		t.Fatalf("variant availability = %q", product.Variants[0].AvailabilityLabel)
	}
	if len(product.Related) != 1 || product.Related[0].ID != f.ProductMadeToOrder {
		t.Fatalf("related = %+v", product.Related)
	}
}

func TestGetProductBundle(t *testing.T) {
	pool := testutil.DB(t)
	seedCatalog(t, pool)
	service := NewService(pool)

	product, err := service.GetProduct(context.Background(), "combo-doble")
	if err != nil {
		t.Fatalf("GetProduct(bundle) error = %v", err)
	}
	if !product.IsBundle {
		t.Fatal("product.IsBundle = false, want true")
	}
	if len(product.BundleComponents) != 3 {
		t.Fatalf("components = %d, want 3", len(product.BundleComponents))
	}
	if product.SavingsCOP == nil || *product.SavingsCOP != 300000 {
		t.Fatalf("savings = %v, want 300000", product.SavingsCOP)
	}
	if len(product.Variants) != 1 || product.Variants[0].AvailabilityLabel != "Últimas 3 unidades" {
		t.Fatalf("bundle variant = %+v", product.Variants)
	}
}

func TestGetProductMadeToOrder(t *testing.T) {
	pool := testutil.DB(t)
	seedCatalog(t, pool)
	service := NewService(pool)

	product, err := service.GetProduct(context.Background(), "colchon-bajo-pedido")
	if err != nil {
		t.Fatalf("GetProduct(made to order) error = %v", err)
	}
	if !product.Variants[0].Available || product.Variants[0].AvailabilityLabel != "Bajo pedido" {
		t.Fatalf("variant = %+v", product.Variants[0])
	}
}

func TestGetProductNotFound(t *testing.T) {
	pool := testutil.DB(t)
	seedCatalog(t, pool)
	service := NewService(pool)

	_, err := service.GetProduct(context.Background(), "no-existe")
	if !errors.Is(err, ErrNotFound) {
		t.Fatalf("GetProduct() error = %v, want ErrNotFound", err)
	}
}
