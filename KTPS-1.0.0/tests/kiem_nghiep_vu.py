"""Thử các nghiệp vụ hay phát sinh: tài khoản, thuế, hồ sơ, cảnh báo. Chạy: python3 kiem_nghiep_vu.py [thư mục ảnh]"""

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
    ev("""()=>{window.moi=()=>{const S=KT.newState();S.accounts=KT.defaultAccounts();S.company.fyStart='2026-01-01';S.partners=[{code:'A',name:'Lê Cộng Tác',type:'KHAC',mst:'8001'},{code:'N',name:'Shop N',type:'NCC'}];S.items=[{code:'H',name:'Hàng',dvt:'cái',tk:'156'}];KT.setState(S);KT.touch(true)};moi();
      window.lap=(id,o,ghi)=>{const t=KT.tpl(id),f={};t.fields.forEach(x=>f[x.k]=x.type==='num'?KT.num(x.def):x.def==null?'':x.def);Object.assign(f,{ng:'2026-08-10',dg:'thử'},o);const ls=KT.tplBuild(id,f);const w=KT.nvWarn(ls,t,f);if(ghi){ls.forEach(l=>{l.id=KT.newId();KT.S.journal.push(l)});t.after&&t.after(f,ls);KT.touch(true)}return {l:ls.map(l=>[l.no,l.co,l.st]),w,d:KT.nvDocs(id,f).map(d=>d.t)}}}""")
    L = lambda id, **o: ev('([i,o])=>lap(i,o)', [id, o])
    G = lambda id, **o: ev('([i,o])=>lap(i,o,1)', [id, o])
    # con dấu, đồ dùng, tài sản
    for t, o, tk in (
        ('Con dấu 500.000', dict(tien=5e5, thang=60), '6423'),
        ('Chữ ký số 3 năm 2,5 triệu', dict(tien=25e5, thang=36, loai='dv'), '6427'),
        ('Phần mềm thuê bao 3 năm 12 triệu', dict(tien=12e6, thang=36, loai='dv'), '242'),
        ('Máy tính 18 triệu dùng 36 tháng', dict(tien=18e6, thang=36), '242'),
        ('5 máy, mỗi máy 15 triệu', dict(tien=15e6, sl=5, thang=36), '242'),
        ('Máy 29.999.999', dict(tien=29999999, thang=60), '242'),
        ('Máy đúng 30 triệu', dict(tien=30e6, thang=60), '2114'),
        ('Máy 40 triệu dùng 12 tháng', dict(tien=40e6, thang=12), '242'),
        ('Máy 40 triệu cho xưởng', dict(tien=40e6, thang=60, bp='627'), '2112'),
        ('Mua nhập kho chờ dùng', dict(tien=2e6, kho='1'), '153'),
        ('Ghế 1 triệu cho cửa hàng', dict(tien=1e6, thang=24, bp='641'), '6413'),
    ):
        ck(f'{t}: ghi {tk}', L('mua_dung', **o)['l'][0][0], tk)
    G('mua_dung', tien=18e6, thang=48, dg='Laptop')
    G('mua_dung', tien=36e6, thang=48, sl=2, dg='Máy chủ')
    ck(
        'Ghi 242 tự vào danh mục phân bổ (tối đa 36 tháng), 211 tự vào danh mục TSCĐ',
        ev(
            "()=>[KT.S.prepaids.map(x=>[x.gia,x.thang,x.tkChiPhi]),KT.S.assets.map(x=>[x.nguyenGia,x.thang,x.nhom]),KT.auto.prepaid('2026-08').lines[0].st,KT.auto.depreciation('2026-09').lines.length,KT.compute().bal('1332','2026-08-31')]"
        ),
        [[[18e6, 36, '6423']], [[36e6, 48, '2114']] * 2, 500000, 2, 7200000],
    )
    ev('()=>moi()')
    # chi thẳng 641, 642 bằng tiền gửi
    r = L('chi_phi', tk='6427', tien=8e6, thue='10', hd='1', dt='N', dg='Thanh toan tien dien T8')
    ck('Chi thẳng 642 bằng 112, có thuế', r['l'], [['6427', '112', 8e6], ['1331', '112', 8e5]])
    ck(
        '  hồ sơ: hóa đơn, ủy nhiệm chi; không cảnh báo',
        ['Hóa đơn' in r['d'][0], any('Ủy nhiệm chi' in x for x in r['d']), r['w']],
        [True, True, []],
    )
    for dg, can in (
        ('Tiếp khách đối tác', 'tiếp ai'),
        ('Vé máy bay đi công tác', 'cử đi công tác'),
        ('Đổ xăng xe', 'Giấy tờ xe'),
        ('Khắc dấu công ty', 'con dấu'),
        ('Quảng cáo tờ rơi', 'Nghiệm thu'),
        ('Phúng viếng nhân viên', 'Danh sách người nhận'),
        ('May đồng phục', 'nhận có ký tên'),
        ('Tiền thuê văn phòng', 'Hợp đồng thuê'),
        ('Ads Facebook tháng 8', 'nhà thầu'),
        ('Học phí khóa học thuế', 'cử đi học'),
    ):
        ck(f'Hồ sơ theo diễn giải: {dg}', any(can in x for x in L('chi_phi', tien=1e6, dg=dg)['d']))
    ck(
        'Tiền mặt 4.999.999 không cảnh báo, 5 triệu có cảnh báo',
        [len(L('chi_phi', tt='111', tien=v, dg='mua')['w']) for v in (4999999, 5e6)],
        [0, 1],
    )
    G('chi_phi', tt='111', tien=3e6, dt='N', dg='mua lần 1')
    ck(
        'Lần hai trong ngày cùng người bán: cảnh báo cộng dồn',
        any('5.500.000' in x for x in L('chi_phi', tt='111', tien=25e5, dt='N', dg='mua lần 2')['w']),
    )
    G('chi_phi', tt='111', tien=25e5, dt='N', dg='mua lần 2')
    ck('  và bị loại khi tính thuế TNDN', ev('()=>KT.tax.cit(2026).adj.TIENMAT'), 5500000)
    ev('()=>moi()')
    # thù lao
    ck('Thù lao 5 triệu: giữ 10%', L('luong_khoan', tien=5e6, dt='A')['l'], [['642', '334', 5e6], ['334', '3335', 5e5]])
    ck('  4.999.999: không giữ, không cảnh báo', [L('luong_khoan', tien=4999999, dt='A')[k] for k in 'lw'], [[['642', '334', 4999999]], []])
    ck('  trước 01/7/2026, 2 triệu: giữ 10%', L('luong_khoan', tien=2e6, dt='A', ng='2026-06-30')['l'][1][2], 2e5)
    ck(
        '  không cư trú 20%, trả luôn 80%',
        L('luong_khoan', tien=3e6, dt='A', ktr='20', chi='112')['l'][1:],
        [['334', '3335', 6e5], ['334', '112', 24e5]],
    )
    ck('  chọn không khấu trừ khi đạt ngưỡng: cảnh báo', any('cam kết 08' in x for x in L('luong_khoan', tien=6e6, dt='A', ktr='0')['w']))
    r = L('luong_khoan', tien=6e6, dt='A', ktr='ck')
    ck('  có cam kết 08: không giữ, không cảnh báo', [r['l'], r['w']], [[['642', '334', 6e6]], []])
    ck(
        '  cam kết 08 nhưng cả năm quá 186 triệu: cảnh báo',
        any('186.000.000' in x for x in L('luong_khoan', tien=187e6, dt='A', ktr='ck')['w']),
    )
    G('luong_khoan', tien=10e6, dt='A', chi='112')
    G('luong_khoan', tien=6e6, dt='A', ktr='ck', ng='2026-09-10')
    r = ev(
        "()=>[KT.hr.pitPeriod('2026-07-01','2026-09-30'),KT.tax.calendar(2026,2026).find(x=>x.key.startsWith('tncn')&&x.key.includes('Q3')).amount,KT.hr.qtt(2026).map(x=>[x.tong,x.daKT]),KT.S.ck08['A|2026'].ok,KT.compute().issues.filter(i=>i.code==='W37').length]"
    )
    ck('  vào 05/KK quý 3, lịch nộp thuế, quyết toán', r, [dict(withheld=1e6, income=16e6, n=1), 1e6, [[16e6, 1e6]], 1, 0])
    t = ev("()=>KT.forms2.tncn(KT.tax.periodsTN('2026-07-01','2026-09-30')[0])")
    ck('  tờ khai in ra có tên người nhận', 'Lê Cộng Tác' in t and '16.000.000' in t)
    ev(
        "()=>{KT.S.journal.push({id:'t1',ct:'X',ng:'2026-10-05',no:'642',co:'334',st:7e6,dt:'A',dg:'nhap tay khong thue'});KT.S.ck08={};KT.touch(true)}"
    )
    ck('  bút toán nhập tay thiếu khấu trừ: kiểm tra dữ liệu báo', ev("()=>KT.compute().issues.filter(i=>i.code==='W37').length"), 1)
    ev("()=>{KT.ui.sub.tncn='';KT.ui.go('tncn')}")
    ck('Màn TNCN có sổ thù lao, in được bản cam kết', g.locator('#vlcard [data-a=ck08in]').count(), 1)
    ck('  bản cam kết có tên, MST', all(x in ev("()=>KT.ck08Html('A',2026)") for x in ('Lê Cộng Tác', '8001', '186.000.000')))
    if len(sys.argv) > 1:
        g.locator('#vlcard').scroll_into_view_if_needed()
        g.screenshot(path=sys.argv[1] + '/tncn.png')
    ev('()=>moi()')
    # lương tiền mặt
    ev(
        "()=>{KT.S.journal=[['2026-08-31',4999999],['2026-08-31',5e6],['2025-12-14',5e6]].map((x,i)=>({id:'l'+i,ct:'L'+i,ng:x[0],no:'334',co:'111',st:x[1],dg:'tra luong'}));KT.touch(true)}"
    )
    ck('Trả lương tiền mặt: từ 5 triệu và từ 15/12/2025 mới cảnh báo', ev("()=>KT.compute().issues.filter(i=>i.code==='W36').length"), 1)
    ck('  nhắc ở quyết toán TNDN', ev('()=>KT.cashNgoai(2026)'), dict(luong=5e6, ncc=0))
    ev('()=>moi()')
    # thuê nhà, nhà thầu
    ck(
        'Thuê nhà 6 tháng, chủ nhà chịu thuế',
        G('thue_nha', tien=60e6, thang=6, thue2=6e6, dt='A')['l'],
        [['242', '112', 54e6], ['242', '3338', 6e6]],
    )
    ck('  phân bổ mỗi tháng 10 triệu', ev("()=>KT.auto.prepaid('2026-08').lines.map(l=>[l.no,l.st])"), [['6427', 10e6]])
    # trả trước 12/3/2026 trừ thuế GTGT trước khi tính TNDN, từ ngày đó hai thuế tính trên cùng doanh thu
    ck(
        'Nhà thầu giá đã gồm thuế 100 triệu, trả tháng 2/2026: 85,5 + 4,5 + 10',
        L('nha_thau', tien=100e6, gia='gross', dt='A', ng='2026-02-10')['l'],
        [['6417', '112', 85500000], ['6417', '3338', 4500000], ['1331', '3338', 10e6]],
    )
    ck(
        'Nhà thầu giá chưa gồm thuế 85,5 triệu: ra cùng số thuế',
        L('nha_thau', tien=855e5, dt='A', ng='2026-02-10')['l'],
        [['6417', '112', 85500000], ['6417', '3338', 4500000], ['1331', '3338', 10e6]],
    )
    ck(
        '  trả tháng 8/2026, giá đã gồm thuế 100 triệu: 85 + 5 + 10',
        L('nha_thau', tien=100e6, gia='gross', dt='A', ng='2026-08-10')['l'],
        [['6417', '112', 85e6], ['6417', '3338', 5e6], ['1331', '3338', 10e6]],
    )
    ck(
        '  tiền bản quyền chưa gồm thuế 90 triệu: chỉ có TNDN 10 triệu',
        L('nha_thau', tien=90e6, dt='A', ng='2026-08-10', loai='bq')['l'],
        [['6417', '112', 90e6], ['6417', '3338', 10e6]],
    )
    # nhập khẩu: thuế GTGT vào tờ khai
    ev('()=>moi()')
    G('nhap_khau', cif=100e6, tnk=10e6, thue='10', hd='TK1', dt='N', vt='H', sl=1)
    G('ban_hang', tien=300e6, dt='N', thue='10', hd='5', dtk='5113')
    r = ev(
        "()=>{const v=KT.tax.vatSeries('2026-08-31').at(-1).v,o=KT.auto.vatOffset('2026-08');KT.auto.apply(o.tag,o.lines);KT.touch(true);const L=KT.compute();return [v[25],v[35],v[40],-L.bal('33311','2026-08-31'),-L.bal('33312','2026-08-31')]}"
    )
    ck('Nhập khẩu: thuế GTGT khâu nhập khẩu được khấu trừ, 33312 còn chờ nộp', r, [11e6, 30e6, 19e6, 19e6, 11e6])
    # cảnh báo khác
    W = lambda **o: ev("o=>KT.nvWarn([Object.assign({ng:'2026-08-10',dg:'x'},o)])", o)
    co = lambda t, w: any(t in x for x in w)
    ck('Ghi TSCĐ dưới 30 triệu', co('dưới 30.000.000', W(no='2114', co='112', st=2e7)))
    ck('Mua máy 35 triệu ghi 642', co('tài sản cố định', W(no='6423', co='112', st=35e6, dg='Mua laptop')))
    ck('Vay bằng tiền mặt', co('tiền mặt', W(no='111', co='34111', st=1e7)))
    ck('Tiền chậm nộp ghi 642', co('PHAT', W(no='6425', co='112', st=1e6, dg='Nộp tiền chậm nộp thuế')))
    ck('Chia lợi nhuận chưa giữ 5%', co('5%', W(no='3388', co='112', st=1e7, dg='Trả cổ tức')))
    ck('Chuyển khoản bình thường: im lặng', W(no='6427', co='112', st=9e6, dg='Phí tư vấn'), [])
    r = ev(r"""()=>{moi();const J=[];let i=0;KT.TPL.filter(t=>!t.open&&!/^(tra_luong|nop_bh)$/.test(t.id)).forEach(t=>{for(const sel of [0]){try{const f={};t.fields.forEach(x=>f[x.k]=x.type==='date'?'2026-08-10':x.k==='dg'?t.name:x.type==='num'?(KT.num(x.def)||(x.req||/^(su_co|cong_tac)$/.test(t.id)?1e6:0)):x.type==='partner'?'N':x.type==='item'?'H':x.type==='acc'?(x.def||(x.k==='no'?'6427':'112')):x.def==null?'':x.def);KT.tplBuild(t.id,f).forEach(l=>{l.id='m'+i++;l.tp=t.id;J.push(l)})}catch(e){J.push({id:'loi'+i++,ct:'LOI',dg:t.id+e.message})}}});
      KT.SODO.forEach(s=>s.steps.forEach(x=>{const a=(y,d)=>{y=y.split(/ [\/+] /)[0];return y==='$'?'112':y==='@'?d:y.replace(/x$/,'')};J.push({id:'s'+i++,ct:'S'+i,ng:'2026-08-11',no:a(x[0],'131'),co:a(x[1],'331'),st:1e6,dg:s.name})}));
      KT.S.journal=J;KT.touch(true);const loi=J.filter(l=>l.ct==='LOI').map(l=>l.dg);return [loi,KT.audit().filter(x=>/^D2[01]$/.test(x.code)).map(x=>x.msg)]}""")
    ck('Mọi mẫu và sơ đồ: phần mềm không tự nhắc sai chính định khoản nó đề xuất', r, [[], []])
    ck(
        '  vẫn bắt được định khoản sai thật, bằng bản trước',
        ev(
            "()=>{moi();KT.S.journal=[['6427','112','Rút tiền gửi về quỹ'],['642','112','Nộp thuế GTGT tháng 7'],['156','112','Trả lương tháng 7'],['642','112','Trả nợ gốc vay'],['6427','112','Nộp BHXH tháng 7'],['811','112','Phí chuyển khoản']].map((x,i)=>({id:'k'+i,ct:'K'+i,ng:'2026-08-10',no:x[0],co:x[1],st:1e6,dg:x[2]}));KT.touch(true);return new Set(KT.audit().filter(x=>/^D(21|41)$/.test(x.code)).map(x=>x.id)).size}"
        ),
        6,
    )
    ev('()=>moi()')
    # thư viện: tài khoản có thật, tìm ra bằng lời thường, mẫu mở được
    ck(
        'Mọi tài khoản trong thư viện và mẫu có trong danh mục',
        ev(
            r"()=>[...new Set(KT.SODO.flatMap(s=>s.steps.flatMap(x=>[x[0],x[1]])).join(' / ').split(/[^0-9$@x]+/).filter(x=>/^\d{3,}$/.test(x)&&!KT.acc.has(x)))]"
        ),
        [],
    )
    ck('Mẫu nêu trong thư viện đều có', ev('()=>KT.SODO.filter(s=>s.tpl&&!KT.tpl(s.tpl)).map(s=>s.name)'), [])
    hoi = {
        'con dấu': 'Con dấu',
        'chữ ký số': 'Con dấu',
        'cộng tác viên': 'Thuê cá nhân',
        'thuê khoán': 'Thuê cá nhân',
        'phạt chậm nộp': 'Phạt',
        'thai sản': 'BHXH',
        'đồng phục': 'Trang phục',
        'biếu tặng': 'Quà tặng',
        'shopee': 'sàn',
        'mượn tiền giám đốc': 'Vay tiền',
        'cổ tức': 'Chia lợi nhuận',
        'facebook': 'nước ngoài',
        'hàng hết hạn': 'Hàng hỏng',
        'ký gửi': 'đại lý',
        'hoàn thuế': 'hoàn thuế',
        'thôi việc': 'thôi việc',
        'trả góp': 'trả góp',
        'xăng': 'Xăng',
        'thuê tài chính': 'Thuê tài chính',
        'bảo hành': 'Bảo hành',
        'từ thiện': 'từ thiện',
        'thu hộ': 'Thu hộ',
        'tỷ giá': 'ngoại tệ',
        'chế độ ốm đau': 'BHXH',
        'nhân viên trả hộ': 'Nhân viên',
        'khám sức khỏe': 'Phúc lợi',
        'gia công': 'gia công',
        'nâng cấp máy': 'nâng cấp',
        'đặt cọc thuê nhà': 'Thuê nhà',
    }
    r = ev(
        "h=>Object.entries(h).filter(([q,n])=>{KT.ui.sub.sodo={q,m:'TH'};KT.ui.go('sodo');return !document.querySelector('#page').innerText.includes(n)}).map(x=>x[0])",
        hoi,
    )
    ck(f'Tìm bằng lời thường ra đúng mục ({len(hoi)} câu)', r, [])
    ev("()=>{KT.ui.sub.sodo={q:'con dau',m:'TH'};KT.ui.go('sodo')}")
    if len(sys.argv) > 1:
        g.screenshot(path=sys.argv[1] + '/sodo.png')
    g.locator('[data-a=sodoghi]').first.click()
    g.wait_for_timeout(200)
    ck('Ghi dòng của sơ đồ: mở form có sẵn tài khoản', [g.input_value('#wz_no'), g.input_value('#wz_co')], ['6423', '112'])
    ev("()=>KT.ui.act.lappick({dataset:{id:'mua_dung'}})")
    [g.fill(a, v) for a, v in (('#wz_ng', '10/08/2026'), ('#wz_tien', '18000000'), ('#wz_thang', '36'), ('#wz_dg', 'Mua laptop'))]
    g.select_option('#wz_tt', '111')
    g.wait_for_timeout(150)
    t = g.inner_text('#wzpv')
    ck('Trên màn hình nói rõ vì sao chọn 242 và cảnh báo tiền mặt', 'Chọn TK 242' in t and 'tiền mặt' in t)
    if len(sys.argv) > 1:
        g.screenshot(path=sys.argv[1] + '/lap.png')
    n = ev('()=>KT.S.journal.length')
    g.locator('[data-a=lapsave]').first.click()
    g.wait_for_timeout(300)
    ck(
        'Bấm Ghi sổ: có bút toán, có dòng phân bổ, hoàn tác được cả hai',
        ev(
            'n=>{const a=[KT.S.journal.length-n,KT.S.prepaids.length];KT.undo();return [...a,KT.S.journal.length-n,KT.S.prepaids.length]}',
            n,
        ),
        [2, 1, 0, 0],
    )
    # tài khoản con: kết chuyển, nộp thuế, lương đi đúng tài khoản con sổ đang dùng
    ev("""()=>{moi();const S=KT.S,d=(ct,ng,no,co,st,x)=>S.journal.push(Object.assign({id:'c'+S.journal.length,ct,ng,dg:'x',no,co,st},x));
      d('1','2026-08-02','131','5111',1e8);d('1','2026-08-02','131','33311',1e7,{thue:'10',hd:'1'});d('2','2026-08-05','1121','5113',5e7);d('3','2026-08-06','5211','131',5e6);
      d('4','2026-08-07','6421','1121',2e7);d('5','2026-08-08','6427','1121',3e6);d('6','2026-08-09','6278','1121',4e6);d('7','2026-08-10','3341','1121',1e6);
      S.employees=[{code:'NV1',name:'Trần Bình',luongCB:1e7,vao:'2026-01-01',tkChiPhi:'6421',npt:[],khoan:[]}];KT.touch(true);KT.autoRunAll('2026-08')}""")
    r = ev(
        "()=>{const L=KT.compute(),e='2026-08-31',T=[...new Set(L.lines.flatMap(l=>[l.no,l.co]))].filter(t=>/^([5-9]|62)/.test(t));return [T.filter(t=>Math.abs(L.bal(t,e))>.5),[...new Set(L.lines.filter(l=>/^334/.test(l.co)).map(l=>l.co))],-L.bal('4212',e)]}"
    )
    # 100 + 50 − 5 − 20 − 3 − 4 − lương 10 − bảo hiểm 21,5% và công đoàn 2% của 10
    ck(
        'Kết chuyển xong: 5111, 5113, 5211, 6421, 6427, 6278 đều hết số dư; lương ghi vào 3341 như sổ',
        r,
        [[], ['3341'], 1e8 + 5e7 - 5e6 - 2e7 - 3e6 - 4e6 - 1e7 - 2.35e6],
    )
    ck('Mẫu nộp thuế GTGT ghi thẳng 33311', L('nop_thue', tk='3331', tien=1e7)['l'], [['33311', '112', 1e7]])
    ev("()=>{KT.S.journal.push({id:'cu',ct:'BN9',ng:'2026-09-20',dg:'Nộp thuế GTGT',no:'3331',co:'1121',st:1e7});KT.touch(true)}")
    r = ev(
        "()=>{const i=KT.audit().filter(x=>x.code==='D47');const p=i.length&&KT.fix.propose(i[0]);const d=p&&p.desc;p&&p.apply({});const L=KT.compute();return [i.length,d,L.bal('33311','2026-09-30'),KT.audit().filter(x=>x.code==='D47').length]}"
    )
    ck(
        'Sổ cũ ghi nộp thuế ở 3331: báo một chỗ, bấm sửa thì 33311 hết treo',
        r,
        [1, 'Chuyển 1 dòng từ TK 3331 sang TK 33311, cộng 10.000.000.', 0, 0],
    )
    for w in (360, 768, 1280):
        g.set_viewport_size({'width': w, 'height': 800})
        ck(
            f'Không tràn ngang ở {w}',
            ev("()=>['sodo','lap','tncn','tndn'].filter(r=>{KT.ui.go(r);return document.documentElement.scrollWidth>innerWidth})"),
            [],
        )
    ck('Không có lỗi trang', loi, [])
print(f'\n{sum(kq)}/{len(kq)} đạt')
sys.exit(0 if all(kq) else 1)
