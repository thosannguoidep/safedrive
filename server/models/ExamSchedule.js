const mongoose = require("mongoose");

const examScheduleSchema = new mongoose.Schema(
  {
    course_id: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
    exam_type: { type: String, enum: ["theory", "practice"], required: true },
    exam_date: { type: Date, required: true },
    location: { type: String, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("ExamSchedule", examScheduleSchema, "lich_thi_sat_hach");
