"""Thử Sổ PS: lọc theo từng cột, chuyển vị trí dòng bằng kéo thả và bàn phím, sắp xếp, kỳ khóa sổ. Chạy: python3 kiem_loc_doi_dong.py"""

import os, sys
from playwright.sync_api import sync_playwright
from mau_cong_ty_nho import BANG

F = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'KeToanPS.html')
kq = []


def ck(t, ok, ct=''):
    kq.append(bool(ok))
    print(('ĐẠT  ' if ok else 'HỎNG ') + t + ('' if ok else f'\n     phần mềm: {str(ct)[:700]}'))


NAP = "t=>{const S=KT.newState();S.accounts=KT.defaultAccounts();Object.assign(S.company,{name:'CÔNG TY A',mst:'0312345678'});KT.setState(S);const L=KT.ui.parsePaste(t);KT.dk.ghi(L.filter(x=>x._open),L.filter(x=>!x._open));L.filter(x=>!x._open).forEach(o=>{o.id=KT.newId();KT.S.journal.push(o)});KT.autoRunAll();KT.touch(true)}"
NHO = """()=>{const S=KT.newState();S.accounts=KT.defaultAccounts();S.company.name='CÔNG TY B';const J=(ct,ng,dg,no,co,st)=>({id:ct+st,ct,ng,dg,no,co,st});
 S.journal=[J('A1','2026-01-05','Thu vốn','1111','4111',50000000),J('B1','2026-01-10','Mua hàng','6427','1111',1000000),J('B1','2026-01-10','Thuế mua hàng','1331','1111',100000),J('B1','2026-01-10','Phí giao','6427','1111',50000),J('C1','2026-01-12','Tiền điện','6427','1111',700000),J('','2026-01-15','Dòng chưa có số 1','6427','1111',11000),J('','2026-01-15','Dòng chưa có số 2','6427','1111',22000),J('D1','2026-02-02','Tiền nước','6427','1111',300000)];KT.setState(S);KT.touch(true);KT.ui.locPs();KT.ui.go('ps')}"""
