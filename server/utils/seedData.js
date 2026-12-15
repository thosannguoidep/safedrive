const bcrypt = require("bcryptjs");

const Category = require("../models/Category");
const Course = require("../models/Course");
const Student = require("../models/Student");
const User = require("../models/User");
const Vehicle = require("../models/Vehicle");
const Enrollment = require("../models/Enrollment");
const TuitionPayment = require("../models/TuitionPayment");
const TeachingSchedule = require("../models/TeachingSchedule");
const TrainingLog = require("../models/TrainingLog");
const ExamSchedule = require("../models/ExamSchedule");
const Review = require("../models/Review");
const AuditRecord = require("../models/AuditRecord");
const Contact = require("../models/Contact");

const ALL_MODELS = [
  Category, Course, Student, User, Vehicle, Enrollment,
  TuitionPayment, TeachingSchedule, TrainingLog, ExamSchedule, Review, AuditRecord, Contact,
];

function daysFromNow(n) {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + n);
  return d;
}

const OID = (hexSuffix) => "675f0000000000000000" + String(hexSuffix).padStart(4, "0");

async function seedSampleData({ clearExisting = false } = {}) {
  if (clearExisting) {
    await Promise.all(ALL_MODELS.map((m) => m.deleteMany({})));
  } else {
    const count = await Course.countDocuments();
    if (count > 0) return false;
  }

  const pw = await bcrypt.hash("123456", 10);

  const [admin, gv1, gv2, auditor] = await User.create([
    { _id: OID("0001"), username: "admin", password: pw, full_name: "Nguyễn Văn Quản", role: "admin", phone: "0900000001" },
    { _id: OID("0002"), username: "gv.hung", password: pw, full_name: "Trần Quốc Hùng", role: "instructor", phone: "0900000002" },
    { _id: OID("0003"), username: "gv.lan", password: pw, full_name: "Lê Thị Lan", role: "instructor", phone: "0900000003" },
    { _id: OID("0004"), username: "kt.mai", password: pw, full_name: "Đỗ Thị Mai", role: "auditor", phone: "0900000004" },
  ]);

  const cats = await Category.create([
    { _id: OID("0101"), name: "Hạng B1", description: "Ô tô số tự động đến 9 chỗ (không hành nghề)" },
    { _id: OID("0102"), name: "Hạng B2", description: "Ô tô đến 9 chỗ, xe tải dưới 3.5 tấn, có hành nghề" },
    { _id: OID("0103"), name: "Hạng C", description: "Ô tô tải trên 3.5 tấn" },
  ]);

  const courses = await Course.create([
    {
      _id: OID("0201"), category_id: cats[0]._id, name: "Khóa B1 số tự động - Cấp tốc", license_type: "B1",
      description: "Lộ trình học ngắn hạn dành cho người đi làm, học lý thuyết online và thực hành buổi tối.",
      tuition_fee: 11500000, theory_hours: 136, practice_hours: 56, max_students: 25,
      enrolled_count: 2, start_date: daysFromNow(10),
    },
    {
      _id: OID("0202"), category_id: cats[1]._id, name: "Khóa B2 số sàn - Tiêu chuẩn", license_type: "B2",
      description: "Khóa học đầy đủ lý thuyết, sa hình, đường trường với xe số sàn.",
      tuition_fee: 14500000, theory_hours: 168, practice_hours: 84, max_students: 30,
      enrolled_count: 3, start_date: daysFromNow(15),
    },
    {
      _id: OID("0203"), category_id: cats[1]._id, name: "Khóa B2 - Kèm cặp 1 kèm 1", license_type: "B2",
      description: "Giáo viên kèm riêng, lịch học linh hoạt theo yêu cầu học viên.",
      tuition_fee: 18000000, theory_hours: 168, practice_hours: 100, max_students: 10,
      enrolled_count: 0, start_date: daysFromNow(7),
    },
    {
      _id: OID("0204"), category_id: cats[2]._id, name: "Khóa hạng C - Xe tải", license_type: "C",
      description: "Đào tạo lái xe tải trên 3.5 tấn, phù hợp học viên muốn hành nghề vận tải.",
      tuition_fee: 17500000, theory_hours: 168, practice_hours: 94, max_students: 20,
      enrolled_count: 1, start_date: daysFromNow(30),
    },
  ]);

  const vehicles = await Vehicle.create([
    { _id: OID("0301"), plate_number: "30A-123.45", type: "Số sàn", license_type: "B2", status: "available" },
    { _id: OID("0302"), plate_number: "30A-678.90", type: "Số tự động", license_type: "B1", status: "available" },
    { _id: OID("0303"), plate_number: "29C-111.22", type: "Xe tải", license_type: "C", status: "maintenance", note: "Đang bảo dưỡng định kỳ" },
  ]);

  const students = await Student.create([
    { _id: OID("0401"), full_name: "Phạm Minh Tuấn", phone: "0911111111", email: "tuan@example.com", id_card_no: "001200000001", address: "Hải Phòng", password: pw },
    { _id: OID("0402"), full_name: "Nguyễn Thị Hoa", phone: "0922222222", email: "hoa@example.com", id_card_no: "001200000002", address: "Hà Nội", password: pw },
    { _id: OID("0403"), full_name: "Vũ Đức Anh", phone: "0933333333", email: "anh@example.com", id_card_no: "001200000003", address: "Hải Dương", password: pw },
  ]);

  const enrollments = await Enrollment.create([
    { student_id: students[0]._id, course_id: courses[0]._id, total_fee: 11500000, paid_amount: 11500000, status: "confirmed", result: "in_progress" },
    { student_id: students[1]._id, course_id: courses[1]._id, total_fee: 14500000, paid_amount: 8000000, status: "pending", result: "in_progress" },
    { student_id: students[2]._id, course_id: courses[1]._id, total_fee: 14500000, paid_amount: 14500000, status: "confirmed", result: "passed" },
    { student_id: students[1]._id, course_id: courses[0]._id, total_fee: 11500000, paid_amount: 5000000, status: "pending", result: "in_progress" },
    { student_id: students[0]._id, course_id: courses[1]._id, total_fee: 14500000, paid_amount: 14500000, status: "confirmed", result: "failed" },
    { student_id: students[2]._id, course_id: courses[3]._id, total_fee: 17500000, paid_amount: 6000000, status: "pending", result: "in_progress" },
  ]);

  await TuitionPayment.create([
    { enrollment_id: enrollments[0]._id, amount: 11500000, payment_method: "bank_transfer", collected_by: admin._id, paid_date: daysFromNow(-40) },
    { enrollment_id: enrollments[1]._id, amount: 8000000, payment_method: "cash", collected_by: admin._id, paid_date: daysFromNow(-20) },
    { enrollment_id: enrollments[2]._id, amount: 14500000, payment_method: "bank_transfer", collected_by: admin._id, paid_date: daysFromNow(-35) },
    { enrollment_id: enrollments[3]._id, amount: 5000000, payment_method: "cash", collected_by: admin._id, paid_date: daysFromNow(-5) },
    { enrollment_id: enrollments[4]._id, amount: 14500000, payment_method: "cash", collected_by: admin._id, paid_date: daysFromNow(-70) },
    { enrollment_id: enrollments[5]._id, amount: 4000000, payment_method: "cash", collected_by: admin._id, paid_date: daysFromNow(-3) },
  ]);

  await AuditRecord.create([
    {
      enrollment_id: enrollments[0]._id, auditor_id: auditor._id, conclusion: "ok",
      note: "Đã đối chiếu phiếu thu và chứng từ chuyển khoản.",
      snapshot: { total_fee: 11500000, paid_amount: 11500000, payments_sum: 11500000 },
    },
  ]);

  const sch = await TeachingSchedule.create([
    { instructor_id: gv1._id, student_id: students[0]._id, course_id: courses[0]._id, vehicle_id: vehicles[1]._id, date: daysFromNow(-2), start_time: "07:00", end_time: "09:00", status: "completed", note: "Tập lùi chuồng, lên dốc" },
    { instructor_id: gv1._id, student_id: students[1]._id, course_id: courses[1]._id, vehicle_id: vehicles[0]._id, date: daysFromNow(1), start_time: "07:00", end_time: "09:00" },
    { instructor_id: gv2._id, student_id: students[0]._id, course_id: courses[0]._id, vehicle_id: vehicles[1]._id, date: daysFromNow(2), start_time: "14:00", end_time: "16:00" },
  ]);

  await TrainingLog.create([
    { student_id: students[0]._id, schedule_id: sch[0]._id, hours: 2, note: "Tập lùi chuồng, lên dốc" },
  ]);

  await ExamSchedule.create([
    { course_id: courses[0]._id, exam_type: "theory", exam_date: daysFromNow(45), location: "Trung tâm sát hạch Hải Phòng" },
    { course_id: courses[1]._id, exam_type: "practice", exam_date: daysFromNow(60), location: "Trung tâm sát hạch Hải Phòng" },
  ]);

  await Review.create([
    { student_id: students[2]._id, course_id: courses[1]._id, rating: 5, comment: "Giáo viên nhiệt tình, sân tập rộng, đậu ngay lần đầu!" },
    { student_id: students[0]._id, course_id: courses[0]._id, rating: 4, comment: "Lịch học linh hoạt, xe mới." },
  ]);
  await Course.findByIdAndUpdate(courses[1]._id, { avg_rating: 5, review_count: 1 });
  await Course.findByIdAndUpdate(courses[0]._id, { avg_rating: 4, review_count: 1 });

  await Contact.create([
    { full_name: "Hoàng Văn Nam", phone: "0988776655", message: "Cần tư vấn khóa B2 học cuối tuần tại Hải Phòng.", status: "new" },
    { full_name: "Trịnh Thu Trang", phone: "0977112233", message: "Hỏi lịch khai giảng khóa B1 số tự động tháng tới.", status: "contacted", note: "Đã gọi tư vấn, hẹn thứ 6 đến trung tâm." },
  ]);

  return true;
}

module.exports = { ALL_MODELS, seedSampleData };
