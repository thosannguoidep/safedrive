// Các hàm định dạng dữ liệu & escape HTML chống XSS
function formatMoney(n) {
  return (Number(n) || 0).toLocaleString("vi-VN") + " đ";
}

function formatDate(d) {
  if (!d) return "";
  return new Date(d).toLocaleDateString("vi-VN");
}

function todayLocalISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function stars(n) {
  const full = Math.max(0, Math.min(5, Math.round(n || 0)));
  return "★".repeat(full) + "☆".repeat(5 - full);
}

function escapeHtml(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
