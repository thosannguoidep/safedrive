// ===== Header / Footer chuẩn Product UI cho Cổng Học viên (kèm Popover Tài khoản & Đăng xuất an toàn) =====
function getInitials(name) {
  const parts = String(name || "HV").trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const BRAND_SVG = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/><path d="M12 3v6.5M4.2 16.5l5.6-3.2M19.8 16.5l-5.6-3.2"/></svg>`;
const CART_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>`;
const MENU_SVG = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="18" y2="18"/></svg>`;
const CHEVRON_SVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>`;
const CAL_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="4" rx="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/></svg>`;
const USER_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`;
const LOGOUT_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/></svg>`;

const PROVIDER_NAMES = { google: "Google", apple: "Apple ID", facebook: "Facebook", local: "Học viên" };

function renderHeader() {
  const el = document.getElementById("site-header");
  if (!el) return;
  const user = Session.getUser();
  const isStudent = Cart.isStudentLoggedIn();
  const isStaff = user && ["admin", "instructor", "auditor"].includes(user.role);
  const page = location.pathname.split("/").pop() || "index.html";
  const active = (p) => (page === p ? "active" : "");

  let authHtml = "";
  if (isStudent) {
    const subInfo = user.phone || user.email || "Tài khoản Học viên";
    const providerTag = PROVIDER_NAMES[user.auth_provider] || "Học viên";
    const avatarHtml = user.avatar
      ? `<img src="${escapeHtml(user.avatar)}" alt="" class="avatar-circle" style="object-fit:cover" referrerpolicy="no-referrer">`
      : `<span class="avatar-circle">${escapeHtml(getInitials(user.full_name))}</span>`;
    authHtml = `
      <a href="my-schedule.html" class="nav-link ${active("my-schedule.html")}">Lịch học & Tiến độ</a>
      <span class="nav-divider"></span>
      <div class="user-menu-wrap" id="user-menu-wrap">
        <button type="button" class="user-menu-trigger" id="user-menu-btn" aria-expanded="false">
          ${avatarHtml}
          <span>${escapeHtml(user.full_name)}</span>
          ${CHEVRON_SVG}
        </button>
        <div class="user-dropdown" id="user-dropdown">
          <div class="user-dropdown-head">
            <strong>${escapeHtml(user.full_name)}</strong>
            <span>${escapeHtml(subInfo)} · ${escapeHtml(providerTag)}</span>
          </div>
          <a href="my-schedule.html">${CAL_SVG}<span>Lịch học & Biên lai học phí</span></a>
          <a href="my-schedule.html#profile">${USER_SVG}<span>Hồ sơ & Đổi mật khẩu</span></a>
          <a href="cart.html">${CART_SVG}<span>Giỏ đăng ký khóa học</span></a>
          <div class="dropdown-sep"></div>
          <button type="button" id="logout-btn" class="dropdown-logout">${LOGOUT_SVG}<span>Đăng xuất tài khoản</span></button>
        </div>
      </div>`;
  } else if (isStaff) {
    const staffHome = user.role === "auditor" ? "admin/audit.html" : "admin/dashboard.html";
    authHtml = `
      <span class="nav-divider"></span>
      <a href="${staffHome}" class="btn btn-outline">Cổng nội bộ →</a>
      <a href="login.html" class="btn">Đăng nhập Học viên</a>`;
  } else {
    authHtml = `
      <span class="nav-divider"></span>
      <a href="login.html" class="btn btn-outline">Đăng nhập</a>
      <a href="register.html" class="btn">Đăng ký ngay</a>`;
  }

  el.innerHTML = `
    <header class="site-header">
      <div class="container">
        <a href="index.html" class="logo">
          <span class="logo-mark">${BRAND_SVG}</span>
          <div>Safe<span>Drive</span></div>
        </a>
        <button class="menu-toggle" id="menu-toggle" aria-label="Mở menu">${MENU_SVG}</button>
        <nav class="nav" id="site-nav">
          <a href="index.html" class="nav-link ${active("index.html")}">Trang chủ</a>
          <a href="courses.html" class="nav-link ${active("courses.html")}">Khóa đào tạo</a>
          <a href="contact.html" class="nav-link ${active("contact.html")}">Tư vấn</a>
          <a href="cart.html" id="nav-cart-link" class="cart-link ${active("cart.html")}">
            ${CART_SVG}
            <span>Giỏ đăng ký</span>
            ${isStudent ? '<span class="cart-badge" id="cart-badge">0</span>' : ""}
          </a>
          ${authHtml}
        </nav>
      </div>
    </header>`;

  const toggle = document.getElementById("menu-toggle");
  const nav = document.getElementById("site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", () => nav.classList.toggle("open"));
  }

  const cartLink = document.getElementById("nav-cart-link");
  if (cartLink) {
    cartLink.addEventListener("click", (e) => {
      if (!Cart.isStudentLoggedIn()) {
        e.preventDefault();
        Cart.requireStudentAuth({ redirect: "cart.html", notice: "cart" });
      }
    });
  }

  const menuBtn = document.getElementById("user-menu-btn");
  const dropdown = document.getElementById("user-dropdown");
  const menuWrap = document.getElementById("user-menu-wrap");
  if (menuBtn && dropdown && menuWrap) {
    menuBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      dropdown.classList.toggle("open");
    });
    document.addEventListener("click", (e) => {
      if (!menuWrap.contains(e.target)) dropdown.classList.remove("open");
    });
  }

  const logout = document.getElementById("logout-btn");
  if (logout) {
    logout.addEventListener("click", (e) => {
      e.preventDefault();
      if (dropdown) dropdown.classList.remove("open");
      confirmLogout({ redirectUrl: "login.html", isStaff: false });
    });
  }
  window.updateCartBadge();
}

