const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/enrollmentController");
const { authRequired, adminOnly, financeStaff, studentOnly } = require("../middleware/auth");

router.get("/promos", ctrl.promos);
router.post("/check-promo", authRequired, studentOnly, ctrl.checkPromo);
router.post("/", authRequired, studentOnly, ctrl.create);
router.get("/me", authRequired, studentOnly, ctrl.myEnrollments);
router.get("/", authRequired, financeStaff, ctrl.list);
router.put("/:id/cancel", authRequired, ctrl.cancel);
// Học viên được xem lịch sử biên lai của chính mình; Kế toán & Admin xem/thu học phí
router.get("/:id/payments", authRequired, ctrl.listPayments);
router.post("/:id/payments", authRequired, financeStaff, ctrl.addPayment);
router.put("/:id/result", authRequired, adminOnly, ctrl.setResult);
router.put("/:id/reconcile", authRequired, financeStaff, ctrl.reconcile);

module.exports = router;
