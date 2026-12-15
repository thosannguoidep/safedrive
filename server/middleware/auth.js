const jwt = require("jsonwebtoken");
const Student = require("../models/Student");
const User = require("../models/User");
const { JWT_SECRET } = require("../config/env");
const { isUsingMemoryFallback } = require("../config/db");
const { ROLES, USER_STATUS } = require("../constants");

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
      // Khi chạy Serverless In-Memory Fallback qua nhiều instance, tự khôi phục hồ sơ Học viên từ JWT đã ký hợp lệ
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
      req.user = { id: String(user._id), role: user.role };
    }
    next();
  } catch (err) {
    next(err);
  }
}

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

function auditorOnly(req, res, next) {
  if (!req.user || req.user.role !== ROLES.AUDITOR) {
    return res.status(403).json({ message: "Chức năng này dành cho Kiểm toán viên" });
  }
  next();
}

function auditViewers(req, res, next) {
  if (!req.user || (req.user.role !== ROLES.AUDITOR && req.user.role !== ROLES.ADMIN)) {
    return res.status(403).json({ message: "Chỉ Kiểm toán viên hoặc Quản trị viên mới được xem dữ liệu kiểm toán" });
  }
  next();
}

function reportViewers(req, res, next) {
  if (!req.user || ![ROLES.ADMIN, ROLES.AUDITOR].includes(req.user.role)) {
    return res.status(403).json({ message: "Chỉ Quản trị viên hoặc Kiểm toán viên mới được xem báo cáo doanh thu" });
  }
  next();
}

module.exports = {
  authRequired,
  staffOnly,
  adminOnly,
  studentOnly,
  auditorOnly,
  auditViewers,
  reportViewers,
};
