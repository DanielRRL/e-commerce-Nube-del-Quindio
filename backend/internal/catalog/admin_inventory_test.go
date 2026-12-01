package catalog

import (
	"context"
	"errors"
	"strings"
	"testing"
)

func TestAdjustStockAndMovements(t *testing.T) {
	service, fixture := newAdminService(t, false)
	ctx := context.Background()

	variant, err := service.AdjustStock(ctx, fixture.VariantBase140, "delta", 5, "purchase", "Compra", "")
	if err != nil {
		t.Fatalf("AdjustStock(delta) error = %v", err)
	}
	if variant.StockQuantity != 10 {
		t.Fatalf("stock = %d, want 10", variant.StockQuantity)
	}

	variant, err = service.AdjustStock(ctx, fixture.VariantBase140, "set", 2, "adjustment", "Conteo", "")
	if err != nil {
		t.Fatalf("AdjustStock(set) error = %v", err)
	}
	if variant.StockQuantity != 2 {
		t.Fatalf("stock = %d, want 2", variant.StockQuantity)
	}

	movements, err := service.ListMovements(ctx, fixture.VariantBase140)
	if err != nil {
		t.Fatalf("ListMovements() error = %v", err)
	}
	if len(movements) != 2 {
		t.Fatalf("movements = %d, want 2", len(movements))
	}

	if _, err := service.AdjustStock(ctx, fixture.VariantBase140, "delta", -3, "adjustment", "", ""); err == nil {
		t.Fatal("AdjustStock(negative) error = nil, want error")
	}
	if _, err := service.AdjustStock(ctx, fixture.VariantBase140, "delta", 1, "sale", "", ""); err == nil {
		t.Fatal("AdjustStock(sale reason) error = nil, want error")
	}
}

func TestSetBundleComponents(t *testing.T) {
	service, fixture := newAdminService(t, false)
	ctx := context.Background()

	err := service.SetBundleComponents(ctx, fixture.VariantCombo140, []BundleComponentInput{
		{ComponentVariantID: fixture.VariantMattress140, Quantity: 1},
		{ComponentVariantID: fixture.VariantBase140, Quantity: 1},
		{ComponentVariantID: fixture.VariantPillow, Quantity: 2},
	})
	if err != nil {
		t.Fatalf("SetBundleComponents() error = %v", err)
	}

	product, err := NewService(service.pool).GetProduct(ctx, "combo-doble")
	if err != nil {
		t.Fatalf("GetProduct(combo) error = %v", err)
	}
	if len(product.BundleComponents) != 3 {
		t.Fatalf("components = %d, want 3", len(product.BundleComponents))
	}
	if product.SavingsCOP == nil || *product.SavingsCOP != 300000 {
		t.Fatalf("savings = %v, want 300000", product.SavingsCOP)
	}

	if err := service.SetBundleComponents(ctx, fixture.VariantBase140, []BundleComponentInput{
		{ComponentVariantID: fixture.VariantPillow, Quantity: 1},
	}); err == nil || !strings.Contains(err.Error(), "not a bundle") {
		t.Fatalf("non-bundle error = %v", err)
	}
	if err := service.SetBundleComponents(ctx, fixture.VariantCombo140, []BundleComponentInput{
		{ComponentVariantID: fixture.VariantCombo140, Quantity: 1},
	}); err == nil {
		t.Fatal("self component error = nil")
	}
	if err := service.SetBundleComponents(ctx, fixture.VariantCombo140, []BundleComponentInput{
		{ComponentVariantID: fixture.VariantPillow, Quantity: 1},
		{ComponentVariantID: fixture.VariantPillow, Quantity: 1},
	}); err == nil {
		t.Fatal("duplicate component error = nil")
	}
	if err := service.SetBundleComponents(ctx, fixture.VariantCombo140, nil); err == nil {
		t.Fatal("empty components error = nil")
	}
}

func TestListMovementsNotFound(t *testing.T) {
	service, _ := newAdminService(t, false)
	_, err := service.ListMovements(context.Background(), "00000000-0000-0000-0000-000000000000")
	if !errors.Is(err, ErrNotFound) {
		t.Fatalf("ListMovements() error = %v, want ErrNotFound", err)
	}
}
