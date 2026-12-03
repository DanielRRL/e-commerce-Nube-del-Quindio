package platform

import (
	"context"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"sync"
	"sync/atomic"
	"testing"
	"time"
)

func TestNormalizeDriveURL(t *testing.T) {
	tests := map[string]string{
		"https://drive.google.com/file/d/abc123/view?usp=sharing": "abc123",
		"https://drive.google.com/open?id=abc123":                 "abc123",
		"https://drive.google.com/uc?id=abc123":                   "abc123",
		"https://drive.google.com/uc?export=view&id=abc123":       "abc123",
		"https://drive.google.com/thumbnail?id=abc123&sz=w2000":   "abc123",
		"https://docs.google.com/file/d/abc123/view":              "abc123",
	}
	for raw, want := range tests {
		got, err := NormalizeDriveURL(raw)
		if err != nil {
			t.Fatalf("NormalizeDriveURL(%q) error = %v", raw, err)
		}
		if got != want {
			t.Fatalf("NormalizeDriveURL(%q) = %q, want %q", raw, got, want)
		}
	}
	for _, raw := range []string{
		"https://example.com/file/d/abc123/view",
		"https://drive.google.com/file/d/../view",
		"not-a-url",
	} {
		if _, err := NormalizeDriveURL(raw); err == nil {
			t.Fatalf("NormalizeDriveURL(%q) error = nil, want error", raw)
		}
	}
}

func TestMediaHandlerCachesDriveImage(t *testing.T) {
	var requests int32
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		atomic.AddInt32(&requests, 1)
		if r.URL.Query().Get("id") != "abc123" || r.URL.Query().Get("sz") != "w600" {
			t.Errorf("unexpected query: %s", r.URL.RawQuery)
		}
		w.Header().Set("Content-Type", "image/jpeg")
		_, _ = w.Write([]byte{0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 'J', 'F', 'I', 'F', 0x00, 0x01})
	}))
	defer server.Close()

	service := NewMediaServiceWithClient(t.TempDir(), server.URL, server.Client())
	handler := MediaHandler(service, slog.New(slog.NewTextHandler(io.Discard, nil)))

	request := httptest.NewRequest(http.MethodGet, "/media/drive/abc123?w=600", nil)
	request.SetPathValue("file_id", "abc123")
	recorder := httptest.NewRecorder()
	handler(recorder, request)

	if recorder.Code != http.StatusOK {
		t.Fatalf("status = %d, want %d", recorder.Code, http.StatusOK)
	}
	if got := recorder.Header().Get("Content-Type"); got != "image/jpeg" {
		t.Fatalf("Content-Type = %q, want image/jpeg", got)
	}
	if got := recorder.Header().Get("Cache-Control"); got == "" {
		t.Fatal("Cache-Control header missing")
	}

	request = httptest.NewRequest(http.MethodGet, "/media/drive/abc123?w=600", nil)
	request.SetPathValue("file_id", "abc123")
	recorder = httptest.NewRecorder()
	handler(recorder, request)
	if recorder.Code != http.StatusOK {
		t.Fatalf("cached status = %d, want %d", recorder.Code, http.StatusOK)
	}
	if got := atomic.LoadInt32(&requests); got != 1 {
		t.Fatalf("drive requests = %d, want 1", got)
	}
}

func TestMediaHandlerRejectsInvalidWidth(t *testing.T) {
	service := NewMediaServiceWithClient(t.TempDir(), "http://127.0.0.1:1", http.DefaultClient)
	handler := MediaHandler(service, slog.New(slog.NewTextHandler(io.Discard, nil)))
	request := httptest.NewRequest(http.MethodGet, "/media/drive/abc123?w=999", nil)
	request.SetPathValue("file_id", "abc123")
	recorder := httptest.NewRecorder()
	handler(recorder, request)

	if recorder.Code != http.StatusBadRequest {
		t.Fatalf("status = %d, want %d", recorder.Code, http.StatusBadRequest)
	}
}

