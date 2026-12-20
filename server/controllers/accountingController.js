const MaintenanceExpense = require("../models/MaintenanceExpense");
const TeacherPayroll = require("../models/TeacherPayroll");
const Vehicle = require("../models/Vehicle");
const User = require("../models/User");
const TeachingSchedule = require("../models/TeachingSchedule");
const TrainingLog = require("../models/TrainingLog");
const { createHttpError } = require("../middleware/errorHandler");
const {
  EXPENSE_CATEGORIES,
  PAYMENT_METHODS,
  PAYROLL_STATUS,
  VEHICLE_STATUS,
} = require("../constants");
const { wrapController } = require("../utils/helpers");

const CATEGORY_LABELS = Object.freeze({
  fuel: "Nhiên liệu xăng / dầu",
  maintenance: "Bảo dưỡng định kỳ",
  parts: "Vật tư & phụ tùng thay thế",
  inspection: "Đăng kiểm & bảo hiểm xe",
  supplies: "Vật tư sân tập & học cụ",
});

function currentMonthISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

function parseHoursDiff(startStr, endStr) {
  const [sh, sm] = String(startStr || "07:00").split(":").map(Number);
  const [eh, em] = String(endStr || "09:00").split(":").map(Number);
  const diff = (eh * 60 + (em || 0) - (sh * 60 + (sm || 0))) / 60;
  return diff > 0 ? Math.round(diff * 10) / 10 : 2;
}

async function computeInstructorHoursByMonth(monthStr) {
  const m = /^\d{4}-\d{2}$/.test(String(monthStr || "")) ? String(monthStr) : currentMonthISO();
  const [year, mon] = m.split("-").map(Number);
  const fromDate = new Date(Date.UTC(year, mon - 1, 1, 0, 0, 0));
  const toDate = new Date(Date.UTC(year, mon, 0, 23, 59, 59, 999));

  const completedSchedules = await TeachingSchedule.find({
    status: "completed",
    date: { $gte: fromDate, $lte: toDate },
  });
  if (!completedSchedules.length) return new Map();

  const schIds = completedSchedules.map((s) => s._id);
  const logs = await TrainingLog.find({ schedule_id: { $in: schIds } });
  const logBySchedule = new Map(logs.map((l) => [String(l.schedule_id), Number(l.hours) || 0]));

  const hoursByInstructor = new Map();
  for (const sch of completedSchedules) {
    const instId = String(sch.instructor_id);
    const logged = logBySchedule.get(String(sch._id));
    const hrs = logged > 0 ? logged : parseHoursDiff(sch.start_time, sch.end_time);
    hoursByInstructor.set(instId, (hoursByInstructor.get(instId) || 0) + hrs);
  }
  return hoursByInstructor;
}

// ==================== 1. BẢO DƯỠNG & VẬT TƯ XE TẬP ====================

// GET /api/accounting/expenses
const listExpenses = async (req, res) => {
  const { category, vehicle_id, from, to, keyword } = req.query;
  const filter = {};
  if (category && Object.values(EXPENSE_CATEGORIES).includes(category)) {
    filter.category = category;
  }
  if (vehicle_id) {
    filter.vehicle_id = vehicle_id;
  }
  if (from || to) {
    filter.expense_date = {};
    if (from) filter.expense_date.$gte = new Date(from + "T00:00:00.000Z");
    if (to) filter.expense_date.$lte = new Date(to + "T23:59:59.999Z");
  }

  let items = await MaintenanceExpense.find(filter)
    .populate("vehicle_id", "plate_number type license_type status")
    .populate("created_by", "full_name username")
    .sort({ expense_date: -1, createdAt: -1 });

  if (keyword) {
    const kw = String(keyword).trim().toLowerCase();
    items = items.filter((x) => {
      const plate = x.vehicle_id ? String(x.vehicle_id.plate_number || "").toLowerCase() : "";
      return (
        String(x.title || "").toLowerCase().includes(kw) ||
        String(x.vendor || "").toLowerCase().includes(kw) ||
        String(x.invoice_no || "").toLowerCase().includes(kw) ||
        plate.includes(kw)
      );
    });
  }

  const byCategory = { fuel: 0, maintenance: 0, parts: 0, inspection: 0, supplies: 0 };
  let totalAmount = 0;
  for (const x of items) {
    totalAmount += Number(x.amount) || 0;
    byCategory[x.category] = (byCategory[x.category] || 0) + (Number(x.amount) || 0);
  }

  res.json({
    categoryLabels: CATEGORY_LABELS,
    summary: {
      count: items.length,
      totalAmount,
      fuelTotal: byCategory.fuel || 0,
      maintenanceAndPartsTotal: (byCategory.maintenance || 0) + (byCategory.parts || 0),
      otherTotal: (byCategory.inspection || 0) + (byCategory.supplies || 0),
      byCategory,
    },
    items,
  });
};

