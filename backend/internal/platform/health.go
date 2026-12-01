package platform

import (
	"context"
	"net/http"
	"time"
)

// HealthHandler returns a handler that checks database connectivity.
func HealthHandler(ping func(context.Context) error, version string) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		ctx, cancel := context.WithTimeout(r.Context(), 2*time.Second)
		defer cancel()

		if err := ping(ctx); err != nil {
			WriteJSON(w, http.StatusServiceUnavailable, map[string]string{
				"status":  "degraded",
				"db":      "error",
				"version": version,
			})
			return
		}
		WriteJSON(w, http.StatusOK, map[string]string{
			"status":  "ok",
			"db":      "ok",
			"version": version,
		})
	}
}
