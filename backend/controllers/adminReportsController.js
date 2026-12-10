const Order = require('../models/Order');
const Variant = require('../models/Variant');
const InventoryMovement = require('../models/InventoryMovement');
const Product = require('../models/Product');
const { csv, sendCsv, bad } = require('../services/adminSupport');
const { sendControllerError } = require('../utils/controllerHelpers');
const { VN_TZ, earnedMatch, recognizedAtExpr, vnDayRange, vnToday, isEarned, exclusionReason } = require('../services/revenueRules');
const vnTime = date => date ? new Date(new Date(date).getTime() + 7 * 3600000).toISOString().replace('T', ' ').slice(0, 16) : '';
const REASON_TEXT = { not_completed: 'Chua hoan thanh', refunded: 'Da hoan tien', payment_failed: 'Thanh toan that bai', payment_unconfirmed: 'Chua xac nhan da thu tien' };

// Ngày nhập theo giờ Việt Nam, ngày cuối được tính trọn ngày
const parseRange = query => {
  const today = vnToday();
  const fallbackFrom = vnToday(new Date(Date.now() - 89 * 86400000));
  const from = query.from || fallbackFrom; const to = query.to || today;
  const isDate = x => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) && !Number.isNaN(new Date(`${x}T00:00:00.000Z`).valueOf()) && new Date(`${x}T00:00:00.000Z`).toISOString().slice(0, 10) === x;
  if (!isDate(from) || !isDate(to)) return null;
  const { start, end } = vnDayRange(from, to);
  if (start >= end || end - start > 366 * 86400000) return null;
  return { start, end, from, to, createdAt: { $gte: start, $lt: end } };
};
// Đơn hoàn thành có ngày ghi nhận nằm trong kỳ
const completedInRange = range => [
  { $match: { orderStatus: 'completed' } },
  { $addFields: { recognizedAt: recognizedAtExpr } },
  { $match: { recognizedAt: { $gte: range.start, $lt: range.end } } },
];
const bucketExpr = { $switch: { branches: [
  { case: { $eq: ['$paymentStatus', 'refunded'] }, then: 'refunded' },
  { case: { $eq: ['$paymentStatus', 'failed'] }, then: 'payment_failed' },
  { case: { $and: [{ $ne: ['$paymentStatus', 'paid'] }, { $ne: ['$paymentMethod', 'COD'] }] }, then: 'payment_unconfirmed' },
], default: 'earned' } };

