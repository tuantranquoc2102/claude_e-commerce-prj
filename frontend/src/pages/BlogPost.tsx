import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Calendar, ArrowLeft } from "lucide-react";
import { blogApi } from "@/api/blog";
import { resolveImage } from "@/api/client";

const fmtDate = (iso: string | null | undefined) => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
};

export default function BlogPostPage() {
  const { slug = "" } = useParams<{ slug: string }>();
  const { data, isLoading, isError } = useQuery({
    queryKey: ["blog-post", slug],
    queryFn: () => blogApi.get(slug),
    enabled: !!slug,
  });

  if (isLoading) {
    return (
      <p className="max-w-3xl mx-auto px-4 py-16 text-silver-500">
        Loading...
      </p>
    );
  }
  if (isError || !data) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <p className="text-navy-500 mb-4">Post not found.</p>
        <Link to="/blog" className="btn-secondary">
          <ArrowLeft className="w-4 h-4" /> Back to blog
        </Link>
      </div>
    );
  }

  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Link
        to="/blog"
        className="inline-flex items-center gap-1 text-sm text-navy-600 hover:text-navy-900 mb-6"
      >
        <ArrowLeft className="w-4 h-4" /> Back to blog
      </Link>

      <header className="mb-6">
        <span className="inline-flex items-center gap-1 text-xs text-silver-500">
          <Calendar className="w-3 h-3" />
          {fmtDate(data.published_at || data.created_at)}
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-navy-900 mt-2">
          {data.title}
        </h1>
        {data.excerpt && (
          <p className="text-navy-600 mt-3 text-lg">{data.excerpt}</p>
        )}
      </header>

      {data.thumbnail_url && (
        <img
          src={resolveImage(data.thumbnail_url)}
          alt={data.title}
          className="w-full rounded-xl mb-8 aspect-[16/9] object-cover"
        />
      )}

      <div
        className="prose-content text-navy-800"
        dangerouslySetInnerHTML={{ __html: data.content || "" }}
      />
    </article>
  );
}
