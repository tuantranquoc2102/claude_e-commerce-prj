import { useEffect } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { pagesApi } from "@/api/pages";
import PageContent from "@/components/PageContent";
import { SECTION_REGISTRY } from "@/components/sections";

const REDIRECT_RE = /^\s*\[redirect:(\S+?)\]/;

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

export default function PageView() {
  const { slug } = useParams();
  const navigate = useNavigate();

  const { data: page, isLoading, isError } = useQuery({
    queryKey: ["page", slug],
    queryFn: () => pagesApi.get(slug!),
    enabled: !!slug,
  });

  const stripped = page?.content ? stripHtml(page.content) : "";
  const redirectMatch = stripped.match(REDIRECT_RE);
  const redirectTo = redirectMatch?.[1];

  useEffect(() => {
    if (!redirectTo) return;
    const t = setTimeout(() => navigate(redirectTo, { replace: true }), 1500);
    return () => clearTimeout(t);
  }, [redirectTo, navigate]);

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-navy-500">
        Loading...
      </div>
    );
  }

  if (isError || !page) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-bold text-navy-900">
          Page not found
        </h1>
        <p className="text-navy-500 mt-2">
          This page doesn't exist or hasn't been published.
        </p>
        <Link to="/" className="btn-primary mt-6 inline-flex">
          Back home
        </Link>
      </div>
    );
  }

  if (redirectTo) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-navy-900">
          {page.title} has moved
        </h1>
        <p className="text-navy-500 mt-2">
          Redirecting you to <code className="text-navy-700">{redirectTo}</code>...
        </p>
        <button
          onClick={() => navigate(redirectTo, { replace: true })}
          className="btn-primary mt-6 inline-flex"
        >
          Go now <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  const sections = page.sections ?? [];
  const enabledSections = sections.filter((s) => s.enabled);
  const showHeader = page.show_header !== false;

  if (enabledSections.length > 0) {
    return (
      <div className="animate-fade-in">
        {showHeader && <PageHeader title={page.title} subtitle={page.subtitle} />}
        {enabledSections.map((s) => {
          const Renderer = SECTION_REGISTRY[s.kind];
          return Renderer ? (
            <Renderer key={s.id} config={s.config} />
          ) : null;
        })}
      </div>
    );
  }

  const html = page.content || "";

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm text-navy-600 hover:text-navy-900 mb-6"
      >
        <ArrowLeft className="w-4 h-4" /> Home
      </Link>
      <article className="card p-8 sm:p-12 lg:p-16">
        <header className="border-b border-silver-200 pb-6 mb-8">
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-navy-900">
            {page.title}
          </h1>
          {page.subtitle && (
            <p className="text-navy-500 text-base sm:text-lg mt-3 leading-relaxed">
              {page.subtitle}
            </p>
          )}
          <div className="text-xs text-silver-500 mt-3">
            Last updated {new Date(page.updated_at).toLocaleDateString()}
          </div>
        </header>
        <PageContent html={html} />
      </article>
    </div>
  );
}

function PageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-6 text-center">
      <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-navy-900">
        {title}
      </h1>
      {subtitle && (
        <p className="text-navy-500 text-base sm:text-lg mt-3 max-w-2xl mx-auto leading-relaxed">
          {subtitle}
        </p>
      )}
    </section>
  );
}
