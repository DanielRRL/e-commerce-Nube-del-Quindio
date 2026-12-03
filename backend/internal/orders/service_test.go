package orders

import (
	"context"
	"encoding/json"
	"errors"
	"strings"
	"testing"

	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/internal/settings"
	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/internal/shipping"
	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/internal/testutil"
	"github.com/google/uuid"
)

func newOrderService(t *testing.T) (*Service, orderFixture) {
	t.Helper()
	pool := testutil.DB(t)
	fixture := seedOrderFixture(t, pool)
	return NewService(pool, shipping.NewService(pool), settings.NewService(pool)), fixture
}

func TestQuote(t *testing.T) {
	service, fixture := newOrderService(t)
	ctx := context.Background()

	quote, err := service.Quote(ctx, QuoteRequest{
		Items:           []QuoteItemInput{{VariantID: fixture.VariantID, Quantity: 1}},
		FulfillmentType: "delivery",
		DeliveryZoneID:  fixture.ZoneID,
	})
	if err != nil {
		t.Fatalf("Quote() error = %v", err)
	}
	if quote.SubtotalCOP != 1450000 || quote.ShippingCOP != 25000 || quote.TotalCOP != 1475000 {
		t.Fatalf("quote = %+v", quote)
	}
	if len(quote.Issues) != 0 || !quote.Items[0].Available {
		t.Fatalf("quote items = %+v", quote.Items)
	}

	pickup, err := service.Quote(ctx, QuoteRequest{
		Items:           []QuoteItemInput{{VariantID: fixture.VariantID, Quantity: 1}},
		FulfillmentType: "pickup",
	})
	if err != nil {
		t.Fatalf("Quote(pickup) error = %v", err)
	}
	if pickup.ShippingCOP != 0 || pickup.TotalCOP != 1450000 {
		t.Fatalf("pickup = %+v", pickup)
	}

	bundle, err := service.Quote(ctx, QuoteRequest{
		Items:           []QuoteItemInput{{VariantID: fixture.ComboID, Quantity: 1}},
		FulfillmentType: "delivery",
		DeliveryZoneID:  fixture.ZoneID,
	})
	if err != nil {
		t.Fatalf("Quote(bundle) error = %v", err)
	}
	if len(bundle.Items[0].Components) != 1 || !bundle.Items[0].IsBundle {
		t.Fatalf("bundle item = %+v", bundle.Items[0])
	}
}

