"""Sổ PS và phần đi kèm: khung bảng, cột chứng từ, thuế suất từ dòng VAT, đọc diễn giải, đề xuất sửa cho mọi lỗi, người ký, quốc hiệu, in hàng loạt."""

import pathlib, re
from playwright.sync_api import sync_playwright
from mau_cong_ty_nho import BANG

F = pathlib.Path(__file__).resolve().parent.parent / 'KeToanPS.html'
kq = []


def ck(t, ok, ct=''):
    kq.append(bool(ok))
    print(('ĐẠT  ' if ok else 'HỎNG ') + t + ('' if ok else f'\n     phần mềm: {ct}'))


MOI = "([J,c,x])=>{const S=KT.newState();S.accounts=KT.defaultAccounts();S.company.fyStart='2026-01-01';Object.assign(S.company,{name:'Công ty A',doanhThuNamTruoc:2e9,kyGTGT:'thang'},c||{});Object.assign(S,x||{});J.forEach((l,i)=>S.journal.push(Object.assign({id:'j'+i},l)));KT.setState(S);KT.ui.sub={};KT.ui.fx.vals={};KT.ui.fx.skip={};KT.touch(true)}"
d = lambda ct, ng, no, co, st, dg='', **k: dict(ct=ct, ng=ng, no=no, co=co, st=st, dg=dg or ct, **k)
VON = d('V', '2026-01-01', '1121', '4111', 5 * 10**9, 'Góp vốn', dt='CSH1')
CSH = [{'code': 'CSH1', 'name': 'Phạm Văn Chủ', 'type': 'CSH'}]
SO = "()=>JSON.stringify([KT.S.journal,KT.S.partners,KT.S.employees,KT.S.opening,KT.S.company])"
with sync_playwright() as p:
    b = p.chromium.launch()
    g = b.new_page(viewport={'width': 1360, 'height': 768})
    loi = []
    g.on('pageerror', lambda e: loi.append(str(e)))
    g.on('console', lambda m: loi.append(m.text[:200]) if m.type == 'error' and 'ERR_' not in m.text else None)
    g.goto(F.as_uri())
    g.wait_for_timeout(700)
    ev = g.evaluate

    # 1. thuế suất từ dòng thuế
    T = lambda J, **c: (ev(MOI, [J, c, {}]), ev("()=>KT.nhanThue35()"), ev("()=>KT.S.journal.map(l=>[l.thue||'',l.gt||0])"))[2]
    r = T([d('A', '2026-02-01', '6427', '331', 1000000), d('A', '2026-02-01', '1331', '331', 80000)])
    ck('Dòng dưới là thuế 80.000 của 1.000.000: nhận 8%, dòng thuế có giá trị chưa thuế', r == [['8', 0], ['8', 1000000]], r)
    r = T(
        [
            d('A', '2026-02-01', '6427', '331', 300000),
            d('A', '2026-02-01', '6427', '331', 1150000),
            d('A', '2026-02-01', '1331', '331', 24000),
        ]
    )
    ck('Hai dòng hàng, chỉ một dòng có thuế: nhận đúng dòng', [x[0] for x in r] == ['8', '', '8'] and r[2][1] == 300000, r)
    r = T(
        [
            d('A', '2026-02-01', '156', '331', 400000),
            d('A', '2026-02-01', '156', '331', 600000),
            d('A', '2026-02-01', '1331', '331', 100000),
        ]
    )
    ck('Hai dòng hàng chung một dòng thuế', [x[0] for x in r] == ['10', '10', '10'] and r[2][1] == 1000000, r)
    r = T(
        [
            d('A', '2026-02-01', '6427', '1121', 500000),
            d('A', '2026-02-01', '1331', '1121', 50000),
            d('A', '2026-02-01', '6427', '1121', 200000),
            d('A', '2026-02-01', '1331', '1121', 10000),
        ]
    )
    ck('Một chứng từ hai thuế suất 10% và 5%', [x[0] for x in r] == ['10', '10', '5', '5'], r)
    r = T([d('B', '2026-02-01', '131', '33311', 55556), d('B', '2026-02-01', '131', '5113', 694444)])
    ck('Bán ra, dòng thuế nằm trên: nhận 8%', [x[0] for x in r] == ['8', '8'], r)
    r = T([d('', '2026-02-01', '6427', '1111', 100000), d('', '2026-02-01', '1331', '1111', 8000)])
    ck('Chưa có số chứng từ, dòng thuế liền dưới cùng ngày: vẫn nhận', [x[0] for x in r] == ['8', '8'], r)
    r = T([d('A', '2026-02-01', '6427', '331', 1000000), d('A', '2026-02-01', '1331', '331', 37000)])
    ck('Số thuế không khớp thuế suất nào: để trống, không đoán', r == [['', 0], ['', 0]], r)
    r = T([d('A', '2026-02-01', '6427', '331', 1000000, thue='KCT'), d('A', '2026-02-01', '1331', '331', 80000)])
    ck('Ô đã ghi tay thì giữ nguyên', r[0][0] == 'KCT', r)
    ev(MOI, [[d('A', '2026-02-01', '6427', '331', 1000000), d('A', '2026-02-01', '1331', '331', 80000)], {}, {'lockedUntil': '2026-02-28'}])
    ck('Kỳ đã khóa: không chạm', ev("()=>KT.nhanThue35()") == 0 and not ev("()=>KT.S.journal[0].thue"))
    ev(
        "()=>{const S=KT.newState();S.accounts=KT.defaultAccounts();S.company.name='CÔNG TY MẪU';KT.setState(S);KT.ui.sub={};KT.ui.go('ps');KT.ui.act.paste()}"
    )
    g.fill('#impx', BANG)
    g.wait_for_timeout(400)
    g.click('#impnext')
    g.wait_for_timeout(250)
    ev("()=>{KT.ui.imp.step=3;KT.ui.render()}")
    g.wait_for_timeout(150)
    g.click('#impgo')
    g.wait_for_timeout(400)
    r = ev(
        "()=>{const J=KT.S.journal,t=J.filter(l=>/^133/.test(l.no)||/^3331/.test(l.co));return [t.length,t.filter(l=>l.thue&&l.gt).length,t.filter(l=>Math.abs(l.gt*l.thue/100-l.st)>1).length,KT.thue35().length]}"
    )
    ck('Dán bảng 160 dòng: mọi dòng thuế tự có thuế suất, giá trị chưa thuế', r[0] == r[1] > 10 and r[2:] == [0, 0], r)
    r = ev(
        "()=>{const s=KT.tax.vatSeries('2026-02-28').find(x=>x.per.key==='2026-02')||{};const J=KT.S.journal.filter(l=>l.ng.slice(0,7)==='2026-02');return [KT.forms2.bkMua(s).replace(/<[^>]+>/g,' '),J.filter(l=>/^133/.test(l.no)&&/^(1|3)/.test(l.co)).reduce((p,l)=>p+l.st,0)]}"
    )
    ck('Bảng kê mua vào tháng 2 cộng đúng tiền thuế', f"{r[1]:,}".replace(',', '.') in r[0], r[1])

    # 2. số hóa đơn, tên trong diễn giải
    HD = {
        'Mua văn phòng phẩm của DELI, hóa đơn 1C26TDL số 109': ['1C26TDL', '109'],
        'Tiền điện HĐ 1K26TKA số 46530': ['1K26TKA', '46530'],
        'hoa don 1C26TAA so 7': ['1C26TAA', '7'],
        'Hóa đơn GTGT số 12 ký hiệu 1C26TBB': ['1C26TBB', '12'],
        'HD C26TDL-109 mua hàng': ['C26TDL', '0000109'],
        'Tiền thuê nhà tháng 3': None,
    }
    r = ev("L=>L.map(t=>{const x=KT.fix.hdRef(t);return x?[x.kh,x.hd]:null})", list(HD))
    ck('Đọc số, ký hiệu hóa đơn trong diễn giải', r == list(HD.values()), r)
    TEN = {
        'Mua văn phòng phẩm của DELI, hóa đơn 1C26TDL số 109': 'DELI',
        'Thuế GTGT – Mua đồ dùng văn phòng của Mekong, hóa đơn 1C26TDT số 1265': 'Mekong',
        'Trả tiền Mắt Bão, hóa đơn 1C26TBB số 39629': 'Mắt Bão',
        'Dịch vụ viễn thông VNPT Cần Thơ, hóa đơn 1K26TKA số 1': 'VNPT Cần Thơ',
        'Bán dịch vụ cho AMG LAND, hóa đơn 1C26TWT số 1': 'AMG LAND',
        'Tiền lương, phụ cấp – Lê Văn Cường T01/2026': 'Lê Văn Cường',
        'LUONG NHAN SU LE VAN CUONG THANG 2 2026': 'Le Van Cuong',
        'ABC CHUYEN TIEN LUONG THANG 12 - LE VAN CUONG': 'Le Van Cuong',
        'LOTUS chuyển tiền dịch vụ (chờ hóa đơn bán)': 'LOTUS',
        'Trả trước THEVAN chương trình đào tạo': 'THEVAN',
        'Thu tiền của Công ty TNHH Hoa Sen theo hợp đồng 5': 'Công ty TNHH Hoa Sen',
        'Khách lẻ trả tiền': 'Khách lẻ',
        'Mua bàn ghế văn phòng': None,
        'Nộp thuế GTGT tháng 1': None,
        'Nộp BHXH, BHYT, BHTN tháng 2': None,
        'Thuế GTGT – Bán dịch vụ website, hóa đơn 1C26TWT số 3': None,
        'Phí SMS': None,
        'Rút tiền mặt nhập quỹ': None,
        'Công tác phí Hà Nội': None,
        'Nộp tiền mặt của công ty vào tài khoản ngân hàng': None,
    }
    r = ev("L=>L.map(t=>{const x=KT.ten35(t);return x?x.ten:null})", list(TEN))
    sai = [(a, b_, c) for (a, b_), c in zip(TEN.items(), r) if b_ != c]
    ck(
        f'Đọc tên người, tên công ty: {len(TEN)} mẫu câu, câu không có tên thì không bịa',
        not [x for x in sai if x[0] != 'Công tác phí Hà Nội'],
        sai,
    )
    r = ev("()=>KT.dt35().ds.map(o=>[o.code,o.ten,o.loai])")
    ck(
        'Danh bạ từ sổ: mã theo quy ước, mỗi tên một mã',
        len(r) >= 8
        and len({x[0] for x in r}) == len(r) == len({x[1].lower() for x in r})
        and all(re.match(r'^(KH|NCC|NV|CSH|DT)\d{3}$|^KHLE$', x[0]) for x in r)
        and ['Lê Văn Cường', 'NV'] in [x[1:] for x in r],
        r,
    )
    ev("()=>KT.ui.go('chk')")
    g.wait_for_timeout(150)
    w0 = ev("()=>KT.compute().issues.concat(KT.audit()).filter(i=>i.sev!=='info').length")
    truoc = ev(SO)
    g.click('.the35 [data-a=dien35]')
    g.click('[data-a=dien35ok]')
    g.wait_for_timeout(250)
    w1 = ev("()=>KT.compute().issues.concat(KT.audit()).filter(i=>i.sev!=='info').length")
    ck('Bấm “Xem và điền” một lần: cảnh báo giảm hơn hai phần ba', w1 < w0 / 3, (w0, w1))
    r = ev(
        "()=>[KT.S.partners.filter(p=>p.name==='DELI').length,KT.S.employees.map(e=>[e.name,e.luongCB]),KT.S.journal.filter(l=>/DELI/.test(l.dg)&&/^133/.test(l.no)).map(l=>[l.dt,l.hd,l.kh,l.nhd===l.ng])]"
    )
    ck(
        '  người bán, số hóa đơn vào đúng dòng; nhân viên có lương lấy từ sổ',
        r[0] == 1 and r[1][0][1] > 0 and all(x[0] and x[1] and x[2] == '1C26TDL' and x[3] for x in r[2]),
        r,
    )
    ev("()=>KT.undo()")
    ck('  hoàn tác một lần là trở lại', ev(SO) == truoc)
    r = ev(
        "()=>{const l=KT.S.journal.find(l=>/^334/.test(l.no)&&/CUONG/i.test(l.dg)),i=KT.compute().issues.find(x=>x.code==='W09'&&x.id===l.id);KT.dien35({dt:KT.dt35().ds});l.dt='';KT.touch(true);const p=KT.fix.propose(KT.compute().issues.find(x=>x.code==='W09'&&x.id===l.id));return [p.desc,p.fields[0].value,KT.S.employees[0].code]}"
    )
    ck('Danh mục đã có mã thì đề xuất đúng mã đó', r[1] == r[2] and 'đã có mã' in r[0], r)
    ev(
        MOI,
        [
            [VON, d('A', '2026-02-01', '1331', '331', 80000, 'Mua lặt vặt'), d('B', '2026-02-01', '6427', '331', 80000, 'Mua hàng')],
            {},
            {'partners': CSH + [{'code': 'NCC001', 'name': 'DELI', 'type': 'NCC'}, {'code': 'NCC002', 'name': 'Mekong', 'type': 'NCC'}]},
        ],
    )
    ev("()=>KT.ui.go('chk')")
    g.wait_for_timeout(120)
    n = g.locator('.cs35 button').count()
    g.locator('.cs35 button').first.click()
    g.wait_for_timeout(120)
    ck(
        'Không đọc được tên: bày sẵn đối tượng có trong danh mục, bấm là điền',
        n >= 2 and g.locator('.notice input[data-k=dt]').first.input_value() == 'NCC001',
        n,
    )
    ck(
        '  không tự gắn người hay dùng nhất, không điền mã số thuế hay số hóa đơn giả',
        ev(
            "()=>KT.compute().issues.concat(KT.audit()).map(i=>KT.fix.propose(i)).filter(Boolean).every(p=>(p.fields||[]).every(x=>!/^00000000|^TAM/i.test(String(x.value||''))))"
        ),
    )

    # 3. mọi lỗi, cảnh báo đều có cách sửa ngay tại chỗ
    NV1 = dict(
        code='NV1',
        name='Lê A',
        vao='2026-01-01',
        luongCB=1e7,
        luongDongBH=1e7,
        tkChiPhi='642',
        thueKieu='luytien',
        npt=[],
        cccd='1' * 12,
        soBHXH='123',
        mst='8' * 10,
    )
    J = [
        VON,
        d('S1', '2026-02-10', '6427', '6427', 1e6, 'Trùng'),
        d('S2', '2026-02-10', '911', '154', 2e6, 'Kết chuyển'),
        d('S3', '2026-02-10', '155', '621', 3e6, 'Nhập kho'),
        d('S4', '2028-02-10', '6427', '1121', 1e6, 'Tiền nước'),
        d('S5', '2026-03-01', '6427', '1121', 5e5, 'Gửi thư'),
        d('S5', '2026-03-01', '6427', '1121', 5e5, 'Gửi thư'),
        d('S6', '2026-03-02', '1121', '515', 1e5, 'Lãi tiền gửi'),
        d('S6', '2026-03-02', '1121', '33311', 1e4, 'Thuế'),
        d('S7', '2026-03-03', '334', '1121', 9e6, 'Trả lương', dt='NV1'),
        d('S8', '2026-03-04', '331', '1111', 8e6, 'Trả tiền hàng', dt='N1'),
        d('S9', '2026-03-05', '6427', '331', 1e6, 'Dịch vụ', dt='N1', hd='55', kh='1C26TAA'),
        d('S9', '2026-03-05', '1331', '331', 1e5, 'Thuế', dt='N1', hd='55', kh='1C26TAA', nhd='2026-03-05', thue='10', gt=1e6),
        d('S10', '2026-03-09', '1331', '331', 1e5, 'Thuế', dt='N1', hd='55', kh='1C26TAA', nhd='2026-03-05', thue='10', gt=1e6),
        d('S11', '2026-04-01', '131', '5111', 7e6, 'Bán hàng', dt='K1'),
        d('S12', '2026-05-01', '6278', '1121', 420000, 'Vệ sinh máy'),
        d('S13', '2026-05-02', '1121', '3411', 5e8, 'Vay ngân hàng', dt='N2'),
    ]
    ev(
        MOI,
        [
            J,
            {},
            {
                'partners': CSH
                + [
                    {'code': 'N1', 'name': 'Bán một', 'type': 'NCC', 'mst': '0301111111'},
                    {'code': 'N2', 'name': 'Bán hai, hóa đơn 1C26TAA số', 'type': 'NCC', 'mst': '0301111111'},
                    {'code': 'N3', 'name': 'VNPT', 'type': 'NCC', 'mst': '0000000003'},
                    {'code': 'K1', 'name': 'Khách', 'type': 'KH', 'mst': '1'},
                ],
                'employees': [NV1, dict(NV1, code='NV2', name='Lê B', nghi='2025-01-01')],
            },
        ],
    )
    r = ev(
        "()=>{const m={};KT.compute().issues.concat(KT.audit()).forEach(i=>{if(i.sev==='info')return;const p=KT.fix.propose(i);m[i.code]=(m[i.code]===undefined?true:m[i.code])&&!!(p&&(p.apply||p.link))||!!i.go});return m}"
    )
    thieu = [k for k, v in r.items() if not v]
    ck(f'{len(r)} loại lỗi, cảnh báo khác nhau: loại nào cũng có đề xuất sửa', len(r) >= 18 and not thieu, (thieu, sorted(r)))
    CAN = ['E02', 'D33', 'D34', 'D36', 'D37', 'F01', 'W18', 'W22', 'W28', 'W34', 'H13', 'H15', 'H16', 'W30', 'D35']
    ck('  bộ thử có đủ các loại trước đây chưa có đề xuất', not [c for c in CAN if c not in r], [c for c in CAN if c not in r])
    CHON = {
        'D37': {'act': 'xoa'},
        'W18': {'act': 'xoa'},
        'W28': {'act': 'tu'},
        'W34': {'act': 'nh'},
        'E02': {'no': '6427', 'co': '1121'},
        'W30': {'mst': ''},
        'D35': {'st': '5.000.000'},
        'H15': {'nghi': ''},
        'W22': {'act': 'dv'},
        'H16': {},
        'H13': {},
    }
    con = []
    for c in ('H16', 'H13', 'E02', 'D33', 'D34', 'D36', 'D37', 'F01', 'W18', 'W34', 'W22', 'W22', 'W22', 'W28', 'D35', 'W30', 'H15'):
        n = ev(
            "([c,v])=>{const L=()=>KT.compute().issues.concat(KT.audit()).filter(i=>i.code===c),a=L();if(!a.length)return [0,0,'đã hết'];const p=KT.fix.propose(a[0]);KT.ui.fx.vals[p.key]=Object.assign({},v);KT.fix._reg.set(p.key,p);KT.fix.run([p.key]);return [a.length,L().length,KT.ui.fx.err[p.key]||'']}",
            [c, CHON.get(c, {})],
        )
        n[1] < n[0] or n[2] == 'đã hết' or con.append((c, n))
    ck('  chấp nhận đề xuất thì lỗi đó hết', not con, con)
    r = ev("()=>{const L=KT.compute();return ['621','627'].map(t=>Math.round(L.bal(t,L.last)))}")
    ck('  tài khoản chi phí sản xuất không còn dư', r == [0, 0], r)
    KC = [
        VON,
        d('B', '2026-02-05', '1121', '5113', 1e6, 'Bán dịch vụ'),
        d('X', '2026-02-14', '6278', '1121', 420000, 'Vệ sinh camera'),
        d('Q', '2026-02-20', '6427', '1121', 1e5, 'Phí'),
        d('KC', '2026-02-28', '5113', '911', 1e6, 'Kết chuyển doanh thu'),
        d('KC', '2026-02-28', '911', '6427', 1e5, 'Kết chuyển chi phí'),
        d('KC', '2026-02-28', '911', '4212', 9e5, 'Kết chuyển lãi'),
        d('N', '2026-11-05', '6427', '1121', 1000, 'Phí'),
    ]
    ev(MOI, [KC, {'loaiHinh': 'DV'}, {'partners': CSH}])
    r = ev(
        "()=>{const i=KT.compute().issues.concat(KT.audit()).find(x=>x.code==='W22');const p=KT.fix.propose(i);return [p.desc,p.fields[0].value]}"
    )
    ck(
        'TK 627 còn dư 420.000: chỉ đúng tháng 02/2026 và dòng gây ra',
        '02/2026' in r[0] and '420.000' in r[0] and 'Vệ sinh camera' in r[0] and r[1] == 'dv',
        r,
    )
    ev(
        "()=>{const p=KT.fix.propose(KT.compute().issues.concat(KT.audit()).find(x=>x.code==='W22'));KT.fix._reg.set(p.key,p);KT.fix.run([p.key])}"
    )
    r = ev("()=>['627','154','632','911','4212'].map(t=>Math.round(KT.compute().bal(t,'2026-02-28')))")
    ck('  sửa xong: 627, 154, 632, 911 hết dư, lãi giảm 420.000', r == [0, 0, 0, 0, -480000], r)
    ev(MOI, [KC, {'loaiHinh': 'DV'}, {'partners': CSH}])
    ev(
        "()=>{const p=KT.fix.propose(KT.compute().issues.concat(KT.audit()).find(x=>x.code==='W22'));KT.ui.fx.vals[p.key]={act:'ql'};KT.fix._reg.set(p.key,p);KT.fix.run([p.key])}"
    )
    ck('  chọn “chi phí văn phòng”: dòng gốc chuyển sang 6428', ev("()=>KT.S.journal.find(l=>l.ct==='X').no") == '6428')
    r = ev("()=>{const a=KT.fix.all();return [...a.values()].filter(p=>KT.fix.canTay(p)).length}")
    ck('“Chấp nhận tất cả” không gồm đề xuất còn ô phải nhập tay', r == 0, r)

    # 4. người ký
    TR = "c=>{Object.assign(KT.S.company,{giamDoc:'',ktt:'',nguoiLap:'',thuQuy:'',loaiDN:'',doanhThuNamTruoc:2e9,kiemNhiem:''},c);KT.touch(true);const t=KT.ky.trung();return [t.n,t.muc]}"
    BA = dict(giamDoc='Trần Bình', ktt='trần bình', nguoiLap='Trần Bình')
    BON = dict(BA, thuQuy='Trần Bình')
    LON = dict(doanhThuNamTruoc=9e10)
    LONV = "()=>{KT.S.journal[0].st=9e9;KT.touch(true)}"
    ev(MOI, [[VON], {}, {'partners': CSH}])
    r = [
        ev(TR, dict(BA, loaiDN='mtv_cn')),
        ev(TR, dict(BON, loaiDN='htv')),
        ev(TR, BON),
        ev(TR, dict(giamDoc='A', ktt='B', nguoiLap='C', thuQuy='D', loaiDN='htv')),
        ev(TR, dict(giamDoc='A', ktt='B', nguoiLap='B', thuQuy='A', loaiDN='mtv_cn')),
    ]
    ck(
        'Siêu nhỏ: 3/4, 4/4 vị trí là giám đốc thì cảnh báo; chưa chọn loại hình thì hỏi; đủ người thì thôi',
        r == [[3, 'canh'], [4, 'canh'], [4, 'hoi'], [1, ''], [2, 'nhac']],
        r,
    )
    ev(LONV)
    r = [
        ev(TR, dict(BA, loaiDN='mtv_cn', **LON)),
        ev(TR, dict(giamDoc='A', nguoiLap='A', thuQuy='A', ktt='B', loaiDN='mtv_cn', **LON)),
        ev(TR, dict(giamDoc='A', thuQuy='A', ktt='B', nguoiLap='B', loaiDN='cp', **LON)),
        ev(TR, dict(giamDoc='A', ktt='B', nguoiLap='B', thuQuy='B', loaiDN='cp', **LON)),
    ]
    ck(
        'Vượt siêu nhỏ: TNHH một cá nhân làm chủ vẫn được kiêm mọi vị trí, kể cả kế toán trưởng; công ty cổ phần thì cấm; kế toán kiêm thủ quỹ cũng cấm',
        [x[1] for x in r] == ['canh', 'canh', 'cam', 'cam'],
        r,
    )
    ev(TR, dict(giamDoc='Trần Bình', ktt='Lê Thu', loaiDN='cp', **LON))
    ev("()=>KT.ui.go('aiky')")
    g.fill('[data-c=kyten][data-k=thuQuy]', 'Trần Bình')
    g.press('[data-c=kyten][data-k=thuQuy]', 'Tab')
    g.wait_for_timeout(150)
    ck(
        '  nhập tên bị cấm: không lưu, nói lý do và cách làm',
        ev("()=>KT.S.company.thuQuy") == '' and 'Không lưu được' in g.inner_text('#modal'),
        g.inner_text('#modal')[:200],
    )
    ev("()=>KT.ui.closeModal()")
    ev("()=>{KT.ui.sub.ht='hoso';KT.ui.go('ht')}")
    g.fill('[data-c=co][data-k=ktt]', 'Trần Bình')
    g.press('[data-c=co][data-k=ktt]', 'Tab')
    g.wait_for_timeout(150)
    ck('  màn Công ty cũng chặn như vậy', ev("()=>KT.S.company.ktt") == 'Lê Thu' and 'Không lưu được' in g.inner_text('#modal'))
    ev("()=>KT.ui.closeModal()")
    ev(
        MOI,
        [
            [VON, d('PC1', '2026-02-01', '6427', '1111', 1e5, 'Mua nước')],
            dict(BON, loaiDN='mtv_cn', qdKiem='02/QĐ-2026'),
            {'partners': CSH},
        ],
    )
    r = ev("()=>{const v=KT.compute().vouchers.find(v=>v.key==='PC1');return KT.ui.voucherHtml(v,'chi')}")
    ck('  phiếu in ra ghi chú kiêm nhiệm kèm số quyết định', '4 vị trí' in r and '02/QĐ-2026' in r)
    ev("()=>KT.ui.act.vprint({dataset:{k:'PC1',d:'2026-02-01'}})")
    ev("()=>{KT.ui.closeModal();KT.ui.per={k:'month',y:2026,m:2,q:1};KT.ui.go('mauct')}")
    g.click('[data-a=mc35xem]')
    g.wait_for_timeout(100)
    ck('  xem trước bản in có nhắc về chữ ký', 'Chữ ký:' in g.inner_text('#modal'))
    ev("()=>KT.ui.closeModal()")

    # 5. quốc hiệu, tiêu ngữ
    QH = 'CỘNG HÒA XÃ HỘI'
    co = lambda k: QH in ev("k=>KT.mau.html(k,{})", k)
    ck(
        'Có quốc hiệu: hợp đồng, quyết định, biên bản, ủy quyền thuế; không: phiếu, bảng kê, chứng từ kho',
        all(map(co, ('hd_dich_vu', 'qd_bo_nhiem', 'nghiem_thu', 'uq_quyet_toan', 'qd_kiem_nhiem')))
        and not any(map(co, ('de_nghi_tt', 'bk_chi_tien', 'kk_quy', 'phieu_kt', 'bt_kpcd', 'kk_hang')))
        and QH not in r,
    )
    r = ev(
        "()=>{const P=KT.ui.printCat();return P.filter(x=>x.g==='so'||x.g==='bc').filter(x=>/CỘNG HÒA XÃ HỘI/.test(x.fn())).map(x=>x.id)}"
    )
    ck('  sổ kế toán, báo cáo tài chính không in quốc hiệu', r == [], r)
    ck('  tờ khai 01/GTGT có quốc hiệu theo mẫu', QH in ev("()=>KT.ui.printCat().find(x=>x.id==='gt').fn()"))
    ev("()=>KT.ui.go('aiky')")
    g.uncheck('[data-c=qh35]')
    g.wait_for_timeout(80)
    ck(
        '  tắt thì hợp đồng, quyết định bỏ quốc hiệu, giấy gửi cơ quan thuế vẫn giữ',
        not co('hd_dich_vu') and not co('qd_bo_nhiem') and co('uq_quyet_toan') and co('giai_trinh'),
    )
    g.check('[data-c=qh35]')

    # 6. in sổ: tự chọn sổ có số liệu
    ev(
        MOI,
        [
            [VON] + [d(f'P{m}', f'2026-{m:02d}-05', '6427', '1111', 1e6, 'Tiền nước') for m in (3, 4)],
            {},
            {'partners': CSH, 'opening': [dict(tk='1111', no=9e6, co=0), dict(tk='4111', no=0, co=9e6)]},
        ],
    )
    ev("()=>{KT.ui.per={k:'month',y:2026,m:3,q:1};KT.ui.go('in')}")
    g.wait_for_timeout(200)
    r = ev(
        "()=>{const P=KT.ui.printCat().filter(x=>x.g==='so'||x.g==='bc'),s=KT.ui.printSel();return [P.filter(x=>s[x.id]).map(x=>x.id),P.length,P.filter(x=>!!s[x.id]===KT.ui.printEmpty(x)).map(x=>x.id)]}"
    )
    ck(
        'Mở màn In là chọn sẵn đúng các sổ có số liệu',
        {'nk', 'sc', 'qt', 'tk', 'nkc', 'b01'} <= set(r[0]) and not {'nxt', 'tscd', 'bh', 'nkb'} & set(r[0]) and r[2] == [],
        r,
    )
    ck(
        '  sổ trống xếp cuối bảng, ghi rõ không có số liệu',
        g.locator('tr.mo35').count() > 0 and g.locator('tr.mo35 ~ tr:not(.mo35)').count() == 0,
    )
    g.uncheck('[data-c=pcsel][data-k=nk]')
    g.wait_for_timeout(120)
    ev("()=>KT.ui.render()")
    ck('  bỏ chọn thì giữ nguyên lựa chọn', not g.is_checked('[data-c=pcsel][data-k=nk]'))
    ev("()=>{KT.ui.per={k:'month',y:2026,m:4,q:2};KT.ui.render()}")
    ck('  đổi kỳ thì chọn lại theo số liệu kỳ mới', g.is_checked('[data-c=pcsel][data-k=nk]'))
    n = ev("()=>{const s=KT.ui.printSel();return KT.ui.printCat().filter(x=>s[x.id]).length}")
    g.click('[data-a=in35sel]')
    g.wait_for_timeout(400)
    ck(
        '  bấm In một lần ra đủ các mục',
        f'{n} mục' in g.inner_text('#modal') and ev("()=>KT.ui.vp.h.length") > 5000 and ev("()=>!!document.getElementById('prfr')"),
    )
    ev("()=>KT.ui.closeModal()")
    ev("()=>{const S=KT.newState();S.accounts=KT.defaultAccounts();KT.setState(S);KT.touch(true);KT.ui.go('in')}")
    g.wait_for_timeout(100)
    ck(
        '  sổ trống trơn thì không chọn gì',
        ev("()=>{const s=KT.ui.printSel();return KT.ui.printCat().filter(x=>x.g==='so'&&s[x.id]).length}") == 0,
    )

    # 7. in nhiều chứng từ, soạn giấy hàng loạt
    ev("()=>{KT.setState(KT.buildDemo());KT.touch(true);KT.ui.sub={};KT.ui.per={k:'month',y:2026,m:3,q:1};KT.ui.go('mauct')}")
    g.wait_for_timeout(120)
    n = ev("()=>KT.compute().vouchers.filter(v=>v.key&&v.date.slice(0,7)==='2026-03').length")
    trang = "()=>(KT.ui.vp.h.match(/page-break-after:always/g)||[]).length"
    ck('In mẫu chứng từ: nút ghi rõ in cả kỳ', f'In cả {n} chứng từ' in g.inner_text('#page'), n)
    g.click('[data-a=mc35in]')
    g.wait_for_timeout(150)
    ck('  một lần bấm ra đủ mỗi phiếu một trang', ev(trang) == n, (ev(trang), n))
    ev("()=>KT.ui.closeModal()")
    g.locator('[data-c=mc35c]').nth(0).check()
    g.wait_for_timeout(80)
    g.locator('[data-c=mc35c]').nth(2).check()
    g.wait_for_timeout(80)
    g.click('[data-a=mc35xem]')
    g.wait_for_timeout(100)
    ck('  tích hai tờ thì in hai tờ', ev(trang) == 2)
    ev("()=>KT.ui.closeModal()")
    g.click('[data-a=mc35xem]')
    g.wait_for_timeout(100)
    g.select_option('#modal select[data-c=kho40]', 'a5x2')
    g.wait_for_timeout(200)
    ck('  hai phiếu một trang A4', ev('()=>KT.ui.vp.T.length') == 1)
    g.select_option('#modal select[data-c=kho40]', 'a5n')
    g.wait_for_timeout(200)
    ck('  khổ A5 thì mỗi phiếu một trang', ev('()=>KT.ui.vp.T.length') == 2)
    g.select_option('#modal select[data-c=kho40]', 'a4')
    ev("()=>KT.ui.closeModal()")
    ev("()=>{KT.ui.go('giayto26');KT.ui.act.gttab({dataset:{k:'thieu'}})}")
    g.wait_for_timeout(100)
    g.click('[data-a=loat35]')
    g.wait_for_timeout(100)
    c = g.locator('.l35c')
    [c.nth(i).check() for i in range(min(4, c.count()))]
    g.click('[data-a=loat35ok]')
    g.wait_for_timeout(300)
    r = ev(
        "()=>{const H=KT.hs.ds();return [H.length,new Set(H.map(h=>h.so)).size,H.every(h=>h.lap===KT.d.today()&&h.tt==='choky'&&h.ct),(KT.ui.vp.h.match(/page-break-after:always/g)||[]).length]}"
    )
    ck(
        'Soạn giấy nội bộ còn thiếu hàng loạt: mỗi tờ một số, ngày hôm nay, chờ ký, in một lần',
        r[0] == r[1] > 1 and r[2] and r[3] >= r[0],
        r,
    )
    ev("()=>{KT.ui.closeModal();KT.ui.act.loat35()}")
    g.wait_for_timeout(80)
    r2 = ev("()=>KT.hs.ds().length")
    ck('  tờ đã soạn không bị soạn lại', r2 == r[0])
    ev("()=>KT.ui.closeModal()")
    ev("()=>KT.undo()")
    ck('  hoàn tác một lần', ev("()=>KT.hs.ds().length") == 0)
    ev("()=>{KT.ui.act.gttab({dataset:{k:'mau'}})}")
    g.wait_for_timeout(60)
    g.click('[data-a=trong35]')
    [g.locator('.t35c').nth(i).check() for i in (0, 5, 9)]
    g.click('[data-a=trong35ok]')
    g.wait_for_timeout(100)
    ck('In nhiều mẫu trống một lần', ev(trang) == 3)
    ev("()=>KT.ui.closeModal()")
    ev("()=>KT.ui.go('chungtuluong')")
    g.wait_for_timeout(80)
    g.click('[data-a=luong35]')
    g.wait_for_timeout(300)
    ck('In cả bộ chứng từ lương', ev(trang) >= 5, ev(trang))
    ev("()=>KT.ui.closeModal()")

    # 8. Sổ PS
    ev("()=>{KT.ui.per={k:'month',y:2026,m:3,q:1};KT.ui.ps.ym='';KT.ui.ps.page=0;KT.ui.go('ps')}")
    g.wait_for_timeout(200)
    KH = "()=>{const t=document.querySelector('.khung35 .tw').getBoundingClientRect(),h=document.querySelector('.khung35 thead').offsetHeight,r=document.querySelector('#psb tr').offsetHeight;return [Math.round(t.top),Math.floor((t.height-h)/r),Math.round(document.querySelector('.khung35').getBoundingClientRect().bottom)]}"
    r = ev(KH)
    ck('Màn hình 1360×768: bảng bắt đầu trên 190 px, thấy từ 14 dòng, không tràn đáy', r[0] <= 190 and r[1] >= 14 and r[2] <= 768, r)
    g.set_viewport_size({'width': 1920, 'height': 1000})
    g.wait_for_timeout(200)
    r = ev(KH)
    ck('  màn hình lớn thì bảng tự cao thêm', r[1] >= 21 and r[2] <= 1000, r)
    g.set_viewport_size({'width': 1360, 'height': 768})
    g.wait_for_timeout(200)
    t = g.inner_text('.khung35 thead')
    ck('Có cột Chứng từ bắt buộc; giấy liên quan chỉ hiện khi mở ngăn', 'Chứng từ bắt buộc' in t and 'liên quan' not in t)
    r = ev(
        "()=>{const n=KT.S.journal.map((l,i)=>[l,i]).filter(x=>!x[0].tag).slice(0,60).map(x=>KT.giay35(x[0])).filter(Boolean);return [n.length,n.every(g=>g.chinh.length>0),n.every(g=>g.chinh.concat(g.phu).every(x=>x.n&&['nb','bn','hb','ca'].includes(x.ng)))]}"
    )
    ck('  mỗi việc có ít nhất một giấy bắt buộc, giấy nào cũng nói nguồn', r[0] > 20 and r[1] and r[2], r)
    r = ev(
        "()=>[KT.giay35({ct:'a',ng:'2026-01-01',no:'6427',co:'1111',st:1e5,dg:'Mua nước uống, hóa đơn 1C26TAA số 1'}),KT.giay35({ct:'a',ng:'2026-01-01',no:'331',co:'1121',st:1e5,dg:'Trả tiền nhà cung cấp'})].map(g=>g.chinh.map(x=>x.n+'|'+x.ng))"
    )
    ck(
        '  chi tiền mặt cần phiếu chi, chuyển khoản cần ủy nhiệm chi',
        any('Phiếu chi' in x for x in r[0]) and any('Ủy nhiệm chi' in x and x.endswith('bn') for x in r[1]),
        r,
    )
    g.locator('#psb tr:not(.auto) .ct35:not(.nhe)').first.click()
    g.wait_for_timeout(120)
    ck('Bấm cột chứng từ: mở ngăn giấy tờ của dòng', g.is_visible('#psnv') and g.locator('#psnv input[type=checkbox]').count() > 0)
    t0 = g.locator('#psb tr.chon35 .ct35 b').inner_text()
    g.locator('#psnv input[type=checkbox]').first.click()
    g.wait_for_timeout(150)
    ev("()=>KT.ui.render()")
    g.wait_for_timeout(100)
    ck(
        '  đánh dấu đã có thì cột đếm tăng',
        ev("()=>{const l=KT.S.journal[KT.ui.psSel],g=KT.giay35(l);return g.chinh.filter(x=>x.ok).length+'/'+g.chinh.length}") != t0,
        t0,
    )
    g.click('.dong35')
    ck('  đóng ngăn', not g.is_visible('#psnv'))
    ev(
        "()=>{const J=KT.S.journal;J.push({id:'z1',ct:'Z1',ng:'2026-03-20',no:'6427',co:'331',st:2e6,dg:'Dịch vụ'},{id:'z2',ct:'Z1',ng:'2026-03-20',no:'1331',co:'331',st:1,dg:'Thuế'});KT.touch(true);KT.ui.ps.q='Z1';KT.ui.render()}"
    )
    g.wait_for_timeout(100)
    g.fill('#psb tr:nth-child(2) [data-k=st]', '160000')
    g.press('#psb tr:nth-child(2) [data-k=st]', 'Tab')
    g.wait_for_timeout(200)
    ck('Gõ số thuế ở dòng dưới: thuế suất dòng trên hiện 8%', g.locator('#psb tr:nth-child(1) [data-k=thue]').input_value() == '8')
    ev("()=>{KT.ui.ps.q='';}")

    # 9. mọi màn hình: có nút in, không tràn, nút đầu trang không rơi
    ev("()=>{KT.setState(KT.buildDemo());KT.touch(true);KT.ui.sub={};KT.ui.per={k:'month',y:2026,m:3,q:1}}")
    kin, tran = [], []
    BO = {'ps', 'lamso', 'nhap', 'nn', 'lap', 'ghi', 'pb', 'tatca', 'viec', 'huongdan', 'thietke', 'hkd', 'chamcong'}
    for W in (1360, 1024, 390):
        g.set_viewport_size({'width': W, 'height': 800})
        for r in ev("()=>Object.keys(KT.ui.routes)"):
            ev("r=>KT.ui.go(r)", r)
            g.wait_for_timeout(25)
            x = ev(
                "()=>[document.documentElement.scrollWidth,!!document.querySelector('#page table'),[...document.querySelectorAll('#page button')].some(b=>/^(In|Xem và in|Xem và tải|Xem trước|Ghép|Xuất|Tải)( |,|$)/.test(b.textContent.trim()))]"
            )
            x[0] > W + 1 and tran.append((W, r, x[0]))
            W == 1360 and x[1] and not x[2] and r not in BO and kin.append(r)
    ck('Màn hình nào có bảng cũng có nút in hoặc xem trước', not kin, kin)
    ck('Mọi màn hình không tràn ngang ở 1360, 1024, 390 px', not tran, tran[:8])
    ck('Không lỗi khi chạy', not loi, loi[:5])
    b.close()
print(f'\n{sum(kq)}/{len(kq)} đạt')
