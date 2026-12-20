const user = initAdmin("users", "Quản lý tài khoản nhân sự");
let usersList = [];
let resetPwUserId = null;

if (user && user.role !== "admin") {
  location.href = "dashboard.html";
}

async function loadTable() {
  try {
    usersList = await api("/users");
    const table = document.getElementById("table");
    table.innerHTML =
      "<tr><th>Họ tên</th><th>Tên đăng nhập</th><th>SĐT</th><th>Vai trò</th><th>Trạng thái</th><th>Thao tác</th></tr>" +
      usersList
        .map((u) => {
          const self = u._id === user.id;
          return `<tr>
          <td><strong>${escapeHtml(u.full_name)}</strong></td>
          <td><code>${escapeHtml(u.username)}</code></td>
          <td>${escapeHtml(u.phone)}</td>
          <td>
            <select data-role="${u._id}" ${self ? "disabled" : ""}>
              <option value="instructor" ${u.role === "instructor" ? "selected" : ""}>Giáo viên / HLV</option>
              <option value="accountant" ${u.role === "accountant" ? "selected" : ""}>Kế toán viên</option>
              <option value="admin" ${u.role === "admin" ? "selected" : ""}>Quản trị viên</option>
            </select>
          </td>
          <td>${u.status === "active" ? '<span class="badge badge-success">Hoạt động</span>' : '<span class="badge badge-danger">Đã khóa</span>'}</td>
          <td>
            <button class="btn btn-sm btn-light" data-pw="${u._id}">Đặt lại MK</button>
            ${
              self
                ? '<small style="margin-left:4px;color:var(--muted)">(bạn)</small>'
                : `<button class="btn btn-sm ${u.status === "active" ? "btn-danger" : "btn-success"}" data-toggle="${u._id}" data-status="${u.status}">
                    ${u.status === "active" ? "Khóa" : "Mở khóa"}</button>`
            }
          </td></tr>`;
        })
        .join("");

    table.querySelectorAll("[data-pw]").forEach((b) =>
      b.addEventListener("click", () => {
        const target = usersList.find((x) => x._id === b.dataset.pw);
        if (!target) return;
        resetPwUserId = target._id;
        document.getElementById("pw-info").innerHTML = `Tài khoản: <strong>${escapeHtml(target.full_name)}</strong> (<code>${escapeHtml(target.username)}</code>)`;
        document.getElementById("pw-new").value = "";
        document.getElementById("pw-error").textContent = "";
        openModal("pw-modal");
      })
    );

    table.querySelectorAll("[data-toggle]").forEach((b) =>
      b.addEventListener("click", async () => {
        const next = b.dataset.status === "active" ? "locked" : "active";
        try {
          await api("/users/" + b.dataset.toggle + "/status", { method: "PUT", body: { status: next } });
          toast("Đã cập nhật trạng thái tài khoản", "success");
          loadTable();
        } catch (err) {
          handleAdminError(err);
        }
      })
    );
    table.querySelectorAll("[data-role]").forEach((sel) =>
      sel.addEventListener("change", async () => {
        try {
          await api("/users/" + sel.dataset.role + "/role", { method: "PUT", body: { role: sel.value } });
          toast("Đã phân quyền tài khoản", "success");
        } catch (err) {
          handleAdminError(err);
          loadTable();
        }
      })
    );
  } catch (err) {
    handleAdminError(err);
  }
}

document.getElementById("add-btn").addEventListener("click", () => {
  ["u-name", "u-username", "u-password", "u-phone"].forEach((id) => (document.getElementById(id).value = ""));
  document.getElementById("form-error").textContent = "";
  openModal("modal");
});
document.getElementById("cancel-btn").addEventListener("click", () => closeModal("modal"));
document.getElementById("pw-cancel").addEventListener("click", () => closeModal("pw-modal"));

document.getElementById("pw-save").addEventListener("click", async () => {
  const err = document.getElementById("pw-error");
  err.textContent = "";
  const password = document.getElementById("pw-new").value;
  if (!password || password.length < 6) {
    err.textContent = "Mật khẩu mới phải có ít nhất 6 ký tự";
    return;
  }
  try {
    await api("/users/" + resetPwUserId + "/password", { method: "PUT", body: { password } });
    closeModal("pw-modal");
    toast("Đã đặt lại mật khẩu nhân sự", "success");
  } catch (e) {
    err.textContent = e.message;
  }
});

document.getElementById("save-btn").addEventListener("click", async () => {
  const val = (id) => document.getElementById(id).value.trim();
  const err = document.getElementById("form-error");
  const body = {
    full_name: val("u-name"),
    username: val("u-username"),
    password: document.getElementById("u-password").value,
    phone: val("u-phone"),
    role: val("u-role"),
  };
  if (!body.full_name || !body.username || !body.password) {
    err.textContent = "Vui lòng nhập đầy đủ họ tên, tên đăng nhập và mật khẩu";
    return;
  }
  if (body.password.length < 6) {
    err.textContent = "Mật khẩu phải có ít nhất 6 ký tự";
    return;
  }
  try {
    await api("/users", { method: "POST", body });
    closeModal("modal");
    toast("Đã tạo tài khoản", "success");
    loadTable();
  } catch (e) {
    err.textContent = e.message;
  }
});

if (user && user.role === "admin") loadTable();
