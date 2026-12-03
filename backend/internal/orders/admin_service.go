package orders

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/internal/platform"
	"github.com/jackc/pgx/v5"
)

func (s *Service) ListAdmin(ctx context.Context, filter AdminOrderFilter) (AdminOrderPage, error) {
	filter = filter.normalized()
	where := []string{"1 = 1"}
	args := make([]any, 0, 8)
	addArg := func(value any) string {
		args = append(args, value)
		return fmt.Sprintf("$%d", len(args))
	}
	if status := strings.TrimSpace(filter.Status); status != "" {
		where = append(where, fmt.Sprintf("status = %s", addArg(status)))
	}
	if query := strings.TrimSpace(filter.Query); query != "" {
		placeholder := addArg("%" + query + "%")
		where = append(where, fmt.Sprintf("(CAST(order_number AS TEXT) ILIKE %s OR unaccent(customer_name) ILIKE unaccent(%s) OR customer_phone ILIKE %s)", placeholder, placeholder, placeholder))
	}
	if filter.From != nil {
		where = append(where, fmt.Sprintf("created_at >= %s", addArg(*filter.From)))
	}
	if filter.To != nil {
		where = append(where, fmt.Sprintf("created_at < %s", addArg(*filter.To)))
	}
	offset := (filter.Page - 1) * filter.Limit
	limitPlaceholder := addArg(filter.Limit)
	offsetPlaceholder := addArg(offset)

	rows, err := s.pool.Query(ctx, fmt.Sprintf(`
		SELECT id, order_number, status, payment_status, payment_method,
		       customer_name, customer_phone, COALESCE(shipping_city, ''),
		       total_cop, created_at, COUNT(*) OVER() AS total
		FROM orders
		WHERE %s
		ORDER BY created_at DESC
		LIMIT %s OFFSET %s
	`, strings.Join(where, " AND "), limitPlaceholder, offsetPlaceholder), args...)
	if err != nil {
		return AdminOrderPage{}, fmt.Errorf("list admin orders: %w", err)
	}
	defer rows.Close()
	items := make([]AdminOrderSummary, 0)
	var total int64
	for rows.Next() {
		var item AdminOrderSummary
		if err := rows.Scan(&item.ID, &item.OrderNumber, &item.Status, &item.PaymentStatus,
			&item.PaymentMethod, &item.CustomerName, &item.CustomerPhone,
			&item.City, &item.TotalCOP, &item.CreatedAt, &total); err != nil {
			return AdminOrderPage{}, fmt.Errorf("scan admin order: %w", err)
		}
		items = append(items, item)
	}
	if err := rows.Err(); err != nil {
		return AdminOrderPage{}, err
	}
	page := AdminOrderPage{Items: items, Page: filter.Page, Limit: filter.Limit, Total: total}
	if page.Limit > 0 {
		page.TotalPages = int((page.Total + int64(page.Limit) - 1) / int64(page.Limit))
	}
	return page, nil
}

func (s *Service) ExportRows(ctx context.Context, filter AdminOrderFilter) ([]AdminOrderSummary, error) {
	filter.Page = 1
	filter.Limit = 1000
	page, err := s.ListAdmin(ctx, filter)
	if err != nil {
		return nil, err
	}
	rows, err := s.pool.Query(ctx, `
		SELECT o.id, COALESCE(string_agg(oi.product_name || ' x' || oi.quantity, '; ' ORDER BY oi.sort_order), '')
		FROM orders o
		LEFT JOIN order_items oi ON oi.order_id = o.id
		WHERE o.id = ANY($1)
		GROUP BY o.id
	`, orderIDs(page.Items))
	if err != nil {
		return nil, fmt.Errorf("load order item summaries: %w", err)
	}
	defer rows.Close()
	summaries := make(map[string]string, len(page.Items))
	for rows.Next() {
		var id, summary string
		if err := rows.Scan(&id, &summary); err != nil {
			return nil, err
		}
		summaries[id] = summary
	}
	for i := range page.Items {
		page.Items[i].ItemsSummary = summaries[page.Items[i].ID]
	}
	return page.Items, rows.Err()
}

