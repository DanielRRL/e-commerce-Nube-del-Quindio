import type { Order, Pagination } from "@/types/api";

export type AdminUser = {
  id: string;
  email: string;
  name: string;
};

export type AdminOrderSummary = {
  id: string;
  order_number: number;
  status: string;
  payment_status: string;
  payment_method: string;
  customer_name: string;
  customer_phone: string;
  shipping_city?: string;
  total_cop: number;
  created_at: string;
};

export type AdminOrderPage = {
  data: AdminOrderSummary[];
  pagination: Pagination;
};

export type OrderStatusHistory = {
  id: string;
  from_status?: string;
  to_status: string;
  note?: string;
  admin_user_id?: string;
  created_at: string;
};

export type AdminOrder = Order & {
  internal_notes?: string;
  customer_notes?: string;
  payment_reference?: string;
  scheduled_delivery_date?: string;
  utm?: {
    source?: string;
    medium?: string;
    campaign?: string;
  };
  status_history?: OrderStatusHistory[];
};

export type DashboardSummary = {
  orders_today: number;
  pending_confirmation: number;
  preparing: number;
  ready_or_in_transit: number;
  orders_month: number;
  revenue_month_cop: number;
  low_stock_count: number;
  recent_orders: AdminOrderSummary[];
};

export type AdminProduct = {
  id: string;
  name: string;
  slug: string;
  status: string;
  featured: boolean;
  is_bundle: boolean;
  category: { name: string; slug: string };
  variant_count: number;
  total_stock: number;
  price_from_cop?: number;
  price_to_cop?: number;
};

export type AdminProductPage = {
  data: AdminProduct[];
  pagination: Pagination;
};

export type AdminCategory = {
  id: string;
  parent_id?: string;
  name: string;
  slug: string;
  description?: string;
  sort_order: number;
  active?: boolean;
  product_count?: number;
};
