import { useState, useMemo } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Download, Package, ShoppingCart, ArrowLeft } from "lucide-react";
import toast from "react-hot-toast";
import { productsApi } from "@/api/products";
import { useCart } from "@/store/cart";
import { useAuth } from "@/store/auth";
import { resolveImage } from "@/api/client";

export default function ProductDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const addToCart = useCart((s) => s.add);

  const { data: product, isLoading } = useQuery({
    queryKey: ["product", slug],
    queryFn: () => productsApi.get(slug!),
    enabled: !!slug,
  });

  const gallery = useMemo<string[]>(() => {
    if (!product) return [];
    const list = (product.images && product.images.length > 0)
      ? product.images
      : product.image_url ? [product.image_url] : [];
    return list.map(resolveImage);
  }, [product]);
  const [activeIdx, setActiveIdx] = useState(0);

  if (isLoading)
    return (
      <div className="max-w-5xl mx-auto px-4 py-16 text-navy-500">Loading...</div>
    );
  if (!product) return null;

  const isDigital = product.type === "digital";

  const handleAdd = async () => {
    if (!user) {
      toast.error("Please log in to add items to your cart");
      navigate("/login", { state: { from: { pathname: `/products/${slug}` } } });
      return;
    }
    try {
      await addToCart(product.id, 1);
      toast.success("Added to cart");
    } catch {
      toast.error("Failed to add to cart");
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Link
        to="/products"
        className="inline-flex items-center gap-1.5 text-sm text-navy-600 hover:text-navy-900 mb-6"
      >
        <ArrowLeft className="w-4 h-4" /> Back to products
      </Link>

      <div className="grid lg:grid-cols-2 gap-10">
        <div>
          <div className="aspect-square rounded-2xl overflow-hidden bg-silver-100 shadow-card">
            {gallery.length > 0 ? (
              <img
                key={gallery[activeIdx]}
                src={gallery[activeIdx]}
                alt={product.name}
                className="w-full h-full object-cover animate-fade-in"
              />
            ) : (
              <div className="w-full h-full bg-wave-gradient" />
            )}
          </div>
          {gallery.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto scrollbar-thin pb-1">
              {gallery.map((src, i) => (
                <button
                  key={src + i}
                  onClick={() => setActiveIdx(i)}
                  className={`relative flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition ${
                    i === activeIdx
                      ? "border-navy-900 shadow-glow"
                      : "border-silver-200 hover:border-navy-400"
                  }`}
                  aria-label={`View image ${i + 1}`}
                >
                  <img src={src} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col">
          <span
            className={`chip self-start ${
              isDigital
                ? "bg-cyan-accent/10 text-ocean-deep"
                : "bg-navy-50 text-navy-900"
            }`}
          >
            {isDigital ? (
              <><Download className="w-3 h-3 mr-1" /> Digital download</>
            ) : (
              <><Package className="w-3 h-3 mr-1" /> Physical product</>
            )}
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-navy-900 mt-3">
            {product.name}
          </h1>
          <p className="text-3xl font-bold text-navy-900 mt-4">
            ${Number(product.price).toFixed(2)}
          </p>
          <p className="text-navy-600 mt-4 leading-relaxed">
            {product.description}
          </p>

          {!isDigital && (
            <p className="text-sm text-navy-500 mt-3">
              {product.stock > 0
                ? `${product.stock} in stock`
                : "Out of stock"}
            </p>
          )}

          <button
            onClick={handleAdd}
            disabled={!isDigital && product.stock <= 0}
            className="btn-primary mt-8 self-start"
          >
            <ShoppingCart className="w-4 h-4" />
            Add to cart
          </button>

          <div className="border-t border-silver-200 mt-10 pt-6 grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-silver-500 text-xs uppercase tracking-wide">Type</p>
              <p className="text-navy-800 mt-1 capitalize">{product.type}</p>
            </div>
            <div>
              <p className="text-silver-500 text-xs uppercase tracking-wide">Delivery</p>
              <p className="text-navy-800 mt-1">
                {isDigital ? "Instant download after payment" : "3-7 business days"}
              </p>
            </div>
          </div>

          {product.categories && product.categories.length > 0 && (
            <div className="border-t border-silver-200 mt-6 pt-5">
              <p className="text-silver-500 text-xs uppercase tracking-wide mb-2">
                Categories
              </p>
              <div className="flex flex-wrap gap-2">
                {product.categories.map((c) => (
                  <Link
                    key={c.id}
                    to={`/products?category=${c.slug}`}
                    className="chip bg-navy-50 text-navy-800 hover:bg-navy-900 hover:text-white transition"
                  >
                    {c.name}
                  </Link>
                ))}
              </div>
            </div>
          )}

          {product.tags && product.tags.length > 0 && (
            <div className="mt-5">
              <p className="text-silver-500 text-xs uppercase tracking-wide mb-2">
                Tags
              </p>
              <div className="flex flex-wrap gap-1.5">
                {product.tags.map((t) => (
                  <Link
                    key={t.id}
                    to={`/products?tag=${t.slug}`}
                    className="text-xs px-2.5 py-1 rounded-full bg-silver-50 text-navy-600 border border-silver-200 hover:bg-cyan-accent/10 hover:text-ocean-deep hover:border-cyan-accent/40 transition"
                  >
                    #{t.slug}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
