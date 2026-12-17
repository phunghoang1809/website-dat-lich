#!/usr/bin/env node
/*
 * GỘP NỘI DUNG: các file nhỏ trong noi-dung/ (trang quản trị sửa từng file) → noi-dung/tat-ca.json
 * Website chỉ tải một file tat-ca.json cho nhanh.
 *
 * Vercel tự chạy lệnh này mỗi lần đưa web lên (vercel.json: "buildCommand").
 * Chạy thử trên máy: node scripts/gop-noi-dung.js
 * tat-ca.json được tạo ra, không lưu vào git (.gitignore).
 *
 *   noi-dung/cai-dat.json          Cài đặt chung
 *   noi-dung/trang/*.json          Chữ trên từng trang (chung.json: menu, thanh dưới, chân trang)
 *   noi-dung/dich-vu/*.json        Dịch vụ, gợi ý theo tình trạng xe, loại sự cố
 *   noi-dung/khu-vuc.json          Danh sách khu vực
 *   noi-dung/xuong/*.json          Mỗi xưởng một file, xếp theo "thuTu"
 *   noi-dung/nhom-goi.json         Nhóm gói
 *   noi-dung/goi/*.json            Mỗi gói một file, xếp theo "thuTu"
 */
"use strict";
const fs = require("fs");
const path = require("path");

const GOC = path.join(__dirname, "..", "noi-dung");
const doc = (f) => {
  try {
    return JSON.parse(fs.readFileSync(path.join(GOC, f), "utf8"));
  } catch (e) {
    throw new Error("File noi-dung/" + f + " bị lỗi: " + e.message);
  }
};
const docThuMuc = (thuMuc) =>
  fs
    .readdirSync(path.join(GOC, thuMuc))
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => doc(thuMuc + "/" + f));

/** Xếp theo thuTu (số nhỏ trước), rồi theo tên; bỏ trường thuTu. */
const xepThuTu = (ds) =>
  ds
    .sort((a, b) => (Number(a.thuTu) || 1e9) - (Number(b.thuTu) || 1e9) || String(a.ten).localeCompare(String(b.ten), "vi"))
    .map(({ thuTu, ...con }) => con);

function gopNoiDung() {
  const chung = doc("trang/chung.json");
  return {
    "cai-dat": doc("cai-dat.json"),
    trang: {
      menu: chung.menu,
      menuDuoi: chung.menuDuoi,
      trangChu: doc("trang/trang-chu.json"),
      dichVu: doc("trang/dich-vu.json"),
      heThongXuong: doc("trang/he-thong-xuong.json"),
      goiDichVu: doc("trang/goi-dich-vu.json"),
      datLich: doc("trang/dat-lich.json"),
      cuuHo: doc("trang/cuu-ho.json"),
      chanTrang: chung.chanTrang,
    },
    "dich-vu": {
      dichVu: doc("dich-vu/dich-vu.json").dichVu,
      trieuChung: doc("dich-vu/trieu-chung.json").trieuChung,
      suCo: doc("dich-vu/su-co.json").suCo,
    },
    xuong: { chiNhanh: doc("khu-vuc.json").chiNhanh, xuong: xepThuTu(docThuMuc("xuong")) },
    goi: { nhom: doc("nhom-goi.json").nhom, goi: xepThuTu(docThuMuc("goi")) },
  };
}

module.exports = { gopNoiDung };

if (require.main === module) {
  const nd = gopNoiDung();
  fs.writeFileSync(path.join(GOC, "tat-ca.json"), JSON.stringify(nd));
  console.log(`Đã gộp noi-dung/tat-ca.json: ${nd.xuong.xuong.length} xưởng, ${nd.goi.goi.length} gói.`);
}
