import { useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Search, X } from "lucide-react";
import { productsApi } from "@/api/products";
import { categoriesApi } from "@/api/categories";
import { tagsApi } from "@/api/tags";
import type { ProductType } from "@/types";
import ProductCard from "@/components/ProductCard";

export default function Products() {
  const [params, setParams] = useSearchParams();
  const type = (params.get("type") as ProductType | null) || undefined;
  const category = params.get("category") || undefined;
  const tag = params.get("tag") || undefined;
  const [q, setQ] = useState(params.get("q") || "");

  const { data: products = [], isLoading } = useQuery({
    queryKey: ["products", { type, q: params.get("q"), category, tag }],
    queryFn: () =>
      productsApi.list({
        type,
        q: params.get("q") || undefined,
        category,
        tag,
      }),
  });

  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: categoriesApi.list,
  });

  const { data: tags = [] } = useQuery({
    queryKey: ["tags"],
    queryFn: tagsApi.list,
  });

  const updateParams = (mutator: (p: URLSearchParams) => void) => {
    const next = new URLSearchParams(params);
    mutator(next);
    setParams(next);
  };

  const setType = (t?: ProductType) =>
    updateParams((p) => (t ? p.set("type", t) : p.delete("type")));

  const setCategory = (c?: string) =>
    updateParams((p) => (c ? p.set("category", c) : p.delete("category")));

  const setTag = (t?: string) =>
    updateParams((p) => (t ? p.set("tag", t) : p.delete("tag")));

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    updateParams((p) => (q ? p.set("q", q) : p.delete("q")));
  };

  const activeCategoryName = categories.find((c) => c.slug === category)?.name;
  const activeTagName = tags.find((t) => t.slug === tag)?.name;
  const hasFilter = !!(category || tag || type || params.get("q"));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-navy-900">
            {activeCategoryName
              ? activeCategoryName
              : activeTagName
                ? `#${activeTagName}`
                : "Shop the collection"}
          </h1>
          <p className="text-navy-500 text-sm mt-1">
            {activeCategoryName
              ? `Pieces in the ${activeCategoryName} category.`
              : activeTagName
                ? `Tagged with ${activeTagName}.`
                : "Physical goods and digital downloads, balanced for the Water element."}
          </p>
        </div>
        <form onSubmit={submitSearch} className="relative max-w-sm w-full">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-silver-500" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search products..."
            className="input pl-9"
          />
        </form>
      </div>

      {hasFilter && (
        <div className="flex flex-wrap items-center gap-2 mb-4 text-sm">
          <span className="text-silver-500">Filters:</span>
          {type && (
            <button
              onClick={() => setType(undefined)}
              className="chip bg-navy-50 text-navy-800 hover:bg-navy-100"
            >
              type: {type} <X className="w-3 h-3 ml-1" />
            </button>
          )}
          {category && (
            <button
              onClick={() => setCategory(undefined)}
              className="chip bg-navy-50 text-navy-800 hover:bg-navy-100"
            >
              {activeCategoryName || category} <X className="w-3 h-3 ml-1" />
            </button>
          )}
          {tag && (
            <button
              onClick={() => setTag(undefined)}
              className="chip bg-cyan-accent/10 text-ocean-deep hover:bg-cyan-accent/20"
            >
              #{tag} <X className="w-3 h-3 ml-1" />
            </button>
          )}
          {params.get("q") && (
            <button
              onClick={() => updateParams((p) => p.delete("q"))}
              className="chip bg-silver-100 text-navy-700 hover:bg-silver-200"
            >
              "{params.get("q")}" <X className="w-3 h-3 ml-1" />
            </button>
          )}
          <Link
            to="/products"
            className="text-xs text-silver-500 hover:text-navy-700 underline ml-1"
          >
            Clear all
          </Link>
        </div>
      )}

      <div className="grid lg:grid-cols-[220px_1fr] gap-6">
        <aside className="space-y-5 lg:sticky lg:top-20 lg:self-start">
          <div>
            <h3 className="text-xs uppercase tracking-wider text-silver-500 mb-2">
              Type
            </h3>
            <div className="flex lg:flex-col gap-2 flex-wrap">
              {[
                { label: "All", value: undefined },
                { label: "Physical", value: "physical" as const },
                { label: "Digital", value: "digital" as const },
              ].map((opt) => (
                <button
                  key={opt.label}
                  onClick={() => setType(opt.value)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition text-left ${
                    type === opt.value
                      ? "bg-navy-900 text-white"
                      : "bg-white text-navy-700 border border-silver-200 hover:border-navy-400 lg:border-0 lg:hover:bg-navy-50"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {categories.length > 0 && (
            <div>
              <h3 className="text-xs uppercase tracking-wider text-silver-500 mb-2">
                Categories
              </h3>
              <div className="flex lg:flex-col gap-1 flex-wrap">
                {categories.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setCategory(category === c.slug ? undefined : c.slug)}
                    className={`px-3 py-1.5 rounded-lg text-sm transition text-left ${
                      category === c.slug
                        ? "bg-navy-900 text-white font-medium"
                        : "text-navy-700 hover:bg-navy-50"
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {tags.length > 0 && (
            <div>
              <h3 className="text-xs uppercase tracking-wider text-silver-500 mb-2">
                Tags
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {tags.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setTag(tag === t.slug ? undefined : t.slug)}
                    className={`text-xs px-2.5 py-1 rounded-full transition border ${
                      tag === t.slug
                        ? "bg-cyan-accent/20 text-ocean-deep border-cyan-accent"
                        : "bg-silver-50 text-navy-600 border-silver-200 hover:border-cyan-accent/40"
                    }`}
                  >
                    #{t.slug}
                  </button>
                ))}
              </div>
            </div>
          )}
        </aside>

        <div>
          {isLoading ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="card aspect-[3/4] animate-pulse bg-silver-100" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-20 text-navy-500">
              No products match your filters.
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
