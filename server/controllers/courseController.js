const Course = require("../models/Course");
const Enrollment = require("../models/Enrollment");
const { wrapController, escapeRegex } = require("../utils/helpers");

function pickCourseFields(body) {
  const payload = {};
  if (body.category_id !== undefined) payload.category_id = body.category_id;
  if (body.name !== undefined) payload.name = String(body.name).trim();
  if (body.license_type !== undefined) payload.license_type = String(body.license_type).trim().toUpperCase();
  if (body.description !== undefined) payload.description = String(body.description).trim();
  if (body.tuition_fee !== undefined) payload.tuition_fee = Number(body.tuition_fee);
  if (body.original_fee !== undefined) payload.original_fee = Math.max(0, Number(body.original_fee) || 0);
  if (body.promo_label !== undefined) payload.promo_label = String(body.promo_label || "").trim();
  if (body.theory_hours !== undefined) payload.theory_hours = Number(body.theory_hours);
  if (body.practice_hours !== undefined) payload.practice_hours = Number(body.practice_hours);
  if (body.max_students !== undefined) payload.max_students = Number(body.max_students);
  if (body.start_date !== undefined) payload.start_date = body.start_date || null;
  if (body.status !== undefined && ["open", "closed"].includes(body.status)) payload.status = body.status;
  return payload;
}

// GET /api/courses?keyword=&license_type=
const list = async (req, res) => {
  const { keyword, license_type } = req.query;
  const filter = {};
  if (keyword) filter.name = { $regex: escapeRegex(keyword.trim()), $options: "i" };
  if (license_type) filter.license_type = license_type;
  const courses = await Course.find(filter).populate("category_id", "name").sort({ createdAt: -1 });
  res.json(courses);
};

// GET /api/courses/:id
const detail = async (req, res) => {
  const course = await Course.findById(req.params.id).populate("category_id", "name");
  if (!course) return res.status(404).json({ message: "Không tìm thấy khóa học" });
  res.json(course);
};

// POST /api/courses  (Giáo viên/Admin)
const create = async (req, res) => {
  const data = pickCourseFields(req.body);
  if (!data.name || !data.category_id || !data.license_type) {
    return res.status(400).json({ message: "Vui lòng nhập đầy đủ tên khóa học, danh mục và hạng bằng" });
  }
  const course = await Course.create(data);
  res.status(201).json(course);
};

// PUT /api/courses/:id  (Giáo viên/Admin)
const update = async (req, res) => {
  const existing = await Course.findById(req.params.id);
  if (!existing) return res.status(404).json({ message: "Không tìm thấy khóa học" });

  const data = pickCourseFields(req.body);
  if (data.max_students !== undefined && data.max_students < existing.enrolled_count) {
    return res.status(400).json({
      message: `Số học viên tối đa không được nhỏ hơn số lượng đang theo học (${existing.enrolled_count})`,
    });
  }
  Object.assign(existing, data);
  await existing.save();
  res.json(existing);
};

// DELETE /api/courses/:id  (chỉ Admin - kiểm tra tại route bằng middleware adminOnly)
const remove = async (req, res) => {
  const hasEnrollment = await Enrollment.findOne({ course_id: req.params.id });
  if (hasEnrollment) {
    return res.status(400).json({ message: "Không thể xóa vì khóa học đã có học viên đăng ký" });
  }
  const deleted = await Course.findByIdAndDelete(req.params.id);
  if (!deleted) return res.status(404).json({ message: "Không tìm thấy khóa học" });
  res.json({ message: "Đã xóa khóa học" });
};

module.exports = wrapController({ list, detail, create, update, remove });
