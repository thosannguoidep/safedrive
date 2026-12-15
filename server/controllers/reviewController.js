const Review = require("../models/Review");
const Course = require("../models/Course");
const Enrollment = require("../models/Enrollment");
const { wrapController } = require("../utils/helpers");

// GET /api/courses/:id/reviews
const listByCourse = async (req, res) => {
  const reviews = await Review.find({ course_id: req.params.id })
    .populate("student_id", "full_name avatar")
    .sort({ createdAt: -1 });
  res.json(reviews);
};

// POST /api/courses/:id/reviews  (Chỉ học viên đã đăng ký khóa học mới được đánh giá; tối đa 1 đánh giá/khóa, gửi lại sẽ cập nhật)
const create = async (req, res) => {
  const numRating = Number(req.body.rating);
  const comment = String(req.body.comment || "").trim();

  if (!numRating || numRating < 1 || numRating > 5) {
    return res.status(400).json({ message: "Vui lòng chọn số sao từ 1 đến 5" });
  }

  const course = await Course.findById(req.params.id);
  if (!course) return res.status(404).json({ message: "Không tìm thấy khóa học" });

  const enrolled = await Enrollment.findOne({
    student_id: req.user.id,
    course_id: course._id,
    status: { $ne: "cancelled" },
  });
  if (!enrolled) {
    return res.status(403).json({ message: "Chỉ học viên đã đăng ký khóa học này mới có thể gửi đánh giá" });
  }

  let review = await Review.findOne({ student_id: req.user.id, course_id: course._id });
  const isUpdate = Boolean(review);
  if (review) {
    review.rating = numRating;
    review.comment = comment;
    await review.save();
  } else {
    review = await Review.create({
      student_id: req.user.id,
      course_id: course._id,
      rating: numRating,
      comment,
    });
  }

  const stats = await Review.aggregate([
    { $match: { course_id: course._id } },
    { $group: { _id: "$course_id", avg: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);
  if (stats.length) {
    course.avg_rating = Math.round(stats[0].avg * 10) / 10;
    course.review_count = stats[0].count;
    await course.save();
  }

  res.status(isUpdate ? 200 : 201).json({
    message: isUpdate ? "Đã cập nhật đánh giá của bạn" : "Cảm ơn bạn đã đánh giá khóa học!",
    review,
  });
};

module.exports = wrapController({ listByCourse, create });
