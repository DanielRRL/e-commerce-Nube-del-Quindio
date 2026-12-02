import { Badge } from "@/components/ui/badge";
import { ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS } from "@/lib/checkout";

const orderVariants: Record<
  string,
  "mustard" | "forest" | "success" | "brick" | "sand"
> = {
  pending_confirmation: "mustard",
  confirmed: "forest",
  preparing: "forest",
  ready: "forest",
  in_transit: "forest",
  delivered: "success",
  cancelled: "brick",
};

const paymentVariants: Record<string, "mustard" | "success" | "brick" | "sand"> = {
  pending: "sand",
  paid: "success",
  partial: "mustard",
  refunded: "brick",
};

export function OrderStatusBadge({ status }: { status: string }) {
  return (
    <Badge variant={orderVariants[status] ?? "sand"}>
      {ORDER_STATUS_LABELS[status] ?? status}
    </Badge>
  );
}

export function PaymentStatusBadge({ status }: { status: string }) {
  return (
    <Badge variant={paymentVariants[status] ?? "sand"}>
      {PAYMENT_STATUS_LABELS[status] ?? status}
    </Badge>
  );
}
