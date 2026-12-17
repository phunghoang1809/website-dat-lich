#!/usr/bin/env python3
"""
TẠO LẠI js/goi.js TỪ FILE EXCEL "THÔNG TIN CÁC GÓI DỊCH VỤ GIA TĂNG"

Cách dùng (cần: pip install openpyxl):
    python3 scripts/tao-goi-dvgt.py "duong-dan/file.xlsx"

Đọc 2 sheet:
  - "Tổng hợp DM": gói lẻ, nhóm A, B, E, F. Lấy tên, mã DMS, đơn vị, giờ công
    và cột J "Giá bán tối thiểu (-VAT)".
  - "DVGT_Nhóm Combo": 3 gói rửa xe (cột G) và 6 combo A-F (cột G = 5 chỗ, H = 7 chỗ).
Không đưa lên web: lãi gộp, tỉ lệ thưởng, tiền thưởng, link Google Drive.
Đừng lưu file Excel vào git (repo công khai).
Sau khi chạy, mở trang #goi-dich-vu kiểm tra lại, đọc các dòng CẢNH BÁO nếu có.
"""
import json, re, sys
from pathlib import Path
import openpyxl

GOC = Path(__file__).resolve().parent.parent
NHOM = {
    "A": ("lam-dep", "Làm đẹp xe", "Vệ sinh nội thất, đánh bóng, phủ gầm, phủ kính."),
    "B": ("bao-duong", "Bảo dưỡng phòng ngừa", "Vệ sinh giàn lạnh, buồng đốt, kim phun, đường nhớt."),
    "E": ("phu-kien", "Phụ kiện", "Phim cách nhiệt, dán PPF, camera hành trình, thảm sàn."),
    "F": ("hanh-trinh", "Bảo vệ hành trình", "Gói GOFA và gói cứu hộ nâng cao."),
}
NHOM_DAU = [
    ("combo", "Combo chăm xe", "6 combo gộp nhiều dịch vụ, rẻ hơn mua lẻ từng món."),
    ("rua-xe", "Gói rửa xe", "5, 10 hoặc 20 lượt rửa, kèm kiểm tra xe miễn phí."),
]


def goi_le(wb):
    ws=wb['Tổng hợp DM']
    nhom=None; sp=[]
    for r in range(4,ws.max_row+1):
        a=ws.cell(r,1).value; d=ws.cell(r,4).value; e=ws.cell(r,5).value
        if isinstance(a,str) and a.startswith('Nhóm '): nhom=NHOM[a[5]]; continue
        if not d or not e: continue
        ten=' '.join(str(e).split()); gia=ws.cell(r,10).value; gio=ws.cell(r,7).value or 0
        het='HẾT HÀNG' in ten.upper()
        ten=re.sub(r'\s*\(TẠM HẾT HÀNG\)','',ten)
        bien=None
        m=re.search(r'[\s_]+0?([57]) chỗ\s*(\(Tasco Film\))?$',ten)
        if m: bien=m.group(1)+' chỗ'; ten=ten[:m.start()]+(' '+m.group(2) if m.group(2) else '')
        m=re.search(r'_Fullsize$',ten)
        if m: bien='Fullsize'; ten=ten[:m.start()]
        m=re.search(r'\s*_cỡ (.+)$',ten)
        if m: bien=m.group(1); ten=ten[:m.start()]
        m=re.search(r'^(Cách âm 4 lồng vè) xe 0?([57]) chỗ (.*)$',ten)
        if m: ten=m.group(1)+' '+m.group(3); bien=m.group(2)+' chỗ'
        ten=re.sub(r'\s*_\s*',' – ',ten).replace('(Avery Dennison) – gói','Avery Dennison – gói')
        ten=re.sub(r'\s+',' ',ten).replace('( ','(').replace(' )',')').strip(' –')
        sp.append(dict(nhom=nhom[0],ten=ten,bien=bien,ma=d,gia=round(gia),gio=round(gio,2),het=het,dvt=ws.cell(r,6).value))
    # gộp biến thể
    goi=[];chiso={}
    for s in sp:
        k=(s['nhom'],s['ten'])
        if k not in chiso:
            chiso[k]=len(goi); goi.append(dict(nhom=s['nhom'],ten=s['ten'],dvt=s['dvt'],het=s['het'],loai=[]))
        goi[chiso[k]]['loai'].append(dict(ten=s['bien'] or '',ma=s['ma'],gia=s['gia'],gio=s['gio']))

    return goi


