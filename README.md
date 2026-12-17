# Website đặt lịch Carpla Service (mã nguồn dễ sửa)

Viết lại từ file `index.html` đã nén (minify): giao diện và cách hoạt động giữ như bản gốc,
nhưng mã nguồn tách thành từng file, đặt tên rõ ràng và có chú thích tiếng Việt.
Không cần cài đặt hay build: mở `index.html` bằng trình duyệt là chạy.

## Cấu trúc

```
index.html      Khung 6 trang. Chữ trên trang lấy từ noi-dung/trang/ (thuộc tính data-nd)
css/style.css   Giao diện. Màu và kích thước chung nằm ở phần :root đầu file
noi-dung/       Nội dung sửa được ở trang quản trị /admin (nhiều file nhỏ, mỗi mục một file):
  cai-dat.json  Tổng đài, email, tiêu đề tab, số ngày đặt trước, link chân trang
  trang/        Chữ trên web, mỗi trang một file (chung.json = menu, thanh dưới, chân trang)
  dich-vu/      dich-vu.json, trieu-chung.json, su-co.json
  khu-vuc.json  Danh sách khu vực (chi nhánh)
  nhom-goi.json Nhóm gói (combo, rửa xe, gói lẻ...)
  xuong/        Mỗi xưởng một file
  goi/          Mỗi gói dịch vụ gia tăng một file
  tat-ca.json   KHÔNG sửa tay, không có trong repo: scripts/gop-noi-dung.js gộp các file trên thành
                một file cho web đọc. Vercel tự chạy khi đưa lên (buildCommand trong vercel.json)
admin/          Trang quản trị (Sveltia CMS): index.html (màn đăng nhập) và config.yml
manifest.webmanifest, sw.js, js/cai-app.js  Cài web thành app trên điện thoại (xem mục "Cài thành app")
api/            Mã chạy trên máy chủ Vercel: đăng nhập trang quản trị, chuyển yêu cầu tới GitHub
js/tai-noi-dung.js  Đọc noi-dung/tat-ca.json, điền chữ vào trang rồi khởi động app
js/config.js    Địa chỉ nhận yêu cầu (Google Apps Script) và chế độ chạy thử
js/app.js       Logic: chuyển trang, tìm xưởng, giỏ gói, đặt lịch 4 bước, chọn giờ, gửi yêu cầu
apps-script/    Mã Google Apps Script nhận yêu cầu, ghi vào Google Sheet
ban-trien-khai/ Bản một file index.html đang chạy trên Vercel (nhận đơn thật), lưu để đối chiếu
img/            Logo, icon dịch vụ, ảnh kỹ thuật viên, favicon
```

## Các trang

Mỗi trang mở từ thanh menu (ghim ở đầu trang) và có địa chỉ riêng, không có dấu #.
File `vercel.json` báo Vercel trả `index.html` cho các địa chỉ này. Thiếu file đó thì tải lại trang `/dat-lich` sẽ báo lỗi 404.
Mở thẳng file `index.html` trên máy (không qua máy chủ) thì web tự dùng `#dat-lich` thay thế.

| Trang | Địa chỉ | Nội dung |
|---|---|---|
| Trang chủ | `/` | Khung đặt lịch nhanh và giới thiệu Carpla Service: dịch vụ, lý do chọn, quy trình, mạng lưới khu vực |
| Dịch vụ | `/dich-vu` | 6 nhóm dịch vụ và cứu hộ, gợi ý dịch vụ theo tình trạng xe |
| Gói dịch vụ | `/goi-dich-vu` | Combo, gói rửa xe và gói DVGT lẻ có giá. Khách thêm vào giỏ rồi bấm "Đặt lịch làm gói" để sang trang Đặt lịch |
| Hệ thống xưởng | `/he-thong-xuong` | Tìm xưởng theo địa chỉ, lọc theo khu vực |
| Đặt lịch | `/dat-lich` | Đặt lịch 4 bước |
| Cứu hộ 24/7 | `/cuu-ho` | Gọi tổng đài, gọi thẳng xưởng, để lại vị trí |

