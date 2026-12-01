package catalog

import (
	"context"
	"errors"
	"fmt"
	"strings"

	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/internal/platform"
	"github.com/jackc/pgx/v5"
)

func (s *AdminService) AdjustStock(ctx context.Context, variantID, mode string, quantity int, reason, note, adminID string) (Variant, error) {
	mode = strings.TrimSpace(mode)
	if mode != "delta" && mode != "set" {
		return Variant{}, fmt.Errorf("mode must be delta or set")
	}
	if quantity < 0 {
		return Variant{}, fmt.Errorf("quantity must not be negative")
	}
	if err := platform.ValidateEnum(reason, "purchase", "return", "adjustment", "damage"); err != nil {
		return Variant{}, fmt.Errorf("reason: %w", err)
	}
	if mode == "delta" && quantity == 0 {
		return Variant{}, fmt.Errorf("quantity must not be zero")
	}

	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return Variant{}, fmt.Errorf("begin stock transaction: %w", err)
	}
	defer func() { _ = tx.Rollback(ctx) }()

	var current int
	if err := tx.QueryRow(ctx, `SELECT stock_quantity FROM product_variants WHERE id = $1 FOR UPDATE`, variantID).Scan(&current); err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return Variant{}, ErrNotFound
		}
		return Variant{}, fmt.Errorf("lock variant stock: %w", err)
	}
	next := quantity
	if mode == "delta" {
		next = current + quantity
	}
	if next < 0 {
		return Variant{}, fmt.Errorf("stock cannot be negative")
	}
	delta := next - current
	if delta == 0 {
		return Variant{}, fmt.Errorf("stock does not change")
	}
	if _, err := tx.Exec(ctx, `UPDATE product_variants SET stock_quantity = $1, updated_at = NOW() WHERE id = $2`, next, variantID); err != nil {
		return Variant{}, fmt.Errorf("update variant stock: %w", err)
	}
	var userID any
	if adminID != "" {
		userID = adminID
	}
	if _, err := tx.Exec(ctx, `
		INSERT INTO inventory_movements
			(variant_id, delta, stock_after, reason, note, admin_user_id)
		VALUES ($1, $2, $3, $4, $5, $6)
	`, variantID, delta, next, reason, note, userID); err != nil {
		return Variant{}, fmt.Errorf("insert inventory movement: %w", err)
	}
	if err := tx.Commit(ctx); err != nil {
		return Variant{}, fmt.Errorf("commit stock transaction: %w", err)
	}
	return s.getVariant(ctx, variantID)
}

func (s *AdminService) ListMovements(ctx context.Context, variantID string) ([]InventoryMovement, error) {
	var exists int
	if err := s.pool.QueryRow(ctx, `SELECT COUNT(*) FROM product_variants WHERE id = $1`, variantID).Scan(&exists); err != nil {
		return nil, fmt.Errorf("check variant: %w", err)
	}
	if exists == 0 {
		return nil, ErrNotFound
	}
	rows, err := s.pool.Query(ctx, `
		SELECT id, variant_id, delta, stock_after, reason,
		       COALESCE(reference_type, ''), reference_id, COALESCE(note, ''),
		       admin_user_id, created_at
		FROM inventory_movements
		WHERE variant_id = $1
		ORDER BY created_at DESC
		LIMIT 200
	`, variantID)
	if err != nil {
		return nil, fmt.Errorf("list inventory movements: %w", err)
	}
	defer rows.Close()
	movements := make([]InventoryMovement, 0)
	for rows.Next() {
		var movement InventoryMovement
		if err := rows.Scan(&movement.ID, &movement.VariantID, &movement.Delta,
			&movement.StockAfter, &movement.Reason, &movement.ReferenceType,
			&movement.ReferenceID, &movement.Note, &movement.AdminUserID,
			&movement.CreatedAt); err != nil {
			return nil, fmt.Errorf("scan inventory movement: %w", err)
		}
		movements = append(movements, movement)
	}
	return movements, rows.Err()
}

func (s *AdminService) SetBundleComponents(ctx context.Context, bundleVariantID string, components []BundleComponentInput) error {
	if len(components) == 0 {
		return fmt.Errorf("a bundle must have at least one component")
	}

	var isBundle bool
	err := s.pool.QueryRow(ctx, `
		SELECT p.is_bundle
		FROM product_variants v
		JOIN products p ON p.id = v.product_id
		WHERE v.id = $1
	`, bundleVariantID).Scan(&isBundle)
	if errors.Is(err, pgx.ErrNoRows) {
		return ErrNotFound
	}
	if err != nil {
		return fmt.Errorf("check bundle variant: %w", err)
	}
	if !isBundle {
		return fmt.Errorf("variant is not a bundle")
	}

	seen := make(map[string]bool, len(components))
	for _, component := range components {
		if component.ComponentVariantID == bundleVariantID {
			return fmt.Errorf("bundle cannot contain itself")
		}
		if seen[component.ComponentVariantID] {
			return fmt.Errorf("duplicate component")
		}
		seen[component.ComponentVariantID] = true
		if component.Quantity <= 0 {
			return fmt.Errorf("component quantity must be greater than zero")
		}
		var componentIsBundle bool
		var active bool
		err := s.pool.QueryRow(ctx, `
			SELECT p.is_bundle, v.active
			FROM product_variants v
			JOIN products p ON p.id = v.product_id
			WHERE v.id = $1
		`, component.ComponentVariantID).Scan(&componentIsBundle, &active)
		if errors.Is(err, pgx.ErrNoRows) {
			return ErrNotFound
		}
		if err != nil {
			return fmt.Errorf("check component variant: %w", err)
		}
		if componentIsBundle {
			return fmt.Errorf("nested bundles are not allowed")
		}
		if !active {
			return fmt.Errorf("component variant is inactive")
		}
	}

	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return fmt.Errorf("begin bundle transaction: %w", err)
	}
	defer func() { _ = tx.Rollback(ctx) }()
	if _, err := tx.Exec(ctx, `DELETE FROM bundle_components WHERE bundle_variant_id = $1`, bundleVariantID); err != nil {
		return fmt.Errorf("clear bundle components: %w", err)
	}
	for _, component := range components {
		if _, err := tx.Exec(ctx, `
			INSERT INTO bundle_components (bundle_variant_id, component_variant_id, quantity)
			VALUES ($1, $2, $3)
		`, bundleVariantID, component.ComponentVariantID, component.Quantity); err != nil {
			return fmt.Errorf("insert bundle component: %w", err)
		}
	}
	if err := tx.Commit(ctx); err != nil {
		return fmt.Errorf("commit bundle transaction: %w", err)
	}
	return nil
}
