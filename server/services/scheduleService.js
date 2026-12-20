const TeachingSchedule = require("../models/TeachingSchedule");
const Enrollment = require("../models/Enrollment");
const Course = require("../models/Course");
const Vehicle = require("../models/Vehicle");
const User = require("../models/User");
const { createHttpError } = require("../middleware/errorHandler");
const { utcDayRange } = require("../utils/helpers");
const { ROLES, USER_STATUS, ENROLLMENT_STATUS, SCHEDULE_STATUS, VEHICLE_STATUS } = require("../constants");

function toMinutes(hhmm) {
  if (!/^\d{2}:\d{2}$/.test(String(hhmm || ""))) return NaN;
  const [h, m] = hhmm.split(":").map(Number);
  if (h < 0 || h > 23 || m < 0 || m > 59) return NaN;
  return h * 60 + m;
}

function isOverlap(aStart, aEnd, bStart, bEnd) {
  return toMinutes(aStart) < toMinutes(bEnd) && toMinutes(bStart) < toMinutes(aEnd);
}

async function createTeachingSchedule({ instructor_id, student_id, course_id, vehicle_id, date, start_time, end_time, note }) {
  if (!instructor_id || !student_id || !course_id || !date || !start_time || !end_time) {
    throw createHttpError(400, "Vui lòng nhập đầy đủ thông tin lịch dạy");
  }

  const startMin = toMinutes(start_time);
  const endMin = toMinutes(end_time);
  if (Number.isNaN(startMin) || Number.isNaN(endMin) || startMin >= endMin) {
    throw createHttpError(400, "Khung giờ không hợp lệ (giờ kết thúc phải sau giờ bắt đầu)");
  }

  const range = utcDayRange(date);
  if (!range) {
    throw createHttpError(400, "Ngày học không hợp lệ (YYYY-MM-DD)");
  }

  const [instructor, enrolled, course] = await Promise.all([
    User.findById(instructor_id),
    Enrollment.findOne({ student_id, course_id, status: { $ne: ENROLLMENT_STATUS.CANCELLED } }),
    Course.findById(course_id),
  ]);

  if (!instructor || instructor.status === USER_STATUS.LOCKED || instructor.role !== ROLES.INSTRUCTOR) {
    throw createHttpError(400, "Chỉ được phân công tài khoản Giáo viên/HLV đang hoạt động đứng lớp");
  }
  if (!enrolled || !course) {
    throw createHttpError(400, "Học viên chưa đăng ký khóa học này (hoặc đơn đã hủy)");
  }

  if (vehicle_id) {
    const vehicle = await Vehicle.findById(vehicle_id);
    if (!vehicle) throw createHttpError(404, "Không tìm thấy xe tập lái");
    if (vehicle.status === VEHICLE_STATUS.MAINTENANCE) {
      throw createHttpError(400, "Xe tập lái đang bảo dưỡng, vui lòng chọn xe khác");
    }
    const courseLic = String(course.license_type || "").toUpperCase();
    const vehLic = String(vehicle.license_type || "").toUpperCase();
    if (courseLic && vehLic && courseLic !== vehLic) {
      throw createHttpError(
        400,
        `Xe tập ${vehicle.plate_number} (hạng ${vehLic}) không khớp với khóa đào tạo hạng ${courseLic}`
      );
    }
  }

  const orConditions = [{ instructor_id }, { student_id }];
  if (vehicle_id) orConditions.push({ vehicle_id });

  const sameDay = await TeachingSchedule.find({
    date: { $gte: range.start, $lt: range.end },
    status: { $ne: SCHEDULE_STATUS.CANCELLED },
    $or: orConditions,
  });

  const conflict = sameDay.find((s) => isOverlap(start_time, end_time, s.start_time, s.end_time));
  if (conflict) {
    if (String(conflict.instructor_id) === String(instructor_id)) {
      throw createHttpError(409, "Giáo viên đã có lịch dạy trùng khung giờ này");
    }
    if (String(conflict.student_id) === String(student_id)) {
      throw createHttpError(409, "Học viên đã có lịch học trùng khung giờ này");
    }
    throw createHttpError(409, "Xe tập lái đã có lịch trùng khung giờ này");
  }

  return TeachingSchedule.create({
    instructor_id,
    student_id,
    course_id,
    vehicle_id: vehicle_id || undefined,
    date: range.start,
    start_time,
    end_time,
    note: note ? String(note).trim() : "",
  });
}

async function cancelTeachingSchedule(scheduleId) {
  const schedule = await TeachingSchedule.findById(scheduleId);
  if (!schedule) throw createHttpError(404, "Không tìm thấy lịch dạy");
  if (schedule.status === SCHEDULE_STATUS.COMPLETED || schedule.status === SCHEDULE_STATUS.ABSENT) {
    throw createHttpError(400, "Không thể hủy buổi học đã được điểm danh");
  }
  schedule.status = SCHEDULE_STATUS.CANCELLED;
  await schedule.save();
  return schedule;
}

module.exports = { createTeachingSchedule, cancelTeachingSchedule };
