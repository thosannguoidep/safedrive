const statusText = {
  pending: '<span class="badge badge-warn">Chờ xử lý</span>',
  confirmed: '<span class="badge badge-success">Đã xác nhận</span>',
  completed: '<span class="badge badge-success">Hoàn thành</span>',
  cancelled: '<span class="badge badge-danger">Đã hủy</span>',
};
const scheduleStatus = {
  scheduled: '<span class="badge badge-warn">Sắp diễn ra</span>',
  completed: '<span class="badge badge-success">Đã học</span>',
  absent: '<span class="badge badge-danger">Vắng mặt</span>',
  cancelled: '<span class="badge badge-danger">Đã hủy</span>',
};
const resultText = {
  in_progress: "Đang học",
  passed: "Đã đạt",
  failed: "Chưa đạt",
};

let currentEnrollments = [];

async function openPaymentReceipts(enrollmentId) {
  const enroll = currentEnrollments.find((x) => x._id === enrollmentId);
  document.getElementById("ph-course-name").innerHTML = enroll && enroll.course_id
    ? `Khóa học: <strong>${escapeHtml(enroll.course_id.name)}</strong> · Đã đóng <strong>${formatMoney(enroll.paid_amount)}</strong> / ${formatMoney(enroll.total_fee)}`
    : "";
  const body = document.getElementById("ph-body");
  body.innerHTML = '<div class="empty">Đang tải biên lai...</div>';
  openModal("pay-hist-modal");

  try {
    const list = await api("/enrollments/" + enrollmentId + "/payments");
    if (!list.length) {
      body.innerHTML = '<div class="empty">Chưa phát sinh đợt đóng học phí nào cho khóa này.</div>';
      return;
    }
    body.innerHTML =
      '<div class="table-wrap"><table class="data"><tr><th>Ngày thu</th><th>Số tiền</th><th>Hình thức</th><th>Người thu</th><th>Ghi chú</th></tr>' +
      list
        .map(
          (p) => `<tr>
            <td>${formatDate(p.paid_date)}</td>
            <td><strong>${formatMoney(p.amount)}</strong></td>
            <td>${p.payment_method === "cash" ? "Tiền mặt" : "Chuyển khoản"}</td>
            <td>${escapeHtml(p.collected_by ? p.collected_by.full_name : "Hệ thống")}</td>
            <td>${escapeHtml(p.note || "-")}</td>
          </tr>`
        )
        .join("") +
      "</table></div>";
  } catch (err) {
    body.innerHTML = '<div class="empty">' + escapeHtml(err.message) + "</div>";
  }
}

document.getElementById("ph-close").addEventListener("click", () => closeModal("pay-hist-modal"));
const sqrCloseBtn = document.getElementById("sqr-close");
if (sqrCloseBtn) sqrCloseBtn.addEventListener("click", () => closeModal("student-qr-modal"));

document.addEventListener("click", (ev) => {
  const copyBtn = ev.target && ev.target.closest ? ev.target.closest("[data-copy-text]") : null;
  if (!copyBtn) return;
  const txt = copyBtn.dataset.copyText || "";
  if (navigator.clipboard && txt) {
    navigator.clipboard.writeText(txt).then(() => toast("Đã sao chép: " + txt, "success"));
  }
});

