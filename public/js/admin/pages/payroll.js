const user = initAdmin("payroll", "Kế toán — Tính & Chi trả lương Giáo viên");

const METHOD_LABELS = { cash: "Tiền mặt", bank_transfer: "Chuyển khoản" };

function defaultMonthISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

const monthFilter = document.getElementById("f-month");
monthFilter.value = defaultMonthISO();

let instructors = [];
let payrollItems = [];
let payingPayrollId = null;

function updateLivePreview() {
  const base = Math.max(0, Number(document.getElementById("pm-base").value) || 0);
  const hours = Math.max(0, Number(document.getElementById("pm-hours").value) || 0);
  const rate = Math.max(0, Number(document.getElementById("pm-rate").value) || 0);
  const allow = Math.max(0, Number(document.getElementById("pm-allowance").value) || 0);
  const deduct = Math.max(0, Number(document.getElementById("pm-deduction").value) || 0);
  const net = Math.max(0, Math.round(base + hours * rate + allow - deduct));
  document.getElementById("pm-preview-total").textContent = formatMoney(net);
}

["pm-base", "pm-hours", "pm-rate", "pm-allowance", "pm-deduction"].forEach((id) => {
  document.getElementById(id).addEventListener("input", updateLivePreview);
});

async function loadPayrolls() {
  const month = monthFilter.value || defaultMonthISO();
  try {
    const data = await api("/accounting/payrolls?month=" + encodeURIComponent(month));
    instructors = data.instructors || [];
    payrollItems = data.items || [];
    const s = data.summary || {};

    document.getElementById("stats").innerHTML = `
      <div class="stat"><div class="label">Tổng quỹ lương kỳ ${escapeHtml(month)}</div><div class="value">${formatMoney(s.totalPayroll || 0)}</div></div>
      <div class="stat green"><div class="label">Đã thanh toán lương</div><div class="value">${formatMoney(s.paidTotal || 0)}</div></div>
      <div class="stat orange"><div class="label">Chờ xuất chi</div><div class="value">${formatMoney(s.pendingTotal || 0)}</div></div>
      <div class="stat"><div class="label">Tổng giờ dạy trong tháng</div><div class="value">${s.totalHours || 0} giờ</div></div>`;

    const sel = document.getElementById("pm-instructor");
    sel.innerHTML = instructors
      .map(
        (inst) =>
          `<option value="${inst._id}" data-live="${inst.live_hours || 0}">${escapeHtml(inst.full_name)} (${escapeHtml(inst.username)} · Điểm danh: ${inst.live_hours || 0}h)</option>`
      )
      .join("");

    const table = document.getElementById("payroll-table");
    if (!payrollItems.length) {
      table.innerHTML =
        '<tr><td colspan="9" class="empty">Chưa lập bảng lương cho tháng này. Nhấn <strong>↻ Đồng bộ giờ dạy từ Điểm danh</strong> để tạo tự động.</td></tr>';
      return;
    }

    table.innerHTML =
      "<tr><th>Giáo viên</th><th>Kỳ lương</th><th>Lương cơ bản</th><th>Giờ dạy × Đơn giá</th><th>Phụ cấp / Khấu trừ</th><th>Thực lĩnh</th><th>Trạng thái</th><th>Chứng từ chi</th><th>Thao tác</th></tr>" +
      payrollItems
        .map((x) => {
          const inst = x.instructor_id || {};
          const hourPay = (Number(x.teaching_hours) || 0) * (Number(x.hourly_rate) || 0);
          const isPaid = x.status === "paid";
          const statusHtml = isPaid
            ? '<span class="badge badge-success">Đã chi lương</span>'
            : '<span class="badge badge-warn">Chờ xuất chi</span>';
          const paidMeta = isPaid
            ? `${METHOD_LABELS[x.payment_method] || ""}<br><small>${formatDate(x.paid_date)} · ${escapeHtml(x.paid_by ? x.paid_by.full_name : "Kế toán")}</small>`
            : `<small style="color:var(--muted)">${escapeHtml(x.note || "Chờ duyệt chi")}</small>`;

          return `<tr>
            <td><strong>${escapeHtml(inst.full_name || "")}</strong><br><small><code>${escapeHtml(inst.username || "")}</code> · ${escapeHtml(inst.phone || "")}</small></td>
            <td><strong>${escapeHtml(x.month)}</strong></td>
            <td>${formatMoney(x.base_salary)}</td>
            <td>
              <strong>${formatMoney(hourPay)}</strong>
              <div style="font-size:12px;color:var(--muted)">${x.teaching_hours}h × ${formatMoney(x.hourly_rate)}/h</div>
            </td>
            <td>
              <span style="color:var(--success)">+${formatMoney(x.allowance || 0)}</span>
              ${x.deduction > 0 ? `<br><small style="color:var(--danger)">-${formatMoney(x.deduction)}</small>` : ""}
            </td>
            <td><strong style="font-size:15px;color:var(--primary)">${formatMoney(x.total_salary)}</strong></td>
            <td>${statusHtml}</td>
            <td>${paidMeta}</td>
            <td style="white-space:nowrap">
              ${
                !isPaid
                  ? `<button class="btn btn-sm btn-success" data-pay="${x._id}">Chi lương</button>
                     <button class="btn btn-sm btn-light" data-edit="${x._id}">Điều chỉnh</button>`
                  : '<span style="font-size:12px;color:var(--muted)">Đã tất toán</span>'
              }
            </td>
          </tr>`;
        })
        .join("");

    table.querySelectorAll("[data-edit]").forEach((b) =>
      b.addEventListener("click", () => openEditPayroll(b.dataset.edit))
    );
    table.querySelectorAll("[data-pay]").forEach((b) =>
      b.addEventListener("click", () => openPaySalaryModal(b.dataset.pay))
    );
  } catch (err) {
    handleAdminError(err);
  }
}

