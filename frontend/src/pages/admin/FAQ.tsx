import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, X, Eye, EyeOff, Folder, MessageCircleQuestion } from "lucide-react";
import toast from "react-hot-toast";
import { adminFaqApi } from "@/api/faq";
import RichTextEditor from "@/components/RichTextEditor";
import TranslationsPanel from "@/components/admin/TranslationsPanel";
import type { FAQCategory, FAQItem, TranslationsMap } from "@/types";

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

interface CatForm {
  id?: number;
  name: string;
  slug: string;
  description: string;
  position: number;
  translations: TranslationsMap;
}
const emptyCat: CatForm = {
  name: "",
  slug: "",
  description: "",
  position: 0,
  translations: {},
};

interface ItemForm {
  id?: number;
  category_id: number;
  question: string;
  answer: string;
  position: number;
  is_published: boolean;
  translations: TranslationsMap;
}
const emptyItem: ItemForm = {
  category_id: 0,
  question: "",
  answer: "",
  position: 0,
  is_published: true,
  translations: {},
};

export default function AdminFAQ() {
  const qc = useQueryClient();

  const { data: categories = [], isLoading: loadingCats } = useQuery({
    queryKey: ["admin-faq-cats"],
    queryFn: adminFaqApi.listCategories,
  });
  const { data: items = [], isLoading: loadingItems } = useQuery({
    queryKey: ["admin-faq-items"],
    queryFn: adminFaqApi.listItems,
  });

  const [catOpen, setCatOpen] = useState(false);
  const [catForm, setCatForm] = useState<CatForm>(emptyCat);
  const [itemOpen, setItemOpen] = useState(false);
  const [itemForm, setItemForm] = useState<ItemForm>(emptyItem);

  const saveCat = useMutation({
    mutationFn: () =>
      catForm.id
        ? adminFaqApi.updateCategory(catForm.id, catForm)
        : adminFaqApi.createCategory(catForm),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-faq-cats"] });
      qc.invalidateQueries({ queryKey: ["faq"] });
      setCatOpen(false);
      toast.success("Category saved");
    },
    onError: (e: any) =>
      toast.error(e?.response?.data?.detail || "Failed to save"),
  });

  const removeCat = useMutation({
    mutationFn: (id: number) => adminFaqApi.removeCategory(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-faq-cats"] });
      qc.invalidateQueries({ queryKey: ["admin-faq-items"] });
      qc.invalidateQueries({ queryKey: ["faq"] });
      toast.success("Deleted");
    },
  });

  const saveItem = useMutation({
    mutationFn: () =>
      itemForm.id
        ? adminFaqApi.updateItem(itemForm.id, itemForm)
        : adminFaqApi.createItem(itemForm),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-faq-items"] });
      qc.invalidateQueries({ queryKey: ["faq"] });
      setItemOpen(false);
      toast.success("Question saved");
    },
    onError: (e: any) =>
      toast.error(e?.response?.data?.detail || "Failed to save"),
  });

  const removeItem = useMutation({
    mutationFn: (id: number) => adminFaqApi.removeItem(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-faq-items"] });
      qc.invalidateQueries({ queryKey: ["faq"] });
      toast.success("Deleted");
    },
  });

  const startNewCat = () => {
    setCatForm(emptyCat);
    setCatOpen(true);
  };
  const editCat = (c: FAQCategory) => {
    setCatForm({
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description,
      position: c.position,
      translations: c.translations || {},
    });
    setCatOpen(true);
  };

  const startNewItem = (categoryId?: number) => {
    setItemForm({
      ...emptyItem,
      category_id: categoryId ?? categories[0]?.id ?? 0,
    });
    setItemOpen(true);
  };
  const editItem = (i: FAQItem) => {
    setItemForm({
      id: i.id,
      category_id: i.category_id,
      question: i.question,
      answer: i.answer,
      position: i.position,
      is_published: i.is_published,
      translations: i.translations || {},
    });
    setItemOpen(true);
  };

  const itemsByCat = (catId: number) =>
    items.filter((i) => i.category_id === catId);

  return (
    <div>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <h1 className="font-display text-3xl font-bold text-navy-900">
          FAQ manager
        </h1>
        <a href="/faq" target="_blank" rel="noreferrer" className="btn-secondary">
          <Eye className="w-4 h-4" /> View public FAQ
        </a>
      </div>

      <section className="mb-8">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-navy-900 flex items-center gap-2">
            <Folder className="w-4 h-4 text-cyan-accent" /> Categories
          </h2>
          <button onClick={startNewCat} className="btn-secondary text-sm py-1.5">
            <Plus className="w-3.5 h-3.5" /> New category
          </button>
        </div>
        {loadingCats ? (
          <p className="text-navy-500 text-sm">Loading...</p>
        ) : (
          <div className="card overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-navy-50 text-navy-700">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold">Name</th>
                  <th className="text-left px-4 py-3 font-semibold">Slug</th>
                  <th className="text-center px-4 py-3 font-semibold">Items</th>
                  <th className="text-center px-4 py-3 font-semibold">Order</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {categories.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-silver-500">
                      No categories yet.
                    </td>
                  </tr>
                )}
                {categories.map((c) => (
                  <tr key={c.id} className="border-t border-silver-200">
                    <td className="px-4 py-3 text-navy-900 font-medium">{c.name}</td>
                    <td className="px-4 py-3">
                      <code className="bg-silver-100 px-1.5 py-0.5 rounded text-xs">
                        {c.slug}
                      </code>
                    </td>
                    <td className="px-4 py-3 text-center">
                      {itemsByCat(c.id).length}
                    </td>
                    <td className="px-4 py-3 text-center text-navy-600">
                      {c.position}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        onClick={() => startNewItem(c.id)}
                        className="text-navy-600 hover:text-navy-900 p-1"
                        title="Add question"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => editCat(c)}
                        className="text-navy-700 hover:text-navy-900 p-1"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          if (
                            confirm(
                              `Delete "${c.name}"? Its ${itemsByCat(c.id).length} questions will also be deleted.`,
                            )
                          )
                            removeCat.mutate(c.id);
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
      </section>

      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-navy-900 flex items-center gap-2">
            <MessageCircleQuestion className="w-4 h-4 text-cyan-accent" />
            Questions
          </h2>
          <button
            onClick={() => startNewItem()}
            disabled={categories.length === 0}
            className="btn-primary text-sm py-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> New question
          </button>
        </div>
        {loadingItems ? (
          <p className="text-navy-500 text-sm">Loading...</p>
        ) : (
          <div className="space-y-6">
            {categories.map((cat) => {
              const list = itemsByCat(cat.id);
              if (list.length === 0) return null;
              return (
                <div key={cat.id} className="card overflow-x-auto">
                  <div className="px-4 py-2.5 bg-navy-50 border-b border-silver-200 flex items-center justify-between">
                    <span className="text-sm font-semibold text-navy-900">
                      {cat.name}
                    </span>
                    <span className="text-xs text-silver-500">
                      {list.length} question{list.length !== 1 && "s"}
                    </span>
                  </div>
                  <table className="w-full text-sm">
                    <tbody>
                      {list.map((it) => (
                        <tr key={it.id} className="border-t border-silver-200">
                          <td className="px-4 py-3">
                            <p className="text-navy-900 font-medium">
                              {it.question}
                            </p>
                            <p className="text-xs text-silver-500 mt-0.5 line-clamp-1">
                              {it.answer.replace(/<[^>]+>/g, "").slice(0, 120)}
                            </p>
                          </td>
                          <td className="px-4 py-3 w-24 text-center">
                            {it.is_published ? (
                              <span className="chip bg-green-100 text-green-700">
                                published
                              </span>
                            ) : (
                              <span className="chip bg-silver-200 text-silver-600">
                                draft
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 w-16 text-center text-silver-500">
                            #{it.position}
                          </td>
                          <td className="px-4 py-3 w-24 text-right whitespace-nowrap">
                            <button
                              onClick={() => editItem(it)}
                              className="text-navy-700 hover:text-navy-900 p-1"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => {
                                if (confirm(`Delete this question?`))
                                  removeItem.mutate(it.id);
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
              );
            })}
            {items.length === 0 && categories.length > 0 && (
              <p className="text-silver-500 text-center py-8">
                No questions yet. Add one above.
              </p>
            )}
          </div>
        )}
      </section>

      {catOpen && (
        <Modal
          title={catForm.id ? "Edit category" : "New FAQ category"}
          onClose={() => setCatOpen(false)}
          onSubmit={() => saveCat.mutate()}
          submitting={saveCat.isPending}
        >
          <div>
            <label className="label">Name</label>
            <input
              className="input"
              required
              value={catForm.name}
              onChange={(e) => {
                const name = e.target.value;
                setCatForm((f) => ({
                  ...f,
                  name,
                  slug: f.id ? f.slug : slugify(name),
                }));
              }}
            />
          </div>
          <div>
            <label className="label">Slug</label>
            <input
              className="input font-mono text-xs"
              required
              value={catForm.slug}
              onChange={(e) => setCatForm({ ...catForm, slug: e.target.value })}
            />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea
              className="input min-h-[60px]"
              value={catForm.description}
              onChange={(e) =>
                setCatForm({ ...catForm, description: e.target.value })
              }
              placeholder="Short helper text shown under category heading"
            />
          </div>
          <div>
            <label className="label">Sort position</label>
            <input
              type="number"
              className="input"
              value={catForm.position}
              onChange={(e) =>
                setCatForm({
                  ...catForm,
                  position: parseInt(e.target.value) || 0,
                })
              }
            />
          </div>
          <TranslationsPanel
            value={catForm.translations}
            onChange={(translations) => setCatForm((f) => ({ ...f, translations }))}
            fields={[
              { key: "name", label: "Name", kind: "input" },
              { key: "description", label: "Description", kind: "textarea" },
            ]}
          />
        </Modal>
      )}

      {itemOpen && (
        <Modal
          title={itemForm.id ? "Edit question" : "New question"}
          onClose={() => setItemOpen(false)}
          onSubmit={() => saveItem.mutate()}
          submitting={saveItem.isPending}
          wide
        >
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="label">Category</label>
              <select
                className="input"
                value={itemForm.category_id}
                onChange={(e) =>
                  setItemForm({
                    ...itemForm,
                    category_id: parseInt(e.target.value),
                  })
                }
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-span-2">
              <label className="label">Question</label>
              <input
                className="input"
                required
                value={itemForm.question}
                onChange={(e) =>
                  setItemForm({ ...itemForm, question: e.target.value })
                }
                placeholder="e.g. How long does shipping take?"
              />
            </div>
            <div className="col-span-2">
              <label className="label">Answer</label>
              <RichTextEditor
                value={itemForm.answer}
                onChange={(answer) =>
                  setItemForm((f) => ({ ...f, answer }))
                }
                placeholder="Type the answer. Use the toolbar for formatting."
                minHeight="200px"
              />
            </div>
            <div>
              <label className="label">Sort position</label>
              <input
                type="number"
                className="input"
                value={itemForm.position}
                onChange={(e) =>
                  setItemForm({
                    ...itemForm,
                    position: parseInt(e.target.value) || 0,
                  })
                }
              />
            </div>
            <label className="flex items-start gap-3 p-3 bg-silver-50 border border-silver-200 rounded-lg cursor-pointer">
              <input
                type="checkbox"
                checked={itemForm.is_published}
                onChange={(e) =>
                  setItemForm({ ...itemForm, is_published: e.target.checked })
                }
                className="mt-0.5 w-4 h-4 accent-navy-700 cursor-pointer"
              />
              <span className="flex-1">
                <span className="flex items-center gap-1.5 font-medium text-navy-900">
                  {itemForm.is_published ? (
                    <Eye className="w-4 h-4 text-green-600" />
                  ) : (
                    <EyeOff className="w-4 h-4 text-silver-500" />
                  )}{" "}
                  Published
                </span>
                <span className="text-xs text-navy-500 mt-0.5 block">
                  Drafts are hidden from the public FAQ.
                </span>
              </span>
            </label>
            <div className="col-span-2">
              <TranslationsPanel
                value={itemForm.translations}
                onChange={(translations) => setItemForm((f) => ({ ...f, translations }))}
                fields={[
                  { key: "question", label: "Question", kind: "input" },
                  { key: "answer", label: "Answer", kind: "rich" },
                ]}
              />
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

function Modal({
  title,
  children,
  onClose,
  onSubmit,
  submitting,
  wide,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  onSubmit: () => void;
  submitting?: boolean;
  wide?: boolean;
}) {
  return (
    <div className="fixed inset-0 bg-navy-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div
        className={`bg-white rounded-xl shadow-card-hover w-full ${
          wide ? "max-w-2xl" : "max-w-md"
        } max-h-[95vh] overflow-auto`}
      >
        <div className="flex items-center justify-between p-5 border-b border-silver-200">
          <h2 className="font-display text-xl font-bold text-navy-900">
            {title}
          </h2>
          <button onClick={onClose} className="text-navy-500 hover:text-navy-900">
            <X className="w-5 h-5" />
          </button>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit();
          }}
          className="p-5 space-y-4"
        >
          {children}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
