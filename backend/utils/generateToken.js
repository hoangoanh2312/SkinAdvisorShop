const jwt = require("jsonwebtoken");

// Tạo JWT sau khi đăng nhập thành công: chứa id + vai trò, ký bằng JWT_SECRET (chỉ server biết), hết hạn sau 7 ngày.
// Client không sửa được nội dung token vì sửa sẽ làm sai chữ ký; protect() kiểm tra lại mỗi request.
const generateToken = (user) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured");
  }

  return jwt.sign(
    {
      id: user._id.toString(),
      role: user.role,
    },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
};

module.exports = generateToken;
