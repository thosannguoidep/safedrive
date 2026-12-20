const mongoose = require("mongoose");

const teachingScheduleSchema = new mongoose.Schema(
  {
    instructor_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    student_id: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
    course_id: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
    vehicle_id: { type: mongoose.Schema.Types.ObjectId, ref: "Vehicle" },
    date: { type: Date, required: true },
    start_time: { type: String, required: true }, // "07:00"
    end_time: { type: String, required: true }, // "09:00"
    status: {
      type: String,
      enum: ["scheduled", "completed", "absent", "cancelled"],
      default: "scheduled",
    },
    note: { type: String, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("TeachingSchedule", teachingScheduleSchema, "lich_day_thuc_hanh");
