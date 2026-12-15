# SafeDrive - Website đào tạo lái xe ô tô

Website quản lý đào tạo lái xe: học viên đăng ký khóa học online, theo dõi lịch học, công nợ và tiến độ giờ thực hành;
giáo viên/quản trị viên quản lý khóa học, xếp lịch dạy, điểm danh, xe tập lái, học phí và báo cáo;
kiểm toán viên đối soát công nợ, kiểm tra sổ thu học phí và ghi nhận kết luận kiểm toán.

**Công nghệ:** HTML, CSS, JavaScript (thuần) · Node.js + Express · MongoDB (Mongoose) · JWT · bcryptjs

## Cài đặt & chạy

1. Cài [Node.js](https://nodejs.org) (>= 18) và [MongoDB Community](https://www.mongodb.com/try/download/community) (hoặc dùng MongoDB Atlas).
2. Cài thư viện:
   ```bash
   npm install
   ```
3. Tạo file `.env` từ `.env.example` (chỉnh `MONGO_URI` nếu dùng Atlas):
   ```bash
   cp .env.example .env
   ```
4. Nạp dữ liệu mẫu (khóa học, xe, học viên, lịch dạy...):
   ```bash
   npm run seed
   ```
5. Chạy server:
   ```bash
   npm start
   ```
6. Mở trình duyệt: http://localhost:3000

## Tài khoản mẫu (sau khi seed, mật khẩu đều là `123456`)

| Vai trò | Đăng nhập tại | Tài khoản |
|---|---|---|
| Quản trị viên | `/admin/login.html` | `admin` |
| Giáo viên/HLV | `/admin/login.html` | `gv.hung` hoặc `gv.lan` |
| Kiểm toán viên | `/admin/login.html` | `kt.mai` |
| Học viên | `/login.html` | SĐT `0911111111` |

## Cấu trúc thư mục

```
safedrive/
├── public/                 # Ranh giới tài nguyên tĩnh công khai duy nhất (express.static)
│   ├── *.html              # 8 trang Cổng Học viên (index, courses, course-detail, cart, login, register, my-schedule, contact)
│   ├── admin/              # 14 trang Cổng Quản trị & Kiểm toán (login, dashboard, courses, categories, students, schedule,
│   │                       #   attendance, exams, vehicles, contacts, reports, users, audit, audit-payments)
│   ├── css/                # base.css (tokens & components chung), client.css, admin.css
│   ├── js/
│   │   ├── core/           # session.js, http.js, format.js, ui.js
│   │   ├── client/         # cart-store.js, layout.js, components/course-card.js, pages/*.js
│   │   └── admin/          # layout.js, pages/*.js
│   └── images/
├── server/                 # Mã nguồn Backend phân tầng (Layered Architecture)
│   ├── server.js           # Entry point: kết nối DB, mở cổng HTTP & graceful shutdown
│   ├── app.js              # Khởi tạo Express app thuần (dễ tích hợp kiểm thử)
│   ├── config/             # env.js, db.js
│   ├── constants/          # Tập trung toàn bộ enum vai trò & trạng thái nghiệp vụ
│   ├── middleware/         # auth.js, errorHandler.js
│   ├── models/             # 13 Mongoose Schemas
│   ├── services/           # enrollmentService.js, scheduleService.js, auditService.js
│   ├── controllers/        # Thin HTTP Controllers
│   ├── routes/             # index.js + 13 nhánh route
│   ├── utils/              # helpers.js
│   └── scripts/            # seed.js
└── package.json
```

## Chức năng chính (theo báo cáo phân tích thiết kế)

**Học viên:** đăng ký/đăng nhập · cập nhật hồ sơ & đổi mật khẩu · xem & tìm kiếm khóa học · đánh giá khóa học đã đăng ký · đăng ký ngay hoặc qua giỏ đăng ký (chống đăng ký trùng hạng bằng đang học) · hủy đơn khi chờ xử lý · xem công nợ, lịch sử biên lai đóng học phí từng đợt, lịch học kèm nhận xét của giáo viên, lịch thi, tiến độ giờ thực hành theo từng khóa · gửi yêu cầu tư vấn liên hệ.

**Giáo viên/HLV:** đăng nhập cổng nội bộ · dashboard giảng dạy cá nhân (ca dạy, giờ dạy, học viên phụ trách — tách biệt khỏi doanh thu trung tâm) · xem lịch dạy được phân công · điểm danh buổi thực hành & ghi nhận xét · xem lịch thi sát hạch · xem & báo tình trạng bảo dưỡng xe tập lái.

**Kiểm toán viên:** đăng nhập cổng nội bộ · xem tổng quan kiểm toán · đối soát công nợ từng đơn đăng ký (so sánh số "đã đóng" ghi trên đơn với tổng phiếu thu, phát hiện sai lệch, xem giải trình đồng bộ của Admin) · xem sổ thu học phí kèm tên **Người lập phiếu** · ghi nhận kết luận kiểm toán (hợp lệ / bất thường) và xem lịch sử · xem báo cáo doanh thu · xuất Excel.
Kiểm toán viên **chỉ đọc** dữ liệu nghiệp vụ, không thu học phí, không sửa/xóa dữ liệu; chỉ ghi được kết luận kiểm toán.

**Quản trị viên:** điều hành toàn bộ trung tâm: quản lý khóa học & danh mục hạng bằng · quản lý hồ sơ học viên, thu học phí (lưu vết người thu), hủy đơn chưa thu tiền, cập nhật kết quả sát hạch · điều phối lịch dạy & lịch thi · quản lý tài sản xe tập lái · xử lý yêu cầu tư vấn · xem trang kiểm toán & đồng bộ khắc phục đơn lệch công nợ kèm lý do giải trình · quản lý tài khoản nhân sự, phân quyền, khóa/mở khóa và đặt lại mật khẩu.

## API chính

`/api/auth` · `/api/courses` (+ `/:id/reviews`) · `/api/categories` · `/api/enrollments` (+ `/:id/cancel`, `/:id/payments`, `/:id/result`) ·
`/api/schedules` · `/api/attendance` · `/api/vehicles` · `/api/students` · `/api/users` · `/api/exams` · `/api/contacts` · `/api/reports` · `/api/audit` (`/summary`, `/ledger`, `/payments`, `/records`, `/export`)

## Lưu ý

- Dữ liệu mẫu (seed) cố ý có 1 đơn bất thường (đơn của Vũ Đức Anh, hạng C) để minh họa chức năng đối soát.
- Sau khi cập nhật code, chạy lại `npm run seed` để tạo tài khoản `kt.mai` (seed xóa và nạp lại toàn bộ dữ liệu mẫu).
- Thanh toán học phí hiện ở mức ghi nhận (tiền mặt / chuyển khoản), chưa tích hợp cổng thanh toán thật.
- Chức năng "Xuất Excel" dùng thư viện SheetJS tải từ CDN nên cần có Internet.
- Đổi `JWT_SECRET` trong `.env` trước khi triển khai thực tế.
