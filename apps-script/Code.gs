/**
 * NHẬN YÊU CẦU TỪ WEBSITE ĐẶT LỊCH CARPLA SERVICE, GHI VÀO GOOGLE SHEET
 *
 * Cách dùng: xem README, mục "Nối Google Sheet".
 * Mỗi loại yêu cầu ghi vào một trang tính riêng (tự tạo nếu chưa có):
 *   - "Đặt lịch": lịch hẹn, kể cả gói DVGT khách chọn
 *   - "Cứu hộ":   yêu cầu cứu hộ
 * Website cần nhận lại { "ok": true } mới báo "Đã gửi" cho khách.
 */

const COT = {
  datlich: {
    trang: "Đặt lịch",
    cot: [
      ["Thời điểm nhận", null],
      ["Mã lịch hẹn", "code"],
      ["Ngày hẹn", "ngay"],
      ["Giờ hẹn", "gio"],
      ["Xưởng", "xuong"],
      ["Chi nhánh", "chinhanh"],
      ["Dịch vụ", "dichvu"],
      ["Gói dịch vụ", "goi"],
      ["Tạm tính gói (chưa VAT)", "tamtinh"],
      ["Họ tên", "ten"],
      ["Số điện thoại", "sdt"],
      ["Xe", "xe"],
      ["Biển số", "bien"],
      ["Ghi chú", "ghi"],
    ],
  },
  cuuho: {
    trang: "Cứu hộ",
    cot: [
      ["Thời điểm nhận", null],
      ["Mã yêu cầu", "code"],
      ["Sự cố", "suco"],
      ["Vị trí", "vitri"],
      ["Số điện thoại", "sdt"],
    ],
  },
};

function doPost(e) {
  let duLieu;
  try {
    duLieu = JSON.parse(e.postData.contents);
  } catch (loi) {
    return traVe({ ok: false, loi: "Dữ liệu không đọc được" });
  }

  const cauHinh = COT[duLieu.kind];
  if (!cauHinh) return traVe({ ok: false, loi: "Loại yêu cầu không đúng" });

  // Ô bẫy chống spam: người thật không điền. Máy điền thì giả vờ nhận nhưng không ghi.
  if (duLieu.hp) return traVe({ ok: true });

  const khoa = LockService.getScriptLock();
  khoa.waitLock(20000);
  try {
    const trang = layTrang(cauHinh);
    // Khách bấm gửi lại cùng một mã thì không ghi trùng
    const soDong = trang.getLastRow();
    if (soDong > 1) {
      const daCo = trang.getRange(2, 2, soDong - 1, 1).getValues().some((d) => d[0] === duLieu.code);
      if (daCo) return traVe({ ok: true });
    }
    const dong = cauHinh.cot.map(([, khoa]) => (khoa === null ? new Date() : antoan(duLieu[khoa])));
    trang.appendRow(dong);
  } finally {
    khoa.releaseLock();
  }
  return traVe({ ok: true });
}

/** Mở trang Sheet đang dùng xem có chạy không. */
function doGet() {
  return traVe({ ok: true, ghiChu: "Đang chạy. Website gửi yêu cầu bằng POST." });
}

function layTrang(cauHinh) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet();
  let trang = sheet.getSheetByName(cauHinh.trang);
  if (!trang) {
    trang = sheet.insertSheet(cauHinh.trang);
    trang.appendRow(cauHinh.cot.map(([ten]) => ten));
    trang.getRange(1, 1, 1, cauHinh.cot.length).setFontWeight("bold");
    trang.setFrozenRows(1);
  }
  return trang;
}

/**
 * Thêm dấu ' phía trước để Sheet giữ nguyên chữ:
 *  - chữ bắt đầu bằng = + - @ (không bị hiểu thành công thức)
 *  - chữ toàn số, ngày, giờ (số điện thoại giữ số 0 đầu, ngày giờ không bị đổi định dạng)
 * Giá trị kiểu số (tạm tính) giữ nguyên để cộng được.
 */
function antoan(giaTri) {
  if (giaTri === undefined || giaTri === null) return "";
  if (typeof giaTri === "number") return giaTri;
  const chu = String(giaTri).slice(0, 2000);
  return /^[=+\-@]/.test(chu) || /^[\d\s.,:\/]+$/.test(chu) ? "'" + chu : chu;
}

function traVe(doiTuong) {
  return ContentService.createTextOutput(JSON.stringify(doiTuong)).setMimeType(ContentService.MimeType.JSON);
}
