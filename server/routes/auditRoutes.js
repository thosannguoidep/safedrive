const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/auditController");
const { authRequired, auditorOnly, auditViewers } = require("../middleware/auth");

// Xem dữ liệu kiểm toán: Kiểm toán viên + Quản trị viên (chỉ đọc)
router.get("/summary", authRequired, auditViewers, ctrl.summary);
router.get("/ledger", authRequired, auditViewers, ctrl.ledger);
router.get("/payments", authRequired, auditViewers, ctrl.payments);
router.get("/records", authRequired, auditViewers, ctrl.listRecords);
router.get("/export", authRequired, auditViewers, ctrl.exportData);

// Ghi nhận kết luận kiểm toán: chỉ Kiểm toán viên (đảm bảo tính độc lập)
router.post("/records", authRequired, auditorOnly, ctrl.createRecord);

module.exports = router;
