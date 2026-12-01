package testutil

import (
	"context"
	"fmt"
	"os"
	"testing"

	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/internal/platform"
	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/migrations"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

// DB returns a migrated test database. It skips the test when
// TEST_DATABASE_URL is not configured.
func DB(t *testing.T) *pgxpool.Pool {
	t.Helper()

	databaseURL := os.Getenv("TEST_DATABASE_URL")
	if databaseURL == "" {
		t.Skip("TEST_DATABASE_URL is not set")
	}

	ctx := context.Background()
	if err := platform.Migrate(ctx, databaseURL, migrations.FS); err != nil {
		t.Fatalf("migrate test database: %v", err)
	}

	pool, err := platform.NewPool(ctx, databaseURL)
	if err != nil {
		t.Fatalf("connect test database: %v", err)
	}
	t.Cleanup(pool.Close)
	return pool
}

// Truncate removes all rows from the given tables.
func Truncate(t *testing.T, pool *pgxpool.Pool, tables ...string) {
	t.Helper()
	ctx := context.Background()
	for _, table := range tables {
		statement := fmt.Sprintf("TRUNCATE TABLE %s RESTART IDENTITY CASCADE", pgx.Identifier{table}.Sanitize())
		if _, err := pool.Exec(ctx, statement); err != nil {
			t.Fatalf("truncate %s: %v", table, err)
		}
	}
}
