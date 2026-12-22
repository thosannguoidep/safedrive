const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Student = require("../models/Student");
const User = require("../models/User");
const { JWT_SECRET, JWT_EXPIRES_IN, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET } = require("../config/env");
const { ROLES, USER_STATUS, normalizeStaffRole } = require("../constants");
const { wrapController } = require("../utils/helpers");

const SOCIAL_PROVIDERS = ["apple", "facebook"];
const PROVIDER_LABELS = { google: "Google", apple: "Apple", facebook: "Facebook" };

function resolveBaseOrigin(req) {
  const protoHeader = String(req.headers["x-forwarded-proto"] || "").split(",")[0].trim();
  const proto = protoHeader || req.protocol || "http";
  const host = String(req.headers["x-forwarded-host"] || req.headers.host || "localhost:3000")
    .split(",")[0]
    .trim();
  return `${proto}://${host}`;
}

function sanitizeReturnPath(raw) {
  const s = String(raw || "").trim();
  return /^[a-zA-Z0-9_-]+\.html(\?[a-zA-Z0-9=&._%-]*)?$/.test(s) ? s : "index.html";
}

async function upsertGoogleStudent(googleProfile) {
  const cleanEmail = String(googleProfile.email || "").trim().toLowerCase();
  const cleanName = String(googleProfile.name || cleanEmail.split("@")[0]).trim();
  const googleSub = String(googleProfile.sub || cleanEmail);
  const picture = String(googleProfile.picture || "");

  let student = await Student.findOne({
    $or: [{ auth_provider: "google", provider_id: googleSub }, { email: cleanEmail }],
  });

  if (!student) {
    student = await Student.create({
      full_name: cleanName,
      email: cleanEmail,
      avatar: picture,
      auth_provider: "google",
      provider_id: googleSub,
    });
  } else {
    let changed = false;
    if (!student.provider_id) {
      student.provider_id = googleSub;
      changed = true;
    }
    if (picture && student.avatar !== picture) {
      student.avatar = picture;
      changed = true;
    }
    if (changed) await student.save();
  }
  return student;
}

function sign(payload, expiresIn = JWT_EXPIRES_IN) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn });
}

function signStudentToken(student, rememberMe = true) {
  return sign(
    {
      id: student._id,
      role: ROLES.STUDENT,
      full_name: student.full_name,
      phone: student.phone || "",
      email: student.email || "",
      avatar: student.avatar || "",
      auth_provider: student.auth_provider || "local",
    },
    rememberMe ? "30d" : "24h"
  );
}

function formatStudentSession(student) {
  return {
    id: student._id,
    full_name: student.full_name,
    phone: student.phone || "",
    email: student.email || "",
    avatar: student.avatar || "",
    auth_provider: student.auth_provider || "local",
    role: ROLES.STUDENT,
  };
}

// GET /api/auth/oauth-config  (Trả cấu hình Google OAuth 2.0 thật từ máy chủ)
const oauthConfig = async (req, res) => {
  const origin = resolveBaseOrigin(req);
  res.json({
    googleClientId: GOOGLE_CLIENT_ID || "",
    hasGoogleSecret: Boolean(GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET),
    authorizedOrigin: origin,
    redirectUri: `${origin}/api/auth/google/callback`,
  });
};

// GET /api/auth/google/start  (Chuyển hướng chuẩn OAuth 2.0 Authorization Code tới https://accounts.google.com/o/oauth2/v2/auth)
const googleRedirectStart = async (req, res) => {
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
    return res.status(503).json({
      message: "Máy chủ chưa cấu hình GOOGLE_CLIENT_ID và GOOGLE_CLIENT_SECRET từ Google Cloud Console.",
    });
  }

  const origin = resolveBaseOrigin(req);
  const redirectUri = `${origin}/api/auth/google/callback`;
  const returnTo = sanitizeReturnPath(req.query.return);
  const mode = req.query.mode === "popup" ? "popup" : "redirect";

  const stateToken = jwt.sign(
    { purpose: "google_oauth_state", returnTo, mode, nonce: crypto.randomBytes(8).toString("hex") },
    JWT_SECRET,
    { expiresIn: "10m" }
  );

  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", GOOGLE_CLIENT_ID);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", "openid email profile");
  authUrl.searchParams.set("prompt", "select_account");
  authUrl.searchParams.set("state", stateToken);

  res.redirect(authUrl.toString());
};