func (s *Service) GetAdmin(ctx context.Context, id string) (AdminOrder, error) {
	order, err := s.GetByID(ctx, id)
	if err != nil {
		return AdminOrder{}, err
	}
	var admin AdminOrder
	admin.Order = order
	err = s.pool.QueryRow(ctx, `
		SELECT COALESCE(internal_notes, ''), COALESCE(customer_notes, ''),
		       COALESCE(payment_reference, ''), scheduled_delivery_date,
		       COALESCE(utm_source, ''), COALESCE(utm_medium, ''), COALESCE(utm_campaign, '')
		FROM orders WHERE id = $1
	`, id).Scan(&admin.InternalNotes, &admin.CustomerNotes, &admin.PaymentReference,
		&admin.ScheduledDeliveryDate, &admin.UTM.Source, &admin.UTM.Medium, &admin.UTM.Campaign)
	if err != nil {
		return AdminOrder{}, fmt.Errorf("get admin order details: %w", err)
	}
	history, err := s.loadStatusHistory(ctx, id)
	if err != nil {
		return AdminOrder{}, err
	}
	admin.StatusHistory = history
	return admin, nil
}

func (s *Service) UpdateStatus(ctx context.Context, id, status, note, adminID string) (AdminOrder, error) {
	if status == string(StatusConfirmed) {
		if err := s.confirmOrder(ctx, id, note, adminID); err != nil {
			return AdminOrder{}, err
		}
		return s.GetAdmin(ctx, id)
	}
	if status == string(StatusCancelled) {
		if err := s.cancelOrder(ctx, id, note, adminID); err != nil {
			return AdminOrder{}, err
		}
		return s.GetAdmin(ctx, id)
	}
	if err := validateStatusTransitionForAdmin(status); err != nil {
		return AdminOrder{}, err
	}

	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return AdminOrder{}, fmt.Errorf("begin order status transaction: %w", err)
	}
	defer func() { _ = tx.Rollback(ctx) }()
	var current string
	if err := tx.QueryRow(ctx, `SELECT status FROM orders WHERE id = $1 FOR UPDATE`, id).Scan(&current); err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return AdminOrder{}, ErrNotFound
		}
		return AdminOrder{}, fmt.Errorf("lock order status: %w", err)
	}
	if !isAllowedTransition(current, status) {
		return AdminOrder{}, ErrInvalidTransition
	}
	if _, err := tx.Exec(ctx, `
		UPDATE orders SET status = $1, updated_at = NOW(),
		       delivered_at = CASE WHEN $1 = 'delivered' THEN NOW() ELSE delivered_at END
		WHERE id = $2
	`, status, id); err != nil {
		return AdminOrder{}, fmt.Errorf("update order status: %w", err)
	}
	var userID any
	if adminID != "" {
		userID = adminID
	}
	if _, err := tx.Exec(ctx, `
		INSERT INTO order_status_history (order_id, from_status, to_status, note, admin_user_id)
		VALUES ($1, $2, $3, $4, $5)
	`, id, current, status, nullString(note), userID); err != nil {
		return AdminOrder{}, fmt.Errorf("insert status history: %w", err)
	}
	if err := tx.Commit(ctx); err != nil {
		return AdminOrder{}, fmt.Errorf("commit status: %w", err)
	}
	return s.GetAdmin(ctx, id)
}

func (s *Service) UpdatePayment(ctx context.Context, id, status, reference, adminID string) (AdminOrder, error) {
	if err := platform.ValidateEnum(status, "pending", "paid", "partial", "refunded"); err != nil {
		return AdminOrder{}, fmt.Errorf("payment status: %w", err)
	}
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return AdminOrder{}, fmt.Errorf("begin payment update: %w", err)
	}
	defer func() { _ = tx.Rollback(ctx) }()

	tag, err := tx.Exec(ctx, `
		UPDATE orders SET payment_status = $1, payment_reference = $2,
		       paid_at = CASE WHEN $1 = 'paid' THEN NOW() ELSE paid_at END,
		       updated_at = NOW()
		WHERE id = $3
	`, status, nullString(reference), id)
	if err != nil {
		return AdminOrder{}, fmt.Errorf("update payment: %w", err)
	}
	if tag.RowsAffected() == 0 {
		return AdminOrder{}, ErrNotFound
	}
	if err := insertOrderAudit(ctx, tx, adminID, "order.payment_updated", id, map[string]any{
		"status":    status,
		"reference": reference,
	}); err != nil {
		return AdminOrder{}, err
	}
	if err := tx.Commit(ctx); err != nil {
		return AdminOrder{}, fmt.Errorf("commit payment update: %w", err)
	}
	return s.GetAdmin(ctx, id)
}

