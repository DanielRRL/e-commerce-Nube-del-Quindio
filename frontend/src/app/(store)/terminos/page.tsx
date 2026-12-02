import { PageHeader } from "@/components/store/page-header";
import { Container } from "@/components/ui/container";

export default function TermsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Legal"
        title="Términos y condiciones"
        description="Las reglas claras para comprar, recibir y disfrutar tu descanso."
      />
      <Container className="prose-warm max-w-3xl py-12 text-sm">
        <p>
          Este documento está en revisión y debe validarse con un abogado antes
          del lanzamiento. Nube Quindío vende productos de descanso con entrega
          local en Armenia y municipios cercanos.
        </p>
        <h2>Precios y pedidos</h2>
        <p>
          Los precios se muestran en pesos colombianos. Un pedido queda pendiente
          hasta que el negocio confirme disponibilidad, pago y entrega.
        </p>
        <h2>Envíos</h2>
        <p>
          La tarifa depende del municipio y del tipo de producto. Los productos
          voluminosos, divididos o que requieren armado pueden tener condiciones
          especiales.
        </p>
        <h2>Garantía y devoluciones</h2>
        <p>
          La garantía cubre defectos de fabricación según las condiciones del
          producto y del proveedor. Las solicitudes se atienden por WhatsApp.
        </p>
        <h2>Retracto</h2>
        <p>
          Aplicaremos la normativa colombiana de protección al consumidor. Las
          condiciones específicas se publicarán antes de habilitar pagos en
          línea.
        </p>
      </Container>
    </>
  );
}