// GET /api/auth/google/callback  (Nhận Authorization Code thật từ Google -> đổi Token tại oauth2.googleapis.com/token)
const googleRedirectCallback = async (req, res) => {
  const { code, state, error } = req.query;
  const origin = resolveBaseOrigin(req);

  const sendBridgeHtml = (payload) => {
    const safeJson = JSON.stringify(payload).replace(/</g, "\\u003c");
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    return res.send(`<!DOCTYPE html><html lang="vi"><head><meta charset="UTF-8"><title>Xác thực Google...</title></head><body>
<script>
(function() {
  var data = ${safeJson};
  if (data.ok) {
    if (window.opener && !window.opener.closed) {
      window.opener.postMessage({
        type: "SAFEDRIVE_OAUTH_SUCCESS",
        token: data.token,
        user: data.user,
        message: "Đăng nhập Google thành công!"
      }, window.location.origin);
      window.close();
      return;
    }
    try {
      localStorage.setItem("sd_token", data.token);
      localStorage.setItem("sd_user", JSON.stringify(data.user));
      sessionStorage.setItem("sd_flash_toast", "Đăng nhập Google thành công!");
    } catch (e) {}
    window.location.replace("/" + (data.returnTo || "index.html"));
  } else {
    if (window.opener && !window.opener.closed) {
      window.opener.postMessage({
        type: "SAFEDRIVE_OAUTH_ERROR",
        message: data.message || "Đăng nhập Google thất bại"
      }, window.location.origin);
      window.close();
      return;
    }
    window.location.replace("/login.html");
  }
})();
</script></body></html>`);
  };

  if (error || !code || !state) {
    return sendBridgeHtml({ ok: false, message: "Bạn đã hủy hoặc từ chối đăng nhập Google." });
  }

  let statePayload;
  try {
    statePayload = jwt.verify(String(state), JWT_SECRET);
  } catch (e) {
    return sendBridgeHtml({ ok: false, message: "Phiên OAuth state đã hết hạn, vui lòng thử lại." });
  }
  if (!statePayload || statePayload.purpose !== "google_oauth_state") {
    return sendBridgeHtml({ ok: false, message: "State xác thực OAuth không hợp lệ." });
  }

  const redirectUri = `${origin}/api/auth/google/callback`;
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code: String(code),
      client_id: GOOGLE_CLIENT_ID,
      client_secret: GOOGLE_CLIENT_SECRET,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }).toString(),
  });

  if (!tokenRes.ok) {
    return sendBridgeHtml({ ok: false, message: "Không đổi được mã xác thực từ máy chủ Google." });
  }
  const tokenData = await tokenRes.json();
  const profileRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  });
  if (!profileRes.ok) {
    return sendBridgeHtml({ ok: false, message: "Không lấy được hồ sơ người dùng từ Google API." });
  }
  const googleProfile = await profileRes.json();
  if (!googleProfile || !googleProfile.email) {
    return sendBridgeHtml({ ok: false, message: "Tài khoản Google không cung cấp địa chỉ email." });
  }

  const student = await upsertGoogleStudent(googleProfile);
  const token = signStudentToken(student, true);
  return sendBridgeHtml({
    ok: true,
    token,
    user: formatStudentSession(student),
    returnTo: sanitizeReturnPath(statePayload.returnTo),
  });
};

