import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  Pencil,
  Trash2,
  X,
  UploadCloud,
  ImagePlus,
  Eye,
  EyeOff,
  Rows3,
  LayoutGrid,
  Square,
  ExternalLink,
} from "lucide-react";
import toast from "react-hot-toast";
import { adminBlogApi } from "@/api/blog";
import { adminCategoriesApi } from "@/api/categories";
import { resolveImage } from "@/api/client";
import RichTextEditor from "@/components/RichTextEditor";
import TranslationsPanel from "@/components/admin/TranslationsPanel";
import type {
  BlogConfig,
  BlogLayout,
  BlogPost,
  TranslationsMap,
} from "@/types";

const IMG_ACCEPT = ".jpg,.jpeg,.png,.gif,.webp,.svg";

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const toLocalInput = (iso: string | null | undefined) => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`;
};
const fromLocalInput = (v: string) =>
  v ? new Date(v).toISOString() : null;

interface PostForm {
  id?: number;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  thumbnail_url: string;
  is_published: boolean;
  published_at: string | null;
  position: number;
  translations: TranslationsMap;
}

const emptyPost: PostForm = {
  title: "",
  slug: "",
  excerpt: "",
  content: "",
  thumbnail_url: "",
  is_published: true,
  published_at: null,
  position: 0,
  translations: {},
};

const LAYOUTS: { value: BlogLayout; label: string; icon: typeof Rows3; desc: string }[] = [
  { value: "row", label: "Row", icon: Rows3, desc: "Compact list, thumbnail left" },
  { value: "block", label: "Block", icon: Square, desc: "Full-width block, large hero image" },
  { value: "card", label: "Card", icon: LayoutGrid, desc: "Responsive card grid" },
];

export default function AdminBlog() {
  const qc = useQueryClient();

  const { data: posts = [], isLoading } = useQuery({
    queryKey: ["admin-blog-posts"],
    queryFn: adminBlogApi.listPosts,
  });
  const { data: cfg } = useQuery({
    queryKey: ["admin-blog-config"],
    queryFn: adminBlogApi.getConfig,
  });

  const [config, setConfig] = useState<BlogConfig>({
    layout: "card",
    title: "Blog",
    subtitle: "",
    page_size: 12,
  });
  useEffect(() => {
    if (cfg) setConfig(cfg);
  }, [cfg]);

  const saveCfg = useMutation({
    mutationFn: (next: BlogConfig) => adminBlogApi.updateConfig(next),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-blog-config"] });
      qc.invalidateQueries({ queryKey: ["blog-config"] });
      toast.success("Layout saved");
    },
    onError: (e: any) =>
      toast.error(e?.response?.data?.detail || "Failed to save"),
  });

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<PostForm>(emptyPost);
  const imgInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [dragOver, setDragOver] = useState(false);

  const handleImage = async (file: File) => {
    setUploading(true);
    setUploadPct(0);
    try {
      // reuse the shared admin upload-image endpoint (used by categories)
      const res = await adminCategoriesApi.uploadImage(file, setUploadPct);
      setForm((f) => ({ ...f, thumbnail_url: res.url }));
      toast.success("Image uploaded");
    } catch (e: any) {
      toast.error(e?.response?.data?.detail || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const saveM = useMutation({
    mutationFn: () => {
      const payload = {
        ...form,
        published_at: form.published_at,
      };
      return form.id
        ? adminBlogApi.updatePost(form.id, payload)
        : adminBlogApi.createPost(payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-blog-posts"] });
      qc.invalidateQueries({ queryKey: ["blog-posts"] });
      setOpen(false);
      toast.success("Saved");
    },
    onError: (e: any) =>
      toast.error(e?.response?.data?.detail || "Failed to save"),
  });

  const deleteM = useMutation({
    mutationFn: (id: number) => adminBlogApi.removePost(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-blog-posts"] });
      toast.success("Deleted");
    },
  });

  const startNew = () => {
    setForm({
      ...emptyPost,
      published_at: new Date().toISOString(),
    });
    setOpen(true);
  };

  const startEdit = (p: BlogPost) => {
    setForm({
      id: p.id,
      title: p.title,
      slug: p.slug,
      excerpt: p.excerpt,
      content: p.content,
      thumbnail_url: p.thumbnail_url,
      is_published: p.is_published,
      published_at: p.published_at,
      position: p.position,
      translations: p.translations || {},
    });
    setOpen(true);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <h1 className="font-display text-3xl font-bold text-navy-900">Blog</h1>
        <div className="flex items-center gap-2">
          <a
            href="/blog"
            target="_blank"
            rel="noreferrer"
            className="btn-secondary"
          >
            <ExternalLink className="w-4 h-4" /> View public blog
          </a>
          <button onClick={startNew} className="btn-primary">
            <Plus className="w-4 h-4" /> New post
          </button>
        </div>
      </div>

      {/* --- Layout / page config ------------------------------------- */}
      <section className="card p-5 mb-6">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="font-semibold text-navy-900">Page settings</h2>
            <p className="text-xs text-silver-500">
              Controls how the public <code>/blog</code> page is rendered.
            </p>
          </div>
          <button
            onClick={() => saveCfg.mutate(config)}
            disabled={saveCfg.isPending}
            className="btn-primary text-sm py-1.5"
          >
            {saveCfg.isPending ? "Saving..." : "Save settings"}
          </button>
        </div>

        <div className="grid sm:grid-cols-2 gap-3 mb-4">
          <div>
            <label className="label">Page title</label>
            <input
              className="input"
              value={config.title}
              onChange={(e) => setConfig({ ...config, title: e.target.value })}
            />
          </div>
          <div>
            <label className="label">Subtitle</label>
            <input
              className="input"
              value={config.subtitle}
              onChange={(e) =>
                setConfig({ ...config, subtitle: e.target.value })
              }
            />
          </div>
        </div>

        <label className="label">Card layout per post</label>
        <div className="grid sm:grid-cols-3 gap-3">
          {LAYOUTS.map(({ value, label, icon: Icon, desc }) => {
            const active = config.layout === value;
            return (
              <button
                type="button"
                key={value}
                onClick={() => setConfig({ ...config, layout: value })}
                className={`text-left p-4 rounded-xl border-2 transition ${
                  active
                    ? "border-cyan-accent bg-cyan-accent/5 shadow-glow"
                    : "border-silver-200 hover:border-navy-400 bg-white"
                }`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <Icon
                    className={`w-4 h-4 ${
                      active ? "text-cyan-accent" : "text-navy-500"
                    }`}
                  />
                  <span className="font-semibold text-navy-900">{label}</span>
                </div>
                <p className="text-xs text-navy-500">{desc}</p>
                <LayoutPreview kind={value} />
              </button>
            );
          })}
        </div>

        <div className="grid sm:grid-cols-2 gap-3 mt-4">
          <div>
            <label className="label">Posts per page</label>
            <input
              type="number"
              min={1}
              max={60}
              className="input"
              value={config.page_size}
              onChange={(e) =>
                setConfig({
                  ...config,
                  page_size: Math.max(1, parseInt(e.target.value) || 1),
                })
              }
            />
          </div>
        </div>
      </section>

      {/* --- Posts list ----------------------------------------------- */}
      {isLoading ? (
        <p className="text-navy-500">Loading...</p>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-navy-50 text-navy-700">
              <tr>
                <th className="text-left px-4 py-3 font-semibold">Post</th>
                <th className="text-left px-4 py-3 font-semibold">Slug</th>
                <th className="text-center px-4 py-3 font-semibold">Status</th>
                <th className="text-left px-4 py-3 font-semibold">Published</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {posts.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-10 text-center text-silver-500"
                  >
                    No posts yet. Create your first one.
                  </td>
                </tr>
              )}
              {posts.map((p) => (
                <tr key={p.id} className="border-t border-silver-200">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {p.thumbnail_url ? (
                        <img
                          src={resolveImage(p.thumbnail_url)}
                          alt=""
                          className="w-12 h-12 rounded-lg object-cover border border-silver-200"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-lg bg-silver-100 flex items-center justify-center">
                          <ImagePlus className="w-4 h-4 text-silver-400" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-navy-900 font-medium truncate">
                          {p.title}
                        </p>
                        <p className="text-xs text-silver-500 line-clamp-1">
                          {p.excerpt || "—"}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <code className="bg-silver-100 px-1.5 py-0.5 rounded text-xs">
                      {p.slug}
                    </code>
                  </td>
                  <td className="px-4 py-3 text-center">
                    {p.is_published ? (
                      <span className="chip bg-green-100 text-green-700">
                        published
                      </span>
                    ) : (
                      <span className="chip bg-silver-200 text-silver-600">
                        draft
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-navy-600 text-xs">
                    {p.published_at
                      ? new Date(p.published_at).toLocaleString()
                      : "—"}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button
                      onClick={() => startEdit(p)}
                      className="text-navy-700 hover:text-navy-900 p-1"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => {
                        if (confirm(`Delete "${p.title}"?`))
                          deleteM.mutate(p.id);
                      }}
                      className="text-silver-500 hover:text-red-500 p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* --- Editor modal --------------------------------------------- */}
      {open && (
        <div className="fixed inset-0 bg-navy-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-card-hover w-full max-w-3xl max-h-[95vh] overflow-auto">
            <div className="flex items-center justify-between p-5 border-b border-silver-200">
              <h2 className="font-display text-xl font-bold text-navy-900">
                {form.id ? "Edit post" : "New post"}
              </h2>
              <button
                onClick={() => setOpen(false)}
                className="text-navy-500 hover:text-navy-900"
              >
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
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="label">Title</label>
                  <input
                    className="input"
                    required
                    value={form.title}
                    onChange={(e) => {
                      const title = e.target.value;
                      setForm((f) => ({
                        ...f,
                        title,
                        slug: f.id ? f.slug : slugify(title),
                      }));
                    }}
                  />
                </div>
                <div>
                  <label className="label">Slug</label>
                  <input
                    className="input font-mono text-xs"
                    required
                    value={form.slug}
                    onChange={(e) =>
                      setForm({ ...form, slug: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="label">Published date</label>
                  <input
                    type="datetime-local"
                    className="input"
                    value={toLocalInput(form.published_at)}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        published_at: fromLocalInput(e.target.value),
                      })
                    }
                  />
                </div>
              </div>

              <div>
                <label className="label">Short description</label>
                <textarea
                  className="input min-h-[70px]"
                  maxLength={500}
                  value={form.excerpt}
                  onChange={(e) =>
                    setForm({ ...form, excerpt: e.target.value })
                  }
                  placeholder="One or two sentences shown on the listing page."
                />
                <p className="text-xs text-silver-500 text-right">
                  {form.excerpt.length}/500
                </p>
              </div>

              <div>
                <label className="label">Thumbnail</label>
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
                {form.thumbnail_url ? (
                  <div className="relative rounded-xl overflow-hidden border-2 border-cyan-accent/40 group">
                    <img
                      src={resolveImage(form.thumbnail_url)}
                      alt=""
                      className="w-full aspect-[16/9] object-cover"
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
                        onClick={() =>
                          setForm({ ...form, thumbnail_url: "" })
                        }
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
                          16:9 looks best · max 10MB
                        </p>
                      </div>
                    )}
                  </div>
                )}
                <input
                  className="input mt-2 text-xs font-mono"
                  placeholder="or paste an external URL"
                  value={form.thumbnail_url}
                  onChange={(e) =>
                    setForm({ ...form, thumbnail_url: e.target.value })
                  }
                />
              </div>

              <div>
                <label className="label">Content</label>
                <RichTextEditor
                  value={form.content}
                  onChange={(content) => setForm((f) => ({ ...f, content }))}
                  placeholder="Write the article. Use the toolbar for headings, links, images."
                  minHeight="320px"
                />
              </div>

              <label className="flex items-start gap-3 p-3 bg-silver-50 border border-silver-200 rounded-lg cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_published}
                  onChange={(e) =>
                    setForm({ ...form, is_published: e.target.checked })
                  }
                  className="mt-0.5 w-4 h-4 accent-navy-700 cursor-pointer"
                />
                <span className="flex-1">
                  <span className="flex items-center gap-1.5 font-medium text-navy-900">
                    {form.is_published ? (
                      <Eye className="w-4 h-4 text-green-600" />
                    ) : (
                      <EyeOff className="w-4 h-4 text-silver-500" />
                    )}
                    Published
                  </span>
                  <span className="text-xs text-navy-500 mt-0.5 block">
                    Drafts are hidden from the public blog.
                  </span>
                </span>
              </label>

              <TranslationsPanel
                value={form.translations}
                onChange={(translations) =>
                  setForm((f) => ({ ...f, translations }))
                }
                fields={[
                  { key: "title", label: "Title", kind: "input" },
                  { key: "excerpt", label: "Short description", kind: "textarea" },
                  { key: "content", label: "Content", kind: "rich" },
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

function LayoutPreview({ kind }: { kind: BlogLayout }) {
  if (kind === "row") {
    return (
      <div className="mt-3 space-y-1.5">
        {[0, 1].map((i) => (
          <div key={i} className="flex gap-2 bg-white border border-silver-200 rounded p-1.5">
            <div className="w-10 h-7 bg-silver-200 rounded" />
            <div className="flex-1 space-y-1 py-0.5">
              <div className="h-1.5 bg-silver-200 rounded w-2/3" />
              <div className="h-1 bg-silver-100 rounded w-full" />
            </div>
          </div>
        ))}
      </div>
    );
  }
  if (kind === "block") {
    return (
      <div className="mt-3 space-y-1.5">
        <div className="bg-white border border-silver-200 rounded p-1.5 space-y-1">
          <div className="h-8 bg-silver-200 rounded" />
          <div className="h-1.5 bg-silver-200 rounded w-2/3" />
          <div className="h-1 bg-silver-100 rounded w-full" />
        </div>
      </div>
    );
  }
  return (
    <div className="mt-3 grid grid-cols-2 gap-1.5">
      {[0, 1].map((i) => (
        <div key={i} className="bg-white border border-silver-200 rounded p-1.5 space-y-1">
          <div className="h-6 bg-silver-200 rounded" />
          <div className="h-1.5 bg-silver-200 rounded w-2/3" />
          <div className="h-1 bg-silver-100 rounded w-full" />
        </div>
      ))}
    </div>
  );
}
