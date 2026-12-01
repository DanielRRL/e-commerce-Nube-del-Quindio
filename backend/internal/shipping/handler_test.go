package shipping

import (
	"bytes"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/internal/testutil"
	"github.com/google/uuid"
)

func TestHandlerZoneEndpoints(t *testing.T) {
	pool := testutil.DB(t)
	handler := NewHandler(NewService(pool))

	recorder := httptest.NewRecorder()
	handler.ListPublic(recorder, httptest.NewRequest(http.MethodGet, "/api/v1/delivery-zones", nil))
	if recorder.Code != http.StatusOK {
		t.Fatalf("list status = %d", recorder.Code)
	}

	var payload struct {
		Data []Zone `json:"data"`
	}
	if err := json.Unmarshal(recorder.Body.Bytes(), &payload); err != nil {
		t.Fatal(err)
	}
	if len(payload.Data) == 0 {
		t.Fatal("expected zones")
	}

	city := fmt.Sprintf("Test-%s", uuid.NewString()[:8])
	body, _ := json.Marshal(ZoneInput{
		Department: "Quindío", City: city, BaseFeeCOP: 50000,
		OversizeFeeCOP: 30000, Active: true, SortOrder: 200,
	})
	recorder = httptest.NewRecorder()
	handler.Create(recorder, httptest.NewRequest(http.MethodPost, "/api/v1/admin/delivery-zones", bytes.NewReader(body)))
	if recorder.Code != http.StatusCreated {
		t.Fatalf("create status = %d: %s", recorder.Code, recorder.Body.String())
	}
	var zone Zone
	if err := json.Unmarshal(recorder.Body.Bytes(), &zone); err != nil {
		t.Fatal(err)
	}

	body, _ = json.Marshal(ZoneInput{
		Department: "Quindío", City: city, BaseFeeCOP: 55000,
		OversizeFeeCOP: 30000, Active: true, SortOrder: 201,
	})
	recorder = httptest.NewRecorder()
	request := httptest.NewRequest(http.MethodPut, "/api/v1/admin/delivery-zones/"+zone.ID, bytes.NewReader(body))
	request.SetPathValue("id", zone.ID)
	handler.Update(recorder, request)
	if recorder.Code != http.StatusOK {
		t.Fatalf("update status = %d: %s", recorder.Code, recorder.Body.String())
	}

	recorder = httptest.NewRecorder()
	request = httptest.NewRequest(http.MethodDelete, "/api/v1/admin/delivery-zones/"+zone.ID, nil)
	request.SetPathValue("id", zone.ID)
	handler.Archive(recorder, request)
	if recorder.Code != http.StatusNoContent {
		t.Fatalf("archive status = %d", recorder.Code)
	}
}
