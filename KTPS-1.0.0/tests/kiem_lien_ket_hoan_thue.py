"""Hoàn thuế GTGT và giao dịch liên kết. Số trông đợi tính tay ghi ở từng bài. Chạy: python3 kiem_lien_ket_hoan_thue.py"""

import os
import sys

from playwright.sync_api import sync_playwright

F = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'KeToanPS.html')
kq = []


def ck(t, ok, ct=''):
    kq.append(bool(ok))
    print(('ĐẠT  ' if ok else 'HỎNG ') + t)
    if not ok:
        print('     phần mềm:', ct)


MOI = """([J,x,P])=>{const S=KT.newState();S.accounts=KT.defaultAccounts();Object.assign(S.company,{name:'CTY AN PHU',mst:'0100109106',fyStart:'2026-01-01',ngayDangKy:'2020-01-01',vonDieuLe:5e9,kyGTGT:'quy',loaiHinh:'SX',tknh:'12345678',giamDoc:'Trần Văn An'},x||{});
S.partners=[{code:'KH1',name:'Khách Nhật',type:'KH',mst:''},{code:'KH2',name:'Công ty trong nước',type:'KH',mst:'0301234567'},{code:'NCC1',name:'Công ty Nguyên liệu',type:'NCC',mst:'0302222222'},{code:'CSH01',name:'Trần Văn An',type:'CSH',mst:''},{code:'ME',name:'Công ty mẹ',type:'NCC',mst:'0109999999'}];
Object.entries(P||{}).forEach(([c,o])=>Object.assign(S.partners.find(p=>p.code===c),o));
S.opening=[{tk:'1121',dt:'',vt:'',sl:'',no:5e9,co:0},{tk:'4111',dt:'CSH01',vt:'',sl:'',no:0,co:5e9}];
S.journal=J.map((r,i)=>({id:'x'+i,ct:r[0],ng:r[1],dg:r[2],no:r[3],co:r[4],st:r[5]*1e6,...(r[6]||{})}));KT.setState(S);KT.ui.sub={};KT.ui.per={k:'year',y:2026,m:12,q:4};KT.touch(true);KT.ui.closeModal();KT.ui.go('hoanthue')}"""


def hd(so, ngay, dt, thue):
    return {'dt': dt, 'thue': thue, 'hd': so, 'kh': '1C26TAA', 'nhd': ngay}


def ban(so, ngay, dt, tien, thue):
    r = [['HD' + so, ngay, 'Bán hàng', '131', '5112', tien, hd(so, ngay, dt, thue)]]
    if thue in ('10', '5'):
        r.append(['HD' + so, ngay, 'Thuế GTGT', '131', '33311', tien * int(thue) / 100, {**hd(so, ngay, dt, thue), 'gt': tien * 1e6}])
    return r


def mua(so, ngay, tien, tk='1521', tkt='1331', co='1121'):
    return [
        ['MH' + so, ngay, 'Mua nguyên liệu', tk, co, tien, hd(so, ngay, 'NCC1', '10')],
        ['MH' + so, ngay, 'Thuế GTGT đầu vào', tkt, co, tien / 10, {**hd(so, ngay, 'NCC1', '10'), 'gt': tien * 1e6}],
    ]


HOAN = "k=>{const r=KT.hoan.tinh(k||'');return r&&[r.loai,r.duoc,r.dat,r.vuot||0,r.ky.map(x=>x.per.key)]}"

