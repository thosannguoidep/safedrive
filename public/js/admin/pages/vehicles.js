const currentUser = Session.getUser();
const isAdmin = currentUser && currentUser.role === "admin";
const user = initAdmin("vehicles", isAdmin ? "Quản lý xe tập lái" : "Tình trạng xe tập lái");
let vehicles = [];
let editingId = null;

if (!isAdmin) {
  const addBtn = document.getElementById("add-btn");
  if (addBtn) addBtn.style.display = "none";
}

const vStatus = {
  available: '<span class="badge badge-success">Sẵn sàng</span>',
  in_use: '<span class="badge badge-warn">Đang sử dụng</span>',
  maintenance: '<span class="badge badge-danger">Bảo dưỡng</span>',
};

async function loadTable() {
  try {
    vehicles = await api("/vehicles");
    const table = document.getElementById("table");
    if (!vehicles.length) {
      table.innerHTML = '<tr><td colspan="6" class="empty">Chưa có xe tập lái nào.</td></tr>';
      return;
    }
    table.innerHTML =
      "<tr><th>Biển số</th><th>Loại xe</th><th>Hạng bằng</th><th>Tình trạng</th><th>Ghi chú</th><th>Thao tác</th></tr>" +
      vehicles
        .map(
          (v) => `<tr>
          <td><strong>${escapeHtml(v.plate_number)}</strong></td>
          <td>${escapeHtml(v.type)}</td>
          <td><span class="badge">${escapeHtml(v.license_type)}</span></td>
          <td>${vStatus[v.status] || escapeHtml(v.status)}</td>
          <td>${escapeHtml(v.note)}</td>
          <td>
            <button class="btn btn-sm" data-edit="${v._id}">${isAdmin ? "Sửa" : "Báo tình trạng"}</button>
            ${isAdmin ? `<button class="btn btn-sm btn-danger" data-del="${v._id}">Xóa</button>` : ""}
          </td></tr>`
        )
        .join("");
    table.querySelectorAll("[data-edit]").forEach((b) =>
      b.addEventListener("click", () => openForm(vehicles.find((v) => v._id === b.dataset.edit)))
    );
    table.querySelectorAll("[data-del]").forEach((b) =>
      b.addEventListener("click", async () => {
        if (!confirm("Xóa xe tập lái này?")) return;
        try {
          await api("/vehicles/" + b.dataset.del, { method: "DELETE" });
          toast("Đã xóa xe", "success");
          loadTable();
        } catch (err) {
          handleAdminError(err);
        }
      })
    );
  } catch (err) {
    handleAdminError(err);
  }
}

function openForm(v) {
  editingId = v ? v._id : null;
  document.getElementById("modal-title").textContent = !isAdmin
    ? "Cập nhật tình trạng xe " + (v ? v.plate_number : "")
    : v
    ? "Sửa xe tập lái"
    : "Thêm xe tập lái";
  document.getElementById("f-plate").value = v ? v.plate_number : "";
  document.getElementById("f-type").value = v ? v.type || "" : "";
  const licenseSelect = document.getElementById("f-license");
  const licVal = v && v.license_type ? String(v.license_type).trim().toUpperCase() : "B1";
  if (![...licenseSelect.options].some((o) => o.value === licVal)) {
    const opt = document.createElement("option");
    opt.value = licVal;
    opt.textContent = licVal;
    licenseSelect.appendChild(opt);
  }
  licenseSelect.value = licVal;
  document.getElementById("f-status").value = v ? v.status : "available";
  document.getElementById("f-note").value = v ? v.note : "";
  document.getElementById("f-plate").disabled = !isAdmin;
  document.getElementById("f-type").disabled = !isAdmin;
  licenseSelect.disabled = !isAdmin;
  document.getElementById("form-error").textContent = "";
  openModal("modal");
}

document.getElementById("add-btn").addEventListener("click", () => openForm(null));
document.getElementById("cancel-btn").addEventListener("click", () => closeModal("modal"));
document.getElementById("save-btn").addEventListener("click", async () => {
  const val = (id) => document.getElementById(id).value.trim();
  const body = {
    plate_number: val("f-plate"),
    type: val("f-type"),
    license_type: val("f-license"),
    status: val("f-status"),
    note: val("f-note"),
  };
  if (isAdmin && !body.plate_number) {
    document.getElementById("form-error").textContent = "Vui lòng nhập biển số xe";
    return;
  }
  if (isAdmin && !body.type) {
    document.getElementById("form-error").textContent = "Vui lòng nhập tên / loại xe tập lái";
    return;
  }
  if (isAdmin && !body.license_type) {
    document.getElementById("form-error").textContent = "Vui lòng chọn hạng bằng";
    return;
  }
  try {
    if (editingId) await api("/vehicles/" + editingId, { method: "PUT", body });
    else await api("/vehicles", { method: "POST", body });
    closeModal("modal");
    toast("Đã lưu thông tin xe", "success");
    loadTable();
  } catch (err) {
    document.getElementById("form-error").textContent = err.message;
  }
});

if (user) loadTable();
