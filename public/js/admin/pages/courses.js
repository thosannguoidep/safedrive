const user = initAdmin("courses", "Quản lý khóa học");
let editingId = null;
let courses = [];

async function loadCategories() {
  const cats = await api("/categories");
  document.getElementById("f-category").innerHTML = cats
    .map((c) => `<option value="${c._id}">${escapeHtml(c.name)}</option>`)
    .join("");
}

async function loadTable() {
  try {
    const keyword = document.getElementById("search").value.trim();
    courses = await api("/courses" + (keyword ? "?keyword=" + encodeURIComponent(keyword) : ""));
    const table = document.getElementById("table");
    if (!courses.length) {
      table.innerHTML = '<tr><td class="empty">Không có khóa học nào.</td></tr>';
      return;
    }
    table.innerHTML =
      "<tr><th>Tên khóa học</th><th>Hạng</th><th>Học phí</th><th>Giờ LT/TH</th><th>Học viên</th><th>Trạng thái</th><th>Thao tác</th></tr>" +
      courses
        .map(
          (c) => `<tr>
          <td>
            <strong>${escapeHtml(c.name)}</strong>
            ${c.promo_label ? `<br><small style="color:var(--accent-dark);font-weight:600">${escapeHtml(c.promo_label)}</small>` : ""}
          </td>
          <td><span class="badge">${escapeHtml(c.license_type)}</span></td>
          <td>
            <strong>${formatMoney(c.tuition_fee)}</strong>
            ${c.original_fee > c.tuition_fee ? `<br><small style="text-decoration:line-through;color:var(--muted)">${formatMoney(c.original_fee)}</small>` : ""}
          </td>
          <td>${c.theory_hours} / ${c.practice_hours}</td>
          <td>${c.enrolled_count} / ${c.max_students}</td>
          <td>${c.status === "open" ? '<span class="badge badge-success">Đang tuyển</span>' : '<span class="badge badge-danger">Đã đóng</span>'}</td>
          <td>
            <button class="btn btn-sm" data-edit="${c._id}">Sửa</button>
            ${user.role === "admin" ? `<button class="btn btn-sm btn-danger" data-del="${c._id}">Xóa</button>` : ""}
          </td></tr>`
        )
        .join("");
    table.querySelectorAll("[data-edit]").forEach((b) =>
      b.addEventListener("click", () => openForm(courses.find((c) => c._id === b.dataset.edit)))
    );
    table.querySelectorAll("[data-del]").forEach((b) =>
      b.addEventListener("click", async () => {
        if (!confirm("Xóa khóa học này?")) return;
        try {
          await api("/courses/" + b.dataset.del, { method: "DELETE" });
          toast("Đã xóa khóa học", "success");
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

function openForm(c) {
  editingId = c ? c._id : null;
  document.getElementById("modal-title").textContent = c ? "Sửa khóa học" : "Thêm khóa học";
  document.getElementById("f-name").value = c ? c.name : "";
  const catSelect = document.getElementById("f-category");
  if (c) catSelect.value = (c.category_id && c.category_id._id) || c.category_id;
  else catSelect.selectedIndex = 0;
  document.getElementById("f-license").value = c ? c.license_type : "";
  document.getElementById("f-fee").value = c ? c.tuition_fee : "";
  document.getElementById("f-orig-fee").value = c && c.original_fee ? c.original_fee : "";
  document.getElementById("f-promo-label").value = c && c.promo_label ? c.promo_label : "";
  document.getElementById("f-max").value = c ? c.max_students : 30;
  document.getElementById("f-theory").value = c ? c.theory_hours : "";
  document.getElementById("f-practice").value = c ? c.practice_hours : "";
  document.getElementById("f-start").value = c && c.start_date ? c.start_date.slice(0, 10) : "";
  document.getElementById("f-status").value = c ? c.status : "open";
  document.getElementById("f-desc").value = c ? c.description : "";
  document.getElementById("form-error").textContent = "";
  openModal("modal");
}

document.getElementById("add-btn").addEventListener("click", () => openForm(null));
document.getElementById("cancel-btn").addEventListener("click", () => closeModal("modal"));
document.getElementById("search").addEventListener("input", () => {
  clearTimeout(window._st);
  window._st = setTimeout(loadTable, 300);
});

document.getElementById("save-btn").addEventListener("click", async () => {
  const val = (id) => document.getElementById(id).value;
  const body = {
    name: val("f-name").trim(),
    category_id: val("f-category"),
    license_type: val("f-license").trim().toUpperCase(),
    tuition_fee: Number(val("f-fee")),
    original_fee: Number(val("f-orig-fee")) || 0,
    promo_label: val("f-promo-label").trim(),
    max_students: Number(val("f-max")) || 30,
    theory_hours: Number(val("f-theory")),
    practice_hours: Number(val("f-practice")),
    status: val("f-status"),
    description: val("f-desc").trim(),
  };
  if (val("f-start")) body.start_date = val("f-start");
  const err = document.getElementById("form-error");
  if (!body.name || !body.category_id || !body.license_type || !val("f-fee") || val("f-theory") === "" || val("f-practice") === "") {
    err.textContent = "Vui lòng nhập đầy đủ các trường bắt buộc (*)";
    return;
  }
  try {
    if (editingId) await api("/courses/" + editingId, { method: "PUT", body });
    else await api("/courses", { method: "POST", body });
    closeModal("modal");
    toast("Đã lưu khóa học", "success");
    loadTable();
  } catch (e) {
    err.textContent = e.message;
  }
});

if (user) {
  loadCategories().then(loadTable).catch(handleAdminError);
}
