// Cửa sổ OAuth cho Apple & Facebook (Riêng Google sử dụng 100% Google OAuth 2.0 API thật tại accounts.google.com)
const params = new URLSearchParams(location.search);
const rawProvider = (params.get("provider") || "").toLowerCase();
if (!["apple", "facebook"].includes(rawProvider)) {
  location.replace("login.html");
}
const provider = ["apple", "facebook"].includes(rawProvider) ? rawProvider : "apple";
const returnUrl = params.get("return") || "index.html";

const ERROR_ICON_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" style="flex-shrink:0"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>`;

const GOOGLE_AVATAR_PALETTE = ["#1a73e8", "#0b8043", "#d93025", "#9334e6", "#e37400", "#007b83"];

const PROVIDERS = {
  google: {
    name: "Google",
    docTitle: "Đăng nhập - Tài khoản Google",
    topLabel: "Đăng nhập bằng Google",
    titleStep1: "Đăng nhập",
    subStep1: `để tiếp tục tới <button type="button" class="google-rp-btn" id="toggle-rp-info">SafeDrive</button>`,
    emailLabel: "Email hoặc số điện thoại",
    hintHtml:
      'Không phải máy tính của bạn? Hãy sử dụng cửa sổ duyệt web riêng tư để đăng nhập. <span class="google-inline-link">Tìm hiểu thêm về cách sử dụng Chế độ khách</span>',
    logo: `<svg width="40" height="40" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>`,
    smallIcon: `<svg width="16" height="16" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.54-5.17 3.54-8.97z"/></svg>`,
  },
  apple: {
    name: "Apple",
    docTitle: "Đăng nhập bằng Tài khoản Apple — SafeDrive",
    topLabel: "Đăng nhập bằng Tài khoản Apple",
    titleStep1: "Tài khoản Apple",
    subStep1: "Sử dụng ID Apple của bạn để đăng nhập vào <strong>SafeDrive</strong>",
    emailLabel: "Email hoặc ID Apple",
    hintHtml: "Bạn có thể chọn chia sẻ email thật hoặc sử dụng tính năng Ẩn Email của tôi ở bước kế tiếp.",
    logo: `<svg width="34" height="34" viewBox="0 0 24 24" fill="#000000"><path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.53 4.08zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/></svg>`,
    smallIcon: `<svg width="15" height="15" viewBox="0 0 24 24" fill="#000000"><path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.53 4.08zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/></svg>`,
  },
  facebook: {
    name: "Facebook",
    docTitle: "Đăng nhập Facebook — SafeDrive",
    topLabel: "facebook",
    titleStep1: "Đăng nhập Facebook",
    subStep1: "Đăng nhập để kết nối tài khoản của bạn với <strong>SafeDrive</strong>",
    emailLabel: "Email liên kết Facebook",
    hintHtml: "SafeDrive không bao giờ tự ý đăng bài lên Facebook của bạn.",
    logo: `<svg width="36" height="36" viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#1877F2"/><path fill="#FFFFFF" d="M16.67 15.47l.53-3.47h-3.33V9.75c0-.95.46-1.88 1.96-1.88h1.52V4.92s-1.38-.24-2.69-.24c-2.75 0-4.54 1.66-4.54 4.68V12H7.07v3.47h3.05v8.39a12.1 12.1 0 0 0 3.75 0v-8.39h2.8z"/></svg>`,
    smallIcon: `<svg width="16" height="16" viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#FFFFFF"/><path fill="#1877F2" d="M16.67 15.47l.53-3.47h-3.33V9.75c0-.95.46-1.88 1.96-1.88h1.52V4.92s-1.38-.24-2.69-.24c-2.75 0-4.54 1.66-4.54 4.68V12H7.07v3.47h3.05v8.39a12.1 12.1 0 0 0 3.75 0v-8.39h2.8z"/></svg>`,
  },
};

const cfg = PROVIDERS[provider];
document.body.className = "theme-" + provider;
document.title = cfg.docTitle;
document.getElementById("oauth-topbar").innerHTML = `${cfg.smallIcon}<span>${cfg.topLabel}</span>`;
document.getElementById("idp-email-label").textContent = cfg.emailLabel;
document.getElementById("idp-step1-hint").innerHTML = cfg.hintHtml;
document.getElementById("oauth-footer-brand").textContent = `${cfg.name} OAuth 2.0`;
document.getElementById("consent-idp-icon").innerHTML = cfg.logo;

// Điều chỉnh nhãn nút phụ ở Bước 1 và Bước 2 tùy theo Google hay Apple/Facebook
const secondaryStep1Btn = document.getElementById("secondary-step1-btn");
const backStep1Btn = document.getElementById("back-step1-btn");
if (provider !== "google") {
  secondaryStep1Btn.style.display = "none";
  backStep1Btn.textContent = "Quay lại";
}

