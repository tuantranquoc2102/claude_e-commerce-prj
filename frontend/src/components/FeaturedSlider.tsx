import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, ArrowRight, Sparkles } from "lucide-react";
import type { Product } from "@/types";
import { primaryImage } from "@/api/client";

interface Props {
  products: Product[];
  intervalMs?: number;
  eyebrow?: string;
  title?: string;
  subtitle?: string;
}

export default function FeaturedSlider({
  products,
  intervalMs = 5500,
  eyebrow,
  title,
  subtitle,
}: Props) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const timerRef = useRef<number | null>(null);

  const count = products.length;

  useEffect(() => {
    if (active >= count && count > 0) setActive(0);
  }, [count, active]);

  useEffect(() => {
    if (paused || count <= 1) return;
    timerRef.current = window.setTimeout(
      () => setActive((i) => (i + 1) % count),
      intervalMs,
    );
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [active, paused, count, intervalMs]);

  if (count === 0) return null;

  const prev = () => setActive((i) => (i - 1 + count) % count);
  const next = () => setActive((i) => (i + 1) % count);

  return (
    <section
      className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-16"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="flex items-end justify-between mb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider text-cyan-accent font-semibold">
            <Sparkles className="w-3.5 h-3.5" /> {eyebrow || "Featured"}
          </span>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-navy-900 mt-1">
            {title || "Hand-picked by the tide"}
          </h2>
          {subtitle && (
            <p className="text-navy-500 text-sm mt-1">{subtitle}</p>
          )}
        </div>
      </div>

      <div className="relative rounded-2xl overflow-hidden shadow-card-hover bg-navy-900 aspect-[16/9] sm:aspect-[21/9]">
        {products.map((p, i) => {
          const cover = primaryImage(p);
          return (
            <div
              key={p.id}
              className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                i === active ? "opacity-100 z-10" : "opacity-0 z-0"
              }`}
              aria-hidden={i !== active}
            >
              {cover && (
                <img
                  src={cover}
                  alt={p.name}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-r from-navy-900/95 via-navy-900/70 to-navy-900/20" />
              <div className="absolute inset-0 flex items-end sm:items-center">
                <div className="p-6 sm:p-12 max-w-2xl text-white">
                  {p.categories?.[0] && (
                    <span className="inline-block text-xs uppercase tracking-wider text-cyan-accent mb-2">
                      {p.categories[0].name}
                    </span>
                  )}
                  <h3 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight">
                    {p.name}
                  </h3>
                  <p className="text-silver-200 text-sm sm:text-base mt-3 line-clamp-2 sm:line-clamp-3">
                    {p.description}
                  </p>
                  <div className="flex items-center gap-4 mt-5">
                    <span className="text-2xl sm:text-3xl font-bold">
                      ${Number(p.price).toFixed(2)}
                    </span>
                    <Link
                      to={`/products/${p.slug}`}
                      className="inline-flex items-center gap-2 bg-white text-navy-900 px-5 py-2.5 rounded-lg font-medium hover:shadow-glow transition"
                    >
                      View product <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {count > 1 && (
          <>
            <button
              onClick={prev}
              aria-label="Previous"
              className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/15 backdrop-blur hover:bg-white/30 text-white flex items-center justify-center transition"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={next}
              aria-label="Next"
              className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/15 backdrop-blur hover:bg-white/30 text-white flex items-center justify-center transition"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
              {products.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setActive(i)}
                  aria-label={`Slide ${i + 1}`}
                  className={`h-1.5 rounded-full transition-all ${
                    i === active
                      ? "bg-white w-8"
                      : "bg-white/40 w-2 hover:bg-white/60"
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
