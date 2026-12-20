const mongoose = require("mongoose");

const tuitionPaymentSchema = new mongoose.Schema(
  {
    enrollment_id: { type: mongoose.Schema.Types.ObjectId, ref: "Enrollment", required: true },
    amount: { type: Number, required: true, min: 0 },
    payment_method: { type: String, enum: ["cash", "bank_transfer"], default: "cash" },
    paid_date: { type: Date, default: Date.now },
    collected_by: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    note: { type: String, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("TuitionPayment", tuitionPaymentSchema, "phieu_thu_hoc_phi");
