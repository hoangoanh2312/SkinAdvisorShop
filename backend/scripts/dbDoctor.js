/**
 * Chẩn đoán kết nối MongoDB Atlas: npm run db:doctor
 * In ra IP công khai của máy, cụm Atlas đang dùng, kết quả tra DNS và thử kết nối từng máy chủ
 * Không in mật khẩu
 */
require("dotenv").config({ quiet: true });
require("../config/dnsFallback");
const dns = require("node:dns");
const tls = require("node:tls");
const https = require("node:https");

const line = (label, value) => console.log(`${label.padEnd(26)} ${value}`);
const publicIp = () => new Promise((resolve) => {
  https.get("https://api.ipify.org", { timeout: 6000 }, (res) => { let s = ""; res.on("data", (d) => { s += d; }); res.on("end", () => resolve(s.trim())); })
    .on("error", () => resolve("không lấy được (mất mạng?)")).on("timeout", function () { this.destroy(); resolve("không lấy được (hết thời gian)"); });
});
const tryTls = (host, port) => new Promise((resolve) => {
  const socket = tls.connect({ host, port, servername: host, timeout: 8000 }, () => { socket.end(); resolve({ ok: true }); });
  socket.on("error", (error) => resolve({ ok: false, error }));
  socket.on("timeout", () => { socket.destroy(); resolve({ ok: false, error: new Error("hết thời gian chờ") }); });
});

(async () => {
  const uri = process.env.MONGO_URI || "";
  if (!uri) { console.log("Chưa có MONGO_URI trong backend/.env"); return; }
  const m = uri.match(/^(mongodb(?:\+srv)?):\/\/(?:([^:@/]+)(?::[^@/]*)?@)?([^/?]+)(\/[^?]*)?/);
  if (!m) { console.log("MONGO_URI sai định dạng"); return; }
  const [, scheme, user, hostPart, dbPath] = m;
  console.log("=== CHẨN ĐOÁN KẾT NỐI MONGODB ===");
  line("Người dùng CSDL:", user || "(không có)");
  line("Cụm đang kết nối:", hostPart);
  line("Tên cơ sở dữ liệu:", (dbPath || "/").slice(1) || "(mặc định)");
  line("IP công khai của máy:", await publicIp());

  let hosts = hostPart.split(",").map((h) => { const [name, port] = h.split(":"); return { name, port: Number(port || 27017) }; });
  if (scheme === "mongodb+srv") {
    try {
      const srv = await dns.promises.resolve(`_mongodb._tcp.${hostPart}`, "SRV");
      hosts = srv.map((r) => ({ name: r.name, port: r.port }));
      line("Tra DNS bản ghi SRV:", `OK, ${hosts.length} máy chủ`);
    } catch (error) {
      line("Tra DNS bản ghi SRV:", `LỖI ${error.code || error.message}`);
      console.log("\nKẾT LUẬN: mạng không tra được địa chỉ cụm Atlas. Thử phát wifi từ điện thoại, hoặc kiểm tra tên cụm trong MONGO_URI có đúng không");
      return;
    }
  }
  let blocked = 0, unreachable = 0;
  for (const h of hosts) {
    const r = await tryTls(h.name, h.port);
    if (r.ok) line(`  ${h.name.split(".")[0]}:`, "kết nối được");
    else {
      const msg = r.error.message || "";
      if (/alert number 80|internal error/i.test(msg)) blocked++; else unreachable++;
      line(`  ${h.name.split(".")[0]}:`, /alert number 80|internal error/i.test(msg) ? "BỊ ATLAS TỪ CHỐI (IP chưa được cho phép)" : `không tới được (${r.error.code || msg})`);
    }
  }
  console.log("");
  if (blocked) {
    console.log("KẾT LUẬN: Atlas đang chặn IP của máy. Danh sách IP được cho phép nằm theo TỪNG PROJECT:");
    console.log(`  1. Trong Atlas, tìm project có cụm "${hostPart.split(".")[0]}" với mã "${hostPart.split(".")[1] || ""}" (Database > Clusters > Connect)`);
    console.log("  2. Vào Network Access CỦA ĐÚNG PROJECT ĐÓ, thêm 0.0.0.0/0, chờ Active rồi chạy lại");
  } else if (unreachable) {
    console.log("KẾT LUẬN: không tới được máy chủ Atlas: mạng chặn cổng 27017 (hay gặp ở wifi trường, công ty) hoặc cụm đang Paused. Thử phát wifi từ điện thoại");
  } else {
    console.log("KẾT LUẬN: mạng và IP đều ổn. Nếu backend vẫn lỗi thì kiểm tra tên người dùng, mật khẩu trong MONGO_URI (Atlas > Database Access)");
  }
})();
