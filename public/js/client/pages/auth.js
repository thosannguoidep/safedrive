// ===== Hệ thống Xác thực Tương tác Thời gian thực (OAuth Popup · Live Validation · Strength Meter · OTP Reset) =====
const NOTICE_MESSAGES = {
  add_cart: "Vui lòng đăng nhập tài khoản Học viên để thêm khóa học vào giỏ đăng ký.",
  enroll_now: "Vui lòng đăng nhập tài khoản Học viên để đăng ký khóa học bạn vừa chọn.",
  cart: "Vui lòng đăng nhập tài khoản Học viên để xem và quản lý giỏ đăng ký khóa học.",
  schedule: "Vui lòng đăng nhập tài khoản Học viên để tra cứu lịch học, biên lai và tiến độ cá nhân.",
  review: "Vui lòng đăng nhập tài khoản Học viên để gửi đánh giá khóa học.",
  expired: "Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại để tiếp tục.",
  student_only:
    "Bạn đang dùng phiên Nhân sự nội bộ. Vui lòng đăng nhập bằng tài khoản Học viên để sử dụng giỏ đăng ký.",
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

if (typeof Cart !== "undefined" && Cart.isStudentLoggedIn()) {
  location.href = safeRedirectTarget();
}

const noticeEl = document.getElementById("auth-notice");
if (noticeEl && NOTICE_MESSAGES[noticeKey]) {
  noticeEl.textContent = NOTICE_MESSAGES[noticeKey];
  noticeEl.style.display = "block";
}

if (location.search) {
  document.querySelectorAll('a[href="register.html"], a[href="login.html"]').forEach((link) => {
    link.href = link.getAttribute("href") + location.search;
  });
}

// ===== 1. Đồng bộ số liệu tuyển sinh thực tế từ API lên thẻ Live Telemetry bên trái =====
(async function loadLiveTelemetry() {
  const badgeEl = document.getElementById("live-slot-badge");
  const spotEl = document.getElementById("live-course-spotlight");
  if (!badgeEl || !spotEl) return;
  try {
    const courses = await api("/courses");
    const openCourses = courses.filter((c) => c.status === "open");
    const totalSlots = openCourses.reduce(
      (s, c) => s + Math.max(0, (c.max_students || 0) - (c.enrolled_count || 0)),
      0
    );
    badgeEl.textContent = `Còn ${totalSlots} chỉ tiêu mở`;
    if (openCourses.length > 0) {
      spotEl.textContent = `${openCourses[0].name} · Còn ${openCourses[0].available_slots} chỗ`;
    }
  } catch (e) {
    badgeEl.textContent = "Trực tuyến 24/7";
  }
})();

// ===== 2. Ẩn/Hiện mật khẩu & Phát hiện phím Caps Lock thời gian thực =====
document.querySelectorAll("[data-toggle-pw]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const input = document.getElementById(btn.dataset.togglePw);
    if (!input) return;
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    btn.innerHTML = show ? EYE_OFF_SVG : EYE_OPEN_SVG;
  });
});

const capsHint = document.getElementById("capslock-hint");
document.querySelectorAll('input[type="password"]').forEach((inp) => {
  const checkCaps = (e) => {
    if (!capsHint || typeof e.getModifierState !== "function") return;
    capsHint.classList.toggle("show", Boolean(e.getModifierState("CapsLock")));
  };
  inp.addEventListener("keydown", checkCaps);
  inp.addEventListener("keyup", checkCaps);
  inp.addEventListener("blur", () => capsHint && capsHint.classList.remove("show"));
});

// ===== 3. Google OAuth 2.0 API Thật 100% (accounts.google.com — Không mô phỏng) =====
let activePopup = null;
let popupWatchTimer = null;
let googleClientId = "";
let hasGoogleSecret = false;
let oauthConfigLoaded = false;
let googleTokenClient = null;
const PROVIDER_TITLES = { google: "Google", apple: "Apple", facebook: "Facebook" };

function resetSocialButtons() {
  document.querySelectorAll("[data-social]").forEach((btn) => {
    btn.classList.remove("is-loading");
    if (btn._origHtml) btn.innerHTML = btn._origHtml;
  });
}

