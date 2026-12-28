"""Bút toán đi vòng, ghi hai lần, triệt tiêu, dòng tổng, nộp gộp chưa chia; phiếu lương, bảng lương, bảo hiểm, thuế TNCN và Sổ PS cùng một số.
Số so sánh tính tay từ bảng phát sinh, không lấy từ phần mềm. Chạy: python3 kiem_but_toan_thua.py"""

import os
import sys

from playwright.sync_api import sync_playwright

from mau_cong_ty_nho import BANG, D

F = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'KeToanPS.html')
kq = []


def ck(t, ok, ct=''):
    kq.append(bool(ok))
    print(('ĐẠT  ' if ok else 'HỎNG ') + t + ('' if ok else f'\n     phần mềm: {str(ct)[:700]}'))


MOI = """([L,cd])=>{const S=KT.newState();S.accounts=KT.defaultAccounts();
Object.assign(S.company,{name:'CTY AN PHÚ',mst:'0312345678',giamDoc:'Trần An',fyStart:'2026-01-01',vonDieuLe:1e8,loaiHinh:'DV'});if(cd)S.company.cheDo={'2020':cd};
S.opening=[{tk:'1121',dt:'',vt:'',sl:'',no:9e8,co:0},{tk:'4111',dt:'',vt:'',sl:'',no:0,co:9e8}];KT.setState(S);KT.ui.sub={};KT.ui.fx.vals={};KT.ui.fx.skip={};
L.forEach(([ng,ct,no,co,st,dg,o])=>KT.S.journal.push(Object.assign({id:KT.newId(),ng:'2026-'+ng.slice(3)+'-'+ng.slice(0,2),ct,no:String(no),co:String(co),st,dg},o||{})));KT.touch(true)}"""
DS = '()=>KT.thua.ds().map(g=>[g.ma,g.dong.length])'
DONG = '()=>KT.S.journal.map(l=>[l.ct,l.no,l.co,l.st])'
DU = "()=>{const L=KT.compute(),o={};KT.S.accounts.forEach(a=>{const v=L.bal(a.code,'2026-12-31');if(v)o[a.code]=v});return o}"
GHI = """([ma,v])=>{const g=KT.thua.ds().find(x=>x.ma===ma);if(!g)return 'không có '+ma;const r=KT.thua.ghi(g,Object.assign(KT.thua.macDinh(g),v||{}));KT.touch(true);return r}"""


def moi(g, L, cd=''):
    g.evaluate(MOI, [[list(x) for x in L], cd])


