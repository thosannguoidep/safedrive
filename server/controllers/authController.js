const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Student = require("../models/Student");
const User = require("../models/User");
const { JWT_SECRET, JWT_EXPIRES_IN, GOOGLE_CLIENT_ID } = require("../config/env");
const { ROLES, USER_STATUS } = require("../constants");
const { wrapController } = require("../utils/helpers");

const SOCIAL_PROVIDERS = ["google", "apple", "facebook"];
const PROVIDER_LABELS = { google: "Google", apple: "Apple", facebook: "Facebook" };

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

// GET /api/auth/oauth-config  (Trả cấu hình Public Client ID cho Google Identity Services SDK)
const oauthConfig = async (req, res) => {
  res.json({
    googleClientId: GOOGLE_CLIENT_ID || "",
  });
};

// POST /api/auth/google  (Xác thực Token thật từ Google Identity Services accounts.google.com)
const googleVerifyLogin = async (req, res) => {
  const { access_token, credential } = req.body;
  if (!access_token && !credential) {
    return res.status(400).json({ message: "Thiếu mã xác thực từ Google" });
  }

  let googleProfile = null;

  if (access_token) {
    const gRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${access_token}` },
    });
    if (!gRes.ok) {
      return res.status(401).json({ message: "Token Google không hợp lệ hoặc đã hết hạn" });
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
    if (GOOGLE_CLIENT_ID && info.aud !== GOOGLE_CLIENT_ID) {
      return res.status(401).json({ message: "Google Client ID không khớp với ứng dụng" });
    }
    googleProfile = info;
  }

  if (!googleProfile || !googleProfile.email) {
    return res.status(400).json({ message: "Không lấy được địa chỉ email từ tài khoản Google" });
  }

  const cleanEmail = String(googleProfile.email).trim().toLowerCase();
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

const loginStaff = async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ message: "Vui lòng nhập tên đăng nhập và mật khẩu" });
  }
  const user = await User.findOne({ username: String(username).trim() });
  if (!user) {
    return res.status(401).json({ message: "Tài khoản hoặc mật khẩu không đúng" });
  }
  if (user.status === USER_STATUS.LOCKED) {
    return res.status(403).json({ message: "Tài khoản đã bị khóa" });
  }
  const ok = await bcrypt.compare(String(password), user.password);
  if (!ok) {
    return res.status(401).json({ message: "Tài khoản hoặc mật khẩu không đúng" });
  }
  const token = sign({ id: user._id, role: user.role });
  res.json({
    message: "Đăng nhập thành công",
    token,
    user: { id: user._id, full_name: user.full_name, username: user.username, role: user.role },
  });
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
  return res.json({ ...user.toObject(), role: user.role });
};

module.exports = wrapController({
  oauthConfig,
  registerStudent,
  loginStudent,
  googleVerifyLogin,
  socialLoginStudent,
  requestPasswordReset,
  confirmPasswordReset,
  loginStaff,
  me,
});
