package catalog

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/DanielRRL/e-commerce-Nube-del-Quindio/backend/internal/testutil"
)

func newTestHandler(t *testing.T) (*Handler, catalogFixture) {
	t.Helper()
	pool := testutil.DB(t)
	fixture := seedCatalog(t, pool)
	return NewHandler(NewService(pool)), fixture
}

func TestHandlerListCategories(t *testing.T) {
	handler, _ := newTestHandler(t)
	recorder := httptest.NewRecorder()
	handler.ListCategories(recorder, httptest.NewRequest(http.MethodGet, "/api/v1/categories", nil))

	if recorder.Code != http.StatusOK {
		t.Fatalf("status = %d, want %d", recorder.Code, http.StatusOK)
	}
	var payload struct {
		Data []Category `json:"data"`
	}
	if err := json.Unmarshal(recorder.Body.Bytes(), &payload); err != nil {
		t.Fatalf("decode response: %v", err)
	}
	if len(payload.Data) != 4 {
		t.Fatalf("categories = %d, want 4", len(payload.Data))
	}
}

func TestHandlerListProducts(t *testing.T) {
	handler, fixture := newTestHandler(t)
	recorder := httptest.NewRecorder()
	request := httptest.NewRequest(http.MethodGet, "/api/v1/products?category=colchones", nil)
	handler.ListProducts(recorder, request)

	if recorder.Code != http.StatusOK {
		t.Fatalf("status = %d, want %d", recorder.Code, http.StatusOK)
	}
	var payload struct {
		Data       []ProductCard `json:"data"`
		Pagination struct {
			Page       int   `json:"page"`
			Limit      int   `json:"limit"`
			Total      int64 `json:"total"`
			TotalPages int   `json:"total_pages"`
		} `json:"pagination"`
	}
	if err := json.Unmarshal(recorder.Body.Bytes(), &payload); err != nil {
		t.Fatalf("decode response: %v", err)
	}
	if payload.Pagination.Total != 2 {
		t.Fatalf("total = %d, want 2", payload.Pagination.Total)
	}
	if len(payload.Data) != 2 {
		t.Fatalf("items = %d, want 2", len(payload.Data))
	}
	if payload.Data[0].ID != fixture.ProductMattress {
		t.Fatalf("first item = %s, want %s", payload.Data[0].ID, fixture.ProductMattress)
	}
}

func TestHandlerGetProduct(t *testing.T) {
	handler, _ := newTestHandler(t)
	recorder := httptest.NewRecorder()
	request := httptest.NewRequest(http.MethodGet, "/api/v1/products/colchon-ortopedico-comfort", nil)
	request.SetPathValue("slug", "colchon-ortopedico-comfort")
	handler.GetProduct(recorder, request)

	if recorder.Code != http.StatusOK {
		t.Fatalf("status = %d, want %d", recorder.Code, http.StatusOK)
	}
	var product Product
	if err := json.Unmarshal(recorder.Body.Bytes(), &product); err != nil {
		t.Fatalf("decode response: %v", err)
	}
	if product.Slug != "colchon-ortopedico-comfort" {
		t.Fatalf("slug = %q", product.Slug)
	}
}

func TestHandlerGetProductNotFound(t *testing.T) {
	handler, _ := newTestHandler(t)
	recorder := httptest.NewRecorder()
	request := httptest.NewRequest(http.MethodGet, "/api/v1/products/no-existe", nil)
	request.SetPathValue("slug", "no-existe")
	handler.GetProduct(recorder, request)

	if recorder.Code != http.StatusNotFound {
		t.Fatalf("status = %d, want %d", recorder.Code, http.StatusNotFound)
	}
}

func TestHandlerInvalidFilter(t *testing.T) {
	handler, _ := newTestHandler(t)
	for _, target := range []string{
		"/api/v1/products?firmness_min=99",
		"/api/v1/products?sort=invalid",
		"/api/v1/products?featured=maybe",
		"/api/v1/products?page=0",
	} {
		recorder := httptest.NewRecorder()
		handler.ListProducts(recorder, httptest.NewRequest(http.MethodGet, target, nil))
		if recorder.Code != http.StatusBadRequest {
			t.Fatalf("%s status = %d, want %d", target, recorder.Code, http.StatusBadRequest)
		}
	}
}
