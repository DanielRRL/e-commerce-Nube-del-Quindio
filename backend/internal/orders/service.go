package orders

import (
	"context"
	"errors"
	"fmt"
	"net/url"
	"strings"
	"time"

	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/internal/platform"
	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/internal/settings"
	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/internal/shipping"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Service struct {
	pool     *pgxpool.Pool
	shipping *shipping.Service
	settings *settings.Service
}

func NewService(pool *pgxpool.Pool, shippingService *shipping.Service, settingsService *settings.Service) *Service {
	return &Service{pool: pool, shipping: shippingService, settings: settingsService}
}

func (s *Service) Quote(ctx context.Context, request QuoteRequest) (Quote, error) {
	if len(request.Items) == 0 {
		return Quote{}, fmt.Errorf("%w: at least one item is required", ErrInvalidInput)
	}
	fulfillment := strings.TrimSpace(request.FulfillmentType)
	if fulfillment == "" {
		fulfillment = "delivery"
	}
	if fulfillment != "delivery" && fulfillment != "pickup" {
		return Quote{}, fmt.Errorf("%w: invalid fulfillment type", ErrInvalidInput)
	}

	store, err := s.settings.Get(ctx)
	if err != nil {
		return Quote{}, fmt.Errorf("load store settings: %w", err)
	}
	if !store.AcceptOrders {
		return Quote{}, ErrStoreClosed
	}

	ids := make([]string, 0, len(request.Items))
	quantities := make(map[string]int, len(request.Items))
	for _, item := range request.Items {
		if item.Quantity < 1 || item.Quantity > 10 {
			return Quote{}, fmt.Errorf("%w: quantity must be between 1 and 10", ErrInvalidInput)
		}
		if err := platform.ValidateUUID(item.VariantID); err != nil {
			return Quote{}, fmt.Errorf("%w: invalid variant", ErrInvalidInput)
		}
		if _, seen := quantities[item.VariantID]; !seen {
			ids = append(ids, item.VariantID)
		}
		quantities[item.VariantID] += item.Quantity
		if quantities[item.VariantID] > 10 {
			return Quote{}, fmt.Errorf("%w: total quantity per variant must be between 1 and 10", ErrInvalidInput)
		}
	}
	normalized := make([]QuoteItemInput, 0, len(ids))
	for _, variantID := range ids {
		normalized = append(normalized, QuoteItemInput{
			VariantID: variantID,
			Quantity:  quantities[variantID],
		})
	}

	variants, err := s.loadCheckoutVariants(ctx, ids)
	if err != nil {
		return Quote{}, err
	}
	bundleIDs := make([]string, 0)
	for _, variant := range variants {
		if variant.IsBundle {
			bundleIDs = append(bundleIDs, variant.ID)
		}
	}
	components, err := s.loadCheckoutComponents(ctx, bundleIDs)
	if err != nil {
		return Quote{}, err
	}

	quote := Quote{Items: make([]QuoteItem, 0, len(normalized)), Issues: make([]Issue, 0)}
	lines := make([]QuoteItem, 0, len(normalized))
	requirements := make(map[string]int)
	stock := make(map[string]int)
	tracked := make(map[string]bool)

	for _, input := range normalized {
		variant, ok := variants[input.VariantID]
		if !ok || !variant.Active {
			return Quote{}, fmt.Errorf("%w: variant not found", ErrInvalidInput)
		}
		item := QuoteItem{
			VariantID:     variant.ID,
			ProductName:   variant.ProductName,
			VariantName:   variant.Name,
			SKU:           variant.SKU,
			ProductSlug:   variant.ProductSlug,
			Quantity:      input.Quantity,
			UnitPriceCOP:  variant.PriceCOP,
			LineTotalCOP:  variant.PriceCOP * int64(input.Quantity),
			IsBundle:      variant.IsBundle,
			ShippingClass: variant.ShippingClass,
		}
		if variant.IsBundle {
			item.Components = components[variant.ID]
			if len(item.Components) == 0 {
				item.Issue = "BUNDLE_INCOMPLETE"
			}
			for _, component := range item.Components {
				if component.Quantity <= 0 {
					item.Issue = "BUNDLE_INVALID"
					continue
				}
				requirements[component.VariantID] += input.Quantity * component.Quantity
				stock[component.VariantID] = component.StockQuantity
				tracked[component.VariantID] = component.TrackStock
			}
		} else {
			requirements[variant.ID] += input.Quantity
			stock[variant.ID] = variant.StockQuantity
			tracked[variant.ID] = variant.TrackStock
		}
		lines = append(lines, item)
	}

	for _, item := range lines {
		if item.Issue != "" {
			quote.Issues = append(quote.Issues, Issue{Code: item.Issue, VariantID: item.VariantID, Message: item.Issue})
			quote.Items = append(quote.Items, item)
			quote.SubtotalCOP += item.LineTotalCOP
			continue
		}
		if item.IsBundle {
			minAvailable := -1
			allUntracked := true
			for _, component := range item.Components {
				if !tracked[component.VariantID] {
					continue
				}
				allUntracked = false
				available := stock[component.VariantID] / component.Quantity
				if minAvailable == -1 || available < minAvailable {
					minAvailable = available
				}
				if stock[component.VariantID] < requirements[component.VariantID] {
					item.Issue = "OUT_OF_STOCK"
				}
			}
			if allUntracked {
				item.Available = true
				item.AvailableQuantity = 0
			} else if item.Issue != "" {
				item.Available = false
				item.AvailableQuantity = minAvailable
			} else {
				item.Available = true
				item.AvailableQuantity = minAvailable
			}
		} else if !tracked[item.VariantID] {
			item.Available = true
			item.AvailableQuantity = 0
		} else if stock[item.VariantID] >= requirements[item.VariantID] {
			item.Available = true
			item.AvailableQuantity = stock[item.VariantID]
		} else {
			item.Available = false
			item.AvailableQuantity = stock[item.VariantID]
			item.Issue = "OUT_OF_STOCK"
		}
		if item.Issue != "" {
			quote.Issues = append(quote.Issues, Issue{Code: item.Issue, VariantID: item.VariantID, Message: item.Issue})
		}
		quote.Items = append(quote.Items, item)
		quote.SubtotalCOP += item.LineTotalCOP
	}

	shippingItems := make([]shipping.QuoteItem, 0, len(quote.Items))
	for _, item := range quote.Items {
		shippingItems = append(shippingItems, shipping.QuoteItem{
			VariantID:     item.VariantID,
			ShippingClass: item.ShippingClass,
			Quantity:      item.Quantity,
			LineTotalCOP:  item.LineTotalCOP,
		})
	}

	if fulfillment == "pickup" {
		shippingQuote, err := shipping.Calculate(shipping.Zone{}, "pickup", shippingItems)
		if err != nil {
			return Quote{}, err
		}
		quote.ShippingCOP = shippingQuote.ShippingCOP
		quote.TotalCOP = shippingQuote.TotalCOP
	} else {
		if strings.TrimSpace(request.DeliveryZoneID) == "" {
			return Quote{}, ErrZoneUnavailable
		}
		zone, err := s.shipping.Get(ctx, request.DeliveryZoneID)
		if errors.Is(err, shipping.ErrNotFound) {
			return Quote{}, ErrZoneUnavailable
		}
		if err != nil {
			return Quote{}, fmt.Errorf("load delivery zone: %w", err)
		}
		shippingQuote, err := shipping.Calculate(zone, "delivery", shippingItems)
		if err != nil {
			return Quote{}, ErrZoneUnavailable
		}
		quote.ShippingCOP = shippingQuote.ShippingCOP
		quote.FreeShippingApplied = shippingQuote.FreeShippingApplied
		quote.TotalCOP = shippingQuote.TotalCOP
		quote.Zone = shippingQuote.Zone
	}
	return quote, nil
}

