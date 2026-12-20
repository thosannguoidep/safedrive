const user = initAdmin("audit", "Kế toán — Thu học phí & Đối soát công nợ");
let issueLabels = {};
let items = [];
let auditingId = null;
let reconcilingId = null;
let payingId = null;

const methodLabel = { cash: "Tiền mặt", bank_transfer: "Chuyển khoản" };

function auditBadge(a) {
  if (!a) return '<span class="badge badge-warn">Chưa chốt</span>';
  return a.conclusion === "ok"
    ? '<span class="badge badge-success">Đã khớp sổ</span>'
    : '<span class="badge badge-danger">Cần rà soát</span>';
}

async function loadSummary() {
  try {
    const s = await api("/audit/summary");
    issueLabels = s.issueLabels;
    document.getElementById("stats").innerHTML = `
      <div class="stat"><div class="label">Tổng hồ sơ học phí</div><div class="value">${s.totalEnrollments}</div></div>
      <div class="stat green"><div class="label">Thực thu theo phiếu</div><div class="value">${formatMoney(s.receiptsTotal)}</div></div>
      <div class="stat orange"><div class="label">Công nợ phải thu</div><div class="value">${formatMoney(s.totalDebt)}</div></div>
      <div class="stat red"><div class="label">Đơn lệch chứng từ</div><div class="value">${s.flaggedCount}</div></div>`;

    const diffStyle = s.difference !== 0 ? ' style="color:var(--danger)"' : "";
    document.getElementById("reconcile-box").innerHTML = `
      <div class="legend-row"><span>Tổng học phí phải thu (sau ưu đãi)</span><strong>${formatMoney(s.totalFee)}</strong></div>
      <div class="legend-row"><span>Tổng ưu đãi học phí đã áp dụng</span><strong style="color:var(--success)">${formatMoney(s.totalDiscount || 0)}</strong></div>
      <div class="legend-row"><span>Tổng "đã đóng" ghi trên hồ sơ</span><strong>${formatMoney(s.recordedPaid)}</strong></div>
      <div class="legend-row"><span>Tổng phiếu thu thực tế tại quỹ</span><strong>${formatMoney(s.receiptsTotal)}</strong></div>
      <div class="legend-row"><span>Chênh lệch (hồ sơ − phiếu thu)</span><strong${diffStyle}>${formatMoney(s.difference)}</strong></div>
      ${s.byMethod
        .map((m) => `<div class="legend-row"><span>Thu qua ${methodLabel[m.method] || m.method} (${m.count} phiếu)</span><strong>${formatMoney(m.total)}</strong></div>`)
        .join("")}`;

    const keys = Object.keys(s.issueCount);
    document.getElementById("issue-box").innerHTML = keys.length
      ? keys
          .map((k) => `<div class="legend-row"><span>${escapeHtml(s.issueLabels[k] || k)}</span><strong>${s.issueCount[k]}</strong></div>`)
          .join("")
      : '<div class="empty">Toàn bộ phiếu thu đang khớp 100% với sổ công nợ.</div>';
  } catch (err) {
    handleAdminError(err);
  }
}

