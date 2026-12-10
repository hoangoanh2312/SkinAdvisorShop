// Tổng quan quản trị: số liệu chính (doanh thu, đơn hàng, khách hàng, tồn kho thấp) và biểu đồ.
import { useCallback, useEffect, useState } from "react";
import axiosClient from "../../api/axiosClient";
import { Link } from "react-router-dom";
import DashboardCharts from "../../components/admin/DashboardCharts";
import { displayOrderCode, formatCurrency, formatDate, orderStatusLabel } from "../../utils/formatters";

export default function Dashboard() {
  const [data, setData] = useState(null), [error, setError] = useState("");
  const load = useCallback(async () => {
    try { const response = await axiosClient.get("/admin/dashboard/summary", { sessionProtected: true }); setData(response.data.data); setError(""); }
    catch (requestError) { setError(requestError.response?.data?.message || "Không thể tải tổng quan"); }
  }, []);
  useEffect(() => { load(); }, [load]);
  if (error) return <div className="admin-state error" role="alert"><p>{error}</p><button onClick={load}>Thử lại</button></div>;
  if (!data) return <div className="admin-state">Đang tải tổng quan...</div>;
  const stats = [
    ["Sản phẩm đang bán", data.activeProducts], ["Danh mục đang hoạt động", data.activeCategories],
    ["Thương hiệu đang hoạt động", data.activeBrands], ["Khách hàng đang hoạt động", data.activeCustomers],
    ["Tổng đơn hàng", data.totalOrders], ["Đơn chờ xử lý", data.pendingOrders],
    ["Đơn hoàn thành", `${data.completedOrders ?? 0} đơn · ${formatCurrency(data.completedTotal)}`],
    ["Doanh thu ghi nhận", formatCurrency(data.revenue)],
  ];
  const gapOrders = (data.completedOrders ?? 0) - (data.earnedOrders ?? 0);
  return <>
    <section className="admin-table-card admin-operation-card"><h3>Vận hành cửa hàng</h3><div className="admin-operation-toolbar"><Link className="btn btn-light btn-small" to="/admin/inventory">Kho hàng</Link><Link className="btn btn-light btn-small" to="/admin/returns">Trả hàng</Link><Link className="btn btn-light btn-small" to="/admin/reports">Báo cáo doanh thu</Link><Link className="btn btn-light btn-small" to="/admin/readiness">Rà soát dữ liệu AI</Link><Link className="btn btn-light btn-small" to="/admin/launch-readiness">Sẵn sàng vận hành</Link></div></section>
    <div className="stat-grid">{stats.map(([label, value]) => <article key={label}><div><small>{label}</small><strong>{value}</strong></div></article>)}</div>
    {gapOrders > 0 && <p className="admin-revenue-note" role="note">Có {gapOrders} đơn hoàn thành không được tính doanh thu ({formatCurrency((data.completedTotal || 0) - (data.revenue || 0))}), do đã hoàn tiền hoặc chưa xác nhận đã nhận tiền. Xem chi tiết ở <Link to="/admin/reports">Báo cáo doanh thu</Link></p>}
    <DashboardCharts charts={data.charts} />
    <div className="admin-grid">
      <section className="admin-table-card"><div className="table-title"><h3>Đơn hàng gần đây</h3></div>{data.recentOrders.length ? <table><thead><tr><th>Mã đơn</th><th>Khách hàng</th><th>Ngày</th><th>Tổng</th><th>Trạng thái</th></tr></thead><tbody>{data.recentOrders.map(order => <tr key={order._id}><td>{displayOrderCode(order)}</td><td>{order.user?.fullName || "—"}</td><td>{formatDate(order.createdAt)}</td><td>{formatCurrency(order.total)}</td><td>{orderStatusLabel[order.orderStatus]}</td></tr>)}</tbody></table> : <div className="empty">Chưa có đơn hàng</div>}</section>
      <section className="admin-table-card"><div className="table-title"><h3>Sắp hết hàng</h3></div>{data.lowStock.length ? data.lowStock.map(variant => <div className="admin-stock-row" key={variant._id}><span><strong>{variant.product?.name || variant.sku}</strong><small>{variant.sku}</small></span><b>{variant.stock}</b></div>) : <div className="empty">Không có sản phẩm sắp hết hàng</div>}</section>
    </div>
  </>;
}
