import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  Settings as SettingsIcon,
  Star,
} from "lucide-react";
import { categoriesApi } from "@/api/categories";
import { SECTION_META } from "@/components/sections";
import RichTextEditor from "@/components/RichTextEditor";
import TranslationsPanel, {
  type TranslationField,
} from "@/components/admin/TranslationsPanel";
import type {
  Category,
  HomeSection,
  HomeSectionKind,
  TranslationsMap,
} from "@/types";

export const TRANSLATABLE_FIELDS: Record<HomeSectionKind, TranslationField[]> = {
  hero: [
    { key: "eyebrow", label: "Eyebrow", kind: "input" },
    { key: "title", label: "Title", kind: "input" },
    { key: "subtitle", label: "Subtitle", kind: "textarea" },
    { key: "primary_cta_label", label: "Primary CTA label", kind: "input" },
    { key: "secondary_cta_label", label: "Secondary CTA label", kind: "input" },
  ],
  "value-props": [
    { key: "title", label: "Title", kind: "input" },
    { key: "subtitle", label: "Subtitle", kind: "input" },
  ],
  "featured-slider": [
    { key: "eyebrow", label: "Eyebrow", kind: "input" },
    { key: "title", label: "Title", kind: "input" },
    { key: "subtitle", label: "Subtitle", kind: "input" },
  ],
  "best-sellers": [
    { key: "eyebrow", label: "Eyebrow", kind: "input" },
    { key: "title", label: "Title", kind: "input" },
    { key: "subtitle", label: "Subtitle", kind: "input" },
  ],
  categories: [
    { key: "title", label: "Title", kind: "input" },
    { key: "subtitle", label: "Subtitle", kind: "input" },
  ],
  "latest-products": [
    { key: "title", label: "Title", kind: "input" },
    { key: "subtitle", label: "Subtitle", kind: "input" },
  ],
  "promo-banner": [
    { key: "eyebrow", label: "Eyebrow", kind: "input" },
    { key: "title", label: "Title", kind: "input" },
    { key: "subtitle", label: "Subtitle", kind: "textarea" },
    { key: "cta_label", label: "CTA label", kind: "input" },
  ],
  newsletter: [
    { key: "title", label: "Title", kind: "input" },
    { key: "subtitle", label: "Subtitle", kind: "textarea" },
    { key: "button_label", label: "Button label", kind: "input" },
    { key: "placeholder", label: "Email placeholder", kind: "input" },
  ],
  testimonials: [
    { key: "title", label: "Title", kind: "input" },
    { key: "subtitle", label: "Subtitle", kind: "input" },
  ],
  "rich-text": [{ key: "html", label: "Content", kind: "rich" }],
  "product-catalog": [
    { key: "title", label: "Title", kind: "input" },
    { key: "subtitle", label: "Subtitle", kind: "input" },
  ],
};

const KINDS = Object.keys(SECTION_META) as HomeSectionKind[];

const newSection = (kind: HomeSectionKind): HomeSection => ({
  id: `${kind}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`,
  kind,
  enabled: true,
  config: {},
});

interface Props {
  value: HomeSection[];
  onChange: (next: HomeSection[]) => void;
}