func TestCreateOrderAndIdempotency(t *testing.T) {
	service, fixture := newOrderService(t)
	ctx := context.Background()
	quote, err := service.Quote(ctx, QuoteRequest{
		Items:           []QuoteItemInput{{VariantID: fixture.VariantID, Quantity: 1}},
		FulfillmentType: "delivery",
		DeliveryZoneID:  fixture.ZoneID,
	})
	if err != nil {
		t.Fatal(err)
	}
	input := CreateInput{
		IdempotencyKey:   uuid.NewString(),
		Items:            []QuoteItemInput{{VariantID: fixture.VariantID, Quantity: 1}},
		FulfillmentType:  "delivery",
		DeliveryZoneID:   fixture.ZoneID,
		Customer:         CustomerInput{Name: "Laura Gómez", Phone: "3001234567", Email: "laura@example.com"},
		Shipping:         ShippingInput{Department: "Quindío", City: "Armenia", Address: "Calle 10 # 20-30"},
		PaymentMethod:    "whatsapp",
		ExpectedTotalCOP: quote.TotalCOP,
		PrivacyAccepted:  true,
		UTM:              UTMInput{Source: "instagram", Medium: "social", Campaign: "test"},
	}
	result, err := service.Create(ctx, input)
	if err != nil {
		t.Fatalf("Create() error = %v", err)
	}
	if result.Order.Status != StatusPendingConfirmation || result.Order.OrderNumber == 0 {
		t.Fatalf("order = %+v", result.Order)
	}
	if len(result.Order.Items) != 1 {
		t.Fatalf("items = %d", len(result.Order.Items))
	}
	if result.Order.WhatsAppURL == "" {
		t.Fatal("whatsapp URL missing")
	}

	duplicate, err := service.Create(ctx, input)
	if err != nil {
		t.Fatalf("Create(duplicate) error = %v", err)
	}
	if !duplicate.Duplicate || duplicate.Order.ID != result.Order.ID {
		t.Fatalf("duplicate = %+v", duplicate)
	}

	public, err := service.GetPublic(ctx, result.Order.OrderNumber, result.Order.PublicToken)
	if err != nil {
		t.Fatalf("GetPublic() error = %v", err)
	}
	if public.OrderNumber != result.Order.OrderNumber {
		t.Fatalf("public order number = %d, want %d", public.OrderNumber, result.Order.OrderNumber)
	}
	if public.CustomerName != "Laura G." {
		t.Fatalf("public customer name = %q, want masked value", public.CustomerName)
	}
	if public.CustomerPhone != "•••• 67" {
		t.Fatalf("public phone = %q, want masked value", public.CustomerPhone)
	}
	if public.WhatsAppURL == "" {
		t.Fatal("public whatsapp URL missing")
	}
	payload, err := json.Marshal(public)
	if err != nil {
		t.Fatal(err)
	}
	for _, forbidden := range []string{
		"laura@example.com",
		"Calle 10 # 20-30",
		"3001234567",
		"public_token",
		"customer_email",
		"shipping_address",
	} {
		if strings.Contains(string(payload), forbidden) {
			t.Fatalf("public order leaked %q: %s", forbidden, payload)
		}
	}

	var stock int
	if err := service.pool.QueryRow(ctx, `SELECT stock_quantity FROM product_variants WHERE id = $1`, fixture.VariantID).Scan(&stock); err != nil {
		t.Fatal(err)
	}
	if stock != 3 {
		t.Fatalf("stock = %d, want 3 (order creation must not decrement)", stock)
	}
}

func TestQuoteAggregatesDuplicateVariantLines(t *testing.T) {
	service, fixture := newOrderService(t)
	ctx := context.Background()

	quote, err := service.Quote(ctx, QuoteRequest{
		Items: []QuoteItemInput{
			{VariantID: fixture.VariantID, Quantity: 2},
			{VariantID: fixture.VariantID, Quantity: 2},
		},
		FulfillmentType: "delivery",
		DeliveryZoneID:  fixture.ZoneID,
	})
	if err != nil {
		t.Fatal(err)
	}
	if len(quote.Items) != 1 || quote.Items[0].Quantity != 4 {
		t.Fatalf("quote items = %+v, want one line of quantity 4", quote.Items)
	}
	if len(quote.Issues) != 1 || quote.Issues[0].Code != "OUT_OF_STOCK" {
		t.Fatalf("quote issues = %+v, want OUT_OF_STOCK", quote.Issues)
	}
}

func TestQuoteAggregatesBundleAndStandaloneDemand(t *testing.T) {
	service, fixture := newOrderService(t)
	ctx := context.Background()

	quote, err := service.Quote(ctx, QuoteRequest{
		Items: []QuoteItemInput{
			{VariantID: fixture.ComboID, Quantity: 2},
			{VariantID: fixture.VariantID, Quantity: 2},
		},
		FulfillmentType: "delivery",
		DeliveryZoneID:  fixture.ZoneID,
	})
	if err != nil {
		t.Fatal(err)
	}
	if len(quote.Issues) == 0 {
		t.Fatalf("quote = %+v, want an availability issue for shared component demand", quote)
	}
}

func TestCreateOrderOutOfStock(t *testing.T) {
	service, fixture := newOrderService(t)
	ctx := context.Background()
	quote, err := service.Quote(ctx, QuoteRequest{
		Items:           []QuoteItemInput{{VariantID: fixture.VariantID, Quantity: 4}},
		FulfillmentType: "delivery",
		DeliveryZoneID:  fixture.ZoneID,
	})
	if err != nil {
		t.Fatal(err)
	}
	_, err = service.Create(ctx, CreateInput{
		IdempotencyKey:   uuid.NewString(),
		Items:            []QuoteItemInput{{VariantID: fixture.VariantID, Quantity: 4}},
		FulfillmentType:  "delivery",
		DeliveryZoneID:   fixture.ZoneID,
		Customer:         CustomerInput{Name: "Laura", Phone: "3001234567"},
		Shipping:         ShippingInput{Department: "Quindío", City: "Armenia", Address: "Calle 10 # 20-30"},
		PaymentMethod:    "whatsapp",
		ExpectedTotalCOP: quote.TotalCOP,
		PrivacyAccepted:  true,
	})
	var stockError *StockError
	if !errors.As(err, &stockError) {
		t.Fatalf("Create(out of stock) error = %v, want StockError", err)
	}
}

