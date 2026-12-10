// Khung trang quản trị: thanh bên điều hướng, lời chào quản trị viên, vùng nội dung (Outlet).
// Thanh bên gom 15 mục thành 4 nhóm thu gọn được cho đỡ rối; nhóm chứa trang đang mở luôn mở sẵn,
// các nhóm khác bấm tiêu đề để mở/đóng. Màn hình hẹp (≤ 800px) vẫn hiện thành một hàng cuộn ngang.
import {
  BadgeCheck, ChartNoAxesCombined, ChevronDown, ChevronLeft, ClipboardCheck, ClipboardList, Inbox, LayoutDashboard,
  Newspaper, Package, Rocket, RotateCcw, Shapes, ShieldCheck, TicketPercent, Users, Warehouse,
} from "lucide-react";
import { useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import BrandLogo from "../components/layout/BrandLogo";

const GROUPS = [
  { key: "sales", label: "Bán hàng", links: [["/admin/orders", ClipboardList, "Đơn hàng"], ["/admin/returns", RotateCcw, "Trả hàng"], ["/admin/users", Users, "Khách hàng"], ["/admin/vouchers", TicketPercent, "Mã giảm giá"]] },
  { key: "catalog", label: "Sản phẩm & kho", links: [["/admin/products", Package, "Sản phẩm"], ["/admin/categories", Shapes, "Danh mục"], ["/admin/brands", BadgeCheck, "Thương hiệu"], ["/admin/inventory", Warehouse, "Kho hàng"]] },
  { key: "contact", label: "Liên lạc", links: [["/admin/contact", Inbox, "Tin nhắn"], ["/admin/newsletter", Newspaper, "Bản tin"]] },
  { key: "system", label: "Hệ thống", links: [["/admin/reports", ChartNoAxesCombined, "Báo cáo"], ["/admin/readiness", ClipboardCheck, "Dữ liệu AI"], ["/admin/launch-readiness", Rocket, "Sẵn sàng vận hành"], ["/admin/audit", ShieldCheck, "Nhật ký"]] },
];

const navItem = ([to, Icon, label]) => <NavLink key={to} to={to} end={to === "/admin"}><Icon size={19} />{label}</NavLink>;

export default function AdminLayout() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [opened, setOpened] = useState(() => new Set()); // nhóm người dùng tự mở thêm
  const initials = user?.fullName?.split(/\s+/).filter(Boolean).slice(-2).map((part) => part[0]).join("").toUpperCase() || "SA";
  // Nhóm chứa trang hiện tại (so khớp đầu đường dẫn, VD /admin/products/123/edit thuộc "Sản phẩm")
  const isActiveGroup = (group) => group.links.some(([to]) => pathname === to || pathname.startsWith(`${to}/`));
  const toggle = (key) => setOpened((current) => { const next = new Set(current); if (next.has(key)) next.delete(key); else next.add(key); return next; });

  return <div className="admin-shell">
    <aside className="admin-sidebar">
      <BrandLogo light />
      <div className="admin-label">TRANG QUẢN TRỊ</div>
      <nav>
        {navItem(["/admin", LayoutDashboard, "Tổng quan"])}
        {GROUPS.map((group) => {
          const active = isActiveGroup(group), open = active || opened.has(group.key);
          return <div key={group.key} className={`admin-nav-group ${open ? "is-open" : ""} ${active ? "is-active" : ""}`}>
            <button type="button" className="admin-nav-head" aria-expanded={open} onClick={() => !active && toggle(group.key)}>
              {group.label}<ChevronDown size={15} aria-hidden="true" />
            </button>
            <div className="admin-nav-links">{group.links.map(navItem)}</div>
          </div>;
        })}
      </nav>
      <NavLink to="/"><ChevronLeft size={18} /> Về cửa hàng</NavLink>
    </aside>
    <section className="admin-content">
      <header>
        <div><span className="eyebrow">QUẢN TRỊ sandwich beauty</span><h2>Xin chào, {user?.fullName || "Quản trị viên"}</h2></div>
        <div className="admin-avatar" title={user?.email}>{initials}</div>
      </header>
      <Outlet />
    </section>
  </div>;
}
