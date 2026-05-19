import { useQuery } from "@tanstack/react-query";
import { productsApi } from "@/api/products";
import BestSellersSlider from "@/components/BestSellersSlider";

export interface BestSellersConfig {
  limit?: number;
  eyebrow?: string;
  title?: string;
  subtitle?: string;
}

export default function BestSellersSection({
  config,
}: {
  config: BestSellersConfig;
}) {
  const limit = config.limit ?? 10;
  const { data: products = [] } = useQuery({
    queryKey: ["products", "best-sellers", limit],
    queryFn: () => productsApi.bestSellers(limit),
  });
  if (products.length === 0) return null;
  return (
    <BestSellersSlider
      products={products}
      eyebrow={config.eyebrow}
      title={config.title}
      subtitle={config.subtitle}
    />
  );
}
