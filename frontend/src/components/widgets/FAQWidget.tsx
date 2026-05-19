import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, Search } from "lucide-react";
import { faqApi } from "@/api/faq";
import type { FAQCategoryWithItems, FAQItem } from "@/types";

interface Props {
  categorySlug?: string;
  showSearch?: boolean;
  expandFirst?: boolean;
  searchQuery?: string;
  onCategoriesChange?: (cats: FAQCategoryWithItems[]) => void;
  className?: string;
}

export default function FAQWidget({
  categorySlug,
  showSearch = false,
  expandFirst = false,
  searchQuery,
  onCategoriesChange,
  className = "",
}: Props) {
  const { data: all = [], isLoading } = useQuery({
    queryKey: ["faq"],
    queryFn: faqApi.list,
  });

  const [internalQuery, setInternalQuery] = useState("");
  const effectiveQuery = (searchQuery ?? internalQuery).trim().toLowerCase();
  const [openItems, setOpenItems] = useState<Set<number>>(new Set());

  const filtered = useMemo<FAQCategoryWithItems[]>(() => {
    let list = all;
    if (categorySlug) {
      list = list.filter((c) => c.slug === categorySlug);
    }
    if (effectiveQuery) {
      list = list
        .map((c) => ({
          ...c,
          items: c.items.filter(
            (i) =>
              i.question.toLowerCase().includes(effectiveQuery) ||
              i.answer.toLowerCase().includes(effectiveQuery),
          ),
        }))
        .filter((c) => c.items.length > 0);
    }
    return list;
  }, [all, categorySlug, effectiveQuery]);

  useEffect(() => {
    onCategoriesChange?.(filtered);
  }, [filtered, onCategoriesChange]);

  useEffect(() => {
    if (effectiveQuery) {
      const all = new Set<number>();
      filtered.forEach((c) => c.items.forEach((i) => all.add(i.id)));
      setOpenItems(all);
      return;
    }
    if (expandFirst && filtered[0]?.items[0]) {
      setOpenItems(new Set([filtered[0].items[0].id]));
    }
  }, [effectiveQuery, filtered, expandFirst]);

  const toggle = (id: number) =>
    setOpenItems((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  if (isLoading) {
    return (
      <div className={`py-6 text-navy-500 text-sm ${className}`}>
        Loading questions...
      </div>
    );
  }

  if (filtered.length === 0) {
    return (
      <div className={`py-6 text-silver-500 text-sm ${className}`}>
        {effectiveQuery
          ? `No questions match "${effectiveQuery}".`
          : categorySlug
            ? `No questions in "${categorySlug}" yet.`
            : "No questions yet."}
      </div>
    );
  }

  return (
    <div className={`space-y-10 ${className}`}>
      {showSearch && searchQuery === undefined && (
        <div className="relative">
          <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-silver-500" />
          <input
            value={internalQuery}
            onChange={(e) => setInternalQuery(e.target.value)}
            placeholder="Search questions..."
            className="input pl-10 py-3"
          />
        </div>
      )}
      {filtered.map((cat) => (
        <section key={cat.id} id={`faq-${cat.slug}`} className="scroll-mt-24">
          {!categorySlug && (
            <header className="mb-3">
              <h3 className="font-display text-xl font-bold text-navy-900">
                {cat.name}
              </h3>
              {cat.description && (
                <p className="text-sm text-navy-500 mt-1">{cat.description}</p>
              )}
            </header>
          )}
          <div className="space-y-3">
            {cat.items.map((item) => (
              <FAQItemCard
                key={item.id}
                item={item}
                open={openItems.has(item.id)}
                onToggle={() => toggle(item.id)}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function FAQItemCard({
  item,
  open,
  onToggle,
}: {
  item: FAQItem;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <div
      className={`card overflow-hidden transition-all ${
        open ? "ring-1 ring-cyan-accent/30" : ""
      }`}
    >
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between gap-4 p-5 text-left"
        aria-expanded={open}
      >
        <span className="font-medium text-navy-900 flex-1">
          {item.question}
        </span>
        <ChevronDown
          className={`w-5 h-5 text-navy-500 flex-shrink-0 transition-transform ${
            open ? "rotate-180 text-cyan-accent" : ""
          }`}
        />
      </button>
      {open && (
        <div className="px-5 pb-5 -mt-1 animate-fade-in">
          <div className="border-t border-silver-200 pt-4">
            <div
              className="prose-content text-navy-700 leading-relaxed text-[15px]"
              dangerouslySetInnerHTML={{ __html: item.answer }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
