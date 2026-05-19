import { Link, useNavigate } from "react-router-dom";
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight } from "lucide-react";
import toast from "react-hot-toast";
import { useCart } from "@/store/cart";
import { useAuth } from "@/store/auth";
import { primaryImage } from "@/api/client";

export default function Cart() {
  const { cart, update, remove } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <ShoppingBag className="w-12 h-12 text-silver-400 mx-auto" />
        <h1 className="font-display text-2xl font-bold text-navy-900 mt-4">
          Your cart awaits
        </h1>
        <p className="text-navy-500 mt-2">Sign in to view your cart and check out.</p>
        <Link to="/login" className="btn-primary mt-6">Sign in</Link>
      </div>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <ShoppingBag className="w-12 h-12 text-silver-400 mx-auto" />
        <h1 className="font-display text-2xl font-bold text-navy-900 mt-4">
          Your cart is empty
        </h1>
        <p className="text-navy-500 mt-2">Discover something the tide brought in.</p>
        <Link to="/products" className="btn-primary mt-6">
          Shop now <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid lg:grid-cols-[1fr_360px] gap-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-navy-900 mb-6">
          Your cart
        </h1>
        <div className="space-y-3">
          {cart.items.map((item) => (
            <div key={item.id} className="card p-4 flex gap-4">
              <Link
                to={`/products/${item.product.slug}`}
                className="w-24 h-24 flex-shrink-0 rounded-lg overflow-hidden bg-silver-100"
              >
                {primaryImage(item.product) ? (
                  <img
                    src={primaryImage(item.product)}
                    alt={item.product.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-wave-gradient" />
                )}
              </Link>
              <div className="flex-1 min-w-0">
                <Link
                  to={`/products/${item.product.slug}`}
                  className="font-semibold text-navy-900 hover:text-navy-700 block truncate"
                >
                  {item.product.name}
                </Link>
                <p className="text-sm text-navy-500 capitalize mt-0.5">
                  {item.product.type} - ${Number(item.product.price).toFixed(2)}
                </p>
                <div className="flex items-center gap-3 mt-3">
                  <div className="flex items-center border border-silver-300 rounded-lg overflow-hidden">
                    <button
                      onClick={() =>
                        update(item.id, Math.max(1, item.quantity - 1)).catch(() =>
                          toast.error("Failed"),
                        )
                      }
                      className="px-2 py-1 text-navy-700 hover:bg-navy-50"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-3 text-sm font-medium w-8 text-center">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() =>
                        update(item.id, item.quantity + 1).catch(() =>
                          toast.error("Failed"),
                        )
                      }
                      className="px-2 py-1 text-navy-700 hover:bg-navy-50"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <button
                    onClick={() =>
                      remove(item.id).then(() => toast.success("Removed"))
                    }
                    className="text-sm text-silver-500 hover:text-red-500 flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                </div>
              </div>
              <div className="text-right">
                <p className="font-bold text-navy-900">
                  ${(Number(item.product.price) * item.quantity).toFixed(2)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <aside className="lg:sticky lg:top-20 self-start">
        <div className="card p-6">
          <h2 className="font-semibold text-navy-900 mb-4">Order summary</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between text-navy-600">
              <span>Subtotal</span>
              <span>${cart.subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-navy-600">
              <span>Shipping</span>
              <span className="text-silver-500">Calculated at checkout</span>
            </div>
          </div>
          <div className="border-t border-silver-200 my-4" />
          <div className="flex justify-between text-lg font-bold text-navy-900">
            <span>Total</span>
            <span>${cart.subtotal.toFixed(2)}</span>
          </div>
          <button
            onClick={() => navigate("/checkout")}
            className="btn-primary w-full mt-6"
          >
            Proceed to checkout <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </aside>
    </div>
  );
}
