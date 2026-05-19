import { Link } from "react-router-dom";
import { ArrowRight, Sparkles } from "lucide-react";

export interface HeroConfig {
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  primary_cta_label?: string;
  primary_cta_url?: string;
  secondary_cta_label?: string;
  secondary_cta_url?: string;
}

export default function HeroSection({ config }: { config: HeroConfig }) {
  const titleLines = (config.title || "").split("\n");
  return (
    <section className="relative overflow-hidden bg-wave-gradient text-white">
      <div className="absolute inset-0 opacity-15 pointer-events-none">
        <svg viewBox="0 0 1440 320" className="w-full h-full">
          <path
            fill="#FFFFFF"
            d="M0,160L48,176C96,192,192,224,288,213.3C384,203,480,149,576,138.7C672,128,768,160,864,176C960,192,1056,192,1152,170.7C1248,149,1344,107,1392,85.3L1440,64L1440,320L0,320Z"
          />
        </svg>
      </div>
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
        <div className="max-w-2xl animate-fade-in">
          {config.eyebrow && (
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur text-xs font-medium border border-white/20">
              <Sparkles className="w-3.5 h-3.5" /> {config.eyebrow}
            </span>
          )}
          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold mt-6 leading-tight">
            {titleLines.map((line, i) => (
              <span key={i} className="block">
                {line}
              </span>
            ))}
          </h1>
          {config.subtitle && (
            <p className="text-lg text-silver-200 mt-5 leading-relaxed">
              {config.subtitle}
            </p>
          )}
          <div className="flex flex-wrap gap-3 mt-8">
            {config.primary_cta_label && (
              <Link
                to={config.primary_cta_url || "/products"}
                className="bg-white text-navy-900 px-6 py-3 rounded-lg font-medium hover:shadow-glow transition flex items-center gap-2"
              >
                {config.primary_cta_label} <ArrowRight className="w-4 h-4" />
              </Link>
            )}
            {config.secondary_cta_label && (
              <Link
                to={config.secondary_cta_url || "/products"}
                className="border border-white/30 backdrop-blur px-6 py-3 rounded-lg font-medium hover:bg-white/10 transition"
              >
                {config.secondary_cta_label}
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
