/**
 * Điền "thành phần nổi bật" cho các sản phẩm không có trong catalog48Drafts.json
 * (dữ liệu và nguồn tra cứu: data/keyIngredientsAddon20261210.json).
 *
 *   node scripts/applyKeyIngredientsAddon.js           chỉ xem trước, KHÔNG ghi
 *   node scripts/applyKeyIngredientsAddon.js --apply   ghi vào MongoDB
 *
 * Quy tắc an toàn: chỉ điền khi sản phẩm đang TRỐNG thành phần (không ghi đè nội dung quản trị viên đã nhập);
 * không đổi giá, tồn kho, ảnh, trạng thái bán. Thành phần có trong data/ingredientEvidence.json được kèm
 * mô tả + link nghiên cứu (dùng chung hàm sourcedIngredient với applyIngredientEvidence.js).
 */
"use strict";
require("dotenv").config({ quiet: true });
require("../config/dnsFallback").install({ log: () => {} });
const mongoose = require("mongoose");
const { configureLiveDatabase } = require("../config/businessDatabase");
const Product = require("../models/Product");
const { sourcedIngredient } = require("./applyIngredientEvidence");
const { products: ROWS } = require("../data/keyIngredientsAddon20261210.json");

async function run() {
  const apply = process.argv.includes("--apply");
  console.log(`CSDL: ${configureLiveDatabase()}`);
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000, autoIndex: false });
  try {
    let changed = 0;
    for (const row of ROWS) {
      const product = await Product.findOne({ name: row.name }).select("name ingredients keyIngredients").lean();
      if (!product) { console.log(`BỎ QUA (không thấy): ${row.name}`); continue; }
      if (product.ingredients?.length) { console.log(`GIỮ NGUYÊN (đã có thành phần): ${row.name}`); continue; }
      const ingredients = row.keyIngredients.map(sourcedIngredient);
      console.log(`+ ${row.name}: ${row.keyIngredients.join(", ")} (${ingredients.filter((i) => i.sourceUrl).length} có giải thích kèm nguồn)`);
      changed += 1;
      if (apply) {
        const set = { ingredients };
        if (!product.keyIngredients?.length) set.keyIngredients = row.keyIngredients;
        await Product.updateOne({ _id: product._id }, { $set: set });
      }
    }
    console.log(apply ? `\nĐã cập nhật ${changed} sản phẩm.` : `\nCHỈ XEM TRƯỚC (${changed} sản phẩm). Thêm --apply để ghi.`);
  } finally {
    await mongoose.disconnect();
  }
}

run().catch((error) => { console.error(`Lỗi: ${error.message}`); process.exitCode = 1; });
