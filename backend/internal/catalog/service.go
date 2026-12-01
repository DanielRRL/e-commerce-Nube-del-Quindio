package catalog

import (
	"context"

	"github.com/jackc/pgx/v5/pgxpool"
)

type Service struct {
	postgres *Postgres
}

func NewService(pool *pgxpool.Pool) *Service {
	return &Service{postgres: NewPostgres(pool)}
}

func (s *Service) ListCategories(ctx context.Context) ([]Category, error) {
	return s.postgres.ListCategories(ctx)
}

func (s *Service) ListProducts(ctx context.Context, filter ListFilter) (ProductPage, error) {
	return s.postgres.ListProducts(ctx, filter)
}

func (s *Service) GetProduct(ctx context.Context, slug string) (Product, error) {
	return s.postgres.GetProduct(ctx, slug)
}
