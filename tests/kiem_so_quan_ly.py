"""Thử sổ quản lý và các tình huống của công ty nhỏ, siêu nhỏ. Chạy: python3 kiem_so_quan_ly.py [thư mục ảnh]"""

import sys, pathlib
from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).resolve().parent.parent / 'KeToanPS.html'
kq = []


def ck(t, co, dung=True):
    ok = co == dung
    kq.append(ok)
    print(('ĐẠT  ' if ok else 'HỎNG ') + t + ('' if ok else f'\n     phần mềm: {co}\n     đúng ra:  {dung}'))


with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--no-sandbox'])
    g = b.new_page(viewport={'width': 1360, 'height': 950})
    loi = []
    g.on('pageerror', lambda e: loi.append(str(e)))
    g.goto(f'file://{HERE}')
    g.wait_for_timeout(600)
    ev = g.evaluate
    ev(
        """()=>{window.nap=(J,k,c)=>{const S=KT.newState();S.accounts=KT.defaultAccounts();S.company.fyStart='2026-01-01';Object.assign(S.company,{thuQuy:'Thủ quỹ',ngayDangKy:'2025-12-01',vonDieuLe:1e9},c||{});S.partners=[{code:'A',name:'An',type:'KHAC'},{code:'V',name:'Chủ Vay',type:'KHAC'},{code:'N',name:'Nhà Thuê',type:'NCC'},{code:'C',name:'Chủ Sở Hữu',type:'CSH',vonCK:1e9,cccd:'079'}];Object.assign(S,k||{});J.forEach((l,i)=>{l.id='j'+i;l.ct=l.ct||'C'+i;l.dg=l.dg||'x'});S.journal=J;KT.setState(S);KT.touch(true);KT.ui.per={k:'year',y:2026,m:12,q:4,from:'2026-01-01',to:'2026-12-31'}}}"""
    )
    J = lambda ng, no, co, st, **k: dict(ng=ng, no=no, co=co, st=st, **k)
    Rq = lambda n, a='2026-01-01', b_='2026-12-31', ks=('dk', 'tang', 'giam', 'ck'): ev(
        "([n,a,b,ks])=>KT.rep[n](a,b).rows.map(r=>[r.code||r.tk||'',...ks.map(k=>r[k]==null?null:r[k])])", [n, a, b_, list(ks)]
    )
    jr = [
        J('2026-01-02', '112', '4111', 6e8, dt='C'),
        J('2026-01-03', '111', '112', 1e8),
        J('2026-01-10', '141', '111', 1e7, dt='A'),
        J('2026-02-10', '6428', '141', 4e6, dt='A'),
        J('2026-03-01', '141', '111', 3e6, dt='A'),
        J('2026-02-01', '112', '34111', 2e8, dt='V'),
        J('2026-06-30', '34111', '112', 5e7, dt='V'),
        J('2026-06-30', '6351', '112', 3e6, dt='V'),
        J('2026-02-05', '244', '112', 2e7, dt='N'),
        J('2026-02-05', '242', '112', 3e7, dt='N', dg='Tiền thuê văn phòng 6 tháng'),
        J('2026-04-01', '1388', '112', 5e6, dt='A', dg='Chi hộ'),
        J('2026-05-01', '112', '3388', 7e6, dg='Khách chuyển nhầm'),
        J('2026-05-02', '131', '33311', 9e6),
        J('2026-06-20', '33311', '112', 4e6),
        J('2026-06-21', '33311', '1331', 5e6),
        J('2026-07-10', '642', '334', 6e6, dt='A', dg='Khoán vẽ', vl='ck'),
    ]
    ev(
        "j=>nap(j,{prepaids:[{code:'CP001',name:'Bàn ghế',gia:1e7,thang:3,tu:'2026-02-01',tkChiPhi:'6423'},{code:'CP002',name:'Tiền thuê văn phòng',gia:3e7,thang:6,tu:'2026-02-05',tkChiPhi:'6427'}],assets:[{code:'TS1',name:'Máy in',nguyenGia:4e7,thang:60,batDau:'2026-03-01',nhom:'2114',tkChiPhi:'6424'}]})",
        jr,
    )
    ck(
        'Tạm ứng: ứng 13, hoàn 4, còn 9 triệu; khoản cũ nhất 10/01 (vào trước ra trước)',
        ev("()=>{const r=KT.rep.qlTamUng('2026-01-01','2026-03-31').rows[0];return [r.tang,r.giam,r.ck,r.cu,r.gc.includes('80 ngày')]}"),
        [13e6, 4e6, 9e6, '2026-01-10', True],
    )
    ck('  sang quý 2 số đầu kỳ nối đúng', Rq('qlTamUng', '2026-04-01', '2026-06-30')[0][1:], [9e6, 0, 0, 9e6])
    ck('Tiền vay: vay 200, trả 50, còn 150, lãi 3', Rq('qlVay', ks=('tang', 'giam', 'ck', 'lai'))[0][1:], [2e8, 5e7, 15e7, 3e6])
    ck('Đặt cọc 20 triệu', Rq('qlCoc')[0][1:], [0, 2e7, 0, 2e7])
    ck('Phải thu khác, phải trả khác', [Rq('qlKhac')[0][1:], Rq('qlKhac')[2][1:]], [[0, 5e6, 0, 5e6], [0, 7e6, 0, 7e6]])
    ck(
        'Nghĩa vụ thuế: phải nộp 9, khấu trừ 5, nộp 4, còn 0',
        Rq('qlThue', ks=('pt', 'kt', 'nop', 'ck'))[0],
        ['', 9e6, 5e6, 4e6, 0] if Rq('qlThue')[0][0] == '' else ['33311', 9e6, 5e6, 4e6, 0],
    )
    ck(
        'Công cụ, chi phí chờ phân bổ đến 28/02: đúng 1 tháng mỗi khoản',
        Rq('qlCcdc', '2026-02-01', '2026-02-28', ('dk', 'kk', 'cl')),
        [['CP001', 0, 3333333, 6666667], ['CP002', 0, 5e6, 25e6], ['', 0, 8333333, 31666667]],
    )
    ck('  hết hạn thì còn lại 0', Rq('qlCcdc', '2026-12-01', '2026-12-31', ('dk', 'kk', 'cl'))[-1][1:], [4e7, 0, 0])
    ck('Đăng ký thành viên: cam kết 1 tỷ, góp 600, thiếu 400', Rq('qlThanhVien', ks=('ck', 'gop', 'con'))[0][1:], [1e9, 6e8, 4e8])
    ck('Thù lao cá nhân ngoài', Rq('qlThuLao', ks=('tong', 'thue', 'con'))[0][1:], [6e6, 0, 6e6])
    # sổ khớp sổ cái
    r = ev("""()=>{KT.setState(KT.buildDemo());const L=KT.compute(),a='2026-03-01',b='2026-10-31',S=(n,k)=>KT.rep[n](a,b).rows.filter(r=>!r._cls).reduce((s,r)=>s+(r[k]||0),0),B=(t,d)=>L.bal(t,d);const d0='2026-02-28';
      return {tamung:S('qlTamUng','ck')-B('141',b),luong:S('qlLuong','ck')+B('334',b),luongdk:S('qlLuong','dk')+B('334',d0),thue:S('qlThue','ck')+B('333',b),vay:S('qlVay','ck')+B('341',b),coc:KT.rep.qlCoc(a,b).rows.filter(r=>!r._cls&&/^244/.test(r.tk)).reduce((s,r)=>s+r.ck,0)-B('244',b),ccdc:Math.abs(S('qlCcdc','cl')-B('242',b))}}""")
    ck('Sổ theo dõi khớp sổ cái trên dữ liệu mẫu', {k: round(v) for k, v in r.items()}, {k: 0 for k in r})
    # đề xuất cho sổ ghi tay
    ev(
        "j=>nap(j,{prepaids:[{code:'CP001',name:'Bàn ghế',gia:1e7,thang:3,tu:'2026-02-01',tkChiPhi:'6423'},{code:'CP002',name:'Tiền thuê văn phòng',gia:3e7,thang:6,tu:'2026-02-05',tkChiPhi:'6427'}],assets:[{code:'TS1',name:'Máy in',nguyenGia:4e7,thang:60,batDau:'2026-03-01',nhom:'2114',tkChiPhi:'6424'}]})",
        jr,
    )
    so = lambda i: ev(
        "i=>{KT.ui.sub.soql={id:i};KT.ui.go('soql');const b=document.querySelector('[data-a=qlfill]');if(b)b.click();return (KT.S.soql||{})[i]||[]}",
        i,
    )
    r = so('hopdong')
    ck(
        'Hợp đồng còn thiếu: thuê nhà, vay, khoán việc',
        sorted((x['dt'], x['loai']) for x in r),
        [('A', 'Khoán việc'), ('N', 'Thuê'), ('V', 'Vay')],
    )
    ck('  bấm lần nữa không thêm trùng', len(so('hopdong')), 3)
    ck('Bàn giao: máy in, bàn ghế; bỏ qua tiền thuê', sorted(x['ma'] for x in so('bangiao')), ['CP001', 'TS1'])
    r = so('kiemke')
    ck(
        'Kiểm kê quỹ từng cuối tháng, số sổ đúng',
        [r[0]['ngay'], r[0]['so'], len([x for x in r if x['loai'] == 'Quỹ tiền mặt'])],
        ['2026-01-31', 9e7, 7],
    )
    ck('Con dấu, chữ ký số, giấy phép', len(so('giayto')) >= 5)
    r = so('nophs')
    ck('Hồ sơ thuế phải nộp trong năm, có tờ khai GTGT', len([x for x in r if '01/GTGT' in x['ten']]) >= 10 and all(x['han'] for x in r))
    ev("()=>{KT.ui.sub.soql={id:'kiemke'};KT.ui.go('soql')}")
    i = g.locator('[data-c=qlc][data-k=tt]').first
    i.fill('89500000')
    i.press('Tab')
    g.wait_for_timeout(200)
    t = g.inner_text('#page')
    ck('Nhập số đếm được: báo thiếu 500.000', '−500.000' in t)
    if len(sys.argv) > 1:
        g.screenshot(path=sys.argv[1] + '/kiemke.png')
    ev(
        "()=>{KT.S.journal.push({id:'k9',ct:'K9',ng:'2026-01-20',no:'6428',co:'111',st:1000000,dg:'phieu chi bo sung'});KT.touch(true);KT.ui.go('soql')}"
    )
    ck('Sửa sổ sau khi kiểm quỹ: nhắc số sổ đã đổi', 'Sổ nay là 89.000.000' in g.inner_text('#page'))
    ev(
        "()=>{KT.S.soql.giayto.push({ten:'Token hết hạn',han:'2020-01-01',tt:'Đang dùng'},{ten:'Dấu cũ',han:'2020-01-01',tt:'Đã hủy, đã đổi'});KT.touch(true)}"
    )
    ck(
        'Quá hạn thì báo ở Kiểm tra dữ liệu, thứ đã hủy thì thôi',
        ev("()=>KT.compute().issues.filter(i=>i.code==='Q01'&&/Token|Dấu cũ/.test(i.msg)).length"),
        1,
    )
    n = ev("()=>KT.S.soql.giayto.length")
    ev("()=>{KT.ui.sub.soql={id:'giayto'};KT.ui.go('soql')}")
    g.locator('[data-a=qldel]').first.click()
    a = ev("()=>KT.S.soql.giayto.length")
    ev("()=>KT.undo()")
    ck('Xóa dòng hoàn tác được', [a, ev("()=>KT.S.soql.giayto.length")], [n - 1, n])
    ck(
        'Lưu rồi mở lại còn nguyên sổ ghi tay',
        ev("()=>{const j=JSON.stringify(KT.S);KT.setState(JSON.parse(j));return KT.S.soql.giayto.length}"),
        n,
    )
    # mọi sổ mở, in được; sổ nào cũng có nghiệp vụ dẫn tới
    r = ev(
        "()=>{const x=[];KT.SOQL.forEach(s=>{try{KT.ui.act.qlgo({dataset:{k:s.id}});if(document.querySelector('#page').innerText.length<80)x.push(s.id)}catch(e){x.push(s.id+e.message)}});return [KT.SOQL.length,x]}"
    )
    ck('38 sổ đều mở được', r, [38, []])
    r = ev(
        "()=>{const u=new Set(['nkc','sc','ctu']);const no=[];KT.SODO.forEach(s=>{const i=(KT.soBoxSd(s).match(/data-k=\"(\\w+)\"/g)||[]).map(x=>x.slice(8,-1));i.forEach(y=>u.add(y));if(!i.length)no.push(s.name)});return [no,KT.SOQL.map(s=>s.id).filter(i=>!u.has(i))]}"
    )
    ck('Nghiệp vụ nào cũng chỉ ra sổ phải ghi', r[0], [])
    print('     sổ không gắn nghiệp vụ hạch toán:', r[1])
    ev("()=>{KT.setState(KT.buildDemo());KT.ui.per={k:'year',y:2026,m:12,q:4,from:'2026-01-01',to:'2026-12-31'};KT.ui.go('in')}")
    ck(
        'Trung tâm in có các sổ theo dõi',
        ev(
            "()=>{const c=KT.ui.printCat();return [c.filter(x=>/^ql_/.test(x.id)).length,c.filter(x=>/^ql_/.test(x.id)).map(x=>{try{return x.fn().length>50?'':x.id}catch(e){return x.id+e.message}}).filter(Boolean)]}"
        ),
        [ev("()=>KT.SOQL.filter(s=>s.o.r||s.o.m).length"), []],
    )
    ev("()=>{KT.ui.sub.soql={id:'thue'};KT.ui.go('soql');KT.ui.act.printrep()}")
    g.wait_for_timeout(500)
    ck(
        'Bấm In: có bản xem trước và nội dung gửi máy in',
        ev(
            "()=>[!!document.querySelector('#prfr'),document.querySelector('#prfr').contentWindow.document.body.innerText.toUpperCase().includes('NGHĨA VỤ THUẾ')]"
        ),
        [True, True],
    )
    ev("()=>KT.ui.closeModal()")
    # tình huống công ty nhỏ
    ck(
        'Mọi tài khoản trong tình huống có trong danh mục',
        ev(
            r"()=>[...new Set(KT.SODO.flatMap(s=>s.steps.flatMap(x=>[x[0],x[1]])).join(' / ').split(/[^0-9$@x]+/).filter(x=>/^\d{3,}$/.test(x)&&!KT.acc.has(x)))]"
        ),
        [],
    )
    ck('Mẫu nhập nêu ra đều có', ev("()=>KT.SODO.filter(s=>s.tpl&&!KT.tpl(s.tpl)).map(s=>s.name)"), [])
    ck('Tình huống nào cũng có hồ sơ', ev("()=>KT.SODO.filter(s=>s.kind&&KT.nvDocs(s.kind).filter(d=>d.r).length<1).map(s=>s.name)"), [])
    hoi = {
        'tiền túi': 'bỏ tiền túi',
        'chủ rút tiền': 'rút tiền công ty',
        'lương giám đốc': 'Lương của chủ',
        'chưa có doanh thu': 'chưa có doanh thu',
        'khách không lấy hóa đơn': 'Bán lẻ',
        'tài khoản cá nhân': 'tài khoản cá nhân',
        'hóa đơn về sau': 'Hàng về trước',
        'hàng chưa về': 'Hóa đơn về trước',
        'bảng kê thu mua': 'không có hóa đơn',
        'bỏ trốn': 'bỏ trốn',
        'cấn trừ': 'Cấn trừ',
        'chuyển nhầm': 'Chuyển nhầm',
        'thiếu quỹ': 'Kiểm quỹ',
        'thẻ tín dụng': 'thẻ tín dụng',
        'mất cọc': 'Mất tiền cọc',
        'xe giám đốc': 'Dùng xe',
        'trích trước': 'hóa đơn sang năm',
        'nợ lương': 'nợ lương',
        'chậm đóng bhxh': 'Truy đóng',
        'thử việc': 'Thử việc',
        'phế liệu': 'phế liệu',
        'chưa nghiệm thu': 'nghiệm thu một lần',
        'giải thể': 'Giải thể',
        'tạm ngừng kinh doanh': 'Tạm ngừng',
        'chuyển nhượng vốn': 'chuyển nhượng vốn',
        'gtgt trực tiếp': 'theo tỷ lệ',
        'bù lỗ': 'bù lỗ',
        'bảo hỏng': 'hỏng, mất',
    }
    ck(
        f'Tìm bằng lời thường ra đúng tình huống ({len(hoi)} câu)',
        ev(
            "h=>Object.entries(h).filter(([q,n])=>{KT.ui.sub.sodo={q,m:'TH'};KT.ui.go('sodo');return !document.querySelector('#page').innerText.includes(n)}).map(x=>x[0])",
            hoi,
        ),
        [],
    )
    ck(
        'Tài khoản Thông tư 133',
        ev("()=>['6417','6427','621','5211','2114','2134','244','344','3386','34111','156','4111','8211','1283','1331'].map(KT.tk133)"),
        ['6421', '6422', '154', '511', '2111', '2113', '1386', '3386', '3385', '3411', '156', '4111', '821', '1288', '1331'],
    )
    ev("()=>{KT.ui.sub.sodo={q:'tiền túi',m:'TH',tt:'133'};KT.ui.go('sodo')}")
    t = g.inner_text('#page')
    ck('  thư viện hiện theo TT 133 và chỉ ra sổ', '6422 Chi phí quản lý doanh nghiệp' in t and 'Tự vào sổ' in t and 'Hồ sơ cần có' in t)
    if len(sys.argv) > 1:
        g.screenshot(path=sys.argv[1] + '/tt133.png')
    ev("()=>{KT.ui.sub.sodo={q:'',m:'TH',tt:''};KT.ui.sub.soql={id:'',cd:'58'};KT.ui.go('soql')}")
    t = g.inner_text('#page')
    ck('Danh sách sổ có mẫu Thông tư 58', all(x in t for x in ('S2b-DNSN', 'S2c-DNSN', 'S2d-DNSN', 'S3b-DNSN', 'S4a-DNSN', 'S4d-DNSN')))
    ck('  Thông tư 58 không đòi Nhật ký chung', 'Không yêu cầu' in t)
    if len(sys.argv) > 1:
        g.screenshot(path=sys.argv[1] + '/soql.png')
    ev("()=>{KT.ui.act.lappick({dataset:{id:'thue_nha'}});KT.ui.go('lap')}")
    [g.fill(a, v) for a, v in (('#wz_ng', '10/08/2026'), ('#wz_dt', 'NCC001'), ('#wz_tien', '5000000'), ('#wz_dg', 'Thuê văn phòng'))]
    g.wait_for_timeout(200)
    t = g.inner_text('#wzpv')
    ck('Lập chứng từ chỉ rõ vào sổ nào, cần ghi thêm sổ nào', 'Tự vào sổ' in t and 'Cần ghi thêm' in t and 'Sổ theo dõi hợp đồng' in t)
    if len(sys.argv) > 1:
        g.screenshot(path=sys.argv[1] + '/lap2.png')
    for w in (360, 768, 1280):
        g.set_viewport_size({'width': w, 'height': 800})
        ck(
            f'Không tràn ngang ở {w}',
            ev(
                "()=>['','hopdong','thue','kiemke'].filter(i=>{KT.ui.sub.soql={id:i};KT.ui.go('soql');return document.documentElement.scrollWidth>innerWidth}).concat(['sodo','lap','ctu'].filter(r=>{KT.ui.go(r);return document.documentElement.scrollWidth>innerWidth}))"
            ),
            [],
        )
        if w == 360 and len(sys.argv) > 1:
            ev("()=>{KT.ui.sub.soql={id:''};KT.ui.go('soql')}")
            g.screenshot(path=sys.argv[1] + '/m.png')
    ck('Không có lỗi trang', loi, [])
print(f'\n{sum(kq)}/{len(kq)} đạt')
sys.exit(0 if all(kq) else 1)
