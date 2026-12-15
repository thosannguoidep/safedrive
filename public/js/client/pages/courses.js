const listBox = document.getElementById("course-list");
const licenseSelect = document.getElementById("license");
let initializedTypes = false;

function syncLicenseOptions(courses) {
  if (initializedTypes) return;
  initializedTypes = true;
  const defaults = ["B1", "B2", "C"];
  const types = [...new Set([...defaults, ...courses.map((c) => c.license_type).filter(Boolean)])];
  const current = licenseSelect.value;
  licenseSelect.innerHTML =
    '<option value="">Tất cả hạng bằng</option>' +
    types.map((t) => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join("");
  licenseSelect.value = current;
}

async function loadCourses() {
  const keyword = document.getElementById("keyword").value.trim();
  const license = licenseSelect.value;
  const params = new URLSearchParams();
  if (keyword) params.set("keyword", keyword);
  if (license) params.set("license_type", license);

  listBox.innerHTML = '<div class="empty" style="grid-column:1/-1">Đang tải...</div>';
  try {
    const courses = await api("/courses?" + params.toString());
    syncLicenseOptions(courses);
    if (!courses.length) {
      listBox.innerHTML = '<div class="empty" style="grid-column:1/-1">Không có kết quả phù hợp.</div>';
      return;
    }
    listBox.innerHTML = courses.map(courseCardHtml).join("");
    bindAddToCart(listBox, courses);
  } catch (err) {
    listBox.innerHTML = '<div class="empty" style="grid-column:1/-1">' + escapeHtml(err.message) + "</div>";
  }
}

document.getElementById("search-btn").addEventListener("click", loadCourses);
document.getElementById("keyword").addEventListener("keydown", (e) => {
  if (e.key === "Enter") loadCourses();
});
licenseSelect.addEventListener("change", loadCourses);
loadCourses();
