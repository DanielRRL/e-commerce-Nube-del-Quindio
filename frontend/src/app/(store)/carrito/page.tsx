import type { Metadata } from "next";
import { CartView } from "@/components/store/cart-view";
import { PageHeader } from "@/components/store/page-header";
import { Container } from "@/components/ui/container";

export const metadata: Metadata = {
  title: "Carrito",
  robots: { index: false, follow: false },
};

export default function CartPage() {
  return (
    <>
      <PageHeader
        eyebrow="Tu pedido"
        title="Revisa tu carrito."
        description="Ajusta cantidades y continúa al checkout. Todavía no se ha creado ningún pedido."
      />
      <Container className="py-10 sm:py-12">
        <CartView />
      </Container>
    </>
  );
}
