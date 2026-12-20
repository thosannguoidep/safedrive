const Enrollment = require("../models/Enrollment");
const TuitionPayment = require("../models/TuitionPayment");
const Vehicle = require("../models/Vehicle");
const TeachingSchedule = require("../models/TeachingSchedule");
const Course = require("../models/Course");
const Student = require("../models/Student");
const MaintenanceExpense = require("../models/MaintenanceExpense");
const TeacherPayroll = require("../models/TeacherPayroll");
const { seedSampleData } = require("../utils/seedData");
const { wrapController } = require("../utils/helpers");

// GET /api/reports/summary
const summary = async (req, res) => {
  const [totalStudents, totalCourses, totalRevenueAgg, vehicles, enrollments, schedules, expenses, payrolls] = await Promise.all([
    Student.countDocuments(),
    Course.countDocuments(),
    TuitionPayment.aggregate([{ $group: { _id: null, total: { $sum: "$amount" } } }]),
    Vehicle.find(),
    Enrollment.find(),
    TeachingSchedule.find(),
    MaintenanceExpense.find(),
    TeacherPayroll.find(),
  ]);

  const activeEnrollments = enrollments.filter((e) => e.status !== "cancelled");
  const totalRevenue = totalRevenueAgg.length ? totalRevenueAgg[0].total : 0;
  const totalDebt = activeEnrollments.reduce((s, e) => s + Math.max(0, e.total_fee - e.paid_amount), 0);

  const totalMaintenanceCost = expenses.reduce((s, x) => s + (Number(x.amount) || 0), 0);
  const totalPayrollPaid = payrolls
    .filter((p) => p.status === "paid")
    .reduce((s, p) => s + (Number(p.total_salary) || 0), 0);
  const totalPayrollPending = payrolls
    .filter((p) => p.status === "pending")
    .reduce((s, p) => s + (Number(p.total_salary) || 0), 0);
  const totalExpenses = totalMaintenanceCost + totalPayrollPaid;
  const netProfit = totalRevenue - totalExpenses;

  const passed = activeEnrollments.filter((e) => e.result === "passed").length;
  const failed = activeEnrollments.filter((e) => e.result === "failed").length;
  const inProgress = activeEnrollments.filter((e) => e.result === "in_progress").length;

  const vehicleStatus = { available: 0, in_use: 0, maintenance: 0 };
  vehicles.forEach((v) => {
    vehicleStatus[v.status] = (vehicleStatus[v.status] || 0) + 1;
  });

  const scheduleStatus = { scheduled: 0, completed: 0, absent: 0, cancelled: 0 };
  schedules.forEach((s) => {
    scheduleStatus[s.status] = (scheduleStatus[s.status] || 0) + 1;
  });

  // Doanh thu học phí theo tháng (giới hạn đúng 12 tháng gần nhất có phát sinh)
  const revenueByMonthDesc = await TuitionPayment.aggregate([
    {
      $group: {
        _id: { year: { $year: "$paid_date" }, month: { $month: "$paid_date" } },
        total: { $sum: "$amount" },
      },
    },
    { $sort: { "_id.year": -1, "_id.month": -1 } },
    { $limit: 12 },
  ]);
  const revenueByMonth = revenueByMonthDesc.reverse();

  res.json({
    totalStudents,
    totalCourses,
    totalRevenue,
    totalDebt,
    totalMaintenanceCost,
    totalPayrollPaid,
    totalPayrollPending,
    totalExpenses,
    netProfit,
    totalEnrollments: activeEnrollments.length,
    examResult: { passed, failed, in_progress: inProgress },
    vehicleStatus,
    scheduleStatus,
    revenueByMonth: revenueByMonth.map((r) => ({
      label: `${r._id.month}/${r._id.year}`,
      total: r.total,
    })),
  });
};

// GET /api/reports/export  (Dữ liệu thô để client kết xuất Excel bằng SheetJS)
const exportData = async (req, res) => {
  const statusMap = {
    pending: "Chờ xử lý",
    confirmed: "Đã xác nhận",
    completed: "Hoàn thành",
    cancelled: "Đã hủy",
  };
  const resultMap = {
    in_progress: "Đang học",
    passed: "Đã đạt",
    failed: "Chưa đạt",
  };
  const enrollments = await Enrollment.find()
    .populate("student_id", "full_name phone")
    .populate("course_id", "name license_type tuition_fee")
    .sort({ createdAt: -1 });

  const rows = enrollments.map((e) => ({
    "Học viên": e.student_id ? e.student_id.full_name : "",
    "SĐT": e.student_id ? e.student_id.phone : "",
    "Khóa học": e.course_id ? e.course_id.name : "",
    "Hạng bằng": e.course_id ? e.course_id.license_type : "",
    "Giá gốc": e.original_fee || e.total_fee,
    "Mã ưu đãi": e.discount_code || "",
    "Giảm giá": e.discount_amount || 0,
    "Học phí phải đóng": e.total_fee,
    "Đã đóng": e.paid_amount,
    "Còn nợ": e.status === "cancelled" ? 0 : Math.max(0, e.total_fee - e.paid_amount),
    "Trạng thái": statusMap[e.status] || e.status,
    "Kết quả": resultMap[e.result] || e.result,
    "Ngày đăng ký": e.enrolled_date ? e.enrolled_date.toISOString().slice(0, 10) : "",
  }));
  res.json(rows);
};

// POST /api/reports/reset-demo  (Khôi phục bộ dữ liệu mẫu sạch sẽ chỉ bằng 1 chạm trước buổi Demo / Bảo vệ)
const resetDemo = async (req, res) => {
  await seedSampleData({ clearExisting: true });
  res.json({ message: "Đã khôi phục toàn bộ dữ liệu mẫu về trạng thái chuẩn ban đầu" });
};

module.exports = wrapController({ summary, exportData, resetDemo });
