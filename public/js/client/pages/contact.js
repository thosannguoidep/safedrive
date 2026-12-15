// Logic trang Liên hệ tư vấn (tách khỏi inline script trong contact.html)
document.addEventListener("DOMContentLoaded", () => {
  const u = Session.getUser();
  if (u && u.role === "student") {
    if (u.full_name) document.getElementById("c-name").value = u.full_name;
    if (u.phone) document.getElementById("c-phone").value = u.phone;
  }
});

document.getElementById("c-send").addEventListener("click", async () => {
  const errEl = document.getElementById("c-error");
  errEl.textContent = "";
  const name = document.getElementById("c-name").value.trim();
  const phone = document.getElementById("c-phone").value.trim();
  const msg = document.getElementById("c-msg").value.trim();

  if (!name || !phone) {
    errEl.textContent = "Vui lòng nhập họ tên và số điện thoại";
    return;
  }
  if (!/^0\d{9}$/.test(phone)) {
    errEl.textContent = "Số điện thoại phải gồm 10 chữ số, bắt đầu bằng 0";
    return;
  }

  const btn = document.getElementById("c-send");
  btn.disabled = true;
  try {
    const res = await api("/contacts", {
      method: "POST",
      body: { full_name: name, phone, message: msg },
    });
    toast(res.message || "Đã gửi yêu cầu tư vấn!", "success");
    document.getElementById("c-msg").value = "";
  } catch (e) {
    errEl.textContent = e.message;
  } finally {
    btn.disabled = false;
  }
});
