// Kiểm tra offline: quy tắc ghi nhận doanh thu, giờ Việt Nam và đối chiếu với đơn hoàn thành
const assert = require("node:assert/strict");
const { isEarned, exclusionReason, vnDayRange, vnToday } = require("../services/revenueRules");
const { summarize } = require("./checkRevenue");

const base = { orderStatus: "completed", paymentMethod: "COD", paymentStatus: "unpaid", total: 100000 };
assert.equal(isEarned(base), true, "COD đã giao được tính");
assert.equal(isEarned({ ...base, paymentStatus: "refunded" }), false);
assert.equal(exclusionReason({ ...base, paymentMethod: "BANK_TRANSFER", paymentStatus: "pending_verification" }), "payment_unconfirmed");
assert.equal(isEarned({ ...base, paymentMethod: "ZALOPAY", paymentStatus: "paid" }), true);
assert.equal(isEarned({ ...base, orderStatus: "shipping" }), false);

const { start, end } = vnDayRange("2026-11-22", "2026-11-22");
assert.equal(start.toISOString(), "2026-11-21T17:00:00.000Z", "00:00 giờ VN = 17:00 UTC hôm trước");
assert.equal(end.toISOString(), "2026-11-22T17:00:00.000Z");
const lateNight = new Date("2026-11-22T00:30:00+07:00");
assert.ok(lateNight >= start && lateNight < end, "đơn 00:30 giờ VN thuộc đúng ngày 22");
assert.equal(vnToday(new Date("2026-11-22T18:00:00Z")), "2026-11-23");

const r = summarize([base, { ...base, total: 200000, paymentStatus: "refunded" }, { ...base, total: 50000, paymentMethod: "BANK_TRANSFER", paymentStatus: "pending_verification" }, { ...base, total: 70000, paymentMethod: "ZALOPAY", paymentStatus: "paid", completedAt: new Date() }]);
assert.equal(r.completedCount, 4); assert.equal(r.completedTotal, 420000);
assert.equal(r.earnedCount, 2); assert.equal(r.revenue, 170000);
assert.deepEqual(r.excluded.map((item) => item.reason), ["refunded", "payment_unconfirmed"]);
assert.equal(r.codToMarkPaid.length, 1); assert.equal(r.missingCompletedAt.length, 3);
console.log("PASS doanh thu: COD, hoàn tiền, chưa xác nhận thanh toán, giờ Việt Nam, đối chiếu đơn hoàn thành");
