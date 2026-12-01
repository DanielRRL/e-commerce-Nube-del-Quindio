package catalog

import "time"

type InventoryMovement struct {
	ID            string    `json:"id"`
	VariantID     string    `json:"variant_id"`
	Delta         int       `json:"delta"`
	StockAfter    int       `json:"stock_after"`
	Reason        string    `json:"reason"`
	ReferenceType string    `json:"reference_type,omitempty"`
	ReferenceID   *string   `json:"reference_id,omitempty"`
	Note          string    `json:"note,omitempty"`
	AdminUserID   *string   `json:"admin_user_id,omitempty"`
	CreatedAt     time.Time `json:"created_at"`
}

type BundleComponentInput struct {
	ComponentVariantID string `json:"component_variant_id"`
	Quantity           int    `json:"quantity"`
}
