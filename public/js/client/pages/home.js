(async function () {
  const box = document.getElementById("featured-courses");
  try {
    const courses = await api("/courses");
    if (!courses.length) {
      box.innerHTML = '<div class="empty" style="grid-column:1/-1">Hiện chưa có khóa đào tạo nào đang mở.</div>';
      return;
    }
    const featured = courses.slice(0, 3);
    box.innerHTML = featured.map(courseCardHtml).join("");
    bindAddToCart(box, featured);
  } catch (err) {
    box.innerHTML = '<div class="empty" style="grid-column:1/-1">Không tải được dữ liệu: ' + escapeHtml(err.message) + "</div>";
  }
})();
