package admin

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/internal/testutil"
	"github.com/google/uuid"
	"golang.org/x/crypto/bcrypt"
)

func TestLoginAndSession(t *testing.T) {
	pool := testutil.DB(t)
	testutil.Truncate(t, pool, "admin_users")
	ctx := context.Background()
	adminID := uuid.NewString()
	hash, err := bcrypt.GenerateFromPassword([]byte("secret123"), 4)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := pool.Exec(ctx, `INSERT INTO admin_users (id, email, password_hash, name) VALUES ($1,$2,$3,$4)`,
		adminID, "admin@nubequindio.com", string(hash), "Admin"); err != nil {
		t.Fatal(err)
	}

	service := NewService(pool, time.Hour, 4)
	token, user, err := service.Login(ctx, "ADMIN@nubequindio.com", "secret123")
	if err != nil {
		t.Fatalf("Login() error = %v", err)
	}
	if token == "" || user.ID != adminID {
		t.Fatalf("Login() = %q, %+v", token, user)
	}
	authenticated, err := service.Authenticate(ctx, token)
	if err != nil || authenticated.ID != adminID {
		t.Fatalf("Authenticate() = %+v, %v", authenticated, err)
	}
	if _, _, err := service.Login(ctx, "admin@nubequindio.com", "wrong"); !errors.Is(err, ErrInvalidCredentials) {
		t.Fatalf("Login(wrong) error = %v, want ErrInvalidCredentials", err)
	}
	if err := service.Logout(ctx, token); err != nil {
		t.Fatalf("Logout() error = %v", err)
	}
	if _, err := service.Authenticate(ctx, token); !errors.Is(err, ErrUnauthorized) {
		t.Fatalf("Authenticate(after logout) error = %v, want ErrUnauthorized", err)
	}
}

func TestChangePassword(t *testing.T) {
	pool := testutil.DB(t)
	testutil.Truncate(t, pool, "admin_users")
	ctx := context.Background()
	adminID := uuid.NewString()
	hash, _ := bcrypt.GenerateFromPassword([]byte("secret123"), 4)
	if _, err := pool.Exec(ctx, `INSERT INTO admin_users (id, email, password_hash, name) VALUES ($1,$2,$3,$4)`,
		adminID, "admin@nubequindio.com", string(hash), "Admin"); err != nil {
		t.Fatal(err)
	}
	service := NewService(pool, time.Hour, 4)
	if err := service.ChangePassword(ctx, adminID, "secret123", "newsecret"); err != nil {
		t.Fatalf("ChangePassword() error = %v", err)
	}
	if _, _, err := service.Login(ctx, "admin@nubequindio.com", "secret123"); !errors.Is(err, ErrInvalidCredentials) {
		t.Fatalf("old password login error = %v", err)
	}
	if _, _, err := service.Login(ctx, "admin@nubequindio.com", "newsecret"); err != nil {
		t.Fatalf("new password login error = %v", err)
	}
}
