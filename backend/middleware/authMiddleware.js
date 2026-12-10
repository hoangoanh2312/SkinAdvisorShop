const jwt = require("jsonwebtoken");
const User = require("../models/User");

// Middleware xác thực (gắn trước các API cần đăng nhập).
// Frontend gửi header "Authorization: Bearer <token>"; token là JWT do backend ký khi đăng nhập
// (utils/generateToken.js), bên trong chứa id người dùng.
// Các bước: có token? -> kiểm chữ ký + hạn bằng JWT_SECRET -> tài khoản còn tồn tại và đang hoạt động?
// -> token có được cấp trước lần đổi mật khẩu gần nhất không? -> gắn req.user cho controller dùng.
// Vì đọc lại User từ DB mỗi request nên khóa tài khoản / đổi mật khẩu có hiệu lực ngay, không đợi token hết hạn.
const protect = async (req, res, next) => {
  const authorization = req.headers.authorization;

  if (!authorization || !authorization.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Vui lòng đăng nhập để tiếp tục",
    });
  }

  if (!process.env.JWT_SECRET) {
    return res.status(500).json({
      success: false,
      message: "Máy chủ chưa được cấu hình xác thực",
    });
  }

  const token = authorization.slice(7).trim();
  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Token xác thực không hợp lệ hoặc đã hết hạn",
    });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.id);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Tài khoản không còn tồn tại",
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Tài khoản đã bị vô hiệu hóa",
      });
    }

    // A password change/reset invalidates every token issued before it (log out other devices).
    if (user.passwordChangedAt && payload.iat * 1000 < user.passwordChangedAt.getTime()) {
      return res.status(401).json({ success: false, message: "Mật khẩu đã thay đổi, vui lòng đăng nhập lại" });
    }

    req.user = user;
    return next();
  } catch {
    return res.status(401).json({
      success: false,
      message: "Token xác thực không hợp lệ hoặc đã hết hạn",
    });
  }
};

// Phân quyền theo vai trò, dùng sau protect. Ví dụ: router.use(protect, authorize("admin")).
// Đây là lớp kiểm tra thật: ẩn menu admin trên frontend chỉ là giao diện.
const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: "Bạn không có quyền thực hiện thao tác này",
    });
  }

  return next();
};

module.exports = { protect, authorize };
