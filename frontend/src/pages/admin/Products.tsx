import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  Pencil,
  Trash2,
  X,
  UploadCloud,
  FileCheck2,
  Star,
  ImagePlus,
  Check,
} from "lucide-react";
import toast from "react-hot-toast";
import { adminProductsApi } from "@/api/products";
import { adminCategoriesApi } from "@/api/categories";
import { adminTagsApi } from "@/api/tags";
import { resolveImage } from "@/api/client";
import TranslationsPanel from "@/components/admin/TranslationsPanel";
import type { Product, ProductType, TranslationsMap } from "@/types";

const ACCEPT =
  ".dxf,.cdr,.zip,.rar,.7z,.tar,.gz,.pdf,.fig,.ai,.psd,.eps,.sketch," +
  ".jpg,.jpeg,.png,.gif,.webp,.svg,.bmp,.tiff," +
  ".mp3,.wav,.flac,.mp4,.mov,.webm," +
  ".epub,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.json,.csv,.txt";

const IMG_ACCEPT = ".jpg,.jpeg,.png,.gif,.webp,.svg,.bmp";
const MAX_IMAGES = 6;

interface Form {
  id?: number;
  name: string;
  slug: string;
  description: string;
  type: ProductType;
  price: number;
  image_url: string;
  images: string[];
  stock: number;
  digital_filename: string;
  is_active: boolean;
  is_featured: boolean;
  category_ids: number[];
  tag_ids: number[];
  translations: TranslationsMap;
}

const empty: Form = {
  name: "",
  slug: "",
  description: "",
  type: "physical",
  price: 0,
  image_url: "",
  images: [],
  stock: 0,
  digital_filename: "",
  is_active: true,
  is_featured: false,
  category_ids: [],
  tag_ids: [],
  translations: {},
};

