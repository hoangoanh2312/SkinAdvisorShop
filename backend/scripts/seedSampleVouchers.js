/**
 * Tạo sẵn vài mã giảm giá mẫu để trình bày trang "Mã giảm giá"
 *
 *   npm run vouchers:sample:preview   -> chỉ xem
 *   npm run vouchers:sample:apply     -> tạo các mã còn thiếu (mã đã có thì giữ nguyên)
 */
require("dotenv").config({ quiet: true });

const CONFIRM = "CREATE_SAMPLE_VOUCHERS";
const END = new Date("2026-12-31T16:59:59.000Z"); // 23:59 ngày 31/12/2026 giờ Việt Nam
const SAMPLES = [
  { code: "CHAOBAN10", description: "Ưu đãi chào bạn mới: giảm 10% cho đơn từ 300.000đ, tối đa 50.000đ. Mỗi tài khoản dùng 1 lần", discountType: "percent", discountValue: 10, minOrderValue: 300000, maxDiscount: 50000, perUserLimit: 1, usageLimit: null },
  { code: "GIAM30K", description: "Giảm ngay 30.000đ cho đơn từ 400.000đ. Mỗi tài khoản dùng tối đa 2 lần", discountType: "fixed", discountValue: 30000, minOrderValue: 400000, maxDiscount: null, perUserLimit: 2, usageLimit: 200 },
  { code: "SANDWICH15", description: "Giảm 15% cho đơn từ 800.000đ, tối đa 100.000đ. Số lượng có hạn", discountType: "percent", discountValue: 15, minOrderValue: 800000, maxDiscount: 100000, perUserLimit: 1, usageLimit: 100 },
  { code: "CHAMDA50K", description: "Giảm 50.000đ cho đơn từ 1.000.000đ, áp dụng cho mọi sản phẩm chăm sóc da", discountType: "fixed", discountValue: 50000, minOrderValue: 1000000, maxDiscount: null, perUserLimit: 1, usageLimit: 100 },
];

async function run({ apply = false, confirm = "" } = {}) {
  if (apply && confirm !== CONFIRM) throw new Error(`Cần --confirm=${CONFIRM} để ghi dữ liệu`);
  const mongoose = require("mongoose");
  const Voucher = require("../models/Voucher");
  console.log(`Cơ sở dữ liệu: ${require("../config/businessDatabase").configureLiveDatabase()}`);
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000, autoIndex: false });
  try {
    const existing = new Set((await Voucher.find({ code: { $in: SAMPLES.map((item) => item.code) } }).select("code").lean()).map((item) => item.code));
    const missing = SAMPLES.filter((item) => !existing.has(item.code));
    for (const item of SAMPLES) console.log(`${existing.has(item.code) ? "ĐÃ CÓ " : "SẼ TẠO"}  ${item.code.padEnd(12)} ${item.description}`);
    if (!apply) { console.log("\nCHỈ XEM TRƯỚC. Để tạo: npm run vouchers:sample:apply"); return; }
    const startDate = new Date();
    for (const item of missing) await Voucher.create({ ...item, startDate, endDate: END, isActive: true, isPublic: true });
    console.log(`Đã tạo ${missing.length} mã, hiệu lực đến 31/12/2026`);
  } finally { await mongoose.disconnect(); }
}

if (require.main === module) {
  const confirm = (process.argv.find((arg) => arg.startsWith("--confirm=")) || "").slice(10);
  run({ apply: process.argv.includes("--apply"), confirm }).catch((error) => { console.error(`Lỗi: ${error.message}`); process.exitCode = 1; });
}
module.exports = { SAMPLES };
