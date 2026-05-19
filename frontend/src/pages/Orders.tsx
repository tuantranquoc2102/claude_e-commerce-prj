import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Download, Package } from "lucide-react";
import { ordersApi } from "@/api/orders";
import { triggerDownload } from "@/api/downloads";
import type { OrderStatus } from "@/types";

const statusColor: Record<OrderStatus, string> = {
  pending: "bg-amber-100 text-amber-800",
  paid: "bg-cyan-accent/15 text-ocean-deep",
  fulfilled: "bg-green-100 text-green-800",
  cancelled: "bg-silver-200 text-silver-600",
  refunded: "bg-silver-200 text-silver-600",
};

export default function Orders() {
  const { data: orders = [], isLoading } = useQuery({
    queryKey: ["my-orders"],
    queryFn: ordersApi.myOrders,
  });

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="font-display text-3xl font-bold text-navy-900 mb-6">
        My orders
      </h1>

      {isLoading ? (
        <p className="text-navy-500">Loading...</p>
      ) : orders.length === 0 ? (
        <div className="card p-10 text-center">
          <Package className="w-10 h-10 mx-auto text-silver-400" />
          <p className="text-navy-500 mt-3">You haven't placed any orders yet.</p>
          <Link to="/products" className="btn-primary mt-5 inline-flex">
            Start shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((o) => (
            <div key={o.id} className="card p-5">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <p className="font-semibold text-navy-900">Order #{o.id}</p>
                  <p className="text-xs text-silver-500">
                    {new Date(o.created_at).toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`chip ${statusColor[o.status]}`}>
                    {o.status}
                  </span>
                  <span className="font-bold text-navy-900">
                    ${Number(o.total).toFixed(2)}
                  </span>
                </div>
              </div>
              <ul className="mt-3 space-y-1 text-sm text-navy-700">
                {o.items.map((i) => (
                  <li key={i.id} className="flex justify-between">
                    <span className="truncate">
                      {i.product_name} x{i.quantity}
                    </span>
                    {i.product_type === "digital" &&
                      (o.status === "paid" || o.status === "fulfilled") && (
                        <button
                          onClick={() => triggerDownload(o.id, i.id)}
                          className="text-ocean-deep hover:underline flex items-center gap-1 text-xs"
                        >
                          <Download className="w-3 h-3" /> Download
                        </button>
                      )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
