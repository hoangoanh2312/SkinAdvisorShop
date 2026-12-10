const { recordStockMovement } = require("../services/stockLedger");
const { restockAndCancel, secondsLeft } = require("../services/stockReservation");
const { paymentCapabilities } = require("../services/paymentCapabilities");
const mongoose = require("mongoose");
const Order = require("../models/Order");
const Variant = require("../models/Variant");
const { isValidObjectId } = require("../utils/controllerHelpers");
const { buildVietQrPayload, VietQrError } = require("../services/vietqrService");

const findOwnedBankTransferOrder = async (orderId, userId) => {
  const order = await Order.findById(orderId);
  if (!order) return { status: 404, message: "Không tìm thấy đơn hàng" };
  if (!order.user.equals(userId)) return { status: 403, message: "Bạn không có quyền truy cập thanh toán này" };
  if (order.paymentMethod !== "BANK_TRANSFER") return { status: 400, message: "Đơn hàng không sử dụng chuyển khoản ngân hàng" };
  return { order };
};

const getBankTransfer = async (req, res) => {
  if (!isValidObjectId(req.params.orderId)) return res.status(400).json({ success: false, message: "Mã đơn hàng không hợp lệ" });
  try {
    const checked = await findOwnedBankTransferOrder(req.params.orderId, req.user._id);
    if (!checked.order) return res.status(checked.status).json({ success: false, message: checked.message });
    if (["cancelled", "completed"].includes(checked.order.orderStatus)
      || !["unpaid", "pending_verification"].includes(checked.order.paymentStatus)) {
      return res.status(400).json({ success: false, message: "Đơn hàng không còn hợp lệ để chuyển khoản" });
    }
    return res.status(200).json({ success: true, data: buildVietQrPayload(checked.order) });
  } catch (error) {
    if (error instanceof VietQrError) return res.status(503).json({ success: false, message: "Thanh toán chuyển khoản chưa được cấu hình" });
    console.error(`VietQR instructions failed: ${error.name || "Error"}`);
    return res.status(500).json({ success: false, message: "Không thể tải thông tin chuyển khoản" });
  }
};

const confirmBankTransfer = async (req, res) => {
  if (!isValidObjectId(req.params.orderId)) return res.status(400).json({ success: false, message: "Mã đơn hàng không hợp lệ" });
  try {
    const checked = await findOwnedBankTransferOrder(req.params.orderId, req.user._id);
    if (!checked.order) return res.status(checked.status).json({ success: false, message: checked.message });
    const order = checked.order;
    if (["cancelled", "completed"].includes(order.orderStatus) || order.paymentStatus === "paid") {
      return res.status(400).json({ success: false, message: "Đơn hàng không còn hợp lệ để xác nhận chuyển khoản" });
    }
    if (order.paymentStatus === "pending_verification") {
      return res.status(200).json({ success: true, data: { order } });
    }
    if (order.paymentStatus !== "unpaid") {
      return res.status(400).json({ success: false, message: "Trạng thái thanh toán không hợp lệ" });
    }
    const updated = await Order.findOneAndUpdate(
      { _id: order._id, user: req.user._id, paymentMethod: "BANK_TRANSFER", paymentStatus: "unpaid", orderStatus: { $nin: ["cancelled", "completed"] } },
      { $set: { paymentStatus: "pending_verification" } },
      { returnDocument: "after", runValidators: true }
    );
    if (updated) return res.status(200).json({ success: true, data: { order: updated } });
    const current = await Order.findById(order._id);
    if (current?.paymentStatus === "pending_verification") return res.status(200).json({ success: true, data: { order: current } });
    return res.status(400).json({ success: false, message: "Không thể xác nhận chuyển khoản cho đơn hàng này" });
  } catch (error) {
    console.error(`Bank transfer confirm failed: ${error.name || "Error"}`);
    return res.status(500).json({ success: false, message: "Không thể xác nhận đã chuyển khoản" });
  }
};

