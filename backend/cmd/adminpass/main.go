package main

import (
	"context"
	"flag"
	"fmt"
	"os"
	"strconv"
	"strings"
	"time"

	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/internal/platform"
	"golang.org/x/crypto/bcrypt"
)

func main() {
	if err := run(); err != nil {
		fmt.Fprintln(os.Stderr, "fatal:", err)
		os.Exit(1)
	}
}

func run() error {
	databaseURL := flag.String("database-url", os.Getenv("DATABASE_URL"), "PostgreSQL connection URL")
	email := flag.String("email", os.Getenv("ADMIN_EMAIL"), "admin email")
	password := flag.String("password", os.Getenv("ADMIN_PASSWORD"), "admin password")
	name := flag.String("name", getenvDefault("ADMIN_NAME", "Administrador"), "admin display name")
	cost := flag.Int("bcrypt-cost", getenvIntDefault("BCRYPT_COST", 12), "bcrypt cost")
	flag.Parse()

	if strings.TrimSpace(*databaseURL) == "" {
		return fmt.Errorf("DATABASE_URL or -database-url is required")
	}
	if strings.TrimSpace(*email) == "" || !strings.Contains(*email, "@") {
		return fmt.Errorf("ADMIN_EMAIL or -email must be a valid email")
	}
	if len(*password) < 8 {
		return fmt.Errorf("ADMIN_PASSWORD or -password must have at least 8 characters")
	}
	if *cost < 4 || *cost > 31 {
		return fmt.Errorf("bcrypt cost must be between 4 and 31")
	}

	hash, err := bcrypt.GenerateFromPassword([]byte(*password), *cost)
	if err != nil {
		return fmt.Errorf("hash password: %w", err)
	}

	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	pool, err := platform.NewPool(ctx, *databaseURL)
	if err != nil {
		return err
	}
	defer pool.Close()

	_, err = pool.Exec(ctx, `
		INSERT INTO admin_users (email, password_hash, name)
		VALUES ($1, $2, $3)
		ON CONFLICT (email) DO UPDATE
		SET password_hash = EXCLUDED.password_hash,
		    name = EXCLUDED.name,
		    active = TRUE,
		    updated_at = NOW()
	`, strings.ToLower(strings.TrimSpace(*email)), string(hash), strings.TrimSpace(*name))
	if err != nil {
		return fmt.Errorf("upsert admin: %w", err)
	}

	fmt.Printf("admin %s ready\n", strings.ToLower(strings.TrimSpace(*email)))
	return nil
}

func getenvDefault(key, fallback string) string {
	if value := strings.TrimSpace(os.Getenv(key)); value != "" {
		return value
	}
	return fallback
}

func getenvIntDefault(key string, fallback int) int {
	value := strings.TrimSpace(os.Getenv(key))
	if value == "" {
		return fallback
	}
	parsed, err := strconv.Atoi(value)
	if err != nil {
		return fallback
	}
	return parsed
}
