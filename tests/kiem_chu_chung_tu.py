"""Lương của chủ khi có lãi, thuế TNCN và bảo hiểm khi làm nhiều nơi, phân biệt chứng từ với hồ sơ, đánh dấu sao kê."""

import pathlib
from playwright.sync_api import sync_playwright
from mau_cong_ty_nho import BANG

F = pathlib.Path(__file__).resolve().parent.parent / 'KeToanPS.html'
kq = []


def ck(t, ok, ct=''):
    kq.append(bool(ok))
    print(('ĐẠT  ' if ok else 'HỎNG ') + t + ('' if ok else f'\n     phần mềm: {ct}'))


MOI = "()=>{const S=KT.newState();S.accounts=KT.defaultAccounts();S.company.name='CTY A';S.company.giamDoc='Trần Văn Bình';S.company.vung=2;S.company.kpcd='0';KT.setState(S);KT.ui.sub={};KT.ui.per={k:'month',y:2026,m:3,q:1}}"
# tháng 1 lãi 30 triệu, tháng 2 lỗ 5 triệu, tháng 3 lãi 6 triệu
SO = "()=>{const J=[['2026-01-10','131','5113',50e6,'Bán'],['2026-01-15','6427','331',20e6,'Thuê'],['2026-02-10','131','5113',10e6,'Bán'],['2026-02-15','6427','331',15e6,'Thuê'],['2026-03-10','131','5113',9e6,'Bán'],['2026-03-15','6427','331',3e6,'Thuê']];KT.S.journal=J.map((x,i)=>({id:'j'+i,ct:'C'+i,ng:x[0],no:x[1],co:x[2],st:x[3],dg:x[4]}));KT.touch(true)}"
DAT = "(v,l=true)=>KT.gdl.dat({ten:'Trần Văn Bình',vai:v,muc:10e6,theoLai:l})"
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--no-sandbox'])
    g = b.new_page(viewport={'width': 1360, 'height': 900})
    loi = []
    g.on('pageerror', lambda e: loi.append(str(e)))
    g.goto(f'file://{F}')
    g.wait_for_timeout(600)
    ev = g.evaluate
    # ---- lương theo lãi
    ev(MOI)
    ev(SO)
    ev("()=>{KT.ui.go('gd29')}")
    g.select_option('#gd3', 'chu1')
    g.wait_for_timeout(80)
    g.fill('#gd2', '10000000')
    g.click('[data-a=gdluu]')
    g.wait_for_timeout(120)
    r = ev("()=>KT.gdl.thang(2026).map(KT.gdl.xet).map(x=>[x.lai,x.de])")
    ck('Tháng lãi 30 triệu trả đủ, lỗ 5 triệu không trả, lãi 6 triệu không đủ', r == [[30e6, 'tra'], [-5e6, 'khong'], [6e6, 'giam']], r)
    r = ev("()=>['2026-01','2026-02','2026-03'].map(m=>[KT.hr.month(m).rows[0].c.tong,KT.auto.payroll(m).lines.length])")
    ck('Chưa quyết định thì bảng lương để 0, không sinh bút toán', r == [[0, 0]] * 3, r)
    ck(
        'Tháng lỗ không có nút trả lương',
        g.locator('[data-a=gdq][data-m="2026-02"][data-k=tra]').count() == 0
        and g.locator('[data-a=gdq][data-m="2026-01"][data-k=tra]').count() == 1,
    )
    g.click('[data-a=gdq][data-m="2026-01"][data-k=tra]')
    g.click('[data-a=gdq][data-m="2026-02"][data-k=khong]')
    g.click('[data-a=gdq][data-m="2026-03"][data-k=tra]')
    g.wait_for_timeout(100)
    r = ev("()=>['2026-01','2026-02','2026-03','2026-04'].map(m=>KT.hr.month(m).rows[0].c.tong)")
    ck(
        'Tháng 1 lương 10 triệu, tháng 2 không, tháng 3 trả ít hơn trong phần lãi, tháng 4 chờ quyết định',
        r[0] == 10e6 and r[1] == 0 and 4e6 < r[2] < 6e6 and r[3] == 0,
        r,
    )
    r = ev(
        "()=>{['2026-01','2026-03'].forEach(m=>{const x=KT.auto.payroll(m);KT.auto.apply(x.tag,x.lines)});KT.touch(true);return ['2026-01','2026-02','2026-03'].map(m=>{const l=KT.gdl.lai(m);return [l.lai,l.dt-l.cp-l.chu]})}"
    )
    ck(
        'Ghi sổ rồi tính lại: lãi trước lương không đổi, sau lương không tháng nào thành lỗ thêm',
        [x[0] for x in r] == [30e6, -5e6, 6e6] and r[0][1] > 0 and r[2][1] >= 0,
        r,
    )
    r = ev(
        "()=>KT.S.journal.filter(l=>l.tag&&/^6/.test(l.no)).every(l=>l.tn==='LUONG')&&KT.S.journal.filter(l=>l.tag).every(l=>!/^3335/.test(l.co)&&!/^421/.test(l.no))"
    )
    ck('Chủ công ty một thành viên: lương loại khỏi chi phí được trừ, không trừ TNCN, không đụng tới lợi nhuận 421', r is True, r)
    r = ev("()=>KT.S.journal.filter(l=>l.tag&&/^6/.test(l.no)).length")
    ck('Phần bảo hiểm công ty đóng cho chủ cũng được loại', r >= 6, r)
    ev(MOI)
    ev(SO)
    ev(DAT.replace('(v,l=true)', 'v').replace('theoLai:l', 'theoLai:true'), 'gopvon')
    r = ev(
        "()=>{KT.gdl.quyet('2026-01','tra',40e6);KT.touch(true);const c=KT.hr.month('2026-01').rows[0].c,l=KT.auto.payroll('2026-01').lines;return [c.tncn>0,l.some(x=>x.tn),l.some(x=>/^3335/.test(x.co))]}"
    )
    ck('Thành viên góp vốn: được trừ chi phí, có khấu trừ TNCN', r == [True, False, True], r)
    ev(MOI)
    ev(SO)
    r = ev(
        "()=>{KT.gdl.dat({ten:'Lê Thuê',vai:'thue',muc:10e6,theoLai:true});KT.touch(true);return [KT.gdl.bat(),KT.hr.month('2026-02').rows[0].c.tong]}"
    )
    ck('Giám đốc làm thuê: không cho gắn lương với lãi, tháng lỗ vẫn có lương', r == [False, 10e6], r)
    ev("()=>{KT.ui.go('gd29');KT.ui.render()}")
    ck('Màn hình nói rõ vì sao', 'lương tối thiểu vùng, dù công ty lỗ' in g.inner_text('body'))
    ev("()=>{KT.S.company.gdLuong='loi'}")
    ck('Bảo hiểm giám đốc: nhắc tháng có lương, tháng không', 'từng tháng' in ev("()=>KT.ky.bhGiamDoc().vi"))
    # ---- nhiều nơi
    NG = "o=>{const S=KT.newState();S.accounts=KT.defaultAccounts();S.company.name='CTY A';S.company.vung=2;S.company.kpcd='0';KT.setState(S);S.employees=[Object.assign({code:'NV01',name:'Trần Văn Bình',vao:'2025-01-01',luongCB:30e6,tkChiPhi:'6421',thueKieu:'luytien',npt:[],khoan:[]},o.nv||{})];S.soql={gd29:{thang:{},noi:{'NV01|2026':o.noi}}};KT.touch(true);const n=KT.gdl.nam('NV01',2026);return {hd:n.hd.length,uq:n.uq,them:n.het.them,tt:n.het.tt,thue:n.het.thue,da:n.het.da,gc:n.gc,bo:n.duocBo,han:n.han,BH:n.BH.join(' '),vi:n.vi.join(' '),c:KT.hr.month('2026-03').rows[0].c}}"
    r = ev(NG, {'noi': []})
    ck('Một nơi: được ủy quyền, hạn 31/3', r['uq'] and r['han'] == '2027-03-31' and abs(r['them']) <= 12, r)
    r = ev(NG, {'noi': [{'id': 'a', 'ten': 'CTY B', 'loai': 'hd', 'tn': 240e6, 'bh': 0, 'thue': 5e6}]})
    tn = 360e6 + 240e6
    bh = r['c']['bhNLD'] * 12
    tt = tn - bh - 186e6
    thue = 120e6 * 0.05 + min(max(tt - 120e6, 0), 240e6) * 0.1 + max(tt - 360e6, 0) * 0.2
    ck(
        'Hai nơi có hợp đồng: gộp thu nhập, giảm trừ một lần 186 triệu, tự quyết toán hạn 30/4',
        not r['uq'] and r['gc'] == 186e6 and r['tt'] == tt and abs(r['thue'] - thue) <= 1 and r['han'] >= '2027-04-30' and r['them'] > 0,
        [r['tt'], tt, r['thue'], thue, r['han']],
    )
    r = ev(NG, {'noi': [{'id': 'a', 'ten': 'CTY B', 'loai': 'ngan', 'tn': 120e6, 'bh': 0, 'thue': 12e6}]})
    ck('Nơi thứ hai trừ 10%, bình quân 10 triệu: vẫn ủy quyền được', r['uq'] and r['bo'], r)
    r = ev(NG, {'noi': [{'id': 'a', 'ten': 'CTY B', 'loai': 'ngan', 'tn': 240e6, 'bh': 0, 'thue': 24e6}]})
    ck('Bình quân 20 triệu: phải tự quyết toán', not r['uq'], r)
    r = ev(NG, {'noi': [{'id': 'a', 'ten': 'CTY B', 'loai': 'khong'}]})
    ck(
        'Giám đốc hai công ty, một nơi không lương: đóng bảo hiểm ở nơi có lương',
        'CTY A' in r['BH'] and 'không phải đóng' in r['BH'],
        r['BH'],
    )
    r = ev(NG, {'nv': {'luongCB': 0}, 'noi': [{'id': 'a', 'ten': 'CTY B', 'loai': 'khong'}]})
    ck('Không lương ở cả hai: đóng ở công ty đầu tiên', 'công ty đầu tiên' in r['BH'], r['BH'])
    r = ev(NG, {'nv': {'gtNoiKhac': True, 'bhNoiKhac': True}, 'noi': []})['c']
    ck(
        'Giảm trừ, bảo hiểm ở nơi khác: thuế tính trên cả 30 triệu, công ty chỉ đóng 0,5%',
        r['bhNLD'] == 0 and r['bhNSD'] == 150000 and r['tntt'] == 30e6 and r['tncn'] == 2500000 and r['thucLinh'] == 27500000,
        [r[k] for k in ('bhNLD', 'bhNSD', 'tntt', 'tncn', 'thucLinh')],
    )
    r = ev(
        "()=>{const l=KT.auto.payroll('2026-03').lines,s=(re,k)=>l.filter(x=>re.test(x[k])).reduce((a,x)=>a+x.st,0);return [s(/^334/,'co')-s(/^334/,'no'),l.filter(x=>/^338/.test(x.co)).map(x=>[x.st,/tai nạn lao động 0,5%/.test(x.dg)])]}"
    )
    ck('Bút toán khớp thực lĩnh, ghi đúng tên quỹ tai nạn lao động', r == [27500000, [[150000, True]]], r)
    ev("()=>{KT.ui.go('gd29');KT.ui.act.gdtab({dataset:{k:'noi'}})}")
    g.click('[data-a=gdnoi]')
    g.fill('#gn_ten', 'CTY C')
    g.fill('#gn_tn', '100000000')
    g.click('[data-a=gdnoiok]')
    g.wait_for_timeout(100)
    ck('Thêm nơi làm việc trên màn hình', 'CTY C' in g.inner_text('.v26') and 'Tự quyết toán' in g.inner_text('.v26'))
    g.click('[data-k=bk_tncn]')
    g.wait_for_timeout(120)
    r = g.inner_text('#s27giay')
    ck('Bảng tổng hợp thu nhập có đủ hai nơi', 'CTY A' in r and 'CTY C' in r and '100.000.000' in r, r[:600])
    ev("()=>KT.ui.closeModal()")
    # ---- chứng từ, hồ sơ
    r = ev(
        "()=>['Hóa đơn GTGT','Giấy báo Nợ, giấy báo Có','Sao kê ngân hàng','Phiếu chi có chữ ký người nhận','Bảng lương tháng đã duyệt','Biên bản nghiệm thu hoặc xác nhận đã nhận dịch vụ'].map(KT.ct.lop)"
    )
    ck('Hóa đơn, giấy báo, sao kê, phiếu, bảng lương, nghiệm thu: chứng từ', set(r) == {'ct'}, r)
    r = ev(
        "()=>['Hợp đồng dịch vụ','Quyết định thưởng','Quy chế lương','Giấy đề nghị thanh toán','Điều lệ công ty','Tờ khai thuế GTGT'].map(KT.ct.lop)"
    )
    ck('Hợp đồng, quyết định, quy chế, đề nghị, điều lệ, tờ khai: hồ sơ', set(r) == {'hs'}, r)
    r = ev(
        "()=>{const T=[...new Set(KT.SODO.filter(s=>s.kind).flatMap(s=>KT.nvDocs(s.kind).map(d=>d.t)))];const c=T.filter(t=>KT.ct.lop(t)==='ct').length;return [T.length,c]}"
    )
    ck('Mọi loại giấy đều xếp được vào một trong hai lớp', 0.35 < r[1] / r[0] < 0.75, r)
    L = ev("()=>KT.ct.LOAI.map(x=>[x[0],x[2],x[6]])")
    r = {x[0]: x[1] for x in L}
    ck(
        'Giấy báo Nợ, báo Có, sao kê: bên ngoài. Ủy nhiệm chi, thu: hai bên. Phiếu: tự lập',
        [r['Giấy báo Nợ'], r['Giấy báo Có'], r['Sao kê, sổ phụ'], r['Ủy nhiệm chi'], r['Ủy nhiệm thu'], r['Phiếu chi']]
        == ['bn', 'bn', 'bn', 'hb', 'hb', 'nb'],
        r,
    )
    ck(
        'Mọi nút mẫu đều mở được',
        ev(
            "()=>KT.ct.LOAI.map(x=>x[6]).filter(k=>k&&k!=='P'&&!k.startsWith('L:')&&!(k.startsWith('R:')?KT.ui.routes[k.slice(2)]:KT.mau.M[k]))"
        )
        == [],
    )
    ev(MOI)
    ev(
        "t=>{const L=KT.ui.parsePaste(t);KT.dk.ghi(L.filter(x=>x._open),L.filter(x=>!x._open));L.filter(x=>!x._open).forEach(o=>{o.id=KT.newId();KT.S.journal.push(o)});KT.touch(true)}",
        BANG,
    )
    r = ev(
        "()=>{const N=KT.ct.dem('2026-01-01','2026-12-31'),i=n=>N[KT.ct.LOAI.findIndex(x=>x[0]===n)];return [i('Giấy báo Nợ').n,i('Giấy báo Có').n,i('Giấy báo Có').co]}"
    )
    ck('Đếm đúng: 21 giấy báo Nợ, 27 giấy báo Có theo sổ', r == [21, 27, 0], r)
    t0 = ev("()=>KT.gt.tom('2026-01-01','2026-12-31').ds.reduce((s,r)=>s+r.thieu.length,0)")
    ev("()=>{KT.ui.go('giayto26');KT.ui.act.gttab({dataset:{k:'loai'}})}")
    g.click('[data-a=ctsk]')
    g.click('[data-a=ctskok]')
    g.wait_for_timeout(200)
    r = ev(
        "()=>[KT.hs.ds().length,KT.hs.ds()[0].tt,KT.hs.ds()[0].n,KT.gt.tom('2026-01-01','2026-12-31').ds.reduce((s,r)=>s+r.thieu.length,0)]"
    )
    ck('Đã có sao kê: đánh dấu một lần cho mọi khoản ngân hàng, vào sổ một tờ', r[:3] == [1, 'xong', 'bn'] and 0 < r[3] < t0, [t0, r])
    r = ev(
        "()=>KT.rep.dangKy('2026-01-01','2026-12-31').rows.flatMap(x=>x.kem.filter(k=>k.ok).map(k=>k.t)).filter(t=>/^(Hóa đơn|Hợp đồng)/.test(t)&&!/sao kê/i.test(t))"
    )
    ck('Sao kê không làm hóa đơn, hợp đồng thành đã có', r == [], r)
    ev("()=>KT.ui.act.undo()")
    ck('Hoàn tác được', ev("()=>KT.hs.ds().length") == 0)
    ev("()=>{KT.ui.act.gttab({dataset:{k:'thieu'}})}")
    g.locator('[data-a=gtmo]').first.click()
    g.wait_for_timeout(100)
    r = g.inner_text('.chitiet26')
    ck('Mở một dòng: tách nhóm Chứng từ và Hồ sơ', 'để ghi sổ' in r, r[:400])
    for w in (1360, 390):
        g.set_viewport_size({'width': w, 'height': 860})
        for m, a, T in (('gd29', 'gdtab', ('lai', 'noi')), ('giayto26', 'gttab', ('loai', 'so'))):
            for t in T:
                ev("([m,a,t])=>{KT.ui.go(m);KT.ui.act[a]({dataset:{k:t}})}", [m, a, t])
                g.wait_for_timeout(100)
                r = ev(
                    "()=>{const v=document.querySelector('.v26');return [v.innerText.length,document.documentElement.scrollWidth-innerWidth,/undefined|NaN|\\[object/.test(v.innerText)]}"
                )
                ck(f'{m}, thẻ {t} ở {w}px', r[0] > 60 and r[1] <= 1 and not r[2], r)
    ck('Không có lỗi trình duyệt', loi == [], loi)
print(f'{sum(kq)}/{len(kq)} đạt')
raise SystemExit(0 if all(kq) else 1)
