"""Kiểm tra toàn diện: tính lại sổ độc lập bằng Python rồi so với phần mềm; mọi tài khoản đều vào báo cáo ở bốn chế độ;
khóa sổ, hoàn tác, đóng năm, tải lại trang; miễn thuế TNDN 3 năm đầu."""

import pathlib, random, calendar, datetime
from playwright.sync_api import sync_playwright

F = pathlib.Path(__file__).resolve().parent.parent / 'KeToanPS.html'
kq = []


def ck(t, ok, ct=''):
    kq.append(bool(ok))
    print(('ĐẠT  ' if ok else 'HỎNG ') + t + ('' if ok else f'\n     phần mềm: {ct}'))


MOI = "([J,O,c])=>{const S=KT.newState();S.accounts=KT.defaultAccounts();S.company.fyStart='2026-01-01';Object.assign(S.company,c||{});S.partners=['K1','K2','K3','N1','N2','N3','NH'].map(x=>({code:x,name:x,type:x[0]==='K'?'KH':'NCC'}));S.opening=O;J.forEach((l,i)=>S.journal.push(Object.assign({id:'j'+i,dg:'x'},l)));KT.setState(S);KT.ui.sub={}}"


def ngau_nhien(hat):
    R = random.Random(hat)
    J = []
    n = 0
    for m in range(1, 13):
        for _ in range(12):
            n += 1
            ng = f'2026-{m:02d}-{R.randint(1, 28):02d}'
            k = R.choice(['ban', 'mua', 'chi', 'thu', 'tra', 'luong', 'ts', 'vay', 'ck', 'khac'])
            a = R.randint(1, 90) * 10**6
            t = R.choice([8, 10])
            kh = 'K%d' % R.randint(1, 3)
            nc = 'N%d' % R.randint(1, 3)
            ct = f'CT{n:04d}'
            add = lambda no, co, st, **x: J.append(dict(ct=ct, ng=ng, no=no, co=co, st=round(st), **x))
            hd = dict(hd=str(n), kh='K26', nhd=ng, thue=str(t))
            if k == 'ban':
                add('131', '5111', a, dt=kh)
                add('131', '33311', a * t / 100, dt=kh, gt=a, **hd)
                add('632', '1561', a * 0.7)
            if k == 'mua':
                add('1561', '331', a, dt=nc)
                add('1331', '331', a * t / 100, dt=nc, gt=a, **hd)
            if k == 'chi':
                add(R.choice(['6421', '6417', '6277', '635', '811']), '112', a / 20)
            if k == 'thu':
                add(R.choice(['111', '112']), '131', a / 2, dt=kh)
            if k == 'tra':
                add('331', '112', a / 2, dt=nc)
            if k == 'luong':
                add('6421', '334', a / 5)
                add('334', '111', a / 6)
            if k == 'ts':
                add('2112', '331', a, dt=nc)
                add('1332', '331', a * 0.1, dt=nc, gt=a, **dict(hd, thue='10'))
            if k == 'vay':
                add('112', '3411', a, dt='NH')
            if k == 'ck':
                add('5211', '131', a / 30, dt=kh)
            if k == 'khac':
                add('112', R.choice(['515', '711']), a / 40)
    O = [
        dict(tk='111', no=3e8, co=0),
        dict(tk='112', no=5e9, co=0),
        dict(tk='1561', no=4e9, co=0),
        dict(tk='131', no=2e8, co=0, dt='K1'),
        dict(tk='131', no=0, co=5e7, dt='K2'),
        dict(tk='331', no=0, co=3e8, dt='N1'),
        dict(tk='331', no=2e7, co=0, dt='N2'),
        dict(tk='4111', no=0, co=9.17e9),
    ]
    return J, O


