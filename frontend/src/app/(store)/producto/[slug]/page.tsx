import { ComingSoon } from "@/components/store/coming-soon";

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <ComingSoon
      title="Producto en preparación"
      description={`Estamos cargando la ficha de ${slug.replaceAll("-", " ")}. Te ayudamos por WhatsApp mientras tanto.`}
    />
  );
}
