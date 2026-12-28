"""Thử nhiều địa điểm: đủ bảy loại, cùng tỉnh và khác tỉnh, khai chung, khai riêng, chia GTGT, TNDN, TNCN. Số kỳ vọng tính tay. Chạy: python3 kiem_dia_diem.py"""

import os
import sys
from playwright.sync_api import sync_playwright

F = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'KeToanPS.html')
kq = []


def ck(t, ok, ct=''):
    kq.append(bool(ok))
    print(('ĐẠT  ' if ok else 'HỎNG ') + t + ('' if ok else f'\n     phần mềm: {str(ct)[:1200]}'))


MOI = """([ds,noi,cty])=>{const S=KT.newState();S.accounts=KT.defaultAccounts();Object.assign(S.company,{name:'CÔNG TY A',mst:'0312345678',loaiHinh:'TH',giamDoc:'Trần An',kyGTGT:'quy',tinh:'Cần Thơ',vonDieuLe:1e9},cty||{});
S.items=[{code:'AO',name:'Áo',unit:'cái',tk:'155'},{code:'GAO',name:'Gạo',unit:'kg',tk:'155'}];S.partners=[{code:'KH1',name:'Khách một',type:'KH',mst:'0301111111'},{code:'N1',name:'Người bán',type:'NCC',mst:'0302222222'}];
S.orders=noi.map(a=>Object.assign({code:a[0],name:a[1],loai:'CH',ld:a[2],tinh:a[3]},a[4]||{}));S.opening=[{tk:'1121',no:5e9,co:0},{tk:'4111',no:0,co:5e9}];
S.journal=ds.map((a,i)=>Object.assign({id:'a'+i,ct:'C'+i,ng:a[0],dg:a[1],no:a[2],co:a[3],st:a[4],dh:a[5]||'',dt:/^133/.test(a[2])?'N1':'KH1',hd:/^(133|511|3331)/.test(a[2]+'')||/^(511|3331)/.test(a[3])?String(100+i):'',nhd:a[0],kh:'C26TAA'},a[6]||{}));KT.setState(S);KT.touch(true);KT.ui.sub={};KT.ui.per={k:'quarter',y:+ds[0]?.[0].slice(0,4)||2026,m:9,q:3};KT.ui.go('diadiem')}"""
NOI = [
    ['CH01', 'Cửa hàng 1', 'CH', 'Cần Thơ'],
    ['CH02', 'Cửa hàng 2', 'CH', 'Vĩnh Long'],
    ['CN01', 'Chi nhánh Hà Nội', 'CNPT', 'Hà Nội', {'gtgt': 'rieng', 'tncn': 'rieng', 'cqt': 'Thuế Hà Nội', 'mst': '0312345678-001'}],
    ['CN02', 'Chi nhánh Đà Nẵng', 'CNDL', 'Đà Nẵng'],
    ['VP01', 'Văn phòng TP.HCM', 'VPDD', 'TP. Hồ Chí Minh'],
    ['XU01', 'Xưởng Đồng Nai', 'SX', 'Đồng Nai'],
    ['XU02', 'Xưởng Cần Thơ', 'SX', 'Cần Thơ'],
    ['KH01', 'Kho Long An', 'KHO', 'Tây Ninh'],
    ['CT01', 'Công trình Huế', 'CT', 'Huế', {'gtHD': 2e9}],
]
T8 = {'thue': '10'}
KIEU = "d=>Object.fromEntries(KT.dd.ds().map(o=>[o.code,KT.dd.kieuGT(o,d)]))"
CHIA = "k=>{const r=KT.dd.chiaGT(KT.dd.kyGT(k,''));return {x:r.rows.map(q=>[q.o.code,q.dt10,q.dt5,q.thue]),ct:r.ct.map(q=>[q.o.code,q.thue]),nop:r.nop,con:r.con}}"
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

    # 1. nghĩa vụ suy ra
    ev(MOI, [[], NOI, {}])
    ck('Năm 2026: mỗi loại nơi một cách khai GTGT', ev(KIEU, '2026-09-30') == {'CH01': 'chung', 'CH02': 'chung', 'CN01': 'rieng', 'CN02': 'doclap', 'VP01': 'khong', 'XU01': 'xuong', 'XU02': 'chung', 'KH01': 'chung', 'CT01': 'congtrinh'}, ev(KIEU, '2026-09-30'))
    r = ev(KIEU, '2027-03-31')
    ck('Từ 2027: xưởng, công trình khác tỉnh hết phải chia GTGT', r['XU01'] == r['CT01'] == 'chung' and r['CN01'] == 'rieng', r)
    ck('TNDN: chỉ xưởng khác tỉnh phải chia, 2027 vẫn chia', ev("()=>['2026-12-31','2027-12-31'].map(d=>KT.dd.ds().filter(o=>KT.dd.chiaTNDN(o,d)).map(o=>o.code).join())") == ['XU01', 'XU01'])
    ck('Doanh nghiệp siêu nhỏ: xưởng khác tỉnh không phải chia', ev("()=>{KT.S.company.sieuNho='1';KT.touch(true);const o=KT.dd.ds().find(x=>x.code==='XU01');const r=[KT.dd.kieuGT(o,'2026-09-30'),KT.dd.chiaTNDN(o,'2026-12-31')];KT.S.company.sieuNho='';KT.touch(true);return r}") == ['chung', False])
    ck('Màn hình ghi rõ việc của từng nơi', all(x in g.inner_text('#page') for x in ('Khai riêng tại Thuế Hà Nội', 'chia thuế cho Đồng Nai', 'Tự khai, tự nộp', 'Không bán hàng nên không khai')))

    # 2. chia GTGT: xưởng Đồng Nai làm 100 áo, xưởng Cần Thơ làm 300 áo; bán 200 áo 400 triệu (10%), gạo Đồng Nai 100 triệu (5%)
    SX = [
        ['2026-07-02', 'Nhập áo', '155', '154', 10e6, 'XU01', {'vt': 'AO', 'sl': 100}],
        ['2026-07-02', 'Nhập áo', '155', '154', 30e6, 'XU02', {'vt': 'AO', 'sl': 300}],
        ['2026-07-02', 'Nhập gạo', '155', '154', 50e6, 'XU01', {'vt': 'GAO', 'sl': 1000}],
        ['2026-08-10', 'Bán áo', '131', '5112', 400e6, '', {'vt': 'AO', 'sl': 200, **T8}],
        ['2026-08-10', 'Thuế GTGT', '131', '33311', 40e6, '', T8],
        ['2026-08-12', 'Bán gạo', '131', '5112', 100e6, 'CH01', {'vt': 'GAO', 'sl': 500, 'thue': '5'}],
        ['2026-08-12', 'Thuế GTGT', '131', '33311', 5e6, 'CH01', {'thue': '5'}],
        ['2026-08-20', 'Nghiệm thu công trình', '131', '5113', 300e6, 'CT01', T8],
        ['2026-08-20', 'Thuế GTGT', '131', '33311', 30e6, 'CT01', T8],
    ]
    ev(MOI, [SX, NOI, {}])
    r = ev(CHIA, '2026-Q3')
    ck('GTGT xưởng Đồng Nai: 100 triệu áo × 2% + 100 triệu gạo × 1% = 3 triệu', r['x'] == [['XU01', 100e6, 100e6, 3e6]] and r['nop'] == 75e6 and r['con'] == 72e6, r)
    ck('Công trình Huế: 300 triệu × 1%', r['ct'] == [['CT01', 3e6]], r)
    ev(MOI, [SX + [['2026-08-25', 'Mua máy', '1331', '331', 73e6, '', T8]], NOI, {}])
    r = ev(CHIA, '2026-Q3')
    ck('Vượt số phải nộp 2 triệu: chia theo tỷ trọng 200/500 triệu', r['nop'] == 2e6 and r['x'][0][3] == 800000, r)
    ev("()=>KT.ui.go('diadiem',{diadiem:{tab:'chia'}})")
    cho()
    g.fill('[data-k="10@XU01"]', '50.000.000')
    g.press('[data-k="10@XU01"]', 'Tab')
    cho(600)
    ck('Sửa doanh thu của xưởng ngay trên bảng', ev(CHIA, '2026-Q3')['x'][0][1] == 50e6)

    # 3. chi nhánh khai riêng: đầu vào nơi nào trừ nơi đó
    R = [
        ['2026-07-10', 'Bán hàng trụ sở', '131', '5111', 100e6, '', T8],
        ['2026-07-10', 'Thuế GTGT', '131', '33311', 10e6, '', T8],
        ['2026-07-15', 'Bán hàng Hà Nội', '131', '5111', 50e6, 'CN01', T8],
        ['2026-07-15', 'Thuế GTGT', '131', '33311', 5e6, 'CN01', T8],
        ['2026-07-20', 'Mua hàng trụ sở', '1331', '331', 14e6, '', T8],
        ['2026-07-21', 'Mua hàng Hà Nội', '1331', '331', 2e6, 'CN01', T8],
        ['2026-07-22', 'Bán ở cửa hàng khác tỉnh', '131', '5111', 20e6, 'CH02', T8],
        ['2026-07-22', 'Thuế GTGT', '131', '33311', 2e6, 'CH02', T8],
    ]
    ev(MOI, [R, NOI, {}])
    r = ev("()=>['','CN01'].map(n=>{const v=KT.dd.kyGT('2026-Q3',n).v;return [v[35],v[25],v[40],v[43]]})")
    ck('Trụ sở còn được khấu trừ 2 triệu, Hà Nội vẫn phải nộp 3 triệu', r == [[12e6, 14e6, 0, 2e6], [5e6, 2e6, 3e6, 0]], r)
    r = ev("()=>{KT.autoRunAll('2026-09');KT.autoResync();const b=a=>KT.compute().bal(a,'2026-09-30');return [b('3331'),b('133'),KT.S.journal.filter(l=>l.tag==='auto-gtgt:2026-Q3').map(l=>[l.no,l.co,l.st,l.dh||''].join())]}")
    ck('Bút toán khấu trừ từng nơi: còn phải nộp 3 triệu, còn khấu trừ 2 triệu', r == [-3e6, 2e6, ['33311,1331,12000000,', '33311,1331,2000000,CN01']], r)
    r = ev("()=>{const n=KT.nghiaVu('2026-09').rows.find(x=>x.k==='gtgt');return [n.tinh,n.so,n.tt]}")
    ck('Chốt tháng: tổng phải nộp của các nơi khớp sổ', r == [3e6, 3e6, 'du'], r)
    r = ev("()=>KT.tax.calendar(2026,2026).filter(x=>x.key.includes('Q3')&&x.key.includes('@CN01')).map(x=>[x.type,x.amount])")
    ck('Lịch có tờ khai riêng của chi nhánh Hà Nội', ['GTGT', 3e6] in r and len(r) == 2, r)
    t = ev("()=>[KT.dd.toGT('2026-Q3','CN01'),KT.S.company.name]")
    ck('Tờ khai in ra mang tên, mã số thuế chi nhánh, không đổi thông tin công ty', '0312345678-001' in t[0].replace('</', '<') .replace(' ', '') or 'Chi nhánh Hà Nội' in t[0], t[0][:500])
    ck('  tên công ty giữ nguyên', t[1] == 'CÔNG TY A')
    ck('Màn 01/GTGT của trụ sở vẫn báo khớp sổ', ev("()=>{const r=KT.dd.kyGT('2026-Q3',''),c=KT.tax.vatReconcile(r);return [c.vatOut-r.v[35],c.vatIn-r.v[24]]}") == [0, 0])

    # 4. TNDN: chi phí xưởng 30, toàn công ty 100, lãi 100 × 20% (hoặc mức nhỏ) chia 30%
    C = [
        ['2026-02-10', 'Doanh thu', '1121', '5113', 200e6, '', {'thue': 'KCT'}],
        ['2026-02-11', 'Chi phí trụ sở', '6427', '1121', 70e6, ''],
        ['2026-02-12', 'Chi phí xưởng', '6277', '1121', 30e6, 'XU01'],
    ]
    ev(MOI, [C, [n for n in NOI if n[0] == 'XU01'], {}])
    ev('()=>{KT.autoRunAll();KT.autoResync()}')
    r = ev("()=>{const c=KT.dd.chiaTN(2026),x=c.rows[0];return [x.cp,c.tong,Math.round(x.tl*1e4),x.nam,c.C12]}")
    ck('TNDN: xưởng 30 trên tổng chi phí 100 triệu, nhận 30% số thuế', r[:3] == [30e6, 100e6, 3000] and r[3] == round(r[4] * 0.3), r)
    ev("()=>{KT.S.orders[0].sxTu='2027-01-01';KT.touch(true)}")
    ck('  xưởng chưa bắt đầu sản xuất thì chưa chia', ev('()=>KT.dd.chiaTN(2026).rows.length') == 0)

    # 5. TNCN theo nơi làm việc
    ev(MOI, [R, NOI, {}])
    ev("""()=>{const nv=(c,dd)=>({code:c,name:'NV '+c,vao:'2026-01-01',luongCB:60e6,luongDongBH:10e6,tkChiPhi:'642',dd});KT.S.employees=[nv('A',''),nv('B','CH01'),nv('C','VP01'),nv('D','CN01')];KT.touch(true)}""")
    r = ev("()=>KT.dd.chiaCN('2026-07-01','2026-09-30').map(x=>[x.o?x.o.code:'',x.n,x.rieng,x.thue])")
    t1 = r[0][3] / 2
    ck('TNCN: cùng tỉnh gộp trụ sở, văn phòng đại diện khác tỉnh chia, Hà Nội khai riêng', [x[:3] for x in r] == [['', 2, False], ['VP01', 1, False], ['CN01', 1, True]] and t1 > 0 and r[1][3] == r[2][3] == t1, r)
    r = ev("()=>[KT.hr.pitPeriod('2026-07-01','2026-09-30').withheld,KT.hr.pitPeriod('2026-07-01','2026-09-30','').withheld,KT.tax.calendar(2026,2026).filter(x=>/^tncn:2026-Q3/.test(x.key)).map(x=>x.amount)]")
    ck('  tờ khai trụ sở không gồm người khai ở Hà Nội', r[:2] == [4 * t1, 3 * t1] and sorted(r[2]) == [0, t1, 3 * t1], (r, t1))
    ck('  tờ 05/KK của trụ sở bỏ người Hà Nội', ev("()=>{const p={from:'2026-07-01',to:'2026-09-30',label:'Quý 3',key:'2026-Q3'};return KT.forms2.tncn(p)!==KT.dd.toTN(p,'CN01')}"))

    # 6. soát, thêm sửa xóa
    ev(MOI, [[['2026-07-10', 'Bán hàng', '131', '5111', 1e6, 'VP01', T8], ['2026-07-10', 'Chi phí', '6427', '1121', 1e6, 'CN02']], NOI, {'tinh': ''}])
    r = sorted(x for x in ev("()=>KT.audit().map(x=>x.code)") if x in ('D44', 'D45', 'D46'))
    ck('Soát: văn phòng đại diện bán hàng, chi nhánh độc lập ghi chung sổ, chưa khai tỉnh', r == ['D44', 'D45', 'D46'], r)
    ev(MOI, [[], [], {}])
    ck('Công ty một địa điểm: không có gì phải khai thêm', 'chỉ có một nơi' in g.inner_text('#page'))
    g.click('#page [data-a=sua94]')
    g.fill('#ten94', 'Xưởng Hưng Yên')
    g.select_option('#ld94', 'SX')
    g.select_option('#tinh94', 'Hưng Yên')
    g.click('[data-a=luu94]')
    cho()
    ck('Thêm xưởng bằng tay', ev('()=>KT.S.orders.map(o=>[o.code,o.loai,o.ld,o.tinh].join())') == ['CH01,CH,SX,Hưng Yên'] and 'chia thuế cho Hưng Yên' in g.inner_text('#page'))
    g.click('#page [data-a=sua94][data-k=CH01]')
    g.click('[data-a=xoa94]')
    cho()
    ck('  xóa được khi chưa có chứng từ', ev('()=>KT.S.orders.length') == 0)
    ck('Danh sách đủ 34 tỉnh, thành phố', ev('()=>new Set(KT.dd.TINH).size') == 34)
    ev(MOI, [SX, NOI, {}])
    for t in ('chia', 'to', 'ds'):
        ev("t=>KT.ui.go('diadiem',{diadiem:{tab:t}})", t)
        cho(200)
    g.set_viewport_size({'width': 390, 'height': 800})
    cho()
    ck('Điện thoại: không tràn ngang', ev('()=>document.documentElement.scrollWidth<=innerWidth'))
    ck('Không có lỗi JavaScript', not loi, loi[:4])
    b.close()
print(f'\n{sum(kq)}/{len(kq)} đạt')
sys.exit(0 if all(kq) else 1)