const reportSummary = async (req, res) => {
  const range = parseRange(req.query);
  if (!range) return bad(res, 'Khoảng ngày không hợp lệ (tối đa 366 ngày)');
  try {
    const [totals, byStatus, byPayment, byDay, topItems, inventoryCounts, lowStock, reconcile] = await Promise.all([
      Order.aggregate([{ $match: { createdAt: range.createdAt } }, { $group: { _id: null, orders: { $sum: 1 }, gross: { $sum: '$total' } } }]),
      Order.aggregate([{ $match: { createdAt: range.createdAt } }, { $group: { _id: '$orderStatus', count: { $sum: 1 } } }]),
      Order.aggregate([{ $match: { createdAt: range.createdAt } }, { $group: { _id: '$paymentStatus', count: { $sum: 1 }, total: { $sum: '$total' } } }]),
      Order.aggregate([...completedInRange(range), { $match: earnedMatch }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$recognizedAt', timezone: VN_TZ } }, revenue: { $sum: '$total' }, orders: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
      Order.aggregate([...completedInRange(range), { $match: earnedMatch }, { $unwind: '$items' }, { $group: { _id: '$items.sku', name: { $first: '$items.productName' }, quantity: { $sum: '$items.quantity' }, revenue: { $sum: '$items.subtotal' } } }, { $sort: { quantity: -1 } }, { $limit: 10 }]),
      Variant.aggregate([{ $group: { _id: null, skus: { $sum: 1 }, units: { $sum: '$stock' }, outOfStock: { $sum: { $cond: [{ $eq: ['$stock', 0] }, 1, 0] } } } }]),
      Variant.find({ isActive: true, stock: { $lte: 5 } }).populate('product', 'name').sort({ stock: 1 }).limit(15).lean(),
      Order.aggregate([...completedInRange(range), { $group: { _id: bucketExpr, count: { $sum: 1 }, total: { $sum: '$total' }, codes: { $push: '$orderCode' } } }]),
    ]);
    const bucket = key => { const row = reconcile.find(item => item._id === key); return { count: row?.count || 0, total: row?.total || 0, orderCodes: (row?.codes || []).slice(0, 20) }; };
    const completed = { count: reconcile.reduce((sum, row) => sum + row.count, 0), total: reconcile.reduce((sum, row) => sum + row.total, 0) };
    const reconciliation = { completed, earned: bucket('earned'), refunded: bucket('refunded'), paymentUnconfirmed: bucket('payment_unconfirmed'), paymentFailed: bucket('payment_failed') };
    return res.json({ success: true, data: { range: { from: range.from, to: range.to }, orders: totals[0] || { orders: 0, gross: 0 }, orderStatuses: byStatus, paymentStatuses: byPayment, dailyRevenue: byDay, revenue: byDay.reduce((s, r) => s + r.revenue, 0), reconciliation, topItems, inventory: inventoryCounts[0] || { skus: 0, units: 0, outOfStock: 0 }, lowStock } });
  } catch (error) { return sendControllerError(res, error, 'Không thể thống kê'); }
};

const exportReport = async (req, res) => {
  const range = parseRange(req.query);
  if (!range) return bad(res, 'Khoảng ngày không hợp lệ (tối đa 366 ngày)');
  const type = req.query.type;
  if (!['orders', 'inventory', 'movements'].includes(type)) return bad(res, 'Loại xuất dữ liệu không hợp lệ');
  try {
    let records, columns;
    if (type === 'orders') {
      records = await Order.find({ createdAt: range.createdAt }).sort({ createdAt: -1 }).limit(10001).populate('user', 'email fullName').lean();
      columns = [{ label: 'Ma don', get: o => o.orderCode || o._id }, { label: 'Ngay tao (gio VN)', get: o => vnTime(o.createdAt) }, { label: 'Ngay hoan thanh (gio VN)', get: o => vnTime(o.completedAt || (o.orderStatus === 'completed' ? o.updatedAt : null)) }, { label: 'Khach hang', get: o => o.user?.fullName }, { label: 'Email', get: o => o.user?.email }, { label: 'Trang thai', get: o => o.orderStatus }, { label: 'Thanh toan', get: o => o.paymentStatus }, { label: 'Phuong thuc', get: o => o.paymentMethod }, { label: 'Tong VND', get: o => o.total }, { label: 'Tinh doanh thu', get: o => isEarned(o) ? 'Co' : 'Khong' }, { label: 'Ly do khong tinh', get: o => REASON_TEXT[exclusionReason(o)] || '' }];
    } else if (type === 'inventory') {
      records = await Variant.find().sort({ sku: 1 }).limit(10001).populate('product', 'name').lean();
      columns = [{ label: 'San pham', get: v => v.product?.name }, { label: 'Ma hang', get: v => v.sku }, { label: 'Phien ban', get: v => v.name }, { label: 'Gia VND', get: v => v.price }, { label: 'Gia giam VND', get: v => v.salePrice }, { label: 'Ton kho', get: v => v.stock }, { label: 'Dang hoat dong', get: v => v.isActive ? 'Co' : 'Khong' }];
    } else {
      records = await InventoryMovement.find({ createdAt: range.createdAt }).sort({ createdAt: -1 }).limit(10001).populate('variant', 'sku').populate('actor', 'fullName').lean();
      columns = [{ label: 'Ngay', get: r => r.createdAt?.toISOString() }, { label: 'Ma hang', get: r => r.variant?.sku }, { label: 'Loai', get: r => r.kind }, { label: 'Thay doi', get: r => r.delta }, { label: 'Truoc', get: r => r.before }, { label: 'Sau', get: r => r.after }, { label: 'Ly do', get: r => r.note }, { label: 'Nguoi sua', get: r => r.actor?.fullName }];
    }
    if (records.length > 10000) return bad(res, 'Bộ dữ liệu quá lớn, vui lòng chia nhỏ khoảng ngày (tối đa 10.000 dòng)', 413);
    return sendCsv(res, `sandwich-${type}-${range.from}-${range.to}.csv`, csv(records, columns));
  } catch (error) { return sendControllerError(res, error, 'Không thể xuất dữ liệu'); }
};

const catalogReadiness = async (_req, res) => {
  try {
    const [products, variants] = await Promise.all([Product.find().select('name slug images isActive isCatalogVisible ingredients skinTypes basePrice').lean(), Variant.find().select('product isActive price stock').lean()]);
    const grouped = new Map();
    for (const v of variants) grouped.set(String(v.product), [...(grouped.get(String(v.product)) || []), v]);
    const issues = products.map(p => {
      const ps = grouped.get(String(p._id)) || [];
      const missing = [];
      if (!p.images?.length) missing.push('Thiếu ảnh');
      if (!p.ingredients?.length) missing.push('Thiếu thành phần cho AI');
      if (!p.skinTypes?.length) missing.push('Thiếu loại da phù hợp');
      if (!ps.length) missing.push('Chưa có mã hàng');
      if (!ps.some(v => v.isActive && v.price > 0)) missing.push('Chưa có mã hàng hoạt động với giá hợp lệ');
      if (ps.some(v => !Number.isFinite(v.price) || v.price <= 0)) missing.push('Có phiên bản thiếu giá hợp lệ');
      if (!ps.some(v => v.isActive && v.price > 0 && v.stock > 0)) missing.push('Chưa có mã hàng đủ hàng để bán');
      if (!p.isCatalogVisible && !p.isActive) missing.push('Chưa công khai danh mục');
      // Bản nháp: đã tắt bán và không công khai, khách không thấy nên không tính vào "cần rà soát";
      // vẫn trả về riêng (drafts) để quản trị viên biết cần bổ sung gì trước khi bật bán.
      return { id: p._id, name: p.name, isActive: p.isActive, draft: !p.isActive && !p.isCatalogVisible, issues: missing.filter(m => m !== 'Chưa công khai danh mục') };
    }).filter(p => p.issues.length);
    const live = issues.filter(p => !p.draft), drafts = issues.filter(p => p.draft);
    return res.json({ success: true, data: { totalProducts: products.length, productsNeedingReview: live.length, issues: live.slice(0, 500), draftCount: drafts.length, drafts: drafts.slice(0, 500) } });
  } catch (error) { return sendControllerError(res, error, 'Không thể kiểm tra chất lượng dữ liệu'); }
};
module.exports = { reportSummary, exportReport, catalogReadiness, parseRange };
