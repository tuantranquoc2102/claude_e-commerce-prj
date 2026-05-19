import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  Pencil,
  Trash2,
  X,
  Eye,
  EyeOff,
  CornerDownRight,
  Menu as MenuIcon,
  ExternalLink,
  Puzzle,
} from "lucide-react";
import toast from "react-hot-toast";
import { adminPagesApi } from "@/api/pages";
import { adminFaqApi } from "@/api/faq";
import { AVAILABLE_WIDGETS } from "@/components/PageContent";
import RichTextEditor from "@/components/RichTextEditor";
import TranslationsPanel from "@/components/admin/TranslationsPanel";
import SectionsBuilder from "@/components/admin/SectionsBuilder";
import type { AdminPage, HomeSection, TranslationsMap } from "@/types";

const MAX_DEPTH = 4;

type EditorTab = "sections" | "content";

interface Form {
  id?: number;
  title: string;
  subtitle: string;
  show_header: boolean;
  slug: string;
  content: string;
  sections: HomeSection[];
  parent_id: number | null;
  show_in_menu: boolean;
  position: number;
  is_published: boolean;
  translations: TranslationsMap;
}

const empty: Form = {
  title: "",
  subtitle: "",
  show_header: true,
  slug: "",
  content: "",
  sections: [],
  parent_id: null,
  show_in_menu: true,
  position: 0,
  is_published: true,
  translations: {},
};

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

interface TreeNode extends AdminPage {
  childrenNodes: TreeNode[];
}

function buildTree(pages: AdminPage[]): TreeNode[] {
  const byId = new Map<number, TreeNode>();
  pages.forEach((p) => byId.set(p.id, { ...p, childrenNodes: [] }));
  const roots: TreeNode[] = [];
  byId.forEach((node) => {
    if (node.parent_id && byId.has(node.parent_id)) {
      byId.get(node.parent_id)!.childrenNodes.push(node);
    } else {
      roots.push(node);
    }
  });
  return roots;
}

