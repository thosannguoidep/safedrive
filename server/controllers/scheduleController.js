const TeachingSchedule = require("../models/TeachingSchedule");
const TrainingLog = require("../models/TrainingLog");
const scheduleService = require("../services/scheduleService");
const { ROLES, SCHEDULE_STATUS } = require("../constants");
const { wrapController, utcDayRange } = require("../utils/helpers");

const list = async (req, res) => {
  const { instructor_id, student_id, date } = req.query;
  const filter = {};
  // Giáo viên chỉ được xem lịch dạy được phân công cho chính mình
  if (req.user.role === ROLES.INSTRUCTOR) {
    filter.instructor_id = req.user.id;
  } else if (instructor_id) {
    filter.instructor_id = instructor_id;
  }
  if (student_id) filter.student_id = student_id;
  if (date) {
    const range = utcDayRange(date);
    if (!range) return res.status(400).json({ message: "Định dạng ngày không hợp lệ (YYYY-MM-DD)" });
    filter.date = { $gte: range.start, $lt: range.end };
  }
  const schedules = await TeachingSchedule.find(filter)
    .populate("instructor_id", "full_name")
    .populate("student_id", "full_name phone")
    .populate("course_id", "name license_type")
    .populate("vehicle_id", "plate_number")
    .sort({ date: 1, start_time: 1 });
  res.json(schedules);
};

// Thống kê giảng dạy cá nhân dành cho Dashboard của Giáo viên (không lộ doanh thu trung tâm)
const instructorStats = async (req, res) => {
  const schedules = await TeachingSchedule.find({ instructor_id: req.user.id });
  const scheduleIds = schedules.map((s) => s._id);
  const logs = scheduleIds.length
    ? await TrainingLog.find({ schedule_id: { $in: scheduleIds } })
    : [];

  const totalHoursTaught = logs.reduce((sum, l) => sum + (l.hours || 0), 0);
  const uniqueStudents = new Set(
    schedules.filter((s) => s.status !== SCHEDULE_STATUS.CANCELLED).map((s) => String(s.student_id))
  );

  res.json({
    upcomingCount: schedules.filter((s) => s.status === SCHEDULE_STATUS.SCHEDULED).length,
    completedCount: schedules.filter((s) => s.status === SCHEDULE_STATUS.COMPLETED).length,
    absentCount: schedules.filter((s) => s.status === SCHEDULE_STATUS.ABSENT).length,
    totalHoursTaught,
    uniqueStudentsCount: uniqueStudents.size,
  });
};

const mySchedules = async (req, res) => {
  const schedules = await TeachingSchedule.find({ student_id: req.user.id })
    .populate("instructor_id", "full_name")
    .populate("course_id", "name license_type")
    .populate("vehicle_id", "plate_number")
    .sort({ date: 1, start_time: 1 });
  res.json(schedules);
};

const create = async (req, res) => {
  const schedule = await scheduleService.createTeachingSchedule(req.body);
  res.status(201).json(schedule);
};

const update = async (req, res) => {
  const allowed = {};
  if (req.body.note !== undefined) allowed.note = String(req.body.note).trim();
  if (req.body.status && Object.values(SCHEDULE_STATUS).includes(req.body.status)) {
    allowed.status = req.body.status;
  }
  const schedule = await TeachingSchedule.findByIdAndUpdate(req.params.id, allowed, { new: true });
  if (!schedule) return res.status(404).json({ message: "Không tìm thấy lịch dạy" });
  res.json(schedule);
};

const remove = async (req, res) => {
  const schedule = await scheduleService.cancelTeachingSchedule(req.params.id);
  res.json({ message: "Đã hủy lịch dạy", schedule });
};

module.exports = wrapController({ list, instructorStats, mySchedules, create, update, remove });
