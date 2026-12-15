const Category = require("../models/Category");
const Course = require("../models/Course");
const { wrapController } = require("../utils/helpers");

const list = async (req, res) => {
  const categories = await Category.find().sort({ name: 1 });
  res.json(categories);
};

const create = async (req, res) => {
  const name = String(req.body.name || "").trim();
  const description = String(req.body.description || "").trim();
  if (!name) return res.status(400).json({ message: "Vui lòng nhập tên danh mục" });
  const category = await Category.create({ name, description });
  res.status(201).json(category);
};

const update = async (req, res) => {
  const name = String(req.body.name || "").trim();
  const description = String(req.body.description || "").trim();
  if (!name) return res.status(400).json({ message: "Vui lòng nhập tên danh mục" });
  const category = await Category.findByIdAndUpdate(
    req.params.id,
    { name, description },
    { new: true, runValidators: true }
  );
  if (!category) return res.status(404).json({ message: "Không tìm thấy danh mục" });
  res.json(category);
};

const remove = async (req, res) => {
  const inUse = await Course.findOne({ category_id: req.params.id });
  if (inUse) {
    return res.status(400).json({ message: "Không thể xóa vì danh mục đang có khóa học sử dụng" });
  }
  const deleted = await Category.findByIdAndDelete(req.params.id);
  if (!deleted) return res.status(404).json({ message: "Không tìm thấy danh mục" });
  res.json({ message: "Đã xóa danh mục" });
};

module.exports = wrapController({ list, create, update, remove });
