const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/scheduleController");
const { authRequired, staffOnly, adminOnly, studentOnly } = require("../middleware/auth");

router.get("/me", authRequired, studentOnly, ctrl.mySchedules);
router.get("/instructor-stats", authRequired, staffOnly, ctrl.instructorStats);
router.get("/", authRequired, staffOnly, ctrl.list);
router.post("/", authRequired, adminOnly, ctrl.create);
router.put("/:id", authRequired, adminOnly, ctrl.update);
router.delete("/:id", authRequired, adminOnly, ctrl.remove);

module.exports = router;
