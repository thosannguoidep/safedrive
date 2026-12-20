const user = initAdmin("students", "Hồ sơ Học viên & Kết quả sát hạch");
let enrollments = [];
let studentsList = [];
let payingId = null;
let resultId = null;
let editingStudentId = null;

const enrollStatus = {
  pending: '<span class="badge badge-warn">Chờ xử lý</span>',
  confirmed: '<span class="badge badge-success">Đã xác nhận</span>',
  completed: '<span class="badge badge-success">Hoàn thành</span>',
  cancelled: '<span class="badge badge-danger">Đã hủy</span>',
};
const resultLabel = { in_progress: "Đang học", passed: "Đã đạt", failed: "Chưa đạt" };

async function loadEnrollments() {
  const debtOnly = document.getElementById("debt-only").checked;
  const keyword = document.getElementById("search").value.trim().toLowerCase();
  try {
    enrollments = await api("/enrollments" + (debtOnly ? "?debtOnly=true" : ""));
    if (keyword) {
      enrollments = enrollments.filter((e) => {
        const s = e.student_id || {};
        return (s.full_name || "").toLowerCase().includes(keyword) || (s.phone || "").includes(keyword);
      });
    }
    const table = document.getElementById("enroll-table");
    if (!enrollments.length) {
      table.innerHTML = '<tr><td colspan="8" class="empty">Không có đơn đăng ký phù hợp.</td></tr>';
      return;
    }
    table.innerHTML =
      "<tr><th>Học viên</th><th>Khóa học</th><th>Học phí</th><th>Đã đóng</th><th>Còn nợ</th><th>Trạng thái</th><th>Kết quả</th><th>Thao tác</th></tr>" +
      enrollments
        .map((e) => {
          const isCancelled = e.status === "cancelled";
          const debt = isCancelled ? 0 : Math.max(0, e.total_fee - e.paid_amount);
          const canCancel = !isCancelled && e.paid_amount === 0;
          return `<tr>
            <td><strong>${escapeHtml(e.student_id ? e.student_id.full_name : "")}</strong><br><small>${escapeHtml(e.student_id ? e.student_id.phone : "")}</small></td>
            <td>${escapeHtml(e.course_id ? e.course_id.name : "")}</td>
            <td>${formatMoney(e.total_fee)}</td>
            <td>${formatMoney(e.paid_amount)}</td>
            <td>${debt > 0 ? '<strong style="color:var(--danger)">' + formatMoney(debt) + "</strong>" : "0 đ"}</td>
            <td>${enrollStatus[e.status] || escapeHtml(e.status)}</td>
            <td>${isCancelled ? "-" : resultLabel[e.result] || ""}</td>
            <td style="white-space:nowrap">
              ${!isCancelled ? `<button class="btn btn-sm" data-res="${e._id}">Kết quả thi</button>` : ""}
              <button class="btn btn-sm btn-light" data-hist="${e._id}">Biên lai</button>
              ${!isCancelled && debt > 0 ? `<a class="btn btn-sm btn-success" href="audit.html">Kế toán thu →</a>` : ""}
              ${canCancel ? `<button class="btn btn-sm btn-danger" data-cancel="${e._id}">Hủy hồ sơ</button>` : ""}
            </td></tr>`;
        })
        .join("");

    table.querySelectorAll("[data-pay]").forEach((b) => b.addEventListener("click", () => openPay(b.dataset.pay)));
    table.querySelectorAll("[data-hist]").forEach((b) => b.addEventListener("click", () => openHistory(b.dataset.hist)));
    table.querySelectorAll("[data-res]").forEach((b) => b.addEventListener("click", () => openResult(b.dataset.res)));
    table.querySelectorAll("[data-cancel]").forEach((b) =>
      b.addEventListener("click", async () => {
        if (!confirm("Hủy đơn đăng ký này và hoàn trả chỗ trống cho khóa học?")) return;
        try {
          await api("/enrollments/" + b.dataset.cancel + "/cancel", { method: "PUT" });
          toast("Đã hủy đơn đăng ký", "success");
          loadEnrollments();
        } catch (err) {
          handleAdminError(err);
        }
      })
    );
  } catch (err) {
    handleAdminError(err);
  }
}

async function loadStudents() {
  const keyword = document.getElementById("search").value.trim();
  try {
    studentsList = await api("/students" + (keyword ? "?keyword=" + encodeURIComponent(keyword) : ""));
    const table = document.getElementById("student-table");
    if (!studentsList.length) {
      table.innerHTML = '<tr><td colspan="7" class="empty">Chưa có học viên nào.</td></tr>';
      return;
    }
    table.innerHTML =
      "<tr><th>Họ tên</th><th>SĐT</th><th>Email</th><th>CCCD</th><th>Địa chỉ</th><th>Ngày tạo</th><th>Thao tác</th></tr>" +
      studentsList
        .map(
          (s) => `<tr>
          <td><strong>${escapeHtml(s.full_name)}</strong></td>
          <td>${escapeHtml(s.phone)}</td>
          <td>${escapeHtml(s.email)}</td>
          <td>${escapeHtml(s.id_card_no)}</td>
          <td>${escapeHtml(s.address)}</td>
          <td>${formatDate(s.createdAt)}</td>
          <td><button class="btn btn-sm" data-edit-stu="${s._id}">Sửa</button></td></tr>`
        )
        .join("");

    table.querySelectorAll("[data-edit-stu]").forEach((b) =>
      b.addEventListener("click", () => openEditStudent(b.dataset.editStu))
    );
  } catch (err) {
    handleAdminError(err);
  }
}

