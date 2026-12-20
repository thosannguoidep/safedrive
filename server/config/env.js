const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../../.env") });

const DEFAULT_GOOGLE_CLIENT_ID =
  "1078992849208-ledtetohr4nktgeq80t9f50o6k7ogtlt.apps.googleusercontent.com";

// Ưu tiên MONGO_URI cấu hình trực tiếp (cụm SafeDrive trong nguyễn's Org), dự phòng MONGODB_URI
const RAW_CLOUD_MONGO_URI = (process.env.MONGO_URI || process.env.MONGODB_URI || "").trim();

module.exports = {
  NODE_ENV: process.env.NODE_ENV || "development",
  PORT: Number(process.env.PORT) || 3000,
  HAS_CLOUD_MONGO_URI: Boolean(RAW_CLOUD_MONGO_URI),
  MONGO_URI: RAW_CLOUD_MONGO_URI || "mongodb://127.0.0.1:27017/safedrive",
  JWT_SECRET: process.env.JWT_SECRET || "safedrive_secret_key_change_me",
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "7d",
  GOOGLE_CLIENT_ID: (process.env.GOOGLE_CLIENT_ID || DEFAULT_GOOGLE_CLIENT_ID).trim(),
  GOOGLE_CLIENT_SECRET: (process.env.GOOGLE_CLIENT_SECRET || "").trim(),
};
