const courseId = new URLSearchParams(location.search).get("id");
let currentCourse = null;
let selectedRating = 0;
let loadedReviews = [];

async function loadCourse() {
  if (!courseId) {
    document.getElementById("course-desc").textContent = "Không tìm thấy khóa học.";
    return;
  }
  try {
    const c = await api("/courses/" + courseId);
    currentCourse = c;
    const slots = Math.max(0, c.max_students - c.enrolled_count);
    document.getElementById("course-title").textContent = c.name;
    document.getElementById("course-sub").innerHTML =
      escapeHtml(c.category_id && c.category_id.name ? c.category_id.name : "") +
      ' · <span class="stars">' + stars(c.avg_rating) + "</span> " + (c.avg_rating || 0) + " (" + (c.review_count || 0) + " đánh giá)";
    document.getElementById("course-desc").textContent = c.description || "Chưa có mô tả.";
    document.getElementById("course-price").textContent = formatMoney(c.tuition_fee);
    document.getElementById("course-info").innerHTML = `
      <li><span>Hạng bằng</span><strong>${escapeHtml(c.license_type)}</strong></li>
      <li><span>Giờ lý thuyết</span><strong>${c.theory_hours} giờ</strong></li>
      <li><span>Giờ thực hành</span><strong>${c.practice_hours} giờ</strong></li>
      <li><span>Khai giảng</span><strong>${c.start_date ? formatDate(c.start_date) : "Đang cập nhật"}</strong></li>
      <li><span>Số chỗ còn lại</span><strong>${slots} / ${c.max_students}</strong></li>`;
    const btn = document.getElementById("add-cart-btn");
    const nowBtn = document.getElementById("enroll-now-btn");
    if (slots <= 0 || c.status !== "open") {
      const label = c.status !== "open" ? "Khóa học đã đóng" : "Đã hết chỗ";
      btn.disabled = true;
      btn.textContent = label;
      if (nowBtn) {
        nowBtn.disabled = true;
        nowBtn.textContent = label;
      }
    }
  } catch (err) {
    document.getElementById("course-desc").textContent = err.message;
    document.getElementById("add-cart-btn").disabled = true;
    const nowBtn = document.getElementById("enroll-now-btn");
    if (nowBtn) nowBtn.disabled = true;
  }
}

async function loadReviews() {
  const box = document.getElementById("review-list");
  if (!courseId) return;
  try {
    const reviews = await api("/courses/" + courseId + "/reviews");
    loadedReviews = reviews;
    if (!reviews.length) {
      box.innerHTML = '<div class="empty">Chưa có đánh giá nào.</div>';
    } else {
      box.innerHTML = reviews
        .map(
          (r) => `
        <div class="review">
          <div class="who">${escapeHtml(r.student_id ? r.student_id.full_name : "Học viên")}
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
    box.innerHTML = '<p style="margin-top:14px"><a href="login.html?redirect=' + redir + '&notice=review">Đăng nhập Học viên</a> để viết đánh giá.</p>';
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
    box.innerHTML = '<p style="margin-top:14px;color:var(--muted);font-size:14px">Chỉ học viên đã đăng ký khóa học này mới có thể gửi đánh giá.</p>';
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
      <textarea id="review-comment" rows="3" placeholder="Chia sẻ trải nghiệm của bạn...">${escapeHtml(myReview ? myReview.comment : "")}</textarea>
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
      toast("Vui lòng chọn số sao", "error");
      return;
    }
    try {
      const res = await api("/courses/" + courseId + "/reviews", {
        method: "POST",
        body: { rating: selectedRating, comment: document.getElementById("review-comment").value },
      });
      toast((res && res.message) || "Cảm ơn bạn đã đánh giá!", "success");
      await loadReviews();
      await loadCourse();
    } catch (err) {
      toast(err.message, "error");
    }
  });
}

document.getElementById("enroll-now-btn").addEventListener("click", () => {
  if (!currentCourse) return;
  if (!Cart.requireStudentAuth({ course: currentCourse, redirect: "cart.html", notice: "enroll_now" })) return;
  Cart.add(currentCourse);
  location.href = "cart.html";
});

document.getElementById("add-cart-btn").addEventListener("click", () => {
  if (!currentCourse) return;
  if (!Cart.requireStudentAuth({ course: currentCourse, notice: "add_cart" })) return;
  if (Cart.add(currentCourse)) toast("Đã thêm vào giỏ đăng ký", "success");
  else toast("Khóa học đã có trong giỏ");
});

loadCourse();
loadReviews();
