const ROLES = Object.freeze({
  STUDENT: "student",
  INSTRUCTOR: "instructor",
  ADMIN: "admin",
  ACCOUNTANT: "accountant",
  // Giữ bí danh tương thích ngược nếu token cũ còn lưu "auditor"
  AUDITOR: "accountant",
});

const USER_STATUS = Object.freeze({
  ACTIVE: "active",
  LOCKED: "locked",
});

const COURSE_STATUS = Object.freeze({
  OPEN: "open",
  CLOSED: "closed",
});

const ENROLLMENT_STATUS = Object.freeze({
  PENDING: "pending",
  CONFIRMED: "confirmed",
  COMPLETED: "completed",
  CANCELLED: "cancelled",
});

const EXAM_RESULTS = Object.freeze({
  IN_PROGRESS: "in_progress",
  PASSED: "passed",
  FAILED: "failed",
});

const PAYMENT_METHODS = Object.freeze({
  CASH: "cash",
  BANK_TRANSFER: "bank_transfer",
});

const SCHEDULE_STATUS = Object.freeze({
  SCHEDULED: "scheduled",
  COMPLETED: "completed",
  ABSENT: "absent",
  CANCELLED: "cancelled",
});

const VEHICLE_STATUS = Object.freeze({
  AVAILABLE: "available",
  IN_USE: "in_use",
  MAINTENANCE: "maintenance",
});

const EXAM_TYPES = Object.freeze({
  THEORY: "theory",
  PRACTICE: "practice",
});

const AUDIT_CONCLUSIONS = Object.freeze({
  OK: "ok",
  FLAGGED: "flagged",
});

const CONTACT_STATUS = Object.freeze({
  NEW: "new",
  CONTACTED: "contacted",
});

const EXPENSE_CATEGORIES = Object.freeze({
  FUEL: "fuel",
  MAINTENANCE: "maintenance",
  PARTS: "parts",
  INSPECTION: "inspection",
  SUPPLIES: "supplies",
});

const PAYROLL_STATUS = Object.freeze({
  PENDING: "pending",
  PAID: "paid",
});

function normalizeStaffRole(role) {
  return role === "auditor" ? "accountant" : role;
}

module.exports = {
  ROLES,
  USER_STATUS,
  COURSE_STATUS,
  ENROLLMENT_STATUS,
  EXAM_RESULTS,
  PAYMENT_METHODS,
  SCHEDULE_STATUS,
  VEHICLE_STATUS,
  EXAM_TYPES,
  AUDIT_CONCLUSIONS,
  CONTACT_STATUS,
  EXPENSE_CATEGORIES,
  PAYROLL_STATUS,
  normalizeStaffRole,
};