// POST /api/auth/google  (Xác thực Token thật từ Google Identity Services accounts.google.com/gsi/client)
const googleVerifyLogin = async (req, res) => {
  if (!GOOGLE_CLIENT_ID) {
    return res.status(503).json({
      message: "Chưa cấu hình GOOGLE_CLIENT_ID trên máy chủ. Vui lòng thiết lập biến môi trường GOOGLE_CLIENT_ID từ Google Cloud Console.",
    });
  }

  const { access_token, credential } = req.body;
  if (!access_token && !credential) {
    return res.status(400).json({ message: "Thiếu mã xác thực OAuth 2.0 từ Google" });
  }

  let googleProfile = null;

  if (access_token) {
    // Đối chiếu chữ ký & Client ID trực tiếp với máy chủ Google để chống giả mạo token chéo ứng dụng
    const infoRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(access_token)}`
    );
    if (!infoRes.ok) {
      return res.status(401).json({ message: "Access Token Google không hợp lệ hoặc đã hết hạn" });
    }
    const tokenInfo = await infoRes.json();
    if (tokenInfo.aud !== GOOGLE_CLIENT_ID && tokenInfo.azp !== GOOGLE_CLIENT_ID) {
      return res.status(401).json({ message: "Token không được cấp cho Google Client ID của SafeDrive" });
    }

    const gRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${access_token}` },
    });
    if (!gRes.ok) {
      return res.status(401).json({ message: "Không truy xuất được hồ sơ từ Google UserInfo API" });
    }
    googleProfile = await gRes.json();
  } else if (credential) {
    const gRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
    );
    if (!gRes.ok) {
      return res.status(401).json({ message: "ID Token Google không hợp lệ hoặc đã hết hạn" });
    }
    const info = await gRes.json();
    if (info.aud !== GOOGLE_CLIENT_ID) {
      return res.status(401).json({ message: "Google Client ID không khớp với ứng dụng" });
    }
    googleProfile = info;
  }

  if (!googleProfile || !googleProfile.email) {
    return res.status(400).json({ message: "Không lấy được địa chỉ email từ tài khoản Google" });
  }

  const student = await upsertGoogleStudent(googleProfile);
  const token = signStudentToken(student, true);
  res.json({
    message: "Đăng nhập Google thành công!",
    token,
    user: formatStudentSession(student),
  });
};

const registerStudent = async (req, res) => {
  const { full_name, phone, email, password, id_card_no, address } = req.body;
  const cleanName = String(full_name || "").trim();
  const cleanPhone = String(phone || "").trim();
  const cleanEmail = email ? String(email).trim().toLowerCase() : "";

  if (!cleanName || !cleanPhone || !password) {
    return res.status(400).json({ message: "Vui lòng nhập đầy đủ họ tên, số điện thoại và mật khẩu" });
  }
  if (!/^0\d{9}$/.test(cleanPhone)) {
    return res.status(400).json({ message: "Số điện thoại phải gồm 10 chữ số, bắt đầu bằng 0" });
  }
  if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return res.status(400).json({ message: "Địa chỉ Email không hợp lệ" });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ message: "Mật khẩu phải có ít nhất 6 ký tự" });
  }

  const existed = await Student.findOne({ phone: cleanPhone });
  if (existed) {
    return res.status(409).json({ message: "Số điện thoại này đã được đăng ký tài khoản" });
  }
  const hashed = await bcrypt.hash(String(password), 10);
  const student = await Student.create({
    full_name: cleanName,
    phone: cleanPhone,
    email: cleanEmail,
    id_card_no: id_card_no ? String(id_card_no).trim() : "",
    address: address ? String(address).trim() : "",
    password: hashed,
    auth_provider: "local",
  });
  const token = signStudentToken(student, true);
  res.status(201).json({
    message: "Đăng ký thành công",
    token,
    user: formatStudentSession(student),
  });
};

// POST /api/auth/login  (Hỗ trợ đăng nhập bằng Số điện thoại HOẶC Email + tùy chọn Remember Me)
const loginStudent = async (req, res) => {
  const { phone, identifier, password, remember } = req.body;
  const rawLogin = String(identifier || phone || "").trim();
  if (!rawLogin || !password) {
    return res.status(400).json({ message: "Vui lòng nhập số điện thoại (hoặc email) và mật khẩu" });
  }

  const isEmail = rawLogin.includes("@");
  const student = await Student.findOne(isEmail ? { email: rawLogin.toLowerCase() } : { phone: rawLogin });
  if (!student) {
    return res.status(401).json({ message: "Thông tin tài khoản hoặc mật khẩu không chính xác" });
  }
  if (!student.password) {
    const label = PROVIDER_LABELS[student.auth_provider] || "mạng xã hội";
    return res.status(400).json({
      message: `Tài khoản này đăng ký qua ${label}. Hãy chọn "Tiếp tục với ${label}" hoặc dùng Quên mật khẩu để tạo mật khẩu riêng.`,
    });
  }
  if (!(await bcrypt.compare(String(password), student.password))) {
    return res.status(401).json({ message: "Thông tin tài khoản hoặc mật khẩu không chính xác" });
  }
  const token = signStudentToken(student, remember !== false);
  res.json({
    message: "Đăng nhập thành công",
    token,
    user: formatStudentSession(student),
  });
};

