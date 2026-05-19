import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/store/auth";

export default function ProtectedRoute() {
  const { token, user, loading } = useAuth();
  const location = useLocation();

  if (!token) return <Navigate to="/login" state={{ from: location }} replace />;
  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-navy-500">
        Loading...
      </div>
    );
  }
  if (!user) return null;
  return <Outlet />;
}
