package shipping

import (
	"context"
	"errors"
	"fmt"
	"testing"

	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/internal/testutil"
	"github.com/google/uuid"
)

func TestZoneCRUD(t *testing.T) {
	pool := testutil.DB(t)
	service := NewService(pool)
	ctx := context.Background()

	zones, err := service.ListActive(ctx)
	if err != nil {
		t.Fatalf("ListActive() error = %v", err)
	}
	if len(zones) == 0 {
		t.Fatal("expected seeded delivery zones")
	}

	city := fmt.Sprintf("Test-%s", uuid.NewString()[:8])
	zone, err := service.Create(ctx, ZoneInput{
		Department: "Quindío", City: city, BaseFeeCOP: 40000,
		OversizeFeeCOP: 30000, Active: true, SortOrder: 99,
	})
	if err != nil {
		t.Fatalf("Create() error = %v", err)
	}
	if zone.City != city {
		t.Fatalf("city = %q", zone.City)
	}

	zone, err = service.Update(ctx, zone.ID, ZoneInput{
		Department: "Quindío", City: city, BaseFeeCOP: 45000,
		OversizeFeeCOP: 35000, Active: true, SortOrder: 100,
	})
	if err != nil {
		t.Fatalf("Update() error = %v", err)
	}
	if zone.BaseFeeCOP != 45000 {
		t.Fatalf("base fee = %d", zone.BaseFeeCOP)
	}

	if err := service.Archive(ctx, zone.ID); err != nil {
		t.Fatalf("Archive() error = %v", err)
	}
	if _, err := service.Get(ctx, zone.ID); err != nil {
		t.Fatalf("Get(archived) error = %v", err)
	}
	if _, err := service.Update(ctx, "00000000-0000-0000-0000-000000000000", ZoneInput{
		Department: "Quindío", City: "Nope", Active: true,
	}); !errors.Is(err, ErrNotFound) {
		t.Fatalf("Update(missing) error = %v, want ErrNotFound", err)
	}
}
