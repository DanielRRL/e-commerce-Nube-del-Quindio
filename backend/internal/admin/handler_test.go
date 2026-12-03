package admin

import (
	"context"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/internal/testutil"
	"github.com/google/uuid"
	"golang.org/x/crypto/bcrypt"
)

func newAdminHandler(t *testing.T) *Handler {
	t.Helper()
	pool := testutil.DB(t)
	testutil.Truncate(t, pool, "admin_users")
	hash, _ := bcrypt.GenerateFromPassword([]byte("secret123"), 4)
	if _, err := pool.Exec(context.Background(), `
		INSERT INTO admin_users (id, email, password_hash, name)
		VALUES ($1, 'admin@nubequindio.com', $2, 'Admin')
	`, uuid.NewString(), string(hash)); err != nil {
		t.Fatal(err)
	}
	return NewHandler(NewService(pool, time.Hour, 4), false, time.Hour, false)
}

func TestHandlerLoginAndMe(t *testing.T) {
	handler := newAdminHandler(t)
	recorder := httptest.NewRecorder()
	request := httptest.NewRequest(http.MethodPost, "/api/v1/admin/auth/login",
		strings.NewReader(`{"email":"admin@nubequindio.com","password":"secret123"}`))
	handler.Login(recorder, request)

	if recorder.Code != http.StatusOK {
		t.Fatalf("login status = %d, want %d", recorder.Code, http.StatusOK)
	}
	cookies := recorder.Result().Cookies()
	if len(cookies) != 1 || cookies[0].Name != CookieName {
		t.Fatalf("cookies = %+v", cookies)
	}
	if !cookies[0].HttpOnly {
		t.Fatal("cookie should be HttpOnly")
	}

	recorder = httptest.NewRecorder()
	request = httptest.NewRequest(http.MethodGet, "/api/v1/admin/auth/me", nil)
	request.AddCookie(cookies[0])
	handler.Me(recorder, withAdminContext(request, User{ID: "id", Email: "admin@nubequindio.com", Name: "Admin"}))
	if recorder.Code != http.StatusOK {
		t.Fatalf("me status = %d, want %d", recorder.Code, http.StatusOK)
	}
}

func TestRequireAuth(t *testing.T) {
	handler := newAdminHandler(t)
	protected := RequireAuth(handler.service)(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		w.WriteHeader(http.StatusOK)
	}))

	recorder := httptest.NewRecorder()
	protected.ServeHTTP(recorder, httptest.NewRequest(http.MethodGet, "/", nil))
	if recorder.Code != http.StatusUnauthorized {
		t.Fatalf("missing cookie status = %d, want %d", recorder.Code, http.StatusUnauthorized)
	}
}

func TestCheckOrigin(t *testing.T) {
	middleware := CheckOrigin("https://tienda.com")
	handler := middleware(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		w.WriteHeader(http.StatusOK)
	}))

	request := httptest.NewRequest(http.MethodPost, "/", nil)
	request.Header.Set("Origin", "https://otro.com")
	recorder := httptest.NewRecorder()
	handler.ServeHTTP(recorder, request)
	if recorder.Code != http.StatusForbidden {
		t.Fatalf("wrong origin status = %d, want %d", recorder.Code, http.StatusForbidden)
	}

	request = httptest.NewRequest(http.MethodPost, "/", nil)
	request.Header.Set("Origin", "https://tienda.com")
	recorder = httptest.NewRecorder()
	handler.ServeHTTP(recorder, request)
	if recorder.Code != http.StatusOK {
		t.Fatalf("correct origin status = %d, want %d", recorder.Code, http.StatusOK)
	}
}

func withAdminContext(r *http.Request, user User) *http.Request {
	return r.WithContext(context.WithValue(r.Context(), userContextKey, user))
}

func TestHandlerLoginRateLimit(t *testing.T) {
	handler := newAdminHandler(t)
	for attempt := 0; attempt < 5; attempt++ {
		request := httptest.NewRequest(http.MethodPost, "/api/v1/admin/auth/login",
			strings.NewReader(`{"email":"admin@nubequindio.com","password":"wrong"}`))
		request.RemoteAddr = "192.0.2.50:1234"
		recorder := httptest.NewRecorder()
		handler.Login(recorder, request)
		if recorder.Code != http.StatusUnauthorized {
			t.Fatalf("attempt %d status = %d, want 401", attempt+1, recorder.Code)
		}
	}

	request := httptest.NewRequest(http.MethodPost, "/api/v1/admin/auth/login",
		strings.NewReader(`{"email":"admin@nubequindio.com","password":"wrong"}`))
	request.RemoteAddr = "192.0.2.50:1234"
	recorder := httptest.NewRecorder()
	handler.Login(recorder, request)
	if recorder.Code != http.StatusTooManyRequests {
		t.Fatalf("sixth status = %d, want 429", recorder.Code)
	}
	if recorder.Header().Get("Retry-After") == "" {
		t.Fatal("Retry-After header missing")
	}
}
