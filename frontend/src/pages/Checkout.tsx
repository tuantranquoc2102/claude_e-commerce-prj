import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { PayPalButtons, PayPalScriptProvider } from "@paypal/react-paypal-js";
import toast from "react-hot-toast";
import { ShieldCheck, Zap, Smartphone, Banknote, CreditCard } from "lucide-react";
import { ordersApi } from "@/api/orders";
import { useCart } from "@/store/cart";
import { useAuth } from "@/store/auth";
import { PAYPAL_CLIENT_ID } from "@/api/client";
import BankQRModal from "@/components/BankQRModal";

const isPayPalConfigured =
  !!PAYPAL_CLIENT_ID &&
  PAYPAL_CLIENT_ID !== "test" &&
  !PAYPAL_CLIENT_ID.startsWith("your-paypal");

type Method = "paypal" | "momo" | "bank_qr" | "demo";

interface Tab {
  id: Method;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
}

const TABS: Tab[] = [
  { id: "paypal", label: "PayPal", icon: CreditCard, color: "text-[#003087]" },
  { id: "momo", label: "MOMO", icon: Smartphone, color: "text-[#A50064]" },
  { id: "bank_qr", label: "Bank QR", icon: Banknote, color: "text-cyan-accent" },
  { id: "demo", label: "Demo", icon: Zap, color: "text-amber-600" },
];

