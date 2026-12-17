// POST /api/dang-xuat  →  xóa cookie phiên đăng nhập
const c = require("./_chung");

module.exports = async (req, res) => {
  if (req.method !== "POST" || !c.cungNguon(req)) return c.traJson(res, 405, { loi: "Chỉ nhận POST" });
  c.traJson(res, 200, { ok: true }, c.xoaCookie(req));
};