// Xác nhận thanh toán trực tuyến ZaloPay (callback hoặc trang kết quả đã xác minh): một giao dịch,
// trừ kho tối đa một lần, gọi lại nhiều lần vẫn cho cùng kết quả.
const applyOnlinePayment = async (orderId, { method, successful, saveDetails, note }) => {
  const session = await mongoose.startSession();
  let duplicate = false;
  try {
    await session.withTransaction(async () => {
      const order = await Order.findById(orderId).select("+stockDeducted +stockRestored").session(session);
      if (order.paymentStatus === "paid") { duplicate = true; return; }
      if (!isOnlineOrderPayable(order, method)) throw new Error("ORDER_NOT_PAYABLE");
      saveDetails(order);
      if (successful) {
        if (!order.stockDeducted) {
          for (const item of order.items) {
            const result = await Variant.updateOne(
              { _id: item.variant, isActive: true, stock: { $gte: item.quantity } },
              { $inc: { stock: -item.quantity } }, { session }
            );
            if (result.modifiedCount !== 1) throw new Error("INSUFFICIENT_STOCK");
            await recordStockMovement({ item, kind: 'sale', delta: -item.quantity, note, reference: order.orderCode || order._id, session });
          }
          order.stockDeducted = true;
        }
        order.paymentStatus = "paid";
        order.paidAt = new Date();
      } else {
        order.paymentStatus = "failed";
        // Đơn thanh toán thất bại không thể thanh toán lại -> hủy và trả hàng về kho ngay cho khách khác.
        await restockAndCancel(order, `Thanh toán ${method} không thành công`, session);
      }
      await order.save({ session });
    });
  } finally { await session.endSession(); }
  return duplicate ? "duplicate" : "applied";
};
// Chỉ đơn chưa thanh toán và còn chờ xác nhận mới nhận kết quả thanh toán mới.
// Đơn đã hủy không bao giờ được trừ kho hay đánh dấu đã thanh toán bởi thông báo đến muộn.
const isOnlineOrderPayable = (order, method) => order?.paymentMethod === method &&
  order.orderStatus === "pending" && order.paymentStatus === "unpaid";
// ---------------- ZaloPay ----------------
const zalopay = require("../services/zalopayService");

const createZalopayPayment = async (req, res) => {
  if (!paymentCapabilities().ZALOPAY.available) return res.status(503).json({ success: false, message: "ZaloPay chưa sẵn sàng để thanh toán" });
  if (!isValidObjectId(req.body?.orderId)) return res.status(400).json({ success: false, message: "Mã đơn hàng không hợp lệ" });
  try {
    const order = await Order.findById(req.body.orderId);
    if (!order) return res.status(404).json({ success: false, message: "Không tìm thấy đơn hàng" });
    if (!order.user.equals(req.user._id)) return res.status(403).json({ success: false, message: "Bạn không có quyền thanh toán đơn hàng này" });
    if (order.paymentMethod !== "ZALOPAY") return res.status(400).json({ success: false, message: "Đơn hàng không sử dụng ZaloPay" });
    if (!isOnlineOrderPayable(order, "ZALOPAY")) return res.status(400).json({ success: false, message: "Đơn hàng không còn hợp lệ để thanh toán" });
    const left = secondsLeft(order);
    if (left !== null && left <= 0) return res.status(410).json({ success: false, message: "Đơn hàng đã hết thời gian giữ hàng. Vui lòng đặt lại." });
    // ZaloPay yêu cầu hạn giao dịch tối thiểu 300 giây: nếu còn ít hơn thì gia hạn giữ hàng cho đủ.
    if (left !== null && left < 300) order.reservedUntil = new Date(Date.now() + 300 * 1000);
    const { orderUrl, appTransId } = await zalopay.createGatewayOrder({
      orderId: order._id, amount: order.total, userId: req.user._id,
      expireSeconds: left === null ? undefined : Math.max(left, 300),
      description: `sandwich beauty - Thanh toan don ${order.orderCode || order._id}`,
    });
    order.zalopayAppTransId = appTransId;
    await order.save();
    return res.status(200).json({ success: true, data: { paymentUrl: orderUrl } });
  } catch (error) {
    if (error instanceof zalopay.ZalopayError) {
      console.error(`ZaloPay create failed: ${error.code}${error.detail ? ` (${error.detail})` : ""}`);
      const message = error.code === "ZALOPAY_INVALID_AMOUNT" ? "Số tiền tối thiểu cho ZaloPay là 1.000đ" : "Không tạo được giao dịch ZaloPay. Vui lòng thử lại.";
      return res.status(error.code === "ZALOPAY_INVALID_AMOUNT" ? 400 : 502).json({ success: false, message });
    }
    console.error(`ZaloPay create failed: ${error.name || "Error"}`);
    return res.status(500).json({ success: false, message: "Không thể tạo yêu cầu thanh toán" });
  }
};

