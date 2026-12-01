package settings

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

func (s *Service) Get(ctx context.Context) (Store, error) {
	return s.postgres.Get(ctx)
}

func (s *Service) Update(ctx context.Context, store Store) (Store, error) {
	return s.postgres.Update(ctx, store)
}
