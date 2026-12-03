package config

import (
	"fmt"
	"net/url"
	"os"
	"strconv"
	"strings"
	"time"
)

const (
	defaultHTTPAddr           = ":8080"
	defaultAppURL             = "http://localhost:3000"
	defaultMediaCacheDir      = "./media-cache"
	defaultMediaCacheMaxBytes = 2 << 30
	defaultMediaCacheTTLHours = 720
	defaultAdminName          = "Administrador"
	defaultBcryptCost         = 12
	defaultMaxBodyBytes       = 1 << 20
)

// Config contains the application configuration loaded from environment
// variables. It is intentionally small: only values used by the MVP.
type Config struct {
	Environment        string
	HTTPAddr           string
	DatabaseURL        string
	AppURL             string
	MediaCacheDir      string
	MediaCacheMaxBytes int64
	MediaCacheTTL      time.Duration
	AdminEmail         string
	AdminPassword      string
	AdminName          string
	BcryptCost         int
	SessionTTL         time.Duration
	MaxBodyBytes       int64
	CookieSecure       bool
	TrustProxy         bool
}

// Load reads and validates the environment.
func Load() (*Config, error) {
	cfg := &Config{
		Environment:        getenv("APP_ENV", "development"),
		HTTPAddr:           getenv("HTTP_ADDR", defaultHTTPAddr),
		DatabaseURL:        strings.TrimSpace(os.Getenv("DATABASE_URL")),
		AppURL:             getenv("APP_URL", defaultAppURL),
		MediaCacheDir:      getenv("MEDIA_CACHE_DIR", defaultMediaCacheDir),
		MediaCacheMaxBytes: int64(getenvInt("MEDIA_CACHE_MAX_BYTES", defaultMediaCacheMaxBytes)),
		MediaCacheTTL:      time.Duration(getenvInt("MEDIA_CACHE_TTL_HOURS", defaultMediaCacheTTLHours)) * time.Hour,
		AdminEmail:         strings.TrimSpace(os.Getenv("ADMIN_EMAIL")),
		AdminPassword:      os.Getenv("ADMIN_PASSWORD"),
		AdminName:          getenv("ADMIN_NAME", defaultAdminName),
		BcryptCost:         getenvInt("BCRYPT_COST", defaultBcryptCost),
		SessionTTL:         time.Duration(getenvInt("SESSION_TTL_HOURS", 168)) * time.Hour,
		MaxBodyBytes:       int64(getenvInt("MAX_BODY_BYTES", defaultMaxBodyBytes)),
		CookieSecure:       getenvBool("COOKIE_SECURE", false),
		TrustProxy:         getenvBool("TRUST_PROXY", false),
	}

	if err := cfg.Validate(); err != nil {
		return nil, err
	}
	return cfg, nil
}

// Validate checks required values and safe ranges.
func (c *Config) Validate() error {
	if c.Environment == "" {
		return fmt.Errorf("APP_ENV must not be empty")
	}
	if c.HTTPAddr == "" {
		return fmt.Errorf("HTTP_ADDR must not be empty")
	}
	if c.DatabaseURL == "" {
		return fmt.Errorf("DATABASE_URL is required")
	}
	parsedURL, err := url.Parse(c.AppURL)
	if err != nil || parsedURL.Scheme == "" || parsedURL.Host == "" {
		return fmt.Errorf("APP_URL must be an absolute URL")
	}
	if c.MediaCacheDir == "" {
		return fmt.Errorf("MEDIA_CACHE_DIR must not be empty")
	}
	if c.MediaCacheMaxBytes <= 0 {
		return fmt.Errorf("MEDIA_CACHE_MAX_BYTES must be greater than zero")
	}
	if c.MediaCacheTTL <= 0 {
		return fmt.Errorf("MEDIA_CACHE_TTL_HOURS must be greater than zero")
	}
	if c.AdminEmail == "" || !strings.Contains(c.AdminEmail, "@") {
		return fmt.Errorf("ADMIN_EMAIL must be a valid email")
	}
	if len(c.AdminPassword) < 8 {
		return fmt.Errorf("ADMIN_PASSWORD must have at least 8 characters")
	}
	if c.BcryptCost < 4 || c.BcryptCost > 31 {
		return fmt.Errorf("BCRYPT_COST must be between 4 and 31")
	}
	if c.SessionTTL <= 0 {
		return fmt.Errorf("SESSION_TTL_HOURS must be greater than zero")
	}
	if c.MaxBodyBytes <= 0 {
		return fmt.Errorf("MAX_BODY_BYTES must be greater than zero")
	}
	if c.IsProduction() && !c.CookieSecure {
		return fmt.Errorf("COOKIE_SECURE must be true in production")
	}
	return nil
}

// IsProduction reports whether the app runs in production.
func (c *Config) IsProduction() bool {
	return strings.EqualFold(c.Environment, "production")
}

func getenv(key, fallback string) string {
	if value := strings.TrimSpace(os.Getenv(key)); value != "" {
		return value
	}
	return fallback
}

func getenvInt(key string, fallback int) int {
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

func getenvBool(key string, fallback bool) bool {
	value := strings.TrimSpace(os.Getenv(key))
	if value == "" {
		return fallback
	}
	parsed, err := strconv.ParseBool(value)
	if err != nil {
		return fallback
	}
	return parsed
}
