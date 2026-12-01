package catalog

import (
	"errors"
	"net/http"
	"strconv"
	"strings"

	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/internal/admin"
	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/internal/platform"
)

type AdminHandler struct {
	service *AdminService
}

func NewAdminHandler(service *AdminService) *AdminHandler {
	return &AdminHandler{service: service}
}

func (h *AdminHandler) Register(mux *http.ServeMux) {
	mux.HandleFunc("GET /api/v1/admin/categories", h.ListCategories)
	mux.HandleFunc("POST /api/v1/admin/categories", h.CreateCategory)
	mux.HandleFunc("PUT /api/v1/admin/categories/{id}", h.UpdateCategory)
	mux.HandleFunc("DELETE /api/v1/admin/categories/{id}", h.ArchiveCategory)

	mux.HandleFunc("GET /api/v1/admin/products", h.ListProducts)
	mux.HandleFunc("POST /api/v1/admin/products", h.CreateProduct)
	mux.HandleFunc("GET /api/v1/admin/products/{id}", h.GetProduct)
	mux.HandleFunc("PUT /api/v1/admin/products/{id}", h.UpdateProduct)
	mux.HandleFunc("DELETE /api/v1/admin/products/{id}", h.ArchiveProduct)

	mux.HandleFunc("POST /api/v1/admin/products/{id}/variants", h.CreateVariant)
	mux.HandleFunc("PUT /api/v1/admin/variants/{id}", h.UpdateVariant)
	mux.HandleFunc("DELETE /api/v1/admin/variants/{id}", h.ArchiveVariant)
	mux.HandleFunc("POST /api/v1/admin/variants/{id}/stock", h.AdjustStock)
	mux.HandleFunc("GET /api/v1/admin/variants/{id}/movements", h.ListMovements)
	mux.HandleFunc("PUT /api/v1/admin/variants/{id}/components", h.SetBundleComponents)

	mux.HandleFunc("POST /api/v1/admin/products/{id}/images", h.CreateImage)
	mux.HandleFunc("PUT /api/v1/admin/products/{id}/images/order", h.ReorderImages)
	mux.HandleFunc("PUT /api/v1/admin/products/{id}/images/{imageID}", h.UpdateImage)
	mux.HandleFunc("DELETE /api/v1/admin/products/{id}/images/{imageID}", h.DeleteImage)
	mux.HandleFunc("POST /api/v1/admin/media/drive/validate", h.ValidateImageURL)
	mux.HandleFunc("POST /api/v1/admin/media/drive/{fileID}/refresh", h.RefreshImage)
}

func (h *AdminHandler) ListCategories(w http.ResponseWriter, r *http.Request) {
	categories, err := h.service.ListCategories(r.Context())
	if err != nil {
		h.writeError(w, r, err)
		return
	}
	platform.WriteJSON(w, http.StatusOK, map[string]any{"data": categories})
}

func (h *AdminHandler) CreateCategory(w http.ResponseWriter, r *http.Request) {
	var input CategoryInput
	if err := platform.DecodeJSON(w, r, &input); err != nil {
		platform.WriteError(w, r, http.StatusBadRequest, "VALIDATION_ERROR", "Datos de categoría inválidos.", nil, nil)
		return
	}
	input.Active = true
	category, err := h.service.CreateCategory(r.Context(), input)
	if err != nil {
		h.writeError(w, r, err)
		return
	}
	platform.WriteJSON(w, http.StatusCreated, category)
}

func (h *AdminHandler) UpdateCategory(w http.ResponseWriter, r *http.Request) {
	var input CategoryInput
	if err := platform.DecodeJSON(w, r, &input); err != nil {
		platform.WriteError(w, r, http.StatusBadRequest, "VALIDATION_ERROR", "Datos de categoría inválidos.", nil, nil)
		return
	}
	category, err := h.service.UpdateCategory(r.Context(), r.PathValue("id"), input)
	if err != nil {
		h.writeError(w, r, err)
		return
	}
	platform.WriteJSON(w, http.StatusOK, category)
}