def goi_combo(wb):
    # giờ công theo mã từ sheet tổng hợp
    gioCong={}
    t=wb['Tổng hợp DM']
    for r in range(5,t.max_row+1):
        if t.cell(r,4).value: gioCong[t.cell(r,4).value]=t.cell(r,7).value or 0
    ws=wb['DVGT_Nhóm Combo']
    v=lambda c: ws[c].value
    rua=[]; out=[]; canhBao=[]
    # Gói rửa xe (nhóm C)
    for r in (4,5,6):
        dong=[re.sub(r'^0(\d)',r'\1',x.strip()) for x in v(f'A{r}').split('\n') if x.strip()]
        rua.append(dict(nhom='rua-xe',ten='Gói rửa xe '+dong[0].replace(' lượt rửa xe',' lượt'),gom=dong,dvt='Gói',het=False,
            loiIch=[x.strip('- ').strip() for x in v('I4').split('\n') if x.strip()],
            loai=[dict(ten='',ma=v(f'B{r}'),gia=round(v(f'G{r}')),gio=0)]))
    r=7
    while r<=ws.max_row:
        if v(f'B{r}')=='MÃ GÓI':
            tieuDe=v(f'A{r}'); chu,ten=tieuDe.split('. ',1)
            ma5,ma7=v(f'G{r}'),v(f'H{r}')
            gia5,gia7=v(f'G{r+1}'),v(f'H{r+1}'); le5s,le7s=v(f'E{r+1}'),v(f'F{r+1}')
            mon=[]; k=r+1
            while k<=ws.max_row and v(f'B{k}')!='MÃ GÓI':
                if v(f'A{k}') and v(f'B{k}'):
                    tenMon=' '.join(str(v(f'A{k}')).split())
                    maMon=v(f'B{k}')
                    if 'giàn lạnh' in tenMon and maMon!='DVGTB_VSDL-1':
                        canhBao.append(f'{tieuDe}: "{tenMon}" ghi mã {maMon}, đúng ra là DVGTB_VSDL-1'); maMon='DVGTB_VSDL-1'
                    mon.append(dict(ten=tenMon,ma=maMon,g5=v(f'C{k}'),g7=v(f'D{k}'),
                        loiIch=[x.strip('- ').strip() for x in str(v(f'I{k}') or '').split('\n') if x.strip()]))
                k+=1
            s5=sum(m['g5'] for m in mon); s7=sum(m['g7'] for m in mon)
            if round(s5)!=round(le5s): canhBao.append(f'{tieuDe} 5 chỗ: cột giá lẻ ghi {le5s:,.0f}, cộng các món ra {s5:,.0f}')
            if round(s7)!=round(le7s): canhBao.append(f'{tieuDe} 7 chỗ: cột giá lẻ ghi {le7s:,.0f}, cộng các món ra {s7:,.0f}')
            gio=round(sum(gioCong.get(m['ma'],0) for m in mon),2)
            ten=ten.strip().capitalize()
            out.append(dict(nhom='combo',ten='Combo '+ten[0].lower()+ten[1:],gom=[m['ten'] for m in mon],dvt='Gói',het=False,
                chiTiet=[dict(ten=m['ten'],loiIch=m['loiIch']) for m in mon],
                loai=[dict(ten='5 chỗ',ma=ma5,gia=round(gia5),giaLe=round(s5),gio=gio),
                      dict(ten='7 chỗ',ma=ma7,gia=round(gia7),giaLe=round(s7),gio=gio)]))
            r=k
        else: r+=1

    for c in canhBao:
        print("CẢNH BÁO:", c, file=sys.stderr)
    return out + rua


DAU_FILE = """/*
 * GÓI DỊCH VỤ GIA TĂNG (DVGT)
 * File này được tạo bằng scripts/tao-goi-dvgt.py từ file Excel các gói DVGT.
 * Muốn đổi giá hàng loạt thì sửa Excel rồi chạy lại script; sửa nhỏ thì sửa thẳng ở đây.
 * Chỉ có tên, mã DMS, đơn vị, giá bán tối thiểu (chưa VAT) và giờ công.
 * Gói có nhiều loại xe (5 chỗ, 7 chỗ...) gộp thành một gói, mỗi loại một giá trong "loai".
 * Combo: "gom" là các món trong combo, "giaLe" là tổng giá mua lẻ từng món,
 * "gia" là giá combo.
 * "het": true = tạm hết hàng, vẫn hiện nhưng không thêm vào giỏ được.
 */
"""

if __name__ == "__main__":
    wb = openpyxl.load_workbook(sys.argv[1], data_only=True)
    nhom = [dict(ma=m, ten=t, moTa=d) for m, t, d in NHOM_DAU + list(NHOM.values())]
    ds = goi_combo(wb) + goi_le(wb)
    dong = [DAU_FILE + "const NHOM_GOI = " + json.dumps(nhom, ensure_ascii=False) + ";", "const GOI_DVGT = ["]
    dong += ["  " + json.dumps(g, ensure_ascii=False) + "," for g in ds]
    dong += ["];", ""]
    (GOC / "js" / "goi.js").write_text("\n".join(dong), encoding="utf-8")
    print(f"Đã tạo js/goi.js: {len(ds)} gói")
