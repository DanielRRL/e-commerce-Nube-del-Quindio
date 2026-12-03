package orders

import (
	"context"
	"errors"
	"strings"
	"sync"
	"testing"

	"github.com/google/uuid"
)

func createTestOrder(t *testing.T, service *Service, fixture orderFixture, quantity int) Order {
	t.Helper()
	return createTestOrderForVariant(t, service, fixture, fixture.VariantID, quantity)
}

func createTestOrderForVariant(t *testing.T, service *Service, fixture orderFixture, variantID string, quantity int) Order {
	t.Helper()
	ctx := context.Background()
	quote, err := service.Quote(ctx, QuoteRequest{
		Items:           []QuoteItemInput{{VariantID: variantID, Quantity: quantity}},
		FulfillmentType: "delivery",
		DeliveryZoneID:  fixture.ZoneID,
	})
	if err != nil {
		t.Fatal(err)
	}
	result, err := service.Create(ctx, CreateInput{
		IdempotencyKey:   uuid.NewString(),
		Items:            []QuoteItemInput{{VariantID: variantID, Quantity: quantity}},
		FulfillmentType:  "delivery",
		DeliveryZoneID:   fixture.ZoneID,
		Customer:         CustomerInput{Name: "Laura Gómez", Phone: "3001234567"},
		Shipping:         ShippingInput{Department: "Quindío", City: "Armenia", Address: "Calle 10 # 20-30"},
		PaymentMethod:    "whatsapp",
		ExpectedTotalCOP: quote.TotalCOP,
		PrivacyAccepted:  true,
	})
	if err != nil {
		t.Fatal(err)
	}
	return result.Order
}

func TestConfirmAndCancelOrder(t *testing.T) {
	service, fixture := newOrderService(t)
	ctx := context.Background()
	order := createTestOrder(t, service, fixture, 1)

	confirmed, err := service.UpdateStatus(ctx, order.ID, string(StatusConfirmed), "Confirmado", "")
	if err != nil {
		t.Fatalf("UpdateStatus(confirmed) error = %v", err)
	}
	if confirmed.Status != StatusConfirmed {
		t.Fatalf("confirmed = %+v", confirmed)
	}

	var stock int
	if err := service.pool.QueryRow(ctx, `SELECT stock_quantity FROM product_variants WHERE id = $1`, fixture.VariantID).Scan(&stock); err != nil {
		t.Fatal(err)
	}
	if stock != 2 {
		t.Fatalf("stock = %d, want 2", stock)
	}

	if _, err := service.UpdateStatus(ctx, order.ID, string(StatusConfirmed), "Again", ""); err != nil {
		t.Fatalf("idempotent confirm error = %v", err)
	}
	if err := service.pool.QueryRow(ctx, `SELECT stock_quantity FROM product_variants WHERE id = $1`, fixture.VariantID).Scan(&stock); err != nil {
		t.Fatal(err)
	}
	if stock != 2 {
		t.Fatalf("stock after duplicate confirm = %d, want 2", stock)
	}

	cancelled, err := service.UpdateStatus(ctx, order.ID, string(StatusCancelled), "Cancelado", "")
	if err != nil {
		t.Fatalf("UpdateStatus(cancelled) error = %v", err)
	}
	if cancelled.Status != StatusCancelled {
		t.Fatalf("status = %s", cancelled.Status)
	}
	if err := service.pool.QueryRow(ctx, `SELECT stock_quantity FROM product_variants WHERE id = $1`, fixture.VariantID).Scan(&stock); err != nil {
		t.Fatal(err)
	}
	if stock != 3 {
		t.Fatalf("stock after cancel = %d, want 3", stock)
	}
}

func TestConcurrentConfirmation(t *testing.T) {
	service, fixture := newOrderService(t)
	ctx := context.Background()
	first := createTestOrder(t, service, fixture, 2)
	second := createTestOrder(t, service, fixture, 2)

	var wg sync.WaitGroup
	results := make(chan error, 2)
	for _, id := range []string{first.ID, second.ID} {
		wg.Add(1)
		go func(orderID string) {
			defer wg.Done()
			_, err := service.UpdateStatus(ctx, orderID, string(StatusConfirmed), "Concurrente", "")
			results <- err
		}(id)
	}
	wg.Wait()
	close(results)

	success := 0
	conflicts := 0
	for err := range results {
		if err == nil {
			success++
			continue
		}
		var stockError *StockError
		if errors.As(err, &stockError) {
			conflicts++
		}
	}
	if success != 1 || conflicts != 1 {
		t.Fatalf("success = %d, conflicts = %d, want 1/1", success, conflicts)
	}

	var stock int
	if err := service.pool.QueryRow(ctx, `SELECT stock_quantity FROM product_variants WHERE id = $1`, fixture.VariantID).Scan(&stock); err != nil {
		t.Fatal(err)
	}
	if stock != 1 {
		t.Fatalf("stock = %d, want 1", stock)
	}
}

