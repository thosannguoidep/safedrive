const Enrollment = require("../models/Enrollment");
const TuitionPayment = require("../models/TuitionPayment");
const AuditRecord = require("../models/AuditRecord");
const { createHttpError } = require("../middleware/errorHandler");
const { ENROLLMENT_STATUS, PAYMENT_METHODS, AUDIT_CONCLUSIONS } = require("../constants");

const ISSUE_LABEL = Object.freeze({
  mismatch: "Tổng phiếu thu ≠ số đã đóng ghi trên đơn",
  overpaid: "Đã đóng vượt học phí",
  status_conflict: "Trạng thái 'Đã xác nhận' nhưng còn nợ",
  no_payment: "Ghi nhận đã đóng nhưng không có phiếu thu",
  cancelled_with_payment: "Đơn đã hủy nhưng vẫn có tiền thu",
});

async function paymentTotals() {
  const rows = await TuitionPayment.aggregate([
    { $group: { _id: "$enrollment_id", sum: { $sum: "$amount" }, count: { $sum: 1 } } },
  ]);
  const map = new Map();
  rows.forEach((r) => map.set(String(r._id), { sum: r.sum, count: r.count }));
  return map;
}

function detectIssues(e, pay) {
  const issues = [];
  const sum = pay ? pay.sum : 0;
  if (sum !== e.paid_amount) issues.push("mismatch");
  if (e.paid_amount > e.total_fee) issues.push("overpaid");
  if (
    (e.status === ENROLLMENT_STATUS.CONFIRMED || e.status === ENROLLMENT_STATUS.COMPLETED) &&
    e.paid_amount < e.total_fee
  ) {
    issues.push("status_conflict");
  }
  if (e.paid_amount > 0 && !pay) issues.push("no_payment");
  if (e.status === ENROLLMENT_STATUS.CANCELLED && (e.paid_amount > 0 || sum > 0)) {
    issues.push("cancelled_with_payment");
  }
  return issues;
}

async function buildLedger() {
  const [enrollments, totals, records] = await Promise.all([
    Enrollment.find()
      .populate("student_id", "full_name phone")
      .populate("course_id", "name license_type")
      .sort({ createdAt: -1 }),
    paymentTotals(),
    AuditRecord.find().populate("auditor_id", "full_name").sort({ createdAt: -1 }),
  ]);

  const latest = new Map();
  records.forEach((r) => {
    const k = String(r.enrollment_id);
    if (!latest.has(k)) latest.set(k, r);
  });

  return enrollments.map((e) => {
    const pay = totals.get(String(e._id));
    const issues = detectIssues(e, pay);
    const last = latest.get(String(e._id));
    const isCancelled = e.status === ENROLLMENT_STATUS.CANCELLED;
    const origFee = e.original_fee && e.original_fee >= e.total_fee ? e.original_fee : e.total_fee;
    const discountAmt = e.discount_amount || Math.max(0, origFee - e.total_fee);
    return {
      _id: e._id,
      student: e.student_id ? { full_name: e.student_id.full_name, phone: e.student_id.phone } : null,
      course: e.course_id ? { name: e.course_id.name, license_type: e.course_id.license_type } : null,
      original_fee: origFee,
      discount_code: e.discount_code || "",
      discount_amount: isCancelled ? 0 : discountAmt,
      total_fee: e.total_fee,
      effective_fee: isCancelled ? 0 : e.total_fee,
      paid_amount: e.paid_amount,
      payments_sum: pay ? pay.sum : 0,
      payment_count: pay ? pay.count : 0,
      debt: isCancelled ? 0 : Math.max(0, e.total_fee - e.paid_amount),
      status: e.status,
      enrolled_date: e.enrolled_date,
      reconcile_note: e.reconcile_note || "",
      reconciled_at: e.reconciled_at || null,
      issues,
      last_audit: last
        ? {
            conclusion: last.conclusion,
            note: last.note,
            auditor: last.auditor_id ? last.auditor_id.full_name : "",
            at: last.createdAt,
          }
        : null,
    };
  });
}

