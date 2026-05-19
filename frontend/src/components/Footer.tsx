import { useQuery } from "@tanstack/react-query";
import {
  Waves,
  Facebook,
  Twitter,
  Instagram,
  Linkedin,
  Youtube,
  Github,
  Mail,
  Phone,
  MapPin,
  MessageCircle,
} from "lucide-react";
import { Link } from "react-router-dom";
import type { FooterColumn, FooterConfig, SocialPlatform } from "@/types";
import { settingsApi } from "@/api/settings";

const SOCIAL_ICON: Record<SocialPlatform, React.ComponentType<{ className?: string }>> = {
  facebook: Facebook,
  twitter: Twitter,
  instagram: Instagram,
  linkedin: Linkedin,
  youtube: Youtube,
  tiktok: MessageCircle,
  github: Github,
  email: Mail,
  phone: Phone,
  messenger: MessageCircle,
  zalo: MessageCircle,
  whatsapp: MessageCircle,
};

const COLS_CLASS: Record<2 | 3 | 4, string> = {
  2: "md:grid-cols-2",
  3: "md:grid-cols-3",
  4: "md:grid-cols-4",
};

export default function Footer() {
  const { data: cfg } = useQuery<FooterConfig>({
    queryKey: ["footer"],
    queryFn: settingsApi.getFooter,
    staleTime: 5 * 60 * 1000,
  });

  const columnsCount = cfg?.columns_count ?? 4;
  const columns = (cfg?.columns ?? []).slice(0, columnsCount);
  const bottomText = cfg?.bottom_text ?? "© Ocean Store";

  return (
    <footer className="bg-navy-900 text-silver-200 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex items-center gap-2 mb-8">
          <Waves className="w-5 h-5 text-cyan-accent" />
          <span className="font-display text-lg font-bold text-white">
            Ocean Store
          </span>
        </div>

        <div className={`grid gap-8 ${COLS_CLASS[columnsCount as 2 | 3 | 4]}`}>
          {columns.map((col, i) => (
            <FooterColumnView key={i} col={col} />
          ))}
        </div>

        <div className="border-t border-navy-700 mt-10 pt-6 text-xs text-silver-400 flex flex-col sm:flex-row sm:justify-between gap-2">
          <p className="whitespace-pre-line">{bottomText}</p>
          <p>Built with FastAPI, React, and PayPal.</p>
        </div>
      </div>
    </footer>
  );
}

function isInternal(url: string) {
  return url.startsWith("/") && !url.startsWith("//");
}

function FooterColumnView({ col }: { col: FooterColumn }) {
  const hasText = !!col.content?.trim();
  const hasLinks = (col.links?.length ?? 0) > 0;
  const hasSocial = (col.social?.length ?? 0) > 0;
  const hasMap = !!col.map_embed?.trim();
  const isEmpty = !hasText && !hasLinks && !hasSocial && !hasMap;

  return (
    <div className="space-y-4">
      {col.title && (
        <h4 className="text-white font-semibold text-sm">{col.title}</h4>
      )}

      {hasText && (
        <p className="text-sm text-silver-300 leading-relaxed whitespace-pre-line">
          {col.content}
        </p>
      )}

      {hasLinks && (
        <ul className="space-y-2 text-sm">
          {col.links.map((l, i) => (
            <li key={i}>
              {isInternal(l.url) ? (
                <Link to={l.url} className="hover:text-white transition">
                  {l.label}
                </Link>
              ) : (
                <a
                  href={l.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition"
                >
                  {l.label}
                </a>
              )}
            </li>
          ))}
        </ul>
      )}

      {hasSocial && (
        <div className="space-y-2.5 text-sm">
          {col.social.map((s, i) => {
            const Icon = SOCIAL_ICON[s.platform] || MessageCircle;
            const externalish =
              !s.url.startsWith("mailto:") && !s.url.startsWith("tel:");
            return (
              <a
                key={i}
                href={s.url || "#"}
                target={externalish ? "_blank" : undefined}
                rel="noopener noreferrer"
                className="flex items-center gap-2 hover:text-white transition group"
              >
                <span className="w-8 h-8 rounded-lg bg-navy-700 group-hover:bg-cyan-accent/30 flex items-center justify-center transition">
                  <Icon className="w-4 h-4" />
                </span>
                <span className="capitalize">
                  {s.label || s.platform}
                </span>
              </a>
            );
          })}
        </div>
      )}

      {hasMap && (
        <div>
          <div className="rounded-lg overflow-hidden border border-navy-700 aspect-video">
            <iframe
              src={col.map_embed}
              title="Map"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="w-full h-full"
            />
          </div>
          <p className="text-xs text-silver-400 mt-2 flex items-center gap-1">
            <MapPin className="w-3 h-3" /> Find us
          </p>
        </div>
      )}

      {isEmpty && col.title && (
        <p className="text-xs text-silver-500 italic">(empty)</p>
      )}
    </div>
  );
}