function openCreatePayroll() {
  document.getElementById("pm-title").textContent = "Lập / Điều chỉnh bảng lương Giáo viên";
  document.getElementById("pm-month").value = monthFilter.value || defaultMonthISO();
  const sel = document.getElementById("pm-instructor");
  const firstOpt = sel.options[0];
  const liveHrs = firstOpt ? Number(firstOpt.dataset.live || 0) : 0;
  document.getElementById("pm-base").value = 7000000;
  document.getElementById("pm-hours").value = liveHrs;
  document.getElementById("pm-rate").value = 150000;
  document.getElementById("pm-allowance").value = 500000;
  document.getElementById("pm-deduction").value = 0;
  document.getElementById("pm-note").value = "";
  document.getElementById("pm-error").textContent = "";
  updateLivePreview();
  openModal("payroll-modal");
}

function openEditPayroll(id) {
  const x = payrollItems.find((i) => i._id === id);
  if (!x) return;
  document.getElementById("pm-title").textContent = "Điều chỉnh bảng tính lương Giáo viên";
  document.getElementById("pm-instructor").value = x.instructor_id ? x.instructor_id._id : "";
  document.getElementById("pm-month").value = x.month || monthFilter.value;
  document.getElementById("pm-base").value = x.base_salary || 0;
  document.getElementById("pm-hours").value = x.teaching_hours || 0;
  document.getElementById("pm-rate").value = x.hourly_rate || 150000;
  document.getElementById("pm-allowance").value = x.allowance || 0;
  document.getElementById("pm-deduction").value = x.deduction || 0;
  document.getElementById("pm-note").value = x.note || "";
  document.getElementById("pm-error").textContent = "";
  updateLivePreview();
  openModal("payroll-modal");
}

function openPaySalaryModal(id) {
  const x = payrollItems.find((i) => i._id === id);
  if (!x) return;
  payingPayrollId = id;
  const instName = x.instructor_id ? x.instructor_id.full_name : "Giáo viên";
  document.getElementById("ps-info").innerHTML =
    `Giáo viên: <strong>${escapeHtml(instName)}</strong> · Kỳ lương: <strong>${escapeHtml(x.month)}</strong><br>` +
    `Lương cơ bản ${formatMoney(x.base_salary)} + Thù lao ${x.teaching_hours}h dạy (${formatMoney(x.teaching_hours * x.hourly_rate)}) + Phụ cấp ${formatMoney(x.allowance || 0)}<br>` +
    `Số tiền xuất chi thực lĩnh: <strong style="color:var(--accent-dark);font-size:16px">${formatMoney(x.total_salary)}</strong>`;
  document.getElementById("ps-method").value = "bank_transfer";
  document.getElementById("ps-note").value = `Thanh toán lương & thù lao giảng dạy kỳ ${x.month}`;
  document.getElementById("ps-error").textContent = "";
  openModal("pay-salary-modal");
}

