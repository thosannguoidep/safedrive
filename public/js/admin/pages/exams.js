const currentUser = Session.getUser();
const isAdmin = currentUser && currentUser.role === "admin";
const user = initAdmin("exams", isAdmin ? "Quản lý lịch thi sát hạch" : "Tra cứu lịch thi sát hạch");

if (!isAdmin) {
  const createCard = document.getElementById("create-exam-card");
  if (createCard) createCard.style.display = "none";
}

async function loadCourses() {
  const courses = await api("/courses");
  const opts = courses.map((c) => `<option value="${c._id}">${escapeHtml(c.name)} (${escapeHtml(c.license_type)})</option>`).join("");
  document.getElementById("e-course").innerHTML = opts;
  document.getElementById("filter-course").innerHTML = '<option value="">Tất cả khóa học</option>' + opts;
}

async function loadTable() {
  const courseId = document.getElementById("filter-course").value;
  try {
    const list = await api("/exams" + (courseId ? "?course_id=" + encodeURIComponent(courseId) : ""));
    const table = document.getElementById("table");
    if (!list.length) {
      table.innerHTML = '<tr><td colspan="5" class="empty">Chưa có lịch thi nào.</td></tr>';
      return;
    }
    table.innerHTML =
      "<tr><th>Khóa học</th><th>Loại thi</th><th>Ngày thi</th><th>Địa điểm</th><th>" +
      (isAdmin ? "Thao tác" : "") +
      "</th></tr>" +
      list
        .map(
          (x) => `<tr>
          <td><strong>${escapeHtml(x.course_id ? x.course_id.name : "")}</strong></td>
          <td>${x.exam_type === "theory" ? '<span class="badge">Lý thuyết</span>' : '<span class="badge badge-success">Sát hạch thực hành</span>'}</td>
          <td>${formatDate(x.exam_date)}</td>
          <td>${escapeHtml(x.location || "-")}</td>
          <td>${isAdmin ? `<button class="btn btn-sm btn-danger" data-del="${x._id}">Xóa</button>` : ""}</td>
        </tr>`
        )
        .join("");

    table.querySelectorAll("[data-del]").forEach((b) =>
      b.addEventListener("click", async () => {
        if (!confirm("Xóa lịch thi này?")) return;
        try {
          await api("/exams/" + b.dataset.del, { method: "DELETE" });
          toast("Đã xóa lịch thi", "success");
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

document.getElementById("e-save").addEventListener("click", async () => {
  const err = document.getElementById("e-error");
  err.textContent = "";
  const course_id = document.getElementById("e-course").value;
  const exam_type = document.getElementById("e-type").value;
  const exam_date = document.getElementById("e-date").value;
  const location = document.getElementById("e-location").value.trim();

  if (!course_id || !exam_date || !location) {
    err.textContent = "Vui lòng nhập đầy đủ khóa học, ngày thi và địa điểm";
    return;
  }
  try {
    await api("/exams", { method: "POST", body: { course_id, exam_type, exam_date, location } });
    toast("Đã tạo lịch thi", "success");
    document.getElementById("e-location").value = "";
    loadTable();
  } catch (e) {
    err.textContent = e.message;
  }
});

document.getElementById("filter-course").addEventListener("change", loadTable);

if (user) {
  document.getElementById("e-date").value = todayLocalISO();
  loadCourses().then(loadTable).catch(handleAdminError);
}
