package orders

import (
	"encoding/csv"
	"errors"
	"fmt"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/internal/admin"
	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/internal/platform"
)

type AdminHandler struct {
	service *Service
}

func NewAdminHandler(service *Service) *AdminHandler {
	return &AdminHandler{service: service}
}

func (h *AdminHandler) Register(mux *http.ServeMux) {
	mux.HandleFunc("GET /api/v1/admin/dashboard", h.Dashboard)
	mux.HandleFunc("GET /api/v1/admin/orders", h.List)
	mux.HandleFunc("GET /api/v1/admin/orders/export.csv", h.ExportCSV)
	mux.HandleFunc("GET /api/v1/admin/orders/{id}", h.Get)
	mux.HandleFunc("PATCH /api/v1/admin/orders/{id}/status", h.UpdateStatus)
	mux.HandleFunc("PATCH /api/v1/admin/orders/{id}/payment", h.UpdatePayment)
	mux.HandleFunc("PATCH /api/v1/admin/orders/{id}/delivery", h.UpdateDelivery)
	mux.HandleFunc("PATCH /api/v1/admin/orders/{id}/notes", h.UpdateNotes)
}

func (h *AdminHandler) Dashboard(w http.ResponseWriter, r *http.Request) {
	dashboard, err := h.service.Dashboard(r.Context())
	if err != nil {
		h.writeError(w, r, err)
		return
	}
	platform.WriteJSON(w, http.StatusOK, dashboard)
}

func (h *AdminHandler) List(w http.ResponseWriter, r *http.Request) {
	filter, err := parseAdminOrderFilter(r)
	if err != nil {
		platform.WriteError(w, r, http.StatusBadRequest, "VALIDATION_ERROR", err.Error(), nil, nil)
		return
	}
	page, err := h.service.ListAdmin(r.Context(), filter)
	if err != nil {
		h.writeError(w, r, err)
		return
	}
	platform.WriteJSON(w, http.StatusOK, map[string]any{
		"data": page.Items,
		"pagination": map[string]any{
			"page": page.Page, "limit": page.Limit,
			"total": page.Total, "total_pages": page.TotalPages,
		},
	})
}

func (h *AdminHandler) ExportCSV(w http.ResponseWriter, r *http.Request) {
	filter, err := parseAdminOrderFilter(r)
	if err != nil {
		platform.WriteError(w, r, http.StatusBadRequest, "VALIDATION_ERROR", err.Error(), nil, nil)
		return
	}
	filter.Limit = 1000
	rows, err := h.service.ExportRows(r.Context(), filter)
	if err != nil {
		h.writeError(w, r, err)
		return
	}
	w.Header().Set("Content-Type", "text/csv; charset=utf-8")
	w.Header().Set("Content-Disposition", `attachment; filename="pedidos.csv"`)
	_, _ = w.Write([]byte{0xEF, 0xBB, 0xBF})
	writer := csv.NewWriter(w)
	_ = writer.Write([]string{"numero", "fecha", "cliente", "telefono", "ciudad", "estado", "pago", "total_cop", "items"})
	for _, row := range rows {
		_ = writer.Write([]string{
			strconv.FormatInt(row.OrderNumber, 10),
			row.CreatedAt.In(time.FixedZone("COT", -5*3600)).Format("2006-01-02 15:04"),
			safeCSVCell(row.CustomerName),
			safeCSVCell(row.CustomerPhone),
			safeCSVCell(row.City),
			string(row.Status),
			string(row.PaymentStatus),
			strconv.FormatInt(row.TotalCOP, 10),
			safeCSVCell(row.ItemsSummary),
		})
	}
	writer.Flush()
	if err := writer.Error(); err != nil {
		http.Error(w, "csv write error", http.StatusInternalServerError)
	}
}

func safeCSVCell(value string) string {
	trimmed := strings.TrimLeft(value, " \t\r\n")
	if trimmed == "" {
		return value
	}
	switch trimmed[0] {
	case '=', '+', '-', '@':
		return "'" + value
	default:
		return value
	}
}

func (h *AdminHandler) Get(w http.ResponseWriter, r *http.Request) {
	order, err := h.service.GetAdmin(r.Context(), r.PathValue("id"))
	if err != nil {
		h.writeError(w, r, err)
		return
	}
	platform.WriteJSON(w, http.StatusOK, order)
}

func (h *AdminHandler) UpdateStatus(w http.ResponseWriter, r *http.Request) {
	var input StatusInput
	if err := platform.DecodeJSON(w, r, &input); err != nil {
		platform.WriteError(w, r, http.StatusBadRequest, "VALIDATION_ERROR", "Datos de estado inválidos.", nil, nil)
		return
	}
	user, _ := admin.UserFromContext(r.Context())
	order, err := h.service.UpdateStatus(r.Context(), r.PathValue("id"), input.Status, input.Note, user.ID)
	if err != nil {
		h.writeError(w, r, err)
		return
	}
	platform.WriteJSON(w, http.StatusOK, order)
}

