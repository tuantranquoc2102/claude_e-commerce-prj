import FAQWidget from "./widgets/FAQWidget";

type Token =
  | { kind: "html"; html: string }
  | { kind: "widget"; name: string; arg?: string };

const WIDGET_RE = /\[([a-z][a-z0-9-]*)(?::([a-z0-9-]+))?\]/gi;

const REGISTRY: Record<string, (arg?: string) => JSX.Element> = {
  faq: (arg) => (
    <div className="my-8">
      <FAQWidget categorySlug={arg} showSearch={!arg} />
    </div>
  ),
};

function preprocess(content: string): string {
  return content.replace(
    /<p>\s*(\[[a-z][a-z0-9-]*(?::[a-z0-9-]+)?\])\s*<\/p>/gi,
    "$1",
  );
}

function parse(content: string): Token[] {
  if (!content) return [];
  const cleaned = preprocess(content);
  const out: Token[] = [];
  let lastIndex = 0;
  for (const match of cleaned.matchAll(WIDGET_RE)) {
    const name = match[1].toLowerCase();
    if (!(name in REGISTRY)) continue;
    const start = match.index ?? 0;
    if (start > lastIndex) {
      out.push({ kind: "html", html: cleaned.slice(lastIndex, start) });
    }
    out.push({ kind: "widget", name, arg: match[2]?.toLowerCase() });
    lastIndex = start + match[0].length;
  }
  if (lastIndex < cleaned.length) {
    out.push({ kind: "html", html: cleaned.slice(lastIndex) });
  }
  return out;
}

export default function PageContent({ html }: { html: string }) {
  const tokens = parse(html);
  if (tokens.length === 0) {
    return null;
  }
  return (
    <div className="prose-content text-navy-800 leading-relaxed max-w-4xl">
      {tokens.map((t, i) => {
        if (t.kind === "html") {
          if (!t.html.trim()) return null;
          return (
            <div
              key={i}
              dangerouslySetInnerHTML={{ __html: t.html }}
            />
          );
        }
        const render = REGISTRY[t.name];
        return <div key={i}>{render(t.arg)}</div>;
      })}
    </div>
  );
}

export const AVAILABLE_WIDGETS: { token: string; description: string }[] = [
  {
    token: "[faq]",
    description: "Embed all FAQ categories with their questions (with search)",
  },
  {
    token: "[faq:slug]",
    description:
      "Embed only one FAQ category by slug (e.g. [faq:shipping] or [faq:orders])",
  },
];