// POST /api/accounting/expenses
const createExpense = async (req, res) => {
  const {
    vehicle_id,
    category,
    title,
    quantity,
    unit,
    amount,
    vendor,
    invoice_no,
    payment_method,
    expense_date,
    note,
    vehicle_status_action,
  } = req.body;

  const cleanTitle = String(title || "").trim();
  const numAmount = Number(amount);
  if (!cleanTitle) throw createHttpError(400, "Vui lòng nhập nội dung chi bảo dưỡng / tên vật tư");
  if (!numAmount || numAmount < 1000) throw createHttpError(400, "Số tiền phiếu chi phải từ 1.000 đ trở lên");

  const cat = Object.values(EXPENSE_CATEGORIES).includes(category) ? category : EXPENSE_CATEGORIES.MAINTENANCE;
  const method = Object.values(PAYMENT_METHODS).includes(payment_method) ? payment_method : PAYMENT_METHODS.BANK_TRANSFER;

  const created = await MaintenanceExpense.create({
    vehicle_id: vehicle_id || null,
    category: cat,
    title: cleanTitle,
    quantity: Math.max(0.01, Number(quantity) || 1),
    unit: String(unit || "gói").trim() || "gói",
    amount: numAmount,
    vendor: String(vendor || "").trim(),
    invoice_no: String(invoice_no || "").trim(),
    payment_method: method,
    expense_date: expense_date ? new Date(expense_date) : new Date(),
    created_by: req.user.id,
    note: String(note || "").trim(),
  });

  // Đồng bộ trạng thái xe tập nếu Kế toán chọn đưa xe vào bảo dưỡng hoặc hoàn tất bảo dưỡng
  if (vehicle_id && vehicle_status_action === "set_maintenance") {
    await Vehicle.findByIdAndUpdate(vehicle_id, {
      status: VEHICLE_STATUS.MAINTENANCE,
      note: cleanTitle,
    });
  } else if (vehicle_id && vehicle_status_action === "set_available") {
    await Vehicle.findByIdAndUpdate(vehicle_id, {
      status: VEHICLE_STATUS.AVAILABLE,
      note: "Đã hoàn tất bảo dưỡng, sẵn sàng tập lái",
    });
  }

  res.status(201).json({ message: "Đã lập phiếu chi bảo dưỡng & vật tư", expense: created });
};

// PUT /api/accounting/expenses/:id
const updateExpense = async (req, res) => {
  const existing = await MaintenanceExpense.findById(req.params.id);
  if (!existing) throw createHttpError(404, "Không tìm thấy phiếu chi bảo dưỡng");

  const {
    vehicle_id,
    category,
    title,
    quantity,
    unit,
    amount,
    vendor,
    invoice_no,
    payment_method,
    expense_date,
    note,
    vehicle_status_action,
  } = req.body;

  const cleanTitle = String(title || existing.title || "").trim();
  const numAmount = Number(amount);
  if (!cleanTitle) throw createHttpError(400, "Vui lòng nhập nội dung chi bảo dưỡng / tên vật tư");
  if (!numAmount || numAmount < 1000) throw createHttpError(400, "Số tiền phiếu chi không hợp lệ");

  existing.vehicle_id = vehicle_id || null;
  if (category && Object.values(EXPENSE_CATEGORIES).includes(category)) existing.category = category;
  existing.title = cleanTitle;
  existing.quantity = Math.max(0.01, Number(quantity) || 1);
  existing.unit = String(unit || "gói").trim() || "gói";
  existing.amount = numAmount;
  existing.vendor = String(vendor || "").trim();
  existing.invoice_no = String(invoice_no || "").trim();
  if (payment_method && Object.values(PAYMENT_METHODS).includes(payment_method)) {
    existing.payment_method = payment_method;
  }
  if (expense_date) existing.expense_date = new Date(expense_date);
  existing.note = String(note || "").trim();
  await existing.save();

  if (vehicle_id && vehicle_status_action === "set_maintenance") {
    await Vehicle.findByIdAndUpdate(vehicle_id, { status: VEHICLE_STATUS.MAINTENANCE, note: cleanTitle });
  } else if (vehicle_id && vehicle_status_action === "set_available") {
    await Vehicle.findByIdAndUpdate(vehicle_id, { status: VEHICLE_STATUS.AVAILABLE, note: "Đã hoàn tất bảo dưỡng" });
  }

  res.json({ message: "Đã cập nhật phiếu chi bảo dưỡng & vật tư", expense: existing });
};

