(function () {
  if (!Cart.requireStudentAuth({ redirect: "cart.html", notice: "cart" })) {
    return;
  }

  const TRASH_SVG = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>`;

  let appliedPromo = null; // { code, label, note, discount_amount, final_amount }

  function updateFeeSummary() {
    const subtotal = Cart.total();
    const discountAmt = appliedPromo ? Math.min(subtotal, appliedPromo.discount_amount) : 0;
    const netTotal = Math.max(0, subtotal - discountAmt);
    const deposit = netTotal > 0 ? Math.round((netTotal * 0.4) / 100000) * 100000 : 0;
    const remaining = Math.max(0, netTotal - deposit);

    document.getElementById("fee-subtotal").textContent = formatMoney(subtotal);
    const discRow = document.getElementById("fee-discount-row");
    if (appliedPromo && discountAmt > 0) {
      discRow.style.display = "flex";
      document.getElementById("fee-discount-code").textContent = appliedPromo.code;
      document.getElementById("fee-discount-val").textContent = "-" + formatMoney(discountAmt);
    } else {
      discRow.style.display = "none";
    }

    document.getElementById("cart-total").textContent = formatMoney(netTotal);
    document.getElementById("fee-deposit").textContent = formatMoney(deposit);
    document.getElementById("fee-remaining").textContent = formatMoney(remaining);
    document.getElementById("fee-split-box").style.display = netTotal > 0 ? "block" : "none";
    const previewAmtEl = document.getElementById("preview-qr-amount");
    if (previewAmtEl) previewAmtEl.textContent = formatMoney(deposit);

    document.querySelectorAll(".promo-chip").forEach((chip) => {
      chip.classList.toggle("active", Boolean(appliedPromo && appliedPromo.code === chip.dataset.promo));
    });
  }

  async function applyPromoCode(rawCode) {
    const feedback = document.getElementById("promo-feedback");
    const subtotal = Cart.total();
    const clean = String(rawCode || "").trim().toUpperCase();
    document.getElementById("promo-input").value = clean;

    if (!clean) {
      appliedPromo = null;
      feedback.className = "promo-feedback";
      feedback.textContent = "";
      updateFeeSummary();
      return;
    }

    if (subtotal <= 0) {
      feedback.className = "promo-feedback is-error";
      feedback.textContent = "Vui lòng chọn khóa đào tạo trước khi áp mã ưu đãi.";
      return;
    }

    try {
      const res = await api("/enrollments/check-promo", {
        method: "POST",
        body: { code: clean, subtotal },
      });
      appliedPromo = res;
      feedback.className = "promo-feedback is-ok";
      feedback.innerHTML = `✓ <strong>${escapeHtml(res.label)}</strong> — ${escapeHtml(res.note)}`;
      updateFeeSummary();
    } catch (err) {
      appliedPromo = null;
      feedback.className = "promo-feedback is-error";
      feedback.textContent = err.message;
      updateFeeSummary();
    }
  }

  function renderCart() {
    const items = Cart.get();
    const box = document.getElementById("cart-items");
    const checkoutBtn = document.getElementById("checkout-btn");

    if (!items.length) {
      appliedPromo = null;
      box.innerHTML = `
        <div class="empty" style="padding:32px 16px">
          <div style="font-size:15px;font-weight:600;color:var(--text);margin-bottom:6px">Bạn chưa chọn khóa đào tạo nào</div>
          <p style="font-size:13.5px;color:var(--muted);margin-bottom:16px">Hãy chọn hạng bằng B1, B2 hoặc C phù hợp để lập hồ sơ giữ suất học trực tuyến.</p>
          <a href="courses.html" class="btn btn-primary">Xem bảng học phí &amp; Chọn khóa →</a>
        </div>`;
      if (checkoutBtn) checkoutBtn.disabled = true;
    } else {
      if (checkoutBtn) checkoutBtn.disabled = false;
      box.innerHTML = items
        .map((i) => {
          const hasOrig = Number(i.original_fee) > Number(i.tuition_fee);
          return `
          <div class="selected-course-card">
            <div class="selected-course-info">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px">
                <span class="badge badge-info">Hạng ${escapeHtml(i.license_type)}</span>
                ${i.start_date ? `<span style="font-size:12.5px;color:var(--muted)">Khai giảng: <strong>${formatDate(i.start_date)}</strong></span>` : ""}
              </div>
              <strong style="font-size:16px;color:var(--text);display:block">${escapeHtml(i.name)}</strong>
              ${
                i.theory_hours || i.practice_hours
                  ? `<div style="font-size:13px;color:var(--muted);margin-top:4px">${i.theory_hours || 0} giờ lý thuyết · ${i.practice_hours || 0} giờ thực hành DAT · Trọn gói không phát sinh</div>`
                  : ""
              }
            </div>
            <div class="selected-course-right">
              <div style="text-align:right">
                ${hasOrig ? `<div class="price-old">${formatMoney(i.original_fee)}</div>` : ""}
                <span class="price" style="margin:0;font-size:19px">${formatMoney(i.tuition_fee)}</span>
              </div>
              <button type="button" class="remove-subtle-btn" data-remove="${i._id}" title="Bỏ chọn khóa này">
                ${TRASH_SVG}
                <span>Bỏ chọn</span>
              </button>
            </div>
          </div>`;
        })
        .join("");

      box.querySelectorAll("[data-remove]").forEach((b) => {
        b.addEventListener("click", () => {
          Cart.remove(b.dataset.remove);
          renderCart();
        });
      });
    }
    updateFeeSummary();
  }

  // Chọn thẻ phương thức đóng học phí & ẩn/hiện khung xem trước VietQR Techcombank
  document.querySelectorAll(".pay-method-card").forEach((card) => {
    card.addEventListener("click", () => {
      document.querySelectorAll(".pay-method-card").forEach((c) => c.classList.remove("active"));
      card.classList.add("active");
      const m = card.dataset.method;
      document.getElementById("payment-method").value = m;
      const qrBox = document.getElementById("inline-vietqr-preview");
      if (qrBox) qrBox.style.display = m === "bank_transfer" ? "grid" : "none";
    });
  });

  // Hỗ trợ nút Sao chép nhanh STK & Nội dung chuyển khoản
  document.addEventListener("click", (ev) => {
    const copyBtn = ev.target && ev.target.closest ? ev.target.closest("[data-copy-text]") : null;
    if (!copyBtn) return;
    const txt = copyBtn.dataset.copyText || "";
    if (navigator.clipboard && txt) {
      navigator.clipboard.writeText(txt).then(() => toast("Đã sao chép: " + txt, "success"));
    }
  });

  // Xử lý áp mã ưu đãi
  document.getElementById("apply-promo-btn").addEventListener("click", () => {
    applyPromoCode(document.getElementById("promo-input").value);
  });
  document.getElementById("promo-input").addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      applyPromoCode(document.getElementById("promo-input").value);
    }
  });
  document.querySelectorAll(".promo-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      if (appliedPromo && appliedPromo.code === chip.dataset.promo) {
        applyPromoCode("");
      } else {
        applyPromoCode(chip.dataset.promo);
      }
    });
  });

  function showSuccessConfirmation(createdList, itemsSnapshot, method) {
    const step2 = document.getElementById("step-node-2");
    const step3 = document.getElementById("step-node-3");
    if (step2) {
      step2.classList.remove("is-active");
      step2.classList.add("is-done");
      step2.querySelector(".step-num").textContent = "✓";
    }
    if (step3) step3.classList.add("is-active");

    const student = Session.getUser() || {};
    const firstEnroll = (createdList && createdList[0]) || {};
    const codeShort = "SD-" + String(firstEnroll._id || Date.now()).slice(-6).toUpperCase();
    const netTotal = (createdList || []).reduce((s, e) => s + (e.total_fee || 0), 0);
    const totalDiscount = (createdList || []).reduce((s, e) => s + (e.discount_amount || 0), 0);
    const deposit = Math.round((netTotal * 0.4) / 100000) * 100000;
    const courseNames = itemsSnapshot.map((i) => i.name).join(", ");
    const transferMemo = `${codeShort} ${student.phone || student.full_name || "HOCVIEN"}`.trim();

    const paymentGuideHtml =
      method === "bank_transfer"
        ? `
        <div class="vietqr-guide-box">
          <div class="vietqr-meta">
            <div style="font-size:12px;font-weight:800;color:#dc2626;margin-bottom:4px">QUÉT MÃ VIETQR TECHCOMBANK ĐÓNG HỌC PHÍ ĐỢT 1</div>
            <div>Ngân hàng: <strong>TECHCOMBANK</strong></div>
            <div>Chủ tài khoản: <strong>NGUYEN QUOC HUNG</strong></div>
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              <span>Số tài khoản: <strong>1903 8213 6830 10</strong></span>
              <button type="button" class="copy-mini-btn" data-copy-text="19038213683010">Sao chép STK</button>
            </div>
            <div>Số tiền đợt 1 (40%): <strong style="color:var(--accent-dark)">${formatMoney(deposit)}</strong></div>
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              <span>Nội dung CK: <code>${escapeHtml(transferMemo)}</code></span>
              <button type="button" class="copy-mini-btn" data-copy-text="${escapeHtml(transferMemo)}">Sao chép ND</button>
            </div>
          </div>
          <img src="images/vietqr-techcombank.jpg" alt="Mã VietQR Techcombank NGUYEN QUOC HUNG" class="vietqr-img">
        </div>`
        : `
        <div class="office-guide-box">
          <strong>Hướng dẫn nộp trực tiếp tại Văn phòng Tuyển sinh:</strong>
          <p>Bạn đã được giữ suất trên hệ thống với mã hồ sơ <code>${escapeHtml(codeShort)}</code>. Vui lòng ghé văn phòng SafeDrive (Số 268 Nguyễn Văn Linh, Q. Lê Chân, Hải Phòng · 07:30 – 18:00) mang theo CCCD để chụp ảnh hồ sơ miễn phí và đóng học phí đợt 1 (dự kiến <strong>${formatMoney(deposit)}</strong>).</p>
        </div>`;

    document.getElementById("enroll-success-body").innerHTML = `
      <div class="success-summary-card">
        <div><span>Mã hồ sơ giữ suất</span><strong>${escapeHtml(codeShort)}</strong></div>
        <div><span>Khóa đào tạo</span><strong>${escapeHtml(courseNames)}</strong></div>
        ${totalDiscount > 0 ? `<div><span>Ưu đãi đã áp dụng</span><strong style="color:var(--success)">-${formatMoney(totalDiscount)} (${escapeHtml(firstEnroll.discount_code || "")})</strong></div>` : ""}
        <div><span>Học phí chính thức</span><strong style="color:var(--accent-dark)">${formatMoney(netTotal)}</strong></div>
      </div>
      ${paymentGuideHtml}
      <div class="next-steps-mini">
        <strong>Bước tiếp theo:</strong> Cán bộ tuyển sinh SafeDrive sẽ liên hệ xác nhận lịch khai giảng qua số điện thoại/email của bạn trong vòng 2 giờ làm việc. Bạn có thể xem tiến độ và biên lai bất cứ lúc nào tại mục <em>Lịch học &amp; Tiến độ</em>.
      </div>`;

    openModal("enroll-success-modal");
  }

  document.getElementById("checkout-btn").addEventListener("click", async () => {
    const errBox = document.getElementById("cart-error");
    errBox.textContent = "";
    if (!Cart.requireStudentAuth({ redirect: "cart.html", notice: "cart" })) return;

    const items = Cart.get();
    if (!items.length) {
      errBox.textContent = "Bạn chưa chọn khóa đào tạo nào";
      return;
    }

    const consentEl = document.getElementById("privacy-consent");
    if (consentEl && !consentEl.checked) {
      errBox.textContent = "Vui lòng tick đồng ý với Chính sách bảo vệ dữ liệu cá nhân trước khi hoàn tất đăng ký";
      return;
    }

    const method = document.getElementById("payment-method").value;
    const btn = document.getElementById("checkout-btn");
    btn.disabled = true;
    btn.textContent = "Đang khởi tạo hồ sơ giữ suất...";
    try {
      const res = await api("/enrollments", {
        method: "POST",
        body: {
          items: items.map((i) => ({ course_id: i._id })),
          payment_method: method,
          promo_code: appliedPromo ? appliedPromo.code : "",
          privacy_accepted: true,
        },
      });
      const snapshot = [...items];
      Cart.clear();
      renderCart();
      toast("Đã ghi nhận hồ sơ đăng ký khóa học!", "success");
      showSuccessConfirmation(res.enrollments || [], snapshot, method);
      btn.textContent = "Đã hoàn tất đăng ký";
    } catch (err) {
      if (err.status === 401) {
        Session.clear();
        Cart.requireStudentAuth({ redirect: "cart.html", notice: "expired" });
        return;
      }
      errBox.textContent = err.message;
      btn.disabled = false;
      btn.textContent = "Hoàn tất đăng ký & Giữ suất học →";
    }
  });

  renderCart();
})();
