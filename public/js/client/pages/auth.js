// Xử lý Đăng nhập, Đăng ký, Social OAuth (Google / Apple / Facebook) & Khôi phục giỏ hàng
const NOTICE_MESSAGES = {
  add_cart: "Vui lòng đăng nhập tài khoản Học viên để thêm khóa học vào giỏ đăng ký.",
  enroll_now: "Vui lòng đăng nhập tài khoản Học viên để đăng ký khóa học bạn vừa chọn.",
  cart: "Vui lòng đăng nhập tài khoản Học viên để xem và quản lý giỏ đăng ký khóa học.",
  schedule: "Vui lòng đăng nhập tài khoản Học viên để tra cứu lịch học, biên lai và tiến độ cá nhân.",
  review: "Vui lòng đăng nhập tài khoản Học viên để gửi đánh giá khóa học.",
  expired: "Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại để tiếp tục.",
  student_only:
    "Bạn đang dùng phiên Nhân sự nội bộ. Vui lòng đăng nhập bằng tài khoản Học viên để thêm khóa học vào giỏ.",
};

const SOCIAL_CONFIG = {
  google: {
    name: "Google",
    subtitle: "Chọn tài khoản Google để tiếp tục tới SafeDrive",
    icon: `<svg width="28" height="28" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.54-5.17 3.54-8.97z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"/></svg>`,
    presets: [
      { full_name: "Phạm Minh Tuấn", email: "tuan@example.com", phone: "0911111111", note: "Tài khoản học viên đã liên kết" },
      { full_name: "Lê Hoàng Minh", email: "minh.le@gmail.com", phone: "0966888111", note: "Tài khoản Google mới" },
    ],
  },
  apple: {
    name: "Apple",
    subtitle: "Sử dụng ID Apple của bạn để đăng nhập vào SafeDrive",
    icon: `<svg width="28" height="28" viewBox="0 0 24 24" fill="#000000"><path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.53 4.08zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/></svg>`,
    presets: [
      { full_name: "Nguyễn Thị Hoa", email: "hoa@example.com", phone: "0922222222", note: "ID Apple đã liên kết" },
      { full_name: "Trần Bảo Ngọc", email: "baongoc@icloud.com", phone: "0966888222", note: "ID Apple mới" },
    ],
  },
  facebook: {
    name: "Facebook",
    subtitle: "SafeDrive sẽ nhận được tên và địa chỉ email công khai của bạn",
    icon: `<svg width="28" height="28" viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#1877F2"/><path fill="#FFFFFF" d="M16.67 15.47l.53-3.47h-3.33V9.75c0-.95.46-1.88 1.96-1.88h1.52V4.92s-1.38-.24-2.69-.24c-2.75 0-4.54 1.66-4.54 4.68V12H7.07v3.47h3.05v8.39a12.1 12.1 0 0 0 3.75 0v-8.39h2.8z"/></svg>`,
    presets: [
      { full_name: "Vũ Đức Anh", email: "anh@example.com", phone: "0933333333", note: "Facebook đã liên kết" },
      { full_name: "Đặng Quốc Khánh", email: "khanh.dang@fb.com", phone: "0966888333", note: "Tài khoản Facebook mới" },
    ],
  },
};

const EYE_OPEN_SVG = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>`;
const EYE_OFF_SVG = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/></svg>`;

const urlParams = new URLSearchParams(location.search);
const rawRedirect = urlParams.get("redirect") || "";
const noticeKey = urlParams.get("notice") || "";

function safeRedirectTarget() {
  const isSafeInternal = /^[a-zA-Z0-9_-]+\.html(\?[a-zA-Z0-9=&._%-]*)?$/.test(rawRedirect);
  return isSafeInternal ? rawRedirect : "index.html";
}

function finishAuthSuccess(welcomeMsg) {
  const addedPending = typeof Cart !== "undefined" && Cart.consumePendingItem();
  const target = safeRedirectTarget();
  try {
    sessionStorage.setItem(
      "sd_flash_toast",
      addedPending ? "Đã đăng nhập và thêm khóa học vào giỏ đăng ký!" : welcomeMsg || "Đăng nhập thành công!"
    );
  } catch (e) {
    // ignore
  }
  location.href = target;
}

// Nếu Học viên đã đăng nhập sẵn thì chuyển hướng luôn
if (typeof Cart !== "undefined" && Cart.isStudentLoggedIn()) {
  location.href = safeRedirectTarget();
}

