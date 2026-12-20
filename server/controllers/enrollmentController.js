const Enrollment = require("../models/Enrollment");
const TuitionPayment = require("../models/TuitionPayment");
const enrollmentService = require("../services/enrollmentService");
const { listPublicPromos, evaluatePromoCode } = require("../services/promoService");
const { ROLES, ENROLLMENT_STATUS } = require("../constants");
const { wrapController } = require("../utils/helpers");

const checkPromo = async (req, res) => {
  const { code, subtotal } = req.body;
  const result = evaluatePromoCode(code, subtotal);
  res.json(result);
};

const promos = async (req, res) => {
  res.json(listPublicPromos());
};

const create = async (req, res) => {
  const created = await enrollmentService.createEnrollments({
    studentId: req.user.id,
    items: req.body.items,
    paymentMethod: req.body.payment_method,
    promoCode: req.body.promo_code,
    privacyAccepted: req.body.privacy_accepted,
  });
  res.status(201).json({ message: "Đăng ký khóa học thành công", enrollments: created });
};

const myEnrollments = async (req, res) => {
  const list = await Enrollment.find({ student_id: req.user.id })
    .populate("course_id")
    .sort({ createdAt: -1 });
  res.json(list);
};

const list = async (req, res) => {
  let rows = await Enrollment.find()
    .populate("student_id", "full_name phone")
    .populate("course_id", "name license_type")
    .sort({ createdAt: -1 });
  if (req.query.debtOnly === "true") {
    rows = rows.filter((e) => e.status !== ENROLLMENT_STATUS.CANCELLED && e.total_fee - e.paid_amount > 0);
  }
  res.json(rows);
};

const cancel = async (req, res) => {
  const enrollment = await enrollmentService.cancelEnrollment({
    enrollmentId: req.params.id,
    actor: req.user,
  });
  res.json({ message: "Đã hủy đơn đăng ký và hoàn lại chỗ khóa học", enrollment });
};

const addPayment = async (req, res) => {
  const enrollment = await enrollmentService.collectTuitionPayment({
    enrollmentId: req.params.id,
    amount: req.body.amount,
    paymentMethod: req.body.payment_method,
    note: req.body.note,
    collectedBy: req.user.id,
  });
  res.json({ message: "Thu học phí thành công", enrollment });
};

const listPayments = async (req, res) => {
  const enrollment = await Enrollment.findById(req.params.id);
  if (!enrollment) return res.status(404).json({ message: "Không tìm thấy đơn đăng ký" });

  const isOwnerStudent = req.user.role === ROLES.STUDENT && String(enrollment.student_id) === String(req.user.id);
  const canViewAll = req.user.role === ROLES.ADMIN || req.user.role === ROLES.ACCOUNTANT;
  if (!isOwnerStudent && !canViewAll) {
    return res.status(403).json({ message: "Không đủ quyền xem biên lai học phí của đơn này" });
  }

  const payments = await TuitionPayment.find({ enrollment_id: req.params.id })
    .populate("collected_by", "full_name username")
    .sort({ paid_date: -1 });
  res.json(payments);
};

const setResult = async (req, res) => {
  const enrollment = await enrollmentService.updateExamResult({
    enrollmentId: req.params.id,
    result: req.body.result,
  });
  res.json(enrollment);
};

const reconcile = async (req, res) => {
  const enrollment = await enrollmentService.reconcileEnrollmentPaidAmount({
    enrollmentId: req.params.id,
    reason: req.body.reason,
  });
  res.json({ message: "Đã đồng bộ công nợ theo tổng phiếu thu thực tế", enrollment });
};

module.exports = wrapController({
  promos,
  checkPromo,
  create,
  myEnrollments,
  list,
  cancel,
  addPayment,
  listPayments,
  setResult,
  reconcile,
});
