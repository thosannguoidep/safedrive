const currentUser = Session.getUser();
const dashTitle = currentUser && currentUser.role === "instructor" ? "Tổng quan giảng dạy của tôi" : "Tổng quan điều hành";
const user = initAdmin("dashboard", dashTitle);

const schedStatus = {
  scheduled: '<span class="badge badge-warn">Sắp diễn ra</span>',
  completed: '<span class="badge badge-success">Đã học</span>',
  absent: '<span class="badge badge-danger">Vắng</span>',
  cancelled: '<span class="badge badge-danger">Đã hủy</span>',
};

function renderTodayTable(list) {
  const table = document.getElementById("today-table");
  if (!list.length) {
    table.innerHTML = '<tr><td colspan="5" class="empty">Hôm nay chưa có lịch dạy nào.</td></tr>';
    return;
  }
  table.innerHTML =
    "<tr><th>Giờ</th><th>Học viên</th><th>Giáo viên</th><th>Xe</th><th>Trạng thái</th></tr>" +
    list
      .map(
        (x) => `<tr>
        <td>${escapeHtml(x.start_time)} - ${escapeHtml(x.end_time)}</td>
        <td><strong>${escapeHtml(x.student_id ? x.student_id.full_name : "")}</strong></td>
        <td>${escapeHtml(x.instructor_id ? x.instructor_id.full_name : "")}</td>
        <td>${escapeHtml(x.vehicle_id ? x.vehicle_id.plate_number : "-")}</td>
        <td>${schedStatus[x.status] || escapeHtml(x.status)}</td></tr>`
      )
      .join("");
}