export default function AdminPages() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Form>(empty);
  const [editorTab, setEditorTab] = useState<EditorTab>("sections");

  const { data: pages = [], isLoading } = useQuery({
    queryKey: ["admin-pages"],
    queryFn: adminPagesApi.list,
  });
  const { data: faqCats = [] } = useQuery({
    queryKey: ["admin-faq-cats"],
    queryFn: adminFaqApi.listCategories,
  });

  const insertAtCursor = (text: string) => {
    setForm((f) => {
      const trimmed = f.content.trim();
      const sep = trimmed && !trimmed.endsWith("</p>") ? "\n" : "";
      return { ...f, content: f.content + sep + `<p>${text}</p>` };
    });
  };

  const tree = useMemo(() => buildTree(pages), [pages]);

  const saveM = useMutation({
    mutationFn: () => {
      const payload = { ...form };
      return form.id
        ? adminPagesApi.update(form.id, payload)
        : adminPagesApi.create(payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-pages"] });
      qc.invalidateQueries({ queryKey: ["pages-menu"] });
      qc.invalidateQueries({ queryKey: ["page"] });
      setOpen(false);
      toast.success("Saved");
    },
    onError: (e: any) =>
      toast.error(e?.response?.data?.detail || "Failed to save"),
  });

  const deleteM = useMutation({
    mutationFn: (id: number) => adminPagesApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-pages"] });
      qc.invalidateQueries({ queryKey: ["pages-menu"] });
      toast.success("Deleted");
    },
    onError: (e: any) =>
      toast.error(e?.response?.data?.detail || "Failed to delete"),
  });

  const startNew = (parentId?: number) => {
    setForm({ ...empty, parent_id: parentId ?? null });
    setEditorTab("sections");
    setOpen(true);
  };

  const startEdit = (p: AdminPage) => {
    setForm({
      id: p.id,
      title: p.title,
      subtitle: p.subtitle || "",
      show_header: p.show_header !== false,
      slug: p.slug,
      content: p.content,
      sections: p.sections || [],
      parent_id: p.parent_id,
      show_in_menu: p.show_in_menu,
      position: p.position,
      is_published: p.is_published,
      translations: p.translations || {},
    });
    setEditorTab((p.sections && p.sections.length > 0) || !p.content ? "sections" : "content");
    setOpen(true);
  };

  const parentOptions = useMemo(() => {
    const out: { id: number; title: string; depth: number; disabled: boolean }[] = [];
    const isDescendantOf = (id: number, ancestorId: number): boolean => {
      const child = pages.find((p) => p.id === id);
      if (!child) return false;
      if (child.parent_id === ancestorId) return true;
      if (!child.parent_id) return false;
      return isDescendantOf(child.parent_id, ancestorId);
    };
    const walk = (nodes: TreeNode[], depth: number) => {
      nodes.forEach((n) => {
        const wouldExceed = depth + 1 >= MAX_DEPTH;
        const isSelf = form.id === n.id;
        const isOwnDesc =
          form.id !== undefined && isDescendantOf(n.id, form.id);
        out.push({
          id: n.id,
          title: n.title,
          depth,
          disabled: wouldExceed || isSelf || isOwnDesc,
        });
        walk(n.childrenNodes, depth + 1);
      });
    };
    walk(tree, 0);
    return out;
  }, [tree, pages, form.id]);

  return (
    <div>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <h1 className="font-display text-3xl font-bold text-navy-900">Pages</h1>
        <button onClick={() => startNew()} className="btn-primary">
          <Plus className="w-4 h-4" /> New page
        </button>
      </div>

      <p className="text-xs text-silver-500 mb-3">
        Up to {MAX_DEPTH} nesting levels. Indented rows are child pages. Toggle
        <MenuIcon className="w-3 h-3 inline mx-1" /> to show / hide from the
        navbar.
      </p>

      {isLoading ? (
        <p className="text-navy-500">Loading...</p>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-navy-50 text-navy-700">
              <tr>
                <th className="text-left px-4 py-3 font-semibold">Title / Slug</th>
                <th className="text-center px-4 py-3 font-semibold">Depth</th>
                <th className="text-center px-4 py-3 font-semibold">Menu</th>
                <th className="text-center px-4 py-3 font-semibold">Published</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {tree.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-silver-500">
                    No pages yet.
                  </td>
                </tr>
              )}
              {tree.map((root) => (
                <TreeRow
                  key={root.id}
                  node={root}
                  depth={0}
                  onEdit={startEdit}
                  onAddChild={(id) => startNew(id)}
                  onDelete={(p) => {
                    if (
                      confirm(
                        `Delete "${p.title}"? Child pages will be detached but kept.`,
                      )
                    )
                      deleteM.mutate(p.id);
                  }}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {open && (
        <div className="fixed inset-0 bg-navy-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-card-hover w-full max-w-4xl max-h-[95vh] overflow-auto">
            <div className="flex items-center justify-between p-5 border-b border-silver-200">
              <h2 className="font-display text-xl font-bold text-navy-900">
                {form.id ? "Edit page" : "New page"}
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
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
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
                <div className="col-span-2">
                  <label className="label">Subtitle (optional)</label>
                  <input
                    className="input"
                    placeholder="A short one-liner shown under the title."
                    value={form.subtitle}
                    onChange={(e) =>
                      setForm({ ...form, subtitle: e.target.value })
                    }
                  />
                  <p className="text-xs text-silver-500 mt-1">
                    Displayed at the top of the page below the title.
                  </p>
                </div>
                <div className="col-span-2">
                  <label className="label">Slug</label>
                  <input
                    className="input font-mono text-sm"
                    required
                    value={form.slug}
                    onChange={(e) =>
                      setForm({ ...form, slug: e.target.value })
                    }
                  />
                  <p className="text-xs text-silver-500 mt-1">
                    Public URL: <code>/p/{form.slug || "..."}</code>
                  </p>
                </div>
                <div>
                  <label className="label">Parent page</label>
                  <select
                    className="input"
                    value={form.parent_id ?? ""}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        parent_id: e.target.value
                          ? Number(e.target.value)
                          : null,
                      })
                    }
                  >
                    <option value="">— Top level —</option>
                    {parentOptions.map((o) => (
                      <option
                        key={o.id}
                        value={o.id}
                        disabled={o.disabled}
                      >
                        {"— ".repeat(o.depth)}
                        {o.title}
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

                <label className="col-span-2 flex items-start gap-3 p-3 bg-cyan-accent/5 border border-cyan-accent/30 rounded-lg cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.show_in_menu}
                    onChange={(e) =>
                      setForm({ ...form, show_in_menu: e.target.checked })
                    }
                    className="mt-0.5 w-4 h-4 accent-cyan-accent cursor-pointer"
                  />
                  <span className="flex-1">
                    <span className="flex items-center gap-1.5 font-medium text-navy-900">
                      <MenuIcon className="w-4 h-4 text-cyan-accent" /> Show in
                      navigation menu
                    </span>
                    <span className="text-xs text-navy-500 mt-0.5 block">
                      When unchecked, the page is reachable by URL but won't
                      appear in the navbar.
                    </span>
                  </span>
                </label>

                <label className="col-span-2 flex items-start gap-3 p-3 bg-silver-50 border border-silver-200 rounded-lg cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.show_header}
                    onChange={(e) =>
                      setForm({ ...form, show_header: e.target.checked })
                    }
                    className="mt-0.5 w-4 h-4 accent-navy-700 cursor-pointer"
                  />
                  <span className="flex-1">
                    <span className="font-medium text-navy-900">
                      Show page header (title + subtitle)
                    </span>
                    <span className="text-xs text-navy-500 mt-0.5 block">
                      Uncheck if your first section already has a hero/banner —
                      this avoids a duplicate title at the top.
                    </span>
                  </span>
                </label>

                <label className="col-span-2 flex items-start gap-3 p-3 bg-silver-50 border border-silver-200 rounded-lg cursor-pointer">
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
                      )}{" "}
                      Published
                    </span>
                    <span className="text-xs text-navy-500 mt-0.5 block">
                      Drafts are hidden from the public site and the menu.
                    </span>
                  </span>
                </label>

                <div className="col-span-2">
                  <div className="flex items-center gap-1 border-b border-silver-200 mb-4">
                    <TabButton
                      active={editorTab === "sections"}
                      onClick={() => setEditorTab("sections")}
                      count={form.sections.length}
                    >
                      Sections
                    </TabButton>
                    <TabButton
                      active={editorTab === "content"}
                      onClick={() => setEditorTab("content")}
                    >
                      Rich content
                    </TabButton>
                    <span className="ml-auto text-[11px] text-silver-500 pr-1 pb-2">
                      Sections take priority. Rich content shows only when no sections are defined.
                    </span>
                  </div>

                  {editorTab === "sections" ? (
                    <div>
                      <p className="text-xs text-silver-500 mb-3">
                        Build a dynamic page by adding sections — including the <strong>Product catalog</strong> section to pin a shop page to a category.
                      </p>
                      <SectionsBuilder
                        value={form.sections}
                        onChange={(sections) => setForm((f) => ({ ...f, sections }))}
                      />
                    </div>
                  ) : (
                    <div>
                      <label className="label flex items-center justify-between">
                        <span>Content</span>
                        <span className="text-xs text-silver-500 font-normal">
                          Tip: type <code className="text-navy-700">[redirect:/path]</code> on a line to auto-redirect
                        </span>
                      </label>
                      <RichTextEditor
                        value={form.content}
                        onChange={(content) => setForm((f) => ({ ...f, content }))}
                        placeholder="Type content here. Use the toolbar for formatting."
                        minHeight="280px"
                      />

                      <div className="mt-3 rounded-lg border border-cyan-accent/40 bg-cyan-accent/5 p-3">
                        <p className="text-xs font-semibold text-navy-900 flex items-center gap-1.5 mb-2">
                          <Puzzle className="w-3.5 h-3.5 text-cyan-accent" />
                          Widgets — click to insert at end of content
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {AVAILABLE_WIDGETS.map((w) => (
                            <button
                              key={w.token}
                              type="button"
                              onClick={() => insertAtCursor(w.token)}
                              title={w.description}
                              className="px-2.5 py-1 rounded-md bg-white border border-cyan-accent/40 text-ocean-deep text-xs font-mono hover:bg-cyan-accent/10 transition"
                            >
                              {w.token}
                            </button>
                          ))}
                          {faqCats.map((c) => (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => insertAtCursor(`[faq:${c.slug}]`)}
                              title={`Embed only the "${c.name}" FAQ category`}
                              className="px-2.5 py-1 rounded-md bg-white border border-silver-300 text-navy-700 text-xs font-mono hover:border-cyan-accent/50 transition"
                            >
                              [faq:{c.slug}]
                            </button>
                          ))}
                        </div>
                        <p className="text-[11px] text-silver-500 mt-2 leading-relaxed">
                          Tokens render as widgets in the public page. <code className="text-navy-700">[faq]</code> embeds the full FAQ accordion (with search). <code className="text-navy-700">[faq:slug]</code> embeds a single category. Use the <strong>HTML</strong> toolbar button if you need to fine-tune raw markup.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
                <div className="col-span-2">
                  <TranslationsPanel
                    value={form.translations}
                    onChange={(translations) => setForm((f) => ({ ...f, translations }))}
                    fields={[
                      { key: "title", label: "Title", kind: "input" },
                      { key: "subtitle", label: "Subtitle", kind: "input" },
                      { key: "content", label: "Content", kind: "rich" },
                    ]}
                  />
                </div>
              </div>
              <div className="flex justify-between gap-2 pt-2">
                {form.id && form.slug && (
                  <a
                    href={`/p/${form.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm text-navy-600 hover:text-navy-900 inline-flex items-center gap-1"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Preview
                  </a>
                )}
                <div className="flex gap-2 ml-auto">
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
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
  count,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  count?: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition ${
        active
          ? "border-navy-900 text-navy-900"
          : "border-transparent text-silver-500 hover:text-navy-700"
      }`}
    >
      {children}
      {typeof count === "number" && count > 0 && (
        <span className="ml-1.5 text-[11px] bg-navy-50 text-navy-700 rounded px-1.5 py-0.5">
          {count}
        </span>
      )}
    </button>
  );
}

function TreeRow({
  node,
  depth,
  onEdit,
  onAddChild,
  onDelete,
}: {
  node: TreeNode;
  depth: number;
  onEdit: (p: AdminPage) => void;
  onAddChild: (parentId: number) => void;
  onDelete: (p: AdminPage) => void;
}) {
  const canAddChild = depth + 1 < MAX_DEPTH;
  return (
    <>
      <tr className="border-t border-silver-200 hover:bg-silver-50/40">
        <td className="px-4 py-3">
          <div
            className="flex items-center gap-2"
            style={{ paddingLeft: `${depth * 24}px` }}
          >
            {depth > 0 && (
              <CornerDownRight className="w-3.5 h-3.5 text-silver-400 flex-shrink-0" />
            )}
            <div className="min-w-0">
              <div className="font-medium text-navy-900 truncate">
                {node.title}
              </div>
              <code className="text-[11px] text-silver-500">
                /p/{node.slug}
              </code>
            </div>
          </div>
        </td>
        <td className="px-4 py-3 text-center">
          <span className="chip bg-navy-50 text-navy-700">{node.depth}</span>
        </td>
        <td className="px-4 py-3 text-center">
          {node.show_in_menu ? (
            <span className="chip bg-cyan-accent/15 text-ocean-deep">in menu</span>
          ) : (
            <span className="text-silver-400 text-xs">hidden</span>
          )}
        </td>
        <td className="px-4 py-3 text-center">
          {node.is_published ? (
            <span className="chip bg-green-100 text-green-700">published</span>
          ) : (
            <span className="chip bg-silver-200 text-silver-600">draft</span>
          )}
        </td>
        <td className="px-4 py-3 text-right whitespace-nowrap">
          {canAddChild && (
            <button
              onClick={() => onAddChild(node.id)}
              className="text-navy-600 hover:text-navy-900 p-1"
              title="Add child page"
            >
              <Plus className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={() => onEdit(node)}
            className="text-navy-700 hover:text-navy-900 p-1"
            title="Edit"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            onClick={() => onDelete(node)}
            className="text-silver-500 hover:text-red-500 p-1"
            title="Delete"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </td>
      </tr>
      {node.childrenNodes.map((c) => (
        <TreeRow
          key={c.id}
          node={c}
          depth={depth + 1}
          onEdit={onEdit}
          onAddChild={onAddChild}
          onDelete={onDelete}
        />
      ))}
    </>
  );
}
