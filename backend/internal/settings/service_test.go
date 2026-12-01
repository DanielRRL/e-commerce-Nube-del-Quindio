package settings

import (
	"context"
	"testing"

	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/internal/testutil"
)

func TestGetAndUpdate(t *testing.T) {
	pool := testutil.DB(t)
	service := NewService(pool)
	ctx := context.Background()

	store, err := service.Get(ctx)
	if err != nil {
		t.Fatalf("Get() error = %v", err)
	}
	if store.BusinessName == "" || store.WhatsAppNumber == "" {
		t.Fatalf("store = %+v", store)
	}

	store.BusinessName = "Nube Quindío Test"
	updated, err := service.Update(ctx, store)
	if err != nil {
		t.Fatalf("Update() error = %v", err)
	}
	if updated.BusinessName != "Nube Quindío Test" {
		t.Fatalf("BusinessName = %q", updated.BusinessName)
	}

	_, _ = pool.Exec(ctx, `UPDATE store_settings SET business_name = 'Nube Quindío' WHERE id = 1`)
}
