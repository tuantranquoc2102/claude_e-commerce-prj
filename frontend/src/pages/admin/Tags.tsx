import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, X } from "lucide-react";
import toast from "react-hot-toast";
import { adminTagsApi } from "@/api/tags";
import type { Tag } from "@/types";

interface Form {
  id?: number;
  name: string;
  slug: string;
}

const empty: Form = { name: "", slug: "" };

export default function AdminTags() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Form>(empty);

  const { data: items = [], isLoading } = useQuery({
    queryKey: ["admin-tags"],
    queryFn: adminTagsApi.list,
  });

  const saveM = useMutation({
    mutationFn: () =>
      form.id ? adminTagsApi.update(form.id, form) : adminTagsApi.create(form),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-tags"] });
      qc.invalidateQueries({ queryKey: ["tags"] });
      setOpen(false);
      toast.success("Saved");
    },
    onError: (e: any) =>
      toast.error(e?.response?.data?.detail || "Failed to save"),
  });

  const deleteM = useMutation({
    mutationFn: (id: number) => adminTagsApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-tags"] });
      toast.success("Deleted");
    },
    onError: (e: any) =>
      toast.error(e?.response?.data?.detail || "Failed to delete"),
  });

  const startEdit = (t: Tag) => {
    setForm({ id: t.id, name: t.name, slug: t.slug });
    setOpen(true);
  };

  const slugify = (s: string) =>
    s
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-3xl font-bold text-navy-900">Tags</h1>
        <button
          onClick={() => {
            setForm(empty);
            setOpen(true);
          }}
          className="btn-primary"
        >
          <Plus className="w-4 h-4" /> New tag
        </button>
      </div>

      {isLoading ? (
        <p className="text-navy-500">Loading...</p>
      ) : (
        <div className="card p-4 flex flex-wrap gap-2">
          {items.length === 0 && (
            <p className="text-silver-500 px-3 py-6">No tags yet.</p>
          )}
          {items.map((t) => (
            <div
              key={t.id}
              className="group inline-flex items-center bg-navy-50 hover:bg-navy-100 transition rounded-full pl-3 pr-1 py-1 text-sm"
            >
              <span className="text-navy-800 font-medium">{t.name}</span>
              <span className="text-silver-500 ml-1.5 text-xs">{t.slug}</span>
              <button
                onClick={() => startEdit(t)}
                className="ml-2 w-6 h-6 flex items-center justify-center rounded-full text-navy-700 hover:bg-white"
              >
                <Pencil className="w-3 h-3" />
              </button>
              <button
                onClick={() => {
                  if (confirm(`Delete tag "${t.name}"?`)) deleteM.mutate(t.id);
                }}
                className="w-6 h-6 flex items-center justify-center rounded-full text-silver-500 hover:bg-white hover:text-red-500"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {open && (
        <div className="fixed inset-0 bg-navy-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-card-hover w-full max-w-md">
            <div className="flex items-center justify-between p-5 border-b border-silver-200">
              <h2 className="font-display text-xl font-bold text-navy-900">
                {form.id ? "Edit tag" : "New tag"}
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