// DELETE /api/accounting/expenses/:id
const removeExpense = async (req, res) => {
  const deleted = await MaintenanceExpense.findByIdAndDelete(req.params.id);
  if (!deleted) throw createHttpError(404, "Không tìm thấy phiếu chi cần xóa");
  res.json({ message: "Đã xóa phiếu chi vật tư" });
};

// ==================== 2. TÍNH & CHI TRẢ LƯƠNG GIÁO VIÊN ====================

function calculateNetSalary({ base_salary, teaching_hours, hourly_rate, allowance, deduction }) {
  const base = Math.max(0, Number(base_salary) || 0);
  const hours = Math.max(0, Number(teaching_hours) || 0);
  const rate = Math.max(0, Number(hourly_rate) || 0);
  const allow = Math.max(0, Number(allowance) || 0);
  const deduct = Math.max(0, Number(deduction) || 0);
  return Math.max(0, Math.round(base + hours * rate + allow - deduct));
}

// GET /api/accounting/payrolls?month=YYYY-MM
const listPayrolls = async (req, res) => {
  const month = /^\d{4}-\d{2}$/.test(String(req.query.month || "")) ? String(req.query.month) : currentMonthISO();

  const [instructors, rows, liveHoursMap] = await Promise.all([
    User.find({ role: "instructor" }).select("_id full_name username phone status").sort({ full_name: 1 }),
    TeacherPayroll.find({ month })
      .populate("instructor_id", "full_name username phone")
      .populate("paid_by", "full_name username")
      .sort({ createdAt: -1 }),
    computeInstructorHoursByMonth(month),
  ]);

  const items = rows.map((r) => {
    const obj = r.toObject();
    const instId = obj.instructor_id && obj.instructor_id._id ? String(obj.instructor_id._id) : String(obj.instructor_id || "");
    obj.live_attendance_hours = liveHoursMap.get(instId) || 0;
    return obj;
  });

  const totalPayroll = items.reduce((s, x) => s + (Number(x.total_salary) || 0), 0);
  const paidTotal = items
    .filter((x) => x.status === PAYROLL_STATUS.PAID)
    .reduce((s, x) => s + (Number(x.total_salary) || 0), 0);
  const pendingTotal = Math.max(0, totalPayroll - paidTotal);
  const totalHours = items.reduce((s, x) => s + (Number(x.teaching_hours) || 0), 0);

  res.json({
    month,
    instructors: instructors.map((inst) => ({
      _id: inst._id,
      full_name: inst.full_name,
      username: inst.username,
      phone: inst.phone,
      live_hours: liveHoursMap.get(String(inst._id)) || 0,
    })),
    summary: {
      count: items.length,
      totalHours,
      totalPayroll,
      paidTotal,
      pendingTotal,
    },
    items,
  });
};

// POST /api/accounting/payrolls/sync  (Tự động tổng hợp bảng lương tháng từ dữ liệu giờ dạy điểm danh thực tế)
const syncPayrollsFromAttendance = async (req, res) => {
  const month = /^\d{4}-\d{2}$/.test(String(req.body.month || "")) ? String(req.body.month) : currentMonthISO();
  const defaultBase = Number(req.body.default_base_salary) >= 0 ? Number(req.body.default_base_salary) : 7000000;
  const defaultRate = Number(req.body.default_hourly_rate) >= 0 ? Number(req.body.default_hourly_rate) : 150000;

  const [instructors, existingRows, liveHoursMap] = await Promise.all([
    User.find({ role: "instructor", status: "active" }),
    TeacherPayroll.find({ month }),
    computeInstructorHoursByMonth(month),
  ]);

  const existingByInst = new Map(existingRows.map((r) => [String(r.instructor_id), r]));
  let createdCount = 0;
  let updatedCount = 0;

  for (const inst of instructors) {
    const instId = String(inst._id);
    const liveHours = liveHoursMap.get(instId) || 0;
    const exist = existingByInst.get(instId);

    if (!exist) {
      const total_salary = calculateNetSalary({
        base_salary: defaultBase,
        teaching_hours: liveHours,
        hourly_rate: defaultRate,
        allowance: 500000,
        deduction: 0,
      });
      await TeacherPayroll.create({
        instructor_id: inst._id,
        month,
        teaching_hours: liveHours,
        hourly_rate: defaultRate,
        base_salary: defaultBase,
        allowance: 500000,
        deduction: 0,
        total_salary,
        status: PAYROLL_STATUS.PENDING,
        note: `Đồng bộ tự động từ dữ liệu điểm danh tháng ${month}`,
      });
      createdCount++;
    } else if (exist.status === PAYROLL_STATUS.PENDING) {
      // Cập nhật lại số giờ dạy mới nhất cho các phiếu lương chưa chi
      exist.teaching_hours = Math.max(exist.teaching_hours, liveHours);
      exist.total_salary = calculateNetSalary(exist);
      await exist.save();
      updatedCount++;
    }
  }

  res.json({
    message: `Đã đồng bộ bảng lương tháng ${month}: tạo mới ${createdCount} bảng lương, cập nhật ${updatedCount} bảng lương chờ chi.`,
    createdCount,
    updatedCount,
  });
};