func (h *AdminHandler) ArchiveCategory(w http.ResponseWriter, r *http.Request) {
	if err := h.service.ArchiveCategory(r.Context(), r.PathValue("id")); err != nil {
		h.writeError(w, r, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (h *AdminHandler) ListProducts(w http.ResponseWriter, r *http.Request) {
	filter := AdminProductFilter{
		Query:    strings.TrimSpace(r.URL.Query().Get("q")),
		Status:   strings.TrimSpace(r.URL.Query().Get("status")),
		Category: strings.TrimSpace(r.URL.Query().Get("category")),
	}
	var err error
	if filter.Page, err = adminIntDefault(r.URL.Query().Get("page"), 1); err != nil {
		platform.WriteError(w, r, http.StatusBadRequest, "VALIDATION_ERROR", "page inválido.", nil, nil)
		return
	}
	if filter.Limit, err = adminIntDefault(r.URL.Query().Get("limit"), 24); err != nil {
		platform.WriteError(w, r, http.StatusBadRequest, "VALIDATION_ERROR", "limit inválido.", nil, nil)
		return
	}
	page, err := h.service.ListProducts(r.Context(), filter)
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

func (h *AdminHandler) CreateProduct(w http.ResponseWriter, r *http.Request) {
	var input ProductInput
	if err := platform.DecodeJSON(w, r, &input); err != nil {
		platform.WriteError(w, r, http.StatusBadRequest, "VALIDATION_ERROR", "Datos de producto inválidos.", nil, nil)
		return
	}
	product, err := h.service.CreateProduct(r.Context(), input)
	if err != nil {
		h.writeError(w, r, err)
		return
	}
	platform.WriteJSON(w, http.StatusCreated, product)
}

func (h *AdminHandler) GetProduct(w http.ResponseWriter, r *http.Request) {
	product, err := h.service.GetProduct(r.Context(), r.PathValue("id"))
	if err != nil {
		h.writeError(w, r, err)
		return
	}
	platform.WriteJSON(w, http.StatusOK, product)
}

func (h *AdminHandler) UpdateProduct(w http.ResponseWriter, r *http.Request) {
	var input ProductInput
	if err := platform.DecodeJSON(w, r, &input); err != nil {
		platform.WriteError(w, r, http.StatusBadRequest, "VALIDATION_ERROR", "Datos de producto inválidos.", nil, nil)
		return
	}
	product, err := h.service.UpdateProduct(r.Context(), r.PathValue("id"), input)
	if err != nil {
		h.writeError(w, r, err)
		return
	}
	platform.WriteJSON(w, http.StatusOK, product)
}

func (h *AdminHandler) ArchiveProduct(w http.ResponseWriter, r *http.Request) {
	if err := h.service.ArchiveProduct(r.Context(), r.PathValue("id")); err != nil {
		h.writeError(w, r, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (h *AdminHandler) CreateVariant(w http.ResponseWriter, r *http.Request) {
	var input VariantInput
	if err := platform.DecodeJSON(w, r, &input); err != nil {
		platform.WriteError(w, r, http.StatusBadRequest, "VALIDATION_ERROR", "Datos de variante inválidos.", nil, nil)
		return
	}
	input.Active = true
	user, _ := admin.UserFromContext(r.Context())
	variant, err := h.service.CreateVariant(r.Context(), r.PathValue("id"), input, user.ID)
	if err != nil {
		h.writeError(w, r, err)
		return
	}
	platform.WriteJSON(w, http.StatusCreated, variant)
}

func (h *AdminHandler) UpdateVariant(w http.ResponseWriter, r *http.Request) {
	var input VariantInput
	if err := platform.DecodeJSON(w, r, &input); err != nil {
		platform.WriteError(w, r, http.StatusBadRequest, "VALIDATION_ERROR", "Datos de variante inválidos.", nil, nil)
		return
	}
	variant, err := h.service.UpdateVariant(r.Context(), r.PathValue("id"), input)
	if err != nil {
		h.writeError(w, r, err)
		return
	}
	platform.WriteJSON(w, http.StatusOK, variant)
}

func (h *AdminHandler) ArchiveVariant(w http.ResponseWriter, r *http.Request) {
	if err := h.service.ArchiveVariant(r.Context(), r.PathValue("id")); err != nil {
		h.writeError(w, r, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (h *AdminHandler) CreateImage(w http.ResponseWriter, r *http.Request) {
	var input ImageInput
	if err := platform.DecodeJSON(w, r, &input); err != nil {
		platform.WriteError(w, r, http.StatusBadRequest, "VALIDATION_ERROR", "Datos de imagen inválidos.", nil, nil)
		return
	}
	image, err := h.service.CreateImage(r.Context(), r.PathValue("id"), input)
	if err != nil {
		h.writeError(w, r, err)
		return
	}
	platform.WriteJSON(w, http.StatusCreated, image)
}

func (h *AdminHandler) UpdateImage(w http.ResponseWriter, r *http.Request) {
	var input ImageUpdateInput
	if err := platform.DecodeJSON(w, r, &input); err != nil {
		platform.WriteError(w, r, http.StatusBadRequest, "VALIDATION_ERROR", "Datos de imagen inválidos.", nil, nil)
		return
	}
	image, err := h.service.UpdateImage(r.Context(), r.PathValue("id"), r.PathValue("imageID"), input)
	if err != nil {
		h.writeError(w, r, err)
		return
	}
	platform.WriteJSON(w, http.StatusOK, image)
}

func (h *AdminHandler) DeleteImage(w http.ResponseWriter, r *http.Request) {
	if err := h.service.DeleteImage(r.Context(), r.PathValue("id"), r.PathValue("imageID")); err != nil {
		h.writeError(w, r, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (h *AdminHandler) ReorderImages(w http.ResponseWriter, r *http.Request) {
	var input struct {
		ImageIDs []string `json:"image_ids"`
	}
	if err := platform.DecodeJSON(w, r, &input); err != nil || len(input.ImageIDs) == 0 {
		platform.WriteError(w, r, http.StatusBadRequest, "VALIDATION_ERROR", "image_ids es obligatorio.", nil, nil)
		return
	}
	if err := h.service.ReorderImages(r.Context(), r.PathValue("id"), input.ImageIDs); err != nil {
		h.writeError(w, r, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (h *AdminHandler) ValidateImageURL(w http.ResponseWriter, r *http.Request) {
	var input struct {
		URL string `json:"url"`
	}
	if err := platform.DecodeJSON(w, r, &input); err != nil {
		platform.WriteError(w, r, http.StatusBadRequest, "VALIDATION_ERROR", "URL inválida.", nil, nil)
		return
	}
	validation, err := h.service.ValidateImageURL(r.Context(), input.URL)
	if err != nil {
		platform.WriteError(w, r, http.StatusUnprocessableEntity, "IMAGE_UNREACHABLE", "No se pudo validar la imagen de Drive.", nil, nil)
		return
	}
	platform.WriteJSON(w, http.StatusOK, validation)
}

func (h *AdminHandler) RefreshImage(w http.ResponseWriter, r *http.Request) {
	if err := h.service.RefreshImage(r.PathValue("fileID")); err != nil {
		platform.WriteError(w, r, http.StatusBadRequest, "IMAGE_REFRESH_FAILED", "No se pudo refrescar la imagen.", nil, nil)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (h *AdminHandler) writeError(w http.ResponseWriter, r *http.Request, err error) {
	switch {
	case errors.Is(err, ErrNotFound):
		platform.WriteError(w, r, http.StatusNotFound, "NOT_FOUND", "Recurso no encontrado.", nil, nil)
	case errors.Is(err, ErrConflict), errors.Is(err, ErrCategoryHasProducts):
		platform.WriteError(w, r, http.StatusConflict, "CONFLICT", err.Error(), nil, nil)
	case isValidationError(err):
		platform.WriteError(w, r, http.StatusBadRequest, "VALIDATION_ERROR", err.Error(), nil, nil)
	default:
		platform.WriteError(w, r, http.StatusInternalServerError, "INTERNAL_ERROR", "No se pudo completar la operación.", nil, nil)
	}
}

func isValidationError(err error) bool {
	message := err.Error()
	return strings.Contains(message, "must") ||
		strings.Contains(message, "required") ||
		strings.Contains(message, "greater") ||
		strings.Contains(message, "between") ||
		strings.Contains(message, "invalid") ||
		strings.Contains(message, "negative")
}

func adminIntDefault(raw string, fallback int) (int, error) {
	if strings.TrimSpace(raw) == "" {
		return fallback, nil
	}
	return strconv.Atoi(raw)
}

func (h *AdminHandler) AdjustStock(w http.ResponseWriter, r *http.Request) {
	var input struct {
		Mode     string `json:"mode"`
		Quantity int    `json:"quantity"`
		Reason   string `json:"reason"`
		Note     string `json:"note"`
	}
	if err := platform.DecodeJSON(w, r, &input); err != nil {
		platform.WriteError(w, r, http.StatusBadRequest, "VALIDATION_ERROR", "Datos de inventario inválidos.", nil, nil)
		return
	}
	user, _ := admin.UserFromContext(r.Context())
	variant, err := h.service.AdjustStock(r.Context(), r.PathValue("id"), input.Mode, input.Quantity, input.Reason, input.Note, user.ID)
	if err != nil {
		h.writeError(w, r, err)
		return
	}
	platform.WriteJSON(w, http.StatusOK, variant)
}

func (h *AdminHandler) ListMovements(w http.ResponseWriter, r *http.Request) {
	movements, err := h.service.ListMovements(r.Context(), r.PathValue("id"))
	if err != nil {
		h.writeError(w, r, err)
		return
	}
	platform.WriteJSON(w, http.StatusOK, map[string]any{"data": movements})
}

func (h *AdminHandler) SetBundleComponents(w http.ResponseWriter, r *http.Request) {
	var input struct {
		Components []BundleComponentInput `json:"components"`
	}
	if err := platform.DecodeJSON(w, r, &input); err != nil {
		platform.WriteError(w, r, http.StatusBadRequest, "VALIDATION_ERROR", "Datos de combo inválidos.", nil, nil)
		return
	}
	if err := h.service.SetBundleComponents(r.Context(), r.PathValue("id"), input.Components); err != nil {
		h.writeError(w, r, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}