func (s *Service) UpdateDelivery(ctx context.Context, id string, input DeliveryInput, adminID string) (AdminOrder, error) {
	phone, err := platform.NormalizePhoneCO(input.CustomerPhone)
	if err != nil {
		return AdminOrder{}, fmt.Errorf("customer phone: %w", err)
	}
	if err := platform.ValidateString(input.CustomerName, 2, 150); err != nil {
		return AdminOrder{}, fmt.Errorf("customer name: %w", err)
	}
	var scheduledDate *time.Time
	if input.ScheduledDeliveryDate != nil && strings.TrimSpace(*input.ScheduledDeliveryDate) != "" {
		parsed, err := time.Parse("2006-01-02", strings.TrimSpace(*input.ScheduledDeliveryDate))
		if err != nil {
			return AdminOrder{}, fmt.Errorf("scheduled delivery date must be YYYY-MM-DD")
		}
		scheduledDate = &parsed
	}
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return AdminOrder{}, fmt.Errorf("begin delivery update: %w", err)
	}
	defer func() { _ = tx.Rollback(ctx) }()

	tag, err := tx.Exec(ctx, `
		UPDATE orders SET customer_name = $1, customer_phone = $2,
		       shipping_department = $3, shipping_city = $4,
		       shipping_neighborhood = $5, shipping_address = $6,
		       shipping_notes = $7, scheduled_delivery_date = $8, updated_at = NOW()
		WHERE id = $9
	`, input.CustomerName, phone, nullString(input.ShippingDepartment), nullString(input.ShippingCity),
		nullString(input.ShippingNeighborhood), nullString(input.ShippingAddress),
		nullString(input.ShippingNotes), scheduledDate, id)
	if err != nil {
		return AdminOrder{}, fmt.Errorf("update delivery: %w", err)
	}
	if tag.RowsAffected() == 0 {
		return AdminOrder{}, ErrNotFound
	}
	if err := insertOrderAudit(ctx, tx, adminID, "order.delivery_updated", id, map[string]any{
		"fields": []string{"customer_name", "customer_phone", "shipping_department", "shipping_city", "shipping_neighborhood", "shipping_address", "shipping_notes", "scheduled_delivery_date"},
	}); err != nil {
		return AdminOrder{}, err
	}
	if err := tx.Commit(ctx); err != nil {
		return AdminOrder{}, fmt.Errorf("commit delivery update: %w", err)
	}
	return s.GetAdmin(ctx, id)
}

func (s *Service) UpdateNotes(ctx context.Context, id, notes, adminID string) (AdminOrder, error) {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return AdminOrder{}, fmt.Errorf("begin notes update: %w", err)
	}
	defer func() { _ = tx.Rollback(ctx) }()

	tag, err := tx.Exec(ctx, `UPDATE orders SET internal_notes = $1, updated_at = NOW() WHERE id = $2`, nullString(notes), id)
	if err != nil {
		return AdminOrder{}, fmt.Errorf("update notes: %w", err)
	}
	if tag.RowsAffected() == 0 {
		return AdminOrder{}, ErrNotFound
	}
	if err := insertOrderAudit(ctx, tx, adminID, "order.notes_updated", id, map[string]any{
		"notes_empty": strings.TrimSpace(notes) == "",
	}); err != nil {
		return AdminOrder{}, err
	}
	if err := tx.Commit(ctx); err != nil {
		return AdminOrder{}, fmt.Errorf("commit notes update: %w", err)
	}
	return s.GetAdmin(ctx, id)
}

