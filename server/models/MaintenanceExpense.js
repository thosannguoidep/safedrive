const mongoose = require("mongoose");

// Phiếu chi bảo dưỡng xe tập lái, nhiên liệu & vật tư đào tạo (Phân hệ Kế toán)
const maintenanceExpenseSchema = new mongoose.Schema(
  {
    vehicle_id: { type: mongoose.Schema.Types.ObjectId, ref: "Vehicle", default: null },
    category: {
      type: String,
      enum: ["fuel", "maintenance", "parts", "inspection", "supplies"],
      default: "maintenance",
    },
    title: { type: String, required: true, trim: true },
    quantity: { type: Number, default: 1, min: 0.01 },
    unit: { type: String, default: "gói", trim: true },
    amount: { type: Number, required: true, min: 1000 },
    vendor: { type: String, default: "", trim: true },
    invoice_no: { type: String, default: "", trim: true },
    payment_method: { type: String, enum: ["cash", "bank_transfer"], default: "bank_transfer" },
    expense_date: { type: Date, default: Date.now },
    created_by: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    note: { type: String, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("MaintenanceExpense", maintenanceExpenseSchema, "chi_bao_duong_vat_tu");
