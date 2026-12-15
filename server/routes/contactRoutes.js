const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/contactController");
const { authRequired, adminOnly } = require("../middleware/auth");

router.post("/", ctrl.create);
router.get("/", authRequired, adminOnly, ctrl.list);
router.put("/:id", authRequired, adminOnly, ctrl.update);
router.delete("/:id", authRequired, adminOnly, ctrl.remove);

module.exports = router;
