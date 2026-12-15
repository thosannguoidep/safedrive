const ExamSchedule = require("../models/ExamSchedule");
const Course = require("../models/Course");
const { wrapController } = require("../utils/helpers");

// GET /api/exams?course_id=
const list = async (req, res) => {
  const filter = {};
  if (req.query.course_id) filter.course_id = req.query.course_id;
  const exams = await ExamSchedule.find(filter)
    .populate("course_id", "name license_type")
    .sort({ exam_date: 1 });
  res.json(exams);
};

// POST /api/exams  (Giáo viên/Admin)
const create = async (req, res) => {
  const { course_id, exam_type, exam_date, location } = req.body;
  if (!course_id || !exam_type || !exam_date) {
    return res.status(400).json({ message: "Vui lòng chọn đầy đủ khóa học, loại thi và ngày thi" });
  }
  if (!["theory", "practice"].includes(exam_type)) {
    return res.status(400).json({ message: "Loại kỳ thi không hợp lệ" });
  }
  const course = await Course.findById(course_id);
  if (!course) return res.status(404).json({ message: "Không tìm thấy khóa học" });

  const exam = await ExamSchedule.create({
    course_id,
    exam_type,
    exam_date,
    location: location ? String(location).trim() : "",
  });
  res.status(201).json(exam);
};

const remove = async (req, res) => {
  const deleted = await ExamSchedule.findByIdAndDelete(req.params.id);
  if (!deleted) return res.status(404).json({ message: "Không tìm thấy lịch thi" });
  res.json({ message: "Đã xóa lịch thi" });
};

module.exports = wrapController({ list, create, remove });
