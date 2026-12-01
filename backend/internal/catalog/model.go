package catalog

import "errors"

var ErrNotFound = errors.New("catalog: not found")

type Spec struct {
	Label string `json:"label"`
	Value string `json:"value"`
}

type Category struct {
	ID           string  `json:"id"`
	ParentID     *string `json:"parent_id,omitempty"`
	Name         string  `json:"name"`
	Slug         string  `json:"slug"`
	Description  string  `json:"description,omitempty"`
	SortOrder    int     `json:"sort_order"`
	ProductCount int     `json:"product_count"`
}

type CategoryRef struct {
	Name string `json:"name"`
	Slug string `json:"slug"`
}

type Image struct {
	ID          string  `json:"id"`
	ProductID   string  `json:"-"`
	VariantID   *string `json:"variant_id,omitempty"`
	Alt         string  `json:"alt"`
	SortOrder   int     `json:"sort_order"`
	SourceType  string  `json:"-"`
	SourceURL   string  `json:"-"`
	DriveFileID string  `json:"-"`
	URL         string  `json:"url"`
	URL600      string  `json:"url_600"`
	URL1200     string  `json:"url_1200"`
	URL1600     string  `json:"url_1600"`
}

type Variant struct {
	ID                string `json:"id"`
	ProductID         string `json:"-"`
	SKU               string `json:"sku"`
	Name              string `json:"name"`
	SizeLabel         string `json:"size_label,omitempty"`
	Configuration     string `json:"configuration,omitempty"`
	Color             string `json:"color,omitempty"`
	Finish            string `json:"finish,omitempty"`
	WidthCM           *int   `json:"width_cm,omitempty"`
	LengthCM          *int   `json:"length_cm,omitempty"`
	HeightCM          *int   `json:"height_cm,omitempty"`
	PriceCOP          int64  `json:"price_cop"`
	CompareAtPriceCOP *int64 `json:"compare_at_price_cop,omitempty"`
	StockQuantity     int    `json:"stock_quantity"`
	LowStockThreshold int    `json:"low_stock_threshold"`
	TrackStock        bool   `json:"track_stock"`
	ShippingClass     string `json:"shipping_class"`
	RequiresAssembly  bool   `json:"requires_assembly"`
	PackageCount      int    `json:"package_count"`
	Specs             []Spec `json:"specs"`
	SortOrder         int    `json:"sort_order"`
	Active            bool   `json:"active"`
	Available         bool   `json:"available"`
	AvailabilityLabel string `json:"availability_label"`
	SavingsCOP        *int64 `json:"savings_cop,omitempty"`
}

type BundleComponent struct {
	BundleVariantID     string `json:"bundle_variant_id"`
	ComponentVariantID  string `json:"component_variant_id"`
	ComponentName       string `json:"component_name"`
	ComponentSKU        string `json:"component_sku"`
	Quantity            int    `json:"quantity"`
	UnitPriceCOP        int64  `json:"unit_price_cop"`
	ComponentStock      int    `json:"-"`
	ComponentTrackStock bool   `json:"-"`
	ComponentActive     bool   `json:"-"`
}

type ProductCard struct {
	ID                string      `json:"id"`
	Name              string      `json:"name"`
	Slug              string      `json:"slug"`
	ShortDescription  string      `json:"short_description,omitempty"`
	Brand             string      `json:"brand,omitempty"`
	Category          CategoryRef `json:"category"`
	PriceFromCOP      *int64      `json:"price_from_cop,omitempty"`
	PriceToCOP        *int64      `json:"price_to_cop,omitempty"`
	CompareAtFromCOP  *int64      `json:"compare_at_from_cop,omitempty"`
	Available         bool        `json:"available"`
	AvailabilityLabel string      `json:"availability_label"`
	IsBundle          bool        `json:"is_bundle"`
	Featured          bool        `json:"featured"`
	Tags              []string    `json:"tags"`
	Image             *Image      `json:"image,omitempty"`
}

type Product struct {
	ID               string            `json:"id"`
	CategoryID       string            `json:"category_id"`
	Category         CategoryRef       `json:"category"`
	Name             string            `json:"name"`
	Slug             string            `json:"slug"`
	ShortDescription string            `json:"short_description,omitempty"`
	Description      string            `json:"description,omitempty"`
	Brand            string            `json:"brand,omitempty"`
	Firmness         *int              `json:"firmness,omitempty"`
	CoreType         string            `json:"core_type,omitempty"`
	Tags             []string          `json:"tags"`
	Specs            []Spec            `json:"specs"`
	IsBundle         bool              `json:"is_bundle"`
	Status           string            `json:"status,omitempty"`
	Featured         bool              `json:"featured"`
	MetaTitle        string            `json:"meta_title,omitempty"`
	MetaDescription  string            `json:"meta_description,omitempty"`
	Variants         []Variant         `json:"variants"`
	Images           []Image           `json:"images"`
	BundleComponents []BundleComponent `json:"bundle_components,omitempty"`
	SavingsCOP       *int64            `json:"savings_cop,omitempty"`
	Related          []ProductCard     `json:"related,omitempty"`
}

type ProductPage struct {
	Items      []ProductCard
	Page       int
	Limit      int
	Total      int64
	TotalPages int
}

type ListFilter struct {
	Query       string
	Category    string
	Tag         string
	Size        string
	FirmnessMin *int
	FirmnessMax *int
	CoreType    string
	PriceMin    *int64
	PriceMax    *int64
	Featured    *bool
	IsBundle    *bool
	Sort        string
	Page        int
	Limit       int
}

func (f ListFilter) normalized() ListFilter {
	if f.Page < 1 {
		f.Page = 1
	}
	if f.Limit < 1 {
		f.Limit = 24
	}
	if f.Limit > 100 {
		f.Limit = 100
	}
	if f.Sort == "" {
		f.Sort = "featured"
	}
	return f
}

func (p ProductPage) TotalPagesCount() int {
	if p.Limit <= 0 {
		return 0
	}
	return int((p.Total + int64(p.Limit) - 1) / int64(p.Limit))
}

func (i *Image) buildURLs() {
	urls := ImageURLsFor(i.SourceType, i.SourceURL, i.DriveFileID)
	i.URL = urls.URL
	i.URL600 = urls.URL600
	i.URL1200 = urls.URL1200
	i.URL1600 = urls.URL1600
}

type ImageURLs struct {
	URL     string
	URL600  string
	URL1200 string
	URL1600 string
	URL2000 string
}

// ImageURLsFor returns the public URLs for a stored image.
func ImageURLsFor(sourceType, sourceURL, driveFileID string) ImageURLs {
	if sourceType != "drive" || driveFileID == "" {
		return ImageURLs{
			URL:     sourceURL,
			URL600:  sourceURL,
			URL1200: sourceURL,
			URL1600: sourceURL,
			URL2000: sourceURL,
		}
	}
	base := "/media/drive/" + driveFileID
	return ImageURLs{
		URL:     base,
		URL600:  base + "?w=600",
		URL1200: base + "?w=1200",
		URL1600: base + "?w=1600",
		URL2000: base + "?w=2000",
	}
}