def tinh_lai(ev):
    """tính số dư, phát sinh bằng Python từ các dòng sổ, so với từng báo cáo ở 12 tháng, 4 quý, cả năm và một khoảng lẻ"""
    x = ev(
        "()=>({J:KT.compute().lines.map(l=>({d:l.date,no:l.no,co:l.co,st:l.amt,pt:l.pt||''})),O:KT.S.opening.map(o=>[String(o.tk),KT.num(o.no)-KT.num(o.co),o.dt||''])})"
    )
    J, O = x['J'], x['O']
    loi = []
    so = lambda t, a, b: abs((a or 0) - b) > 1 and loi.append(f'{t}: {a} / {b}')
    truoc = lambda a: (datetime.date.fromisoformat(a) - datetime.timedelta(1)).isoformat()
    bal = lambda tk, d, q=None: (
        sum(v for t, v, p in O if t.startswith(tk) and q in (None, p))
        + sum(j['st'] * (j['no'].startswith(tk) - j['co'].startswith(tk)) for j in J if j['d'] <= d and q in (None, j['pt']))
    )

    def mov(tk, a, b):
        return sum(
            j['st'] * (j['no'].startswith(tk) - j['co'].startswith(tk))
            for j in J
            if a <= j['d'] <= b and '911' not in (j['no'], j['co']) and not (j['no'].startswith('511') and j['co'].startswith('521'))
        )

    cuoi = lambda m: f'2026-{m:02d}-{calendar.monthrange(2026, m)[1]}'
    K = (
        [(f'2026-{m:02d}-01', cuoi(m)) for m in range(1, 13)]
        + [(f'2026-{q * 3 - 2:02d}-01', cuoi(q * 3)) for q in range(1, 5)]
        + [('2026-01-01', '2026-12-31'), ('2026-02-10', '2026-07-15')]
    )
    gop = {}
    P = {j['pt'] for j in J} | {o[2] for o in O}
    for a, b in K:
        r = ev(
            "([a,b])=>{const R=KT.rep,t=r=>r.rows[r.rows.length-1],c=R.b03(a,b).cur;delete c.det;return {b1:R.b01(b).cur,b2:R.b02(a,b).cur,b3:c,cd:R.cdps(a,b).rows.filter(r=>r.tk).map(r=>[r.tk,r.on-r.oc,r.pn,r.pc,r.cn-r.cc]),n:['131','331'].map(k=>[k,R.congNo(k,a,b).rows.map(r=>[r.pt,r.cn-r.cc]),t(R.aging(k,b)).tot]),x:R.nxt(a,b).T.cv}}",
            [a, b],
        )
        gop[a, b] = r
        for tk, o, n, c, cl in r['cd']:
            so(f'{b} đầu {tk}', o, bal(tk, truoc(a)))
            so(f'{b} cuối {tk}', cl, bal(tk, b))
            so(f'{b} nợ {tk}', n, sum(j['st'] for j in J if a <= j['d'] <= b and j['no'].startswith(tk)))
            so(f'{b} có {tk}', c, sum(j['st'] for j in J if a <= j['d'] <= b and j['co'].startswith(tk)))
        v, w, c = r['b2'], r['b1'], r['b3']
        ln = -sum(mov(k, a, b) for k in ('511', '521', '515', '711', '632', '635', '641', '642', '811'))
        so(f'{b} B02.01', v['1'], -mov('511', a, b))
        so(f'{b} B02.50', v['50'], ln)
        so(f'{b} B02.60', v['60'], ln - mov('821', a, b))
        so(f'{b} B01 cân', w['280'], w['440'])
        tien = lambda d: sum(bal(k, d) for k in ('111', '112', '113'))
        so(f'{b} B01.110', w['110'], tien(b))
        so(f'{b} B03.60', c['60'], tien(truoc(a)))
        so(f'{b} B03.70', c['70'], tien(b))
        for tk, no, co in (('131', '131', '312'), ('331', '132', '311')):
            so(f'{b} dư Nợ {tk}', w[no], sum(max(0, bal(tk, b, q)) for q in P))
            so(f'{b} dư Có {tk}', w[co], sum(max(0, -bal(tk, b, q)) for q in P))
        for tk, ds, tuoi in r['n']:
            [so(f'{b} công nợ {tk} {q}', cl, bal(tk, b, q)) for q, cl in ds if q and q[0] != '(']
            so(f'{b} tuổi nợ {tk}', tuoi, bal(tk, b) * (1 if tk == '131' else -1))
        so(f'{b} tồn kho', r['x'], sum(bal(k, b) for k in ('152', '153', '155', '156')))
    nam = gop['2026-01-01', '2026-12-31']
    for bc in ('b2', 'b3'):
        for m, v in nam[bc].items():
            if isinstance(v, (int, float)) and not (bc == 'b3' and m in ('60', '61', '70', 'chk')):
                so(f'{bc}.{m} 12 tháng', sum(gop[k][bc][m] for k in K[:12]), v)
                so(f'{bc}.{m} 4 quý', sum(gop[k][bc][m] for k in K[12:16]), v)
    s = ev("()=>KT.tax.vatSeries(KT.compute().last).map(r=>[r.per.from,r.per.to,r.v[24],r.v[35],r.v[36],r.v[22],r.v[40],r.v[43]])")
    for i, (a, b, vao, ra, v36, v22, v40, v43) in enumerate(s):
        so(f'{a} GTGT ra', ra, sum(j['st'] for j in J if a <= j['d'] <= b and j['co'].startswith('3331')))
        so(f'{a} GTGT vào', vao, sum(j['st'] for j in J if a <= j['d'] <= b and j['no'].startswith('133')))
        so(f'{a} [43]-[40]', v43 - v40, v22 - v36)
        i and so(f'{a} [22]', v22, s[i - 1][7])
    return loi