export default function SectionsBuilder({ value, onChange }: Props) {
  const [editing, setEditing] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  const move = (id: string, dir: -1 | 1) => {
    const idx = value.findIndex((s) => s.id === id);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= value.length) return;
    const arr = [...value];
    [arr[idx], arr[target]] = [arr[target], arr[idx]];
    onChange(arr);
  };
  const toggle = (id: string) =>
    onChange(value.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s)));
  const remove = (id: string) => onChange(value.filter((s) => s.id !== id));
  const updateConfig = (id: string, patch: Record<string, any>) =>
    onChange(
      value.map((s) =>
        s.id === id ? { ...s, config: { ...s.config, ...patch } } : s,
      ),
    );
  const replaceConfig = (id: string, config: Record<string, any>) =>
    onChange(value.map((s) => (s.id === id ? { ...s, config } : s)));
  const addSection = (kind: HomeSectionKind) => {
    onChange([...value, newSection(kind)]);
    setPickerOpen(false);
  };

  return (
    <div className="space-y-3">
      {value.map((s, i) => (
        <SectionRow
          key={s.id}
          section={s}
          index={i}
          total={value.length}
          isEditing={editing === s.id}
          onMove={(dir) => move(s.id, dir)}
          onToggle={() => toggle(s.id)}
          onRemove={() => {
            if (confirm(`Remove section "${SECTION_META[s.kind].label}"?`))
              remove(s.id);
          }}
          onEditToggle={() => setEditing(editing === s.id ? null : s.id)}
          onConfigChange={(patch) => updateConfig(s.id, patch)}
          onConfigReplace={(c) => replaceConfig(s.id, c)}
        />
      ))}

      {value.length === 0 && (
        <div className="card p-8 text-center text-silver-500">
          No sections yet. Add one below.
        </div>
      )}

      <div className="card p-4">
        {pickerOpen ? (
          <div>
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-semibold text-navy-900">
                Choose a section to add
              </p>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="text-silver-500 text-xs hover:text-navy-700"
              >
                cancel
              </button>
            </div>
            <div className="grid sm:grid-cols-2 gap-2">
              {KINDS.map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => addSection(k)}
                  className="text-left p-3 rounded-lg border border-silver-200 hover:border-cyan-accent/40 hover:bg-cyan-accent/5 transition"
                >
                  <p className="font-medium text-navy-900 text-sm">
                    {SECTION_META[k].label}
                  </p>
                  <p className="text-xs text-silver-500 mt-0.5">
                    {SECTION_META[k].description}
                  </p>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="w-full py-2.5 rounded-lg border-2 border-dashed border-silver-300 text-navy-700 hover:border-navy-400 hover:bg-navy-50 transition text-sm font-medium flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" /> Add section
          </button>
        )}
      </div>
    </div>
  );
}

function SectionRow({
  section,
  index,
  total,
  isEditing,
  onMove,
  onToggle,
  onRemove,
  onEditToggle,
  onConfigChange,
  onConfigReplace,
}: {
  section: HomeSection;
  index: number;
  total: number;
  isEditing: boolean;
  onMove: (dir: -1 | 1) => void;
  onToggle: () => void;
  onRemove: () => void;
  onEditToggle: () => void;
  onConfigChange: (patch: Record<string, any>) => void;
  onConfigReplace: (c: Record<string, any>) => void;
}) {
  const meta = SECTION_META[section.kind];
  return (
    <div
      className={`card overflow-hidden transition ${
        section.enabled ? "" : "opacity-60"
      }`}
    >
      <div className="flex items-center gap-3 p-4">
        <span className="chip bg-navy-50 text-navy-700 w-6 justify-center">
          {index + 1}
        </span>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-navy-900 flex items-center gap-2">
            {meta.label}
            {!section.enabled && (
              <span className="chip bg-silver-200 text-silver-600 text-[10px]">
                hidden
              </span>
            )}
          </p>
          <p className="text-xs text-silver-500 mt-0.5">{meta.description}</p>
        </div>

        <div className="flex flex-col gap-0.5">
          <button
            type="button"
            onClick={() => onMove(-1)}
            disabled={index === 0}
            className="p-1 text-navy-500 hover:text-navy-900 disabled:opacity-30"
          >
            <ChevronUp className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onMove(1)}
            disabled={index === total - 1}
            className="p-1 text-navy-500 hover:text-navy-900 disabled:opacity-30"
          >
            <ChevronDown className="w-4 h-4" />
          </button>
        </div>

        <label className="inline-flex items-center cursor-pointer">
          <input
            type="checkbox"
            checked={section.enabled}
            onChange={onToggle}
            className="sr-only peer"
          />
          <span className="w-10 h-5 rounded-full bg-silver-300 peer-checked:bg-cyan-accent transition relative after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:w-4 after:h-4 after:bg-white after:rounded-full after:transition peer-checked:after:translate-x-5" />
        </label>

        {meta.configurable && (
          <button
            type="button"
            onClick={onEditToggle}
            className={`p-2 rounded-md transition ${
              isEditing
                ? "bg-navy-900 text-white"
                : "text-navy-700 hover:bg-navy-50"
            }`}
            title="Edit section content"
          >
            <SettingsIcon className="w-4 h-4" />
          </button>
        )}
        <button
          type="button"
          onClick={onRemove}
          className="p-2 text-silver-500 hover:text-red-500 rounded-md transition"
          title="Remove section"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {isEditing && meta.configurable && (
        <div className="border-t border-silver-200 p-5 bg-silver-50/50">
          <SectionEditor
            section={section}
            onChange={onConfigChange}
            onReplace={onConfigReplace}
          />
        </div>
      )}
    </div>
  );
}

