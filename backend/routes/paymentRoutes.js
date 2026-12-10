const express = require("express");
const { getBankTransfer, confirmBankTransfer, createZalopayPayment, zalopayCallback, zalopayReturn, zalopayStatus } = require("../controllers/paymentController");
const { protect } = require("../middleware/authMiddleware");

const { paymentCapabilities } = require("../services/paymentCapabilities");
const router = express.Router();
router.get("/methods", (_req, res) => res.set("Cache-Control", "no-store").json({ success: true, data: paymentCapabilities() }));
router.get("/bank-transfer/:orderId", protect, getBankTransfer);
router.post("/bank-transfer/:orderId/confirm", protect, confirmBankTransfer);
router.post("/zalopay/create", protect, createZalopayPayment);
router.post("/zalopay/callback", zalopayCallback);
router.get("/zalopay/return", zalopayReturn);
router.get("/zalopay/status/:orderId", protect, zalopayStatus);

module.exports = router;
