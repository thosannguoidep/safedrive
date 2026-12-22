const Vehicle = require("../models/Vehicle");
const TeachingSchedule = require("../models/TeachingSchedule");
const { wrapController } = require("../utils/helpers");

function pickVehicleFields(body) {
  const payload = {};
  if (body.plate_number !== undefined) payload.plate_number = String(body.plate_number).trim().toUpperCase();
  if (body.type !== undefined) payload.type = String(body.type).trim();
  if (body.license_type !== undefined) payload.license_type = String(body.license_type).trim().toUpperCase();
  if (body.status !== undefined && ["available", "in_use", "maintenance"].includes(body.status)) {
    payload.status = body.status;
  }
  if (body.note !== undefined) payload.note = String(body.note).trim();
  return payload;
}

const list = async (req, res) => {
  const vehicles = await Vehicle.find().sort({ plate_number: 1 });
  res.json(vehicles);
};

const create = async (req, res) => {
  const data = pickVehicleFields(req.body);
  if (!data.plate_number || !data.type) {
    return res.status(400).json({ message: "Vui lòng nhập đầy đủ biển số và loại xe" });
  }
  const existed = await Vehicle.findOne({ plate_number: data.plate_number });
  if (existed) return res.status(409).json({ message: "Biển số xe đã tồn tại" });
  const vehicle = await Vehicle.create(data);
  res.status(201).json(vehicle);
};

const update = async (req, res) => {
  let data = pickVehicleFields(req.body);
  // Giáo viên chỉ được báo tình trạng xe & ghi chú bảo dưỡng, không sửa biển số/loại xe
  if (req.user && req.user.role === "instructor") {
    data = {};
    if (req.body.status && ["available", "in_use", "maintenance"].includes(req.body.status)) {
      data.status = req.body.status;
    }
    if (req.body.note !== undefined) {
      data.note = String(req.body.note).trim();
    }
  } else {
    if ((data.plate_number !== undefined && !data.plate_number) || (data.type !== undefined && !data.type)) {
      return res.status(400).json({ message: "Vui lòng nhập đầy đủ biển số và loại xe" });
    }
    if (data.plate_number) {
      const dup = await Vehicle.findOne({ plate_number: data.plate_number, _id: { $ne: req.params.id } });
      if (dup) return res.status(409).json({ message: "Biển số xe đã tồn tại" });
    }
  }
  const vehicle = await Vehicle.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true });
  if (!vehicle) return res.status(404).json({ message: "Không tìm thấy xe" });
  res.json(vehicle);
};

const remove = async (req, res) => {
  const inSchedule = await TeachingSchedule.findOne({ vehicle_id: req.params.id });
  if (inSchedule) {
    return res.status(400).json({
      message: "Không thể xóa xe đã có trong lịch dạy (hãy chuyển tình trạng sang Bảo dưỡng nếu ngừng sử dụng)",
    });
  }
  const deleted = await Vehicle.findByIdAndDelete(req.params.id);
  if (!deleted) return res.status(404).json({ message: "Không tìm thấy xe" });
  res.json({ message: "Đã xóa xe tập lái" });
};

module.exports = wrapController({ list, create, update, remove });
