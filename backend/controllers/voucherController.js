const Voucher = require("../models/Voucher");
const { isValidObjectId, pick, sendControllerError } = require("../utils/controllerHelpers");
const { calculateVoucherDiscount, assertPerUserEligibility } = require("../services/voucherEligibilityService");

const FIELDS = ["code", "description", "discountType", "discountValue", "minOrderValue", "maxDiscount", "startDate", "endDate", "usageLimit", "perUserLimit", "isActive", "isPublic"];
const User = require("../models/User");
const VoucherRedemption = require("../models/VoucherRedemption");
const MAX_SAVED = 50;

// Chỉ trả các trường khách cần xem, không lộ số liệu nội bộ
const publicView = (voucher, now = new Date()) => {
  const remaining = voucher.usageLimit == null ? null : Math.max(voucher.usageLimit - voucher.usedCount, 0);
  let status = "available";
  if (!voucher.isActive) status = "inactive";
  else if (now > voucher.endDate) status = "expired";
  else if (now < voucher.startDate) status = "upcoming";
  else if (remaining === 0) status = "used_up";
  return { _id: voucher._id, code: voucher.code, description: voucher.description, discountType: voucher.discountType, discountValue: voucher.discountValue, minOrderValue: voucher.minOrderValue, maxDiscount: voucher.maxDiscount, startDate: voucher.startDate, endDate: voucher.endDate, perUserLimit: voucher.perUserLimit, remaining, status };
};

// Mã đang dùng được, hiện cho mọi người (không cần đăng nhập)
const listPublicVouchers = async (_req, res) => {
  try {
    const now = new Date();
    const vouchers = await Voucher.find({ isActive: true, isPublic: { $ne: false }, startDate: { $lte: now }, endDate: { $gte: now } }).sort({ endDate: 1 }).limit(100).lean();
    const items = vouchers.map((voucher) => publicView(voucher, now)).filter((voucher) => voucher.status === "available");
    return res.status(200).json({ success: true, data: { vouchers: items } });
  } catch (error) { return sendControllerError(res, error, "Không thể lấy danh sách mã giảm giá"); }
};

// Ví mã của khách, kèm số lượt khách đã dùng từng mã
const listSavedVouchers = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select("+savedVouchers").populate("savedVouchers").lean();
    const saved = (user?.savedVouchers || []).filter(Boolean);
    const counts = await VoucherRedemption.aggregate([{ $match: { user: req.user._id, voucher: { $in: saved.map((voucher) => voucher._id) } } }, { $group: { _id: "$voucher", count: { $sum: 1 } } }]);
    const usedBy = new Map(counts.map((item) => [String(item._id), item.count]));
    const now = new Date();
    const vouchers = saved.map((voucher) => {
      const view = publicView(voucher, now);
      const usedByMe = usedBy.get(String(voucher._id)) || 0;
      if (view.status === "available" && voucher.perUserLimit != null && usedByMe >= voucher.perUserLimit) view.status = "used_by_me";
      return { ...view, usedByMe };
    });
    return res.status(200).json({ success: true, data: { vouchers } });
  } catch (error) { return sendControllerError(res, error, "Không thể lấy ví mã giảm giá"); }
};

const saveVoucher = async (req, res) => {
  if (!isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: "ID mã giảm giá không hợp lệ" });
  try {
    const voucher = await Voucher.findById(req.params.id).lean();
    if (!voucher || publicView(voucher).status !== "available" || voucher.isPublic === false) return res.status(404).json({ success: false, message: "Mã giảm giá không còn khả dụng" });
    const user = await User.findById(req.user._id).select("+savedVouchers");
    if (!user.savedVouchers.some((id) => String(id) === String(voucher._id))) {
      if (user.savedVouchers.length >= MAX_SAVED) user.savedVouchers.shift();
      user.savedVouchers.push(voucher._id);
      await user.save();
    }
    return res.status(200).json({ success: true, message: "Đã lưu mã vào ví", data: { voucherId: voucher._id } });
  } catch (error) { return sendControllerError(res, error, "Không thể lưu mã giảm giá"); }
};

