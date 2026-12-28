"""Thử tự ghi tiếp bút toán và báo đủ tiền chi khi thêm số dư đầu kỳ, góp vốn sau; in sổ bỏ sổ không phát sinh. Chạy: python3 kiem_du_tien_in_so.py"""

import os, sys
from playwright.sync_api import sync_playwright
from mau_cong_ty_nho import BANG

F = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'KeToanPS.html')
kq = []


def ck(t, ok, ct=''):
    kq.append(bool(ok))
    print(('ĐẠT  ' if ok else 'HỎNG ') + t + ('' if ok else f'\n     phần mềm: {str(ct)[:700]}'))


NAP = "t=>{const S=KT.newState();S.accounts=KT.defaultAccounts();Object.assign(S.company,{name:'CÔNG TY A',mst:'0312345678'});KT.setState(S);const L=KT.ui.parsePaste(t);KT.dk.ghi(L.filter(x=>x._open),L.filter(x=>!x._open));L.filter(x=>!x._open).forEach(o=>{o.id=KT.newId();KT.S.journal.push(o)});KT.autoRunAll();KT.touch(true)}"
NHO = """()=>{const S=KT.newState();S.accounts=KT.defaultAccounts();Object.assign(S.company,{name:'CÔNG TY B',vonDieuLe:200000000,loaiHinh:'DV'});let n=0;const J=(ct,ng,dg,no,co,st)=>({id:'x'+(++n),ct,ng,dg,no,co,st});
 S.prepaids=[{code:'C1',name:'Phần mềm',gia:12000000,thang:12,tu:'2026-01-05',tkChiPhi:'6427'}];
 S.journal=[J('PC1','2026-01-05','Mua phần mềm dùng 12 tháng','242','1111',12000000),J('PC2','2026-01-20','Tiền điện','6427','1111',2000000),J('PT1','2026-02-10','Doanh thu dịch vụ','1111','5113',15000000),J('PC3','2026-02-15','Tiền thuê nhà','6427','1111',5000000),J('BN1','2026-03-02','Thuê máy chủ','6427','1121',3000000),J('PT2','2026-03-12','Doanh thu dịch vụ','1111','5113',9000000)];
 KT.setState(S);KT.touch(true);KT.ui.per={k:'month',y:2026,m:3,q:1};KT.ui.go('dm_dk')}"""