const applyZalopayStatus = async (order, { status, amount, zpTransId }, note) => {
  if (!isOnlineOrderPayable(order, "ZALOPAY") || status === "processing") return;
  if (status === "paid" && Number.isFinite(amount) && amount !== order.total) throw new Error("INVALID_AMOUNT");
  await applyOnlinePayment(order._id, {
    method: "ZALOPAY", successful: status === "paid", note,
    saveDetails: (doc) => { doc.zalopayTransId = zpTransId || doc.zalopayTransId || ""; },
  });
};

/** Hỏi ZaloPay trạng thái giao dịch của một đơn rồi cập nhật đơn (thay cho callback khi máy chủ chạy localhost).
 *  Trả về "paid" | "failed" | "processing" | "skipped". An toàn khi gọi nhiều lần. */
const syncZalopayOrder = async (order, note = "Xuất kho sau khi đối soát ZaloPay") => {
  if (!order?.zalopayAppTransId || !isOnlineOrderPayable(order, "ZALOPAY")) return "skipped";
  const remote = await zalopay.queryOrderStatus(order.zalopayAppTransId);
  try { await applyZalopayStatus(order, remote, note); }
  catch (error) { if (error.message !== "ORDER_NOT_PAYABLE") throw error; }
  if (remote.status !== "processing") console.log(`[ZaloPay] Đối soát đơn ${order.orderCode || order._id}: ${remote.status === "paid" ? "đã thanh toán" : "thất bại"}`);
  return remote.status;
};

/** Chạy định kỳ: đối soát các đơn ZaloPay đang chờ thanh toán. */
const reconcilePendingZalopay = async ({ limit = 20, minAgeMs = 10 * 1000, now = new Date() } = {}) => {
  if (!paymentCapabilities().ZALOPAY.available) return 0;
  const orders = await Order.find({
    paymentMethod: "ZALOPAY", orderStatus: "pending", paymentStatus: "unpaid",
    zalopayAppTransId: { $exists: true, $ne: null }, updatedAt: { $lte: new Date(now - minAgeMs) },
  }).sort({ updatedAt: -1 }).limit(limit);
  let changed = 0;
  for (const order of orders) {
    try { if (["paid", "failed"].includes(await syncZalopayOrder(order))) changed += 1; }
    catch (error) { console.error(`[ZaloPay] Không đối soát được đơn ${order.orderCode || order._id}: ${error.code || error.message}`); }
  }
  return changed;
};
let reconcileTimer = null;
const startZalopayReconciler = (intervalMs = 30 * 1000) => {
  if (reconcileTimer) return reconcileTimer;
  const tick = () => reconcilePendingZalopay().catch((error) => console.error(`[ZaloPay] ${error.message}`));
  reconcileTimer = setInterval(tick, intervalMs);
  reconcileTimer.unref?.();
  return reconcileTimer;
};

// Khách (hoặc trang chi tiết đơn) chủ động hỏi lại trạng thái thanh toán ZaloPay
const zalopayStatus = async (req, res) => {
  if (!isValidObjectId(req.params.orderId)) return res.status(400).json({ success: false, message: "Mã đơn hàng không hợp lệ" });
  try {
    let order = await Order.findById(req.params.orderId);
    if (!order) return res.status(404).json({ success: false, message: "Không tìm thấy đơn hàng" });
    if (!order.user.equals(req.user._id) && req.user.role !== "admin") return res.status(403).json({ success: false, message: "Bạn không có quyền xem đơn hàng này" });
    if (order.paymentMethod !== "ZALOPAY") return res.status(400).json({ success: false, message: "Đơn hàng không sử dụng ZaloPay" });
    let gatewayStatus = "processing";
    try { gatewayStatus = await syncZalopayOrder(order, "Xuất kho sau ZaloPay (khách kiểm tra lại)"); }
    catch (error) {
      if (error.message === "INVALID_AMOUNT") return res.status(400).json({ success: false, message: "Số tiền thanh toán không khớp với đơn hàng" });
      console.error(`ZaloPay status check failed: ${error.code || error.message}`);
    }
    order = (await Order.findById(order._id)) || order;
    const result = order.paymentStatus === "paid" ? "success" : order.orderStatus !== "pending" || order.paymentStatus === "failed" || gatewayStatus === "failed" ? "failed" : "pending";
    return res.status(200).json({ success: true, data: { orderId: String(order._id), paymentStatus: order.paymentStatus, orderStatus: order.orderStatus, result } });
  } catch (error) {
    console.error(`ZaloPay status failed: ${error.name || "Error"}`);
    return res.status(500).json({ success: false, message: "Không thể kiểm tra trạng thái thanh toán" });
  }
};

