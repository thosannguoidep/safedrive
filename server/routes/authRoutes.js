const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/authController");
const { authRequired } = require("../middleware/auth");

router.get("/oauth-config", ctrl.oauthConfig);
router.get("/google/start", ctrl.googleRedirectStart);
router.get("/google/callback", ctrl.googleRedirectCallback);
router.post("/google", ctrl.googleVerifyLogin);
router.post("/register", ctrl.registerStudent);
router.post("/login", ctrl.loginStudent);
router.post("/social-login", ctrl.socialLoginStudent);
router.post("/forgot-password", ctrl.requestPasswordReset);
router.post("/reset-password", ctrl.confirmPasswordReset);
router.post("/staff-login", ctrl.loginStaff);
router.put("/staff-password", authRequired, ctrl.changeStaffPassword);
router.get("/me", authRequired, ctrl.me);

module.exports = router;
