package settings

import (
	"fmt"
	"net/http"
	"net/url"
	"strings"

	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/internal/platform"
)

type Handler struct {
	service *Service
}

func NewHandler(service *Service) *Handler {
	return &Handler{service: service}
}

func (h *Handler) RegisterPublic(mux *http.ServeMux) {
	mux.HandleFunc("GET /api/v1/store", h.GetPublic)
}

func (h *Handler) RegisterAdmin(mux *http.ServeMux) {
	mux.HandleFunc("GET /api/v1/admin/settings", h.GetAdmin)
	mux.HandleFunc("PUT /api/v1/admin/settings", h.Update)
}

func (h *Handler) GetPublic(w http.ResponseWriter, r *http.Request) {
	store, err := h.service.Get(r.Context())
	if err != nil {
		platform.WriteError(w, r, http.StatusInternalServerError, "INTERNAL_ERROR", "No se pudo consultar la tienda.", nil, nil)
		return
	}
	platform.WriteJSON(w, http.StatusOK, store)
}

func (h *Handler) GetAdmin(w http.ResponseWriter, r *http.Request) {
	h.GetPublic(w, r)
}

func (h *Handler) Update(w http.ResponseWriter, r *http.Request) {
	var store Store
	if err := platform.DecodeJSON(w, r, &store); err != nil {
		platform.WriteError(w, r, http.StatusBadRequest, "VALIDATION_ERROR", "Datos de configuración inválidos.", nil, nil)
		return
	}
	if err := validateStore(&store); err != nil {
		platform.WriteError(w, r, http.StatusBadRequest, "VALIDATION_ERROR", err.Error(), nil, nil)
		return
	}
	updated, err := h.service.Update(r.Context(), store)
	if err != nil {
		platform.WriteError(w, r, http.StatusInternalServerError, "INTERNAL_ERROR", "No se pudo actualizar la configuración.", nil, nil)
		return
	}
	platform.WriteJSON(w, http.StatusOK, updated)
}

func validateStore(store *Store) error {
	store.BusinessName = strings.TrimSpace(store.BusinessName)
	store.WhatsAppNumber = digitsOnly(store.WhatsAppNumber)
	if err := platform.ValidateString(store.BusinessName, 2, 150); err != nil {
		return fmt.Errorf("business_name: %w", err)
	}
	if len(store.WhatsAppNumber) < 10 || len(store.WhatsAppNumber) > 15 {
		return fmt.Errorf("whatsapp_number must have between 10 and 15 digits")
	}
	if store.Email != "" {
		if err := platform.ValidateEmail(store.Email); err != nil {
			return fmt.Errorf("email: %w", err)
		}
	}
	for name, raw := range map[string]string{
		"instagram_url": store.InstagramURL,
		"facebook_url":  store.FacebookURL,
		"tiktok_url":    store.TikTokURL,
		"maps_url":      store.MapsURL,
		"hero_cta_url":  store.HeroCTAURL,
	} {
		if raw == "" {
			continue
		}
		parsed, err := url.Parse(raw)
		if err != nil || (parsed.Scheme != "http" && parsed.Scheme != "https" && !strings.HasPrefix(raw, "/")) {
			return fmt.Errorf("%s must be an absolute URL or a path", name)
		}
	}
	return nil
}

func digitsOnly(value string) string {
	var builder strings.Builder
	for _, r := range value {
		if r >= '0' && r <= '9' {
			builder.WriteRune(r)
		}
	}
	return builder.String()
}
