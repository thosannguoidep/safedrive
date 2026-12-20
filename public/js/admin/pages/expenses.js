const user = initAdmin("expenses", "Kế toán — Bảo dưỡng & Vật tư xe tập");

const CAT_BADGES = {
  fuel: '<span class="badge badge-warn">Nhiên liệu</span>',
  maintenance: '<span class="badge badge-info">Bảo dưỡng</span>',
  parts: '<span class="badge badge-danger">Phụ tùng thay thế</span>',
  inspection: '<span class="badge badge-success">Đăng kiểm & BH</span>',
  supplies: '<span class="badge">Vật tư sân tập</span>',
};
const CAT_NAMES = {
  fuel: "Nhiên liệu xăng / dầu",
  maintenance: "Bảo dưỡng định kỳ",
  parts: "Vật tư & phụ tùng",
  inspection: "Đăng kiểm & bảo hiểm",
  supplies: "Vật tư sân tập",
};
const METHOD_LABELS = { cash: "Tiền mặt", bank_transfer: "Chuyển khoản" };

let vehicles = [];
let expenseItems = [];
let editingId = null;

async function loadVehicles() {
  try {
    vehicles = await api("/vehicles");
    const filterSel = document.getElementById("f-vehicle");
    const modalSel = document.getElementById("em-vehicle");
    const opts = vehicles
      .map(
        (v) =>
          `<option value="${v._id}">${escapeHtml(v.plate_number)} (${escapeHtml(v.type)} · Hạng ${escapeHtml(v.license_type || "B")})</option>`
      )
      .join("");
    filterSel.innerHTML = '<option value="">Tất cả xe tập lái</option>' + opts;
    modalSel.innerHTML = '<option value="">-- Vật tư dùng chung sân tập --</option>' + opts;
  } catch (err) {
    handleAdminError(err);
  }
}

async function loadExpenses() {
  const params = new URLSearchParams();
  const kw = document.getElementById("f-keyword").value.trim();
  const cat = document.getElementById("f-category").value;
  const veh = document.getElementById("f-vehicle").value;
  if (kw) params.set("keyword", kw);
  if (cat) params.set("category", cat);
  if (veh) params.set("vehicle_id", veh);

  try {
    const data = await api("/accounting/expenses?" + params.toString());
    expenseItems = data.items || [];
    const s = data.summary || {};

    document.getElementById("stats").innerHTML = `
      <div class="stat red"><div class="label">Tổng chi vật tư &amp; xe</div><div class="value">${formatMoney(s.totalAmount || 0)}</div></div>
      <div class="stat orange"><div class="label">Nhiên liệu xăng / dầu</div><div class="value">${formatMoney(s.fuelTotal || 0)}</div></div>
      <div class="stat"><div class="label">Bảo dưỡng &amp; Phụ tùng</div><div class="value">${formatMoney(s.maintenanceAndPartsTotal || 0)}</div></div>
      <div class="stat green"><div class="label">Đăng kiểm &amp; Học cụ sân</div><div class="value">${formatMoney(s.otherTotal || 0)}</div></div>`;

    const table = document.getElementById("expense-table");
    if (!expenseItems.length) {
      table.innerHTML = '<tr><td colspan="8" class="empty">Chưa có phiếu chi bảo dưỡng / vật tư nào khớp bộ lọc.</td></tr>';
      return;
    }

    table.innerHTML =
      "<tr><th>Ngày chi</th><th>Hạng mục</th><th>Nội dung &amp; Định lượng</th><th>Xe tập lái</th><th>Đơn vị cung cấp / Số HĐ</th><th>Thành tiền</th><th>Người lập</th><th>Thao tác</th></tr>" +
      expenseItems
        .map((x) => {
          const vehHtml = x.vehicle_id
            ? `<strong>${escapeHtml(x.vehicle_id.plate_number)}</strong><br><small>${escapeHtml(x.vehicle_id.type || "")}</small>`
            : '<span style="color:var(--muted)">Sân tập chung</span>';
          const vendorHtml =
            (x.vendor ? `<strong>${escapeHtml(x.vendor)}</strong>` : "-") +
            (x.invoice_no ? `<br><small>HĐ: <code>${escapeHtml(x.invoice_no)}</code></small>` : "");
          return `<tr>
            <td>${formatDate(x.expense_date)}</td>
            <td>${CAT_BADGES[x.category] || escapeHtml(x.category)}</td>
            <td>
              <strong>${escapeHtml(x.title)}</strong>
              <div style="font-size:12px;color:var(--muted)">SL: ${x.quantity} ${escapeHtml(x.unit || "")} · ${METHOD_LABELS[x.payment_method] || ""}</div>
              ${x.note ? `<div style="font-size:12px;color:var(--muted)"><em>${escapeHtml(x.note)}</em></div>` : ""}
            </td>
            <td>${vehHtml}</td>
            <td>${vendorHtml}</td>
            <td><strong style="color:var(--danger)">${formatMoney(x.amount)}</strong></td>
            <td>${escapeHtml(x.created_by ? x.created_by.full_name : "Kế toán")}</td>
            <td style="white-space:nowrap">
              <button class="btn btn-sm btn-light" data-edit="${x._id}">Sửa</button>
              <button class="btn btn-sm btn-danger" data-del="${x._id}">Xóa</button>
            </td>
          </tr>`;
        })
        .join("");

    table.querySelectorAll("[data-edit]").forEach((b) =>
      b.addEventListener("click", () => openEditModal(b.dataset.edit))
    );
    table.querySelectorAll("[data-del]").forEach((b) =>
      b.addEventListener("click", async () => {
        if (!confirm("Xóa phiếu chi bảo dưỡng / vật tư này khỏi sổ kế toán?")) return;
        try {
          await api("/accounting/expenses/" + b.dataset.del, { method: "DELETE" });
          toast("Đã xóa phiếu chi vật tư", "success");
          loadExpenses();
        } catch (err) {
          handleAdminError(err);
        }
      })
    );
  } catch (err) {
    handleAdminError(err);
  }
}