Muốn thêm một trang: thêm khối `<div id="man-ten-trang" class="man-hinh" hidden>` vào `index.html`,
thêm `"ten-trang"` vào `CAC_TRANG` trong `js/app.js` và vào dòng `rewrites` của `vercel.json`,
rồi thêm link `<a href="/ten-trang" data-trang="ten-trang">` vào menu.

## Sửa thường gặp

| Muốn sửa | Sửa ở đâu |
|---|---|
| Thêm/bớt xưởng, đổi hotline, địa chỉ, link bản đồ, giờ làm việc | /admin → "Xưởng" (`noi-dung/xuong/`) |
| Mô tả dịch vụ, triệu chứng, loại sự cố, khu vực, nhóm gói | /admin → "Danh mục" (`noi-dung/dich-vu/`, `khu-vuc.json`, `nhom-goi.json`) |
| Tổng đài, email, số ngày được đặt trước, độ dài mỗi khung giờ | /admin → "Cài đặt chung" (`noi-dung/cai-dat.json`) |
| Giá, tên gói DVGT, combo, gói tạm hết hàng | /admin → "Gói dịch vụ" (`noi-dung/goi/`), hoặc sửa file Excel rồi chạy `scripts/tao-goi-dvgt.py` |
| Tiêu đề, câu chữ trên trang, menu | /admin → "Chữ trên web" (`noi-dung/trang/`) |
| Thứ tự xưởng, gói | Ô "Thứ tự" trong từng xưởng / gói: số nhỏ hiện trước |
| Màu thương hiệu | `css/style.css`, `--xanh` và `--vang` |

Chủ nhật luôn nghỉ. Với ngày hôm nay, chỉ hiện các giờ còn cách hiện tại hơn 60 phút.

## Trang quản trị (/admin)

Sửa chữ, link, xưởng, dịch vụ, gói ngay trên trình duyệt, không cần sửa mã.

Menu bên trái có 5 mục: Cài đặt chung · Gói dịch vụ · Xưởng · Chữ trên web · Danh mục.
Gói và Xưởng hiện dạng bảng, mỗi dòng một mục; nút **Lọc** (theo nhóm gói / khu vực, gói nổi bật, tạm hết hàng),
**Nhóm** (gom theo nhóm / khu vực), **Sắp xếp**, và ô tìm kiếm. Bấm một dòng để sửa, form một cột, không có khung xem trước.

Đăng nhập bằng **tên + mật khẩu**. Mã GitHub nằm trên máy chủ Vercel, người quản trị không cần tài khoản GitHub.

Cài một lần:

1. Vercel phải nối với repo GitHub này (Add New → Project → chọn repo, Framework "Other", Root Directory để trống,
   lệnh build lấy từ `vercel.json`). Mỗi lần lưu ở trang quản trị là một commit lên nhánh `main`, Vercel tự đưa lên web sau khoảng 1 phút.
2. Tạo mã GitHub cho máy chủ: GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens
   → Generate new token. Repository access: chỉ chọn repo này. Permissions: "Contents: Read and write".
3. Vercel → project → Settings → Environment Variables, thêm 2 biến (chọn cả Production và Preview), rồi Redeploy:

| Biến | Giá trị |
|---|---|
| `GITHUB_TOKEN` | Mã vừa tạo ở bước 2 |
| `ADMIN_TAI_KHOAN` | Tài khoản dạng `ten:matkhau`. Nhiều người thì cách nhau bằng dấu `;`, ví dụ `hoang:MatKhauDai123;lan:MatKhauKhac456` |

Dùng: mở `<địa chỉ web>/admin`, nhập tên và mật khẩu, sửa rồi bấm Lưu. Phiên đăng nhập giữ 12 giờ.
Lịch sử sửa ghi tên người sửa trong commit, ví dụ "Quản trị (hoang): sửa trang".

- Thêm, xóa người hoặc đổi mật khẩu: sửa biến `ADMIN_TAI_KHOAN` rồi Redeploy. Mọi người đang đăng nhập sẽ phải đăng nhập lại.
- Mật khẩu nên dài từ 12 ký tự, không chứa dấu `;`. Sai mật khẩu thì máy chủ trả lời chậm lại để chống dò.
- Mã GitHub có hạn dùng: hết hạn thì tạo mã mới, thay vào `GITHUB_TOKEN`, Redeploy.
- Không ghi mật khẩu hay mã GitHub vào repo hoặc gửi qua chat.

