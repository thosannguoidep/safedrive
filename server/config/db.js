const mongoose = require("mongoose");
const { MONGO_URI, HAS_CLOUD_MONGO_URI } = require("./env");
const { activateMemoryModels } = require("./memoryStore");
const { ALL_MODELS, seedSampleData } = require("../utils/seedData");

// Cache kết nối trên global để tái sử dụng connection pool giữa các lần gọi Vercel Serverless Function
const globalCache = global.__safedriveMongoCache || (global.__safedriveMongoCache = {
  promise: null,
  usingMemoryFallback: false,
});

async function connectDB() {
  if (mongoose.connection.readyState === 1 || globalCache.usingMemoryFallback) {
    return;
  }
  if (globalCache.promise) {
    return globalCache.promise;
  }

  globalCache.promise = (async () => {
    const isVercelWithoutMongoUri = Boolean(process.env.VERCEL && !HAS_CLOUD_MONGO_URI);

    if (!isVercelWithoutMongoUri) {
      try {
        await mongoose.connect(MONGO_URI, {
          dbName: process.env.MONGODB_DB || "safedrive",
          maxPoolSize: 10,
          serverSelectionTimeoutMS: HAS_CLOUD_MONGO_URI ? 8000 : 2000,
        });
        console.log("[MongoDB] Đã kết nối MongoDB thành công.");
        // Nếu cụm MongoDB Atlas mới khởi tạo chưa có dữ liệu, tự nạp bộ dữ liệu thực tế ban đầu
        if (process.env.AUTO_SEED !== "false") {
          const seeded = await seedSampleData({ clearExisting: false });
          if (seeded) console.log("[MongoDB] Đã tự động nạp bộ dữ liệu thực tế ban đầu lên MongoDB.");
        }
        return;
      } catch (err) {
        console.warn("[MongoDB] Không kết nối được MongoDB (" + err.message + ") -> Chuyển sang chế độ In-Memory Store kèm dữ liệu mẫu.");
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
    };
  }
  return {
    mode: "in-memory-fallback",
    connected: true,
    hasConfiguredUri: HAS_CLOUD_MONGO_URI,
  };
}

module.exports = { connectDB, disconnectDB, isUsingMemoryFallback, getDatabaseStatus };
