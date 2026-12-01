package orders

import (
	"errors"
	"time"

	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/internal/shipping"
)

var (
	ErrNotFound           = errors.New("orders: not found")
	ErrOutOfStock         = errors.New("orders: out of stock")
	ErrZoneUnavailable    = errors.New("orders: zone unavailable")
	ErrStoreClosed        = errors.New("orders: store closed")
	ErrQuoteChanged       = errors.New("orders: quote changed")
	ErrPaymentUnavailable = errors.New("orders: payment method unavailable")
	ErrInvalidInput       = errors.New("orders: invalid input")
)

type Status string

const (
	StatusPendingConfirmation Status = "pending_confirmation"
	StatusConfirmed           Status = "confirmed"
	StatusPreparing           Status = "preparing"
	StatusReady               Status = "ready"
	StatusInTransit           Status = "in_transit"
	StatusDelivered           Status = "delivered"
	StatusCancelled           Status = "cancelled"
)

type PaymentStatus string

const (
	PaymentPending  PaymentStatus = "pending"
	PaymentPaid     PaymentStatus = "paid"
	PaymentPartial  PaymentStatus = "partial"
	PaymentRefunded PaymentStatus = "refunded"
)

type QuoteItemInput struct {
	VariantID string `json:"variant_id"`
	Quantity  int    `json:"quantity"`
}

type QuoteRequest struct {
	Items           []QuoteItemInput `json:"items"`
	FulfillmentType string           `json:"fulfillment_type"`
	DeliveryZoneID  string           `json:"delivery_zone_id"`
}

type QuoteComponent struct {
	VariantID     string `json:"variant_id"`
	Name          string `json:"name"`
	SKU           string `json:"sku"`
	Quantity      int    `json:"quantity"`
	UnitPriceCOP  int64  `json:"unit_price_cop"`
	StockQuantity int    `json:"-"`
	TrackStock    bool   `json:"-"`
	Active        bool   `json:"-"`
}

type QuoteItem struct {
	VariantID         string           `json:"variant_id"`
	ProductName       string           `json:"product_name"`
	VariantName       string           `json:"variant_name"`
	SKU               string           `json:"sku"`
	ProductSlug       string           `json:"product_slug"`
	Quantity          int              `json:"quantity"`
	UnitPriceCOP      int64            `json:"unit_price_cop"`
	LineTotalCOP      int64            `json:"line_total_cop"`
	Available         bool             `json:"available"`
	AvailableQuantity int              `json:"available_quantity"`
	IsBundle          bool             `json:"is_bundle"`
	ShippingClass     string           `json:"shipping_class"`
	Issue             string           `json:"issue,omitempty"`
	Components        []QuoteComponent `json:"components,omitempty"`
}

type Issue struct {
	Code      string `json:"code"`
	VariantID string `json:"variant_id"`
	Message   string `json:"message"`
}

type Quote struct {
	Items               []QuoteItem    `json:"items"`
	SubtotalCOP         int64          `json:"subtotal_cop"`
	ShippingCOP         int64          `json:"shipping_cop"`
	FreeShippingApplied bool           `json:"free_shipping_applied"`
	TotalCOP            int64          `json:"total_cop"`
	Zone                *shipping.Zone `json:"zone,omitempty"`
	Issues              []Issue        `json:"issues"`
}

type StockError struct {
	Issues []Issue
}

func (e *StockError) Error() string {
	return "orders: out of stock"
}

type QuoteChangedError struct {
	Quote Quote
}

func (e *QuoteChangedError) Error() string {
	return "orders: quote changed"
}

type CustomerInput struct {
	Name  string `json:"name"`
	Phone string `json:"phone"`
	Email string `json:"email"`
}

type ShippingInput struct {
	Department   string `json:"department"`
	City         string `json:"city"`
	Neighborhood string `json:"neighborhood"`
	Address      string `json:"address"`
	Notes        string `json:"notes"`
}

type UTMInput struct {
	Source   string `json:"source"`
	Medium   string `json:"medium"`
	Campaign string `json:"campaign"`
}

type CreateInput struct {
	IdempotencyKey   string           `json:"idempotency_key"`
	Items            []QuoteItemInput `json:"items"`
	FulfillmentType  string           `json:"fulfillment_type"`
	DeliveryZoneID   string           `json:"delivery_zone_id"`
	Customer         CustomerInput    `json:"customer"`
	Shipping         ShippingInput    `json:"shipping"`
	PaymentMethod    string           `json:"payment_method"`
	CustomerNotes    string           `json:"customer_notes"`
	ExpectedTotalCOP int64            `json:"expected_total_cop"`
	PrivacyAccepted  bool             `json:"privacy_accepted"`
	UTM              UTMInput         `json:"utm"`
	Website          string           `json:"website"`
}

type CreateResult struct {
	Order     Order
	Duplicate bool
}

type OrderItemComponent struct {
	ComponentVariantID *string `json:"component_variant_id,omitempty"`
	ComponentName      string  `json:"component_name"`
	ComponentSKU       string  `json:"component_sku"`
	Quantity           int     `json:"quantity"`
	UnitPriceCOP       int64   `json:"unit_price_cop"`
}

type OrderItem struct {
	ID           string               `json:"id"`
	VariantID    *string              `json:"variant_id,omitempty"`
	ProductName  string               `json:"product_name"`
	VariantName  string               `json:"variant_name"`
	SKU          string               `json:"sku"`
	Quantity     int                  `json:"quantity"`
	UnitPriceCOP int64                `json:"unit_price_cop"`
	LineTotalCOP int64                `json:"line_total_cop"`
	IsBundle     bool                 `json:"is_bundle"`
	Components   []OrderItemComponent `json:"components,omitempty"`
}

type Order struct {
	ID                   string        `json:"id"`
	OrderNumber          int64         `json:"order_number"`
	PublicToken          string        `json:"public_token,omitempty"`
	Status               Status        `json:"status"`
	PaymentStatus        PaymentStatus `json:"payment_status"`
	PaymentMethod        string        `json:"payment_method"`
	FulfillmentType      string        `json:"fulfillment_type"`
	CustomerName         string        `json:"customer_name"`
	CustomerPhone        string        `json:"customer_phone"`
	CustomerEmail        string        `json:"customer_email,omitempty"`
	ShippingDepartment   string        `json:"shipping_department,omitempty"`
	ShippingCity         string        `json:"shipping_city,omitempty"`
	ShippingNeighborhood string        `json:"shipping_neighborhood,omitempty"`
	ShippingAddress      string        `json:"shipping_address,omitempty"`
	ShippingNotes        string        `json:"shipping_notes,omitempty"`
	SubtotalCOP          int64         `json:"subtotal_cop"`
	ShippingCOP          int64         `json:"shipping_cop"`
	TotalCOP             int64         `json:"total_cop"`
	Items                []OrderItem   `json:"items"`
	CreatedAt            time.Time     `json:"created_at"`
	WhatsAppURL          string        `json:"whatsapp_url,omitempty"`
}
