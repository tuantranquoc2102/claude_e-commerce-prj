import { useEffect } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/Layout";
import Home from "./pages/Home";
import Products from "./pages/Products";
import ProductDetail from "./pages/ProductDetail";
import CartPage from "./pages/Cart";
import Checkout from "./pages/Checkout";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Orders from "./pages/Orders";
import AccountLayout from "./components/AccountLayout";
import AccountProfile from "./pages/account/Profile";
import AccountAddresses from "./pages/account/Addresses";
import AccountBank from "./pages/account/BankAccounts";
import AccountPassword from "./pages/account/Password";
import AccountPreferences from "./pages/account/Preferences";
import AccountDanger from "./pages/account/DangerZone";
import OrderSuccess from "./pages/OrderSuccess";
import MomoReturn from "./pages/MomoReturn";
import PageView from "./pages/PageView";
import FAQ from "./pages/FAQ";
import Blog from "./pages/Blog";
import BlogPostPage from "./pages/BlogPost";
import VerifyEmail from "./pages/VerifyEmail";
import AdminDashboard from "./pages/admin/Dashboard";
import AdminProducts from "./pages/admin/Products";
import AdminCategories from "./pages/admin/Categories";
import AdminTags from "./pages/admin/Tags";
import AdminOrders from "./pages/admin/Orders";
import AdminUsers from "./pages/admin/Users";
import AdminFooter from "./pages/admin/Footer";
import AdminPages from "./pages/admin/Pages";
import AdminFAQ from "./pages/admin/FAQ";
import AdminBlog from "./pages/admin/Blog";
import AdminHome from "./pages/admin/Home";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminRoute from "./components/AdminRoute";
import { useAuth } from "./store/auth";
import { useCart } from "./store/cart";

export default function App() {
  const { token, user, loadUser } = useAuth();
  const refreshCart = useCart((s) => s.refresh);
  const resetCart = useCart((s) => s.reset);

  useEffect(() => {
    if (token) {
      loadUser();
    } else {
      resetCart();
    }
  }, [token, loadUser, resetCart]);

  useEffect(() => {
    if (user) refreshCart();
  }, [user, refreshCart]);

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/products" element={<Products />} />
        <Route path="/products/:slug" element={<ProductDetail />} />
        <Route path="/p/:slug" element={<PageView />} />
        <Route path="/faq" element={<FAQ />} />
        <Route path="/blog" element={<Blog />} />
        <Route path="/blog/:slug" element={<BlogPostPage />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/checkout/success" element={<OrderSuccess />} />
          <Route path="/checkout/momo-return" element={<MomoReturn />} />
        </Route>
        <Route element={<AccountLayout />}>
          <Route path="/account" element={<AccountProfile />} />
          <Route path="/account/addresses" element={<AccountAddresses />} />
          <Route path="/account/bank" element={<AccountBank />} />
          <Route path="/account/password" element={<AccountPassword />} />
          <Route path="/account/preferences" element={<AccountPreferences />} />
          <Route path="/account/danger" element={<AccountDanger />} />
        </Route>
        <Route element={<AdminRoute />}>
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/products" element={<AdminProducts />} />
          <Route path="/admin/categories" element={<AdminCategories />} />
          <Route path="/admin/tags" element={<AdminTags />} />
          <Route path="/admin/orders" element={<AdminOrders />} />
          <Route path="/admin/users" element={<AdminUsers />} />
          <Route path="/admin/footer" element={<AdminFooter />} />
          <Route path="/admin/pages" element={<AdminPages />} />
          <Route path="/admin/faq" element={<AdminFAQ />} />
          <Route path="/admin/blog" element={<AdminBlog />} />
          <Route path="/admin/home" element={<AdminHome />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