func (h *AdminHandler) UpdatePayment(w http.ResponseWriter, r *http.Request) {
	var input PaymentInput
	if err := platform.DecodeJSON(w, r, &input); err != nil {
		platform.WriteError(w, r, http.StatusBadRequest, "VALIDATION_ERROR", "Datos de pago inválidos.", nil, nil)
		return
	}
	user, _ := admin.UserFromContext(r.Context())
	order, err := h.service.UpdatePayment(r.Context(), r.PathValue("id"), input.Status, input.Reference, user.ID)
	if err != nil {
		h.writeError(w, r, err)
		return
	}
	platform.WriteJSON(w, http.StatusOK, order)
}

func (h *AdminHandler) UpdateDelivery(w http.ResponseWriter, r *http.Request) {
	var input DeliveryInput
	if err := platform.DecodeJSON(w, r, &input); err != nil {
		platform.WriteError(w, r, http.StatusBadRequest, "VALIDATION_ERROR", "Datos de entrega inválidos.", nil, nil)
		return
	}
	user, _ := admin.UserFromContext(r.Context())
	order, err := h.service.UpdateDelivery(r.Context(), r.PathValue("id"), input, user.ID)
	if err != nil {
		h.writeError(w, r, err)
		return
	}
	platform.WriteJSON(w, http.StatusOK, order)
}

func (h *AdminHandler) UpdateNotes(w http.ResponseWriter, r *http.Request) {
	var input NotesInput
	if err := platform.DecodeJSON(w, r, &input); err != nil {
		platform.WriteError(w, r, http.StatusBadRequest, "VALIDATION_ERROR", "Datos de nota inválidos.", nil, nil)
		return
	}
	user, _ := admin.UserFromContext(r.Context())
	order, err := h.service.UpdateNotes(r.Context(), r.PathValue("id"), input.InternalNotes, user.ID)
	if err != nil {
		h.writeError(w, r, err)
		return
	}
	platform.WriteJSON(w, http.StatusOK, order)
}

func (h *AdminHandler) writeError(w http.ResponseWriter, r *http.Request, err error) {
	var stockError *StockError
	switch {
	case errors.Is(err, ErrNotFound):
		platform.WriteError(w, r, http.StatusNotFound, "NOT_FOUND", "Pedido no encontrado.", nil, nil)
	case errors.As(err, &stockError):
		platform.WriteError(w, r, http.StatusConflict, "OUT_OF_STOCK", "No hay stock suficiente para confirmar el pedido.", nil, map[string]any{"issues": stockError.Issues})
	case errors.Is(err, ErrInvalidTransition):
		platform.WriteError(w, r, http.StatusConflict, "INVALID_TRANSITION", "Transición de estado no permitida.", nil, nil)
	default:
		message := err.Error()
		if strings.Contains(message, "must") || strings.Contains(message, "invalid") || strings.Contains(message, "required") || strings.Contains(message, "date") {
			platform.WriteError(w, r, http.StatusBadRequest, "VALIDATION_ERROR", message, nil, nil)
			return
		}
		platform.WriteError(w, r, http.StatusInternalServerError, "INTERNAL_ERROR", "No se pudo completar la operación.", nil, nil)
	}
}

func parseAdminOrderFilter(r *http.Request) (AdminOrderFilter, error) {
	query := r.URL.Query()
	filter := AdminOrderFilter{
		Status: strings.TrimSpace(query.Get("status")),
		Query:  strings.TrimSpace(query.Get("q")),
	}
	var err error
	if filter.Page, err = intFilter(query.Get("page"), 1); err != nil {
		return AdminOrderFilter{}, fmt.Errorf("page inválido")
	}
	if filter.Limit, err = intFilter(query.Get("limit"), 25); err != nil {
		return AdminOrderFilter{}, fmt.Errorf("limit inválido")
	}
	if filter.Limit > 100 {
		filter.Limit = 100
	}
	if from := strings.TrimSpace(query.Get("from")); from != "" {
		parsed, err := time.Parse("2006-01-02", from)
		if err != nil {
			return AdminOrderFilter{}, fmt.Errorf("from debe ser YYYY-MM-DD")
		}
		filter.From = &parsed
	}
	if to := strings.TrimSpace(query.Get("to")); to != "" {
		parsed, err := time.Parse("2006-01-02", to)
		if err != nil {
			return AdminOrderFilter{}, fmt.Errorf("to debe ser YYYY-MM-DD")
		}
		parsed = parsed.Add(24 * time.Hour)
		filter.To = &parsed
	}
	return filter, nil
}

func intFilter(raw string, fallback int) (int, error) {
	if strings.TrimSpace(raw) == "" {
		return fallback, nil
	}
	return strconv.Atoi(raw)
}
