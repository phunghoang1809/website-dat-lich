// POST /api/dang-nhap  { ten, matKhau }  →  đặt cookie phiên đăng nhập trang quản trị
const c = require("./_chung");

module.exports = async (req, res) => {
  if (req.method !== "POST") return c.traJson(res, 405, { loi: "Chỉ nhận POST" });
  if (!c.cungNguon(req)) return c.traJson(res, 403, { loi: "Yêu cầu không hợp lệ" });
  if (!c.daCaiDat()) {
    return c.traJson(res, 500, {
      loi: "Máy chủ chưa cài GITHUB_TOKEN và ADMIN_TAI_KHOAN (Vercel → Settings → Environment Variables).",
    });
  }
  let duLieu = {};
  try {
    duLieu = JSON.parse((await c.docThan(req)).toString() || "{}");
  } catch {
    return c.traJson(res, 400, { loi: "Dữ liệu gửi lên không đúng" });
  }
  const ten = c.kiemTraMatKhau(duLieu.ten, duLieu.matKhau);
  if (!ten) {
    await c.cho(1500); // làm chậm việc dò mật khẩu
    return c.traJson(res, 401, { loi: "Sai tên đăng nhập hoặc mật khẩu" });
  }
  // Kiểm tra luôn mã GitHub trên máy chủ, để báo lỗi rõ ràng thay vì mở trình soạn rồi hỏng
  try {
    const kt = await fetch("https://api.github.com/repos/" + c.REPO, {
      headers: { Authorization: "Bearer " + process.env.GITHUB_TOKEN, Accept: "application/vnd.github+json", "User-Agent": "carpla-quan-tri" },
    });
    const repo = kt.ok ? await kt.json() : null;
    if (!repo || !(repo.permissions && repo.permissions.push)) {
      return c.traJson(res, 500, {
        loi: "Mã GITHUB_TOKEN trên Vercel sai, hết hạn hoặc thiếu quyền ghi (Contents: Read and write). Báo người quản lý web.",
      });
    }
  } catch {
    return c.traJson(res, 502, { loi: "Máy chủ không kết nối được GitHub. Thử lại sau." });
  }
  c.traJson(res, 200, { ten }, c.taoCookie(ten, req));
};
