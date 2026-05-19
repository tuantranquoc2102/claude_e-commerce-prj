import { useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  Pencil,
  Trash2,
  X,
  UploadCloud,
  ImagePlus,
  ChevronRight,
  ChevronDown,
} from "lucide-react";
import toast from "react-hot-toast";
import { adminCategoriesApi } from "@/api/categories";
import { resolveImage } from "@/api/client";
import TranslationsPanel from "@/components/admin/TranslationsPanel";
import type { Category, TranslationsMap } from "@/types";

const IMG_ACCEPT = ".jpg,.jpeg,.png,.gif,.webp,.svg";

interface Form {
  id?: number;
  name: string;
  slug: string;
  description: string;
  image_url: string;
  parent_id: number | null;
  position: number;
  translations: TranslationsMap;
}

const empty: Form = {
  name: "",
  slug: "",
  description: "",
  image_url: "",
  parent_id: null,
  position: 0,
  translations: {},
};

const MAX_DEPTH = 4;

export default function AdminCategories() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Form>(empty);
  const imgInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [dragOver, setDragOver] = useState(false);

  const handleImage = async (file: File) => {
    setUploading(true);
    setUploadPct(0);
    try {
      const res = await adminCategoriesApi.uploadImage(file, setUploadPct);
      setForm((f) => ({ ...f, image_url: res.url }));
      toast.success("Image uploaded");
    } catch (e: any) {
      toast.error(e?.response?.data?.detail || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const { data: items = [], isLoading } = useQuery({
    queryKey: ["admin-categories"],
    queryFn: adminCategoriesApi.list,
  });

  const [expanded, setExpanded] = useState<Set<number>>(new Set());

  const childrenMap = useMemo(() => {
    const map = new Map<number | null, Category[]>();
    items.forEach((c) => {
      const key = c.parent_id ?? null;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(c);
    });
    map.forEach((arr) =>
      arr.sort(
        (a, b) =>
          (a.position ?? 0) - (b.position ?? 0) ||
          a.name.localeCompare(b.name),
      ),
    );
    return map;
  }, [items]);

  const parentIds = useMemo(
    () =>
      items
        .filter((c) => (childrenMap.get(c.id) || []).length > 0)
        .map((c) => c.id),
    [items, childrenMap],
  );

  const toggleNode = (id: number) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const expandAll = () => setExpanded(new Set(parentIds));
  const collapseAll = () => setExpanded(new Set());

  const saveM = useMutation({
    mutationFn: () =>
      form.id
        ? adminCategoriesApi.update(form.id, form)
        : adminCategoriesApi.create(form),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-categories"] });
      qc.invalidateQueries({ queryKey: ["categories"] });
      setOpen(false);
      toast.success("Saved");
    },
    onError: (e: any) =>
      toast.error(e?.response?.data?.detail || "Failed to save"),
  });

  const deleteM = useMutation({
    mutationFn: (id: number) => adminCategoriesApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-categories"] });
      toast.success("Deleted");
    },
    onError: (e: any) =>
      toast.error(e?.response?.data?.detail || "Failed to delete"),
  });

  const startEdit = (c: Category) => {
    setForm({
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description,
      image_url: c.image_url,
      parent_id: c.parent_id,
      position: c.position ?? 0,
      translations: c.translations || {},
    });
    setOpen(true);
  };

  const parentOptions = (() => {
    const out: { id: number; name: string; depth: number; disabled: boolean }[] = [];
    const isDescendantOf = (id: number, ancestor: number): boolean => {
      const child = items.find((p) => p.id === id);
      if (!child) return false;
      if (child.parent_id === ancestor) return true;
      if (!child.parent_id) return false;
      return isDescendantOf(child.parent_id, ancestor);
    };
    const sorted = [...items].sort((a, b) => {
      if ((a.parent_id ?? 0) !== (b.parent_id ?? 0))
        return (a.parent_id ?? 0) - (b.parent_id ?? 0);
      return a.name.localeCompare(b.name);
    });
    sorted.forEach((c) => {
      const depth = (c.depth ?? 1) - 1;
      const wouldExceed = depth + 1 >= MAX_DEPTH;
      const isSelf = form.id === c.id;
      const isOwnDesc =
        form.id !== undefined && isDescendantOf(c.id, form.id);
      out.push({
        id: c.id,
        name: c.name,
        depth,
        disabled: wouldExceed || isSelf || isOwnDesc,
      });
    });
    return out;
  })();

  const slugify = (s: string) =>
    s
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

  return (
    <div>
      <div className="flex items-center justify-between mb-6 gap-3 flex-wrap">
        <h1 className="font-display text-3xl font-bold text-navy-900">
          Categories
        </h1>
        <div className="flex items-center gap-2">
          {parentIds.length > 0 && (
            <button
              type="button"
              onClick={expanded.size === parentIds.length ? collapseAll : expandAll}
              className="btn-secondary"
            >
              {expanded.size === parentIds.length ? "Collapse all" : "Expand all"}
            </button>
          )}
          <button
            onClick={() => {
              setForm(empty);
              setOpen(true);
            }}
            className="btn-primary"
          >
            <Plus className="w-4 h-4" /> New category
          </button>
        </div>
      </div>

      {isLoading ? (
        <p className="text-navy-500">Loading...</p>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-navy-50 text-navy-700">
              <tr>
                <th className="text-left px-4 py-3 font-semibold">Name</th>
                <th className="text-left px-4 py-3 font-semibold">Slug</th>
                <th className="text-left px-4 py-3 font-semibold">Description</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {(() => {
                const rows: JSX.Element[] = [];
                const renderNode = (c: Category, depth: number) => {
                  const kids = childrenMap.get(c.id) || [];
                  const hasKids = kids.length > 0;
                  const isOpen = expanded.has(c.id);
                  rows.push(
                    <tr key={c.id} className="border-t border-silver-200">
                      <td className="px-4 py-3">
                        <div
                          className="flex items-center gap-2"
                          style={{ paddingLeft: `${depth * 24}px` }}
                        >
                          {hasKids ? (
                            <button
                              type="button"
                              onClick={() => toggleNode(c.id)}
                              aria-label={isOpen ? "Collapse" : "Expand"}
                              className="p-0.5 -ml-0.5 text-navy-500 hover:text-navy-900 rounded hover:bg-navy-50"
                            >
                              {isOpen ? (
                                <ChevronDown className="w-4 h-4" />
                              ) : (
                                <ChevronRight className="w-4 h-4" />
                              )}
                            </button>
                          ) : (
                            <span className="w-5 inline-block" />
                          )}
                          <span className="text-navy-900 font-medium">
                            {c.name}
                          </span>
                          {hasKids && (
                            <span className="chip bg-cyan-50 text-cyan-700 text-[10px]">
                              {kids.length}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-navy-700">
                        <code className="bg-silver-100 px-1.5 py-0.5 rounded text-xs">
                          {c.slug}
                        </code>
                      </td>
                      <td className="px-4 py-3 text-navy-600 max-w-md truncate">
                        {c.description || (
                          <span className="text-silver-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          onClick={() => startEdit(c)}
                          className="text-navy-700 hover:text-navy-900 p-1"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm(`Delete category "${c.name}"?`))
                              deleteM.mutate(c.id);
                          }}
                          className="text-silver-500 hover:text-red-500 p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>,
                  );
                  if (hasKids && isOpen) {
                    kids.forEach((k) => renderNode(k, depth + 1));
                  }
                };
                (childrenMap.get(null) || []).forEach((c) => renderNode(c, 0));
                return rows;
              })()}
              {items.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-10 text-center text-silver-500">
                    No categories yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {open && (
        <div className="fixed inset-0 bg-navy-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-card-hover w-full max-w-md">
            <div className="flex items-center justify-between p-5 border-b border-silver-200">
              <h2 className="font-display text-xl font-bold text-navy-900">
                {form.id ? "Edit category" : "New category"}
              </h2>
              <button onClick={() => setOpen(false)} className="text-navy-500 hover:text-navy-900">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                saveM.mutate();
              }}
              className="p-5 space-y-4"
            >
              <div>
                <label className="label">Name</label>
                <input
                  className="input"
                  required
                  value={form.name}
                  onChange={(e) => {
                    const name = e.target.value;
                    setForm({
                      ...form,
                      name,
                      slug: form.id ? form.slug : slugify(name),
                    });
                  }}
                />
              </div>
              <div>
                <label className="label">Slug</label>
                <input
                  className="input"
                  required
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                />
              </div>
              <div>
                <label className="label">Description</label>
                <textarea
                  className="input min-h-[80px]"
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Parent category</label>
                  <select
                    className="input"
                    value={form.parent_id ?? ""}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        parent_id: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                  >
                    <option value="">— Top level —</option>
                    {parentOptions.map((o) => (
                      <option key={o.id} value={o.id} disabled={o.disabled}>
                        {"— ".repeat(o.depth)}
                        {o.name}
                        {o.disabled ? " (n/a)" : ""}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Sort position</label>
                  <input
                    type="number"
                    className="input"
                    value={form.position}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        position: parseInt(e.target.value) || 0,
                      })
                    }
                  />
                </div>
              </div>
              <div>
                <label className="label">Feature image</label>
                <input
                  ref={imgInputRef}
                  type="file"
                  accept={IMG_ACCEPT}
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleImage(f);
                    e.target.value = "";
                  }}
                />
                {form.image_url ? (
                  <div className="relative rounded-xl overflow-hidden border-2 border-cyan-accent/40 group">
                    <img
                      src={resolveImage(form.image_url)}
                      alt=""
                      className="w-full aspect-[4/3] object-cover"
                    />
                    <div className="absolute inset-0 bg-navy-900/60 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => imgInputRef.current?.click()}
                        className="bg-white text-navy-900 px-3 py-1.5 rounded-lg text-xs font-medium hover:shadow-glow inline-flex items-center gap-1"
                      >
                        <ImagePlus className="w-3.5 h-3.5" /> Replace
                      </button>
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, image_url: "" })}
                        className="bg-white text-red-600 px-3 py-1.5 rounded-lg text-xs font-medium hover:shadow-glow inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOver(true);
                    }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragOver(false);
                      const f = e.dataTransfer.files?.[0];
                      if (f) handleImage(f);
                    }}
                    onClick={() => imgInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition ${
                      dragOver
                        ? "border-navy-700 bg-navy-50"
                        : "border-silver-300 bg-silver-50 hover:border-navy-400"
                    }`}
                  >
                    {uploading ? (
                      <div>
                        <div className="text-sm text-navy-700 mb-2">
                          Uploading... {uploadPct}%
                        </div>
                        <div className="w-full h-2 bg-silver-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-wave-gradient transition-all"
                            style={{ width: `${uploadPct}%` }}
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="text-navy-600">
                        <UploadCloud className="w-7 h-7 mx-auto mb-2 text-navy-400" />
                        <p className="text-sm font-medium">
                          Drop image here or click to upload
                        </p>
                        <p className="text-xs text-silver-500 mt-1">
                          .jpg, .png, .webp, .svg... · falls back to default if empty
                        </p>
                      </div>
                    )}
                  </div>
                )}
                <input
                  className="input mt-2 text-xs font-mono"
                  placeholder="or paste an external URL"
                  value={form.image_url}
                  onChange={(e) =>
                    setForm({ ...form, image_url: e.target.value })
                  }
                />
              </div>
              <TranslationsPanel
                value={form.translations}
                onChange={(translations) => setForm((f) => ({ ...f, translations }))}
                fields={[
                  { key: "name", label: "Name", kind: "input" },
                  { key: "description", label: "Description", kind: "textarea" },
                ]}
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saveM.isPending}
                  className="btn-primary"
                >
                  {saveM.isPending ? "Saving..." : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
