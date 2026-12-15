const { PORT } = require("./config/env");
const { connectDB, disconnectDB } = require("./config/db");
const app = require("./app");

let server;

async function start() {
  await connectDB();
  server = app.listen(PORT, () => {
    console.log(`SafeDrive đang chạy tại http://localhost:${PORT}`);
  });
}

async function shutdown(signal) {
  console.log(`\n[Server] Nhận tín hiệu ${signal}, đang đóng kết nối...`);
  if (server) {
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  } else {
    await disconnectDB();
    process.exit(0);
  }
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

start();