// POST /api/auth/social-login  (Xác thực OAuth qua Google, Apple, Facebook)
const socialLoginStudent = async (req, res) => {
  const { provider, email, full_name, phone, provider_id, avatar } = req.body;
  const cleanProvider = String(provider || "").toLowerCase();
  if (!SOCIAL_PROVIDERS.includes(cleanProvider)) {
    return res.status(400).json({ message: "Phương thức đăng nhập không được hỗ trợ" });
  }

  const cleanEmail = String(email || "").trim().toLowerCase();
  let cleanName = String(full_name || "").trim();
  const cleanPhone = String(phone || "").trim();
  const cleanProviderId = String(provider_id || `${cleanProvider}:${cleanEmail}`).trim();
  const rawAvatar = String(avatar || "").trim();
  const cleanAvatar =
    rawAvatar.length <= 2048 &&
    (/^https:\/\//i.test(rawAvatar) || /^data:image\/svg\+xml[,;]/i.test(rawAvatar))
      ? rawAvatar
      : "";

  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return res.status(400).json({ message: "Địa chỉ email xác thực không hợp lệ" });
  }

  if (!cleanName) {
    // Suy ra tên hiển thị tự nhiên từ tiền tố email nếu người dùng đăng nhập nhanh bằng email mới
    const localPart = cleanEmail.split("@")[0].replace(/[._-]+/g, " ");
    cleanName = localPart
      .split(" ")
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");
  }

  const orQuery = [{ email: cleanEmail }];
  if (cleanProviderId) {
    orQuery.unshift({ auth_provider: cleanProvider, provider_id: cleanProviderId });
  }
  let student = await Student.findOne({ $or: orQuery });

  if (!student) {
    if (cleanPhone && !/^0\d{9}$/.test(cleanPhone)) {
      return res.status(400).json({ message: "Số điện thoại phải gồm 10 chữ số, bắt đầu bằng 0" });
    }
    if (cleanPhone) {
      const phoneDup = await Student.findOne({ phone: cleanPhone });
      if (phoneDup) {
        return res.status(409).json({
          message: "Số điện thoại này đã thuộc tài khoản khác, vui lòng bỏ trống hoặc dùng SĐT khác",
        });
      }
    }

    const createPayload = {
      full_name: cleanName || "Học viên SafeDrive",
      email: cleanEmail,
      avatar: cleanAvatar,
      auth_provider: cleanProvider,
      provider_id: cleanProviderId,
    };
    if (cleanPhone) createPayload.phone = cleanPhone;
    student = await Student.create(createPayload);
  } else {
    let changed = false;
    if (!student.provider_id && cleanProviderId) {
      student.provider_id = cleanProviderId;
      changed = true;
    }
    if (cleanAvatar && !student.avatar) {
      student.avatar = cleanAvatar;
      changed = true;
    }
    if (cleanName && (!student.full_name || student.full_name === "Học viên SafeDrive")) {
      student.full_name = cleanName;
      changed = true;
    }
    if (!student.phone && cleanPhone && /^0\d{9}$/.test(cleanPhone)) {
      const phoneDup = await Student.findOne({ phone: cleanPhone, _id: { $ne: student._id } });
      if (!phoneDup) {
        student.phone = cleanPhone;
        changed = true;
      }
    }
    if (changed) await student.save();
  }

  const token = signStudentToken(student, true);
  res.json({
    message: `Đã xác thực qua ${PROVIDER_LABELS[cleanProvider]}`,
    token,
    user: formatStudentSession(student),
  });
};