const unsaveVoucher = async (req, res) => {
  if (!isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: "ID mã giảm giá không hợp lệ" });
  try {
    await User.updateOne({ _id: req.user._id }, { $pull: { savedVouchers: req.params.id } });
    return res.status(200).json({ success: true, message: "Đã bỏ lưu mã" });
  } catch (error) { return sendControllerError(res, error, "Không thể bỏ lưu mã giảm giá"); }
};

const listVouchers = async (req, res) => {
  try {
    const vouchers = await Voucher.find().sort({ createdAt: -1 });
    return res.status(200).json({ success: true, data: { vouchers } });
  } catch (error) { return sendControllerError(res, error, "Không thể lấy mã giảm giá"); }
};

const createVoucher = async (req, res) => {
  try {
    const voucher = await Voucher.create(pick(req.body, FIELDS));
    return res.status(201).json({ success: true, message: "Tạo mã giảm giá thành công", data: { voucher } });
  } catch (error) { return sendControllerError(res, error, "Không thể tạo mã giảm giá"); }
};

const updateVoucher = async (req, res) => {
  if (!isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: "ID mã giảm giá không hợp lệ" });
  try {
    const voucher = await Voucher.findById(req.params.id);
    if (!voucher) return res.status(404).json({ success: false, message: "Không tìm thấy mã giảm giá" });
    Object.assign(voucher, pick(req.body, FIELDS));
    await voucher.save();
    return res.status(200).json({ success: true, message: "Cập nhật mã giảm giá thành công", data: { voucher } });
  } catch (error) { return sendControllerError(res, error, "Không thể cập nhật mã giảm giá"); }
};

const deleteVoucher = async (req, res) => {
  if (!isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: "ID mã giảm giá không hợp lệ" });
  try {
    const voucher = await Voucher.findByIdAndUpdate(req.params.id, { isActive: false }, { returnDocument: "after" });
    if (!voucher) return res.status(404).json({ success: false, message: "Không tìm thấy mã giảm giá" });
    return res.status(200).json({ success: true, message: "Đã vô hiệu hóa mã giảm giá", data: { voucher } });
  } catch (error) { return sendControllerError(res, error, "Không thể xóa mã giảm giá"); }
};

const validateVoucher = async (req, res) => {
  try {
    const code = typeof req.body.code === "string" ? req.body.code.trim().toUpperCase() : "";
    if (code.length > 30 || !/^[A-Z0-9_-]*$/.test(code)) return res.status(400).json({ success: false, message: "Mã giảm giá không hợp lệ" });
    const orderValue = Number(req.body.orderValue);
    if (!code || !Number.isFinite(orderValue) || orderValue < 0) return res.status(400).json({ success: false, message: "Mã giảm giá hoặc giá trị đơn hàng không hợp lệ" });
    const voucher = await Voucher.findOne({ code });
    if (!voucher) return res.status(404).json({ success: false, message: "Mã giảm giá không tồn tại" });
    const discount = calculateVoucherDiscount(voucher, orderValue);
    await assertPerUserEligibility(voucher, req.user._id);
    return res.status(200).json({ success: true, data: { code, discount, finalValue: orderValue - discount } });
  } catch (error) {
    const messages = { VOUCHER_INVALID: "Mã giảm giá không hoạt động", VOUCHER_EXPIRED: "Mã giảm giá chưa có hiệu lực hoặc đã hết hạn", VOUCHER_LIMIT: "Mã giảm giá đã hết lượt sử dụng", VOUCHER_USER_LIMIT: "Bạn đã sử dụng hết lượt cho mã giảm giá này", VOUCHER_MIN_ORDER: "Đơn hàng chưa đạt giá trị tối thiểu" };
    if (messages[error.message]) return res.status(400).json({ success: false, message: messages[error.message] });
    return sendControllerError(res, error, "Không thể kiểm tra mã giảm giá");
  }
};

module.exports = { listVouchers, createVoucher, updateVoucher, deleteVoucher, validateVoucher, listPublicVouchers, listSavedVouchers, saveVoucher, unsaveVoucher, publicView };
