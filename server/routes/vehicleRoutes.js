const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/vehicleController");
const { authRequired, staffOnly, adminOnly } = require("../middleware/auth");

// Giáo viên được xem danh sách xe & cập nhật tình trạng/ghi chú bảo dưỡng; thêm/xóa tài sản xe chỉ Admin
router.get("/", authRequired, staffOnly, ctrl.list);
router.post("/", authRequired, adminOnly, ctrl.create);
router.put("/:id", authRequired, staffOnly, ctrl.update);
router.delete("/:id", authRequired, adminOnly, ctrl.remove);

module.exports = router;
