package admin

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"golang.org/x/crypto/bcrypt"
)

var (
	ErrInvalidCredentials = errors.New("admin: invalid credentials")
	ErrUnauthorized       = errors.New("admin: unauthorized")
)

type Service struct {
	pool       *pgxpool.Pool
	sessionTTL time.Duration
	bcryptCost int
}

func NewService(pool *pgxpool.Pool, sessionTTL time.Duration, bcryptCost int) *Service {
	return &Service{pool: pool, sessionTTL: sessionTTL, bcryptCost: bcryptCost}
}

func (s *Service) Login(ctx context.Context, email, password string) (string, User, error) {
	email = strings.ToLower(strings.TrimSpace(email))
	var user User
	var passwordHash string
	err := s.pool.QueryRow(ctx, `
		SELECT id, email, name, password_hash
		FROM admin_users
		WHERE email = $1 AND active = TRUE
	`, email).Scan(&user.ID, &user.Email, &user.Name, &passwordHash)
	if errors.Is(err, pgx.ErrNoRows) {
		return "", User{}, ErrInvalidCredentials
	}
	if err != nil {
		return "", User{}, fmt.Errorf("find admin: %w", err)
	}
	if err := bcrypt.CompareHashAndPassword([]byte(passwordHash), []byte(password)); err != nil {
		return "", User{}, ErrInvalidCredentials
	}

	token, err := randomToken()
	if err != nil {
		return "", User{}, err
	}
	_, _ = s.pool.Exec(ctx, `DELETE FROM admin_sessions WHERE expires_at <= NOW()`)
	_, err = s.pool.Exec(ctx, `
		INSERT INTO admin_sessions (admin_user_id, token_hash, expires_at)
		VALUES ($1, $2, NOW() + $3::interval)
	`, user.ID, hashToken(token), fmt.Sprintf("%d seconds", int(s.sessionTTL.Seconds())))
	if err != nil {
		return "", User{}, fmt.Errorf("create admin session: %w", err)
	}
	return token, user, nil
}

func (s *Service) Authenticate(ctx context.Context, token string) (User, error) {
	if strings.TrimSpace(token) == "" {
		return User{}, ErrUnauthorized
	}
	var user User
	err := s.pool.QueryRow(ctx, `
		SELECT u.id, u.email, u.name
		FROM admin_sessions s
		JOIN admin_users u ON u.id = s.admin_user_id
		WHERE s.token_hash = $1 AND s.expires_at > NOW() AND u.active = TRUE
	`, hashToken(token)).Scan(&user.ID, &user.Email, &user.Name)
	if errors.Is(err, pgx.ErrNoRows) {
		return User{}, ErrUnauthorized
	}
	if err != nil {
		return User{}, fmt.Errorf("authenticate admin: %w", err)
	}
	return user, nil
}

func (s *Service) Logout(ctx context.Context, token string) error {
	if strings.TrimSpace(token) == "" {
		return nil
	}
	_, err := s.pool.Exec(ctx, `DELETE FROM admin_sessions WHERE token_hash = $1`, hashToken(token))
	if err != nil {
		return fmt.Errorf("delete admin session: %w", err)
	}
	return nil
}

func (s *Service) ChangePassword(ctx context.Context, userID, currentPassword, newPassword string) error {
	var passwordHash string
	err := s.pool.QueryRow(ctx, `SELECT password_hash FROM admin_users WHERE id = $1 AND active = TRUE`, userID).Scan(&passwordHash)
	if errors.Is(err, pgx.ErrNoRows) {
		return ErrUnauthorized
	}
	if err != nil {
		return fmt.Errorf("find admin password: %w", err)
	}
	if err := bcrypt.CompareHashAndPassword([]byte(passwordHash), []byte(currentPassword)); err != nil {
		return ErrInvalidCredentials
	}
	newHash, err := bcrypt.GenerateFromPassword([]byte(newPassword), s.bcryptCost)
	if err != nil {
		return fmt.Errorf("hash new password: %w", err)
	}
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return fmt.Errorf("begin password transaction: %w", err)
	}
	defer func() { _ = tx.Rollback(ctx) }()
	if _, err := tx.Exec(ctx, `UPDATE admin_users SET password_hash = $1, updated_at = NOW() WHERE id = $2`, string(newHash), userID); err != nil {
		return fmt.Errorf("update admin password: %w", err)
	}
	if _, err := tx.Exec(ctx, `DELETE FROM admin_sessions WHERE admin_user_id = $1`, userID); err != nil {
		return fmt.Errorf("delete admin sessions: %w", err)
	}
	if err := tx.Commit(ctx); err != nil {
		return fmt.Errorf("commit password transaction: %w", err)
	}
	return nil
}

func randomToken() (string, error) {
	bytes := make([]byte, 32)
	if _, err := rand.Read(bytes); err != nil {
		return "", fmt.Errorf("generate admin token: %w", err)
	}
	return base64.RawURLEncoding.EncodeToString(bytes), nil
}

func hashToken(token string) string {
	sum := sha256.Sum256([]byte(token))
	return hex.EncodeToString(sum[:])
}
