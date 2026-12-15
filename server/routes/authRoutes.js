const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/authController");
const { authRequired } = require("../middleware/auth");

router.post("/register", ctrl.registerStudent);
router.post("/login", ctrl.loginStudent);
router.post("/social-login", ctrl.socialLoginStudent);
router.post("/staff-login", ctrl.loginStaff);
router.get("/me", authRequired, ctrl.me);

module.exports = router;