function openStudentQrModal(enrollmentId) {
  const enroll = currentEnrollments.find((x) => x._id === enrollmentId);
  if (!enroll) return;
  const user = Cart.getStudent() || {};
  const debt = Math.max(0, (enroll.total_fee || 0) - (enroll.paid_amount || 0));
  const suggestDeposit = enroll.paid_amount === 0 ? Math.round((enroll.total_fee * 0.4) / 100000) * 100000 : debt;
  const codeShort = "SD-" + String(enroll._id || "").slice(-6).toUpperCase();
  const memo = `${codeShort} ${user.phone || user.full_name || "HOCVIEN"}`.trim();

  document.getElementById("sqr-body").innerHTML = `
    <p style="font-size:13.5px;color:var(--text-secondary);margin-bottom:12px">
      Khóa đào tạo: <strong>${escapeHtml(enroll.course_id ? enroll.course_id.name : "")}</strong>
    </p>
    <div class="vietqr-guide-box" style="grid-template-columns:1fr;justify-items:center;text-align:center;padding:18px">
      <img src="images/vietqr-techcombank.jpg" alt="Mã VietQR Techcombank NGUYEN QUOC HUNG" class="vietqr-img" style="width:196px;height:auto;max-height:230px">
      <div class="vietqr-meta" style="width:100%;text-align:left;margin-top:6px">
        <div style="font-size:12px;font-weight:800;color:#dc2626;margin-bottom:4px;text-align:center">TECHCOMBANK · VIETQR NAPAS 247</div>
        <div style="display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px dashed #bfdbfe">
          <span>Chủ tài khoản</span><strong>NGUYEN QUOC HUNG</strong>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;padding:5px 0;border-bottom:1px dashed #bfdbfe">
          <span>Số tài khoản</span>
          <span><strong>1903 8213 6830 10</strong> <button type="button" class="copy-mini-btn" data-copy-text="19038213683010">Sao chép</button></span>
        </div>
        ${
          enroll.paid_amount === 0
            ? `<div style="display:flex;justify-content:space-between;padding:5px 0;border-bottom:1px dashed #bfdbfe">
                <span>Đóng đợt 1 (40% giữ suất)</span><strong style="color:var(--accent-dark)">${formatMoney(suggestDeposit)}</strong>
               </div>`
            : ""
        }
        <div style="display:flex;justify-content:space-between;padding:5px 0;border-bottom:1px dashed #bfdbfe">
          <span>Tổng học phí còn lại</span><strong style="color:var(--primary)">${formatMoney(debt)}</strong>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;padding:5px 0">
          <span>Nội dung CK</span>
          <span><code>${escapeHtml(memo)}</code> <button type="button" class="copy-mini-btn" data-copy-text="${escapeHtml(memo)}">Sao chép</button></span>
        </div>
      </div>
    </div>
    <p style="font-size:12.5px;color:var(--muted);line-height:1.55">
      Sau khi chuyển khoản, bộ phận Kế toán SafeDrive sẽ đối chiếu và cập nhật biên lai điện tử lên hồ sơ của bạn trong giờ làm việc.
    </p>`;
  openModal("student-qr-modal");
}

