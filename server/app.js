const path = require("path");
const express = require("express");
const cors = require("cors");
const { connectDB } = require("./config/db");
const apiRoutes = require("./routes");
const { apiNotFound, globalErrorHandler } = require("./middleware/errorHandler");

const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));

// Đảm bảo DB đã sẵn sàng trước mọi request API (tương thích cả Node Server truyền thống & Vercel Serverless)
app.use("/api", async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    next(err);
  }
});

// Cổng REST API duy nhất
app.use("/api", apiRoutes);
app.use("/api", apiNotFound);

// Ranh giới tĩnh duy nhất khi chạy local (trên Vercel thư mục public/ được phục vụ trực tiếp từ CDN)
const publicDir = path.join(__dirname, "../public");
app.use(express.static(publicDir));

// Trang 404 thân thiện cho các đường dẫn trang không tồn tại
app.use((req, res) => {
  res.status(404).sendFile(path.join(publicDir, "404.html"));
});

// Xử lý lỗi tập trung
app.use(globalErrorHandler);

module.exports = app;
