const Enrollment = require("../models/Enrollment");
const Course = require("../models/Course");
const TuitionPayment = require("../models/TuitionPayment");
const TeachingSchedule = require("../models/TeachingSchedule");
const { createHttpError } = require("../middleware/errorHandler");
const { evaluatePromoCode, allocateDiscountsAcrossCourses } = require("./promoService");
const {
  ROLES,
  COURSE_STATUS,
  ENROLLMENT_STATUS,
  EXAM_RESULTS,
  PAYMENT_METHODS,
  SCHEDULE_STATUS,
} = require("../constants");

async function createEnrollments({ studentId, items, paymentMethod, promoCode, privacyAccepted }) {
  if (!Array.isArray(items) || items.length === 0) {
    throw createHttpError(400, "Danh sách khóa đăng ký đang trống");
  }
  if (privacyAccepted === false) {
    throw createHttpError(400, "Vui lòng đồng ý với Chính sách bảo vệ dữ liệu cá nhân trước khi gửi hồ sơ");
  }
  const method = Object.values(PAYMENT_METHODS).includes(paymentMethod)
    ? paymentMethod
    : PAYMENT_METHODS.CASH;
  const courseIds = [...new Set(items.map((i) => String((i && i.course_id) || "")).filter(Boolean))];
  if (!courseIds.length) {
    throw createHttpError(400, "Danh sách khóa học không hợp lệ");
  }

  const courses = await Course.find({ _id: { $in: courseIds } });
  const courseMap = new Map(courses.map((c) => [String(c._id), c]));

  const seenLicenseInCart = new Set();
  for (const cid of courseIds) {
    const course = courseMap.get(cid);
    if (!course || course.status !== COURSE_STATUS.OPEN) {
      throw createHttpError(400, `Khóa học "${course ? course.name : ""}" đã đóng hoặc không tồn tại`);
    }
    if (course.enrolled_count >= course.max_students) {
      throw createHttpError(400, `Khóa học "${course.name}" đã hết chỗ`);
    }
    const lic = String(course.license_type || "").toUpperCase();
    if (seenLicenseInCart.has(lic)) {
      throw createHttpError(400, `Không thể đăng ký cùng lúc 2 khóa trùng hạng bằng ${lic}`);
    }
    seenLicenseInCart.add(lic);
  }

  const activeEnrollments = await Enrollment.find({
    student_id: studentId,
    status: { $ne: ENROLLMENT_STATUS.CANCELLED },
  }).populate("course_id", "name license_type");

  for (const e of activeEnrollments) {
    if (!e.course_id) continue;
    if (courseIds.includes(String(e.course_id._id))) {
      throw createHttpError(409, `Bạn đã đăng ký khóa học "${e.course_id.name}" rồi`);
    }
    const enrolledLic = String(e.course_id.license_type || "").toUpperCase();
    if (e.result === EXAM_RESULTS.IN_PROGRESS && seenLicenseInCart.has(enrolledLic)) {
      throw createHttpError(
        409,
        `Bạn đang theo học khóa "${e.course_id.name}" (hạng ${enrolledLic}), không cần đăng ký trùng hạng bằng`
      );
    }
  }

  const fees = courseIds.map((cid) => courseMap.get(cid).tuition_fee);
  const subtotal = fees.reduce((s, f) => s + f, 0);
  const promoResult = evaluatePromoCode(promoCode, subtotal);
  const perCourseDiscounts = allocateDiscountsAcrossCourses(fees, promoResult.discount_amount);

  const reservedCourseIds = [];
  for (const cid of courseIds) {
    const updated = await Course.findOneAndUpdate(
      { _id: cid, status: COURSE_STATUS.OPEN, $expr: { $lt: ["$enrolled_count", "$max_students"] } },
      { $inc: { enrolled_count: 1 } },
      { new: true }
    );
    if (!updated) {
      if (reservedCourseIds.length) {
        await Course.updateMany({ _id: { $in: reservedCourseIds } }, { $inc: { enrolled_count: -1 } });
      }
      const c = courseMap.get(cid);
      throw createHttpError(400, `Khóa học "${c ? c.name : ""}" vừa hết chỗ`);
    }
    reservedCourseIds.push(cid);
  }

  return Enrollment.create(
    courseIds.map((cid, idx) => {
      const course = courseMap.get(cid);
      const baseFee = course.tuition_fee;
      const discountAmt = perCourseDiscounts[idx] || 0;
      return {
        student_id: studentId,
        course_id: cid,
        original_fee: baseFee,
        discount_code: discountAmt > 0 ? promoResult.code : "",
        discount_amount: discountAmt,
        total_fee: Math.max(0, baseFee - discountAmt),
        paid_amount: 0,
        payment_method: method,
        privacy_accepted: true,
        status: ENROLLMENT_STATUS.PENDING,
      };
    })
  );
}

