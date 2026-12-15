const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/examController");
const { authRequired, adminOnly } = require("../middleware/auth");

router.get("/", ctrl.list);
router.post("/", authRequired, adminOnly, ctrl.create);
router.delete("/:id", authRequired, adminOnly, ctrl.remove);

module.exports = router;
