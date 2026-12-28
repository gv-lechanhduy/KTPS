"""Đọc sổ phụ: 26 bố cục ngân hàng ở mọi loại file, bảng lệch ngẫu nhiên, file sai số, PDF có mật khẩu; cửa sổ chọn cấu trúc, chọn cột, nhớ mẫu, kéo thả.
Chạy: python3 kiem_so_phu.py (cần openpyxl, reportlab; LibreOffice và qpdf để tạo .xls, PDF khóa, không có thì bỏ qua các ca đó)"""

import base64
import pathlib
import random
import shutil
import sys
import tempfile

from playwright.sync_api import sync_playwright

import mau_so_phu as M

F = pathlib.Path(__file__).resolve().parent.parent / 'KeToanPS.html'
kq = []


def ck(t, ok, ct=''):
    kq.append(bool(ok))
    print(('ĐẠT  ' if ok else 'HỎNG ') + t + ('' if ok else f'\n     phần mềm: {str(ct)[:1200]}'))


b64 = lambda b: base64.b64encode(b).decode()
DOC = """async([ten,b,mk,cfg])=>{const u=Uint8Array.from(atob(b),c=>c.charCodeAt(0));try{const ds=await KT.tep.doc(ten,u,{matKhau:mk}),s=ds[KT.sk.chonTrang(ds)],q=cfg?KT.sk.hieu(s,cfg):KT.sk.tuDoc(s).q;
return {gd:q.gd.map(t=>[t.ng,t.vao,t.ra]),dg:q.gd.map(t=>t.dg),dK:q.dauKy,cK:q.cuoiKy,tin:q.tin,kiem:q.kiem,nh:q.nh,stk:q.stk,vai:q.vai,cach:q.cach,loi:q.loi,tien:q.tien}}catch(e){return {loi:e.message,mk:e.matKhau,gd:[]}}}"""
MOI = "()=>{const S=KT.newState();S.accounts=KT.defaultAccounts();S.company.name='CÔNG TY A';KT.setState(S);KT.ui.sub={}}"
THA = """([sel,fs])=>{const dt=new DataTransfer();fs.forEach(([n,b])=>dt.items.add(new File([Uint8Array.from(atob(b),c=>c.charCodeAt(0))],n)));const t=document.querySelector(sel);let chan=true;
['dragenter','dragover','drop'].forEach(k=>{const e=new DragEvent(k,{bubbles:true,cancelable:true,dataTransfer:dt});t.dispatchEvent(e);if(k==='drop')chan=e.defaultPrevented});return chan}"""
tm = tempfile.mkdtemp()
co = lambda *x: all(shutil.which(k) for k in x)
GN = list(zip(M.GD, M.DU))
p = M.p
if not co('soffice'):
    M.soffice = lambda *a: b''
L = {k: v for k, v in M.tat_ca(tm).items() if v[1]}

