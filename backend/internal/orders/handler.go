package orders

import (
	"errors"
	"net/http"
	"strconv"
	"strings"

	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/internal/platform"
)

type Handler struct {
	service *Service
}

func NewHandler(service *Service) *Handler {
	return &Handler{service: service}
}

func (h *Handler) Register(mux *http.ServeMux) {
	mux.HandleFunc("POST /api/v1/checkout/quote", h.Quote)
	mux.HandleFunc("POST /api/v1/orders", h.Create)
	mux.HandleFunc("GET /api/v1/orders/{number}", h.GetPublic)
}

func (h *Handler) Quote(w http.ResponseWriter, r *http.Request) {
	var request QuoteRequest
	if err := platform.DecodeJSON(w, r, &request); err != nil {
		platform.WriteError(w, r, http.StatusBadRequest, "VALIDATION_ERROR", "Datos de cotización inválidos.", nil, nil)
		return
	}
	quote, err := h.service.Quote(r.Context(), request)
	if err != nil {
		h.writeError(w, r, err)
		return
	}
	platform.WriteJSON(w, http.StatusOK, quote)
}

func (h *Handler) Create(w http.ResponseWriter, r *http.Request) {
	var input CreateInput
	if err := platform.DecodeJSON(w, r, &input); err != nil {
		platform.WriteError(w, r, http.StatusBadRequest, "VALIDATION_ERROR", "Datos del pedido inválidos.", nil, nil)
		return
	}
	if strings.TrimSpace(input.Website) != "" {
		platform.WriteError(w, r, http.StatusBadRequest, "VALIDATION_ERROR", "Datos del pedido inválidos.", nil, nil)
		return
	}
	result, err := h.service.Create(r.Context(), input)
	if err != nil {
		h.writeError(w, r, err)
		return
	}
	status := http.StatusCreated
	if result.Duplicate {
		status = http.StatusOK
	}
	w.Header().Set("Cache-Control", "no-store")
	w.Header().Set("X-Robots-Tag", "noindex, nofollow")
	platform.WriteJSON(w, status, result.Order)
}

func (h *Handler) GetPublic(w http.ResponseWriter, r *http.Request) {
	number, err := strconv.ParseInt(r.PathValue("number"), 10, 64)
	if err != nil || number <= 0 {
		platform.WriteError(w, r, http.StatusNotFound, "NOT_FOUND", "Pedido no encontrado.", nil, nil)
		return
	}
	order, err := h.service.GetPublic(r.Context(), number, r.URL.Query().Get("token"))
	if errors.Is(err, ErrNotFound) {
		platform.WriteError(w, r, http.StatusNotFound, "NOT_FOUND", "Pedido no encontrado.", nil, nil)
		return
	}
	if err != nil {
		platform.WriteError(w, r, http.StatusInternalServerError, "INTERNAL_ERROR", "No se pudo consultar el pedido.", nil, nil)
		return
	}
	w.Header().Set("Cache-Control", "no-store")
	w.Header().Set("X-Robots-Tag", "noindex, nofollow")
	platform.WriteJSON(w, http.StatusOK, order)
}

func (h *Handler) writeError(w http.ResponseWriter, r *http.Request, err error) {
	var stockError *StockError
	var changedError *QuoteChangedError
	switch {
	case errors.As(err, &stockError):
		platform.WriteError(w, r, http.StatusConflict, "OUT_OF_STOCK", "No hay stock suficiente para completar el pedido.", nil, map[string]any{"issues": stockError.Issues})
	case errors.As(err, &changedError):
		platform.WriteError(w, r, http.StatusConflict, "QUOTE_CHANGED", "El total del pedido cambió.", nil, map[string]any{"quote": changedError.Quote})
	case errors.Is(err, ErrZoneUnavailable):
		platform.WriteError(w, r, http.StatusUnprocessableEntity, "ZONE_NOT_AVAILABLE", "No hay entrega configurada para ese municipio.", nil, nil)
	case errors.Is(err, ErrStoreClosed):
		platform.WriteError(w, r, http.StatusConflict, "STORE_CLOSED", "La tienda no está recibiendo pedidos en este momento.", nil, nil)
	case errors.Is(err, ErrPaymentUnavailable):
		platform.WriteError(w, r, http.StatusUnprocessableEntity, "PAYMENT_METHOD_UNAVAILABLE", "El método de pago no está disponible.", nil, nil)
	case errors.Is(err, ErrInvalidInput):
		platform.WriteError(w, r, http.StatusBadRequest, "VALIDATION_ERROR", err.Error(), nil, nil)
	default:
		platform.WriteError(w, r, http.StatusInternalServerError, "INTERNAL_ERROR", "No se pudo completar la operación.", nil, nil)
	}
}
