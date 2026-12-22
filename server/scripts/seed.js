const mongoose = require("mongoose");
const { MONGO_URI } = require("../config/env");
const { seedSampleData } = require("../utils/seedData");

async function runSeed() {
  await mongoose.connect(MONGO_URI, {
    dbName: process.env.MONGODB_DB || "safedrive",
  });
  await seedSampleData({ clearExisting: true });
  console.log("Seed thành công!");
  console.log("Tài khoản Quản trị viên:  admin / 123456");
  console.log("Tài khoản Giáo viên:      gv.hung / 123456  (hoặc gv.lan)");
  console.log("Tài khoản Kế toán viên:   kt.mai / 123456");
  console.log("Tài khoản Học viên:       0911111111 / 123456");
  await mongoose.disconnect();
}

runSeed().catch((e) => {
  console.error(e);
  process.exit(1);
});
