// Quản lý Giỏ đăng ký khóa học gắn riêng theo từng tài khoản Học viên & bắt buộc đăng nhập
const Cart = {
  LEGACY_KEY: "sd_cart",
  PENDING_KEY: "sd_pending_cart_item",

  getStudent() {
    const user = Session.getUser();
    const token = Session.getToken();
    return user && user.role === "student" && token ? user : null;
  },

  isStudentLoggedIn() {
    return Boolean(this.getStudent());
  },

  storageKey() {
    const student = this.getStudent();
    return student ? `sd_cart_${student.id}` : null;
  },

  // Yêu cầu đăng nhập Học viên trước mọi thao tác liên quan tới Giỏ đăng ký / Đăng ký khóa học
  // Nếu truyền { course, redirect, notice }, hệ thống sẽ lưu tạm khóa học để tự thêm vào giỏ ngay sau khi đăng nhập xong
  requireStudentAuth(options = {}) {
    if (this.isStudentLoggedIn()) return true;

    const currentPath =
      (location.pathname.split("/").pop() || "index.html") + (location.search || "");
    const targetRedirect = options.redirect || currentPath;

    if (options.course && options.course._id) {
      try {
        sessionStorage.setItem(
          this.PENDING_KEY,
          JSON.stringify({
            course: {
              _id: options.course._id,
              name: options.course.name,
              license_type: options.course.license_type,
              tuition_fee: options.course.tuition_fee,
            },
          })
        );
      } catch (e) {
        // ignore storage quota errors
      }
    }

    const currentUser = Session.getUser();
    const noticeType =
      currentUser && currentUser.role !== "student"
        ? "student_only"
        : options.notice || "cart";

    const params = new URLSearchParams();
    params.set("redirect", targetRedirect);
    params.set("notice", noticeType);
    location.href = "login.html?" + params.toString();
    return false;
  },

  // Khôi phục khóa học vừa bấm trước khi đăng nhập vào hồ sơ đăng ký của Học viên
  consumePendingItem() {
    if (!this.isStudentLoggedIn()) return false;
    try {
      const raw = sessionStorage.getItem(this.PENDING_KEY);
      if (!raw) return false;
      sessionStorage.removeItem(this.PENDING_KEY);
      const parsed = JSON.parse(raw);
      if (parsed && parsed.course && parsed.course._id) {
        return this.selectCourse(parsed.course);
      }
    } catch (e) {
      sessionStorage.removeItem(this.PENDING_KEY);
    }
    return false;
  },

  get() {
    const key = this.storageKey();
    if (!key) return [];
    try {
      // Dọn key dùng chung cũ nếu còn tồn đọng
      if (localStorage.getItem(this.LEGACY_KEY)) {
        localStorage.removeItem(this.LEGACY_KEY);
      }
      return JSON.parse(localStorage.getItem(key)) || [];
    } catch (e) {
      return [];
    }
  },

  save(items) {
    const key = this.storageKey();
    if (!key) return;
    localStorage.setItem(key, JSON.stringify(items));
    if (window.updateCartBadge) window.updateCartBadge();
  },

  // Chọn khóa đăng ký chính (thay thế bản nháp cũ để mỗi lần đăng ký tập trung đúng 1 hạng bằng phù hợp thực tế)
  selectCourse(course) {
    if (!this.requireStudentAuth({ course, redirect: "cart.html", notice: "enroll_now" })) return false;
    const item = {
      _id: course._id,
      name: course.name,
      license_type: course.license_type,
      original_fee: course.original_fee || 0,
      tuition_fee: course.tuition_fee,
      promo_label: course.promo_label || "",
      theory_hours: course.theory_hours || 0,
      practice_hours: course.practice_hours || 0,
      start_date: course.start_date || null,
    };
    this.save([item]);
    return true;
  },

  add(course) {
    if (!this.requireStudentAuth({ course, notice: "add_cart" })) return false;
    const items = this.get();
    if (items.some((i) => i._id === course._id)) return false;
    items.push({
      _id: course._id,
      name: course.name,
      license_type: course.license_type,
      original_fee: course.original_fee || 0,
      tuition_fee: course.tuition_fee,
      promo_label: course.promo_label || "",
      theory_hours: course.theory_hours || 0,
      practice_hours: course.practice_hours || 0,
      start_date: course.start_date || null,
    });
    this.save(items);
    return true;
  },

  remove(id) {
    if (!this.isStudentLoggedIn()) return;
    this.save(this.get().filter((i) => i._id !== id));
  },

  clear() {
    if (!this.isStudentLoggedIn()) return;
    this.save([]);
  },

  total() {
    return this.get().reduce((s, i) => s + i.tuition_fee, 0);
  },
};
