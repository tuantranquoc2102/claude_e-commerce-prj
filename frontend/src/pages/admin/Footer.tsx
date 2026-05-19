import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  Trash2,
  ExternalLink,
  Eye,
  ChevronDown,
  ChevronRight,
  Type,
  Link as LinkIcon,
  Share2,
  MapPin,
} from "lucide-react";
import toast from "react-hot-toast";
import { adminSettingsApi } from "@/api/settings";
import type {
  FooterColumn,
  FooterConfig,
  SocialPlatform,
} from "@/types";

const SOCIAL_PLATFORMS: SocialPlatform[] = [
  "facebook",
  "twitter",
  "instagram",
  "linkedin",
  "youtube",
  "tiktok",
  "github",
  "email",
  "phone",
  "messenger",
  "zalo",
  "whatsapp",
];

const emptyColumn = (): FooterColumn => ({
  title: "",
  kind: "mixed",
  content: "",
  links: [],
  social: [],
  map_embed: "",
});

const empty: FooterConfig = {
  columns_count: 4,
  columns: [emptyColumn(), emptyColumn(), emptyColumn(), emptyColumn()],
  bottom_text: "",
};

export default function AdminFooter() {
  const qc = useQueryClient();
  const [cfg, setCfg] = useState<FooterConfig>(empty);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-footer"],
    queryFn: adminSettingsApi.getFooter,
  });

  useEffect(() => {
    if (data) setCfg(data);
  }, [data]);

  const saveM = useMutation({
    mutationFn: () => adminSettingsApi.updateFooter(cfg),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-footer"] });
      qc.invalidateQueries({ queryKey: ["footer"] });
      toast.success("Footer saved");
    },
    onError: (e: any) =>
      toast.error(e?.response?.data?.detail || "Failed to save"),
  });

  const setColumnsCount = (n: 2 | 3 | 4) => {
    setCfg((prev) => {
      const cols = [...prev.columns];
      while (cols.length < n) cols.push(emptyColumn());
      return { ...prev, columns_count: n, columns: cols };
    });
  };

  const updateCol = (idx: number, patch: Partial<FooterColumn>) => {
    setCfg((prev) => ({
      ...prev,
      columns: prev.columns.map((c, i) => (i === idx ? { ...c, ...patch } : c)),
    }));
  };

  const move = (idx: number, dir: -1 | 1) => {
    setCfg((prev) => {
      const arr = [...prev.columns];
      const target = idx + dir;
      if (target < 0 || target >= arr.length) return prev;
      [arr[idx], arr[target]] = [arr[target], arr[idx]];
      return { ...prev, columns: arr };
    });
  };

  const visible = cfg.columns.slice(0, cfg.columns_count);

  return (
    <div>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <h1 className="font-display text-3xl font-bold text-navy-900">
          Footer settings
        </h1>
        <div className="flex items-center gap-2">
          <a href="/" target="_blank" rel="noreferrer" className="btn-secondary">
            <Eye className="w-4 h-4" /> Preview live
          </a>
          <button
            onClick={() => saveM.mutate()}
            disabled={saveM.isPending}
            className="btn-primary"
          >
            {saveM.isPending ? "Saving..." : "Save changes"}
          </button>
        </div>
      </div>

      {isLoading ? (
        <p className="text-navy-500">Loading...</p>
      ) : (
        <div className="space-y-6">
          <div className="card p-5">
            <label className="label">Number of columns</label>
            <div className="flex gap-2">
              {([2, 3, 4] as const).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setColumnsCount(n)}
                  className={`px-5 py-2 rounded-lg text-sm font-medium transition ${
                    cfg.columns_count === n
                      ? "bg-navy-900 text-white"
                      : "bg-white border border-silver-300 text-navy-700 hover:border-navy-400"
                  }`}
                >
                  {n} columns
                </button>
              ))}
            </div>
            <p className="text-xs text-silver-500 mt-2">
              Each column can mix text, links, social, and a map - fill any sections you want.
            </p>
          </div>

          <div className="grid lg:grid-cols-2 gap-4">
            {visible.map((col, idx) => (
              <ColumnEditor
                key={idx}
                col={col}
                index={idx}
                total={visible.length}
                onChange={(patch) => updateCol(idx, patch)}
                onMove={(dir) => move(idx, dir)}
              />
            ))}
          </div>

          <div className="card p-5">
            <label className="label">Bottom text (e.g. copyright)</label>
            <textarea
              className="input min-h-[60px] font-mono text-sm"
              value={cfg.bottom_text}
              onChange={(e) =>
                setCfg({ ...cfg, bottom_text: e.target.value })
              }
            />
          </div>
        </div>
      )}
    </div>
  );
}