const progressEl = document.getElementById("oauth-progress");
const brandHead = document.getElementById("oauth-brand-head");
const leftAccountChip = document.getElementById("left-account-chip");
const rpCallout = document.getElementById("rp-info-callout");

let currentEmail = "";
let relayEmail = "";
let rememberedName = "";
let rememberedPhone = "";

function pickGoogleColor(seedStr) {
  let hash = 0;
  const s = String(seedStr || "G");
  for (let i = 0; i < s.length; i++) hash = (hash * 31 + s.charCodeAt(i)) | 0;
  return GOOGLE_AVATAR_PALETTE[Math.abs(hash) % GOOGLE_AVATAR_PALETTE.length];
}

function buildGoogleSvgAvatar(nameOrEmail) {
  const letter = initials(nameOrEmail).slice(0, 1) || "G";
  const bg = pickGoogleColor(nameOrEmail);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><circle cx="48" cy="48" r="48" fill="${bg}"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="Roboto,Arial,sans-serif" font-size="42" font-weight="500">${letter}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function setError(elId, wrapId, msg) {
  const el = document.getElementById(elId);
  const wrap = wrapId ? document.getElementById(wrapId) : null;
  if (!el) return;
  if (!msg) {
    el.innerHTML = "";
    if (wrap) wrap.classList.remove("has-error");
  } else {
    el.innerHTML = `${ERROR_ICON_SVG}<span>${escapeHtml(msg)}</span>`;
    if (wrap) wrap.classList.add("has-error");
  }
}

function setBrandHeading(title, subHtml, showLeftPill = false) {
  const showSub = !(provider === "google" && showLeftPill);
  brandHead.innerHTML = `
    <div class="brand-logo">${cfg.logo}</div>
    <h1>${escapeHtml(title)}</h1>
    ${showSub && subHtml ? `<p>${subHtml}</p>` : ""}`;

  if (rpCallout) rpCallout.style.display = "none";
  const rpBtn = document.getElementById("toggle-rp-info");
  if (rpBtn && rpCallout) {
    rpBtn.addEventListener("click", () => {
      rpCallout.style.display = rpCallout.style.display === "none" ? "block" : "none";
    });
  }

  if (provider === "google" && showLeftPill) {
    const color = pickGoogleColor(currentEmail);
    const pillAvatar = document.getElementById("left-pill-avatar");
    pillAvatar.style.background = color;
    pillAvatar.textContent = initials(rememberedName || currentEmail).slice(0, 1);
    document.getElementById("left-pill-email").textContent = currentEmail;
    leftAccountChip.style.display = "inline-flex";
  } else {
    leftAccountChip.style.display = "none";
  }
}

const ALL_STEPS = [
  "step-chooser",
  "step-identifier",
  "step-create-google",
  "step-password",
  "step-consent",
];

function showStep(stepId) {
  ALL_STEPS.forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.style.display = id === stepId ? "flex" : "none";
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
    list.unshift({
      email: acc.email,
      full_name: acc.full_name,
      phone: acc.phone || "",
      avatar: acc.avatar || "",
    });
    localStorage.setItem(recentKey(), JSON.stringify(list.slice(0, 4)));
  } catch (e) {
    // ignore
  }
}

function suggestNameFromEmail(email) {
  const local = String(email || "")
    .split("@")[0]
    .replace(/[0-9]+$/g, "")
    .replace(/[._-]+/g, " ")
    .trim();
  if (!local) return "Người dùng Google";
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

function renderChooser() {
  const recent = getRecentAccounts();
  if (recent.length === 0) return false;

  setBrandHeading(
    "Chọn một tài khoản",
    provider === "google"
      ? `để tiếp tục tới <button type="button" class="google-rp-btn" id="toggle-rp-info">SafeDrive</button>`
      : `để tiếp tục tới <strong>SafeDrive</strong>`,
    false
  );
  const listEl = document.getElementById("chooser-list");
  listEl.innerHTML = recent
    .map((a, idx) => {
      const bg = pickGoogleColor(a.email);
      const letter = escapeHtml(initials(a.full_name || a.email).slice(0, 1));
      return `
      <button type="button" class="chooser-item" data-idx="${idx}">
        <span class="chooser-avatar" style="background:${bg}">${letter}</span>
        <span class="chooser-meta">
          <strong>${escapeHtml(a.full_name || suggestNameFromEmail(a.email))}</strong>
          <span>${escapeHtml(a.email)}</span>
        </span>
      </button>`;
    })
    .join("");

  listEl.querySelectorAll("[data-idx]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const picked = recent[Number(btn.dataset.idx)];
      currentEmail = picked.email;
      goToPasswordStep(picked.full_name, picked.phone);
    });
  });
  showStep("step-chooser");
  return true;
}

