import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { productsApi } from "@/api/products";
import ProductCard from "@/components/ProductCard";

export interface LatestProductsConfig {
  title?: string;
  subtitle?: string;
  limit?: number;
}

export default function LatestProductsSection({
  config,
}: {
  config: LatestProductsConfig;
}) {
  const limit = config.limit ?? 8;
  const { data: products = [], isLoading } = useQuery({
    queryKey: ["products", "home"],
    queryFn: () => productsApi.list(),
  });
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex items-end justify-between mb-6">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-navy-900">
            {config.title || "Latest arrivals"}
          </h2>
          {config.subtitle && (
            <p className="text-navy-500 text-sm mt-1">{config.subtitle}</p>
          )}
        </div>
        <Link
          to="/products"
          className="text-sm text-navy-700 hover:text-navy-900 flex items-center gap-1"
        >
          View all <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {isLoading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: limit }).map((_, i) => (
            <div
              key={i}
              className="card aspect-[3/4] animate-pulse bg-silver-100"
            />
          ))}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {products.slice(0, limit).map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </section>
  );
}
