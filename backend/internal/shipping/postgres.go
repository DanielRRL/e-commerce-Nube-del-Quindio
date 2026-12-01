package shipping

import (
	"context"
	"errors"
	"fmt"
	"strings"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Postgres struct {
	pool *pgxpool.Pool
}

func NewPostgres(pool *pgxpool.Pool) *Postgres {
	return &Postgres{pool: pool}
}

func (p *Postgres) ListActive(ctx context.Context) ([]Zone, error) {
	return p.list(ctx, true)
}

func (p *Postgres) ListAll(ctx context.Context) ([]Zone, error) {
	return p.list(ctx, false)
}

func (p *Postgres) Get(ctx context.Context, id string) (Zone, error) {
	var zone Zone
	err := p.pool.QueryRow(ctx, `
		SELECT id, department, city, COALESCE(zone_name, ''), base_fee_cop,
		       oversize_fee_cop, free_shipping_from_cop, COALESCE(eta_text, ''),
		       active, sort_order
		FROM delivery_zones WHERE id = $1
	`, id).Scan(&zone.ID, &zone.Department, &zone.City, &zone.ZoneName,
		&zone.BaseFeeCOP, &zone.OversizeFeeCOP, &zone.FreeShippingFromCOP,
		&zone.ETAText, &zone.Active, &zone.SortOrder)
	if errors.Is(err, pgx.ErrNoRows) {
		return Zone{}, ErrNotFound
	}
	if err != nil {
		return Zone{}, fmt.Errorf("get delivery zone: %w", err)
	}
	return zone, nil
}

func (p *Postgres) Create(ctx context.Context, input ZoneInput) (Zone, error) {
	var id string
	err := p.pool.QueryRow(ctx, `
		INSERT INTO delivery_zones
			(department, city, zone_name, base_fee_cop, oversize_fee_cop,
			 free_shipping_from_cop, eta_text, active, sort_order)
		VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
		RETURNING id
	`, input.Department, input.City, input.ZoneName, input.BaseFeeCOP,
		input.OversizeFeeCOP, input.FreeShippingFromCOP, input.ETAText,
		input.Active, input.SortOrder).Scan(&id)
	if isUniqueViolation(err) {
		return Zone{}, ErrConflict
	}
	if err != nil {
		return Zone{}, fmt.Errorf("create delivery zone: %w", err)
	}
	return p.Get(ctx, id)
}

func (p *Postgres) Update(ctx context.Context, id string, input ZoneInput) (Zone, error) {
	tag, err := p.pool.Exec(ctx, `
		UPDATE delivery_zones
		SET department = $1, city = $2, zone_name = $3, base_fee_cop = $4,
		    oversize_fee_cop = $5, free_shipping_from_cop = $6, eta_text = $7,
		    active = $8, sort_order = $9, updated_at = NOW()
		WHERE id = $10
	`, input.Department, input.City, input.ZoneName, input.BaseFeeCOP,
		input.OversizeFeeCOP, input.FreeShippingFromCOP, input.ETAText,
		input.Active, input.SortOrder, id)
	if isUniqueViolation(err) {
		return Zone{}, ErrConflict
	}
	if err != nil {
		return Zone{}, fmt.Errorf("update delivery zone: %w", err)
	}
	if tag.RowsAffected() == 0 {
		return Zone{}, ErrNotFound
	}
	return p.Get(ctx, id)
}

func (p *Postgres) Archive(ctx context.Context, id string) error {
	tag, err := p.pool.Exec(ctx, `UPDATE delivery_zones SET active = FALSE, updated_at = NOW() WHERE id = $1`, id)
	if err != nil {
		return fmt.Errorf("archive delivery zone: %w", err)
	}
	if tag.RowsAffected() == 0 {
		return ErrNotFound
	}
	return nil
}

func (p *Postgres) list(ctx context.Context, activeOnly bool) ([]Zone, error) {
	query := `
		SELECT id, department, city, COALESCE(zone_name, ''), base_fee_cop,
		       oversize_fee_cop, free_shipping_from_cop, COALESCE(eta_text, ''),
		       active, sort_order
		FROM delivery_zones
	`
	if activeOnly {
		query += " WHERE active = TRUE"
	}
	query += " ORDER BY sort_order, department, city"
	rows, err := p.pool.Query(ctx, query)
	if err != nil {
		return nil, fmt.Errorf("list delivery zones: %w", err)
	}
	defer rows.Close()
	zones := make([]Zone, 0)
	for rows.Next() {
		var zone Zone
		if err := rows.Scan(&zone.ID, &zone.Department, &zone.City, &zone.ZoneName,
			&zone.BaseFeeCOP, &zone.OversizeFeeCOP, &zone.FreeShippingFromCOP,
			&zone.ETAText, &zone.Active, &zone.SortOrder); err != nil {
			return nil, fmt.Errorf("scan delivery zone: %w", err)
		}
		zones = append(zones, zone)
	}
	return zones, rows.Err()
}

func isUniqueViolation(err error) bool {
	var pgErr *pgconn.PgError
	return errors.As(err, &pgErr) && pgErr.Code == "23505"
}

func normalizeZoneInput(input *ZoneInput) error {
	input.Department = strings.TrimSpace(input.Department)
	input.City = strings.TrimSpace(input.City)
	input.ZoneName = strings.TrimSpace(input.ZoneName)
	input.ETAText = strings.TrimSpace(input.ETAText)
	if input.Department == "" || input.City == "" {
		return fmt.Errorf("department and city are required")
	}
	if input.BaseFeeCOP < 0 || input.OversizeFeeCOP < 0 {
		return fmt.Errorf("fees must not be negative")
	}
	if input.FreeShippingFromCOP != nil && *input.FreeShippingFromCOP < 0 {
		return fmt.Errorf("free_shipping_from_cop must not be negative")
	}
	return nil
}
