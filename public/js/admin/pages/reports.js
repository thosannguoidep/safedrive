const user = initAdmin("reports", "Báo cáo Tài chính Thu – Chi & Đào tạo");

async function loadReport() {
  try {
    const s = await api("/reports/summary");
    const netColor = (s.netProfit || 0) >= 0 ? "green" : "red";

    document.getElementById("stats").innerHTML = `
      <div class="stat green"><div class="label">Tổng thu học phí</div><div class="value">${formatMoney(s.totalRevenue || 0)}</div></div>
      <div class="stat red"><div class="label">Tổng chi vận hành</div><div class="value">${formatMoney(s.totalExpenses || 0)}</div></div>
      <div class="stat ${netColor}"><div class="label">Lợi nhuận ròng (Thu − Chi)</div><div class="value">${formatMoney(s.netProfit || 0)}</div></div>
      <div class="stat orange"><div class="label">Công nợ học phí phải thu</div><div class="value">${formatMoney(s.totalDebt || 0)}</div></div>`;

    document.getElementById("pnl-box").innerHTML = `
      <div class="legend-row"><span>(+) Thực thu học phí từ học viên</span><strong style="color:var(--success)">+${formatMoney(s.totalRevenue || 0)}</strong></div>
      <div class="legend-row"><span>(−) Chi bảo dưỡng, nhiên liệu &amp; vật tư xe</span><strong style="color:var(--danger)">-${formatMoney(s.totalMaintenanceCost || 0)}</strong></div>
      <div class="legend-row"><span>(−) Chi trả lương &amp; thù lao giáo viên (đã chi)</span><strong style="color:var(--danger)">-${formatMoney(s.totalPayrollPaid || 0)}</strong></div>
      <div class="legend-row" style="border-top:1px solid var(--border-strong);margin-top:4px;padding-top:12px">
        <span><strong>(=) Số dư Thu – Chi hiện tại</strong></span>
        <strong style="font-size:17px;color:${(s.netProfit || 0) >= 0 ? "var(--success)" : "var(--danger)"}">${formatMoney(s.netProfit || 0)}</strong>
      </div>
      <div class="legend-row"><span>Lương giáo viên đã chốt đang chờ chi</span><strong style="color:var(--accent-dark)">${formatMoney(s.totalPayrollPending || 0)}</strong></div>
      <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap">
        <a href="expenses.html" class="btn btn-sm btn-light">Xem sổ Bảo dưỡng &amp; Vật tư →</a>
        <a href="payroll.html" class="btn btn-sm btn-light">Xem Bảng lương Giáo viên →</a>
      </div>`;

    // Biểu đồ cột doanh thu theo tháng (thuần CSS)
    const chart = document.getElementById("revenue-chart");
    const data = s.revenueByMonth || [];
    if (!data.length) {
      chart.innerHTML = '<div class="empty" style="width:100%">Chưa có dữ liệu doanh thu.</div>';
    } else {
      const max = Math.max(...data.map((d) => d.total));
      chart.innerHTML = data
        .map((d) => {
          const h = Math.max(4, Math.round((d.total / max) * 150));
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
      <div class="legend-row"><span>Tổng học viên / Hồ sơ hoạt động</span><strong>${s.totalStudents} HV / ${s.totalEnrollments} đơn</strong></div>
      <div class="legend-row"><span>Đã đạt sát hạch</span><strong>${s.examResult.passed}</strong></div>
      <div class="legend-row"><span>Chưa đạt</span><strong>${s.examResult.failed}</strong></div>
      <div class="legend-row"><span>Đang theo học</span><strong>${s.examResult.in_progress}</strong></div>
      <div class="legend-row"><span>Tỷ lệ đậu sát hạch (trên số đã thi)</span><strong>${rate}%</strong></div>`;

    document.getElementById("sched-box").innerHTML = `
      <div class="legend-row"><span>Ca tập sắp diễn ra</span><strong>${s.scheduleStatus.scheduled}</strong></div>
      <div class="legend-row"><span>Ca tập đã hoàn thành</span><strong>${s.scheduleStatus.completed}</strong></div>
      <div class="legend-row"><span>Học viên vắng mặt</span><strong>${s.scheduleStatus.absent}</strong></div>
      <div class="legend-row"><span>Ca đã hủy</span><strong>${s.scheduleStatus.cancelled}</strong></div>`;
  } catch (err) {
    handleAdminError(err);
  }
}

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
    XLSX.utils.book_append_sheet(wb, ws, "BaoCaoTaiChinhHocPhi");
    XLSX.writeFile(wb, "bao-cao-tai-chinh-safedrive.xlsx");
    toast("Đã xuất file Excel", "success");
  } catch (err) {
    handleAdminError(err);
  }
});

if (user) loadReport();
