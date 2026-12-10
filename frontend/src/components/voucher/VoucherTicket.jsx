// Thẻ mã giảm giá hình vé: lưu mã, dùng ngay, và hộp thoại xem điều kiện áp dụng (ConditionModal).
import { useEffect, useState } from "react";
import { BadgePercent, Check, Copy, Bookmark, BookmarkCheck, X } from "lucide-react";
import { STATUS_LABEL, copyText, daysLeft, formatExpiry, voucherHeadline, voucherLines } from "./voucherUtils";

function ConditionModal({ voucher, onClose }) {
  useEffect(() => { const onKey = (event) => { if (event.key === "Escape") onClose(); }; window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey); }, [onClose]);
  return <div className="vc-modal-backdrop" role="presentation" onClick={onClose}>
    <div className="vc-modal" role="dialog" aria-modal="true" aria-label={`Điều kiện mã ${voucher.code}`} onClick={(event) => event.stopPropagation()}>
      <button type="button" className="vc-modal-close" aria-label="Đóng" onClick={onClose}><X /></button>
      <span className="vc-modal-code">{voucher.code}</span>
      <h3>{voucherHeadline(voucher)}</h3>
      {voucher.description && <p>{voucher.description}</p>}
      <ul>
        {voucherLines(voucher).map((line) => <li key={line}>{line}</li>)}
        <li>Hiệu lực từ {formatExpiry(voucher.startDate)} đến hết {formatExpiry(voucher.endDate)}</li>
        {voucher.perUserLimit != null && <li>Mỗi tài khoản dùng tối đa {voucher.perUserLimit} lần</li>}
        {voucher.remaining != null && <li>Còn {voucher.remaining} lượt cho toàn bộ khách hàng</li>}
        <li>Áp dụng cho sản phẩm đang bán trên website, mỗi đơn dùng một mã</li>
        <li>Nhập mã ở bước "Mã giảm giá" trên trang thanh toán</li>
      </ul>
    </div>
  </div>;
}

export default function VoucherTicket({ voucher, saved, onToggleSave, onUse, useLabel = "Dùng ngay", compact = false, note }) {
  const [copied, setCopied] = useState(false);
  const [showCondition, setShowCondition] = useState(false);
  const unavailable = voucher.status && voucher.status !== "available";
  const left = daysLeft(voucher.endDate);
  const copy = async () => { if (await copyText(voucher.code)) { setCopied(true); setTimeout(() => setCopied(false), 1800); } };
  return <article className={`vc-ticket ${compact ? "is-compact" : ""} ${unavailable ? "is-off" : ""}`}>
    <div className="vc-stub" aria-hidden="true"><BadgePercent /><span>sandwich beauty</span><small>Ưu đãi</small></div>
    <div className="vc-body">
      <div className="vc-head"><h3>{voucherHeadline(voucher)}</h3>{!unavailable && left <= 3 && <span className="vc-tag">Sắp hết hạn</span>}{voucher.remaining != null && voucher.remaining <= 20 && !unavailable && <span className="vc-tag soft">Còn {voucher.remaining} lượt</span>}</div>
      {voucherLines(voucher).map((line) => <p key={line}>{line}</p>)}
      <p className="vc-expiry">HSD: {formatExpiry(voucher.endDate)} <button type="button" className="vc-link" onClick={() => setShowCondition(true)}>Điều kiện</button></p>
      <p className="vc-code">Mã: <strong>{voucher.code}</strong></p>
      {note && <p className="vc-note">{note}</p>}
      {unavailable ? <p className="vc-status">{STATUS_LABEL[voucher.status]}</p> : <div className="vc-actions">
        {onUse && <button type="button" className="vc-btn solid" onClick={() => onUse(voucher)}>{useLabel}</button>}
        {onToggleSave && <button type="button" className={`vc-btn ${saved ? "is-on" : ""}`} aria-pressed={Boolean(saved)} onClick={() => onToggleSave(voucher)}>{saved ? <BookmarkCheck /> : <Bookmark />}{saved ? "Đã lưu" : "Lưu lại"}</button>}
        <button type="button" className={`vc-btn ${copied ? "is-on" : ""}`} onClick={copy}>{copied ? <Check /> : <Copy />}{copied ? "Đã chép" : "Sao chép"}</button>
      </div>}
    </div>
    {showCondition && <ConditionModal voucher={voucher} onClose={() => setShowCondition(false)} />}
  </article>;
}
