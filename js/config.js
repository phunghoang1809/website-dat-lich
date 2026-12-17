/*
 * CẤU HÌNH NƠI NHẬN YÊU CẦU
 * Dán địa chỉ Google Apps Script (kết thúc bằng /exec) vào giữa hai dấu nháy.
 * Mã Apps Script có sẵn ở apps-script/Code.gs, cách cài xem README mục "Nối Google Sheet".
 * Để trống thì website vẫn chạy nhưng báo "Trang chưa được nối với Google Sheet".
 *
 * Mỗi yêu cầu được gửi bằng POST, nội dung là JSON:
 *   Đặt lịch: { kind: "datlich", code, hp, ngay, gio, xuong, chinhanh, dichvu, goi, tamtinh, ten, sdt, xe, bien, ghi }
 *   Cứu hộ:   { kind: "cuuho",   code, hp, suco, vitri, sdt }
 * Máy chủ trả về { "ok": true } khi đã nhận.  ("hp" là ô chống spam, người thật luôn để trống.)
 */
const SHEET_URL = "https://script.google.com/macros/s/AKfycbzbwUCvXEnJmkCrlPjZc3hRv0OFAKpjYj-GYRot9MU5CMKwGFivjUhR_b1nalCvtmkZLw/exec";

/*
 * CHẾ ĐỘ CHẠY THỬ: đặt true để xem toàn bộ luồng (hiện màn "Đã gửi")
 * mà không gửi dữ liệu đi đâu. Nhớ đặt lại false trước khi đưa lên mạng.
 */
const CHE_DO_THU = false;
