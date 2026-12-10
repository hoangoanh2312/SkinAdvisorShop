// Trang Ưu đãi: danh sách mã giảm giá đang hiệu lực, khách lưu mã để dùng ở bước thanh toán.
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Ticket } from "lucide-react";
import VoucherTicket from "../components/voucher/VoucherTicket";
import { useVoucherWallet } from "../components/voucher/voucherUtils";

export default function VouchersPage() {
  const { publicList, saved, savedIds, loading, error, reload, toggleSave, isCustomer, isAuthenticated } = useVoucherWallet();
  const [tab, setTab] = useState("all");
  const navigate = useNavigate();
  const location = useLocation();
  const onToggleSave = (voucher) => {
    if (!isAuthenticated) { navigate("/login", { state: { from: location.pathname } }); return; }
    toggleSave(voucher);
  };
  const list = tab === "saved" ? saved : publicList;
  return <main className="container vc-page">
    <section className="vc-intro">
      <span className="eyebrow">Ưu đãi</span>
      <h1>Mã giảm giá</h1>
      <p>Lưu mã vào ví để dùng nhanh ở bước thanh toán, hoặc sao chép mã rồi dán vào ô "Mã giảm giá"</p>
    </section>
    <div className="vc-tabs" role="tablist">
      <button type="button" role="tab" aria-selected={tab === "all"} className={tab === "all" ? "active" : ""} onClick={() => setTab("all")}>Đang có ({publicList.length})</button>
      <button type="button" role="tab" aria-selected={tab === "saved"} className={tab === "saved" ? "active" : ""} onClick={() => setTab("saved")}>Ví của tôi ({saved.length})</button>
    </div>
    {error && <div className="vc-state error" role="alert">{error} <button type="button" onClick={reload}>Thử lại</button></div>}
    {loading ? <div className="vc-grid">{[0, 1, 2, 3].map((key) => <div className="vc-ticket vc-skeleton" key={key} />)}</div>
      : tab === "saved" && !isCustomer ? <div className="vc-empty"><Ticket /><p>Đăng nhập để lưu mã giảm giá vào ví</p><Link className="btn btn-dark" to="/login" state={{ from: location.pathname }}>Đăng nhập</Link></div>
      : list.length ? <div className="vc-grid">{list.map((voucher) => <VoucherTicket key={voucher._id} voucher={voucher} saved={savedIds.has(String(voucher._id))} onToggleSave={onToggleSave} onUse={() => navigate("/cart")} useLabel="Dùng ngay" />)}</div>
      : <div className="vc-empty"><Ticket /><p>{tab === "saved" ? "Bạn chưa lưu mã nào" : "Hiện chưa có mã giảm giá, bạn quay lại sau nhé"}</p>{tab === "saved" && publicList.length > 0 && <button type="button" className="btn btn-dark" onClick={() => setTab("all")}>Xem mã đang có</button>}</div>}
  </main>;
}
