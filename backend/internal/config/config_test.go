package config

import (
	"strings"
	"testing"
)

func setRequiredEnv(t *testing.T) {
	t.Helper()
	t.Setenv("APP_ENV", "development")
	t.Setenv("DATABASE_URL", "postgres://postgres:postgres@localhost:5434/nube_quindio?sslmode=disable")
	t.Setenv("APP_URL", "http://localhost:3000")
	t.Setenv("ADMIN_EMAIL", "admin@nubequindio.com")
	t.Setenv("ADMIN_PASSWORD", "strong-password")
	t.Setenv("COOKIE_SECURE", "false")
}

func TestLoadDefaults(t *testing.T) {
	setRequiredEnv(t)

	cfg, err := Load()
	if err != nil {
		t.Fatalf("Load() error = %v", err)
	}
	if cfg.HTTPAddr != ":8080" {
		t.Fatalf("HTTPAddr = %q, want :8080", cfg.HTTPAddr)
	}
	if cfg.BcryptCost != 12 {
		t.Fatalf("BcryptCost = %d, want 12", cfg.BcryptCost)
	}
	if cfg.MaxBodyBytes != 1<<20 {
		t.Fatalf("MaxBodyBytes = %d, want %d", cfg.MaxBodyBytes, 1<<20)
	}
	if cfg.IsProduction() {
		t.Fatal("IsProduction() = true, want false")
	}
}

func TestLoadRequiresDatabaseURL(t *testing.T) {
	setRequiredEnv(t)
	t.Setenv("DATABASE_URL", "")

	_, err := Load()
	if err == nil || !strings.Contains(err.Error(), "DATABASE_URL") {
		t.Fatalf("Load() error = %v, want DATABASE_URL error", err)
	}
}

func TestLoadRejectsInvalidEmail(t *testing.T) {
	setRequiredEnv(t)
	t.Setenv("ADMIN_EMAIL", "not-an-email")

	_, err := Load()
	if err == nil || !strings.Contains(err.Error(), "ADMIN_EMAIL") {
		t.Fatalf("Load() error = %v, want ADMIN_EMAIL error", err)
	}
}

func TestLoadRejectsShortPassword(t *testing.T) {
	setRequiredEnv(t)
	t.Setenv("ADMIN_PASSWORD", "short")

	_, err := Load()
	if err == nil || !strings.Contains(err.Error(), "ADMIN_PASSWORD") {
		t.Fatalf("Load() error = %v, want ADMIN_PASSWORD error", err)
	}
}

func TestLoadRequiresSecureCookieInProduction(t *testing.T) {
	setRequiredEnv(t)
	t.Setenv("APP_ENV", "production")
	t.Setenv("COOKIE_SECURE", "false")

	_, err := Load()
	if err == nil || !strings.Contains(err.Error(), "COOKIE_SECURE") {
		t.Fatalf("Load() error = %v, want COOKIE_SECURE error", err)
	}
}

func TestLoadRejectsInvalidAppURL(t *testing.T) {
	setRequiredEnv(t)
	t.Setenv("APP_URL", "localhost:3000")

	_, err := Load()
	if err == nil || !strings.Contains(err.Error(), "APP_URL") {
		t.Fatalf("Load() error = %v, want APP_URL error", err)
	}
}

func TestLoadRejectsInvalidBcryptCost(t *testing.T) {
	setRequiredEnv(t)
	t.Setenv("BCRYPT_COST", "2")

	_, err := Load()
	if err == nil || !strings.Contains(err.Error(), "BCRYPT_COST") {
		t.Fatalf("Load() error = %v, want BCRYPT_COST error", err)
	}
}
