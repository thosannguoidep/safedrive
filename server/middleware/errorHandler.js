function createHttpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function apiNotFound(req, res) {
  res.status(404).json({ message: "API không tồn tại" });
}

function globalErrorHandler(err, req, res, next) {
  if (err.name === "CastError") {
    return res.status(400).json({ message: "Định dạng mã (ID) không hợp lệ" });
  }
  if (err.name === "ValidationError") {
    return res.status(400).json({ message: "Dữ liệu không hợp lệ", error: err.message });
  }
  if (err.code === 11000) {
    return res.status(409).json({ message: "Dữ liệu bị trùng lặp" });
  }
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Định dạng JSON không hợp lệ" });
  }
  if (err.status && err.status < 500) {
    return res.status(err.status).json({ message: err.message });
  }
  console.error("[Server Error]", err);
  res.status(err.status || 500).json({ message: err.message || "Lỗi máy chủ" });
}

module.exports = { createHttpError, apiNotFound, globalErrorHandler };
