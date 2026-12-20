const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/auditController");
const { authRequired, financeStaff } = require("../middleware/auth");

// Phân hệ Kế toán đối soát học phí & công nợ (Kế toán viên & Quản trị viên)
router.get("/summary", authRequired, financeStaff, ctrl.summary);
router.get("/ledger", authRequired, financeStaff, ctrl.ledger);
router.get("/payments", authRequired, financeStaff, ctrl.payments);
router.get("/records", authRequired, financeStaff, ctrl.listRecords);
router.get("/export", authRequired, financeStaff, ctrl.exportData);
router.post("/records", authRequired, financeStaff, ctrl.createRecord);

module.exports = router;
