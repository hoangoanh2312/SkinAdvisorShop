/**
 * Đưa một số sản phẩm có công dụng chính là trị mụn vào danh mục "Chăm sóc mụn" (cham-soc-mun),
 * để danh mục này không còn trống trên trang Cửa hàng.
 *
 *   node scripts/moveAcneProducts.js            chỉ xem trước, KHÔNG ghi
 *   node scripts/moveAcneProducts.js --apply    ghi vào MongoDB
 *   node scripts/moveAcneProducts.js --undo     trả các sản phẩm về danh mục cũ
 *
 * Chỉ đổi trường category, không xóa hay tạo sản phẩm. Các sản phẩm được chọn sao cho chu trình
 * chăm da gợi ý vẫn xếp đúng bước cũ (recommendationService.stepOf: danh mục cham-soc-mun không nằm
 * trong bảng STEPS nên bước được nhận theo tên sản phẩm: Foaming → làm sạch, Cream → dưỡng ẩm,
 * Tinh chất / Liquid Exfoliant → đặc trị).
 */
"use strict";
require("dotenv").config({ quiet: true });
require("../config/dnsFallback").install({ log: () => {} });
const mongoose = require("mongoose");
const { configureLiveDatabase } = require("../config/businessDatabase");
const Product = require("../models/Product");
const Category = require("../models/Category");

const TARGET = "cham-soc-mun";
// [tên sản phẩm, slug danh mục cũ để hoàn tác]
const MOVES = [
  ["La Roche-Posay Effaclar Purifying Foaming Gel", "sua-rua-mat"],
  ["Hada Labo ACNE CARE Calming Gel Cream", "kem-duong"],
  ["Cocoon Tinh chất bí đao N7", "serum-tinh-chat"],
  ["Paula's Choice Skin Perfecting 2% BHA Liquid Exfoliant", "tay-te-bao-chet"],
];

async function run() {
  const apply = process.argv.includes("--apply"), undo = process.argv.includes("--undo");
  console.log(`CSDL: ${configureLiveDatabase()}`); // cùng CSDL nghiệp vụ với server (skinora_prod)
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000, autoIndex: false });
  try {
    const cats = new Map((await Category.find({ slug: { $in: [TARGET, ...MOVES.map(([, old]) => old)] } }).lean()).map((c) => [c.slug, c]));
    if (!cats.get(TARGET)) throw new Error(`Không tìm thấy danh mục ${TARGET}`);
    for (const [name, oldSlug] of MOVES) {
      const product = await Product.findOne({ name }).select("name category").lean();
      if (!product) { console.log(`BỎ QUA (không thấy): ${name}`); continue; }
      const to = undo ? cats.get(oldSlug) : cats.get(TARGET);
      if (!to) { console.log(`BỎ QUA (thiếu danh mục ${oldSlug}): ${name}`); continue; }
      const from = [...cats.values()].find((c) => String(c._id) === String(product.category))?.slug || String(product.category);
      console.log(`${from} -> ${to.slug} | ${name}`);
      if ((apply || undo) && String(product.category) !== String(to._id)) await Product.updateOne({ _id: product._id }, { $set: { category: to._id } });
    }
    if (!apply && !undo) console.log("\nCHỈ XEM TRƯỚC. Thêm --apply để ghi, --undo để hoàn tác.");
  } finally {
    await mongoose.disconnect();
  }
}

run().catch((error) => { console.error(`Lỗi: ${error.message}`); process.exitCode = 1; });
