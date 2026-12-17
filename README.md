# Website đặt lịch Carpla Service (mã nguồn dễ sửa)

Viết lại từ file `index.html` đã nén (minify): giao diện và cách hoạt động giữ như bản gốc,
nhưng mã nguồn tách thành từng file, đặt tên rõ ràng và có chú thích tiếng Việt.
Không cần cài đặt hay build: mở `index.html` bằng trình duyệt là chạy.

## Cấu trúc

```
index.html      Toàn bộ chữ cố định của 3 màn hình: trang chủ, đặt lịch, cứu hộ
css/style.css   Giao diện. Màu và kích thước chung nằm ở phần :root đầu file
js/data.js      Dữ liệu: 66 xưởng, dịch vụ, triệu chứng, loại sự cố, tổng đài
js/config.js    Địa chỉ nhận yêu cầu (Google Apps Script) và chế độ chạy thử
js/app.js       Logic: tìm xưởng, đặt lịch 4 bước, chọn giờ, gửi yêu cầu
img/            Logo, icon dịch vụ, ảnh kỹ thuật viên, favicon
```

## Sửa thường gặp

| Muốn sửa | Sửa ở đâu |
|---|---|
| Thêm/bớt xưởng, đổi hotline, địa chỉ, link bản đồ | `js/data.js`, mảng `XUONG` |
| Giờ làm việc của một xưởng | `js/data.js`: `gioLamViec` (chữ hiển thị) và `khungGioThuong` / `khungGioThuBay` (giờ cho khách chọn) |
| Mô tả dịch vụ, lời khuyên theo triệu chứng | `js/data.js`, `DICH_VU` và `TRIEU_CHUNG` |
| Số ngày được đặt trước, độ dài mỗi khung giờ | `js/data.js`, `SO_NGAY_DAT_TRUOC`, `PHUT_MOI_LUOT` |
| Tiêu đề, câu chữ trên trang | `index.html` |
| Màu thương hiệu | `css/style.css`, `--xanh` và `--vang` |

Chủ nhật luôn nghỉ. Với ngày hôm nay, chỉ hiện các giờ còn cách hiện tại hơn 60 phút.

## Nhận yêu cầu đặt lịch

Dán địa chỉ Google Apps Script (kết thúc bằng `/exec`) vào `SHEET_URL` trong `js/config.js`.
Dữ liệu gửi đi giống hệt bản gốc, nên script đang dùng cho bản cũ dùng tiếp được:

- Đặt lịch: `{ kind: "datlich", code, hp, ngay, gio, xuong, chinhanh, dichvu, ten, sdt, xe, bien, ghi }`
- Cứu hộ: `{ kind: "cuuho", code, hp, suco, vitri, sdt }`

Máy chủ cần trả về `{ "ok": true }`. `hp` là ô bẫy chống spam: khác rỗng thì nên bỏ qua.

Muốn xem thử toàn bộ luồng mà chưa nối Google Sheet: đặt `CHE_DO_THU = true`
(nhớ đặt lại `false` trước khi đưa lên mạng).

## Đóng gói thành một file (xem thử, đưa lên Vercel)

```bash
python3 scripts/dong-goi.py
```

Lệnh này tạo `dist/index.html`: một file duy nhất đã nhúng sẵn CSS, JS và ảnh, bật chế độ chạy thử.
Mở bằng trình duyệt để xem, hoặc đưa lên Vercel: vào thư mục `dist` rồi chạy `npx vercel --prod`.
Thư mục `dist/` không được lưu vào git.

## Khác với bản gốc

- Có địa chỉ riêng cho từng màn hình (`#dat-lich`, `#cuu-ho`): nút Quay lại của trình duyệt dùng được, gửi link được.
- Ô tìm xưởng ở trang chủ, ở bước chọn xưởng và ở trang cứu hộ hoạt động độc lập với nhau.
- Chọn giờ xong, con trỏ tự nhảy vào ô "Họ tên".
- Thanh menu được ghim ở đầu trang khi cuộn, và thu gọn lại trên điện thoại.
- Không còn dùng thư viện Preact: chỉ HTML, CSS và JavaScript thuần.