function showGoogleConfigRequiredNotice() {
  const origin = location.origin;
  const redirectUri = `${origin}/api/auth/google/callback`;
  const box = document.getElementById("auth-notice");
  if (box) {
    box.style.display = "block";
    box.innerHTML =
      `<strong>Cần kết nối khóa Google Cloud OAuth 2.0 (GOOGLE_CLIENT_ID):</strong><br>` +
      `Chế độ mô phỏng Google đã được tắt để chỉ sử dụng Google OAuth 2.0 thật từ <code>accounts.google.com</code>.<br>` +
      `• Authorized JavaScript origin: <code>${escapeHtml(origin)}</code><br>` +
      `• Authorized redirect URI: <code>${escapeHtml(redirectUri)}</code>`;
    box.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
}

async function exchangeRealGoogleAuth(payload) {
  const errEl = document.getElementById("error");
  if (errEl) errEl.textContent = "";
  try {
    const data = await api("/auth/google", {
      method: "POST",
      body: payload,
    });
    Session.save(data.token, data.user, true);
    finishAuthSuccess(data.message || "Đăng nhập Google thành công!");
  } catch (ex) {
    resetSocialButtons();
    if (errEl) errEl.textContent = ex.message || "Xác thực Google không thành công";
  }
}

function tryInitGoogleSdk() {
  if (!googleClientId || !window.google || !window.google.accounts) return false;
  if (!googleTokenClient && window.google.accounts.oauth2) {
    googleTokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: googleClientId,
      scope: "openid email profile",
      callback: (resp) => {
        if (!resp || resp.error || !resp.access_token) {
          resetSocialButtons();
          return;
        }
        exchangeRealGoogleAuth({ access_token: resp.access_token });
      },
      error_callback: () => {
        resetSocialButtons();
      },
    });
  }
  if (window.google.accounts.id && !window.__sdOneTapInit) {
    window.__sdOneTapInit = true;
    window.google.accounts.id.initialize({
      client_id: googleClientId,
      callback: (resp) => {
        if (resp && resp.credential) {
          exchangeRealGoogleAuth({ credential: resp.credential });
        }
      },
      auto_select: false,
      cancel_on_tap_outside: true,
    });
    window.google.accounts.id.prompt();
  }
  return Boolean(googleTokenClient);
}

const oauthConfigPromise = (async function loadOAuthConfig() {
  try {
    const cfg = await api("/auth/oauth-config");
    if (cfg) {
      googleClientId = String(cfg.googleClientId || "").trim();
      hasGoogleSecret = Boolean(cfg.hasGoogleSecret);
      if (googleClientId && !tryInitGoogleSdk()) {
        let attempts = 0;
        const waitGsi = setInterval(() => {
          attempts++;
          if (tryInitGoogleSdk() || attempts > 25) clearInterval(waitGsi);
        }, 200);
      }
    }
  } catch (e) {
    // ignore
  } finally {
    oauthConfigLoaded = true;
  }
})();

window.addEventListener("message", (event) => {
  if (event.origin !== location.origin || !event.data) return;
  if (event.data.type === "SAFEDRIVE_OAUTH_SUCCESS") {
    clearInterval(popupWatchTimer);
    Session.save(event.data.token, event.data.user, true);
    finishAuthSuccess(event.data.message);
  } else if (event.data.type === "SAFEDRIVE_OAUTH_ERROR") {
    clearInterval(popupWatchTimer);
    resetSocialButtons();
    const errEl = document.getElementById("error");
    if (errEl) errEl.textContent = event.data.message || "Đăng nhập Google không thành công";
  } else if (event.data.type === "SAFEDRIVE_OAUTH_CANCEL") {
    clearInterval(popupWatchTimer);
    resetSocialButtons();
  }
});

function openCenteredWindow(url, w, h) {
  const left = Math.max(0, Math.round(window.screenX + (window.outerWidth - w) / 2));
  const top = Math.max(0, Math.round(window.screenY + (window.outerHeight - h) / 2));
  const win = window.open(
    url,
    "SafeDriveOAuthWindow",
    `width=${w},height=${h},left=${left},top=${top},resizable=yes,scrollbars=yes`
  );
  if (!win || win.closed || typeof win.closed === "undefined") {
    location.href = url;
    return null;
  }
  win.focus();
  clearInterval(popupWatchTimer);
  popupWatchTimer = setInterval(() => {
    if (!win || win.closed) {
      clearInterval(popupWatchTimer);
      resetSocialButtons();
    }
  }, 450);
  return win;
}

