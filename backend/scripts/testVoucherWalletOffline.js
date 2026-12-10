// Kiểm tra offline: trạng thái mã hiển thị cho khách và mã mẫu hợp lệ
const assert = require("node:assert/strict");
const Voucher = require("../models/Voucher");
const { publicView } = require("../controllers/voucherController");
const { SAMPLES } = require("./seedSampleVouchers");
const { calculateVoucherDiscount } = require("../services/voucherEligibilityService");

const now = new Date("2026-11-22T00:00:00Z");
const base = { _id: "v1", code: "A", isActive: true, discountType: "percent", discountValue: 10, minOrderValue: 0, maxDiscount: null, startDate: new Date("2026-11-01"), endDate: new Date("2026-12-01"), usageLimit: null, usedCount: 0 };
assert.equal(publicView(base, now).status, "available");
assert.equal(publicView(base, now).remaining, null);
assert.equal(publicView({ ...base, usageLimit: 5, usedCount: 5 }, now).status, "used_up");
assert.equal(publicView({ ...base, endDate: new Date("2026-11-20") }, now).status, "expired");
assert.equal(publicView({ ...base, startDate: new Date("2026-11-25") }, now).status, "upcoming");
assert.equal(publicView({ ...base, isActive: false }, now).status, "inactive");
assert.ok(!("usedCount" in publicView(base, now)), "không lộ số lượt đã dùng");
(async () => {
for (const item of SAMPLES) await new Voucher({ ...item, startDate: now, endDate: new Date("2026-12-31") }).validate();
const chaoban = { ...SAMPLES[0], isActive: true, startDate: now, endDate: new Date("2026-12-31"), usedCount: 0 };
assert.equal(calculateVoucherDiscount(chaoban, 1000000, now), 50000);
assert.equal(calculateVoucherDiscount(chaoban, 400000, now), 40000);
assert.throws(() => calculateVoucherDiscount(chaoban, 200000, now), /VOUCHER_MIN_ORDER/);
console.log("PASS ví mã giảm giá: trạng thái hiển thị đúng, không lộ dữ liệu nội bộ, 4 mã mẫu hợp lệ");
})().catch((error) => { console.error(error); process.exitCode = 1; });
