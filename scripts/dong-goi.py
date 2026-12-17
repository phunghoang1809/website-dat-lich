"""
Gộp website thành MỘT file HTML (CSS, JS, ảnh nhúng sẵn).
Dùng để gửi người khác xem, hoặc đưa lên Vercel / hosting tĩnh bất kỳ.

Chạy từ thư mục gốc của repo:
    python3 scripts/dong-goi.py          bản chạy thử: không gửi dữ liệu đi đâu
    python3 scripts/dong-goi.py --that   bản nhận đơn thật: dùng nguyên js/config.js
                                         (cần SHEET_URL và CHE_DO_THU = false)
Kết quả: dist/index.html (thư mục dist/ không được lưu vào git).
"""
import base64
import pathlib
import re
import sys

GOC = pathlib.Path(__file__).resolve().parent.parent
RA = GOC / "dist" / "index.html"


def doc(duong_dan):
    return (GOC / duong_dan).read_text(encoding="utf-8")


def nhung_anh(duong_dan):
    loai = "image/svg+xml" if duong_dan.endswith(".svg") else "image/jpeg"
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
du_lieu = re.sub(r'"(img/[\w.-]+)"', lambda m: '"' + nhung_anh(m.group(1)) + '"', doc("js/data.js"))

html = html.replace('<link rel="stylesheet" href="css/style.css">', "<style>\n" + doc("css/style.css") + "\n</style>")
html = html.replace('<script src="js/config.js"></script>', "<script>" + cau_hinh + "</script>")
html = html.replace('<script src="js/data.js"></script>', "<script>" + du_lieu + "</script>")
html = html.replace('<script src="js/goi.js"></script>', "<script>" + doc("js/goi.js") + "</script>")
html = html.replace('<script src="js/app.js"></script>', "<script>" + doc("js/app.js") + "</script>")
html = re.sub(r'(src|href)="(img/[\w.-]+)"', lambda m: f'{m.group(1)}="{nhung_anh(m.group(2))}"', html)
assert not re.search(r'(src|href)="(img|css|js)/', html), "Còn đường dẫn chưa được nhúng"

RA.parent.mkdir(exist_ok=True)
RA.write_text(html, encoding="utf-8")
che_do = "NHẬN ĐƠN THẬT" if BAN_THAT else "chạy thử"
print(f"Đã tạo {RA.relative_to(GOC)} ({len(html) // 1024} KB), {che_do}")