// POST /api/auth/forgot-password  (Sinh mã OTP 6 chữ số có chữ ký HMAC không trạng thái - chạy hoàn hảo trên Serverless)
const requestPasswordReset = async (req, res) => {
  const rawTarget = String(req.body.identifier || req.body.phone || "").trim();
  if (!rawTarget) {
    return res.status(400).json({ message: "Vui lòng nhập số điện thoại hoặc email đã đăng ký" });
  }

  const isEmail = rawTarget.includes("@");
  const student = await Student.findOne(isEmail ? { email: rawTarget.toLowerCase() } : { phone: rawTarget });
  if (!student) {
    return res.status(404).json({ message: "Không tìm thấy tài khoản Học viên khớp với thông tin này" });
  }

  const otp = String(crypto.randomInt(100000, 999999));
  const otpHash = crypto.createHmac("sha256", JWT_SECRET).update(`${student._id}:${otp}`).digest("hex");
  const resetToken = jwt.sign(
    { purpose: "pwd_reset", sid: String(student._id), hash: otpHash },
    JWT_SECRET,
    { expiresIn: "10m" }
  );

  const masked = student.phone
    ? student.phone.slice(0, 3) + "****" + student.phone.slice(-3)
    : student.email;

  res.json({
    message: `Mã xác thực OTP đã được tạo cho tài khoản ${masked}`,
    reset_token: resetToken,
    masked_target: masked,
    // Trả về mã OTP mô phỏng SMS/Email Gateway để người dùng nhập trực tiếp trên môi trường chưa gắn SMS trả phí
    demo_otp: otp,
  });
};

// POST /api/auth/reset-password  (Xác minh mã OTP 6 chữ số & đặt mật khẩu mới)
const confirmPasswordReset = async (req, res) => {
  const { reset_token, otp, new_password } = req.body;
  if (!reset_token || !otp || !new_password) {
    return res.status(400).json({ message: "Vui lòng nhập đầy đủ mã OTP và mật khẩu mới" });
  }
  if (String(new_password).length < 6) {
    return res.status(400).json({ message: "Mật khẩu mới phải có ít nhất 6 ký tự" });
  }

  let payload;
  try {
    payload = jwt.verify(reset_token, JWT_SECRET);
  } catch (e) {
    return res.status(400).json({ message: "Mã OTP đã hết hạn (quá 10 phút), vui lòng yêu cầu mã mới" });
  }
  if (!payload || payload.purpose !== "pwd_reset") {
    return res.status(400).json({ message: "Phiên khôi phục mật khẩu không hợp lệ" });
  }

  const expectedHash = crypto
    .createHmac("sha256", JWT_SECRET)
    .update(`${payload.sid}:${String(otp).trim()}`)
    .digest("hex");

  if (expectedHash !== payload.hash) {
    return res.status(400).json({ message: "Mã xác thực OTP không chính xác" });
  }

  const student = await Student.findById(payload.sid);
  if (!student) {
    return res.status(404).json({ message: "Không tìm thấy tài khoản Học viên" });
  }

  student.password = await bcrypt.hash(String(new_password), 10);
  await student.save();

  const token = signStudentToken(student, true);
  res.json({
    message: "Đặt lại mật khẩu thành công!",
    token,
    user: formatStudentSession(student),
  });
};

// Bộ đếm chống dò mật khẩu cổng nội bộ (Brute-force Rate Limiter: tối đa 5 lần sai liên tiếp / 5 phút)
const staffLoginAttempts = new Map();
const STAFF_MAX_ATTEMPTS = 5;
const STAFF_LOCK_WINDOW_MS = 5 * 60 * 1000;

function getAttemptKey(req, username) {
  const ip = String(req.headers["x-forwarded-for"] || req.ip || "local").split(",")[0].trim();
  return `${ip}::${String(username || "").trim().toLowerCase()}`;
}

