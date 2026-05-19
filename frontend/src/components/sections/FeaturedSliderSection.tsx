import { useQuery } from "@tanstack/react-query";
import { productsApi } from "@/api/products";
import FeaturedSlider from "@/components/FeaturedSlider";

export interface FeaturedSliderConfig {
  eyebrow?: string;
  title?: string;
  subtitle?: string;
}

export default function FeaturedSliderSection({
  config,
}: {
  config?: FeaturedSliderConfig;
}) {
  const { data: featured = [] } = useQuery({
    queryKey: ["products", "featured"],
    queryFn: () => productsApi.list({ featured: true }),
  });
  if (featured.length === 0) return null;
  return (
    <div className="pt-12">
      <FeaturedSlider
        products={featured}
        eyebrow={config?.eyebrow}
        title={config?.title}
        subtitle={config?.subtitle}
      />
    </div>
  );
}
