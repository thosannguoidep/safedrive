const AuditRecord = require("../models/AuditRecord");
const auditService = require("../services/auditService");
const { wrapController } = require("../utils/helpers");

const summary = async (req, res) => {
  res.json(await auditService.getAuditSummary());
};

const ledger = async (req, res) => {
  res.json(await auditService.queryAuditLedger(req.query));
};

const payments = async (req, res) => {
  res.json(await auditService.queryTuitionPayments(req.query));
};

const listRecords = async (req, res) => {
  const filter = {};
  if (req.query.enrollment_id) filter.enrollment_id = req.query.enrollment_id;
  const list = await AuditRecord.find(filter)
    .populate("auditor_id", "full_name")
    .sort({ createdAt: -1 })
    .limit(200);
  res.json(list);
};

const createRecord = async (req, res) => {
  const record = await auditService.recordAuditConclusion({
    enrollmentId: req.body.enrollment_id,
    auditorId: req.user.id,
    conclusion: req.body.conclusion,
    note: req.body.note,
  });
  res.status(201).json({ message: "Đã ghi nhận kết quả đối soát kế toán", record });
};

const exportData = async (req, res) => {
  const ledgerRows = await auditService.buildLedger();
  const statusLabel = { ok: "Đã khớp chứng từ", flagged: "Cần kiểm tra" };
  const rows = ledgerRows.map((x) => ({
    "Học viên": x.student ? x.student.full_name : "",
    "SĐT": x.student ? x.student.phone : "",
    "Khóa học": x.course ? x.course.name : "",
    "Giá gốc": x.original_fee || x.total_fee,
    "Mã ưu đãi": x.discount_code || "",
    "Giảm giá": x.discount_amount || 0,
    "Học phí phải đóng": x.total_fee,
    "Đã đóng (ghi trên đơn)": x.paid_amount,
    "Tổng phiếu thu": x.payments_sum,
    "Số phiếu thu": x.payment_count,
    "Còn nợ": x.debt,
    "Chênh lệch chứng từ": x.issues.map((i) => auditService.ISSUE_LABEL[i]).join("; "),
    "Trạng thái đối soát": x.last_audit ? statusLabel[x.last_audit.conclusion] : "Chưa đối soát",
    "Ghi chú kế toán": x.last_audit ? x.last_audit.note : "",
  }));
  res.json(rows);
};

module.exports = wrapController({ summary, ledger, payments, listRecords, createRecord, exportData });