// Hiển thị thông báo ngữ cảnh
const noticeEl = document.getElementById("auth-notice");
if (noticeEl && NOTICE_MESSAGES[noticeKey]) {
  noticeEl.textContent = NOTICE_MESSAGES[noticeKey];
  noticeEl.style.display = "block";
}

// Giữ nguyên ?redirect=...&notice=... khi chuyển qua lại Đăng nhập <-> Đăng ký
if (location.search) {
  document.querySelectorAll('a[href="register.html"], a[href="login.html"]').forEach((link) => {
    link.href = link.getAttribute("href") + location.search;
  });
}

// Nút Ẩn / Hiện mật khẩu
document.querySelectorAll("[data-toggle-pw]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const input = document.getElementById(btn.dataset.togglePw);
    if (!input) return;
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    btn.innerHTML = show ? EYE_OFF_SVG : EYE_OPEN_SVG;
  });
});

// Nút điền nhanh tài khoản mẫu trên trang Đăng nhập
const demoBtn = document.getElementById("demo-student-btn");
if (demoBtn) {
  demoBtn.addEventListener("click", () => {
    document.getElementById("phone").value = "0911111111";
    document.getElementById("password").value = "123456";
    document.getElementById("error").textContent = "";
  });
}

// ===== Xử lý 3 nút Social Login (Google, Apple, Facebook) =====
let activeProvider = "google";

function ensureSocialModal() {
  let modal = document.getElementById("social-oauth-modal");
  if (modal) return modal;

  modal = document.createElement("div");
  modal.id = "social-oauth-modal";
  modal.className = "modal";
  modal.innerHTML = `
    <div class="modal-box" style="max-width:450px">
      <div class="oauth-head">
        <div id="oauth-provider-icon"></div>
        <div>
          <h3 id="oauth-provider-title">Tiếp tục với Google</h3>
          <p id="oauth-provider-sub"></p>
        </div>
      </div>

      <div class="oauth-account-list" id="oauth-presets"></div>

      <div class="auth-divider" style="margin:14px 0"><span>hoặc dùng tài khoản khác</span></div>

      <div class="form-group">
        <label for="oa-email">Email tài khoản *</label>
        <input type="email" id="oa-email" placeholder="ten.ban@gmail.com">
      </div>
      <div class="form-row">
        <div class="form-group">
          <label for="oa-name">Họ và tên *</label>
          <input type="text" id="oa-name" placeholder="Nguyễn Văn A">
        </div>
        <div class="form-group">
          <label for="oa-phone">SĐT liên hệ</label>
          <input type="text" id="oa-phone" placeholder="09xxxxxxxx">
        </div>
      </div>
      <div class="error-text" id="oa-error"></div>
      <div class="modal-actions">
        <button type="button" class="btn btn-light" id="oa-cancel">Hủy</button>
        <button type="button" class="btn btn-primary" id="oa-submit">Tiếp tục</button>
      </div>
    </div>`;
  document.body.appendChild(modal);

  document.getElementById("oa-cancel").addEventListener("click", () => modal.classList.remove("open"));
  document.getElementById("oa-submit").addEventListener("click", () => {
    submitSocialAuth({
      provider: activeProvider,
      email: document.getElementById("oa-email").value.trim(),
      full_name: document.getElementById("oa-name").value.trim(),
      phone: document.getElementById("oa-phone").value.trim(),
    });
  });
  return modal;
}

function initialsOf(name) {
  const parts = String(name || "HV").trim().split(/\s+/);
  return parts.length === 1
    ? parts[0].slice(0, 2).toUpperCase()
    : (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function openSocialChooser(provider) {
  const cfg = SOCIAL_CONFIG[provider];
  if (!cfg) return;
  activeProvider = provider;
  const modal = ensureSocialModal();

  document.getElementById("oauth-provider-icon").innerHTML = cfg.icon;
  document.getElementById("oauth-provider-title").textContent =
    provider === "facebook" ? "Tiếp tục bằng Facebook" : `Tiếp tục với ${cfg.name}`;
  document.getElementById("oauth-provider-sub").textContent = cfg.subtitle;
  document.getElementById("oa-email").value = "";
  document.getElementById("oa-name").value = "";
  document.getElementById("oa-phone").value = "";
  document.getElementById("oa-error").textContent = "";

  const presetsBox = document.getElementById("oauth-presets");
  presetsBox.innerHTML = cfg.presets
    .map(
      (acc, idx) => `
      <button type="button" class="oauth-account-item" data-preset="${idx}">
        <span class="oauth-avatar">${escapeHtml(initialsOf(acc.full_name))}</span>
        <span class="oauth-acc-meta">
          <strong>${escapeHtml(acc.full_name)}</strong>
          <span>${escapeHtml(acc.email)} · ${escapeHtml(acc.note)}</span>
        </span>
      </button>`
    )
    .join("");

  presetsBox.querySelectorAll("[data-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const acc = cfg.presets[Number(btn.dataset.preset)];
      if (!acc) return;
      submitSocialAuth({
        provider,
        email: acc.email,
        full_name: acc.full_name,
        phone: acc.phone,
        provider_id: `${provider}_${acc.email}`,
      });
    });
  });

  modal.classList.add("open");
}

