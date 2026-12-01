package catalog

import "errors"

var (
	ErrConflict            = errors.New("catalog: conflict")
	ErrCategoryHasProducts = errors.New("catalog: category has active products")
)

type AdminProduct struct {
	ID           string      `json:"id"`
	Name         string      `json:"name"`
	Slug         string      `json:"slug"`
	Status       string      `json:"status"`
	Featured     bool        `json:"featured"`
	IsBundle     bool        `json:"is_bundle"`
	Category     CategoryRef `json:"category"`
	VariantCount int         `json:"variant_count"`
	TotalStock   int         `json:"total_stock"`
	PriceFromCOP *int64      `json:"price_from_cop,omitempty"`
	PriceToCOP   *int64      `json:"price_to_cop,omitempty"`
}

type AdminProductPage struct {
	Items      []AdminProduct
	Page       int
	Limit      int
	Total      int64
	TotalPages int
}

type AdminProductFilter struct {
	Query    string
	Status   string
	Category string
	Page     int
	Limit    int
}

func (f AdminProductFilter) normalized() AdminProductFilter {
	if f.Page < 1 {
		f.Page = 1
	}
	if f.Limit < 1 {
		f.Limit = 24
	}
	if f.Limit > 100 {
		f.Limit = 100
	}
	return f
}

type CategoryInput struct {
	ParentID    *string `json:"parent_id"`
	Name        string  `json:"name"`
	Slug        string  `json:"slug"`
	Description string  `json:"description"`
	SortOrder   int     `json:"sort_order"`
	Active      bool    `json:"active"`
}

type ProductInput struct {
	CategoryID       string   `json:"category_id"`
	Name             string   `json:"name"`
	Slug             string   `json:"slug"`
	ShortDescription string   `json:"short_description"`
	Description      string   `json:"description"`
	Brand            string   `json:"brand"`
	Firmness         *int     `json:"firmness"`
	CoreType         string   `json:"core_type"`
	Tags             []string `json:"tags"`
	Specs            []Spec   `json:"specs"`
	IsBundle         bool     `json:"is_bundle"`
	Status           string   `json:"status"`
	Featured         bool     `json:"featured"`
	MetaTitle        string   `json:"meta_title"`
	MetaDescription  string   `json:"meta_description"`
}

type VariantInput struct {
	SKU               string   `json:"sku"`
	Name              string   `json:"name"`
	SizeLabel         string   `json:"size_label"`
	Configuration     string   `json:"configuration"`
	Color             string   `json:"color"`
	Finish            string   `json:"finish"`
	WidthCM           *int     `json:"width_cm"`
	LengthCM          *int     `json:"length_cm"`
	HeightCM          *int     `json:"height_cm"`
	PriceCOP          int64    `json:"price_cop"`
	CompareAtPriceCOP *int64   `json:"compare_at_price_cop"`
	StockQuantity     int      `json:"stock_quantity"`
	LowStockThreshold int      `json:"low_stock_threshold"`
	TrackStock        bool     `json:"track_stock"`
	ShippingClass     string   `json:"shipping_class"`
	RequiresAssembly  bool     `json:"requires_assembly"`
	PackageCount      int      `json:"package_count"`
	WeightKG          *float64 `json:"weight_kg"`
	Specs             []Spec   `json:"specs"`
	Active            bool     `json:"active"`
	SortOrder         int      `json:"sort_order"`
}

type ImageInput struct {
	SourceType string  `json:"source_type"`
	SourceURL  string  `json:"source_url"`
	Alt        string  `json:"alt"`
	VariantID  *string `json:"variant_id"`
	SortOrder  int     `json:"sort_order"`
}

type ImageUpdateInput struct {
	SourceURL string  `json:"source_url"`
	Alt       string  `json:"alt"`
	VariantID *string `json:"variant_id"`
	SortOrder int     `json:"sort_order"`
}

type ImageValidation struct {
	FileID      string `json:"drive_file_id"`
	PreviewURL  string `json:"preview_url"`
	ContentType string `json:"content_type"`
}
