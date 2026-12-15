const user = initAdmin("attendance", "Điểm danh buổi thực hành");
let list = [];
let currentId = null;

const stLabel = {
  scheduled: '<span class="badge badge-warn">Chưa học</span>',
  completed: '<span class="badge badge-success">Đã điểm danh</span>',
  absent: '<span class="badge badge-danger">Vắng mặt</span>',
  cancelled: '<span class="badge badge-danger">Đã hủy</span>',
};

function calcDurationHours(start, end) {
  if (!start || !end) return 2;
  const [h1, m1] = start.split(":").map(Number);
  const [h2, m2] = end.split(":").map(Number);
  const diff = (h2 * 60 + m2 - (h1 * 60 + m1)) / 60;
  return diff > 0 ? Math.round(diff * 2) / 2 : 2;
}

async function loadTable() {
  const date = document.getElementById("a-date").value;
  const params = new URLSearchParams();
  if (date) params.set("date", date);
  // Giáo viên chỉ điểm danh buổi dạy của mình; Admin xem tất cả
  if (user.role === "instructor") params.set("instructor_id", user.id);
  document.getElementById("a-hint").textContent =
    user.role === "instructor" ? "Đang hiển thị các buổi dạy của bạn" : "Đang hiển thị tất cả buổi dạy";
  try {
    list = await api("/schedules?" + params.toString());
    const table = document.getElementById("table");
    if (!list.length) {
      table.innerHTML = '<tr><td colspan="7" class="empty">Không có buổi học nào trong ngày này.</td></tr>';
      return;
    }
    table.innerHTML =
      "<tr><th>Giờ</th><th>Học viên</th><th>Khóa học</th><th>Giáo viên</th><th>Xe</th><th>Trạng thái</th><th>Điểm danh</th></tr>" +
      list
        .map(
          (s) => `<tr>
          <td>${escapeHtml(s.start_time)} - ${escapeHtml(s.end_time)}</td>
          <td><strong>${escapeHtml(s.student_id ? s.student_id.full_name : "")}</strong></td>
          <td>${escapeHtml(s.course_id ? s.course_id.name : "")}</td>
          <td>${escapeHtml(s.instructor_id ? s.instructor_id.full_name : "")}</td>
          <td>${escapeHtml(s.vehicle_id ? s.vehicle_id.plate_number : "-")}</td>
          <td>${stLabel[s.status] || escapeHtml(s.status)}</td>
          <td>${
            s.status === "scheduled"
              ? `<button class="btn btn-sm btn-success" data-present="${s._id}">Có mặt</button>
                 <button class="btn btn-sm btn-danger" data-absent="${s._id}">Vắng</button>`
              : ""
          }</td></tr>`
        )
        .join("");
    table.querySelectorAll("[data-present]").forEach((b) => b.addEventListener("click", () => openPresent(b.dataset.present)));
    table.querySelectorAll("[data-absent]").forEach((b) =>
      b.addEventListener("click", async () => {
        if (!confirm("Ghi nhận học viên vắng mặt?")) return;
        try {
          await api("/attendance", { method: "POST", body: { schedule_id: b.dataset.absent, present: false } });
          toast("Đã ghi nhận vắng mặt", "success");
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

function openPresent(id) {
  currentId = id;
  const s = list.find((x) => x._id === id);
  document.getElementById("att-info").innerHTML =
    "<strong>" + escapeHtml(s.student_id ? s.student_id.full_name : "") + "</strong> · " + escapeHtml(s.start_time) + " - " + escapeHtml(s.end_time);
  document.getElementById("h-hours").value = calcDurationHours(s.start_time, s.end_time);
  document.getElementById("h-note").value = "";
  document.getElementById("att-error").textContent = "";
  openModal("att-modal");
}

document.getElementById("att-cancel").addEventListener("click", () => closeModal("att-modal"));
document.getElementById("att-save").addEventListener("click", async () => {
  const err = document.getElementById("att-error");
  const hours = Number(document.getElementById("h-hours").value);
  if (!hours || hours <= 0) {
    err.textContent = "Vui lòng nhập số giờ thực hành hợp lệ";
    return;
  }
  try {
    await api("/attendance", {
      method: "POST",
      body: { schedule_id: currentId, present: true, hours, note: document.getElementById("h-note").value.trim() },
    });
    closeModal("att-modal");
    toast("Điểm danh thành công", "success");
    loadTable();
  } catch (e) {
    err.textContent = e.message;
  }
});

document.getElementById("a-date").addEventListener("change", loadTable);

if (user) {
  document.getElementById("a-date").value = todayLocalISO();
  loadTable();
}
