// GET /api/phien  →  { ten } nếu đang đăng nhập, 401 nếu chưa
const c = require("./_chung");

module.exports = async (req, res) => {
  const ten = c.nguoiDangNhap(req);
  if (!ten) return c.traJson(res, 401, { loi: "Chưa đăng nhập", daCaiDat: c.daCaiDat() });
  c.traJson(res, 200, { ten });
};
