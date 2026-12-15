const Student = require("../models/Student");
const bcrypt = require("bcryptjs");
const { wrapController, escapeRegex } = require("../utils/helpers");

// GET /api/students  (Giáo viên/Admin - danh sách học viên)
const list = async (req, res) => {
  const { keyword } = req.query;
  const filter = {};
  if (keyword && keyword.trim()) {
    const safe = escapeRegex(keyword.trim());
    filter.$or = [
      { full_name: { $regex: safe, $options: "i" } },
      { phone: { $regex: safe, $options: "i" } },
    ];
  }
  const students = await Student.find(filter).select("-password").sort({ createdAt: -1 });
  res.json(students);
};

// GET /api/students/:id
const detail = async (req, res) => {
  const student = await Student.findById(req.params.id).select("-password");
  if (!student) return res.status(404).json({ message: "Không tìm thấy học viên" });
  res.json(student);
};

// PUT /api/students/me  (Học viên tự cập nhật hồ sơ & đổi mật khẩu)
const updateProfile = async (req, res) => {
  const { full_name, email, id_card_no, address, avatar, current_password, password } = req.body;
  const student = await Student.findById(req.user.id);
  if (!student) return res.status(404).json({ message: "Không tìm thấy tài khoản học viên" });

  if (full_name !== undefined) {
    const cleanName = String(full_name).trim();
    if (!cleanName) return res.status(400).json({ message: "Họ và tên không được để trống" });
    student.full_name = cleanName;
  }
  if (email !== undefined) student.email = String(email).trim().toLowerCase();
  if (id_card_no !== undefined) student.id_card_no = String(id_card_no).trim();
  if (address !== undefined) student.address = String(address).trim();
  if (avatar !== undefined) student.avatar = String(avatar).trim();

  if (password) {
    if (String(password).length < 6) {
      return res.status(400).json({ message: "Mật khẩu mới phải có ít nhất 6 ký tự" });
    }
    // Nếu tài khoản đã có mật khẩu nội bộ thì bắt buộc xác nhận mật khẩu hiện tại
    if (student.password && current_password !== undefined) {
      const ok = await bcrypt.compare(String(current_password), student.password);
      if (!ok) return res.status(400).json({ message: "Mật khẩu hiện tại không đúng" });
    } else if (student.password && !current_password) {
      return res.status(400).json({ message: "Vui lòng nhập mật khẩu hiện tại" });
    }
    student.password = await bcrypt.hash(String(password), 10);
  }

  await student.save();
  const obj = student.toObject();
  delete obj.password;
  res.json(obj);
};

// PUT /api/students/:id  (Giáo viên/Admin sửa hồ sơ học viên - không cho ghi đè password thô)
const update = async (req, res) => {
  const { full_name, phone, email, id_card_no, address, password } = req.body;
  const updateData = {};

  if (full_name !== undefined) {
    const cleanName = String(full_name).trim();
    if (!cleanName) return res.status(400).json({ message: "Họ và tên không được để trống" });
    updateData.full_name = cleanName;
  }
  if (phone !== undefined) {
    const cleanPhone = String(phone).trim();
    if (!/^0\d{9}$/.test(cleanPhone)) {
      return res.status(400).json({ message: "Số điện thoại phải gồm 10 chữ số, bắt đầu bằng 0" });
    }
    const dup = await Student.findOne({ phone: cleanPhone, _id: { $ne: req.params.id } });
    if (dup) return res.status(409).json({ message: "Số điện thoại đã thuộc về học viên khác" });
    updateData.phone = cleanPhone;
  }
  if (email !== undefined) updateData.email = String(email).trim().toLowerCase();
  if (id_card_no !== undefined) updateData.id_card_no = String(id_card_no).trim();
  if (address !== undefined) updateData.address = String(address).trim();
  if (password) {
    if (String(password).length < 6) {
      return res.status(400).json({ message: "Mật khẩu đặt lại phải có ít nhất 6 ký tự" });
    }
    updateData.password = await bcrypt.hash(String(password), 10);
  }

  const student = await Student.findByIdAndUpdate(req.params.id, updateData, {
    new: true,
    runValidators: true,
  }).select("-password");
  if (!student) return res.status(404).json({ message: "Không tìm thấy học viên" });
  res.json(student);
};

module.exports = wrapController({ list, detail, updateProfile, update });
