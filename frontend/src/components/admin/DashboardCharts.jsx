// Biểu đồ tổng quan quản trị vẽ bằng SVG thuần (không dùng thư viện biểu đồ):
// RevenueChart: doanh thu theo ngày; StatusDonut: tỉ lệ trạng thái đơn; BarList: xếp hạng dạng thanh ngang.
import { useState } from "react";
import { formatCurrency, orderStatusLabel } from "../../utils/formatters";

const STATUS_COLORS = { pending: "#d08a2e", confirmed: "#3f7cc4", shipping: "#7b5cd6", completed: "#2e8b6a", cancelled: "#b5485d" };
const STATUS_ORDER = ["pending", "confirmed", "shipping", "completed", "cancelled"];
const PAYMENT_LABELS = { COD: "Thanh toán khi nhận hàng", BANK_TRANSFER: "Chuyển khoản", ZALOPAY: "ZaloPay" };

const shortMoney = (value) => {
  if (value >= 1e6) return `${(value / 1e6).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} tr`;
  if (value >= 1e3) return `${Math.round(value / 1e3).toLocaleString("vi-VN")} k`;
  return String(value);
};
const dayLabel = (iso) => { const [, m, d] = iso.split("-"); return `${d}/${m}`; };
const niceMax = (value) => {
  if (value <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(value)), n = value / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
};

export function RevenueChart({ days }) {
  const [hover, setHover] = useState(null);
  const W = 640, H = 240, L = 52, R = 12, T = 16, B = 30;
  const max = niceMax(Math.max(...days.map(day => day.revenue), 0));
  const step = (W - L - R) / days.length, bw = Math.min(28, step * 0.62);
  const y = (v) => T + (H - T - B) * (1 - v / max);
  const total = days.reduce((sum, day) => sum + day.revenue, 0), orders = days.reduce((sum, day) => sum + day.orders, 0);
  const active = hover == null ? null : days[hover];
  return <section className="admin-table-card admin-chart-card admin-chart-wide">
    <div className="admin-chart-head"><h3>Doanh thu 14 ngày gần nhất</h3><p>{formatCurrency(total)} · {orders} đơn mới</p></div>
    <div className="admin-chart-hint" aria-live="polite">{active ? <><b>{dayLabel(active.date)}</b>: {formatCurrency(active.revenue)} · {active.orders} đơn mới</> : "Rê chuột lên cột để xem chi tiết từng ngày"}</div>
    <svg viewBox={`0 0 ${W} ${H}`} className="admin-chart-svg" role="img" aria-label="Biểu đồ cột doanh thu theo ngày">
      {[0, 0.25, 0.5, 0.75, 1].map(f => <g key={f}><line x1={L} x2={W - R} y1={y(max * f)} y2={y(max * f)} className="grid" /><text x={L - 8} y={y(max * f) + 4} textAnchor="end" className="axis">{shortMoney(max * f)}</text></g>)}
      {days.map((day, i) => {
        const x = L + step * i + (step - bw) / 2, top = y(day.revenue);
        return <g key={day.date} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onClick={() => setHover(i)}>
          <rect x={L + step * i} y={T} width={step} height={H - T - B} fill="transparent" />
          <rect x={x} y={top} width={bw} height={Math.max(H - B - top, day.revenue ? 2 : 0)} rx="4" className={`bar${hover === i ? " is-active" : ""}`} />
          {(i % 2 === 0 || i === days.length - 1) && <text x={x + bw / 2} y={H - 10} textAnchor="middle" className="axis">{dayLabel(day.date)}</text>}
        </g>;
      })}
      <line x1={L} x2={W - R} y1={H - B} y2={H - B} className="baseline" />
    </svg>
  </section>;
}

export function StatusDonut({ items }) {
  const data = STATUS_ORDER.map(status => ({ status, count: items.find(item => item.status === status)?.count || 0 })).filter(item => item.count > 0);
  const total = data.reduce((sum, item) => sum + item.count, 0);
  const r = 62, c = 2 * Math.PI * r;
  let offset = 0;
  return <section className="admin-table-card admin-chart-card">
    <div className="admin-chart-head"><h3>Đơn hàng theo trạng thái</h3><p>{total} đơn</p></div>
    {total ? <div className="admin-donut">
      <svg viewBox="0 0 160 160" role="img" aria-label="Biểu đồ tròn đơn hàng theo trạng thái">
        <circle cx="80" cy="80" r={r} fill="none" stroke="#f1e6ea" strokeWidth="22" />
        {data.map(item => { const len = (item.count / total) * c; const el = <circle key={item.status} cx="80" cy="80" r={r} fill="none" stroke={STATUS_COLORS[item.status]} strokeWidth="22" strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-offset} transform="rotate(-90 80 80)"><title>{`${orderStatusLabel[item.status]}: ${item.count}`}</title></circle>; offset += len; return el; })}
        <text x="80" y="78" textAnchor="middle" className="donut-total">{total}</text><text x="80" y="96" textAnchor="middle" className="donut-sub">đơn hàng</text>
      </svg>
      <ul className="admin-chart-legend">{data.map(item => <li key={item.status}><i style={{ background: STATUS_COLORS[item.status] }} /><span>{orderStatusLabel[item.status]}</span><b>{item.count}</b><small>{Math.round(item.count * 100 / total)}%</small></li>)}</ul>
    </div> : <div className="empty">Chưa có đơn hàng</div>}
  </section>;
}

export function BarList({ title, note, rows, color = "#7a3b5e" }) {
  const max = Math.max(...rows.map(row => row.value), 1);
  return <section className="admin-table-card admin-chart-card">
    <div className="admin-chart-head"><h3>{title}</h3>{note && <p>{note}</p>}</div>
    {rows.length ? <ul className="admin-barlist">{rows.map(row => <li key={row.label}>
      <div className="admin-barlist-label"><span title={row.label}>{row.label}</span><b>{row.display}</b></div>
      <div className="admin-barlist-track"><div style={{ width: `${(row.value / max) * 100}%`, background: color }} /></div>
    </li>)}</ul> : <div className="empty">Chưa có dữ liệu</div>}
  </section>;
}

export default function DashboardCharts({ charts }) {
  if (!charts) return null;
  const payments = charts.byPayment.map(item => ({ label: PAYMENT_LABELS[item.method] || item.method, value: item.count, display: `${item.count} đơn` }));
  const products = charts.topProducts.map(item => ({ label: item.name, value: item.quantity, display: `${item.quantity} sp` }));
  return <div className="admin-chart-grid">
    <RevenueChart days={charts.days} />
    <StatusDonut items={charts.byStatus} />
    <BarList title="Sản phẩm bán chạy" note="Theo số lượng, không tính đơn đã hủy" rows={products} color="#7a3b5e" />
    <BarList title="Phương thức thanh toán" note="Không tính đơn đã hủy" rows={payments} color="#2f6f5e" />
  </div>;
}