document.querySelectorAll("[data-social]").forEach((btn) => {
  btn._origHtml = btn.innerHTML;
  btn.addEventListener("click", () => {
    const provider = btn.dataset.social;
    const targetReturn = safeRedirectTarget();

    resetSocialButtons();
    btn.classList.add("is-loading");
    btn.innerHTML = `<span class="btn-spinner"></span><span>Đang kết nối ${PROVIDER_TITLES[provider] || ""}...</span>`;

    const runGoogleFlow = () => {
      if (!googleClientId) {
        resetSocialButtons();
        showGoogleConfigRequiredNotice();
        return;
      }

      // Ưu tiên 1: Nếu có đủ GOOGLE_CLIENT_ID + GOOGLE_CLIENT_SECRET -> Luồng Authorization Code chuẩn
      if (hasGoogleSecret) {
        const startUrl = `/api/auth/google/start?mode=popup&return=${encodeURIComponent(targetReturn)}`;
        activePopup = openCenteredWindow(startUrl, 520, 640);
        return;
      }

      // Ưu tiên 2: Gọi đồng bộ Google Identity Services SDK thật (accounts.google.com/gsi/client) để không bị chặn popup
      if (tryInitGoogleSdk() && googleTokenClient) {
        googleTokenClient.requestAccessToken({ prompt: "select_account" });
        return;
      }

      resetSocialButtons();
      const errEl = document.getElementById("error");
      if (errEl) {
        errEl.textContent =
          "Trình duyệt chưa tải được SDK từ accounts.google.com (vui lòng tắt trình chặn quảng cáo hoặc tải lại trang).";
      }
    };

    if (provider === "google") {
      if (oauthConfigLoaded) {
        runGoogleFlow();
      } else {
        oauthConfigPromise.then(runGoogleFlow);
      }
      return;
    }

    // Apple / Facebook
    const popupUrl = `oauth-popup.html?provider=${encodeURIComponent(provider)}&return=${encodeURIComponent(targetReturn)}`;
    activePopup = openCenteredWindow(popupUrl, 460, 620);
  });
});

// ===== 4. Kiểm tra định dạng trực tiếp (Inline Validation) =====
const isPhoneValid = (v) => /^0\d{9}$/.test(v);
const isEmailValid = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

function attachLiveValidator(inputEl, checkFn) {
  if (!inputEl) return;
  inputEl.addEventListener("input", () => {
    const val = inputEl.value.trim();
    if (!val) {
      inputEl.classList.remove("is-valid", "is-invalid");
      return;
    }
    const ok = checkFn(val);
    inputEl.classList.toggle("is-valid", ok);
    inputEl.classList.remove("is-invalid");
  });
  inputEl.addEventListener("blur", () => {
    const val = inputEl.value.trim();
    if (!val) return;
    const ok = checkFn(val);
    inputEl.classList.toggle("is-valid", ok);
    inputEl.classList.toggle("is-invalid", !ok);
  });
}

// ===== 5. Trang Đăng nhập (SĐT hoặc Email + Ghi nhớ đăng nhập + Quên mật khẩu OTP) =====
const loginForm = document.getElementById("login-form");
if (loginForm) {
  const loginInput = document.getElementById("phone");
  attachLiveValidator(loginInput, (v) => isPhoneValid(v) || isEmailValid(v));

  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const err = document.getElementById("error");
    err.textContent = "";
    const identifier = loginInput.value.trim();
    const password = document.getElementById("password").value;
    const rememberEl = document.getElementById("remember-me");
    const remember = rememberEl ? rememberEl.checked : true;

    if (!identifier || !password) {
      err.textContent = "Vui lòng nhập số điện thoại (hoặc email) và mật khẩu";
      return;
    }

    const loginBtn = document.getElementById("login-btn");
    loginBtn.disabled = true;
    loginBtn.innerHTML = '<span class="btn-spinner" style="border-color:rgba(255,255,255,0.3);border-top-color:#fff"></span><span>Đang xác thực...</span>';
    try {
      const data = await api("/auth/login", {
        method: "POST",
        body: { identifier, password, remember },
      });
      Session.save(data.token, data.user, remember);
      finishAuthSuccess("Chào mừng bạn quay lại SafeDrive!");
    } catch (ex) {
      err.textContent = ex.message;
      loginBtn.disabled = false;
      loginBtn.textContent = "Đăng nhập";
    }
  });
}

