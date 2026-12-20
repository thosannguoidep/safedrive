const mongoose = require("mongoose");

// Bảng tính & chi trả lương Giáo viên theo tháng (kết hợp Lương cơ bản + Giờ dạy điểm danh × Đơn giá)
const teacherPayrollSchema = new mongoose.Schema(
  {
    instructor_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    month: { type: String, required: true, trim: true }, // Định dạng "YYYY-MM"
    teaching_hours: { type: Number, default: 0, min: 0 },
    hourly_rate: { type: Number, default: 150000, min: 0 },
    base_salary: { type: Number, default: 7000000, min: 0 },
    allowance: { type: Number, default: 0, min: 0 },
    deduction: { type: Number, default: 0, min: 0 },
    total_salary: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ["pending", "paid"], default: "pending" },
    payment_method: { type: String, enum: ["cash", "bank_transfer"], default: "bank_transfer" },
    paid_date: { type: Date, default: null },
    paid_by: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    note: { type: String, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("TeacherPayroll", teacherPayrollSchema, "bang_luong_giao_vien");
