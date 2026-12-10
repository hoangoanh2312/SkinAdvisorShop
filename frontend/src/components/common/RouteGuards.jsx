import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";

// Bộ "gác cổng" cho các nhóm trang (dùng trong routes/AppRoutes.jsx).
// Trong lúc đang khôi phục phiên đăng nhập thì hiện thông báo chờ, tránh đá người dùng về /login nhầm.
// Đây chỉ là lớp giao diện; backend vẫn kiểm tra JWT + vai trò cho từng API.
const LoadingState = ({ admin = false }) => (
  <div className="container empty">
    <p>{admin ? "Đang kiểm tra quyền truy cập..." : "Đang kiểm tra phiên đăng nhập..."}</p>
  </div>
);

// Chỉ cần đăng nhập (mọi vai trò). Chưa đăng nhập -> sang /login, nhớ trang cũ để quay lại sau.
export function ProtectedRoute() {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();
  if (loading) return <LoadingState />;
  return isAuthenticated ? <Outlet /> : <Navigate to="/login" replace state={{ from: location.pathname }} />;
}

// Chỉ quản trị viên đang hoạt động. Không phải admin -> về trang chủ.
export function AdminRoute() {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();
  if (loading) return <LoadingState admin />;
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return user?.role === "admin" && user.isActive !== false ? <Outlet /> : <Navigate to="/" replace />;
}

// Chỉ khách hàng (giỏ hàng, thanh toán, đơn hàng). Admin vào nhầm -> chuyển sang trang quản lý đơn.
export function CustomerRoute() {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();
  if (loading) return <LoadingState />;
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (user?.role === "admin") return <Navigate to="/admin/orders" replace />;
  return user?.role === "customer" && user.isActive !== false ? <Outlet /> : <Navigate to="/" replace />;
}
