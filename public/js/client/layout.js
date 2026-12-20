// ===== Header / Footer chuẩn Product UI cho Cổng Học viên (kèm Popover Tài khoản & Đăng xuất an toàn) =====
function getInitials(name) {
  const parts = String(name || "HV").trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const BRAND_SVG = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/><path d="M12 3v6.5M4.2 16.5l5.6-3.2M19.8 16.5l-5.6-3.2"/></svg>`;
const CART_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect width="8" height="4" x="8" y="2" rx="1"/><path d="m9 14 2 2 4-4"/></svg>`;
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
  const isStaff = user && ["admin", "instructor", "accountant"].includes(user.role);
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
          <a href="my-schedule.html">${CAL_SVG}<span>Lịch học &amp; Biên lai học phí</span></a>
          <a href="my-schedule.html#profile">${USER_SVG}<span>Hồ sơ &amp; Đổi mật khẩu</span></a>
          <a href="cart.html">${CART_SVG}<span>Hồ sơ đăng ký khóa học</span></a>
          <div class="dropdown-sep"></div>
          <button type="button" id="logout-btn" class="dropdown-logout">${LOGOUT_SVG}<span>Đăng xuất tài khoản</span></button>
        </div>
      </div>`;
  } else if (isStaff) {
    const staffHome = user.role === "accountant" ? "admin/audit.html" : "admin/dashboard.html";
    authHtml = `
      <span class="nav-divider"></span>
      <a href="${staffHome}" class="btn btn-outline">Cổng nội bộ →</a>
      <a href="login.html" class="btn">Đăng nhập Học viên</a>`;
  } else {
    authHtml = `
      <span class="nav-divider"></span>
      <a href="login.html" class="btn btn-outline">Đăng nhập</a>
      <a href="register.html" class="btn">Tạo tài khoản</a>`;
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
            <span>Hồ sơ đăng ký</span>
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
              <li><a href="courses.html?license=B1">Hạng B1 — Số tự động gia đình</a></li>
              <li><a href="courses.html?license=B2">Hạng B2 — Số sàn &amp; tự động</a></li>
              <li><a href="courses.html?license=C">Hạng C — Xe tải vận tải</a></li>
            </ul>
          </div>
          <div class="footer-col">
            <h4>Dành cho Học viên</h4>
            <ul class="footer-links">
              <li><a href="courses.html">Bảng học phí trọn gói</a></li>
              <li><a href="my-schedule.html" data-require-student="my-schedule.html">Theo dõi lịch học &amp; học phí</a></li>
              <li><a href="cart.html" data-require-student="cart.html">Hồ sơ đăng ký khóa học</a></li>
              <li><a href="#" data-open-privacy="1">Chính sách bảo mật dữ liệu</a></li>
            </ul>
          </div>
          <div class="footer-col">
            <h4>Văn phòng tuyển sinh</h4>
            <ul class="footer-links">
              <li>Hotline: <a href="tel:0904128688" style="color:#fff;font-weight:700">0904 128 688</a></li>
              <li>Email: tuyensinh@safedrive.edu.vn</li>
              <li>Địa chỉ: 268 Nguyễn Văn Linh, Lê Chân, Hải Phòng</li>
              <li>Tiếp nhận hồ sơ: 07:30 – 18:00 (T2 – CN)</li>
            </ul>
          </div>
        </div>
        <div class="footer-bottom">
          <span>© 2026 SafeDrive Driving Academy. Bảo lưu mọi quyền.</span>
          <span>Tuân thủ quy chuẩn đào tạo Bộ GTVT &amp; Nghị định 13/2023/NĐ-CP</span>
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
  if (user && ["admin", "instructor", "accountant"].includes(user.role)) {
    location.href = user.role === "accountant" ? "admin/audit.html" : "admin/dashboard.html";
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
            Khu vực giới hạn cho <strong>Quản trị viên</strong>, <strong>Giảng viên</strong> và <strong>Kế toán viên</strong>. Nhập tài khoản nội bộ để vào thẳng bảng điều khiển.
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
        location.href = data.user.role === "accountant" ? "admin/audit.html" : "admin/dashboard.html";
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

// ===== Chính sách Bảo vệ Dữ liệu Cá nhân (Tuân thủ Nghị định 13/2023/NĐ-CP) =====
window.openPrivacyPolicyModal = function () {
  let modal = document.getElementById("privacy-policy-modal");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "privacy-policy-modal";
    modal.className = "modal";
    modal.innerHTML = `
      <div class="modal-box" style="max-width:560px">
        <h3>Chính sách bảo vệ dữ liệu cá nhân</h3>
        <div style="font-size:13.5px;color:var(--text-secondary);line-height:1.7;max-height:58vh;overflow-y:auto;padding-right:4px">
          <p style="margin-bottom:10px">
            <strong>Trung tâm Đào tạo &amp; Sát hạch Lái xe SafeDrive</strong> cam kết bảo mật thông tin học viên theo quy định tại <strong>Nghị định 13/2023/NĐ-CP</strong> của Chính phủ về bảo vệ dữ liệu cá nhân:
          </p>
          <ul style="padding-left:18px;display:flex;flex-direction:column;gap:8px;margin-bottom:12px">
            <li><strong>Mục đích thu thập:</strong> Họ tên, số điện thoại, email và số CCCD chỉ được sử dụng để lập hồ sơ đào tạo, xếp lịch học thực hành DAT, đối soát biên lai học phí và đăng ký danh sách thi sát hạch GPLX với Sở GTVT.</li>
            <li><strong>Phạm vi lưu trữ &amp; bảo mật:</strong> Mật khẩu được băm một chiều (bcrypt), phiên đăng nhập bảo vệ bằng chữ ký số JWT và truyền tải qua giao thức mã hóa TLS.</li>
            <li><strong>Cam kết không chia sẻ:</strong> Tuyệt đối không bán, trao đổi hoặc tiết lộ thông tin học viên cho bất kỳ bên thứ ba thương mại nào.</li>
            <li><strong>Quyền của học viên:</strong> Bạn có quyền xem, chỉnh sửa hồ sơ cá nhân, tự hủy đơn đăng ký khi đang ở trạng thái chờ xử lý hoặc yêu cầu hỗ trợ xóa dữ liệu qua hotline <strong>0904 128 688</strong>.</li>
          </ul>
        </div>
        <div class="modal-actions">
          <button type="button" class="btn btn-primary" id="privacy-close-btn">Đã hiểu &amp; Đóng</button>
        </div>
      </div>`;
    document.body.appendChild(modal);
    document.getElementById("privacy-close-btn").addEventListener("click", () => {
      modal.classList.remove("open");
    });
  }
  modal.classList.add("open");
};

document.addEventListener("click", (e) => {
  const trigger = e.target && e.target.closest ? e.target.closest("[data-open-privacy]") : null;
  if (trigger) {
    e.preventDefault();
    window.openPrivacyPolicyModal();
  }
});

// ===== Cụm Nút Tư vấn Zalo & Gọi Hotline Nổi (Kênh chuyển đổi thực tế số 1 tại VN) =====
function renderFloatingSupport() {
  if (document.getElementById("floating-support")) return;
  const page = location.pathname.split("/").pop() || "index.html";
  if (page === "login.html" || page === "register.html" || page === "oauth-popup.html") return;

  const wrap = document.createElement("div");
  wrap.id = "floating-support";
  wrap.className = "floating-support";
  wrap.innerHTML = `
    <a href="contact.html" class="float-btn float-zalo" title="Nhắn Zalo / Gửi yêu cầu tư vấn lộ trình">
      <span class="float-zalo-badge">Zalo</span>
      <span class="float-label">Tư vấn chọn khóa</span>
    </a>
    <a href="tel:0904128688" class="float-btn float-call" title="Gọi trực tiếp Hotline Tuyển sinh 0904 128 688">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
      <span class="float-label">0904 128 688</span>
    </a>`;
  document.body.appendChild(wrap);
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
  renderFloatingSupport();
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
