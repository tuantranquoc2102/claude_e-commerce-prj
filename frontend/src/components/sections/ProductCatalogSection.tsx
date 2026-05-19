import { useCallback, useEffect, useMemo, useState } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { productsApi, type ProductSort } from "@/api/products";
import { tagsApi } from "@/api/tags";
import ProductCard from "@/components/ProductCard";

export interface ProductCatalogConfig {
  title?: string;
  subtitle?: string;
  category_slug?: string;
  columns?: 2 | 3 | 4;
  page_size?: number;
  default_sort?: ProductSort;
  show_search?: boolean;
  show_sort?: boolean;
  show_price_filter?: boolean;
  show_tags?: boolean;
}

const SORT_OPTIONS: { value: ProductSort; label: string }[] = [
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
];

const COL_CLASS: Record<number, string> = {
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-2 lg:grid-cols-3",
  4: "sm:grid-cols-2 lg:grid-cols-4",
};

function useDebounced<T>(value: T, ms = 400): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export default function ProductCatalogSection({
  config,
}: {
  config: ProductCatalogConfig;
}) {
  const {
    title,
    subtitle,
    category_slug,
    columns = 3,
    page_size = 12,
    default_sort = "newest",
    show_search = true,
    show_sort = true,
    show_price_filter = true,
    show_tags = true,
  } = config;

  const [qInput, setQInput] = useState("");
  const q = useDebounced(qInput, 400);
  const [sort, setSort] = useState<ProductSort>(default_sort);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [page, setPage] = useState(1);

  // Fetch the absolute price bounds for the current category+search+tags
  // (independent of the slider so the bounds stay stable while dragging).
  const { data: priceBounds } = useQuery({
    queryKey: [
      "product-catalog-price-range",
      { category: category_slug, q, tags: selectedTags },
    ],
    queryFn: () =>
      productsApi.priceRange({
        category: category_slug,
        q: q || undefined,
        tags: selectedTags.length ? selectedTags : undefined,
      }),
    enabled: !!category_slug && show_price_filter,
  });

  const sliderMin = priceBounds ? Math.floor(priceBounds.min) : 0;
  const sliderMax = priceBounds ? Math.max(sliderMin + 1, Math.ceil(priceBounds.max)) : 0;

  // Active slider range (null = use full bounds, i.e. no filter).
  const [range, setRange] = useState<[number, number] | null>(null);
  const liveRange = useDebounced(range, 300);

  // Reset selection when bounds change (e.g. category changed).
  useEffect(() => {
    setRange(null);
  }, [sliderMin, sliderMax]);

  const minPrice =
    liveRange && liveRange[0] > sliderMin ? liveRange[0] : undefined;
  const maxPrice =
    liveRange && liveRange[1] < sliderMax ? liveRange[1] : undefined;

  // Reset to page 1 whenever a filter changes.
  useEffect(() => {
    setPage(1);
  }, [q, sort, minPrice, maxPrice, selectedTags, category_slug]);

  const filterParams = useMemo(
    () => ({
      category: category_slug || undefined,
      q: q || undefined,
      sort,
      min_price: minPrice,
      max_price: maxPrice,
      tags: selectedTags.length ? selectedTags : undefined,
      limit: page_size,
      offset: (page - 1) * page_size,
    }),
    [category_slug, q, sort, minPrice, maxPrice, selectedTags, page, page_size],
  );

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["product-catalog", filterParams],
    queryFn: () => productsApi.listWithCount(filterParams),
    placeholderData: keepPreviousData,
    enabled: !!category_slug,
  });

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / page_size));

  const { data: tags = [] } = useQuery({
    queryKey: ["tags"],
    queryFn: tagsApi.list,
    enabled: show_tags,
  });

  const toggleTag = (slug: string) =>
    setSelectedTags((prev) =>
      prev.includes(slug) ? prev.filter((t) => t !== slug) : [...prev, slug],
    );

  const clearAll = () => {
    setQInput("");
    setRange(null);
    setSelectedTags([]);
  };

  const hasActiveFilter =
    !!q ||
    minPrice !== undefined ||
    maxPrice !== undefined ||
    selectedTags.length > 0;

  if (!category_slug) {
    return (
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="card p-8 text-center text-silver-500 text-sm">
          Pick a category in the section settings to display products here.
        </div>
      </section>
    );
  }

  const gridClass = `grid grid-cols-1 ${COL_CLASS[columns] || COL_CLASS[3]} gap-4`;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {(title || subtitle || show_search) && (
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
          <div>
            {title && (
              <h2 className="font-display text-3xl font-bold text-navy-900">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="text-navy-500 text-sm mt-1">{subtitle}</p>
            )}
          </div>
          {show_search && (
            <div className="relative max-w-sm w-full">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-silver-500" />
              <input
                value={qInput}
                onChange={(e) => setQInput(e.target.value)}
                placeholder="Search products..."
                className="input pl-9"
              />
              {qInput && (
                <button
                  onClick={() => setQInput("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-silver-500 hover:text-navy-700"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          )}
        </div>
      )}

      <div className="grid lg:grid-cols-[240px_1fr] gap-6">
        {(show_sort || show_price_filter || (show_tags && tags.length > 0)) && (
          <aside className="space-y-5 lg:sticky lg:top-20 lg:self-start">
            {show_sort && (
              <div>
                <h3 className="text-xs uppercase tracking-wider text-silver-500 mb-2">
                  Sort by
                </h3>
                <select
                  className="input"
                  value={sort}
                  onChange={(e) => setSort(e.target.value as ProductSort)}
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {show_price_filter && sliderMax > sliderMin && (
              <div>
                <h3 className="text-xs uppercase tracking-wider text-silver-500 mb-2">
                  Price
                </h3>
                <PriceRangeSlider
                  min={sliderMin}
                  max={sliderMax}
                  value={range ?? [sliderMin, sliderMax]}
                  onChange={setRange}
                />
              </div>
            )}

            {show_tags && tags.length > 0 && (
              <div>
                <h3 className="text-xs uppercase tracking-wider text-silver-500 mb-2">
                  Tags
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {tags.map((t) => {
                    const active = selectedTags.includes(t.slug);
                    return (
                      <button
                        key={t.id}
                        onClick={() => toggleTag(t.slug)}
                        className={`text-xs px-2.5 py-1 rounded-full transition border ${
                          active
                            ? "bg-cyan-accent/20 text-ocean-deep border-cyan-accent"
                            : "bg-silver-50 text-navy-600 border-silver-200 hover:border-cyan-accent/40"
                        }`}
                      >
                        #{t.slug}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {hasActiveFilter && (
              <button
                onClick={clearAll}
                className="text-xs text-silver-500 hover:text-navy-700 underline"
              >
                Clear all filters
              </button>
            )}
          </aside>
        )}

        <div>
          {isLoading ? (
            <div className={gridClass}>
              {Array.from({ length: Math.min(page_size, 6) }).map((_, i) => (
                <div
                  key={i}
                  className="card aspect-[3/4] animate-pulse bg-silver-100"
                />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="text-center py-16 text-navy-500">
              No products match your filters.
            </div>
          ) : (
            <>
              <div
                className={`flex items-center justify-between mb-3 text-xs text-silver-500 ${isFetching ? "opacity-70" : ""}`}
              >
                <span>
                  Showing {(page - 1) * page_size + 1}–
                  {Math.min(page * page_size, total)} of {total}
                </span>
              </div>
              <div className={gridClass}>
                {items.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
              {totalPages > 1 && (
                <Pagination
                  page={page}
                  totalPages={totalPages}
                  onChange={setPage}
                />
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}

function Pagination({
  page,
  totalPages,
  onChange,
}: {
  page: number;
  totalPages: number;
  onChange: (p: number) => void;
}) {
  const pages = buildPageList(page, totalPages);
  return (
    <nav
      className="mt-6 flex items-center justify-center gap-1.5 flex-wrap"
      aria-label="Pagination"
    >
      <button
        onClick={() => onChange(Math.max(1, page - 1))}
        disabled={page === 1}
        className="p-2 rounded-lg border border-silver-200 text-navy-700 hover:bg-navy-50 disabled:opacity-40 disabled:hover:bg-transparent"
        aria-label="Previous page"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>
      {pages.map((p, i) =>
        p === "…" ? (
          <span key={`gap-${i}`} className="px-2 text-silver-400">
            …
          </span>
        ) : (
          <button
            key={p}
            onClick={() => onChange(p)}
            aria-current={p === page ? "page" : undefined}
            className={`min-w-[36px] h-9 px-2 rounded-lg text-sm font-medium transition ${
              p === page
                ? "bg-navy-900 text-white"
                : "border border-silver-200 text-navy-700 hover:bg-navy-50"
            }`}
          >
            {p}
          </button>
        ),
      )}
      <button
        onClick={() => onChange(Math.min(totalPages, page + 1))}
        disabled={page === totalPages}
        className="p-2 rounded-lg border border-silver-200 text-navy-700 hover:bg-navy-50 disabled:opacity-40 disabled:hover:bg-transparent"
        aria-label="Next page"
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    </nav>
  );
}

function PriceRangeSlider({
  min,
  max,
  value,
  onChange,
}: {
  min: number;
  max: number;
  value: [number, number];
  onChange: (next: [number, number]) => void;
}) {
  const [lo, hi] = value;
  const safeMin = Math.min(min, max);
  const safeMax = Math.max(min, max);
  const clamp = useCallback(
    (n: number) => Math.max(safeMin, Math.min(safeMax, n)),
    [safeMin, safeMax],
  );
  const step = useMemo(() => {
    const span = safeMax - safeMin;
    if (span <= 10) return 1;
    if (span <= 100) return 1;
    if (span <= 1000) return 5;
    if (span <= 10000) return 50;
    return 100;
  }, [safeMin, safeMax]);

  const pct = (n: number) =>
    safeMax === safeMin ? 0 : ((n - safeMin) / (safeMax - safeMin)) * 100;

  const handleLo = (raw: number) => {
    const n = Math.min(clamp(raw), hi - step);
    onChange([n, hi]);
  };
  const handleHi = (raw: number) => {
    const n = Math.max(clamp(raw), lo + step);
    onChange([lo, n]);
  };

  return (
    <div>
      <div className="flex items-center justify-between text-sm text-navy-700 mb-2">
        <span className="font-medium">${lo}</span>
        <span className="font-medium">${hi}</span>
      </div>
      <div className="relative h-6">
        {/* track */}
        <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-1 bg-silver-200 rounded-full" />
        {/* selected range */}
        <div
          className="absolute top-1/2 -translate-y-1/2 h-1 bg-navy-900 rounded-full"
          style={{ left: `${pct(lo)}%`, right: `${100 - pct(hi)}%` }}
        />
        <input
          type="range"
          min={safeMin}
          max={safeMax}
          step={step}
          value={lo}
          onChange={(e) => handleLo(Number(e.target.value))}
          className="range-thumb absolute inset-0 w-full appearance-none bg-transparent pointer-events-none"
          aria-label="Minimum price"
        />
        <input
          type="range"
          min={safeMin}
          max={safeMax}
          step={step}
          value={hi}
          onChange={(e) => handleHi(Number(e.target.value))}
          className="range-thumb absolute inset-0 w-full appearance-none bg-transparent pointer-events-none"
          aria-label="Maximum price"
        />
      </div>
      <div className="flex items-center justify-between text-[11px] text-silver-500 mt-1">
        <span>${safeMin}</span>
        <span>${safeMax}</span>
      </div>
    </div>
  );
}

function buildPageList(current: number, total: number): (number | "…")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const result: (number | "…")[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) result.push("…");
  for (let p = start; p <= end; p++) result.push(p);
  if (end < total - 1) result.push("…");
  result.push(total);
  return result;
}
