const existing = Session.getUser();
if (existing && ["admin", "instructor", "accountant"].includes(existing.role)) {
  location.href = existing.role === "accountant" ? "audit.html" : "dashboard.html";
}

const lockedBox = document.getElementById("staff-gate-locked");
const loginArea = document.getElementById("staff-login-area");

function unlockStaffGate(notify) {
  try {
    sessionStorage.setItem("sd_staff_gate_unlocked", "1");
  } catch (e) {
    // ignore
  }
  if (lockedBox) lockedBox.style.display = "none";
  if (loginArea) loginArea.style.display = "block";
  if (notify && typeof toast === "function") {
    toast("Đã mở khóa cổng xác thực nội bộ", "success");
  }
  setTimeout(() => {
    const userField = document.getElementById("username");
    if (userField) userField.focus();
  }, 50);
}

try {
  if (sessionStorage.getItem("sd_staff_gate_unlocked") === "1") {
    unlockStaffGate(false);
  }
  const flash = sessionStorage.getItem("sd_flash_toast");
  if (flash && typeof toast === "function") {
    sessionStorage.removeItem("sd_flash_toast");
    toast(flash, "success");
  }
} catch (e) {
  // ignore
}

document.addEventListener("keydown", (e) => {
  if (typeof isStaffSecurityShortcut === "function" && isStaffSecurityShortcut(e)) {
    e.preventDefault();
    unlockStaffGate(true);
  }
});

// Cử chỉ dự phòng trên điện thoại: chạm nhanh 5 lần vào biểu tượng logo SafeDrive
const brandMark = document.querySelector(".login-brand .brand-mark");
if (brandMark) {
  let tapCount = 0;
  let tapTimer = null;
  brandMark.addEventListener("click", () => {
    tapCount += 1;
    clearTimeout(tapTimer);
    if (tapCount >= 5) {
      tapCount = 0;
      unlockStaffGate(true);
      return;
    }
    tapTimer = setTimeout(() => {
      tapCount = 0;
    }, 1600);
  });
}

const pwToggle = document.getElementById("staff-pw-toggle");
if (pwToggle) {
  pwToggle.addEventListener("click", () => {
    const input = document.getElementById("password");
    input.type = input.type === "password" ? "text" : "password";
  });
}

async function submitLogin() {
  const err = document.getElementById("error");
  err.textContent = "";
  const username = document.getElementById("username").value.trim();
  const password = document.getElementById("password").value;
  if (!username || !password) {
    err.textContent = "Vui lòng nhập tên đăng nhập và mật khẩu";
    return;
  }
  const btn = document.getElementById("login-btn");
  btn.disabled = true;
  btn.textContent = "Đang xác thực...";
  try {
    const data = await api("/auth/staff-login", { method: "POST", body: { username, password } });
    Session.save(data.token, data.user);
    location.href = data.user.role === "accountant" ? "audit.html" : "dashboard.html";
  } catch (e) {
    err.textContent = e.message;
    btn.disabled = false;
    btn.textContent = "Đăng nhập hệ thống";
  }
}

document.getElementById("login-btn").addEventListener("click", submitLogin);
document.getElementById("password").addEventListener("keydown", (e) => {
  if (e.key === "Enter") submitLogin();
});
