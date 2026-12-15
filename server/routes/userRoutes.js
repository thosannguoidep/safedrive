const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/userController");
const { authRequired, adminOnly } = require("../middleware/auth");

router.get("/", authRequired, adminOnly, ctrl.list);
router.post("/", authRequired, adminOnly, ctrl.create);
router.put("/:id/status", authRequired, adminOnly, ctrl.setStatus);
router.put("/:id/role", authRequired, adminOnly, ctrl.setRole);
router.put("/:id/password", authRequired, adminOnly, ctrl.resetPassword);

module.exports = router;