with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    g = b.new_page(viewport={'width': 1366, 'height': 850})
    loi = []
    g.on('pageerror', lambda e: loi.append(str(e)))
    ev = g.evaluate
    g.goto('file://' + os.path.abspath(F))
    g.wait_for_function('()=>window.KT&&KT.ui&&KT.S&&KT.hoan&&KT.lk')

    # ---------- 1. hoàn thuế xuất khẩu
    # xuất khẩu 8 tỷ, trong nước 2 tỷ, đầu vào 900 triệu: phần xuất khẩu 80% = 720; trong nước nộp 200 - 180 = 20; còn 700; trần 10% x 8 tỷ = 800
    XK = ban('1', '2026-08-10', 'KH1', 8000, '0') + ban('2', '2026-08-15', 'KH2', 2000, '10') + mua('7', '2026-07-20', 9000)
    ev(MOI, [XK, None, None])
    r = ev(HOAN, '')
    ck('Xuất khẩu 8 tỷ, nội địa 2 tỷ, đầu vào 900 triệu: hoàn 700 triệu', r == ['xk', 700000000, True, 0, ['2026-Q3']], r)
    r = ev("()=>KT.audit().filter(i=>i.code==='G03').length")
    ck('  tự nhắc là có thể đề nghị hoàn', r == 1, r)
    g.click('[data-a=ht108ghi]')
    g.wait_for_timeout(200)
    r = ev("()=>{const v=KT.tax.vatSeries('2026-09-30')[0].v;return [v[41],v[42],v[43],KT.audit().filter(i=>i.code==='G03').length]}")
    ck('  ghi vào tờ khai: [41] 700, [42] 700, [43] 0, hết nhắc', r == [700000000, 700000000, 0, 0], r)
    ev('()=>KT.ui.act.ht108in()')
    g.wait_for_timeout(400)
    t = ev("()=>document.querySelector('#modal').innerText")
    ck(
        '  Phụ lục 01-8/GTGT có số tiền, kỳ, hóa đơn mua, số tài khoản',
        all(x in t for x in ('01-8/GTGT', '700.000.000', 'Quý 3/2026', '0302222222', '12345678')),
        t[:300],
    )
    ev('()=>KT.ui.closeModal()')
    # theo dõi riêng: đầu vào của hàng xuất khẩu 850; trong nước 200 - 50 = 150; còn 700
    ev("()=>{KT.S.filings['hoan:2026-Q3']={rieng:850e6};KT.touch(true)}")
    r = ev("()=>{const r=KT.hoan.tinh('');return [r.cho,r.noiDia,r.sau]}")
    ck('  theo dõi riêng đầu vào hàng xuất khẩu 850: trừ 150 nội địa, còn 700', r == [850000000, 150000000, 700000000], r)
    # xuất khẩu 4 tỷ, đầu vào 900: trần 400, vượt 500 chuyển kỳ sau
    ev(MOI, [ban('1', '2026-08-10', 'KH1', 4000, '0') + mua('7', '2026-07-20', 9000), None, None])
    r = ev(HOAN, '')
    ck('Xuất khẩu 4 tỷ, đầu vào 900 triệu: chỉ hoàn 10% là 400, còn 500 chuyển lần sau', r[:4] == ['xk', 400000000, True, 500000000], r)
    ev(MOI, [ban('1', '2026-08-10', 'KH1', 4000, '0') + mua('7', '2026-07-20', 2500), None, None])
    r = ev(HOAN, '')
    ck('  đầu vào 250 triệu, dưới 300: chưa được hoàn', r[2] is False, r)
    # ba quý: quý 1 đã hoàn thì lần sau tính từ quý 2
    ev(
        MOI,
        [
            ban('1', '2026-02-10', 'KH1', 5000, '0')
            + mua('7', '2026-01-20', 4000)
            + ban('2', '2026-05-10', 'KH1', 5000, '0')
            + mua('8', '2026-04-20', 3500),
            None,
            None,
        ],
    )
    ev("()=>{KT.S.filings['gtgt:2026-Q1']={a42:4e8};KT.touch(true)}")
    r = ev(HOAN, '')
    ck('  quý 1 đã đề nghị hoàn: lần sau tự tính từ quý 2, được 350', r[1] == 350000000 and r[4] == ['2026-Q2'], r)

    # ---------- đã đề nghị hoàn: số chờ hoàn không khấu trừ tiếp, tiền về không làm lệch tờ khai
    # quý 1: đầu vào 400, hoàn 400. quý 2: đầu ra 60, đầu vào 20: phải nộp 40; bút toán khấu trừ chỉ được 20 dù TK 1331 còn 420
    HAI = (
        ban('1', '2026-02-10', 'KH1', 5000, '0')
        + mua('7', '2026-01-20', 4000)
        + ban('2', '2026-05-10', 'KH2', 600, '10')
        + mua('8', '2026-04-20', 200)
    )
    ev(MOI, [HAI, None, None])
    KTRU = "()=>[KT.tax.vatSeries('2026-06-30')[1].v[40],KT.auto.vatOffset('2026-Q2').lines.reduce((s,l)=>s+l.st,0),KT.tax.vatSeries('2026-06-30').map(x=>[x.v[24],x.v[25],x.v[43]])]"
    ev("()=>{KT.S.filings['gtgt:2026-Q1']={a42:4e8};KT.touch(true)}")
    r = ev(KTRU)
    ck(
        'Quý 1 xin hoàn 400: quý 2 nộp 40, chỉ khấu trừ 20',
        r == [40000000, 20000000, [[400000000, 400000000, 0], [20000000, 20000000, 0]]],
        r,
    )
    ve = "()=>{KT.S.journal.push({id:'hv',ct:'BC9',ng:'2026-05-30',dg:'Kho bạc hoàn thuế GTGT quý 1',no:'1121',co:'1331',st:4e8});KT.touch(true)}"
    ev(ve)
    r = ev(KTRU)
    ck(
        '  tiền hoàn về trong quý 2: tờ khai và số khấu trừ không đổi',
        r == [40000000, 20000000, [[400000000, 400000000, 0], [20000000, 20000000, 0]]],
        r,
    )
    r = ev('()=>KT.audit().filter(i=>/^G0[345]$/.test(i.code)).map(i=>i.code)')
    ck('  đã xin hoàn đủ điều kiện, tiền về đủ: không báo gì', r == [], r)
    r = ev("()=>{KT.S.filings={};KT.touch(true);const i=KT.audit().find(x=>x.code==='G04');return i&&KT.vet(i).chinh.map(l=>l.id)}")
    ck('  tiền về mà tờ khai chưa ghi [42]: báo và chỉ đúng dòng tiền về', r == ['hv'], r)
    ev(MOI, [ban('1', '2026-02-10', 'KH1', 5000, '0') + mua('7', '2026-01-20', 2000), None, None])
    r = ev("()=>{KT.S.filings['gtgt:2026-Q1']={a42:2e8};KT.touch(true);const i=KT.audit().find(x=>x.code==='G05');return i&&i.msg}")
    ck('  xin hoàn 200 triệu khi chưa đủ 300: báo xem lại', bool(r) and 'còn lại từ 300.000.000' in r, r)

    # ---------- 2. chỗ vướng
    ev(MOI, [ban('1', '2026-08-10', 'KH1', 8000, '0') + mua('7', '2026-07-20', 9000) + mua('9', '2026-07-22', 20, co='1111'), None, None])
    r = ev("()=>KT.hoan.vuong(KT.hoan.tinh('')).map(x=>[x.t,x.l.length,x.tien])")
    ck(
        'Hóa đơn 20 triệu trả tiền mặt và khách chưa trả: kể ra, có dòng để xem',
        r == [['Hóa đơn từ 5 triệu trả tiền mặt', 1, 2000000], ['Khách nước ngoài còn nợ tiền hàng', 1, 8000000000]],
        r,
    )
    ck('  trên màn có dòng Sổ PS của từng chỗ', ev("()=>{KT.ui.render();return document.querySelectorAll('.tr106 .vet102').length}") == 2)

    # ---------- 3. dự án đầu tư, thuế suất 5%
    DT = mua('5', '2026-08-01', 6000, '2411' if ev("()=>KT.acc.has('2411')") else '241', '1332')
    ev(MOI, [DT, None, None])
    r = ev(HOAN, '')
    ck('Dự án đầu tư đầu vào 600 triệu, góp đủ vốn 5 tỷ: hoàn 600', r[:3] == ['dt', 600000000, True], r)
    ev(MOI, [DT, {'vonDieuLe': 10e9}, None])
    r = ev(HOAN, '')
    ck('  vốn điều lệ 10 tỷ mới góp 5: không được hoàn', r[:3] == ['dt', 600000000, False], r)
    NAM = [x for i, (a, c) in enumerate((('02-10', '01-20'), ('05-10', '04-20'), ('08-10', '07-20'), ('11-10', '10-20')))
           for x in ban(str(i + 1), '2026-' + a, 'KH2', 1000, '5') + mua(str(i + 11), '2026-' + c, 1500)]  # fmt: skip
    ev(MOI, [NAM, None, None])
    r = ev(HOAN, '')
    # mỗi quý đầu ra 50, đầu vào 150: bốn quý còn 400
    ck('Chỉ bán hàng 5%, đủ bốn quý, còn 400 triệu: hoàn 400', r[:3] == ['5', 400000000, True], r)
    r = ev(HOAN, '2026-Q3')
    ck('  mới ba quý: chưa đủ thời gian', r[2] is False, r)

    # ---------- 4. giao dịch liên kết: khống chế lãi vay
    # doanh thu 1000, giá vốn 380, khấu hao 100, lãi vay 500, lãi tiền gửi 20 (515): lợi nhuận thuần 1000-380-100-500+20 = 40
    # chỉ tiêu 30%: 40 + 500 - 20 + 100 = 620, được trừ 186; lãi vay ròng 480; không được trừ 294
    LAI = [
        ['HD1', '2026-06-01', 'Bán hàng', '131', '5112', 1000, {'dt': 'KH2'}], ['PX1', '2026-06-01', 'Giá vốn hàng bán', '632', '3388', 380], ['KH1', '2026-06-30', 'Khấu hao máy', '6274' if False else '6424', '2141', 100],
        ['BN1', '2026-06-30', 'Trả lãi vay cho Công ty mẹ', '635', '1121', 500, {'dt': 'ME'}], ['BC1', '2026-06-30', 'Lãi tiền gửi ngân hàng', '1121', '515', 20],
    ]  # fmt: skip
    ev(MOI, [LAI, None, {'ME': {'lk': 'A'}}])
    r = ev('()=>{const x=KT.lk.lai(2026);return [x.ln,x.lai,x.gui,x.kh,x.goc,x.tran,x.rong,x.khongTru].map(v=>v/1e6)}')
    ck('Lãi vay 500: mức 30% của 620 là 186, không được trừ 294', r == [40, 500, 20, 100, 620, 186, 480, 294], r)
    r = ev("()=>{const c=KT.tax.cit(2026);return [c.adj.LAIVUOT/1e6,c.v.B4/1e6,c.v.B12/1e6,KT.audit().filter(i=>i.code==='G02').length]}")
    ck('  tự vào quyết toán: lợi nhuận 40 cộng 294 thành 334, có cảnh báo', r == [294, 294, 334, 1], r)
    ev(MOI, [LAI, None, None])
    r = ev('()=>[KT.lk.lai(2026).khongTru,KT.tax.cit(2026).v.B4,KT.audit().filter(i=>/^G0/.test(i.code)).length]')
    ck('  không có bên liên kết thì không khống chế, không nhắc', r == [0, 0, 0], r)
    # năm sau: lợi nhuận 1000, lãi vay 100: mức 30% của 1100 là 330, còn chỗ 230, trừ bù 230 trong 294
    LAI2 = LAI + [
        ['HD9', '2027-05-01', 'Bán hàng', '131', '5112', 1100, {'dt': 'KH2'}],
        ['BN9', '2027-06-30', 'Trả lãi vay cho Công ty mẹ', '635', '1121', 100, {'dt': 'ME'}],
    ]
    ev(MOI, [LAI2, None, {'ME': {'lk': 'A'}}])
    r = ev(
        '()=>{const x=KT.lk.lai(2027),y=KT.lk.lai(2028);return [x.tran/1e6,x.khongTru,x.dung.map(d=>[d.nam,d.v/1e6]),x.giam/1e6,KT.tax.cit(2027).v.B11/1e6,y.truoc.map(t=>t.con/1e6)]}'
    )
    ck('  năm sau còn chỗ 230 thì trừ bù 230, còn 64 chuyển tiếp', r == [330, 0, [[2026, 230]], 230, 230, [0, 0, 0, 64, 0]], r)

    # ---------- 5. đọc giao dịch, miễn trừ, giá độc lập
    GD = [
        ['HD1', '2026-03-01', 'Bán thành phẩm cho Công ty mẹ', '131', '5112', 2000, {'dt': 'ME'}], ['HD2', '2026-03-01', 'Thuế GTGT', '131', '33311', 200, {'dt': 'ME', 'hd': '1'}], ['MH1', '2026-04-01', 'Phí tư vấn quản lý tháng 4', '6427', '331', 300, {'dt': 'ME'}],
        ['BN1', '2026-04-20', 'Trả tiền tư vấn', '331', '1121', 300, {'dt': 'ME'}], ['BC1', '2026-05-01', 'Công ty mẹ cho vay', '1121', '3411', 1000, {'dt': 'ME'}],
    ]  # fmt: skip
    ev(MOI, [GD, None, {'ME': {'lk': 'A'}}])
    r = ev(
        '()=>{const n=KT.lk.nam(2026);return [n.hang.filter(h=>h.dong.length).map(h=>[h.k,h.ban/1e6,h.mua/1e6]),n.tong/1e6,n.vay.length,KT.lk.mien(2026).k]}'
    )
    ck(
        'Bán 2 tỷ, thuê tư vấn 300 triệu, vay 1 tỷ: không tính thuế, tiền trả nợ, tiền gốc',
        r == [[['1.2', 2000, 0], ['2.3', 0, 300]], 2300, 1, '2a'],
        r,
    )
    r = ev(
        "()=>{const p=KT.S.partners.find(x=>x.code==='ME');p.lkTS='0';KT.touch(true);const a=KT.lk.mien(2026).k;p.lkQG='Nhật Bản';KT.touch(true);return [a,KT.lk.mien(2026).k]}"
    )
    ck('  trong nước, cùng thuế suất: miễn kê khai mục III, IV; ở nước ngoài thì chỉ miễn hồ sơ', r == ['1', '2a'], r)
    o = "()=>{const d=new DOMParser().parseFromString(KT.lk.phuLuc1(2026),'text/html');return [...d.querySelectorAll('tr')].filter(t=>/^1.2 /.test(t.innerText||t.textContent)).map(t=>[...t.children].slice(1,5).map(c=>c.textContent.trim()))[0]}"
    r = ev(o)
    ck('  chưa so giá độc lập thì cột giá độc lập, phương pháp để trống', r == ['2.000.000.000', '', '', ''], r)
    r = ev(
        "()=>{KT.S.filings['gdlk:2026']={dl:{'ban:1.2':2500e6,'mua:2.3':250e6}};KT.touch(true);return [KT.lk.nam(2026).tang/1e6,KT.tax.cit(2026).v.B7/1e6]}"
    )
    ck('  giá độc lập bán 2,5 tỷ, mua 250: cộng 500 + 50 vào thu nhập chịu thuế', r == [550, 550], r)
    ev("()=>{KT.ui.per={k:'year',y:2026};KT.ui.go('gdlk');KT.ui.act.lk107in()}")
    g.wait_for_timeout(500)
    t = ev("()=>document.querySelector('#modal').innerText")
    ck(
        '  in Phụ lục I: đủ bốn mục, tên bên liên kết, chênh lệch 500 triệu',
        all(x in t for x in ('MỤC I.', 'MỤC II.', 'MỤC III.', 'MỤC IV.', 'Công ty mẹ', 'Nhật Bản', '500.000.000', '255/2026/NĐ-CP')),
        t[:200],
    )
    ev('()=>KT.ui.closeModal()')
    r = ev("()=>[KT.lk.mien(2025).k,(KT.S.company.loaiHinh='TM',KT.touch(true),1)]")
    ck('  năm không có giao dịch thì không phải kê khai', r[0] == '', r)

    # ---------- 6. chủ cho công ty vay từ 10% vốn góp
    VAY = [['BC1', '2026-03-01', 'Ông An cho công ty mượn tiền', '1121', '3388', 499, {'dt': 'CSH01'}]]
    ev(MOI, [VAY, None, None])
    ck('Chủ cho mượn 499 triệu trên vốn 5 tỷ (dưới 10%): không nhắc', ev('()=>KT.lk.doan(2026).length') == 0)
    ev(MOI, [VAY + [['BC2', '2026-04-01', 'Ông An cho công ty mượn thêm', '1121', '3388', 1, {'dt': 'CSH01'}]], None, None])
    r = ev(
        "()=>{const i=KT.audit().find(x=>x.code==='G01');if(!i)return 0;const v=KT.vet(i).chinh.length;const p=KT.fix.propose(i);p.apply({});KT.touch(true);return [v,KT.S.partners.find(x=>x.code==='CSH01').lk,KT.audit().filter(x=>x.code==='G01').length]}"
    )
    ck('  đủ 500 triệu: nhắc, chỉ ra hai dòng; nhận đề xuất thì đánh dấu hình thức L, hết nhắc', r == [2, 'L', 0], r)

    # ---------- 7. màn hình
    for cd in ('99', '133', '58'):
        ev("c=>{KT.datCheDo(2026,c);KT.touch(true);KT.ui.go('gdlk');KT.ui.go('hoanthue')}", cd)
        g.wait_for_timeout(60)
    ev(MOI, [[], None, None])
    ev("()=>{KT.ui.go('hoanthue');KT.ui.go('gdlk')}")
    ck(
        'Sổ trống, ba chế độ kế toán: mở được cả hai màn',
        ev("()=>document.querySelector('#page h1').innerText").startswith('Giao dịch liên kết'),
    )
    ck('Không lỗi khi chạy', not loi, loi[:3])
    b.close()
print(f'\n{sum(kq)}/{len(kq)} đạt')
sys.exit(0 if all(kq) else 1)
