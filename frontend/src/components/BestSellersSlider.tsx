import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, Crown, Download, Package } from "lucide-react";
import type { Product } from "@/types";
import { primaryImage } from "@/api/client";

interface Props {
  products: Product[];
  eyebrow?: string;
  title?: string;
  subtitle?: string;
}

export default function BestSellersSlider({
  products,
  eyebrow,
  title,
  subtitle,
}: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const updateArrows = () => {
    const el = trackRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  };

  useEffect(() => {
    updateArrows();
    const el = trackRef.current;
    if (!el) return;
    const onResize = () => updateArrows();
    el.addEventListener("scroll", updateArrows, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      el.removeEventListener("scroll", updateArrows);
      window.removeEventListener("resize", onResize);
    };
  }, [products.length]);

  const scrollByPage = (dir: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    const card = el.querySelector("[data-card]") as HTMLElement | null;
    const step = card ? card.offsetWidth + 16 : el.clientWidth * 0.8;
    el.scrollBy({ left: dir * step * 2, behavior: "smooth" });
  };

  if (products.length === 0) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-12">
      <div className="flex items-end justify-between mb-5">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider text-amber-600 font-semibold">
            <Crown className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
            {eyebrow || "Best sellers"}
          </span>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-navy-900 mt-1">
            {title || "What others are loving"}
          </h2>
          {subtitle && (
            <p className="text-navy-500 text-sm mt-1">{subtitle}</p>
          )}
        </div>
        <div className="hidden sm:flex items-center gap-2">
          <button
            onClick={() => scrollByPage(-1)}
            disabled={!canPrev}
            aria-label="Previous"
            className="w-9 h-9 rounded-full border border-silver-300 text-navy-700 flex items-center justify-center hover:bg-navy-50 hover:border-navy-400 transition disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => scrollByPage(1)}
            disabled={!canNext}
            aria-label="Next"
            className="w-9 h-9 rounded-full border border-silver-300 text-navy-700 flex items-center justify-center hover:bg-navy-50 hover:border-navy-400 transition disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="relative">
        <div
          ref={trackRef}
          className="flex gap-4 overflow-x-auto scrollbar-thin pb-2 snap-x snap-mandatory scroll-smooth"
          style={{ scrollPaddingLeft: 0 }}
        >
          {products.map((p, i) => (
            <BestSellerCard key={p.id} product={p} rank={i + 1} />
          ))}
        </div>

        <button
          onClick={() => scrollByPage(-1)}
          disabled={!canPrev}
          aria-label="Previous"
          className="sm:hidden absolute left-1 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/95 shadow-card text-navy-700 flex items-center justify-center disabled:opacity-0 transition"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          onClick={() => scrollByPage(1)}
          disabled={!canNext}
          aria-label="Next"
          className="sm:hidden absolute right-1 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/95 shadow-card text-navy-700 flex items-center justify-center disabled:opacity-0 transition"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </section>
  );
}

function BestSellerCard({ product, rank }: { product: Product; rank: number }) {
  const cover = primaryImage(product);
  const isDigital = product.type === "digital";
  const rankClass =
    rank === 1
      ? "bg-amber-400 text-amber-900"
      : rank === 2
        ? "bg-silver-300 text-navy-900"
        : rank === 3
          ? "bg-orange-400 text-orange-950"
          : "bg-navy-900 text-white";
  return (
    <Link
      to={`/products/${product.slug}`}
      data-card
      className="card group overflow-hidden flex flex-col flex-shrink-0 w-[220px] sm:w-[240px] snap-start animate-fade-in"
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
          className={`absolute top-2 left-2 w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shadow-card ${rankClass}`}
        >
          #{rank}
        </span>
        <span
          className={`absolute top-2 right-2 chip backdrop-blur-sm ${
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
      <div className="p-3 flex-1 flex flex-col">
        <h3 className="font-display font-semibold text-navy-900 text-sm line-clamp-2 leading-snug">
          {product.name}
        </h3>
        <div className="mt-auto pt-2 flex items-center justify-between">
          <span className="font-bold text-navy-900">
            ${Number(product.price).toFixed(2)}
          </span>
          <span className="text-[10px] text-silver-500 group-hover:text-navy-700 transition">
            View →
          </span>
        </div>
      </div>
    </Link>
  );
}