window.updateCartBadge = function () {
  const badge = document.getElementById("cart-badge");
  if (badge) badge.textContent = Cart.get().length;
};

function renderFooter() {
  const el = document.getElementById("site-footer");
  if (!el) return;
  el.innerHTML = `
    <footer class="site-footer">
      <div class="container">
        <div class="footer-grid">
          <div class="footer-brand">
            <a href="index.html" class="logo">
              <span class="logo-mark">${BRAND_SVG}</span>
              <div>Safe<span>Drive</span></div>
            </a>
            <p>Trung tâm đào tạo & sát hạch lái xe ô tô tiêu chuẩn hiện đại. Minh bạch học phí, theo dõi lịch thực hành và giờ lái trực tuyến 24/7.</p>
          </div>
          <div class="footer-col">
            <h4>Khóa đào tạo</h4>
            <ul class="footer-links">
              <li><a href="courses.html">Hạng B1 — Số tự động</a></li>
              <li><a href="courses.html">Hạng B2 — Số sàn chuyên nghiệp</a></li>
              <li><a href="courses.html">Hạng C — Xe tải vận tải</a></li>
            </ul>
          </div>
          <div class="footer-col">
            <h4>Dành cho Học viên</h4>
            <ul class="footer-links">
              <li><a href="courses.html">Danh sách khóa đào tạo</a></li>
              <li><a href="my-schedule.html" data-require-student="my-schedule.html">Tra cứu lịch học & công nợ</a></li>
              <li><a href="cart.html" data-require-student="cart.html">Giỏ đăng ký khóa học</a></li>
              <li><a href="contact.html">Gửi yêu cầu tư vấn</a></li>
            </ul>
          </div>
          <div class="footer-col">
            <h4>Thông tin liên hệ</h4>
            <ul class="footer-links">
              <li>Hotline: <strong style="color:#fff">0900 000 000</strong></li>
              <li>Email: contact@safedrive.vn</li>
              <li>Sân tập: Hải Phòng, Việt Nam</li>
              <li>Giờ làm việc: 07:30 – 17:30 (T2 – CN)</li>
            </ul>
          </div>
        </div>
        <div class="footer-bottom">
          <span>© 2026 SafeDrive Driving Academy. Bảo lưu mọi quyền.</span>
          <span>Hệ thống quản lý đào tạo & đối soát học phí trực tuyến</span>
        </div>
      </div>
    </footer>`;

  el.querySelectorAll("[data-require-student]").forEach((link) => {
    link.addEventListener("click", (e) => {
      if (!Cart.isStudentLoggedIn()) {
        e.preventDefault();
        const target = link.dataset.requireStudent;
        Cart.requireStudentAuth({
          redirect: target,
          notice: target === "cart.html" ? "cart" : "schedule",
        });
      }
    });
  });

  // Cử chỉ bí mật dự phòng cho thiết bị cảm ứng (chạm nhanh 5 lần vào biểu tượng logo dưới Footer)
  const footerMark = el.querySelector(".footer-brand .logo-mark");
  if (footerMark) {
    let tapCount = 0;
    let tapTimer = null;
    footerMark.addEventListener("click", (e) => {
      tapCount += 1;
      clearTimeout(tapTimer);
      if (tapCount >= 5) {
        e.preventDefault();
        e.stopPropagation();
        tapCount = 0;
        triggerStaffSecurityPortal();
        return;
      }
      tapTimer = setTimeout(() => {
        tapCount = 0;
      }, 1600);
    });
  }
}

