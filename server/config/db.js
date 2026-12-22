const mongoose = require("mongoose");
const { MONGO_URI, HAS_CLOUD_MONGO_URI } = require("./env");
const { activateMemoryModels } = require("./memoryStore");
const { ALL_MODELS, seedSampleData } = require("../utils/seedData");

// Cache kết nối trên global để tái sử dụng connection pool giữa các lần gọi Vercel Serverless Function
const globalCache = global.__safedriveMongoCache || (global.__safedriveMongoCache = {
  promise: null,
  usingMemoryFallback: false,
});

const User = require("../models/User");
const bcrypt = require("bcryptjs");

async function connectDB() {
  if (globalCache.promise) {
    return globalCache.promise;
  }
  if (mongoose.connection.readyState === 1 || globalCache.usingMemoryFallback) {
    return;
  }

  globalCache.promise = (async () => {
    const isVercelWithoutMongoUri = Boolean(process.env.VERCEL && !HAS_CLOUD_MONGO_URI);

    if (!isVercelWithoutMongoUri) {
      let mongoConnected = false;
      try {
        await mongoose.connect(MONGO_URI, {
          dbName: process.env.MONGODB_DB || "safedrive",
          maxPoolSize: 10,
          serverSelectionTimeoutMS: HAS_CLOUD_MONGO_URI ? 8000 : 2000,
        });
        mongoConnected = true;
        console.log("[MongoDB] Đã kết nối MongoDB thành công.");
      } catch (err) {
        console.warn("[MongoDB] Không kết nối được MongoDB (" + err.message + ") -> Chuyển sang chế độ In-Memory Store kèm dữ liệu mẫu.");
      }

      if (mongoConnected) {
        if (process.env.AUTO_SEED !== "false") {
          try {
            const seeded = await seedSampleData({ clearExisting: false });
            if (seeded) console.log("[MongoDB] Đã tự động nạp bộ dữ liệu thực tế ban đầu lên MongoDB.");
            const adminExists = await User.findOne({ username: "admin" });
            if (!adminExists) {
              const pw = await bcrypt.hash("123456", 10);
              await User.create({
                username: "admin",
                password: pw,
                full_name: "Quản trị viên SafeDrive",
                role: "admin",
                phone: "0904128688",
                status: "active",
              });
              console.log("[MongoDB] Đã tự động khởi tạo tài khoản mặc định: admin / 123456");
            }
          } catch (seedErr) {
            // Nếu 2 serverless instance khởi tạo đồng thời gặp E11000, bỏ qua an toàn và giữ nguyên kết nối MongoDB thật
            if (seedErr && seedErr.code === 11000) {
              console.log("[MongoDB] Một tiến trình song song khác đã khởi tạo dữ liệu mẫu trước đó.");
            } else {
              console.error("[MongoDB] Cảnh báo khi nạp dữ liệu mẫu ban đầu:", seedErr.message);
            }
          }
        }
        return;
      }
    } else {
      console.log("[Database] Chưa cấu hình MONGODB_URI / MONGO_URI trên Vercel -> Tự động chạy chế độ In-Memory Store.");
    }

    activateMemoryModels(ALL_MODELS);
    globalCache.usingMemoryFallback = true;
    await seedSampleData({ clearExisting: true });
  })();

  try {
    await globalCache.promise;
  } finally {
    globalCache.promise = null;
  }
}

async function disconnectDB() {
  if (!globalCache.usingMemoryFallback && mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

function isUsingMemoryFallback() {
  return globalCache.usingMemoryFallback;
}

function getDatabaseStatus() {
  if (mongoose.connection.readyState === 1 && !globalCache.usingMemoryFallback) {
    return {
      mode: HAS_CLOUD_MONGO_URI ? "mongodb-cloud" : "mongodb-local",
      connected: true,
      dbName: mongoose.connection.name || "safedrive",
      host: mongoose.connection.host || "",
    };
  }
  return {
    mode: "in-memory-fallback",
    connected: true,
    hasConfiguredUri: HAS_CLOUD_MONGO_URI,
  };
}

module.exports = { connectDB, disconnectDB, isUsingMemoryFallback, getDatabaseStatus };
