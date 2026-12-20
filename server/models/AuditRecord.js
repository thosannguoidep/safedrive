const mongoose = require("mongoose");

// Kết luận kiểm toán của Kiểm toán viên đối với một đơn đăng ký / công nợ học phí
const auditRecordSchema = new mongoose.Schema(
  {
    enrollment_id: { type: mongoose.Schema.Types.ObjectId, ref: "Enrollment", required: true },
    auditor_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    conclusion: { type: String, enum: ["ok", "flagged"], required: true }, // hợp lệ / có bất thường
    note: { type: String, default: "", trim: true },
    // Ảnh chụp số liệu tại thời điểm kiểm toán (để đối chiếu sau này)
    snapshot: {
      total_fee: { type: Number, default: 0 },
      paid_amount: { type: Number, default: 0 },
      payments_sum: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("AuditRecord", auditRecordSchema, "doi_soat_ke_toan");
