import {
  Package,
  Download,
  Shield,
  Truck,
  CreditCard,
  Heart,
  Award,
  Clock,
  Globe,
  Sparkles,
} from "lucide-react";

interface Item {
  icon?: string;
  title: string;
  description: string;
}

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  package: Package,
  download: Download,
  shield: Shield,
  truck: Truck,
  card: CreditCard,
  heart: Heart,
  award: Award,
  clock: Clock,
  globe: Globe,
  sparkles: Sparkles,
};

export interface ValuePropsConfig {
  title?: string;
  subtitle?: string;
  items?: Item[];
}

export default function ValuePropsSection({
  config,
}: {
  config: ValuePropsConfig;
}) {
  const items = config.items ?? [];
  if (items.length === 0) return null;
  const hasHeader = !!(config.title || config.subtitle);
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {hasHeader && (
        <div className="text-center mb-8">
          {config.title && (
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-navy-900">
              {config.title}
            </h2>
          )}
          {config.subtitle && (
            <p className="text-navy-500 text-sm mt-1 max-w-xl mx-auto">
              {config.subtitle}
            </p>
          )}
        </div>
      )}
      <div className="grid sm:grid-cols-3 gap-4">
        {items.map((it, i) => {
          const Icon = ICONS[it.icon ?? "sparkles"] ?? Sparkles;
          return (
            <div key={i} className="card p-6 flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-navy-50 flex items-center justify-center text-navy-700">
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold text-navy-900">{it.title}</h3>
                <p className="text-sm text-navy-500 mt-1">{it.description}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
