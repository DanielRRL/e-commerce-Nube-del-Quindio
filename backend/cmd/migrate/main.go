package main

import (
	"context"
	"fmt"
	"os"
	"time"

	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/internal/config"
	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/internal/platform"
	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/migrations"
)

func main() {
	cfg, err := config.Load()
	if err != nil {
		fmt.Fprintln(os.Stderr, "fatal:", err)
		os.Exit(1)
	}

	ctx, cancel := context.WithTimeout(context.Background(), 2*time.Minute)
	defer cancel()

	if err := platform.Migrate(ctx, cfg.DatabaseURL, migrations.FS); err != nil {
		fmt.Fprintln(os.Stderr, "fatal:", err)
		os.Exit(1)
	}
	fmt.Println("migrations applied")
}