const loginStaff = async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ message: "Vui lòng nhập tên đăng nhập và mật khẩu" });
  }
  const cleanUser = String(username).trim();
  const attemptKey = getAttemptKey(req, cleanUser);
  const now = Date.now();
  const record = staffLoginAttempts.get(attemptKey);
  if (record && record.lockedUntil && record.lockedUntil > now) {
    const remainSec = Math.ceil((record.lockedUntil - now) / 1000);
    return res.status(429).json({
      message: `Tài khoản tạm khóa bảo mật do nhập sai quá ${STAFF_MAX_ATTEMPTS} lần. Vui lòng thử lại sau ${remainSec} giây.`,
    });
  }

  const registerFail = () => {
    const cur = staffLoginAttempts.get(attemptKey);
    const count = cur && now - cur.firstAt < STAFF_LOCK_WINDOW_MS ? cur.count + 1 : 1;
    const next = {
      count,
      firstAt: cur && count > 1 ? cur.firstAt : now,
      lockedUntil: count >= STAFF_MAX_ATTEMPTS ? now + STAFF_LOCK_WINDOW_MS : 0,
    };
    staffLoginAttempts.set(attemptKey, next);
    return Math.max(0, STAFF_MAX_ATTEMPTS - count);
  };

  const user =
    (await User.findOne({ username: cleanUser })) ||
    (cleanUser !== cleanUser.toLowerCase() ? await User.findOne({ username: cleanUser.toLowerCase() }) : null);
  if (!user) {
    registerFail();
    return res.status(401).json({ message: "Tài khoản hoặc mật khẩu không đúng" });
  }
  if (user.status === USER_STATUS.LOCKED) {
    return res.status(403).json({ message: "Tài khoản đã bị khóa" });
  }
  const ok = await bcrypt.compare(String(password), user.password);
  if (!ok) {
    const remain = registerFail();
    return res.status(401).json({
      message:
        remain === 0
          ? `Nhập sai quá ${STAFF_MAX_ATTEMPTS} lần liên tiếp. Tạm khóa đăng nhập trong 5 phút.`
          : `Tài khoản hoặc mật khẩu không đúng (còn ${remain} lần thử)`,
    });
  }

  staffLoginAttempts.delete(attemptKey);
  const staffRole = normalizeStaffRole(user.role);
  const token = sign({ id: user._id, role: staffRole });
  res.json({
    message: "Đăng nhập thành công",
    token,
    user: { id: user._id, full_name: user.full_name, username: user.username, role: staffRole },
  });
};

// PUT /api/auth/staff-password  (Nhân sự tự đổi mật khẩu của chính mình để không dùng mật khẩu mặc định)
const changeStaffPassword = async (req, res) => {
  if (req.user.role === ROLES.STUDENT) {
    return res.status(403).json({ message: "Chỉ dành cho tài khoản nhân sự nội bộ" });
  }
  const { current_password, new_password } = req.body;
  if (!current_password || !new_password) {
    return res.status(400).json({ message: "Vui lòng nhập mật khẩu hiện tại và mật khẩu mới" });
  }
  if (String(new_password).length < 6) {
    return res.status(400).json({ message: "Mật khẩu mới phải có ít nhất 6 ký tự" });
  }
  const user = await User.findById(req.user.id);
  if (!user) {
    return res.status(404).json({ message: "Không tìm thấy tài khoản nhân sự" });
  }
  const ok = await bcrypt.compare(String(current_password), user.password);
  if (!ok) {
    return res.status(400).json({ message: "Mật khẩu hiện tại không chính xác" });
  }
  user.password = await bcrypt.hash(String(new_password), 10);
  await user.save();
  res.json({ message: "Đã cập nhật mật khẩu bảo mật mới thành công" });
};

const me = async (req, res) => {
  if (req.user.role === ROLES.STUDENT) {
    const student = await Student.findById(req.user.id);
    if (!student) return res.status(401).json({ message: "Tài khoản không tồn tại" });
    const obj = student.toObject();
    const has_password = Boolean(obj.password);
    delete obj.password;
    return res.json({ ...obj, has_password, role: ROLES.STUDENT });
  }
  const user = await User.findById(req.user.id).select("-password");
  if (!user) return res.status(401).json({ message: "Tài khoản không tồn tại" });
  const staffRole = normalizeStaffRole(user.role);
  return res.json({ ...user.toObject(), role: staffRole });
};

module.exports = wrapController({
  oauthConfig,
  googleRedirectStart,
  googleRedirectCallback,
  registerStudent,
  loginStudent,
  googleVerifyLogin,
  socialLoginStudent,
  requestPasswordReset,
  confirmPasswordReset,
  loginStaff,
  changeStaffPassword,
  me,
});
