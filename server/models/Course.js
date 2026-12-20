const mongoose = require("mongoose");

const courseSchema = new mongoose.Schema(
  {
    category_id: { type: mongoose.Schema.Types.ObjectId, ref: "Category", required: true },
    name: { type: String, required: true, trim: true },
    license_type: { type: String, required: true }, // B1, B2, C, D, E
    description: { type: String, default: "" },
    original_fee: { type: Number, default: 0, min: 0 },
    tuition_fee: { type: Number, required: true, min: 0 },
    promo_label: { type: String, default: "" },
    theory_hours: { type: Number, required: true, min: 0 },
    practice_hours: { type: Number, required: true, min: 0 },
    max_students: { type: Number, default: 30 },
    enrolled_count: { type: Number, default: 0 },
    start_date: { type: Date },
    status: { type: String, enum: ["open", "closed"], default: "open" },
    avg_rating: { type: Number, default: 0 },
    review_count: { type: Number, default: 0 },
  },
  { timestamps: true }
);

courseSchema.virtual("available_slots").get(function () {
  return Math.max(0, this.max_students - this.enrolled_count);
});
courseSchema.set("toJSON", { virtuals: true });

module.exports = mongoose.model("Course", courseSchema, "khoa_dao_tao");