function ColumnEditor({
  col,
  index,
  total,
  onChange,
  onMove,
}: {
  col: FooterColumn;
  index: number;
  total: number;
  onChange: (patch: Partial<FooterColumn>) => void;
  onMove: (dir: -1 | 1) => void;
}) {
  const sections = [
    {
      key: "text" as const,
      label: "Text",
      icon: Type,
      filled: !!col.content?.trim(),
    },
    {
      key: "links" as const,
      label: "Links",
      icon: LinkIcon,
      filled: col.links.length > 0,
    },
    {
      key: "social" as const,
      label: "Social",
      icon: Share2,
      filled: col.social.length > 0,
    },
    {
      key: "map" as const,
      label: "Map",
      icon: MapPin,
      filled: !!col.map_embed?.trim(),
    },
  ];

  const [open, setOpen] = useState<Record<string, boolean>>({
    text: !!col.content?.trim(),
    links: col.links.length > 0,
    social: col.social.length > 0,
    map: !!col.map_embed?.trim(),
  });

  const toggle = (k: string) => setOpen((p) => ({ ...p, [k]: !p[k] }));

  return (
    <div className="card p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="chip bg-navy-900 text-white">Column {index + 1}</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onMove(-1)}
            disabled={index === 0}
            className="text-navy-500 hover:text-navy-900 px-2 disabled:opacity-30"
            title="Move up"
          >
            ↑
          </button>
          <button
            type="button"
            onClick={() => onMove(1)}
            disabled={index === total - 1}
            className="text-navy-500 hover:text-navy-900 px-2 disabled:opacity-30"
            title="Move down"
          >
            ↓
          </button>
        </div>
      </div>

      <div>
        <label className="label">Title</label>
        <input
          className="input"
          value={col.title}
          onChange={(e) => onChange({ title: e.target.value })}
          placeholder="Column title (optional)"
        />
      </div>

      <div className="space-y-2 border-t border-silver-200 pt-3">
        <p className="text-xs uppercase tracking-wider text-silver-500">
          Sections (mix freely - empty ones are hidden)
        </p>
        {sections.map((s) => {
          const Icon = s.icon;
          const isOpen = open[s.key];
          return (
            <div
              key={s.key}
              className={`rounded-lg border ${
                s.filled
                  ? "border-cyan-accent/40 bg-cyan-accent/5"
                  : "border-silver-200 bg-white"
              }`}
            >
              <button
                type="button"
                onClick={() => toggle(s.key)}
                className="w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium"
              >
                <span className="flex items-center gap-2 text-navy-800">
                  {isOpen ? (
                    <ChevronDown className="w-4 h-4" />
                  ) : (
                    <ChevronRight className="w-4 h-4" />
                  )}
                  <Icon className="w-4 h-4 text-navy-600" />
                  {s.label}
                  {s.filled && (
                    <span className="chip bg-cyan-accent/20 text-ocean-deep text-[10px] py-0">
                      filled
                    </span>
                  )}
                </span>
              </button>
              {isOpen && (
                <div className="px-3 pb-3 pt-1 border-t border-silver-200">
                  {s.key === "text" && (
                    <textarea
                      className="input min-h-[80px]"
                      value={col.content}
                      onChange={(e) => onChange({ content: e.target.value })}
                      placeholder="Free-form text. Line breaks preserved."
                    />
                  )}
                  {s.key === "links" && (
                    <LinksEditor
                      links={col.links}
                      onChange={(links) => onChange({ links })}
                    />
                  )}
                  {s.key === "social" && (
                    <SocialEditor
                      social={col.social}
                      onChange={(social) => onChange({ social })}
                    />
                  )}
                  {s.key === "map" && (
                    <MapEditor
                      embed={col.map_embed}
                      onChange={(map_embed) => onChange({ map_embed })}
                    />
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function LinksEditor({
  links,
  onChange,
}: {
  links: { label: string; url: string }[];
  onChange: (links: { label: string; url: string }[]) => void;
}) {
  const update = (i: number, patch: Partial<{ label: string; url: string }>) =>
    onChange(links.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));
  const remove = (i: number) => onChange(links.filter((_, idx) => idx !== i));
  const add = () => onChange([...links, { label: "", url: "" }]);

  return (
    <div className="space-y-2">
      {links.map((l, i) => (
        <div
          key={i}
          className="rounded-md border border-silver-200 bg-white p-2.5 space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-wider text-silver-500">
              Link {i + 1}
            </span>
            <button
              type="button"
              onClick={() => remove(i)}
              className="text-silver-500 hover:text-red-500 p-1"
              aria-label="Remove"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
          <input
            className="input"
            placeholder="Label (e.g. About us)"
            value={l.label}
            onChange={(e) => update(i, { label: e.target.value })}
          />
          <input
            className="input font-mono text-xs"
            placeholder="/internal-path or https://external.com"
            value={l.url}
            onChange={(e) => update(i, { url: e.target.value })}
          />
        </div>
      ))}
      <button type="button" onClick={add} className="btn-secondary text-xs py-1.5">
        <Plus className="w-3.5 h-3.5" /> Add link
      </button>
      {links.length === 0 && (
        <p className="text-xs text-silver-500 italic">No links yet.</p>
      )}
    </div>
  );
}

function SocialEditor({
  social,
  onChange,
}: {
  social: { platform: SocialPlatform; url: string; label: string }[];
  onChange: (
    social: { platform: SocialPlatform; url: string; label: string }[],
  ) => void;
}) {
  const update = (
    i: number,
    patch: Partial<{ platform: SocialPlatform; url: string; label: string }>,
  ) => onChange(social.map((s, idx) => (idx === i ? { ...s, ...patch } : s)));
  const remove = (i: number) => onChange(social.filter((_, idx) => idx !== i));
  const add = () =>
    onChange([...social, { platform: "facebook", url: "", label: "" }]);

  return (
    <div className="space-y-2">
      {social.map((s, i) => (
        <div
          key={i}
          className="rounded-md border border-silver-200 bg-white p-2.5 space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-wider text-silver-500">
              Item {i + 1}
            </span>
            <button
              type="button"
              onClick={() => remove(i)}
              className="text-silver-500 hover:text-red-500 p-1"
              aria-label="Remove"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] text-silver-500 uppercase tracking-wider block mb-1">
                Platform
              </label>
              <select
                className="input"
                value={s.platform}
                onChange={(e) =>
                  update(i, { platform: e.target.value as SocialPlatform })
                }
              >
                {SOCIAL_PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] text-silver-500 uppercase tracking-wider block mb-1">
                Display label
              </label>
              <input
                className="input"
                placeholder="e.g. Follow us"
                value={s.label}
                onChange={(e) => update(i, { label: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className="text-[10px] text-silver-500 uppercase tracking-wider block mb-1">
              URL
            </label>
            <input
              className="input font-mono text-xs"
              placeholder={
                s.platform === "email"
                  ? "mailto:hello@example.com"
                  : s.platform === "phone"
                    ? "tel:+84..."
                    : `https://${s.platform}.com/your-handle`
              }
              value={s.url}
              onChange={(e) => update(i, { url: e.target.value })}
            />
          </div>
        </div>
      ))}
      <button type="button" onClick={add} className="btn-secondary text-xs py-1.5">
        <Plus className="w-3.5 h-3.5" /> Add social
      </button>
      {social.length === 0 && (
        <p className="text-xs text-silver-500 italic">No social links yet.</p>
      )}
    </div>
  );
}

function MapEditor({
  embed,
  onChange,
}: {
  embed: string;
  onChange: (embed: string) => void;
}) {
  return (
    <div>
      <input
        className="input font-mono text-xs"
        value={embed}
        onChange={(e) => onChange(e.target.value)}
        placeholder="https://www.google.com/maps/embed?pb=..."
      />
      <p className="text-xs text-silver-500 mt-1.5 flex items-start gap-1">
        <ExternalLink className="w-3 h-3 mt-0.5 flex-shrink-0" />
        On Google Maps: Share → Embed a map → copy only the <code className="text-navy-700 mx-0.5">src</code> URL
      </p>
      {embed && (
        <div className="mt-3 rounded-lg overflow-hidden border border-silver-200 aspect-video">
          <iframe src={embed} title="Preview" className="w-full h-full" />
        </div>
      )}
    </div>
  );
}