async function submitSocialAuth(payload) {
  const errEl = document.getElementById("oa-error");
  if (errEl) errEl.textContent = "";

  if (!payload.email || !payload.full_name) {
    if (errEl) errEl.textContent = "Vui lòng nhập đầy đủ Email và Họ tên";
    return;
  }

  const submitBtn = document.getElementById("oa-submit");
  if (submitBtn) submitBtn.disabled = true;
  try {
    const data = await api("/auth/social-login", { method: "POST", body: payload });
    Session.save(data.token, data.user);
    finishAuthSuccess(data.message);
  } catch (e) {
    if (errEl) errEl.textContent = e.message;
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
}

document.querySelectorAll("[data-social]").forEach((btn) => {
  btn.addEventListener("click", () => openSocialChooser(btn.dataset.social));
});

// ===== Đăng nhập bằng Số điện thoại & Mật khẩu =====
const loginBtn = document.getElementById("login-btn");
if (loginBtn) {
  const submit = async () => {
    const err = document.getElementById("error");
    err.textContent = "";
    const phone = document.getElementById("phone").value.trim();
    const password = document.getElementById("password").value;
    if (!phone || !password) {
      err.textContent = "Vui lòng nhập số điện thoại và mật khẩu";
      return;
    }
    loginBtn.disabled = true;
    loginBtn.textContent = "Đang xác thực...";
    try {
      const data = await api("/auth/login", { method: "POST", body: { phone, password } });
      Session.save(data.token, data.user);
      finishAuthSuccess("Chào mừng bạn quay lại SafeDrive!");
    } catch (e) {
      err.textContent = e.message;
      loginBtn.disabled = false;
      loginBtn.textContent = "Đăng nhập";
    }
  };
  loginBtn.addEventListener("click", submit);
  document.getElementById("password").addEventListener("keydown", (e) => {
    if (e.key === "Enter") submit();
  });
}

// ===== Đăng ký tài khoản mới bằng Số điện thoại =====
const registerBtn = document.getElementById("register-btn");
if (registerBtn) {
  const submitRegister = async () => {
    const err = document.getElementById("error");
    err.textContent = "";
    const val = (id) => document.getElementById(id).value.trim();
    const body = {
      full_name: val("full_name"),
      phone: val("phone"),
      email: val("email"),
      id_card_no: val("id_card_no"),
      address: val("address"),
      password: document.getElementById("password").value,
    };
    if (!body.full_name || !body.phone || !body.password) {
      err.textContent = "Vui lòng nhập đầy đủ các trường bắt buộc (*)";
      return;
    }
    if (!/^0\d{9}$/.test(body.phone)) {
      err.textContent = "Số điện thoại phải gồm 10 chữ số, bắt đầu bằng 0";
      return;
    }
    if (body.password.length < 6) {
      err.textContent = "Mật khẩu phải có ít nhất 6 ký tự";
      return;
    }
    if (body.password !== document.getElementById("password2").value) {
      err.textContent = "Mật khẩu nhập lại không khớp";
      return;
    }
    registerBtn.disabled = true;
    registerBtn.textContent = "Đang tạo tài khoản...";
    try {
      const data = await api("/auth/register", { method: "POST", body });
      Session.save(data.token, data.user);
      finishAuthSuccess("Tạo tài khoản Học viên thành công!");
    } catch (e) {
      err.textContent = e.message;
      registerBtn.disabled = false;
      registerBtn.textContent = "Hoàn tất đăng ký";
    }
  };
  registerBtn.addEventListener("click", submitRegister);
  document.getElementById("password2").addEventListener("keydown", (e) => {
    if (e.key === "Enter") submitRegister();
  });
}
