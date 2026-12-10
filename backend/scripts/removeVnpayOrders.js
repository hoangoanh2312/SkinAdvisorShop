/**
 * Dọn đơn VNPay cũ sau khi gỡ VNPay khỏi hệ thống
 *
 *   npm run vnpay:cleanup:preview  -> chỉ đọc: liệt kê các đơn có phương thức VNPAY
 *   npm run vnpay:cleanup:apply    -> xóa các đơn VNPay chưa thanh toán; đơn nào còn giữ hàng thì
 *                                     cộng trả tồn kho (ghi lịch sử kho) và nhả lượt mã giảm giá trước khi xóa
 * Không xóa đơn VNPay đã thanh toán: nếu có, lệnh dừng lại và liệt kê để xử lý thủ công
 */
require("dotenv").config({ quiet: true });
const mongoose = require("mongoose");
const Order = require("../models/Order");
const Variant = require("../models/Variant");
const Voucher = require("../models/Voucher");
const VoucherRedemption = require("../models/VoucherRedemption");
const { recordStockMovement } = require("../services/stockLedger");

const money = (value) => `${Number(value || 0).toLocaleString("vi-VN")}đ`;
const apply = process.argv.includes("--apply");

(async () => {
  console.log(`Cơ sở dữ liệu: ${require("../config/businessDatabase").configureLiveDatabase()}`);
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000, autoIndex: false });
  try {
    // Đọc thẳng collection: lược đồ Order không còn nhận giá trị VNPAY
    const orders = await Order.collection.find({ paymentMethod: "VNPAY" }).sort({ createdAt: 1 }).toArray();
    if (!orders.length) { console.log("Không có đơn VNPay nào trong cơ sở dữ liệu. Không cần làm gì thêm."); return; }
    console.log(`Có ${orders.length} đơn VNPay:`);
    for (const o of orders) {
      const holding = o.stockDeducted && !o.stockRestored;
      console.log(`  ${o.orderCode || o._id}  ${o.orderStatus}/${o.paymentStatus}  ${money(o.total)}${holding ? "  (đang giữ hàng)" : ""}`);
    }
    const paid = orders.filter((o) => o.paymentStatus === "paid" || o.paymentStatus === "refunded");
    if (paid.length) {
      console.log(`\nCó ${paid.length} đơn VNPay đã thanh toán, không tự xóa được. Hãy báo lại để xử lý riêng.`);
      process.exitCode = 1; return;
    }
    if (!apply) { console.log("\nChạy npm run vnpay:cleanup:apply để xóa các đơn trên (chỉ là đơn thử nghiệm chưa thanh toán)."); return; }

    let removed = 0, restocked = 0;
    for (const o of orders) {
      const session = await mongoose.startSession();
      try {
        await session.withTransaction(async () => {
          const reason = "Gỡ VNPay: xóa đơn thử nghiệm chưa thanh toán";
          if (o.stockDeducted && !o.stockRestored) {
            for (const item of o.items || []) {
              await Variant.updateOne({ _id: item.variant }, { $inc: { stock: item.quantity } }, { session });
              await recordStockMovement({ item, kind: "cancellation", delta: item.quantity, note: reason, reference: o.orderCode || o._id, session });
            }
            restocked += 1;
          }
          // Đơn chưa hủy đã chiếm một lượt mã giảm giá: trả lại lượt đó
          const redemption = await VoucherRedemption.findOneAndDelete({ order: o._id }, { session });
          if (redemption && o.orderStatus !== "cancelled") await Voucher.updateOne({ _id: redemption.voucher, usedCount: { $gt: 0 } }, { $inc: { usedCount: -1 } }, { session });
          await Order.collection.deleteOne({ _id: o._id }, { session });
        });
        removed += 1;
      } finally { await session.endSession(); }
    }
    console.log(`\nĐã xóa ${removed} đơn VNPay, cộng trả tồn kho cho ${restocked} đơn đang giữ hàng.`);
  } finally { await mongoose.disconnect(); }
})().catch((error) => { console.error(`Lỗi: ${error.message}`); process.exitCode = 1; });