async function getAuditSummary() {
  const [ledger, byMethod] = await Promise.all([
    buildLedger(),
    TuitionPayment.aggregate([
      { $group: { _id: "$payment_method", total: { $sum: "$amount" }, count: { $sum: 1 } } },
    ]),
  ]);
  const totalFee = ledger.reduce((s, x) => s + x.effective_fee, 0);
  const totalDiscount = ledger.reduce((s, x) => s + (x.discount_amount || 0), 0);
  const recorded = ledger.reduce((s, x) => s + x.paid_amount, 0);
  const receipts = ledger.reduce((s, x) => s + x.payments_sum, 0);
  const flagged = ledger.filter((x) => x.issues.length > 0);
  const audited = ledger.filter((x) => x.last_audit).length;

  const issueCount = {};
  flagged.forEach((x) => x.issues.forEach((i) => (issueCount[i] = (issueCount[i] || 0) + 1)));

  return {
    totalEnrollments: ledger.length,
    totalFee,
    totalDiscount,
    recordedPaid: recorded,
    receiptsTotal: receipts,
    difference: recorded - receipts,
    totalDebt: ledger.reduce((s, x) => s + x.debt, 0),
    flaggedCount: flagged.length,
    auditedCount: audited,
    notAuditedCount: ledger.length - audited,
    issueCount,
    issueLabels: ISSUE_LABEL,
    byMethod: byMethod.map((m) => ({ method: m._id, total: m.total, count: m.count })),
  };
}

async function queryAuditLedger({ issueOnly, notAudited, keyword }) {
  let list = await buildLedger();
  if (issueOnly === "true") list = list.filter((x) => x.issues.length > 0);
  if (notAudited === "true") list = list.filter((x) => !x.last_audit);
  if (keyword) {
    const k = String(keyword).toLowerCase();
    list = list.filter(
      (x) =>
        x.student &&
        ((x.student.full_name || "").toLowerCase().includes(k) || (x.student.phone || "").includes(k))
    );
  }
  return { issueLabels: ISSUE_LABEL, items: list };
}

async function queryTuitionPayments({ from, to, method }) {
  const filter = {};
  if (method && Object.values(PAYMENT_METHODS).includes(method)) filter.payment_method = method;
  if (from || to) {
    filter.paid_date = {};
    if (from) filter.paid_date.$gte = new Date(from + "T00:00:00.000Z");
    if (to) filter.paid_date.$lte = new Date(to + "T23:59:59.999Z");
  }
  const list = await TuitionPayment.find(filter)
    .populate("collected_by", "full_name username")
    .populate({
      path: "enrollment_id",
      populate: [
        { path: "student_id", select: "full_name phone" },
        { path: "course_id", select: "name license_type" },
      ],
    })
    .sort({ paid_date: -1 });

  const items = list.map((p) => {
    const e = p.enrollment_id;
    return {
      _id: p._id,
      paid_date: p.paid_date,
      amount: p.amount,
      payment_method: p.payment_method,
      collector: p.collected_by ? p.collected_by.full_name : "Hệ thống",
      note: p.note,
      enrollment_id: e ? e._id : null,
      student: e && e.student_id ? e.student_id.full_name : "",
      phone: e && e.student_id ? e.student_id.phone : "",
      course: e && e.course_id ? e.course_id.name : "",
    };
  });
  return { total: items.reduce((s, x) => s + x.amount, 0), items };
}

async function recordAuditConclusion({ enrollmentId, auditorId, conclusion, note }) {
  if (!Object.values(AUDIT_CONCLUSIONS).includes(conclusion)) {
    throw createHttpError(400, "Trạng thái đối soát kế toán không hợp lệ");
  }
  if (conclusion === AUDIT_CONCLUSIONS.FLAGGED && !(note && String(note).trim())) {
    throw createHttpError(400, "Vui lòng nhập ghi chú khi đánh dấu bất thường");
  }
  const enrollment = await Enrollment.findById(enrollmentId);
  if (!enrollment) throw createHttpError(404, "Không tìm thấy đơn đăng ký");

  const pay = (
    await TuitionPayment.aggregate([
      { $match: { enrollment_id: enrollment._id } },
      { $group: { _id: null, sum: { $sum: "$amount" } } },
    ])
  )[0];

  return AuditRecord.create({
    enrollment_id: enrollment._id,
    auditor_id: auditorId,
    conclusion,
    note: note ? String(note).trim() : "",
    snapshot: {
      total_fee: enrollment.total_fee,
      paid_amount: enrollment.paid_amount,
      payments_sum: pay ? pay.sum : 0,
    },
  });
}

module.exports = {
  ISSUE_LABEL,
  buildLedger,
  getAuditSummary,
  queryAuditLedger,
  queryTuitionPayments,
  recordAuditConclusion,
};