Mã máy chủ ở thư mục `api/`: `dang-nhap.js`, `dang-xuat.js`, `phien.js`, và `gh.js` chuyển yêu cầu
của trang quản trị tới GitHub (chỉ tới repo này) sau khi kiểm tra đăng nhập.

## Giao diện điện thoại

Màn hẹp (≤ 720px) có giao diện riêng, máy tính giữ nguyên:

- Thanh điều hướng 5 mục dưới cùng (chữ sửa ở /admin → Chữ trên web → "Menu và chân trang"); đầu trang chỉ còn logo và Cứu hộ.
- Mọi danh sách hiện đủ (dịch vụ, gói, xưởng), không thu gọn.

## Cài thành app (PWA)

Khách cài web như một app, không cần CH Play hay App Store:

- Android (Chrome): chân trang hiện nút "Cài app Carpla Đặt lịch", hoặc menu ⋮ của Chrome → "Cài đặt ứng dụng".
- iPhone (Safari): nút Chia sẻ → "Thêm vào MH chính". Chân trang có dòng hướng dẫn.
- Máy tính (Chrome, Edge): biểu tượng cài đặt ở cuối thanh địa chỉ.

App có biểu tượng Carpla, mở toàn màn hình, giữ nhấn biểu tượng có lối tắt "Đặt lịch" và "Cứu hộ 24/7".
Nội dung luôn lấy bản mới nhất từ web (sửa ở /admin là app đổi theo). Mất mạng vẫn xem được trang,
nhưng không gửi được đơn.

- `manifest.webmanifest`: tên app, màu, biểu tượng (`img/app-192.png`, `img/app-512.png`, `img/app-180.png` cho iPhone).
- `sw.js`: lưu sẵn file để mở khi mất mạng. Thêm file cần có khi mất mạng: thêm vào `LUU_SAN`, tăng `BO_NHO`.
- `js/cai-app.js`: nút cài app và hướng dẫn cho iPhone.

## Nối Google Sheet (nhận yêu cầu đặt lịch, cứu hộ)

Mã nhận yêu cầu có sẵn ở `apps-script/Code.gs`. Làm một lần:

1. Tạo Google Sheet mới (gõ `sheets.new` trên trình duyệt), đặt tên, ví dụ "Đặt lịch web Carpla".
2. Trong Sheet: **Tiện ích mở rộng → Apps Script**.
3. Xóa hết mã có sẵn, dán toàn bộ nội dung `apps-script/Code.gs`, bấm **Lưu**.
4. **Triển khai → Tùy chọn triển khai mới**. Bấm bánh răng, chọn **Ứng dụng web**:
   - Thực thi dưới dạng: **Tôi**
   - Người có quyền truy cập: **Bất kỳ ai**
5. Bấm **Triển khai**, cho phép quyền truy cập bằng tài khoản Google của bạn
   (nếu Google cảnh báo "ứng dụng chưa được xác minh": Nâng cao → Đi tới ... → Cho phép).
6. Chép **URL ứng dụng web** (kết thúc bằng `/exec`), dán vào `SHEET_URL` trong `js/config.js`.
7. Đặt thử một lịch trên web. Sheet sẽ tự có trang tính "Đặt lịch" (và "Cứu hộ" khi có yêu cầu cứu hộ).

Sửa `Code.gs` về sau: **Triển khai → Quản lý các lần triển khai → Chỉnh sửa → Phiên bản mới**
để giữ nguyên URL. Tạo "triển khai mới" sẽ ra URL khác, phải dán lại vào `js/config.js`.

Script đã có sẵn: bỏ qua yêu cầu spam (ô bẫy `hp`), không ghi trùng khi khách bấm gửi lại,
giữ số 0 đầu của số điện thoại.

Dữ liệu website gửi đi:

