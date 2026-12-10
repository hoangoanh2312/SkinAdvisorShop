const mongoose = require("mongoose");

const sanitizeErrorMessage = (message = "") =>
  message
    .replace(/mongodb(?:\+srv)?:\/\/[^\s]+/gi, "[MongoDB URI hidden]")
    .replace(/\/\/([^:@/\s]+):([^@/\s]+)@/g, "//[credentials hidden]@");

// Lỗi tra cứu DNS bản ghi SRV của chuỗi mongodb+srv:// (thường do DNS của nhà mạng hoặc wifi không trả bản ghi SRV)
const isSrvDnsError = (error) => /querySrv|ENOTFOUND|ECONNREFUSED _mongodb|ETIMEOUT _mongodb|ESERVFAIL/i.test(error?.message || "");

const hintFor = (message = "") => {
  if (/querySrv|_mongodb\._tcp|ESERVFAIL|ETIMEOUT|EAI_AGAIN|getaddrinfo/i.test(message)) {
    return "Gợi ý: mạng hiện tại không tra được địa chỉ Atlas, kể cả qua DNS công cộng. Kiểm tra Internet, tắt VPN, hoặc phát wifi từ điện thoại rồi chạy lại.";
  }
  if (/SSL alert number 80|tlsv1 alert internal error|whitelist|not authorized|IP that isn't whitelisted/i.test(message)) {
    return "Gợi ý: Atlas đang chặn IP này. Vào MongoDB Atlas > Network Access > Add Current IP Address, đợi trạng thái Active rồi chạy lại backend.";
  }
  if (/bad auth|Authentication failed/i.test(message)) {
    return "Gợi ý: sai tên đăng nhập hoặc mật khẩu trong MONGO_URI (Atlas > Database Access).";
  }
  if (/Server selection timed out|ECONNREFUSED|ETIMEDOUT/i.test(message)) {
    return "Gợi ý: kiểm tra mạng, IP trong Atlas Network Access, và cụm Atlas có đang bị tạm dừng (Paused) không.";
  }
  return "";
};

const connectOnce = () => mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });

const connectDB = async () => {
  if (!process.env.MONGO_URI) {
    console.error("MongoDB connection failed: MONGO_URI is not configured");
    process.exit(1);
  }

  try {
    // Báo lỗi sau vài giây thay vì chờ khoảng 30 giây khi không vào được Atlas
    await connectOnce();
    console.log("MongoDB connected successfully");
    mongoose.connection.on("disconnected", () => console.error("MongoDB disconnected — API sẽ trả 503 cho tới khi kết nối lại. Kiểm tra mạng / Atlas Network Access."));
    mongoose.connection.on("reconnected", () => console.log("MongoDB reconnected"));
  } catch (error) {
    const safeMessage = sanitizeErrorMessage(error.message);
    console.error(`MongoDB connection failed: ${safeMessage}`);
    const hint = hintFor(error.message);
    if (hint) console.error(hint);
    process.exit(1);
  }
};

module.exports = connectDB;
module.exports.hintFor = hintFor;
module.exports.isSrvDnsError = isSrvDnsError;
