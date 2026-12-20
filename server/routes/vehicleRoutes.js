const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/vehicleController");
const { authRequired, internalStaff, staffOnly, adminOnly } = require("../middleware/auth");

// Nhân sự nội bộ (Admin, Giáo viên, Kế toán) xem danh sách xe; cập nhật tình trạng tập lái: Giáo viên/Admin; thêm/xóa xe: Admin
router.get("/", authRequired, internalStaff, ctrl.list);
router.post("/", authRequired, adminOnly, ctrl.create);
router.put("/:id", authRequired, staffOnly, ctrl.update);
router.delete("/:id", authRequired, adminOnly, ctrl.remove);

module.exports = router;