with sync_playwright() as pw:
    b = pw.chromium.launch(channel='chrome', args=['--no-sandbox'])
    g = b.new_page(viewport={'width': 1366, 'height': 850})
    loi = []
    g.on('pageerror', lambda e: loi.append(str(e)))
    g.on('console', lambda m: loi.append(m.text) if m.type == 'error' and 'ERR_' not in m.text else None)
    g.goto(F.as_uri())
    g.wait_for_timeout(700)
    ev = g.evaluate
    cho = lambda n=400: g.wait_for_timeout(n)
    doc = lambda f, d, mk='', cfg=None: ev(DOC, [f, b64(d), mk, cfg])

    # 1. mọi bố cục cho cùng một kết quả
    for t, (f, d, k) in L.items():
        r = doc(f, d)
        gd = [tuple(x) for x in r['gd']]
        if k.get('phi'):
            gd = [x for x, n in zip(gd, r['dg']) if not n.startswith('Phí giao dịch')]
        if k.get('dau'):  # dòng đầu không có gì để biết chiều: phải báo cần xem, không được báo chắc
            ck(t, gd[1:] == M.DUNG[1:] and r['tin'] == 'xem', r)
            continue
        dung = gd == M.DUNG and r['tin'] == 'chac' and (k.get('phi') or [r['dK'], r['cK']] == [M.DAU, M.CUOI])
        dung = dung and r['nh'] == k.get('nh', r['nh']) and r['stk'] == k.get('stk', r['stk']) and (not k.get('dg') or r['dg'] == [x[2] for x in M.GD])
        ck(t, dung, r)

    # 2. không đọc bừa
    r = [['Ngày giao dịch', 'Nội dung', 'Ghi nợ', 'Ghi có', 'Số dư']] + [[M.ng(a[0]), a[2], p(a[4]), p(a[3]), p(d)] for a, d in GN]
    x = [list(y) for y in r]
    x[3][2] = '220,000'
    ck('Sửa một số tiền: báo số không khớp', doc('a.xlsx', M.xlsx(x))['tin'] == 'lech')
    ck('Mất một dòng: báo số không khớp', doc('a.xlsx', M.xlsx(r[:3] + r[4:]))['tin'] == 'lech')
    x = [['Ký hiệu', 'Số hóa đơn', 'Ngày lập', 'Tên người bán', 'Tổng tiền chưa thuế', 'Tổng tiền thuế']] + [['C26TAA', i, '05/01/2026', 'Công ty X', 100000, 10000] for i in range(9)]
    ck('Bảng hóa đơn không bị đọc thành sổ phụ', ev("([f,b])=>KT.tep.doc(f,Uint8Array.from(atob(b),c=>c.charCodeAt(0))).then(ds=>KT.sk.laSoPhu(KT.sk.tuDoc(ds[0]).q))", ['h.xlsx', b64(M.xlsx(x))]) is False)
    x = [doc(f, d)['loi'] for f, d in (('a.png', b'\x89PNG\r\n\x1a\n0000'), ('r.xlsx', b''), ('z.xlsx', b'PK\x03\x04abc'), ('q.pdf', b'%PDF-1.4 hong'))]
    ck('Ảnh, file rỗng, file hỏng: báo rõ, không treo', 'ảnh' in x[0] and 'rỗng' in x[1] and all(x), x)
    if co('qpdf'):
        for bit in (40, 128, 256):
            k = M.khoa_pdf(L['PDF kẻ khung, ô nhiều dòng'][1], 'abc123', bit, tm)
            x = [doc('k.pdf', k).get('mk'), doc('k.pdf', k, 'sai').get('mk'), [tuple(y) for y in doc('k.pdf', k, 'abc123')['gd']] == M.DUNG]
            ck(f'PDF khóa {bit} bit: hỏi mật khẩu, báo sai, mở đúng', x == [1, 2, True], x)
    x = doc('n.pdf', M.pdf_khung(20))
    ck('PDF nhiều trang, tiêu đề lặp: đủ 160 giao dịch, khớp số dư', len(x['gd']) == 160 and x['tin'] == 'chac', x['kiem'])

    # 3. bảng ngẫu nhiên: thứ tự cột, kiểu ngày, kiểu số, cột trống, dữ liệu lệch sang cột bên
    sai, bua = [], 0
    for h in range(150):
        R = random.Random(h)
        du, gd, ngay = R.randint(0, 5) * 10**8, [], 1
        for _ in range(R.randint(3, 40)):
            ngay = min(28, ngay + R.randint(0, 2))
            st = R.randint(1, 9999) * R.choice([1000, 1, 100000]) + R.randint(0, 999)
            vao = R.random() < 0.5 or st > du
            du += st if vao else -st
            gd.append((f'2026-02-{ngay:02d}', f'FT{R.randint(10**6, 9 * 10**6)}', R.choice(['TT TIEN HANG', 'PHI SMS', 'HD 123 456.789', 'Rut tien 05/02/2026']), st if vao else 0, 0 if vao else st, du))
        so = R.choice([M.p, M.p2, M.cham, lambda v: v or None, lambda v: str(v) if v else ''])
        kn = R.choice(['%d/%m/%Y', '%d-%m-%Y %H:%M:%S', '%Y-%m-%d', '%d.%m.%Y', '%d/%m/%y', '%d-%b-%Y', '%Y%m%d'])
        ten = R.choice([('Ghi nợ', 'Ghi có'), ('Nợ', 'Có'), ('Phát sinh nợ', 'Phát sinh có'), ('Rút ra', 'Gửi vào'), ('Debit', 'Credit'), ('Số tiền ghi nợ/Debit (VND)', 'Số tiền ghi có/Credit (VND)'), ('No', 'Co')])
        C = [('Ngày giao dịch', lambda v: M.ng(v[0], kn)), (R.choice(['Mã giao dịch', 'Số tham chiếu', 'Số bút toán']), lambda v: v[1]), (R.choice(['Nội dung', 'Diễn giải', 'Mô tả']), lambda v: v[2])]
        C += [('Số tiền', lambda v: f'{v[3] or -v[4]:,}')] if R.random() < 0.2 else [(ten[0], lambda v: so(v[4])), (ten[1], lambda v: so(v[3]))]
        if R.random() < 0.8:
            C.append(('Số dư', lambda v: M.p(v[5]) or '0'))
        if R.random() < 0.5:
            R.shuffle(C)
        td, cot = [], []
        for t, f in C:
            le = R.choice([0, 0, 0, 1, 2])
            td += [t] + [''] * le
            cot += [None] * R.randint(0, le) + [f]
            cot += [None] * (len(td) - len(cot))
        ds = gd[::-1] if R.random() < 0.4 else gd
        x = doc('f.xlsx', M.xlsx([['NGÂN HÀNG X']] * R.randint(0, 9) + [td] + [[f(v) if f else '' for f in cot] for v in ds]))
        if sorted(map(tuple, x['gd'])) != sorted((v[0], v[3], v[4]) for v in gd):
            sai.append((h, td, x['tin'], x['vai']))
            bua += x['tin'] == 'chac'
    ck('150 bảng lệch ngẫu nhiên: đọc đúng hết, không lần nào sai mà báo khớp', not sai and not bua, sai[:3])

    # 4. chọn cấu trúc
    x = [['Ngày giao dịch', 'Nội dung', 'Ghi nợ', 'Ghi có']] + [[M.ng(a[0]), a[2], p(a[3]), p(a[4])] for a in M.GD]
    r = [[tuple(y) for y in doc('a.xlsx', M.xlsx(x), '', c)['gd']] == M.DUNG for c in ({'mau': ''}, {'mau': 'dcty'})]
    ck('Chọn “Nợ là tiền vào”: đổi chiều đúng', r == [False, True], r)
    x = [['Sao kê USD'], ['Loại tiền: USD'], ['Date', 'Description', 'Withdrawal', 'Deposit', 'Balance'], ['05/01/2026', 'IN', '', '1,000.50', '1,500.50'], ['06/01/2026', 'OUT', '500.25', '', '1,000.25']]
    r = doc('u.xlsx', M.xlsx(x), '', {'mau': '', 'tyGia': 26000})
    ck('Sao kê ngoại tệ: nhận loại tiền, quy đổi theo tỷ giá', [r['tien'], r['gd']] == ['USD', [['2026-01-05', 26013000, 0], ['2026-01-06', 0, 13006500]]], r)

    # 5. kéo thả và cửa sổ xem trước
    ev(MOI)
    ev("()=>KT.ui.go('lamso')")
    cho()
    A, B = L['Techcombank, giao dịch nhiều dòng'], L['Vietcombank, không cột số dư']
    chan = ev(THA, ['[data-tha=sp]', [[A[0], b64(A[1])], [B[0], b64(B[1])]]])
    cho(900)
    r = g.inner_text('#bao98')
    ck('Kéo hai file vào ô sổ phụ: mở xem trước, chưa ghi gì, trình duyệt không mở đè', chan and 'Khớp với số dư ngân hàng' in r and 'từ 2 file' in g.inner_text('#mfoot') and ev('()=>KT.ls.dl().bank.length') == 0, r)
    g.click('[data-a=muc98][data-i="1"]')
    g.select_option('[data-c=tk98]', '+')
    g.click('[data-a=ok98]')
    cho()
    r = ev("()=>[KT.ls.dl().bank.length,KT.ls.dl().sp.map(s=>[s.ten,s.tk,s.open,s.close]),KT.acc.name('11211')]")
    ck('Nhận: đủ hai file, mỗi file một tài khoản, mở tài khoản mới', r == [16, [['Techcombank', '112', M.DAU, M.CUOI], ['Vietcombank', '11211', M.DAU, M.CUOI]], 'Tiền gửi Vietcombank'], r)
    ev(THA, ['[data-tha=sp]', [[B[0], b64(B[1])]]])
    cho(900)
    ck('Gặp lại số tài khoản cũ: tự chọn đúng tài khoản', g.input_value('[data-c=tk98]') == '11211')
    g.click('[data-a=ok98]')
    cho()
    ck('Đưa lại file cũ: dòng trùng tự bỏ', ev('()=>KT.ls.dl().bank.length') == 16)

    # 6. file không có tên cột: hỏi, không đoán lặng lẽ; chỉ cột một lần rồi nhớ
    la = M.xlsx([['Bảng kê'], ['Cột 1', 'Cột 2', 'Cột 3', 'Cột 4']] + [[M.ng(a[0]), a[2], p(a[3]) or '0', p(a[4]) or '0'] for a in M.GD])
    ev(MOI)
    ev("()=>KT.ui.go('dash')")
    ev(THA, ['body', [['la.xlsx', b64(la)]]])
    cho(900)
    r = [g.locator('#sp98').count(), g.locator('[data-a=ok98]').is_disabled(), 'không có tên cột' in g.inner_text('#bao98')]
    ck('Thả file lạ ở màn bất kỳ: mở cửa sổ chỉ cột, chưa cho nhận', r == [1, True, True], r)
    g.click('[data-a=dau98][data-r="1"]')
    for i, v in enumerate(('ng', 'dg', 'in', 'out')):
        g.select_option(f'[data-c=cot98][data-i="{i}"]', v)
    ck('Chỉ từng cột: đọc đúng, đề nghị nhớ cấu trúc', 'Nhận 8 giao dịch' in g.inner_text('#mfoot') and g.is_checked('#nho98'), g.inner_text('#mfoot'))
    g.click('[data-a=ok98]')
    cho()
    r = ev("()=>[KT.ui.at,KT.ui.imp.step,KT.ui.imp.list.map(e=>[e.ng,e.dir==='in'?e.st:0,e.dir==='in'?0:e.st]),KT.S.impTpl.length]")
    ck('Sang bước soát dòng ở màn Nhập từ sổ phụ, đúng chiều tiền', r == ['nhap', 2, [list(x) for x in M.DUNG], 1], r)
    ck('Lần sau gặp cùng bố cục: tự dùng mẫu đã nhớ', [tuple(x) for x in doc('la.xlsx', la)['gd']] == M.DUNG and doc('la.xlsx', la)['cach'] == 'luu')
    g.click('[data-a=lai98]')
    cho()
    ck('Bấm “Xem lại, đổi cấu trúc”: mở lại đúng cách đang đọc', 'Nhận 8 giao dịch' in g.inner_text('#mfoot') and g.locator('#sp98 select[data-c=mau98]').count() == 1)
    ev('()=>KT.ui.closeModal()')

    # 7. số lệch thì phải xác nhận; đổi chiều một dòng
    x = [['Ngày giao dịch', 'Nội dung', 'Ghi nợ', 'Ghi có', 'Số dư']] + [[M.ng(a[0]), a[2], p(a[4]), p(a[3]), p(d)] for a, d in GN]
    x[3][2], x[3][3] = '', x[3][2]
    ev(THA, ['#page', [['lech.xlsx', b64(M.xlsx(x))]]])
    cho(900)
    r = [g.locator('[data-a=ok98]').is_disabled(), 'Số không khớp' in g.inner_text('#bao98')]
    g.click('[data-a=tab98][data-t=doc]')
    g.click('[data-a=dao98][data-r="3"]')
    r += [g.locator('[data-a=ok98]').is_disabled(), 'Khớp với số dư' in g.inner_text('#bao98')]
    ck('Số lệch: khóa nút Nhận; đổi chiều đúng dòng sai thì khớp và mở lại', r == [True, True, False, True], r)
    ev('()=>KT.ui.closeModal()')

    # 8. dán, đối chiếu, ghi sổ
    ev(MOI)
    ev("()=>KT.ui.act.paste()")
    g.fill('#impx', '\n'.join('\t'.join(map(str, y)) for y in [['Vietcombank'], ['Ngày giao dịch', 'Số tham chiếu', 'Số tiền ghi nợ', 'Số tiền ghi có', 'Số dư', 'Mô tả']] + [[M.ng(a[0]), a[1], p(a[4]), p(a[3]), p(d), a[2]] for a, d in GN]))
    cho(500)
    g.click('#impnext')
    r = g.inner_text('#impbody')
    ck('Dán sổ phụ: báo đọc theo mẫu nào, khớp số dư', 'Đọc theo cấu trúc' in r and 'khớp số dư' in r and 'Vietcombank' in r, r[:400])
    g.click('#impgo')
    cho()
    ck('Ghi sổ: dư 112 bằng số phát sinh trên sổ phụ', ev("()=>KT.compute().bal('112','2026-12-31')") == M.CUOI - M.DAU)
    ev("()=>KT.ui.go('xcheck')")
    ev("()=>KT.ui.act.xctab({dataset:{t:'bank'}})")
    cho()
    d = L['PDF không khung']
    ev(THA, ['[data-tha=xc]', [[d[0], b64(d[1])]]])
    cho(900)
    g.click('[data-a=ok98]')
    cho()
    r = ev("()=>document.querySelector('#page').innerText")
    ck('Đối chiếu sổ phụ PDF với sổ: 8 dòng đều khớp', '8 dòng sổ phụ: 8 khớp' in r, r[:600])
    ck('Không có lỗi JavaScript', not loi, loi[:3])
    b.close()
print(f'{sum(kq)}/{len(kq)} đạt')
sys.exit(0 if all(kq) else 1)
