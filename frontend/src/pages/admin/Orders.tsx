import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { adminApi } from "@/api/orders";
import type { OrderStatus } from "@/types";

const STATUSES: OrderStatus[] = [
  "pending",
  "paid",
  "fulfilled",
  "cancelled",
  "refunded",
];

const methodLabels: Record<string, { label: string; cls: string }> = {
  paypal: { label: "PayPal", cls: "bg-[#003087]/10 text-[#003087]" },
  momo: { label: "MOMO", cls: "bg-[#A50064]/10 text-[#A50064]" },
  bank_qr: { label: "Bank QR", cls: "bg-cyan-accent/15 text-ocean-deep" },
  demo: { label: "Demo", cls: "bg-amber-100 text-amber-800" },
};

const statusColor: Record<OrderStatus, string> = {
  pending: "bg-amber-100 text-amber-800",
  paid: "bg-cyan-accent/15 text-ocean-deep",
  fulfilled: "bg-green-100 text-green-800",
  cancelled: "bg-silver-200 text-silver-600",
  refunded: "bg-silver-200 text-silver-600",
};

export default function AdminOrders() {
  const qc = useQueryClient();
  const { data: orders = [], isLoading } = useQuery({
    queryKey: ["admin-orders"],
    queryFn: adminApi.orders,
  });

  const updateM = useMutation({
    mutationFn: ({ id, status }: { id: number; status: OrderStatus }) =>
      adminApi.setStatus(id, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-orders"] });
      qc.invalidateQueries({ queryKey: ["admin-stats"] });
      toast.success("Order updated");
    },
  });

  return (
    <div>
      <h1 className="font-display text-3xl font-bold text-navy-900 mb-6">
        Orders
      </h1>
      {isLoading ? (
        <p className="text-navy-500">Loading...</p>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-navy-50 text-navy-700">
              <tr>
                <th className="text-left px-4 py-3 font-semibold">#</th>
                <th className="text-left px-4 py-3 font-semibold">User</th>
                <th className="text-left px-4 py-3 font-semibold">Items</th>
                <th className="text-right px-4 py-3 font-semibold">Total</th>
                <th className="text-left px-4 py-3 font-semibold">Method</th>
                <th className="text-left px-4 py-3 font-semibold">Status</th>
                <th className="text-left px-4 py-3 font-semibold">Date</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="border-t border-silver-200 align-top">
                  <td className="px-4 py-3 text-navy-900 font-medium">#{o.id}</td>
                  <td className="px-4 py-3 text-navy-700">{o.user_id}</td>
                  <td className="px-4 py-3 text-navy-700">
                    <ul className="space-y-0.5">
                      {o.items.slice(0, 3).map((i) => (
                        <li key={i.id} className="text-xs">
                          {i.product_name} x{i.quantity}
                        </li>
                      ))}
                      {o.items.length > 3 && (
                        <li className="text-xs text-silver-500">
                          +{o.items.length - 3} more
                        </li>
                      )}
                    </ul>
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-navy-900">
                    ${Number(o.total).toFixed(2)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`chip ${
                        methodLabels[o.payment_method]?.cls ||
                        "bg-silver-100 text-navy-700"
                      }`}
                    >
                      {methodLabels[o.payment_method]?.label || o.payment_method}
                    </span>
                    {o.payment_ref && o.payment_method === "bank_qr" && (
                      <div className="text-[10px] text-silver-500 font-mono mt-0.5">
                        ref: {o.payment_ref}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={o.status}
                      onChange={(e) =>
                        updateM.mutate({
                          id: o.id,
                          status: e.target.value as OrderStatus,
                        })
                      }
                      className={`chip border-0 ${statusColor[o.status]} cursor-pointer`}
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3 text-xs text-silver-500">
                    {new Date(o.created_at).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
