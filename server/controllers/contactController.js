const Contact = require("../models/Contact");
const { wrapController } = require("../utils/helpers");

// POST /api/contacts  (Khách / Học viên gửi yêu cầu tư vấn từ trang Liên hệ)
const create = async (req, res) => {
  const full_name = String(req.body.full_name || "").trim();
  const phone = String(req.body.phone || "").trim();
  const message = String(req.body.message || "").trim();

  if (!full_name || !phone) {
    return res.status(400).json({ message: "Vui lòng nhập đầy đủ họ tên và số điện thoại" });
  }
  if (!/^0\d{9}$/.test(phone)) {
    return res.status(400).json({ message: "Số điện thoại phải gồm 10 chữ số, bắt đầu bằng 0" });
  }

  const item = await Contact.create({ full_name, phone, message });
  res.status(201).json({ message: "Đã gửi yêu cầu tư vấn, trung tâm sẽ liên hệ sớm!", contact: item });
};

// GET /api/contacts?status=  (Nhân viên xem danh sách yêu cầu tư vấn)
const list = async (req, res) => {
  const filter = {};
  if (req.query.status && ["new", "contacted"].includes(req.query.status)) {
    filter.status = req.query.status;
  }
  const items = await Contact.find(filter).sort({ createdAt: -1 });
  res.json(items);
};

// PUT /api/contacts/:id  (Nhân viên cập nhật trạng thái đã tư vấn & ghi chú)
const update = async (req, res) => {
  const payload = {};
  if (req.body.status && ["new", "contacted"].includes(req.body.status)) {
    payload.status = req.body.status;
  }
  if (req.body.note !== undefined) {
    payload.note = String(req.body.note).trim();
  }
  const item = await Contact.findByIdAndUpdate(req.params.id, payload, { new: true });
  if (!item) return res.status(404).json({ message: "Không tìm thấy yêu cầu tư vấn" });
  res.json(item);
};

// DELETE /api/contacts/:id
const remove = async (req, res) => {
  const deleted = await Contact.findByIdAndDelete(req.params.id);
  if (!deleted) return res.status(404).json({ message: "Không tìm thấy yêu cầu tư vấn" });
  res.json({ message: "Đã xóa yêu cầu tư vấn" });
};

module.exports = wrapController({ create, list, update, remove });
