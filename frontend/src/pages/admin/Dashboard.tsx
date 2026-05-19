import { useQuery } from "@tanstack/react-query";
import {
  DollarSign,
  Package,
  ShoppingBag,
  Users,
  Clock,
} from "lucide-react";
import { adminApi } from "@/api/orders";

export default function AdminDashboard() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ["admin-stats"],
    queryFn: adminApi.stats,
  });

  const cards = stats
    ? [
        {
          label: "Revenue",
          value: `$${stats.revenue.toFixed(2)}`,
          icon: DollarSign,
          accent: "from-navy-900 to-ocean-deep",
        },
        {
          label: "Total orders",
          value: stats.total_orders,
          icon: ShoppingBag,
          accent: "from-ocean-deep to-cyan-accent",
        },
        {
          label: "Pending orders",
          value: stats.pending_orders,
          icon: Clock,
          accent: "from-amber-500 to-amber-700",
        },
        {
          label: "Products",
          value: stats.total_products,
          icon: Package,
          accent: "from-navy-700 to-navy-900",
        },
        {
          label: "Customers",
          value: stats.total_users,
          icon: Users,
          accent: "from-silver-400 to-silver-600",
        },
      ]
    : [];

  return (
    <div>
      <h1 className="font-display text-3xl font-bold text-navy-900 mb-6">
        Dashboard
      </h1>
      {isLoading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="card h-28 animate-pulse bg-silver-100" />
          ))}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {cards.map(({ label, value, icon: Icon, accent }) => (
            <div key={label} className="card p-5 flex items-center gap-4">
              <div
                className={`w-12 h-12 rounded-xl bg-gradient-to-br ${accent} flex items-center justify-center text-white`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-silver-500 uppercase tracking-wider">
                  {label}
                </p>
                <p className="text-2xl font-bold text-navy-900 mt-0.5">
                  {value}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
