const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true, trim: true },
    password: { type: String, required: true }, // hashed
    full_name: { type: String, required: true },
    phone: { type: String, default: "" },
    role: { type: String, enum: ["instructor", "admin", "accountant", "auditor"], default: "instructor" },
    status: { type: String, enum: ["active", "locked"], default: "active" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema, "tai_khoan_nhan_su");