func (s *Service) Create(ctx context.Context, input CreateInput) (CreateResult, error) {
	if input.Website != "" {
		return CreateResult{}, fmt.Errorf("%w: invalid form", ErrInvalidInput)
	}
	if !input.PrivacyAccepted {
		return CreateResult{}, fmt.Errorf("%w: privacy acceptance is required", ErrInvalidInput)
	}
	if err := platform.ValidateUUID(input.IdempotencyKey); err != nil {
		return CreateResult{}, fmt.Errorf("%w: invalid idempotency key", ErrInvalidInput)
	}
	if input.ExpectedTotalCOP <= 0 {
		return CreateResult{}, fmt.Errorf("%w: expected total is required", ErrInvalidInput)
	}
	if err := platform.ValidateString(input.Customer.Name, 2, 150); err != nil {
		return CreateResult{}, fmt.Errorf("%w: customer name", ErrInvalidInput)
	}
	phone, err := platform.NormalizePhoneCO(input.Customer.Phone)
	if err != nil {
		return CreateResult{}, fmt.Errorf("%w: customer phone", ErrInvalidInput)
	}
	if input.Customer.Email != "" {
		if err := platform.ValidateEmail(input.Customer.Email); err != nil {
			return CreateResult{}, fmt.Errorf("%w: customer email", ErrInvalidInput)
		}
	}
	fulfillment := input.FulfillmentType
	if fulfillment == "" {
		fulfillment = "delivery"
	}
	if fulfillment != "delivery" && fulfillment != "pickup" {
		return CreateResult{}, fmt.Errorf("%w: invalid fulfillment type", ErrInvalidInput)
	}
	if fulfillment == "delivery" {
		if err := platform.ValidateString(input.Shipping.Address, 8, 300); err != nil {
			return CreateResult{}, fmt.Errorf("%w: shipping address", ErrInvalidInput)
		}
	}
	if err := platform.ValidateEnum(input.PaymentMethod, "whatsapp", "transfer", "cash_on_delivery"); err != nil {
		return CreateResult{}, fmt.Errorf("%w: payment method", ErrInvalidInput)
	}

	var existingID string
	err = s.pool.QueryRow(ctx, `SELECT id FROM orders WHERE idempotency_key = $1`, input.IdempotencyKey).Scan(&existingID)
	if err == nil {
		order, err := s.GetByID(ctx, existingID)
		if err != nil {
			return CreateResult{}, err
		}
		return CreateResult{Order: order, Duplicate: true}, nil
	}
	if !errors.Is(err, pgx.ErrNoRows) {
		return CreateResult{}, fmt.Errorf("check idempotency: %w", err)
	}

	quote, err := s.Quote(ctx, QuoteRequest{
		Items:           input.Items,
		FulfillmentType: input.FulfillmentType,
		DeliveryZoneID:  input.DeliveryZoneID,
	})
	if err != nil {
		return CreateResult{}, err
	}
	if len(quote.Issues) > 0 {
		return CreateResult{}, &StockError{Issues: quote.Issues}
	}
	if quote.TotalCOP != input.ExpectedTotalCOP {
		return CreateResult{}, &QuoteChangedError{Quote: quote}
	}

	store, err := s.settings.Get(ctx)
	if err != nil {
		return CreateResult{}, fmt.Errorf("load store settings: %w", err)
	}
	switch input.PaymentMethod {
	case "transfer":
		if !store.TransferEnabled {
			return CreateResult{}, ErrPaymentUnavailable
		}
	case "cash_on_delivery":
		if !store.CashOnDeliveryEnabled {
			return CreateResult{}, ErrPaymentUnavailable
		}
	}

	var zoneID any
	if quote.Zone != nil {
		zoneID = quote.Zone.ID
	}
	var orderID string
	var orderNumber int64
	var publicToken string
	var createdAt time.Time

	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return CreateResult{}, fmt.Errorf("begin order transaction: %w", err)
	}
	defer func() { _ = tx.Rollback(ctx) }()

	err = tx.QueryRow(ctx, `
		INSERT INTO orders
			(idempotency_key, status, payment_status, payment_method,
			 fulfillment_type, customer_name, customer_phone, customer_email,
			 delivery_zone_id, shipping_department, shipping_city,
			 shipping_neighborhood, shipping_address, shipping_notes,
			 subtotal_cop, shipping_cop, total_cop, customer_notes,
			 utm_source, utm_medium, utm_campaign, privacy_accepted_at)
		VALUES ($1, 'pending_confirmation', 'pending', $2, $3, $4, $5, $6,
		        $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, NOW())
		RETURNING id, order_number, public_token, created_at
	`, input.IdempotencyKey, input.PaymentMethod, fulfillment, input.Customer.Name, phone,
		nullString(input.Customer.Email), zoneID, nullString(input.Shipping.Department),
		nullString(input.Shipping.City), nullString(input.Shipping.Neighborhood),
		nullString(input.Shipping.Address), nullString(input.Shipping.Notes),
		quote.SubtotalCOP, quote.ShippingCOP, quote.TotalCOP, nullString(input.CustomerNotes),
		nullString(input.UTM.Source), nullString(input.UTM.Medium), nullString(input.UTM.Campaign),
	).Scan(&orderID, &orderNumber, &publicToken, &createdAt)
	if isUniqueViolation(err) {
		var duplicateID string
		if findErr := s.pool.QueryRow(ctx, `SELECT id FROM orders WHERE idempotency_key = $1`, input.IdempotencyKey).Scan(&duplicateID); findErr == nil {
			order, getErr := s.GetByID(ctx, duplicateID)
			if getErr == nil {
				return CreateResult{Order: order, Duplicate: true}, nil
			}
		}
		return CreateResult{}, fmt.Errorf("duplicate order: %w", err)
	}
	if err != nil {
		return CreateResult{}, fmt.Errorf("insert order: %w", err)
	}

	for index, item := range quote.Items {
		var variantID any = item.VariantID
		var orderItemID string
		if err := tx.QueryRow(ctx, `
			INSERT INTO order_items
				(order_id, variant_id, product_name, variant_name, sku, product_slug,
				 quantity, unit_price_cop, line_total_cop, is_bundle, sort_order)
			VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
			RETURNING id
		`, orderID, variantID, item.ProductName, item.VariantName, item.SKU, item.ProductSlug,
			item.Quantity, item.UnitPriceCOP, item.LineTotalCOP, item.IsBundle, index).Scan(&orderItemID); err != nil {
			return CreateResult{}, fmt.Errorf("insert order item: %w", err)
		}
		for _, component := range item.Components {
			if _, err := tx.Exec(ctx, `
				INSERT INTO order_item_components
					(order_item_id, component_variant_id, component_name, component_sku, quantity, unit_price_cop)
				VALUES ($1,$2,$3,$4,$5,$6)
			`, orderItemID, component.VariantID, component.Name, component.SKU,
				component.Quantity, component.UnitPriceCOP); err != nil {
				return CreateResult{}, fmt.Errorf("insert order component: %w", err)
			}
		}
	}
	if _, err := tx.Exec(ctx, `
		INSERT INTO order_status_history (order_id, from_status, to_status, note)
		VALUES ($1, NULL, 'pending_confirmation', 'Pedido creado desde la tienda')
	`, orderID); err != nil {
		return CreateResult{}, fmt.Errorf("insert order history: %w", err)
	}
	if err := tx.Commit(ctx); err != nil {
		return CreateResult{}, fmt.Errorf("commit order: %w", err)
	}

	order, err := s.GetByID(ctx, orderID)
	if err != nil {
		return CreateResult{}, err
	}
	order.WhatsAppURL = buildWhatsAppURL(store, order)
	return CreateResult{Order: order}, nil
}

