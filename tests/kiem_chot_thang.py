"""Chốt tháng: tìm bút toán thiếu, bút toán sai; tự trích thuế, phí phải nộp; khoản có thể thiếu thì hỏi; giấy tờ kèm; chốt và khóa."""

import pathlib
from playwright.sync_api import sync_playwright
from mau_cong_ty_nho import BANG

F = pathlib.Path(__file__).resolve().parent.parent / 'KeToanPS.html'
kq = []


def ck(t, ok, ct=''):
    kq.append(bool(ok))
    print(('ĐẠT  ' if ok else 'HỎNG ') + t + ('' if ok else f'\n     phần mềm: {ct}'))


MOI = "([J,c,o])=>{const S=KT.newState();S.accounts=KT.defaultAccounts();S.company.fyStart='2026-01-01';Object.assign(S.company,{name:'Công ty A',ngayDangKy:'2020-01-01',doanhThuNamTruoc:2e9,kyGTGT:'thang'},c||{});S.partners=[{code:'K1',name:'Khách một',type:'KH'},{code:'N1',name:'Bán một',type:'NCC'},{code:'CN',name:'Trần Thị Bê',type:'KHAC'}];S.opening=o||[];J.forEach((l,i)=>S.journal.push(Object.assign({id:'j'+i},l)));KT.setState(S);KT.ui.sub={};KT.touch(true)}"
SO = "()=>JSON.stringify([KT.S.journal,KT.S.vdoc||{},KT.S.soql||{},KT.S.lockedUntil||''])"
d = lambda ct, ng, no, co, st, dg='', **k: dict(ct=ct, ng=ng, no=no, co=co, st=st, dg=dg or ct, **k)
VON = d('V', '2026-01-01', '112', '4111', 5 * 10**9, 'Góp vốn')
with sync_playwright() as p:
    b = p.chromium.launch()
    g = b.new_page(viewport={'width': 1360, 'height': 900})
    loi = []
    g.on('pageerror', lambda e: loi.append(str(e)))
    g.on('console', lambda m: loi.append(m.text[:200]) if m.type == 'error' and 'ERR_' not in m.text else None)
    g.goto(F.as_uri())
    g.wait_for_timeout(700)
    ev = g.evaluate
    ma = lambda ym=None: ev('()=>KT.audit().map(i=>[i.code,i.id,i.msg])')
    co = lambda c: [x for x in ma() if x[0] == c]
    but = "()=>KT.S.journal.filter(l=>/^auto-tndn/.test(l.tag||'')).map(l=>[l.tag,l.ng,l.no,l.co,l.st]).sort()"
    # 1. thuế TNDN tạm tính từng quý
    LAI = [VON] + [
        d(f'B{m}', f'2026-{m:02d}-10', '112', '5111', s, 'Bán hàng')
        for m, s in ((1, 100e6), (3, 200e6), (5, 100e6), (8, 50e6), (12, 150e6))
    ]
    for cd, tk in (('99', '8211'), ('133', '821'), ('58', '821')):
        ev(MOI, [LAI, {'cheDo': {'2020': cd}}, []])
        ev('()=>{KT.autoRunAll()}')
        r = ev(but)
        th = ev('()=>{const c=KT.tax.cit(2026);return [c.v.C12,c.q.map(q=>q.cum)]}')
        ck(
            f'TT {cd}: trích TNDN ba quý và phần còn lại cuối năm, cộng lại đúng số cả năm',
            th[0] > 0
            and sum(x[4] for x in r) == th[0]
            and [x[0] for x in r] == ['auto-tndn:2026', 'auto-tndnq:2026-Q1', 'auto-tndnq:2026-Q2', 'auto-tndnq:2026-Q3']
            and all(x[2].startswith('821') and x[3] == '3334' for x in r),
            (r, th),
        )
        ck(
            '  từng quý bằng lũy kế trừ phần đã trích',
            [x[4] for x in r[1:]] == [th[1][0], th[1][1] - th[1][0], th[1][2] - th[1][1]],
            (r, th),
        )
        ck(
            '  chi phí thuế đã kết chuyển hết, chạy lại không sinh thêm',
            ev(
                "()=>[Math.round(KT.compute().bal('821','2026-12-31')),Math.round(KT.compute().bal('911','2026-12-31')),KT.autoRunAll().length,KT.autoResync().length]"
            )
            == [0, 0, 0, 0],
        )
    ev(MOI, [LAI, {}, []])
    ev("()=>{KT.autoRunAll('2026-04')}")
    ck('Chốt đến tháng 4 thì chỉ ghi đến hết tháng 4', ev('()=>Math.max(...KT.S.journal.filter(l=>l.tag).map(l=>+l.ng.slice(5,7)))') <= 4)
    ev("()=>{KT.S.journal.find(l=>l.ct==='B3').st=300e6;KT.touch(true);KT.autoResync()}")
    r = ev(but)
    ck('Sửa doanh thu tháng 3 thì thuế quý 1 tự tính lại', r[0][4] == ev('()=>KT.tax.cit(2026).q[0].cum'), r)
    ev(MOI, [[VON, d('C', '2026-02-10', '6421', '112', 50e6, 'Chi phí')], {}, []])
    ev('()=>{KT.autoRunAll()}')
    ck('Đang lỗ: không trích TNDN', ev(but) == [])
    ev(MOI, [LAI, {'ngayDangKy': '2025-05-10', 'mien3': {'ok': '1', 'sau': 0}}, []])
    m3 = ev('()=>[KT.tax.cit(2026).v.mien3,KT.tax.cit(2026).v.C12]')
    ev('()=>{KT.autoRunAll()}')
    ck('Trích đúng theo tình trạng miễn thuế 3 năm đầu', sum(x[4] for x in ev(but)) == m3[1], (m3, ev(but)))
    ev(MOI, [LAI + [d('T1', '2026-03-31', '8211', '3334', 90e6, 'Tạm tính thuế')], {}, []])
    ev("()=>{KT.autoRunAll('2026-03')}")
    r = ev("()=>KT.nghiaVu('2026-03').rows.find(r=>r.k==='tndn')")
    ck('Đã trích tay cao hơn số quý: không ghi giảm giữa năm, có nói rõ', ev(but) == [] and r['tt'] == 'du' and 'cao hơn' in r['vi'], r)
    ev(MOI, [[VON] + [d('L', '2026-01-05', '112', '5111', 10e6), d('L2', '2026-06-05', '112', '5111', 10e6)], {}, []])
    ev("()=>{KT.S.prepaids=[{code:'CP1',name:'Phần mềm',gia:6e6,thang:12,tu:'2026-01-01',tkChiPhi:'642'}];KT.touch(true);KT.autoRunAll()}")
    r = ev("()=>KT.S.journal.filter(l=>/^auto-pb/.test(l.tag||'')).map(l=>l.ng.slice(0,7))")
    ck('Tháng không có chứng từ vẫn phân bổ, trích đủ', len(set(r)) >= 6 and '2026-04' in r, r)

    # 2. chạy thử không đụng sổ thật
    ev('()=>{KT.setState(KT.buildDemo());KT.touch(true)}')
    a = ev(SO)
    n = ev('()=>KT.undoDepth?KT.undoDepth():(document.body,0)')
    r = ev("()=>{const t=KT.thuChot('2026-09'),u=KT.thuChot('2026-09');return [t.but.length,t===u,typeof KT.touch,typeof KT.snapshot]}")
    ck('Xem trước bút toán cuối kỳ không đổi sổ', ev(SO) == a and r[1] and r[2:] == ['function', 'function'], r)
    lk = ev(
        "()=>['2026-01','2026-06','2026-09','2026-12'].map(m=>KT.thuChot(m).nv.rows.filter(r=>r.tt==='thieu'||r.tt==='thua').map(r=>[m,r.t,r.tinh,r.so]))"
    )
    ck('Dữ liệu mẫu: ghi xong bút toán cuối kỳ thì mọi khoản thuế, phí khớp sổ', not any(lk), lk)
    r = ev(
        "()=>{KT.autoRunAll('2026-09');const x=KT.nghiaVu('2026-09').rows,L=KT.compute(),s=(t,a)=>L.lines.filter(l=>l.date.slice(0,7)==='2026-09'&&l.co.startsWith(t)&&/^(6|154|241|334)/.test(l.no)).reduce((p,l)=>p+l.amt,0);return [x.find(r=>r.k==='bh').so,['3383','3384','3386'].reduce((p,t)=>p+s(t),0),x.find(r=>r.k==='kpcd').so,s('3382')]}"
    )
    ck('Số đã ghi trong bảng bằng số cộng tay từ sổ', r[0] == r[1] > 0 and r[2] == r[3] > 0, r)
    ev("()=>{const l=KT.S.journal.find(l=>/^auto-bl:2026-09/.test(l.tag||'')&&l.co==='3383');l.st=1000;delete l.tag;KT.touch(true)}")
    r = ev("()=>KT.nghiaVu('2026-09').rows.find(r=>r.k==='bh')")
    ck('Sửa hỏng số BHXH thì bảng báo lệch', r['tt'] in ('thieu', 'thua'), r)

    # 3. nộp tiền sai tài khoản
    SAI = [
        ('6428', 'Nộp thuế GTGT tháng 1', '33311'),
        ('6422', 'Nộp BHXH tháng 2', '3383'),
        ('3331', 'Nộp thuế TNCN quý 1', '3335'),
        ('3335', 'Nộp thuế GTGT quý 1', '33311'),
        ('6427', 'NTDT nộp thuế TNDN năm 2025', '3334'),
        ('3383', 'Nộp kinh phí công đoàn', '3382'),
    ]
    DUNG = [
        ('33311', 'Nộp thuế GTGT'),
        ('3383', 'Nộp BHXH, BHYT, BHTN, kinh phí công đoàn'),
        ('3382', 'Nộp kinh phí công đoàn'),
        ('3334', 'Nộp thuế TNDN tạm tính'),
        ('811', 'Nộp tiền chậm nộp thuế GTGT'),
        ('6428', 'Trả tiền dịch vụ khai thuế GTGT'),
        ('6422', 'Mua hợp đồng bảo hiểm xe'),
        ('334', 'Nộp BHXH phần người lao động'),
        ('3338', 'Nộp lệ phí môn bài'),
    ]
    ev(
        MOI,
        [
            [VON]
            + [d(f'S{i}', '2026-02-10', no, '112', 1e6 + i, t) for i, (no, t, _) in enumerate(SAI)]
            + [d(f'D{i}', '2026-02-11', no, '112', 2e6 + i, t) for i, (no, t) in enumerate(DUNG)],
            {},
            [],
        ],
    )
    r = [x[1] for x in co('D41')]
    ck('Nộp thuế, bảo hiểm sai tài khoản: bắt đủ, không báo nhầm dòng đúng', r == [f'j{i + 1}' for i in range(len(SAI))], co('D41'))
    ev(
        "()=>{const ps=KT.audit().filter(i=>i.code==='D41').map(i=>KT.fix.propose(i));ps.forEach(p=>KT.fix._reg.set(p.key,p));KT.fix.run(ps.map(p=>p.key))}"
    )
    r = ev('()=>KT.S.journal.filter(l=>/^S/.test(l.ct)).map(l=>l.no)')
    ck('  bấm sửa: về đúng tài khoản', r == [x[2] for x in SAI] and not co('D41'), r)
    ck(
        '  giấy tờ đi theo việc nộp thuế, nộp bảo hiểm',
        ev("()=>['Nộp thuế GTGT tháng 1','Nộp BHXH tháng 2'].map(t=>KT.nvClassify({no:'6428',co:'112',dg:t,st:1e6}))")
        == ['nop_thue', 'nop_bh'],
    )

    # 4. chi phí trả trước, tài sản chưa khai, chi phí hằng tháng, lãi vay
    J = [
        VON,
        d('T', '2026-02-05', '6427', '112', 24e6, 'Thuê văn phòng 12 tháng'),
        d('X', '2026-02-05', '6427', '112', 24e6, 'Thuê văn phòng tháng 2'),
        d('H', '2026-02-06', '242', '112', 12e6, 'Mua phần mềm'),
        d('Y', '2026-02-07', '6428', '112', 5e6, 'Bảo hành máy 12 tháng'),
        d('O', '2026-01-03', '112', '3411', 5e8, 'Vay ngân hàng'),
    ] + [d(f'E{m}', f'2026-{m:02d}-15', '6427', '112', 1e6, 'Tiền điện') for m in (1, 2, 3, 5, 6)]
    ev(MOI, [J, {}, []])
    ck(
        'Trả trước 12 tháng ghi hết chi phí: có báo, tiền thuê một tháng và bảo hành thì không',
        [x[1] for x in co('D42')] == ['j1'],
        co('D42'),
    )
    ck('242 chưa khai phân bổ: có báo', 'j3' in [x[1] for x in co('T13')], co('T13'))
    ck('Vắng tiền điện đúng tháng 4', [x[2][:13] for x in co('T11')] == ['Tháng 04/2026'], co('T11'))
    ck('Có nợ vay mà chưa ghi lãi: có hỏi', len(co('T12')) == 1)
    ev(
        '()=>{const ps=KT.audit().filter(i=>/^(D42|T13)$/.test(i.code)).map(i=>KT.fix.propose(i));ps.forEach(p=>KT.fix._reg.set(p.key,p));KT.fix.run(ps.map(p=>p.key))}'
    )
    r = ev("()=>[KT.S.journal.find(l=>l.ct==='T').no,KT.S.prepaids.length]")
    ck('  bấm sửa: chuyển sang 242 và khai phân bổ', r == ['242', 2] and not co('D42') and not co('T13'), (r, co('T13')))
    ev(MOI, [[VON, d('M', '2026-02-05', '2112', '112', 60e6, 'Mua máy'), d('N', '2026-02-06', '2411', '111', 50e6, 'x')], {}, []])
    ck('Mua tài sản cố định trả tiền ngay: không báo sai', not [x for x in co('D18') if x[1] == 'j1'], co('D18'))

    # 5. thuế nhà thầu
    FB = lambda ng, **k: d('FB', ng, '6417', '112', 10e6, 'Quảng cáo Facebook', **k)
    nt = lambda m: ev("m=>KT.dauHieu(m).filter(x=>x.k.startsWith('nt|')).map(x=>[x.st,x.lines.map(l=>[l.no,l.co,l.st]),x.vi])", m)
    ev(MOI, [[VON, FB('2026-08-05')], {}, []])
    r = nt('2026-08')
    # trả từ 12/3/2026: hai thuế cùng tính trên 10 triệu ÷ (1 − 10% − 5%)
    tndn = round(10e6 / 0.85 * 0.05)
    gtgt = round(10e6 / 0.85 * 0.1)
    ck(
        'Trả Facebook 10 triệu từ 01/07/2026: tính sẵn thuế nhà thầu GTGT 10%, TNDN 5%',
        len(r) == 1 and abs(r[0][0] - tndn - gtgt) <= 2 and all(l[1].startswith('3338') for l in r[0][1]),
        (r, tndn, gtgt),
    )
    ev(MOI, [[VON, FB('2026-08-05')], {'ppGTGT': {'2020': 'tt'}, 'phuongPhapGTGT': 'tt'}, []])
    kt = ev("()=>KT.ls.khauTru('2026-08-05')")
    ck('Tính GTGT trực tiếp: không đòi nộp thay', kt or nt('2026-08') == [], (kt, nt('2026-08')))
    ev(MOI, [[VON, FB('2026-05-05')], {}, []])
    r = nt('2026-05')
    ck('Trước 01/07/2026: chỉ nhắc, nói rõ điều kiện', len(r) == 1 and 'Trước 01/07/2026' in r[0][2], r)
    ev(MOI, [[VON, FB('2026-08-05'), d('FB', '2026-08-05', '1331', '112', 1e6, 'Thuế GTGT quảng cáo Facebook')], {}, []])
    ck('Mua quảng cáo của nước ngoài: không bị nhắc tách thuế GTGT', not [x for x in co('T07') if x[1] == 'j1'], co('T07'))
    ck('Mua qua đại lý trong nước có thuế GTGT: không hỏi', nt('2026-08') == [], nt('2026-08'))

    # 6. khoản có dấu hiệu, không phát sinh thì thôi hỏi
    ev(
        MOI,
        [
            [
                VON,
                d('O', '2026-08-05', '2113', '112', 6e8, 'Mua xe tải'),
                d('R', '2026-08-06', '112', '5111', 1e7, 'Bán rượu'),
                d('LV', '2026-08-07', '635', '112', 2e6, 'Trả lãi vay', dt='CN'),
                d('SC', '2026-08-08', '6427', '112', 2e6, 'Sửa xe tải'),
            ],
            {},
            [dict(tk='112', no=1e9, co=0), dict(tk='4111', no=0, co=1e9)],
        ],
    )
    dh = lambda: ev("()=>KT.dauHieu('2026-08').map(x=>x.k.split('|')[0])")
    r = dh()
    ck('Mua xe, bán rượu, trả lãi cho cá nhân, quỹ thiên tai: đều được hỏi', set(r) >= {'truocba', 'ttdb', 'lai', 'pctt'}, r)
    ck('  quỹ thiên tai 0,02% tài sản, ít nhất 500 nghìn', ev("()=>KT.dauHieu('2026-08').find(x=>x.k.startsWith('pctt')).st") == 500000)
    ev("()=>{KT.ui.per={k:'month',y:2026,m:8,q:3};KT.ui.go('chot34');KT.ui.act.c34mo({dataset:{k:'thue'}})}")
    g.wait_for_timeout(100)
    n0 = g.locator('[data-a=c34bo]').count()
    g.locator('.l34', has_text='tiêu thụ đặc biệt').locator('[data-a=c34bo]').click()
    g.wait_for_timeout(80)
    ck('  bấm Không phát sinh thì không hỏi nữa', 'ttdb' not in dh() and g.locator('[data-a=c34bo]').count() == n0 - 1)
    ev('()=>KT.undo()')
    ck('  hoàn tác thì hỏi lại', 'ttdb' in dh())
    ev('()=>KT.ui.render()')
    g.locator('.l34', has_text='trước bạ').locator('[data-a=c34ghi]').click()
    g.click('[data-a=c34luu]')
    ck('  chưa có số tiền thì chưa ghi', g.locator('[data-a=c34luu]').count() == 1)
    g.fill('[data-g34=st]', '60.000.000')
    g.click('[data-a=c34luu]')
    g.wait_for_timeout(100)
    r = ev(
        '()=>{const l=KT.S.journal[KT.S.journal.length-1];return [l.no,l.co,l.st,l.ct,(KT.S.vdoc[KT.vdk(l.ct,l.ng)]||{kem:[]}).kem.map(k=>k.t)]}'
    )
    ck(
        '  nhập số tiền, bấm ghi: vào nguyên giá xe, kèm danh sách giấy tờ',
        r[0] == '2113' and r[1].startswith('333') and r[2] == 60000000 and len(r[4]) == 2 and 'truocba' not in dh(),
        r,
    )

    ev(
        MOI,
        [
            [
                VON,
                d('O', '2026-08-05', '2113', '112', 6e8, 'Mua xe tải'),
                d('B', '2026-08-06', '131', '33311', 1e6, 'Thuế GTGT bán hàng', dt='K1'),
            ],
            {},
            [],
        ],
    )
    ck('Mua xe trong tháng có thuế GTGT bán ra: vẫn hỏi lệ phí trước bạ', 'truocba' in dh(), dh())

    # 6b. hạn đóng bảo hiểm, tiền đóng trừ dần vào tháng cũ nhất
    r = ev("()=>['2025-06','2025-07','2026-09','2026-12'].map(m=>KT.tax.hanBH(m))")
    ck(
        'Hạn đóng BHXH: trước 07/2025 cuối tháng, từ 07/2025 cuối tháng sau',
        r == ['2025-06-30', '2025-09-01', '2026-11-02', '2027-02-01'],
        r,
    )
    NV = "()=>{KT.S.employees=[{code:'NV1',name:'Lê A',vao:'2026-01-01',luongCB:1e7,luongDongBH:1e7,tkChiPhi:'642',thueKieu:'luytien',thamGiaBH:true,npt:[]}];KT.touch(true);return KT.hr.bhMonth('2026-02').total}"
    LICH = '()=>KT.tax.calendar(2026,2026).filter(i=>/^bhxh:/.test(i.key)).slice(0,5).map(i=>[i.deadline,i.paidAmt>=i.amount*.95])'
    ev(MOI, [[VON], {}, []])
    mot = ev(NV)
    ev(
        "s=>{[['2026-02-25',1],['2026-04-25',1],['2026-05-25',1]].forEach((x,i)=>KT.S.journal.push({id:'bh'+i,ct:'BH'+i,ng:x[0],no:'3383',co:'112',st:s,dg:'Nộp BHXH'}));KT.touch(true)}",
        mot,
    )
    r = ev(LICH)
    ck(
        '  đóng ba lần cho năm tháng: ba tháng đầu coi là đã đóng, hai tháng sau còn thiếu',
        mot > 0 and [x[1] for x in r] == [True, True, True, False, False] and r[2][0] == '2026-05-04',
        (mot, r),
    )

    # 7. giấy tờ của bút toán tự lập
    ev("()=>{KT.setState(KT.buildDemo());KT.autoRunAll('2026-03');KT.touch(true)}")
    r = ev(
        "()=>KT.rep.dangKy('2026-03-01','2026-03-31').rows.filter(r=>r.auto).map(r=>[r.dg,(r.kem||[]).map(k=>[k.t,KT.nguon(k.t).nb===undefined?KT.nguon(k.t):KT.nguon(k.t)])])"
    )
    ck('Bút toán lương, khấu hao, thuế, kết chuyển tự lập đều có giấy tờ kèm', r and all(x[1] for x in r), r)
    N = 't=>{const n=KT.nguon(t);return [n.n||n.loai||n.k,n.mau&&n.mau.length]}'
    for t in (
        'Bảng thanh toán lương',
        'Bảng tính thuế TNDN tạm nộp quý',
        'Bảng tính kinh phí công đoàn',
        'Bảng tính thuế nhà thầu',
        'Bảng tính tiền chậm nộp',
        'Bảng tổng hợp thuế, phí phải nộp trong tháng',
        'Tờ khai 05/KK-TNCN',
        'Tờ khai thuế nhà thầu',
        'Tờ khai quyết toán thuế TNDN 03/TNDN',
    ):
        r = ev(N, t)
        ck(f'  {t}: nội bộ lập, có mẫu', r[0] == 'nb' and r[1], r)
    for t in (
        'Giấy nộp tiền vào ngân sách nhà nước',
        'Thông báo đóng quỹ phòng chống thiên tai',
        'Thông báo tiếp nhận tờ khai của cơ quan thuế',
        'Tờ khai hải quan',
    ):
        r = ev(N, t)
        ck(f'  {t}: bên ngoài cấp', r[0] == 'bn', r)
    r = ev("()=>['bt_nghia_vu','bt_tndn_quy','bt_kpcd','bt_nha_thau','bt_cham_nop'].map(k=>{const m=KT.mau.M[k];return [k,!!m]})")
    ck('  năm bảng tính mới có trong bộ mẫu', all(x[1] for x in r), r)

    # 8. bấm thật sáu bước với bảng của công ty nhỏ
    ev(
        "()=>{const S=KT.newState();S.accounts=KT.defaultAccounts();S.company.name='A';KT.setState(S);KT.ui.sub={};KT.ui.go('ps');KT.ui.act.paste()}"
    )
    g.fill('#impx', BANG)
    g.wait_for_timeout(400)
    g.click('#impnext')
    g.wait_for_timeout(250)
    ev('()=>{KT.ui.imp.step=3;KT.ui.render()}')
    g.wait_for_timeout(150)
    g.click('#impgo')
    g.wait_for_timeout(400)
    ev("()=>{KT.ui.per={k:'month',y:2026,m:3,q:1};KT.ui.go('dash')}")
    g.wait_for_timeout(150)
    g.click('[data-a=vc][data-v=chot]')
    g.wait_for_timeout(200)
    ck('Bấm việc “Chốt tháng, chốt năm” vào thẳng sáu bước', ev("()=>document.querySelectorAll('.b34>li').length") == 6)
    s0 = ev("()=>KT.buocChot('2026-03').B.map(b=>b.tt)")
    g.click('.d34[data-k=sai]') if ev("()=>!document.querySelector('.b34>li.mo .d34[data-k=sai]')") else None
    g.wait_for_timeout(80)
    k = g.locator('[data-a=c34sua]').count()
    [(g.locator('[data-a=c34sua]').first.click(), g.wait_for_timeout(150)) for _ in range(6) if g.locator('[data-a=c34sua]').count()]
    r = ev("()=>KT.buocChot('2026-03').B[1].tt")
    ck('Bước 2: bấm sửa theo đề xuất thì số chỗ sai giảm', k and r != s0[1], (s0[1], r))
    g.locator('[data-a=c34dung]').first.click()
    g.wait_for_timeout(120)
    r2 = ev("()=>KT.buocChot('2026-03').B[1].tt")
    ck('  bấm “Đã xem, đúng rồi” thì không nhắc nữa', r2 != r, (r, r2))
    truoc = ev(SO)
    n = ev("()=>KT.thuChot('2026-03').but.length")
    ev("()=>{KT.ui.act.c34mo({dataset:{k:'but'}})}")
    g.wait_for_timeout(80)
    g.click('[data-a=c34but]')
    g.wait_for_timeout(200)
    ev('()=>{KT.ui.closeModal&&KT.ui.closeModal()}')
    ck('Bước 4: ghi một lần, không còn bút toán chờ', n > 0 and ev("()=>KT.buocChot('2026-03').B[3].xong"))
    ev('()=>KT.undo()')
    ck('  một lần hoàn tác trả lại như cũ', ev(SO) == truoc)
    ev("()=>{KT.autoRunAll('2026-03');KT.ui.go('chot34')}")
    ev("()=>{KT.ui.sub.b34=null;KT.ui.act.c34mo({dataset:{k:'giay'}})}")
    g.wait_for_timeout(100)
    n0 = ev("()=>KT.buocChot('2026-03').B[4].thieuTu")
    c = g.locator('[data-c=c34kem]:not(:checked)')
    ck('Bước 5: có giấy của bút toán tự lập để đánh dấu', c.count() > 0)
    c.first.click()
    g.wait_for_timeout(100)
    ck('  đánh dấu có rồi thì giảm', ev("()=>KT.buocChot('2026-03').B[4].thieuTu") == n0 - 1)
    ev('()=>{KT.autoResync();KT.touch(true)}')
    ck('  tính lại sổ vẫn giữ dấu', ev("()=>KT.buocChot('2026-03').B[4].thieuTu") == n0 - 1)
    ev("()=>{KT.ui.act.c34mo({dataset:{k:'khoa'}})}")
    g.wait_for_timeout(80)
    g.click('.t34n [data-a=cpgo]')
    g.wait_for_timeout(120)
    t = g.inner_text('#modal')
    ck('Bước 6: hộp chốt nêu việc còn thiếu', 'Chốt' in t, t[:300])

    # 9. chốt từ màn Khóa sổ: tự ghi bút toán còn thiếu
    ev('()=>{KT.ui.closeModal()}')
    ev(MOI, [LAI, {}, []])
    ev("()=>{KT.ui.per={k:'month',y:2026,m:3,q:1};KT.ui.go('khoaso');KT.ui.act.cpgo({dataset:{k:'M:2026-03'}})}")
    g.wait_for_timeout(120)
    t = g.inner_text('#modal')
    ck('Chốt tháng khi chưa ghi bút toán cuối kỳ: có báo và có ô tự ghi', 'chưa ghi' in t and g.locator('#cpauto').is_checked(), t[:400])
    truoc = ev(SO)
    lock = g.locator('#modal input[type=checkbox]')
    [x.check() for x in lock.all()]
    g.click('#modal .btn.pri')
    g.wait_for_timeout(200)
    r = ev("()=>[KT.S.journal.filter(l=>/^auto-(tndnq|kc)/.test(l.tag||'')).length,KT.S.lockedUntil,Object.keys(KT.S.closes||{})]")
    ck('  chốt xong: đã trích thuế, kết chuyển và khóa', r[0] > 2 and r[1] == '2026-03-31' and 'M:2026-03' in r[2], r)
    ck('  bước 6 của tháng đó báo đã khóa', ev("()=>KT.buocChot('2026-03').B[5].xong"))
    ev('()=>KT.undo()')
    ck('  một lần hoàn tác trả lại như cũ', ev(SO) == truoc, ev('()=>[KT.S.journal.length,KT.S.lockedUntil]'))
    ev("()=>{KT.S.lockedUntil='2026-03-31';KT.touch(true);KT.autoRunAll('2026-06')}")
    ck('Kỳ đã khóa: ghi bút toán cuối kỳ không chạm tới', ev("()=>KT.S.journal.filter(l=>l.tag&&l.ng<='2026-03-31').length") == 0)

    ev("()=>{KT.S.lockedUntil='2026-03-31';KT.touch(true);KT.ui.per={k:'year',y:2026,m:12,q:4};KT.ui.go('viec')}")
    g.click('[data-a=vc][data-v=chot]')
    g.wait_for_timeout(120)
    ck(
        'Vào việc Chốt tháng từ kỳ cả năm: mở tháng đầu tiên chưa khóa',
        'Chốt tháng 04/2026' in g.inner_text('#page h1'),
        g.inner_text('#page h1'),
    )
    g.click('.th34 [data-m="2026-08"]')
    g.wait_for_timeout(100)
    ck('  bấm tháng khác trên dãy tháng', 'Chốt tháng 08/2026' in g.inner_text('#page h1') and '✓ T3' in g.inner_text('.th34'))

    # 10. tiền chậm nộp
    ev(
        MOI,
        [
            [
                VON,
                d('B', '2026-02-10', '131', '5111', 1e8, 'Bán', dt='K1'),
                d('B', '2026-02-10', '131', '33311', 1e7, 'Thuế', dt='K1', gt=1e8, thue='10', hd='1'),
            ],
            {},
            [],
        ],
    )
    r = ev('()=>[KT.chamNop34(),KT.d.today()]')
    x = [c for c in r[0] if 'GTGT' in c['t']]
    ck(
        'Chưa nộp GTGT tháng 2: ước tiền chậm nộp 0,03% một ngày',
        len(x) == 1 and x[0]['no'] == 1e7 and x[0]['tien'] == round(1e7 * 0.0003 * x[0]['ngay']) > 0,
        x,
    )
    ev("()=>{KT.S.journal.push({id:'n1',ct:'N',ng:'2026-03-18',no:'33311',co:'112',st:1e7,dg:'Nộp thuế GTGT tháng 2'});KT.touch(true)}")
    ck('  nộp rồi thì thôi báo', not [c for c in ev('()=>KT.chamNop34()') if 'GTGT' in c['t']])

    # 11. chế độ khác, điện thoại
    ev(MOI, [LAI, {'cheDo': {'2020': '152'}}, []])
    ev("()=>{KT.ui.per={k:'month',y:2026,m:3,q:1};KT.ui.go('chot34');KT.ui.act.c34mo({dataset:{k:'thue'}})}")
    r = ev("()=>[KT.thuChot('2026-03').but.length,KT.auto.citQuarter('2026-Q1').lines.length]")
    ck(
        'Hộ kinh doanh: không trích TNDN, chỉ đường sang thuế hộ kinh doanh',
        r[1] == 0 and g.locator('.t34n [data-id=thuehk]').count() == 1,
        r,
    )
    ev("()=>{KT.setState(KT.buildDemo());KT.touch(true);KT.ui.sub={};KT.ui.per={k:'month',y:2026,m:9,q:3}}")
    g.set_viewport_size({'width': 390, 'height': 844})
    tran = []
    for k in ('thieu', 'sai', 'thue', 'but', 'giay', 'khoa'):
        ev("k=>{KT.ui.sub.b34={ym:'2026-09',k};KT.ui.go('chot34')}", k)
        g.wait_for_timeout(60)
        w = ev('()=>document.documentElement.scrollWidth')
        w > 391 and tran.append((k, w))
    ck('Điện thoại: sáu bước không tràn ngang', not tran, tran)
    ck('Không lỗi khi chạy', not loi, loi[:5])
    b.close()
print(f'\n{sum(kq)}/{len(kq)} đạt')
