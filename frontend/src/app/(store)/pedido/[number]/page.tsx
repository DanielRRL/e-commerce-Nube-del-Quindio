import { ComingSoon } from "@/components/store/coming-soon";

export default async function OrderPage({
  params,
}: {
  params: Promise<{ number: string }>;
}) {
  const { number } = await params;
  return (
    <ComingSoon
      title={`Pedido #${number} en preparación`}
      description="Estamos activando la confirmación y el seguimiento de pedidos. Si necesitas revisar tu compra, escríbenos por WhatsApp."
    />
  );
}