function openEditStudent(id) {
  const s = studentsList.find((x) => x._id === id);
  if (!s) return;
  editingStudentId = id;
  document.getElementById("st-name").value = s.full_name || "";
  document.getElementById("st-phone").value = s.phone || "";
  document.getElementById("st-cccd").value = s.id_card_no || "";
  document.getElementById("st-email").value = s.email || "";
  document.getElementById("st-address").value = s.address || "";
  document.getElementById("st-password").value = "";
  document.getElementById("stu-error").textContent = "";
  openModal("stu-modal");
}

function openPay(id) {
  payingId = id;
  const e = enrollments.find((x) => x._id === id);
  const debt = Math.max(0, e.total_fee - e.paid_amount);
  document.getElementById("pay-info").innerHTML =
    "<strong>" + escapeHtml(e.student_id ? e.student_id.full_name : "") + "</strong> - " + escapeHtml(e.course_id ? e.course_id.name : "") +
    "<br>Công nợ hiện tại: <strong style='color:var(--danger)'>" + formatMoney(debt) + "</strong>";
  document.getElementById("p-amount").value = debt;
  document.getElementById("p-note").value = "";
  document.getElementById("pay-error").textContent = "";
  openModal("pay-modal");
}

async function openHistory(id) {
  const body = document.getElementById("hist-body");
  body.innerHTML = '<div class="empty">Đang tải...</div>';
  openModal("hist-modal");
  try {
    const list = await api("/enrollments/" + id + "/payments");
    body.innerHTML = list.length
      ? '<table class="data"><tr><th>Ngày</th><th>Số tiền</th><th>Hình thức</th><th>Người thu</th><th>Ghi chú</th></tr>' +
        list
          .map(
            (p) => `<tr><td>${formatDate(p.paid_date)}</td><td>${formatMoney(p.amount)}</td>
            <td>${p.payment_method === "cash" ? "Tiền mặt" : "Chuyển khoản"}</td>
            <td>${escapeHtml(p.collected_by ? p.collected_by.full_name : "Hệ thống")}</td>
            <td>${escapeHtml(p.note)}</td></tr>`
          )
          .join("") +
        "</table>"
      : '<div class="empty">Chưa có lần đóng học phí nào.</div>';
  } catch (err) {
    body.innerHTML = '<div class="empty">' + escapeHtml(err.message) + "</div>";
  }
}

function openResult(id) {
  resultId = id;
  const e = enrollments.find((x) => x._id === id);
  document.getElementById("r-result").value = e.result || "in_progress";
  openModal("res-modal");
}

document.getElementById("pay-cancel").addEventListener("click", () => closeModal("pay-modal"));
document.getElementById("hist-close").addEventListener("click", () => closeModal("hist-modal"));
document.getElementById("res-cancel").addEventListener("click", () => closeModal("res-modal"));
document.getElementById("stu-cancel").addEventListener("click", () => closeModal("stu-modal"));

document.getElementById("stu-save").addEventListener("click", async () => {
  const err = document.getElementById("stu-error");
  err.textContent = "";
  const body = {
    full_name: document.getElementById("st-name").value.trim(),
    phone: document.getElementById("st-phone").value.trim(),
    id_card_no: document.getElementById("st-cccd").value.trim(),
    email: document.getElementById("st-email").value.trim(),
    address: document.getElementById("st-address").value.trim(),
  };
  const pw = document.getElementById("st-password").value;
  if (!body.full_name || !body.phone) {
    err.textContent = "Vui lòng nhập đầy đủ họ tên và số điện thoại";
    return;
  }
  if (!/^0\d{9}$/.test(body.phone)) {
    err.textContent = "Số điện thoại phải gồm 10 chữ số, bắt đầu bằng 0";
    return;
  }
  if (pw) {
    if (pw.length < 6) {
      err.textContent = "Mật khẩu mới phải có ít nhất 6 ký tự";
      return;
    }
    body.password = pw;
  }
  try {
    await api("/students/" + editingStudentId, { method: "PUT", body });
    closeModal("stu-modal");
    toast("Đã cập nhật hồ sơ học viên", "success");
    loadStudents();
    loadEnrollments();
  } catch (e) {
    err.textContent = e.message;
  }
});

document.getElementById("pay-save").addEventListener("click", async () => {
  const err = document.getElementById("pay-error");
  err.textContent = "";
  const amount = Number(document.getElementById("p-amount").value);
  if (!amount || amount <= 0) {
    err.textContent = "Vui lòng nhập số tiền hợp lệ";
    return;
  }
  try {
    await api("/enrollments/" + payingId + "/payments", {
      method: "POST",
      body: {
        amount,
        payment_method: document.getElementById("p-method").value,
        note: document.getElementById("p-note").value.trim(),
      },
    });
    closeModal("pay-modal");
    toast("Thu học phí thành công", "success");
    loadEnrollments();
  } catch (e) {
    err.textContent = e.message;
  }
});

document.getElementById("res-save").addEventListener("click", async () => {
  try {
    await api("/enrollments/" + resultId + "/result", {
      method: "PUT",
      body: { result: document.getElementById("r-result").value },
    });
    closeModal("res-modal");
    toast("Đã cập nhật kết quả", "success");
    loadEnrollments();
  } catch (e) {
    handleAdminError(e);
  }
});

document.getElementById("debt-only").addEventListener("change", loadEnrollments);
document.getElementById("search").addEventListener("input", () => {
  clearTimeout(window._st);
  window._st = setTimeout(() => {
    loadEnrollments();
    loadStudents();
  }, 300);
});

if (user) {
  loadEnrollments();
  loadStudents();
}
