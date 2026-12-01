package catalog

import (
	"errors"
	"fmt"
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
	mux.HandleFunc("GET /api/v1/categories", h.ListCategories)
	mux.HandleFunc("GET /api/v1/products", h.ListProducts)
	mux.HandleFunc("GET /api/v1/products/{slug}", h.GetProduct)
}

func (h *Handler) ListCategories(w http.ResponseWriter, r *http.Request) {
	categories, err := h.service.ListCategories(r.Context())
	if err != nil {
		platform.WriteError(w, r, http.StatusInternalServerError, "INTERNAL_ERROR", "No se pudo consultar el catálogo.", nil, nil)
		return
	}
	platform.WriteJSON(w, http.StatusOK, map[string]any{"data": categories})
}

func (h *Handler) ListProducts(w http.ResponseWriter, r *http.Request) {
	filter, err := parseListFilter(r)
	if err != nil {
		platform.WriteError(w, r, http.StatusBadRequest, "VALIDATION_ERROR", err.Error(), nil, nil)
		return
	}
	page, err := h.service.ListProducts(r.Context(), filter)
	if err != nil {
		platform.WriteError(w, r, http.StatusInternalServerError, "INTERNAL_ERROR", "No se pudo consultar el catálogo.", nil, nil)
		return
	}
	platform.WriteJSON(w, http.StatusOK, map[string]any{
		"data": page.Items,
		"pagination": map[string]any{
			"page":        page.Page,
			"limit":       page.Limit,
			"total":       page.Total,
			"total_pages": page.TotalPages,
		},
	})
}

func (h *Handler) GetProduct(w http.ResponseWriter, r *http.Request) {
	slug := strings.TrimSpace(r.PathValue("slug"))
	if slug == "" {
		platform.WriteError(w, r, http.StatusNotFound, "NOT_FOUND", "Producto no encontrado.", nil, nil)
		return
	}
	product, err := h.service.GetProduct(r.Context(), slug)
	if errors.Is(err, ErrNotFound) {
		platform.WriteError(w, r, http.StatusNotFound, "NOT_FOUND", "Producto no encontrado.", nil, nil)
		return
	}
	if err != nil {
		platform.WriteError(w, r, http.StatusInternalServerError, "INTERNAL_ERROR", "No se pudo consultar el producto.", nil, nil)
		return
	}
	platform.WriteJSON(w, http.StatusOK, product)
}

func parseListFilter(r *http.Request) (ListFilter, error) {
	query := r.URL.Query()
	filter := ListFilter{
		Query:    strings.TrimSpace(query.Get("q")),
		Category: strings.TrimSpace(query.Get("category")),
		Tag:      strings.TrimSpace(query.Get("tag")),
		Size:     strings.TrimSpace(query.Get("size")),
		CoreType: strings.TrimSpace(query.Get("core_type")),
	}

	var err error
	if filter.FirmnessMin, err = optionalInt(query.Get("firmness_min")); err != nil {
		return ListFilter{}, fmt.Errorf("firmness_min: %w", err)
	}
	if filter.FirmnessMax, err = optionalInt(query.Get("firmness_max")); err != nil {
		return ListFilter{}, fmt.Errorf("firmness_max: %w", err)
	}
	if filter.FirmnessMin != nil && (*filter.FirmnessMin < 1 || *filter.FirmnessMin > 10) {
		return ListFilter{}, fmt.Errorf("firmness_min must be between 1 and 10")
	}
	if filter.FirmnessMax != nil && (*filter.FirmnessMax < 1 || *filter.FirmnessMax > 10) {
		return ListFilter{}, fmt.Errorf("firmness_max must be between 1 and 10")
	}
	if filter.PriceMin, err = optionalInt64(query.Get("price_min")); err != nil {
		return ListFilter{}, fmt.Errorf("price_min: %w", err)
	}
	if filter.PriceMax, err = optionalInt64(query.Get("price_max")); err != nil {
		return ListFilter{}, fmt.Errorf("price_max: %w", err)
	}
	if filter.PriceMin != nil && *filter.PriceMin < 0 {
		return ListFilter{}, fmt.Errorf("price_min must be greater than or equal to zero")
	}
	if filter.PriceMax != nil && *filter.PriceMax < 0 {
		return ListFilter{}, fmt.Errorf("price_max must be greater than or equal to zero")
	}
	if filter.Featured, err = optionalBool(query.Get("featured")); err != nil {
		return ListFilter{}, fmt.Errorf("featured: %w", err)
	}
	if filter.IsBundle, err = optionalBool(query.Get("is_bundle")); err != nil {
		return ListFilter{}, fmt.Errorf("is_bundle: %w", err)
	}
	filter.Sort = strings.TrimSpace(query.Get("sort"))
	switch filter.Sort {
	case "", "featured", "price_asc", "price_desc", "newest":
	default:
		return ListFilter{}, fmt.Errorf("sort must be featured, price_asc, price_desc or newest")
	}
	if filter.Page, err = intDefault(query.Get("page"), 1); err != nil {
		return ListFilter{}, fmt.Errorf("page: %w", err)
	}
	if filter.Limit, err = intDefault(query.Get("limit"), 24); err != nil {
		return ListFilter{}, fmt.Errorf("limit: %w", err)
	}
	if filter.Page < 1 {
		return ListFilter{}, fmt.Errorf("page must be greater than zero")
	}
	if filter.Limit < 1 {
		return ListFilter{}, fmt.Errorf("limit must be greater than zero")
	}
	if filter.Limit > 100 {
		filter.Limit = 100
	}
	return filter, nil
}

func optionalInt(raw string) (*int, error) {
	if strings.TrimSpace(raw) == "" {
		return nil, nil
	}
	value, err := strconv.Atoi(raw)
	if err != nil {
		return nil, fmt.Errorf("must be an integer")
	}
	return &value, nil
}

func optionalInt64(raw string) (*int64, error) {
	if strings.TrimSpace(raw) == "" {
		return nil, nil
	}
	value, err := strconv.ParseInt(raw, 10, 64)
	if err != nil {
		return nil, fmt.Errorf("must be an integer")
	}
	return &value, nil
}

func optionalBool(raw string) (*bool, error) {
	if strings.TrimSpace(raw) == "" {
		return nil, nil
	}
	value, err := strconv.ParseBool(raw)
	if err != nil {
		return nil, fmt.Errorf("must be true or false")
	}
	return &value, nil
}

func intDefault(raw string, fallback int) (int, error) {
	if strings.TrimSpace(raw) == "" {
		return fallback, nil
	}
	value, err := strconv.Atoi(raw)
	if err != nil {
		return 0, fmt.Errorf("must be an integer")
	}
	return value, nil
}
