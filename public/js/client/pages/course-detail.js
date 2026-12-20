const courseId = new URLSearchParams(location.search).get("id");
let currentCourse = null;
let selectedRating = 0;
let loadedReviews = [];

const DAT_KM_BY_LICENSE = { B1: "710 km", B2: "810 km", C: "825 km", D: "710 km nâng hạng" };

function buildCurriculumHtml(c) {
  const lic = String(c.license_type || "B2").toUpperCase();
  const datKm = DAT_KM_BY_LICENSE[lic] || "810 km";
  const stages = [
    {
      step: "Giai đoạn 1 · Tuần 1–2",
      title: `Lý thuyết Luật GTĐB & Mô phỏng (${c.theory_hours} giờ quy chuẩn)`,
      desc: "Nắm chắc hệ thống biển báo, mẹo giải nhanh 600 câu trắc nghiệm (đặc biệt 60 câu điểm liệt) và thực hành phần mềm 120 tình huống giao thông mô phỏng.",
    },
    {
      step: "Giai đoạn 2 · Tuần 3–6",
      title: "Kỹ thuật lái cơ bản & 11 bài Sa hình tiêu chuẩn",
      desc: "Làm quen thao tác vô-lăng, chân phanh/côn/ga, đề-pa lên dốc, ghép xe dọc - ghép xe ngang trên bãi tập kích thước chuẩn sát hạch.",
    },
    {
      step: "Giai đoạn 3 · Tuần 7–10",
      title: `Thực hành đường trường thiết bị giám sát DAT (${datKm})`,
      desc: `Chạy thực tế ngoài đường giao thông đô thị, quốc lộ và ban đêm cùng giảng viên để tích lũy đủ ${datKm} và ${c.practice_hours} giờ thực hành hợp lệ.`,
    },
    {
      step: "Giai đoạn 4 · Trước kỳ thi",
      title: "Tổng ôn xe gắn cảm biến (xe chip) & Thi sát hạch Sở GTVT",
      desc: "Thi thử tốt nghiệp, làm quen tâm lý trên sân thi cảm biến chấm điểm tự động và tham dự kỳ sát hạch cấp GPLX quốc gia.",
    },
  ];

  return stages
    .map(
      (s) => `
      <div class="curriculum-step">
        <div class="curriculum-badge">${escapeHtml(s.step)}</div>
        <h4>${escapeHtml(s.title)}</h4>
        <p>${escapeHtml(s.desc)}</p>
      </div>`
    )
    .join("");
}

async function loadCourse() {
  if (!courseId) {
    document.getElementById("course-desc").textContent = "Không tìm thấy khóa học.";
    return;
  }
  try {
    const c = await api("/courses/" + courseId);
    currentCourse = c;
    document.title = `${c.name} — SafeDrive`;
    const slots = Math.max(0, c.max_students - c.enrolled_count);
    const lowSlots = slots > 0 && slots <= 8;

    document.getElementById("crumb-course-name").textContent = c.name;
    document.getElementById("course-title").textContent = c.name;

    const catName = c.category_id && c.category_id.name ? c.category_id.name : "Hạng " + c.license_type;
    const hasReviews = Number(c.review_count) > 0 && Number(c.avg_rating) > 0;
    document.getElementById("course-sub").innerHTML = hasReviews
      ? `${escapeHtml(catName)} · <span class="stars">${stars(c.avg_rating)}</span> <strong>${Number(c.avg_rating).toFixed(1)}</strong> (${c.review_count} đánh giá thực tế)`
      : `${escapeHtml(catName)} · <span class="new-course-pill" style="background:rgba(255,255,255,0.16);color:#fff;border-color:rgba(255,255,255,0.25)">✦ Đang mở tuyển sinh khóa mới</span>`;

    document.getElementById("course-desc").textContent = c.description || "Chương trình đào tạo chuẩn quy chuẩn Bộ GTVT.";
    document.getElementById("course-curriculum").innerHTML = buildCurriculumHtml(c);

    const hasDiscount = Number(c.original_fee) > Number(c.tuition_fee);
    if (hasDiscount) {
      const oldEl = document.getElementById("course-old-price");
      oldEl.textContent = formatMoney(c.original_fee);
      oldEl.style.display = "block";
      const pct = Math.round(((c.original_fee - c.tuition_fee) / c.original_fee) * 100);
      const pill = document.getElementById("course-promo-pill");
      pill.textContent = c.promo_label || `Ưu đãi -${pct}%`;
      pill.style.display = "inline-flex";
    }

    document.getElementById("course-price").textContent = formatMoney(c.tuition_fee);
    document.getElementById("mobile-course-price").textContent = formatMoney(c.tuition_fee);

    const firstDeposit = Math.round((c.tuition_fee * 0.4) / 100000) * 100000;
    document.getElementById("course-installment-hint").innerHTML =
      `Đóng đợt 1 giữ chỉ tiêu chỉ từ <strong>${formatMoney(firstDeposit)}</strong> (40%), phần còn lại chia đóng theo tiến độ học.`;

    const slotBadgeStyle = slots <= 0 ? "color:var(--danger)" : lowSlots ? "color:var(--accent-dark)" : "color:var(--success)";
    document.getElementById("course-info").innerHTML = `
      <li><span>Hạng giấy phép</span><strong>Hạng ${escapeHtml(c.license_type)}</strong></li>
      <li><span>Thời lượng lý thuyết</span><strong>${c.theory_hours} giờ</strong></li>
      <li><span>Thực hành &amp; DAT</span><strong>${c.practice_hours} giờ (${DAT_KM_BY_LICENSE[String(c.license_type).toUpperCase()] || "810 km"})</strong></li>
      <li><span>Ngày khai giảng dự kiến</span><strong>${c.start_date ? formatDate(c.start_date) : "Mở lớp hàng tuần"}</strong></li>
      <li><span>Chỉ tiêu còn nhận</span><strong style="${slotBadgeStyle}">${slots <= 0 ? "Đã đủ chỉ tiêu" : `Còn ${slots} / ${c.max_students} suất`}</strong></li>`;

    const nowBtn = document.getElementById("enroll-now-btn");
    const mobBtn = document.getElementById("mobile-enroll-btn");
    if (slots <= 0 || c.status !== "open") {
      const label = c.status !== "open" ? "Khóa học đã ngừng nhận hồ sơ" : "Đã đủ chỉ tiêu khóa này";
      if (nowBtn) {
        nowBtn.disabled = true;
        nowBtn.textContent = label;
      }
      if (mobBtn) {
        mobBtn.disabled = true;
        mobBtn.textContent = "Hết suất";
      }
    }
  } catch (err) {
    document.getElementById("course-desc").textContent = err.message;
    const nowBtn = document.getElementById("enroll-now-btn");
    const mobBtn = document.getElementById("mobile-enroll-btn");
    if (nowBtn) nowBtn.disabled = true;
    if (mobBtn) mobBtn.disabled = true;
  }
}

