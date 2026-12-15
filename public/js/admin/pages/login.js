const existing = Session.getUser();
if (existing && ["admin", "instructor", "auditor"].includes(existing.role)) {
  location.href = existing.role === "auditor" ? "audit.html" : "dashboard.html";
}

try {
  const flash = sessionStorage.getItem("sd_flash_toast");
  if (flash && typeof toast === "function") {
    sessionStorage.removeItem("sd_flash_toast");
    toast(flash, "success");
  }
} catch (e) {
  // ignore
}

document.querySelectorAll("[data-demo-user]").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.getElementById("username").value = btn.dataset.demoUser;
    document.getElementById("password").value = "123456";
    document.getElementById("error").textContent = "";
  });
});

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
    location.href = data.user.role === "auditor" ? "audit.html" : "dashboard.html";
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
