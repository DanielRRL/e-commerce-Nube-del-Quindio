package main

import (
	"context"
	"fmt"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/internal/admin"
	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/internal/catalog"
	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/internal/config"
	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/internal/orders"
	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/internal/platform"
	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/internal/settings"
	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/internal/shipping"
	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/migrations"
)

const version = "0.1.0-b5"

func main() {
	if err := run(); err != nil {
		fmt.Fprintln(os.Stderr, "fatal:", err)
		os.Exit(1)
	}
}

func run() error {
	cfg, err := config.Load()
	if err != nil {
		return fmt.Errorf("load config: %w", err)
	}

	logger := newLogger(cfg)
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	if err := platform.Migrate(ctx, cfg.DatabaseURL, migrations.FS); err != nil {
		return err
	}

	pool, err := platform.NewPool(ctx, cfg.DatabaseURL)
	if err != nil {
		return err
	}
	defer pool.Close()

	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/v1/health", platform.HealthHandler(func(ctx context.Context) error {
		return platform.Ping(ctx, pool)
	}, version))

	catalogService := catalog.NewService(pool)
	catalog.NewHandler(catalogService).Register(mux)

	mediaService := platform.NewMediaServiceWithLimits(cfg.MediaCacheDir, cfg.MediaCacheMaxBytes, cfg.MediaCacheTTL)
	mux.HandleFunc("GET /media/drive/{file_id}", platform.MediaHandler(mediaService, logger))

	settingsService := settings.NewService(pool)
	settings.NewHandler(settingsService).RegisterPublic(mux)

	shippingService := shipping.NewService(pool)
	shippingHandler := shipping.NewHandler(shippingService)
	shippingHandler.RegisterPublic(mux)

	ordersService := orders.NewService(pool, shippingService, settingsService)
	orders.NewHandler(ordersService).Register(mux)

	adminService := admin.NewService(pool, cfg.SessionTTL, cfg.BcryptCost)
	adminHandler := admin.NewHandler(adminService, cfg.CookieSecure, cfg.SessionTTL, cfg.TrustProxy)
	adminHandler.RegisterPublic(mux)

	adminMux := http.NewServeMux()
	adminHandler.RegisterProtected(adminMux)
	catalog.NewAdminHandler(catalog.NewAdminService(pool, mediaService)).Register(adminMux)
	settings.NewHandler(settingsService).RegisterAdmin(adminMux)
	shippingHandler.RegisterAdmin(adminMux)
	orders.NewAdminHandler(ordersService).Register(adminMux)
	mux.Handle("/api/v1/admin/", platform.NoStoreMiddleware(admin.RequireAuth(adminService)(admin.CheckOrigin(cfg.AppURL)(adminMux))))

	mux.HandleFunc("/", platform.NotFoundHandler())

	rateLimiter := platform.NewRateLimiter(50000)
	rateLimitRules := []platform.RateLimitRule{
		{Key: "orders-create", Method: http.MethodPost, Path: "/api/v1/orders", Max: 5, Window: 10 * time.Minute},
		{Key: "checkout-quote", Method: http.MethodPost, Path: "/api/v1/checkout/quote", Max: 60, Window: time.Minute},
		{Key: "order-public", Method: http.MethodGet, Path: "/api/v1/orders/", Prefix: true, Max: 30, Window: time.Minute},
		{Key: "media-validate", Method: http.MethodPost, Path: "/api/v1/admin/media/drive/validate", Max: 30, Window: time.Minute},
		{Key: "media-public", Method: http.MethodGet, Path: "/media/drive/", Prefix: true, Max: 120, Window: time.Minute},
	}

	handler := platform.Chain(
		mux,
		platform.RequestIDMiddleware,
		platform.RecoverMiddleware(logger),
		platform.AccessLogMiddleware(logger),
		platform.SecurityHeadersMiddleware,
		platform.RateLimitMiddleware(rateLimiter, cfg.TrustProxy, rateLimitRules),
		platform.BodyLimitMiddleware(cfg.MaxBodyBytes),
	)

	logger.Info("starting api", "environment", cfg.Environment, "addr", cfg.HTTPAddr)
	return platform.Serve(ctx, platform.NewServer(cfg.HTTPAddr, handler), logger)
}

func newLogger(cfg *config.Config) *slog.Logger {
	options := &slog.HandlerOptions{Level: slog.LevelInfo}
	if cfg.IsProduction() {
		return slog.New(slog.NewJSONHandler(os.Stdout, options))
	}
	return slog.New(slog.NewTextHandler(os.Stdout, options))
}