async function init() {
  if (!Cart.requireStudentAuth({ redirect: "my-schedule.html", notice: "schedule" })) {
    return;
  }
  const user = Cart.getStudent();

  try {
    const [enrollments, schedules, progress] = await Promise.all([
      api("/enrollments/me"),
      api("/schedules/me"),
      api("/attendance/progress/" + user.id),
    ]);
    currentEnrollments = enrollments;

    // 1. Khóa học đã đăng ký + công nợ + Biên lai đóng tiền + Hủy đơn chờ xử lý
    const eTable = document.getElementById("enroll-table");
    if (!enrollments.length) {
      eTable.innerHTML =
        '<tr><td colspan="7" class="empty">Bạn chưa đăng ký khóa học nào. <a href="courses.html">Xem khóa học</a></td></tr>';
    } else {
      eTable.innerHTML =
        "<tr><th>Khóa đào tạo</th><th>Học phí chính thức</th><th>Đã đóng</th><th>Còn lại</th><th>Trạng thái</th><th>Kết quả</th><th>Thao tác</th></tr>" +
        enrollments
          .map((e) => {
            const debt = e.status === "cancelled" ? 0 : Math.max(0, e.total_fee - e.paid_amount);
            const canCancel = e.status === "pending" && e.paid_amount === 0;
            const discountTag =
              e.discount_amount > 0
                ? `<div style="font-size:11.5px;color:var(--success);font-weight:600;margin-top:2px">Ưu đãi ${escapeHtml(e.discount_code || "")}: -${formatMoney(e.discount_amount)}</div>`
                : "";
            return `<tr>
              <td><strong>${escapeHtml(e.course_id ? e.course_id.name : "")}</strong>${discountTag}</td>
              <td>${formatMoney(e.total_fee)}</td>
              <td>${formatMoney(e.paid_amount)}</td>
              <td>${debt > 0 ? '<strong style="color:var(--accent-dark)">' + formatMoney(debt) + "</strong>" : '<span style="color:var(--success);font-weight:600">Đã hoàn tất</span>'}</td>
              <td>${statusText[e.status] || escapeHtml(e.status)}</td>
              <td>${e.status === "cancelled" ? "-" : resultText[e.result] || ""}</td>
              <td style="white-space:nowrap">
                ${debt > 0 && e.status !== "cancelled" ? `<button class="btn btn-primary btn-sm" data-pay-qr="${e._id}">Đóng học phí (QR)</button>` : ""}
                <button class="btn btn-light btn-sm" data-receipts="${e._id}">Biên lai</button>
                ${
                  canCancel
                    ? `<button class="btn btn-light btn-sm" style="color:var(--danger)" data-cancel-enroll="${e._id}">Hủy hồ sơ</button>`
                    : ""
                }
              </td>
            </tr>`;
          })
          .join("");

      eTable.querySelectorAll("[data-pay-qr]").forEach((btn) => {
        btn.addEventListener("click", () => openStudentQrModal(btn.dataset.payQr));
      });
      eTable.querySelectorAll("[data-receipts]").forEach((btn) => {
        btn.addEventListener("click", () => openPaymentReceipts(btn.dataset.receipts));
      });

      eTable.querySelectorAll("[data-cancel-enroll]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          if (!confirm("Bạn chắc chắn muốn hủy đơn đăng ký khóa học này?")) return;
          try {
            await api("/enrollments/" + btn.dataset.cancelEnroll + "/cancel", { method: "PUT" });
            toast("Đã hủy đơn đăng ký", "success");
            init();
          } catch (err) {
            toast(err.message, "error");
          }
        });
      });
    }

    // 2. Tiến độ giờ thực hành tách riêng theo từng khóa học đang theo học
    const active = enrollments.filter((e) => e.course_id && e.status !== "cancelled");
    const hoursMap = progress.hours_by_course || {};
    const pBox = document.getElementById("progress-box");

    if (!active.length) {
      pBox.innerHTML = '<div class="empty">Chưa có khóa học đang theo học để theo dõi tiến độ.</div>';
    } else {
      pBox.innerHTML = active
        .map((e) => {
          const cid = String(e.course_id._id);
          const reqHours = Number(e.course_id.practice_hours) || 0;
          const doneHours = Number(hoursMap[cid] || 0);
          const pct = reqHours ? Math.min(100, Math.round((doneHours / reqHours) * 100)) : 0;
          return `
            <div style="margin-bottom:14px">
              <div style="display:flex;justify-content:space-between;font-size:14px">
                <strong>${escapeHtml(e.course_id.name)}</strong>
                <span>Đã học <strong>${doneHours}</strong> / ${reqHours} giờ (${pct}%)</span>
              </div>
              <div class="progress"><div class="progress-bar" style="width:${pct}%"></div></div>
            </div>`;
        })
        .join("");
    }

    // 3. Lịch học thực hành + Nhận xét buổi tập từ Giáo viên
    const logNoteBySchedule = new Map();
    for (const l of progress.logs || []) {
      const sid = l.schedule_id ? String(l.schedule_id._id || l.schedule_id) : "";
      if (sid && l.note) logNoteBySchedule.set(sid, l.note);
    }

    const sTable = document.getElementById("schedule-table");
    if (!schedules.length) {
      sTable.innerHTML = '<tr><td colspan="7" class="empty">Chưa có lịch học thực hành nào được xếp.</td></tr>';
    } else {
      sTable.innerHTML =
        "<tr><th>Ngày</th><th>Giờ</th><th>Khóa học</th><th>Giáo viên</th><th>Xe</th><th>Trạng thái</th><th>Nhận xét / Ghi chú</th></tr>" +
        schedules
          .map((s) => {
            const note = logNoteBySchedule.get(String(s._id)) || s.note || "-";
            return `<tr>
              <td>${formatDate(s.date)}</td>
              <td>${escapeHtml(s.start_time)} - ${escapeHtml(s.end_time)}</td>
              <td>${escapeHtml(s.course_id ? s.course_id.name : "")}</td>
              <td>${escapeHtml(s.instructor_id ? s.instructor_id.full_name : "")}</td>
              <td>${escapeHtml(s.vehicle_id ? s.vehicle_id.plate_number : "-")}</td>
              <td>${scheduleStatus[s.status] || escapeHtml(s.status)}</td>
              <td>${escapeHtml(note)}</td>
            </tr>`;
          })
          .join("");
    }

    // 4. Lịch thi của các khóa đang theo học
    const courseIds = [...new Set(active.map((e) => e.course_id._id))];
    const examLists = await Promise.all(courseIds.map((id) => api("/exams?course_id=" + id)));
    const exams = examLists.flat();
    const xTable = document.getElementById("exam-table");
    if (!exams.length) {
      xTable.innerHTML = '<tr><td colspan="4" class="empty">Chưa có lịch thi nào cho khóa học của bạn.</td></tr>';
    } else {
      xTable.innerHTML =
        "<tr><th>Khóa học</th><th>Loại thi</th><th>Ngày thi</th><th>Địa điểm</th></tr>" +
        exams
          .map(
            (x) => `<tr>
            <td>${escapeHtml(x.course_id ? x.course_id.name : "")}</td>
            <td>${x.exam_type === "theory" ? "Lý thuyết" : "Sát hạch thực hành"}</td>
            <td>${formatDate(x.exam_date)}</td>
            <td>${escapeHtml(x.location)}</td>
          </tr>`
          )
          .join("");
    }
  } catch (err) {
    toast(err.message, "error");
    if (err.status === 401) {
      Session.clear();
      location.href = "login.html?redirect=my-schedule.html";
    }
  }
}