TT = "()=>KT.S.journal.map(l=>(l.ct||'-')+l.st).join(' ')"
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--no-sandbox'])
    g = b.new_page(viewport={'width': 1366, 'height': 768})
    loi = []
    g.on('pageerror', lambda e: loi.append(str(e)))
    g.on('console', lambda m: loi.append(m.text) if m.type == 'error' and 'ERR_' not in m.text else None)
    g.goto(f'file://{F}')
    g.wait_for_timeout(600)
    ev = g.evaluate
    cho = lambda n=150: g.wait_for_timeout(n)
    tot = lambda: g.inner_text('#pstot')
    so = lambda: ev("()=>KT.ui.psFiltered().length")
    mo = lambda k: (g.click(f'#page th [data-a=pscot][data-k={k}]'), cho(120))
    ap = lambda: (g.click('#bang39 [data-a=pscotok]'), cho(200))

    # 1. lọc theo cột
    ev(NAP, BANG)
    ev("()=>{KT.ui.locPs();KT.ui.go('ps')}")
    cho(300)
    n = ev("()=>KT.S.journal.length")
    ck('Mọi cột đang hiện đều có nút lọc', ev("()=>document.querySelectorAll('#page th .loc39').length>=10"))
    mo('no')
    ds = ev("()=>[...document.querySelectorAll('.ds39 label')].map(x=>[x.querySelector('input').value,+x.lastChild.textContent])")
    dem = ev("()=>{const m={};KT.S.journal.forEach(l=>m[l.no]=(m[l.no]||0)+1);return m}")
    ck('Bảng lọc TK Nợ liệt kê đủ giá trị, đúng số dòng', dict(ds) == dem, (len(ds), len(dem)))
    ck('  có tên tài khoản cạnh số hiệu', 'Chi phí nhân viên quản lý' in g.inner_text('.ds39'))
    g.fill('#c39q', '642')
    cho()
    ap()
    ck(
        '  gõ 642 rồi Lọc: chỉ còn dòng Nợ 642x',
        ev("()=>KT.ui.psFiltered().every(i=>/^642/.test(KT.S.journal[i].no))")
        and so() == sum(v for k, v in dem.items() if k.startswith('642')),
        tot(),
    )
    ck('  thanh trên ghi rõ đang lọc cột nào', 'TK Nợ' in g.inner_text('.dang39'))
    a = so()
    mo('st')
    g.fill('#c39tu', '1.000.000')
    g.keyboard.press('Enter')
    cho(200)
    r = ev("()=>[KT.ui.psFiltered().length,KT.S.journal.filter(l=>/^642/.test(l.no)&&KT.num(l.st)>=1e6).length]")
    ck('Lọc thêm số tiền từ 1.000.000: hai cột cùng áp dụng', r[0] == r[1] < a, r)
    mo('no')
    c = ev("()=>[...document.querySelectorAll('.ds39 input')].length")
    ck(
        '  bảng lọc chỉ liệt kê giá trị còn lại sau các cột khác',
        c == ev("()=>new Set(KT.S.journal.filter(l=>KT.num(l.st)>=1e6).map(l=>l.no)).size") < len(dem),
        c,
    )
    g.keyboard.press('Escape')
    cho()
    ck('  phím Esc đóng bảng lọc', not g.query_selector('#bang39'))
    t = tot()
    ev("()=>KT.ui.go('kh')")
    cho()
    g.click('.ve37 > button')
    cho(400)
    ck('Sang trang khác rồi quay về: vẫn giữ bộ lọc', tot() == t and g.query_selector('.dang39'), tot())
    g.click('.the39 [data-a=psbo1][data-k=st]')
    cho(200)
    ck('Bỏ riêng từng bộ lọc', so() == a and 'Số tiền' not in g.inner_text('.dang39'))
    g.click('.dang39 .lk')
    cho(200)
    ck('Bỏ hết bộ lọc', so() == n and not g.query_selector('.dang39'))
    mo('ng')
    g.fill('#c39tu', '01/03/2026')
    g.fill('#c39den', '31/03/2026')
    g.keyboard.press('Enter')
    cho(200)
    ck('Lọc cột ngày theo khoảng', so() == ev("()=>KT.S.journal.filter(l=>String(KT.d.parse(l.ng)).startsWith('2026-03')).length"), tot())
    mo('ng')
    ck('  mở lại thấy khoảng đang lọc', g.input_value('#c39tu') == '01/03/2026')
    g.fill('#c39tu', 'abc')
    g.keyboard.press('Enter')
    cho()
    ck('  ngày sai thì nhắc, không lọc bậy', 'Ngày dạng' in g.inner_text('.toast') and g.query_selector('#bang39'))
    g.click('#bang39 [data-a=psbo1]')
    cho(200)
    mo('dt')
    g.click('.het39 input')
    cho(80)
    g.click('.ds39 label:first-child input')
    ap()
    ck('Lọc ô trống ở cột đối tượng', ev("()=>KT.ui.psFiltered().every(i=>!KT.S.journal[i].dt)") and so() > 0, tot())
    f = ev(
        "()=>{let x;const d=KT.ui.xls,z=KT.ui.taiXlsx,y=KT.ui.xlsDirect;KT.ui.xls=(n,t,h)=>{x=h};KT.ui.taiXlsx=(n,d)=>{x=d.map(q=>q.html).join('')};KT.ui.xlsDirect=(n,t,h)=>{x=h};KT.ui.act.psxls();const pv=KT.ui.vp&&KT.ui.vp.h;KT.ui.xls=d;KT.ui.taiXlsx=z;KT.ui.xlsDirect=y;return ((x||pv||'').match(/<tr/g)||[]).length}"
    )
    ck('In, xuất Excel theo đúng dòng đang lọc', abs(f - so()) <= 4, (f, so()))
    ev("()=>KT.ui.closeModal()")
    ev("()=>KT.ui.act.psadd()")
    cho(200)
    ck('Thêm dòng trống: tự bỏ lọc cột để thấy dòng mới', not g.query_selector('.dang39'))
    ev("()=>{const l=KT.S.journal.find(x=>x.no==='6421');KT.ui.ps.cot={no:{v:['111']}};KT.ui.act.chkgo({dataset:{id:l.id,ct:l.ct}})}")
    cho(200)
    ck('Mở một chứng từ từ nơi khác: bộ lọc cột không che mất', so() > 0 and not g.query_selector('.dang39'))

    # 2. chuyển dòng bằng bàn phím
    ev(NHO)
    cho(300)
    d0 = ev(TT)
    o = lambda k: f'#psb tr:nth-child({k}) [data-k=dg]'
    g.click(o(5))
    g.keyboard.press('Alt+ArrowUp')
    cho(200)
    ck(
        'Alt + ↑ ở C1: vượt cả chứng từ B1 ba dòng, không chen vào giữa',
        ev(TT) == 'A150000000 C1700000 B11000000 B1100000 B150000 -11000 -22000 D1300000',
        ev(TT),
    )
    ck('  con trỏ vẫn ở đúng dòng vừa chuyển', ev("()=>document.activeElement.value") == 'Tiền điện')
    g.keyboard.press('Alt+ArrowDown')
    cho(200)
    ck('  Alt + ↓: về chỗ cũ', ev(TT) == d0, ev(TT))
    g.click(o(3))
    g.keyboard.press('Alt+ArrowUp')
    cho(200)
    ck('Trong chứng từ: chỉ đổi thứ tự hai dòng', ev(TT) == 'A150000000 B1100000 B11000000 B150000 C1700000 -11000 -22000 D1300000', ev(TT))
    g.keyboard.press('Alt+ArrowUp')
    cho(200)
    ck('  đang ở dòng đầu chứng từ, lên nữa: cả chứng từ đi theo', ev(TT).startswith('B1100000 B11000000 B150000 A1'), ev(TT))
    g.click('.top [data-a=undo]')
    cho(200)
    g.click('.top [data-a=undo]')
    cho(200)
    ck('  hoàn tác từng bước về như cũ', ev(TT) == d0, ev(TT))
    g.focus('#psb tr:nth-child(7) .keo39')
    g.keyboard.press('ArrowUp')
    cho(200)
    ck('Dòng chưa có số chứng từ: chuyển riêng từng dòng', '-22000 -11000' in ev(TT), ev(TT))
    ck('  nút nắm kéo có nhãn cho trình đọc màn hình', g.get_attribute('.keo39', 'aria-label') == 'Chuyển vị trí dòng')

    # 3. kéo thả
    ev(NHO)
    cho(300)

    def keo(tu, den, duoi):
        a = g.query_selector(f'#psb tr:nth-child({tu}) .keo39').bounding_box()
        z = g.query_selector(f'#psb tr:nth-child({den})').bounding_box()
        g.mouse.move(a['x'] + 5, a['y'] + 8)
        g.mouse.down()
        g.mouse.move(a['x'] + 5, a['y'] + 20, steps=2)
        y = z['y'] + (z['height'] - 3 if duoi else 3)
        g.mouse.move(a['x'] + 5, y, steps=5)
        cho(80)
        v = ev("()=>!!document.querySelector('#vach39')")
        g.mouse.up()
        cho(250)
        return v

    v = keo(5, 1, False)
    ck('Kéo C1 lên trên cùng: có vạch chỉ chỗ thả, đúng vị trí', v and ev(TT).startswith('C1700000 A1'), ev(TT))
    ev("()=>KT.ui.act.undo()")
    cho(200)
    keo(2, 8, True)
    ck('Kéo dòng đầu B1 xuống cuối: cả chứng từ ba dòng đi theo', ev(TT).endswith('D1300000 B11000000 B1100000 B150000'), ev(TT))
    ev("()=>KT.ui.act.undo()")
    cho(200)
    keo(1, 3, False)
    ck(
        'Thả vào giữa chứng từ khác: tự đặt trước hoặc sau, không cắt đôi chứng từ',
        ev(TT) == d0 or ev(TT).startswith('B11000000 B1100000 B150000 A1'),
        ev(TT),
    )
    ev(NHO)
    cho(300)
    ev("()=>{KT.ui.ps.cot={no:{v:['6427']}};KT.ui.render()}")
    cho(200)
    keo(3, 1, False)
    ck('Đang lọc vẫn chuyển được, đúng so với dòng đang thấy', ev(TT).startswith('A150000000 C1700000 B11000000'), ev(TT))
    tong = ev("()=>[KT.S.journal.length,KT.S.journal.reduce((s,l)=>s+l.st,0),new Set(KT.S.journal.map(l=>l.id)).size]")
    ck('Không mất, không nhân đôi dòng', tong == [8, 52183000, 8], tong)

    # 4. sắp xếp cả sổ, sổ in vẫn theo ngày, kỳ khóa
    ev(NHO)
    ev("()=>{KT.S.journal.reverse();KT.touch(true);KT.ui.render()}")
    cho(200)
    r = ev("()=>KT.rep.nhatKy('2026-01-01','2026-12-31').rows.filter(x=>x.date).map(x=>x.date)")
    ck('Sổ in vẫn xếp theo ngày dù đổi thứ tự trong Sổ PS', r == sorted(r), r[:9])
    ev("()=>KT.ui.act.pssap({dataset:{k:'ng'}})")
    cho(200)
    r = ev("()=>KT.S.journal.map(l=>l.ng)")
    ck('Sắp cả sổ theo ngày', r == sorted(r), r)
    ev("()=>KT.ui.act.pssap({dataset:{k:'ct'}})")
    cho(200)
    r = ev("()=>KT.S.journal.map(l=>l.ct)")
    ck('Sắp cả sổ theo số chứng từ, dòng chưa có số xuống cuối', r == ['A1', 'B1', 'B1', 'B1', 'C1', 'D1', '', ''], r)
    ev(NHO)
    ev("()=>{KT.S.lockedUntil='2026-01-11';KT.touch(true);KT.ui.render()}")
    cho(200)
    r = ev("()=>[...document.querySelectorAll('#psb .keo39')].map(x=>x.disabled)")
    ck('Dòng kỳ đã khóa sổ: không có nút kéo', r == [True] * 4 + [False] * 4, r)
    g.click(o(5))
    g.keyboard.press('Alt+ArrowUp')
    cho(200)
    r = ev(
        "()=>[KT.chuyenDong(KT.S.journal.findIndex(l=>l.ct==='B1'),7,true),KT.S.journal.filter(l=>l.ct!=='C1').map(l=>l.ct+l.st).join()]"
    )
    ck('  gọi thẳng cũng không chuyển được dòng đã khóa', r[0] in (-1, 0), r)

    # 5. đang gõ mà phần mềm tự ghi thêm bút toán: ô nhập không ghi nhầm dòng
    ev(NAP, BANG)
    ev(
        "()=>{const J=KT.S.journal,t=J.filter(l=>l.tag),m=J.filter(l=>!l.tag);KT.S.journal=[...t.slice(0,40),...m,...t.slice(40)];KT.touch(true);KT.autoResync();KT.ui.locPs();KT.ui.ps.page=0;KT.ui.go('ps')}"
    )
    cho(1000)
    i = ev(
        "()=>[...document.querySelectorAll('#psb tr')].findIndex(t=>{const j=KT.S.journal[+t.dataset.i];return j&&!j.tag&&/^642/.test(j.no)&&/01|02|03/.test(String(KT.d.parse(j.ng)).slice(5,7))})"
    )
    g.click(f'#psb tr:nth-child({i + 1}) [data-k=st]')
    g.keyboard.press('Control+a')
    g.keyboard.type('123.456')
    g.keyboard.press('Tab')
    cho(1300)
    r = ev(
        "()=>[...document.querySelectorAll('#psb tr')].every(t=>KT.S.journal[+t.dataset.i].id===t.dataset.id&&KT.S.journal[+t.dataset.i].dg===t.querySelector('[data-k=dg]').value)"
    )
    ck('Sau khi tự cập nhật bút toán, số thứ tự dòng trên màn khớp với sổ', r)

    # 6. điện thoại
    ev(NHO)
    g.set_viewport_size({'width': 390, 'height': 800})
    ev("()=>KT.ui.render()")
    cho(300)
    mo('no')
    r = ev(
        "()=>{const b=document.querySelector('#bang39').getBoundingClientRect();return [b.left>=0,b.right<=innerWidth,b.bottom<=innerHeight,document.documentElement.scrollWidth<=innerWidth]}"
    )
    ck('Điện thoại: bảng lọc nằm gọn trong màn hình', all(r), r)
    g.keyboard.press('Escape')
    ck('  nút nắm kéo nhận cảm ứng', ev("()=>getComputedStyle(document.querySelector('.keo39')).touchAction") == 'none')
    ck('Không có lỗi trang', not loi, loi)
print(f'{sum(kq)}/{len(kq)} đạt')
sys.exit(0 if all(kq) else 1)
