const user = initAdmin("reports", "Báo cáo thống kê");

async function loadReport() {
  try {
    const s = await api("/reports/summary");
    document.getElementById("stats").innerHTML = `
      <div class="stat"><div class="label">Tổng học viên</div><div class="value">${s.totalStudents}</div></div>
      <div class="stat orange"><div class="label">Tổng đơn đăng ký</div><div class="value">${s.totalEnrollments}</div></div>
      <div class="stat green"><div class="label">Doanh thu đã thu</div><div class="value">${formatMoney(s.totalRevenue)}</div></div>
      <div class="stat red"><div class="label">Công nợ còn lại</div><div class="value">${formatMoney(s.totalDebt)}</div></div>`;

    // Biểu đồ cột doanh thu theo tháng (thuần CSS)
    const chart = document.getElementById("revenue-chart");
    const data = s.revenueByMonth;
    if (!data.length) {
      chart.innerHTML = '<div class="empty" style="width:100%">Chưa có dữ liệu doanh thu.</div>';
    } else {
      const max = Math.max(...data.map((d) => d.total));
      chart.innerHTML = data
        .map((d) => {
          const h = Math.max(2, Math.round((d.total / max) * 150));
          return `<div class="bar-col">
            <div class="bar-value">${(d.total / 1000000).toFixed(1)}tr</div>
            <div class="bar" style="height:${h}px"></div>
            <div class="bar-label">${escapeHtml(d.label)}</div></div>`;
        })
        .join("");
    }

    const total = s.examResult.passed + s.examResult.failed;
    const rate = total ? Math.round((s.examResult.passed / total) * 100) : 0;
    document.getElementById("exam-box").innerHTML = `
      <div class="legend-row"><span>Đã đạt</span><strong>${s.examResult.passed}</strong></div>
      <div class="legend-row"><span>Chưa đạt</span><strong>${s.examResult.failed}</strong></div>
      <div class="legend-row"><span>Đang học</span><strong>${s.examResult.in_progress}</strong></div>
      <div class="legend-row"><span>Tỷ lệ đạt (trên số đã thi)</span><strong>${rate}%</strong></div>`;

    document.getElementById("sched-box").innerHTML = `
      <div class="legend-row"><span>Sắp diễn ra</span><strong>${s.scheduleStatus.scheduled}</strong></div>
      <div class="legend-row"><span>Đã hoàn thành</span><strong>${s.scheduleStatus.completed}</strong></div>
      <div class="legend-row"><span>Học viên vắng</span><strong>${s.scheduleStatus.absent}</strong></div>
      <div class="legend-row"><span>Đã hủy</span><strong>${s.scheduleStatus.cancelled}</strong></div>`;
  } catch (err) {
    handleAdminError(err);
  }
}

// Xuất Excel bằng thư viện SheetJS (XLSX) chạy phía client
document.getElementById("export-btn").addEventListener("click", async () => {
  if (typeof XLSX === "undefined") {
    toast("Không tải được thư viện XLSX (cần kết nối Internet)", "error");
    return;
  }
  try {
    const rows = await api("/reports/export");
    if (!rows.length) {
      toast("Chưa có dữ liệu để xuất", "error");
      return;
    }
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "BaoCaoHocPhi");
    XLSX.writeFile(wb, "bao-cao-safedrive.xlsx");
    toast("Đã xuất file Excel", "success");
  } catch (err) {
    handleAdminError(err);
  }
});

if (user) loadReport();