// Khởi tạo màn hình đầu tiên
if (!renderChooser()) {
  setBrandHeading(cfg.titleStep1, cfg.subStep1, false);
  showStep("step-identifier");
  setTimeout(() => document.getElementById("idp-email").focus(), 80);
}

document.getElementById("use-another-btn").addEventListener("click", () => {
  setBrandHeading(cfg.titleStep1, cfg.subStep1, false);
  setError("err-step1", "field-wrap-email", "");
  showStep("step-identifier");
  document.getElementById("idp-email").focus();
});

// Nút "Bạn quên địa chỉ email?" chuẩn Google
document.getElementById("forgot-email-btn").addEventListener("click", () => {
  const tip = document.getElementById("forgot-email-tip");
  const recent = getRecentAccounts();
  if (recent.length > 0) {
    tip.innerHTML = `Gợi ý tài khoản đã dùng trên trình duyệt này: <strong>${escapeHtml(recent[0].email)}</strong>`;
    document.getElementById("idp-email").value = recent[0].email;
  } else {
    tip.textContent = "Hãy nhập địa chỉ Gmail của bạn (bạn có thể gõ phần tên trước @gmail.com, hệ thống tự động điền đuôi @gmail.com).";
  }
  tip.style.display = "block";
  document.getElementById("idp-email").focus();
});

// Nút "Tạo tài khoản" chuẩn Google ở Bước 1 -> mở bước Tạo Tài khoản Google mới
secondaryStep1Btn.addEventListener("click", () => {
  withLoading(240, () => {
    setBrandHeading("Tạo Tài khoản Google", "Nhập họ tên và địa chỉ Gmail bạn muốn sử dụng", false);
    setError("err-create-google", null, "");
    showStep("step-create-google");
    document.getElementById("new-g-lastname").focus();
  });
});

document.getElementById("back-from-create-btn").addEventListener("click", () => {
  setBrandHeading(cfg.titleStep1, cfg.subStep1, false);
  showStep("step-identifier");
  document.getElementById("idp-email").focus();
});

document.getElementById("submit-create-google-btn").addEventListener("click", () => {
  const last = document.getElementById("new-g-lastname").value.trim();
  const first = document.getElementById("new-g-firstname").value.trim();
  let rawMail = document.getElementById("new-g-email").value.trim().toLowerCase();
  const pw = document.getElementById("new-g-password").value;

  if (!first) {
    setError("err-create-google", null, "Hãy nhập tên của bạn");
    return;
  }
  if (!rawMail) {
    setError("err-create-google", null, "Chọn một địa chỉ Gmail");
    return;
  }
  if (!rawMail.includes("@")) {
    rawMail = `${rawMail}@gmail.com`;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawMail)) {
    setError("err-create-google", null, "Địa chỉ Gmail không hợp lệ");
    return;
  }
  if (!pw || pw.length < 6) {
    setError("err-create-google", null, "Sử dụng 6 ký tự trở lên cho mật khẩu của bạn");
    return;
  }

  setError("err-create-google", null, "");
  currentEmail = rawMail;
  rememberedName = [last, first].filter(Boolean).join(" ");
  rememberedPhone = "";
  openConsentStep();
});

function goToPasswordStep(prefillName = "", prefillPhone = "") {
  rememberedName = prefillName || suggestNameFromEmail(currentEmail);
  rememberedPhone = prefillPhone || "";
  withLoading(280, () => {
    setBrandHeading("Chào mừng", `Xác minh danh tính cho <strong>SafeDrive</strong>`, true);
    document.getElementById("pill-email").textContent = currentEmail;
    document.getElementById("pill-avatar").textContent = initials(rememberedName || currentEmail).slice(0, 1);
    document.getElementById("idp-password").value = "";
    document.getElementById("forgot-pw-tip").style.display = "none";
    setError("err-step2", "field-wrap-pw", "");
    showStep("step-password");
    document.getElementById("idp-password").focus();
  });
}

function normalizeGoogleIdentifier(raw) {
  const val = String(raw || "").trim().toLowerCase();
  if (!val) return "";
  // Giống accounts.google.com thật: gõ "minh.nguyen" tự hiểu là "minh.nguyen@gmail.com"
  if (provider === "google" && !val.includes("@") && /^[a-z0-9._+-]{3,40}$/.test(val) && !/^0\d{8,10}$/.test(val)) {
    return `${val}@gmail.com`;
  }
  return val;
}

