(async function () {
  const box = document.getElementById("featured-courses");
  try {
    const courses = (await api("/courses")).slice(0, 3);
    if (!courses.length) {
      box.innerHTML = '<div class="empty">Chưa có khóa học nào.</div>';
      return;
    }
    box.innerHTML = courses.map(courseCardHtml).join("");
    bindAddToCart(box, courses);
  } catch (err) {
    box.innerHTML = '<div class="empty">Không tải được dữ liệu: ' + escapeHtml(err.message) + "</div>";
  }
})();
