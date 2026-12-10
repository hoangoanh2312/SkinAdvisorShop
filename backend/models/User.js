const mongoose = require("mongoose");

// User = tài khoản khách hàng / quản trị (role: customer | admin).
// Mật khẩu chỉ lưu dạng băm bcrypt; mật khẩu và các token bí mật có select:false nên mặc định không bị đọc ra.
const SKIN_TYPES = [
  "normal",
  "dry",
  "oily",
  "combination",
  "sensitive",
];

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

const skinProfileSchema = new mongoose.Schema(
  {
    skinType: {
      type: String,
      enum: SKIN_TYPES,
    },
    skinConcerns: [{ type: String, enum: SKIN_CONCERNS }],
    allergies: [{ type: String, trim: true }],
    avoidIngredients: [{ type: String, trim: true }],
    lastUpdated: Date,
  },
  { _id: false }
);

const addressSchema = new mongoose.Schema(
  {
    fullName: { type: String, trim: true },
    phone: { type: String, trim: true },
    province: { type: String, trim: true },
    ward: { type: String, trim: true },
    address: { type: String, trim: true },
    label: { type: String, trim: true, default: "" },
    // Legacy fields remain optional so historical saved addresses stay readable.
    district: { type: String, trim: true },
    addressLine: { type: String, trim: true },
    isDefault: { type: Boolean, default: false },
  },
  { _id: true }
);

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
      select: false,
    },
    googleSub: { type: String, select: false, unique: true, sparse: true },
    phone: { type: String, trim: true, default: "" },
    avatar: { type: String, default: "" },
    role: {
      type: String,
      enum: ["customer", "admin"],
      default: "customer",
    },
    isActive: { type: Boolean, default: true },
    // Undefined for accounts created before e-mail verification existed.
    emailVerified: { type: Boolean },
    emailVerifyTokenHash: { type: String, select: false },
    emailVerifyExpires: { type: Date, select: false },
    passwordResetTokenHash: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },
    // Tokens issued before this instant are rejected (logout everywhere after a password change/reset).
    passwordChangedAt: { type: Date },
    skinProfile: { type: skinProfileSchema, default: () => ({}) },
    addresses: { type: [addressSchema], default: [] },
    // Ví mã giảm giá: các mã khách bấm "Lưu lại"
    savedVouchers: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: "Voucher" }], default: [], select: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
