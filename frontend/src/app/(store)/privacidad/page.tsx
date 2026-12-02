import { PageHeader } from "@/components/store/page-header";
import { Container } from "@/components/ui/container";

export default function PrivacyPage() {
  return (
    <>
      <PageHeader
        eyebrow="Legal"
        title="Política de privacidad"
        description="Cómo cuidamos tus datos cuando compras o conversas con Nube Quindío."
      />
      <Container className="prose-warm max-w-3xl py-12 text-sm">
        <p>
          Esta política está en revisión por el negocio y debe validarse con un
          abogado antes del lanzamiento. El objetivo es tratar solo los datos
          necesarios para atender tu pedido y tu entrega.
        </p>
        <h2>Datos que usamos</h2>
        <p>
          Nombre, teléfono, correo opcional, municipio, dirección y notas de
          entrega. También podemos registrar el origen de la visita para medir
          campañas.
        </p>
        <h2>Para qué los usamos</h2>
        <p>
          Confirmar disponibilidad, preparar el pedido, coordinar el pago y la
          entrega, atender garantías y responder tus mensajes.
        </p>
        <h2>Tus derechos</h2>
        <p>
          Puedes solicitar acceso, actualización o eliminación de tus datos
          escribiendo al correo de contacto. Conservaremos la información
          necesaria por obligaciones legales y contables.
        </p>
        <h2>Contacto</h2>
        <p>
          Escríbenos a hola@nubequindio.com o por WhatsApp para cualquier
          solicitud relacionada con tus datos.
        </p>
      </Container>
    </>
  );
}
