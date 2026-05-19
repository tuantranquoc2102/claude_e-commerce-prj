import { Link } from "react-router-dom";
import { ArrowRight, Tag } from "lucide-react";
import { resolveImage } from "@/api/client";

export interface PromoBannerConfig {
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  cta_label?: string;
  cta_url?: string;
  image_url?: string;
}

export default function PromoBannerSection({
  config,
}: {
  config: PromoBannerConfig;
}) {
  if (!config.title) return null;
  const cover = resolveImage(config.image_url);
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 my-12">
      <div className="relative overflow-hidden rounded-2xl shadow-card-hover bg-navy-900 text-white">
        {cover && (
          <img
            src={cover}
            alt=""
            className="absolute inset-0 w-full h-full object-cover opacity-40"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-navy-900 via-navy-900/85 to-navy-900/40" />
        <div className="relative grid sm:grid-cols-[1fr_auto] items-center gap-6 p-8 sm:p-12">
          <div>
            {config.eyebrow && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-accent/20 text-cyan-accent text-xs font-semibold uppercase tracking-wider">
                <Tag className="w-3 h-3" /> {config.eyebrow}
              </span>
            )}
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold mt-3 leading-tight">
              {config.title}
            </h2>
            {config.subtitle && (
              <p className="text-silver-200 mt-3 max-w-xl">{config.subtitle}</p>
            )}
          </div>
          {config.cta_label && (
            <Link
              to={config.cta_url || "/products"}
              className="bg-white text-navy-900 px-5 py-3 rounded-lg font-medium hover:shadow-glow transition flex items-center gap-2 self-start sm:self-center whitespace-nowrap"
            >
              {config.cta_label} <ArrowRight className="w-4 h-4" />
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
