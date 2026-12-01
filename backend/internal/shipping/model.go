package shipping

import "errors"

var (
	ErrZoneUnavailable = errors.New("shipping: zone unavailable")
	ErrNotFound        = errors.New("shipping: not found")
	ErrConflict        = errors.New("shipping: conflict")
)

type Zone struct {
	ID                  string `json:"id"`
	Department          string `json:"department"`
	City                string `json:"city"`
	ZoneName            string `json:"zone_name,omitempty"`
	BaseFeeCOP          int64  `json:"base_fee_cop"`
	OversizeFeeCOP      int64  `json:"oversize_fee_cop"`
	FreeShippingFromCOP *int64 `json:"free_shipping_from_cop,omitempty"`
	ETAText             string `json:"eta_text,omitempty"`
	Active              bool   `json:"active"`
	SortOrder           int    `json:"sort_order"`
}

type ZoneInput struct {
	Department          string `json:"department"`
	City                string `json:"city"`
	ZoneName            string `json:"zone_name"`
	BaseFeeCOP          int64  `json:"base_fee_cop"`
	OversizeFeeCOP      int64  `json:"oversize_fee_cop"`
	FreeShippingFromCOP *int64 `json:"free_shipping_from_cop"`
	ETAText             string `json:"eta_text"`
	Active              bool   `json:"active"`
	SortOrder           int    `json:"sort_order"`
}

type QuoteItem struct {
	VariantID     string `json:"variant_id"`
	ShippingClass string `json:"shipping_class"`
	Quantity      int    `json:"quantity"`
	LineTotalCOP  int64  `json:"line_total_cop"`
}

type Quote struct {
	SubtotalCOP         int64 `json:"subtotal_cop"`
	ShippingCOP         int64 `json:"shipping_cop"`
	FreeShippingApplied bool  `json:"free_shipping_applied"`
	TotalCOP            int64 `json:"total_cop"`
	Zone                *Zone `json:"zone,omitempty"`
}

// Calculate computes the shipping fee for a zone and cart.
func Calculate(zone Zone, fulfillmentType string, items []QuoteItem) (Quote, error) {
	var subtotal int64
	hasOversize := false
	for _, item := range items {
		if item.Quantity <= 0 || item.LineTotalCOP < 0 {
			return Quote{}, errors.New("shipping: invalid quote item")
		}
		subtotal += item.LineTotalCOP
		if item.ShippingClass == "oversized" || item.ShippingClass == "split" {
			hasOversize = true
		}
	}
	if fulfillmentType == "pickup" {
		return Quote{SubtotalCOP: subtotal, ShippingCOP: 0, TotalCOP: subtotal}, nil
	}
	if fulfillmentType != "delivery" {
		return Quote{}, errors.New("shipping: invalid fulfillment type")
	}
	if zone.ID == "" || !zone.Active {
		return Quote{}, ErrZoneUnavailable
	}

	shipping := zone.BaseFeeCOP
	if hasOversize {
		shipping += zone.OversizeFeeCOP
	}
	freeShipping := false
	if zone.FreeShippingFromCOP != nil && subtotal >= *zone.FreeShippingFromCOP {
		shipping = 0
		freeShipping = true
	}
	return Quote{
		SubtotalCOP:         subtotal,
		ShippingCOP:         shipping,
		FreeShippingApplied: freeShipping,
		TotalCOP:            subtotal + shipping,
		Zone:                &zone,
	}, nil
}
