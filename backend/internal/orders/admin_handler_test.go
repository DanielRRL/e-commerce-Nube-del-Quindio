package orders

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestAdminHandlerOrderEndpoints(t *testing.T) {
	service, fixture := newOrderService(t)
	handler := NewAdminHandler(service)
	order := createTestOrder(t, service, fixture, 1)

	recorder := httptest.NewRecorder()
	handler.List(recorder, httptest.NewRequest(http.MethodGet, "/api/v1/admin/orders", nil))
	if recorder.Code != http.StatusOK {
		t.Fatalf("list status = %d", recorder.Code)
	}

	recorder = httptest.NewRecorder()
	request := httptest.NewRequest(http.MethodGet, "/api/v1/admin/orders/"+order.ID, nil)
	request.SetPathValue("id", order.ID)
	handler.Get(recorder, request)
	if recorder.Code != http.StatusOK {
		t.Fatalf("get status = %d: %s", recorder.Code, recorder.Body.String())
	}

	statusBody, _ := json.Marshal(map[string]any{"status": "confirmed", "note": "Confirmado"})
	recorder = httptest.NewRecorder()
	request = httptest.NewRequest(http.MethodPatch, "/api/v1/admin/orders/"+order.ID+"/status", bytes.NewReader(statusBody))
	request.SetPathValue("id", order.ID)
	handler.UpdateStatus(recorder, request)
	if recorder.Code != http.StatusOK {
		t.Fatalf("status update = %d: %s", recorder.Code, recorder.Body.String())
	}

	paymentBody, _ := json.Marshal(map[string]any{"status": "paid", "reference": "TRX-1"})
	recorder = httptest.NewRecorder()
	request = httptest.NewRequest(http.MethodPatch, "/api/v1/admin/orders/"+order.ID+"/payment", bytes.NewReader(paymentBody))
	request.SetPathValue("id", order.ID)
	handler.UpdatePayment(recorder, request)
	if recorder.Code != http.StatusOK {
		t.Fatalf("payment update = %d: %s", recorder.Code, recorder.Body.String())
	}

	deliveryBody, _ := json.Marshal(map[string]any{
		"customer_name": "Laura Actualizada", "customer_phone": "3001234567",
		"shipping_department": "Quindío", "shipping_city": "Armenia",
		"shipping_address": "Calle 11 # 30-40",
	})
	recorder = httptest.NewRecorder()
	request = httptest.NewRequest(http.MethodPatch, "/api/v1/admin/orders/"+order.ID+"/delivery", bytes.NewReader(deliveryBody))
	request.SetPathValue("id", order.ID)
	handler.UpdateDelivery(recorder, request)
	if recorder.Code != http.StatusOK {
		t.Fatalf("delivery update = %d: %s", recorder.Code, recorder.Body.String())
	}

	notesBody, _ := json.Marshal(map[string]any{"internal_notes": "Nota"})
	recorder = httptest.NewRecorder()
	request = httptest.NewRequest(http.MethodPatch, "/api/v1/admin/orders/"+order.ID+"/notes", bytes.NewReader(notesBody))
	request.SetPathValue("id", order.ID)
	handler.UpdateNotes(recorder, request)
	if recorder.Code != http.StatusOK {
		t.Fatalf("notes update = %d: %s", recorder.Code, recorder.Body.String())
	}

	recorder = httptest.NewRecorder()
	handler.ExportCSV(recorder, httptest.NewRequest(http.MethodGet, "/api/v1/admin/orders/export.csv", nil))
	if recorder.Code != http.StatusOK {
		t.Fatalf("csv status = %d", recorder.Code)
	}
	if !strings.Contains(recorder.Body.String(), "numero,fecha") {
		t.Fatalf("csv body = %s", recorder.Body.String())
	}

	recorder = httptest.NewRecorder()
	handler.Dashboard(recorder, httptest.NewRequest(http.MethodGet, "/api/v1/admin/dashboard", nil))
	if recorder.Code != http.StatusOK {
		t.Fatalf("dashboard status = %d", recorder.Code)
	}
}

func TestExportCSVNeutralizesFormulaCells(t *testing.T) {
	service, fixture := newOrderService(t)
	handler := NewAdminHandler(service)
	order := createTestOrder(t, service, fixture, 1)
	if _, err := service.UpdateDelivery(t.Context(), order.ID, DeliveryInput{
		CustomerName:       "=SUM(1,1)",
		CustomerPhone:      "3001234567",
		ShippingDepartment: "Quindío",
		ShippingCity:       "+Armenia",
		ShippingAddress:    "Calle 10 # 20-30",
	}, ""); err != nil {
		t.Fatal(err)
	}

	recorder := httptest.NewRecorder()
	handler.ExportCSV(recorder, httptest.NewRequest(http.MethodGet, "/api/v1/admin/orders/export.csv", nil))
	if recorder.Code != http.StatusOK {
		t.Fatalf("csv status = %d: %s", recorder.Code, recorder.Body.String())
	}
	body := recorder.Body.String()
	if !strings.HasPrefix(body, "\ufeff") {
		t.Fatal("csv is missing UTF-8 BOM")
	}
	for _, want := range []string{"'=SUM(1,1)", "'+Armenia"} {
		if !strings.Contains(body, want) {
			t.Fatalf("csv body does not contain %q: %s", want, body)
		}
	}
}