func (s *Service) GetByID(ctx context.Context, id string) (Order, error) {
	var order Order
	err := s.pool.QueryRow(ctx, `
		SELECT id, order_number, public_token, status, payment_status, payment_method,
		       fulfillment_type, customer_name, customer_phone, COALESCE(customer_email, ''),
		       COALESCE(shipping_department, ''), COALESCE(shipping_city, ''),
		       COALESCE(shipping_neighborhood, ''), COALESCE(shipping_address, ''),
		       COALESCE(shipping_notes, ''), subtotal_cop, shipping_cop, total_cop, created_at
		FROM orders WHERE id = $1
	`, id).Scan(&order.ID, &order.OrderNumber, &order.PublicToken, &order.Status,
		&order.PaymentStatus, &order.PaymentMethod, &order.FulfillmentType,
		&order.CustomerName, &order.CustomerPhone, &order.CustomerEmail,
		&order.ShippingDepartment, &order.ShippingCity, &order.ShippingNeighborhood,
		&order.ShippingAddress, &order.ShippingNotes, &order.SubtotalCOP,
		&order.ShippingCOP, &order.TotalCOP, &order.CreatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return Order{}, ErrNotFound
	}
	if err != nil {
		return Order{}, fmt.Errorf("get order: %w", err)
	}
	items, err := s.loadOrderItems(ctx, order.ID)
	if err != nil {
		return Order{}, err
	}
	order.Items = items
	return order, nil
}