func TestAdminAuditForPaymentDeliveryAndNotes(t *testing.T) {
	service, fixture := newOrderService(t)
	ctx := context.Background()
	order := createTestOrder(t, service, fixture, 1)
	adminID := uuid.NewString()
	if _, err := service.pool.Exec(ctx, `
		INSERT INTO admin_users (id, email, password_hash, name)
		VALUES ($1, $2, 'test-hash', 'Audit Admin')
	`, adminID, adminID+"@example.com"); err != nil {
		t.Fatal(err)
	}

	if _, err := service.UpdatePayment(ctx, order.ID, "paid", "TRX-AUDIT", adminID); err != nil {
		t.Fatal(err)
	}
	if _, err := service.UpdateDelivery(ctx, order.ID, DeliveryInput{
		CustomerName:       "Laura Actualizada",
		CustomerPhone:      "3001234567",
		ShippingDepartment: "Quindío",
		ShippingCity:       "Armenia",
		ShippingAddress:    "Calle 11 # 30-40",
	}, adminID); err != nil {
		t.Fatal(err)
	}
	if _, err := service.UpdateNotes(ctx, order.ID, "Nota privada", adminID); err != nil {
		t.Fatal(err)
	}

	rows, err := service.pool.Query(ctx, `
		SELECT action, admin_user_id, metadata::text
		FROM admin_audit_events
		WHERE entity_type = 'order' AND entity_id = $1
		ORDER BY created_at
	`, order.ID)
	if err != nil {
		t.Fatal(err)
	}
	defer rows.Close()
	actions := make(map[string]bool)
	for rows.Next() {
		var action, metadata string
		var userID *string
		if err := rows.Scan(&action, &userID, &metadata); err != nil {
			t.Fatal(err)
		}
		if userID == nil || *userID != adminID {
			t.Fatalf("audit user = %v, want %s", userID, adminID)
		}
		if strings.Contains(metadata, "Calle 11") || strings.Contains(metadata, "3001234567") {
			t.Fatalf("audit metadata contains PII: %s", metadata)
		}
		actions[action] = true
	}
	if err := rows.Err(); err != nil {
		t.Fatal(err)
	}
	for _, action := range []string{"order.payment_updated", "order.delivery_updated", "order.notes_updated"} {
		if !actions[action] {
			t.Fatalf("missing audit action %q; got %+v", action, actions)
		}
	}
}

func TestCancelInTransitOrderIsRejected(t *testing.T) {
	service, fixture := newOrderService(t)
	ctx := context.Background()
	order := createTestOrder(t, service, fixture, 1)

	if _, err := service.UpdateStatus(ctx, order.ID, string(StatusConfirmed), "", ""); err != nil {
		t.Fatal(err)
	}
	for _, status := range []string{string(StatusPreparing), string(StatusReady), string(StatusInTransit)} {
		if _, err := service.UpdateStatus(ctx, order.ID, status, "", ""); err != nil {
			t.Fatalf("status %s error = %v", status, err)
		}
	}
	if _, err := service.UpdateStatus(ctx, order.ID, string(StatusCancelled), "No permitido", ""); !errors.Is(err, ErrInvalidTransition) {
		t.Fatalf("cancel in transit error = %v, want ErrInvalidTransition", err)
	}

	var stock int
	if err := service.pool.QueryRow(ctx, `SELECT stock_quantity FROM product_variants WHERE id = $1`, fixture.VariantID).Scan(&stock); err != nil {
		t.Fatal(err)
	}
	if stock != 2 {
		t.Fatalf("stock after rejected cancel = %d, want 2", stock)
	}
}

func TestConcurrentConfirmationLastUnit(t *testing.T) {
	service, fixture := newOrderService(t)
	ctx := context.Background()
	if _, err := service.pool.Exec(ctx, `UPDATE product_variants SET stock_quantity = 1 WHERE id = $1`, fixture.VariantID); err != nil {
		t.Fatal(err)
	}

	first := createTestOrder(t, service, fixture, 1)
	second := createTestOrder(t, service, fixture, 1)

	var wg sync.WaitGroup
	results := make(chan error, 2)
	for _, id := range []string{first.ID, second.ID} {
		wg.Add(1)
		go func(orderID string) {
			defer wg.Done()
			_, err := service.UpdateStatus(ctx, orderID, string(StatusConfirmed), "Concurrente", "")
			results <- err
		}(id)
	}
	wg.Wait()
	close(results)

	success := 0
	conflicts := 0
	for err := range results {
		if err == nil {
			success++
			continue
		}
		var stockError *StockError
		if errors.As(err, &stockError) {
			conflicts++
		}
	}
	if success != 1 || conflicts != 1 {
		t.Fatalf("success = %d, conflicts = %d, want 1/1", success, conflicts)
	}

	var stock, movements int
	if err := service.pool.QueryRow(ctx, `SELECT stock_quantity FROM product_variants WHERE id = $1`, fixture.VariantID).Scan(&stock); err != nil {
		t.Fatal(err)
	}
	if err := service.pool.QueryRow(ctx, `SELECT COUNT(*) FROM inventory_movements WHERE variant_id = $1 AND reason = 'sale'`, fixture.VariantID).Scan(&movements); err != nil {
		t.Fatal(err)
	}
	if stock != 0 || movements != 1 {
		t.Fatalf("stock = %d, sale movements = %d; want 0 and 1", stock, movements)
	}
}

