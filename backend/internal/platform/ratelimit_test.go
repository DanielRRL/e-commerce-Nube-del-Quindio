package platform

import (
	"net/http"
	"net/http/httptest"
	"testing"
	"time"
)

func TestRateLimiterSlidingWindow(t *testing.T) {
	limiter := NewRateLimiter(10)
	now := time.Date(2026, 8, 1, 12, 0, 0, 0, time.UTC)
	limiter.now = func() time.Time { return now }

	ok, _ := limiter.Allow("key", 2, time.Minute)
	if !ok {
		t.Fatal("first request should be allowed")
	}
	ok, _ = limiter.Allow("key", 2, time.Minute)
	if !ok {
		t.Fatal("second request should be allowed")
	}
	ok, retry := limiter.Allow("key", 2, time.Minute)
	if ok || retry <= 0 {
		t.Fatalf("third request = %v, retry = %v; want blocked with retry", ok, retry)
	}

	now = now.Add(61 * time.Second)
	ok, _ = limiter.Allow("key", 2, time.Minute)
	if !ok {
		t.Fatal("request after window should be allowed")
	}
}

func TestRateLimitMiddleware(t *testing.T) {
	limiter := NewRateLimiter(10)
	now := time.Date(2026, 8, 1, 12, 0, 0, 0, time.UTC)
	limiter.now = func() time.Time { return now }

	handler := RateLimitMiddleware(limiter, false, []RateLimitRule{
		{Key: "create", Method: http.MethodPost, Path: "/api/v1/orders", Max: 1, Window: time.Minute},
	})(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		w.WriteHeader(http.StatusOK)
	}))

	request := httptest.NewRequest(http.MethodPost, "/api/v1/orders", nil)
	request.RemoteAddr = "192.0.2.10:1234"
	recorder := httptest.NewRecorder()
	handler.ServeHTTP(recorder, request)
	if recorder.Code != http.StatusOK {
		t.Fatalf("first status = %d, want 200", recorder.Code)
	}

	recorder = httptest.NewRecorder()
	handler.ServeHTTP(recorder, request)
	if recorder.Code != http.StatusTooManyRequests {
		t.Fatalf("second status = %d, want 429", recorder.Code)
	}
	if recorder.Header().Get("Retry-After") == "" {
		t.Fatal("Retry-After header missing")
	}

	other := httptest.NewRequest(http.MethodPost, "/api/v1/orders", nil)
	other.RemoteAddr = "192.0.2.11:1234"
	recorder = httptest.NewRecorder()
	handler.ServeHTTP(recorder, other)
	if recorder.Code != http.StatusOK {
		t.Fatalf("other IP status = %d, want 200", recorder.Code)
	}
}

func TestClientIPTrustProxy(t *testing.T) {
	request := httptest.NewRequest(http.MethodGet, "/", nil)
	request.RemoteAddr = "10.0.0.5:1234"
	request.Header.Set("X-Forwarded-For", "203.0.113.5, 10.0.0.2")

	if got := ClientIP(request, false); got != "10.0.0.5" {
		t.Fatalf("without proxy = %q", got)
	}
	if got := ClientIP(request, true); got != "10.0.0.2" {
		t.Fatalf("with proxy = %q, want nearest valid proxy address", got)
	}
}