func insertOrderAudit(ctx context.Context, tx pgx.Tx, adminID, action, orderID string, metadata map[string]any) error {
	var userID any
	if strings.TrimSpace(adminID) != "" {
		userID = adminID
	}
	raw, err := json.Marshal(metadata)
	if err != nil {
		return fmt.Errorf("encode admin audit metadata: %w", err)
	}
	if _, err := tx.Exec(ctx, `
		INSERT INTO admin_audit_events (admin_user_id, action, entity_type, entity_id, metadata)
		VALUES ($1, $2, 'order', $3, $4::jsonb)
	`, userID, action, orderID, string(raw)); err != nil {
		return fmt.Errorf("insert admin audit event: %w", err)
	}
	return nil
}

func (s *Service) Dashboard(ctx context.Context) (Dashboard, error) {
	var dashboard Dashboard
	err := s.pool.QueryRow(ctx, `
		SELECT
			COUNT(*) FILTER (WHERE created_at >= date_trunc('day', NOW() AT TIME ZONE 'America/Bogota') AT TIME ZONE 'America/Bogota'),
			COUNT(*) FILTER (WHERE status = 'pending_confirmation'),
			COUNT(*) FILTER (WHERE status = 'preparing'),
			COUNT(*) FILTER (WHERE status IN ('ready', 'in_transit')),
			COUNT(*) FILTER (WHERE created_at >= date_trunc('month', NOW() AT TIME ZONE 'America/Bogota') AT TIME ZONE 'America/Bogota'),
			COALESCE(SUM(total_cop) FILTER (WHERE status <> 'cancelled' AND created_at >= date_trunc('month', NOW() AT TIME ZONE 'America/Bogota') AT TIME ZONE 'America/Bogota'), 0)
		FROM orders
	`).Scan(&dashboard.OrdersToday, &dashboard.PendingConfirmation, &dashboard.Preparing,
		&dashboard.ReadyOrInTransit, &dashboard.OrdersMonth, &dashboard.RevenueMonthCOP)
	if err != nil {
		return Dashboard{}, fmt.Errorf("load dashboard: %w", err)
	}
	if err := s.pool.QueryRow(ctx, `
		SELECT COUNT(*) FROM product_variants v
		JOIN products p ON p.id = v.product_id
		WHERE v.active = TRUE AND p.status = 'active' AND v.track_stock = TRUE
		  AND v.stock_quantity <= v.low_stock_threshold
	`).Scan(&dashboard.LowStockCount); err != nil {
		return Dashboard{}, fmt.Errorf("load low stock count: %w", err)
	}
	recent, err := s.ListAdmin(ctx, AdminOrderFilter{Page: 1, Limit: 5})
	if err != nil {
		return Dashboard{}, err
	}
	dashboard.RecentOrders = recent.Items
	return dashboard, nil
}

