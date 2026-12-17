/*
 * CÀI WEB THÀNH APP TRÊN ĐIỆN THOẠI
 * - Đăng ký sw.js (cho phép cài app, mở được khi mất mạng).
 * - Android/máy tính (Chrome, Edge): hiện nút "Cài app Carpla Đặt lịch" ở chân trang.
 * - iPhone/iPad (Safari): hiện hướng dẫn "Chia sẻ → Thêm vào MH chính".
 * - Đang mở trong app rồi thì không hiện gì.
 */
(function () {
  "use strict";
  if (!/^https?:$/.test(location.protocol)) return; // mở file trên máy: bỏ qua

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    });
  }

  const dangLaApp = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const khung = document.getElementById("cai-app");
  if (dangLaApp || !khung) return;

  const nut = document.getElementById("nut-cai-app");
  const huongDanIos = document.getElementById("cai-app-ios");
  let loiMoi = null;

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    loiMoi = e;
    khung.hidden = false;
    nut.hidden = false;
  });

  nut.addEventListener("click", () => {
    if (!loiMoi) return;
    loiMoi.prompt();
    loiMoi.userChoice.finally(() => {
      loiMoi = null;
      khung.hidden = true;
    });
  });

  window.addEventListener("appinstalled", () => (khung.hidden = true));

  // iPhone/iPad không có nút cài: hướng dẫn thêm vào màn hình chính
  const laIos = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (laIos) {
    khung.hidden = false;
    huongDanIos.hidden = false;
  }
})();