function step1Next() {
  setError("err-step1", "field-wrap-email", "");
  const rawInput = document.getElementById("idp-email").value;
  const val = normalizeGoogleIdentifier(rawInput);

  if (!val) {
    setError("err-step1", "field-wrap-email", "Hãy nhập email hoặc số điện thoại");
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
    setError("err-step1", "field-wrap-email", "Không tìm thấy Tài khoản Google hợp lệ. Vui lòng nhập địa chỉ email đầy đủ.");
    return;
  }

  document.getElementById("idp-email").value = val;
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

function backToAccountSelection() {
  if (!renderChooser()) {
    setBrandHeading(cfg.titleStep1, cfg.subStep1, false);
    showStep("step-identifier");
    document.getElementById("idp-email").value = currentEmail;
    document.getElementById("idp-email").focus();
  }
}

leftAccountChip.addEventListener("click", backToAccountSelection);
document.getElementById("back-to-email-btn").addEventListener("click", backToAccountSelection);

backStep1Btn.addEventListener("click", () => {
  if (provider === "google") {
    const tip = document.getElementById("forgot-pw-tip");
    tip.textContent = "Nhập mật khẩu tài khoản Google của bạn (tối thiểu 4 ký tự) hoặc nhấn vào email ở bên trái để chọn tài khoản khác.";
    tip.style.display = "block";
    document.getElementById("idp-password").focus();
  } else {
    backToAccountSelection();
  }
});

function openConsentStep() {
  withLoading(320, () => {
    const resolvedName = rememberedName || suggestNameFromEmail(currentEmail);
    rememberedName = resolvedName;

    setBrandHeading(
      "Đăng nhập vào SafeDrive",
      `Xác nhận cấp quyền truy cập từ <strong>${cfg.name}</strong>`,
      true
    );

    const gPreview = document.getElementById("google-consent-name-preview");
    if (gPreview) {
      gPreview.textContent = `${resolvedName} (${currentEmail})`;
    }

    const consentNameInput = document.getElementById("consent-name");
    if (consentNameInput) consentNameInput.value = resolvedName;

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

    setError("err-step3", null, "");
    showStep("step-consent");
  });
}

function step2Next() {
  setError("err-step2", "field-wrap-pw", "");
  const pw = document.getElementById("idp-password").value;
  if (!pw) {
    setError("err-step2", "field-wrap-pw", "Hãy nhập mật khẩu");
    return;
  }
  if (pw.length < 4) {
    setError("err-step2", "field-wrap-pw", "Mật khẩu không chính xác. Hãy thử lại hoặc chọn Bạn quên mật khẩu.");
    return;
  }
  openConsentStep();
}

document.getElementById("next-to-consent-btn").addEventListener("click", step2Next);
document.getElementById("idp-password").addEventListener("keydown", (e) => {
  if (e.key === "Enter") step2Next();
});

document.getElementById("cancel-popup-btn").addEventListener("click", closeOrReturn);
document.getElementById("cancel-consent-btn").addEventListener("click", closeOrReturn);

// Chuyển đổi ngôn ngữ nhanh trên thanh footer chuẩn Google
const langSelect = document.getElementById("google-lang-select");
if (langSelect) {
  langSelect.addEventListener("change", () => {
    const isEn = langSelect.value === "en";
    const links = document.querySelectorAll(".google-footer-links a");
    if (links.length === 3) {
      links[0].textContent = isEn ? "Help" : "Trợ giúp";
      links[1].textContent = isEn ? "Privacy" : "Quyền riêng tư";
      links[2].textContent = isEn ? "Terms" : "Điều khoản";
    }
  });
}

document.getElementById("confirm-consent-btn").addEventListener("click", async () => {
  setError("err-step3", null, "");
  const nameFromInput = document.getElementById("consent-name")
    ? document.getElementById("consent-name").value.trim()
    : "";
  const fullName =
    provider === "google"
      ? rememberedName || suggestNameFromEmail(currentEmail)
      : nameFromInput || rememberedName || suggestNameFromEmail(currentEmail);

  let finalEmail = currentEmail;
  if (provider === "apple") {
    const mode = document.querySelector('input[name="apple_email_mode"]:checked');
    if (mode && mode.value === "hide" && relayEmail) {
      finalEmail = relayEmail;
    }
  }

  const avatar = provider === "google" ? buildGoogleSvgAvatar(fullName || currentEmail) : "";

  const btn = document.getElementById("confirm-consent-btn");
  btn.disabled = true;
  btn.textContent = provider === "google" ? "Đang đăng nhập..." : "Đang cấp quyền...";
  progressEl.classList.add("loading");

  try {
    const data = await api("/auth/social-login", {
      method: "POST",
      body: {
        provider,
        email: finalEmail,
        full_name: fullName,
        phone: rememberedPhone || "",
        avatar,
        provider_id: `${provider}:${currentEmail}`,
      },
    });

    saveRecentAccount({
      email: currentEmail,
      full_name: data.user.full_name || fullName,
      phone: data.user.phone || rememberedPhone || "",
      avatar: data.user.avatar || avatar,
    });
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
    setError("err-step3", null, e.message);
    btn.disabled = false;
    btn.textContent = "Tiếp tục";
    progressEl.classList.remove("loading");
  }
});
