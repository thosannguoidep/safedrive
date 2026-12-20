const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/reportController");
const { authRequired, adminOnly, reportViewers } = require("../middleware/auth");

router.get("/summary", authRequired, reportViewers, ctrl.summary);
router.get("/export", authRequired, reportViewers, ctrl.exportData);
router.post("/reset-demo", authRequired, adminOnly, ctrl.resetDemo);

module.exports = router;
