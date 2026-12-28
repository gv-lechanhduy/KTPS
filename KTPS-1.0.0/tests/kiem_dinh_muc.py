"""Thử định mức nguyên liệu, giá thành nhiều thành phẩm, xuất theo món bán, so với thực xuất. Số kỳ vọng tính tay. Chạy: python3 kiem_dinh_muc.py"""

import os
import sys
from playwright.sync_api import sync_playwright

F = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'KeToanPS.html')
kq = []


def ck(t, ok, ct=''):
    kq.append(bool(ok))
    print(('ĐẠT  ' if ok else 'HỎNG ') + t + ('' if ok else f'\n     phần mềm: {str(ct)[:1200]}'))


MOI = """([ds,cty,hang])=>{const S=KT.newState();S.accounts=KT.defaultAccounts();Object.assign(S.company,{name:'CÔNG TY A',mst:'0312345678',loaiHinh:'SX',giamDoc:'Trần An',vonDieuLe:1e9},cty||{});S.items=hang||[];
S.opening=[{tk:'1121',no:1e9,co:0},{tk:'4111',no:0,co:1e9}];S.journal=ds.map((a,i)=>({id:'a'+i,ct:a[0],ng:a[1],dg:a[2],no:a[3],co:a[4],st:a[5],vt:a[6]||'',sl:a[7]||'',gia:a[8]||'',dh:a[9]||''}));KT.setState(S);KT.touch(true);KT.ui.sub={};KT.ui.per={k:'month',y:2026,m:3,q:1};KT.ui.go('dinhmuc')}"""
HANG = [{'code': 'VAI', 'name': 'Vải', 'unit': 'm', 'tk': '152'}, {'code': 'CHI', 'name': 'Chỉ', 'unit': 'cuộn', 'tk': '152'}, {'code': 'AO', 'name': 'Áo', 'unit': 'cái', 'tk': '155', 'giaBan': 300000}, {'code': 'QUAN', 'name': 'Quần', 'unit': 'cái', 'tk': '155', 'giaBan': 400000}]
SX = [
    ['PN1', '2026-03-02', 'Mua vải', '152', '1121', 50e6, 'VAI', 1000, 50000],
    ['PN1', '2026-03-02', 'Mua chỉ', '152', '1121', 2e6, 'CHI', 200, 10000],
    ['PX1', '2026-03-05', 'Xuất vải', '621', '152', 0, 'VAI', 700],
    ['PX1', '2026-03-05', 'Xuất chỉ', '621', '152', 0, 'CHI', 100],
    ['BL1', '2026-03-31', 'Lương công nhân', '622', '334', 30e6],
    ['PC1', '2026-03-31', 'Điện xưởng', '627', '1121', 4e6],
    ['NK1', '2026-03-10', 'Nhập áo', '155', '154', 0, 'AO', 100],
    ['NK2', '2026-03-20', 'Nhập quần', '155', '154', 0, 'QUAN', 200],
    ['NK3', '2026-03-25', 'Nhập áo', '155', '154', 0, 'AO', 50],
    ['XB1', '2026-03-28', 'Xuất bán áo', '632', '155', 0, 'AO', 120],
]
DMUC = 'Mã thành phẩm\tTên thành phẩm\tMã NVL\tTên nguyên liệu\tĐVT\tĐịnh mức\tHao hụt %\nAO\tÁo\tVAI\tVải\tm\t1,5\t0\n\t\tCHI\tChỉ\tcuộn\t0,2\t\nQUAN\tQuần\tVAI\tVải\tm\t2\t10\n\t\tCHI\t\t\t0.25\t'
TIEN = "k=>KT.dm.giaThanh('2026-03').rows.filter(x=>x.vt===k).map(x=>[x.sl,x.tien])[0]"
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--no-sandbox'])
    g = b.new_page(viewport={'width': 1366, 'height': 850})
    loi = []
    g.on('pageerror', lambda e: loi.append(str(e)))
    g.on('console', lambda m: loi.append(m.text) if m.type == 'error' and 'ERR_' not in m.text else None)
    g.goto(f'file://{F}')
    g.wait_for_timeout(700)
    ev = g.evaluate
    cho = lambda n=300: g.wait_for_timeout(n)

    def dan(nut, t):
        g.click(f'#page [data-a={nut}]')
        g.fill('#dan92', t)
        g.click('[data-a=dan92ok]')
        cho(400)

    # 1. giá thành: 700m vải + 100 cuộn chỉ + lương + điện = 36 + 30 + 4 = 70 triệu
    ev(MOI, [SX, {}, HANG])
    dan('nap92', DMUC)
    ck('Đọc bảng định mức: dòng dưới lấy tên món dòng trên, số kiểu 1,5 và 0.25, cộng hao hụt', ev('()=>KT.S.dinhMuc') == {'AO': [{'vt': 'VAI', 'sl': 1.5}, {'vt': 'CHI', 'sl': 0.2}], 'QUAN': [{'vt': 'VAI', 'sl': 2.2}, {'vt': 'CHI', 'sl': 0.25}]}, ev('()=>KT.S.dinhMuc'))
    ev('()=>{KT.autoRunAll();KT.autoResync()}')
    # áo 150 × 77.000 = 11,55tr; quần 200 × 112.500 = 22,5tr; tỷ lệ trên 34,05tr
    ao, quan_ = ev(TIEN, 'AO'), ev(TIEN, 'QUAN')
    ck('Chia 70 triệu cho ba lần nhập kho theo nguyên liệu định mức', abs(ao[1] - 70e6 * 11.55 / 34.05) <= 2 and abs(quan_[1] - 70e6 * 22.5 / 34.05) <= 2 and ao[1] + quan_[1] == 70e6, (ao, quan_))
    ck('  154 hết số dư, giá vốn áo bán ra đúng giá bình quân', ev("()=>KT.compute().bal('154','2026-03-31')") == 0 and abs(ev("()=>KT.compute().mov('632','2026-03-01','2026-03-31',{noClose:true}).n") - ao[1] / 150 * 120) <= 2)
    ck('  các sổ, báo cáo khớp nhau', ev("()=>KT.recon('2026-03-31','2026-01-01').bad.map(x=>x.code)") == [])
    g.click('[data-a=tab92][data-k=gt]')
    cho()
    g.fill('[data-c=dd92]', '10.000.000')
    g.press('[data-c=dd92]', 'Tab')
    cho(900)
    ck('Khai dở dang 10 triệu: giá thành còn 60 triệu, 10 triệu ở lại 154', ev(TIEN, 'AO')[1] + ev(TIEN, 'QUAN')[1] == 60e6 and ev("()=>KT.compute().bal('154','2026-03-31')") == 10e6, (ev(TIEN, 'AO'), ev(TIEN, 'QUAN')))
    ev("()=>{KT.S.dinhMuc={};KT.dm.datDoDang('2026-03','',0);KT.touch(true)}")
    x = ev(TIEN, 'AO')[1]
    ck('Chưa có định mức: chia theo giá bán (150 × 300 với 200 × 400)', abs(x - 70e6 * 45 / 125) <= 2, x)
    ev("()=>{KT.S.items.forEach(x=>x.giaBan=0);KT.touch(true)}")
    ck('  không có cả giá bán: chia theo số lượng', abs(ev(TIEN, 'AO')[1] - 70e6 * 150 / 350) <= 2, ev(TIEN, 'AO'))
    ev(MOI, [SX, {'phuongPhapGia': 'fifo'}, HANG])
    dan('nap92', DMUC)
    ev('()=>{KT.autoRunAll();KT.autoResync()}')
    ck('Tính giá nhập trước xuất trước: tổng giá thành vẫn đủ 70 triệu', ev(TIEN, 'AO')[1] + ev(TIEN, 'QUAN')[1] == 70e6 and ev("()=>KT.compute().bal('154','2026-03-31')") == 0, (ev(TIEN, 'AO'), ev(TIEN, 'QUAN')))

    # 2. so với thực xuất: định mức vải 150 × 1,5 + 200 × 2,2 = 665; chỉ 150 × 0,2 + 200 × 0,25 = 80
    r = {x['vt']: [x['dm'], x['tt'], x['tien']] for x in ev("()=>KT.dm.soSanh('2026-03-01','2026-03-31').rows")}
    ck('So với thực xuất: vượt 35 m vải (1.750.000), 20 cuộn chỉ (200.000)', [[round(v, 6) for v in r[k]] for k in ('VAI', 'CHI')] == [[665, 700, 1750000], [80, 100, 200000]], r)

    # 3. đơn hàng một lần nhập vẫn lấy trọn chi phí của đơn như trước
    don = [a[:9] + ([''] * (9 - len(a[:9]))) + ['DH1'] for a in SX[:7]]
    ev(MOI, [don, {}, HANG])
    ev("()=>{KT.S.orders=[{code:'DH1',name:'Đơn 1',loai:'SX'}];KT.touch(true);KT.autoRunAll();KT.autoResync()}")
    ck('Theo đơn, nhập kho một lần: lấy trọn chi phí của đơn', ev(TIEN, 'AO') == [100, 70e6], ev(TIEN, 'AO'))

    # 4. quán ăn: xuất nguyên liệu theo món đã bán, có nước dùng tự nấu
    ev(MOI, [[], {'loaiHinh': 'DV'}, []])
    ev("()=>{KT.bl.themCH('Quán 1');KT.bl.themCH('Quán 2');KT.touch(true)}")
    dan('nap92', 'Tên món\tTên nguyên liệu\tĐVT\tSố lượng\nPhở bò\tBánh phở\tkg\t0,2\n\tThịt bò\tkg\t0,1\n\tNước dùng\tlít\t0,5\nNước dùng\tXương bò\tkg\t0,4\nCơm sườn\tGạo\tkg\t0,15')
    ck('Món và nguyên liệu mới tự thêm vào danh mục', ev('()=>KT.S.items.map(x=>x.name+x.tk).sort().join()') == ','.join(sorted(['Phở bò155', 'Bánh phở152', 'Thịt bò152', 'Nước dùng152', 'Xương bò152', 'Cơm sườn155', 'Gạo152'])), ev('()=>KT.S.items.map(x=>x.name+x.tk)'))
    ev("""()=>{let i=0;const c=n=>KT.S.items.find(x=>x.name===n).code;[['Bánh phở',100,20000],['Thịt bò',60,250000],['Xương bò',90,60000],['Gạo',80,18000]].forEach(([n,sl,gia])=>KT.S.journal.push({id:'m'+(++i),ct:'PN1',ng:'2026-03-01',dg:'Mua thực phẩm',no:'152',co:'1121',st:sl*gia,vt:c(n),sl,gia}));KT.touch(true);KT.ui.render()}""")
    g.click('[data-a=tab92][data-k=xuat]')
    BAN = 'Ngày\tCửa hàng\tTên món\tSố lượng\n05/03/2026\tQuán 1\tPhở bò\t100\n09/03/2026\tQuán 1\tCơm sườn\t40\n09/03/2026\tQuán 2\tPhở bò\t50\n09/03/2026\tQuán 2\tTrà đá\t9'
    dan('ban92', BAN)
    t = g.inner_text('#page')
    ck('Bảng món đã bán: nói rõ món chưa có trong danh mục', 'Trà đá (9)' in t and 'Lập 2 phiếu xuất kho' in t, t[:900])
    g.click('[data-a=xuat92]')
    cho(900)
    X = "()=>KT.S.journal.filter(l=>l.dm).map(l=>[l.dh,KT.S.items.find(x=>x.code===l.vt).name,l.sl,l.no,l.co].join('|')).sort()"
    ck('Phiếu xuất: nước dùng tính xuống xương bò', ev(X) == sorted(['CH01|Bánh phở|20|621|152', 'CH01|Thịt bò|10|621|152', 'CH01|Xương bò|20|621|152', 'CH01|Gạo|6|621|152', 'CH02|Bánh phở|10|621|152', 'CH02|Thịt bò|5|621|152', 'CH02|Xương bò|10|621|152']), ev(X))
    r = ev("()=>KT.bl.cuaHang('2026-03-01','2026-03-31').slice(0,2).map(x=>x.cho)")
    ck('  chi phí vào đúng từng quán', r == [20 * 20000 + 10 * 250000 + 20 * 60000 + 6 * 18000, 10 * 20000 + 5 * 250000 + 10 * 60000], r)
    dan('ban92', BAN.replace('\t100', '\t120'))
    g.select_option('[data-c=kieu92]', 'ngay')
    cho()
    g.click('[data-a=xuat92]')
    cho(900)
    r = ev("()=>[...new Set(KT.S.journal.filter(l=>l.dm).map(l=>l.dm))].sort()")
    ck('Làm lại theo ngày: thay phiếu tháng, không xuất hai lần', r == ['2026-03-05|CH01', '2026-03-09|CH01', '2026-03-09|CH02'] and 'CH01|Bánh phở|24|621|152' in ev(X), (r, ev(X)))
    g.click('.top [data-a=undo]')
    cho(600)
    ck('  hoàn tác về phiếu cũ', 'CH01|Bánh phở|20|621|152' in ev(X))
    ev("()=>{KT.S.lockedUntil='2026-03-31';KT.touch(true)}")
    n = ev('()=>KT.S.journal.length')
    ck('Kỳ đã khóa sổ: không lập phiếu', ev("()=>{const k=KT.S.items.find(x=>x.name==='Phở bò').code;return KT.dm.xuat([{ng:'2026-03-10',ch:'CH01',vt:k,sl:5}],'thang').khoa}") == 1 and ev('()=>KT.S.journal.length') == n)

    # 5. sửa tay, Thông tư 133, điện thoại
    ev(MOI, [SX, {}, HANG])
    g.click('#page [data-a=sua92]')
    g.fill('#tp92', 'AO')
    g.locator('.nl92').nth(0).fill('VAI')
    g.locator('.sl92').nth(0).fill('1,6')
    g.click('[data-a=luu92]')
    cho()
    ck('Thêm định mức bằng tay', ev('()=>KT.S.dinhMuc.AO') == [{'vt': 'VAI', 'sl': 1.6}], ev('()=>KT.S.dinhMuc'))
    ev("()=>{KT.S.company.cheDo={2026:'133'};KT.touch(true);KT.dm.xuat([{ng:'2026-03-10',ch:'',vt:'AO',sl:10}],'thang')}")
    ck('Thông tư 133: xuất thẳng vào 154', ev("()=>KT.S.journal.filter(l=>l.dm).map(l=>[l.no,l.sl])") == [['154', 16]], ev("()=>KT.S.journal.filter(l=>l.dm)"))
    g.set_viewport_size({'width': 390, 'height': 800})
    tran = []
    for t in ('dm', 'xuat', 'gt', 'ss'):
        ev("t=>KT.ui.go('dinhmuc',{dinhmuc:{tab:t,kieu:'thang'}})", t)
        cho(150)
        tran.append(ev('()=>document.documentElement.scrollWidth<=innerWidth'))
    ck('Điện thoại: không tràn ngang', all(tran), tran)
    ck('Không có lỗi JavaScript', not loi, loi[:4])
    b.close()
print(f'\n{sum(kq)}/{len(kq)} đạt')
sys.exit(0 if all(kq) else 1)