async function loadLedger() {
  const params = new URLSearchParams();
  if (document.getElementById("issue-only").checked) params.set("issueOnly", "true");
  if (document.getElementById("not-audited").checked) params.set("notAudited", "true");
  const kw = document.getElementById("search").value.trim();
  if (kw) params.set("keyword", kw);
  try {
    const data = await api("/audit/ledger?" + params.toString());
    issueLabels = data.issueLabels;
    items = data.items;
    const table = document.getElementById("ledger-table");
    if (!items.length) {
      table.innerHTML = '<tr><td colspan="9" class="empty">Không có hồ sơ học phí phù hợp.</td></tr>';
      return;
    }
    table.innerHTML =
      "<tr><th>Học viên</th><th>Khóa học</th><th>Học phí</th><th>Đã đóng (hồ sơ)</th><th>Tổng phiếu thu</th><th>Còn phải thu</th><th>Tình trạng chứng từ</th><th>Đối soát KT</th><th>Nghiệp vụ Kế toán</th></tr>" +
      items
        .map((x) => {
          const issuesHtml = x.issues.length
            ? x.issues.map((i) => `<div style="margin-bottom:3px"><span class="badge badge-danger">${escapeHtml(issueLabels[i] || i)}</span></div>`).join("")
            : '<span class="badge badge-success">Khớp chứng từ</span>';
          const reconcileHtml = x.reconcile_note
            ? `<div style="margin-top:4px;font-size:12px;color:var(--muted)">Ghi chú điều chỉnh: <em>${escapeHtml(x.reconcile_note)}</em></div>`
            : "";
          const mismatch = x.paid_amount !== x.payments_sum;
          const canReconcile = mismatch || x.issues.includes("status_conflict");
          const canCollect = x.status !== "cancelled" && x.debt > 0;
          const discountMeta =
            x.discount_amount > 0
              ? `<div style="font-size:11.5px;color:var(--success);font-weight:600;margin-top:2px">Gốc ${formatMoney(x.original_fee)} · Mã ${escapeHtml(x.discount_code || "KM")} (-${formatMoney(x.discount_amount)})</div>`
              : "";
          return `<tr${x.issues.length ? ' style="background:#fff7f5"' : ""}>
            <td><strong>${escapeHtml(x.student ? x.student.full_name : "")}</strong><br><small>${escapeHtml(x.student ? x.student.phone : "")}</small></td>
            <td>${escapeHtml(x.course ? x.course.name : "")}</td>
            <td><strong>${formatMoney(x.total_fee)}</strong>${discountMeta}</td>
            <td>${formatMoney(x.paid_amount)}</td>
            <td${mismatch ? ' style="color:var(--danger);font-weight:700"' : ""}>${formatMoney(x.payments_sum)}<br><small>${x.payment_count} phiếu</small></td>
            <td>${x.debt > 0 ? '<strong style="color:var(--accent-dark)">' + formatMoney(x.debt) + "</strong>" : '<span style="color:var(--success);font-weight:600">Đã thu đủ</span>'}</td>
            <td>${issuesHtml}${reconcileHtml}</td>
            <td>${auditBadge(x.last_audit)}${x.last_audit ? `<br><small>${escapeHtml(x.last_audit.auditor)} · ${formatDate(x.last_audit.at)}</small>` : ""}</td>
            <td style="white-space:nowrap">
              ${canCollect ? `<button class="btn btn-sm btn-success" data-collect="${x._id}">+ Thu tiền</button>` : ""}
              ${canReconcile ? `<button class="btn btn-sm btn-orange" data-reconcile="${x._id}">Đồng bộ</button>` : ""}
              <button class="btn btn-sm btn-primary" data-audit="${x._id}">Chốt sổ</button>
              <button class="btn btn-sm btn-light" data-hist="${x._id}">Lịch sử</button>
            </td></tr>`;
        })
        .join("");

    table.querySelectorAll("[data-collect]").forEach((b) => b.addEventListener("click", () => openCollectPayment(b.dataset.collect)));
    table.querySelectorAll("[data-audit]").forEach((b) => b.addEventListener("click", () => openAudit(b.dataset.audit)));
    table.querySelectorAll("[data-reconcile]").forEach((b) => b.addEventListener("click", () => openReconcile(b.dataset.reconcile)));
    table.querySelectorAll("[data-hist]").forEach((b) => b.addEventListener("click", () => openHistory(b.dataset.hist)));
  } catch (err) {
    handleAdminError(err);
  }
}

function openCollectPayment(id) {
  const x = items.find((i) => i._id === id);
  if (!x) return;
  payingId = id;
  document.getElementById("cp-info").innerHTML =
    `Học viên: <strong>${escapeHtml(x.student ? x.student.full_name : "")}</strong> (${escapeHtml(x.student ? x.student.phone : "")})<br>` +
    `Khóa học: <strong>${escapeHtml(x.course ? x.course.name : "")}</strong> · Còn phải thu: <strong style="color:var(--danger)">${formatMoney(x.debt)}</strong>`;
  document.getElementById("cp-amount").value = x.debt;
  document.getElementById("cp-note").value = "";
  document.getElementById("cp-error").textContent = "";
  openModal("collect-pay-modal");
}

function openAudit(id) {
  const x = items.find((i) => i._id === id);
  if (!x) return;
  auditingId = id;
  document.getElementById("audit-info").innerHTML =
    `<strong>${escapeHtml(x.student ? x.student.full_name : "")}</strong> — ${escapeHtml(x.course ? x.course.name : "")}<br>` +
    `Học phí ${formatMoney(x.total_fee)} · Hồ sơ ghi đã đóng ${formatMoney(x.paid_amount)} · Tổng phiếu thu ${formatMoney(x.payments_sum)}`;
  document.getElementById("a-conclusion").value = x.issues.length ? "flagged" : "ok";
  document.getElementById("a-note").value = x.issues.length
    ? x.issues.map((i) => issueLabels[i]).join("; ")
    : x.reconcile_note
    ? "Đã đối chiếu khớp sau khi đồng bộ sổ phiếu thu."
    : "Đã kiểm tra khớp chứng từ phiếu thu.";
  document.getElementById("audit-error").textContent = "";
  openModal("audit-modal");
}