- Đặt lịch: `{ kind: "datlich", code, hp, ngay, gio, xuong, chinhanh, dichvu, goi, tamtinh, ten, sdt, xe, bien, ghi }`
  - `goi`: các gói khách chọn, dạng `Tên gói (loại xe) [mã DMS] giá`, cách nhau bởi `; `. Trống nếu không chọn gói.
  - `tamtinh`: tổng tiền các gói (số, chưa VAT). Khách thanh toán tại xưởng.
  - Apps Script cần thêm 2 cột này mới lưu được thông tin gói.
- Cứu hộ: `{ kind: "cuuho", code, hp, suco, vitri, sdt }`

Máy chủ cần trả về `{ "ok": true }`. `hp` là ô bẫy chống spam: khác rỗng thì nên bỏ qua.

Muốn xem thử toàn bộ luồng mà chưa nối Google Sheet: đặt `CHE_DO_THU = true`
(nhớ đặt lại `false` trước khi đưa lên mạng).

## Đóng gói thành một file (xem thử, đưa lên Vercel)

Bản nhận đơn thật (dùng nguyên `js/config.js`: gửi về Google Sheet, chế độ chạy thử tắt):

```bash
python3 scripts/dong-goi.py --that
```

Bản chạy thử (không gửi dữ liệu đi đâu, để gửi người khác xem):

```bash
python3 scripts/dong-goi.py
```

Cả hai tạo `dist/index.html` (kèm `dist/vercel.json`): một file duy nhất đã nhúng sẵn CSS, JS và ảnh. Dòng cuối lệnh ghi rõ
"NHẬN ĐƠN THẬT" hay "chạy thử". Đưa lên Vercel: vào thư mục `dist` rồi chạy `npx vercel --prod`.
Sau mỗi lần đưa lên Vercel, chép `dist/index.html` và `dist/vercel.json` vào `ban-trien-khai/` rồi commit,
để repo luôn lưu đúng bản đang chạy. Không sửa tay file trong `ban-trien-khai/`: sửa mã nguồn rồi đóng gói lại.
Thư mục `dist/` không được lưu vào git.

## Khác với bản gốc

- Có địa chỉ riêng cho từng màn hình (`/dat-lich`, `/cuu-ho`), không có dấu #: nút Quay lại của trình duyệt dùng được, gửi link được.
  Link cũ dạng `/#dat-lich` vẫn mở đúng và tự đổi thành `/dat-lich`.
- Ô tìm xưởng ở trang chủ, ở bước chọn xưởng và ở trang cứu hộ hoạt động độc lập với nhau.
- Chọn giờ xong, con trỏ tự nhảy vào ô "Họ tên".
- Thanh menu được ghim ở đầu trang khi cuộn, và thu gọn lại trên điện thoại.
- Trang chủ chỉ để giới thiệu. Dịch vụ, hệ thống xưởng, đặt lịch, cứu hộ là các trang riêng mở từ menu,
  thay cho việc cuộn xuống các mục trên một trang dài. Phần đầu trang chủ giữ khung "Đặt lịch nhanh".
- Không còn dùng thư viện Preact: chỉ HTML, CSS và JavaScript thuần.

## Gói dịch vụ gia tăng (DVGT)

- Dữ liệu ở `noi-dung/goi/` (mỗi gói một file) và `noi-dung/nhom-goi.json`, tạo từ file Excel "Thông tin các gói dịch vụ gia tăng":
  sheet "Tổng hợp DM" (gói lẻ) và sheet "DVGT_Nhóm Combo" (combo, gói rửa xe).
- Giá trên web là cột "Giá bán tối thiểu", chưa gồm VAT.
- Gói nổi bật: bật ô "Gói nổi bật" ở /admin → Gói dịch vụ. Gói nổi bật lên đầu danh sách, có nhãn "★ Nổi bật".
  Chạy lại `scripts/tao-goi-dvgt.py` vẫn giữ các gói đang nổi bật (so theo tên gói).
- Không đưa lên web: lãi gộp, thưởng, link Google Drive. **Không lưu file Excel vào repo** vì repo công khai.
- Cập nhật giá hàng loạt:

```bash
pip install openpyxl
python3 scripts/tao-goi-dvgt.py "duong-dan/file.xlsx"
```

  Script in ra các dòng CẢNH BÁO khi file lệch số liệu (sai mã, tổng giá lẻ không khớp).
