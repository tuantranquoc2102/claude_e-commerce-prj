import { useSearchParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Download, ArrowRight } from "lucide-react";
import { ordersApi } from "@/api/orders";
import { triggerDownload } from "@/api/downloads";

export default function OrderSuccess() {
  const [params] = useSearchParams();
  const orderId = Number(params.get("order"));

  const { data: order, isLoading } = useQuery({
    queryKey: ["order", orderId],
    queryFn: () => ordersApi.get(orderId),
    enabled: !!orderId,
  });

  return (
    <div className="max-w-2xl mx-auto px-4 py-16 text-center">
      <div className="w-16 h-16 rounded-full bg-cyan-accent/10 text-cyan-accent flex items-center justify-center mx-auto">
        <CheckCircle2 className="w-9 h-9" />
      </div>
      <h1 className="font-display text-3xl font-bold text-navy-900 mt-5">
        Thank you for your order!
      </h1>
      <p className="text-navy-500 mt-2">
        We've sent a confirmation email. The tide is turning in your favor.
      </p>

      {isLoading ? (
        <div className="mt-8 text-navy-500">Loading details...</div>
      ) : order ? (
        <div className="card p-6 mt-8 text-left">
          <div className="flex justify-between items-center mb-4">
            <span className="text-sm text-silver-500">Order</span>
            <span className="font-semibold text-navy-900">#{order.id}</span>
          </div>
          <ul className="space-y-2 text-sm">
            {order.items.map((i) => (
              <li key={i.id} className="flex justify-between">
                <span className="text-navy-700">
                  {i.product_name} x{i.quantity}
                </span>
                <span className="text-navy-900">
                  ${(Number(i.unit_price) * i.quantity).toFixed(2)}
                </span>
              </li>
            ))}
          </ul>
          <div className="border-t border-silver-200 my-4" />
          <div className="flex justify-between font-bold text-navy-900">
            <span>Total</span>
            <span>${Number(order.total).toFixed(2)}</span>
          </div>

          {order.items.some((i) => i.product_type === "digital") && (
            <div className="mt-6 border-t border-silver-200 pt-4">
              <h3 className="font-semibold text-navy-900 mb-2 flex items-center gap-1.5">
                <Download className="w-4 h-4" /> Your downloads
              </h3>
              <ul className="space-y-1.5 text-sm">
                {order.items
                  .filter((i) => i.product_type === "digital")
                  .map((i) => (
                    <li key={i.id}>
                      <button
                        onClick={() => triggerDownload(order.id, i.id)}
                        className="text-ocean-deep hover:underline"
                      >
                        Download {i.product_name}
                      </button>
                    </li>
                  ))}
              </ul>
              <p className="text-xs text-silver-500 mt-2">
                You can re-download anytime from your Orders page.
              </p>
            </div>
          )}
        </div>
      ) : null}

      <div className="flex justify-center gap-3 mt-8">
        <Link to="/orders" className="btn-secondary">
          View my orders
        </Link>
        <Link to="/products" className="btn-primary">
          Continue shopping <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