// Luồng Quên mật khẩu với 6 ô mã OTP tự nhảy
const forgotBtn = document.getElementById("forgot-pw-btn");
if (forgotBtn) {
  let currentResetToken = "";
  const otpInputs = [...document.querySelectorAll("#otp-boxes input")];

  // Hỗ trợ tự nhảy ô kế tiếp, nhấn Backspace lùi ô và dán cả dãy 6 số
  otpInputs.forEach((box, idx) => {
    box.addEventListener("input", () => {
      box.value = box.value.replace(/\D/g, "").slice(-1);
      if (box.value && idx < otpInputs.length - 1) {
        otpInputs[idx + 1].focus();
      }
    });
    box.addEventListener("keydown", (e) => {
      if (e.key === "Backspace" && !box.value && idx > 0) {
        otpInputs[idx - 1].focus();
      }
    });
    box.addEventListener("paste", (e) => {
      e.preventDefault();
      const digits = (e.clipboardData.getData("text") || "").replace(/\D/g, "").slice(0, 6);
      digits.split("").forEach((d, i) => {
        if (otpInputs[i]) otpInputs[i].value = d;
      });
      if (digits.length > 0) {
        otpInputs[Math.min(digits.length, 6) - 1].focus();
      }
    });
  });

  forgotBtn.addEventListener("click", () => {
    document.getElementById("fp-step-1").style.display = "block";
    document.getElementById("fp-step-2").style.display = "none";
    document.getElementById("fp-identifier").value = document.getElementById("phone").value.trim();
    document.getElementById("fp-error-1").textContent = "";
    openModal("forgot-modal");
  });

  document.getElementById("fp-cancel-1").addEventListener("click", () => closeModal("forgot-modal"));
  document.getElementById("fp-back-btn").addEventListener("click", () => {
    document.getElementById("fp-step-1").style.display = "block";
    document.getElementById("fp-step-2").style.display = "none";
  });

  document.getElementById("fp-send-otp-btn").addEventListener("click", async () => {
    const err1 = document.getElementById("fp-error-1");
    err1.textContent = "";
    const identifier = document.getElementById("fp-identifier").value.trim();
    if (!identifier) {
      err1.textContent = "Vui lòng nhập số điện thoại hoặc email đã đăng ký";
      return;
    }
    const sendBtn = document.getElementById("fp-send-otp-btn");
    sendBtn.disabled = true;
    sendBtn.textContent = "Đang gửi mã...";
    try {
      const res = await api("/auth/forgot-password", { method: "POST", body: { identifier } });
      currentResetToken = res.reset_token;
      otpInputs.forEach((b) => (b.value = ""));
      document.getElementById("fp-new-pw").value = "";
      document.getElementById("fp-error-2").textContent = "";
      document.getElementById("fp-otp-banner").innerHTML =
        `Đã gửi mã xác thực tới <strong>${escapeHtml(res.masked_target)}</strong>.<br>` +
        `Tin nhắn xác thực SafeDrive: Mã OTP của bạn là <strong style="font-size:15px;letter-spacing:1px">${escapeHtml(res.demo_otp)}</strong> (hiệu lực 10 phút).`;
      document.getElementById("fp-step-1").style.display = "none";
      document.getElementById("fp-step-2").style.display = "block";
      setTimeout(() => otpInputs[0] && otpInputs[0].focus(), 60);
    } catch (e) {
      err1.textContent = e.message;
    } finally {
      sendBtn.disabled = false;
      sendBtn.textContent = "Gửi mã xác thực";
    }
  });

  document.getElementById("fp-confirm-btn").addEventListener("click", async () => {
    const err2 = document.getElementById("fp-error-2");
    err2.textContent = "";
    const otp = otpInputs.map((b) => b.value).join("");
    const new_password = document.getElementById("fp-new-pw").value;

    if (otp.length !== 6) {
      err2.textContent = "Vui lòng nhập đủ 6 chữ số mã OTP";
      return;
    }
    if (!new_password || new_password.length < 6) {
      err2.textContent = "Mật khẩu mới phải có ít nhất 6 ký tự";
      return;
    }

    const btn = document.getElementById("fp-confirm-btn");
    btn.disabled = true;
    btn.textContent = "Đang cập nhật...";
    try {
      const data = await api("/auth/reset-password", {
        method: "POST",
        body: { reset_token: currentResetToken, otp, new_password },
      });
      closeModal("forgot-modal");
      Session.save(data.token, data.user, true);
      finishAuthSuccess("Đặt lại mật khẩu và đăng nhập thành công!");
    } catch (e) {
      err2.textContent = e.message;
      btn.disabled = false;
      btn.textContent = "Đặt lại mật khẩu";
    }
  });
}

