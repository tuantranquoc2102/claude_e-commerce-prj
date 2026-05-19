import { Star, Quote } from "lucide-react";

interface TestimonialItem {
  name: string;
  role?: string;
  quote: string;
  avatar_url?: string;
  rating?: number;
}

export interface TestimonialsConfig {
  title?: string;
  subtitle?: string;
  items?: TestimonialItem[];
}

export default function TestimonialsSection({
  config,
}: {
  config: TestimonialsConfig;
}) {
  const items = config.items ?? [];
  if (items.length === 0) return null;
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="text-center mb-8">
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-navy-900">
          {config.title || "What customers say"}
        </h2>
        {config.subtitle && (
          <p className="text-navy-500 text-sm mt-2 max-w-xl mx-auto">
            {config.subtitle}
          </p>
        )}
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((t, i) => (
          <div key={i} className="card p-6 relative">
            <Quote className="absolute top-4 right-4 w-8 h-8 text-cyan-accent/15" />
            {t.rating !== undefined && (
              <div className="flex gap-0.5 mb-3">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <Star
                    key={idx}
                    className={`w-3.5 h-3.5 ${
                      idx < (t.rating ?? 0)
                        ? "fill-amber-400 text-amber-400"
                        : "text-silver-300"
                    }`}
                  />
                ))}
              </div>
            )}
            <p className="text-navy-700 leading-relaxed">"{t.quote}"</p>
            <div className="flex items-center gap-3 mt-5 pt-5 border-t border-silver-200">
              {t.avatar_url ? (
                <img
                  src={t.avatar_url}
                  alt={t.name}
                  className="w-10 h-10 rounded-full object-cover"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-wave-gradient flex items-center justify-center text-white text-sm font-semibold">
                  {t.name.charAt(0).toUpperCase()}
                </div>
              )}
              <div>
                <p className="font-semibold text-navy-900 text-sm leading-tight">
                  {t.name}
                </p>
                {t.role && (
                  <p className="text-xs text-silver-500 mt-0.5">{t.role}</p>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