document.getElementById("pm-instructor").addEventListener("change", (e) => {
  const opt = e.target.selectedOptions[0];
  if (opt && opt.dataset.live) {
    document.getElementById("pm-hours").value = Number(opt.dataset.live) || 0;
    updateLivePreview();
  }
});

monthFilter.addEventListener("change", loadPayrolls);
document.getElementById("add-btn").addEventListener("click", openCreatePayroll);
document.getElementById("pm-cancel").addEventListener("click", () => closeModal("payroll-modal"));
document.getElementById("ps-cancel").addEventListener("click", () => closeModal("pay-salary-modal"));

document.getElementById("sync-btn").addEventListener("click", async () => {
  const btn = document.getElementById("sync-btn");
  btn.disabled = true;
  btn.textContent = "Đang tổng hợp giờ dạy...";
  try {
    const res = await api("/accounting/payrolls/sync", {
      method: "POST",
      body: { month: monthFilter.value || defaultMonthISO() },
    });
    toast(res.message || "Đã đồng bộ bảng lương từ điểm danh", "success");
    await loadPayrolls();
  } catch (err) {
    handleAdminError(err);
  } finally {
    btn.disabled = false;
    btn.textContent = "↻ Đồng bộ giờ dạy từ Điểm danh";
  }
});

document.getElementById("pm-save").addEventListener("click", async () => {
  const err = document.getElementById("pm-error");
  err.textContent = "";
  const body = {
    instructor_id: document.getElementById("pm-instructor").value,
    month: document.getElementById("pm-month").value || monthFilter.value,
    base_salary: Number(document.getElementById("pm-base").value) || 0,
    teaching_hours: Number(document.getElementById("pm-hours").value) || 0,
    hourly_rate: Number(document.getElementById("pm-rate").value) || 0,
    allowance: Number(document.getElementById("pm-allowance").value) || 0,
    deduction: Number(document.getElementById("pm-deduction").value) || 0,
    note: document.getElementById("pm-note").value.trim(),
  };
  try {
    const res = await api("/accounting/payrolls", { method: "POST", body });
    closeModal("payroll-modal");
    toast(res.message || "Đã lưu bảng lương giáo viên", "success");
    if (body.month !== monthFilter.value) monthFilter.value = body.month;
    loadPayrolls();
  } catch (e) {
    err.textContent = e.message;
  }
});

document.getElementById("ps-confirm").addEventListener("click", async () => {
  const err = document.getElementById("ps-error");
  err.textContent = "";
  try {
    const res = await api("/accounting/payrolls/" + payingPayrollId + "/pay", {
      method: "PUT",
      body: {
        payment_method: document.getElementById("ps-method").value,
        note: document.getElementById("ps-note").value.trim(),
      },
    });
    closeModal("pay-salary-modal");
    toast(res.message || "Đã chi trả lương thành công", "success");
    loadPayrolls();
  } catch (e) {
    err.textContent = e.message;
  }
});

document.getElementById("export-btn").addEventListener("click", () => {
  if (typeof XLSX === "undefined") {
    toast("Không tải được thư viện XLSX", "error");
    return;
  }
  if (!payrollItems.length) {
    toast("Chưa có dữ liệu bảng lương để xuất", "error");
    return;
  }
  const rows = payrollItems.map((x) => ({
    "Giáo viên": x.instructor_id ? x.instructor_id.full_name : "",
    "Mã NV": x.instructor_id ? x.instructor_id.username : "",
    "Kỳ lương": x.month,
    "Lương cơ bản (đ)": x.base_salary,
    "Số giờ dạy": x.teaching_hours,
    "Đơn giá giờ (đ)": x.hourly_rate,
    "Thù lao giờ dạy (đ)": (x.teaching_hours || 0) * (x.hourly_rate || 0),
    "Phụ cấp (đ)": x.allowance || 0,
    "Khấu trừ (đ)": x.deduction || 0,
    "Thực lĩnh (đ)": x.total_salary,
    "Trạng thái": x.status === "paid" ? "Đã thanh toán" : "Chờ chi",
    "Ngày chi": x.paid_date ? formatDate(x.paid_date) : "",
    "Ghi chú": x.note || "",
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "BangLuongGiaoVien");
  XLSX.writeFile(wb, `bang-luong-giao-vien-${monthFilter.value}.xlsx`);
  toast("Đã xuất file Excel bảng lương giáo viên", "success");
});

if (user) {
  loadPayrolls();
}
