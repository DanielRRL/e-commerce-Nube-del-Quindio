package platform_test

import (
	"context"
	"os"
	"testing"

	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/internal/platform"
	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/migrations"
)

func TestMigrateIsIdempotent(t *testing.T) {
	databaseURL := os.Getenv("TEST_DATABASE_URL")
	if databaseURL == "" {
		t.Skip("TEST_DATABASE_URL is not set")
	}

	ctx := context.Background()
	if err := platform.Migrate(ctx, databaseURL, migrations.FS); err != nil {
		t.Fatalf("first Migrate() error = %v", err)
	}
	if err := platform.Migrate(ctx, databaseURL, migrations.FS); err != nil {
		t.Fatalf("second Migrate() error = %v", err)
	}

	pool, err := platform.NewPool(ctx, databaseURL)
	if err != nil {
		t.Fatalf("NewPool() error = %v", err)
	}
	defer pool.Close()

	var tableCount int
	if err := pool.QueryRow(ctx, `
		SELECT COUNT(*)
		FROM information_schema.tables
		WHERE table_schema = 'public' AND table_name = 'categories'
	`).Scan(&tableCount); err != nil {
		t.Fatalf("check categories table: %v", err)
	}
	if tableCount != 1 {
		t.Fatalf("categories table count = %d, want 1", tableCount)
	}

	var settingsCount int
	if err := pool.QueryRow(ctx, `SELECT COUNT(*) FROM store_settings`).Scan(&settingsCount); err != nil {
		t.Fatalf("count store_settings: %v", err)
	}
	if settingsCount != 1 {
		t.Fatalf("store_settings count = %d, want 1", settingsCount)
	}
}