function openReconcile(id) {
  const x = items.find((i) => i._id === id);
  if (!x) return;
  reconcilingId = id;
  document.getElementById("rec-info").innerHTML =
    `Hồ sơ của <strong>${escapeHtml(x.student ? x.student.full_name : "")}</strong> (${escapeHtml(x.course ? x.course.name : "")}) đang ghi đã đóng <strong>${formatMoney(x.paid_amount)}</strong> nhưng tổng phiếu thu thực tế tại quỹ là <strong style="color:var(--primary)">${formatMoney(x.payments_sum)}</strong>.<br>` +
    `Hệ thống sẽ đồng bộ số đã đóng trên hồ sơ về đúng <strong>${formatMoney(x.payments_sum)}</strong>.`;
  document.getElementById("rec-reason").value = x.reconcile_note || "";
  document.getElementById("rec-error").textContent = "";
  openModal("reconcile-modal");
}

async function openHistory(id) {
  try {
    const list = await api("/audit/records?enrollment_id=" + id);
    const table = document.getElementById("hist-table");
    table.innerHTML = list.length
      ? "<tr><th>Thời gian</th><th>Người đối soát</th><th>Trạng thái</th><th>Ghi chú kế toán</th></tr>" +
        list
          .map(
            (r) => `<tr>
              <td>${formatDate(r.createdAt)}</td>
              <td>${escapeHtml(r.auditor_id ? r.auditor_id.full_name : "")}</td>
              <td>${r.conclusion === "ok" ? '<span class="badge badge-success">Đã khớp sổ</span>' : '<span class="badge badge-danger">Cần rà soát</span>'}</td>
              <td>${escapeHtml(r.note)}</td></tr>`
          )
          .join("")
      : '<tr><td colspan="4" class="empty">Hồ sơ này chưa có lịch sử chốt đối soát.</td></tr>';
    openModal("hist-modal");
  } catch (err) {
    handleAdminError(err);
  }
}

document.getElementById("cp-cancel").addEventListener("click", () => closeModal("collect-pay-modal"));
document.getElementById("audit-cancel").addEventListener("click", () => closeModal("audit-modal"));
document.getElementById("hist-close").addEventListener("click", () => closeModal("hist-modal"));
document.getElementById("rec-cancel").addEventListener("click", () => closeModal("reconcile-modal"));

document.getElementById("cp-save").addEventListener("click", async () => {
  const err = document.getElementById("cp-error");
  err.textContent = "";
  const amount = Number(document.getElementById("cp-amount").value);
  if (!amount || amount <= 0) {
    err.textContent = "Vui lòng nhập số tiền thu hợp lệ";
    return;
  }
  try {
    await api("/enrollments/" + payingId + "/payments", {
      method: "POST",
      body: {
        amount,
        payment_method: document.getElementById("cp-method").value,
        note: document.getElementById("cp-note").value.trim(),
      },
    });
    closeModal("collect-pay-modal");
    toast("Đã lập phiếu thu học phí thành công", "success");
    loadSummary();
    loadLedger();
  } catch (e) {
    err.textContent = e.message;
  }
});

document.getElementById("rec-save").addEventListener("click", async () => {
  const err = document.getElementById("rec-error");
  err.textContent = "";
  const reason = document.getElementById("rec-reason").value.trim();
  if (!reason) {
    err.textContent = "Vui lòng nhập lý do điều chỉnh sổ kế toán";
    return;
  }
  try {
    await api("/enrollments/" + reconcilingId + "/reconcile", { method: "PUT", body: { reason } });
    closeModal("reconcile-modal");
    toast("Đã đồng bộ công nợ khớp tổng phiếu thu thực tế", "success");
    loadSummary();
    loadLedger();
  } catch (e) {
    err.textContent = e.message;
  }
});

document.getElementById("audit-save").addEventListener("click", async () => {
  const err = document.getElementById("audit-error");
  const conclusion = document.getElementById("a-conclusion").value;
  const note = document.getElementById("a-note").value.trim();
  if (conclusion === "flagged" && !note) {
    err.textContent = "Vui lòng nhập ghi chú khi đánh dấu chênh lệch chứng từ";
    return;
  }
  try {
    await api("/audit/records", { method: "POST", body: { enrollment_id: auditingId, conclusion, note } });
    closeModal("audit-modal");
    toast("Đã lưu xác nhận đối soát kế toán", "success");
    loadSummary();
    loadLedger();
  } catch (e) {
    err.textContent = e.message;
  }
});

["issue-only", "not-audited"].forEach((id) => document.getElementById(id).addEventListener("change", loadLedger));
document.getElementById("search").addEventListener("input", loadLedger);

document.getElementById("export-btn").addEventListener("click", async () => {
  if (typeof XLSX === "undefined") {
    toast("Không tải được thư viện XLSX (cần kết nối Internet)", "error");
    return;
  }
  try {
    const rows = await api("/audit/export");
    if (!rows.length) {
      toast("Chưa có dữ liệu để xuất", "error");
      return;
    }
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "KeToanCongNo");
    XLSX.writeFile(wb, "so-cong-no-hoc-phi-safedrive.xlsx");
    toast("Đã xuất file Excel", "success");
  } catch (err) {
    handleAdminError(err);
  }
});

if (user) {
  loadSummary();
  loadLedger();
}