with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--no-sandbox'])
    g = b.new_page(viewport={'width': 1366, 'height': 850})
    loi = []
    g.on('pageerror', lambda e: loi.append(str(e)))
    g.on('console', lambda m: loi.append(m.text) if m.type == 'error' and 'ERR_' not in m.text else None)
    g.goto(f'file://{F}')
    g.wait_for_timeout(700)
    ev = g.evaluate

    print('== 1. Phiếu lương, bảng lương, D02-LT, thuế TNCN và Sổ PS ==')
    ev(MOI, [[], ''])
    ev('t=>KT.ui.moPS(t)', BANG)
    g.wait_for_timeout(400)
    g.click('#impgo')
    g.wait_for_timeout(500)
    # cộng tay từ bảng phát sinh: tháng → [lương, bảo hiểm trừ lương, công ty đóng]
    tay = {}
    for ng, ct, dg, no, co, st in D:
        if ct.startswith('BL26'):
            t = tay.setdefault('2026-' + ct[5:], [0, 0, 0])
            t[0 if co == '3341' else 1 if no == '3341' else 2] += st
    LAY = """ym=>{const c=KT.lg.bang(ym).T,d=KT.hr.d02(ym).rows.reduce((s,r)=>[s[0]+r.nld,s[1]+r.nsd],[0,0]),b=KT.hr.bhMonth(ym),k=KT.hr.pitPeriod(ym+'-01',KT.d.eom(ym),'');
return {phieu:[c.tong,c.bhNLD,c.bhNSD],nhan:c.thucLinh,d02:d,bh:[b.nld,b.nsd],tn:[k.income,k.n],lech:KT.lg.thong(ym).filter(r=>r.lech).length}}"""

    def dung(ym):
        t, r = tay[ym], ev(LAY, ym)
        return (
            r['phieu'] == t
            and r['nhan'] == t[0] - t[1]
            and r['d02'] == t[1:]
            and r['bh'] == t[1:]
            and r['tn'] == [t[0], 1]
            and r['lech'] == 0
        )

    sai = [(m, tay[m], ev(LAY, m)) for m in tay if not dung(m)]
    ck('Người chỉ có trong Sổ PS: phiếu lương, D02-LT, bảo hiểm, 05/KK bằng số cộng tay cả 10 tháng', len(tay) == 10 and not sai, sai[:2])
    r = ev('()=>KT.hr.qtt(2026).map(o=>[o.e.name,o.months,o.tong,o.bh])')
    ck(
        '  quyết toán TNCN năm lấy đủ 10 tháng lương trong sổ',
        r == [['Lê Văn Cường', 10, sum(t[0] for t in tay.values()), sum(t[1] for t in tay.values())]],
        r,
    )
    r = ev("()=>KT.audit().filter(i=>i.code==='L01').map(i=>[i.sev,KT.fix.propose(i).fields.length])")
    ck('  nhắc người chưa có hồ sơ, tạo được bằng một nút', r == [['warn', 0]], r)
    ev("()=>{KT.ui.per={k:'month',y:2026,m:8,q:3};KT.ui.go('luong')}")
    ck('  màn Bảng lương nói rõ đang lấy từ sổ', 'chưa có hồ sơ' in g.inner_text('#page') and '4.425.000' in g.inner_text('#page'))
    g.click('#page [data-a=l28tao]')
    g.wait_for_timeout(200)
    sai = [(m, ev(LAY, m)) for m in tay if not dung(m)]
    ck(
        'Tạo hồ sơ xong, bảng tính ra số khác: phiếu lương và tờ khai vẫn đúng số đã ghi sổ',
        ev('()=>KT.S.employees.length') == 1 and not sai,
        sai[:2],
    )
    r = ev(
        "()=>{const x=KT.lg.bang('2026-01').rows[0];return [x.c.chenh,KT.lg.phieu(x,'2026-01').includes('Khoản trả thêm theo sổ'),KT.hr.month('2026-01').rows[0].c.tong]}"
    )
    ck('  phần chênh 496.650 là một dòng riêng trên phiếu', r == [496650, True, 4730000], r)
    r = ev("()=>KT.audit().filter(i=>i.code==='L02').map(i=>i.msg.match(/hơn bảng lương ([\\d.]+)/)[1])")
    ck('  nhắc ghi rõ ba đoạn chênh lệch', r == ['496.650', '50.000', '1.247.500'], r)
    ev("()=>{const x=KT.lg.khop(2026)[0],c=KT.lg.xetChenh(x);KT.lg.ghiKhoan(x.code,c.thang,[['an',c.v]]);KT.touch(true)}")
    r = ev("()=>{const x=KT.lg.bang('2026-03').rows[0];return [x.c.chenh||0,x.c.tong,KT.lg.khop(2026)[2].tt]}")
    ck('  gọi tên khoản chênh rồi thì bảng lương khớp sổ, phiếu hết dòng chênh', r == [0, 5226650, 'khop'] and dung('2026-03'), r)
    r = ev("()=>KT.auto.payroll('2026-03').lines.length")
    ck('  không sinh thêm bút toán lương cho tháng đã ghi tay', r == 0, r)

    # lương lập từ bảng lương, phần mềm tự ghi sổ
    moi(g, [])
    ev("""()=>{KT.S.employees=[{code:'NV01',name:'Trần Bình',luongCB:3e7,tkChiPhi:'6421',vao:'2026-01-01',thamGiaBH:true,npt:[],khoan:[],thueKieu:'luytien'}];
KT.S.payroll={'2026-03':{std:26,rows:{NV01:{thuong:5e6,khauTruKhac:3e5,ung:2e6}}}};KT.touch(true);const g=KT.auto.payroll('2026-03');KT.auto.apply(g.tag,g.lines);KT.touch(true)}""")
    # tay: tổng 35.000.000, bảo hiểm 10,5% × 30.000.000 = 3.150.000; tính thuế 35.000.000 − 3.150.000 − 15.500.000 = 16.350.000 → 10.000.000 × 5% + 6.350.000 × 10% = 1.135.000
    r = ev(
        "()=>{const c=KT.lg.bang('2026-03').rows[0].c;return [c.tong,c.bhNLD,c.tncn,c.thucLinh,KT.lg.thong('2026-03').filter(x=>x.lech).map(x=>x.ten)]}"
    )
    ck(
        'Lương tự ghi sổ: phiếu bằng số tính tay; khoản trừ khác 300.000 chưa có trong sổ thì chỉ ra',
        r == [35000000, 3150000, 1135000, 28415000, ['Khoản trừ khác', 'Còn phải trả người lao động']],
        r,
    )
    ev(
        "()=>{KT.S.journal.push({id:KT.newId(),ct:'BN1',ng:'2026-04-05',no:'334',co:'1121',st:28415000,dg:'Trả lương tháng 3/2026 Trần Bình',dt:'NV01'});KT.touch(true)}"
    )
    r = ev("()=>KT.audit().filter(i=>i.code==='L03').map(i=>[i.tru.st,i.tru.ung])")
    ck('  trả lương theo thực lĩnh: TK 334 còn treo 300.000 và 2.000.000, nhắc cả hai', r == [[300000, 0], [2000000, 1]], r)
    ev(
        "()=>{for(let k=0;k<2;k++){const i=KT.audit().find(x=>x.code==='L03'),p=KT.fix.propose(i);p.apply(Object.fromEntries(p.fields.map(f=>[f.k,f.value])));KT.touch(true)}}"
    )
    r = ev(
        "()=>[KT.compute().bal('334','2026-12-31'),KT.S.journal.filter(l=>l.no==='334'&&/^1/.test(l.co)&&l.ct!=='BN1').map(l=>l.co+' '+l.st),KT.lg.thong('2026-03').filter(x=>x.lech).length,KT.audit().filter(x=>x.code==='L03').length]"
    )
    ck('  ghi theo đề xuất: 334 về 0, phiếu lương khớp sổ mọi khoản', r == [0, ['1388 300000', '141 2000000'], 0, 0], r)
    r = ev("()=>KT.lg.phieu(KT.lg.bang('2026-03').rows[0],'2026-03').replace(/<[^>]+>/g,' ')")
    ck('  phiếu ghi đã trả đủ', 'ĐÃ TRẢ ĐỦ' in r and '28.415.000' in r, r[-600:])

    # người nhận khoán có dòng riêng trên tờ khai; dòng lương gộp không cộng thêm khi đã có bảng lương
    KH = ('31/03', 'KT1', '6427', '334', 6000000, 'Khoán thiết kế – Lý Hoa T03/2026', {'dt': 'DT9'})
    TN = "()=>{const r=KT.hr.pitPeriod('2026-03-01','2026-03-31','');return [r.income,r.n]}"
    moi(g, [KH])
    ck(
        'Thù lao khoán: vào 05/KK đúng một lần, không thành nhân viên',
        ev(TN) == [6000000, 1] and ev('()=>KT.lg.nguoiMoi().length') == 0,
        ev(TN),
    )
    moi(g, [('31/03', 'BL1', '6421', '334', 24000000, 'Tiền lương tháng 3/2026 cả công ty')])
    a = ev(TN)
    ev(
        "()=>{KT.S.employees=[1,2].map(i=>({code:'NV0'+i,name:'Người '+i,luongCB:12e6,tkChiPhi:'6421',vao:'2026-01-01',thamGiaBH:true,npt:[],khoan:[],thueKieu:'luytien'}));KT.touch(true)}"
    )
    r = [a, ev(TN), ev("()=>KT.lg.bang('2026-03').rows.length"), ev("()=>KT.lg.thong('2026-03')[0].lech")]
    ck(
        'Lương ghi gộp một dòng: chưa có nhân viên thì lấy dòng đó, khai nhân viên rồi thì không cộng hai lần',
        r == [[24000000, 1], [24000000, 2], 2, False],
        r,
    )

    print('== 2. Đi vòng ==')
    ev(MOI, [[], ''])
    ev('t=>KT.ui.moPS(t)', BANG)
    g.wait_for_timeout(400)
    g.click('#impgo')
    g.wait_for_timeout(500)
    ck(
        'Bảng của công ty nhỏ: thấy đúng hai chỗ chia tiền bảo hiểm đi vòng, không báo oan dòng nào khác',
        ev(DS) == [['U01', 4], ['U01', 4]],
        ev(DS),
    )
    du = ev(DU)
    ev("()=>KT.ui.go('ps')")
    g.click('#thua17 button')
    g.click('.modal [data-a=thuaxem] >> nth=1')
    t = g.inner_text('.modal')
    ck(
        '  xem trước: bốn khoản cộng đúng 3.439.937, số dư không đổi',
        all(x in t for x in ('2.687.700', '474.300', '210.800', '67.137', 'Số dư mọi tài khoản không đổi')),
        t,
    )
    g.click('[data-a=thuaok]')
    g.wait_for_timeout(300)
    r = ev("()=>KT.S.journal.filter(l=>/BN26-0018|KT26-0002/.test(l.ct)).map(l=>[l.ct,l.no,l.co,l.st,l.tn||''])")
    # tay: 3.439.937 − 474.300 − 210.800 − 67.137 = 2.687.700
    ck(
        '  gộp xong: một chứng từ, bốn dòng, tiền chậm đóng gắn nhãn không được trừ',
        r
        == [
            ['BN26-0018', '3383', '1121', 2687700, ''],
            ['BN26-0018', '3384', '1121', 474300, ''],
            ['BN26-0018', '3386', '1121', 210800, ''],
            ['BN26-0018', '811', '1121', 67137, 'PHAT'],
        ],
        r,
    )
    ck('  số dư mọi tài khoản như cũ', ev(DU) == du)
    g.click('.modal [data-a=close] >> nth=0')
    g.click('[data-a=undo]')
    g.wait_for_timeout(300)
    ck('  hoàn tác trả lại phiếu cũ', len(ev(DS)) == 2 and ev("()=>KT.S.journal.filter(l=>l.ct==='KT26-0002').length") == 3, ev(DS))
    ev('()=>KT.ui.act.thuads()')
    g.click('[data-a=thuagop]')
    g.wait_for_timeout(300)
    ck(
        '  gộp cả hai chỗ một lần: hết chỗ thừa, số dư như cũ',
        ev(DS) == [] and ev(DU) == du and ev('()=>KT.S.journal.filter(l=>/^KT26/.test(l.ct)).length') == 0,
        ev(DS),
    )
    r = ev("()=>KT.audit().filter(i=>/^BN26-001[78]$/.test(i.ct)&&i.sev!=='info').map(i=>i.code+' '+i.msg)")
    ck('  chứng từ sau khi gộp không sinh ra cảnh báo nào', r == [], r)
    r = ev("()=>['2026-08','2026-09'].map(m=>KT.tax.daNopBH('bh',m))")
    ck('  bảo hiểm tháng 8, 9 vẫn là đã nộp đủ', r == [1600000, 1600000], r)

    VONG = {
        'nộp gộp thuế GTGT rồi chuyển sang TNDN': (
            [
                ('20/04', 'BN1', '33311', '1121', 5000000, 'Nộp thuế GTGT và TNDN quý 1'),
                ('20/04', 'KT1', '3334', '33311', 2000000, 'Chuyển phần thuế TNDN'),
            ],
            [['BN1', '33311', '1121', 3000000], ['BN1', '3334', '1121', 2000000]],
        ),
        'chuyển cho 1388 rồi trả 331': (
            [
                ('02/03', 'BN1', '1388', '1121', 7000000, 'Chuyển tiền cho Minh Long'),
                ('02/03', 'KT1', '331', '1388', 7000000, 'Trả nợ Minh Long', {'dt': 'N1'}),
            ],
            [['BN1', '331', '1121', 7000000]],
        ),
        'thu vào 3388 rồi chuyển 131': (
            [
                ('02/03', 'BC1', '1121', '3388', 7000000, 'Thu tiền Minh Long'),
                ('02/03', 'KT1', '3388', '131', 7000000, 'Minh Long trả tiền hàng'),
            ],
            [['BC1', '1121', '131', 7000000]],
        ),
        'tiền đang chuyển vào ngân hàng ngay trong ngày': (
            [
                ('02/03', 'PC1', '113', '1111', 9000000, 'Nộp tiền vào ngân hàng'),
                ('02/03', 'BC1', '1121', '113', 9000000, 'Tiền đã vào tài khoản'),
            ],
            [['PC1', '1121', '1111', 9000000]],
        ),
        'ghi 242 rồi phân bổ hết ngay trong tháng': (
            [
                ('02/03', 'BN1', '242', '1121', 3000000, 'Mua ghế xoay văn phòng'),
                ('31/03', 'KT1', '6423', '242', 3000000, 'Phân bổ ghế xoay văn phòng'),
            ],
            [['BN1', '6423', '1121', 3000000]],
        ),
        'trích gộp vào 3383 rồi tách': (
            [
                ('31/03', 'BL1', '6421', '3383', 3200000, 'Trích bảo hiểm tháng 3'),
                ('31/03', 'KT1', '3383', '3384', 450000, 'Tách phần BHYT'),
                ('31/03', 'KT1', '3383', '3386', 200000, 'Tách phần BHTN'),
            ],
            [['BL1', '6421', '3383', 2550000], ['BL1', '6421', '3384', 450000], ['BL1', '6421', '3386', 200000]],
        ),
    }
    for ten, (L, sau) in VONG.items():
        moi(g, L)
        a, d = ev(DS), ev(DU)
        r = ev(GHI, ['U01'])
        ck(
            '  ' + ten + ': gộp đúng, số dư không đổi',
            [x[0] for x in a] == ['U01'] and r == '' and ev(DONG) == sau and ev(DU) == d,
            (a, r, ev(DONG)),
        )

    print('== 3. Ghi hai lần ==')
    moi(
        g,
        [
            ('02/03', 'PT1', '1111', '1121', 20000000, 'Rút tiền gửi nhập quỹ'),
            ('03/03', 'BN9', '1111', '1121', 20000000, 'RUT TIEN MAT FT26062123456'),
        ],
    )
    ck(
        'Rút tiền ghi cả phiếu thu lẫn sao kê: nhận ra, không tự xóa khi chưa chọn',
        ev(DS) == [['U02', 2]] and ev(GHI, ['U02']) == 'Chọn cách xử lý' and len(ev(DONG)) == 2,
        ev(DS),
    )
    ck(
        '  bỏ một, giữ dòng có mã ngân hàng',
        ev(GHI, ['U02', {'cach': 'bo'}]) == '' and ev(DONG) == [['BN9', '1111', '1121', 20000000]],
        ev(DONG),
    )
    HD = {'hd': '123', 'dt': 'N1'}
    moi(
        g,
        [
            ('02/03', 'MH1', '6423', '331', 1000000, 'Mua mực in', HD),
            ('02/03', 'MH1', '1331', '331', 100000, 'Thuế GTGT mực in', HD),
            ('03/03', 'MH2', '6423', '331', 1000000, 'Mua mực in', HD),
            ('03/03', 'MH2', '1331', '331', 100000, 'Thuế GTGT mực in', HD),
        ],
    )
    ck(
        'Một hóa đơn nhập hai lần: bỏ cả phiếu gồm dòng thuế',
        ev(DS) == [['U02', 4]] and ev(GHI, ['U02', {'cach': 'bo'}]) == '' and [x[0] for x in ev(DONG)] == ['MH1', 'MH1'],
        ev(DONG),
    )

    # tay: hóa đơn 1.100.000 đã ghi 331; lần trả tiền ghi lại vào chi phí → phải là trả 331
    V = {'hd': '77', 'dt': 'N2'}
    moi(
        g,
        [
            ('02/03', 'MH1', '6427', '331', 1000000, 'Dịch vụ viễn thông tháng 2', V),
            ('02/03', 'MH1', '1331', '331', 100000, 'Thuế GTGT viễn thông', V),
            ('10/03', 'BN1', '6427', '1121', 1000000, 'Thanh toán cước viễn thông', {'dt': 'N2'}),
            ('10/03', 'BN1', '1331', '1121', 100000, 'Thuế GTGT cước viễn thông', {'dt': 'N2'}),
        ],
    )
    r = [
        ev(DS),
        ev(GHI, ['U03', {'cach': 'doi'}]),
        ev(DONG)[2:],
        ev("()=>[KT.compute().bal('331','2026-12-31'),KT.compute().bal('6427','2026-12-31'),KT.compute().bal('1331','2026-12-31')]"),
    ]
    ck(
        'Chi phí ghi qua 331 rồi lại ghi thẳng tiền: đổi thành trả nợ, chi phí và thuế hết gấp đôi',
        r == [[['U03', 4]], '', [['BN1', '331', '1121', 1100000]], [0, 1000000, 100000]],
        r,
    )
    moi(
        g,
        [
            ('02/03', 'HD1', '131', '5113', 2000000, 'Thiết kế logo Hoa Mai', {'dt': 'K1'}),
            ('02/03', 'HD1', '131', '33311', 200000, 'Thuế GTGT thiết kế logo', {'dt': 'K1'}),
            ('08/03', 'BC1', '1121', '5113', 2200000, 'Hoa Mai trả tiền thiết kế logo', {'dt': 'K1'}),
        ],
    )
    r = [ev(DS), ev(GHI, ['U03', {'cach': 'doi'}]), ev("()=>[KT.compute().bal('131','2026-12-31'),KT.compute().bal('5113','2026-12-31')]")]
    ck('Doanh thu ghi lúc xuất hóa đơn rồi ghi lại lúc thu tiền: đổi thành thu nợ', r == [[['U03', 3]], '', [0, -2000000]], r)
    moi(
        g,
        [
            ('31/03', 'BL1', '6421', '3341', 9000000, 'Tiền lương – Lê Văn Cường T03/2026'),
            ('31/03', 'BL1', '3341', '3383', 720000, 'BHXH 8% trừ lương – Lê Văn Cường T03/2026'),
            ('05/04', 'BN1', '6421', '1121', 8280000, 'Trả lương tháng 3/2026 Lê Văn Cường'),
        ],
    )
    r = [
        ev(DS),
        ev("()=>KT.audit().filter(i=>i.code==='D22').length"),
        ev(GHI, ['U03', {'cach': 'doi'}]),
        ev("()=>[KT.compute().bal('3341','2026-12-31'),KT.compute().bal('6421','2026-12-31'),KT.lg.bang('2026-03').rows[0].so.tra]"),
    ]
    ck(
        'Trả lương ghi thẳng vào chi phí khi lương đã trích: đổi thành trả 334, phiếu lương thấy tiền đã trả',
        r == [[['U03', 2]], 0, '', [0, 9000000, 8280000]],
        r,
    )
    moi(
        g,
        [
            ('02/03', 'BN1', '331', '1121', 3300000, 'Trả trước Kim Sơn in catalogue', {'dt': 'N3'}),
            ('15/03', 'MH1', '6417', '1121', 3000000, 'In catalogue Kim Sơn', {'dt': 'N3'}),
            ('15/03', 'MH1', '1331', '1121', 300000, 'Thuế in catalogue Kim Sơn', {'dt': 'N3'}),
        ],
    )
    r = [ev(DS), ev(GHI, ['U03', {'cach': 'doi'}]), ev(DONG)[1:], ev("()=>KT.compute().bal('331','2026-12-31')")]
    ck(
        'Đã trả trước qua 331, hóa đơn về lại ghi chi tiền: tiền chỉ ra một lần',
        r == [[['U03', 3]], '', [['MH1', '6417', '331', 3000000], ['MH1', '1331', '331', 300000]], 0],
        r,
    )

    print('== 4. Triệt tiêu, dòng tổng, nộp gộp ==')
    moi(g, [('02/03', 'KT1', '3384', '3383', 474300, 'Chuyển BHYT'), ('12/03', 'KT2', '3383', '3384', 474300, 'Chuyển BHYT')])
    ck(
        'Hai dòng ngược chiều cùng số: bỏ cả hai, số dư không đổi',
        ev(DS) == [['U04', 2]] and ev(GHI, ['U04', {'cach': 'ca2'}]) == '' and ev(DONG) == [],
        ev(DONG),
    )
    moi(
        g,
        [
            ('02/03', 'MH1', '6423', '331', 1000000, 'Mua giấy'),
            ('02/03', 'MH1', '1331', '331', 100000, 'Thuế GTGT'),
            ('02/03', 'MH1', '6423', '331', 1100000, 'Tổng cộng'),
        ],
    )
    ck(
        'Dán cả dòng tổng cộng: bỏ dòng tổng, còn 1.100.000',
        ev(DS) == [['U05', 3]] and ev(GHI, ['U05']) == '' and sum(x[3] for x in ev(DONG)) == 1100000,
        ev(DONG),
    )
    BL8 = [
        ('31/08', 'BL8', '6421', '3383', 875000, 'BHXH 17,5%'),
        ('31/08', 'BL8', '6421', '3384', 150000, 'BHYT 3%'),
        ('31/08', 'BL8', '6421', '3386', 50000, 'BHTN 1%'),
        ('31/08', 'BL8', '3341', '3383', 400000, 'BHXH 8%'),
        ('31/08', 'BL8', '3341', '3384', 75000, 'BHYT 1,5%'),
        ('31/08', 'BL8', '3341', '3386', 50000, 'BHTN 1%'),
    ]
    moi(g, BL8 + [('15/09', 'BN1', '3383', '1121', 1610000, 'Nộp BHXH, BHYT, BHTN tháng 8/2026 và tiền chậm đóng')])
    r = [ev(DS), ev(GHI, ['U06']), ev(DONG)[6:], ev("()=>['3383','3384','3386','811'].map(k=>KT.compute().bal(k,'2026-12-31'))")]
    # tay: 1.275.000 + 225.000 + 100.000 = 1.600.000; còn 10.000 là tiền chậm đóng
    ck(
        'Nộp bảo hiểm gộp vào 3383: tự chia theo số còn nợ, phần dư là tiền chậm đóng',
        r
        == [
            [['U06', 1]],
            '',
            [
                ['BN1', '3383', '1121', 1275000],
                ['BN1', '3384', '1121', 225000],
                ['BN1', '3386', '1121', 100000],
                ['BN1', '811', '1121', 10000],
            ],
            [0, 0, 0, 10000],
        ],
        r,
    )
    moi(g, BL8 + [('15/09', 'BN1', '3383', '1121', 1610000, 'Nộp bảo hiểm tháng 8/2026')])
    r = ev(GHI, ['U06', {'k3383': '1.000.000'}])
    ck('  sửa số cho cộng lại không đủ thì không ghi', 'chưa đúng số đã nộp' in r and len(ev(DONG)) == 7, r)
    moi(
        g,
        [
            ('31/03', 'HD1', '131', '33311', 3000000, 'Thuế GTGT bán hàng'),
            ('31/03', 'KT1', '8211', '3334', 1500000, 'Thuế TNDN tạm tính quý 1'),
            ('30/04', 'BN1', '33311', '1121', 4500000, 'Nộp thuế GTGT, TNDN quý 1'),
        ],
    )
    r = [ev(DS), ev(GHI, ['U06']), ev(DONG)[2:]]
    ck(
        'Nộp thuế gộp vào 33311: chia đúng cho GTGT và TNDN',
        r == [[['U06', 1]], '', [['BN1', '33311', '1121', 3000000], ['BN1', '3334', '1121', 1500000]]],
        r,
    )

    print('== 5. Không báo oan ==')
    N1, N2 = {'dt': 'N1'}, {'dt': 'V1'}
    OAN = {
        'mua chịu rồi trả tiền cùng ngày': [
            ('02/03', 'MH1', '6427', '331', 500000, 'Mua dịch vụ', N1),
            ('02/03', 'BN1', '331', '1121', 500000, 'Trả tiền dịch vụ', N1),
        ],
        'trích và nộp thuế TNDN cùng ngày': [
            ('30/04', 'KT1', '8211', '3334', 500000, 'Chi phí thuế TNDN'),
            ('30/04', 'BN1', '3334', '1121', 500000, 'Nộp thuế TNDN'),
        ],
        'tiền chậm nộp thuế qua 3339': [
            ('30/04', 'KT1', '811', '3339', 500000, 'Tiền chậm nộp thuế'),
            ('30/04', 'BN1', '3339', '1121', 500000, 'Nộp tiền chậm nộp'),
        ],
        'giám đốc trả hộ rồi công ty hoàn lại': [
            ('02/03', 'KT1', '6428', '3388', 500000, 'Giám đốc trả hộ tiền taxi'),
            ('02/03', 'BN1', '3388', '1121', 500000, 'Hoàn tiền giám đốc trả hộ taxi'),
        ],
        'khấu trừ thuế GTGT cuối tháng': [
            ('31/03', 'HD1', '131', '33311', 900000, 'Thuế GTGT bán hàng'),
            ('31/03', 'KT1', '33311', '1331', 500000, 'Khấu trừ thuế GTGT tháng 3'),
        ],
        'nhận nhầm tiền rồi trả lại': [
            ('02/03', 'BC1', '1121', '3388', 6700000, 'Nhận nhầm tiền'),
            ('09/03', 'BN1', '3388', '1121', 6700000, 'Trả lại tiền nhầm'),
        ],
        'tạm ứng, thanh toán, hoàn ứng cùng ngày': [
            ('02/03', 'PC1', '141', '1111', 2000000, 'Tạm ứng công tác', N2),
            ('02/03', 'KT1', '6428', '141', 1500000, 'Công tác phí', N2),
            ('02/03', 'PT1', '1111', '141', 500000, 'Hoàn ứng', N2),
        ],
        'hai hóa đơn khác số cùng số tiền': [
            ('02/03', 'PC1', '6423', '1111', 1200000, 'Mua mực in', {'hd': '1'}),
            ('02/03', 'PC2', '6423', '1111', 1200000, 'Mua mực in', {'hd': '2'}),
        ],
        'tiền thuê hằng tháng': [(f'02/0{m}', f'PC{m}', '6427', '1111', 1200000, 'Thuê kho') for m in range(3, 7)],
        'mua chợ hằng ngày cùng số tiền': [(f'{i:02}/03', f'PC{i}', '6427', '1111', 200000, 'Mua rau') for i in range(1, 12)],
        'nộp tiền bán hàng hằng ngày': [
            (f'{i:02}/03', f'PC{i}', '1121', '1111', 5000000, 'Nộp tiền bán hàng vào ngân hàng') for i in range(1, 12)
        ],
        'hai lần phí ngân hàng một ngày': [('02/03', f'BN{i}', '6428', '1121', 55000, 'Phi chuyen tien') for i in (1, 2)],
        'bán lẻ nhiều đơn bằng tiền nhau': [('02/03', f'PT{i}', '1111', '5111', 100000, 'Bán lẻ') for i in range(6)],
        'đã trả hết nợ, lần sau mua trả tiền ngay': [
            ('02/03', 'MH1', '6427', '331', 1000000, 'Thuê kho', N1),
            ('05/03', 'BN1', '331', '1121', 1000000, 'Trả thuê kho', N1),
            ('20/03', 'PC1', '6427', '1111', 1000000, 'Thuê kho', N1),
        ],
        'tháng này nợ, tháng trước trả thẳng': [
            ('02/03', 'MH1', '6427', '331', 1000000, 'Thuê kho tháng 3', N1),
            ('20/03', 'PC1', '6427', '1111', 1000000, 'Thuê kho tháng 2', N1),
        ],
        'trích trước rồi hoàn nhập': [
            ('02/03', 'KT1', '6427', '335', 4000000, 'Trích trước tiền điện'),
            ('28/03', 'KT2', '335', '6427', 4000000, 'Hoàn nhập trích trước tiền điện'),
        ],
        'ba món cộng lại bằng nhau': [
            ('02/03', 'MH1', '6423', '331', s, d) for s, d in ((500000, 'Mua giấy'), (500000, 'Mua bút'), (1000000, 'Mua mực'))
        ],
        'nộp đúng riêng BHXH': BL8 + [('15/09', 'BN1', '3383', '1121', 1275000, 'Nộp BHXH tháng 8/2026')],
        'chia ngay trên chứng từ nộp': BL8
        + [
            ('15/09', 'BN1', k, '1121', s, 'Nộp BHXH, BHYT, BHTN tháng 8')
            for k, s in (('3383', 1275000), ('3384', 225000), ('3386', 100000))
        ],
    }
    for ten, L in OAN.items():
        moi(g, L)
        ck('  ' + ten, ev(DS) == [], ev('()=>KT.thua.ds().map(g=>g.msg)'))

    print('== 6. Giữ nguyên, khóa sổ, giấy tờ, chế độ hộ kinh doanh ==')
    CAP = [
        ('15/09', 'BN1', '3383', '1121', 3439937, 'Nộp BHXH tháng 8, 9'),
        ('15/09', 'KT1', '3384', '3383', 474300, 'Chia khoản nộp BHXH: phần BHYT'),
    ]
    moi(g, CAP)
    ev(GHI, ['U01', {'cach': 'giu'}])
    a = ev(DS)
    ev('()=>KT.setState(JSON.parse(JSON.stringify(KT.S)))')
    ck('Chọn giữ nguyên: không nhắc nữa, lưu rồi mở lại vẫn nhớ', a == [] and ev(DS) == [] and len(ev(DONG)) == 2, (a, ev(DS)))
    moi(g, CAP)
    ev("()=>{KT.S.lockedUntil='2026-09-30';KT.touch(true)}")
    ck('Kỳ đã khóa sổ: không đề nghị gộp', ev(DS) == [], ev(DS))
    moi(g, CAP)
    ev(
        "()=>{const k=KT.vdk('KT1','2026-09-15');KT.S.vdoc={[k]:{kem:[{t:'Thông báo C12',r:true,ok:true}]}};KT.hs.ds().push({id:'g1',ct:k,gt:'Phiếu kế toán',tt:'xong'});KT.touch(true)}"
    )
    ev(GHI, ['U01'])
    r = ev(
        "()=>{const k=KT.vdk('BN1','2026-09-15');return [KT.S.vdoc[k].kem.map(x=>x.t),KT.hs.ds()[0].ct===k,Object.keys(KT.S.vdoc).length]}"
    )
    ck('Giấy tờ đã đánh dấu, đã lưu của phiếu bị gộp chuyển sang chứng từ còn lại', r == [['Thông báo C12'], True, 1], r)
    moi(g, CAP)
    r = ev("()=>{const i=KT.audit().find(x=>x.code==='U01'),h=KT.fix.html(i);return [i.sev,h.includes('thuaxem'),h.includes('Chấp nhận')]}")
    ck('Màn Kiểm tra và Chốt tháng có đề xuất, nút xem trước', r == ['info', True, True], r)
    moi(g, [('02/03', 'PC1', '6423', '1111', 1200000, 'Mua mực in'), ('03/03', 'PC2', '6423', '1111', 1200000, 'Mua mực in')], '152')
    r = ev('()=>KT.thua.ds().map(g=>[g.ma,/6423|1111/.test(g.msg)])')
    ck('Hộ kinh doanh: vẫn nhắc ghi hai lần, không hiện tài khoản', r == [['U02', False]], r)
    moi(g, CAP, '152')
    ck('  không nói chuyện đi vòng qua tài khoản', ev(DS) == [], ev(DS))

    print('== 7. Nghiệp vụ liền kề trong ảnh ==')
    moi(
        g,
        [
            (
                f'{d}/09',
                f'BC{i}',
                '1121',
                '1111',
                s,
                'Nộp tiền mặt của công ty vào tài khoản ngân hàng (Trần Bình chuyển từ tài khoản cá nhân) – chuyen tien gop von',
            )
            for i, (d, s) in enumerate((('05', 3000000), ('15', 1000000)))
        ],
    )
    r = ev("()=>KT.audit().filter(i=>i.code==='D30').map(i=>[i.sev,i.quy.length,KT.fix.canTay(KT.fix.propose(i))])")
    ck('Cá nhân chuyển hộ tiền quỹ vào ngân hàng: hỏi một lần cho cả hai dòng, không tự đổi tài khoản', r == [['info', 2, True]], r)
    ev("()=>{KT.fix.propose(KT.audit().find(i=>i.code==='D30')).apply({act:'giu'});KT.touch(true)}")
    ck('  trả lời là tiền quỹ thì thôi nhắc', ev("()=>KT.audit().filter(i=>i.code==='D30').length") == 0)
    r = ev('()=>KT.giay35(KT.S.journal[0]).chinh.map(x=>x.n)')
    ck('  giấy tờ: giấy báo Có của ngân hàng và phiếu chi xuất quỹ', r == ['Giấy báo Có', 'Phiếu chi'], r)
    moi(
        g,
        [
            ('15/09', 'KT1', '811', '3383', 67137, 'Tiền chậm đóng BHXH, BHYT, BHTN'),
            ('15/09', 'KT2', '3384', '3383', 474300, 'Chia khoản nộp BHXH'),
        ],
    )
    r = ev('()=>KT.S.journal.map(l=>[KT.nvClassify(l),KT.giay35(l).chinh.map(x=>x.ng)])')
    ck(
        'Dòng chia khoản, dòng chậm đóng được nhận đúng việc: một giấy bên ngoài, một giấy nội bộ',
        r == [['cham_bh', ['bn', 'nb']], ['chia_bh', ['bn', 'nb']]],
        r,
    )

    print('== 8. Mẫu nộp bảo hiểm, trả lương lấy số từ bảng lương và Sổ PS ==')
    L2 = [(ng.replace('31/08', '30/09'), 'BL9', no, co, st, dg) for ng, ct, no, co, st, dg in BL8]
    LG = [
        ('31/08', 'BL8', '6421', '3341', 5000000, 'Tiền lương – Lê Văn Cường T08/2026'),
        ('30/09', 'BL9', '6421', '3341', 5000000, 'Tiền lương – Lê Văn Cường T09/2026'),
    ]
    TEN = lambda L: [(a, b, c, d, e, f + (' – Lê Văn Cường T0%s/2026' % a[4])) for a, b, c, d, e, f in L]
    moi(g, LG + TEN(BL8 + L2))
    ev("()=>{KT.ui.go('lap')}")
    ev("()=>KT.ui.act.lappick({dataset:{id:'nop_bh'}})")
    ph = g.get_attribute('#wz_ym', 'placeholder')
    for o, v in (('ng', '15/10/2026'), ('ym', '8/2026'), ('den', '09/2026'), ('cham', '67.137'), ('dg', 'Nộp bảo hiểm tháng 08, 09')):
        g.fill('#wz_' + o, v)
    g.keyboard.press('Tab')
    thg = g.input_value('#wz_ym')
    g.click('#laphost [data-a=lapsave] >> nth=0')
    g.wait_for_timeout(200)
    r = ev("()=>KT.S.journal.slice(14).map(l=>[l.no,l.co,l.st,l.tn||''])")
    # tay: hai tháng × (1.275.000; 225.000; 100.000)
    ck(
        'Nộp bảo hiểm hai tháng kèm tiền chậm đóng: một chứng từ chia sẵn từng quỹ, không cần phiếu chia khoản',
        r == [['3383', '112', 2550000, ''], ['3384', '112', 450000, ''], ['3386', '112', 200000, ''], ['811', '112', 67137, 'PHAT']]
        and ev(DS) == [],
        (r, ev(DS)),
    )
    ck('  ô tháng nói rõ dạng nhập, gõ 8/2026 hiểu là 08/2026', ph == 'mm/yyyy' and thg == '08/2026', (ph, thg))
    r = ev(
        "()=>[['x','x'],['','2026-08'],['2026-09','2026-08']].map(([ym,den])=>KT.tpl('nop_bh').build({ng:'2026-10-15',ym,den,tt:'112',kp:'0',dg:'Nộp'}).map(l=>l.st))"
    )
    ck(
        '  ô tháng gõ sai hoặc để trống thì không lập dòng nào; tháng cuối nhỏ hơn tháng đầu thì chỉ nộp tháng đầu',
        r == [[], [], [1275000, 225000, 100000]],
        r,
    )
    TRA = "o=>KT.tpl('tra_luong').build({ng:'2026-10-05',ym:'2026-09',tt:'112',dg:'Trả lương tháng 9/2026'}).map(l=>l.st)"
    a = ev(TRA)
    ev(
        "()=>{KT.S.journal.push({id:KT.newId(),ct:'BNX',ng:'2026-10-05',no:'3341',co:'1121',st:3000000,dg:'Trả lương tháng 9/2026 Lê Văn Cường'});KT.touch(true)}"
    )
    b1 = ev(TRA)
    ev(
        "()=>{KT.S.journal.push({id:KT.newId(),ct:'BNY',ng:'2026-10-09',no:'3341',co:'1121',st:1475000,dg:'Trả lương tháng 9/2026 Lê Văn Cường'});KT.touch(true)}"
    )
    c = [ev(TRA), ev("()=>KT.tpl('tra_luong').info({ym:'2026-09'})")]
    # tay: 5.000.000 − 525.000 = 4.475.000
    ck(
        'Trả lương: đề xuất đúng phần còn nợ, trả đủ rồi thì không lập nữa',
        [a, b1, c] == [[4475000], [1475000], [[], 'Lương tháng 09/2026 đã trả đủ theo Sổ PS.']],
        (a, b1, c),
    )

    print('== 9. Phiếu lương: ngày công, tăng ca, nghỉ phép, 14 ngày, số tờ ==')
    BLG = [('31/08', 'BL8', '6421', '3341', 5000000, 'Tiền lương – Lê Văn Cường T08/2026')] + TEN(BL8)
    moi(g, BLG + [('05/09', 'BN1', '3341', '1121', 4475000, 'Trả lương tháng 8/2026 Lê Văn Cường')])
    MO = "()=>{KT.ui.per={k:'month',y:2026,m:8,q:3};KT.ui.go('luong28');KT.ui.sub.l28={tab:'phieu'};KT.ui.render()}"
    PH = "()=>KT.lg.phieu(KT.lg.bang('2026-08').rows[0],'2026-08').replace(/<[^>]+>/g,' ').replace(/ +/g,' ')"
    r = ev(PH)
    ck(
        'Phiếu luôn có dòng tăng ca, thưởng; không in phần công ty đóng khi chưa chọn',
        'Tiền làm thêm giờ' in r and 'Thưởng' in r and 'Công ty nộp' not in r,
        r,
    )
    ev(MO)
    g.click('[data-a=l28nhap][data-g=cham]')
    g.wait_for_timeout(200)
    ck('Một nút tạo hồ sơ và mở chấm công', ev('()=>[KT.ui.at,KT.S.employees.length]') == ['chamcong', 1])
    # tháng 8/2026 chuẩn 26 ngày; giờ = 5.000.000 / 26 / 8; phép 2 ngày; tăng ca 3 giờ × 150%
    ev(
        "()=>{const c=KT.cc;c.dat('NV01','2026-08-04','P');c.dat('NV01','2026-08-05','P');KT.S.payroll['2026-08'].rows.NV01.lt=[{d:'2026-08-06',tu:'17:00',den:'20:00'}];c.ap('NV01','2026-08');KT.touch(true)}"
    )
    ot = round(5000000 / 26 / 8 * 3 * 1.5)
    x = ev("()=>KT.lg.xemGhiLai('2026-08','NV01')")
    ck(
        'Xem trước ghi lại: thêm đúng tiền tăng ca, bảo hiểm giữ nguyên',
        x['cu'] == {'tong': 5000000, 'tru': 525000, 'nhan': 4475000}
        and x['moi'] == {'tong': 5000000 + ot, 'tru': 525000, 'nhan': 4475000 + ot},
        x,
    )
    ev(MO)
    g.click('[data-a=l28lai]')
    g.click('[data-a=l28laiok]')
    g.wait_for_timeout(200)
    t = ev(PH)
    r = ev(
        "()=>[KT.lg.khop(2026)[0].tt,KT.compute().bal('3341','2026-12-31'),KT.compute().bal('334','2026-12-31'),KT.S.journal.filter(l=>l.ct==='BL8').length,KT.lg.thong('2026-08').filter(q=>q.lech).length]"
    )
    ck('  ghi lại: bảng lương, phiếu, sổ khớp nhau; còn nợ đúng tiền tăng ca', r == [['khop'][0], -ot, -ot, 7, 0], (r, ot))
    ck(
        '  phiếu hiện lương chia ngày công, ngày phép riêng, giờ tăng ca',
        all(q in t for q in ('÷ 26 × 24 ngày', '÷ 26 × 2 ngày', 'nghỉ phép năm 2', '3 giờ × 150%', 'CÔNG TY CÒN PHẢI TRẢ', f'{ot:,}'.replace(',', '.'))),
        t,
    )
    B14 = "n=>{KT.S.employees[0].vao='2026-01-01';KT.S.payroll={'2026-07':{std:26,rows:{NV01:n}}};KT.touch(true);return KT.hr.month('2026-07').rows[0].c.bhNLD>0}"
    r = [ev(B14, q) for q in ({'ngayCong': 14}, {'ngayCong': 13}, {'ngayCong': 12}, {'ngayCong': 12, 'khongDongBH': False})]
    ck(
        'Chuẩn 26: làm 14 hoặc 13 ngày vẫn đóng; làm 12 ngày (nghỉ 14 không lương) không đóng, trừ khi thỏa thuận',
        r == [True, True, False, True],
        r,
    )
    r = ev(
        "()=>['a4','a5n','a5','a5x2'].map(k=>{const T=KT.dan.trang(KT.lg.phieu(KT.lg.bang('2026-08').rows[0],'2026-08'),{phieu:k});return [T.length,T.reduce((s,t)=>s+t.querySelectorAll('.lien40').length,0)]})"
    )
    ck('Phiếu lương dài vẫn gọn một tờ ở mọi khổ giấy, không cắt sang tờ hai', [x[0] for x in r] == [1, 1, 1, 1], r)
    r = ev(
        "()=>{const T=KT.dan.trang('<div class=\"in-phieu\"><h2>PHIẾU CHI</h2><p>Nội dung</p></div>',{phieu:'a5x2'});return [T.length,[...T[0].querySelectorAll('.lien40')].map(x=>x.textContent)]}"
    )
    ck('Phiếu ngắn in hai liên trên một tờ thì ghi rõ liên giao, liên lưu', r == [1, ['Liên 1: giao người nhận', 'Liên 2: công ty lưu']], r)
    ck('Không có lỗi JavaScript', not loi, loi[:3])
    b.close()
print(f'{sum(kq)}/{len(kq)} đạt')
sys.exit(0 if all(kq) else 1)