func (s *Service) GetPublic(ctx context.Context, orderNumber int64, token string) (PublicOrder, error) {
	if err := platform.ValidateUUID(token); err != nil {
		return PublicOrder{}, ErrNotFound
	}

	var order PublicOrder
	var id, customerName, customerPhone string
	err := s.pool.QueryRow(ctx, `
		SELECT id, order_number, status, payment_status, payment_method,
		       fulfillment_type, customer_name, customer_phone,
		       COALESCE(shipping_city, ''), COALESCE(shipping_neighborhood, ''),
		       subtotal_cop, shipping_cop, total_cop, created_at
		FROM orders
		WHERE order_number = $1 AND public_token = $2
	`, orderNumber, token).Scan(
		&id, &order.OrderNumber, &order.Status, &order.PaymentStatus,
		&order.PaymentMethod, &order.FulfillmentType, &customerName,
		&customerPhone, &order.ShippingCity, &order.ShippingNeighborhood,
		&order.SubtotalCOP, &order.ShippingCOP, &order.TotalCOP, &order.CreatedAt,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return PublicOrder{}, ErrNotFound
	}
	if err != nil {
		return PublicOrder{}, fmt.Errorf("find public order: %w", err)
	}

	order.CustomerName = maskName(customerName)
	order.CustomerPhone = maskPhone(customerPhone)

	items, err := s.loadOrderItems(ctx, id)
	if err != nil {
		return PublicOrder{}, err
	}
	order.Items = make([]PublicOrderItem, 0, len(items))
	for _, item := range items {
		publicItem := PublicOrderItem{
			ProductName:  item.ProductName,
			VariantName:  item.VariantName,
			SKU:          item.SKU,
			Quantity:     item.Quantity,
			UnitPriceCOP: item.UnitPriceCOP,
			LineTotalCOP: item.LineTotalCOP,
			IsBundle:     item.IsBundle,
		}
		for _, component := range item.Components {
			publicItem.Components = append(publicItem.Components, PublicOrderComponent{
				ComponentName: component.ComponentName,
				ComponentSKU:  component.ComponentSKU,
				Quantity:      component.Quantity,
				UnitPriceCOP:  component.UnitPriceCOP,
			})
		}
		order.Items = append(order.Items, publicItem)
	}

	store, err := s.settings.Get(ctx)
	if err == nil {
		order.WhatsAppURL = buildWhatsAppURL(store, Order{
			OrderNumber: order.OrderNumber,
			TotalCOP:    order.TotalCOP,
		})
	}
	return order, nil
}

