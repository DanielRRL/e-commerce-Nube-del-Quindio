package shipping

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

func (s *Service) ListActive(ctx context.Context) ([]Zone, error) {
	return s.postgres.ListActive(ctx)
}

func (s *Service) ListAll(ctx context.Context) ([]Zone, error) {
	return s.postgres.ListAll(ctx)
}

func (s *Service) Get(ctx context.Context, id string) (Zone, error) {
	return s.postgres.Get(ctx, id)
}

func (s *Service) Create(ctx context.Context, input ZoneInput) (Zone, error) {
	if err := normalizeZoneInput(&input); err != nil {
		return Zone{}, err
	}
	return s.postgres.Create(ctx, input)
}

func (s *Service) Update(ctx context.Context, id string, input ZoneInput) (Zone, error) {
	if err := normalizeZoneInput(&input); err != nil {
		return Zone{}, err
	}
	return s.postgres.Update(ctx, id, input)
}

func (s *Service) Archive(ctx context.Context, id string) error {
	return s.postgres.Archive(ctx, id)
}
