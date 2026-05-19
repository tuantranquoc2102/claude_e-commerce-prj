import { Navigate, Outlet, Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Users,
  Folder,
  Tag as TagIcon,
  PanelBottom,
  FileText,
  HelpCircle,
  Home as HomeIcon,
  Newspaper,
} from "lucide-react";
import { useAuth } from "@/store/auth";

export default function AdminRoute() {
  const { token, user } = useAuth();
  const location = useLocation();

  if (!token) return <Navigate to="/login" replace />;
  if (!user) return null;
  if (!user.is_admin) return <Navigate to="/" replace />;

  const links = [
    { to: "/admin", label: "Dashboard", icon: LayoutDashboard },
    { to: "/admin/products", label: "Products", icon: Package },
    { to: "/admin/categories", label: "Categories", icon: Folder },
    { to: "/admin/tags", label: "Tags", icon: TagIcon },
    { to: "/admin/orders", label: "Orders", icon: ShoppingBag },
    { to: "/admin/users", label: "Users", icon: Users },
    { to: "/admin/pages", label: "Pages", icon: FileText },
    { to: "/admin/faq", label: "FAQ", icon: HelpCircle },
    { to: "/admin/blog", label: "Blog", icon: Newspaper },
    { to: "/admin/home", label: "Home page", icon: HomeIcon },
    { to: "/admin/footer", label: "Footer", icon: PanelBottom },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid lg:grid-cols-[220px_1fr] gap-8">
      <aside className="lg:sticky lg:top-20 self-start">
        <div className="card p-3">
          <p className="text-xs uppercase tracking-wider text-silver-500 px-3 py-2">
            Admin Panel
          </p>
          <nav className="flex flex-col gap-0.5">
            {links.map(({ to, label, icon: Icon }) => {
              const active =
                location.pathname === to ||
                (to !== "/admin" && location.pathname.startsWith(to));
              return (
                <Link
                  key={to}
                  to={to}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition ${
                    active
                      ? "bg-navy-900 text-white"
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