async function loadAdminDashboard() {
  const today = todayLocalISO();
  const [s, list] = await Promise.all([api("/reports/summary"), api("/schedules?date=" + today)]);

  document.getElementById("stats").innerHTML = `
    <div class="stat"><div class="label">Tổng học viên</div><div class="value">${s.totalStudents}</div></div>
    <div class="stat orange"><div class="label">Khóa đào tạo</div><div class="value">${s.totalCourses}</div></div>
    <div class="stat green"><div class="label">Doanh thu học phí</div><div class="value">${formatMoney(s.totalRevenue)}</div></div>
    <div class="stat red"><div class="label">Công nợ học phí</div><div class="value">${formatMoney(s.totalDebt)}</div></div>`;

  const total = s.examResult.passed + s.examResult.failed;
  const rate = total ? Math.round((s.examResult.passed / total) * 100) : 0;
  document.getElementById("exam-box").innerHTML = `
    <div class="legend-row"><span>Đã đạt sát hạch</span><strong>${s.examResult.passed}</strong></div>
    <div class="legend-row"><span>Chưa đạt</span><strong>${s.examResult.failed}</strong></div>
    <div class="legend-row"><span>Đang theo học</span><strong>${s.examResult.in_progress}</strong></div>
    <div class="legend-row"><span>Tỷ lệ đạt (trên số đã thi)</span><strong>${rate}%</strong></div>`;

  document.getElementById("vehicle-box").innerHTML = `
    <div class="legend-row"><span>Sẵn sàng</span><strong>${s.vehicleStatus.available || 0}</strong></div>
    <div class="legend-row"><span>Đang sử dụng</span><strong>${s.vehicleStatus.in_use || 0}</strong></div>
    <div class="legend-row"><span>Đang bảo dưỡng</span><strong>${s.vehicleStatus.maintenance || 0}</strong></div>`;

  renderTodayTable(list);

  // Tiện ích dành riêng cho Quản trị viên: Khôi phục dữ liệu mẫu sạch trước buổi Demo / Bảo vệ đồ án
  let demoCard = document.getElementById("demo-reset-card");
  if (!demoCard) {
    const contentEl = document.querySelector(".content");
    if (contentEl) {
      demoCard = document.createElement("div");
      demoCard.id = "demo-reset-card";
      demoCard.className = "card";
      demoCard.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap">
          <div>
            <h2 style="margin:0 0 4px;padding:0;border:none">Công cụ chuẩn bị Demo &amp; Bảo vệ đồ án</h2>
            <p style="font-size:13.5px;color:var(--muted);margin:0">Đưa toàn bộ khóa học, hồ sơ học viên, sổ thu học phí, chi bảo dưỡng vật tư và bảng lương giáo viên về trạng thái mẫu sạch sẽ.</p>
          </div>
          <button type="button" class="btn btn-light" id="reset-demo-btn">↻ Khôi phục dữ liệu mẫu sạch</button>
        </div>`;
      contentEl.appendChild(demoCard);
      document.getElementById("reset-demo-btn").addEventListener("click", async () => {
        if (!confirm("Bạn muốn khôi phục toàn bộ dữ liệu hệ thống về bộ dữ liệu mẫu sạch ban đầu?")) return;
        const btn = document.getElementById("reset-demo-btn");
        btn.disabled = true;
        btn.textContent = "Đang khôi phục...";
        try {
          const res = await api("/reports/reset-demo", { method: "POST" });
          toast(res.message || "Đã khôi phục dữ liệu mẫu", "success");
          await loadAdminDashboard();
        } catch (err) {
          handleAdminError(err);
        } finally {
          btn.disabled = false;
          btn.textContent = "↻ Khôi phục dữ liệu mẫu sạch";
        }
      });
    }
  }
}

// Dashboard cá nhân dành cho Giáo viên/HLV (tách biệt khỏi số liệu doanh thu toàn công ty)
async function loadInstructorDashboard() {
  const today = todayLocalISO();
  const [st, vehicles, todayList] = await Promise.all([
    api("/schedules/instructor-stats"),
    api("/vehicles"),
    api("/schedules?date=" + today),
  ]);

  document.getElementById("stats").innerHTML = `
    <div class="stat"><div class="label">Ca dạy sắp tới</div><div class="value">${st.upcomingCount}</div></div>
    <div class="stat green"><div class="label">Ca đã hoàn thành</div><div class="value">${st.completedCount}</div></div>
    <div class="stat orange"><div class="label">Tổng giờ đã huấn luyện</div><div class="value">${st.totalHoursTaught} giờ</div></div>
    <div class="stat"><div class="label">Học viên phụ trách</div><div class="value">${st.uniqueStudentsCount}</div></div>`;

  const examCardTitle = document.querySelector("#exam-box")?.previousElementSibling;
  if (examCardTitle && examCardTitle.tagName === "H2") {
    examCardTitle.textContent = "Tiến độ giảng dạy của bạn";
  }
  document.getElementById("exam-box").innerHTML = `
    <div class="legend-row"><span>Buổi dạy sắp diễn ra</span><strong>${st.upcomingCount}</strong></div>
    <div class="legend-row"><span>Buổi dạy đã điểm danh</span><strong>${st.completedCount}</strong></div>
    <div class="legend-row"><span>Buổi học viên vắng mặt</span><strong>${st.absentCount}</strong></div>
    <div style="margin-top:14px">
      <a href="attendance.html" class="btn btn-sm">Đi tới Điểm danh thực hành →</a>
    </div>`;

  const vCount = { available: 0, in_use: 0, maintenance: 0 };
  vehicles.forEach((v) => (vCount[v.status] = (vCount[v.status] || 0) + 1));
  document.getElementById("vehicle-box").innerHTML = `
    <div class="legend-row"><span>Sẵn sàng</span><strong>${vCount.available}</strong></div>
    <div class="legend-row"><span>Đang sử dụng</span><strong>${vCount.in_use}</strong></div>
    <div class="legend-row"><span>Đang bảo dưỡng</span><strong>${vCount.maintenance}</strong></div>`;

  renderTodayTable(todayList);
}

if (user) {
  (user.role === "instructor" ? loadInstructorDashboard() : loadAdminDashboard()).catch(handleAdminError);
}
