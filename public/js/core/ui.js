// Tiện ích giao diện dùng chung: thông báo Toast, điều khiển Modal & Hộp thoại Đăng xuất an toàn
function toast(message, type) {
  let el = document.getElementById("toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "toast";
    el.className = "toast";
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.className = "toast show " + (type || "");
  clearTimeout(el._t);
  el._t = setTimeout(() => {
    el.className = "toast";
  }, 2800);
}

function openModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add("open");
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove("open");
}

// Nhận diện tổ hợp phím tắt bảo mật nội bộ: Ctrl + Alt + A (hoặc Cmd + Alt + A trên Mac, dự phòng Alt + Shift + A)
function isStaffSecurityShortcut(e) {
  if (!e) return false;
  const isKeyA = e.code === "KeyA" || (typeof e.key === "string" && e.key.toLowerCase() === "a");
  if (!isKeyA) return false;
  const ctrlAlt = (e.ctrlKey || e.metaKey) && e.altKey && !e.shiftKey;
  const altShift = e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey;
  return ctrlAlt || altShift;
}

// Hộp thoại xác nhận Đăng xuất đồng bộ cho cả Cổng Học viên và Cổng Quản trị
function confirmLogout(options = {}) {
  const redirectUrl = options.redirectUrl || "index.html";
  const user = typeof Session !== "undefined" ? Session.getUser() : null;
  const displayName = user && user.full_name ? user.full_name : "tài khoản hiện tại";
  const desc = options.isStaff
    ? `Kết thúc phiên làm việc nội bộ của ${displayName}. Bạn sẽ cần đăng nhập lại để truy cập cổng điều hành.`
    : `Kết thúc phiên đăng nhập của ${displayName}. Giỏ đăng ký và tiến độ học tập của bạn vẫn được lưu an toàn.`;

  let modal = document.getElementById("logout-confirm-modal");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "logout-confirm-modal";
    modal.className = "modal";
    modal.innerHTML = `
      <div class="modal-box logout-dialog-box">
        <div class="logout-icon-badge">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
            <polyline points="16 17 21 12 16 7"/>
            <line x1="21" x2="9" y1="12" y2="12"/>
          </svg>
        </div>
        <h3>Đăng xuất tài khoản?</h3>
        <p id="logout-confirm-desc"></p>
        <div class="logout-dialog-actions">
          <button type="button" class="btn btn-light" id="logout-cancel-btn">Ở lại</button>
          <button type="button" class="btn btn-danger" id="logout-proceed-btn">Đăng xuất</button>
        </div>
      </div>`;
    document.body.appendChild(modal);

    document.getElementById("logout-cancel-btn").addEventListener("click", () => {
      modal.classList.remove("open");
    });
  }

  document.getElementById("logout-confirm-desc").textContent = desc;

  const proceedBtn = document.getElementById("logout-proceed-btn");
  const freshProceed = proceedBtn.cloneNode(true);
  proceedBtn.parentNode.replaceChild(freshProceed, proceedBtn);
  freshProceed.addEventListener("click", () => {
    if (typeof Session !== "undefined") Session.clear();
    try {
      sessionStorage.setItem("sd_flash_toast", "Đã đăng xuất tài khoản an toàn");
      if (options.isStaff) {
        sessionStorage.setItem("sd_staff_gate_unlocked", "1");
      }
    } catch (e) {
      // ignore
    }
    location.href = redirectUrl;
  });

  modal.classList.add("open");
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    document.querySelectorAll(".modal.open").forEach((m) => m.classList.remove("open"));
    document.querySelectorAll(".user-dropdown.open").forEach((d) => d.classList.remove("open"));
  }
});

document.addEventListener("click", (e) => {
  if (e.target && e.target.classList && e.target.classList.contains("modal")) {
    e.target.classList.remove("open");
  }
});
