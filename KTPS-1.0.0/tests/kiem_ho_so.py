"""Số dư đầu kỳ dán có ngày, người ký, giấy tờ, chấm công, làm thêm, công tác, sự cố hàng, kiểm kê, kiểm soát."""

import pathlib
from playwright.sync_api import sync_playwright

F = pathlib.Path(__file__).resolve().parent.parent / 'KeToanPS.html'
kq = []


def ck(t, ok, ct=''):
    kq.append(bool(ok))
    print(('ĐẠT  ' if ok else 'HỎNG ') + t + ('' if ok else f'\n     phần mềm: {ct}'))


H = 'Ngày\tSố chứng từ\tDiễn giải\tTK Nợ\tTK Có\tSố tiền\n'
DK = H + '\n'.join(
    [
        '01/01/2026\t\tTiền mặt đầu kỳ\t1111\t\t86129945',
        '01/01/2026\t\tTiền gửi đầy kỳ\t1121\t\t899956',
        '01/01/2026\t\tVốn chủ đầu kỳ\t\t4111\t87029901',
        '01/01/2026\t\tPhải trả người lao động đầu kỳ\t334\t\t4420000',
        '01/01/2026\t\tLợi nhuận chưa phân phối đầu kỳ\t\t421\t4420000',
    ]
)
MOI = "()=>{const S=KT.newState();S.accounts=KT.defaultAccounts();S.company.name='CTY A';S.company.giamDoc='Nguyễn An';S.company.vung=2;KT.setState(S)}"
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--no-sandbox'])
    g = b.new_page(viewport={'width': 1360, 'height': 900})
    loi = []
    g.on('pageerror', lambda e: loi.append(str(e)))
    g.on('console', lambda m: loi.append(m.text[:200]) if m.type == 'error' and 'ERR_' not in m.text else None)
    g.goto(f'file://{F}')
    g.wait_for_timeout(600)
    ev = g.evaluate
    # ---- đầu kỳ
    ev(MOI)
    r = ev("t=>KT.ui.parsePaste(t).map(x=>[x._open,x.tk,x.side,x.st])", DK)
    ck(
        '5 dòng có ngày 01/01: nhận là đầu kỳ, nợ lương nằm đúng bên Có',
        r
        == [
            [True, '1111', 'no', 86129945],
            [True, '1121', 'no', 899956],
            [True, '4111', 'co', 87029901],
            [True, '334', 'co', 4420000],
            [True, '421', 'no', 4420000],
        ],
        r,
    )
    r = ev("t=>KT.dk.traLai(KT.ui.parsePaste(t)).slice(3).map(x=>x.side)", DK)
    ck('“Phải trả” nằm bên Nợ được chuyển sang Có, 421 sang Nợ; trả lại được như bảng dán', r == ['no', 'co'], r)
    r = ev(
        "t=>KT.ui.parsePaste(t).map(x=>x.side)",
        H + '01/01/2026\t\tĐầu kỳ trả thừa lương phải trả\t334\t\t100\n01/01/2026\t\tVốn đầu kỳ\t\t4111\t100',
    )
    ck('Nói rõ là trả thừa thì không đổi bên', r == ['no', 'co'], r)
    r = ev(
        "t=>KT.ui.parsePaste(t).map(x=>!!x._open)",
        DK + '\n05/01/2026\tPC1\tTrả tiền điện\t6427\t1111\t500000\n06/01/2026\tPC2\tMua mực in\t6423\t\t200000',
    )
    ck('Dòng phát sinh và dòng thiếu tài khoản không bị nhận nhầm', r == [True] * 5 + [False] * 2, r)
    r = ev(
        "t=>KT.ui.parsePaste(t).map(x=>!!x._open)",
        H + '01/01/2026\tPT1\tThu tiền khách\t1111\t\t500000\n01/01/2026\tPT2\tBán hàng\t1111\t5111\t300000',
    )
    ck('Ngày 01/01 mà không nói đầu kỳ, có dòng đủ hai bên: để nguyên là phát sinh', r == [False, False], r)
    r = ev("t=>KT.dk.soat(KT.dk.tuDan(KT.dk.traLai(KT.ui.parsePaste(t)))).map(x=>[x.muc,x.t,x.sua&&x.sua[0]])", DK)
    ck('Báo 334 nằm sai bên và 421 phải là 4211', any(x[2] == 'luong' for x in r) and any(x[2] == 't421' for x in r), r)
    r = ev("t=>KT.dk.sua.luong(KT.dk.tuDan(KT.dk.traLai(KT.ui.parsePaste(t)))).map(o=>[o.tk,o.no,o.co])", DK)
    ck(
        'Sửa theo đề xuất: Có 334, Nợ 4211 cùng 4.420.000, vẫn cân',
        ['334', 0, 4420000] in r and ['4211', 4420000, 0] in r and sum(x[1] - x[2] for x in r) == 0,
        r,
    )
    ev("()=>{KT.ui.go('ps');KT.ui.act.paste()}")
    g.fill('#impx', DK)
    g.wait_for_timeout(450)
    g.click('#impnext')
    g.wait_for_timeout(200)
    g.click('#impgo')
    g.wait_for_timeout(300)
    r = ev("()=>[KT.ui.at,KT.S.journal.length,KT.S.opening.length,KT.S.company.vonDieuLe,KT.rep.b01('2026-01-31').diff]")
    ck(
        'Ghi xong: vào đầu kỳ, không vào phát sinh, mở màn soát, bảng cân đối cân',
        r[0] == 'dksoat' and r[1:3] == [0, 5] and not r[3] and abs(r[4]) < 1,
        r,
    )
    ck('Màn soát hỏi 13 khoản hay quên', g.locator('[data-dkhoi]').count() == 13, g.locator('[data-dkhoi]').count())
    g.click('#dkthemkhoan summary')
    g.wait_for_timeout(80)
    g.locator('[data-c=dkkhong][data-k="131"]').check()
    g.wait_for_timeout(150)
    g.fill('[data-dkhoi="331"]', '5000000')
    g.fill('[data-dkdt="331"]', 'Công ty Bình Minh')
    g.click('[data-a=dkthem]')
    g.wait_for_timeout(200)
    r = ev("()=>[KT.S.opening.find(o=>o.tk==='331'),KT.S.partners.map(p=>p.name),KT.dk.lech(KT.S.opening)]")
    ck('Thêm nợ nhà cung cấp kèm tên, báo lệch 5 triệu', r[0]['co'] == 5e6 and r[1] == ['Công ty Bình Minh'] and r[2] == -5e6, r)
    ev("()=>KT.ui.act.undo()")
    ck('Hoàn tác được', ev("()=>!KT.S.opening.some(o=>o.tk==='331')"))
    ev(MOI)
    ev("t=>KT.dk.ghi(KT.ui.parsePaste(t))", H + '01/01/2026\t\tKhách A nợ đầu kỳ\t131\t\t100\n01/01/2026\t\tKhách B nợ đầu kỳ\t131\t\t250')
    ck('Hai dòng cùng tài khoản được cộng, không đè nhau', ev("()=>KT.S.opening.map(o=>[o.tk,o.no])") == [['131', 350]])
    # ---- còn nợ lương: chia người, trả, theo dõi hạn
    ev(MOI)
    ev("t=>{KT.dk.ghi(KT.ui.parsePaste(t));KT.touch(true);KT.ui.go('dksoat')}", DK)
    g.click('[data-a=dkchia]')
    g.wait_for_timeout(200)
    N = g.locator('[data-chten]')
    M = g.locator('[data-chtien]')
    N.nth(0).fill('Nguyễn An')
    M.nth(0).fill('3000000')
    N.nth(1).fill('Trần Bê')
    M.nth(1).fill('1000000')
    g.click('[data-a=dkchiaok]')
    g.wait_for_timeout(150)
    ck('Chia chưa đủ số thì không ghi', ev("()=>KT.S.opening.filter(o=>o.tk==='334').length") == 1)
    M.nth(1).fill('1420000')
    g.click('[data-a=dkchiaok]')
    g.wait_for_timeout(200)
    r = ev("()=>[KT.S.opening.filter(o=>o.tk==='334').map(o=>[o.no,o.co,!!o.dt]),KT.dk.lech(KT.S.opening),KT.S.partners.map(p=>p.type)]")
    ck('Nợ lương chia đủ cho hai người, sổ vẫn cân', r == [[[0, 3000000, True], [0, 1420000, True]], 0, ['NLD', 'NLD']], r)
    TRA = "([d,s])=>{KT.S.journal=[{id:'t',ct:'PC1',ng:d,no:'334',co:'1111',st:s,dg:'Trả lương nợ 2025'}];KT.touch(true);return KT.ks.chot(2026).find(c=>/^Lương năm trước/.test(c.t)).kq}"
    r = [ev(TRA, x) for x in (['2026-02-10', 4420000], ['2026-02-10', 2000000], ['2026-05-10', 4420000])]
    ck('Lương nợ: trả đủ trước 31/3 là ổn, trả thiếu hoặc trễ thì báo', r == ['ok', 'loi', 'loi'], r)
    r = ev("()=>[KT.auto.accrue('2026-05').lines.length,KT.compute().bal('334','2026-12-31')]")
    ck('Trả lương nợ năm trước không bị tính thành chi phí năm nay', r == [0, 0], r)
    ev(
        "t=>{KT.S.journal=[{id:'a',ct:'A',ng:'2026-01-05',no:'6427',co:'1111',st:1000,dg:'x'}];KT.S.opening=[];KT.dk.ghi(KT.ui.parsePaste(t));KT.touch(true)}",
        DK,
    )
    a = ev("()=>KT.S.opening.map(o=>[o.tk,o.no,o.co]).sort()")
    ev("()=>{KT.ui.sub.lamso={k:'dauky'};KT.ui.go('lamso')}")
    g.wait_for_timeout(150)
    g.click('[data-a=dksuaso]')
    g.click('[data-a=lsdkok]')
    g.wait_for_timeout(200)
    r = ev("()=>KT.S.opening.map(o=>[o.tk,o.no,o.co]).sort()")
    ck('Qua bước đầu kỳ của Làm sổ: 1111, 1121 giữ nguyên tài khoản chi tiết', r == a, r)
    # ---- người ký
    ev(MOI)
    r = [ev("l=>{KT.S.company.loaiDN=l;return KT.ky.xet().kq}", x) for x in ('mtv_cn', 'dntn', 'htv', '')]
    ck('Được kiêm: TNHH chủ cá nhân, DNTN, và loại khác khi siêu nhỏ', r == ['duoc', 'duoc', 'duoc', 'hoi'], r)
    ck(
        'Công ty hai thành viên doanh thu, nguồn vốn vượt siêu nhỏ: không được kiêm',
        ev(
            "()=>{KT.S.company.loaiDN='htv';KT.S.company.doanhThuNamTruoc=2e10;KT.S.opening=[{tk:'112',no:5e9,co:0},{tk:'4111',no:0,co:5e9}];KT.touch(true);return KT.ky.xet().kq}"
        )
        == 'khong',
    )
    ev(
        "()=>{KT.S.journal.push({id:'a',ct:'PC1',ng:'2026-01-05',no:'6427',co:'1111',st:100000,dg:'Mua nước'});KT.touch(true);KT.S.company.loaiDN='mtv_cn';KT.S.company.doanhThuNamTruoc=0;KT.ui.go('aiky')}"
    )
    g.check('[data-c=kykiem]')
    g.wait_for_timeout(200)
    r = ev("()=>[KT.S.company.ktt,KT.S.company.thuQuy,KT.ui.voucherHtml(KT.compute().vouchers[0],'chi')]")
    ck(
        'Một người kiêm: tên điền đủ, phiếu chi ghi “Phụ trách kế toán”',
        r[0] == r[1] == 'Nguyễn An' and 'Phụ trách kế toán' in r[2] and 'Kế toán trưởng' not in r[2],
    )
    # ---- giấy tờ: mọi cặp tài khoản đều có danh sách
    r = ev(
        """()=>{const A=KT.S.accounts.map(a=>a.code).filter(c=>c.length>=3&&!/^9/.test(c)),x=[];A.forEach(n=>A.forEach(c=>{if(n===c||/^133/.test(n)||/^3331/.test(c)||(/^632/.test(n)&&/^15/.test(c))||(/^15/.test(n)&&/^632/.test(c)))return;const i=KT.nvClassify({no:n,co:c,dg:'',st:1,ng:'2026-01-05'});if(!i||!KT.nvDocs(i).some(d=>d.r))x.push(n+'/'+c)}));return [x.length,x.slice(0,8)]}"""
    )
    ck('Mọi cặp tài khoản đều có giấy tờ bắt buộc', r[0] == 0, r)
    Q = "([n,c,d,x])=>KT.nvClassify(Object.assign({no:n,co:c,dg:d,st:1e6,ng:'2026-01-05',hd:'1'},x||{}))"
    for a, m in [
        (['5211', '131', 'x'], 'x_ck_thuong_mai'),
        (['5212', '131', 'x'], 'x_hang_tra_lai'),
        (['5213', '131', 'x'], 'x_giam_gia'),
        (['811', '156', 'Đền hàng'], 'x_den_hang'),
        (['1381', '156', 'Mất hàng'], 'x_mat_hang'),
        (['1381', '156', 'Hàng hết hạn'], 'x_hu_hang'),
        (['1281', '112', 'Gửi tiết kiệm'], 'x_tien_gui_ky_han'),
        (['6277', '331', 'Thuê thiết kế', {'dh': 'DH1'}], 'x_dv_don_hang'),
        (['6428', '111', 'Tiếp khách công ty B'], 'x_tiep_khach'),
        (['4211', '3531', 'Trích quỹ'], 'x_quy_khen'),
        (['131', '5113', 'Thiết kế'], 'x_ban_dich_vu'),
        (['6427', '331', 'Dịch vụ kế toán thuế'], 'x_dv_van_phong'),
    ]:
        r = ev(Q, a)
        ck('Nhận đúng: ' + ' / '.join(a[:3]), r == m, r)
    r = ev("()=>Object.keys(KT.mau.M).filter(k=>{const h=KT.mau.html(k,{});return !h||/undefined|NaN|null/.test(h)})")
    ck('Mọi mẫu giấy tờ dựng được khi chưa có số liệu', r == [], r)
    ev("()=>{KT.setState(KT.buildDemo());KT.ui.go('giayto26')}")
    a = ev("()=>KT.gt.tom('2026-01-01','2026-12-31')")
    g.locator('[data-a=gtmo]').first.click()
    g.wait_for_timeout(200)
    g.click('[data-a=gtdu]')
    g.wait_for_timeout(200)
    r = ev("()=>KT.gt.tom('2026-01-01','2026-12-31').n")
    ck('Đánh dấu đủ thì số chứng từ thiếu giảm 1', r == a['n'] - 1, (a['n'], r))
    r = ev(
        "()=>{const x=KT.gt.tom('2026-01-01','2026-12-31').ds.find(r=>r.lines.some(l=>/^64/.test(l.no))&&!r.lines.some(l=>(l.src||l).tn)),t=KT.tax.cit(2026).v.B1,v=x.lines.filter(l=>/^(6|811)/.test(l.no)).reduce((s,l)=>s+l.amt,0);KT.gt.loai(x.id);KT.touch(true);return [KT.tax.cit(2026).v.B1-t,v]}"
    )
    ck('Loại khỏi chi phí được trừ: tờ khai TNDN cộng lại đúng số đó', abs(r[0] - r[1]) < 1, r)
    # ---- lịch
    r = ev("()=>[2024,2025,2026,2027,2028].map(y=>[KT.cc.am(1,1,y),KT.cc.am(10,3,y)])")
    ck(
        'Mùng 1 Tết và Giỗ Tổ 2024–2028 đúng lịch',
        r
        == [
            ['2024-02-10', '2024-04-18'],
            ['2025-01-29', '2025-04-07'],
            ['2026-02-17', '2026-04-26'],
            ['2027-02-06', '2027-04-16'],
            ['2028-01-26', '2028-04-04'],
        ],
        r,
    )
    r = ev(
        "()=>[Object.keys(KT.cc.le(2026)).length,Object.keys(KT.cc.le(2025)).length,KT.cc.loaiNgay('2026-04-26'),KT.cc.loaiNgay('2026-04-27'),KT.cc.loaiNgay('2026-04-28'),KT.cc.loaiNgay('2026-11-24')]"
    )
    ck('2026 có 12 ngày lễ, 2025 có 11; Giỗ Tổ trùng chủ nhật nghỉ bù thứ hai', r == [12, 11, 'le', 'bu', 'thuong', 'le'], r)
    # ---- chấm công: lương 10.400.000, tháng 6/2026 có 26 công → 50.000 đ/giờ
    ev(MOI)
    ev("()=>{KT.S.employees=[{code:'NV1',name:'Lan',luongCB:10400000,phuCap:0,vao:'2024-01-01',tkChiPhi:'642',npt:[]}];KT.touch(true)}")
    r = ev("()=>[KT.cc.chuan('2026-06'),KT.cc.luongGio(KT.S.employees[0],'2026-06')]")
    ck('Tháng 6/2026: 26 công, 50.000 một giờ', r == [26, 50000], r)
    OT = "(L)=>{KT.S.payroll={'2026-06':{std:26,rows:{NV1:{lt:L.map(x=>({d:x[0],tu:x[1],den:x[2]}))}}}};KT.cc.ap('NV1','2026-06');KT.touch(true);return KT.S.payroll['2026-06'].rows.NV1.ot}"
    for t, L, m in [
        ('Ngày thường 2 giờ × 150%', [['2026-06-02', '18:00', '20:00']], 150000),
        ('Đêm, trước đó chưa tăng ca: 200%', [['2026-06-02', '22:00', '23:00']], 100000),
        ('18h–23h: 4 giờ 150% và 1 giờ đêm 210%', [['2026-06-02', '18:00', '23:00']], 405000),
        ('Chủ nhật 8 giờ × 200%', [['2026-06-07', '8:00', '16:00']], 800000),
        ('Chủ nhật đêm 270%', [['2026-06-07', '22:00', '24:00']], 270000),
        ('Qua nửa đêm 22h–2h ngày thường', [['2026-06-02', '22:00', '2:00']], 400000),
    ]:
        r = ev(OT, L)
        ck(t, r == m, r)
    r = ev(
        "()=>{KT.S.payroll={};KT.cc.dat('NV1','2026-09-02','X');KT.touch(true);const r=KT.S.payroll['2026-09'].rows.NV1;return [r.ngayCong,r.ot,KT.cc.luongGio(KT.S.employees[0],'2026-09')]}"
    )
    ck(
        'Đi làm ngày Quốc khánh: đủ công và thêm 300% × 8 giờ',
        r[0] == ev("()=>KT.cc.chuan('2026-09')") and abs(r[1] - round(r[2] * 24)) <= 1,
        r,
    )
    r = ev(
        "()=>{KT.S.payroll={};KT.cc.dat('NV1','2026-04-26','X');const a=KT.cc.tinh(KT.S.employees[0],'2026-04');KT.S.payroll={};const b=KT.cc.tinh(KT.S.employees[0],'2026-04');return [KT.cc.chuan('2026-04'),a.cong,a.gioOT,b.cong]}"
    )
    ck('Lễ trùng chủ nhật: không cộng thêm công, đi làm hôm đó tính 300%', r == [26, 26, 8, 26], r)
    r = ev(
        "()=>[2025,2026,2027].flatMap(y=>Array.from({length:12},(_,i)=>y+'-'+String(i+1).padStart(2,'0'))).filter(m=>Math.abs(KT.cc.tinh(KT.S.employees[0],m).cong-KT.cc.chuan(m))>0)"
    )
    ck('36 tháng đi làm đủ: công luôn bằng công chuẩn', r == [], r)
    D14 = [d for d in range(1, 31) if d not in (7, 14, 21, 28)]

    def nghi(ma, n):
        return ev(
            "([m,ds])=>{KT.S.payroll={};ds.forEach(d=>KT.cc.dat('NV1','2026-06-'+String(d).padStart(2,'0'),m));KT.touch(true);const r=KT.S.payroll['2026-06'].rows.NV1,c=KT.hr.month('2026-06').rows[0].c;return [r.ngayCong,!!r.khongDongBH,c.bhNLD>0,c.luongCB]}",
            [ma, D14[:n]],
        )

    r = nghi('K', 13)
    ck('Nghỉ không lương 13 ngày: vẫn đóng bảo hiểm, lương 13/26', r[0] == 13 and not r[1] and r[2] and r[3] == 5200000, r)
    r = nghi('K', 14)
    ck('Nghỉ không lương 14 ngày: không đóng bảo hiểm', r[1] and not r[2], r)
    r = nghi('TS', 26)
    ck('Thai sản cả tháng: công ty không trả lương, không đóng', r[0] == 0 and r[1] and r[3] == 0, r)
    r = nghi('P', 3)
    ck('Phép 3 ngày: đủ lương; phép còn 9', r[3] == 10400000 and ev("()=>KT.cc.phep(KT.S.employees[0],2026).con") == 9, r)
    r = ev(
        "()=>{KT.S.payroll={'2026-06':{std:26,rows:{NV1:{khongDongBH:true,ngayCong:20}}}};KT.touch(true);return [KT.S.payroll['2026-06'].rows.NV1.ngayCong,KT.hr.month('2026-06').rows[0].c.cong]}"
    )
    ck('Chưa chấm từng ngày: số nhập tay cũ giữ nguyên', r == [20, 20], r)
    r = ev("()=>{KT.cc.dat('NV1','2026-06-02','P');return KT.S.payroll['2026-06'].rows.NV1.khongDongBH}")
    ck('Dấu không đóng bảo hiểm người dùng tự đặt không bị gỡ', r is True, r)
    ev(
        "()=>{KT.S.payroll={'2026-06':{std:26,rows:{NV1:{lt:[{d:'2026-06-02',tu:'17:00',den:'22:00'}]}}}};KT.cc.ap('NV1','2026-06');KT.touch(true)}"
    )
    ck('Báo làm thêm quá 4 giờ ngày thường', any('4 giờ' in x for x in ev("()=>KT.cc.tinh(KT.S.employees[0],'2026-06').canh")))
    r = ev(
        "()=>[KT.ui.html6.doc('cc','2026-06'),KT.ui.html6.doc('ot','2026-06'),KT.ui.html6.slip(KT.hr.month('2026-06').rows[0],'2026-06')]"
    )
    ck(
        'Bảng chấm công, bảng làm thêm, phiếu lương in đủ chi tiết',
        '>30<' in r[0] and '150%' in r[1] and 'Làm thêm ngày thường' in r[2] and '5 giờ × 150%; ngày 2' in r[2] and 'Phép năm còn' in r[2],
    )
    r = ev(
        "()=>{KT.S.payroll={};const e=KT.S.employees[0];KT.cc.dat('NV1','2026-06-02','XD');const a=KT.cc.tinh(e,'2026-06');KT.S.payroll={};KT.cc.dat('NV1','2026-06-07','XD');const b=KT.cc.tinh(e,'2026-06');return [a.cong,a.tienOT,a.gioOT,b.cong,b.tienOT]}"
    )
    ck('Ca đêm: đủ công, thêm 30% (120.000), không phải giờ làm thêm; ca đêm chủ nhật 270%', r == [26, 120000, 0, 26, 1080000], r)
    r = ev("()=>['','khong','mien','co'].map(k=>{KT.S.company.gdLuong=k;return KT.ky.bhGiamDoc()}).map(x=>x.kq+' '+x.ct)")
    ck(
        'Giám đốc không lương: báo mức tối thiểu 29,5% × mức tham chiếu',
        r[0].startswith('can') and '746.350' in r[1] and r[2].startswith('ok') and r[3].startswith('can'),
        r,
    )
    ev("()=>{KT.ui.go('lap');KT.ui.act.lappick({dataset:{id:'mua_cp'}})}")
    g.wait_for_timeout(200)
    g.fill('#wz_ng', '10/06/2026')
    g.fill('#wz_tien', '2000000')
    g.fill('#wz_dg', 'Thuê bảo trì máy lạnh')
    g.wait_for_timeout(150)
    g.locator('#wzdoc [data-a=mauin][data-k=hd_dich_vu]').first.click()
    g.wait_for_timeout(300)
    r = g.inner_text('#modal')
    ck('In mẫu ngay lúc đang nhập, có sẵn nội dung và số tiền', 'Thuê bảo trì máy lạnh' in r and '2.' in r, r[:200])
    ev("()=>KT.ui.closeModal()")
    ck('Đóng mẫu in, ô đang nhập còn nguyên', g.input_value('#wz_dg') == 'Thuê bảo trì máy lạnh')
    # ---- mẫu nhập mới
    B = "([id,f])=>{const t=KT.tpl(id),x={};t.fields.forEach(q=>x[q.k]=q.def!=null?q.def:'');Object.assign(x,{ng:'2026-06-10',dg:'thử'},f);const o=t.build(x);if(t.after&&f._a)t.after(x,o);return o.map(l=>[l.no,l.co,l.st||0,l.dh||''])}"
    r = ev(B, ['dv_dh', {'dh': 'DH1', 'dt': 'A', 'tien': 10000000}])
    ck('Thuê công ty cho đơn hàng: 6277 gắn đơn, 1331', r == [['6277', '331', 1e7, 'DH1'], ['1331', '331', 1e6, '']], r)
    r = ev(B, ['dv_dh', {'ng': '2026-07-10', 'ai': 'cn', 'dh': 'DH1', 'dt': 'A', 'tien': 10000000, 'tt': '112'}])
    ck(
        'Thuê cá nhân 10 triệu: 622, giữ 10%, trả 9 triệu',
        r == [['622', '334', 1e7, 'DH1'], ['334', '3335', 1e6, ''], ['334', '112', 9e6, '']],
        r,
    )
    r = ev(B, ['su_co', {'loai': 'denhang', 'vt': 'H1', 'sl': 2, 'tien': 1000000, 'thue': '10'}])
    ck('Đền bằng hàng: giá vốn và thuế GTGT vào 811', r == [['811', '156', 0, ''], ['811', '33311', 100000, '']], r)
    r = ev(B, ['su_co', {'loai': 'nguoiden', 'dt': 'NV1', 'tien': 500000}])
    ck('Nhân viên làm mất: trừ lương 334', r[0][:2] == ['334', '1381'], r)
    r = ev(
        B,
        [
            'cong_tac',
            {
                'dt': 'NV1',
                'noi': 'Hà Nội',
                'di': '2026-06-08',
                've': '2026-06-10',
                'phu': 200000,
                'xe': 3000000,
                'ks': 1000000,
                'vat': 400000,
                'ung': 4000000,
                '_a': 1,
            },
        ],
    )
    ck(
        'Công tác 3 ngày: trừ hết tạm ứng 4 triệu, còn phải trả 1 triệu',
        sum(x[2] for x in r) == 5000000
        and sum(x[2] for x in r if x[1] == '141') == 4000000
        and sum(x[2] for x in r if x[1] == '3388') == 1000000,
        r,
    )
    ck('Công tác tự ghi vào bảng chấm công', ev("()=>['08','09','10'].every(d=>KT.S.payroll['2026-06'].rows.NV1.cc[d]==='CT')"))
    r = ev("()=>[1e9,1e10,1e12].map(ts=>KT.quyThienTai({ts,ng:'2026-06-01',nld:2,nc:26}))")
    ck(
        'Quỹ thiên tai: 0,02%, tối thiểu 500 nghìn, tối đa 100 triệu',
        [x['cty'] for x in r] == [500000, 2000000, 100000000] and r[0]['mot'] == round(4730000 / 2 / 26),
        r,
    )
    # ---- giá vốn đơn hàng chảy đúng
    r = ev(
        "()=>{const S=KT.newState();S.accounts=KT.defaultAccounts();S.company.loaiHinh='DV';S.orders=[{code:'DH1',name:'x',loai:'DV'}];S.journal=[{id:'1',ct:'A',ng:'2026-06-10',no:'6277',co:'331',st:1e7,dt:'A',dh:'DH1',dg:'x'}];KT.setState(S);const g=()=>KT.auto.production('2026-06').lines.map(l=>[l.no,l.co,l.st]);const a=g();S.journal.push({id:'2',ct:'B',ng:'2026-06-20',no:'131',co:'5113',st:2e7,dt:'K',dh:'DH1',dg:'y'});KT.touch(true);return [a,g()]}"
    )
    ck(
        'Dịch vụ thuê cho đơn hàng: chưa xong nằm ở 154, có doanh thu mới sang 632',
        r == [[['154', '6277', 1e7]], [['154', '6277', 1e7], ['632', '154', 1e7]]],
        r,
    )
    # ---- kiểm kê
    ev("()=>{KT.setState(KT.buildDemo());KT.ui.go('kiemke26')}")
    so = ev("()=>KT.kk.quy('2026-10-31').so")
    ev("v=>{const o=KT.kk.dl('2026-10-31');let c=v-100000;KT.kk.MENH.forEach(m=>{o.quy[m]=Math.floor(c/m);c%=m});KT.ui.render()}", so)
    g.click('[data-a=kkghi]')
    g.wait_for_timeout(300)
    r = ev(
        "()=>[KT.S.journal.filter(l=>/^KK/.test(l.ct)).map(l=>[l.no,l.co,l.st]),KT.compute().bal('111','2026-10-31'),KT.kk.daKiem('2026-10-31','Quỹ tiền mặt')]"
    )
    ck(
        'Quỹ thiếu 100 nghìn: Nợ 1381 / Có 111, sổ bằng số đếm, vào sổ kiểm kê',
        r[0] == [['1381', '111', 100000]] and r[1] == so - 100000 and r[2],
        r,
    )
    r = ev(
        "()=>{const h=KT.kk.hang('2026-10-31')[0];const o=KT.kk.dl('2026-10-31');o.hang[h.vt]=h.so-1;const n=KT.kk.ghi('2026-10-31','hang');KT.touch(true);const q=KT.kk.hang('2026-10-31').find(x=>x.vt===h.vt);return [n,h.so,q.so,q.lech,Math.abs(KT.rep.b01('2026-10-31').diff)<1]}"
    )
    ck('Hàng thiếu 1: xuất đúng 1 khỏi kho, bảng cân đối vẫn cân', r[0] == 1 and r[2] == r[1] - 1 and r[3] == 0 and r[4], r)
    # ---- màn hình
    for m in ['dksoat', 'aiky', 'giayto26', 'chamcong', 'thld', 'kiemke26', 'kiemsoat', 'hosokt']:
        for w in (1360, 390):
            g.set_viewport_size({'width': w, 'height': 860})
            ev("r=>KT.ui.go(r)", m)
            g.wait_for_timeout(120)
            r = ev(
                "()=>[document.querySelector('.v26').innerText.length,document.documentElement.scrollWidth-innerWidth,/undefined|NaN|\\[object/.test(document.querySelector('.v26').innerText)]"
            )
            ck(f'Màn {m} ở {w}px', r[0] > 60 and r[1] <= 1 and not r[2], r)
    ck('Không có lỗi trình duyệt', loi == [], loi)
print(f'{sum(kq)}/{len(kq)} đạt')
raise SystemExit(0 if all(kq) else 1)
