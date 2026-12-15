const TrainingLog = require("../models/TrainingLog");
const TeachingSchedule = require("../models/TeachingSchedule");
const { wrapController } = require("../utils/helpers");

// POST /api/attendance  (Giáo viên điểm danh & ghi nhận giờ thực hành)
// body: { schedule_id, present, hours, note }
const markAttendance = async (req, res) => {
  const { schedule_id, present, hours, note } = req.body;
  const schedule = await TeachingSchedule.findById(schedule_id);
  if (!schedule) return res.status(404).json({ message: "Không tìm thấy buổi học" });

  // Chỉ Giáo viên phụ trách buổi đó hoặc Admin mới được điểm danh
  if (req.user.role === "instructor" && String(schedule.instructor_id) !== String(req.user.id)) {
    return res.status(403).json({ message: "Bạn chỉ được điểm danh buổi dạy do mình phụ trách" });
  }

  // Chặn điểm danh lặp lại gây cộng dồn sai giờ thực hành
  if (schedule.status !== "scheduled") {
    return res.status(400).json({ message: "Buổi học này đã được điểm danh hoặc đã bị hủy" });
  }

  if (!present) {
    schedule.status = "absent";
    schedule.note = note ? String(note).trim() : "Học viên vắng mặt";
    await schedule.save();
    return res.json({ message: "Đã ghi nhận vắng mặt", schedule });
  }

  const numHours = Number(hours);
  if (!numHours || numHours <= 0 || numHours > 12) {
    return res.status(400).json({ message: "Vui lòng nhập số giờ thực hành hợp lệ (0.5 - 12 giờ)" });
  }

  const existedLog = await TrainingLog.findOne({ schedule_id: schedule._id });
  if (existedLog) {
    return res.status(409).json({ message: "Buổi học này đã có nhật ký giờ thực hành" });
  }

  const cleanNote = note ? String(note).trim() : "";
  const log = await TrainingLog.create({
    student_id: schedule.student_id,
    schedule_id: schedule._id,
    hours: numHours,
    note: cleanNote,
  });
  schedule.status = "completed";
  if (cleanNote) schedule.note = cleanNote;
  await schedule.save();

  res.status(201).json({ message: "Điểm danh & ghi nhận giờ thực hành thành công", log, schedule });
};

// GET /api/attendance/progress/:student_id  (Tổng số giờ thực hành & tách theo từng khóa học)
const progressByStudent = async (req, res) => {
  const logs = await TrainingLog.find({ student_id: req.params.student_id })
    .populate("schedule_id", "course_id date start_time end_time")
    .sort({ createdAt: -1 });

  let totalHours = 0;
  const hoursByCourse = {};
  for (const l of logs) {
    totalHours += l.hours;
    const cid = l.schedule_id && l.schedule_id.course_id ? String(l.schedule_id.course_id) : null;
    if (cid) {
      hoursByCourse[cid] = (hoursByCourse[cid] || 0) + l.hours;
    }
  }

  res.json({ total_hours: totalHours, hours_by_course: hoursByCourse, logs });
};

module.exports = wrapController({ markAttendance, progressByStudent });
