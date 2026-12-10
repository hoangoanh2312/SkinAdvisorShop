import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import MainLayout from "../layouts/MainLayout";
import AdminLayout from "../layouts/AdminLayout";
import Home from "../pages/HomePage";
import Products from "../pages/Products";
import ProductDetail from "../pages/ProductDetail";
import SkinAdvisor from "../pages/SkinAdvisor";
import SkinAnalysis from "../pages/SkinAnalysis";
import Login from "../pages/Login";
import Register from "../pages/Register";
import ForgotPassword from "../pages/ForgotPassword";
import ResetPassword from "../pages/ResetPassword";
import VerifyEmail from "../pages/VerifyEmail";
import Cart from "../pages/Cart";
import Checkout from "../pages/Checkout";
import Profile from "../pages/Profile";
import Orders from "../pages/Orders";
import NotFound from "../pages/NotFound";
const Dashboard = lazy(() => import("../pages/admin/Dashboard"));
const InventoryAdmin = lazy(() => import("../pages/admin/InventoryAdmin"));
const ReturnsAdmin = lazy(() => import("../pages/admin/ReturnsAdmin"));
const ReportsAdmin = lazy(() => import("../pages/admin/ReportsAdmin"));
const AuditAdmin = lazy(() => import("../pages/admin/AuditAdmin"));
const ReadinessAdmin = lazy(() => import("../pages/admin/ReadinessAdmin"));
const LaunchReadinessAdmin = lazy(() => import("../pages/admin/LaunchReadinessAdmin"));
const ProductsAdmin = lazy(() => import("../pages/admin/ProductsAdmin"));
const ProductForm = lazy(() => import("../pages/admin/ProductForm"));
const CategoriesAdmin = lazy(() => import("../pages/admin/CategoriesAdmin"));
const OrdersAdmin = lazy(() => import("../pages/admin/OrdersAdmin"));
const OrderAdminDetail = lazy(() => import("../pages/admin/OrderAdminDetail"));
const UsersAdmin = lazy(() => import("../pages/admin/UsersAdmin"));
const VouchersAdmin = lazy(() => import("../pages/admin/VouchersAdmin"));
const BrandsAdmin = lazy(() => import("../pages/admin/BrandsAdmin"));
const NewsletterAdmin = lazy(() => import("../pages/admin/NewsletterAdmin"));
import UnsubscribePage from "../pages/UnsubscribePage";
import ContactPage from "../pages/ContactPage";
import VouchersPage from "../pages/VouchersPage";
const ContactAdmin = lazy(() => import("../pages/admin/ContactAdmin"));
import OrderDetail from "../pages/OrderDetail";
import PaymentResult from "../pages/PaymentResult";
import BankTransfer from "../pages/BankTransfer";
import Wishlist from "../pages/Wishlist";
import { AboutPage, CommitmentsPage, FaqPage, ShippingReturnsPage } from "../pages/InfoPages";
import { AdminRoute, CustomerRoute, ProtectedRoute } from "../components/common/RouteGuards";
// Tối ưu tải trang: các trang quản trị được tách thành file JS riêng (React.lazy + import động).
// Khách hàng không bao giờ phải tải mã của khu vực admin; admin chỉ tải trang nào mở trang đó.
// Suspense hiện chữ "Đang tải..." (cùng kiểu .admin-state của các trang admin) trong lúc tải file.
const adminPage = (page) => <Suspense fallback={<div className="admin-state">Đang tải...</div>}>{page}</Suspense>;

// Bản đồ đường dẫn của toàn bộ web.
// - MainLayout: khung trang khách (header, footer). AdminLayout: khung trang quản trị (menu bên trái).
// - ProtectedRoute: phải đăng nhập. CustomerRoute: phải là khách hàng (admin không mua hàng).
//   AdminRoute: phải có vai trò admin.
// Lưu ý khi bảo vệ: chặn ở frontend chỉ để giao diện hợp lý; quyền thật được backend kiểm tra
// lại bằng JWT + vai trò (backend/middleware/authMiddleware.js), gọi thẳng API cũng không vượt qua được.
export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/products" element={<Products />} />
        <Route path="/products/:id" element={<ProductDetail />} />
        <Route path="/skin-advisor" element={<SkinAdvisor />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/payment/result" element={<PaymentResult />} />
        <Route path="/giao-hang-doi-tra" element={<ShippingReturnsPage />} />
        <Route path="/cau-hoi-thuong-gap" element={<FaqPage />} />
        <Route path="/cau-chuyen" element={<AboutPage />} />
        <Route path="/cam-ket" element={<CommitmentsPage />} />
        <Route path="/huy-nhan-ban-tin" element={<UnsubscribePage />} />
        <Route path="/lien-he" element={<ContactPage />} />
        <Route path="/ma-giam-gia" element={<VouchersPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/profile" element={<Profile />} />
          <Route path="/skin-analysis" element={<SkinAnalysis />} />
        </Route>
        <Route element={<CustomerRoute />}>
          <Route path="/wishlist" element={<Wishlist />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/orders/:id" element={<OrderDetail />} />
          <Route path="/payment/bank-transfer/:orderId" element={<BankTransfer />} />
        </Route>
      </Route>
      <Route element={<AdminRoute />}>
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={adminPage(<Dashboard />)} />
        <Route path="products" element={adminPage(<ProductsAdmin />)} />
        <Route path="products/new" element={adminPage(<ProductForm />)} />
        <Route path="products/:id/edit" element={adminPage(<ProductForm />)} />
        <Route path="categories" element={adminPage(<CategoriesAdmin />)} />
        <Route path="brands" element={adminPage(<BrandsAdmin />)} />
        <Route path="orders" element={adminPage(<OrdersAdmin />)} />
        <Route path="orders/:id" element={adminPage(<OrderAdminDetail />)} />
        <Route path="users" element={adminPage(<UsersAdmin />)} />
        <Route path="vouchers" element={adminPage(<VouchersAdmin />)} />
        <Route path="newsletter" element={adminPage(<NewsletterAdmin />)} />
        <Route path="contact" element={adminPage(<ContactAdmin />)} />
        <Route path="inventory" element={adminPage(<InventoryAdmin />)} />
        <Route path="returns" element={adminPage(<ReturnsAdmin />)} />
        <Route path="reports" element={adminPage(<ReportsAdmin />)} />
        <Route path="audit" element={adminPage(<AuditAdmin />)} />
        <Route path="readiness" element={adminPage(<ReadinessAdmin />)} />
        <Route path="launch-readiness" element={adminPage(<LaunchReadinessAdmin />)} />
      </Route>
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