// POST /api/accounting/payrolls  (Tạo hoặc cập nhật thủ công bảng lương 1 giáo viên)
const upsertPayroll = async (req, res) => {
  const { instructor_id, month, base_salary, teaching_hours, hourly_rate, allowance, deduction, note } = req.body;
  if (!instructor_id) throw createHttpError(400, "Vui lòng chọn giáo viên");
  const cleanMonth = /^\d{4}-\d{2}$/.test(String(month || "")) ? String(month) : currentMonthISO();

  const inst = await User.findById(instructor_id);
  if (!inst || inst.role !== "instructor") {
    throw createHttpError(400, "Tài khoản được chọn không phải là Giáo viên");
  }

  const total_salary = calculateNetSalary({ base_salary, teaching_hours, hourly_rate, allowance, deduction });
  let row = await TeacherPayroll.findOne({ instructor_id, month: cleanMonth });

  if (row) {
    if (row.status === PAYROLL_STATUS.PAID) {
      throw createHttpError(400, "Bảng lương tháng này của giáo viên đã xuất chi, không thể sửa số tiền");
    }
    row.base_salary = Math.max(0, Number(base_salary) || 0);
    row.teaching_hours = Math.max(0, Number(teaching_hours) || 0);
    row.hourly_rate = Math.max(0, Number(hourly_rate) || 0);
    row.allowance = Math.max(0, Number(allowance) || 0);
    row.deduction = Math.max(0, Number(deduction) || 0);
    row.total_salary = total_salary;
    row.note = String(note || "").trim();
    await row.save();
    return res.json({ message: "Đã cập nhật bảng lương giáo viên", payroll: row });
  }

  row = await TeacherPayroll.create({
    instructor_id,
    month: cleanMonth,
    base_salary: Math.max(0, Number(base_salary) || 0),
    teaching_hours: Math.max(0, Number(teaching_hours) || 0),
    hourly_rate: Math.max(0, Number(hourly_rate) || 0),
    allowance: Math.max(0, Number(allowance) || 0),
    deduction: Math.max(0, Number(deduction) || 0),
    total_salary,
    status: PAYROLL_STATUS.PENDING,
    note: String(note || "").trim(),
  });
  res.status(201).json({ message: "Đã lập bảng tính lương giáo viên", payroll: row });
};

// PUT /api/accounting/payrolls/:id/pay  (Kế toán xác nhận xuất chi lương cho giáo viên)
const payPayroll = async (req, res) => {
  const row = await TeacherPayroll.findById(req.params.id);
  if (!row) throw createHttpError(404, "Không tìm thấy bảng lương");
  if (row.status === PAYROLL_STATUS.PAID) {
    throw createHttpError(400, "Bảng lương này đã được chi trả trước đó");
  }

  const method = Object.values(PAYMENT_METHODS).includes(req.body.payment_method)
    ? req.body.payment_method
    : PAYMENT_METHODS.BANK_TRANSFER;

  row.status = PAYROLL_STATUS.PAID;
  row.payment_method = method;
  row.paid_date = new Date();
  row.paid_by = req.user.id;
  if (req.body.note) {
    row.note = String(req.body.note).trim();
  }
  await row.save();

  res.json({ message: "Đã xác nhận chi trả lương giáo viên thành công", payroll: row });
};

module.exports = wrapController({
  listExpenses,
  createExpense,
  updateExpense,
  removeExpense,
  listPayrolls,
  syncPayrollsFromAttendance,
  upsertPayroll,
  payPayroll,
});
