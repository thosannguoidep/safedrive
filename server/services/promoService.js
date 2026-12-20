const { createHttpError } = require("../middleware/errorHandler");

// Danh mục chương trình ưu đãi học phí chính thức của SafeDrive (đối soát minh bạch với Kiểm toán)
const PROMO_CATALOG = Object.freeze({
  SINHVIEN: {
    code: "SINHVIEN",
    type: "fixed",
    value: 500000,
    maxDiscount: 500000,
    minOrder: 5000000,
    label: "Ưu đãi Học sinh / Sinh viên (-500.000 đ)",
    note: "Đối chiếu thẻ HSSV còn hiệu lực khi nộp hồ sơ gốc tại trung tâm",
  },
  SOM5: {
    code: "SOM5",
    type: "percent",
    value: 5,
    maxDiscount: 1000000,
    minOrder: 8000000,
    label: "Ưu đãi Đăng ký sớm (-5%, tối đa 1.000.000 đ)",
    note: "Áp dụng cho học viên hoàn tất giữ suất online trước ngày khai giảng",
  },
  NHOM2: {
    code: "NHOM2",
    type: "fixed",
    value: 800000,
    maxDiscount: 800000,
    minOrder: 10000000,
    label: "Ưu đãi Đăng ký nhóm từ 2 học viên (-800.000 đ)",
    note: "Ghi chú SĐT bạn học đi cùng khi trung tâm gọi xác nhận hồ sơ",
  },
});

function listPublicPromos() {
  return Object.values(PROMO_CATALOG).map((p) => ({
    code: p.code,
    type: p.type,
    value: p.value,
    maxDiscount: p.maxDiscount,
    label: p.label,
    note: p.note,
  }));
}

function evaluatePromoCode(rawCode, subtotal) {
  const cleanCode = String(rawCode || "").trim().toUpperCase();
  const baseTotal = Math.max(0, Number(subtotal) || 0);
  if (!cleanCode) {
    return {
      applied: false,
      code: "",
      label: "",
      note: "",
      discount_amount: 0,
      final_amount: baseTotal,
    };
  }

  const promo = PROMO_CATALOG[cleanCode];
  if (!promo) {
    throw createHttpError(400, `Mã ưu đãi "${cleanCode}" không tồn tại hoặc đã hết thời hạn áp dụng`);
  }
  if (baseTotal < promo.minOrder) {
    throw createHttpError(
      400,
      `Mã "${cleanCode}" chỉ áp dụng cho tổng học phí từ ${promo.minOrder.toLocaleString("vi-VN")} đ trở lên`
    );
  }

  let discount =
    promo.type === "percent"
      ? Math.round((baseTotal * promo.value) / 100 / 1000) * 1000
      : promo.value;
  if (promo.maxDiscount) {
    discount = Math.min(discount, promo.maxDiscount);
  }
  discount = Math.min(discount, baseTotal);

  return {
    applied: true,
    code: promo.code,
    label: promo.label,
    note: promo.note,
    discount_amount: discount,
    final_amount: Math.max(0, baseTotal - discount),
  };
}

// Phân bổ số tiền giảm giá chính xác tới từng khóa học (đảm bảo tổng giảm khớp 100% không lệch đồng nào)
function allocateDiscountsAcrossCourses(fees, totalDiscount) {
  const count = fees.length;
  if (!count || totalDiscount <= 0) return fees.map(() => 0);
  const sum = fees.reduce((s, f) => s + f, 0);
  if (sum <= 0) return fees.map(() => 0);

  let remaining = totalDiscount;
  return fees.map((fee, idx) => {
    if (idx === count - 1) return Math.min(fee, Math.max(0, remaining));
    const share = Math.min(fee, Math.round(((totalDiscount * fee) / sum) / 1000) * 1000);
    remaining -= share;
    return share;
  });
}

module.exports = {
  PROMO_CATALOG,
  listPublicPromos,
  evaluatePromoCode,
  allocateDiscountsAcrossCourses,
};
