// SERVICE WORKER: giúp web cài được thành app và vẫn mở được khi mất mạng.
// Luôn lấy bản mới nhất từ mạng trước (nội dung sửa ở /admin hiện ngay),
// chỉ dùng bản đã lưu trên máy khi không có mạng.
// Thêm file mới cần có khi mất mạng: thêm vào LUU_SAN và tăng số phiên bản BO_NHO.
const BO_NHO = "carpla-v1";
const LUU_SAN = [
  "/",
  "/css/style.css",
  "/js/config.js",
  "/js/app.js",
  "/js/tai-noi-dung.js",
  "/js/cai-app.js",
  "/noi-dung/cai-dat.json",
  "/noi-dung/trang.json",
  "/noi-dung/dich-vu.json",
  "/noi-dung/xuong.json",
  "/noi-dung/goi.json",
  "/img/logo.svg",
  "/img/logo-footer.svg",
  "/img/favicon.svg",
  "/img/hero-c.svg",
  "/img/cuu-ho.svg",
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches
      .open(BO_NHO)
      .then((c) => Promise.all(LUU_SAN.map((u) => c.add(new Request(u, { cache: "reload" })).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((ds) => Promise.all(ds.filter((k) => k !== BO_NHO).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const yc = e.request;
  const url = new URL(yc.url);
  // Chỉ xử lý yêu cầu đọc trong chính web; bỏ qua gửi đơn, trang quản trị, máy chủ api
  if (yc.method !== "GET" || url.origin !== location.origin) return;
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/admin")) return;

  e.respondWith(
    fetch(yc)
      .then((tl) => {
        if (tl.ok && tl.type === "basic") {
          const banSao = tl.clone();
          // Mọi trang (/dat-lich, /cuu-ho...) đều là index.html: lưu chung dưới "/"
          const khoa = yc.mode === "navigate" ? "/" : yc;
          caches.open(BO_NHO).then((c) => c.put(khoa, banSao));
        }
        return tl;
      })
      .catch(() =>
        caches
          .match(yc.mode === "navigate" ? "/" : yc, { ignoreSearch: true })
          .then((cu) => cu || Response.error())
      )
  );
});