// ===== Cổng Bảo mật Nội bộ kích hoạt bằng Phím tắt bí mật (Ctrl + Alt + A / Alt + Shift + A) =====
function triggerStaffSecurityPortal() {
  try {
    sessionStorage.setItem("sd_staff_gate_unlocked", "1");
  } catch (e) {
    // ignore
  }

  const user = Session.getUser();
  if (user && ["admin", "instructor", "auditor"].includes(user.role)) {
    location.href = user.role === "auditor" ? "admin/audit.html" : "admin/dashboard.html";
    return;
  }

  let modal = document.getElementById("staff-security-modal");
  if (modal && modal.classList.contains("open")) {
    modal.classList.remove("open");
    return;
  }

  if (!modal) {
    modal = document.createElement("div");
    modal.id = "staff-security-modal";
    modal.className = "modal";
    modal.innerHTML = `
      <div class="modal-box staff-vault-box" role="dialog" aria-modal="true" aria-labelledby="staff-vault-title">
        <div class="staff-vault-banner">
          <div class="staff-vault-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
              <rect x="9" y="10" width="6" height="5" rx="1"/>
              <path d="M10 10V8.5a2 2 0 1 1 4 0V10"/>
            </svg>
          </div>
          <div>
            <div class="staff-vault-kicker">CỔNG BẢO MẬT NỘI BỘ</div>
            <h3 id="staff-vault-title">Xác thực Điều hành SafeDrive</h3>
          </div>
          <button type="button" class="staff-vault-close" id="staff-vault-close" aria-label="Đóng">✕</button>
        </div>

        <form id="staff-vault-form" class="staff-vault-body" novalidate>
          <p class="staff-vault-desc">
            Khu vực giới hạn cho <strong>Quản trị viên</strong>, <strong>Giảng viên</strong> và <strong>Kiểm toán viên</strong>. Nhập tài khoản nội bộ để vào thẳng bảng điều khiển.
          </p>

          <div class="form-group">
            <label for="staff-vault-user">Tên đăng nhập nội bộ</label>
            <input type="text" id="staff-vault-user" placeholder="Nhập mã nhân sự / tên đăng nhập" autocomplete="username">
          </div>

          <div class="form-group">
            <label for="staff-vault-pass">Mật khẩu</label>
            <div class="pw-field">
              <input type="password" id="staff-vault-pass" placeholder="Nhập mật khẩu bảo mật" autocomplete="current-password">
              <button type="button" class="pw-toggle" id="staff-vault-pw-toggle" aria-label="Hiện/ẩn mật khẩu">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
              </button>
            </div>
          </div>

          <div class="error-text" id="staff-vault-error"></div>

          <button type="submit" class="btn btn-block" style="padding:11px" id="staff-vault-submit">
            Xác thực &amp; Mở Cổng điều hành
          </button>

          <div class="staff-vault-foot">
            <a href="admin/login.html">Mở trang cổng nội bộ riêng →</a>
            <span>Nhấn <kbd>Esc</kbd> để đóng</span>
          </div>
        </form>
      </div>`;
    document.body.appendChild(modal);

    const closeVault = () => {
      modal.classList.remove("open");
      document.getElementById("staff-vault-pass").value = "";
      document.getElementById("staff-vault-error").textContent = "";
    };

    document.getElementById("staff-vault-close").addEventListener("click", closeVault);
    document.getElementById("staff-vault-pw-toggle").addEventListener("click", () => {
      const pwInput = document.getElementById("staff-vault-pass");
      pwInput.type = pwInput.type === "password" ? "text" : "password";
    });

    document.getElementById("staff-vault-form").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const errEl = document.getElementById("staff-vault-error");
      errEl.textContent = "";
      const username = document.getElementById("staff-vault-user").value.trim();
      const password = document.getElementById("staff-vault-pass").value;
      if (!username || !password) {
        errEl.textContent = "Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu nội bộ";
        return;
      }
      const btn = document.getElementById("staff-vault-submit");
      btn.disabled = true;
      btn.textContent = "Đang xác thực bảo mật...";
      try {
        const data = await api("/auth/staff-login", { method: "POST", body: { username, password } });
        Session.save(data.token, data.user);
        location.href = data.user.role === "auditor" ? "admin/audit.html" : "admin/dashboard.html";
      } catch (err) {
        errEl.textContent = err.message || "Xác thực thất bại";
        btn.disabled = false;
        btn.textContent = "Xác thực & Mở Cổng điều hành";
      }
    });
  }

  document.getElementById("staff-vault-pass").value = "";
  document.getElementById("staff-vault-error").textContent = "";
  modal.classList.add("open");
  setTimeout(() => {
    const userField = document.getElementById("staff-vault-user");
    if (userField) userField.focus();
  }, 60);
}

document.addEventListener("keydown", (e) => {
  if (typeof isStaffSecurityShortcut === "function" && isStaffSecurityShortcut(e)) {
    e.preventDefault();
    triggerStaffSecurityPortal();
  }
});

document.addEventListener("DOMContentLoaded", () => {
  renderHeader();
  renderFooter();
  try {
    const flash = sessionStorage.getItem("sd_flash_toast");
    if (flash) {
      sessionStorage.removeItem("sd_flash_toast");
      toast(flash, "success");
    }
  } catch (e) {
    // ignore
  }
});
