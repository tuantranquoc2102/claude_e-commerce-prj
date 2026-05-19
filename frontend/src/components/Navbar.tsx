import { Link, NavLink, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ShoppingCart,
  User as UserIcon,
  LogOut,
  ShieldCheck,
  Waves,
  ChevronDown,
} from "lucide-react";
import { useAuth } from "@/store/auth";
import { useCart } from "@/store/cart";
import { pagesApi } from "@/api/pages";
import { resolveImage } from "@/api/client";
import { useT } from "@/i18n";
import LanguageSwitcher from "./LanguageSwitcher";
import type { PageMenuItem } from "@/types";

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `text-sm font-medium transition-colors ${
    isActive ? "text-navy-900" : "text-navy-600 hover:text-navy-900"
  }`;

export default function Navbar() {
  const { user, logout } = useAuth();
  const cart = useCart((s) => s.cart);
  const itemCount = cart?.items.reduce((s, i) => s + i.quantity, 0) ?? 0;
  const navigate = useNavigate();
  const { t } = useT();

  const { data: menu = [] } = useQuery({
    queryKey: ["pages-menu"],
    queryFn: pagesApi.menu,
    staleTime: 5 * 60 * 1000,
  });

  return (
    <header className="glass sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 group">
          <div className="w-9 h-9 rounded-lg bg-wave-gradient flex items-center justify-center shadow-glow group-hover:animate-wave">
            <Waves className="w-5 h-5 text-white" />
          </div>
          <span className="font-display text-xl font-bold gradient-text">
            Ocean Store
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-7">
          <NavLink to="/" end className={linkClass}>
            {t("nav.home")}
          </NavLink>
          <NavLink to="/products" className={linkClass}>
            {t("nav.shop")}
          </NavLink>
          <NavLink to="/blog" className={linkClass}>
            Blog
          </NavLink>
          {menu.map((item) => (
            <MenuItem key={item.id} item={item} depth={0} />
          ))}
        </nav>

        <div className="flex items-center gap-1">
          <LanguageSwitcher />
          <Link
            to="/cart"
            className="relative w-10 h-10 rounded-lg flex items-center justify-center text-navy-700 hover:bg-navy-50 transition"
            aria-label={t("nav.cart")}
          >
            <ShoppingCart className="w-5 h-5" />
            {itemCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 bg-navy-900 text-white text-[10px] min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center font-semibold">
                {itemCount}
              </span>
            )}
          </Link>

          {user ? (
            <div className="flex items-center gap-1">
              {user.is_admin && (
                <Link
                  to="/admin"
                  className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-50 text-navy-900 text-xs font-medium hover:bg-navy-100 transition"
                >
                  <ShieldCheck className="w-3.5 h-3.5" /> {t("nav.admin")}
                </Link>
              )}
              <Link
                to="/account"
                className="hidden sm:flex items-center gap-1.5 text-sm text-navy-700 hover:text-navy-900 px-3"
                title={t("account.title")}
              >
                {user.avatar_url ? (
                  <img
                    src={resolveImage(user.avatar_url)}
                    alt=""
                    className="w-6 h-6 rounded-full object-cover"
                  />
                ) : (
                  <UserIcon className="w-4 h-4" />
                )}
                <span className="max-w-[120px] truncate">{user.full_name}</span>
              </Link>
              <button
                onClick={() => {
                  logout();
                  navigate("/");
                }}
                className="w-10 h-10 rounded-lg flex items-center justify-center text-navy-700 hover:bg-navy-50 transition"
                aria-label="Logout"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/login" className="btn-ghost text-sm py-2 px-3">
                {t("nav.login")}
              </Link>
              <Link to="/register" className="btn-primary text-sm py-2 px-4">
                {t("nav.signup")}
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

function MenuItem({ item, depth }: { item: PageMenuItem; depth: number }) {
  const hasChildren = (item.children?.length ?? 0) > 0;

  if (!hasChildren) {
    if (depth === 0) {
      return (
        <NavLink to={`/p/${item.slug}`} className={linkClass}>
          {item.title}
        </NavLink>
      );
    }
    return (
      <Link
        to={`/p/${item.slug}`}
        className="block px-3 py-2 text-sm text-navy-700 hover:bg-navy-50 hover:text-navy-900 rounded-md whitespace-nowrap"
      >
        {item.title}
      </Link>
    );
  }

  if (depth === 0) {
    return (
      <div className="group relative">
        <button className="flex items-center gap-1 text-sm font-medium text-navy-600 hover:text-navy-900 transition">
          {item.title}
          <ChevronDown className="w-3.5 h-3.5 transition-transform group-hover:rotate-180" />
        </button>
        <div className="absolute left-0 top-full pt-2 hidden group-hover:block z-50">
          <div className="min-w-[200px] bg-white rounded-lg shadow-card-hover border border-silver-200 py-1.5 animate-fade-in">
            <Link
              to={`/p/${item.slug}`}
              className="block px-3 py-2 text-sm font-medium text-navy-900 border-b border-silver-100 hover:bg-navy-50"
            >
              {item.title} <span className="text-silver-400 text-xs">(overview)</span>
            </Link>
            {item.children.map((c) => (
              <MenuItem key={c.id} item={c} depth={depth + 1} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="group/sub relative">
      <Link
        to={`/p/${item.slug}`}
        className="flex items-center justify-between gap-3 px-3 py-2 text-sm text-navy-700 hover:bg-navy-50 hover:text-navy-900 whitespace-nowrap"
      >
        {item.title}
        <ChevronDown className="w-3.5 h-3.5 -rotate-90 text-silver-400" />
      </Link>
      <div className="absolute left-full top-0 pl-1.5 hidden group-hover/sub:block z-50">
        <div className="min-w-[200px] bg-white rounded-lg shadow-card-hover border border-silver-200 py-1.5 animate-fade-in">
          {item.children.map((c) => (
            <MenuItem key={c.id} item={c} depth={depth + 1} />
          ))}
        </div>
      </div>
    </div>
  );
}
