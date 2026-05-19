import { Link } from "react-router-dom";
import { Download, Package } from "lucide-react";
import type { Product } from "@/types";
import { primaryImage } from "@/api/client";

export default function ProductCard({ product }: { product: Product }) {
  const isDigital = product.type === "digital";
  const cover = primaryImage(product);
  return (
    <Link
      to={`/products/${product.slug}`}
      className="card group overflow-hidden flex flex-col animate-fade-in"
    >
      <div className="relative aspect-square overflow-hidden bg-silver-100">
        {cover ? (
          <img
            src={cover}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full bg-wave-gradient" />
        )}
        <span
          className={`absolute top-3 left-3 chip backdrop-blur-sm ${
            isDigital
              ? "bg-cyan-accent/90 text-white"
              : "bg-navy-900/80 text-white"
          }`}
        >
          {isDigital ? (
            <><Download className="w-3 h-3 mr-1" /> Digital</>
          ) : (
            <><Package className="w-3 h-3 mr-1" /> Physical</>
          )}
        </span>
      </div>
      <div className="p-4 flex-1 flex flex-col">
        <h3 className="font-display font-semibold text-navy-900 line-clamp-1">
          {product.name}
        </h3>
        <p className="text-sm text-navy-500 mt-1 line-clamp-2 flex-1">
          {product.description}
        </p>
        <div className="mt-3 flex items-center justify-between">
          <span className="text-lg font-bold text-navy-900">
            ${Number(product.price).toFixed(2)}
          </span>
          <span className="text-xs text-silver-500 group-hover:text-navy-700 transition">
            View details →
          </span>
        </div>
      </div>
    </Link>
  );
}
