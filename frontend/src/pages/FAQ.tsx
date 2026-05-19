import { useEffect, useState } from "react";
import { Search, HelpCircle } from "lucide-react";
import FAQWidget from "@/components/widgets/FAQWidget";
import type { FAQCategoryWithItems } from "@/types";

export default function FAQ() {
  const [query, setQuery] = useState("");
  const [filtered, setFiltered] = useState<FAQCategoryWithItems[]>([]);
  const [activeCat, setActiveCat] = useState<string | null>(null);

  useEffect(() => {
    if (filtered.length === 0 || activeCat) return;
    setActiveCat(filtered[0].slug);
  }, [filtered, activeCat]);

  useEffect(() => {
    const handler = () => {
      const offsetY = 96;
      let cur = activeCat;
      for (const c of filtered) {
        const el = document.getElementById(`faq-${c.slug}`);
        if (!el) continue;
        const top = el.getBoundingClientRect().top;
        if (top - offsetY <= 1) cur = c.slug;
      }
      if (cur && cur !== activeCat) setActiveCat(cur);
    };
    window.addEventListener("scroll", handler, { passive: true });
    return () => window.removeEventListener("scroll", handler);
  }, [filtered, activeCat]);

  const jumpTo = (slug: string) => {
    const el = document.getElementById(`faq-${slug}`);
    if (el) {
      const y = el.getBoundingClientRect().top + window.scrollY - 80;
      window.scrollTo({ top: y, behavior: "smooth" });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="text-center mb-10">
        <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider text-cyan-accent font-semibold">
          <HelpCircle className="w-3.5 h-3.5" /> Help center
        </span>
        <h1 className="font-display text-3xl sm:text-5xl font-bold text-navy-900 mt-2">
          Frequently asked questions
        </h1>
        <p className="text-navy-500 mt-2 max-w-xl mx-auto">
          Quick answers to the things shoppers ask us most. Can't find what you
          need? Email{" "}
          <a
            href="mailto:hello@oceanstore.com"
            className="text-ocean-deep hover:underline"
          >
            hello@oceanstore.com
          </a>
          .
        </p>
        <div className="relative max-w-xl mx-auto mt-6">
          <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-silver-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search questions, e.g. shipping, refund..."
            className="input pl-10 py-3"
          />
        </div>
      </div>

      <div className="grid lg:grid-cols-[260px_1fr] gap-8">
        <aside className="lg:sticky lg:top-20 self-start">
          <div className="card p-3">
            <p className="text-xs uppercase tracking-wider text-silver-500 px-3 py-2">
              Categories
            </p>
            <nav className="flex flex-col gap-0.5">
              {filtered.length === 0 && (
                <p className="text-xs text-silver-500 px-3 py-2">No matches.</p>
              )}
              {filtered.map((c) => (
                <button
                  key={c.id}
                  onClick={() => jumpTo(c.slug)}
                  className={`flex items-center justify-between px-3 py-2 rounded-lg text-sm text-left transition ${
                    activeCat === c.slug
                      ? "bg-navy-900 text-white"
                      : "text-navy-700 hover:bg-navy-50"
                  }`}
                >
                  <span className="truncate">{c.name}</span>
                  <span
                    className={`text-xs ml-2 ${
                      activeCat === c.slug
                        ? "text-silver-300"
                        : "text-silver-500"
                    }`}
                  >
                    {c.items.length}
                  </span>
                </button>
              ))}
            </nav>
          </div>
        </aside>

        <FAQWidget searchQuery={query} onCategoriesChange={setFiltered} />
      </div>
    </div>
  );
}
