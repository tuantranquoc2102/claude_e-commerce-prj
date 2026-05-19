import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { Loader2, CheckCircle2, XCircle } from "lucide-react";
import toast from "react-hot-toast";
import { ordersApi } from "@/api/orders";
import { useCart } from "@/store/cart";

export default function MomoReturn() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const refreshCart = useCart((s) => s.refresh);

  const resultCode = params.get("resultCode");
  const momoOrderId = params.get("orderId");

  const [status, setStatus] = useState<"polling" | "success" | "failed">(
    resultCode === "0" ? "polling" : resultCode ? "failed" : "polling",
  );
  const [message, setMessage] = useState<string>("Confirming with MOMO...");
  const stopRef = useRef(false);

  useEffect(() => {
    if (!momoOrderId) {
      setStatus("failed");
      setMessage("Missing MOMO order id");
      return;
    }
    const orderIdMatch = momoOrderId.match(/^order-(\d+)-/);
    if (!orderIdMatch) {
      setStatus("failed");
      setMessage("Invalid MOMO order id format");
      return;
    }
    const orderId = Number(orderIdMatch[1]);

    if (resultCode && resultCode !== "0") {
      setStatus("failed");
      setMessage(params.get("message") || `MOMO returned code ${resultCode}`);
      return;
    }

    let attempts = 0;
    const poll = async () => {
      if (stopRef.current) return;
      attempts++;
      try {
        const order = await ordersApi.momoConfirm(orderId);
        if (order.status === "paid" || order.status === "fulfilled") {
          setStatus("success");
          setMessage("Payment confirmed!");
          await refreshCart();
          toast.success("Payment confirmed");
          setTimeout(
            () => navigate(`/checkout/success?order=${order.id}`, { replace: true }),
            800,
          );
          return;
        }
      } catch (e: any) {
        if (e?.response?.status === 202) {
          if (attempts < 10) {
            setTimeout(poll, 2000);
            return;
          }
          setStatus("failed");
          setMessage("Timed out waiting for MOMO confirmation");
          return;
        }
        setStatus("failed");
        setMessage(
          e?.response?.data?.detail || "Failed to confirm with MOMO",
        );
        return;
      }
      if (attempts < 10) {
        setTimeout(poll, 2000);
      }
    };
    poll();
    return () => {
      stopRef.current = true;
    };
  }, [momoOrderId, resultCode, navigate, refreshCart, params]);

  return (
    <div className="max-w-md mx-auto px-4 py-20 text-center">
      {status === "polling" && (
        <>
          <Loader2 className="w-12 h-12 mx-auto text-navy-700 animate-spin" />
          <h1 className="font-display text-2xl font-bold text-navy-900 mt-5">
            Verifying your payment
          </h1>
          <p className="text-navy-500 mt-2">{message}</p>
        </>
      )}
      {status === "success" && (
        <>
          <div className="w-12 h-12 rounded-full bg-cyan-accent/10 text-cyan-accent flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <h1 className="font-display text-2xl font-bold text-navy-900 mt-5">
            Payment confirmed
          </h1>
          <p className="text-navy-500 mt-2">Redirecting to your order...</p>
        </>
      )}
      {status === "failed" && (
        <>
          <div className="w-12 h-12 rounded-full bg-red-50 text-red-500 flex items-center justify-center mx-auto">
            <XCircle className="w-7 h-7" />
          </div>
          <h1 className="font-display text-2xl font-bold text-navy-900 mt-5">
            Payment unsuccessful
          </h1>
          <p className="text-navy-500 mt-2">{message}</p>
          <div className="flex gap-3 justify-center mt-6">
            <Link to="/cart" className="btn-secondary">Back to cart</Link>
            <Link to="/orders" className="btn-primary">View orders</Link>
          </div>
        </>
      )}
    </div>
  );
}