TIEN = "()=>Object.fromEntries(KT.duTien().map(x=>[x.tk,[x.dau,x.thap,x.ng,x.cuoi,x.thieu]]))"
TAG = "()=>[...new Set(KT.S.journal.filter(l=>l.tag).map(l=>l.tag))].sort()"
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--no-sandbox'])
    g = b.new_page(viewport={'width': 1366, 'height': 768})
    loi = []
    g.on('pageerror', lambda e: loi.append(str(e)))
    g.on('console', lambda m: loi.append(m.text) if m.type == 'error' and 'ERR_' not in m.text else None)
    g.goto(f'file://{F}')
    g.wait_for_timeout(600)
    ev = g.evaluate
    cho = lambda n=250: g.wait_for_timeout(n)
    dai = lambda: g.inner_text('.dai39') if g.query_selector('.dai39') else ''
    tb = lambda: g.inner_text('.toast') if g.query_selector('.toast') else ''

    # 1. nhập phát sinh trước, chưa có đầu kỳ
    ev(NHO)
    cho()
    r = ev(TIEN)
    ck(
        'Tính đúng chỗ thiếu: tiền mặt 14 triệu ngày 20/01, tiền gửi 3 triệu ngày 02/03',
        r == {'111': [0, -14e6, '2026-01-20', 5e6, 14e6], '112': [0, -3e6, '2026-03-02', -3e6, 3e6]},
        r,
    )
    ck(
        'Màn Số dư đầu kỳ báo ngay thiếu bao nhiêu, từ ngày nào',
        all(x in dai() for x in ('Thiếu tiền chi', '14.000.000', '05/01/2026', '3.000.000')),
        dai(),
    )
    ev("()=>KT.ui.act.autorunall()")
    cho(1000)
    t0 = ev(TAG)
    ck('Chạy bút toán tự động đến tháng 3', 'auto-kc:2026-03-01_2026-03-31' in t0, t0)

    # 2. nhập số dư đầu kỳ sau: gõ thẳng trên màn hình, không bấm chạy lại, không sang Kiểm tra dữ liệu
    ev(
        "()=>{KT.S.opening.push({tk:'1111',dt:'',vt:'',sl:'',no:0,co:0},{tk:'1121',dt:'',vt:'',sl:'',no:0,co:0},{tk:'4111',dt:'',vt:'',sl:'',no:0,co:0});KT.touch(true);KT.ui.render()}"
    )
    cho()

    def go(tk, k, v):
        i = ev("t=>KT.S.opening.findIndex(o=>o.tk===t)", tk)
        x = g.locator(f'#page tr[data-i="{i}"] input[data-k={k}]').first
        x.fill(v)
        x.press('Tab')
        cho(120)

    go('1111', 'no', '20.000.000')
    go('1121', 'no', '5.000.000')
    go('4111', 'co', '25.000.000')
    ev("()=>document.activeElement.blur()")
    cho(1200)
    r = ev(TIEN)
    ck('Gõ số dư đầu kỳ: tính lại ngay', r['111'][:2] == [20e6, 6e6] and r['112'][:2] == [5e6, 2e6], r)
    ck(
        '  dải báo chuyển sang Đủ tiền chi, có số dư thấp nhất và ngày',
        'Đủ tiền chi' in dai() and '6.000.000 ngày 20/01/2026' in dai(),
        dai(),
    )
    ck('  lỗi quỹ âm tự hết', ev("()=>KT.compute().issues.every(i=>!/^(E06|W07)$/.test(i.code))"))
    ev("()=>KT.ui.render()")
    cho()
    ck('  nhóm Tiền ở bảng hướng dẫn nhận cả 1111, 1121', 'Đã nhập 2 dòng' in g.inner_text('#page'), g.inner_text('#page')[:300])
    for r1, t in (('ps', 'Sổ PS'), ('bctc', 'Báo cáo tài chính'), ('vongop', 'Vốn góp'), ('chot34', 'Chốt tháng')):
        ev("r=>KT.ui.go(r)", r1)
        cho()
        ck(f'  màn {t} cũng báo đủ tiền chi', 'Đủ tiền chi' in g.inner_text('#page'), r1)

    # 3. góp vốn sau: báo một lần
    ev(NHO)
    cho()
    ev("()=>{KT.ui.act.autorunall();KT.ui.go('ps')}")
    cho(900)
    ck('Sổ PS báo thiếu tiền cạnh ô lọc', 'Tiền mặt thiếu 14.000.000' in g.inner_text('.loc35'))
    ev(
        "()=>{KT.snapshot();KT.S.journal.push({id:'gv1',ct:'PT0',ng:'2026-01-02',dg:'Chủ góp vốn',no:'1111',co:'4111',st:50000000});KT.touch(true);KT.ui.render()}"
    )
    cho(300)
    ck('Ghi góp vốn: báo ngay tiền mặt đã đủ chi', 'Tiền mặt đã đủ chi' in tb(), tb())
    ck('  tiền gửi vẫn còn thiếu thì vẫn nói rõ', 'Tiền gửi ngân hàng thiếu 3.000.000' in g.inner_text('.loc35'))

    # 4. bù quỹ tại chỗ, có tiền thật thì đề xuất bỏ khoản bù
    ev(NHO)
    cho()
    g.click('.dai39 [data-a=tien39][data-tk="111"]')
    cho()
    ck('Bấm Bù tiền mặt: chọn nguồn tiền ngay tại chỗ', g.locator('[name=t39]').count() >= 4 and g.input_value('#t39st') == '14.000.000')
    g.check('[name=t39][value=ung]')
    g.click('[data-a=tien39ok]')
    cho()
    ck(
        '  ghi khoản chủ ứng tiền, tiền mặt hết thiếu',
        ev(TIEN)['111'][4] == 0 and ev("()=>KT.S.journal.some(l=>l.co==='3388'&&l.st===14000000)"),
    )
    ev("()=>{KT.S.opening.push({tk:'1111',no:10000000,co:0},{tk:'4111',no:0,co:10000000});KT.touch(true);KT.ui.render()}")
    cho()
    ck('Có thêm đầu kỳ 10 triệu: chỉ ra phần bù thừa 10 triệu', 'thừa 10.000.000' in dai(), dai())
    ck('  không tự ý xóa khi chưa bấm', ev("()=>KT.S.journal.find(l=>l.co==='3388').st") == 14e6)
    g.click('[data-a=bu39bo]')
    cho()
    ck(
        '  bấm Bỏ phần thừa: còn bù 4 triệu, quỹ không âm',
        ev("()=>KT.S.journal.find(l=>l.co==='3388').st") == 4e6 and ev(TIEN)['111'][4] == 0,
        ev(TIEN),
    )
    g.click('.top [data-a=undo]')
    cho()
    g.click('[data-a=bu39giu]')
    cho()
    ck('  chọn Giữ: không hỏi lại nữa', 'thừa' not in dai() and ev("()=>KT.S.journal.find(l=>l.co==='3388').st") == 14e6, dai())

    # 5. tự ghi tiếp bút toán còn thiếu
    ev(NHO)
    cho()
    ev("()=>KT.ui.act.autorunall()")
    cho(900)
    ev(
        "()=>{KT.motBuoc(()=>{KT.S.assets.push({code:'TS1',name:'Máy quay',nhom:'2111',batDau:'2026-01-01',nguyenGia:36000000,thang:36,tkChiPhi:'6424'});KT.S.opening.push({tk:'2111',no:36000000,co:0},{tk:'4111',no:0,co:36000000});KT.touch(true)},true);KT.ui.render()}"
    )
    cho(1300)
    t = ev(TAG)
    ck(
        'Khai thêm tài sản sau khi đã kết chuyển: tự ghi khấu hao đến tháng đã chạy',
        {'auto-kh:2026-02', 'auto-kh:2026-03'} <= set(t) and 'auto-kh:2026-04' not in t,
        t,
    )
    r = ev("()=>[KT.auto.lines('auto-kh:2026-02')[0].st,KT.audit().filter(i=>/^(K0|T04|R0[89])/.test(i.code)).length]")
    ck('  đúng 1.000.000 mỗi tháng, kết chuyển tính lại theo', r == [1e6, 0], r)
    ck('  báo đã tự ghi nhóm nào', 'khấu hao' in tb(), tb())
    ev("()=>KT.undo()")
    cho(100)
    r = ev("()=>[KT.S.assets.length,KT.S.journal.some(l=>/^auto-kh/.test(l.tag||''))]")
    ck('  hoàn tác một lần: bỏ cả tài sản lẫn khấu hao vừa tự ghi', r == [0, False], r)
    ev("()=>{KT.auto.remove('auto-pb:2026-02');KT.ui.render()}")
    cho(900)
    ev("()=>{KT.S.journal[1].dg+=' tháng 1';KT.touch(true);KT.ui.render()}")
    cho(1000)
    ck('Nhóm bút toán người dùng đã xóa: không tự ghi lại', 'auto-pb:2026-02' not in ev(TAG), ev(TAG))
    ev("()=>KT.ui.act.autorunall()")
    cho(900)
    ck('  bấm Tự động hạch toán thì ghi lại', 'auto-pb:2026-02' in ev(TAG))
    ev(NHO)
    cho(900)
    ck('Chưa chạy lần nào thì phần mềm không tự ý ghi', ev(TAG) == [], ev(TAG))
    ev("()=>{KT.S.company.autoSync='0';KT.ui.act.autorunall()}")
    cho()
    ev(
        "()=>{KT.S.prepaids.push({code:'C2',name:'Bàn ghế',gia:6000000,thang:6,tu:'2026-01-01',tkChiPhi:'6423'});KT.touch(true);KT.ui.render()}"
    )
    cho(1000)
    ck('Tắt tự cập nhật ở cài đặt: giữ nguyên', ev("()=>KT.auto.lines('auto-pb:2026-01').length") == 1)

    # 6. in sổ: bỏ sổ không phát sinh
    ev(NAP, BANG)
    ev("()=>{window.print=()=>{};KT.ui.sub.pc={};KT.ui.per={k:'month',y:2026,m:3,q:1};KT.ui.go('in')}")
    cho(400)
    r = ev(
        "()=>{const o=KT.ui.sub.pc.sel,c=KT.ui.printCat().filter(x=>x.g==='so');return c.filter(x=>!!o[x.id]!==x.rs().some(r=>KT.coPhatSinh(r))).map(x=>x.id)}"
    )
    ck('Tháng 3: chọn sẵn đúng các sổ có phát sinh', r == [], r)
    SC = "()=>{const x=KT.ui.printCat().find(x=>x.id==='sc'),L=KT.compute(),p=KT.ui.P();const tk=x.rs().filter(r=>KT.coPhatSinh(r)).length,all=new Set();L.lines.forEach(l=>{if(l.date>=p.from&&l.date<=p.to){all.add(l.no.slice(0,3));all.add(l.co.slice(0,3))}});return [tk,all.size,(x.fn().match(/SỔ CÁI/gi)||[]).length,x.rs().length]}"
    r = ev(SC)
    ck('Sổ Cái: mỗi tài khoản có phát sinh một trang, tài khoản chỉ còn số dư thì không in', r[0] == r[1] == r[2] < r[3], r)
    ck('  màn in nói rõ nhóm không phát sinh, không in', 'Không phát sinh trong kỳ, không in' in g.inner_text('#page'))
    ev("()=>{KT.ui.printCat().filter(x=>x.g==='so').forEach(x=>KT.ui.sub.pc.sel[x.id]=true);KT.ui.act.in35sel()}")
    cho(400)
    h = ev("()=>KT.ui.vp.h")
    n1 = ev(
        "h=>{const d=new DOMParser().parseFromString(h,'text/html');return [...d.body.children].filter(x=>!/\\d{1,3}(\\.\\d{3})+/.test(x.textContent)).length}",
        h,
    )
    ck('Chọn cả nhóm rồi In: tự bỏ sổ không phát sinh, không có trang trống', n1 <= 1 and 'thẻ kho' not in h.lower(), n1)
    ck('  báo đã bỏ những mục nào', 'Đã bỏ' in tb(), tb())
    ev("()=>KT.ui.closeModal()")
    g.click('[data-c=pcca]')
    cho(400)
    r = ev("()=>{const x=KT.ui.printCat().find(x=>x.id==='sc');return (x.fn().match(/SỔ CÁI/gi)||[]).length===x.rs().length}")
    ck('Tích In cả tài khoản chỉ còn số dư: in thêm các tài khoản đó', r)
    g.click('[data-c=pcca]')
    cho(300)
    r = ev(
        "()=>{const x=KT.ui.printCat().find(x=>x.id==='tkho')||{},y=KT.ui.printCat().find(x=>x.id==='cn');return [KT.ui.printEmpty(y),y.fn().length>200]}"
    )
    ck('Sổ không phát sinh vẫn mở Xem riêng được', r == [True, True], r)
    ev("()=>{KT.ui.per={k:'year',y:2026,m:12,q:4};KT.ui.sub.pc={};KT.ui.go('in')}")
    cho(400)
    r = ev(
        "()=>{const y=KT.ui.printCat().find(x=>x.id==='cn');return [KT.ui.sub.pc.sel.cn,y.rs().map(r=>KT.coPhatSinh(r)),(y.fn().match(/<table/g)||[]).length>0]}"
    )
    ck('Cả năm: sổ công nợ được chọn khi có phát sinh', r[0] is True and any(r[1]), r)
    r = ev(
        "()=>{let h='';const g=KT.ui.xls;KT.ui.xls=(n,t,x)=>{h=x};KT.ui.act.bundle();KT.ui.xls=g;return [/nhập.{0,8}xuất.{0,8}tồn/i.test(h),/nhật ký chung/i.test(h),/tình hình tài chính/i.test(h)]}"
    )
    ck('Bộ sổ cả năm: bỏ sổ kho khi không có hàng, vẫn đủ nhật ký và báo cáo tài chính', r == [False, True, True], r)
    for cd in ('133', '58', '152'):
        r = ev(
            "c=>{KT.datCheDo(2026,c);KT.touch(true);KT.ui.per={k:'month',y:2026,m:3,q:1};KT.ui.sub.pc={};KT.ui.go('in');const o=KT.ui.sub.pc.sel,L=KT.ui.printCat().filter(x=>x.g==='so');return [KT.cheDo(2026),L.filter(x=>o[x.id]&&!x.rs().some(r=>KT.coPhatSinh(r))).map(x=>x.id),L.filter(x=>o[x.id]).length,L.length]}",
            cd,
        )
        ck(f'Thông tư {cd}: cũng chỉ chọn sổ có phát sinh', r[0] == cd and r[1] == [] and 0 < r[2] < r[3], r)

    g.set_viewport_size({'width': 390, 'height': 800})
    ev(NHO)
    cho(300)
    r = ev(
        "()=>[document.documentElement.scrollWidth<=innerWidth,document.querySelector('.dai39').getBoundingClientRect().right<=innerWidth]"
    )
    ck('Điện thoại: dải báo tiền không tràn ngang', all(r), r)
    ck('Không có lỗi trang', not loi, loi)
print(f'{sum(kq)}/{len(kq)} đạt')
sys.exit(0 if all(kq) else 1)