// Server-to-server notification from ZaloPay (needs a public URL, e.g. the cloudflare tunnel).
const zalopayCallback = async (req, res) => {
  try {
    const { valid, data } = zalopay.verifyCallback(req.body);
    console.log(`[ZaloPay] Nhận callback${valid ? ` cho giao dịch ${data.app_trans_id}` : ": sai chữ ký, bỏ qua"}`);
    if (!valid) return res.status(200).json({ return_code: -1, return_message: "mac not equal" });
    const order = await Order.findOne({ zalopayAppTransId: data.app_trans_id });
    if (!order) return res.status(200).json({ return_code: 2, return_message: "order not found" });
    await applyZalopayStatus(order, { status: "paid", amount: Number(data.amount), zpTransId: data.zp_trans_id ? String(data.zp_trans_id) : "" }, "Xuất kho sau ZaloPay callback");
    return res.status(200).json({ return_code: 1, return_message: "success" });
  } catch (error) {
    if (error.message === "ORDER_NOT_PAYABLE") return res.status(200).json({ return_code: 2, return_message: "order no longer payable" });
    console.error(`ZaloPay callback failed: ${error.message === "INVALID_AMOUNT" || error.message === "INSUFFICIENT_STOCK" ? error.message : error.name || "Error"}`);
    return res.status(200).json({ return_code: 0, return_message: "retry" }); // ZaloPay retries up to 3 times
  }
};

// Browser return: verify checksum, then ask ZaloPay for the authoritative status (works even without callback).
const zalopayReturn = async (req, res) => {
  try {
    // A bad checksum means the redirect parameters can't be trusted, but the status itself comes from our own
    // key1-signed query to ZaloPay, so it is still safe to check. We then hide the order id from the response.
    const trustedRedirect = zalopay.verifyRedirect(req.query);
    if (!trustedRedirect) console.warn("ZaloPay redirect checksum mismatch - check ZALOPAY_KEY2; verifying via status query");
    if (typeof req.query.apptransid !== "string" || !/^\d{6}_[\w-]{1,33}$/.test(req.query.apptransid)) return res.status(400).json({ success: false, message: "Thông tin giao dịch ZaloPay không hợp lệ" });
    let order = await Order.findOne({ zalopayAppTransId: req.query.apptransid });
    if (!order) return res.status(404).json({ success: false, message: "Không tìm thấy đơn hàng" });
    let gatewayStatus = "processing";
    if (isOnlineOrderPayable(order, "ZALOPAY")) {
      try {
        const remote = await zalopay.queryOrderStatus(order.zalopayAppTransId);
        gatewayStatus = remote.status;
        await applyZalopayStatus(order, remote, "Xuất kho sau ZaloPay (xác minh trang kết quả)");
        order = (await Order.findById(order._id)) || order;
      } catch (error) {
        if (error.message === "INVALID_AMOUNT") return res.status(400).json({ success: false, message: "Số tiền thanh toán không hợp lệ" });
        if (error.message !== "ORDER_NOT_PAYABLE") console.error(`ZaloPay return check failed: ${error.code || error.message || "Error"}`);
      }
    }
    const result = order.paymentStatus === "paid" ? "success"
      : order.orderStatus !== "pending" || ["failed", "refunded"].includes(order.paymentStatus) ? "failed"
      : gatewayStatus === "failed" || (trustedRedirect && req.query.status === "-49") ? "failed" : "pending";
    return res.status(200).json({ success: true, data: { orderId: trustedRedirect ? String(order._id) : "", paymentStatus: order.paymentStatus, result, gateway: "ZALOPAY" } });
  } catch (error) {
    console.error(`ZaloPay return failed: ${error.name || "Error"}`);
    return res.status(500).json({ success: false, message: "Không thể xác minh kết quả thanh toán" });
  }
};

module.exports = { getBankTransfer, confirmBankTransfer, isOnlineOrderPayable, createZalopayPayment, zalopayCallback, zalopayReturn, zalopayStatus, syncZalopayOrder, reconcilePendingZalopay, startZalopayReconciler };