func (s *Service) confirmOrder(ctx context.Context, id, note, adminID string) error {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return fmt.Errorf("begin confirm order: %w", err)
	}
	defer func() { _ = tx.Rollback(ctx) }()

	var current string
	var stockCommitted *time.Time
	if err := tx.QueryRow(ctx, `SELECT status, stock_committed_at FROM orders WHERE id = $1 FOR UPDATE`, id).Scan(&current, &stockCommitted); err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return ErrNotFound
		}
		return fmt.Errorf("lock order: %w", err)
	}
	if stockCommitted != nil {
		return nil
	}
	if current != string(StatusPendingConfirmation) {
		return ErrInvalidTransition
	}
	requirements, err := s.loadRequirements(ctx, tx, id)
	if err != nil {
		return err
	}
	ids := make([]string, 0, len(requirements))
	for variantID := range requirements {
		ids = append(ids, variantID)
	}
	rows, err := tx.Query(ctx, `
		SELECT id, stock_quantity, track_stock
		FROM product_variants WHERE id = ANY($1) ORDER BY id FOR UPDATE
	`, ids)
	if err != nil {
		return fmt.Errorf("lock order variants: %w", err)
	}
	type stockRow struct {
		id      string
		stock   int
		tracked bool
	}
	stockRows := make(map[string]stockRow, len(ids))
	for rows.Next() {
		var row stockRow
		if err := rows.Scan(&row.id, &row.stock, &row.tracked); err != nil {
			rows.Close()
			return fmt.Errorf("scan variant stock: %w", err)
		}
		stockRows[row.id] = row
	}
	if err := rows.Err(); err != nil {
		rows.Close()
		return err
	}
	rows.Close()

	issues := make([]Issue, 0)
	for variantID, quantity := range requirements {
		row, ok := stockRows[variantID]
		if !ok {
			issues = append(issues, Issue{Code: "OUT_OF_STOCK", VariantID: variantID, Message: "Variante no encontrada"})
			continue
		}
		if row.tracked && row.stock < quantity {
			issues = append(issues, Issue{Code: "OUT_OF_STOCK", VariantID: variantID, Message: "Stock insuficiente"})
		}
	}
	if len(issues) > 0 {
		return &StockError{Issues: issues}
	}
	var userID any
	if adminID != "" {
		userID = adminID
	}
	for variantID, quantity := range requirements {
		row := stockRows[variantID]
		if !row.tracked {
			continue
		}
		if _, err := tx.Exec(ctx, `UPDATE product_variants SET stock_quantity = stock_quantity - $1, updated_at = NOW() WHERE id = $2`, quantity, variantID); err != nil {
			return fmt.Errorf("decrement stock: %w", err)
		}
		if _, err := tx.Exec(ctx, `
			INSERT INTO inventory_movements
				(variant_id, delta, stock_after, reason, reference_type, reference_id, note, admin_user_id)
			VALUES ($1, $2, $3, 'sale', 'order', $4, 'Venta confirmada', $5)
		`, variantID, -quantity, row.stock-quantity, id, userID); err != nil {
			return fmt.Errorf("insert sale movement: %w", err)
		}
	}
	if _, err := tx.Exec(ctx, `
		UPDATE orders SET status = 'confirmed', stock_committed_at = NOW(),
		       confirmed_at = NOW(), updated_at = NOW() WHERE id = $1
	`, id); err != nil {
		return fmt.Errorf("confirm order: %w", err)
	}
	if _, err := tx.Exec(ctx, `
		INSERT INTO order_status_history (order_id, from_status, to_status, note, admin_user_id)
		VALUES ($1, 'pending_confirmation', 'confirmed', $2, $3)
	`, id, nullString(note), userID); err != nil {
		return fmt.Errorf("insert confirm history: %w", err)
	}
	if err := tx.Commit(ctx); err != nil {
		return fmt.Errorf("commit confirm order: %w", err)
	}
	return nil
}

func (s *Service) cancelOrder(ctx context.Context, id, note, adminID string) error {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return fmt.Errorf("begin cancel order: %w", err)
	}
	defer func() { _ = tx.Rollback(ctx) }()
	var current string
	var stockCommitted *time.Time
	if err := tx.QueryRow(ctx, `SELECT status, stock_committed_at FROM orders WHERE id = $1 FOR UPDATE`, id).Scan(&current, &stockCommitted); err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return ErrNotFound
		}
		return fmt.Errorf("lock cancel order: %w", err)
	}
	if current == string(StatusCancelled) {
		return nil
	}
	if !isAllowedTransition(current, string(StatusCancelled)) {
		return ErrInvalidTransition
	}
	var userID any
	if adminID != "" {
		userID = adminID
	}
	if stockCommitted != nil {
		requirements, err := s.loadRequirements(ctx, tx, id)
		if err != nil {
			return err
		}
		ids := make([]string, 0, len(requirements))
		for variantID := range requirements {
			ids = append(ids, variantID)
		}
		rows, err := tx.Query(ctx, `SELECT id, stock_quantity, track_stock FROM product_variants WHERE id = ANY($1) ORDER BY id FOR UPDATE`, ids)
		if err != nil {
			return fmt.Errorf("lock cancel variants: %w", err)
		}
		stocks := make(map[string]int, len(ids))
		tracked := make(map[string]bool, len(ids))
		for rows.Next() {
			var variantID string
			var stock int
			var isTracked bool
			if err := rows.Scan(&variantID, &stock, &isTracked); err != nil {
				rows.Close()
				return err
			}
			stocks[variantID] = stock
			tracked[variantID] = isTracked
		}
		rows.Close()
		for variantID, quantity := range requirements {
			if !tracked[variantID] {
				continue
			}
			if _, err := tx.Exec(ctx, `UPDATE product_variants SET stock_quantity = stock_quantity + $1, updated_at = NOW() WHERE id = $2`, quantity, variantID); err != nil {
				return fmt.Errorf("restock variant: %w", err)
			}
			if _, err := tx.Exec(ctx, `
				INSERT INTO inventory_movements
					(variant_id, delta, stock_after, reason, reference_type, reference_id, note, admin_user_id)
				VALUES ($1, $2, $3, 'return', 'order', $4, 'Pedido cancelado', $5)
			`, variantID, quantity, stocks[variantID]+quantity, id, userID); err != nil {
				return fmt.Errorf("insert return movement: %w", err)
			}
		}
	}
	if _, err := tx.Exec(ctx, `
		UPDATE orders SET status = 'cancelled', updated_at = NOW() WHERE id = $1
	`, id); err != nil {
		return fmt.Errorf("cancel order: %w", err)
	}
	if _, err := tx.Exec(ctx, `
		INSERT INTO order_status_history (order_id, from_status, to_status, note, admin_user_id)
		VALUES ($1, $2, 'cancelled', $3, $4)
	`, id, current, nullString(note), userID); err != nil {
		return fmt.Errorf("insert cancel history: %w", err)
	}
	if err := tx.Commit(ctx); err != nil {
		return fmt.Errorf("commit cancel order: %w", err)
	}
	return nil
}

