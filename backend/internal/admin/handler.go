package admin

import (
	"errors"
	"net"
	"net/http"
	"strings"
	"sync"
	"time"

	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/internal/platform"
)

type Handler struct {
	service      *Service
	cookieSecure bool
	sessionTTL   time.Duration
	trustProxy   bool
	limiter      *loginLimiter
}

func NewHandler(service *Service, cookieSecure bool, sessionTTL time.Duration, trustProxy bool) *Handler {
	return &Handler{
		service:      service,
		cookieSecure: cookieSecure,
		sessionTTL:   sessionTTL,
		trustProxy:   trustProxy,
		limiter:      newLoginLimiter(5, 15*time.Minute),
	}
}

func (h *Handler) RegisterPublic(mux *http.ServeMux) {
	mux.HandleFunc("POST /api/v1/admin/auth/login", h.Login)
}

func (h *Handler) RegisterProtected(mux *http.ServeMux) {
	mux.HandleFunc("POST /api/v1/admin/auth/logout", h.Logout)
	mux.HandleFunc("GET /api/v1/admin/auth/me", h.Me)
	mux.HandleFunc("POST /api/v1/admin/auth/change-password", h.ChangePassword)
}

func (h *Handler) Login(w http.ResponseWriter, r *http.Request) {
	ip := clientIP(r, h.trustProxy)
	if !h.limiter.Allow(ip, time.Now()) {
		platform.WriteError(w, r, http.StatusTooManyRequests, "RATE_LIMITED", "Demasiados intentos. Intenta más tarde.", nil, nil)
		return
	}
	var input struct {
		Email    string `json:"email"`
		Password string `json:"password"`
	}
	if err := platform.DecodeJSON(w, r, &input); err != nil {
		platform.WriteError(w, r, http.StatusBadRequest, "VALIDATION_ERROR", "Datos de acceso inválidos.", nil, nil)
		return
	}
	if strings.TrimSpace(input.Email) == "" || input.Password == "" {
		platform.WriteError(w, r, http.StatusBadRequest, "VALIDATION_ERROR", "Email y contraseña son obligatorios.", nil, nil)
		return
	}

	token, user, err := h.service.Login(r.Context(), input.Email, input.Password)
	if errors.Is(err, ErrInvalidCredentials) {
		platform.WriteError(w, r, http.StatusUnauthorized, "INVALID_CREDENTIALS", "Credenciales inválidas.", nil, nil)
		return
	}
	if err != nil {
		platform.WriteError(w, r, http.StatusInternalServerError, "INTERNAL_ERROR", "No se pudo iniciar sesión.", nil, nil)
		return
	}
	h.limiter.Reset(ip)
	http.SetCookie(w, &http.Cookie{
		Name:     CookieName,
		Value:    token,
		Path:     "/",
		HttpOnly: true,
		Secure:   h.cookieSecure,
		SameSite: http.SameSiteLaxMode,
		MaxAge:   int(h.sessionTTL.Seconds()),
	})
	platform.WriteJSON(w, http.StatusOK, map[string]any{"data": user})
}

func (h *Handler) Logout(w http.ResponseWriter, r *http.Request) {
	if cookie, err := r.Cookie(CookieName); err == nil {
		_ = h.service.Logout(r.Context(), cookie.Value)
	}
	http.SetCookie(w, &http.Cookie{
		Name:     CookieName,
		Value:    "",
		Path:     "/",
		HttpOnly: true,
		Secure:   h.cookieSecure,
		SameSite: http.SameSiteLaxMode,
		MaxAge:   -1,
	})
	w.WriteHeader(http.StatusNoContent)
}

func (h *Handler) Me(w http.ResponseWriter, r *http.Request) {
	user, ok := UserFromContext(r.Context())
	if !ok {
		platform.WriteError(w, r, http.StatusUnauthorized, "UNAUTHORIZED", "Sesión requerida.", nil, nil)
		return
	}
	platform.WriteJSON(w, http.StatusOK, map[string]any{"data": user})
}

func (h *Handler) ChangePassword(w http.ResponseWriter, r *http.Request) {
	user, ok := UserFromContext(r.Context())
	if !ok {
		platform.WriteError(w, r, http.StatusUnauthorized, "UNAUTHORIZED", "Sesión requerida.", nil, nil)
		return
	}
	var input struct {
		CurrentPassword string `json:"current_password"`
		NewPassword     string `json:"new_password"`
	}
	if err := platform.DecodeJSON(w, r, &input); err != nil {
		platform.WriteError(w, r, http.StatusBadRequest, "VALIDATION_ERROR", "Datos inválidos.", nil, nil)
		return
	}
	if len(input.NewPassword) < 8 {
		platform.WriteError(w, r, http.StatusBadRequest, "VALIDATION_ERROR", "La nueva contraseña debe tener al menos 8 caracteres.", nil, nil)
		return
	}
	err := h.service.ChangePassword(r.Context(), user.ID, input.CurrentPassword, input.NewPassword)
	if errors.Is(err, ErrInvalidCredentials) {
		platform.WriteError(w, r, http.StatusUnauthorized, "INVALID_CREDENTIALS", "Contraseña actual inválida.", nil, nil)
		return
	}
	if err != nil {
		platform.WriteError(w, r, http.StatusInternalServerError, "INTERNAL_ERROR", "No se pudo cambiar la contraseña.", nil, nil)
		return
	}
	http.SetCookie(w, &http.Cookie{
		Name:     CookieName,
		Value:    "",
		Path:     "/",
		HttpOnly: true,
		Secure:   h.cookieSecure,
		SameSite: http.SameSiteLaxMode,
		MaxAge:   -1,
	})
	w.WriteHeader(http.StatusNoContent)
}

func clientIP(r *http.Request, trustProxy bool) string {
	if trustProxy {
		if forwarded := r.Header.Get("X-Forwarded-For"); forwarded != "" {
			return strings.TrimSpace(strings.Split(forwarded, ",")[0])
		}
	}
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		return r.RemoteAddr
	}
	return host
}

type loginLimiter struct {
	mu       sync.Mutex
	attempts map[string][]time.Time
	max      int
	window   time.Duration
}

func newLoginLimiter(max int, window time.Duration) *loginLimiter {
	return &loginLimiter{attempts: make(map[string][]time.Time), max: max, window: window}
}

func (l *loginLimiter) Allow(key string, now time.Time) bool {
	l.mu.Lock()
	defer l.mu.Unlock()
	cutoff := now.Add(-l.window)
	existing := l.attempts[key]
	kept := existing[:0]
	for _, attempt := range existing {
		if attempt.After(cutoff) {
			kept = append(kept, attempt)
		}
	}
	if len(kept) >= l.max {
		l.attempts[key] = kept
		return false
	}
	l.attempts[key] = append(kept, now)
	return true
}

func (l *loginLimiter) Reset(key string) {
	l.mu.Lock()
	defer l.mu.Unlock()
	delete(l.attempts, key)
}