export default function AdminProducts() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Form>(empty);
  const [uploading, setUploading] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleFile = async (file: File) => {
    setUploading(true);
    setUploadPct(0);
    try {
      const res = await adminProductsApi.upload(file, setUploadPct);
      setForm((f) => ({ ...f, digital_filename: res.filename }));
      toast.success(`Uploaded ${res.original_name}`);
    } catch (e: any) {
      toast.error(e?.response?.data?.detail || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const [imgUploading, setImgUploading] = useState(false);
  const imgInputRef = useRef<HTMLInputElement | null>(null);

  const handleImages = async (files: FileList | File[]) => {
    const list = Array.from(files);
    const slots = MAX_IMAGES - form.images.length;
    if (slots <= 0) {
      toast.error(`Maximum ${MAX_IMAGES} images`);
      return;
    }
    const accepted = list.slice(0, slots);
    setImgUploading(true);
    try {
      for (const f of accepted) {
        try {
          const res = await adminProductsApi.uploadImage(f);
          setForm((prev) => ({ ...prev, images: [...prev.images, res.url] }));
        } catch (e: any) {
          toast.error(`${f.name}: ${e?.response?.data?.detail || "failed"}`);
        }
      }
      if (accepted.length < list.length) {
        toast(`Only ${accepted.length} added (max ${MAX_IMAGES})`);
      }
    } finally {
      setImgUploading(false);
    }
  };

  const removeImage = (idx: number) =>
    setForm((f) => ({ ...f, images: f.images.filter((_, i) => i !== idx) }));

  const setPrimary = (idx: number) => {
    if (idx === 0) return;
    setForm((f) => {
      const arr = [...f.images];
      const [pick] = arr.splice(idx, 1);
      arr.unshift(pick);
      return { ...f, images: arr };
    });
  };

  const { data: products = [], isLoading } = useQuery({
    queryKey: ["admin-products"],
    queryFn: adminProductsApi.list,
  });
  const { data: allCategories = [] } = useQuery({
    queryKey: ["admin-categories"],
    queryFn: adminCategoriesApi.list,
  });
  const { data: allTags = [] } = useQuery({
    queryKey: ["admin-tags"],
    queryFn: adminTagsApi.list,
  });

  const toggleCat = (id: number) =>
    setForm((f) => ({
      ...f,
      category_ids: f.category_ids.includes(id)
        ? f.category_ids.filter((x) => x !== id)
        : [...f.category_ids, id],
    }));

  const toggleTag = (id: number) =>
    setForm((f) => ({
      ...f,
      tag_ids: f.tag_ids.includes(id)
        ? f.tag_ids.filter((x) => x !== id)
        : [...f.tag_ids, id],
    }));

  const saveM = useMutation({
    mutationFn: async () => {
      const payload: Partial<Product> = {
        ...form,
        digital_filename: form.digital_filename || null,
        image_url: form.images[0] || form.image_url || "",
      };
      if (form.id) {
        return adminProductsApi.update(form.id, payload);
      }
      return adminProductsApi.create(payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-products"] });
      qc.invalidateQueries({ queryKey: ["products"] });
      setOpen(false);
      toast.success("Saved");
    },
    onError: (e: any) =>
      toast.error(e?.response?.data?.detail || "Failed to save"),
  });

  const deleteM = useMutation({
    mutationFn: (id: number) => adminProductsApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-products"] });
      toast.success("Disabled");
    },
  });

  const startEdit = (p: Product) => {
    setForm({
      id: p.id,
      name: p.name,
      slug: p.slug,
      description: p.description,
      type: p.type,
      price: Number(p.price),
      image_url: p.image_url,
      images: p.images && p.images.length ? p.images : p.image_url ? [p.image_url] : [],
      stock: p.stock,
      digital_filename: p.digital_filename || "",
      is_active: p.is_active,
      is_featured: p.is_featured,
      category_ids: (p.categories || []).map((c) => c.id),
      tag_ids: (p.tags || []).map((t) => t.id),
      translations: p.translations || {},
    });
    setOpen(true);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-3xl font-bold text-navy-900">Products</h1>
        <button
          onClick={() => {
            setForm(empty);
            setOpen(true);
          }}
          className="btn-primary"
        >
          <Plus className="w-4 h-4" /> New product
        </button>
      </div>

      {isLoading ? (
        <p className="text-navy-500">Loading...</p>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-navy-50 text-navy-700">
              <tr>
                <th className="text-left px-4 py-3 font-semibold">Name</th>
                <th className="text-left px-4 py-3 font-semibold">Type</th>
                <th className="text-right px-4 py-3 font-semibold">Price</th>
                <th className="text-right px-4 py-3 font-semibold">Stock</th>
                <th className="text-center px-4 py-3 font-semibold">Featured</th>
                <th className="text-center px-4 py-3 font-semibold">Active</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id} className="border-t border-silver-200">
                  <td className="px-4 py-3 text-navy-900">{p.name}</td>
                  <td className="px-4 py-3 capitalize">{p.type}</td>
                  <td className="px-4 py-3 text-right">${Number(p.price).toFixed(2)}</td>
                  <td className="px-4 py-3 text-right">{p.stock}</td>
                  <td className="px-4 py-3 text-center">
                    {p.is_featured ? (
                      <span className="chip bg-amber-100 text-amber-800 inline-flex items-center gap-1">
                        <Star className="w-3 h-3 fill-current" /> featured
                      </span>
                    ) : (
                      <span className="text-silver-400 text-xs">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span
                      className={`chip ${
                        p.is_active
                          ? "bg-green-100 text-green-700"
                          : "bg-silver-200 text-silver-600"
                      }`}
                    >
                      {p.is_active ? "yes" : "no"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => startEdit(p)}
                      className="text-navy-700 hover:text-navy-900 p-1"
                      aria-label="Edit"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => {
                        if (confirm(`Disable "${p.name}"?`)) deleteM.mutate(p.id);
                      }}
                      className="text-silver-500 hover:text-red-500 p-1"
                      aria-label="Disable"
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

      {open && (
        <div className="fixed inset-0 bg-navy-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-card-hover w-full max-w-lg max-h-[90vh] overflow-auto">
            <div className="flex items-center justify-between p-5 border-b border-silver-200">
              <h2 className="font-display text-xl font-bold text-navy-900">
                {form.id ? "Edit product" : "New product"}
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
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="label">Name</label>
                  <input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="col-span-2">
                  <label className="label">Slug</label>
                  <input className="input" required value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
                </div>
                <div>
                  <label className="label">Type</label>
                  <select
                    className="input"
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value as ProductType })}
                  >
                    <option value="physical">Physical</option>
                    <option value="digital">Digital</option>
                  </select>
                </div>
                <div>
                  <label className="label">Price (USD)</label>
                  <input
                    type="number"
                    step="0.01"
                    className="input"
                    required
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: parseFloat(e.target.value) || 0 })}
                  />
                </div>
                <div>
                  <label className="label">Stock</label>
                  <input
                    type="number"
                    className="input"
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: parseInt(e.target.value) || 0 })}
                  />
                </div>
                <div>
                  <label className="label">Active</label>
                  <select
                    className="input"
                    value={form.is_active ? "1" : "0"}
                    onChange={(e) => setForm({ ...form, is_active: e.target.value === "1" })}
                  >
                    <option value="1">Active</option>
                    <option value="0">Hidden</option>
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="flex items-start gap-3 p-3 bg-amber-50 border border-amber-200 rounded-lg cursor-pointer hover:bg-amber-100 transition">
                    <input
                      type="checkbox"
                      checked={form.is_featured}
                      onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
                      className="mt-0.5 w-4 h-4 accent-amber-500 cursor-pointer"
                    />
                    <span className="flex-1">
                      <span className="flex items-center gap-1.5 font-medium text-amber-900">
                        <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
                        Feature on landing page
                      </span>
                      <span className="text-xs text-amber-700/80 mt-0.5 block">
                        Featured products appear in the home-page slider.
                      </span>
                    </span>
                  </label>
                </div>
                <div className="col-span-2">
                  <label className="label flex items-center justify-between">
                    <span>
                      Images <span className="text-silver-500 font-normal">({form.images.length}/{MAX_IMAGES})</span>
                    </span>
                    <span className="text-xs text-silver-500 font-normal flex items-center gap-1">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      = primary (shown in list)
                    </span>
                  </label>
                  <input
                    ref={imgInputRef}
                    type="file"
                    accept={IMG_ACCEPT}
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files) handleImages(e.target.files);
                      e.target.value = "";
                    }}
                  />
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {form.images.map((src, i) => (
                      <div
                        key={src + i}
                        className={`relative aspect-square rounded-lg overflow-hidden border-2 group ${
                          i === 0 ? "border-amber-400" : "border-silver-200"
                        }`}
                      >
                        <img
                          src={resolveImage(src)}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                        {i === 0 && (
                          <span className="absolute top-1 left-1 bg-amber-400 text-amber-900 text-[10px] font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5">
                            <Star className="w-2.5 h-2.5 fill-current" /> primary
                          </span>
                        )}
                        <div className="absolute inset-0 bg-navy-900/60 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-1">
                          {i !== 0 && (
                            <button
                              type="button"
                              onClick={() => setPrimary(i)}
                              className="bg-white/90 text-navy-900 rounded-full p-1.5 hover:bg-white"
                              title="Make primary"
                            >
                              <Star className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => removeImage(i)}
                            className="bg-white/90 text-red-600 rounded-full p-1.5 hover:bg-white"
                            title="Remove"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                    {form.images.length < MAX_IMAGES && (
                      <button
                        type="button"
                        onClick={() => imgInputRef.current?.click()}
                        disabled={imgUploading}
                        className="aspect-square rounded-lg border-2 border-dashed border-silver-300 hover:border-navy-400 bg-silver-50 hover:bg-navy-50 transition flex flex-col items-center justify-center gap-1 text-navy-500 disabled:opacity-50"
                      >
                        {imgUploading ? (
                          <span className="text-xs">Uploading...</span>
                        ) : (
                          <>
                            <ImagePlus className="w-5 h-5" />
                            <span className="text-[10px]">Add image</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-silver-500 mt-2">
                    Drop or pick up to {MAX_IMAGES} images. First image (yellow border) is the primary
                    one used in product listings. Hover a thumb to make it primary or remove.
                  </p>
                </div>
                {form.type === "digital" && (
                  <div className="col-span-2">
                    <label className="label">Digital file</label>
                    <input
                      ref={fileRef}
                      type="file"
                      accept={ACCEPT}
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleFile(f);
                        e.target.value = "";
                      }}
                    />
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
                        if (f) handleFile(f);
                      }}
                      onClick={() => fileRef.current?.click()}
                      className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition ${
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
                      ) : form.digital_filename ? (
                        <div className="flex items-center justify-center gap-2 text-navy-800">
                          <FileCheck2 className="w-5 h-5 text-cyan-accent" />
                          <span className="font-medium truncate max-w-[280px]">
                            {form.digital_filename}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setForm({ ...form, digital_filename: "" });
                            }}
                            className="text-silver-500 hover:text-red-500"
                            aria-label="Clear"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <div className="text-navy-600">
                          <UploadCloud className="w-7 h-7 mx-auto mb-2 text-navy-400" />
                          <p className="text-sm font-medium">
                            Drop file here or click to upload
                          </p>
                          <p className="text-xs text-silver-500 mt-1">
                            .dxf, .cdr, .zip, .pdf, images, audio, video... (max 200 MB)
                          </p>
                        </div>
                      )}
                    </div>
                    <input
                      className="input mt-2 text-xs"
                      placeholder="...or type filename manually"
                      value={form.digital_filename}
                      onChange={(e) => setForm({ ...form, digital_filename: e.target.value })}
                    />
                  </div>
                )}
                <div className="col-span-2">
                  <label className="label">Description</label>
                  <textarea
                    className="input min-h-[100px]"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                  />
                </div>
                <div className="col-span-2">
                  <TranslationsPanel
                    value={form.translations}
                    onChange={(translations) => setForm((f) => ({ ...f, translations }))}
                    fields={[
                      { key: "name", label: "Name", kind: "input" },
                      { key: "description", label: "Description", kind: "textarea" },
                    ]}
                  />
                </div>
                <div className="col-span-2">
                  <label className="label flex items-center justify-between">
                    <span>Categories</span>
                    <span className="text-xs text-silver-500 font-normal">
                      {form.category_ids.length} selected
                    </span>
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {allCategories.length === 0 && (
                      <p className="text-xs text-silver-500">
                        No categories yet -{" "}
                        <a href="/admin/categories" className="text-navy-700 underline">
                          create one
                        </a>
                      </p>
                    )}
                    {allCategories.map((c) => {
                      const on = form.category_ids.includes(c.id);
                      return (
                        <button
                          type="button"
                          key={c.id}
                          onClick={() => toggleCat(c.id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm transition border ${
                            on
                              ? "bg-navy-900 text-white border-navy-900"
                              : "bg-white text-navy-700 border-silver-300 hover:border-navy-400"
                          }`}
                        >
                          {on && <Check className="w-3.5 h-3.5" />}
                          {c.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="col-span-2">
                  <label className="label flex items-center justify-between">
                    <span>Tags</span>
                    <span className="text-xs text-silver-500 font-normal">
                      {form.tag_ids.length} selected
                    </span>
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {allTags.length === 0 && (
                      <p className="text-xs text-silver-500">
                        No tags yet -{" "}
                        <a href="/admin/tags" className="text-navy-700 underline">
                          create one
                        </a>
                      </p>
                    )}
                    {allTags.map((t) => {
                      const on = form.tag_ids.includes(t.id);
                      return (
                        <button
                          type="button"
                          key={t.id}
                          onClick={() => toggleTag(t.id)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs transition border ${
                            on
                              ? "bg-cyan-accent/15 text-ocean-deep border-cyan-accent/40"
                              : "bg-silver-50 text-navy-600 border-silver-200 hover:border-cyan-accent/30"
                          }`}
                        >
                          #{t.slug}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setOpen(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={saveM.isPending} className="btn-primary">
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
