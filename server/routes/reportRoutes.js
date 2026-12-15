const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/reportController");
const { authRequired, reportViewers } = require("../middleware/auth");

router.get("/summary", authRequired, reportViewers, ctrl.summary);
router.get("/export", authRequired, reportViewers, ctrl.exportData);

module.exports = router;
