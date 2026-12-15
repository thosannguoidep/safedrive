const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/studentController");
const { authRequired, adminOnly, studentOnly } = require("../middleware/auth");

router.put("/me", authRequired, studentOnly, ctrl.updateProfile);
router.get("/", authRequired, adminOnly, ctrl.list);
router.get("/:id", authRequired, adminOnly, ctrl.detail);
router.put("/:id", authRequired, adminOnly, ctrl.update);

module.exports = router;
