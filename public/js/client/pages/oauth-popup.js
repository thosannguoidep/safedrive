// Luồng xác thực OAuth 2.0 đa bước trong cửa sổ Popup độc lập (Google · Apple · Facebook)
const params = new URLSearchParams(location.search);
const rawProvider = (params.get("provider") || "google").toLowerCase();
const provider = ["google", "apple", "facebook"].includes(rawProvider) ? rawProvider : "google";
const returnUrl = params.get("return") || "index.html";

const PROVIDERS = {
  google: {
    name: "Google",
    topLabel: "Đăng nhập bằng Google",
    titleStep1: "Đăng nhập",
    subStep1: "Tiếp tục tới <strong>SafeDrive</strong>",
    emailLabel: "Email hoặc tài khoản Gmail",
    hint: "Nhập địa chỉ Gmail của bạn để xác thực OAuth 2.0 an toàn với SafeDrive.",
    logo: `<svg width="34" height="34" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.54-5.17 3.54-8.97z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"/></svg>`,
    smallIcon: `<svg width="16" height="16" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.54-5.17 3.54-8.97z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"/></svg>`,
  },
  apple: {
    name: "Apple",
    topLabel: "Đăng nhập bằng Tài khoản Apple",
    titleStep1: "Tài khoản Apple",
    subStep1: "Sử dụng ID Apple của bạn để đăng nhập vào <strong>SafeDrive</strong>",
    emailLabel: "Email hoặc ID Apple",
    hint: "Bạn có thể chọn chia sẻ email thật hoặc sử dụng tính năng Ẩn Email của tôi ở bước kế tiếp.",
    logo: `<svg width="34" height="34" viewBox="0 0 24 24" fill="#000000"><path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.53 4.08zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/></svg>`,
    smallIcon: `<svg width="15" height="15" viewBox="0 0 24 24" fill="#000000"><path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.53 4.08zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/></svg>`,
  },
  facebook: {
    name: "Facebook",
    topLabel: "facebook",
    titleStep1: "Đăng nhập Facebook",
    subStep1: "Đăng nhập để kết nối tài khoản của bạn với <strong>SafeDrive</strong>",
    emailLabel: "Email liên kết Facebook",
    hint: "SafeDrive không bao giờ tự ý đăng bài lên Facebook của bạn.",
    logo: `<svg width="36" height="36" viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#1877F2"/><path fill="#FFFFFF" d="M16.67 15.47l.53-3.47h-3.33V9.75c0-.95.46-1.88 1.96-1.88h1.52V4.92s-1.38-.24-2.69-.24c-2.75 0-4.54 1.66-4.54 4.68V12H7.07v3.47h3.05v8.39a12.1 12.1 0 0 0 3.75 0v-8.39h2.8z"/></svg>`,
    smallIcon: `<svg width="16" height="16" viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#FFFFFF"/><path fill="#1877F2" d="M16.67 15.47l.53-3.47h-3.33V9.75c0-.95.46-1.88 1.96-1.88h1.52V4.92s-1.38-.24-2.69-.24c-2.75 0-4.54 1.66-4.54 4.68V12H7.07v3.47h3.05v8.39a12.1 12.1 0 0 0 3.75 0v-8.39h2.8z"/></svg>`,
  },
};

const cfg = PROVIDERS[provider];
document.body.className = "theme-" + provider;
document.title = `${cfg.topLabel} — SafeDrive`;
document.getElementById("oauth-topbar").innerHTML = `${cfg.smallIcon}<span>${cfg.topLabel}</span>`;
document.getElementById("idp-email-label").textContent = cfg.emailLabel;
document.getElementById("idp-step1-hint").textContent = cfg.hint;
document.getElementById("oauth-footer-brand").textContent = `${cfg.name} OAuth 2.0`;
document.getElementById("consent-idp-icon").innerHTML = cfg.logo;

const progressEl = document.getElementById("oauth-progress");
const brandHead = document.getElementById("oauth-brand-head");

let currentEmail = "";
let relayEmail = "";

function setBrandHeading(title, subHtml) {
  brandHead.innerHTML = `
    <div class="brand-logo">${cfg.logo}</div>
    <h1>${escapeHtml(title)}</h1>
    <p>${subHtml}</p>`;
}

function showStep(stepId) {
  ["step-chooser", "step-identifier", "step-password", "step-consent"].forEach((id) => {
    document.getElementById(id).style.display = id === stepId ? "block" : "none";
  });
}

