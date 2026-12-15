const path = require("path");
const express = require("express");
const cors = require("cors");
const apiRoutes = require("./routes");
const { apiNotFound, globalErrorHandler } = require("./middleware/errorHandler");

const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));

// Cổng REST API duy nhất
app.use("/api", apiRoutes);
app.use("/api", apiNotFound);

// Ranh giới tĩnh duy nhất: chỉ phục vụ tài nguyên công khai bên trong public/
const publicDir = path.join(__dirname, "../public");
app.use(express.static(publicDir));

// Xử lý lỗi tập trung
app.use(globalErrorHandler);

module.exports = app;