func TestMediaHandlerRejectsInvalidID(t *testing.T) {
	service := NewMediaServiceWithClient(t.TempDir(), "http://127.0.0.1:1", http.DefaultClient)
	handler := MediaHandler(service, slog.New(slog.NewTextHandler(io.Discard, nil)))
	request := httptest.NewRequest(http.MethodGet, "/media/drive/..", nil)
	request.SetPathValue("file_id", "..")
	recorder := httptest.NewRecorder()
	handler(recorder, request)

	if recorder.Code != http.StatusBadRequest {
		t.Fatalf("status = %d, want %d", recorder.Code, http.StatusBadRequest)
	}
}

func TestMediaHandlerRejectsHTML(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "text/html")
		_, _ = w.Write([]byte("<html>not an image</html>"))
	}))
	defer server.Close()

	service := NewMediaServiceWithClient(t.TempDir(), server.URL, server.Client())
	handler := MediaHandler(service, slog.New(slog.NewTextHandler(io.Discard, nil)))
	request := httptest.NewRequest(http.MethodGet, "/media/drive/abc123?w=1600", nil)
	request.SetPathValue("file_id", "abc123")
	recorder := httptest.NewRecorder()
	handler(recorder, request)

	if recorder.Code != http.StatusBadGateway {
		t.Fatalf("status = %d, want %d", recorder.Code, http.StatusBadGateway)
	}
}

func TestAllowedMediaHost(t *testing.T) {
	for _, host := range []string{"drive.google.com", "docs.google.com", "lh3.googleusercontent.com"} {
		if !allowedMediaHost(host) {
			t.Fatalf("host %q should be allowed", host)
		}
	}
	for _, host := range []string{"example.com", "google.com.evil.test", "127.0.0.1"} {
		if allowedMediaHost(host) {
			t.Fatalf("host %q should be rejected", host)
		}
	}
}

func TestMediaServiceSingleflight(t *testing.T) {
	var requests int32
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		atomic.AddInt32(&requests, 1)
		time.Sleep(25 * time.Millisecond)
		w.Header().Set("Content-Type", "image/jpeg")
		_, _ = w.Write([]byte{0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 'J', 'F', 'I', 'F', 0x00, 0x01})
	}))
	defer server.Close()

	service := NewMediaServiceWithClient(t.TempDir(), server.URL, server.Client())
	var wg sync.WaitGroup
	errs := make(chan error, 8)
	for i := 0; i < 8; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			_, _, err := service.ensureCached(context.Background(), "abc123", 600)
			errs <- err
		}()
	}
	wg.Wait()
	close(errs)
	for err := range errs {
		if err != nil {
			t.Fatal(err)
		}
	}
	if got := atomic.LoadInt32(&requests); got != 1 {
		t.Fatalf("drive requests = %d, want 1", got)
	}
}

func TestMediaCachePruneBySize(t *testing.T) {
	dir := t.TempDir()
	driveDir := filepath.Join(dir, "drive")
	if err := os.MkdirAll(driveDir, 0o755); err != nil {
		t.Fatal(err)
	}
	for index, name := range []string{"one-600.jpg", "two-600.jpg"} {
		path := filepath.Join(driveDir, name)
		if err := os.WriteFile(path, make([]byte, 10), 0o644); err != nil {
			t.Fatal(err)
		}
		mod := time.Now().Add(-time.Duration(index) * time.Second)
		if err := os.Chtimes(path, mod, mod); err != nil {
			t.Fatal(err)
		}
	}

	service := NewMediaServiceWithClient(dir, "http://127.0.0.1:1", http.DefaultClient)
	service.maxCacheBytes = 15
	service.pruneIfDue(driveDir)

	entries, err := os.ReadDir(driveDir)
	if err != nil {
		t.Fatal(err)
	}
	if len(entries) != 1 {
		t.Fatalf("cache entries = %d, want 1 after prune", len(entries))
	}
}
