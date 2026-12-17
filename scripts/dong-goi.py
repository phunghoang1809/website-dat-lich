"""
Gộp website thành MỘT file HTML (CSS, JS, ảnh nhúng sẵn).
Dùng để gửi người khác xem, hoặc đưa lên Vercel / hosting tĩnh bất kỳ.

Chạy từ thư mục gốc của repo:
    python3 scripts/dong-goi.py          bản chạy thử: không gửi dữ liệu đi đâu
    python3 scripts/dong-goi.py --that   bản nhận đơn thật: dùng nguyên js/config.js
                                         (cần SHEET_URL và CHE_DO_THU = false)
Kết quả: dist/index.html (thư mục dist/ không được lưu vào git).
"""
import base64, subprocess
import json
import pathlib
import re
import sys

GOC = pathlib.Path(__file__).resolve().parent.parent
RA = GOC / "dist" / "index.html"


def doc(duong_dan):
    return (GOC / duong_dan).read_text(encoding="utf-8")


def nhung_anh(duong_dan):
    loai = {".svg": "image/svg+xml", ".png": "image/png"}.get(pathlib.Path(duong_dan).suffix, "image/jpeg")
    return f"data:{loai};base64," + base64.b64encode((GOC / duong_dan).read_bytes()).decode()


html = doc("index.html")
BAN_THAT = "--that" in sys.argv[1:]
if BAN_THAT:
    cau_hinh = doc("js/config.js")
    assert re.search(r'const SHEET_URL = "https://script\.google\.com/[^"]+/exec";', cau_hinh), \
        "Bản thật cần SHEET_URL (link /exec) trong js/config.js"
    assert "const CHE_DO_THU = false;" in cau_hinh, "Bản thật cần CHE_DO_THU = false trong js/config.js"
else:
    cau_hinh = 'const SHEET_URL = "";\nconst CHE_DO_THU = true; // bản đóng gói: không gửi dữ liệu đi đâu\n'
# Nhúng nội dung (gộp các file noi-dung/ bằng scripts/gop-noi-dung.js) (ảnh dịch vụ "img/..." hoặc "/img/..." đổi thành dữ liệu nhúng)
subprocess.run(["node", str(GOC / "scripts" / "gop-noi-dung.js")], check=True)
noi_dung = json.loads(doc("noi-dung/tat-ca.json"))
for dv in noi_dung["dich-vu"]["dichVu"]:
    if re.fullmatch(r"/?img/[\w.-]+", dv.get("icon") or ""):
        dv["icon"] = nhung_anh(dv["icon"].lstrip("/"))
nhung = "window.NOI_DUNG_NHUNG = " + json.dumps(noi_dung, ensure_ascii=False).replace("</", "<\\/") + ";"

html = html.replace('<link rel="stylesheet" href="css/style.css">', "<style>\n" + doc("css/style.css") + "\n</style>")
html = html.replace('<script src="js/config.js"></script>', "<script>" + cau_hinh + "</script>")
html = html.replace('<script src="js/app.js"></script>', "<script>" + nhung + "\n" + doc("js/app.js") + "</script>")
html = html.replace('<script src="js/tai-noi-dung.js"></script>', "<script>" + doc("js/tai-noi-dung.js") + "</script>")
html = html.replace('<script src="js/cai-app.js"></script>', "<script>" + doc("js/cai-app.js") + "</script>")
# Bản một file không kèm manifest.webmanifest / sw.js: bỏ link manifest
html = html.replace('  <link rel="manifest" href="/manifest.webmanifest">\n', "")
html = re.sub(r'(src|href)="(img/[\w.-]+)"', lambda m: f'{m.group(1)}="{nhung_anh(m.group(2))}"', html)
assert not re.search(r'(src|href)="/?(img|css|js)/', html), "Còn đường dẫn chưa được nhúng"
assert "window.NOI_DUNG_NHUNG = " in html and 'src="js/' not in html, "Chưa nhúng đủ nội dung và mã"

RA.parent.mkdir(exist_ok=True)
RA.write_text(html, encoding="utf-8")
# Kèm vercel.json để địa chỉ /dich-vu, /dat-lich... mở được khi tải lại trang
(RA.parent / "vercel.json").write_text(doc("vercel.json"), encoding="utf-8")
che_do = "NHẬN ĐƠN THẬT" if BAN_THAT else "chạy thử"
print(f"Đã tạo {RA.relative_to(GOC)} ({len(html) // 1024} KB), {che_do}")
