const mongoose = require("mongoose");
const { MONGO_URI } = require("./env");

async function connectDB() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log("[MongoDB] Đã kết nối:", MONGO_URI);
  } catch (err) {
    console.error("[MongoDB] Lỗi kết nối:", err.message);
    process.exit(1);
  }
}

async function disconnectDB() {
  await mongoose.disconnect();
}

module.exports = { connectDB, disconnectDB };
