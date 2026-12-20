const mongoose = require("mongoose");

const contactSchema = new mongoose.Schema(
  {
    full_name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    message: { type: String, default: "", trim: true },
    status: { type: String, enum: ["new", "contacted"], default: "new" },
    note: { type: String, default: "", trim: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Contact", contactSchema, "yeu_cau_tu_van");
