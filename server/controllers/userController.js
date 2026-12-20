const bcrypt = require("bcryptjs");
const User = require("../models/User");
const { normalizeStaffRole } = require("../constants");
const { wrapController } = require("../utils/helpers");

// GET /api/users  (Staff - danh sách tài khoản Giáo viên / Admin / Kế toán)
const list = async (req, res) => {
  const users = await User.find().select("-password").sort({ createdAt: -1 });
  res.json(
    users.map((u) => {
      const obj = u.toObject();
      obj.role = normalizeStaffRole(obj.role);
      return obj;
    })
  );
};

// POST /api/users  (Admin tạo tài khoản Giáo viên/HLV hoặc Kế toán viên mới)
const create = async (req, res) => {
  const { username, password, full_name, phone, role } = req.body;
  const cleanUser = String(username || "").trim();
  const cleanName = String(full_name || "").trim();
  const cleanRole = normalizeStaffRole(role || "instructor");
  if (!cleanUser || !password || !cleanName) {
    return res.status(400).json({ message: "Vui lòng nhập đầy đủ thông tin tài khoản" });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ message: "Mật khẩu phải có ít nhất 6 ký tự" });
  }
  if (!["instructor", "admin", "accountant"].includes(cleanRole)) {
    return res.status(400).json({ message: "Vai trò không hợp lệ" });
  }
  const existed = await User.findOne({ username: cleanUser });
  if (existed) return res.status(409).json({ message: "Tên đăng nhập đã tồn tại" });
  const hashed = await bcrypt.hash(String(password), 10);
  const user = await User.create({
    username: cleanUser,
    password: hashed,
    full_name: cleanName,
    phone: phone ? String(phone).trim() : "",
    role: cleanRole,
  });
  res.status(201).json({ id: user._id, username: user.username, full_name: user.full_name, role: user.role });
};

// PUT /api/users/:id/status  (Admin khóa/mở tài khoản)
const setStatus = async (req, res) => {
  const { status } = req.body;
  if (!["active", "locked"].includes(status)) {
    return res.status(400).json({ message: "Trạng thái tài khoản không hợp lệ" });
  }
  if (String(req.params.id) === String(req.user.id)) {
    return res.status(400).json({ message: "Không thể tự khóa hoặc mở khóa tài khoản của chính mình" });
  }
  const user = await User.findByIdAndUpdate(req.params.id, { status }, { new: true }).select("-password");
  if (!user) return res.status(404).json({ message: "Không tìm thấy tài khoản" });
  res.json(user);
};

// PUT /api/users/:id/role  (Admin phân quyền tài khoản)
const setRole = async (req, res) => {
  const cleanRole = normalizeStaffRole(req.body.role);
  if (!["instructor", "admin", "accountant"].includes(cleanRole)) {
    return res.status(400).json({ message: "Vai trò không hợp lệ" });
  }
  if (String(req.params.id) === String(req.user.id)) {
    return res.status(400).json({ message: "Không thể tự thay đổi vai trò của chính mình" });
  }
  const user = await User.findByIdAndUpdate(req.params.id, { role: cleanRole }, { new: true }).select("-password");
  if (!user) return res.status(404).json({ message: "Không tìm thấy tài khoản" });
  res.json(user);
};

// PUT /api/users/:id/password  (Admin đặt lại mật khẩu nhân sự khi quên mật khẩu)
const resetPassword = async (req, res) => {
  const { password } = req.body;
  if (!password || String(password).length < 6) {
    return res.status(400).json({ message: "Mật khẩu mới phải có ít nhất 6 ký tự" });
  }
  const hashed = await bcrypt.hash(String(password), 10);
  const user = await User.findByIdAndUpdate(req.params.id, { password: hashed }, { new: true }).select("-password");
  if (!user) return res.status(404).json({ message: "Không tìm thấy tài khoản" });
  res.json({ message: "Đã đặt lại mật khẩu thành công", user });
};

module.exports = wrapController({ list, create, setStatus, setRole, resetPassword });
