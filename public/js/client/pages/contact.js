// Logic trang Liên hệ tư vấn (hỗ trợ chọn nhanh chủ đề + phản hồi xác nhận ngay trên trang)
document.addEventListener("DOMContentLoaded", () => {
  const u = Session.getUser();
  if (u && u.role === "student") {
    if (u.full_name) document.getElementById("c-name").value = u.full_name;
    if (u.phone) document.getElementById("c-phone").value = u.phone;
  }

  document.querySelectorAll("[data-topic]").forEach((chip) => {
    chip.addEventListener("click", () => {
      document.querySelectorAll("[data-topic]").forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      const msgBox = document.getElementById("c-msg");
      msgBox.value = chip.dataset.topic;
      msgBox.focus();
    });
  });
});

document.getElementById("c-send").addEventListener("click", async () => {
  const errEl = document.getElementById("c-error");
  const okBanner = document.getElementById("c-success-banner");
  errEl.textContent = "";
  if (okBanner) okBanner.style.display = "none";

  const name = document.getElementById("c-name").value.trim();
  const phone = document.getElementById("c-phone").value.trim();
  const msg = document.getElementById("c-msg").value.trim();

  if (!name || !phone) {
    errEl.textContent = "Vui lòng nhập đầy đủ họ tên và số điện thoại liên hệ";
    return;
  }
  if (!/^0\d{9}$/.test(phone)) {
    errEl.textContent = "Số điện thoại phải gồm 10 chữ số, bắt đầu bằng số 0";
    return;
  }

  const btn = document.getElementById("c-send");
  btn.disabled = true;
  btn.textContent = "Đang gửi yêu cầu...";
  try {
    const res = await api("/contacts", {
      method: "POST",
      body: { full_name: name, phone, message: msg },
    });
    toast(res.message || "Đã tiếp nhận yêu cầu tư vấn!", "success");
    document.getElementById("c-msg").value = "";
    document.querySelectorAll("[data-topic]").forEach((c) => c.classList.remove("active"));
    if (okBanner) {
      okBanner.innerHTML = `✓ Đã ghi nhận yêu cầu của <strong>${escapeHtml(name)}</strong> (${escapeHtml(phone)}). Cán bộ tuyển sinh SafeDrive sẽ gọi lại trong ít phút!`;
      okBanner.style.display = "block";
    }
  } catch (e) {
    errEl.textContent = e.message;
  } finally {
    btn.disabled = false;
    btn.textContent = "Gửi yêu cầu tư vấn ngay →";
  }
});
