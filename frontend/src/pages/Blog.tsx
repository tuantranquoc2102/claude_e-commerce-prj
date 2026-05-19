import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Calendar, ImageOff, ArrowRight } from "lucide-react";
import { blogApi } from "@/api/blog";
import { resolveImage } from "@/api/client";
import type { BlogLayout, BlogPostListItem } from "@/types";

const fmtDate = (iso: string | null | undefined) => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

export default function Blog() {
  const { data: config } = useQuery({
    queryKey: ["blog-config"],
    queryFn: blogApi.config,
    staleTime: 5 * 60 * 1000,
  });
  const { data: posts = [], isLoading } = useQuery({
    queryKey: ["blog-posts"],
    queryFn: () => blogApi.list({ limit: 60 }),
  });

  const layout: BlogLayout = config?.layout ?? "card";
  const limited = config?.page_size
    ? posts.slice(0, config.page_size)
    : posts;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="text-center mb-10">
        <h1 className="font-display text-3xl sm:text-5xl font-bold text-navy-900">
          {config?.title || "Blog"}
        </h1>
        {config?.subtitle && (
          <p className="text-navy-500 mt-2 max-w-xl mx-auto">
            {config.subtitle}
          </p>
        )}
      </div>

      {isLoading ? (
        <p className="text-center text-silver-500">Loading...</p>
      ) : limited.length === 0 ? (
        <p className="text-center text-silver-500 py-12">
          No posts published yet.
        </p>
      ) : (
        <PostsList posts={limited} layout={layout} />
      )}
    </div>
  );
}

function PostsList({
  posts,
  layout,
}: {
  posts: BlogPostListItem[];
  layout: BlogLayout;
}) {
  if (layout === "row") {
    return (
      <div className="flex flex-col gap-3 max-w-3xl mx-auto">
        {posts.map((p) => (
          <RowItem key={p.id} post={p} />
        ))}
      </div>
    );
  }
  if (layout === "block") {
    return (
      <div className="flex flex-col gap-8 max-w-4xl mx-auto">
        {posts.map((p) => (
          <BlockItem key={p.id} post={p} />
        ))}
      </div>
    );
  }
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
      {posts.map((p) => (
        <CardItem key={p.id} post={p} />
      ))}
    </div>
  );
}

function Thumb({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  if (!src) {
    return (
      <div
        className={`bg-silver-100 flex items-center justify-center ${className ?? ""}`}
      >
        <ImageOff className="w-6 h-6 text-silver-400" />
      </div>
    );
  }
  return (
    <img
      src={resolveImage(src)}
      alt={alt}
      loading="lazy"
      className={`object-cover ${className ?? ""}`}
    />
  );
}

function DateLine({ iso }: { iso: string | null | undefined }) {
  const txt = fmtDate(iso);
  if (!txt) return null;
  return (
    <span className="inline-flex items-center gap-1 text-xs text-silver-500">
      <Calendar className="w-3 h-3" />
      {txt}
    </span>
  );
}

function RowItem({ post }: { post: BlogPostListItem }) {
  return (
    <Link
      to={`/blog/${post.slug}`}
      className="card flex gap-4 p-3 hover:shadow-card-hover transition group"
    >
      <Thumb
        src={post.thumbnail_url}
        alt={post.title}
        className="w-32 h-24 rounded-lg flex-shrink-0"
      />
      <div className="flex-1 min-w-0 flex flex-col justify-between py-1">
        <div>
          <h3 className="font-display text-lg font-bold text-navy-900 line-clamp-1 group-hover:text-ocean-deep transition">
            {post.title}
          </h3>
          <p className="text-sm text-navy-600 line-clamp-2 mt-1">
            {post.excerpt}
          </p>
        </div>
        <DateLine iso={post.published_at || post.created_at} />
      </div>
    </Link>
  );
}

function BlockItem({ post }: { post: BlogPostListItem }) {
  return (
    <Link
      to={`/blog/${post.slug}`}
      className="card overflow-hidden hover:shadow-card-hover transition group"
    >
      <Thumb
        src={post.thumbnail_url}
        alt={post.title}
        className="w-full aspect-[21/9]"
      />
      <div className="p-6">
        <DateLine iso={post.published_at || post.created_at} />
        <h3 className="font-display text-2xl font-bold text-navy-900 mt-2 group-hover:text-ocean-deep transition">
          {post.title}
        </h3>
        <p className="text-navy-600 mt-2 line-clamp-3">{post.excerpt}</p>
        <span className="inline-flex items-center gap-1 text-sm text-ocean-deep mt-3 font-medium">
          Read more <ArrowRight className="w-3.5 h-3.5" />
        </span>
      </div>
    </Link>
  );
}

function CardItem({ post }: { post: BlogPostListItem }) {
  return (
    <Link
      to={`/blog/${post.slug}`}
      className="card overflow-hidden hover:shadow-card-hover transition group flex flex-col"
    >
      <Thumb
        src={post.thumbnail_url}
        alt={post.title}
        className="w-full aspect-[16/9]"
      />
      <div className="p-4 flex-1 flex flex-col">
        <DateLine iso={post.published_at || post.created_at} />
        <h3 className="font-display text-lg font-bold text-navy-900 mt-1.5 line-clamp-2 group-hover:text-ocean-deep transition">
          {post.title}
        </h3>
        <p className="text-sm text-navy-600 line-clamp-2 mt-1.5 flex-1">
          {post.excerpt}
        </p>
      </div>
    </Link>
  );
}
