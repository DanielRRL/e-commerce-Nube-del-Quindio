package catalog

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
)

func newAdminTestHandler(t *testing.T) (*AdminHandler, catalogFixture) {
	t.Helper()
	service, fixture := newAdminService(t, true)
	return NewAdminHandler(service), fixture
}

func performAdmin(t *testing.T, handler func(http.ResponseWriter, *http.Request), method, target string, body any, pathValues map[string]string) *httptest.ResponseRecorder {
	t.Helper()
	var reader *bytes.Reader
	if body == nil {
		reader = bytes.NewReader(nil)
	} else {
		encoded, err := json.Marshal(body)
		if err != nil {
			t.Fatal(err)
		}
		reader = bytes.NewReader(encoded)
	}
	request := httptest.NewRequest(method, target, reader)
	for key, value := range pathValues {
		request.SetPathValue(key, value)
	}
	recorder := httptest.NewRecorder()
	handler(recorder, request)
	return recorder
}

func TestAdminHandlerEndpoints(t *testing.T) {
	handler, fixture := newAdminTestHandler(t)

	categoryRecorder := performAdmin(t, handler.CreateCategory, http.MethodPost, "/api/v1/admin/categories",
		map[string]any{"name": "Camas", "slug": "camas", "active": true}, nil)
	if categoryRecorder.Code != http.StatusCreated {
		t.Fatalf("create category status = %d: %s", categoryRecorder.Code, categoryRecorder.Body.String())
	}
	var category Category
	if err := json.Unmarshal(categoryRecorder.Body.Bytes(), &category); err != nil {
		t.Fatal(err)
	}

	categoriesRecorder := performAdmin(t, handler.ListCategories, http.MethodGet, "/api/v1/admin/categories", nil, nil)
	if categoriesRecorder.Code != http.StatusOK {
		t.Fatalf("list categories status = %d", categoriesRecorder.Code)
	}
	updateCategoryRecorder := performAdmin(t, handler.UpdateCategory, http.MethodPut, "/api/v1/admin/categories/"+category.ID,
		map[string]any{"name": "Camas y cabeceros", "slug": "camas", "active": true},
		map[string]string{"id": category.ID})
	if updateCategoryRecorder.Code != http.StatusOK {
		t.Fatalf("update category status = %d: %s", updateCategoryRecorder.Code, updateCategoryRecorder.Body.String())
	}

	productRecorder := performAdmin(t, handler.CreateProduct, http.MethodPost, "/api/v1/admin/products",
		map[string]any{
			"category_id": category.ID,
			"name":        "Cama Nube",
			"slug":        "cama-nube",
			"status":      "draft",
			"specs":       []any{},
			"tags":        []string{"cama"},
		}, nil)
	if productRecorder.Code != http.StatusCreated {
		t.Fatalf("create product status = %d: %s", productRecorder.Code, productRecorder.Body.String())
	}
	var product Product
	if err := json.Unmarshal(productRecorder.Body.Bytes(), &product); err != nil {
		t.Fatal(err)
	}

	listRecorder := performAdmin(t, handler.ListProducts, http.MethodGet, "/api/v1/admin/products?status=draft", nil, nil)
	if listRecorder.Code != http.StatusOK {
		t.Fatalf("list products status = %d", listRecorder.Code)
	}

	getRecorder := performAdmin(t, handler.GetProduct, http.MethodGet, "/api/v1/admin/products/"+product.ID, nil,
		map[string]string{"id": product.ID})
	if getRecorder.Code != http.StatusOK {
		t.Fatalf("get product status = %d", getRecorder.Code)
	}

	updateRecorder := performAdmin(t, handler.UpdateProduct, http.MethodPut, "/api/v1/admin/products/"+product.ID,
		map[string]any{
			"category_id": category.ID,
			"name":        "Cama Nube Actualizada",
			"slug":        "cama-nube-actualizada",
			"status":      "active",
			"specs":       []any{},
			"tags":        []string{"cama"},
		}, map[string]string{"id": product.ID})
	if updateRecorder.Code != http.StatusOK {
		t.Fatalf("update product status = %d: %s", updateRecorder.Code, updateRecorder.Body.String())
	}

	variantRecorder := performAdmin(t, handler.CreateVariant, http.MethodPost, "/api/v1/admin/products/"+product.ID+"/variants",
		map[string]any{
			"sku": "CAMA-140", "name": "Cama 140", "size_label": "Doble",
			"price_cop": 700000, "stock_quantity": 2, "track_stock": true,
			"shipping_class": "split", "package_count": 2,
		}, map[string]string{"id": product.ID})
	if variantRecorder.Code != http.StatusCreated {
		t.Fatalf("create variant status = %d: %s", variantRecorder.Code, variantRecorder.Body.String())
	}
	var variant Variant
	if err := json.Unmarshal(variantRecorder.Body.Bytes(), &variant); err != nil {
		t.Fatal(err)
	}

	variantUpdateRecorder := performAdmin(t, handler.UpdateVariant, http.MethodPut, "/api/v1/admin/variants/"+variant.ID,
		map[string]any{
			"sku": "CAMA-140", "name": "Cama 140", "size_label": "Doble",
			"price_cop": 750000, "track_stock": true, "shipping_class": "split",
			"package_count": 2, "active": true,
		}, map[string]string{"id": variant.ID})
	if variantUpdateRecorder.Code != http.StatusOK {
		t.Fatalf("update variant status = %d: %s", variantUpdateRecorder.Code, variantUpdateRecorder.Body.String())
	}

	stockRecorder := performAdmin(t, handler.AdjustStock, http.MethodPost, "/api/v1/admin/variants/"+variant.ID+"/stock",
		map[string]any{"mode": "delta", "quantity": 1, "reason": "purchase", "note": "Compra"},
		map[string]string{"id": variant.ID})
	if stockRecorder.Code != http.StatusOK {
		t.Fatalf("adjust stock status = %d: %s", stockRecorder.Code, stockRecorder.Body.String())
	}
	movementsRecorder := performAdmin(t, handler.ListMovements, http.MethodGet, "/api/v1/admin/variants/"+variant.ID+"/movements",
		nil, map[string]string{"id": variant.ID})
	if movementsRecorder.Code != http.StatusOK {
		t.Fatalf("list movements status = %d: %s", movementsRecorder.Code, movementsRecorder.Body.String())
	}

	componentsRecorder := performAdmin(t, handler.SetBundleComponents, http.MethodPut, "/api/v1/admin/variants/"+fixture.VariantCombo140+"/components",
		map[string]any{"components": []map[string]any{
			{"component_variant_id": fixture.VariantMattress140, "quantity": 1},
			{"component_variant_id": fixture.VariantBase140, "quantity": 1},
			{"component_variant_id": fixture.VariantPillow, "quantity": 2},
		}}, map[string]string{"id": fixture.VariantCombo140})
	if componentsRecorder.Code != http.StatusNoContent {
		t.Fatalf("set components status = %d: %s", componentsRecorder.Code, componentsRecorder.Body.String())
	}

	imageRecorder := performAdmin(t, handler.CreateImage, http.MethodPost, "/api/v1/admin/products/"+product.ID+"/images",
		map[string]any{
			"source_url": "https://drive.google.com/file/d/abc123/view",
			"alt":        "Cama Nube",
			"sort_order": 0,
		}, map[string]string{"id": product.ID})
	if imageRecorder.Code != http.StatusCreated {
		t.Fatalf("create image status = %d: %s", imageRecorder.Code, imageRecorder.Body.String())
	}
	var image Image
	if err := json.Unmarshal(imageRecorder.Body.Bytes(), &image); err != nil {
		t.Fatal(err)
	}

	validationRecorder := performAdmin(t, handler.ValidateImageURL, http.MethodPost, "/api/v1/admin/media/drive/validate",
		map[string]any{"url": "https://drive.google.com/file/d/abc123/view"}, nil)
	if validationRecorder.Code != http.StatusOK {
		t.Fatalf("validate image status = %d: %s", validationRecorder.Code, validationRecorder.Body.String())
	}

	refreshRecorder := performAdmin(t, handler.RefreshImage, http.MethodPost, "/api/v1/admin/media/drive/abc123/refresh",
		nil, map[string]string{"fileID": "abc123"})
	if refreshRecorder.Code != http.StatusNoContent {
		t.Fatalf("refresh image status = %d: %s", refreshRecorder.Code, refreshRecorder.Body.String())
	}

	reorderRecorder := performAdmin(t, handler.ReorderImages, http.MethodPut, "/api/v1/admin/products/"+product.ID+"/images/order",
		map[string]any{"image_ids": []string{image.ID}}, map[string]string{"id": product.ID})
	if reorderRecorder.Code != http.StatusNoContent {
		t.Fatalf("reorder images status = %d: %s", reorderRecorder.Code, reorderRecorder.Body.String())
	}

	deleteImageRecorder := performAdmin(t, handler.DeleteImage, http.MethodDelete, "/api/v1/admin/products/"+product.ID+"/images/"+image.ID,
		nil, map[string]string{"id": product.ID, "imageID": image.ID})
	if deleteImageRecorder.Code != http.StatusNoContent {
		t.Fatalf("delete image status = %d", deleteImageRecorder.Code)
	}

	archiveVariantRecorder := performAdmin(t, handler.ArchiveVariant, http.MethodDelete, "/api/v1/admin/variants/"+variant.ID,
		nil, map[string]string{"id": variant.ID})
	if archiveVariantRecorder.Code != http.StatusNoContent {
		t.Fatalf("archive variant status = %d", archiveVariantRecorder.Code)
	}

	archiveProductRecorder := performAdmin(t, handler.ArchiveProduct, http.MethodDelete, "/api/v1/admin/products/"+product.ID,
		nil, map[string]string{"id": product.ID})
	if archiveProductRecorder.Code != http.StatusNoContent {
		t.Fatalf("archive product status = %d", archiveProductRecorder.Code)
	}

	archiveCategoryRecorder := performAdmin(t, handler.ArchiveCategory, http.MethodDelete, "/api/v1/admin/categories/"+category.ID,
		nil, map[string]string{"id": category.ID})
	if archiveCategoryRecorder.Code != http.StatusNoContent {
		t.Fatalf("archive category status = %d: %s", archiveCategoryRecorder.Code, archiveCategoryRecorder.Body.String())
	}
}
