import { Outlet, Link, useLocation, Navigate } from "react-router-dom";
import {
  User as UserIcon,
  MapPin,
  Banknote,
  Lock,
  Bell,
  AlertTriangle,
  ShoppingBag,
} from "lucide-react";
import { useAuth } from "@/store/auth";
import { resolveImage } from "@/api/client";
import { useT } from "@/i18n";

export default function AccountLayout() {
  const { token, user, loading } = useAuth();
  const location = useLocation();
  const { t } = useT();

  if (!token) return <Navigate to="/login" state={{ from: location }} replace />;
  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-navy-500">
        {t("common.loading")}
      </div>
    );
  }
  if (!user) return null;

  const links = [
    { to: "/account", label: t("account.profile"), icon: UserIcon, end: true },
    { to: "/account/addresses", label: t("account.addresses"), icon: MapPin },
    { to: "/account/bank", label: t("account.bank"), icon: Banknote },
    { to: "/orders", label: t("nav.orders"), icon: ShoppingBag },
    { to: "/account/password", label: t("account.password"), icon: Lock },
    { to: "/account/preferences", label: t("account.preferences"), icon: Bell },
    { to: "/account/danger", label: t("account.danger"), icon: AlertTriangle, danger: true },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid lg:grid-cols-[240px_1fr] gap-8">
      <aside className="lg:sticky lg:top-20 self-start">
        <div className="card p-3">
          <div className="px-3 py-3 border-b border-silver-200 mb-2 flex items-center gap-3">
            {user.avatar_url ? (
              <img
                src={resolveImage(user.avatar_url)}
                alt=""
                className="w-10 h-10 rounded-full object-cover"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-wave-gradient flex items-center justify-center text-white font-semibold">
                {user.full_name.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="font-semibold text-navy-900 text-sm truncate">
                {user.full_name}
              </p>
              <p className="text-xs text-silver-500 truncate">{user.email}</p>
            </div>
          </div>
          <nav className="flex flex-col gap-0.5">
            {links.map(({ to, label, icon: Icon, end, danger }) => {
              const active = end
                ? location.pathname === to
                : location.pathname === to ||
                  location.pathname.startsWith(to + "/");
              return (
                <Link
                  key={to}
                  to={to}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition ${
                    active
                      ? danger
                        ? "bg-red-50 text-red-700"
                        : "bg-navy-900 text-white"
                      : danger
                        ? "text-red-600 hover:bg-red-50"
                        : "text-navy-700 hover:bg-navy-50"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </Link>
              );
            })}
          </nav>
        </div>
      </aside>
      <div className="min-w-0">
        <Outlet />
      </div>
    </div>
  );
}
