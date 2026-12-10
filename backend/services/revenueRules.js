// Quy tắc ghi nhận doanh thu dùng chung cho Tổng quan, Báo cáo và lệnh kiểm tra
// Doanh thu = đơn đã hoàn thành, đã thu tiền (COD coi như thu khi giao xong), không bị hoàn tiền
// Ngày ghi nhận = ngày hoàn thành đơn theo giờ Việt Nam

const VN_TZ = "+07:00";
const isEarned = (order) => order.orderStatus === "completed"
  && !["refunded", "failed"].includes(order.paymentStatus)
  && (order.paymentStatus === "paid" || order.paymentMethod === "COD");

// Lý do một đơn hoàn thành KHÔNG được tính doanh thu, null nếu được tính
const exclusionReason = (order) => {
  if (order.orderStatus !== "completed") return "not_completed";
  if (order.paymentStatus === "refunded") return "refunded";
  if (order.paymentStatus === "failed") return "payment_failed";
  if (order.paymentStatus !== "paid" && order.paymentMethod !== "COD") return "payment_unconfirmed";
  return null;
};

const earnedMatch = {
  orderStatus: "completed",
  paymentStatus: { $nin: ["refunded", "failed"] },
  $or: [{ paymentStatus: "paid" }, { paymentMethod: "COD" }],
};

// Ngày ghi nhận: completedAt; đơn cũ chưa có thì lấy updatedAt (lần cập nhật cuối, thường là lúc hoàn thành)
const recognizedAtExpr = { $ifNull: ["$completedAt", "$updatedAt"] };

// Khoảng ngày theo giờ Việt Nam: từ 00:00 ngày đầu đến hết 23:59 ngày cuối
const vnDayRange = (from, to) => {
  const start = new Date(`${from}T00:00:00.000${VN_TZ}`);
  const end = new Date(`${to}T00:00:00.000${VN_TZ}`);
  end.setUTCDate(end.getUTCDate() + 1);
  return { start, end };
};
const vnToday = (now = new Date()) => new Date(now.getTime() + 7 * 3600000).toISOString().slice(0, 10);

module.exports = { VN_TZ, isEarned, exclusionReason, earnedMatch, recognizedAtExpr, vnDayRange, vnToday };
