package platform

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestWriteJSON(t *testing.T) {
	recorder := httptest.NewRecorder()
	WriteJSON(recorder, http.StatusCreated, map[string]string{"status": "ok"})

	if recorder.Code != http.StatusCreated {
		t.Fatalf("status = %d, want %d", recorder.Code, http.StatusCreated)
	}
	if got := recorder.Header().Get("Content-Type"); !strings.HasPrefix(got, "application/json") {
		t.Fatalf("Content-Type = %q", got)
	}
}

func TestWriteErrorIncludesRequestID(t *testing.T) {
	recorder := httptest.NewRecorder()
	request := httptest.NewRequest(http.MethodGet, "/", nil)
	request = request.WithContext(context.WithValue(request.Context(), requestIDContextKey, "req-1"))

	WriteError(recorder, request, http.StatusConflict, "OUT_OF_STOCK", "Sin stock.", map[string]string{"sku": "COL-1"}, nil)

	var payload errorEnvelope
	if err := json.Unmarshal(recorder.Body.Bytes(), &payload); err != nil {
		t.Fatalf("decode error response: %v", err)
	}
	if payload.Error.Code != "OUT_OF_STOCK" {
		t.Fatalf("code = %q", payload.Error.Code)
	}
	if payload.Error.RequestID != "req-1" {
		t.Fatalf("request_id = %q", payload.Error.RequestID)
	}
}

func TestDecodeJSON(t *testing.T) {
	type payload struct {
		Name string `json:"name"`
	}
	recorder := httptest.NewRecorder()
	request := httptest.NewRequest(http.MethodPost, "/", strings.NewReader(`{"name":"Nube"}`))

	var got payload
	if err := DecodeJSON(recorder, request, &got); err != nil {
		t.Fatalf("DecodeJSON() error = %v", err)
	}
	if got.Name != "Nube" {
		t.Fatalf("Name = %q", got.Name)
	}

	request = httptest.NewRequest(http.MethodPost, "/", strings.NewReader(`{"name":"Nube"} {"name":"Otra"}`))
	if err := DecodeJSON(recorder, request, &got); err == nil {
		t.Fatal("DecodeJSON() error = nil, want error")
	}
}
