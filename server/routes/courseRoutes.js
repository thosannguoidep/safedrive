const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/courseController");
const reviewCtrl = require("../controllers/reviewController");
const { authRequired, adminOnly, studentOnly } = require("../middleware/auth");

router.get("/", ctrl.list);
router.get("/:id", ctrl.detail);
router.post("/", authRequired, adminOnly, ctrl.create);
router.put("/:id", authRequired, adminOnly, ctrl.update);
router.delete("/:id", authRequired, adminOnly, ctrl.remove);

router.get("/:id/reviews", reviewCtrl.listByCourse);
router.post("/:id/reviews", authRequired, studentOnly, reviewCtrl.create);

module.exports = router;
