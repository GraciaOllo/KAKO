import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";

// Route parente : réservée aux administrateurs (à placer à l'intérieur de ProtectedRoute)
function AdminRoute() {
  const { user } = useAuth();
  if (user?.role !== "ADMIN") return <Navigate to="/" replace />;
  return <Outlet />;
}

export default AdminRoute;
