const jwt = require("jsonwebtoken");
const Student = require("../models/Student");
const User = require("../models/User");
const { JWT_SECRET } = require("../config/env");
const { isUsingMemoryFallback } = require("../config/db");
const { ROLES, USER_STATUS, normalizeStaffRole } = require("../constants");

async function authRequired(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ message: "Chưa đăng nhập" });
  }
  let payload;
  try {
    payload = jwt.verify(token, JWT_SECRET);
  } catch (err) {
    return res.status(401).json({ message: "Token không hợp lệ hoặc đã hết hạn" });
  }

  try {
    if (payload.role === ROLES.STUDENT) {
      let student = await Student.findById(payload.id).select("_id");
      if (!student && isUsingMemoryFallback() && payload.full_name) {
        const createData = {
          _id: payload.id,
          full_name: payload.full_name,
          email: payload.email || "",
          avatar: payload.avatar || "",
          auth_provider: payload.auth_provider || "local",
        };
        if (payload.phone) createData.phone = payload.phone;
        student = await Student.create(createData);
      }
      if (!student) {
        return res.status(401).json({ message: "Tài khoản không tồn tại hoặc đã bị xóa" });
      }
      req.user = { id: String(student._id), role: ROLES.STUDENT };
    } else {
      const user = await User.findById(payload.id).select("_id role status");
      if (!user) {
        return res.status(401).json({ message: "Tài khoản không tồn tại hoặc đã bị xóa" });
      }
      if (user.status === USER_STATUS.LOCKED) {
        return res.status(403).json({ message: "Tài khoản đã bị khóa" });
      }
      req.user = { id: String(user._id), role: normalizeStaffRole(user.role) };
    }
    next();
  } catch (err) {
    next(err);
  }
}

// Tất cả nhân sự nội bộ (Quản trị viên, Giáo viên, Kế toán viên)
function internalStaff(req, res, next) {
  if (!req.user || ![ROLES.ADMIN, ROLES.INSTRUCTOR, ROLES.ACCOUNTANT].includes(req.user.role)) {
    return res.status(403).json({ message: "Chỉ dành cho nhân sự nội bộ" });
  }
  next();
}

// Giáo viên & Quản trị viên (đào tạo, lịch học, điểm danh)
function staffOnly(req, res, next) {
  if (!req.user || (req.user.role !== ROLES.INSTRUCTOR && req.user.role !== ROLES.ADMIN)) {
    return res.status(403).json({ message: "Không đủ quyền truy cập" });
  }
  next();
}

function studentOnly(req, res, next) {
  if (!req.user || req.user.role !== ROLES.STUDENT) {
    return res.status(403).json({ message: "Chức năng này dành cho Học viên" });
  }
  next();
}

function adminOnly(req, res, next) {
  if (!req.user || req.user.role !== ROLES.ADMIN) {
    return res.status(403).json({ message: "Chỉ Quản trị viên mới có quyền thực hiện" });
  }
  next();
}

function accountantOnly(req, res, next) {
  if (!req.user || req.user.role !== ROLES.ACCOUNTANT) {
    return res.status(403).json({ message: "Chức năng này dành cho Kế toán viên" });
  }
  next();
}

// Bộ phận Tài chính - Kế toán & Quản trị viên (Thu học phí, Đối soát, Bảo dưỡng vật tư, Lương giáo viên, Báo cáo)
function financeStaff(req, res, next) {
  if (!req.user || ![ROLES.ADMIN, ROLES.ACCOUNTANT].includes(req.user.role)) {
    return res.status(403).json({ message: "Chỉ Kế toán viên hoặc Quản trị viên mới có quyền truy cập" });
  }
  next();
}

module.exports = {
  authRequired,
  internalStaff,
  staffOnly,
  adminOnly,
  studentOnly,
  accountantOnly,
  financeStaff,
  // Giữ bí danh tương thích ngược cho các route cũ
  auditorOnly: financeStaff,
  auditViewers: financeStaff,
  reportViewers: financeStaff,
};
