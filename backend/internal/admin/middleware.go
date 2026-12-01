package admin

import (
	"context"
	"net/http"
	"strings"

	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/internal/platform"
)

const CookieName = "nq_admin_session"

type contextKey string

const userContextKey contextKey = "admin_user"

func RequireAuth(service *Service) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			cookie, err := r.Cookie(CookieName)
			if err != nil {
				platform.WriteError(w, r, http.StatusUnauthorized, "UNAUTHORIZED", "Sesión requerida.", nil, nil)
				return
			}
			user, err := service.Authenticate(r.Context(), cookie.Value)
			if err != nil {
				platform.WriteError(w, r, http.StatusUnauthorized, "UNAUTHORIZED", "Sesión inválida o expirada.", nil, nil)
				return
			}
			ctx := context.WithValue(r.Context(), userContextKey, user)
			next.ServeHTTP(w, r.WithContext(ctx))
		})
	}
}

func CheckOrigin(appURL string) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			switch r.Method {
			case http.MethodGet, http.MethodHead, http.MethodOptions:
				next.ServeHTTP(w, r)
				return
			}
			origin := strings.TrimRight(r.Header.Get("Origin"), "/")
			expected := strings.TrimRight(appURL, "/")
			if origin == "" || origin != expected {
				platform.WriteError(w, r, http.StatusForbidden, "ORIGIN_NOT_ALLOWED", "Origen no permitido.", nil, nil)
				return
			}
			next.ServeHTTP(w, r)
		})
	}
}

func UserFromContext(ctx context.Context) (User, bool) {
	user, ok := ctx.Value(userContextKey).(User)
	return user, ok
}
