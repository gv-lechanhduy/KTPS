"""Thử chi phí theo đơn: 621, 622, 627, 154, 632 thuộc đơn nào, gợi ý gắn đơn, chia chi phí chung, dòng ghi thẳng vào 632, liên kết hai chiều. Chạy: python3 kiem_don_hang.py"""

import os, sys
from playwright.sync_api import sync_playwright

F = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'KeToanPS.html')
kq = []


def ck(t, ok, ct=''):
    kq.append(bool(ok))
    print(('ĐẠT  ' if ok else 'HỎNG ') + t + ('' if ok else f'\n     phần mềm: {str(ct)[:900]}'))


MOI = """lh=>{const S=KT.newState();S.accounts=KT.defaultAccounts();Object.assign(S.company,{name:'CÔNG TY A',address:'12 Đường Mẫu',mst:'0312345678',giamDoc:'Trần Văn Bình',ktt:'Lê Thu',nguoiLap:'Lê Thu',loaiDN:'mtv_cn',vonDieuLe:500000000,loaiHinh:lh||'XL'});
S.partners=[{code:'KH01',name:'Công ty Sông Hậu',type:'KH'},{code:'KH02',name:'Trường Hoa Mai',type:'KH'},{code:'NCC01',name:'Vật liệu Minh Phát',type:'NCC'},{code:'NCC02',name:'Đội thợ Quang',type:'NCC'}];
S.orders=[{code:'CT01',name:'Nhà kho Sông Hậu',loai:'XD',kh:'KH01',hd:'05/2026/HĐTC',bd:'2026-01-05',dk:'2026-03-31',ht:'',gtHD:200000000},{code:'CT02',name:'Sửa trường Hoa Mai',loai:'XD',kh:'KH02',hd:'09/2026/HĐTC',bd:'2026-02-01',dk:'',ht:'',gtHD:90000000}];KT.setState(S);KT.ui.sub={};KT.ui.per={k:'year',y:2026,m:12,q:4}}"""
GHI = "J=>{J.forEach(x=>KT.S.journal.push({id:KT.newId(),ct:x[0],ng:x[1],no:x[2],co:x[3],st:x[4],dg:x[5],dt:x[6]||'',dh:x[7]||''}));KT.touch(true);KT.ui.render()}"
SO = [
    ['GV1', '2026-01-02', '1121', '4111', 500000000, 'Góp vốn'],
    ['MH01', '2026-01-10', '621', '331', 30000000, 'Thép cho công trình CT01', 'NCC01'],
    ['MH02', '2026-01-12', '621', '331', 10000000, 'Xi măng', 'NCC01', 'CT01'],
    ['MH03', '2026-01-15', '621', '331', 5000000, 'Cát đá', 'NCC01'],
    ['NC01', '2026-01-31', '622', '331', 20000000, 'Nhân công theo hợp đồng 05/2026/HĐTC', 'NCC02'],
    ['CP01', '2026-01-31', '627', '1121', 6000000, 'Thuê máy trộn tháng 1'],
    ['MH04', '2026-02-10', '621', '331', 12000000, 'Sơn, gạch', 'NCC01', 'CT02'],
    ['MH05', '2026-02-12', '621', '331', 28000000, 'Tôn lợp', 'NCC01', 'CT01'],
    ['NC02', '2026-02-20', '622', '331', 8000000, 'Công thợ sơn Trường Hoa Mai', 'NCC02'],
    ['CP02', '2026-02-28', '627', '1121', 4000000, 'Tiền điện công trường'],
    ['HH01', '2026-02-25', '632', '621', 2000000, 'Tôn hỏng vượt định mức', '', 'CT01'],
    ['TP01', '2026-02-26', '632', '1121', 7000000, 'Thuê ngoài đội điện', 'NCC02', 'CT02'],
    ['BD01', '2026-02-27', '131', '5113', 90000000, 'Nghiệm thu, xuất hóa đơn CT02', 'KH02', 'CT02'],
]
# tính độc lập với phần mềm từ bảng trên: gắn đúng đơn, chi phí chung chia theo 621 + 622 của tháng
TT = {1: {'CT01': 65e6}, 2: {'CT01': 26e6, 'CT02': 20e6}}
CH = {1: 6e6, 2: 4e6}
gt = lambda d: sum(round(TT[m].get(d, 0) + CH[m] * TT[m].get(d, 0) / sum(TT[m].values())) for m in TT)
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--no-sandbox'])
    g = b.new_page(viewport={'width': 1366, 'height': 820})
    loi = []
    g.on('pageerror', lambda e: loi.append(str(e)))
    g.goto(f'file://{F}')
    g.wait_for_timeout(600)
    ev = g.evaluate
    cho = lambda n=120: g.wait_for_timeout(n)
    pg = lambda: g.inner_text('#page')
    tab = lambda k: (ev("k=>KT.ui.act.tab38({dataset:{k}})", k), cho())
    dh = lambda ct: ev("ct=>{const l=KT.S.journal.find(x=>x.ct===ct);return l.chung?'chung':l.dh}", ct)
    r1 = lambda d: ev(
        "d=>{const r=KT.cp.so('2026-01-01','2026-12-31').rows.find(x=>x.dh===d);return r&&{cp:r.cp,cc:r.cc,gv:r.gv,gt:r.gt,vuot:r.vuot,cuoi:r.cuoi,dt:r.dt,lai:r.lai,cho:r.cho,nk:r.nk}}",
        d,
    )
    khop = lambda a='2026-01-01', z='2026-12-31': ev("([a,z])=>KT.cp.khop(a,z).map(x=>x.lech)", [a, z])

    # 1. gợi ý đơn và gắn
    ev(MOI, 'XL')
    ev(GHI, SO)
    r = ev("()=>KT.audit().filter(i=>/^D3[289]$/.test(i.code)).map(i=>i.code+'|'+i.msg)")
    ck(
        'Kiểm tra dữ liệu báo dòng chi phí chưa rõ đơn từng tháng, dòng ghi thẳng vào 632',
        sum(x.startswith('D38') for x in r) == 2 and sum(x.startswith('D39') for x in r) == 1 and sum(x.startswith('D32') for x in r) == 1,
        r,
    )
    tab('chua')
    r = ev(
        "()=>[...document.querySelectorAll('#page tbody tr')].map(t=>[t.cells[2].innerText.trim(),t.querySelector('input').checked,t.querySelector('select').value])"
    )
    r = {x[0]: x[1:] for x in r}
    ck(
        'Nhận đơn theo mã, số hợp đồng, tên khách ghi trong diễn giải; đánh dấu sẵn',
        r['MH01'] == [True, 'CT01'] and r['NC01'] == [True, 'CT01'] and r['NC02'] == [True, 'CT02'],
        r,
    )
    ck(
        '  chỉ suy đoán thì gợi ý mà không đánh dấu; tiền máy, điện là chi phí chung',
        r['MH03'] == [False, 'CT01'] and r['CP01'] == [True, '#chung'] and r['CP02'] == [True, '#chung'],
        r,
    )
    ck('  nói rõ căn cứ', 'số hợp đồng 05/2026/HĐTC có trong diễn giải' in pg())
    g.check('#page tr:has-text("MH03") input')
    cho()
    g.click('[data-a=gan38]')
    cho(200)
    r = [dh(x) for x in ('MH01', 'MH03', 'NC01', 'NC02', 'CP01', 'CP02')]
    ck('Bấm một lần: gắn đủ các dòng', r == ['CT01', 'CT01', 'CT01', 'CT02', 'chung', 'chung'], r)
    ck('  hết dòng chưa rõ', 'đã có đơn' in pg() and ev("()=>KT.audit().filter(i=>i.code==='D38').length") == 0, pg()[:400])
    ev("()=>KT.undo()")
    cho()
    ck('  hoàn tác được', dh('MH01') == '')
    ev(
        "()=>{const m={MH01:'CT01',MH03:'CT01',NC01:'CT01',NC02:'CT02',CP01:'',CP02:''};Object.keys(m).forEach(c=>KT.cp.gan([KT.S.journal.find(l=>l.ct===c).id],m[c]))}"
    )

    # 2. ghi thẳng vào 632
    tab('632')
    t = pg()
    ck(
        'Nợ 632 / Có 621 và Nợ 632 / Có 112: liệt kê kèm lý do gợi ý, giấy tờ cần có',
        'HH01' in t and 'TP01' in t and 'biên bản xác định hao phí vượt mức bình thường' in t and 'hợp đồng thầu phụ' in t,
        t[:900],
    )
    r = ev("()=>[...document.querySelectorAll('#page select[data-c=ld38]')].map(s=>s.value)")
    ck('  gợi ý đúng: hao hụt là vượt mức, thuê ngoài là thầu phụ', sorted(r) == ['phu', 'vuot'], r)
    for c in ('HH01', 'TP01'):
        g.click(f'#page tr:has-text("{c}") [data-a=xu38]')
        cho()
    r = ev("()=>[KT.S.journal.filter(l=>l.ld632).map(l=>l.ld632).sort(),KT.audit().filter(i=>/^D3[29]$/.test(i.code)).length]")
    ck('  ghi lý do xong thì hết cảnh báo', r == [['phu', 'vuot'], 0], r)
    g.click('#page tr:has-text("HH01") [data-a=giay38]')
    cho(250)
    t = g.inner_text('#psnv')
    ck(
        '  mở giấy tờ: đúng loại hồ sơ, có nút soạn biên bản',
        'Hao phí vượt mức bình thường' in t and g.query_selector('#psnv [data-k=hao_phi_vuot]') is not None and 'Đơn: CT01' in t,
        t[:500],
    )
    ev(GHI, [['SV1', '2026-02-15', '632', '622', 3000000, 'Công thợ làm dở', '', 'CT01']])
    p1 = ev(
        "()=>{const i=KT.audit().find(x=>x.code==='D32'),q=KT.fix.propose(i);return [q.fields[0].value,q.apply({act:'154'}),KT.S.journal.filter(l=>l.ct==='SV1').map(l=>l.no+'/'+l.co+' '+l.dh)]}"
    )
    ck('Phần bình thường ghi thẳng 632/622: đề xuất tách qua 154, giữ mã đơn', p1 == ['154', '', ['154/622 CT01', '632/154 CT01']], p1)
    ev("()=>{KT.S.journal=KT.S.journal.filter(l=>l.ct!=='SV1');KT.touch(true)}")

    # 3. giá thành, dở dang, lãi lỗ từng đơn: so với số tính riêng
    a = r1('CT01')
    ck('Chưa chạy bút toán tháng: báo chi phí chưa kết chuyển vào 154', a['cho'] == 91e6 and a['cuoi'] == 0, a)
    ev("()=>{KT.autoRunAll();KT.touch(true);KT.ui.render()}")
    a, c = r1('CT01'), r1('CT02')
    ck(
        'Đơn CT01 còn làm: dở dang 154 đúng bằng trực tiếp cộng phần chung được chia',
        abs(a['cuoi'] - gt('CT01')) <= 2 and a['cp'] == 91e6 and a['gv'] == 0 and a['vuot'] == 2e6,
        [a, gt('CT01')],
    )
    ck(
        'Đơn CT02 đã có doanh thu: chi phí sang 632, cộng thầu phụ, ra đúng lãi',
        abs(c['gv'] - gt('CT02')) <= 2 and c['gt'] == 7e6 and c['cuoi'] == 0 and abs(c['lai'] - (90e6 - gt('CT02') - 7e6)) <= 2,
        [c, gt('CT02')],
    )
    ck(
        'Tổng các đơn khớp Sổ cái 154, 632 cả năm và từng tháng',
        khop() == [0, 0, 0] and khop('2026-01-01', '2026-01-31') == [0, 0, 0] and khop('2026-02-01', '2026-02-28') == [0, 0, 0],
    )
    r = ev("()=>['621','622','627'].map(a=>KT.compute().bal(a,'2026-12-31'))")
    ck('621, 622, 627 cuối kỳ hết số dư', r == [0, 0, 0], r)
    r = ev("()=>KT.recon('2026-12-31','2026-01-01').bad.map(x=>x.code)")
    ck('Các đối chiếu báo cáo tài chính vẫn khớp', r == [], r)
    tab('don')
    t = pg()
    ck(
        'Bảng các đơn: tình trạng, việc cần làm',
        'Quá ngày dự kiến xong 31/03/2026' in t and 'Đã ghi doanh thu, giá vốn' in t and 'khớp Sổ cái' in t,
        t[:900],
    )
    ck('  bảng vừa màn hình', ev("()=>[...document.querySelectorAll('#page .tw')].every(e=>e.scrollWidth<=e.clientWidth+1)"))

    # 4. liên kết hai chiều
    g.click('#page table.don38 tbody tr:has-text("CT01") td:nth-child(2) button')
    cho(200)
    t = pg()
    ck(
        'Bấm số tiền: mở đơn, có từng dòng sổ theo nhóm',
        'Đơn CT01' in t and 'Thép cho công trình CT01' in t and 'Kết chuyển vào dở dang 154' in t,
        t[:600],
    )
    g.click('#page button.lk:has-text("NC01")')
    cho(250)
    r = ev("()=>[KT.ui.at,KT.ui.ps.q]")
    ck('  bấm số chứng từ: sang Sổ PS đúng chứng từ', r == ['ps', 'NC01'], r)
    ck('  quay lại đơn bằng một nút', 'Quay lại Đơn CT01' in g.inner_text('.ve37'), g.inner_text('.ve37'))
    ev("()=>KT.ui.act.ps35mo({dataset:{i:KT.S.journal.findIndex(l=>l.ct==='NC01')}})")
    cho()
    g.click('#psnv [data-a=don38]')
    cho(200)
    ck('Từ Sổ PS bấm mã đơn: về lại đơn', 'Đơn CT01' in pg())
    ev("()=>{KT.ui.sub.bk={r:'socai',tk:'154'};KT.ui.go('sach')}")
    cho(200)
    g.click('#page table tbody button[data-a=don38]:has-text("CT02") >> nth=0')
    cho(200)
    ck('Từ sổ cái 154 bấm mã đơn: sang đơn', 'Đơn CT02' in pg())
    ev("()=>{KT.ui.sub.bk={r:'socai',tk:'154'};KT.ui.go('sach');KT.ui.act.printrep()}")
    cho(200)
    ck('  bản in sổ cái không có nút bấm', ev("()=>document.querySelectorAll('#modal [data-a=don38],#modal [data-a=chkgo]').length") == 0)
    ev("()=>KT.ui.closeModal()")
    ev("()=>KT.ui.act.qlgo({dataset:{k:'cpdon'}})")
    cho()
    ck('Có trong Sổ quản lý', 'Chi phí theo đơn' in pg()[:200] and ev("()=>KT.soOf([['621','331']],[]).includes('cpdon')"))

    # 5. ngày hoàn thành, thẻ giá thành, sổ in
    ev("()=>KT.ui.act.don38({dataset:{dh:'CT01'}})")
    cho()
    ev("()=>KT.ui.act.don38sua({dataset:{dh:'CT01'}})")
    cho()
    g.fill('#d38ht', '28/02/2026')
    g.click('[data-a=luu38]')
    cho(300)
    a = r1('CT01')
    ck(
        'Ghi ngày hoàn thành: chi phí 154 tự sang 632, không phải làm lại bút toán',
        a['cuoi'] == 0 and abs(a['gv'] - gt('CT01')) <= 2 and khop() == [0, 0, 0],
        a,
    )
    r = ev("()=>KT.cp.the('CT01','2026-02-01','2026-02-28').rows.map(x=>[x.tong,x['621'],x['622'],x['627']].map(Math.round))")
    ck(
        'Thẻ tính giá thành: đầu + phát sinh − cuối = giá thành, cộng khoản mục đúng tổng',
        all(abs(x[0] - sum(x[1:])) <= 2 for x in r)
        and abs(r[0][0] + r[1][0] - r[3][0] - r[2][0]) <= 2
        and abs(r[0][0] - 71e6) <= 1
        and r[3][0] == 0,
        r,
    )
    ev("()=>KT.ui.act.the38({dataset:{dh:'CT01'}})")
    cho(200)
    t = g.inner_text('#modal')
    ck('  in được, đúng mẫu S37-DN', 'S37-DN' in t and 'THẺ TÍNH GIÁ THÀNH' in t, t[:300])
    ev("()=>{KT.ui.closeModal();KT.ui.act.in38()}")
    cho(200)
    t = g.inner_text('#modal')
    ck('  in được sổ theo dõi chi phí theo đơn', 'SỔ THEO DÕI CHI PHÍ THEO ĐƠN' in t and 'TỔNG CỘNG' in t, t[:300])
    ev("()=>KT.ui.closeModal()")

    # 6. cách chia chi phí chung
    chia = lambda k: (
        ev("k=>{KT.ui.chg.chia38({value:k})}", k),
        cho(150),
        ev(
            "()=>['CT01','CT02'].map(d=>KT.S.journal.filter(l=>/^auto-sx:2026-02/.test(l.tag||'')&&l.dh===d&&l.co==='627').reduce((s,l)=>s+l.st,0))"
        ),
    )[2]
    ck('Chia theo vật liệu 621', chia('nvl') == [round(4e6 * 26 / 38), round(4e6 * 12 / 38)], chia('nvl'))
    ck('Chia đều', chia('deu') == [2e6, 2e6])
    ck('Chia theo doanh thu trong tháng', chia('dt') == [0, 4e6])
    chia('tay')
    ev("()=>{KT.ui.chg.tay38({value:'30',dataset:{m:'2026-02',dh:'CT01'}});KT.ui.chg.tay38({value:'70',dataset:{m:'2026-02',dh:'CT02'}})}")
    cho()
    r = chia('tay')
    ck('Chia theo tỷ lệ tự nhập', r == [12e5, 28e5], r)
    ck('  đổi cách chia vẫn khớp Sổ cái', khop() == [0, 0, 0])
    tab('chia')
    ck('  màn chia ghi rõ tháng, số tiền, tỷ lệ', 'Tháng 02/2026: 4.000.000' in pg() and '70,0%' in pg(), pg()[-500:])
    chia('tt')

    # 7. kỳ đã khóa, đơn mới, sản xuất nhập kho, thông tư 133, công ty không theo đơn
    ev("()=>{KT.S.lockedUntil='2026-01-31';KT.touch(true)}")
    r = ev("()=>[KT.cp.gan([KT.S.journal.find(l=>l.ct==='MH01').id],'CT02'),KT.cp.xu632(KT.S.journal.find(l=>l.ct==='HH01').id,'154')]")
    ck('Dòng trong kỳ đã khóa không đổi đơn được', r[0] == 0 and dh('MH01') == 'CT01', r)
    ev("()=>{KT.S.lockedUntil='';KT.touch(true)}")
    ev(MOI, 'SX')
    ev("()=>{KT.S.orders=[];KT.S.items=[{code:'TP1',name:'Bàn gỗ',unit:'cái',tk:'155'}];KT.touch(true);KT.ui.sub={};KT.ui.go('don')}")
    cho()
    ck('Chưa có đơn: nói cách bắt đầu', 'Tạo đơn đầu tiên' in pg())
    ev(GHI, [['A1', '2026-01-05', '621', '331', 9000000, 'Gỗ thông', 'NCC01']])
    tab('chua')
    g.select_option('#page tr:has-text("A1") select', '#moi')
    cho()
    g.fill('#d38name', 'Lô bàn gỗ đợt 1')
    g.click('[data-a=luu38]')
    cho(200)
    r = ev("()=>[KT.S.orders.map(q=>q.code+q.loai),document.querySelector('#page tr:nth-child(1) select').value]")
    ck('Tạo đơn ngay từ dòng chưa rõ: mã tự đặt, dòng đó chọn sẵn đơn mới', r == [['DH01SX'], 'DH01'], r)
    g.click('[data-a=gan38]')
    cho(200)
    ev(
        GHI,
        [
            ['N1', '2026-01-31', '622', '334', 3000000, 'Lương thợ mộc', '', 'DH01'],
            ['K1', '2026-01-31', '627', '1121', 1000000, 'Điện xưởng'],
        ],
    )
    ev(
        "()=>{KT.S.journal.push({id:'nk1',ct:'NK1',ng:'2026-01-31',no:'155',co:'154',st:0,vt:'TP1',sl:10,dh:'DH01',dg:'Nhập kho bàn gỗ'});KT.touch(true);KT.autoRunAll();KT.touch(true)}"
    )
    a = r1('DH01')
    ck('Sản xuất: nhập kho 155 nhận đủ 621, 622, 627 của đơn', a['nk'] == 13e6 and a['cuoi'] == 0 and khop() == [0, 0, 0], a)
    ev(MOI, 'DV')
    ev(
        GHI,
        [
            ['B1', '2026-01-08', '154', '331', 4000000, 'Thuê ngoài cho CT01', 'NCC02', 'CT01'],
            ['B2', '2026-01-09', '154', '152', 1500000, 'Vật tư CT01', '', 'CT01'],
            ['B3', '2026-01-20', '632', '331', 800000, 'Mua hàng giao thẳng cho khách', 'NCC01'],
        ],
    )
    r = ev(
        "()=>{const x=KT.cp.so('2026-01-01','2026-01-31').rows.find(q=>q.dh==='CT01');return [x.truc,x.cuoi,KT.cp.khop('2026-01-01','2026-01-31').map(q=>q.lech),KT.cp.thang632('2026-01-01','2026-01-31').map(q=>q.g)]}"
    )
    ck(
        'Ghi thẳng vào 154 theo Thông tư 133: vẫn tách vật liệu, chi phí khác theo tài khoản Có; giao thẳng thì gợi ý đúng lý do',
        r[0]['621'] == 1.5e6 and r[0]['627'] == 4e6 and r[1] == 5.5e6 and r[2] == [0, 0, 0] and r[3] == ['thang'],
        r,
    )
    ev("()=>{KT.S.company.cheDo={2026:'133'};KT.touch(true);KT.ui.act.tab38({dataset:{k:'don'}})}")
    cho()
    h = g.inner_text('#page thead')
    ck('  cột không ghi số tài khoản mà Thông tư 133 không có', 'Vật liệu' in h and '621' not in h, h)
    ev("()=>KT.ui.act.don38({dataset:{dh:'CT01'}})")
    cho()
    ck('  mở đơn không lỗi', 'Thuê ngoài cho CT01' in pg())
    ev(MOI, 'TM')
    ev("()=>{KT.S.orders=[];KT.touch(true)}")
    ev(GHI, [['C1', '2026-01-08', '6427', '331', 4000000, 'Thuê văn phòng', 'NCC02']])
    r = ev("()=>KT.audit().filter(i=>/^D3[89]$/.test(i.code)).length")
    ck('Công ty không theo đơn: không nhắc gì thêm', r == 0, r)
    ev("()=>{KT.setState(KT.buildDemo());KT.touch(true)}")
    r = ev(
        "()=>{const o=[];for(let m=1;m<=10;m++){const y='2026-'+String(m).padStart(2,'0');o.push(...KT.cp.khop(y+'-01',KT.d.eom(y)).map(x=>x.lech))}return o.filter(Boolean)}"
    )
    ck('Dữ liệu mẫu 10 tháng: tháng nào cũng khớp Sổ cái', r == [], r)
    ck('Không có lỗi trang', not loi, loi)
print(f'{sum(kq)}/{len(kq)} đạt')
sys.exit(0 if all(kq) else 1)
