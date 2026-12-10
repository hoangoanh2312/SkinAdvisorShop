// Kiểm tra offline: điểm đánh dấu rơi vào môi, mắt bị bỏ; còn lại đặt về vùng da đã khai báo
const assert = require("node:assert/strict");
const { normalizeMetrics, onNonSkin } = require("../services/skinAnalysis/skinMetrics");
const box = { x: 0.3, y: 0.2, width: 0.4, height: 0.6 };
const at = (rx, ry) => ({ x: box.x + rx * box.width, y: box.y + ry * box.height });
assert.equal(onNonSkin(at(0.5, 0.76), box), true, "môi");
assert.equal(onNonSkin(at(0.3, 0.41), box), true, "mắt trái ảnh");
assert.equal(onNonSkin(at(0.5, 0.9), box), false, "cằm là da");
assert.equal(onNonSkin(at(0.27, 0.62), box), false, "má là da");
const lips = at(0.5, 0.76), cheek = at(0.27, 0.62);
const metrics = normalizeMetrics({ redness: { score: 8, confidence: 0.8, regions: ["chin"], points: [[lips.y * 1000, lips.x * 1000]] }, pores: { score: 7, confidence: 0.8, regions: ["cheek_image_left"], points: [[cheek.y * 1000, cheek.x * 1000]] } }, box);
const redness = metrics.find((m) => m.key === "redness"), pores = metrics.find((m) => m.key === "pores");
assert.equal(redness.markers.length, 1);
assert.ok(!onNonSkin(redness.markers[0], box), "điểm đỏ da không còn nằm trên môi");
assert.equal(redness.markers[0].region, "chin");
assert.equal(pores.markers.length, 1, "điểm trên má được giữ");
console.log("PASS điểm đánh dấu: bỏ điểm trên môi, mắt; giữ điểm trên da");
