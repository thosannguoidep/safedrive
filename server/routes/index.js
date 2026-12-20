const express = require("express");
const router = express.Router();
const { getDatabaseStatus } = require("../config/db");

router.get("/health", (req, res) => {
  res.json({ status: "ok", database: getDatabaseStatus() });
});

router.use("/auth", require("./authRoutes"));
router.use("/categories", require("./categoryRoutes"));
router.use("/courses", require("./courseRoutes"));
router.use("/enrollments", require("./enrollmentRoutes"));
router.use("/vehicles", require("./vehicleRoutes"));
router.use("/schedules", require("./scheduleRoutes"));
router.use("/attendance", require("./attendanceRoutes"));
router.use("/students", require("./studentRoutes"));
router.use("/users", require("./userRoutes"));
router.use("/exams", require("./examRoutes"));
router.use("/reports", require("./reportRoutes"));
router.use("/audit", require("./auditRoutes"));
router.use("/accounting", require("./accountingRoutes"));
router.use("/contacts", require("./contactRoutes"));

module.exports = router;
