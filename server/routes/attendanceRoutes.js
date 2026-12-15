const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/attendanceController");
const { authRequired, staffOnly } = require("../middleware/auth");

router.post("/", authRequired, staffOnly, ctrl.markAttendance);
// Học viên xem tiến độ của chính mình; nhân viên xem của bất kỳ học viên nào
router.get("/progress/:student_id", authRequired, (req, res, next) => {
  if (req.user.role === "student" && req.user.id !== req.params.student_id) {
    return res.status(403).json({ message: "Không đủ quyền truy cập" });
  }
  next();
}, ctrl.progressByStudent);

module.exports = router;
