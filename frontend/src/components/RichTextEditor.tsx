import { useEffect, useState } from "react";
import { useEditor, EditorContent, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import Underline from "@tiptap/extension-underline";
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Strikethrough,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  Code,
  Link as LinkIcon,
  Unlink,
  Image as ImageIcon,
  Undo,
  Redo,
  Code2,
} from "lucide-react";

interface Props {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: string;
}

export default function RichTextEditor({
  value,
  onChange,
  placeholder,
  minHeight = "240px",
}: Props) {
  const [showHtml, setShowHtml] = useState(false);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
      }),
      Underline,
      Link.configure({
        openOnClick: false,
        autolink: true,
        HTMLAttributes: { rel: "noopener noreferrer", target: "_blank" },
      }),
      Image,
      Placeholder.configure({
        placeholder: placeholder || "Start writing...",
      }),
    ],
    content: value || "",
    onUpdate: ({ editor }) => {
      const html = editor.getHTML();
      onChange(html === "<p></p>" ? "" : html);
    },
    editorProps: {
      attributes: {
        class: "prose-content focus:outline-none px-4 py-3 text-navy-800",
        style: `min-height: ${minHeight}`,
      },
    },
  });

  useEffect(() => {
    if (!editor) return;
    if (value === editor.getHTML()) return;
    if (showHtml) return;
    editor.commands.setContent(value || "", false);
  }, [value, editor, showHtml]);

  if (!editor) return null;

  return (
    <div className="rounded-lg border border-silver-300 bg-white overflow-hidden focus-within:border-navy-700 focus-within:ring-2 focus-within:ring-navy-100 transition">
      <Toolbar
        editor={editor}
        showHtml={showHtml}
        onToggleHtml={() => setShowHtml((v) => !v)}
      />
      {showHtml ? (
        <textarea
          className="w-full px-4 py-3 font-mono text-xs text-navy-800 focus:outline-none"
          style={{ minHeight }}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
        />
      ) : (
        <EditorContent editor={editor} />
      )}
    </div>
  );
}

function Toolbar({
  editor,
  showHtml,
  onToggleHtml,
}: {
  editor: Editor;
  showHtml: boolean;
  onToggleHtml: () => void;
}) {
  const setLink = () => {
    const prev = editor.getAttributes("link").href;
    const url = window.prompt("Enter URL (leave empty to remove)", prev || "");
    if (url === null) return;
    if (url === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
  };

  const insertImage = () => {
    const url = window.prompt("Image URL");
    if (!url) return;
    editor.chain().focus().setImage({ src: url }).run();
  };

  const groups = [
    [
      {
        icon: Bold,
        title: "Bold",
        active: editor.isActive("bold"),
        onClick: () => editor.chain().focus().toggleBold().run(),
      },
      {
        icon: Italic,
        title: "Italic",
        active: editor.isActive("italic"),
        onClick: () => editor.chain().focus().toggleItalic().run(),
      },
      {
        icon: UnderlineIcon,
        title: "Underline",
        active: editor.isActive("underline"),
        onClick: () => editor.chain().focus().toggleUnderline().run(),
      },
      {
        icon: Strikethrough,
        title: "Strikethrough",
        active: editor.isActive("strike"),
        onClick: () => editor.chain().focus().toggleStrike().run(),
      },
    ],
    [
      {
        icon: Heading2,
        title: "Heading 2",
        active: editor.isActive("heading", { level: 2 }),
        onClick: () =>
          editor.chain().focus().toggleHeading({ level: 2 }).run(),
      },
      {
        icon: Heading3,
        title: "Heading 3",
        active: editor.isActive("heading", { level: 3 }),
        onClick: () =>
          editor.chain().focus().toggleHeading({ level: 3 }).run(),
      },
    ],
    [
      {
        icon: List,
        title: "Bullet list",
        active: editor.isActive("bulletList"),
        onClick: () => editor.chain().focus().toggleBulletList().run(),
      },
      {
        icon: ListOrdered,
        title: "Ordered list",
        active: editor.isActive("orderedList"),
        onClick: () => editor.chain().focus().toggleOrderedList().run(),
      },
      {
        icon: Quote,
        title: "Blockquote",
        active: editor.isActive("blockquote"),
        onClick: () => editor.chain().focus().toggleBlockquote().run(),
      },
      {
        icon: Code,
        title: "Inline code",
        active: editor.isActive("code"),
        onClick: () => editor.chain().focus().toggleCode().run(),
      },
    ],
    [
      {
        icon: LinkIcon,
        title: "Add / edit link",
        active: editor.isActive("link"),
        onClick: setLink,
      },
      {
        icon: Unlink,
        title: "Remove link",
        active: false,
        onClick: () => editor.chain().focus().unsetLink().run(),
      },
      { icon: ImageIcon, title: "Insert image", active: false, onClick: insertImage },
    ],
    [
      {
        icon: Undo,
        title: "Undo",
        active: false,
        onClick: () => editor.chain().focus().undo().run(),
      },
      {
        icon: Redo,
        title: "Redo",
        active: false,
        onClick: () => editor.chain().focus().redo().run(),
      },
    ],
  ];

  return (
    <div className="flex flex-wrap items-center gap-0.5 border-b border-silver-200 bg-silver-50 px-2 py-1.5">
      {groups.map((group, gi) => (
        <div key={gi} className="flex items-center gap-0.5 pr-1.5 mr-1.5 border-r border-silver-200 last:border-0 last:mr-0 last:pr-0">
          {group.map((b, bi) => {
            const Icon = b.icon;
            return (
              <button
                key={bi}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={b.onClick}
                title={b.title}
                disabled={showHtml}
                className={`w-8 h-8 rounded flex items-center justify-center transition disabled:opacity-40 ${
                  b.active
                    ? "bg-navy-900 text-white"
                    : "text-navy-700 hover:bg-navy-100"
                }`}
              >
                <Icon className="w-4 h-4" />
              </button>
            );
          })}
        </div>
      ))}
      <div className="ml-auto">
        <button
          type="button"
          onClick={onToggleHtml}
          title="Toggle HTML source"
          className={`px-2 h-8 rounded flex items-center gap-1 text-xs font-medium transition ${
            showHtml
              ? "bg-navy-900 text-white"
              : "text-navy-700 hover:bg-navy-100"
          }`}
        >
          <Code2 className="w-3.5 h-3.5" /> HTML
        </button>
      </div>
    </div>
  );
}
