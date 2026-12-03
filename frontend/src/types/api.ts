export type Spec = {
  label: string;
  value: string;
};

export type Category = {
  id: string;
  parent_id?: string;
  name: string;
  slug: string;
  description?: string;
  sort_order: number;
  product_count: number;
};

export type ImageAsset = {
  id: string;
  variant_id?: string;
  alt: string;
  sort_order: number;
  url: string;
  url_600: string;
  url_1200: string;
  url_1600: string;
};

export type Variant = {
  id: string;
  sku: string;
  name: string;
  size_label?: string;
  configuration?: string;
  color?: string;
  finish?: string;
  width_cm?: number;
  length_cm?: number;
  height_cm?: number;
  price_cop: number;
  compare_at_price_cop?: number;
  stock_quantity: number;
  low_stock_threshold: number;
  track_stock: boolean;
  shipping_class: "boxed" | "standard" | "oversized" | "split";
  requires_assembly: boolean;
  package_count: number;
  specs: Spec[];
  sort_order: number;
  active: boolean;
  available: boolean;
  availability_label: string;
  savings_cop?: number;
};

export type BundleComponent = {
  bundle_variant_id: string;
  component_variant_id: string;
  component_name: string;
  component_sku: string;
  quantity: number;
  unit_price_cop: number;
};

export type ProductCard = {
  id: string;
  name: string;
  slug: string;
  short_description?: string;
  brand?: string;
  category: { name: string; slug: string };
  price_from_cop?: number;
  price_to_cop?: number;
  compare_at_from_cop?: number;
  available: boolean;
  availability_label: string;
  is_bundle: boolean;
  featured: boolean;
  tags: string[];
  image?: ImageAsset;
};

export type Product = {
  id: string;
  category_id: string;
  category: { name: string; slug: string };
  name: string;
  slug: string;
  short_description?: string;
  description?: string;
  brand?: string;
  firmness?: number;
  core_type?: string;
  tags: string[];
  specs: Spec[];
  is_bundle: boolean;
  status: string;
  featured: boolean;
  meta_title?: string;
  meta_description?: string;
  variants: Variant[];
  images: ImageAsset[];
  bundle_components?: BundleComponent[];
  savings_cop?: number;
  related?: ProductCard[];
};

export type Pagination = {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
};

export type ProductListResponse = {
  data: ProductCard[];
  pagination: Pagination;
};

export type DeliveryZone = {
  id: string;
  department: string;
  city: string;
  zone_name?: string;
  base_fee_cop: number;
  oversize_fee_cop: number;
  free_shipping_from_cop?: number;
  eta_text?: string;
  active: boolean;
  sort_order: number;
};

export type StoreSettings = {
  business_name: string;
  whatsapp_number: string;
  phone?: string;
  email?: string;
  address?: string;
  city: string;
  department: string;
  opening_hours?: string;
  instagram_url?: string;
  facebook_url?: string;
  tiktok_url?: string;
  maps_url?: string;
  announcement?: string;
  hero_title?: string;
  hero_subtitle?: string;
  hero_cta_label?: string;
  hero_cta_url?: string;
  accept_orders: boolean;
  closed_message?: string;
  cash_on_delivery_enabled: boolean;
  transfer_enabled: boolean;
};

export type QuoteItemInput = {
  variant_id: string;
  quantity: number;
};

export type CheckoutQuoteRequest = {
  items: QuoteItemInput[];
  fulfillment_type: "delivery" | "pickup";
  delivery_zone_id?: string;
};

export type QuoteIssue = {
  code: string;
  variant_id: string;
  message: string;
};

export type QuoteItem = {
  variant_id: string;
  product_name: string;
  variant_name: string;
  sku: string;
  product_slug: string;
  quantity: number;
  unit_price_cop: number;
  line_total_cop: number;
  available: boolean;
  available_quantity: number;
  is_bundle: boolean;
  shipping_class: string;
  issue?: string;
  components?: {
    variant_id: string;
    name: string;
    sku: string;
    quantity: number;
    unit_price_cop: number;
  }[];
};

export type CheckoutQuote = {
  items: QuoteItem[];
  subtotal_cop: number;
  shipping_cop: number;
  free_shipping_applied: boolean;
  total_cop: number;
  zone?: DeliveryZone;
  issues: QuoteIssue[];
};

export type OrderInput = {
  idempotency_key: string;
  items: QuoteItemInput[];
  fulfillment_type: "delivery" | "pickup";
  delivery_zone_id?: string;
  customer: {
    name: string;
    phone: string;
    email?: string;
  };
  shipping: {
    department: string;
    city: string;
    neighborhood?: string;
    address: string;
    notes?: string;
  };
  payment_method: "whatsapp" | "transfer" | "cash_on_delivery";
  customer_notes?: string;
  expected_total_cop: number;
  privacy_accepted: boolean;
  utm?: {
    source?: string;
    medium?: string;
    campaign?: string;
  };
  website?: string;
};

export type PublicOrderComponent = {
  component_name: string;
  component_sku: string;
  quantity: number;
  unit_price_cop: number;
};

export type PublicOrderItem = {
  product_name: string;
  variant_name: string;
  sku: string;
  quantity: number;
  unit_price_cop: number;
  line_total_cop: number;
  is_bundle: boolean;
  components?: PublicOrderComponent[];
};

export type PublicOrder = {
  order_number: number;
  status: string;
  payment_status: string;
  payment_method: string;
  fulfillment_type: string;
  customer_name: string;
  customer_phone: string;
  shipping_city?: string;
  shipping_neighborhood?: string;
  subtotal_cop: number;
  shipping_cop: number;
  total_cop: number;
  items: PublicOrderItem[];
  created_at: string;
  whatsapp_url?: string;
};

export type OrderItem = {
  id: string;
  variant_id?: string;
  product_name: string;
  variant_name: string;
  sku: string;
  quantity: number;
  unit_price_cop: number;
  line_total_cop: number;
  is_bundle: boolean;
  components?: {
    component_variant_id?: string;
    component_name: string;
    component_sku: string;
    quantity: number;
    unit_price_cop: number;
  }[];
};

export type Order = {
  id: string;
  order_number: number;
  public_token?: string;
  status: string;
  payment_status: string;
  payment_method: string;
  fulfillment_type: string;
  customer_name: string;
  customer_phone: string;
  customer_email?: string;
  shipping_department?: string;
  shipping_city?: string;
  shipping_neighborhood?: string;
  shipping_address?: string;
  shipping_notes?: string;
  subtotal_cop: number;
  shipping_cop: number;
  total_cop: number;
  items: OrderItem[];
  created_at: string;
  whatsapp_url?: string;
};
