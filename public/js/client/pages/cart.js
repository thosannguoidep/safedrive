(function () {
  // Bắt buộc đăng nhập tài khoản Học viên ngay khi truy cập trang Giỏ đăng ký
  if (!Cart.requireStudentAuth({ redirect: "cart.html", notice: "cart" })) {
    return;
  }

  function renderCart() {
    const items = Cart.get();
    const box = document.getElementById("cart-items");
    const checkoutBtn = document.getElementById("checkout-btn");

    if (!items.length) {
      box.innerHTML = '<div class="empty">Giỏ đăng ký đang trống. <a href="courses.html">Khám phá khóa học →</a></div>';
      if (checkoutBtn) checkoutBtn.disabled = true;
    } else {
      if (checkoutBtn) checkoutBtn.disabled = false;
      box.innerHTML = items
        .map(
          (i) => `
        <div class="cart-item">
          <div>
            <strong>${escapeHtml(i.name)}</strong><br>
            <span class="badge" style="margin-top:4px">Hạng ${escapeHtml(i.license_type)}</span>
          </div>
          <div style="display:flex;align-items:center;gap:12px">
            <span class="price" style="margin:0;font-size:18px">${formatMoney(i.tuition_fee)}</span>
            <button class="btn btn-danger btn-sm" data-remove="${i._id}">Xóa</button>
          </div>
        </div>`
        )
        .join("");
      box.querySelectorAll("[data-remove]").forEach((b) => {
        b.addEventListener("click", () => {
          Cart.remove(b.dataset.remove);
          renderCart();
        });
      });
    }
    document.getElementById("cart-total").textContent = formatMoney(Cart.total());
  }

  document.getElementById("checkout-btn").addEventListener("click", async () => {
    const errBox = document.getElementById("cart-error");
    errBox.textContent = "";
    if (!Cart.requireStudentAuth({ redirect: "cart.html", notice: "cart" })) return;

    const items = Cart.get();
    if (!items.length) {
      errBox.textContent = "Giỏ đăng ký đang trống";
      return;
    }

    const btn = document.getElementById("checkout-btn");
    btn.disabled = true;
    try {
      await api("/enrollments", {
        method: "POST",
        body: {
          items: items.map((i) => ({ course_id: i._id })),
          payment_method: document.getElementById("payment-method").value,
        },
      });
      Cart.clear();
      toast("Đăng ký khóa học thành công!", "success");
      setTimeout(() => (location.href = "my-schedule.html"), 900);
    } catch (err) {
      if (err.status === 401) {
        Session.clear();
        Cart.requireStudentAuth({ redirect: "cart.html", notice: "expired" });
        return;
      }
      errBox.textContent = err.message;
      btn.disabled = false;
    }
  });

  renderCart();
})();
