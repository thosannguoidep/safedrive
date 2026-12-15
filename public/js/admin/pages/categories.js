const user = initAdmin("categories", "Danh mục hạng bằng");
let editingId = null;

async function loadTable() {
  try {
    const list = await api("/categories");
    const table = document.getElementById("table");
    if (!list.length) {
      table.innerHTML = '<tr><td class="empty">Chưa có danh mục nào.</td></tr>';
      return;
    }
    table.innerHTML =
      "<tr><th>Tên danh mục</th><th>Mô tả</th><th>Thao tác</th></tr>" +
      list
        .map(
          (c) => `<tr>
          <td><strong>${escapeHtml(c.name)}</strong></td>
          <td>${escapeHtml(c.description)}</td>
          <td>
            <button class="btn btn-sm" data-edit="${c._id}">Sửa</button>
            <button class="btn btn-sm btn-danger" data-del="${c._id}">Xóa</button>
          </td></tr>`
        )
        .join("");
    table.querySelectorAll("[data-edit]").forEach((b) =>
      b.addEventListener("click", () => openForm(list.find((c) => c._id === b.dataset.edit)))
    );
    table.querySelectorAll("[data-del]").forEach((b) =>
      b.addEventListener("click", async () => {
        if (!confirm("Xóa danh mục này?")) return;
        try {
          await api("/categories/" + b.dataset.del, { method: "DELETE" });
          toast("Đã xóa danh mục", "success");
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

function openForm(cat) {
  editingId = cat ? cat._id : null;
  document.getElementById("modal-title").textContent = cat ? "Sửa danh mục" : "Thêm danh mục";
  document.getElementById("f-name").value = cat ? cat.name : "";
  document.getElementById("f-desc").value = cat ? cat.description : "";
  document.getElementById("form-error").textContent = "";
  openModal("modal");
}

document.getElementById("add-btn").addEventListener("click", () => openForm(null));
document.getElementById("cancel-btn").addEventListener("click", () => closeModal("modal"));
document.getElementById("save-btn").addEventListener("click", async () => {
  const name = document.getElementById("f-name").value.trim();
  if (!name) {
    document.getElementById("form-error").textContent = "Vui lòng nhập tên danh mục";
    return;
  }
  const body = { name, description: document.getElementById("f-desc").value.trim() };
  try {
    if (editingId) await api("/categories/" + editingId, { method: "PUT", body });
    else await api("/categories", { method: "POST", body });
    closeModal("modal");
    toast("Đã lưu danh mục", "success");
    loadTable();
  } catch (err) {
    document.getElementById("form-error").textContent = err.message;
  }
});

if (user) loadTable();
