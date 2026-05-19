import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Folder, ChevronLeft, ChevronRight } from "lucide-react";
import { categoriesApi } from "@/api/categories";
import { resolveImage } from "@/api/client";
import type { Category } from "@/types";

export interface CategoriesConfig {
  title?: string;
  subtitle?: string;
  display_mode?: "grid" | "slider";
  columns?: number;
  rows?: number;
  include_subcategories?: boolean;
}

const COLS_CLASS: Record<number, string> = {
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-2 lg:grid-cols-3",
  4: "sm:grid-cols-2 lg:grid-cols-4",
  5: "sm:grid-cols-3 lg:grid-cols-5",
  6: "sm:grid-cols-3 lg:grid-cols-6",
};

export default function CategoriesSection({
  config,
}: {
  config: CategoriesConfig;
}) {
  const topOnly = !config.include_subcategories;
  const { data: categories = [] } = useQuery({
    queryKey: ["categories", { topOnly }],
    queryFn: () =>
      topOnly
        ? categoriesApi.list({ top_level_only: true })
        : categoriesApi.list(),
  });
  if (categories.length === 0) return null;

  const mode = config.display_mode || "grid";
  const cols = Math.min(6, Math.max(2, config.columns ?? 5));
  const rows = Math.min(3, Math.max(1, config.rows ?? 1));
  const limit = mode === "grid" ? cols * rows : categories.length;
  const items = categories.slice(0, limit);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex items-end justify-between mb-6">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-navy-900">
            {config.title || "Shop by category"}
          </h2>
          {config.subtitle && (
            <p className="text-navy-500 text-sm mt-1">{config.subtitle}</p>
          )}
        </div>
      </div>

      {mode === "slider" ? (
        <CategoriesSlider items={items} />
      ) : (
        <div
          className={`grid grid-cols-2 ${COLS_CLASS[cols] || COLS_CLASS[5]} gap-3 sm:gap-4`}
        >
          {items.map((c) => (
            <CategoryCard key={c.id} category={c} />
          ))}
        </div>
      )}
    </section>
  );
}

function CategoryCard({ category }: { category: Category }) {
  const cover = category.image_url ? resolveImage(category.image_url) : "";
  return (
    <Link
      to={`/products?category=${category.slug}`}
      className="card group overflow-hidden relative aspect-[4/5] block flex-shrink-0"
    >
      {cover ? (
        <img
          src={cover}
          alt={category.name}
          loading="lazy"
          className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
      ) : (
        <div className="absolute inset-0 bg-wave-gradient flex items-center justify-center">
          <Folder className="w-12 h-12 text-white/30" strokeWidth={1} />
        </div>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-navy-900/85 via-navy-900/30 to-transparent" />
      <div className="absolute inset-0 p-4 flex flex-col justify-end text-white">
        <Folder className="w-5 h-5 text-cyan-accent mb-2 opacity-80" />
        <h3 className="font-display font-bold text-lg leading-tight">
          {category.name}
        </h3>
        <span className="inline-flex items-center gap-1 text-xs text-silver-200 mt-1 group-hover:text-white transition">
          Browse <ArrowRight className="w-3 h-3" />
        </span>
      </div>
    </Link>
  );
}

function CategoriesSlider({ items }: { items: Category[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const update = () => {
    const el = trackRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  };

  useEffect(() => {
    update();
    const el = trackRef.current;
    if (!el) return;
    const onResize = () => update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", onResize);
    };
  }, [items.length]);

  const scroll = (dir: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    const card = el.querySelector("[data-card]") as HTMLElement | null;
    const step = card ? card.offsetWidth + 16 : el.clientWidth * 0.8;
    el.scrollBy({ left: dir * step * 2, behavior: "smooth" });
  };

  return (
    <div className="relative">
      <div
        ref={trackRef}
        className="flex gap-4 overflow-x-auto scrollbar-thin pb-2 snap-x snap-mandatory scroll-smooth"
      >
        {items.map((c) => (
          <div
            key={c.id}
            data-card
            className="w-[220px] sm:w-[240px] snap-start flex-shrink-0"
          >
            <CategoryCard category={c} />
          </div>
        ))}
      </div>

      {(canPrev || canNext) && (
        <>
          <button
            onClick={() => scroll(-1)}
            disabled={!canPrev}
            aria-label="Previous"
            className="absolute -left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white shadow-card-hover border border-silver-200 text-navy-700 hover:bg-navy-50 flex items-center justify-center disabled:opacity-30 transition"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={() => scroll(1)}
            disabled={!canNext}
            aria-label="Next"
            className="absolute -right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white shadow-card-hover border border-silver-200 text-navy-700 hover:bg-navy-50 flex items-center justify-center disabled:opacity-30 transition"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </>
      )}
    </div>
  );
}
