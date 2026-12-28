"""Tính tay nguyên lý kế toán và mức thuế rồi so với phần mềm. Số kỳ vọng tính bằng Python, không lấy từ phần mềm.
Chạy: python3 kiem_nguyen_ly.py"""

import sys, pathlib
from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).resolve().parent.parent / 'KeToanPS.html'
kq = []


def ck(ten, co, dung):
    ok = co == dung
    kq.append(ok)
    print(('ĐẠT  ' if ok else 'HỎNG ') + ten + ('' if ok else f'\n     phần mềm: {co}\n     tính tay: {dung}'))


R = lambda x: int(x + 0.5)


def J(ng, no, co, st=0, **k):
    return dict(ct=k.pop('ct', 'C' + ng[5:] + no + co), ng=ng, no=no, co=co, st=st, dg=k.pop('dg', 'x'), **k)


with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--no-sandbox'])
    g = b.new_page()
    loi = []
    g.on('pageerror', lambda e: loi.append(str(e)))
    g.goto(f'file://{HERE}')
    g.wait_for_timeout(600)

    def nap(j, co=None, **k):
        g.evaluate(
            "([j,c,k])=>{const S=KT.newState();S.accounts=KT.defaultAccounts();S.company.fyStart='2026-01-01';Object.assign(S.company,c);Object.assign(S,k);j.forEach((l,i)=>{l.id='i'+i});S.journal=j;KT.setState(S);KT.touch(true)}",
            [j, co or {}, k],
        )

    ev = g.evaluate
    # 1. giá xuất kho: tồn 10 x 100.000; nhập 20 x 130.000; xuất 15; nhập 10 x 160.000; xuất 10
    kho = [
        J('2026-01-02', '156', '4111', 1000000, vt='A', sl=10),
        J('2026-01-05', '156', '331', 2600000, vt='A', sl=20),
        J('2026-01-10', '632', '156', vt='A', sl=15),
        J('2026-01-20', '156', '331', 1600000, vt='A', sl=10),
        J('2026-01-25', '632', '156', vt='A', sl=10),
    ]
    vt = [dict(code='A', name='Hàng A', dvt='cái', tk='156')]
    dd = 3600000 / 30
    con = 3600000 - R(15 * dd) + 1600000
    for m, x in (
        ('bqgq', [R(15 * 5200000 / 40), R(10 * 5200000 / 40)]),
        ('bqdd', [R(15 * dd), R(10 * con / 25)]),
        ('fifo', [1000000 + 5 * 130000, 10 * 130000]),
    ):
        nap(kho, {'phuongPhapGia': m}, items=vt)
        r = ev("()=>[KT.compute().lines.filter(l=>l.no==='632').map(l=>l.amt),KT.compute().bal('156','2026-01-31')]")
        ck(f'Giá xuất kho {m}, tồn = nhập trừ xuất', r, [x, 5200000 - sum(x)])
    # 2. khấu hao, phân bổ: tổng đúng nguyên giá
    nap(
        [],
        assets=[
            dict(code='T1', name='Máy', nguyenGia=100000000, thang=36, batDau='2026-01-15', nhom='2112', tkChiPhi='6424'),
            dict(code='T2', name='PM', nguyenGia=50000001, thang=7, batDau='2026-01-15', nhom='213', tkChiPhi='6424'),
        ],
        prepaids=[dict(code='P', name='CCDC', gia=10000000, thang=7, tu='2026-01-01', tkChiPhi='6423')],
    )
    r = ev(
        "()=>{const t={},n={};for(let y=2026;y<2030;y++)for(let m=1;m<13;m++){const k=y+'-'+String(m).padStart(2,'0');for(const l of [...KT.auto.depreciation(k).lines,...KT.auto.prepaid(k).lines]){t[l.co]=(t[l.co]||0)+l.st;n[l.co]=(n[l.co]||0)+1}}return [t,n,KT.auto.depreciation('2026-01').lines.length]}"
    )
    ck(
        'Khấu hao, phân bổ: đủ nguyên giá, đủ số kỳ, bắt đầu tháng kế tiếp',
        r,
        [{'2141': 100000000, '2143': 50000001, '242': 10000000}, {'2141': 36, '2143': 7, '242': 7}, 0],
    )
    # 3. một kỳ đầy đủ: bán, giảm trừ, giá vốn, chi phí → 911 → 421; B02 khớp sổ; B03 khớp tiền
    ky = [
        J('2026-01-02', '112', '4111', 500000000),
        J('2026-01-05', '156', '331', 200000000, dt='NCC'),
        J('2026-01-05', '1331', '331', 20000000, dt='NCC', hd='1', kh='K', nhd='2026-01-05', thue='10', gt=200000000, ct='M1'),
        J('2026-01-08', '331', '112', 220000000, dt='NCC'),
        J('2026-01-10', '131', '5111', 300000000, dt='KH', ct='H1', dtgt=1),
        J('2026-01-10', '131', '33311', 30000000, dt='KH', ct='H1', hd='2', kh='K', nhd='2026-01-10', thue='10', gt=300000000),
        J('2026-01-12', '5211', '131', 10000000, dt='KH'),
        J('2026-01-10', '632', '156', 150000000),
        J('2026-01-15', '112', '131', 200000000, dt='KH'),
        J('2026-01-20', '6421', '112', 25000000),
        J('2026-01-20', '6417', '112', 5000000),
        J('2026-01-21', '112', '515', 1000000),
        J('2026-01-22', '6351', '112', 2000000),
        J('2026-01-23', '211', '331', 60000000, dt='TS'),
        J('2026-01-23', '1332', '331', 6000000, dt='TS', hd='3', kh='K', nhd='2026-01-23', thue='10', gt=60000000, ct='M3'),
        J('2026-01-24', '331', '112', 66000000, dt='TS'),
        J('2026-01-25', '112', '711', 3000000, dg='Tiền phạt vi phạm hợp đồng'),
        J('2026-01-26', '112', '711', 7000000, dg='Thanh lý máy cũ'),
    ]
    ky[4].pop('dtgt')
    nap(ky, partners=[dict(code=c, name=c, type=t) for c, t in (('NCC', 'NCC'), ('TS', 'NCC'), ('KH', 'KH'))])
    lai = 300 - 10 - 150 - 25 - 5 + 1 - 2 + 3 + 7
    x = ev(
        "()=>{const v=KT.rep.b02('2026-01-01','2026-01-31').cur,o=[1,2,10,11,20,50].map(k=>v[k]/1e6);const A=KT.auto,r=A.closing('2026-01-01','2026-01-31','t');A.apply(r.tag,r.lines);KT.touch(true);const L=KT.compute(),w=KT.rep.b02('2026-01-01','2026-01-31').cur;return [o,[1,2,10,11,20,50].map(k=>w[k]/1e6),['511','521','515','711','632','635','641','642','911'].map(a=>L.bal(a,'2026-01-31')),-L.bal('421','2026-01-31')/1e6,KT.rep.b01('2026-01-31').diff]}"
    )
    B = [300, 10, 290, 150, 140, lai]
    ck('Kết chuyển 911: B02 không đổi, doanh thu chi phí về 0, lãi vào 421, B01 cân', x, [B, B, [0] * 9, lai, 0])
    x = ev("()=>{const v=KT.rep.b03('2026-01-01','2026-01-31').cur;return [[1,2,4,6,7,21,22,27,31,50,60,70].map(k=>v[k]/1e6),v.chk/1e6]}")
    cuoi = 500 - 220 + 200 - 25 - 5 + 1 - 2 - 66 + 3 + 7
    ck(
        'B03: mua TSCĐ vào mã 21, phạt vào mã 06, thanh lý vào mã 22, tiền cuối kỳ khớp sổ',
        x,
        [[200, -250, -2, 3, 0, -66, 7, 1, 500, cuoi, 0, cuoi], cuoi],
    )
    x = ev(
        "()=>{const v=KT.tax.vatSeries('2026-01-31')[0].v,A=KT.auto,r=A.vatOffset('2026-01');A.apply(r.tag,r.lines);KT.touch(true);const L=KT.compute();return [v[25],v[35],v[40],L.bal('133','2026-01-31'),-L.bal('3331','2026-01-31')]}"
    )
    ck('GTGT: ra 30 vào 26, nộp 4; 133 hết, 3331 còn 4', [i / 1e6 for i in x], [26, 30, 4, 0, 4])
    # 4. thuế đầu vào không đủ điều kiện không được bù trừ
    mua = lambda ct, gt, tm=True, ng='2026-02-03': [
        J(ng, '1561', '111' if tm else '112', gt, ct=ct, dt='N'),
        J(ng, '1331', '111' if tm else '112', gt // 10, ct=ct, dt='N', hd=ct, kh='K', nhd=ng, thue='10', gt=gt),
    ]
    ra = [
        J('2026-02-01', '112', '4111', 9e7),
        J('2026-02-01', '111', '4111', 9e7),
        J('2026-02-02', '131', '5111', 5e7, dt='H'),
        J('2026-02-02', '131', '33311', 5e6, dt='H', hd='9', kh='K', nhd='2026-02-02', thue='10', gt=5e7),
    ]
    nap(
        ra
        + mua('a', 3000000)
        + mua('b', 2000000)
        + mua('c', 4000000, ng='2026-02-04')
        + mua('d', 10000000, ng='2026-02-05')
        + mua('e', 20000000, tm=False),
        partners=[dict(code='N', name='N', type='NCC'), dict(code='H', name='H', type='KH')],
    )
    x = ev(
        "()=>{const v=KT.tax.vatSeries('2026-02-28').find(r=>r.per.key==='2026-02').v;return [v[24],v[25],KT.auto.vatOffset('2026-02').lines.reduce((s,l)=>s+l.st,0)]}"
    )
    ck('Tiền mặt từ 5 triệu (một hóa đơn, hoặc cộng trong ngày) không khấu trừ, không bù trừ', x, [3900000, 2400000, 2400000])

    # 5. lương, BHXH, TNCN
    def bieu(t):
        s = 0
        d = 0
        for c, r in ((10e6, 0.05), (30e6, 0.1), (60e6, 0.2), (100e6, 0.3), (9e18, 0.35)):
            s += max(0, min(t, c) - d) * r
            d = c
        return R(s)

    for lg_, npt in ((20e6, 0), (30e6, 1), (80e6, 0), (200e6, 2)):
        y = ev(
            "([l,n])=>{const e={code:'N',name:'N',luongCB:l,vao:'2025-01-01',thamGiaBH:true,npt:Array.from({length:n},()=>({tu:'2025-01-01'})),soNPT:n,nguoiPT:n};const L=KT.hr.legalAt('2026-08'),r=KT.hr.calcEmp(e,'2026-08',{},26);return {cs:L.luongCoSo,vung:L.luongTT,b:r.bhNLD,d:r.bhNSD,t:r.tncn,gc:r.giamTruGC,tt:r.tntt}}",
            [lg_, npt],
        )
        a, t = min(lg_, 20 * 2530000), min(lg_, 20 * y['vung'])
        bh = R(a * 0.08) + R(a * 0.015) + R(t * 0.01)
        ds = R(a * 0.175) + R(a * 0.03) + R(t * 0.01)
        ck(
            f'Lương {lg_ / 1e6:.0f} triệu: BH người lao động, doanh nghiệp, TNCN',
            [y['cs'], y['b'], y['d'], y['tt'], y['t']],
            [2530000, bh, ds, max(0, lg_ - bh - y['gc']), bieu(max(0, lg_ - bh - y['gc']))],
        )
        if not npt:
            ck('  giảm trừ bản thân 15,5 triệu', y['gc'], 15500000)
    x = ev(
        "()=>['2026-06','2026-07'].map(m=>[4999999,5000000].map(l=>KT.hr.calcEmp({code:'V',name:'V',luongCB:l,thueKieu:'vanglai',thamGiaBH:false},m,{},26).tncn))"
    )
    ck('Vãng lai: ngưỡng 2 triệu đến 06/2026, 5 triệu từ 07/2026', x, [[500000, 500000], [0, 500000]])
    # 6. thuế TNDN
    lai_ = lambda dt, cp: [J('2026-03-01', '112', '5111', dt), J('2026-03-02', '6421', '112', cp)]
    T = "()=>{const c=KT.tax.cit(2026);return [c.rate.r,c.rate.known,c.v.C8,c.v.C12,c.q[3].cum]}"
    cu = {'ngayDangKy': '2020-01-01'}
    for ten, co, dt, kv in (
        ('năm trước 3 tỷ', dict(cu, doanhThuNamTruoc=3e9), 4e9, 0.15),
        ('năm trước 3 tỷ và 1 đồng', dict(cu, doanhThuNamTruoc=3e9 + 1), 4e9, 0.17),
        ('năm trước 50 tỷ', dict(cu, doanhThuNamTruoc=50e9), 4e9, 0.17),
        ('năm trước trên 50 tỷ', dict(cu, doanhThuNamTruoc=50e9 + 1), 4e9, 0.2),
        ('chưa khai năm trước', cu, 4e9, 0.2),
        ('mở tháng 7 năm trước, 2 tỷ trong 6 tháng = 4 tỷ', dict(ngayDangKy='2025-07-20', doanhThuNamTruoc=2e9), 4e9, 0.17),
        ('mới thành lập, năm nay 2 tỷ', dict(ngayDangKy='2026-02-01'), 2e9, 0.15),
        ('liên kết', dict(cu, doanhThuNamTruoc=2e9, lienKet='1'), 4e9, 0.2),
    ):
        nap(lai_(dt, 1e9), co)
        th = R((dt - 1e9) * kv)
        ck(f'TNDN {ten}: {kv:.0%}, giảm 30%', ev(T), [kv, ten != 'chưa khai năm trước', th, th - R(th * 0.3), th - R(th * 0.3)])
    nap(lai_(4e9, 1e9), dict(cu, doanhThuNamTruoc=1e9))
    ck('TNDN năm trước đúng 1 tỷ: miễn', ev(T), [0.15, True, 0, 0, 0])
    ev("()=>{KT.S.filings['tndn:2026']={tatMien:true};KT.touch(true)}")
    ck('  tắt miễn thì tính thuế', ev(T)[3], R(3e9 * 0.15 * 0.7))
    nap(lai_(9e8, 1e8), dict(ngayDangKy='2026-02-01'))
    ck('TNDN mới thành lập, năm nay 900 triệu: miễn', ev(T)[3], 0)
    ck(
        'Hạn tạm nộp quý (dời ngày nghỉ)',
        ev("()=>['2026-03-31','2026-06-30','2026-09-30','2026-12-31'].map(KT.tax.hanTamNop)"),
        ['2026-05-04', '2026-07-31', '2026-11-02', '2027-02-01'],
    )
    # 7. tiền ứng trước không tự thành doanh thu, chi phí
    nap(
        [
            J('2026-04-01', '112', '4111', 1e8),
            J('2026-04-02', '112', '131', 11e6, dt='KH'),
            J('2026-04-03', '331', '112', 5e6, dt='N'),
            J('2026-05-05', '6421', '112', 1000),
            J('2026-06-05', '6421', '112', 1000),
        ],
        partners=[dict(code='N', name='N', type='NCC'), dict(code='KH', name='KH', type='KH')],
    )
    dc = "()=>[KT.S.journal.filter(l=>/^auto-dc/.test(l.tag||'')).length,-KT.compute().bal('131','2026-04-30'),KT.compute().bal('331','2026-04-30')]"
    ev("()=>{KT.ui.per={k:'month',y:2026,m:4,q:2,from:'2026-04-01',to:'2026-04-30'};KT.ui.act.autorunall()}")
    g.wait_for_timeout(300)
    ck('Tự hạch toán: ứng trước vẫn ở 131, 331', ev(dc), [0, 11e6, 5e6])
    ck('  có hỏi trước khi ghi', g.locator('[data-a=uocok]').count(), 1)
    ck(
        '  mỗi khoản chỉ hỏi một lần dù còn dư qua nhiều tháng',
        ev("()=>[KT.uocList().map(x=>x.m),KT.S.journal.some(l=>l._u||/^auto-dc/.test(l.tag||''))]"),
        [['2026-04'], False],
    )
    g.click('[data-a=uocok]')
    g.wait_for_timeout(1200)
    r = ev(dc)
    ck('  đồng ý thì ghi như bản cũ', r[0] > 0 and r[1:] == [0, 0], True)
    # 8. danh mục TK TT 99; dữ liệu cũ được bổ sung, tên tự đặt giữ nguyên
    r = ev(
        "()=>{const S=KT.newState();S.accounts=KT.defaultAccounts().filter(a=>!/^(1383|2281|2288|2414|4113|3431)$/.test(a.code));S.accounts.find(a=>a.code==='3387').name='Doanh thu chưa thực hiện';S.accounts.find(a=>a.code==='2413').name='Tên tôi đặt';delete (S.meta||{}).tkVer;KT.setState(S);const f=c=>(KT.S.accounts.find(a=>a.code===c)||{}).name;return [['1383','2281','2288','2414','4113','3431'].filter(c=>!f(c)),f('3387'),f('2413')]}"
    )
    ck('Dữ liệu cũ: thêm TK thiếu, đổi tên theo TT 99, giữ tên tự đặt', r, [[], 'Doanh thu chờ phân bổ', 'Tên tôi đặt'])
    ck('Không có lỗi trang', loi, [])
print(f'\n{sum(kq)}/{len(kq)} đạt')
sys.exit(0 if all(kq) else 1)