function withLoading(ms, fn) {
  progressEl.classList.add("loading");
  setTimeout(() => {
    progressEl.classList.remove("loading");
    fn();
  }, ms);
}

function recentKey() {
  return `sd_oauth_recent_${provider}`;
}

function getRecentAccounts() {
  try {
    return JSON.parse(localStorage.getItem(recentKey())) || [];
  } catch (e) {
    return [];
  }
}

function saveRecentAccount(acc) {
  try {
    const list = getRecentAccounts().filter((x) => x.email !== acc.email);
    list.unshift({ email: acc.email, full_name: acc.full_name, phone: acc.phone || "" });
    localStorage.setItem(recentKey(), JSON.stringify(list.slice(0, 3)));
  } catch (e) {
    // ignore
  }
}

function suggestNameFromEmail(email) {
  const local = email.split("@")[0].replace(/[0-9]+$/g, "").replace(/[._-]+/g, " ").trim();
  if (!local) return "";
  return local
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function initials(str) {
  const clean = String(str || "U").trim();
  const parts = clean.split(/\s+/);
  return parts.length > 1
    ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
    : clean.slice(0, 2).toUpperCase();
}

function closeOrReturn() {
  if (window.opener && !window.opener.closed) {
    window.opener.postMessage({ type: "SAFEDRIVE_OAUTH_CANCEL" }, location.origin);
    window.close();
  } else {
    location.href = "login.html";
  }
}

// Khởi tạo màn hình đầu tiên: nếu người dùng từng đăng nhập thật trên máy này thì hiện tài khoản đã lưu, ngược lại mở thẳng ô nhập Email
const recent = getRecentAccounts();
if (recent.length > 0) {
  setBrandHeading("Chọn một tài khoản", `để tiếp tục tới <strong>SafeDrive</strong>`);
  const listEl = document.getElementById("chooser-list");
  listEl.innerHTML = recent
    .map(
      (a, idx) => `
      <button type="button" class="chooser-item" data-idx="${idx}">
        <span class="chooser-avatar">${escapeHtml(initials(a.full_name || a.email))}</span>
        <span class="chooser-meta">
          <strong>${escapeHtml(a.full_name || a.email)}</strong>
          <span>${escapeHtml(a.email)}</span>
        </span>
      </button>`
    )
    .join("");
  listEl.querySelectorAll("[data-idx]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const picked = recent[Number(btn.dataset.idx)];
      currentEmail = picked.email;
      goToPasswordStep(picked.full_name, picked.phone);
    });
  });
  showStep("step-chooser");
} else {
  setBrandHeading(cfg.titleStep1, cfg.subStep1);
  showStep("step-identifier");
  setTimeout(() => document.getElementById("idp-email").focus(), 80);
}

document.getElementById("use-another-btn").addEventListener("click", () => {
  setBrandHeading(cfg.titleStep1, cfg.subStep1);
  showStep("step-identifier");
  document.getElementById("idp-email").focus();
});

let rememberedName = "";
let rememberedPhone = "";

function goToPasswordStep(prefillName = "", prefillPhone = "") {
  rememberedName = prefillName;
  rememberedPhone = prefillPhone;
  withLoading(320, () => {
    setBrandHeading("Chào mừng", `Xác minh danh tính cho <strong>SafeDrive</strong>`);
    document.getElementById("pill-email").textContent = currentEmail;
    document.getElementById("pill-avatar").textContent = initials(prefillName || currentEmail);
    document.getElementById("idp-password").value = "";
    document.getElementById("err-step2").textContent = "";
    showStep("step-password");
    document.getElementById("idp-password").focus();
  });
}

function step1Next() {
  const err = document.getElementById("err-step1");
  err.textContent = "";
  const val = document.getElementById("idp-email").value.trim().toLowerCase();
  if (!val || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
    err.textContent = "Vui lòng nhập một địa chỉ email hợp lệ (VD: tenban@gmail.com)";
    return;
  }
  currentEmail = val;
  const known = getRecentAccounts().find((x) => x.email === val);
  goToPasswordStep(known ? known.full_name : "", known ? known.phone : "");
}

document.getElementById("next-to-pw-btn").addEventListener("click", step1Next);
document.getElementById("idp-email").addEventListener("keydown", (e) => {
  if (e.key === "Enter") step1Next();
});

document.getElementById("show-idp-pw").addEventListener("change", (e) => {
  document.getElementById("idp-password").type = e.target.checked ? "text" : "password";
});

