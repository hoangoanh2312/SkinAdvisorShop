import { useCallback, useEffect, useState } from "react";
import axiosClient from "../../api/axiosClient";
import { useAuth } from "../../contexts/AuthContext";

const money = (value) => `${Number(value || 0).toLocaleString("vi-VN")}đ`;
export const voucherHeadline = (voucher) => voucher.discountType === "percent" ? `Giảm ${voucher.discountValue}%` : `Giảm ${money(voucher.discountValue)}`;
export const voucherLines = (voucher) => [
  voucher.discountType === "percent" && voucher.maxDiscount ? `Giảm tối đa ${money(voucher.maxDiscount)}` : null,
  `Đơn tối thiểu ${money(voucher.minOrderValue)}`,
].filter(Boolean);
export const formatExpiry = (value) => new Date(value).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
export const daysLeft = (value, now = Date.now()) => Math.ceil((new Date(value).getTime() - now) / 86400000);
export const STATUS_LABEL = { expired: "Đã hết hạn", used_up: "Đã hết lượt", used_by_me: "Bạn đã dùng hết lượt", inactive: "Ngừng áp dụng", upcoming: "Chưa đến ngày dùng" };
// Số tiền giảm dự kiến cho một giá trị đơn, null nếu chưa đủ điều kiện
export const previewDiscount = (voucher, orderValue) => {
  if (voucher.status && voucher.status !== "available") return null;
  if (orderValue < voucher.minOrderValue) return null;
  let discount = voucher.discountType === "percent" ? orderValue * voucher.discountValue / 100 : voucher.discountValue;
  if (voucher.maxDiscount != null) discount = Math.min(discount, voucher.maxDiscount);
  return Math.min(Math.round(discount), orderValue);
};

// Danh sách mã công khai + ví mã của khách đang đăng nhập
export function useVoucherWallet() {
  const { isAuthenticated, user } = useAuth();
  const [publicList, setPublicList] = useState([]);
  const [saved, setSaved] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const isCustomer = isAuthenticated && user?.role !== "admin";
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [pub, mine] = await Promise.all([
        axiosClient.get("/vouchers/public"),
        isCustomer ? axiosClient.get("/vouchers/saved", { sessionProtected: true }) : Promise.resolve(null),
      ]);
      setPublicList(pub.data.data.vouchers || []);
      setSaved(mine?.data?.data?.vouchers || []);
    } catch (requestError) { setError(requestError.response?.data?.message || "Không thể tải mã giảm giá"); }
    finally { setLoading(false); }
  }, [isCustomer]);
  useEffect(() => { load(); }, [load]);
  const savedIds = new Set(saved.map((voucher) => String(voucher._id)));
  const toggleSave = async (voucher) => {
    const id = String(voucher._id);
    if (savedIds.has(id)) {
      setSaved((list) => list.filter((item) => String(item._id) !== id));
      try { await axiosClient.delete(`/vouchers/${id}/save`, { sessionProtected: true }); } catch { load(); }
    } else {
      setSaved((list) => [...list, { ...voucher, usedByMe: 0 }]);
      try { await axiosClient.post(`/vouchers/${id}/save`, {}, { sessionProtected: true }); }
      catch (requestError) { setError(requestError.response?.data?.message || "Không thể lưu mã"); load(); }
    }
  };
  return { publicList, saved, savedIds, loading, error, reload: load, toggleSave, isCustomer, isAuthenticated };
}

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; }
  catch {
    const area = document.createElement("textarea"); area.value = text; area.style.position = "fixed"; area.style.opacity = "0";
    document.body.appendChild(area); area.select();
    let ok = false; try { ok = document.execCommand("copy"); } catch { ok = false; }
    area.remove(); return ok;
  }
}
