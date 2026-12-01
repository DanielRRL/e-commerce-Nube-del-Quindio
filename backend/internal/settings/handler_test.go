package settings

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/internal/testutil"
)

func TestHandlerGetAndUpdate(t *testing.T) {
	pool := testutil.DB(t)
	service := NewService(pool)
	handler := NewHandler(service)

	recorder := httptest.NewRecorder()
	handler.GetPublic(recorder, httptest.NewRequest(http.MethodGet, "/api/v1/store", nil))
	if recorder.Code != http.StatusOK {
		t.Fatalf("get status = %d, want %d", recorder.Code, http.StatusOK)
	}

	var store Store
	if err := json.Unmarshal(recorder.Body.Bytes(), &store); err != nil {
		t.Fatalf("decode store: %v", err)
	}
	store.BusinessName = "Nube Quindío Handler"
	body, _ := json.Marshal(store)
	recorder = httptest.NewRecorder()
	request := httptest.NewRequest(http.MethodPut, "/api/v1/admin/settings", bytes.NewReader(body))
	handler.Update(recorder, request)
	if recorder.Code != http.StatusOK {
		t.Fatalf("update status = %d, want %d: %s", recorder.Code, http.StatusOK, recorder.Body.String())
	}
	var updated Store
	if err := json.Unmarshal(recorder.Body.Bytes(), &updated); err != nil {
		t.Fatalf("decode updated store: %v", err)
	}
	if updated.BusinessName != "Nube Quindío Handler" {
		t.Fatalf("BusinessName = %q", updated.BusinessName)
	}
	_, _ = pool.Exec(request.Context(), `UPDATE store_settings SET business_name = 'Nube Quindío' WHERE id = 1`)
}

func TestHandlerRejectsInvalidEmail(t *testing.T) {
	pool := testutil.DB(t)
	handler := NewHandler(NewService(pool))
	store, err := handler.service.Get(t.Context())
	if err != nil {
		t.Fatal(err)
	}
	store.Email = "not-an-email"
	body, _ := json.Marshal(store)
	recorder := httptest.NewRecorder()
	handler.Update(recorder, httptest.NewRequest(http.MethodPut, "/api/v1/admin/settings", bytes.NewReader(body)))
	if recorder.Code != http.StatusBadRequest {
		t.Fatalf("status = %d, want %d", recorder.Code, http.StatusBadRequest)
	}
}
