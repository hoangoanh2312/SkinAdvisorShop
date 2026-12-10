/**
 * Đối chiếu doanh thu với đơn hoàn thành
 *
 *   npm run revenue:check   -> chỉ đọc: liệt kê đơn hoàn thành không được tính doanh thu và lý do
 *   npm run revenue:confirm-transfer -- MA1 MA2 ...
 *                           -> xác nhận ĐÃ NHẬN chuyển khoản cho các đơn hoàn thành được liệt kê
 *                              (chỉ dùng khi đã kiểm tra sao kê ngân hàng)
 *   npm run revenue:fix     -> sửa dữ liệu cũ: đơn COD đã hoàn thành ghi "đã thanh toán",
 *                              đơn hoàn thành chưa có ngày hoàn thành lấy ngày cập nhật cuối
 * Không đổi tổng tiền, không đổi trạng thái đơn, không đụng đơn đã hoàn tiền
 */
require("dotenv").config({ quiet: true });
const { isEarned, exclusionReason } = require("../services/revenueRules");

const CONFIRM = "FIX_COMPLETED_ORDER_PAYMENT";
const REASON = { refunded: "Đã hoàn tiền (đổi trả)", payment_failed: "Thanh toán thất bại", payment_unconfirmed: "Chưa xác nhận đã nhận tiền" };
const money = (value) => `${Number(value || 0).toLocaleString("vi-VN")}đ`;

function summarize(orders) {
  const earned = orders.filter(isEarned);
  const excluded = orders.filter((order) => !isEarned(order)).map((order) => ({ order, reason: exclusionReason(order) }));
  return {
    completedCount: orders.length, completedTotal: orders.reduce((sum, order) => sum + order.total, 0),
    earnedCount: earned.length, revenue: earned.reduce((sum, order) => sum + order.total, 0), excluded,
    codToMarkPaid: orders.filter((order) => order.paymentMethod === "COD" && order.paymentStatus === "unpaid"),
    missingCompletedAt: orders.filter((order) => !order.completedAt),
  };
}

async function run({ apply = false, confirm = "" } = {}) {
  if (apply && confirm !== CONFIRM) throw new Error(`Cần --confirm=${CONFIRM} để ghi dữ liệu`);
  const mongoose = require("mongoose");
  const Order = require("../models/Order");
  console.log(`Cơ sở dữ liệu: ${require("../config/businessDatabase").configureLiveDatabase()}`);
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000, autoIndex: false });
  try {
    const orders = await Order.find({ orderStatus: "completed" }).select("orderCode total paymentMethod paymentStatus orderStatus completedAt paidAt updatedAt createdAt").lean();
    const r = summarize(orders);
    console.log(`Đơn hoàn thành: ${r.completedCount} đơn, tổng ${money(r.completedTotal)}`);
    console.log(`Được tính doanh thu: ${r.earnedCount} đơn, ${money(r.revenue)}`);
    console.log(`Chênh lệch: ${r.completedCount - r.earnedCount} đơn, ${money(r.completedTotal - r.revenue)}`);
    for (const { order, reason } of r.excluded) console.log(`  - ${order.orderCode || order._id}  ${money(order.total)}  ${order.paymentMethod}/${order.paymentStatus}  → ${REASON[reason] || reason}`);
    console.log(`\nĐơn COD đã giao nhưng còn ghi "chưa thanh toán": ${r.codToMarkPaid.length}`);
    console.log(`Đơn hoàn thành chưa có ngày hoàn thành: ${r.missingCompletedAt.length}`);
    if (!apply) { if (r.codToMarkPaid.length || r.missingCompletedAt.length) console.log("\nCHỈ XEM. Để sửa dữ liệu cũ: npm run revenue:fix"); return r; }
    const ops = orders.filter((order) => order.paymentStatus !== "refunded").map((order) => {
      const set = {};
      if (!order.completedAt) set.completedAt = order.updatedAt;
      if (order.paymentMethod === "COD" && order.paymentStatus === "unpaid") { set.paymentStatus = "paid"; set.paidAt = order.completedAt || order.updatedAt; }
      return Object.keys(set).length ? { updateOne: { filter: { _id: order._id, orderStatus: "completed" }, update: { $set: set }, timestamps: false } } : null;
    }).filter(Boolean);
    if (ops.length) await Order.bulkWrite(ops);
    console.log(`Đã cập nhật ${ops.length} đơn`);
    return r;
  } finally { await mongoose.disconnect(); }
}

const CONFIRM_TRANSFER = "BANK_STATEMENT_CHECKED";
async function confirmTransfers(codes, confirm) {
  if (!codes.length) throw new Error("Cần ghi mã đơn, ví dụ: npm run revenue:confirm-transfer -- SKN2610055U06 SKN261007YMKO");
  if (confirm !== CONFIRM_TRANSFER) throw new Error(`Cần --confirm=${CONFIRM_TRANSFER} (xác nhận đã đối chiếu sao kê ngân hàng)`);
  const mongoose = require("mongoose");
  const Order = require("../models/Order");
  console.log(`Cơ sở dữ liệu: ${require("../config/businessDatabase").configureLiveDatabase()}`);
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000, autoIndex: false });
  try {
    const now = new Date();
    for (const code of codes) {
      const result = await Order.updateOne({ orderCode: code, orderStatus: "completed", paymentMethod: "BANK_TRANSFER", paymentStatus: { $in: ["unpaid", "pending_verification"] } }, { $set: { paymentStatus: "paid", paidAt: now } });
      console.log(`${code}: ${result.modifiedCount ? "ĐÃ XÁC NHẬN đã nhận tiền" : "BỎ QUA (không phải đơn chuyển khoản hoàn thành đang chờ xác nhận)"}`);
    }
  } finally { await mongoose.disconnect(); }
}

if (require.main === module && process.argv.includes("--confirm-transfer")) {
  const confirm = (process.argv.find((arg) => arg.startsWith("--confirm=")) || "").slice(10);
  const codes = process.argv.slice(2).filter((arg) => !arg.startsWith("--")).map((code) => code.trim().toUpperCase());
  confirmTransfers(codes, confirm).catch((error) => { console.error(`Lỗi: ${error.message}`); process.exitCode = 1; });
} else if (require.main === module) {
  const confirm = (process.argv.find((arg) => arg.startsWith("--confirm=")) || "").slice(10);
  run({ apply: process.argv.includes("--apply"), confirm }).catch((error) => { console.error(`Lỗi: ${error.message}`); process.exitCode = 1; });
}
module.exports = { summarize };