async function loadReviews() {
  const box = document.getElementById("review-list");
  if (!courseId) return;
  try {
    const reviews = await api("/courses/" + courseId + "/reviews");
    loadedReviews = reviews;
    if (!reviews.length) {
      box.innerHTML = '<div class="empty">Khóa học mới mở tuyển sinh, chưa có nhận xét từ học viên khóa trước.</div>';
    } else {
      box.innerHTML = reviews
        .map(
          (r) => `
        <div class="review">
          <div class="who">${escapeHtml(r.student_id ? r.student_id.full_name : "Học viên SafeDrive")}
            <span class="stars">${stars(r.rating)}</span></div>
          <div class="when">${formatDate(r.createdAt)}</div>
          <div>${escapeHtml(r.comment)}</div>
        </div>`
        )
        .join("");
    }
    await renderReviewForm();
  } catch (err) {
    box.innerHTML = '<div class="empty">' + escapeHtml(err.message) + "</div>";
  }
}

async function renderReviewForm() {
  const box = document.getElementById("review-form-box");
  const user = Session.getUser();
  if (!user || user.role !== "student") {
    const redir = encodeURIComponent("course-detail.html?id=" + courseId);
    box.innerHTML = '<p style="margin-top:14px;font-size:13.5px"><a href="login.html?redirect=' + redir + '&notice=review">Đăng nhập tài khoản Học viên</a> để gửi đánh giá sau khóa học.</p>';
    return;
  }

  let isEnrolled = false;
  try {
    const myEnrolls = await api("/enrollments/me");
    isEnrolled = myEnrolls.some(
      (e) => e.status !== "cancelled" && String((e.course_id && e.course_id._id) || e.course_id) === String(courseId)
    );
  } catch (e) {
    isEnrolled = false;
  }

  if (!isEnrolled) {
    box.innerHTML = '<p style="margin-top:14px;color:var(--muted);font-size:13.5px">Chỉ học viên có hồ sơ theo học khóa này mới có thể gửi đánh giá xác thực.</p>';
    return;
  }

  const myReview = loadedReviews.find((r) => r.student_id && String(r.student_id._id) === String(user.id));
  selectedRating = myReview ? Number(myReview.rating) : 0;

  box.innerHTML = `
    <h3 style="margin:18px 0 8px">${myReview ? "Cập nhật đánh giá của bạn" : "Viết đánh giá của bạn"}</h3>
    <div class="star-picker" id="star-picker">
      ${[1, 2, 3, 4, 5].map((n) => `<span data-n="${n}" class="${n <= selectedRating ? "on" : ""}">★</span>`).join("")}
    </div>
    <div class="form-group" style="margin-top:10px">
      <textarea id="review-comment" rows="3" placeholder="Chia sẻ trải nghiệm thực tế của bạn về giảng viên, xe tập và sân sát hạch...">${escapeHtml(myReview ? myReview.comment : "")}</textarea>
    </div>
    <button class="btn btn-primary" id="review-submit">${myReview ? "Cập nhật đánh giá" : "Gửi đánh giá"}</button>`;

  const picker = document.getElementById("star-picker");
  picker.querySelectorAll("span").forEach((s) => {
    s.addEventListener("click", () => {
      selectedRating = Number(s.dataset.n);
      picker.querySelectorAll("span").forEach((x) => {
        x.classList.toggle("on", Number(x.dataset.n) <= selectedRating);
      });
    });
  });

  document.getElementById("review-submit").addEventListener("click", async () => {
    if (!selectedRating) {
      toast("Vui lòng chọn mức đánh giá từ 1 đến 5 sao", "error");
      return;
    }
    try {
      const res = await api("/courses/" + courseId + "/reviews", {
        method: "POST",
        body: { rating: selectedRating, comment: document.getElementById("review-comment").value },
      });
      toast((res && res.message) || "Cảm ơn bạn đã gửi đánh giá!", "success");
      await loadReviews();
      await loadCourse();
    } catch (err) {
      toast(err.message, "error");
    }
  });
}

function triggerEnrollNow() {
  if (!currentCourse) return;
  if (!Cart.selectCourse(currentCourse)) return;
  location.href = "cart.html";
}

document.getElementById("enroll-now-btn").addEventListener("click", triggerEnrollNow);
document.getElementById("mobile-enroll-btn").addEventListener("click", triggerEnrollNow);

loadCourse();
loadReviews();
