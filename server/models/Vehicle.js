const mongoose = require("mongoose");

const vehicleSchema = new mongoose.Schema(
  {
    plate_number: { type: String, required: true, unique: true, trim: true },
    type: { type: String, required: true }, // Số sàn / Số tự động
    license_type: { type: String, default: "B1" },
    status: { type: String, enum: ["available", "in_use", "maintenance"], default: "available" },
    note: { type: String, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Vehicle", vehicleSchema, "xe_tap_lai");
