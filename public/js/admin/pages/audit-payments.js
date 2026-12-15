const user = initAdmin("audit-payments", "Sổ thu học phí");
const methodLabel = { cash: "Tiền mặt", bank_transfer: "Chuyển khoản" };
let currentItems = [];

async function loadPayments() {
  const params = new URLSearchParams();
  const from = document.getElementById("f-from").value;
  const to = document.getElementById("f-to").value;
  const method = document.getElementById("f-method").value;
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  if (method) params.set("method", method);
  try {
    const data = await api("/audit/payments?" + params.toString());
    currentItems = data.items;
    const cash = currentItems.filter((x) => x.payment_method === "cash").reduce((s, x) => s + x.amount, 0);
    const bank = currentItems.filter((x) => x.payment_method === "bank_transfer").reduce((s, x) => s + x.amount, 0);
    document.getElementById("stats").innerHTML = `
      <div class="stat"><div class="label">Số phiếu thu</div><div class="value">${currentItems.length}</div></div>
      <div class="stat green"><div class="label">Tổng thu</div><div class="value">${formatMoney(data.total)}</div></div>
      <div class="stat orange"><div class="label">Tiền mặt</div><div class="value">${formatMoney(cash)}</div></div>
      <div class="stat"><div class="label">Chuyển khoản</div><div class="value">${formatMoney(bank)}</div></div>`;

    const table = document.getElementById("pay-table");
    if (!currentItems.length) {
      table.innerHTML = '<tr><td colspan="7" class="empty">Không có phiếu thu phù hợp.</td></tr>';
      return;
    }
    table.innerHTML =
      "<tr><th>Ngày thu</th><th>Học viên</th><th>Khóa học</th><th>Số tiền</th><th>Hình thức</th><th>Người lập phiếu</th><th>Ghi chú</th></tr>" +
      currentItems
        .map(
          (x) => `<tr>
            <td>${formatDate(x.paid_date)}</td>
            <td><strong>${escapeHtml(x.student)}</strong><br><small>${escapeHtml(x.phone)}</small></td>
            <td>${escapeHtml(x.course)}</td>
            <td><strong>${formatMoney(x.amount)}</strong></td>
            <td>${methodLabel[x.payment_method] || escapeHtml(x.payment_method)}</td>
            <td>${escapeHtml(x.collector || "Hệ thống")}</td>
            <td>${escapeHtml(x.note)}</td></tr>`
        )
        .join("");
  } catch (err) {
    handleAdminError(err);
  }
}

document.getElementById("filter-btn").addEventListener("click", loadPayments);
document.getElementById("reset-btn").addEventListener("click", () => {
  ["f-from", "f-to", "f-method"].forEach((id) => (document.getElementById(id).value = ""));
  loadPayments();
});

document.getElementById("export-btn").addEventListener("click", () => {
  if (typeof XLSX === "undefined") {
    toast("Không tải được thư viện XLSX (cần kết nối Internet)", "error");
    return;
  }
  if (!currentItems.length) {
    toast("Chưa có dữ liệu để xuất", "error");
    return;
  }
  const rows = currentItems.map((x) => ({
    "Ngày thu": formatDate(x.paid_date),
    "Học viên": x.student,
    "SĐT": x.phone,
    "Khóa học": x.course,
    "Số tiền": x.amount,
    "Hình thức": methodLabel[x.payment_method] || x.payment_method,
    "Người lập phiếu": x.collector || "Hệ thống",
    "Ghi chú": x.note,
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "SoThuHocPhi");
  XLSX.writeFile(wb, "so-thu-hoc-phi-safedrive.xlsx");
  toast("Đã xuất file Excel", "success");
});

if (user) loadPayments();
