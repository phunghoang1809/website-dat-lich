// /api/gh/...  →  chuyển tiếp yêu cầu của trang quản trị tới GitHub, gắn GITHUB_TOKEN ở phía máy chủ.
// Trình duyệt không bao giờ thấy token; chỉ người đã đăng nhập (cookie hợp lệ) mới dùng được.
// Chỉ cho đi tới repo của web (và GraphQL). Token fine-grained chỉ có quyền trên repo này.
const c = require("./_chung");

// Thông tin chuyển tiếp từ GitHub về trình duyệt
const GIU_HEADER = ["content-type", "link", "etag", "last-modified", "x-ratelimit-remaining", "x-ratelimit-reset"];

module.exports = async (req, res) => {
  const ten = c.nguoiDangNhap(req);
  if (!ten) return c.traJson(res, 401, { message: "Bad credentials", loi: "Phiên đăng nhập đã hết, hãy đăng nhập lại" });
  if (!c.cungNguon(req)) return c.traJson(res, 403, { message: "Forbidden" });

  // vercel.json đổi /api/gh/<đường dẫn>?... thành /api/gh?duong=<đường dẫn>&...
  const url = new URL(req.url, "http://x");
  let duong = url.searchParams.get("duong");
  url.searchParams.delete("duong");
  if (duong === null) duong = url.pathname.replace(/^\/api\/gh\/?/, "");
  duong = duong.replace(/^\/+/, "");
  const truyVan = url.searchParams.toString();

  // Thông tin "người dùng": tên tài khoản quản trị (GitHub chỉ thấy chủ token)
  if (duong === "api/v3/user" || duong === "user") {
    return c.traJson(res, 200, {
      login: ten,
      id: 1,
      name: ten,
      email: null,
      avatar_url: "",
      html_url: "",
      type: "User",
    });
  }

  let dich;
  if (duong === "api/graphql" || duong === "graphql") {
    if (req.method !== "POST") return c.traJson(res, 405, { message: "Method Not Allowed" });
    dich = "https://api.github.com/graphql";
  } else {
    const rest = duong.replace(/^api\/v3\//, "");
    const hopLe = rest === "repos/" + c.REPO || rest.startsWith("repos/" + c.REPO + "/") || rest === "rate_limit";
    if (!hopLe || rest.includes("..")) return c.traJson(res, 403, { message: "Không được phép" });
    dich = "https://api.github.com/" + rest + (truyVan ? "?" + truyVan : "");
  }

  const header = {
    Authorization: "Bearer " + process.env.GITHUB_TOKEN,
    Accept: req.headers.accept || "application/vnd.github+json",
    "User-Agent": "carpla-quan-tri",
  };
  if (req.headers["content-type"]) header["Content-Type"] = req.headers["content-type"];
  if (req.headers["x-github-api-version"]) header["X-GitHub-Api-Version"] = req.headers["x-github-api-version"];
  if (req.headers["if-none-match"]) header["If-None-Match"] = req.headers["if-none-match"];

  const coThan = !["GET", "HEAD"].includes(req.method);
  let tl;
  try {
    tl = await fetch(dich, { method: req.method, headers: header, body: coThan ? await c.docThan(req) : undefined });
  } catch {
    return c.traJson(res, 502, { message: "Không kết nối được GitHub" });
  }

  res.statusCode = tl.status;
  const goc = (c.laHttps(req) ? "https://" : "http://") + req.headers.host + "/api/gh/api/v3/";
  for (const h of GIU_HEADER) {
    const v = tl.headers.get(h);
    if (v) res.setHeader(h, h === "link" ? v.split("https://api.github.com/").join(goc) : v);
  }
  res.setHeader("Cache-Control", "no-store");
  res.end(Buffer.from(await tl.arrayBuffer()));
};
