// ===== Khung giao diện Cổng Quản trị & Tài chính Kế toán (Executive SaaS UI + Inline SVG Icons) =====
const ALL_STAFF = ["admin", "instructor"];

const ICONS = {
  brand: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/><path d="M12 3v6.5M4.2 16.5l5.6-3.2M19.8 16.5l-5.6-3.2"/></svg>`,
  menu: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="18" y2="18"/></svg>`,
  dashboard: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/></svg>`,
  courses: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>`,
  categories: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z"/><path d="M7 7h.01"/></svg>`,
  students: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>`,
  schedule: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="4" rx="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/></svg>`,
  attendance: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>`,
  exams: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" x2="8" y1="13" y2="13"/><line x1="16" x2="8" y1="17" y2="17"/></svg>`,
  vehicles: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg>`,
  contacts: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
  audit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>`,
  payments: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/></svg>`,
  expenses: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>`,
  payroll: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="12" x="2" y="6" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/></svg>`,
  reports: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><line x1="18" x2="18" y1="20" y2="10"/><line x1="12" x2="12" y1="20" y2="4"/><line x1="6" x2="6" y1="20" y2="14"/></svg>`,
  users: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  globe: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" x2="22" y1="12" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`,
  logout: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/></svg>`,
};

const ADMIN_GROUPS = [
  {
    title: "Điều hành",
    items: [
      { key: "dashboard", href: "dashboard.html", label: "Tổng quan", icon: ICONS.dashboard, roles: ["admin", "instructor"] },
      { key: "contacts", href: "contacts.html", label: "Tư vấn liên hệ", icon: ICONS.contacts, roles: ["admin"] },
    ],
  },
  {
    title: "Đào tạo & Sát hạch",
    items: [
      { key: "courses", href: "courses.html", label: "Khóa học", icon: ICONS.courses, roles: ["admin"] },
      { key: "categories", href: "categories.html", label: "Danh mục hạng bằng", icon: ICONS.categories, roles: ["admin"] },
      { key: "students", href: "students.html", label: "Học viên & Học phí", icon: ICONS.students, roles: ["admin"] },
      { key: "schedule", href: "schedule.html", label: "Lịch dạy thực hành", icon: ICONS.schedule, roles: ["admin", "instructor"] },
      { key: "attendance", href: "attendance.html", label: "Điểm danh thực hành", icon: ICONS.attendance, roles: ["admin", "instructor"] },
      { key: "exams", href: "exams.html", label: "Lịch thi sát hạch", icon: ICONS.exams, roles: ["admin", "instructor"] },
      { key: "vehicles", href: "vehicles.html", label: "Xe tập lái", icon: ICONS.vehicles, roles: ["admin", "instructor"] },
    ],
  },
  {
    title: "Tài chính & Kế toán",
    items: [
      { key: "audit", href: "audit.html", label: "Thu học phí & Công nợ", icon: ICONS.audit, roles: ["admin", "accountant"] },
      { key: "audit-payments", href: "audit-payments.html", label: "Sổ phiếu thu học phí", icon: ICONS.payments, roles: ["admin", "accountant"] },
      { key: "expenses", href: "expenses.html", label: "Bảo dưỡng & Vật tư", icon: ICONS.expenses, roles: ["admin", "accountant"] },
      { key: "payroll", href: "payroll.html", label: "Trả lương Giáo viên", icon: ICONS.payroll, roles: ["admin", "accountant"] },
      { key: "reports", href: "reports.html", label: "Báo cáo Thu – Chi", icon: ICONS.reports, roles: ["admin", "accountant"] },
    ],
  },
  {
    title: "Hệ thống",
    items: [
      { key: "users", href: "users.html", label: "Tài khoản nhân sự", icon: ICONS.users, roles: ["admin"] },
    ],
  },
];

const ADMIN_MENU = ADMIN_GROUPS.flatMap((g) => g.items);
const ROLE_NAMES = { admin: "Quản trị viên", instructor: "Giáo viên / HLV", accountant: "Kế toán viên" };
const ROLE_BADGES = { admin: "ADMIN", instructor: "STAFF", accountant: "FINANCE" };

function homePageFor(role) {
  return role === "accountant" ? "audit.html" : "dashboard.html";
}

function staffInitials(name) {
  const parts = String(name || "NV").trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function initAdmin(pageKey, title) {
  if (!document.querySelector('link[rel="icon"]')) {
    const fav = document.createElement("link");
    fav.rel = "icon";
    fav.type = "image/svg+xml";
    fav.href = "../favicon.svg";
    document.head.appendChild(fav);
  }
  const user = Session.getUser();
  if (!user || !ROLE_NAMES[user.role]) {
    location.href = "login.html";
    return null;
  }
  const current = ADMIN_MENU.find((m) => m.key === pageKey);
  if (current && !current.roles.includes(user.role)) {
    location.href = homePageFor(user.role);
    return null;
  }
  const roleName = ROLE_NAMES[user.role];

  const navGroupsHtml = ADMIN_GROUPS.map((g) => {
    const visible = g.items.filter((m) => m.roles.includes(user.role));
    if (!visible.length) return "";
    return `
      <div class="nav-group-title">${escapeHtml(g.title)}</div>
      ${visible
        .map((m) => `<a href="${m.href}" class="${m.key === pageKey ? "active" : ""}">${m.icon}<span>${m.label}</span></a>`)
        .join("")}`;
  }).join("");

  const sidebarEl = document.getElementById("sidebar");
  sidebarEl.innerHTML = `
    <div class="brand">
      <div class="brand-lockup">
        <span class="brand-mark">${ICONS.brand}</span>
        <div>Safe<span>Drive</span></div>
      </div>
      <span class="brand-tag">${ROLE_BADGES[user.role] || "PORTAL"}</span>
    </div>
    <nav>${navGroupsHtml}</nav>
    <div class="sidebar-footer">
      <a href="../index.html">${ICONS.globe}<span>Xem trang Học viên</span></a>
      <a href="#" id="admin-logout" class="logout-link">${ICONS.logout}<span>Đăng xuất</span></a>
    </div>`;

  let overlay = document.getElementById("sidebar-overlay");
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.id = "sidebar-overlay";
    overlay.className = "sidebar-overlay";
    document.body.appendChild(overlay);
  }

  document.getElementById("topbar").innerHTML = `
    <div class="topbar-left">
      <button class="sidebar-toggle" id="sidebar-toggle" aria-label="Mở menu">${ICONS.menu}</button>
      <h1>${escapeHtml(title)}</h1>
    </div>
    <div class="who">
      <span class="who-role">${roleName}</span>
      <span>${escapeHtml(user.full_name)}</span>
      <span class="who-avatar">${escapeHtml(staffInitials(user.full_name))}</span>
      <button type="button" class="topbar-logout-btn" id="topbar-change-pw" title="Đổi mật khẩu tài khoản nội bộ">
        <span>Đổi MK</span>
      </button>
      <button type="button" class="topbar-logout-btn" id="topbar-logout" title="Đăng xuất">
        ${ICONS.logout}
        <span>Đăng xuất</span>
      </button>
    </div>`;

  const closeDrawer = () => {
    sidebarEl.classList.remove("open");
    overlay.classList.remove("open");
  };
  document.getElementById("sidebar-toggle").addEventListener("click", () => {
    sidebarEl.classList.toggle("open");
    overlay.classList.toggle("open");
  });
  overlay.addEventListener("click", closeDrawer);

  const triggerStaffLogout = (e) => {
    e.preventDefault();
    confirmLogout({ redirectUrl: "login.html", isStaff: true });
  };
  document.getElementById("admin-logout").addEventListener("click", triggerStaffLogout);
  document.getElementById("topbar-logout").addEventListener("click", triggerStaffLogout);
  document.getElementById("topbar-change-pw").addEventListener("click", openStaffPasswordModal);

  // Nhấn lại phím tắt Ctrl + Alt + A (hoặc Alt + Shift + A) trong trang Admin để chuyển nhanh về trang Học viên
  document.addEventListener("keydown", (e) => {
    if (typeof isStaffSecurityShortcut === "function" && isStaffSecurityShortcut(e)) {
      e.preventDefault();
      location.href = "../index.html";
    }
  });

  return user;
}

function openStaffPasswordModal() {
  let modal = document.getElementById("staff-pw-modal");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "staff-pw-modal";
    modal.className = "modal";
    modal.innerHTML = `
      <div class="modal-box" style="max-width:420px">
        <h3>Đổi mật khẩu tài khoản nội bộ</h3>
        <div class="form-group">
          <label for="spw-current">Mật khẩu hiện tại *</label>
          <input type="password" id="spw-current" placeholder="Nhập mật khẩu đang dùng">
        </div>
        <div class="form-group">
          <label for="spw-new">Mật khẩu mới *</label>
          <input type="password" id="spw-new" placeholder="Tối thiểu 6 ký tự">
        </div>
        <div class="form-group">
          <label for="spw-confirm">Xác nhận mật khẩu mới *</label>
          <input type="password" id="spw-confirm" placeholder="Nhập lại mật khẩu mới">
        </div>
        <div class="error-text" id="spw-error"></div>
        <div class="modal-actions">
          <button type="button" class="btn btn-light" id="spw-cancel">Hủy</button>
          <button type="button" class="btn btn-primary" id="spw-save">Lưu mật khẩu mới</button>
        </div>
      </div>`;
    document.body.appendChild(modal);

    document.getElementById("spw-cancel").addEventListener("click", () => modal.classList.remove("open"));
    document.getElementById("spw-save").addEventListener("click", async () => {
      const err = document.getElementById("spw-error");
      err.textContent = "";
      const cur = document.getElementById("spw-current").value;
      const nw = document.getElementById("spw-new").value;
      const cf = document.getElementById("spw-confirm").value;
      if (!cur || !nw) {
        err.textContent = "Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới";
        return;
      }
      if (nw.length < 6) {
        err.textContent = "Mật khẩu mới phải có ít nhất 6 ký tự";
        return;
      }
      if (nw !== cf) {
        err.textContent = "Mật khẩu xác nhận không khớp";
        return;
      }
      try {
        const res = await api("/auth/staff-password", {
          method: "PUT",
          body: { current_password: cur, new_password: nw },
        });
        modal.classList.remove("open");
        toast(res.message || "Đổi mật khẩu thành công", "success");
      } catch (e) {
        err.textContent = e.message;
      }
    });
  }
  document.getElementById("spw-current").value = "";
  document.getElementById("spw-new").value = "";
  document.getElementById("spw-confirm").value = "";
  document.getElementById("spw-error").textContent = "";
  modal.classList.add("open");
}

function handleAdminError(err) {
  if (err.status === 401 || (err.status === 403 && /khóa/i.test(err.message))) {
    Session.clear();
    try {
      sessionStorage.setItem("sd_staff_gate_unlocked", "1");
    } catch (e) {
      // ignore
    }
    location.href = "login.html";
    return;
  }
  toast(err.message, "error");
}
