// Component thẻ khóa học chuẩn Senior Product UI (tối ưu tỷ lệ chuyển đổi đăng ký, phân biệt màu từng hạng bằng)
const ICON_BOOK = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>`;
const ICON_WHEEL = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/><path d="M12 3v6.5M4.2 16.5l5.6-3.2M19.8 16.5l-5.6-3.2"/></svg>`;
const ICON_CAL = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="4" rx="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/></svg>`;
const ICON_ARROW = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>`;

const LICENSE_SUBTITLE = {
  B1: "Xe số tự động · Gia đình",
  B2: "Số sàn & tự động · Kinh doanh",
  C: "Xe tải trên 3.5 tấn · Vận tải",
  D: "Nâng hạng xe khách 10–30 chỗ",
};

function courseCardHtml(c) {
  const slots = c.available_slots != null ? c.available_slots : Math.max(0, c.max_students - c.enrolled_count);
  const full = slots <= 0 || c.status !== "open";
  const lowSlots = !full && slots <= 8;
  const lic = String(c.license_type || "B1").toUpperCase();
  const thumbMod =
    lic === "D" ? "license-d" : lic === "C" ? "license-c" : lic === "B2" ? "license-b2" : "license-b1";
  const catLabel = c.category_id && c.category_id.name ? c.category_id.name : "Hạng " + lic;
  const subHint = LICENSE_SUBTITLE[lic] || "Đào tạo chuẩn Bộ GTVT";

  const hasDiscount = Number(c.original_fee) > Number(c.tuition_fee);
  const discountPct = hasDiscount ? Math.round(((c.original_fee - c.tuition_fee) / c.original_fee) * 100) : 0;
  const promoTag = c.promo_label || (discountPct > 0 ? `Ưu đãi -${discountPct}%` : "");

  const hasReviews = Number(c.review_count) > 0 && Number(c.avg_rating) > 0;
  const ratingHtml = hasReviews
    ? `<span><span class="stars">${stars(c.avg_rating)}</span> <strong>${Number(c.avg_rating).toFixed(1)}</strong></span>
       <span>${c.review_count} học viên đánh giá</span>`
    : `<span class="new-course-pill">✦ Khóa mới mở tuyển sinh</span>
       <span>Cam kết trọn gói</span>`;

  const slotLabel = full
    ? c.status !== "open"
      ? "Ngừng nhận hồ sơ"
      : "Đã đủ chỉ tiêu"
    : lowSlots
    ? `Sắp hết · Còn ${slots} suất`
    : `Còn ${slots} suất`;

  return `
    <article class="course-card">
      <a href="course-detail.html?id=${c._id}" class="thumb ${thumbMod}" data-license="${escapeHtml(lic)}" aria-label="Xem chi tiết ${escapeHtml(c.name)}">
        <div class="thumb-top-row">
          <span class="thumb-badge">${escapeHtml(catLabel)}</span>
          <span class="thumb-slots ${full ? "is-full" : lowSlots ? "is-low" : ""}">${escapeHtml(slotLabel)}</span>
        </div>
        <div class="thumb-bottom-row">
          <span class="thumb-sub">${escapeHtml(subHint)}</span>
          ${promoTag ? `<span class="thumb-promo-pill">${escapeHtml(promoTag)}</span>` : ""}
        </div>
      </a>

      <div class="body">
        <h3><a href="course-detail.html?id=${c._id}">${escapeHtml(c.name)}</a></h3>
        <div class="course-specs">
          <span class="course-spec">${ICON_BOOK} ${c.theory_hours} giờ lý thuyết</span>
          <span class="course-spec">${ICON_WHEEL} ${c.practice_hours} giờ thực hành</span>
          ${c.start_date ? `<span class="course-spec course-spec-full">${ICON_CAL} Khai giảng: <strong>${formatDate(c.start_date)}</strong></span>` : ""}
        </div>

        <div class="course-rating-row">
          ${ratingHtml}
        </div>

        <div class="price-block">
          <div>
            <span class="price-label">Học phí trọn gói</span>
            ${hasDiscount ? `<div class="price-old">${formatMoney(c.original_fee)}</div>` : ""}
          </div>
          <span class="price">${formatMoney(c.tuition_fee)}</span>
        </div>

        <div class="actions actions-clean">
          <a class="btn btn-light" href="course-detail.html?id=${c._id}">Xem lộ trình</a>
          <button type="button" class="btn" data-enroll-now="${c._id}" ${full ? "disabled" : ""}>
            <span>${full ? "Đã kín chỗ" : "Đăng ký giữ suất"}</span>
            ${full ? "" : ICON_ARROW}
          </button>
        </div>
      </div>
    </article>`;
}

function bindAddToCart(container, courses) {
  container.querySelectorAll("[data-enroll-now]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const course = courses.find((c) => c._id === btn.dataset.enrollNow);
      if (!course) return;
      if (!Cart.selectCourse(course)) return;
      location.href = "cart.html";
    });
  });
}
