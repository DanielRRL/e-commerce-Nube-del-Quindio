package shipping

import (
	"errors"
	"testing"
)

func testZone() Zone {
	free := int64(2000000)
	return Zone{
		ID: "zone-1", Department: "Quindío", City: "Armenia",
		BaseFeeCOP: 25000, OversizeFeeCOP: 20000,
		FreeShippingFromCOP: &free, Active: true,
	}
}

func TestCalculateDelivery(t *testing.T) {
	quote, err := Calculate(testZone(), "delivery", []QuoteItem{
		{VariantID: "v1", ShippingClass: "standard", Quantity: 1, LineTotalCOP: 1450000},
	})
	if err != nil {
		t.Fatalf("Calculate() error = %v", err)
	}
	if quote.ShippingCOP != 25000 || quote.TotalCOP != 1475000 {
		t.Fatalf("quote = %+v", quote)
	}
}

func TestCalculateOversizeOnce(t *testing.T) {
	quote, err := Calculate(testZone(), "delivery", []QuoteItem{
		{VariantID: "v1", ShippingClass: "oversized", Quantity: 1, LineTotalCOP: 500000},
		{VariantID: "v2", ShippingClass: "split", Quantity: 1, LineTotalCOP: 500000},
	})
	if err != nil {
		t.Fatalf("Calculate() error = %v", err)
	}
	if quote.ShippingCOP != 45000 {
		t.Fatalf("shipping = %d, want 45000", quote.ShippingCOP)
	}
}

func TestCalculateFreeShipping(t *testing.T) {
	quote, err := Calculate(testZone(), "delivery", []QuoteItem{
		{VariantID: "v1", ShippingClass: "standard", Quantity: 1, LineTotalCOP: 2500000},
	})
	if err != nil {
		t.Fatalf("Calculate() error = %v", err)
	}
	if quote.ShippingCOP != 0 || !quote.FreeShippingApplied {
		t.Fatalf("quote = %+v", quote)
	}
}

func TestCalculatePickup(t *testing.T) {
	quote, err := Calculate(Zone{}, "pickup", []QuoteItem{
		{VariantID: "v1", ShippingClass: "oversized", Quantity: 1, LineTotalCOP: 1000000},
	})
	if err != nil {
		t.Fatalf("Calculate() error = %v", err)
	}
	if quote.ShippingCOP != 0 || quote.TotalCOP != 1000000 {
		t.Fatalf("quote = %+v", quote)
	}
}

func TestCalculateUnavailableZone(t *testing.T) {
	_, err := Calculate(Zone{}, "delivery", []QuoteItem{
		{VariantID: "v1", ShippingClass: "standard", Quantity: 1, LineTotalCOP: 1000000},
	})
	if !errors.Is(err, ErrZoneUnavailable) {
		t.Fatalf("Calculate() error = %v, want ErrZoneUnavailable", err)
	}
}
