package orders

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strconv"
	"strings"
	"testing"

	"github.com/google/uuid"
)

func newOrderHandler(t *testing.T) (*Handler, *Service, orderFixture) {
	t.Helper()
	service, fixture := newOrderService(t)
	return NewHandler(service), service, fixture
}

func TestHandlerQuoteAndCreate(t *testing.T) {
	handler, service, fixture := newOrderHandler(t)
	ctx := t.Context()
	quote, err := service.Quote(ctx, QuoteRequest{
		Items:           []QuoteItemInput{{VariantID: fixture.VariantID, Quantity: 1}},
		FulfillmentType: "delivery",
		DeliveryZoneID:  fixture.ZoneID,
	})
	if err != nil {
		t.Fatal(err)
	}

	quoteBody, _ := json.Marshal(map[string]any{
		"items":            []map[string]any{{"variant_id": fixture.VariantID, "quantity": 1}},
		"fulfillment_type": "delivery",
		"delivery_zone_id": fixture.ZoneID,
	})
	recorder := httptest.NewRecorder()
	handler.Quote(recorder, httptest.NewRequest(http.MethodPost, "/api/v1/checkout/quote", bytes.NewReader(quoteBody)))
	if recorder.Code != http.StatusOK {
		t.Fatalf("quote status = %d: %s", recorder.Code, recorder.Body.String())
	}

	createBody, _ := json.Marshal(map[string]any{
		"idempotency_key":    uuid.NewString(),
		"items":              []map[string]any{{"variant_id": fixture.VariantID, "quantity": 1}},
		"fulfillment_type":   "delivery",
		"delivery_zone_id":   fixture.ZoneID,
		"customer":           map[string]any{"name": "Laura Gómez", "phone": "3001234567"},
		"shipping":           map[string]any{"department": "Quindío", "city": "Armenia", "address": "Calle 10 # 20-30"},
		"payment_method":     "whatsapp",
		"expected_total_cop": quote.TotalCOP,
		"privacy_accepted":   true,
	})
	recorder = httptest.NewRecorder()
	handler.Create(recorder, httptest.NewRequest(http.MethodPost, "/api/v1/orders", bytes.NewReader(createBody)))
	if recorder.Code != http.StatusCreated {
		t.Fatalf("create status = %d: %s", recorder.Code, recorder.Body.String())
	}
	var order Order
	if err := json.Unmarshal(recorder.Body.Bytes(), &order); err != nil {
		t.Fatal(err)
	}

	recorder = httptest.NewRecorder()
	request := httptest.NewRequest(http.MethodGet, "/api/v1/orders/"+itoa(order.OrderNumber)+"?token="+order.PublicToken, nil)
	request.SetPathValue("number", itoa(order.OrderNumber))
	handler.GetPublic(recorder, request)
	if recorder.Code != http.StatusOK {
		t.Fatalf("public order status = %d: %s", recorder.Code, recorder.Body.String())
	}
	if got := recorder.Header().Get("Cache-Control"); got != "no-store" {
		t.Fatalf("Cache-Control = %q, want no-store", got)
	}
	if got := recorder.Header().Get("X-Robots-Tag"); !strings.Contains(got, "noindex") {
		t.Fatalf("X-Robots-Tag = %q, want noindex", got)
	}
	var public PublicOrder
	if err := json.Unmarshal(recorder.Body.Bytes(), &public); err != nil {
		t.Fatal(err)
	}
	if public.OrderNumber != order.OrderNumber {
		t.Fatalf("public order number = %d, want %d", public.OrderNumber, order.OrderNumber)
	}
}

func TestHandlerCreateOutOfStock(t *testing.T) {
	handler, service, fixture := newOrderHandler(t)
	ctx := t.Context()
	quote, _ := service.Quote(ctx, QuoteRequest{
		Items:           []QuoteItemInput{{VariantID: fixture.VariantID, Quantity: 4}},
		FulfillmentType: "delivery",
		DeliveryZoneID:  fixture.ZoneID,
	})
	body, _ := json.Marshal(map[string]any{
		"idempotency_key":    uuid.NewString(),
		"items":              []map[string]any{{"variant_id": fixture.VariantID, "quantity": 4}},
		"fulfillment_type":   "delivery",
		"delivery_zone_id":   fixture.ZoneID,
		"customer":           map[string]any{"name": "Laura", "phone": "3001234567"},
		"shipping":           map[string]any{"department": "Quindío", "city": "Armenia", "address": "Calle 10 # 20-30"},
		"payment_method":     "whatsapp",
		"expected_total_cop": quote.TotalCOP,
		"privacy_accepted":   true,
	})
	recorder := httptest.NewRecorder()
	handler.Create(recorder, httptest.NewRequest(http.MethodPost, "/api/v1/orders", bytes.NewReader(body)))
	if recorder.Code != http.StatusConflict {
		t.Fatalf("status = %d, want %d: %s", recorder.Code, http.StatusConflict, recorder.Body.String())
	}
}

func TestHandlerQuoteZoneUnavailable(t *testing.T) {
	handler, _, fixture := newOrderHandler(t)
	body, _ := json.Marshal(map[string]any{
		"items":            []map[string]any{{"variant_id": fixture.VariantID, "quantity": 1}},
		"fulfillment_type": "delivery",
		"delivery_zone_id": "00000000-0000-0000-0000-000000000000",
	})
	recorder := httptest.NewRecorder()
	handler.Quote(recorder, httptest.NewRequest(http.MethodPost, "/api/v1/checkout/quote", bytes.NewReader(body)))
	if recorder.Code != http.StatusUnprocessableEntity {
		t.Fatalf("status = %d, want %d", recorder.Code, http.StatusUnprocessableEntity)
	}
}

func itoa(value int64) string {
	return strconv.FormatInt(value, 10)
}
