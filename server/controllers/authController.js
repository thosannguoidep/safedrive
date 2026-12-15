const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Student = require("../models/Student");
const User = require("../models/User");
const { JWT_SECRET, JWT_EXPIRES_IN } = require("../config/env");
const { ROLES, USER_STATUS } = require("../constants");
const { wrapController } = require("../utils/helpers");

const SOCIAL_PROVIDERS = ["google", "apple", "facebook"];
const PROVIDER_LABELS = { google: "Google", apple: "Apple", facebook: "Facebook" };

function sign(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

function formatStudentSession(student) {
  return {
    id: student._id,
    full_name: student.full_name,
    phone: student.phone || "",
    email: student.email || "",
    auth_provider: student.auth_provider || "local",
    role: ROLES.STUDENT,
  };
}

const registerStudent = async (req, res) => {
  const { full_name, phone, email, password, id_card_no, address } = req.body;
  const cleanName = String(full_name || "").trim();
  const cleanPhone = String(phone || "").trim();

  if (!cleanName || !cleanPhone || !password) {
    return res.status(400).json({ message: "Vui lòng nhập đầy đủ họ tên, số điện thoại và mật khẩu" });
  }
  if (!/^0\d{9}$/.test(cleanPhone)) {
    return res.status(400).json({ message: "Số điện thoại phải gồm 10 chữ số, bắt đầu bằng 0" });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ message: "Mật khẩu phải có ít nhất 6 ký tự" });
  }

  const existed = await Student.findOne({ phone: cleanPhone });
  if (existed) {
    return res.status(409).json({ message: "Số điện thoại đã được đăng ký" });
  }
  const hashed = await bcrypt.hash(String(password), 10);
  const student = await Student.create({
    full_name: cleanName,
    phone: cleanPhone,
    email: email ? String(email).trim().toLowerCase() : "",
    id_card_no: id_card_no ? String(id_card_no).trim() : "",
    address: address ? String(address).trim() : "",
    password: hashed,
    auth_provider: "local",
  });
  const token = sign({ id: student._id, role: ROLES.STUDENT });
  res.status(201).json({
    message: "Đăng ký thành công",
    token,
    user: formatStudentSession(student),
  });
};

const loginStudent = async (req, res) => {
  const { phone, password } = req.body;
  if (!phone || !password) {
    return res.status(400).json({ message: "Vui lòng nhập số điện thoại và mật khẩu" });
  }
  const student = await Student.findOne({ phone: String(phone).trim() });
  if (!student) {
    return res.status(401).json({ message: "Số điện thoại hoặc mật khẩu không đúng" });
  }
  if (!student.password) {
    const label = PROVIDER_LABELS[student.auth_provider] || "mạng xã hội";
    return res.status(400).json({
      message: `Tài khoản này được tạo qua ${label}. Vui lòng chọn "Tiếp tục với ${label}" bên trên.`,
    });
  }
  if (!(await bcrypt.compare(String(password), student.password))) {
    return res.status(401).json({ message: "Số điện thoại hoặc mật khẩu không đúng" });
  }
  const token = sign({ id: student._id, role: ROLES.STUDENT });
  res.json({
    message: "Đăng nhập thành công",
    token,
    user: formatStudentSession(student),
  });
};

// POST /api/auth/social-login  (Đăng nhập / Liên kết tài khoản Học viên qua Google, Apple, Facebook)
const socialLoginStudent = async (req, res) => {
  const { provider, email, full_name, phone, provider_id } = req.body;
  const cleanProvider = String(provider || "").toLowerCase();
  if (!SOCIAL_PROVIDERS.includes(cleanProvider)) {
    return res.status(400).json({ message: "Phương thức đăng nhập không được hỗ trợ" });
  }

  const cleanEmail = String(email || "").trim().toLowerCase();
  const cleanName = String(full_name || "").trim();
  const cleanPhone = String(phone || "").trim();
  const cleanProviderId = String(provider_id || cleanEmail).trim();

  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return res.status(400).json({ message: "Email tài khoản liên kết không hợp lệ" });
  }

  // Tìm tài khoản học viên đã tồn tại theo provider_id hoặc email (hoặc SĐT nếu khớp)
  const orQuery = [{ email: cleanEmail }];
  if (cleanProviderId) {
    orQuery.unshift({ auth_provider: cleanProvider, provider_id: cleanProviderId });
  }
  let student = await Student.findOne({ $or: orQuery });

  if (!student) {
    if (!cleanName) {
      return res.status(400).json({ message: "Vui lòng nhập họ và tên cho lần đăng nhập đầu tiên" });
    }
    if (cleanPhone && !/^0\d{9}$/.test(cleanPhone)) {
      return res.status(400).json({ message: "Số điện thoại phải gồm 10 chữ số, bắt đầu bằng 0" });
    }
    if (cleanPhone) {
      const phoneDup = await Student.findOne({ phone: cleanPhone });
      if (phoneDup) {
        return res.status(409).json({
          message: "Số điện thoại này đã gắn với tài khoản khác, vui lòng đăng nhập bằng SĐT hoặc nhập SĐT khác",
        });
      }
    }

    const createPayload = {
      full_name: cleanName,
      email: cleanEmail,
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
    if (!student.phone && cleanPhone && /^0\d{9}$/.test(cleanPhone)) {
      const phoneDup = await Student.findOne({ phone: cleanPhone, _id: { $ne: student._id } });
      if (!phoneDup) {
        student.phone = cleanPhone;
        changed = true;
      }
    }
    if (changed) await student.save();
  }

  const token = sign({ id: student._id, role: ROLES.STUDENT });
  res.json({
    message: `Đăng nhập qua ${PROVIDER_LABELS[cleanProvider]} thành công`,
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
  registerStudent,
  loginStudent,
  socialLoginStudent,
  loginStaff,
  me,
});
