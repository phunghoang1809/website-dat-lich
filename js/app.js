/*
 * LOGIC CỦA WEBSITE
 * Dữ liệu (xưởng, dịch vụ...) nằm ở js/data.js, nơi nhận yêu cầu ở js/config.js.
 *
 * Website có 5 trang, mở từ thanh menu, chuyển qua lại bằng địa chỉ sau dấu #:
 *   (trống)          -> trang chủ: giới thiệu Carpla Service
 *   #dich-vu         -> dịch vụ tại xưởng + gợi ý theo tình trạng xe
 *   #he-thong-xuong  -> tìm xưởng
 *   #dat-lich        -> đặt lịch 4 bước
 *   #cuu-ho          -> cứu hộ 24/7
 * Mỗi trang là một khối <div id="man-..."> trong index.html.
 */
(function () {
  "use strict";

  /* =========================================================
     1. TRẠNG THÁI
     ========================================================= */
  const trangThai = {
    // Trang chủ
    trieuChung: 0,          // vị trí trong TRIEU_CHUNG đang chọn
    tcTim: "",              // ô tìm xưởng
    tcChiNhanh: "all",
    tcSoHien: 9,            // số thẻ xưởng đang hiện

    // Đặt lịch
    dichVu: [],             // mã dịch vụ đã chọn, ví dụ ["bd", "sc"]
    xuong: null,            // vị trí trong XUONG
    ngay: null,             // 0 = hôm nay, 1 = ngày mai...
    gio: null,              // "08:00"
    buoc: 1,                // bước đang mở (1-4)
    datTim: "",
    datChiNhanh: "all",

    // Cứu hộ
    suCo: 0,
    chTim: "",

    dangGui: false,
  };

  /* =========================================================
     2. HÀM TIỆN ÍCH
     ========================================================= */
  const $ = (id) => document.getElementById(id);

  /** Chống chèn mã HTML khi ghép chuỗi. */
  const anToan = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  /** Bỏ dấu tiếng Việt để tìm "ha noi" cũng ra "Hà Nội". */
  const boDau = (s) =>
    s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d");

  const linkGoi = (so) => "tel:" + so.replace(/ /g, "");
  const hai = (n) => String(n).padStart(2, "0");
  const tenDayDu = (x) => "Carpla Service " + x.ten;
  const tenDichVu = (ma) => DICH_VU.find((d) => d.ma === ma).ten;
  const THU = ["Chủ nhật", "Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm", "Thứ sáu", "Thứ bảy"];

  /** Chuỗi để tìm kiếm của từng xưởng (tính sẵn một lần). */
  const chuoiTim = XUONG.map((x) =>
    boDau(x.ten + " " + x.diaChi + (x.diaChi.includes("Hồ Chí Minh") ? " tphcm hcm sai gon" : ""))
  );

  /** Lọc xưởng theo từ khóa và chi nhánh. Trả về [{ x, i }]. */
  function locXuong(tuKhoa, chiNhanh) {
    const k = boDau(tuKhoa).trim().split(/\s+/).join(" ");
    return XUONG.map((x, i) => ({ x, i })).filter(
      ({ x, i }) => (chiNhanh === "all" || x.chiNhanh === chiNhanh) && chuoiTim[i].includes(k)
    );
  }

  function chuKetQua(tong, dangHien, coKhuVuc = true) {
    if (!tong) return "Chưa thấy xưởng nào khớp. Thử nhập tên tỉnh, hoặc gọi " + TONG_DAI + ".";
    // Khi danh sách bị cắt bớt thì không ghi tổng số xưởng, chỉ ghi số đang hiện
    if (tong > dangHien) return "Đang hiện " + dangHien + " xưởng. Nhập địa chỉ" + (coKhuVuc ? " hoặc chọn khu vực" : "") + " để thu hẹp.";
    return "Có " + tong + " xưởng.";
  }

  /** "08:00-12:00" -> [480, 720] (phút tính từ 0h). */
  function doiKhung(chuoi) {
    return chuoi.split("-").map((t) => {
      const [h, m] = t.split(":").map(Number);
      return h * 60 + m;
    });
  }

  /**
   * Các giờ còn đặt được của một xưởng vào ngày (hôm nay + cachHomNay).
   * Chủ nhật nghỉ; hôm nay chỉ nhận giờ cách hiện tại hơn PHUT_MOI_LUOT phút.
   */
  function gioCuaNgay(xuong, cachHomNay) {
    const bayGio = new Date();
    const ngay = new Date(bayGio.getFullYear(), bayGio.getMonth(), bayGio.getDate() + cachHomNay);
    const thu = ngay.getDay();
    const gio = [];
    if (thu !== 0) {
      const cacKhung = thu === 6 ? xuong.khungGioThuBay : xuong.khungGioThuong;
      const phutHienTai = bayGio.getHours() * 60 + bayGio.getMinutes();
      for (const khung of cacKhung) {
        const [batDau, ketThuc] = doiKhung(khung);
        for (let p = batDau; p + PHUT_MOI_LUOT <= ketThuc; p += PHUT_MOI_LUOT) {
          if (cachHomNay > 0 || p > phutHienTai + 60) gio.push(hai(Math.floor(p / 60)) + ":" + hai(p % 60));
        }
      }
    }
    return { ngay, thu, gio };
  }

  /** Nút viên thuốc có trạng thái bật/tắt. */
  const nutPill = (chu, dangChon, thuocTinh) =>
    `<button type="button" class="pill" aria-pressed="${dangChon}" ${thuocTinh}>${anToan(chu)}</button>`;

  const cuonLenDau = () => window.scrollTo(0, 0);

  /* =========================================================
     3. CHUYỂN MÀN HÌNH
     ========================================================= */
  const CAC_TRANG = ["trang-chu", "dich-vu", "he-thong-xuong", "dat-lich", "cuu-ho"];
  let trangDangMo = null;

  function hienManHinh() {
    const ma = location.hash.slice(1);
    const trang = CAC_TRANG.includes(ma) ? ma : "trang-chu";
    document.querySelectorAll(".man-hinh").forEach((m) => (m.hidden = m.id !== "man-" + trang));

    // Đánh dấu mục menu của trang đang mở
    document.querySelectorAll(".dau-trang [data-trang]").forEach((a) => {
      if (a.dataset.trang === trang) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });

    if (trang === "cuu-ho" && trangDangMo !== trang) moLaiFormCuuHo();
    if (trang === "dat-lich") veDatLich();
    if (trang === "cuu-ho") veCuuHo();
    if (trang === "he-thong-xuong") veHeThongXuong();

    if (trangDangMo !== trang) cuonLenDau();
    trangDangMo = trang;
  }

  /** Mở màn đặt lịch với dịch vụ (và xưởng) chọn sẵn. */
  function moDatLich(dichVu, xuong) {
    if (xuong === undefined) xuong = trangThai.xuong;
    Object.assign(trangThai, {
      dichVu: dichVu.slice(),
      xuong,
      ngay: null,
      gio: null,
      buoc: dichVu.length ? (xuong === null ? 2 : 3) : 1,
    });
    $("dat-dang-dien").hidden = false;
    $("dat-da-gui").hidden = true;
    anLoi($("form-dat-lich"));
    if (location.hash === "#dat-lich") {
      veDatLich();
      cuonLenDau();
    } else {
      location.hash = "dat-lich";
    }
  }

  /* =========================================================
     4. TRANG CHỦ (giới thiệu), TRANG DỊCH VỤ, TRANG HỆ THỐNG XƯỞNG
     ========================================================= */
  function khoiTaoTrangChu() {
    // Trang chủ: thẻ giới thiệu từng dịch vụ, bấm vào mở trang Dịch vụ
    $("gt-dich-vu").innerHTML = DICH_VU.map(
      (d) => `
      <a class="the-gioi-thieu" href="#dich-vu">
        <img src="${d.icon}" alt="" width="64" height="64">
        <h3>${anToan(d.ten)}</h3>
        <p>${anToan(d.moTa)}</p>
        <span>Xem chi tiết →</span>
      </a>`
    ).join("");

    // Trang chủ: danh sách khu vực, bấm vào mở trang Hệ thống xưởng đã lọc sẵn
    $("gt-so-khu-vuc").textContent = CHI_NHANH.length;
    $("gt-khu-vuc").innerHTML = CHI_NHANH.map((cn) => {
      return `<li><a href="#he-thong-xuong" data-khu-vuc="${anToan(cn)}">${anToan(cn)}<span aria-hidden="true">→</span></a></li>`;
    }).join("");
    $("gt-khu-vuc").addEventListener("click", (e) => {
      const a = e.target.closest("[data-khu-vuc]");
      if (!a) return;
      trangThai.tcChiNhanh = a.dataset.khuVuc;
      trangThai.tcTim = "";
      trangThai.tcSoHien = 9;
      $("tc-chi-nhanh").value = a.dataset.khuVuc;
      $("tc-tim").value = "";
    });

    // Khung "Đặt lịch nhanh": ô chọn dịch vụ
    $("nhanh-dich-vu").innerHTML = DICH_VU.map(
      (d) => `<option value="${d.ma}">${anToan(d.ten)}</option>`
    ).join("");

    // Khung "Đặt lịch nhanh": ô chọn xưởng, nhóm theo khu vực
    $("nhanh-xuong").innerHTML =
      `<option value="">Chọn xưởng</option>` +
      CHI_NHANH.map(
        (cn) =>
          `<optgroup label="${anToan(cn)}">` +
          XUONG.map((x, i) => (x.chiNhanh === cn ? `<option value="${i}">${anToan(x.ten)}</option>` : "")).join("") +
          `</optgroup>`
      ).join("");

    $("form-dat-nhanh").addEventListener("submit", (e) => {
      e.preventDefault();
      const xuong = $("nhanh-xuong").value;
      moDatLich([$("nhanh-dich-vu").value], xuong === "" ? null : Number(xuong));
    });

    // Các ô "Khu vực"
    document.querySelectorAll("[data-chon-chi-nhanh]").forEach((sel) => {
      sel.innerHTML =
        `<option value="all">Cả nước</option>` + CHI_NHANH.map((cn) => `<option>${anToan(cn)}</option>`).join("");
    });

    // Danh sách dịch vụ tại xưởng
    $("ds-dich-vu").innerHTML = DICH_VU.map(
      (d) => `
      <article class="dich-vu">
        <img src="${d.icon}" alt="" width="76" height="76">
        <div class="dich-vu__chu">
          <h3>${anToan(d.ten)}</h3>
          <p>${anToan(d.moTa)}</p>
          <button type="button" class="nut-chu" data-dat-dich-vu="${d.ma}">Đặt lịch</button>
        </div>
      </article>`
    ).join("");

    $("ds-trieu-chung").addEventListener("click", (e) => {
      const nut = e.target.closest("[data-trieu-chung]");
      if (!nut) return;
      trangThai.trieuChung = Number(nut.dataset.trieuChung);
      veTrieuChung();
    });

    $("goi-y-nut").addEventListener("click", () => {
      const tc = TRIEU_CHUNG[trangThai.trieuChung];
      if (tc.dichVu === "cuuho") location.hash = "cuu-ho";
      else moDatLich([tc.dichVu]);
    });

    $("ds-dich-vu").addEventListener("click", (e) => {
      const nut = e.target.closest("[data-dat-dich-vu]");
      if (nut) moDatLich([nut.dataset.datDichVu]);
    });

    $("tc-tim").addEventListener("input", (e) => {
      trangThai.tcTim = e.target.value;
      trangThai.tcSoHien = 9;
      veHeThongXuong();
    });
    $("tc-chi-nhanh").addEventListener("change", (e) => {
      trangThai.tcChiNhanh = e.target.value;
      trangThai.tcSoHien = 9;
      veHeThongXuong();
    });
    $("tc-xem-them").addEventListener("click", () => {
      trangThai.tcSoHien += 12;
      veHeThongXuong();
    });
    $("tc-ds-xuong").addEventListener("click", (e) => {
      const nut = e.target.closest("[data-dat-xuong]");
      if (nut) moDatLich(trangThai.dichVu, Number(nut.dataset.datXuong));
    });

    veTrieuChung();
    veHeThongXuong();
  }

  function veTrieuChung() {
    $("ds-trieu-chung").innerHTML = TRIEU_CHUNG.map((tc, i) =>
      nutPill(tc.ten, i === trangThai.trieuChung, `data-trieu-chung="${i}"`)
    ).join("");

    const tc = TRIEU_CHUNG[trangThai.trieuChung];
    const laCuuHo = tc.dichVu === "cuuho";
    $("goi-y-tieu-de").textContent = laCuuHo ? "Cứu hộ giao thông" : "Bạn cần: " + tenDichVu(tc.dichVu);
    $("goi-y-mo-ta").textContent = tc.loiKhuyen;
    $("goi-y-nut").textContent = laCuuHo ? "Gọi cứu hộ" : "Đặt lịch " + tenDichVu(tc.dichVu).toLowerCase();
  }

  function veHeThongXuong() {
    const ds = locXuong(trangThai.tcTim, trangThai.tcChiNhanh);
    const hien = ds.slice(0, trangThai.tcSoHien);
    $("tc-ket-qua").textContent = chuKetQua(ds.length, hien.length);
    $("tc-xem-them").hidden = ds.length <= trangThai.tcSoHien;
    $("tc-ds-xuong").innerHTML = hien.map(
      ({ x, i }) => `
      <article class="the-xuong">
        <h3>${anToan(tenDayDu(x))}</h3>
        <p class="the-xuong__dia-chi">${anToan(x.diaChi)}</p>
        <p class="the-xuong__gio">${anToan(x.gioLamViec)}</p>
        <p class="the-xuong__hotline">Hotline <a href="${linkGoi(x.hotline)}">${anToan(x.hotline)}</a></p>
        <div class="the-xuong__nut">
          <button type="button" class="btn btn--xanh btn--vua" data-dat-xuong="${i}">Đặt lịch</button>
          <a href="${anToan(x.banDo)}" target="_blank" rel="noopener" class="nut-chu">Chỉ đường</a>
        </div>
      </article>`
    ).join("");
  }

  /* =========================================================
     5. ĐẶT LỊCH 4 BƯỚC
     ========================================================= */
  function khoiTaoDatLich() {
    $("dat-ds-dich-vu").addEventListener("click", (e) => {
      const nut = e.target.closest("[data-dich-vu]");
      if (!nut) return;
      const ma = nut.dataset.dichVu;
      const ds = trangThai.dichVu;
      trangThai.dichVu = ds.includes(ma) ? ds.filter((m) => m !== ma) : [...ds, ma];
      veDatLich();
    });

    $("dat-tiep-tuc").addEventListener("click", () => {
      const xuong = trangThai.xuong !== null;
      trangThai.buoc = xuong ? (trangThai.gio !== null && trangThai.ngay !== null ? 4 : 3) : 2;
      veDatLich();
    });

    document.querySelectorAll("[data-sua-buoc]").forEach((nut) =>
      nut.addEventListener("click", () => {
        trangThai.buoc = Number(nut.dataset.suaBuoc);
        veDatLich();
      })
    );

    $("dat-tim").addEventListener("input", (e) => {
      trangThai.datTim = e.target.value;
      veDatLich();
    });
    $("dat-chi-nhanh").addEventListener("change", (e) => {
      trangThai.datChiNhanh = e.target.value;
      veDatLich();
    });
    $("dat-ds-xuong").addEventListener("click", (e) => {
      const nut = e.target.closest("[data-chon-xuong]");
      if (!nut) return;
      Object.assign(trangThai, { xuong: Number(nut.dataset.chonXuong), ngay: null, gio: null, buoc: 3 });
      veDatLich();
    });

    $("dat-ds-ngay").addEventListener("click", (e) => {
      const nut = e.target.closest("[data-ngay]");
      if (!nut || nut.disabled) return;
      Object.assign(trangThai, { ngay: Number(nut.dataset.ngay), gio: null });
      veDatLich();
    });
    $("dat-ds-gio").addEventListener("click", (e) => {
      const nut = e.target.closest("[data-gio]");
      if (!nut) return;
      Object.assign(trangThai, { gio: nut.dataset.gio, buoc: 4 });
      veDatLich();
      $("dat-ten").focus({ preventScroll: true });
    });

    $("form-dat-lich").addEventListener("submit", guiDatLich);

    $("dg-dat-khac").addEventListener("click", () => {
      Object.assign(trangThai, { dichVu: [], xuong: null, ngay: null, gio: null, buoc: 1 });
      $("dat-ghi").value = "";
      $("dat-dang-dien").hidden = false;
      $("dat-da-gui").hidden = true;
      veDatLich();
      cuonLenDau();
    });
  }

  /** Mô tả thời gian đã chọn, ví dụ "08:00, thứ tư 16/12". "" nếu chưa chọn đủ. */
  function chuThoiGian() {
    const { xuong, ngay, gio } = trangThai;
    if (xuong === null || ngay === null || !gio) return "";
    const n = gioCuaNgay(XUONG[xuong], ngay);
    const thu = ngay === 0 ? "hôm nay" : THU[n.thu].toLowerCase();
    return gio + ", " + thu + " " + hai(n.ngay.getDate()) + "/" + hai(n.ngay.getMonth() + 1);
  }

  function veDatLich() {
    const t = trangThai;
    const xuong = t.xuong === null ? null : XUONG[t.xuong];
    const chuDichVu = t.dichVu.map(tenDichVu).join(", ");
    const thoiGian = chuThoiGian();

    // Phần đầu của từng bước: mở/đóng và dòng "đã chọn"
    const daChon = { 1: chuDichVu, 2: xuong ? tenDayDu(xuong) : "", 3: thoiGian, 4: "" };
    document.querySelectorAll("#man-dat-lich .the-buoc").forEach((the) => {
      const so = Number(the.dataset.buoc);
      the.classList.toggle("dang-mo", so === t.buoc);
      the.classList.toggle("co-gia-tri", !!daChon[so]);
      const dong = the.querySelector(".the-buoc__da-chon");
      if (dong) dong.textContent = so === t.buoc ? "" : daChon[so];
    });

    // Bước 1: dịch vụ
    $("dat-ds-dich-vu").innerHTML = DICH_VU.map((d) =>
      nutPill(d.ten, t.dichVu.includes(d.ma), `data-dich-vu="${d.ma}"`)
    ).join("");
    $("dat-tiep-tuc").disabled = !t.dichVu.length;

    // Bước 2: xưởng
    const ds = locXuong(t.datTim, t.datChiNhanh);
    const gioiHan = t.datTim.trim() || t.datChiNhanh !== "all" ? 20 : 6;
    const hien = ds.slice(0, gioiHan);
    $("dat-ket-qua").textContent = chuKetQua(ds.length, hien.length);
    $("dat-ds-xuong").innerHTML = hien.map(
      ({ x, i }) => `
      <li>
        <div><strong>${anToan(x.ten)}</strong><p>${anToan(x.diaChi)}</p></div>
        <button type="button" class="btn btn--xanh btn--vua" data-chon-xuong="${i}">Chọn xưởng này</button>
      </li>`
    ).join("");

    // Bước 3: ngày và giờ
    if (xuong) {
      const cacNgay = Array.from({ length: SO_NGAY_DAT_TRUOC }, (_, i) => ({ i, ...gioCuaNgay(xuong, i) }));
      $("dat-ds-ngay").innerHTML = cacNgay.map(({ i, ngay, thu, gio }) => {
        const nghi = !gio.length;
        const nhan = i === 0 ? (nghi ? "Hết giờ" : "Hôm nay") : nghi ? "Nghỉ" : THU[thu];
        return `<button type="button" class="ngay" data-ngay="${i}" aria-pressed="${t.ngay === i}" ${nghi ? "disabled" : ""}>
            <strong>${hai(ngay.getDate())}/${hai(ngay.getMonth() + 1)}</strong><span>${nhan}</span>
          </button>`;
      }).join("");
      $("dat-khoi-gio").hidden = t.ngay === null;
      $("dat-ds-gio").innerHTML =
        t.ngay === null
          ? ""
          : gioCuaNgay(xuong, t.ngay).gio.map((g) => nutPill(g, g === t.gio, `data-gio="${g}"`)).join("");
      $("dat-gio-xuong").textContent = xuong.gioLamViec.replace("\n", ". ");
    }

    // Khung tóm tắt
    $("tt-dich-vu").textContent = chuDichVu || "Chưa chọn";
    $("tt-xuong").textContent = xuong ? tenDayDu(xuong) : "Chưa chọn";
    $("tt-thoi-gian").textContent = thoiGian || "Chưa chọn";
  }

  function guiDatLich(e) {
    e.preventDefault();
    const t = trangThai;
    const thoiGian = chuThoiGian();
    if (!t.dichVu.length || t.xuong === null || !thoiGian) {
      t.buoc = t.dichVu.length ? (t.xuong === null ? 2 : 3) : 1;
      veDatLich();
      return;
    }
    const xuong = XUONG[t.xuong];
    const ngay = gioCuaNgay(xuong, t.ngay).ngay;
    const form = e.target;
    const duLieu = {
      ngay: hai(ngay.getDate()) + "/" + hai(ngay.getMonth() + 1) + "/" + ngay.getFullYear(),
      gio: t.gio,
      xuong: tenDayDu(xuong),
      chinhanh: xuong.chiNhanh,
      dichvu: t.dichVu.map(tenDichVu).join(", "),
      ten: form.ten.value.trim(),
      sdt: form.sdt.value.trim(),
      xe: form.xe.value.trim(),
      bien: form.bien.value.trim(),
      ghi: form.ghi.value.trim(),
    };

    guiYeuCau("datlich", duLieu, form, (ma) => {
      $("dg-xuong").textContent = tenDayDu(xuong);
      $("dg-sdt").textContent = duLieu.sdt;
      $("dg-ma").textContent = ma;
      $("dg-dich-vu").textContent = duLieu.dichvu;
      $("dg-dia-chi").textContent = tenDayDu(xuong) + ", " + xuong.diaChi;
      $("dg-thoi-gian").textContent = thoiGian;
      $("dg-xe").textContent = duLieu.xe + (duLieu.bien ? ", " + duLieu.bien : "");
      $("dg-goi-xuong").textContent = "Gọi xưởng " + xuong.hotline;
      $("dg-goi-xuong").href = linkGoi(xuong.hotline);
      $("dg-chi-duong").href = xuong.banDo;
      $("dat-dang-dien").hidden = true;
      $("dat-da-gui").hidden = false;
      cuonLenDau();
    });
  }

  /* =========================================================
     6. CỨU HỘ
     ========================================================= */
  function khoiTaoCuuHo() {
    $("ch-tim").addEventListener("input", (e) => {
      trangThai.chTim = e.target.value;
      veCuuHo();
    });
    $("ch-ds-su-co").addEventListener("click", (e) => {
      const nut = e.target.closest("[data-su-co]");
      if (!nut) return;
      trangThai.suCo = Number(nut.dataset.suCo);
      veCuuHo();
    });
    $("form-cuu-ho").addEventListener("submit", (e) => {
      e.preventDefault();
      const form = e.target;
      const duLieu = {
        suco: SU_CO[trangThai.suCo],
        vitri: form.vitri.value.trim(),
        sdt: form.sdt.value.trim(),
      };
      guiYeuCau("cuuho", duLieu, form, () => {
        $("ch-dg-sdt").textContent = duLieu.sdt;
        $("ch-dg-vi-tri").textContent = duLieu.vitri;
        form.hidden = true;
        $("ch-da-gui").hidden = false;
        cuonLenDau();
      });
    });
  }

  function moLaiFormCuuHo() {
    $("form-cuu-ho").hidden = false;
    $("ch-da-gui").hidden = true;
    anLoi($("form-cuu-ho"));
  }

  function veCuuHo() {
    // Màn cứu hộ tìm trên cả nước, không lọc chi nhánh
    const ds = locXuong(trangThai.chTim, "all");
    const hien = ds.slice(0, trangThai.chTim.trim() ? 20 : 6);
    $("ch-ket-qua").textContent = chuKetQua(ds.length, hien.length, false);
    $("ch-ds-xuong").innerHTML = hien.map(
      ({ x }) => `
      <li>
        <div><strong>${anToan(x.ten)}</strong><p>${anToan(x.diaChi)}</p></div>
        <a class="btn btn--xanh btn--vua" href="${linkGoi(x.soCuuHo)}">${anToan(x.soCuuHo)}</a>
      </li>`
    ).join("");
    $("ch-ds-su-co").innerHTML = SU_CO.map((s, i) => nutPill(s, i === trangThai.suCo, `data-su-co="${i}"`)).join("");
  }

  /* =========================================================
     7. GỬI YÊU CẦU (đặt lịch / cứu hộ)
     ========================================================= */
  let lanThuLai = null; // gửi lại cùng một mã nếu lần trước lỗi, tránh tạo 2 dòng trong bảng

  function baoLoi(form, chu) {
    const o = form.querySelector(".bao-loi");
    o.innerHTML = anToan(chu) + ` <a href="${linkGoi(TONG_DAI)}">Gọi ${TONG_DAI}</a>`;
    o.hidden = false;
  }
  function anLoi(form) {
    form.querySelector(".bao-loi").hidden = true;
  }
  function datTrangThaiNut(form, dangGui) {
    trangThai.dangGui = dangGui;
    const nut = form.querySelector("[data-nut-gui]");
    nut.disabled = dangGui;
    nut.textContent = dangGui ? "Đang gửi…" : nut.dataset.nutGui;
  }

  /**
   * Gửi dữ liệu tới SHEET_URL (js/config.js).
   * loai: "datlich" | "cuuho". Gọi khiXong(maYeuCau) khi máy chủ trả { ok: true }.
   */
  function guiYeuCau(loai, duLieu, form, khiXong) {
    if (trangThai.dangGui) return;
    const ma =
      lanThuLai && lanThuLai.loai === loai
        ? lanThuLai.ma
        : (loai === "cuuho" ? "CH" : "DL") + Math.random().toString(36).slice(2, 8).toUpperCase();
    lanThuLai = { loai, ma };

    const thanhCong = () => {
      lanThuLai = null;
      datTrangThaiNut(form, false);
      anLoi(form);
      khiXong(ma);
    };
    const thatBai = () => {
      datTrangThaiNut(form, false);
      baoLoi(form, "Chưa gửi được. Bạn thử lại, hoặc gọi để được hỗ trợ ngay.");
    };

    if (typeof CHE_DO_THU !== "undefined" && CHE_DO_THU) return thanhCong();
    if (!SHEET_URL) return baoLoi(form, "Trang chưa được nối với Google Sheet nên chưa nhận được yêu cầu.");

    anLoi(form);
    datTrangThaiNut(form, true);
    const huy = new AbortController();
    const henGio = setTimeout(() => huy.abort(), 25000);
    const oBay = form.querySelector('[name="trang-web"]').value;

    fetch(SHEET_URL, {
      method: "POST",
      // text/plain để trình duyệt không gửi yêu cầu kiểm tra CORS (Apps Script không hỗ trợ)
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ kind: loai, code: ma, hp: oBay, ...duLieu }),
      signal: huy.signal,
    })
      .then((r) => r.json())
      .then((kq) => (kq && kq.ok ? thanhCong() : thatBai()))
      .catch(thatBai)
      .finally(() => clearTimeout(henGio));
  }

  /* =========================================================
     8. KHỞI ĐỘNG
     ========================================================= */
  // Các nút "Đặt lịch": giữ dịch vụ đã chọn, chọn lại ngày giờ
  document.querySelectorAll('[data-hanh-dong="dat-lich"]').forEach((nut) =>
    nut.addEventListener("click", (e) => {
      e.preventDefault();
      moDatLich(trangThai.dichVu);
    })
  );

  // Bấm vào link của chính trang đang mở thì cuộn lên đầu trang
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (a && a.getAttribute("href") === (location.hash || "#")) {
      e.preventDefault();
      cuonLenDau();
    }
  });

  const dauTrang = document.querySelector(".dau-trang");
  // Hiện bóng mờ dưới thanh menu khi đã cuộn
  const capNhatBong = () => dauTrang.classList.toggle("da-cuon", window.scrollY > 0);
  window.addEventListener("scroll", capNhatBong, { passive: true });
  capNhatBong();

  khoiTaoTrangChu();
  khoiTaoDatLich();
  khoiTaoCuuHo();
  window.addEventListener("hashchange", hienManHinh);
  hienManHinh();
})();