SO = "()=>KT.S.journal.map(l=>[l.ct,KT.d.parse(l.ng),l.no,l.co,l.st,l.dg,l.tag||''].join('|')).sort().join('\\n')"
TT = "()=>JSON.stringify([KT.S.journal,KT.S.opening,KT.S.partners,KT.S.items,KT.S.employees,KT.S.payroll,KT.S.assets,KT.S.prepaids,KT.S.orders,KT.S.company,KT.S.filings||{},KT.S.legal,KT.S.accounts,KT.S.closes||{},KT.S.lockedUntil||''])"
with sync_playwright() as p:
    b = p.chromium.launch()
    g = b.new_page(viewport={'width': 1360, 'height': 900})
    loi = []
    g.on('pageerror', lambda e: loi.append(str(e)))
    g.goto(F.as_uri())
    g.wait_for_timeout(700)
    ev = g.evaluate
    # 1. tính lại độc lập
    ev("()=>{KT.setState(KT.buildDemo());KT.touch(true)}")
    r = tinh_lai(ev)
    ck('Dữ liệu mẫu: sổ, báo cáo, tờ khai GTGT khớp số tính độc lập ở 18 kỳ', not r, r[:6])
    for h in (1, 2, 3):
        J, O = ngau_nhien(h)
        ev(MOI, [J, O, {'kyGTGT': 'quy' if h == 2 else 'thang', 'doanhThuNamTruoc': 4e9, 'ngayDangKy': '2020-01-01'}])
        r = tinh_lai(ev)
        ck(f'Công ty ngẫu nhiên {h}: khớp số tính độc lập', not r, r[:6])
        ev("()=>{KT.autoRunAll()}")
        r = tinh_lai(ev)
        du = ev(
            "()=>['511','515','711','521','632','635','641','642','811','821','911','621','622','627'].filter(k=>Math.abs(KT.compute().bal(k,'2026-12-31'))>1)"
        )
        ck('  chạy bút toán cuối kỳ: vẫn khớp, tài khoản doanh thu chi phí về 0', not r and not du, (r[:6], du))
        ck('  chạy lại lần nữa không sinh thêm, không đổi số', ev("()=>[KT.autoRunAll().length,KT.autoResync().length]") == [0, 0])
    # 2. mọi tài khoản, bốn chế độ
    for cd in ('99', '133', '58', '152'):
        r = ev(
            """cd=>{const out=[],A=KT.defaultAccounts().filter(a=>a.type!=='P');const mk=(j,o)=>{const S=KT.newState();S.accounts=KT.defaultAccounts();S.company.cheDo={2020:cd};S.company.fyStart='2026-01-01';S.opening=o||[];j.forEach((l,i)=>S.journal.push(Object.assign({id:'j'+i,dg:'x'},l)));KT.setState(S)};
          const xet=t=>{const R=KT.rep,B=cd==='133'?'b01a':cd==='58'?'b01s':'b01';if(Math.abs(R[B]('2026-12-31').diff)>.5||Math.abs(R.b03('2026-01-01','2026-12-31').diff)>.5||!R.cdps('2026-01-01','2026-12-31').ok)out.push(t)};
          for(const a of A){if(a.code!=='4111'){mk([],[{tk:a.code,no:1e6,co:0},{tk:'4111',no:0,co:1e6}]);xet('dư Nợ '+a.code)}if(!/^112/.test(a.code)){mk([],[{tk:a.code,no:0,co:1e6},{tk:'112',no:1e6,co:0}]);xet('dư Có '+a.code);mk([{ct:'A',ng:'2026-03-05',no:a.code,co:'112',st:7e5}]);xet('chi '+a.code);mk([{ct:'A',ng:'2026-03-05',no:'112',co:a.code,st:7e5}]);xet('thu '+a.code)}}return out}""",
            cd,
        )
        ck(f'Thông tư {cd}: tài khoản nào cũng lên đủ báo cáo, hai bên cân', not r, r[:8])
    # 3. tải lại trang không tự đổi số
    ev("()=>{KT.setState(KT.buildDemo());KT.touch(true)}")
    g.wait_for_timeout(2000)
    a = ev(SO)
    r = []
    for _ in range(2):
        g.reload()
        g.wait_for_timeout(1500)
        r.append(ev(SO) == a)
    ck('Tải lại trang nhiều lần: sổ giữ nguyên từng dòng', all(r), r)
    ck(
        'Nạp dữ liệu khác không dùng lại kết quả tính cũ',
        ev(
            "()=>{KT.compute();const S=KT.S;KT.S=KT.newState();const n=KT.compute().lines.length;KT.S=S;return [n,KT.compute().lines.length>0]}"
        )
        == [0, True],
    )
    # 4. khóa sổ
    KH = "()=>JSON.stringify([KT.S.journal.filter(l=>(KT.d.parse(l.ng)||'9')<='2026-06-30').map(l=>[l.ct,KT.d.parse(l.ng),l.no,l.co,String(l.st),l.dg]).sort(),KT.S.opening.filter(o=>KT.num(o.no)||KT.num(o.co))])"
    ev("()=>{KT.setState(KT.buildDemo());KT.S.lockedUntil='2026-06-30';KT.touch(true);KT.ui.sub={};KT.ui.go('ps')}")
    k0 = ev(KH)
    for t, js in (
        ('xóa dòng', "KT.S.journal.splice(KT.S.journal.findIndex(l=>KT.d.parse(l.ng)<='2026-03-31'),1)"),
        ('sửa số tiền', "KT.S.journal.find(l=>KT.d.parse(l.ng)<='2026-03-31').st=1"),
        ('dời ngày', "KT.S.journal.find(l=>KT.d.parse(l.ng)<='2026-03-31').ng='2026-09-01'"),
        ('thêm dòng', "KT.S.journal.push({id:'q',ct:'Q',ng:'2026-02-02',no:'642',co:'111',st:5,dg:'x'})"),
        ('sửa đầu kỳ', "KT.S.opening.push({tk:'111',no:5,co:0})"),
    ):
        ev("()=>{" + js + ";KT.touch(true)}")
        ck(f'Kỳ đã khóa: {t} thì giữ nguyên', ev(KH) == k0)
    ev(
        "()=>{KT.ui.per={k:'month',y:2026,m:3,q:1};KT.ui.go('chk');KT.ui.act.clrdata&&KT.ui.act.clrdata();const b=document.querySelector('#modal [data-a=clrgo]');if(b){b.click();const o=document.querySelector('#modal [data-a=ok]');if(o)o.click()}}"
    )
    ck('Kỳ đã khóa: nút xóa dữ liệu không chạm tới', ev(KH) == k0)
    ev("()=>{KT.S.journal.push({id:'m1',ct:'M1',ng:'2026-09-09',no:'6428',co:'111',st:1000,dg:'x'});KT.touch(true)}")
    ck('Kỳ chưa khóa vẫn ghi được', ev("()=>KT.S.journal.some(l=>l.id==='m1')"))
    ev("()=>{KT.ui.chg.lock({dataset:{},value:''});KT.S.journal.find(l=>KT.d.parse(l.ng)<='2026-03-31').dg='đã sửa';KT.touch(true)}")
    ck('Mở khóa thì sửa được', ev("()=>KT.S.journal.some(l=>l.dg==='đã sửa')"))
    # 5. đóng năm, hoàn tác
    B1 = "d=>{const v=KT.rep.b01(d).cur;return [280,440,131,311,141,420].map(k=>v[k])}"
    for luu in (False, True):
        ev("()=>{KT.setState(KT.buildDemo());KT.ui.sub={};KT.ui.go('khoaso')}")
        dau = ev(TT)
        x = ev(B1, '2026-12-31')
        ev("a=>{KT.snapshot();KT.closeYear(2026,{lock:true,archive:a});KT.touch(true);KT.ui.render()}", luu)
        y = ev(B1, '2027-01-01')
        ck('Đóng năm' + (', chuyển lưu trữ' if luu else '') + ': số dư sang năm sau y nguyên', x == y, (x, y))
        ev("()=>KT.undo()")
        ck('  hoàn tác một bước là về như cũ', ev(TT) == dau)
    ev("()=>{KT.setState(KT.buildDemo());KT.ui.sub={dm:'dt'};KT.ui.go('dm_dt')}")
    dau = ev(TT)
    g.click('#page [data-a=dmdel] >> nth=0')
    g.click('#modal [data-a=ok]')
    g.wait_for_timeout(80)
    khac = ev(TT) != dau
    ev("()=>KT.undo()")
    ck('Xóa nhầm khách hàng: hoàn tác được', khac and ev(TT) == dau)
    # 6. thuế TNDN
    lai = [dict(ct='A', ng='2026-03-01', no='112', co='5111', st=4 * 10**9), dict(ct='B', ng='2026-03-02', no='6421', co='112', st=10**9)]
    T = "y=>{const c=KT.tax.cit(y);return [c.v.C8,c.v.mien3,c.v.C12,c.q[3].cum,KT.auto.citExpense(y).lines.map(l=>[l.no,l.co,l.st])]}"
    ev(MOI, [lai, [], dict(ngayDangKy='2025-05-10', doanhThuNamTruoc=2e9)])
    r = ev("()=>[2024,2025,2027,2028].map(y=>KT.tax.mien3(y).ap)")
    ck('Miễn 3 năm: cấp giấy 2025 thì 2025 đến 2027', r == [False, True, True, False], r)
    c = ev(T, 2026)
    ev("()=>{KT.ui.per={k:'year',y:2026,m:12,q:4};KT.ui.go('tndn')}")
    ck('  chưa xác nhận thì chưa miễn, có hỏi', c[1] == 0 and c[2] > 0 and 'Kiểm tra điều kiện' in g.inner_text('#page'), c)
    g.click('[data-a=m3mo]')
    g.click('[data-a=m3luu][data-ok="1"]')
    ck('  chưa tích đủ điều kiện thì không áp', ev("()=>!KT.S.company.mien3"))
    [x.check() for x in g.locator('.m3dk').all()]
    g.click('[data-a=m3luu][data-ok="1"]')
    g.wait_for_timeout(80)
    c = ev(T, 2026)
    ck('  xác nhận đủ: thuế phải nộp và tạm nộp bằng 0', c[1:] == [c[0], 0, 0, []] and c[0] > 0, c)
    ev("()=>{KT.S.filings['tndn:2026']={KM:'500000000'};KT.touch(true)}")
    c = ev(T, 2026)
    ck('  thu nhập không được ưu đãi vẫn chịu 20%, giảm 30%', c[2] == round(5e8 * 0.2 * 0.7), c)
    ev(MOI, [lai, [], dict(ngayDangKy='2022-05-10', doanhThuNamTruoc=2e9)])
    ck('  cấp giấy 2022: hết thời gian miễn', not ev("()=>[2025,2026].some(y=>KT.tax.mien3(y).ap)"))
    th = ev("()=>KT.tax.cit(2026).v.C12")
    ev(
        MOI,
        [lai + [dict(ct='T', ng='2026-06-30', no='8211', co='3334', st=10**8)], [], dict(ngayDangKy='2022-05-10', doanhThuNamTruoc=2e9)],
    )
    c = ev(T, 2026)
    ck('Đã ghi tay một phần chi phí thuế TNDN: chỉ ghi bổ sung phần còn thiếu', c[4] == [['8211', '3334', th - 10**8]], (c, th))
    ev("()=>{KT.setState(KT.buildDemo())}")
    r = ev(
        "()=>{const r=KT.rep.donHang('2026-01-01','2026-12-31').rows.filter(x=>x._cls!=='tot'),L=KT.compute();return ['621','622','627'].map(a=>[Math.round(r.reduce((s,x)=>s+x['c'+a],0)),Math.round(L.lines.filter(l=>l.co.startsWith(a)&&l.no.startsWith('154')&&l.dh).reduce((s,l)=>s+l.amt,0))])}"
    )
    ck('Kết quả theo đơn hàng: có đủ chi phí 621, 622, 627', all(x == y and x > 0 for x, y in r), r)
    ck('Không lỗi khi chạy', not loi, loi)
    b.close()
print(f'\n{sum(kq)}/{len(kq)} đạt')
