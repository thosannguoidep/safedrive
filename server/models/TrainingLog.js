const mongoose = require("mongoose");

const trainingLogSchema = new mongoose.Schema(
  {
    student_id: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
    schedule_id: { type: mongoose.Schema.Types.ObjectId, ref: "TeachingSchedule", required: true },
    hours: { type: Number, required: true, min: 0 },
    note: { type: String, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("TrainingLog", trainingLogSchema, "nhat_ky_gio_lai");
