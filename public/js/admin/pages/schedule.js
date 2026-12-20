const currentUser = Session.getUser();
const isInstructor = currentUser && currentUser.role === "instructor";
const user = initAdmin("schedule", isInstructor ? "Lịch dạy được phân công" : "Xếp lịch dạy thực hành");

const stLabel = {
  scheduled: '<span class="badge badge-warn">Sắp diễn ra</span>',
  completed: '<span class="badge badge-success">Đã học</span>',
  absent: '<span class="badge badge-danger">Vắng mặt</span>',
  cancelled: '<span class="badge badge-danger">Đã hủy</span>',
};

let allEnrollments = [];
let allVehicles = [];

if (isInstructor) {
  const createCard = document.getElementById("create-schedule-card");
  if (createCard) createCard.style.display = "none";
}

function syncVehiclesForSelectedCourse() {
  const courseSel = document.getElementById("s-course");
  const vehSel = document.getElementById("s-vehicle");
  const selectedOpt = courseSel.selectedOptions && courseSel.selectedOptions[0];
  const courseLic = selectedOpt ? String(selectedOpt.dataset.lic || "").toUpperCase() : "";

  const eligible = allVehicles.filter((v) => {
    if (v.status === "maintenance") return false;
    if (!courseLic) return true;
    return String(v.license_type || "").toUpperCase() === courseLic;
  });

  vehSel.innerHTML =
    '<option value="">-- Không gán xe cụ thể --</option>' +
    eligible
      .map((v) => `<option value="${v._id}">${escapeHtml(v.plate_number)} (${escapeHtml(v.type)} · Hạng ${escapeHtml(v.license_type)})</option>`)
      .join("");
}

function syncCoursesForSelectedStudent() {
  const studentId = document.getElementById("s-student").value;
  const courseSel = document.getElementById("s-course");
  const enrolledCourses = [];
  const seen = new Set();

  for (const e of allEnrollments) {
    if (e.status === "cancelled" || !e.student_id || !e.course_id) continue;
    const sid = String(e.student_id._id || e.student_id);
    const cid = String(e.course_id._id || e.course_id);
    if (sid === studentId && !seen.has(cid)) {
      seen.add(cid);
      enrolledCourses.push(e.course_id);
    }
  }

  if (!enrolledCourses.length) {
    courseSel.innerHTML = '<option value="">-- Học viên chưa đăng ký khóa học nào --</option>';
    courseSel.disabled = true;
  } else {
    courseSel.disabled = false;
    courseSel.innerHTML = enrolledCourses
      .map((c) => `<option value="${c._id}" data-lic="${escapeHtml(c.license_type || "")}">${escapeHtml(c.name)} (Hạng ${escapeHtml(c.license_type || "")})</option>`)
      .join("");
  }
  syncVehiclesForSelectedCourse();
}

async function loadOptions() {
  const [users, students, enrollments, vehicles] = await Promise.all([
    api("/users"),
    api("/students"),
    api("/enrollments"),
    api("/vehicles"),
  ]);
  allEnrollments = enrollments;
  allVehicles = vehicles;

  const opt = (list, label) => list.map((x) => `<option value="${x._id}">${escapeHtml(label(x))}</option>`).join("");
  // Chỉ tài khoản Giáo viên/HLV đang hoạt động mới đứng lớp dạy thực hành
  document.getElementById("s-instructor").innerHTML = opt(
    users.filter((u) => u.status === "active" && u.role === "instructor"),
    (u) => u.full_name
  );
  document.getElementById("s-student").innerHTML = opt(students, (s) => s.full_name + " - " + s.phone);

  syncCoursesForSelectedStudent();
}

document.getElementById("s-student").addEventListener("change", syncCoursesForSelectedStudent);
document.getElementById("s-course").addEventListener("change", syncVehiclesForSelectedCourse);

async function loadTable() {
  const date = document.getElementById("filter-date").value;
  try {
    const list = await api("/schedules" + (date ? "?date=" + date : ""));
    const table = document.getElementById("table");
    if (!list.length) {
      table.innerHTML = '<tr><td colspan="8" class="empty">Chưa có lịch dạy nào.</td></tr>';
      return;
    }
    table.innerHTML =
      "<tr><th>Ngày</th><th>Giờ</th><th>Giáo viên</th><th>Học viên</th><th>Khóa học</th><th>Xe</th><th>Trạng thái</th><th></th></tr>" +
      list
        .map(
          (s) => `<tr>
          <td>${formatDate(s.date)}</td>
          <td>${escapeHtml(s.start_time)} - ${escapeHtml(s.end_time)}</td>
          <td>${escapeHtml(s.instructor_id ? s.instructor_id.full_name : "")}</td>
          <td><strong>${escapeHtml(s.student_id ? s.student_id.full_name : "")}</strong></td>
          <td>${escapeHtml(s.course_id ? s.course_id.name : "")}</td>
          <td>${escapeHtml(s.vehicle_id ? s.vehicle_id.plate_number : "-")}</td>
          <td>${stLabel[s.status] || escapeHtml(s.status)}</td>
          <td>${
            !isInstructor && s.status === "scheduled"
              ? `<button class="btn btn-sm btn-danger" data-cancel="${s._id}">Hủy lịch</button>`
              : ""
          }</td>
          </tr>`
        )
        .join("");
    table.querySelectorAll("[data-cancel]").forEach((b) =>
      b.addEventListener("click", async () => {
        if (!confirm("Hủy lịch dạy này?")) return;
        try {
          await api("/schedules/" + b.dataset.cancel, { method: "DELETE" });
          toast("Đã hủy lịch dạy", "success");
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

document.getElementById("s-save").addEventListener("click", async () => {
  const err = document.getElementById("s-error");
  err.textContent = "";
  const val = (id) => document.getElementById(id).value;
  const body = {
    instructor_id: val("s-instructor"),
    student_id: val("s-student"),
    course_id: val("s-course"),
    date: val("s-date"),
    start_time: val("s-start"),
    end_time: val("s-end"),
    note: val("s-note").trim(),
  };
  if (val("s-vehicle")) body.vehicle_id = val("s-vehicle");
  if (!body.instructor_id || !body.student_id || !body.course_id || !body.date) {
    err.textContent = "Vui lòng chọn đầy đủ giáo viên, học viên, khóa học đã đăng ký và ngày";
    return;
  }
  if (body.start_time >= body.end_time) {
    err.textContent = "Giờ kết thúc phải sau giờ bắt đầu";
    return;
  }
  try {
    await api("/schedules", { method: "POST", body });
    toast("Đã tạo lịch dạy", "success");
    document.getElementById("s-note").value = "";
    loadTable();
  } catch (e) {
    err.textContent = e.message;
  }
});

document.getElementById("filter-date").addEventListener("change", loadTable);
document.getElementById("clear-filter").addEventListener("click", () => {
  document.getElementById("filter-date").value = "";
  loadTable();
});

if (user) {
  if (isInstructor) {
    loadTable();
  } else {
    document.getElementById("s-date").value = todayLocalISO();
    loadOptions().then(loadTable).catch(handleAdminError);
  }
}
