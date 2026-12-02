import { ComingSoon } from "@/components/store/coming-soon";

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <ComingSoon
      title="Categoría en preparación"
      description={`Estamos organizando los productos de ${slug.replaceAll("-", " ")}. Escríbenos si necesitas una medida específica.`}
    />
  );
}
