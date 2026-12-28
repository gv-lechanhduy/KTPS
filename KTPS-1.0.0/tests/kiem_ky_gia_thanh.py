"""Thử kỳ tính giá thành và dòng chuyển 62x vào 154 bị trễ sang tháng sau: không ghi hai lần, cảnh báo đúng một chỗ, sửa đúng ngày, tính theo tháng, quý, năm. Chạy: python3 kiem_ky_gia_thanh.py"""

import os, sys
from playwright.sync_api import sync_playwright

F = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'KeToanPS.html')
kq = []


def ck(t, ok, ct=''):
    kq.append(bool(ok))
    print(('ĐẠT  ' if ok else 'HỎNG ') + t + ('' if ok else f'\n     phần mềm: {str(ct)[:900]}'))


NAP = """([ds,auto,lh,khac])=>{const S=KT.newState();S.accounts=KT.defaultAccounts();Object.assign(S.company,{name:'CÔNG TY B',mst:'0312345678',loaiHinh:lh||'DV',autoSync:auto?'1':'0'},khac||{});let n=0;S.opening=[{tk:'1121',no:5e8,co:0},{tk:'4111',no:0,co:5e8}];S.journal=ds.map(([ct,ng,dg,no,co,st,dh])=>({id:'x'+(++n),ct,ng,dg,no,co,st,dh:dh||''}));KT.setState(S);KT.touch(true);if(auto){KT.autoRunAll();KT.autoResync()}}"""
MAU = "()=>{KT.setState(KT.buildDemo());KT.touch(true);KT.autoRunAll();KT.autoResync();KT.ui.per={k:'month',y:2026,m:5,q:2}}"
SX = "()=>[...new Set(KT.S.journal.filter(l=>/^auto-sx/.test(l.tag||'')).map(l=>l.tag.slice(8)))].sort()"
LOI = "()=>KT.compute().issues.concat(KT.audit()).filter(i=>/^(W22|K0|X08|D02|T09)/.test(i.code)).map(i=>i.code+' '+i.msg.slice(0,120))"
DU = "([a,d])=>Math.round(KT.compute().bal(a,d))"
NAM = "()=>{const r=KT.rep.b02('2026-01-01','2026-12-31').cur,L=KT.compute();return [10,11,20,22,50,60].map(k=>Math.round(r[k]||0)).join()+'|'+['154','155','421'].map(a=>Math.round(L.bal(a,'2026-12-31'))).join()}"
SOAT = "d=>KT.recon(d,'2026-01-01').bad.map(x=>x.code+' '+x.diff)"
A = [
    ['L1', '2026-01-31', 'Lương quay dựng tháng 1', '622', '334', 10e6],
    ['L2', '2026-02-05', 'Kết chuyển nhân công tháng 1', '154', '622', 10e6],
    ['L3', '2026-02-28', 'Giá vốn dịch vụ', '632', '154', 10e6],
    ['D1', '2026-02-28', 'Doanh thu dịch vụ', '131', '5113', 2e7],
]
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--no-sandbox'])
    g = b.new_page(viewport={'width': 1366, 'height': 768})
    loi = []
    g.on('pageerror', lambda e: loi.append(str(e)))
    g.on('console', lambda m: loi.append(m.text) if m.type == 'error' and 'ERR_' not in m.text else None)
    g.goto(f'file://{F}')
    g.wait_for_timeout(600)
    ev = g.evaluate
    cho = lambda n=200: g.wait_for_timeout(n)
    sua = lambda act: ev(
        "a=>{const i=KT.audit().find(x=>x.code==='K06'),p=KT.fix.propose(i);const r=p.apply?p.apply({act:a}):'KHÔNG CÓ NÚT';KT.touch(true);KT.autoResync();return [p.desc,p.fields.map(x=>x.opts.map(o=>o[1])),r]}",
        act,
    )

    # 1. đúng câu hỏi: 622/334 tháng 1, 154/622 tháng 2
    for au in (0, 1):
        t = 'đã chạy tự động' if au else 'tự ghi tay'
        ev(NAP, [A, au])
        r = ev(LOI)
        ck(
            f'622 tháng 1, 154/622 tháng 2 ({t}): báo đúng một chỗ, nói rõ tháng nào',
            len(r) == 1 and r[0].startswith('K06') and '01/2026' in r[0] and '10.000.000' in r[0],
            r,
        )
        ck(
            '  không ghi thêm lần thứ hai',
            ev("()=>KT.compute().lines.filter(l=>l.no==='154'&&l.co==='622').reduce((s,l)=>s+l.amt,0)") == 10e6 and ev(SX) == [],
            ev(SX),
        )
        ck(
            '  báo cáo vẫn cân, tồn kho gồm cả chi phí chưa kết chuyển',
            not [x for x in ev(SOAT, '2026-01-31') if x[:4] in ('R04 ', 'R05b')],
            ev(SOAT, '2026-01-31'),
        )
    s0 = ev(NAM)
    r = sua('ngay')
    ck('Sửa: đổi ngày về 31/01/2026', r[2] == '' and '31/01/2026' in r[1][0][0], r)
    ck(
        '  cuối tháng 1: 622 hết số dư, 10 triệu nằm ở 154 dở dang',
        ev(DU, ['622', '2026-01-31']) == 0 and ev(DU, ['154', '2026-01-31']) == 10e6,
    )
    ck(
        '  hết cảnh báo, giá vốn vẫn ở tháng 2, lãi cả năm không đổi',
        not ev(LOI) and ev(NAM) == s0 and ev("()=>KT.compute().mov('632','2026-02-01','2026-02-28',{noClose:true}).n") == 10e6,
        (ev(LOI), ev(NAM), s0),
    )
    ev(NAP, [A, 1])
    r = sua('quy')
    ck(
        'Cách khác: cùng quý thì tính giá thành theo quý, giữ nguyên dòng đã ghi',
        r[2] == '' and 'theo quý' in str(r[1]) and not ev(LOI) and ev("()=>KT.S.journal.find(l=>l.ct==='L2').ng") == '2026-02-05',
        (r, ev(LOI)),
    )
    ck('  không sinh thêm dòng nào ở 154/622', ev("()=>KT.compute().lines.filter(l=>/^62/.test(l.co)).length") == 1)

    # 2. tháng nào cũng chuyển trễ
    T = []
    [
        T.extend(
            [
                [f'L{m}', f'2026-0{m}-28', 'Lương ê-kíp', '622', '334', m * 1e6],
                [f'K{m}', f'2026-0{m + 1}-05', 'Chuyển nhân công', '154', '622', m * 1e6],
            ]
        )
        for m in range(1, 5)
    ]
    T += [['D1', '2026-05-20', 'Doanh thu', '131', '5113', 9e7]]
    ev(NAP, [T, 1, 'XL'])
    r = ev("()=>[...KT.auto.ketTre()].map(([k,v])=>KT.S.journal.find(l=>l.id===k).ct+'→'+v.map(p=>p.m+':'+p.st).join())")
    ck(
        'Bốn tháng liền chuyển trễ ngày 5: nhận đúng từng tháng dù diễn giải không ghi tháng',
        r == [f'K{m}→2026-0{m}:{m * 1000000}' for m in range(1, 5)],
        r,
    )
    r = ev(LOI)
    ck(
        '  bốn cảnh báo, không báo oan loại khác, không sinh trùng',
        len(r) == 4 and all(x.startswith('K06') for x in r) and ev(SX) == [],
        (r, ev(SX)),
    )
    ev("()=>{let i;while(i=KT.audit().find(x=>x.code==='K06')){KT.fix.propose(i).apply({act:'ngay'});KT.touch(true)}}")
    ck(
        '  sửa hết: cuối tháng nào 622 cũng bằng 0',
        all(ev(DU, ['622', f'2026-0{m}-{d}']) == 0 for m, d in ((1, 31), (2, 28), (3, 31), (4, 30))) and not ev(LOI),
        ev(LOI),
    )
    G2 = [
        ['L1', '2026-01-31', 'Lương', '622', '334', 10e6],
        ['L2', '2026-02-28', 'Lương', '622', '334', 12e6],
        ['K', '2026-03-05', 'Chuyển nhân công hai tháng', '154', '622', 22e6],
    ]
    ev(NAP, [G2, 0])
    r = sua('ngay')
    ck(
        'Một dòng gộp hai tháng: tách thành hai dòng đúng số từng tháng',
        r[2] == ''
        and ev("()=>KT.S.journal.filter(l=>l.co==='622').map(l=>l.ct+l.ng+':'+l.st)") == ['K2026-01-31:10000000', 'K2026-02-28:12000000']
        and not ev(LOI),
        ev("()=>KT.S.journal.map(l=>l.ct+l.ng+l.no+l.st)"),
    )

    # 3. không báo oan
    for ten, ds in {
        'chuyển đúng ngày cuối tháng': [['L', '2026-01-31', 'Lương', '622', '334', 5e6], ['K', '2026-01-31', 'Chuyển', '154', '622', 5e6]],
        'chuyển trước dòng lương vài hôm': [
            ['L0', '2026-01-31', 'Lương', '622', '334', 5e6],
            ['K0', '2026-01-31', 'Chuyển', '154', '622', 5e6],
            ['K', '2026-02-27', 'Chuyển', '154', '622', 6e6],
            ['L', '2026-02-28', 'Lương', '622', '334', 6e6],
        ],
        'hoàn nhập vật tư thừa': [
            ['V', '2026-01-10', 'Xuất vật tư', '621', '152', 5e6],
            ['H', '2026-02-03', 'Nhập lại vật tư thừa', '152', '621', 1e6],
        ],
    }.items():
        ev(NAP, [ds, 0])
        ck(f'Không báo K06 khi {ten}', not [x for x in ev(LOI) if x.startswith('K06')], ev(LOI))
    ev(
        NAP,
        [
            [
                ['L1', '2026-01-31', 'Lương', '622', '334', 5e6],
                ['L2', '2026-02-02', 'Công ê-kíp đợt 1', '622', '334', 3e6],
                ['K2', '2026-02-03', 'Chuyển tháng 02/2026', '154', '622', 3e6],
                ['D', '2026-02-20', 'Doanh thu', '131', '5113', 2e7],
            ],
            1,
        ],
    )
    ck('  diễn giải ghi đúng tháng: chuyển của tháng 2, tháng 1 phần mềm tự ghi', ev(SX) == ['2026-01'] and not ev(LOI), (ev(SX), ev(LOI)))
    ev(NAP, [[['L1', '2025-12-31', 'Lương tháng 12', '622', '334', 5e6], ['K', '2026-01-06', 'Chuyển 622 tháng 12', '154', '622', 5e6]], 0])
    r = ev("()=>{const i=KT.audit().find(x=>x.code==='K06');return i?[i.fix,KT.fix.propose(i).fields[0].opts.length]:0}")
    ck('Trễ qua năm: chỉ còn cách sửa ngày', r and 'khác năm' in r[0] and r[1] == 1, r)
    ev("()=>{KT.S.lockedUntil='2025-12-31';KT.touch(true)}")
    r = ev("()=>{const p=KT.fix.propose(KT.audit().find(x=>x.code==='K06'));return [p.desc,!!p.apply]}")
    ck('  tháng cũ đã khóa: không tự sửa, chỉ rõ phải mở khóa', 'khóa sổ' in r[0] and not r[1], r)
    ev(NAP, [[['L1', '2026-03-31', 'Lương tháng 3', '622', '334', 5e6], ['K', '2026-04-06', 'Chuyển 622 tháng 3', '154', '622', 5e6]], 0])
    ev("()=>{KT.S.lockedUntil='2026-03-31';KT.touch(true)}")
    r = ev("()=>{const p=KT.fix.propose(KT.audit().find(x=>x.code==='K06'));return p.fields[0].opts.map(o=>o[0])}")
    ck('  khác quý, cùng năm, đã khóa: chỉ còn cách tính cả năm', r == ['nam'], r)
    ev(NAP, [A, 0, 'DV', {'cheDo': {'2026': '133'}}])
    ck('Thông tư 133 (ghi thẳng 154): không nhắc việc này', not [x for x in ev(LOI) if x.startswith('K06')], ev(LOI))

    # 4. tính giá thành theo quý, năm trên dữ liệu mẫu
    ev(MAU)
    n0, l0, x0 = ev(NAM), ev(LOI), ev(SX)
    ck('Dữ liệu mẫu: không có cảnh báo oan', not l0, l0)
    don0 = ev("()=>KT.cp.so('2026-01-01','2026-12-31').rows.map(r=>[r.dh,Math.round(r.gv+r.nk),Math.round(r.cuoi)].join()).join(';')")
    ev("()=>KT.ui.go('tudong')")
    cho()
    g.select_option('#page [data-c=kysx]', 'quy')
    cho(900)
    r = ev(SX)
    nk = ev("()=>[...new Set(KT.S.journal.filter(l=>/^155/.test(l.no)&&/^154/.test(l.co)).map(l=>l.ng.slice(0,7)))].sort()")
    ck(
        'Chọn từng quý: chỉ ghi cuối quý và tháng có nhập kho thành phẩm',
        len(r) < len(x0) and all(k[-7:] in nk or k[-2:] in ('03', '06', '09', '12') for k in r),
        (r, nk),
    )
    ck('  không phát sinh cảnh báo', not ev(LOI), ev(LOI))
    ck(
        '  mọi thời điểm: các báo cáo khớp nhau',
        all(not ev(SOAT, d) for d in ('2026-01-31', '2026-02-28', '2026-03-31', '2026-05-31', '2026-08-31', '2026-10-31')),
        [ev(SOAT, d) for d in ('2026-01-31', '2026-02-28', '2026-03-31', '2026-05-31', '2026-08-31', '2026-10-31')],
    )
    ck(
        '  cuối quý 621, 622, 627 hết số dư',
        all(ev(DU, [a, d]) == 0 for a in ('621', '622', '627') for d in ('2026-03-31', '2026-06-30', '2026-09-30')),
    )
    r = ev(
        "()=>['2026-03-31','2026-05-31','2026-09-30'].flatMap(d=>[['2026-01-01',d],[d.slice(0,8)+'01',d]]).flatMap(([a,b])=>KT.cp.khop(a,b).filter(x=>Math.abs(x.lech)>1).map(x=>b+x.ten+x.lech))"
    )
    ck('  sổ theo đơn khớp Sổ cái', not r, r)
    r = ev(
        "()=>{const t=KT.cp.so('2026-03-01','2026-03-31').rows.concat(KT.cp.so('2026-03-01','2026-03-31').chua||[]);return t.map(r=>Math.round(r.dau+r.cp+r.cc-r.nk-r.gv-r.giam-r.cho-r.cuoi)).filter(x=>Math.abs(x)>1)}"
    )
    ck('  xem riêng tháng cuối quý: đầu kỳ + chi phí − ra = cuối kỳ', not r, r)
    ck('  màn hình nhắc lãi giữa kỳ chưa có giá vốn và cho đổi 911 theo', 'chưa trừ giá vốn' in g.inner_text('#page'))
    g.click('#page [data-a=kc41]')
    cho(900)
    ck(
        '  bấm một lần: 911 cũng theo quý, hết nhắc',
        ev("()=>KT.S.company.kyKC") == 'quy' and 'chưa trừ giá vốn' not in g.inner_text('#page') and not ev(LOI),
        ev(LOI),
    )
    q = ev(NAM)
    tong = lambda s: [int(x) for x in s.split('|')[0].split(',')]
    ck('  doanh thu và chi phí quản lý cả năm không đổi', tong(q)[0] == tong(n0)[0] and tong(q)[3] == tong(n0)[3], (q, n0))
    ev("()=>KT.ui.go('tudong')")
    cho()
    g.select_option('#page [data-c=kykc]', 'thang')
    cho(900)
    g.select_option('#page [data-c=kysx]', 'thang')
    cho(900)
    ck(
        'Về lại từng tháng: số liệu như ban đầu',
        ev(NAM) == n0
        and ev(SX) == x0
        and ev("()=>KT.cp.so('2026-01-01','2026-12-31').rows.map(r=>[r.dh,Math.round(r.gv+r.nk),Math.round(r.cuoi)].join()).join(';')")
        == don0,
        (ev(NAM), n0, ev(SX)),
    )
    g.click('.top [data-a=undo]')
    cho(900)
    ck('  hoàn tác một lần là về từng quý', ev("()=>KT.S.company.kySX") == 'quy')
    ev(MAU)
    ev("()=>{KT.S.lockedUntil='2026-04-30';KT.touch(true);KT.auto.doiKySX('quy');KT.autoResync()}")
    r = ev(SX)
    ck(
        'Đã khóa hết tháng 4: các tháng đã khóa giữ nguyên, phần sau theo quý',
        set(x for x in x0 if x <= '2026-04') <= set(r) and not ev(LOI) and not ev(SOAT, '2026-06-30'),
        (r, ev(LOI), ev(SOAT, '2026-06-30')),
    )
    ev(
        NAP,
        [
            [[f'L{m}', f'2026-{m:02d}-28', 'Lương ê-kíp', '622', '334', 1e6 * m] for m in range(1, 13)]
            + [['D', '2026-12-20', 'Doanh thu', '131', '5113', 2e8]],
            1,
            'DV',
            {'kySX': 'nam', 'kyKC': 'nam'},
        ],
    )
    ck(
        'Cả năm: một bút toán ngày 31/12, giá vốn 78 triệu',
        ev(SX) == ['2026-01_2026-12']
        and ev("()=>KT.S.journal.filter(l=>/^auto-sx/.test(l.tag||'')).map(l=>l.ng+l.no+l.co+l.st)")
        == ['2026-12-3115462278000000', '2026-12-3163215478000000']
        and not ev(LOI),
        (ev(SX), ev(LOI)),
    )
    ev(
        NAP,
        [
            [['L1', '2026-01-28', 'Lương ê-kíp', '622', '334', 1e6], ['D', '2026-01-20', 'Doanh thu', '131', '5113', 2e8]],
            1,
            'DV',
            {'kySX': 'quy', 'kyKC': 'quy'},
        ],
    )
    ck('Quý 1 đã qua theo lịch: ghi trước vào ngày 31/03 dù số liệu mới tới tháng 1', ev(SX) == ['2026-01_2026-03'], ev(SX))
    ev(
        "()=>{KT.S.journal.push({id:'n1',ct:'L2',ng:'2026-02-28',dg:'Lương ê-kíp',no:'622',co:'334',st:2e6});KT.touch(true);KT.autoResync()}"
    )
    ck('  thêm lương tháng 2: bút toán quý tự tính lại', ev("()=>KT.S.journal.find(l=>/^auto-sx/.test(l.tag||'')&&l.no==='154').st") == 3e6)
    r = ev("()=>[KT.thuChot('2026-02').but.filter(x=>x.kind==='sx').length,KT.auto.giaThanh('2026-02','2026-02').lines.length]")
    ck('  chốt tháng 2 không đòi ghi giá thành', r[0] == 0, r)

    # 5. chỗ chọn, giải thích, điện thoại
    ev(MAU)
    ev("()=>KT.ui.go('ht',{ht:{t:'hachtoan'}})")
    cho()
    ck(
        'Công ty và hệ thống có ba cách tính giá thành',
        g.locator('#page input[data-k=kySX]').count() == 3 and 'phải hết số dư' in g.inner_text('#page'),
    )
    g.click('#page input[data-k=kySX][value=quy]')
    cho(900)
    ck('  chọn là áp dụng ngay', ev("()=>KT.S.company.kySX") == 'quy' and any('_' in x for x in ev(SX)), ev(SX))
    ev(
        "()=>{KT.ui.per={k:'year',y:2026,m:5,q:2};KT.ui.go('don');const t=[...document.querySelectorAll('#page button')].find(b=>/632/.test(b.innerText));t&&t.click()}"
    )
    cho()
    t = g.inner_text('#page')
    ck('Chi phí theo đơn có bảng khoản nào được để qua tháng sau', 'Khoản nào được để qua tháng sau' in t, t[:300])
    C = [
        ['A1', '2026-01-15', 'Dựng phim A', '622', '334', 30e6, 'A'],
        ['B1', '2026-02-15', 'Dựng phim B', '622', '334', 10e6, 'B'],
        ['C1', '2026-01-31', 'Thuê phòng máy', '627', '331', 8e6],
        ['C3', '2026-03-31', 'Thuê phòng máy', '627', '331', 4e6],
        ['D', '2026-03-20', 'Doanh thu', '131', '5113', 9e7, 'A'],
    ]
    DON = "()=>{KT.S.orders=[{code:'A',name:'Phim A',loai:'DV'},{code:'B',name:'Phim B',loai:'DV'}];KT.touch(true);KT.auto.doiKySX(KT.S.company.kySX);KT.autoRunAll();KT.autoResync();return KT.S.journal.filter(l=>/^auto-sx/.test(l.tag||'')&&l.co==='627').map(l=>[l.ng,l.dh,l.st].join()).sort()}"
    ev(NAP, [C, 1, 'DV', {'kySX': 'quy', 'kyKC': 'quy'}])
    r = ev(DON)
    ck(
        'Chi phí chung cả quý chia theo chi phí trực tiếp cả quý: 12 triệu thành 9 và 3',
        r == ['2026-03-31,A,9000000', '2026-03-31,B,3000000'],
        r,
    )
    ck(
        '  phim A có doanh thu nên vào giá vốn 39 triệu, phim B còn dở dang 13 triệu',
        ev(DU, ['154', '2026-03-31']) == 13e6
        and ev("()=>KT.compute().mov('632','2026-01-01','2026-03-31',{noClose:true}).n") == 39e6
        and not ev(LOI),
        ev(LOI),
    )
    ev(
        "()=>{KT.ui.per={k:'year',y:2026,m:5,q:2};KT.ui.go('don');[...document.querySelectorAll('#page button')].find(b=>/Chia chi phí chung/.test(b.innerText)).click()}"
    )
    cho()
    t = g.inner_text('#page')
    ck(
        '  màn chia chi phí chung ghi theo quý, đúng 75% và 25%',
        'Quý 1/2026: 12.000.000' in t and '75,0%' in t and '25,0%' in t,
        t[600:1200],
    )
    r = ev("()=>KT.cp.so('2026-03-01','2026-03-31').rows.map(r=>[r.dh,r.cp,r.cc,r.gv,r.cuoi].join())")
    ck(
        '  xem tháng 3: chi phí trực tiếp cả quý, phần chia tách riêng',
        r == ['A,30000000,9000000,39000000,0', 'B,10000000,3000000,0,13000000'],
        r,
    )
    r = ev(
        "()=>[KT.cp.so('2026-01-01','2026-02-28').rows.map(r=>[r.dh,r.cp,r.cho].join()),KT.cp.so('2026-01-01','2026-02-28').rows.flatMap(r=>KT.cp.viec(r,'2026-02-28').map(x=>x[1]))]"
    )
    ck('  xem giữa quý: chi phí hiện là chưa kết chuyển', r[0] == ['A,30000000,30000000', 'B,10000000,10000000'], r)
    r = ev(
        "()=>{KT.S.company.kySX='thang';KT.auto.doiKySX('thang');return KT.S.journal.filter(l=>/^auto-sx/.test(l.tag||'')&&l.co==='627').map(l=>[l.ng,l.dh,l.st].join()).sort()}"
    )
    ck(
        '  đổi sang từng tháng: tháng 1 chia hết cho A, tháng 3 không đơn nào có chi phí trực tiếp thì để riêng',
        r == ['2026-01-31,A,8000000', '2026-03-31,,4000000'],
        r,
    )
    g.set_viewport_size({'width': 390, 'height': 800})
    ev("()=>KT.ui.go('tudong')")
    cho()
    ck('Điện thoại: không tràn ngang', ev("()=>document.documentElement.scrollWidth<=innerWidth"))
    ck('Không có lỗi JavaScript', not loi, loi[:4])
    b.close()
print(f'\n{sum(kq)}/{len(kq)} đạt')
sys.exit(0 if all(kq) else 1)
