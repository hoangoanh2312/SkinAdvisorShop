const mongoose = require("mongoose");

// Product = thông tin chung của một sản phẩm (tên, thương hiệu, mô tả, thành phần, loại da, vấn đề da, ảnh).
// Giá và tồn kho nằm ở Variant (mỗi dung tích / SKU một bản ghi) vì một sản phẩm có thể có nhiều dung tích.
// Các index bên dưới phục vụ bộ lọc ở trang sản phẩm và phần gợi ý theo da.
const PRODUCT_SKIN_TYPES = ["normal", "dry", "oily", "combination", "sensitive"];

const SKIN_CONCERNS = [
  "acne",
  "dryness",
  "sensitivity",
  "aging",
  "pigmentation",
  "pores",
  "dullness",
  "oiliness",
];

const ingredientSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    normalizedName: { type: String, required: true, lowercase: true, trim: true },
    benefits: [{ type: String, trim: true }],
    concerns: [{ type: String, enum: SKIN_CONCERNS }],
    description: { type: String, default: "" },
    sourceUrl: { type: String, default: "", trim: true, validate: { validator: value => !value || /^https:\/\/[^\s]+$/i.test(value), message: "Nguồn thành phần phải là đường dẫn HTTPS" } },
    isPotentialIrritant: { type: Boolean, default: false },
  },
  { _id: false }
);

const imageAssetSchema = new mongoose.Schema({
  url: { type: String, required: true, trim: true },
  publicId: { type: String, required: true, trim: true },
  format: { type: String, default: "", trim: true },
  width: { type: Number, default: null }, height: { type: Number, default: null },
  bytes: { type: Number, default: null }, createdAt: { type: Date, default: Date.now },
});

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    brand: { type: String, required: true, trim: true },
    brandRef: { type: mongoose.Schema.Types.ObjectId, ref: "Brand", default: null },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },
    shortDescription: { type: String, default: "" },
    description: { type: String, default: "" },
    benefitClaims: [{ type: String, trim: true }],
    contentSourceUrl: { type: String, default: "", trim: true, validate: { validator: value => !value || /^https:\/\/[^\s]+$/i.test(value), message: "Nguồn nội dung phải là đường dẫn HTTPS" } },
    images: [{ type: String }],
    imageAssets: { type: [imageAssetSchema], default: [] },
    skinTypes: [{ type: String, enum: PRODUCT_SKIN_TYPES }],
    skinConcerns: [{ type: String, enum: SKIN_CONCERNS }],
    ingredients: { type: [ingredientSchema], default: [] },
    keyIngredients: [{ type: String, trim: true }],
    avoidFor: [{ type: String, trim: true }],
    usage: { type: String, default: "" },
    warnings: [{ type: String, trim: true }],
    basePrice: { type: Number, required: true, min: 0 },
    salePrice: { type: Number, default: null, min: 0 },
    averageRating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
    soldCount: { type: Number, default: 0, min: 0 },
    isFeatured: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    // Public product information may be shown before a SKU is sellable.
    // Existing drafts remain private until an admin explicitly approves them.
    isCatalogVisible: { type: Boolean, default: false },
  },
  { timestamps: true }
);

productSchema.index({ category: 1 });
productSchema.index({ brand: 1 });
productSchema.index({ skinTypes: 1 });
productSchema.index({ skinConcerns: 1 });
productSchema.index({ "ingredients.normalizedName": 1 });

module.exports = mongoose.model("Product", productSchema);