async function cancelEnrollment({ enrollmentId, actor }) {
  const enrollment = await Enrollment.findById(enrollmentId);
  if (!enrollment) throw createHttpError(404, "Không tìm thấy đơn đăng ký");

  const isOwnerStudent = actor.role === ROLES.STUDENT && String(enrollment.student_id) === String(actor.id);
  const isAdmin = actor.role === ROLES.ADMIN;
  if (!isOwnerStudent && !isAdmin) {
    throw createHttpError(403, "Chỉ Học viên sở hữu đơn hoặc Quản trị viên mới được hủy đơn đăng ký");
  }
  if (enrollment.status === ENROLLMENT_STATUS.CANCELLED) {
    throw createHttpError(400, "Đơn đăng ký này đã được hủy trước đó");
  }

  const hasPayment = await TuitionPayment.exists({ enrollment_id: enrollment._id });
  if (enrollment.paid_amount > 0 || hasPayment) {
    throw createHttpError(400, "Không thể hủy đơn đã phát sinh đóng học phí để đảm bảo toàn vẹn sổ thu");
  }
  if (actor.role === ROLES.STUDENT && enrollment.status !== ENROLLMENT_STATUS.PENDING) {
    throw createHttpError(400, "Chỉ có thể tự hủy đơn đang ở trạng thái Chờ xử lý");
  }

  enrollment.status = ENROLLMENT_STATUS.CANCELLED;
  await enrollment.save();

  await Promise.all([
    Course.updateOne({ _id: enrollment.course_id, enrolled_count: { $gt: 0 } }, { $inc: { enrolled_count: -1 } }),
    TeachingSchedule.updateMany(
      { student_id: enrollment.student_id, course_id: enrollment.course_id, status: SCHEDULE_STATUS.SCHEDULED },
      { $set: { status: SCHEDULE_STATUS.CANCELLED, note: "Tự động hủy do hủy đơn đăng ký" } }
    ),
  ]);

  return enrollment;
}

async function collectTuitionPayment({ enrollmentId, amount, paymentMethod, note, collectedBy }) {
  const numAmount = Number(amount);
  const enrollment = await Enrollment.findById(enrollmentId);
  if (!enrollment) throw createHttpError(404, "Không tìm thấy đơn đăng ký");
  if (enrollment.status === ENROLLMENT_STATUS.CANCELLED) {
    throw createHttpError(400, "Không thể thu học phí cho đơn đăng ký đã hủy");
  }

  const debt = enrollment.total_fee - enrollment.paid_amount;
  if (!numAmount || numAmount <= 0) {
    throw createHttpError(400, "Số tiền không hợp lệ");
  }
  if (numAmount > debt) {
    throw createHttpError(400, `Số tiền vượt quá công nợ hiện tại (${debt.toLocaleString("vi-VN")} đ)`);
  }

  const method = Object.values(PAYMENT_METHODS).includes(paymentMethod)
    ? paymentMethod
    : PAYMENT_METHODS.CASH;

  await TuitionPayment.create({
    enrollment_id: enrollment._id,
    amount: numAmount,
    payment_method: method,
    collected_by: collectedBy || null,
    note: note ? String(note).trim() : "",
  });

  enrollment.paid_amount += numAmount;
  if (enrollment.paid_amount >= enrollment.total_fee && enrollment.status === ENROLLMENT_STATUS.PENDING) {
    enrollment.status = ENROLLMENT_STATUS.CONFIRMED;
  }
  await enrollment.save();
  return enrollment;
}

async function reconcileEnrollmentPaidAmount({ enrollmentId, reason }) {
  const cleanReason = String(reason || "").trim();
  if (!cleanReason) {
    throw createHttpError(400, "Vui lòng nhập lý do giải trình khi điều chỉnh đồng bộ công nợ");
  }

  const enrollment = await Enrollment.findById(enrollmentId);
  if (!enrollment) throw createHttpError(404, "Không tìm thấy đơn đăng ký");

  const agg = await TuitionPayment.aggregate([
    { $match: { enrollment_id: enrollment._id } },
    { $group: { _id: null, sum: { $sum: "$amount" } } },
  ]);
  const actualSum = agg.length ? agg[0].sum : 0;

  enrollment.paid_amount = actualSum;
  if (enrollment.status !== ENROLLMENT_STATUS.CANCELLED) {
    if (actualSum >= enrollment.total_fee) {
      enrollment.status =
        enrollment.result === EXAM_RESULTS.PASSED ? ENROLLMENT_STATUS.COMPLETED : ENROLLMENT_STATUS.CONFIRMED;
    } else {
      enrollment.status = ENROLLMENT_STATUS.PENDING;
    }
  }
  enrollment.reconcile_note = cleanReason;
  enrollment.reconciled_at = new Date();
  await enrollment.save();
  return enrollment;
}

async function updateExamResult({ enrollmentId, result }) {
  if (!Object.values(EXAM_RESULTS).includes(result)) {
    throw createHttpError(400, "Kết quả không hợp lệ");
  }
  const enrollment = await Enrollment.findById(enrollmentId);
  if (!enrollment) throw createHttpError(404, "Không tìm thấy đơn đăng ký");
  if (enrollment.status === ENROLLMENT_STATUS.CANCELLED) {
    throw createHttpError(400, "Không thể cập nhật kết quả thi cho đơn đã hủy");
  }
  enrollment.result = result;
  if (result === EXAM_RESULTS.PASSED && enrollment.paid_amount >= enrollment.total_fee) {
    enrollment.status = ENROLLMENT_STATUS.COMPLETED;
  } else if (enrollment.status === ENROLLMENT_STATUS.COMPLETED && result !== EXAM_RESULTS.PASSED) {
    enrollment.status =
      enrollment.paid_amount >= enrollment.total_fee ? ENROLLMENT_STATUS.CONFIRMED : ENROLLMENT_STATUS.PENDING;
  }
  await enrollment.save();
  return enrollment;
}

module.exports = {
  createEnrollments,
  cancelEnrollment,
  collectTuitionPayment,
  reconcileEnrollmentPaidAmount,
  updateExamResult,
};