function backToStep1() {
  setBrandHeading(cfg.titleStep1, cfg.subStep1);
  showStep("step-identifier");
  document.getElementById("idp-email").value = currentEmail;
  document.getElementById("idp-email").focus();
}

document.getElementById("back-step1-btn").addEventListener("click", backToStep1);
document.getElementById("back-to-email-btn").addEventListener("click", backToStep1);

function step2Next() {
  const err = document.getElementById("err-step2");
  err.textContent = "";
  const pw = document.getElementById("idp-password").value;
  if (!pw || pw.length < 4) {
    err.textContent = "Vui lòng nhập mật khẩu tài khoản để xác thực";
    return;
  }

  withLoading(400, () => {
    setBrandHeading("Đăng nhập vào SafeDrive", `Xác nhận cấp quyền truy cập từ <strong>${cfg.name}</strong>`);
    const suggested = rememberedName || suggestNameFromEmail(currentEmail);
    document.getElementById("consent-name").value = suggested;
    document.getElementById("consent-phone").value = rememberedPhone || "";
    document.getElementById("consent-lead").innerHTML =
      `Tiếp tục đăng nhập dưới tài khoản <strong>${escapeHtml(currentEmail)}</strong>`;

    if (provider === "apple") {
      const hashTag = Math.abs(
        currentEmail.split("").reduce((a, c) => (a << 5) - a + c.charCodeAt(0), 0)
      )
        .toString(36)
        .slice(0, 8);
      relayEmail = `${hashTag}@privaterelay.appleid.com`;
      document.getElementById("apple-real-email").textContent = currentEmail;
      document.getElementById("apple-relay-email").textContent = relayEmail + " (Chuyển tiếp tới hộp thư của bạn)";
      document.getElementById("apple-relay-box").style.display = "flex";
    } else {
      document.getElementById("apple-relay-box").style.display = "none";
    }

    document.getElementById("err-step3").textContent = "";
    showStep("step-consent");
  });
}

document.getElementById("next-to-consent-btn").addEventListener("click", step2Next);
document.getElementById("idp-password").addEventListener("keydown", (e) => {
  if (e.key === "Enter") step2Next();
});

document.getElementById("cancel-popup-btn").addEventListener("click", closeOrReturn);
document.getElementById("cancel-consent-btn").addEventListener("click", closeOrReturn);

document.getElementById("confirm-consent-btn").addEventListener("click", async () => {
  const err = document.getElementById("err-step3");
  err.textContent = "";
  const fullName = document.getElementById("consent-name").value.trim();
  const phone = document.getElementById("consent-phone").value.trim();

  if (!fullName) {
    err.textContent = "Vui lòng nhập tên hiển thị của bạn";
    return;
  }
  if (phone && !/^0\d{9}$/.test(phone)) {
    err.textContent = "Số điện thoại phải gồm 10 chữ số, bắt đầu bằng 0 (hoặc để trống)";
    return;
  }

  let finalEmail = currentEmail;
  if (provider === "apple") {
    const mode = document.querySelector('input[name="apple_email_mode"]:checked');
    if (mode && mode.value === "hide" && relayEmail) {
      finalEmail = relayEmail;
    }
  }

  const btn = document.getElementById("confirm-consent-btn");
  btn.disabled = true;
  btn.textContent = "Đang cấp quyền...";
  progressEl.classList.add("loading");

  try {
    const data = await api("/auth/social-login", {
      method: "POST",
      body: {
        provider,
        email: finalEmail,
        full_name: fullName,
        phone,
        provider_id: `${provider}:${currentEmail}`,
      },
    });

    saveRecentAccount({ email: currentEmail, full_name: fullName, phone });
    Session.save(data.token, data.user);

    if (window.opener && !window.opener.closed) {
      window.opener.postMessage(
        {
          type: "SAFEDRIVE_OAUTH_SUCCESS",
          token: data.token,
          user: data.user,
          message: data.message,
        },
        location.origin
      );
      window.close();
    } else {
      if (typeof Cart !== "undefined") Cart.consumePendingItem();
      const safeReturn = /^[a-zA-Z0-9_-]+\.html(\?[a-zA-Z0-9=&._%-]*)?$/.test(returnUrl)
        ? returnUrl
        : "index.html";
      location.href = safeReturn;
    }
  } catch (e) {
    err.textContent = e.message;
    btn.disabled = false;
    btn.textContent = "Tiếp tục";
    progressEl.classList.remove("loading");
  }
});