function SectionEditor({
  section,
  onChange,
  onReplace,
}: {
  section: HomeSection;
  onChange: (patch: Record<string, any>) => void;
  onReplace: (c: Record<string, any>) => void;
}) {
  const c = section.config;
  const translatable = TRANSLATABLE_FIELDS[section.kind] || [];
  const translations: TranslationsMap = (c.translations as TranslationsMap) || {};
  const renderBody = () => renderBodyForKind(section, onChange, onReplace);

  return (
    <div className="space-y-5">
      {renderBody()}
      {translatable.length > 0 && (
        <TranslationsPanel
          value={translations}
          onChange={(next) => onChange({ translations: next })}
          fields={translatable}
        />
      )}
    </div>
  );
}

function renderBodyForKind(
  section: HomeSection,
  onChange: (patch: Record<string, any>) => void,
  _onReplace: (c: Record<string, any>) => void,
) {
  const c = section.config;
  switch (section.kind) {
    case "hero":
      return (
        <div className="grid sm:grid-cols-2 gap-3">
          <Field label="Eyebrow" value={c.eyebrow} onChange={(v) => onChange({ eyebrow: v })} />
          <Field label="Title (use \\n for line break)" value={c.title} onChange={(v) => onChange({ title: v })} />
          <TextArea label="Subtitle" value={c.subtitle} onChange={(v) => onChange({ subtitle: v })} className="sm:col-span-2" />
          <Field label="Primary CTA label" value={c.primary_cta_label} onChange={(v) => onChange({ primary_cta_label: v })} />
          <Field label="Primary CTA url" value={c.primary_cta_url} onChange={(v) => onChange({ primary_cta_url: v })} />
          <Field label="Secondary CTA label" value={c.secondary_cta_label} onChange={(v) => onChange({ secondary_cta_label: v })} />
          <Field label="Secondary CTA url" value={c.secondary_cta_url} onChange={(v) => onChange({ secondary_cta_url: v })} />
        </div>
      );
    case "value-props":
      return (
        <>
          <div className="grid sm:grid-cols-2 gap-3 mb-4">
            <Field label="Title (optional)" value={c.title} onChange={(v) => onChange({ title: v })} />
            <Field label="Subtitle (optional)" value={c.subtitle} onChange={(v) => onChange({ subtitle: v })} />
          </div>
          <ListEditor
            label="Items"
            items={c.items ?? []}
            onChange={(items) => onChange({ items })}
            empty={{ icon: "sparkles", title: "", description: "" }}
            renderRow={(it, update) => (
              <div className="grid grid-cols-[100px_1fr_2fr] gap-2">
                <select
                  className="input"
                  value={it.icon}
                  onChange={(e) => update({ icon: e.target.value })}
                >
                  {["package", "download", "shield", "truck", "card", "heart", "award", "clock", "globe", "sparkles"].map((i) => (
                    <option key={i} value={i}>{i}</option>
                  ))}
                </select>
                <input className="input" placeholder="Title" value={it.title} onChange={(e) => update({ title: e.target.value })} />
                <input className="input" placeholder="Description" value={it.description} onChange={(e) => update({ description: e.target.value })} />
              </div>
            )}
          />
        </>
      );
    case "featured-slider":
      return (
        <div className="grid sm:grid-cols-2 gap-3">
          <Field label="Eyebrow" value={c.eyebrow} onChange={(v) => onChange({ eyebrow: v })} />
          <Field label="Title" value={c.title} onChange={(v) => onChange({ title: v })} />
          <Field label="Subtitle (optional)" value={c.subtitle} onChange={(v) => onChange({ subtitle: v })} className="sm:col-span-2" />
        </div>
      );
    case "best-sellers":
      return (
        <div className="space-y-3">
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Eyebrow" value={c.eyebrow} onChange={(v) => onChange({ eyebrow: v })} />
            <Field label="Title" value={c.title} onChange={(v) => onChange({ title: v })} />
          </div>
          <Field label="Subtitle (optional)" value={c.subtitle} onChange={(v) => onChange({ subtitle: v })} />
          <NumberField label="Limit" value={c.limit ?? 10} min={1} max={20} onChange={(v) => onChange({ limit: v })} />
        </div>
      );
    case "categories":
      return (
        <div className="space-y-3">
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Title" value={c.title} onChange={(v) => onChange({ title: v })} />
            <Field label="Subtitle" value={c.subtitle} onChange={(v) => onChange({ subtitle: v })} />
          </div>
          <div>
            <label className="label">Display mode</label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { value: "grid", label: "Grid", desc: "Static grid with rows/cols" },
                { value: "slider", label: "Slider", desc: "Horizontal scroll with arrows" },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChange({ display_mode: opt.value })}
                  className={`p-3 rounded-lg border-2 transition text-left ${
                    (c.display_mode || "grid") === opt.value
                      ? "border-navy-900 bg-navy-50"
                      : "border-silver-200 hover:border-navy-400"
                  }`}
                >
                  <p className="font-medium text-navy-900 text-sm">{opt.label}</p>
                  <p className="text-xs text-silver-500 mt-0.5">{opt.desc}</p>
                </button>
              ))}
            </div>
          </div>
          {(c.display_mode || "grid") === "grid" && (
            <div className="grid sm:grid-cols-2 gap-3">
              <NumberField
                label="Columns (desktop)"
                value={c.columns ?? 5}
                min={2}
                max={6}
                onChange={(v) => onChange({ columns: v })}
              />
              <NumberField
                label="Rows"
                value={c.rows ?? 1}
                min={1}
                max={3}
                onChange={(v) => onChange({ rows: v })}
              />
            </div>
          )}
          <label className="flex items-start gap-3 p-3 bg-silver-50 border border-silver-200 rounded-lg cursor-pointer">
            <input
              type="checkbox"
              checked={!!c.include_subcategories}
              onChange={(e) =>
                onChange({ include_subcategories: e.target.checked })
              }
              className="mt-0.5 w-4 h-4 accent-navy-700 cursor-pointer"
            />
            <span className="flex-1 text-sm">
              <span className="font-medium text-navy-900">
                Include sub-categories
              </span>
              <span className="text-xs text-navy-500 mt-0.5 block">
                When unchecked, only top-level categories are shown. Click into a top-level category to discover its children on the products page.
              </span>
            </span>
          </label>
        </div>
      );
    case "latest-products":
      return (
        <div className="grid sm:grid-cols-2 gap-3">
          <Field label="Title" value={c.title} onChange={(v) => onChange({ title: v })} />
          <Field label="Subtitle" value={c.subtitle} onChange={(v) => onChange({ subtitle: v })} />
          <NumberField label="Limit" value={c.limit ?? 8} min={4} max={24} onChange={(v) => onChange({ limit: v })} />
        </div>
      );
    case "promo-banner":
      return (
        <div className="grid sm:grid-cols-2 gap-3">
          <Field label="Eyebrow" value={c.eyebrow} onChange={(v) => onChange({ eyebrow: v })} />
          <Field label="CTA label" value={c.cta_label} onChange={(v) => onChange({ cta_label: v })} />
          <Field label="Title" value={c.title} onChange={(v) => onChange({ title: v })} />
          <Field label="CTA url" value={c.cta_url} onChange={(v) => onChange({ cta_url: v })} />
          <TextArea label="Subtitle" value={c.subtitle} onChange={(v) => onChange({ subtitle: v })} className="sm:col-span-2" />
          <Field label="Background image URL" value={c.image_url} onChange={(v) => onChange({ image_url: v })} className="sm:col-span-2" />
        </div>
      );
    case "newsletter":
      return (
        <div className="grid sm:grid-cols-2 gap-3">
          <Field label="Title" value={c.title} onChange={(v) => onChange({ title: v })} />
          <Field label="Button label" value={c.button_label} onChange={(v) => onChange({ button_label: v })} />
          <Field label="Email placeholder" value={c.placeholder} onChange={(v) => onChange({ placeholder: v })} />
          <TextArea label="Subtitle" value={c.subtitle} onChange={(v) => onChange({ subtitle: v })} className="sm:col-span-2" />
        </div>
      );
    case "testimonials":
      return (
        <>
          <div className="grid sm:grid-cols-2 gap-3 mb-4">
            <Field label="Title" value={c.title} onChange={(v) => onChange({ title: v })} />
            <Field label="Subtitle" value={c.subtitle} onChange={(v) => onChange({ subtitle: v })} />
          </div>
          <ListEditor
            label="Testimonials"
            items={c.items ?? []}
            onChange={(items) => onChange({ items })}
            empty={{ name: "", role: "", quote: "", avatar_url: "", rating: 5 }}
            renderRow={(it, update) => (
              <div className="grid grid-cols-2 gap-2">
                <input className="input" placeholder="Name" value={it.name} onChange={(e) => update({ name: e.target.value })} />
                <input className="input" placeholder="Role" value={it.role} onChange={(e) => update({ role: e.target.value })} />
                <textarea className="input col-span-2 min-h-[60px]" placeholder="Quote" value={it.quote} onChange={(e) => update({ quote: e.target.value })} />
                <input className="input col-span-2" placeholder="Avatar URL" value={it.avatar_url} onChange={(e) => update({ avatar_url: e.target.value })} />
                <div className="flex items-center gap-1 col-span-2">
                  <span className="text-xs text-silver-500 mr-2">Rating:</span>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => update({ rating: n })}
                      className="p-0.5"
                    >
                      <Star
                        className={`w-4 h-4 ${
                          (it.rating ?? 0) >= n
                            ? "fill-amber-400 text-amber-400"
                            : "text-silver-300"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}
          />
        </>
      );
    case "rich-text":
      return (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <label className="label !mb-0">Alignment</label>
            <select
              className="input w-auto"
              value={c.align ?? "left"}
              onChange={(e) => onChange({ align: e.target.value })}
            >
              <option value="left">Left</option>
              <option value="center">Center</option>
            </select>
          </div>
          <label className="label">Content</label>
          <RichTextEditor
            value={c.html ?? ""}
            onChange={(html) => onChange({ html })}
            placeholder="Type rich content..."
            minHeight="200px"
          />
        </div>
      );
    case "product-catalog":
      return <ProductCatalogConfigEditor config={c} onChange={onChange} />;
    default:
      return (
        <pre className="text-xs bg-silver-100 p-3 rounded">
          {JSON.stringify(c, null, 2)}
        </pre>
      );
  }
}

function ProductCatalogConfigEditor({
  config,
  onChange,
}: {
  config: Record<string, any>;
  onChange: (patch: Record<string, any>) => void;
}) {
  const { data: categories = [] } = useQuery({
    queryKey: ["admin-categories-for-section", "public"],
    queryFn: () => categoriesApi.list(),
  });

  const orderedCategories = useMemo(() => {
    const childrenMap = new Map<number | null, Category[]>();
    categories.forEach((c) => {
      const key = c.parent_id ?? null;
      if (!childrenMap.has(key)) childrenMap.set(key, []);
      childrenMap.get(key)!.push(c);
    });
    childrenMap.forEach((arr) =>
      arr.sort(
        (a, b) =>
          (a.position ?? 0) - (b.position ?? 0) ||
          a.name.localeCompare(b.name),
      ),
    );
    const out: { cat: Category; depth: number }[] = [];
    const visit = (parentId: number | null, depth: number) => {
      (childrenMap.get(parentId) || []).forEach((cat) => {
        out.push({ cat, depth });
        visit(cat.id, depth + 1);
      });
    };
    visit(null, 0);
    return out;
  }, [categories]);

  return (
    <div className="space-y-4">
      <div>
        <label className="label">Category</label>
        <select
          className="input"
          value={config.category_slug ?? ""}
          onChange={(e) => onChange({ category_slug: e.target.value || undefined })}
        >
          <option value="">— Select a category —</option>
          {orderedCategories.map(({ cat, depth }) => (
            <option key={cat.id} value={cat.slug}>
              {"    ".repeat(depth)}
              {depth > 0 ? "↳ " : ""}
              {cat.name} ({cat.slug})
            </option>
          ))}
        </select>
        <p className="text-xs text-silver-500 mt-1">
          Products in this category (and its sub-categories) will be displayed.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <Field
          label="Title (optional)"
          value={config.title}
          onChange={(v) => onChange({ title: v })}
        />
        <Field
          label="Subtitle (optional)"
          value={config.subtitle}
          onChange={(v) => onChange({ subtitle: v })}
        />
      </div>

      <div>
        <label className="label">Default sort</label>
        <div className="grid grid-cols-3 gap-2">
          {[
            { value: "newest", label: "Newest" },
            { value: "price_asc", label: "Price ↑" },
            { value: "price_desc", label: "Price ↓" },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange({ default_sort: opt.value })}
              className={`p-2.5 rounded-lg border-2 transition text-sm ${
                (config.default_sort || "newest") === opt.value
                  ? "border-navy-900 bg-navy-50 font-medium"
                  : "border-silver-200 hover:border-navy-400"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <NumberField
          label="Columns (desktop)"
          value={config.columns ?? 3}
          min={2}
          max={4}
          onChange={(v) => onChange({ columns: v })}
        />
        <NumberField
          label="Products per page"
          value={config.page_size ?? 12}
          min={4}
          max={48}
          onChange={(v) => onChange({ page_size: v })}
        />
      </div>

      <div className="space-y-2">
        <p className="label !mb-1">Visible controls</p>
        <FilterToggle
          checked={config.show_search ?? true}
          onChange={(v) => onChange({ show_search: v })}
          label="Search box"
          help="Search products by name in this section."
        />
        <FilterToggle
          checked={config.show_sort ?? true}
          onChange={(v) => onChange({ show_sort: v })}
          label="Sort dropdown"
          help="Let visitors change ordering (newest / price ↑↓)."
        />
        <FilterToggle
          checked={config.show_price_filter ?? true}
          onChange={(v) => onChange({ show_price_filter: v })}
          label="Min / max price filter"
          help="Two-input price range filter in the sidebar."
        />
        <FilterToggle
          checked={config.show_tags ?? true}
          onChange={(v) => onChange({ show_tags: v })}
          label="Tag pills (multi-select)"
          help="Filter by any combination of tags."
        />
      </div>
    </div>
  );
}

function FilterToggle({
  checked,
  onChange,
  label,
  help,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  help?: string;
}) {
  return (
    <label className="flex items-start gap-3 p-3 bg-silver-50 border border-silver-200 rounded-lg cursor-pointer">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 w-4 h-4 accent-navy-700 cursor-pointer"
      />
      <span className="flex-1 text-sm">
        <span className="font-medium text-navy-900">{label}</span>
        {help && (
          <span className="text-xs text-navy-500 mt-0.5 block">{help}</span>
        )}
      </span>
    </label>
  );
}

function Field({
  label,
  value,
  onChange,
  className = "",
}: {
  label: string;
  value?: string;
  onChange: (v: string) => void;
  className?: string;
}) {
  return (
    <div className={className}>
      <label className="label">{label}</label>
      <input
        className="input"
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function TextArea({
  label,
  value,
  onChange,
  className = "",
  mono,
  tall,
}: {
  label: string;
  value?: string;
  onChange: (v: string) => void;
  className?: string;
  mono?: boolean;
  tall?: boolean;
}) {
  return (
    <div className={className}>
      <label className="label">{label}</label>
      <textarea
        className={`input ${tall ? "min-h-[160px]" : "min-h-[80px]"} ${mono ? "font-mono text-xs" : ""}`}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function NumberField({
  label,
  value,
  onChange,
  min,
  max,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
}) {
  return (
    <div>
      <label className="label">{label}</label>
      <input
        type="number"
        className="input"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(parseInt(e.target.value) || 0)}
      />
    </div>
  );
}

function ListEditor<T extends Record<string, any>>({
  label,
  items,
  onChange,
  empty,
  renderRow,
}: {
  label: string;
  items: T[];
  onChange: (items: T[]) => void;
  empty: T;
  renderRow: (item: T, update: (patch: Partial<T>) => void) => React.ReactNode;
}) {
  return (
    <div>
      <label className="label">{label}</label>
      <div className="space-y-2">
        {items.map((it, i) => (
          <div
            key={i}
            className="rounded-lg border border-silver-200 bg-white p-3"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] uppercase tracking-wider text-silver-500">
                Item {i + 1}
              </span>
              <button
                type="button"
                onClick={() => onChange(items.filter((_, idx) => idx !== i))}
                className="text-silver-500 hover:text-red-500 p-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            {renderRow(it, (patch) =>
              onChange(
                items.map((x, idx) => (idx === i ? { ...x, ...patch } : x)),
              ),
            )}
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => onChange([...items, { ...empty }])}
        className="btn-secondary text-xs py-1.5 mt-2"
      >
        <Plus className="w-3.5 h-3.5" /> Add
      </button>
    </div>
  );
}
