const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema(
  {
    full_name: { type: String, required: true, trim: true },
    phone: { type: String, unique: true, sparse: true, trim: true },
    email: { type: String, trim: true, lowercase: true },
    id_card_no: { type: String, trim: true },
    address: { type: String, default: "" },
    avatar: { type: String, default: "" },
    password: { type: String, default: "" }, // hashed (trống nếu đăng ký qua OAuth chưa đặt MK nội bộ)
    auth_provider: {
      type: String,
      enum: ["local", "google", "apple", "facebook"],
      default: "local",
    },
    provider_id: { type: String, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Student", studentSchema, "hoc_vien");
