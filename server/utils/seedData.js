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
const MaintenanceExpense = require("../models/MaintenanceExpense");
const TeacherPayroll = require("../models/TeacherPayroll");

const ALL_MODELS = [
  Category, Course, Student, User, Vehicle, Enrollment,
  TuitionPayment, TeachingSchedule, TrainingLog, ExamSchedule, Review, AuditRecord, Contact,
  MaintenanceExpense, TeacherPayroll,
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

  const [admin, gv1, gv2, accountant] = await User.create([
    { _id: OID("0001"), username: "admin", password: pw, full_name: "Nguyễn Văn Quản", role: "admin", phone: "0900000001" },
    { _id: OID("0002"), username: "gv.hung", password: pw, full_name: "Trần Quốc Hùng", role: "instructor", phone: "0900000002" },
    { _id: OID("0003"), username: "gv.lan", password: pw, full_name: "Lê Thị Lan", role: "instructor", phone: "0900000003" },
    { _id: OID("0004"), username: "kt.mai", password: pw, full_name: "Đỗ Thị Mai", role: "accountant", phone: "0900000004" },
  ]);

  const cats = await Category.create([
    { _id: OID("0101"), name: "Hạng B1", description: "Ô tô số tự động đến 9 chỗ (không hành nghề)" },
    { _id: OID("0102"), name: "Hạng B2", description: "Ô tô đến 9 chỗ, xe tải dưới 3.5 tấn, có hành nghề" },
    { _id: OID("0103"), name: "Hạng C", description: "Ô tô tải trên 3.5 tấn" },
  ]);

  const courses = await Course.create([
    {
      _id: OID("0201"), category_id: cats[0]._id, name: "Khóa B1 số tự động - Cấp tốc", license_type: "B1",
      description: "Chương trình tối ưu cho người đi làm bận rộn: học lý thuyết & 120 tình huống mô phỏng trực tuyến buổi tối, thực hành xe Vios/Accent số tự động đời mới 1 kèm 1 và chạy đủ 710 km DAT chuẩn quy định Bộ GTVT.",
      original_fee: 12800000, tuition_fee: 11500000, promo_label: "Ưu đãi tuyển sinh -10%",
      theory_hours: 136, practice_hours: 56, max_students: 25,
      enrolled_count: 19, start_date: daysFromNow(10),
    },
    {
      _id: OID("0202"), category_id: cats[1]._id, name: "Khóa B2 số sàn - Tiêu chuẩn", license_type: "B2",
      description: "Đào tạo bài bản cả xe số sàn lẫn số tự động, đủ điều kiện lái xe gia đình đến 9 chỗ và hành nghề kinh doanh vận tải. Bao trọn gói xăng xe, sân tập 11 bài sa hình cảm biến và 810 km đường trường DAT.",
      original_fee: 15800000, tuition_fee: 14500000, promo_label: "Tiết kiệm 1.300.000đ",
      theory_hours: 168, practice_hours: 84, max_students: 30,
      enrolled_count: 22, start_date: daysFromNow(15),
    },
    {
      _id: OID("0203"), category_id: cats[1]._id, name: "Khóa B2 VIP - Kèm riêng 1 Thầy 1 Xe", license_type: "B2",
      description: "Đặc quyền 1 giảng viên kèm riêng 1 học viên xuyên suốt khóa học, chủ động chọn lịch tập tất cả các ngày trong tuần (kể cả Thứ 7, Chủ nhật), đưa đón gần khu vực trung tâm và ôn luyện không giới hạn trên xe chip.",
      original_fee: 0, tuition_fee: 18000000, promo_label: "",
      theory_hours: 168, practice_hours: 100, max_students: 12,
      enrolled_count: 9, start_date: daysFromNow(7),
    },
    {
      _id: OID("0204"), category_id: cats[2]._id, name: "Khóa hạng C - Xe tải chuyên nghiệp", license_type: "C",
      description: "Đào tạo lái xe tải trên 3.5 tấn và toàn bộ quyền lợi của bằng B1, B2. Thực hành trực tiếp trên dòng xe tải thùng tiêu chuẩn sát hạch, rèn kỹ năng căn đường hẹp, ghép ngang và 825 km DAT vận tải đường dài.",
      original_fee: 18500000, tuition_fee: 17500000, promo_label: "Hỗ trợ học nghề -1Tr",
      theory_hours: 168, practice_hours: 94, max_students: 20,
      enrolled_count: 14, start_date: daysFromNow(24),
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
    { student_id: students[0]._id, course_id: courses[0]._id, original_fee: 11500000, total_fee: 11500000, paid_amount: 11500000, status: "confirmed", result: "in_progress" },
    { student_id: students[1]._id, course_id: courses[1]._id, original_fee: 14500000, total_fee: 14500000, paid_amount: 8000000, status: "pending", result: "in_progress" },
    { student_id: students[2]._id, course_id: courses[1]._id, original_fee: 14500000, total_fee: 14500000, paid_amount: 14500000, status: "confirmed", result: "passed" },
    { student_id: students[1]._id, course_id: courses[0]._id, original_fee: 11500000, discount_code: "SINHVIEN", discount_amount: 500000, total_fee: 11000000, paid_amount: 5000000, status: "pending", result: "in_progress" },
    { student_id: students[0]._id, course_id: courses[1]._id, original_fee: 14500000, total_fee: 14500000, paid_amount: 14500000, status: "confirmed", result: "failed" },
    { student_id: students[2]._id, course_id: courses[3]._id, original_fee: 17500000, total_fee: 17500000, paid_amount: 6000000, status: "pending", result: "in_progress" },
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
      enrollment_id: enrollments[0]._id, auditor_id: accountant._id, conclusion: "ok",
      note: "Kế toán đã đối chiếu khớp biên lai thu và sao kê chuyển khoản.",
      snapshot: { total_fee: 11500000, paid_amount: 11500000, payments_sum: 11500000 },
    },
  ]);

  // Dữ liệu mẫu Phân hệ Kế toán: Bảo dưỡng & Vật tư xe tập lái
  await MaintenanceExpense.create([
    {
      vehicle_id: vehicles[2]._id,
      category: "maintenance",
      title: "Bảo dưỡng định kỳ 40.000km, thay dầu cầu & kiểm tra phanh hơi xe tải",
      quantity: 1,
      unit: "gói",
      amount: 3200000,
      vendor: "Gara Dịch vụ Ô tô Hải Phòng",
      invoice_no: "HD-BD-0124",
      payment_method: "bank_transfer",
      expense_date: daysFromNow(-4),
      created_by: accountant._id,
      note: "Xe 29C-111.22 đang bảo dưỡng tại xưởng",
    },
    {
      vehicle_id: vehicles[0]._id,
      category: "parts",
      title: "Thay bộ lá côn, bàn ép & căn chỉnh phanh phụ xe tập B2",
      quantity: 1,
      unit: "bộ",
      amount: 2450000,
      vendor: "Phụ tùng Ô tô Minh Phát",
      invoice_no: "HD-VT-0089",
      payment_method: "bank_transfer",
      expense_date: daysFromNow(-12),
      created_by: accountant._id,
      note: "Đã nghiệm thu bàn giao lại cho GV tập lái",
    },
    {
      vehicle_id: vehicles[1]._id,
      category: "fuel",
      title: "Phiếu tiếp nhiên liệu xăng RON95 chạy thực hành DAT đợt 1",
      quantity: 120,
      unit: "lít",
      amount: 2880000,
      vendor: "Cửa hàng Xăng dầu Petrolimex Khu vực III",
      invoice_no: "PLX-88412",
      payment_method: "cash",
      expense_date: daysFromNow(-6),
      created_by: accountant._id,
      note: "Cấp theo định mức km DAT cho xe số tự động",
    },
    {
      vehicle_id: null,
      category: "supplies",
      title: "Mua bổ sung cọc tiêu cao su & sơn kẻ vạch sân tập 11 bài sa hình",
      quantity: 20,
      unit: "chiếc",
      amount: 1400000,
      vendor: "Thiết bị Giao thông An Phát",
      invoice_no: "HD-GT-0310",
      payment_method: "cash",
      expense_date: daysFromNow(-15),
      created_by: accountant._id,
      note: "Trang bị cho khu vực tập ghép ngang",
    },
  ]);

  // Dữ liệu mẫu Phân hệ Kế toán: Bảng tính & Chi trả lương Giáo viên tháng hiện tại
  const now = new Date();
  const curMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  await TeacherPayroll.create([
    {
      instructor_id: gv1._id,
      month: curMonth,
      base_salary: 7500000,
      teaching_hours: 46,
      hourly_rate: 160000,
      allowance: 800000,
      deduction: 0,
      total_salary: 7500000 + 46 * 160000 + 800000,
      status: "paid",
      payment_method: "bank_transfer",
      paid_date: daysFromNow(-1),
      paid_by: accountant._id,
      note: "Đã chuyển khoản lương & phụ cấp hướng dẫn DAT",
    },
    {
      instructor_id: gv2._id,
      month: curMonth,
      base_salary: 7000000,
      teaching_hours: 38,
      hourly_rate: 150000,
      allowance: 600000,
      deduction: 0,
      total_salary: 7000000 + 38 * 150000 + 600000,
      status: "pending",
      payment_method: "bank_transfer",
      paid_date: null,
      paid_by: null,
      note: "Đã chốt giờ dạy thực hành, chờ xuất chi đợt cuối tháng",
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
    { student_id: students[2]._id, course_id: courses[1]._id, rating: 5, comment: "Giáo viên hướng dẫn cực kỳ tận tâm, sân tập sa hình rộng rãi chuẩn cảm biến, mình thi đậu sát hạch ngay lần đầu!" },
    { student_id: students[1]._id, course_id: courses[1]._id, rating: 5, comment: "Học phí minh bạch đúng cam kết, có biên lai từng đợt rõ ràng trên hệ thống web." },
    { student_id: students[0]._id, course_id: courses[0]._id, rating: 5, comment: "Xe tập số tự động đời mới máy lạnh mát, thầy dạy dễ hiểu và hỗ trợ xếp lịch buổi tối rất linh hoạt." },
    { student_id: students[1]._id, course_id: courses[0]._id, rating: 5, comment: "Mình áp mã sinh viên được giảm trực tiếp trên hồ sơ, thủ tục nhanh gọn không phải chờ đợi." },
    { student_id: students[0]._id, course_id: courses[2]._id, rating: 5, comment: "Gói kèm riêng 1-1 đáng đồng tiền, được cầm lái liên tục không phải chờ ghép xe." },
    { student_id: students[2]._id, course_id: courses[3]._id, rating: 5, comment: "Xe tải tập lái bảo dưỡng tốt, thầy chỉ mẹo ghép ngang và căn vạch bánh xe rất chuẩn." },
  ]);
  await Course.findByIdAndUpdate(courses[0]._id, { avg_rating: 5, review_count: 2 });
  await Course.findByIdAndUpdate(courses[1]._id, { avg_rating: 5, review_count: 2 });
  await Course.findByIdAndUpdate(courses[2]._id, { avg_rating: 5, review_count: 1 });
  await Course.findByIdAndUpdate(courses[3]._id, { avg_rating: 5, review_count: 1 });

  await Contact.create([
    { full_name: "Hoàng Văn Nam", phone: "0988776655", message: "Cần tư vấn khóa B2 học cuối tuần tại Hải Phòng.", status: "new" },
    { full_name: "Trịnh Thu Trang", phone: "0977112233", message: "Hỏi lịch khai giảng khóa B1 số tự động tháng tới.", status: "contacted", note: "Đã gọi tư vấn, hẹn thứ 6 đến trung tâm." },
  ]);

  return true;
}

module.exports = { ALL_MODELS, seedSampleData };