// ===== 6. Trang Đăng ký (Live Validation + Thước đo độ mạnh mật khẩu 4 mức) =====
const registerForm = document.getElementById("register-form");
if (registerForm) {
  const nameInput = document.getElementById("full_name");
  const phoneInput = document.getElementById("phone");
  const emailInput = document.getElementById("email");
  const pwInput = document.getElementById("password");
  const pw2Input = document.getElementById("password2");
  const meter = document.getElementById("pw-meter");
  const meterLabel = document.getElementById("pw-meter-label");
  const matchLabel = document.getElementById("pw-match-label");

  attachLiveValidator(nameInput, (v) => v.length >= 2);
  attachLiveValidator(phoneInput, isPhoneValid);
  attachLiveValidator(emailInput, isEmailValid);

  function evaluateStrength(pw) {
    if (!pw) return { score: 0, text: "Nhập tối thiểu 6 ký tự" };
    if (pw.length < 6) return { score: 1, text: "Quá ngắn (cần ít nhất 6 ký tự)" };
    let score = 1;
    if (pw.length >= 8) score++;
    if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
    if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score++;
    else if (/\d/.test(pw) && score < 3) score++;
    const labels = ["", "Yếu", "Trung bình", "Khá mạnh", "Rất mạnh"];
    return { score: Math.min(4, score), text: "Độ mạnh mật khẩu: " + labels[Math.min(4, score)] };
  }

  function updateMatchHint() {
    if (!matchLabel) return;
    if (!pw2Input.value) {
      matchLabel.textContent = "";
      return;
    }
    const matched = pwInput.value === pw2Input.value;
    matchLabel.textContent = matched ? "✓ Mật khẩu xác nhận đã khớp" : "Mật khẩu nhập lại chưa khớp";
    matchLabel.style.color = matched ? "var(--success)" : "var(--danger)";
  }

  pwInput.addEventListener("input", () => {
    const res = evaluateStrength(pwInput.value);
    if (meter) meter.dataset.score = String(res.score);
    if (meterLabel) meterLabel.textContent = res.text;
    updateMatchHint();
  });
  pw2Input.addEventListener("input", updateMatchHint);

  registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const err = document.getElementById("error");
    err.textContent = "";
    const val = (id) => document.getElementById(id).value.trim();
    const body = {
      full_name: val("full_name"),
      phone: val("phone"),
      email: val("email"),
      id_card_no: val("id_card_no"),
      address: val("address"),
      password: pwInput.value,
    };
    if (!body.full_name || !body.phone || !body.password) {
      err.textContent = "Vui lòng nhập đầy đủ các trường bắt buộc (*)";
      return;
    }
    if (!isPhoneValid(body.phone)) {
      err.textContent = "Số điện thoại phải gồm 10 chữ số, bắt đầu bằng 0";
      return;
    }
    if (body.email && !isEmailValid(body.email)) {
      err.textContent = "Địa chỉ Email không đúng định dạng";
      return;
    }
    if (body.password.length < 6) {
      err.textContent = "Mật khẩu phải có ít nhất 6 ký tự";
      return;
    }
    if (body.password !== pw2Input.value) {
      err.textContent = "Mật khẩu nhập lại không khớp";
      return;
    }
    const privacyBox = document.getElementById("reg-privacy-consent");
    if (privacyBox && !privacyBox.checked) {
      err.textContent = "Vui lòng đồng ý với Chính sách bảo vệ dữ liệu cá nhân để tạo tài khoản";
      return;
    }

    const registerBtn = document.getElementById("register-btn");
    registerBtn.disabled = true;
    registerBtn.innerHTML = '<span class="btn-spinner" style="border-color:rgba(255,255,255,0.3);border-top-color:#fff"></span><span>Đang khởi tạo hồ sơ...</span>';
    try {
      const data = await api("/auth/register", { method: "POST", body });
      Session.save(data.token, data.user, true);
      finishAuthSuccess("Tạo tài khoản Học viên thành công!");
    } catch (ex) {
      err.textContent = ex.message;
      registerBtn.disabled = false;
      registerBtn.textContent = "Tạo tài khoản Học viên";
    }
  });
}