function openCreateModal() {
  editingId = null;
  document.getElementById("em-title").textContent = "Lập phiếu chi bảo dưỡng & vật tư";
  document.getElementById("em-category").value = "maintenance";
  document.getElementById("em-vehicle").value = "";
  document.getElementById("em-name").value = "";
  document.getElementById("em-qty").value = "1";
  document.getElementById("em-unit").value = "gói";
  document.getElementById("em-amount").value = "";
  document.getElementById("em-date").value = todayLocalISO();
  document.getElementById("em-vendor").value = "";
  document.getElementById("em-invoice").value = "";
  document.getElementById("em-method").value = "bank_transfer";
  document.getElementById("em-vehicle-action").value = "";
  document.getElementById("em-note").value = "";
  document.getElementById("em-error").textContent = "";
  openModal("expense-modal");
}

function openEditModal(id) {
  const x = expenseItems.find((i) => i._id === id);
  if (!x) return;
  editingId = id;
  document.getElementById("em-title").textContent = "Cập nhật phiếu chi bảo dưỡng & vật tư";
  document.getElementById("em-category").value = x.category || "maintenance";
  document.getElementById("em-vehicle").value = x.vehicle_id ? x.vehicle_id._id : "";
  document.getElementById("em-name").value = x.title || "";
  document.getElementById("em-qty").value = x.quantity || 1;
  document.getElementById("em-unit").value = x.unit || "gói";
  document.getElementById("em-amount").value = x.amount || 0;
  document.getElementById("em-date").value = x.expense_date ? String(x.expense_date).slice(0, 10) : todayLocalISO();
  document.getElementById("em-vendor").value = x.vendor || "";
  document.getElementById("em-invoice").value = x.invoice_no || "";
  document.getElementById("em-method").value = x.payment_method || "bank_transfer";
  document.getElementById("em-vehicle-action").value = "";
  document.getElementById("em-note").value = x.note || "";
  document.getElementById("em-error").textContent = "";
  openModal("expense-modal");
}

document.getElementById("add-btn").addEventListener("click", openCreateModal);
document.getElementById("em-cancel").addEventListener("click", () => closeModal("expense-modal"));

document.getElementById("em-save").addEventListener("click", async () => {
  const err = document.getElementById("em-error");
  err.textContent = "";
  const body = {
    category: document.getElementById("em-category").value,
    vehicle_id: document.getElementById("em-vehicle").value || null,
    title: document.getElementById("em-name").value.trim(),
    quantity: Number(document.getElementById("em-qty").value) || 1,
    unit: document.getElementById("em-unit").value.trim() || "gói",
    amount: Number(document.getElementById("em-amount").value),
    expense_date: document.getElementById("em-date").value || todayLocalISO(),
    vendor: document.getElementById("em-vendor").value.trim(),
    invoice_no: document.getElementById("em-invoice").value.trim(),
    payment_method: document.getElementById("em-method").value,
    vehicle_status_action: document.getElementById("em-vehicle-action").value,
    note: document.getElementById("em-note").value.trim(),
  };

  if (!body.title) {
    err.textContent = "Vui lòng nhập nội dung phiếu chi / tên vật tư";
    return;
  }
  if (!body.amount || body.amount < 1000) {
    err.textContent = "Vui lòng nhập tổng thành tiền hợp lệ (từ 1.000 đ)";
    return;
  }

  try {
    if (editingId) {
      await api("/accounting/expenses/" + editingId, { method: "PUT", body });
      toast("Đã cập nhật phiếu chi bảo dưỡng & vật tư", "success");
    } else {
      await api("/accounting/expenses", { method: "POST", body });
      toast("Đã lập phiếu chi bảo dưỡng & vật tư mới", "success");
    }
    closeModal("expense-modal");
    loadExpenses();
  } catch (e) {
    err.textContent = e.message;
  }
});

["f-category", "f-vehicle"].forEach((id) =>
  document.getElementById(id).addEventListener("change", loadExpenses)
);
document.getElementById("f-keyword").addEventListener("input", () => {
  clearTimeout(window._expT);
  window._expT = setTimeout(loadExpenses, 250);
});

document.getElementById("export-btn").addEventListener("click", () => {
  if (typeof XLSX === "undefined") {
    toast("Không tải được thư viện XLSX", "error");
    return;
  }
  if (!expenseItems.length) {
    toast("Chưa có dữ liệu phiếu chi để xuất", "error");
    return;
  }
  const rows = expenseItems.map((x) => ({
    "Ngày chi": formatDate(x.expense_date),
    "Hạng mục": CAT_NAMES[x.category] || x.category,
    "Nội dung": x.title,
    "Số lượng": `${x.quantity} ${x.unit || ""}`.trim(),
    "Xe tập lái": x.vehicle_id ? x.vehicle_id.plate_number : "Sân tập chung",
    "Nhà cung cấp": x.vendor || "",
    "Số hóa đơn": x.invoice_no || "",
    "Số tiền (đ)": x.amount,
    "Hình thức": METHOD_LABELS[x.payment_method] || x.payment_method,
    "Người lập": x.created_by ? x.created_by.full_name : "",
    "Ghi chú": x.note || "",
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "SoChiBaoDuongVatTu");
  XLSX.writeFile(wb, "so-chi-bao-duong-vat-tu-safedrive.xlsx");
  toast("Đã xuất file Excel sổ chi vật tư", "success");
});

if (user) {
  loadVehicles().then(loadExpenses);
}