func TestCreateOrderQuoteChanged(t *testing.T) {
	service, fixture := newOrderService(t)
	ctx := context.Background()
	_, err := service.Create(ctx, CreateInput{
		IdempotencyKey:   uuid.NewString(),
		Items:            []QuoteItemInput{{VariantID: fixture.VariantID, Quantity: 1}},
		FulfillmentType:  "delivery",
		DeliveryZoneID:   fixture.ZoneID,
		Customer:         CustomerInput{Name: "Laura", Phone: "3001234567"},
		Shipping:         ShippingInput{Department: "Quindío", City: "Armenia", Address: "Calle 10 # 20-30"},
		PaymentMethod:    "whatsapp",
		ExpectedTotalCOP: 1,
		PrivacyAccepted:  true,
	})
	var changed *QuoteChangedError
	if !errors.As(err, &changed) {
		t.Fatalf("Create(quote changed) error = %v, want QuoteChangedError", err)
	}
}

func TestCreateOrderPaymentUnavailable(t *testing.T) {
	service, fixture := newOrderService(t)
	ctx := context.Background()
	quote, _ := service.Quote(ctx, QuoteRequest{
		Items:           []QuoteItemInput{{VariantID: fixture.VariantID, Quantity: 1}},
		FulfillmentType: "delivery",
		DeliveryZoneID:  fixture.ZoneID,
	})
	_, err := service.Create(ctx, CreateInput{
		IdempotencyKey:   uuid.NewString(),
		Items:            []QuoteItemInput{{VariantID: fixture.VariantID, Quantity: 1}},
		FulfillmentType:  "delivery",
		DeliveryZoneID:   fixture.ZoneID,
		Customer:         CustomerInput{Name: "Laura", Phone: "3001234567"},
		Shipping:         ShippingInput{Department: "Quindío", City: "Armenia", Address: "Calle 10 # 20-30"},
		PaymentMethod:    "cash_on_delivery",
		ExpectedTotalCOP: quote.TotalCOP,
		PrivacyAccepted:  true,
	})
	if !errors.Is(err, ErrPaymentUnavailable) {
		t.Fatalf("Create(payment) error = %v, want ErrPaymentUnavailable", err)
	}
}

func TestCreateOrderBundle(t *testing.T) {
	service, fixture := newOrderService(t)
	ctx := context.Background()
	quote, err := service.Quote(ctx, QuoteRequest{
		Items:           []QuoteItemInput{{VariantID: fixture.ComboID, Quantity: 1}},
		FulfillmentType: "delivery",
		DeliveryZoneID:  fixture.ZoneID,
	})
	if err != nil {
		t.Fatal(err)
	}
	result, err := service.Create(ctx, CreateInput{
		IdempotencyKey:   uuid.NewString(),
		Items:            []QuoteItemInput{{VariantID: fixture.ComboID, Quantity: 1}},
		FulfillmentType:  "delivery",
		DeliveryZoneID:   fixture.ZoneID,
		Customer:         CustomerInput{Name: "Laura", Phone: "3001234567"},
		Shipping:         ShippingInput{Department: "Quindío", City: "Armenia", Address: "Calle 10 # 20-30"},
		PaymentMethod:    "whatsapp",
		ExpectedTotalCOP: quote.TotalCOP,
		PrivacyAccepted:  true,
	})
	if err != nil {
		t.Fatalf("Create(bundle) error = %v", err)
	}
	if !result.Order.Items[0].IsBundle || len(result.Order.Items[0].Components) != 1 {
		t.Fatalf("bundle order item = %+v", result.Order.Items[0])
	}
}
