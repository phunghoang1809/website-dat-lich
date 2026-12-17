// PHẦN DÙNG CHUNG CHO ĐĂNG NHẬP TRANG QUẢN TRỊ (chạy trên máy chủ Vercel, khách không xem được)
//
// Cần khai báo trên Vercel (Settings → Environment Variables), KHÔNG ghi vào repo:
//   GITHUB_TOKEN     Mã truy cập GitHub (fine-grained, chỉ repo này, quyền Contents: Read and write)
//   ADMIN_TAI_KHOAN  Tài khoản quản trị, dạng ten:matkhau. Nhiều tài khoản thì mỗi tài khoản một dòng
//                    hoặc cách nhau bằng dấu ;   Ví dụ: hoang:MatKhauDai123;lan:MatKhauKhac456
// Đổi mật khẩu hoặc token thì mọi người đang đăng nhập đều bị đăng xuất.

const crypto = require("crypto");

const REPO = "phunghoang1809/website-dat-lich";
const TEN_COOKIE = "carpla_quan_tri";
const THOI_HAN_GIAY = 12 * 60 * 60; // phiên đăng nhập kéo dài 12 giờ

const bam = (s) => crypto.createHash("sha256").update(String(s)).digest();

/** Danh sách tài khoản từ biến ADMIN_TAI_KHOAN: [{ ten, matKhau }] */
function danhSachTaiKhoan() {
  return String(process.env.ADMIN_TAI_KHOAN || "")
    .split(/[\n;]/)
    .map((dong) => dong.trim())
    .filter(Boolean)
    .map((dong) => {
      const i = dong.indexOf(":");
      return i > 0 ? { ten: dong.slice(0, i).trim(), matKhau: dong.slice(i + 1) } : null;
    })
    .filter((tk) => tk && tk.ten && tk.matKhau);
}

const daCaiDat = () => Boolean(process.env.GITHUB_TOKEN) && danhSachTaiKhoan().length > 0;

/** So khớp tên + mật khẩu (so sánh thời gian cố định, không để lộ qua tốc độ trả lời). */
function kiemTraMatKhau(ten, matKhau) {
  let dung = null;
  for (const tk of danhSachTaiKhoan()) {
    const khopTen = crypto.timingSafeEqual(bam(tk.ten.toLowerCase()), bam(String(ten || "").trim().toLowerCase()));
    const khopMk = crypto.timingSafeEqual(bam(tk.matKhau), bam(String(matKhau || "")));
    if (khopTen && khopMk) dung = tk.ten;
  }
  return dung;
}

// Khóa ký phiên: suy ra từ token và danh sách tài khoản, nên đổi một trong hai là phiên cũ hết hiệu lực
const khoaKy = () =>
  bam("carpla-quan-tri\n" + process.env.GITHUB_TOKEN + "\n" + process.env.ADMIN_TAI_KHOAN + "\n" + (process.env.ADMIN_BI_MAT || ""));

const kyTen = (noiDung) => crypto.createHmac("sha256", khoaKy()).update(noiDung).digest("base64url");

function taoCookie(ten, req) {
  const noiDung = Buffer.from(JSON.stringify({ ten, het: Math.floor(Date.now() / 1000) + THOI_HAN_GIAY })).toString("base64url");
  return `${TEN_COOKIE}=${noiDung}.${kyTen(noiDung)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${THOI_HAN_GIAY}${laHttps(req) ? "; Secure" : ""}`;
}

const xoaCookie = (req) => `${TEN_COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${laHttps(req) ? "; Secure" : ""}`;

const laHttps = (req) => (req.headers["x-forwarded-proto"] || "").split(",")[0].trim() === "https";

/** Tên người đang đăng nhập (đọc từ cookie), hoặc null. */
function nguoiDangNhap(req) {
  if (!daCaiDat()) return null;
  const cookie = String(req.headers.cookie || "")
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(TEN_COOKIE + "="));
  if (!cookie) return null;
  const [noiDung, chuKy] = cookie.slice(TEN_COOKIE.length + 1).split(".");
  if (!noiDung || !chuKy) return null;
  const dung = kyTen(noiDung);
  if (chuKy.length !== dung.length || !crypto.timingSafeEqual(Buffer.from(chuKy), Buffer.from(dung))) return null;
  try {
    const { ten, het } = JSON.parse(Buffer.from(noiDung, "base64url").toString());
    if (!(het > Date.now() / 1000)) return null;
    // Tài khoản đã bị xóa khỏi danh sách thì không cho dùng tiếp
    return danhSachTaiKhoan().some((tk) => tk.ten === ten) ? ten : null;
  } catch {
    return null;
  }
}

/** Yêu cầu ghi (POST, PUT...) phải đến từ chính trang web này. */
function cungNguon(req) {
  if (req.method === "GET" || req.method === "HEAD") return true;
  const nguon = req.headers.origin;
  if (!nguon) return false;
  try {
    return new URL(nguon).host === req.headers.host;
  } catch {
    return false;
  }
}

/** Đọc thân yêu cầu thành Buffer (Vercel có thể đã đọc sẵn vào req.body). */
async function docThan(req) {
  let co = undefined;
  try {
    co = req.body;
  } catch {
    co = undefined;
  }
  if (co !== undefined && co !== null) {
    if (Buffer.isBuffer(co)) return co;
    return Buffer.from(typeof co === "string" ? co : JSON.stringify(co));
  }
  const phan = [];
  for await (const p of req) phan.push(p);
  return Buffer.concat(phan);
}

function traJson(res, ma, duLieu, cookie) {
  res.statusCode = ma;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  if (cookie) res.setHeader("Set-Cookie", cookie);
  res.end(JSON.stringify(duLieu));
}

const cho = (ms) => new Promise((r) => setTimeout(r, ms));

module.exports = {
  REPO,
  daCaiDat,
  kiemTraMatKhau,
  taoCookie,
  xoaCookie,
  nguoiDangNhap,
  cungNguon,
  docThan,
  traJson,
  cho,
  laHttps,
};