export default function Checkout() {
  const { cart, refresh } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [shipping, setShipping] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [method, setMethod] = useState<Method>(
    isPayPalConfigured ? "paypal" : "momo",
  );
  const [bankQR, setBankQR] = useState<Awaited<
    ReturnType<typeof ordersApi.bankQRCheckout>
  > | null>(null);

  const hasPhysical = cart?.items.some((i) => i.product.type === "physical");

  if (!cart || cart.items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center text-navy-500">
        Your cart is empty.
      </div>
    );
  }

  const ensureShipping = () => {
    if (hasPhysical && !shipping.trim()) {
      toast.error("Please enter a shipping address");
      return false;
    }
    return true;
  };

  const handleMomo = async () => {
    if (!ensureShipping()) return;
    setSubmitting(true);
    try {
      const res = await ordersApi.momoCheckout(shipping || undefined);
      window.location.href = res.pay_url;
    } catch (e: any) {
      toast.error(
        e?.response?.data?.detail || "Failed to create MOMO payment",
      );
      setSubmitting(false);
    }
  };

  const handleBankQR = async () => {
    if (!ensureShipping()) return;
    setSubmitting(true);
    try {
      const res = await ordersApi.bankQRCheckout(shipping || undefined);
      setBankQR(res);
    } catch (e: any) {
      toast.error(
        e?.response?.data?.detail || "Failed to create bank QR",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async () => {
    if (!ensureShipping()) return;
    setSubmitting(true);
    try {
      const order = await ordersApi.demoPay(shipping || undefined);
      await refresh();
      toast.success("Demo payment confirmed!");
      navigate(`/checkout/success?order=${order.id}`, { replace: true });
    } catch (e: any) {
      toast.error(e?.response?.data?.detail || "Demo checkout failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid lg:grid-cols-[1fr_400px] gap-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-navy-900 mb-6">
          Checkout
        </h1>

        {hasPhysical && (
          <div className="card p-6 mb-6">
            <h2 className="font-semibold text-navy-900 mb-3">Shipping address</h2>
            <textarea
              className="input min-h-[100px]"
              placeholder="Street, City, State, Postal code, Country"
              value={shipping}
              onChange={(e) => setShipping(e.target.value)}
            />
          </div>
        )}

        <div className="card p-6">
          <h2 className="font-semibold text-navy-900 mb-1">Payment method</h2>
          <p className="text-sm text-navy-500 mb-4 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-cyan-accent" />
            Secured. POC: PayPal & MOMO use sandbox; QR uses test bank info.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-6">
            {TABS.map((t) => {
              const active = method === t.id;
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => setMethod(t.id)}
                  className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 transition ${
                    active
                      ? "border-navy-900 bg-navy-50"
                      : "border-silver-200 hover:border-navy-400 bg-white"
                  }`}
                >
                  <Icon className={`w-5 h-5 ${active ? "text-navy-900" : t.color}`} />
                  <span className={`text-xs font-medium ${active ? "text-navy-900" : "text-navy-700"}`}>
                    {t.label}
                  </span>
                </button>
              );
            })}
          </div>

          {method === "paypal" && (
            <div>
              {isPayPalConfigured ? (
                <PayPalScriptProvider
                  options={{
                    clientId: PAYPAL_CLIENT_ID,
                    currency: "USD",
                    intent: "capture",
                  }}
                >
                  <PayPalButtons
                    style={{
                      layout: "vertical",
                      color: "blue",
                      shape: "rect",
                      label: "paypal",
                    }}
                    disabled={submitting || (hasPhysical && !shipping.trim())}
                    forceReRender={[cart.subtotal, shipping]}
                    createOrder={async () => {
                      setSubmitting(true);
                      try {
                        const { paypal_order_id } = await ordersApi.checkout(
                          shipping || undefined,
                        );
                        return paypal_order_id;
                      } catch (e: any) {
                        toast.error(
                          e?.response?.data?.detail || "Failed to start checkout",
                        );
                        setSubmitting(false);
                        throw e;
                      }
                    }}
                    onApprove={async (data) => {
                      try {
                        const order = await ordersApi.capture(data.orderID);
                        await refresh();
                        toast.success("Payment confirmed!");
                        navigate(`/checkout/success?order=${order.id}`, {
                          replace: true,
                        });
                      } catch (e: any) {
                        toast.error(
                          e?.response?.data?.detail || "Payment capture failed",
                        );
                      } finally {
                        setSubmitting(false);
                      }
                    }}
                    onCancel={() => {
                      toast("Payment cancelled");
                      setSubmitting(false);
                    }}
                    onError={(err) => {
                      console.error(err);
                      toast.error("PayPal error - please try again");
                      setSubmitting(false);
                    }}
                  />
                </PayPalScriptProvider>
              ) : (
                <p className="text-sm text-silver-500 italic">
                  PayPal is not configured. Pick another method.
                </p>
              )}
            </div>
          )}

          {method === "momo" && (
            <div>
              <p className="text-sm text-navy-600 mb-4">
                You'll be redirected to MOMO to complete the payment. Returns to
                Ocean Store on success.
              </p>
              <button
                onClick={handleMomo}
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#A50064] hover:bg-[#8a0053] text-white font-medium transition disabled:opacity-60"
              >
                <Smartphone className="w-4 h-4" />
                {submitting ? "Redirecting..." : `Pay with MOMO`}
              </button>
            </div>
          )}

          {method === "bank_qr" && (
            <div>
              <p className="text-sm text-navy-600 mb-4">
                Scan a VietQR code with any Vietnamese banking app to transfer.
                We'll show the QR + account info on the next step.
              </p>
              <button
                onClick={handleBankQR}
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-cyan-accent hover:bg-cyan-600 text-white font-medium transition disabled:opacity-60"
              >
                <Banknote className="w-4 h-4" />
                {submitting ? "Generating QR..." : "Show bank QR"}
              </button>
            </div>
          )}

          {method === "demo" && (
            <div>
              <p className="text-sm text-navy-600 mb-4">
                One-click checkout that bypasses any real payment provider.
                Useful for testing the order, email, and download flow.
              </p>
              <button
                onClick={handleDemo}
                disabled={submitting}
                className="btn-primary w-full"
              >
                <Zap className="w-4 h-4" />
                {submitting
                  ? "Processing..."
                  : `Pay $${cart.subtotal.toFixed(2)} (demo)`}
              </button>
            </div>
          )}

          <p className="text-xs text-silver-500 mt-4">
            Logged in as <span className="text-navy-700">{user?.email}</span>
          </p>
        </div>
      </div>

      <aside className="lg:sticky lg:top-20 self-start">
        <div className="card p-6">
          <h2 className="font-semibold text-navy-900 mb-4">Order summary</h2>
          <ul className="space-y-3 text-sm max-h-[280px] overflow-auto scrollbar-thin pr-2">
            {cart.items.map((i) => (
              <li key={i.id} className="flex justify-between gap-3">
                <span className="text-navy-700 truncate">
                  {i.product.name}{" "}
                  <span className="text-silver-500">x{i.quantity}</span>
                </span>
                <span className="text-navy-900 font-medium whitespace-nowrap">
                  ${(Number(i.product.price) * i.quantity).toFixed(2)}
                </span>
              </li>
            ))}
          </ul>
          <div className="border-t border-silver-200 my-4" />
          <div className="flex justify-between text-lg font-bold text-navy-900">
            <span>Total</span>
            <span>${cart.subtotal.toFixed(2)}</span>
          </div>
        </div>
      </aside>

      {bankQR && (
        <BankQRModal
          data={bankQR}
          onClose={() => setBankQR(null)}
          onConfirm={async () => {
            await refresh();
            toast.success(
              "Order placed! We'll verify your bank transfer shortly.",
            );
            navigate(`/checkout/success?order=${bankQR.order_id}`, {
              replace: true,
            });
          }}
        />
      )}
    </div>
  );
}