func (s *Service) loadRequirements(ctx context.Context, tx pgx.Tx, orderID string) (map[string]int, error) {
	rows, err := tx.Query(ctx, `
		SELECT oi.is_bundle, oi.variant_id, oi.quantity,
		       oic.component_variant_id, oic.quantity
		FROM order_items oi
		LEFT JOIN order_item_components oic ON oic.order_item_id = oi.id
		WHERE oi.order_id = $1
	`, orderID)
	if err != nil {
		return nil, fmt.Errorf("load order requirements: %w", err)
	}
	defer rows.Close()
	requirements := make(map[string]int)
	for rows.Next() {
		var isBundle bool
		var variantID *string
		var quantity int
		var componentID *string
		var componentQuantity *int
		if err := rows.Scan(&isBundle, &variantID, &quantity, &componentID, &componentQuantity); err != nil {
			return nil, fmt.Errorf("scan order requirement: %w", err)
		}
		if isBundle {
			if componentID == nil || componentQuantity == nil {
				return nil, fmt.Errorf("bundle item without components")
			}
			requirements[*componentID] += quantity * *componentQuantity
		} else if variantID != nil {
			requirements[*variantID] += quantity
		}
	}
	return requirements, rows.Err()
}

func (s *Service) loadStatusHistory(ctx context.Context, orderID string) ([]OrderStatusHistory, error) {
	rows, err := s.pool.Query(ctx, `
		SELECT id, from_status, to_status, COALESCE(note, ''), admin_user_id, created_at
		FROM order_status_history WHERE order_id = $1 ORDER BY created_at
	`, orderID)
	if err != nil {
		return nil, fmt.Errorf("load status history: %w", err)
	}
	defer rows.Close()
	history := make([]OrderStatusHistory, 0)
	for rows.Next() {
		var item OrderStatusHistory
		if err := rows.Scan(&item.ID, &item.FromStatus, &item.ToStatus, &item.Note, &item.AdminUserID, &item.CreatedAt); err != nil {
			return nil, err
		}
		history = append(history, item)
	}
	return history, rows.Err()
}

func validateStatusTransitionForAdmin(status string) error {
	allowed := map[string]bool{"preparing": true, "ready": true, "in_transit": true, "delivered": true}
	if !allowed[status] {
		return fmt.Errorf("%w: status must be preparing, ready, in_transit or delivered", ErrInvalidTransition)
	}
	return nil
}

func isAllowedTransition(from, to string) bool {
	allowed := map[string]map[string]bool{
		"pending_confirmation": {"confirmed": true, "cancelled": true},
		"confirmed":            {"preparing": true, "cancelled": true},
		"preparing":            {"ready": true, "cancelled": true},
		"ready":                {"in_transit": true, "delivered": true, "cancelled": true},
		"in_transit":           {"delivered": true, "ready": true},
	}
	return allowed[from][to]
}

func orderIDs(items []AdminOrderSummary) []string {
	ids := make([]string, 0, len(items))
	for _, item := range items {
		ids = append(ids, item.ID)
	}
	return ids
}
