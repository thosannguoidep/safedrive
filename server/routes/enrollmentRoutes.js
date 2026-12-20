const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/enrollmentController");
const { authRequired, adminOnly, studentOnly } = require("../middleware/auth");

router.get("/promos", ctrl.promos);
router.post("/check-promo", authRequired, studentOnly, ctrl.checkPromo);
router.post("/", authRequired, studentOnly, ctrl.create);
router.get("/me", authRequired, studentOnly, ctrl.myEnrollments);
router.get("/", authRequired, adminOnly, ctrl.list);
router.put("/:id/cancel", authRequired, ctrl.cancel);
// Học viên được xem lịch sử biên lai của chính mình; Admin & Kiểm toán viên xem để đối soát
router.get("/:id/payments", authRequired, ctrl.listPayments);
router.post("/:id/payments", authRequired, adminOnly, ctrl.addPayment);
router.put("/:id/result", authRequired, adminOnly, ctrl.setResult);
router.put("/:id/reconcile", authRequired, adminOnly, ctrl.reconcile);

module.exports = router;
