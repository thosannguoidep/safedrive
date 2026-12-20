const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/accountingController");
const { authRequired, financeStaff } = require("../middleware/auth");

// Phân hệ Kế toán chi phí: Bảo dưỡng & Vật tư xe tập lái
router.get("/expenses", authRequired, financeStaff, ctrl.listExpenses);
router.post("/expenses", authRequired, financeStaff, ctrl.createExpense);
router.put("/expenses/:id", authRequired, financeStaff, ctrl.updateExpense);
router.delete("/expenses/:id", authRequired, financeStaff, ctrl.removeExpense);

// Phân hệ Kế toán tiền lương: Bảng tính & Chi trả lương Giáo viên
router.get("/payrolls", authRequired, financeStaff, ctrl.listPayrolls);
router.post("/payrolls/sync", authRequired, financeStaff, ctrl.syncPayrollsFromAttendance);
router.post("/payrolls", authRequired, financeStaff, ctrl.upsertPayroll);
router.put("/payrolls/:id/pay", authRequired, financeStaff, ctrl.payPayroll);

module.exports = router;
