const listBox = document.getElementById("course-list");
const pillsBox = document.getElementById("license-pills");
const keywordInput = document.getElementById("keyword");
const sortSelect = document.getElementById("sort-by");

let allCourses = [];
let activeLicense = (new URLSearchParams(location.search).get("license") || "").toUpperCase();

function syncActivePill() {
  pillsBox.querySelectorAll(".license-pill").forEach((btn) => {
    btn.classList.toggle("active", (btn.dataset.lic || "") === activeLicense);
  });
}

function renderFilteredCourses() {
  const kw = keywordInput.value.trim().toLowerCase();
  const sortMode = sortSelect.value;

  let filtered = allCourses.filter((c) => {
    const licMatch = !activeLicense || String(c.license_type || "").toUpperCase() === activeLicense;
    const kwMatch =
      !kw ||
      String(c.name || "").toLowerCase().includes(kw) ||
      String(c.description || "").toLowerCase().includes(kw) ||
      String(c.license_type || "").toLowerCase().includes(kw);
    return licMatch && kwMatch;
  });

  if (sortMode === "price_asc") {
    filtered = [...filtered].sort((a, b) => (a.tuition_fee || 0) - (b.tuition_fee || 0));
  } else if (sortMode === "date_asc") {
    filtered = [...filtered].sort((a, b) => {
      const da = a.start_date ? new Date(a.start_date).getTime() : Number.MAX_SAFE_INTEGER;
      const db = b.start_date ? new Date(b.start_date).getTime() : Number.MAX_SAFE_INTEGER;
      return da - db;
    });
  }

  if (!filtered.length) {
    listBox.innerHTML =
      '<div class="empty" style="grid-column:1/-1">Không tìm thấy khóa đào tạo khớp bộ lọc. <button type="button" class="btn btn-light btn-sm" id="reset-filter-btn" style="margin-left:8px">Xem tất cả khóa</button></div>';
    const resetBtn = document.getElementById("reset-filter-btn");
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        activeLicense = "";
        keywordInput.value = "";
        syncActivePill();
        renderFilteredCourses();
      });
    }
    return;
  }

  listBox.innerHTML = filtered.map(courseCardHtml).join("");
  bindAddToCart(listBox, filtered);
}

async function initCatalog() {
  syncActivePill();
  listBox.innerHTML = '<div class="empty" style="grid-column:1/-1">Đang tải danh sách khóa đào tạo...</div>';
  try {
    allCourses = await api("/courses");
    renderFilteredCourses();
  } catch (err) {
    listBox.innerHTML = '<div class="empty" style="grid-column:1/-1">' + escapeHtml(err.message) + "</div>";
  }
}

pillsBox.querySelectorAll(".license-pill").forEach((btn) => {
  btn.addEventListener("click", () => {
    activeLicense = btn.dataset.lic || "";
    syncActivePill();
    renderFilteredCourses();
  });
});

keywordInput.addEventListener("input", renderFilteredCourses);
sortSelect.addEventListener("change", renderFilteredCourses);

initCatalog();
