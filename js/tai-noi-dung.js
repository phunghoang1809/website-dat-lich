/*
 * TẢI NỘI DUNG RỒI KHỞI ĐỘNG WEBSITE
 *
 * Toàn bộ chữ, xưởng, dịch vụ và gói nằm ở thư mục noi-dung/ (các file .json).
 * Người quản trị sửa các file này qua trang /admin, không cần đụng vào mã.
 *
 *   noi-dung/cai-dat.json  tổng đài, email, tiêu đề tab, số ngày đặt trước, liên kết chân trang
 *   noi-dung/trang.json    chữ trên các trang (khớp với thuộc tính data-nd trong index.html)
 *   noi-dung/dich-vu.json  dịch vụ, triệu chứng gợi ý, loại sự cố cứu hộ
 *   noi-dung/xuong.json    khu vực và danh sách xưởng
 *   noi-dung/goi.json      nhóm gói và các gói DVGT
 *
 * Bản đóng gói một file (scripts/dong-goi.py) nhúng sẵn nội dung vào window.NOI_DUNG_NHUNG.
 */
(function () {
  "use strict";

  const CAC_FILE = ["cai-dat", "trang", "dich-vu", "xuong", "goi"];

  const anToan = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  /** Lấy giá trị theo đường dẫn "trangChu.hero.tieuDe". */
  const layTheoDuongDan = (doiTuong, duongDan) =>
    duongDan.split(".").reduce((o, k) => (o == null ? undefined : o[k]), doiTuong);

  function taiNoiDung() {
    if (window.NOI_DUNG_NHUNG) return Promise.resolve(window.NOI_DUNG_NHUNG);
    return Promise.all(
      CAC_FILE.map((ten) =>
        fetch("noi-dung/" + ten + ".json", { cache: "no-cache" }).then((r) => {
          if (!r.ok) throw new Error("Không tải được noi-dung/" + ten + ".json");
          return r.json();
        })
      )
    ).then((ds) => Object.fromEntries(CAC_FILE.map((ten, i) => [ten, ds[i]])));
  }

  const coPhanTu = (ds) => Array.isArray(ds) && ds.length > 0;

  /** Ô để trống ở trang quản trị có thể lưu thành "" hoặc []: bỏ đi để web không vẽ khung rỗng. */
  function chuanHoaGoi(goi) {
    const g = { ...goi };
    ["gom", "loiIch", "chiTiet"].forEach((k) => {
      if (!coPhanTu(g[k])) delete g[k];
    });
    g.noiBat = g.noiBat === true;
    if (g.chiTiet) g.chiTiet = g.chiTiet.map((m) => ({ ...m, loiIch: m.loiIch || [] }));
    g.loai = (g.loai || []).map((l) => {
      const loai = { ...l, ten: l.ten || "", gia: Number(l.gia) || 0, gio: Number(l.gio) || 0 };
      if (!(Number(l.giaLe) > 0)) delete loai.giaLe;
      return loai;
    });
    return g;
  }

  /** Đưa dữ liệu ra biến chung mà js/app.js dùng. */
  function ganDuLieu(nd) {
    const cd = nd["cai-dat"];
    Object.assign(window, {
      TONG_DAI: cd.tongDai,
      SO_NGAY_DAT_TRUOC: Number(cd.soNgayDatTruoc) || 8,
      PHUT_MOI_LUOT: Number(cd.phutMoiLuot) || 60,
      DICH_VU: nd["dich-vu"].dichVu,
      TRIEU_CHUNG: nd["dich-vu"].trieuChung,
      SU_CO: nd["dich-vu"].suCo,
      CHI_NHANH: nd.xuong.chiNhanh,
      XUONG: nd.xuong.xuong.map((x) => ({
        ...x,
        khungGioThuong: x.khungGioThuong || [],
        khungGioThuBay: x.khungGioThuBay || [],
      })),
      NHOM_GOI: nd.goi.nhom,
      GOI_DVGT: nd.goi.goi.map(chuanHoaGoi),
    });
  }

  /** Thay chữ trong index.html bằng chữ trong noi-dung/. Ô nào trống thì giữ chữ sẵn có. */
  function apChu(nd) {
    const cd = nd["cai-dat"];
    const trang = nd.trang;

    if (cd.tieuDeTab) document.title = cd.tieuDeTab;
    const moTa = document.querySelector('meta[name="description"]');
    if (moTa && cd.moTaTab) moTa.content = cd.moTaTab;

    document.querySelectorAll("[data-nd]").forEach((el) => {
      const chu = layTheoDuongDan(trang, el.dataset.nd);
      if (typeof chu !== "string" || !chu.trim()) return;
      el.textContent = chu;
      // Nút gửi đổi chữ khi đang gửi rồi trả lại chữ này
      if (el.hasAttribute("data-nut-gui")) el.dataset.nutGui = chu;
    });

    const tel = "tel:" + String(cd.tongDai).replace(/[^0-9+]/g, "");
    document.querySelectorAll("[data-tong-dai]").forEach((el) => {
      el.textContent = (el.dataset.tienTo || "") + cd.tongDai;
      if (el.tagName === "A") el.href = tel;
    });
    document.querySelectorAll("[data-tong-dai-link]").forEach((el) => (el.href = tel));
    document.querySelectorAll("[data-email]").forEach((el) => {
      el.textContent = cd.email;
      el.href = "mailto:" + cd.email;
    });

    // Các danh sách: lý do chọn, quy trình, lưu ý khi chờ cứu hộ, liên kết chân trang
    const lyDo = layTheoDuongDan(trang, "trangChu.lyDo.muc") || [];
    if (lyDo.length)
      document.getElementById("nd-ly-do").innerHTML = lyDo
        .map((m) => `<article class="ly-do"><h3>${anToan(m.tieuDe)}</h3><p>${anToan(m.moTa || "")}</p></article>`)
        .join("");

    const quyTrinh = layTheoDuongDan(trang, "trangChu.quyTrinh.buoc") || [];
    if (quyTrinh.length)
      document.getElementById("nd-quy-trinh").innerHTML = quyTrinh
        .map((b) => `<li><h3>${anToan(b.tieuDe)}</h3><p>${anToan(b.moTa || "")}</p></li>`)
        .join("");

    const luuY = layTheoDuongDan(trang, "cuuHo.luuY") || [];
    if (luuY.length)
      document.getElementById("nd-luu-y").innerHTML = luuY.map((m) => `<li>${anToan(m)}</li>`).join("");

    // Chỉ nhận liên kết http(s), mailto, tel, # hoặc trang trong web (/dich-vu) để tránh mã độc trong đường dẫn
    const lienKet = (cd.lienKetChanTrang || []).filter((l) => l.ten && /^(https?:|mailto:|tel:|#|\/(?!\/))/i.test(l.url || ""));
    const dsLienKet = document.getElementById("nd-lien-ket");
    dsLienKet.hidden = !lienKet.length;
    dsLienKet.innerHTML = lienKet
      .map((l) => {
        const ngoai = /^https?:/i.test(l.url);
        return `<li><a href="${anToan(l.url)}"${ngoai ? ' target="_blank" rel="noopener"' : ""}>${anToan(l.ten)}</a></li>`;
      })
      .join("");
  }

  function hienLoi() {
    document.documentElement.classList.remove("dang-tai");
    const main = document.querySelector("main");
    main.innerHTML =
      '<section class="khoi band"><div class="wrap cot cot--14">' +
      '<h1 class="tieu-de-trang">Trang đang gặp sự cố</h1>' +
      '<p class="chu-18">Bạn tải lại trang sau ít phút. Cần đặt lịch hoặc cứu hộ ngay, gọi ' +
      '<a href="tel:1900998865">1900 99 88 65</a>.</p></div></section>';
  }

  taiNoiDung()
    .then((nd) => {
      ganDuLieu(nd);
      apChu(nd);
      khoiDongApp();
      document.documentElement.classList.remove("dang-tai");
    })
    .catch((loi) => {
      console.error(loi);
      hienLoi();
    });
})();
