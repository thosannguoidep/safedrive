const user = initAdmin("contacts", "Yêu cầu tư vấn liên hệ");
let contacts = [];
let currentId = null;

async function loadTable() {
  const st = document.getElementById("filter-status").value;
  try {
    contacts = await api("/contacts" + (st ? "?status=" + encodeURIComponent(st) : ""));
    const table = document.getElementById("table");
    if (!contacts.length) {
      table.innerHTML = '<tr><td colspan="7" class="empty">Chưa có yêu cầu tư vấn nào.</td></tr>';
      return;
    }
    table.innerHTML =
      "<tr><th>Thời gian</th><th>Khách hàng</th><th>SĐT</th><th>Nội dung</th><th>Trạng thái</th><th>Ghi chú</th><th>Thao tác</th></tr>" +
      contacts
        .map(
          (c) => `<tr>
          <td>${formatDate(c.createdAt)}</td>
          <td><strong>${escapeHtml(c.full_name)}</strong></td>
          <td>${escapeHtml(c.phone)}</td>
          <td>${escapeHtml(c.message || "-")}</td>
          <td>${
            c.status === "contacted"
              ? '<span class="badge badge-success">Đã tư vấn</span>'
              : '<span class="badge badge-warn">Chưa liên hệ</span>'
          }</td>
          <td>${escapeHtml(c.note || "")}</td>
          <td>
            <button class="btn btn-sm" data-edit="${c._id}">Cập nhật</button>
            <button class="btn btn-sm btn-danger" data-del="${c._id}">Xóa</button>
          </td>
        </tr>`
        )
        .join("");

    table.querySelectorAll("[data-edit]").forEach((b) =>
      b.addEventListener("click", () => {
        const c = contacts.find((x) => x._id === b.dataset.edit);
        if (!c) return;
        currentId = c._id;
        document.getElementById("c-info").innerHTML = `<strong>${escapeHtml(c.full_name)}</strong> · ${escapeHtml(c.phone)}`;
        document.getElementById("c-status").value = c.status === "new" ? "contacted" : c.status;
        document.getElementById("c-note").value = c.note || "";
        openModal("note-modal");
      })
    );
    table.querySelectorAll("[data-del]").forEach((b) =>
      b.addEventListener("click", async () => {
        if (!confirm("Xóa yêu cầu tư vấn này?")) return;
        try {
          await api("/contacts/" + b.dataset.del, { method: "DELETE" });
          toast("Đã xóa yêu cầu", "success");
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

document.getElementById("c-cancel").addEventListener("click", () => closeModal("note-modal"));
document.getElementById("c-save").addEventListener("click", async () => {
  try {
    await api("/contacts/" + currentId, {
      method: "PUT",
      body: {
        status: document.getElementById("c-status").value,
        note: document.getElementById("c-note").value.trim(),
      },
    });
    closeModal("note-modal");
    toast("Đã cập nhật trạng thái tư vấn", "success");
    loadTable();
  } catch (err) {
    handleAdminError(err);
  }
});

document.getElementById("filter-status").addEventListener("change", loadTable);

if (user) loadTable();
