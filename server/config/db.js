const mongoose = require("mongoose");
const { MONGO_URI } = require("./env");
const { activateMemoryModels } = require("./memoryStore");
const { ALL_MODELS, seedSampleData } = require("../utils/seedData");

let connectionPromise = null;
let usingMemoryFallback = false;

async function connectDB() {
  if (mongoose.connection.readyState === 1 || usingMemoryFallback) {
    return;
  }
  if (connectionPromise) {
    return connectionPromise;
  }

  connectionPromise = (async () => {
    const isVercelWithoutMongoUri = Boolean(process.env.VERCEL && !process.env.MONGO_URI);

    if (!isVercelWithoutMongoUri) {
      try {
        await mongoose.connect(MONGO_URI, {
          serverSelectionTimeoutMS: process.env.MONGO_URI ? 6000 : 2000,
        });
        console.log("[MongoDB] Đã kết nối:", MONGO_URI);
        // Nếu DB mới trắng tinh (VD: mới gắn MongoDB Atlas trên Vercel), tự nạp dữ liệu mẫu ban đầu
        if (process.env.AUTO_SEED !== "false") {
          const seeded = await seedSampleData({ clearExisting: false });
          if (seeded) console.log("[MongoDB] Đã tự động khởi tạo dữ liệu mẫu ban đầu.");
        }
        return;
      } catch (err) {
        console.warn("[MongoDB] Không kết nối được MongoDB (" + err.message + ") -> Chuyển sang chế độ In-Memory Store kèm dữ liệu mẫu.");
      }
    } else {
      console.log("[Database] Chưa cấu hình MONGO_URI trên Vercel -> Tự động chạy chế độ In-Memory Store kèm dữ liệu mẫu.");
    }

    // Fallback mượt sang In-Memory Store để website luôn hoạt động ngay cả khi chưa cài/gắn MongoDB
    activateMemoryModels(ALL_MODELS);
    usingMemoryFallback = true;
    await seedSampleData({ clearExisting: true });
  })();

  try {
    await connectionPromise;
  } finally {
    connectionPromise = null;
  }
}

async function disconnectDB() {
  if (!usingMemoryFallback && mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

function isUsingMemoryFallback() {
  return usingMemoryFallback;
}

module.exports = { connectDB, disconnectDB, isUsingMemoryFallback };
