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

// Neo ngày theo chuẩn múi giờ Việt Nam (UTC+7) để lịch hôm nay luôn khớp 100% với trình duyệt người dùng VN trên Vercel Serverless
function daysFromNow(n) {
  const vnNow = new Date(Date.now() + 7 * 3600 * 1000);
  return new Date(Date.UTC(vnNow.getUTCFullYear(), vnNow.getUTCMonth(), vnNow.getUTCDate() + n, 0, 0, 0, 0));
}

function currentMonthVN() {
  const vnNow = new Date(Date.now() + 7 * 3600 * 1000);
  return `${vnNow.getUTCFullYear()}-${String(vnNow.getUTCMonth() + 1).padStart(2, "0")}`;
}

const OID = (hexSuffix) => "675f0000000000000000" + String(hexSuffix).padStart(4, "0");

async function seedSampleData({ clearExisting = false } = {}) {
  if (clearExisting) {
    await Promise.all(ALL_MODELS.map((m) => m.deleteMany({})));
  } else {
    const [courseCount, userCount] = await Promise.all([
      Course.countDocuments(),
      User.countDocuments(),
    ]);
    if (courseCount > 0 && userCount > 0) return false;
    // Nếu lần chạy trước bị ngắt giữa chừng (có users nhưng chưa kịp tạo courses), dọn sạch rồi nạp trọn vẹn 1 lần
    if (userCount > 0 || courseCount > 0) {
      await Promise.all(ALL_MODELS.map((m) => m.deleteMany({})));
    }
  }

  const pw = await bcrypt.hash("123456", 10);

  // 1. Đội ngũ Nhân sự trung tâm (7 nhân sự thực tế: Ban giám đốc, 4 Giảng viên chuyên ban, 2 Kế toán)
  const [admin, gvHung, gvLan, gvMinh, gvTuan, ktMai, ktLinh] = await User.create([
    { _id: OID("0001"), username: "admin", password: pw, full_name: "Nguyễn Quốc Hưng", role: "admin", phone: "0904128688" },
    { _id: OID("0002"), username: "gv.hung", password: pw, full_name: "Trần Quốc Hùng", role: "instructor", phone: "0912345618" },
    { _id: OID("0003"), username: "gv.lan", password: pw, full_name: "Lê Thị Phương Lan", role: "instructor", phone: "0983412509" },
    { _id: OID("0005"), username: "gv.minh", password: pw, full_name: "Phạm Quang Minh", role: "instructor", phone: "0936781245" },
    { _id: OID("0006"), username: "gv.tuan", password: pw, full_name: "Hoàng Anh Tuấn", role: "instructor", phone: "0904892331" },
    { _id: OID("0004"), username: "kt.mai", password: pw, full_name: "Đỗ Thị Ngọc Mai", role: "accountant", phone: "0978556210" },
    { _id: OID("0007"), username: "kt.linh", password: pw, full_name: "Vũ Hà Linh", role: "accountant", phone: "0934619820" },
  ]);

  // 2. Danh mục Hạng giấy phép lái xe theo chuẩn Bộ GTVT (5 danh mục thực tế)
  const cats = await Category.create([
    { _id: OID("0101"), name: "Hạng B1 (Số tự động)", description: "Ô tô số tự động chở người đến 9 chỗ ngồi, xe tải tự động dưới 3.5 tấn (không hành nghề kinh doanh vận tải)" },
    { _id: OID("0102"), name: "Hạng B2 (Số sàn & Tự động)", description: "Ô tô số sàn và số tự động đến 9 chỗ, xe tải dưới 3.5 tấn (được phép kinh doanh vận tải, chạy dịch vụ)" },
    { _id: OID("0103"), name: "Hạng C (Xe tải vận tải)", description: "Ô tô tải chuyên dụng trọng tải từ 3.5 tấn trở lên và toàn bộ các loại xe quy định cho hạng B1, B2" },
    { _id: OID("0104"), name: "Hạng D (Nâng hạng xe khách)", description: "Đào tạo nâng hạng từ B2/C lên D điều khiển ô tô chở người từ 10 đến 30 chỗ ngồi phục vụ vận tải hành khách" },
    { _id: OID("0105"), name: "Bổ túc tay lái thực tế", description: "Luyện lái thực chiến đường phố đông đúc, cao tốc Hà Nội – Hải Phòng và tổng ôn xe cảm biến sân sát hạch" },
  ]);

  // 3. Các khóa đào tạo đang tuyển sinh (8 khóa thực tế đầy đủ thông số LT, TH, DAT, học phí & ưu đãi)
  const courses = await Course.create([
    {
      _id: OID("0201"), category_id: cats[0]._id, name: "Khóa B1 Số tự động — Tiêu chuẩn Gia đình (K26-B1A)", license_type: "B1",
      description: "Chương trình tối ưu cho người mới bắt đầu và nhân viên văn phòng: học lý thuyết & 120 tình huống mô phỏng online buổi tối, thực hành trên xe Toyota Vios CVT / Hyundai Accent AT đời 2024 và tích lũy đủ 710 km DAT.",
      original_fee: 12800000, tuition_fee: 11500000, promo_label: "Ưu đãi tuyển sinh -10%",
      theory_hours: 136, practice_hours: 56, max_students: 25,
      enrolled_count: 20, start_date: daysFromNow(8),
    },
    {
      _id: OID("0202"), category_id: cats[1]._id, name: "Khóa B2 Số sàn — Tiêu chuẩn Hành nghề (K26-B2A)", license_type: "B2",
      description: "Đào tạo bài bản kỹ năng côn – ga – số trên xe số sàn lẫn số tự động, đủ điều kiện lái xe gia đình đến 9 chỗ và hành nghề dịch vụ vận tải. Trọn gói xăng xe, sân tập 11 bài sa hình chuẩn Sở GTVT và 810 km đường trường DAT.",
      original_fee: 15800000, tuition_fee: 14500000, promo_label: "Tiết kiệm 1.300.000đ",
      theory_hours: 168, practice_hours: 84, max_students: 30,
      enrolled_count: 24, start_date: daysFromNow(12),
    },
    {
      _id: OID("0203"), category_id: cats[1]._id, name: "Khóa B2 VIP — Kèm riêng 1 Thầy 1 Xe (K26-B2VIP)", license_type: "B2",
      description: "Đặc quyền 1 giảng viên kèm riêng 1 học viên suốt khóa học, không ghép xe chờ lượt. Chủ động đặt lịch tập cả buổi tối và Thứ 7 – Chủ nhật, hỗ trợ đón gần khu vực nội thành Hải Phòng và tặng 3 giờ ôn xe chip cảm biến.",
      original_fee: 19500000, tuition_fee: 17900000, promo_label: "Tặng 3h xe cảm biến",
      theory_hours: 168, practice_hours: 100, max_students: 12,
      enrolled_count: 9, start_date: daysFromNow(5),
    },
    {
      _id: OID("0204"), category_id: cats[2]._id, name: "Khóa Hạng C — Xe tải Vận tải Chuyên nghiệp (K26-C01)", license_type: "C",
      description: "Đào tạo lái xe tải trên 3.5 tấn và toàn bộ quyền lợi bằng B1, B2. Thực hành trực tiếp trên xe tải Thaco Ollin 500B thùng tiêu chuẩn sát hạch, rèn vững kỹ năng căn đường hẹp, lùi chuồng xe tải và chạy đủ 825 km DAT quốc lộ.",
      original_fee: 18800000, tuition_fee: 17500000, promo_label: "Hỗ trợ học nghề -1,3Tr",
      theory_hours: 168, practice_hours: 94, max_students: 20,
      enrolled_count: 15, start_date: daysFromNow(18),
    },
    {
      _id: OID("0205"), category_id: cats[0]._id, name: "Khóa B1 Số tự động — Cấp tốc Cuối tuần (K26-B1W)", license_type: "B1",
      description: "Thiết kế chuyên biệt cho học viên bận rộn cả tuần: toàn bộ ca thực hành sa hình, đường trường DAT ban ngày & ban đêm được bố trí trọn vẹn vào Thứ 7 và Chủ nhật hàng tuần không thu thêm phụ phí ngoài giờ.",
      original_fee: 14900000, tuition_fee: 13800000, promo_label: "Miễn phụ phí T7-CN",
      theory_hours: 136, practice_hours: 64, max_students: 18,
      enrolled_count: 14, start_date: daysFromNow(6),
    },
    {
      _id: OID("0206"), category_id: cats[2]._id, name: "Khóa Hạng C — Chuyên sâu Quốc lộ & Cuối tuần (K26-C02)", license_type: "C",
      description: "Dành cho phụ xe và người đang đi làm muốn lấy bằng tải hạng C: lịch chạy thực hành DAT 825 km linh hoạt cuối tuần trên tuyến Quốc lộ 5 – Quốc lộ 10, ôn kỹ 10 bài liên hoàn sân sát hạch xe tải.",
      original_fee: 0, tuition_fee: 18900000, promo_label: "",
      theory_hours: 168, practice_hours: 98, max_students: 15,
      enrolled_count: 10, start_date: daysFromNow(22),
    },
    {
      _id: OID("0207"), category_id: cats[3]._id, name: "Khóa Nâng hạng B2/C lên Hạng D — Xe khách 29 chỗ (NH-D01)", license_type: "D",
      description: "Điều kiện dự tuyển: có thâm niên lái xe và số km an toàn theo quy định (B2 lên D đủ 5 năm, C lên D đủ 3 năm). Thực hành trực tiếp trên xe khách Hyundai County 29 chỗ tại bãi sát hạch chuẩn Quốc gia.",
      original_fee: 10800000, tuition_fee: 9800000, promo_label: "Ưu đãi nâng hạng -1Tr",
      theory_hours: 56, practice_hours: 44, max_students: 15,
      enrolled_count: 11, start_date: daysFromNow(14),
    },
    {
      _id: OID("0208"), category_id: cats[4]._id, name: "Gói Bổ túc Tay lái Đô thị, Cao tốc & Xe Chip Sân thi (BT-16H)", license_type: "B1",
      description: "16 giờ cầm lái thực chiến 1 kèm 1 trên xe Toyota Vios số tự động có phanh phụ an toàn: luyện căn lề phố đông, ghép xe song song tại hầm chung cư, đi cao tốc Hà Nội – Hải Phòng và tổng ôn trên xe gắn chip.",
      original_fee: 4200000, tuition_fee: 3600000, promo_label: "Trọn gói xăng & sân",
      theory_hours: 4, practice_hours: 16, max_students: 20,
      enrolled_count: 12, start_date: daysFromNow(3),
    },
  ]);

  // 4. Đội xe tập lái biển số Hải Phòng thực tế (8 xe đủ các hạng B1, B2, C, D)
  const vehicles = await Vehicle.create([
    { _id: OID("0301"), plate_number: "15A-541.88", type: "Toyota Vios MT 2023 (Số sàn)", license_type: "B2", status: "available", note: "Xe chuẩn kích thước thi sát hạch B2, gắn DAT 4G" },
    { _id: OID("0302"), plate_number: "15A-682.45", type: "Toyota Vios E CVT 2024 (Số tự động)", license_type: "B1", status: "available", note: "Xe đời mới, điều hòa mát, gắn thiết bị DAT nhận diện khuôn mặt" },
    { _id: OID("0303"), plate_number: "15C-289.10", type: "Isuzu QKR 270 Tải thùng 3.8 Tấn", license_type: "C", status: "maintenance", note: "Đang bảo dưỡng định kỳ 40.000km & cân chỉnh phanh tại Gara Nam Phát" },
    { _id: OID("0304"), plate_number: "15A-719.30", type: "Hyundai Accent AT 2024 (Số tự động)", license_type: "B1", status: "in_use", note: "Đang phục vụ ca tập sa hình & DAT ngoài giờ" },
    { _id: OID("0305"), plate_number: "15A-593.12", type: "Hyundai Grand i10 Sedan MT (Số sàn)", license_type: "B2", status: "in_use", note: "Đang chạy thực hành DAT tuyến Quốc lộ 5 – Đồ Sơn" },
    { _id: OID("0306"), plate_number: "15A-608.76", type: "Kia Soluto MT 2023 (Số sàn)", license_type: "B2", status: "available", note: "Xe gắn cảm biến chấm điểm thử 11 bài sa hình" },
    { _id: OID("0307"), plate_number: "15C-318.54", type: "Thaco Ollin 500B Thùng lửng 5 Tấn", license_type: "C", status: "available", note: "Xe tập lái hạng C chuẩn kích thước sân sát hạch" },
    { _id: OID("0308"), plate_number: "15B-042.65", type: "Hyundai County 29 chỗ (Số sàn)", license_type: "D", status: "available", note: "Xe chuyên dụng đào tạo nâng hạng D" },
  ]);

  // 5. Hồ sơ Học viên thực tế (10 học viên khu vực Hải Phòng, Hải Dương, Quảng Ninh)
  const students = await Student.create([
    { _id: OID("0401"), full_name: "Phạm Minh Tuấn", phone: "0911111111", email: "minhtuan.hp98@gmail.com", id_card_no: "031098004512", address: "Số 42 Lạch Tray, Q. Ngô Quyền, TP. Hải Phòng", password: pw },
    { _id: OID("0402"), full_name: "Nguyễn Thị Khánh Hòa", phone: "0984623519", email: "khanhhoa.nguyen95@gmail.com", id_card_no: "031195008234", address: "KĐT Waterfront, Q. Lê Chân, TP. Hải Phòng", password: pw },
    { _id: OID("0403"), full_name: "Vũ Đức Anh", phone: "0936518420", email: "vuducanh.logistics@gmail.com", id_card_no: "031096011408", address: "Phường Đằng Hải, Q. Hải An, TP. Hải Phòng", password: pw },
    { _id: OID("0404"), full_name: "Lê Hoàng Bách", phone: "0904731862", email: "hoangbach.le2003@gmail.com", id_card_no: "031203005917", address: "Số 118 Cầu Đất, Q. Ngô Quyền, TP. Hải Phòng", password: pw },
    { _id: OID("0405"), full_name: "Trần Thu Hà", phone: "0972845190", email: "thuha.tran.acc@gmail.com", id_card_no: "030199007341", address: "Phường Trần Phú, TP. Hải Dương", password: pw },
    { _id: OID("0406"), full_name: "Đặng Quốc Bảo", phone: "0915392746", email: "quocbao.vt89@gmail.com", id_card_no: "031089003185", address: "Thị trấn Núi Đèo, H. Thủy Nguyên, TP. Hải Phòng", password: pw },
    { _id: OID("0407"), full_name: "Bùi Ngọc Diệp", phone: "0968214735", email: "ngocdiep.bui01@gmail.com", id_card_no: "022301006492", address: "Phường Bãi Cháy, TP. Hạ Long, Quảng Ninh", password: pw },
    { _id: OID("0408"), full_name: "Ngô Văn Trọng", phone: "0934807156", email: "vantrong.driver91@gmail.com", id_card_no: "031091009823", address: "Phường Quán Toan, Q. Hồng Bàng, TP. Hải Phòng", password: pw },
    { _id: OID("0409"), full_name: "Đỗ Minh Châu", phone: "0989541208", email: "minhchau.do2004@gmail.com", id_card_no: "031304002176", address: "Số 185 Tô Hiệu, Q. Lê Chân, TP. Hải Phòng", password: pw },
    { _id: OID("0410"), full_name: "Hoàng Mạnh Cường", phone: "0906183947", email: "manhcuong.hoang93@gmail.com", id_card_no: "031093005610", address: "Phường Bắc Sơn, Q. Kiến An, TP. Hải Phòng", password: pw },
  ]);

  // 6. Hồ sơ Đăng ký khóa học & Công nợ thực tế (11 hồ sơ đa dạng trạng thái, mã ưu đãi & tiến độ thi)
  const enrollments = await Enrollment.create([
    { _id: OID("0501"), student_id: students[0]._id, course_id: courses[0]._id, original_fee: 11500000, total_fee: 11500000, paid_amount: 11500000, payment_method: "bank_transfer", status: "confirmed", result: "in_progress", enrolled_date: daysFromNow(-38) },
    { _id: OID("0502"), student_id: students[1]._id, course_id: courses[1]._id, original_fee: 14500000, total_fee: 14500000, paid_amount: 9000000, payment_method: "bank_transfer", status: "pending", result: "in_progress", enrolled_date: daysFromNow(-25) },
    { _id: OID("0503"), student_id: students[2]._id, course_id: courses[1]._id, original_fee: 14500000, total_fee: 14500000, paid_amount: 14500000, payment_method: "bank_transfer", status: "completed", result: "passed", enrolled_date: daysFromNow(-85) },
    { _id: OID("0504"), student_id: students[3]._id, course_id: courses[2]._id, original_fee: 17900000, discount_code: "SINHVIEN", discount_amount: 500000, total_fee: 17400000, paid_amount: 10000000, payment_method: "bank_transfer", status: "pending", result: "in_progress", enrolled_date: daysFromNow(-18) },
    { _id: OID("0505"), student_id: students[4]._id, course_id: courses[0]._id, original_fee: 11500000, discount_code: "SOM5", discount_amount: 575000, total_fee: 10925000, paid_amount: 10925000, payment_method: "bank_transfer", status: "confirmed", result: "in_progress", enrolled_date: daysFromNow(-21) },
    { _id: OID("0506"), student_id: students[5]._id, course_id: courses[3]._id, original_fee: 17500000, total_fee: 17500000, paid_amount: 12000000, payment_method: "cash", status: "pending", result: "in_progress", enrolled_date: daysFromNow(-28) },
    { _id: OID("0507"), student_id: students[6]._id, course_id: courses[4]._id, original_fee: 13800000, discount_code: "NHOM2", discount_amount: 800000, total_fee: 13000000, paid_amount: 6000000, payment_method: "bank_transfer", status: "pending", result: "in_progress", enrolled_date: daysFromNow(-10) },
    { _id: OID("0508"), student_id: students[7]._id, course_id: courses[6]._id, original_fee: 9800000, total_fee: 9800000, paid_amount: 9800000, payment_method: "cash", status: "completed", result: "passed", enrolled_date: daysFromNow(-64) },
    { _id: OID("0509"), student_id: students[8]._id, course_id: courses[4]._id, original_fee: 13800000, discount_code: "SINHVIEN", discount_amount: 500000, total_fee: 13300000, paid_amount: 6000000, payment_method: "bank_transfer", status: "pending", result: "in_progress", enrolled_date: daysFromNow(-7) },
    { _id: OID("0510"), student_id: students[9]._id, course_id: courses[3]._id, original_fee: 17500000, total_fee: 17500000, paid_amount: 17500000, payment_method: "bank_transfer", status: "confirmed", result: "failed", enrolled_date: daysFromNow(-75) },
    { _id: OID("0511"), student_id: students[0]._id, course_id: courses[7]._id, original_fee: 3600000, total_fee: 3600000, paid_amount: 3600000, payment_method: "bank_transfer", status: "confirmed", result: "in_progress", enrolled_date: daysFromNow(-5) },
  ]);

  // 7. Sổ Phiếu thu Học phí từng đợt (khớp chuẩn nghiệp vụ Kế toán)
  await TuitionPayment.create([
    { enrollment_id: enrollments[0]._id, amount: 5000000, payment_method: "bank_transfer", collected_by: ktMai._id, paid_date: daysFromNow(-38), note: "Thu đợt 1 (40%) giữ chỉ tiêu khóa K26-B1A qua VietQR Techcombank" },
    { enrollment_id: enrollments[0]._id, amount: 6500000, payment_method: "bank_transfer", collected_by: ktMai._id, paid_date: daysFromNow(-16), note: "Tất toán học phí đợt 2 trước khi chạy DAT đường trường" },
    { enrollment_id: enrollments[1]._id, amount: 5000000, payment_method: "cash", collected_by: ktLinh._id, paid_date: daysFromNow(-25), note: "Phiếu thu tiền mặt PT-2026-102 tại văn phòng Lê Chân" },
    { enrollment_id: enrollments[1]._id, amount: 4000000, payment_method: "bank_transfer", collected_by: ktMai._id, paid_date: daysFromNow(-9), note: "Thu đợt 2 học phí B2 qua chuyển khoản Techcombank" },
    { enrollment_id: enrollments[2]._id, amount: 14500000, payment_method: "bank_transfer", collected_by: ktMai._id, paid_date: daysFromNow(-84), note: "Đóng trọn gói 100% học phí khóa B2 tiêu chuẩn" },
    { enrollment_id: enrollments[3]._id, amount: 10000000, payment_method: "bank_transfer", collected_by: ktMai._id, paid_date: daysFromNow(-18), note: "Thu đợt 1 khóa B2 VIP kèm 1-1 (đã đối chiếu thẻ SV ĐH Hàng Hải)" },
    { enrollment_id: enrollments[4]._id, amount: 10925000, payment_method: "bank_transfer", collected_by: ktMai._id, paid_date: daysFromNow(-20), note: "Thu đủ học phí khóa B1 sau ưu đãi đăng ký sớm SOM5" },
    { enrollment_id: enrollments[5]._id, amount: 7000000, payment_method: "cash", collected_by: ktLinh._id, paid_date: daysFromNow(-28), note: "Thu đợt 1 hồ sơ xe tải hạng C - Phiếu PT-2026-098" },
    { enrollment_id: enrollments[5]._id, amount: 5000000, payment_method: "cash", collected_by: ktLinh._id, paid_date: daysFromNow(-8), note: "Thu đợt 2 học phí thực hành xe tải hạng C" },
    { enrollment_id: enrollments[6]._id, amount: 6000000, payment_method: "bank_transfer", collected_by: ktMai._id, paid_date: daysFromNow(-10), note: "Thu cọc đợt 1 nhóm 2 học viên Hạ Long qua VietQR" },
    { enrollment_id: enrollments[7]._id, amount: 9800000, payment_method: "cash", collected_by: ktMai._id, paid_date: daysFromNow(-63), note: "Thu trọn gói khóa nâng hạng B2 lên D" },
    { enrollment_id: enrollments[8]._id, amount: 6000000, payment_method: "bank_transfer", collected_by: ktLinh._id, paid_date: daysFromNow(-7), note: "Thu đợt 1 giữ suất lớp B1 cuối tuần (áp mã SINHVIEN)" },
    { enrollment_id: enrollments[9]._id, amount: 17500000, payment_method: "bank_transfer", collected_by: ktMai._id, paid_date: daysFromNow(-74), note: "Thu trọn gói học phí hạng C - Chờ đăng ký thi lại thực hành" },
    { enrollment_id: enrollments[10]._id, amount: 3600000, payment_method: "bank_transfer", collected_by: ktMai._id, paid_date: daysFromNow(-5), note: "Thu trọn gói 16h bổ túc tay lái cao tốc & xe chip" },
  ]);

  // 8. Biên bản Chốt sổ Đối soát Kế toán
  await AuditRecord.create([
    {
      enrollment_id: enrollments[0]._id, auditor_id: ktMai._id, conclusion: "ok",
      note: "Đã đối chiếu khớp 2 giao dịch sao kê Techcombank (5.000.000đ + 6.500.000đ).",
      snapshot: { total_fee: 11500000, paid_amount: 11500000, payments_sum: 11500000 },
    },
    {
      enrollment_id: enrollments[2]._id, auditor_id: ktMai._id, conclusion: "ok",
      note: "Hồ sơ đã hoàn tất 100% học phí và đạt kỳ sát hạch Sở GTVT.",
      snapshot: { total_fee: 14500000, paid_amount: 14500000, payments_sum: 14500000 },
    },
    {
      enrollment_id: enrollments[4]._id, auditor_id: ktLinh._id, conclusion: "ok",
      note: "Khớp chứng từ chuyển khoản sau chiết khấu mã đăng ký sớm SOM5 (-575.000đ).",
      snapshot: { total_fee: 10925000, paid_amount: 10925000, payments_sum: 10925000 },
    },
    {
      enrollment_id: enrollments[7]._id, auditor_id: ktMai._id, conclusion: "ok",
      note: "Đã kiểm tra biên lai thu tiền mặt khóa nâng hạng D.",
      snapshot: { total_fee: 9800000, paid_amount: 9800000, payments_sum: 9800000 },
    },
  ]);

  // 9. Lịch dạy Thực hành & Điểm danh DAT (Đầy đủ ca đã học hôm trước, 5 CA NGÀY HÔM NAY, và lịch các ngày tới!)
  const sch = await TeachingSchedule.create([
    // --- Các buổi đã hoàn thành những ngày trước ---
    { instructor_id: gvLan._id, student_id: students[0]._id, course_id: courses[0]._id, vehicle_id: vehicles[1]._id, date: daysFromNow(-4), start_time: "07:30", end_time: "10:30", status: "completed", note: "Làm quen buồng lái, bài xuất phát & dừng xe nhường đường cho người đi bộ" },
    { instructor_id: gvLan._id, student_id: students[0]._id, course_id: courses[0]._id, vehicle_id: vehicles[1]._id, date: daysFromNow(-2), start_time: "14:00", end_time: "17:00", status: "completed", note: "Thực hành đề-pa lên dốc, ghép xe dọc và ghép xe ngang vào nơi đỗ" },
    { instructor_id: gvHung._id, student_id: students[1]._id, course_id: courses[1]._id, vehicle_id: vehicles[0]._id, date: daysFromNow(-3), start_time: "07:30", end_time: "11:30", status: "completed", note: "Chạy đường trường DAT Quốc lộ 5 tuyến Hải Phòng – Hải Dương (118 km)" },
    { instructor_id: gvMinh._id, student_id: students[3]._id, course_id: courses[2]._id, vehicle_id: vehicles[4]._id, date: daysFromNow(-1), start_time: "18:00", end_time: "21:00", status: "completed", note: "Thực hành lái xe ban đêm có gắn thiết bị DAT tuyến Phạm Văn Đồng – Đồ Sơn" },
    { instructor_id: gvTuan._id, student_id: students[5]._id, course_id: courses[3]._id, vehicle_id: vehicles[6]._id, date: daysFromNow(-1), start_time: "08:00", end_time: "11:30", status: "completed", note: "Kỹ thuật lùi chuồng xe tải 5 tấn & qua vệt bánh xe đường vòng vuông góc" },
    { instructor_id: gvLan._id, student_id: students[4]._id, course_id: courses[0]._id, vehicle_id: vehicles[3]._id, date: daysFromNow(-1), start_time: "13:30", end_time: "16:30", status: "absent", note: "Học viên báo bận công tác đột xuất, hẹn bù sang tuần tới" },

    // --- 5 CA DẠY TRONG NGÀY HÔM NAY (Hiển thị trực tiếp trên Dashboard & Điểm danh hôm nay!) ---
    { instructor_id: gvLan._id, student_id: students[0]._id, course_id: courses[0]._id, vehicle_id: vehicles[1]._id, date: daysFromNow(0), start_time: "07:30", end_time: "10:00", status: "completed", note: "Hoàn thiện liên hoàn 11 bài thi sa hình B1 số tự động" },
    { instructor_id: gvHung._id, student_id: students[1]._id, course_id: courses[1]._id, vehicle_id: vehicles[0]._id, date: daysFromNow(0), start_time: "08:00", end_time: "11:00", status: "completed", note: "Luyện bài dừng xe ngang dốc cầu & thay đổi số trên đường thẳng" },
    { instructor_id: gvMinh._id, student_id: students[3]._id, course_id: courses[2]._id, vehicle_id: vehicles[4]._id, date: daysFromNow(0), start_time: "13:30", end_time: "16:30", status: "scheduled", note: "Chạy tích lũy giờ DAT đường trường Quốc lộ 10 (kèm riêng 1-1)" },
    { instructor_id: gvTuan._id, student_id: students[5]._id, course_id: courses[3]._id, vehicle_id: vehicles[6]._id, date: daysFromNow(0), start_time: "14:00", end_time: "17:00", status: "scheduled", note: "Thực hành sa hình xe tải hạng C & kiểm tra phản xạ phanh khẩn cấp" },
    { instructor_id: gvLan._id, student_id: students[8]._id, course_id: courses[4]._id, vehicle_id: vehicles[3]._id, date: daysFromNow(0), start_time: "18:00", end_time: "20:30", status: "scheduled", note: "Ca tối: Thực hành đánh lái vô-lăng & căn vạch bánh xe cơ bản" },

    // --- Các ca đã lên lịch cho Ngày mai & Tuần tới ---
    { instructor_id: gvHung._id, student_id: students[1]._id, course_id: courses[1]._id, vehicle_id: vehicles[5]._id, date: daysFromNow(1), start_time: "07:30", end_time: "10:30", status: "scheduled", note: "Tổng ôn trên xe gắn cảm biến chấm điểm thử sân sát hạch" },
    { instructor_id: gvLan._id, student_id: students[6]._id, course_id: courses[4]._id, vehicle_id: vehicles[1]._id, date: daysFromNow(1), start_time: "14:00", end_time: "17:00", status: "scheduled", note: "Chạy DAT đường trường ven biển Hải Phòng – Quảng Ninh" },
    { instructor_id: gvMinh._id, student_id: students[0]._id, course_id: courses[7]._id, vehicle_id: vehicles[3]._id, date: daysFromNow(2), start_time: "08:00", end_time: "11:00", status: "scheduled", note: "Bổ túc kỹ năng nhập làn & giữ khoảng cách an toàn cao tốc HN-HP" },
    { instructor_id: gvTuan._id, student_id: students[5]._id, course_id: courses[3]._id, vehicle_id: vehicles[6]._id, date: daysFromNow(3), start_time: "07:30", end_time: "11:30", status: "scheduled", note: "Chạy đủ định mức km DAT liên tỉnh xe tải hạng C" },
  ]);

  // 10. Nhật ký Giờ thực hành tích lũy DAT (TrainingLog khớp cho tất cả 7 buổi đã completed ở trên)
  await TrainingLog.create([
    { student_id: students[0]._id, schedule_id: sch[0]._id, hours: 3, note: "Nắm vững thao tác chân phanh – ga, căn tâm làn đường chuẩn" },
    { student_id: students[0]._id, schedule_id: sch[1]._id, hours: 3, note: "Ghép ngang đạt 95/100 điểm ngay lần thử thứ 2" },
    { student_id: students[1]._id, schedule_id: sch[2]._id, hours: 4, note: "Hoàn thành 118 km DAT Quốc lộ 5, xử lý chuyển làn an toàn" },
    { student_id: students[3]._id, schedule_id: sch[3]._id, hours: 3, note: "Đủ điều kiện giờ chạy ban đêm theo quy chuẩn thiết bị DAT" },
    { student_id: students[5]._id, schedule_id: sch[4]._id, hours: 3.5, note: "Thao tác côn số xe tải mượt, lùi chuồng không chạm vạch hơi" },
    { student_id: students[0]._id, schedule_id: sch[6]._id, hours: 2.5, note: "Thi thử 11 bài liên hoàn đạt 95/100 điểm, tâm lý vững" },
    { student_id: students[1]._id, schedule_id: sch[7]._id, hours: 3, note: "Đề-pa ngang dốc số sàn ổn định, không bị tụt dốc hay chết máy" },
  ]);

  // 11. Lịch thi Tốt nghiệp & Sát hạch Quốc gia (6 kỳ thi cụ thể địa điểm thực tế tại Hải Phòng)
  await ExamSchedule.create([
    { course_id: courses[0]._id, exam_type: "theory", exam_date: daysFromNow(16), location: "Phòng máy Sát hạch Lý thuyết & Mô phỏng — Trung tâm Sát hạch Cơ giới Đường bộ Hải Phòng (Q. Kiến An)" },
    { course_id: courses[0]._id, exam_type: "practice", exam_date: daysFromNow(23), location: "Sân sát hạch cảm biến Quốc gia — Số 268 Nguyễn Văn Linh, Q. Lê Chân, TP. Hải Phòng" },
    { course_id: courses[1]._id, exam_type: "theory", exam_date: daysFromNow(20), location: "Phòng máy Sát hạch Sở GTVT Hải Phòng — Khu vực Đồ Sơn" },
    { course_id: courses[1]._id, exam_type: "practice", exam_date: daysFromNow(28), location: "Sân sát hạch Sa hình & Đường trường 2km Quốc lộ — Trung tâm Sát hạch Hải Phòng" },
    { course_id: courses[2]._id, exam_type: "practice", exam_date: daysFromNow(32), location: "Sân sát hạch cảm biến Quốc gia — Q. Lê Chân, TP. Hải Phòng" },
    { course_id: courses[3]._id, exam_type: "practice", exam_date: daysFromNow(40), location: "Bãi sát hạch Xe tải Hạng C & Nâng hạng D — Km14 Quốc lộ 5, TP. Hải Phòng" },
  ]);

  // 12. Đánh giá thực tế từ Học viên cho toàn bộ 8 khóa đào tạo
  await Review.create([
    { student_id: students[0]._id, course_id: courses[0]._id, rating: 5, comment: "Xe Vios số tự động 2024 rất mới và sạch, cô Lan hướng dẫn mẹo căn gương ghép ngang cực dễ hiểu. Giờ DAT hiện rõ từng buổi trên web!" },
    { student_id: students[4]._id, course_id: courses[0]._id, rating: 5, comment: "Mình đăng ký online áp mã SOM5 được giảm thẳng trên hợp đồng, không phát sinh bất kỳ khoản bồi dưỡng nào." },
    { student_id: students[2]._id, course_id: courses[1]._id, rating: 5, comment: "Thầy Hùng chỉ bài đề-pa lên dốc cực chắc tay, sân tập giống hệt sân thi cảm biến nên mình thi sát hạch đạt 95/100 ngay lần đầu!" },
    { student_id: students[1]._id, course_id: courses[1]._id, rating: 5, comment: "Học phí chia đóng làm 2–3 đợt qua mã VietQR rất tiện, mỗi lần đóng xong đều có biên lai điện tử trên tài khoản." },
    { student_id: students[3]._id, course_id: courses[2]._id, rating: 5, comment: "Gói B2 VIP 1 thầy 1 xe quá xứng đáng cho người bận rộn, cầm lái liên tục cả buổi không phải ngồi chờ đến lượt." },
    { student_id: students[5]._id, course_id: courses[3]._id, rating: 5, comment: "Xe tải Thaco tập lái côn số nhẹ, thầy Tuấn có kinh nghiệm dạy xe tải lâu năm nên chỉ góc cua đường hẹp rất chuẩn." },
    { student_id: students[6]._id, course_id: courses[4]._id, rating: 5, comment: "Lớp B1 cuối tuần cứu cánh cho dân văn phòng đi làm từ thứ 2 đến thứ 6 như mình, lịch Thứ 7 Chủ nhật luôn đúng giờ." },
    { student_id: students[9]._id, course_id: courses[5]._id, rating: 5, comment: "Lịch chạy DAT quốc lộ cuối tuần sắp xếp rất khoa học, phù hợp cho anh em đang đi làm vẫn theo học lấy bằng C được." },
    { student_id: students[7]._id, course_id: courses[6]._id, rating: 5, comment: "Thủ tục thẩm định hồ sơ nâng hạng B2 lên D nhanh gọn, xe khách 29 chỗ tập ngay tại bãi sát hạch chuẩn." },
    { student_id: students[0]._id, course_id: courses[7]._id, rating: 5, comment: "Sau 2 buổi bổ túc cao tốc Hà Nội – Hải Phòng và ghép xe hầm chung cư cùng thầy Minh, mình đã tự tin lái xe gia đình." },
  ]);

  await Course.findByIdAndUpdate(courses[0]._id, { avg_rating: 5, review_count: 2 });
  await Course.findByIdAndUpdate(courses[1]._id, { avg_rating: 5, review_count: 2 });
  await Course.findByIdAndUpdate(courses[2]._id, { avg_rating: 5, review_count: 1 });
  await Course.findByIdAndUpdate(courses[3]._id, { avg_rating: 5, review_count: 1 });
  await Course.findByIdAndUpdate(courses[4]._id, { avg_rating: 5, review_count: 1 });
  await Course.findByIdAndUpdate(courses[5]._id, { avg_rating: 5, review_count: 1 });
  await Course.findByIdAndUpdate(courses[6]._id, { avg_rating: 5, review_count: 1 });
  await Course.findByIdAndUpdate(courses[7]._id, { avg_rating: 5, review_count: 1 });

  // 13. Danh sách Khách hàng đăng ký Tư vấn Liên hệ thực tế
  await Contact.create([
    { full_name: "Hoàng Văn Nam", phone: "0988742615", message: "Mình đang làm ở KCN VSIP Thủy Nguyên, cần tư vấn khóa B2 học vào tối Thứ 4 và ngày Chủ nhật.", status: "new" },
    { full_name: "Nguyễn Phương Thảo", phone: "0914528309", message: "Cho mình hỏi nhóm 2 chị em cùng đăng ký khóa B1 số tự động tuần này thì thủ tục khám sức khỏe làm ở đâu nhanh nhất?", status: "new" },
    { full_name: "Trịnh Đình Khôi", phone: "0936915472", message: "Mình có bằng B2 được 5 năm 4 tháng, muốn nộp hồ sơ nâng hạng lên dấu D đợt khai giảng tháng tới.", status: "contacted", note: "Đã kiểm tra ảnh chụp GPLX B2 đủ thâm niên, hẹn sáng Thứ 7 mang hồ sơ gốc qua văn phòng." },
    { full_name: "Phạm Thu Trang", phone: "0977318204", message: "Đã có bằng B1 nhưng lâu chưa cầm lái, muốn đăng ký gói bổ túc 16 giờ chạy phố Hải Phòng và cao tốc.", status: "contacted", note: "Đã tư vấn gói BT-16H, học viên hẹn chiều mai xếp ca đầu tiên với thầy Minh." },
    { full_name: "Lương Thế Vinh", phone: "0903647198", message: "Tư vấn giúp mình lộ trình đóng học phí 3 đợt của khóa xe tải hạng C K26-C01.", status: "new" },
  ]);

  // 14. Sổ chi Bảo dưỡng, Nhiên liệu & Vật tư xe tập lái (6 phiếu chi thực tế)
  await MaintenanceExpense.create([
    {
      vehicle_id: vehicles[2]._id, category: "maintenance",
      title: "Bảo dưỡng định kỳ 40.000km, thay dầu cầu, lọc nhiên liệu & cân chỉnh phanh xe tải Isuzu",
      quantity: 1, unit: "gói", amount: 3450000,
      vendor: "Gara Dịch vụ Ô tô Nam Phát Hải Phòng", invoice_no: "HD-BD-26124",
      payment_method: "bank_transfer", expense_date: daysFromNow(-3), created_by: ktMai._id,
      note: "Xe 15C-289.10 đang bảo dưỡng tại xưởng, dự kiến bàn giao sau 2 ngày",
    },
    {
      vehicle_id: vehicles[0]._id, category: "parts",
      title: "Thay bộ lá côn, bàn ép chính hãng Toyota & hiệu chỉnh phanh phụ bên ghế thầy dạy",
      quantity: 1, unit: "bộ", amount: 2650000,
      vendor: "Toyota Hải Phòng — Chi nhánh Lê Chân", invoice_no: "VAT-004819",
      payment_method: "bank_transfer", expense_date: daysFromNow(-11), created_by: ktMai._id,
      note: "Đã nghiệm thu kỹ thuật, bàn giao lại cho tổ giảng viên B2",
    },
    {
      vehicle_id: vehicles[1]._id, category: "fuel",
      title: "Phiếu cấp nhiên liệu xăng RON95-III phục vụ đào tạo DAT đường trường tổ xe B1",
      quantity: 180, unit: "lít", amount: 3960000,
      vendor: "Cửa hàng Xăng dầu Petrolimex Khu vực III - Lạch Tray", invoice_no: "PLX-89104",
      payment_method: "bank_transfer", expense_date: daysFromNow(-5), created_by: ktLinh._id,
      note: "Quyết toán theo km thiết bị giám sát DAT tuần 2",
    },
    {
      vehicle_id: vehicles[6]._id, category: "fuel",
      title: "Phiếu cấp dầu Diesel DO 0,001S-V phục vụ thực hành xe tải hạng C Thaco Ollin",
      quantity: 150, unit: "lít", amount: 3150000,
      vendor: "Trạm Xăng dầu PVOIL Quốc lộ 5 - Quán Toan", invoice_no: "PVO-33219",
      payment_method: "cash", expense_date: daysFromNow(-4), created_by: ktLinh._id,
      note: "Cấp theo phiếu định mức chạy DAT liên tỉnh",
    },
    {
      vehicle_id: vehicles[5]._id, category: "inspection",
      title: "Lệ phí kiểm định an toàn kỹ thuật xe tập lái & phí bảo trì đường bộ 12 tháng",
      quantity: 1, unit: "năm", amount: 1860000,
      vendor: "Trung tâm Đăng kiểm Xe cơ giới 15-01S Hải Phòng", invoice_no: "DK-1501-772",
      payment_method: "bank_transfer", expense_date: daysFromNow(-18), created_by: ktMai._id,
      note: "Tem kiểm định xe tập lái hiệu lực đến hết năm sau",
    },
    {
      vehicle_id: null, category: "supplies",
      title: "Thay mới ống hơi cảm biến đè vạch, 24 cọc tiêu phản quang & sơn kẻ vạch bãi sa hình",
      quantity: 1, unit: "lô", amount: 2250000,
      vendor: "Công ty Thiết bị Sát hạch Giao thông An Phát", invoice_no: "HD-TB-0915",
      payment_method: "bank_transfer", expense_date: daysFromNow(-14), created_by: ktMai._id,
      note: "Nâng cấp khu bài ghép xe dọc & ghép xe ngang sân Lê Chân",
    },
  ]);

  // 15. Bảng tính & Chi trả lương Giáo viên kỳ hiện tại (Đầy đủ cả 4 giảng viên!)
  const curMonth = currentMonthVN();
  await TeacherPayroll.create([
    {
      instructor_id: gvHung._id, month: curMonth,
      base_salary: 8000000, teaching_hours: 52, hourly_rate: 160000, allowance: 1200000, deduction: 0,
      total_salary: 8000000 + 52 * 160000 + 1200000,
      status: "paid", payment_method: "bank_transfer", paid_date: daysFromNow(-2), paid_by: ktMai._id,
      note: "Đã chuyển khoản lương & phụ cấp Tổ trưởng tổ Sa hình B2",
    },
    {
      instructor_id: gvLan._id, month: curMonth,
      base_salary: 7500000, teaching_hours: 48, hourly_rate: 155000, allowance: 900000, deduction: 0,
      total_salary: 7500000 + 48 * 155000 + 900000,
      status: "paid", payment_method: "bank_transfer", paid_date: daysFromNow(-1), paid_by: ktMai._id,
      note: "Đã chuyển khoản lương giảng dạy B1 số tự động & thưởng tỷ lệ đậu 100%",
    },
    {
      instructor_id: gvMinh._id, month: curMonth,
      base_salary: 7500000, teaching_hours: 44, hourly_rate: 165000, allowance: 800000, deduction: 500000,
      total_salary: 7500000 + 44 * 165000 + 800000 - 500000,
      status: "pending", payment_method: "bank_transfer", paid_date: null, paid_by: null,
      note: "Đã chốt giờ dạy VIP 1-1 & ca đêm DAT (trừ tạm ứng đầu tháng 500.000đ)",
    },
    {
      instructor_id: gvTuan._id, month: curMonth,
      base_salary: 8200000, teaching_hours: 40, hourly_rate: 175000, allowance: 1000000, deduction: 0,
      total_salary: 8200000 + 40 * 175000 + 1000000,
      status: "pending", payment_method: "bank_transfer", paid_date: null, paid_by: null,
      note: "Đã chốt giờ huấn luyện xe tải hạng C & nâng hạng D, chờ duyệt chi đợt 2",
    },
  ]);

  return true;
}

module.exports = { ALL_MODELS, seedSampleData };
