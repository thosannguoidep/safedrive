const mongoose = require("mongoose");

// Bọc controller async để tự chuyển lỗi sang global error middleware (Express 4)
function asyncHandler(fn) {
  return function (req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

// Bọc toàn bộ hàm export của một controller module
function wrapController(ctrl) {
  const wrapped = {};
  for (const key of Object.keys(ctrl)) {
    wrapped[key] = typeof ctrl[key] === "function" ? asyncHandler(ctrl[key]) : ctrl[key];
  }
  return wrapped;
}

// Escape ký tự đặc biệt trước khi đưa vào RegExp của MongoDB (chống crash & ReDoS)
function escapeRegex(str) {
  return String(str || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Kiểm tra ObjectId hợp lệ
function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

// Tạo khoảng thời gian [00:00 UTC, +1 ngày) từ chuỗi YYYY-MM-DD
function utcDayRange(dateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dateStr || ""))) return null;
  const start = new Date(dateStr + "T00:00:00.000Z");
  if (Number.isNaN(start.getTime())) return null;
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 1);
  return { start, end };
}

module.exports = { asyncHandler, wrapController, escapeRegex, isValidObjectId, utcDayRange };
