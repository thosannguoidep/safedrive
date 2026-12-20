const mongoose = require("mongoose");

const enrollmentSchema = new mongoose.Schema(
  {
    student_id: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
    course_id: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
    original_fee: { type: Number, default: 0 },
    discount_code: { type: String, default: "" },
    discount_amount: { type: Number, default: 0 },
    total_fee: { type: Number, required: true },
    paid_amount: { type: Number, default: 0 },
    payment_method: { type: String, enum: ["cash", "bank_transfer"], default: "cash" },
    privacy_accepted: { type: Boolean, default: true },
    status: {
      type: String,
      enum: ["pending", "confirmed", "completed", "cancelled"],
      default: "pending",
    },
    result: { type: String, enum: ["in_progress", "passed", "failed"], default: "in_progress" },
    enrolled_date: { type: Date, default: Date.now },
    reconcile_note: { type: String, default: "" },
    reconciled_at: { type: Date, default: null },
  },
  { timestamps: true }
);

enrollmentSchema.virtual("debt").get(function () {
  if (this.status === "cancelled") return 0;
  return Math.max(0, this.total_fee - this.paid_amount);
});
enrollmentSchema.set("toJSON", { virtuals: true });

module.exports = mongoose.model("Enrollment", enrollmentSchema, "ho_so_dang_ky");
