const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/authController");
const { authRequired } = require("../middleware/auth");

router.get("/oauth-config", ctrl.oauthConfig);
router.post("/register", ctrl.registerStudent);
router.post("/login", ctrl.loginStudent);
router.post("/google", ctrl.googleVerifyLogin);
router.post("/social-login", ctrl.socialLoginStudent);
router.post("/forgot-password", ctrl.requestPasswordReset);
router.post("/reset-password", ctrl.confirmPasswordReset);
router.post("/staff-login", ctrl.loginStaff);
router.get("/me", authRequired, ctrl.me);

module.exports = router;
