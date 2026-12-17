# Ghi chú cho Claude về dự án này

## Người dùng
- Làm cho Carpla Service (A Member of Tasco Auto). Viết tiếng Việt, trả lời bằng tiếng Việt.
- Không phải dân IT: tránh thuật ngữ, nếu dùng thì giải thích ngắn. Người dùng muốn Claude làm thay
  phần kỹ thuật (sửa code, đóng gói, commit, push), chỉ đưa cho họ các bước bấm trên giao diện
  (Vercel, GitHub, Google) khi bắt buộc phải tự làm.
- Thích: xem thử (demo) trước khi áp dụng thay đổi giao diện lớn; trả lời ngắn gọn, có bước rõ ràng.

## Dự án
- Web đặt lịch dịch vụ ô tô: HTML/CSS/JS thuần. Xem README.md để biết cấu trúc.
- Nội dung ở `noi-dung/`, chia nhỏ: trang/, dich-vu/, xuong/ (mỗi xưởng 1 file), goi/ (mỗi gói 1 file),
  khu-vuc.json, nhom-goi.json, cai-dat.json. Thứ tự xưởng/gói theo ô `thuTu`.
  `scripts/gop-noi-dung.js` gộp thành `noi-dung/tat-ca.json` (gitignore) cho web đọc; Vercel chạy nó qua
  buildCommand trong vercel.json. Chạy thử ở máy: chạy script này trước.
- Sửa nội dung qua trang quản trị `/admin` (Sveltia CMS, admin/config.yml): menu 5 mục, Gói và Xưởng dạng bảng
  có Lọc/Nhóm/Sắp xếp, tắt khung xem trước. Người dùng muốn trang quản trị gọn, dễ nhìn.
  Đăng nhập `/admin` bằng tên + mật khẩu: `api/` (hàm Vercel) giữ GITHUB_TOKEN, tài khoản trong biến
  ADMIN_TAI_KHOAN trên Vercel.
- Cài được thành app (PWA): manifest.webmanifest, sw.js (lấy mạng trước, mất mạng mới dùng bản lưu), js/cai-app.js.
  Chưa đưa lên CH Play / App Store.
- Điện thoại (≤720px): thanh điều hướng dưới cùng, mọi danh sách hiện đủ.
  Người dùng KHÔNG muốn thu gọn danh sách / nút "Xem thêm" (tiêu đề ghi 6 dịch vụ thì phải hiện đủ 6).
- Đường dẫn không có dấu #: `/dich-vu`, `/dat-lich`... nhờ `vercel.json` (rewrites).
- Đơn đặt lịch / cứu hộ gửi về Google Sheet qua Apps Script (`apps-script/Code.gs`, link /exec ở `js/config.js`).
- Đưa lên web: Vercel nối với repo này, tự deploy khi có commit trên `main` (Root Directory để trống).
- Bản một file: `python3 scripts/dong-goi.py --that` (nhận đơn thật) → `dist/`, lưu bản đang chạy ở `ban-trien-khai/`.
- Giá gói DVGT lấy cột "Giá bán tối thiểu" trong file Excel; giá gạch của combo = tổng giá lẻ.
  Tạo lại bằng `scripts/tao-goi-dvgt.py`. Gói nổi bật (noiBat): 4 combo Tươi mới, Toàn diện, Bền bỉ, Đỉnh cao.

## Quy tắc
- Repo công khai: không commit file Excel, cột lãi/thưởng, link Google Drive, token, mật khẩu, .env.
- Không xin mật khẩu/token qua chat.
- Không dùng tên "66 xưởng" hay số xưởng theo khu vực trên web.
- Người dùng hay sửa nội dung qua /admin: luôn `git pull` trước khi sửa, rebase nếu push bị từ chối.
- Sau khi sửa: thử trên trình duyệt (Playwright), cập nhật README nếu cần, commit và push lên `main`.
