const { analyzeSkin: analyzeSkinImage } = require("../services/skinAnalysis/skinAnalysisService");
const { SkinAnalysisProviderError } = require("../services/skinAnalysis/providers/geminiVisionProvider");
const SkinAnalysis = require("../models/SkinAnalysis");

const SELF_SKIN_TYPES = new Set(["oily", "dry", "normal", "combination", "sensitive"]);
const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const hasImageSignature = (buffer, mimeType) => {
  if (!Buffer.isBuffer(buffer)) return false;
  if (mimeType === "image/jpeg") return buffer.length >= 4 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  if (mimeType === "image/png") return buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (mimeType === "image/webp") return buffer.length >= 12 && buffer.subarray(0, 4).toString("ascii") === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WEBP";
  return false;
};

// Thông báo theo đúng nguyên nhân; chi tiết kỹ thuật chỉ ghi vào nhật ký máy chủ
const PROVIDER_MESSAGES = {
  SKIN_ANALYSIS_RATE_LIMITED: [429, "Gemini đang giới hạn số lượt phân tích (hết lượt miễn phí trong lúc này). Vui lòng thử lại sau ít phút"],
  SKIN_ANALYSIS_PROVIDER_UNAVAILABLE: [503, "Gemini đang quá tải, vui lòng thử lại sau ít phút"],
  SKIN_ANALYSIS_NETWORK: [503, "Máy chủ không kết nối được tới Gemini, vui lòng kiểm tra Internet rồi thử lại"],
  SKIN_ANALYSIS_TIMEOUT: [504, "Gemini phản hồi quá lâu, vui lòng thử lại"],
  SKIN_ANALYSIS_INVALID_RESPONSE: [502, "Gemini trả kết quả không hợp lệ, vui lòng thử lại"],
  SKIN_ANALYSIS_NOT_CONFIGURED: [503, "Máy chủ chưa cấu hình Gemini (thiếu GEMINI_API_KEY hoặc GEMINI_MODEL)"],
  SKIN_ANALYSIS_MODEL_NOT_FOUND: [503, "Tên mô hình Gemini trong cấu hình không tồn tại hoặc đã ngừng (kiểm tra GEMINI_MODEL)"],
  SKIN_ANALYSIS_BAD_KEY_OR_REQUEST: [503, "Khóa Gemini không hợp lệ, hết hạn hoặc chưa được bật (kiểm tra GEMINI_API_KEY)"],
};

const analyzeSkin = async (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: "Vui lòng chọn ảnh cần phân tích" });
  if (req.body?.consent !== "true") return res.status(400).json({ success: false, message: "Bạn cần đồng ý sử dụng ảnh để phân tích đặc điểm da" });
  if (!ALLOWED_MIME_TYPES.has(req.file.mimetype) || !hasImageSignature(req.file.buffer, req.file.mimetype)) {
    return res.status(400).json({ success: false, message: "Ảnh phải có định dạng JPEG, PNG hoặc WebP hợp lệ" });
  }
  const source = req.body?.source === "camera" ? "camera" : "upload";
  // Optional, user-provided context (like SkinCam's age + skin type step). Never inferred from the photo.
  const age = Number.parseInt(req.body?.age, 10);
  const context = {
    age: Number.isInteger(age) && age >= 13 && age <= 100 ? age : null,
    selfSkinType: SELF_SKIN_TYPES.has(req.body?.selfSkinType) ? req.body.selfSkinType : null,
  };
  try {
    const data = await analyzeSkinImage({ buffer: req.file.buffer, mimeType: req.file.mimetype, source, context });
    await SkinAnalysis.create({ user: req.user._id, source, image: { url: null, publicId: null }, result: data.analysis, recommendedProducts: data.recommendations.map((item) => ({ product: item.product.id, score: item.score, reasons: item.reasons })) });
    return res.status(200).json({ success: true, data });
  } catch (error) {
    if (error instanceof SkinAnalysisProviderError) {
      console.warn(`[Phân tích da] ${error.code}${error.detail ? ` – ${error.detail}` : ""}`);
      const [status, message] = PROVIDER_MESSAGES[error.code] || PROVIDER_MESSAGES.SKIN_ANALYSIS_PROVIDER_UNAVAILABLE;
      return res.status(status).json({ success: false, code: error.code, message });
    }
    console.error("[Phân tích da] lỗi không mong đợi:", error);
    return res.status(500).json({ success: false, message: "Không thể phân tích ảnh lúc này" });
  }
};

module.exports = { analyzeSkin, hasImageSignature, ALLOWED_MIME_TYPES };
