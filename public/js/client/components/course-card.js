// Component thẻ khóa học chuẩn Product UI (dùng chung cho Trang chủ & Danh sách khóa học)
const ICON_BOOK = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>`;
const ICON_WHEEL = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/><path d="M12 3v6.5M4.2 16.5l5.6-3.2M19.8 16.5l-5.6-3.2"/></svg>`;
const ICON_CAL = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="4" rx="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/></svg>`;
const ICON_CART_PLUS = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/><line x1="12" x2="12" y1="9" y2="15"/><line x1="9" x2="15" y1="12" y2="12"/></svg>`;

function courseCardHtml(c) {
  const slots = c.available_slots != null ? c.available_slots : Math.max(0, c.max_students - c.enrolled_count);
  const full = slots <= 0 || c.status !== "open";
  const lic = String(c.license_type || "B1").toUpperCase();
  const thumbMod = lic === "C" ? "license-c" : lic === "B2" ? "license-b2" : "license-b1";
  const catLabel = c.category_id && c.category_id.name ? c.category_id.name : "Hạng " + lic;

  return `
    <article class="course-card">
      <div class="thumb ${thumbMod}" data-license="${escapeHtml(lic)}">
        <span class="thumb-badge">${escapeHtml(catLabel)}</span>
        <span class="thumb-slots ${full ? "is-full" : ""}">
          ${full ? (c.status !== "open" ? "Ngừng tuyển" : "Đã kín chỗ") : "Còn " + slots + " chỗ"}
        </span>
      </div>
      <div class="body">
        <h3><a href="course-detail.html?id=${c._id}">${escapeHtml(c.name)}</a></h3>
        <div class="course-specs">
          <span class="course-spec">${ICON_BOOK} ${c.theory_hours}h lý thuyết</span>
          <span class="course-spec">${ICON_WHEEL} ${c.practice_hours}h thực hành</span>
          ${c.start_date ? `<span class="course-spec">${ICON_CAL} KG: ${formatDate(c.start_date)}</span>` : ""}
        </div>
        <div class="course-rating-row">
          <span><span class="stars">${stars(c.avg_rating)}</span> <strong>${c.avg_rating || "Mới"}</strong></span>
          <span>${c.review_count || 0} đánh giá</span>
        </div>
        <div class="price-block">
          <span class="price-label">Học phí trọn gói</span>
          <span class="price">${formatMoney(c.tuition_fee)}</span>
        </div>
        <div class="actions actions-3">
          <a class="btn btn-light" href="course-detail.html?id=${c._id}">Chi tiết</a>
          <button class="btn btn-light" title="Thêm vào giỏ đăng ký" aria-label="Thêm vào giỏ đăng ký" data-add="${c._id}" ${full ? "disabled" : ""}>
            ${ICON_CART_PLUS}
          </button>
          <button class="btn" data-enroll-now="${c._id}" ${full ? "disabled" : ""}>
            ${full ? "Hết chỗ" : "Đăng ký ngay"}
          </button>
        </div>
      </div>
    </article>`;
}

function bindAddToCart(container, courses) {
  container.querySelectorAll("[data-add]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const course = courses.find((c) => c._id === btn.dataset.add);
      if (!course) return;
      if (!Cart.requireStudentAuth({ course, notice: "add_cart" })) return;
      if (Cart.add(course)) toast("Đã thêm khóa học vào giỏ đăng ký", "success");
      else toast("Khóa học này đã có trong giỏ đăng ký");
    });
  });

  container.querySelectorAll("[data-enroll-now]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const course = courses.find((c) => c._id === btn.dataset.enrollNow);
      if (!course) return;
      if (!Cart.requireStudentAuth({ course, redirect: "cart.html", notice: "enroll_now" })) return;
      Cart.add(course);
      location.href = "cart.html";
    });
  });
}