let studentHasPassword = true;

// ===== Modal cập nhật hồ sơ cá nhân =====
document.getElementById("open-profile-btn").addEventListener("click", async () => {
  document.getElementById("pf-error").textContent = "";
  document.getElementById("pf-cur-pw").value = "";
  document.getElementById("pf-new-pw").value = "";
  try {
    const me = await api("/auth/me");
    studentHasPassword = me.has_password !== false;
    document.getElementById("pf-cur-pw").disabled = !studentHasPassword;
    document.getElementById("pf-cur-pw").placeholder = studentHasPassword ? "" : "Chưa đặt mật khẩu (Tài khoản MXH)";
    document.getElementById("pf-name").value = me.full_name || "";
    document.getElementById("pf-phone").value = me.phone || "";
    document.getElementById("pf-cccd").value = me.id_card_no || "";
    document.getElementById("pf-email").value = me.email || "";
    document.getElementById("pf-address").value = me.address || "";
    openModal("profile-modal");
  } catch (err) {
    toast(err.message, "error");
  }
});

document.getElementById("pf-cancel").addEventListener("click", () => closeModal("profile-modal"));

document.getElementById("pf-save").addEventListener("click", async () => {
  const errEl = document.getElementById("pf-error");
  errEl.textContent = "";
  const full_name = document.getElementById("pf-name").value.trim();
  const id_card_no = document.getElementById("pf-cccd").value.trim();
  const email = document.getElementById("pf-email").value.trim();
  const address = document.getElementById("pf-address").value.trim();
  const current_password = document.getElementById("pf-cur-pw").value;
  const password = document.getElementById("pf-new-pw").value;

  if (!full_name) {
    errEl.textContent = "Họ và tên không được để trống";
    return;
  }
  if (password) {
    if (studentHasPassword && !current_password) {
      errEl.textContent = "Vui lòng nhập mật khẩu hiện tại để đổi mật khẩu mới";
      return;
    }
    if (password.length < 6) {
      errEl.textContent = "Mật khẩu mới phải có ít nhất 6 ký tự";
      return;
    }
  }

  const body = { full_name, id_card_no, email, address };
  if (password) {
    body.current_password = current_password;
    body.password = password;
  }

  try {
    const updated = await api("/students/me", { method: "PUT", body });
    const cur = Session.getUser();
    Session.save(Session.getToken(), { ...cur, full_name: updated.full_name });
    if (typeof renderHeader === "function") renderHeader();
    closeModal("profile-modal");
    toast("Đã cập nhật hồ sơ cá nhân", "success");
  } catch (err) {
    errEl.textContent = err.message;
  }
});

init().then(() => {
  if (location.hash === "#profile") {
    document.getElementById("open-profile-btn").click();
  }
});
