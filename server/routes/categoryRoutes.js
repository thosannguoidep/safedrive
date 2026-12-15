const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/categoryController");
const { authRequired, adminOnly } = require("../middleware/auth");

router.get("/", ctrl.list);
router.post("/", authRequired, adminOnly, ctrl.create);
router.put("/:id", authRequired, adminOnly, ctrl.update);
router.delete("/:id", authRequired, adminOnly, ctrl.remove);

module.exports = router;
