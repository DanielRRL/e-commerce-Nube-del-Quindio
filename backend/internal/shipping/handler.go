package shipping

import (
	"errors"
	"net/http"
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
	mux.HandleFunc("GET /api/v1/delivery-zones", h.ListPublic)
}

func (h *Handler) RegisterAdmin(mux *http.ServeMux) {
	mux.HandleFunc("GET /api/v1/admin/delivery-zones", h.ListAdmin)
	mux.HandleFunc("POST /api/v1/admin/delivery-zones", h.Create)
	mux.HandleFunc("PUT /api/v1/admin/delivery-zones/{id}", h.Update)
	mux.HandleFunc("DELETE /api/v1/admin/delivery-zones/{id}", h.Archive)
}

func (h *Handler) ListPublic(w http.ResponseWriter, r *http.Request) {
	zones, err := h.service.ListActive(r.Context())
	if err != nil {
		platform.WriteError(w, r, http.StatusInternalServerError, "INTERNAL_ERROR", "No se pudieron consultar las zonas.", nil, nil)
		return
	}
	platform.WriteJSON(w, http.StatusOK, map[string]any{"data": zones})
}

func (h *Handler) ListAdmin(w http.ResponseWriter, r *http.Request) {
	zones, err := h.service.ListAll(r.Context())
	if err != nil {
		platform.WriteError(w, r, http.StatusInternalServerError, "INTERNAL_ERROR", "No se pudieron consultar las zonas.", nil, nil)
		return
	}
	platform.WriteJSON(w, http.StatusOK, map[string]any{"data": zones})
}

func (h *Handler) Create(w http.ResponseWriter, r *http.Request) {
	var input ZoneInput
	if err := platform.DecodeJSON(w, r, &input); err != nil {
		platform.WriteError(w, r, http.StatusBadRequest, "VALIDATION_ERROR", "Datos de zona inválidos.", nil, nil)
		return
	}
	zone, err := h.service.Create(r.Context(), input)
	if err != nil {
		h.writeError(w, r, err)
		return
	}
	platform.WriteJSON(w, http.StatusCreated, zone)
}

func (h *Handler) Update(w http.ResponseWriter, r *http.Request) {
	var input ZoneInput
	if err := platform.DecodeJSON(w, r, &input); err != nil {
		platform.WriteError(w, r, http.StatusBadRequest, "VALIDATION_ERROR", "Datos de zona inválidos.", nil, nil)
		return
	}
	zone, err := h.service.Update(r.Context(), r.PathValue("id"), input)
	if err != nil {
		h.writeError(w, r, err)
		return
	}
	platform.WriteJSON(w, http.StatusOK, zone)
}

func (h *Handler) Archive(w http.ResponseWriter, r *http.Request) {
	if err := h.service.Archive(r.Context(), r.PathValue("id")); err != nil {
		h.writeError(w, r, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (h *Handler) writeError(w http.ResponseWriter, r *http.Request, err error) {
	switch {
	case errors.Is(err, ErrNotFound):
		platform.WriteError(w, r, http.StatusNotFound, "NOT_FOUND", "Zona no encontrada.", nil, nil)
	case errors.Is(err, ErrConflict):
		platform.WriteError(w, r, http.StatusConflict, "CONFLICT", "La zona ya existe.", nil, nil)
	default:
		message := err.Error()
		if strings.Contains(message, "required") || strings.Contains(message, "negative") {
			platform.WriteError(w, r, http.StatusBadRequest, "VALIDATION_ERROR", message, nil, nil)
			return
		}
		platform.WriteError(w, r, http.StatusInternalServerError, "INTERNAL_ERROR", "No se pudo completar la operación.", nil, nil)
	}
}