func TestConcurrentConfirmationSharedBundleComponent(t *testing.T) {
	service, fixture := newOrderService(t)
	ctx := context.Background()

	first := createTestOrderForVariant(t, service, fixture, fixture.ComboID, 2)
	second := createTestOrderForVariant(t, service, fixture, fixture.ComboID, 2)

	var wg sync.WaitGroup
	results := make(chan error, 2)
	for _, id := range []string{first.ID, second.ID} {
		wg.Add(1)
		go func(orderID string) {
			defer wg.Done()
			_, err := service.UpdateStatus(ctx, orderID, string(StatusConfirmed), "Concurrente combo", "")
			results <- err
		}(id)
	}
	wg.Wait()
	close(results)

	success := 0
	conflicts := 0
	for err := range results {
		if err == nil {
			success++
			continue
		}
		var stockError *StockError
		if errors.As(err, &stockError) {
			conflicts++
		}
	}
	if success != 1 || conflicts != 1 {
		t.Fatalf("success = %d, conflicts = %d, want 1/1", success, conflicts)
	}

	var stock, movements int
	if err := service.pool.QueryRow(ctx, `SELECT stock_quantity FROM product_variants WHERE id = $1`, fixture.VariantID).Scan(&stock); err != nil {
		t.Fatal(err)
	}
	if err := service.pool.QueryRow(ctx, `SELECT COUNT(*) FROM inventory_movements WHERE variant_id = $1 AND reason = 'sale'`, fixture.VariantID).Scan(&movements); err != nil {
		t.Fatal(err)
	}
	if stock != 1 || movements != 1 {
		t.Fatalf("component stock = %d, sale movements = %d; want 1 and 1", stock, movements)
	}
}

func TestStatusPaymentDeliveryAndNotes(t *testing.T) {
	service, fixture := newOrderService(t)
	ctx := context.Background()
	order := createTestOrder(t, service, fixture, 1)

	if _, err := service.UpdateStatus(ctx, order.ID, string(StatusConfirmed), "", ""); err != nil {
		t.Fatal(err)
	}
	for _, status := range []string{string(StatusPreparing), string(StatusReady), string(StatusInTransit), string(StatusDelivered)} {
		if _, err := service.UpdateStatus(ctx, order.ID, status, "", ""); err != nil {
			t.Fatalf("status %s error = %v", status, err)
		}
	}
	if _, err := service.UpdateStatus(ctx, order.ID, string(StatusCancelled), "", ""); !errors.Is(err, ErrInvalidTransition) {
		t.Fatalf("cancel delivered error = %v, want ErrInvalidTransition", err)
	}

	paid, err := service.UpdatePayment(ctx, order.ID, "paid", "TRX-1", "")
	if err != nil {
		t.Fatalf("UpdatePayment() error = %v", err)
	}
	if paid.PaymentStatus != PaymentPaid {
		t.Fatalf("payment status = %s", paid.PaymentStatus)
	}

	delivery, err := service.UpdateDelivery(ctx, order.ID, DeliveryInput{
		CustomerName: "Laura Actualizada", CustomerPhone: "3001234567",
		ShippingDepartment: "Quindío", ShippingCity: "Armenia",
		ShippingAddress: "Calle 11 # 30-40",
	}, "")
	if err != nil {
		t.Fatalf("UpdateDelivery() error = %v", err)
	}
	if delivery.CustomerName != "Laura Actualizada" {
		t.Fatalf("name = %s", delivery.CustomerName)
	}

	noted, err := service.UpdateNotes(ctx, order.ID, "Nota interna", "")
	if err != nil {
		t.Fatalf("UpdateNotes() error = %v", err)
	}
	if noted.InternalNotes != "Nota interna" {
		t.Fatalf("notes = %s", noted.InternalNotes)
	}

	dashboard, err := service.Dashboard(ctx)
	if err != nil {
		t.Fatalf("Dashboard() error = %v", err)
	}
	if dashboard.OrdersToday < 1 || len(dashboard.RecentOrders) == 0 {
		t.Fatalf("dashboard = %+v", dashboard)
	}

	rows, err := service.ExportRows(ctx, AdminOrderFilter{})
	if err != nil {
		t.Fatalf("ExportRows() error = %v", err)
	}
	if len(rows) == 0 || rows[0].ItemsSummary == "" {
		t.Fatalf("export rows = %+v", rows)
	}
}
