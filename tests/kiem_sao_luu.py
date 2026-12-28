"""Thử phiên bản, tải về máy, nhập lại, mở file kèm dữ liệu trên máy khác. Chạy: python3 kiem_sao_luu.py"""

import json
import os
import sys
import tempfile
from playwright.sync_api import sync_playwright

G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
F = os.path.join(G, 'KeToanPS.html')
BAN = json.load(open(os.path.join(G, 'package.json'), encoding='utf-8'))['version']
TM = tempfile.mkdtemp()
kq = []


def ck(t, ok, ct=''):
    kq.append(bool(ok))
    print(('ĐẠT  ' if ok else 'HỎNG ') + t + ('' if ok else f'\n     phần mềm: {str(ct)[:900]}'))


TONG = "()=>[KT.S.company.name,KT.S.journal.length,['112','131','331','154','421'].map(a=>Math.round(KT.compute().bal(a,'2026-12-31'))).join()]"
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--no-sandbox'])
    loi = []

    def may(f=F, rong=1366):
        g = b.new_context(accept_downloads=True, viewport={'width': rong, 'height': 800}).new_page()
        g.on('pageerror', lambda e: loi.append(str(e)))
        g.goto(f'file://{f}')
        g.wait_for_timeout(1700)
        return g

    def tai(g, chon, ten):
        with g.expect_download() as d:
            g.click(chon)
        f = os.path.join(TM, ten)
        d.value.save_as(f)
        g.wait_for_timeout(300)
        return f

    def nhap(g, f):
        with g.expect_file_chooser() as c:
            g.click('.side-foot [data-a=restore]')
        c.value.set_files(f)
        g.wait_for_timeout(500)

    g = may()
    ck(
        'Phiên bản hiện ở góc trái, đúng số khai trong package.json',
        f'Phiên bản {BAN}' in g.inner_text('.side-foot'),
        g.inner_text('.side-foot'),
    )
    g.click('.side-foot [data-a=vepm]')
    t = g.inner_text('#page')
    ck(
        '  bấm vào thì ra tác giả, giấy phép, giới hạn',
        all(x in t for x in (f'Kế toán PS {BAN}', 'ciro4c@gmail.com', 'PolyForm Noncommercial', 'Giới hạn cần biết')),
        t[:400],
    )
    g.evaluate(
        "()=>{KT.setState(KT.buildDemo());KT.S.company.name='CÔNG TY SAO LƯU';delete KT.S.meta.lastBackup;KT.touch(true);KT.autoResync();KT.ui.go('ps')}"
    )
    g.wait_for_timeout(1500)
    goc = g.evaluate(TONG)
    ck('Chưa sao lưu thì có nhắc', 'Chưa sao lưu file' in g.inner_text('.side-foot'))
    f1 = tai(g, '.side-foot [data-a=dlbundle]', 'kem.html')
    ck(
        'Tải về máy: một file HTML gồm cả phần mềm và dữ liệu, hết nhắc',
        'CÔNG TY SAO LƯU' in open(f1, encoding='utf-8').read() and 'Chưa sao lưu file' not in g.inner_text('.side-foot'),
    )
    m = may(f1)
    ck('  mở file đó trên máy khác: dữ liệu có ngay, số dư như cũ', m.evaluate(TONG) == goc, (m.evaluate(TONG), goc))
    f2 = tai(m, '.side-foot [data-a=dlbundle]', 'kem2.html')
    ck(
        '  tải tiếp từ file đó: chỉ mang một bộ dữ liệu',
        open(f2, encoding='utf-8').read().count('id="ktps-seed">{') == 1 and may(f2).evaluate(TONG) == goc,
    )
    m.evaluate("()=>KT.ui.go('ht',{ht:{t:'dulieu'}})")
    ck(
        '  từ file có dữ liệu, tải phần mềm không kèm dữ liệu: không lẫn số liệu',
        'CÔNG TY SAO LƯU' not in open(tai(m, '#page [data-a=dlapp]', 'sach.html'), encoding='utf-8').read(),
    )
    m = may()
    nhap(m, f1)
    ck(
        'Nhập lại từ file HTML: hỏi trước, nêu tên công ty và số dòng',
        'CÔNG TY SAO LƯU' in m.inner_text('body') and str(goc[1]) in m.inner_text('body'),
    )
    m.get_by_role('button', name='Khôi phục', exact=True).click()
    m.wait_for_timeout(500)
    ck('  nhập xong số liệu như cũ', m.evaluate(TONG) == goc, m.evaluate(TONG))
    g.evaluate("()=>KT.ui.go('ht',{ht:{t:'dulieu'}})")
    f3 = tai(g, '#page [data-a=backup]', 'dl.json')
    d = json.loads(open(f3, encoding='utf-8-sig').read())
    ck('Xuất dữ liệu .json: có ghi phiên bản phần mềm', d['meta']['phienBan'] == BAN and len(d['journal']) == goc[1])
    m = may()
    nhap(m, f3)
    m.get_by_role('button', name='Khôi phục', exact=True).click()
    m.wait_for_timeout(500)
    ck('  nhập lại đủ', m.evaluate(TONG) == goc)
    f4 = tai(g, '#page [data-a=dlapp]', 'trong.html')
    ck('Tải phần mềm không kèm dữ liệu: không lẫn số liệu công ty', 'CÔNG TY SAO LƯU' not in open(f4, encoding='utf-8').read())
    nhap(m, f4)
    ck(
        '  nhập nhầm file đó: nói rõ là không có dữ liệu, sổ giữ nguyên',
        'không có dữ liệu' in m.inner_text('.toast') and m.evaluate(TONG) == goc,
        m.inner_text('.toast'),
    )
    q = p.chromium.launch_persistent_context(os.path.join(TM, 'ho-so'), channel='chrome', args=['--no-sandbox'])
    g = q.new_page()
    g.goto(f'file://{f4}')
    g.wait_for_timeout(1200)
    g.evaluate("()=>{KT.setState(KT.buildDemo());KT.touch(true);KT.S.company.name='CÙNG MÁY';return KT.saveNow()}")
    g.wait_for_timeout(1200)
    g.close()
    g = q.new_page()
    g.goto(f'file://{F}')
    g.wait_for_timeout(1500)
    ck(
        'Thay file phần mềm trên cùng máy, cùng trình duyệt: dữ liệu còn nguyên',
        g.evaluate('()=>KT.S.company.name') == 'CÙNG MÁY',
        g.evaluate('()=>KT.S.company.name'),
    )
    q.close()
    m = may(rong=390)
    m.evaluate("()=>KT.ui.go('ht',{ht:{t:'gioihan'}})")
    ck('Điện thoại: màn Về phần mềm không tràn ngang', m.evaluate('()=>document.documentElement.scrollWidth<=innerWidth'))
    ck('Không có lỗi JavaScript', not loi, loi[:4])
    b.close()
print(f'\n{sum(kq)}/{len(kq)} đạt')
sys.exit(0 if all(kq) else 1)
