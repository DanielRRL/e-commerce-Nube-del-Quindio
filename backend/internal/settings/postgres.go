package settings

import (
	"context"
	"errors"
	"fmt"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Postgres struct {
	pool *pgxpool.Pool
}

func NewPostgres(pool *pgxpool.Pool) *Postgres {
	return &Postgres{pool: pool}
}

func (p *Postgres) Get(ctx context.Context) (Store, error) {
	var store Store
	err := p.pool.QueryRow(ctx, `
		SELECT business_name, whatsapp_number, COALESCE(phone, ''), COALESCE(email, ''),
		       COALESCE(address, ''), city, department, COALESCE(opening_hours, ''),
		       COALESCE(instagram_url, ''), COALESCE(facebook_url, ''), COALESCE(tiktok_url, ''),
		       COALESCE(maps_url, ''), COALESCE(announcement, ''),
		       COALESCE(hero_title, ''), COALESCE(hero_subtitle, ''),
		       COALESCE(hero_cta_label, ''), COALESCE(hero_cta_url, ''),
		       accept_orders, COALESCE(closed_message, ''),
		       cash_on_delivery_enabled, transfer_enabled
		FROM store_settings
		WHERE id = 1
	`).Scan(
		&store.BusinessName, &store.WhatsAppNumber, &store.Phone, &store.Email,
		&store.Address, &store.City, &store.Department, &store.OpeningHours,
		&store.InstagramURL, &store.FacebookURL, &store.TikTokURL,
		&store.MapsURL, &store.Announcement, &store.HeroTitle, &store.HeroSubtitle,
		&store.HeroCTALabel, &store.HeroCTAURL, &store.AcceptOrders,
		&store.ClosedMessage, &store.CashOnDeliveryEnabled, &store.TransferEnabled,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return Store{}, ErrNotFound
	}
	if err != nil {
		return Store{}, fmt.Errorf("get store settings: %w", err)
	}
	return store, nil
}

func (p *Postgres) Update(ctx context.Context, store Store) (Store, error) {
	tag, err := p.pool.Exec(ctx, `
		UPDATE store_settings
		SET business_name = $1, whatsapp_number = $2, phone = $3, email = $4,
		    address = $5, city = $6, department = $7, opening_hours = $8,
		    instagram_url = $9, facebook_url = $10, tiktok_url = $11, maps_url = $12,
		    announcement = $13, hero_title = $14, hero_subtitle = $15,
		    hero_cta_label = $16, hero_cta_url = $17, accept_orders = $18,
		    closed_message = $19, cash_on_delivery_enabled = $20,
		    transfer_enabled = $21, updated_at = NOW()
		WHERE id = 1
	`, store.BusinessName, store.WhatsAppNumber, store.Phone, store.Email,
		store.Address, store.City, store.Department, store.OpeningHours,
		store.InstagramURL, store.FacebookURL, store.TikTokURL, store.MapsURL,
		store.Announcement, store.HeroTitle, store.HeroSubtitle, store.HeroCTALabel,
		store.HeroCTAURL, store.AcceptOrders, store.ClosedMessage,
		store.CashOnDeliveryEnabled, store.TransferEnabled)
	if err != nil {
		return Store{}, fmt.Errorf("update store settings: %w", err)
	}
	if tag.RowsAffected() == 0 {
		return Store{}, ErrNotFound
	}
	return p.Get(ctx)
}