func maskName(value string) string {
	fields := strings.Fields(value)
	if len(fields) == 0 {
		return ""
	}
	if len(fields) == 1 {
		return fields[0]
	}
	last := []rune(fields[len(fields)-1])
	if len(last) == 0 {
		return fields[0]
	}
	return fields[0] + " " + string(last[:1]) + "."
}

func maskPhone(value string) string {
	digits := make([]rune, 0, len(value))
	for _, char := range value {
		if char >= '0' && char <= '9' {
			digits = append(digits, char)
		}
	}
	if len(digits) < 4 {
		return "••••"
	}
	return "•••• " + string(digits[len(digits)-2:])
}

func (s *Service) findByOrderNumber(ctx context.Context, orderNumber int64) (Order, error) {
	var id string
	if err := s.pool.QueryRow(ctx, `SELECT id FROM orders WHERE order_number = $1`, orderNumber).Scan(&id); err != nil {
		return Order{}, err
	}
	return s.GetByID(ctx, id)
}

func (s *Service) loadOrderItems(ctx context.Context, orderID string) ([]OrderItem, error) {
	rows, err := s.pool.Query(ctx, `
		SELECT id, variant_id, product_name, variant_name, sku, quantity,
		       unit_price_cop, line_total_cop, is_bundle
		FROM order_items WHERE order_id = $1 ORDER BY sort_order, id
	`, orderID)
	if err != nil {
		return nil, fmt.Errorf("load order items: %w", err)
	}
	defer rows.Close()
	items := make([]OrderItem, 0)
	for rows.Next() {
		var item OrderItem
		if err := rows.Scan(&item.ID, &item.VariantID, &item.ProductName, &item.VariantName,
			&item.SKU, &item.Quantity, &item.UnitPriceCOP, &item.LineTotalCOP, &item.IsBundle); err != nil {
			return nil, fmt.Errorf("scan order item: %w", err)
		}
		items = append(items, item)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	for i := range items {
		components, err := s.loadOrderItemComponents(ctx, items[i].ID)
		if err != nil {
			return nil, err
		}
		items[i].Components = components
	}
	return items, nil
}

func (s *Service) loadOrderItemComponents(ctx context.Context, itemID string) ([]OrderItemComponent, error) {
	rows, err := s.pool.Query(ctx, `
		SELECT component_variant_id, component_name, component_sku, quantity, unit_price_cop
		FROM order_item_components WHERE order_item_id = $1
	`, itemID)
	if err != nil {
		return nil, fmt.Errorf("load order components: %w", err)
	}
	defer rows.Close()
	components := make([]OrderItemComponent, 0)
	for rows.Next() {
		var component OrderItemComponent
		if err := rows.Scan(&component.ComponentVariantID, &component.ComponentName,
			&component.ComponentSKU, &component.Quantity, &component.UnitPriceCOP); err != nil {
			return nil, fmt.Errorf("scan order component: %w", err)
		}
		components = append(components, component)
	}
	return components, rows.Err()
}

type checkoutVariant struct {
	ID            string
	SKU           string
	Name          string
	ProductName   string
	ProductSlug   string
	PriceCOP      int64
	StockQuantity int
	TrackStock    bool
	ShippingClass string
	Active        bool
	IsBundle      bool
}

func (s *Service) loadCheckoutVariants(ctx context.Context, ids []string) (map[string]checkoutVariant, error) {
	rows, err := s.pool.Query(ctx, `
		SELECT v.id, v.sku, v.name, p.name, p.slug, v.price_cop,
		       v.stock_quantity, v.track_stock, v.shipping_class, v.active, p.is_bundle
		FROM product_variants v
		JOIN products p ON p.id = v.product_id
		WHERE v.id = ANY($1) AND p.status = 'active'
	`, ids)
	if err != nil {
		return nil, fmt.Errorf("load checkout variants: %w", err)
	}
	defer rows.Close()
	variants := make(map[string]checkoutVariant, len(ids))
	for rows.Next() {
		var variant checkoutVariant
		if err := rows.Scan(&variant.ID, &variant.SKU, &variant.Name, &variant.ProductName,
			&variant.ProductSlug, &variant.PriceCOP, &variant.StockQuantity,
			&variant.TrackStock, &variant.ShippingClass, &variant.Active, &variant.IsBundle); err != nil {
			return nil, fmt.Errorf("scan checkout variant: %w", err)
		}
		variants[variant.ID] = variant
	}
	return variants, rows.Err()
}

func (s *Service) loadCheckoutComponents(ctx context.Context, bundleIDs []string) (map[string][]QuoteComponent, error) {
	result := make(map[string][]QuoteComponent, len(bundleIDs))
	if len(bundleIDs) == 0 {
		return result, nil
	}
	rows, err := s.pool.Query(ctx, `
		SELECT bc.bundle_variant_id, bc.component_variant_id, cv.name, cv.sku,
		       bc.quantity, cv.price_cop, cv.stock_quantity, cv.track_stock, cv.active
		FROM bundle_components bc
		JOIN product_variants cv ON cv.id = bc.component_variant_id
		WHERE bc.bundle_variant_id = ANY($1)
		ORDER BY bc.bundle_variant_id, cv.name
	`, bundleIDs)
	if err != nil {
		return nil, fmt.Errorf("load checkout components: %w", err)
	}
	defer rows.Close()
	for rows.Next() {
		var bundleID string
		var component QuoteComponent
		if err := rows.Scan(&bundleID, &component.VariantID, &component.Name, &component.SKU,
			&component.Quantity, &component.UnitPriceCOP, &component.StockQuantity,
			&component.TrackStock, &component.Active); err != nil {
			return nil, fmt.Errorf("scan checkout component: %w", err)
		}
		if !component.Active {
			return nil, fmt.Errorf("%w: inactive bundle component", ErrInvalidInput)
		}
		result[bundleID] = append(result[bundleID], component)
	}
	return result, rows.Err()
}

func buildWhatsAppURL(store settings.Store, order Order) string {
	message := fmt.Sprintf("Hola, acabo de crear el pedido #%d en %s. Total: $%d. Quiero confirmar disponibilidad y entrega.", order.OrderNumber, store.BusinessName, order.TotalCOP)
	return "https://wa.me/" + digitsOnly(store.WhatsAppNumber) + "?text=" + url.QueryEscape(message)
}

func digitsOnly(value string) string {
	var builder strings.Builder
	for _, r := range value {
		if r >= '0' && r <= '9' {
			builder.WriteRune(r)
		}
	}
	return builder.String()
}

func nullString(value string) any {
	value = strings.TrimSpace(value)
	if value == "" {
		return nil
	}
	return value
}

func isUniqueViolation(err error) bool {
	if err == nil {
		return false
	}
	return strings.Contains(err.Error(), "SQLSTATE 23505")
}
