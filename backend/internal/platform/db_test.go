package platform_test

import (
	"context"
	"errors"
	"testing"

	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/internal/platform"
	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/internal/testutil"
	"github.com/jackc/pgx/v5"
)

func TestNewPoolRejectsInvalidURL(t *testing.T) {
	_, err := platform.NewPool(context.Background(), "://invalid")
	if err == nil {
		t.Fatal("NewPool() error = nil, want error")
	}
}

func TestPingWithDatabase(t *testing.T) {
	pool := testutil.DB(t)
	if err := platform.Ping(context.Background(), pool); err != nil {
		t.Fatalf("Ping() error = %v", err)
	}
}

func TestWithTxCommit(t *testing.T) {
	pool := testutil.DB(t)
	testutil.Truncate(t, pool, "categories")

	err := platform.WithTx(context.Background(), pool, func(tx pgx.Tx) error {
		_, err := tx.Exec(context.Background(), `INSERT INTO categories (name, slug) VALUES ('Prueba', 'prueba')`)
		return err
	})
	if err != nil {
		t.Fatalf("WithTx() error = %v", err)
	}

	var count int
	if err := pool.QueryRow(context.Background(), `SELECT COUNT(*) FROM categories`).Scan(&count); err != nil {
		t.Fatalf("count categories: %v", err)
	}
	if count != 1 {
		t.Fatalf("count = %d, want 1", count)
	}
}

func TestWithTxRollback(t *testing.T) {
	pool := testutil.DB(t)
	testutil.Truncate(t, pool, "categories")

	wantErr := errors.New("rollback")
	err := platform.WithTx(context.Background(), pool, func(tx pgx.Tx) error {
		if _, err := tx.Exec(context.Background(), `INSERT INTO categories (name, slug) VALUES ('Prueba', 'prueba')`); err != nil {
			return err
		}
		return wantErr
	})
	if !errors.Is(err, wantErr) {
		t.Fatalf("WithTx() error = %v, want %v", err, wantErr)
	}

	var count int
	if err := pool.QueryRow(context.Background(), `SELECT COUNT(*) FROM categories`).Scan(&count); err != nil {
		t.Fatalf("count categories: %v", err)
	}
	if count != 0 {
		t.Fatalf("count = %d, want 0", count)
	}
}
