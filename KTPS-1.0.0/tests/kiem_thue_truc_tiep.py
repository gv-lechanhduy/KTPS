"""Thử thuế GTGT trực tiếp trên doanh thu: tờ khai 04/GTGT, giảm 20% mức tỷ lệ, bút toán cuối kỳ, thuế đầu vào, đổi cách tính theo năm. Chạy: python3 kiem_thue_truc_tiep.py"""

import os
import sys
from playwright.sync_api import sync_playwright

F = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'KeToanPS.html')
kq = []


def ck(t, ok, ct=''):
    kq.append(bool(ok))
    print(('ĐẠT  ' if ok else 'HỎNG ') + t + ('' if ok else f'\n     phần mềm: {str(ct)[:900]}'))


NAP = """([ds,cty])=>{const S=KT.newState();S.accounts=KT.defaultAccounts();Object.assign(S.company,{name:'CÔNG TY TNHH AN PHÚ',mst:'0312345678',loaiHinh:'DV',giamDoc:'Trần An',kyGTGT:'quy',autoSync:'1',ppNamGTGT:{2026:'trucTiep'}},cty||{});
S.partners=[{code:'KH1',name:'Khách một',type:'KH'},{code:'KH2',name:'Khách hai',type:'KH'},{code:'NCC1',name:'Nhà cung cấp',type:'NCC'}];S.items=[{code:'MA',name:'Máy ảnh',unit:'cái',tk:'156',giaBan:5e6,giaMua:4e6,thue:'10'}];
S.opening=[{tk:'1121',no:5e8,co:0},{tk:'4111',no:0,co:5e8}];S.journal=ds.map((a,i)=>({id:'x'+i,ct:a[0],ng:a[1],dg:a[2],no:a[3],co:a[4],st:a[5],thue:a[6]||'',hd:a[7]||'',dt:a[8]||''}));KT.setState(S);KT.touch(true);KT.ui.sub={};KT.autoRunAll();KT.autoResync();KT.ui.per={k:'quarter',y:2026,m:3,q:1};KT.ui.go('gtgt')}"""
BAN = [
    ['D1', '2026-01-15', 'Dịch vụ quay phim', '1121', '5113', 100e6, '', 'HD1', 'KH1'],
    ['D2', '2026-02-10', 'Bán máy ảnh', '131', '5111', 50e6, '', 'HD2', 'KH2'],
    ['D3', '2026-02-20', 'Dịch vụ viễn thông', '131', '5113', 20e6, '10', 'HD3', 'KH1'],
    ['D4', '2026-03-05', 'Phần mềm', '131', '5113', 30e6, 'KCT', 'HD4', 'KH1'],
    ['T1', '2026-03-10', 'Khách trả lại máy ảnh', '521', '131', 5e6, '', '', 'KH2'],
    ['C1', '2026-01-31', 'Lương', '6421', '1121', 20e6],
]
MUA = [
    ['M1', '2026-01-20', 'Thuê phòng quay', '6427', '1121', 10e6, '10', 'A1', 'NCC1'],
    ['M1', '2026-01-20', 'Thuế GTGT thuê phòng', '1331', '1121', 1e6, '10', 'A1', 'NCC1'],
]
CT = "k=>{const r=KT.tax.vatSeries('2027-12-31').find(x=>x.per.key===k);return r&&r.c}"
BT = "k=>KT.S.journal.filter(l=>l.tag==='auto-gtgt:'+k).map(l=>[l.ng,l.no,l.co,l.st].join()).sort()"
LOI = "()=>KT.compute().issues.concat(KT.audit()).filter(i=>!/^(W09|V0|I)/.test(i.code)).map(i=>i.code+' '+i.msg.slice(0,120))"
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--no-sandbox'])
    g = b.new_page(viewport={'width': 1366, 'height': 850})
    loi = []
    g.on('pageerror', lambda e: loi.append(str(e)))
    g.on('console', lambda m: loi.append(m.text) if m.type == 'error' and 'ERR_' not in m.text else None)
    g.goto(f'file://{F}')
    g.wait_for_timeout(700)
    ev = g.evaluate
    cho = lambda n=250: g.wait_for_timeout(n)

    # 1. tính tay: hàng (50 − 5) × 1% × 80% = 360.000; dịch vụ 120 × 5% − 100 × 5% × 20% = 5.000.000
    ev(NAP, [BAN, {}])
    cho(900)
    c = ev(CT, '2026-Q1')
    ck('Doanh thu theo nhóm: hàng 45, dịch vụ 120, không chịu thuế 30 triệu', [c['22'], c['24'], c['21a'], c['30'], c['32']] == [45e6, 120e6, 30e6, 165e6, 195e6], c)
    ck('  thuế: hàng 360.000, dịch vụ 5.000.000, dòng ghi thuế suất 10 không được giảm', [c['23'], c['25'], c['31']] == [360000, 5e6, 5360000], c)
    ck('  hàng trả lại trừ đúng loại doanh thu của khách đó', ev("()=>KT.tax.vatSeries('2026-03-31')[0].out.find(x=>x.ct==='T1').tk") == '5111')
    ck('Bút toán cuối quý: Nợ 511 theo từng loại / Có 33311', ev(BT, '2026-Q1') == ['2026-03-31,5111,33311,360000', '2026-03-31,5113,33311,5000000'], ev(BT, '2026-Q1'))
    r = ev("()=>{const a=KT.rep.b02('2026-01-01','2026-03-31').cur;return [a[10],a[50]]}")
    ck('  doanh thu thuần đã trừ thuế, lợi nhuận đúng', r == [195e6 - 5360000, 195e6 - 5360000 - 20e6], r)
    ck('  các sổ, báo cáo khớp nhau, không cảnh báo sai', ev("()=>KT.recon('2026-03-31','2026-01-01').bad.map(x=>x.code)") == [] and not ev(LOI), (ev("()=>KT.recon('2026-03-31','2026-01-01').bad.map(x=>x.code)"), ev(LOI)))
    t = g.inner_text('#page')
    ck('Màn Thuế GTGT là mẫu 04, số khớp sổ cái, nhắc xem lại phần giảm 20%', '04/GTGT' in t and 'khớp sổ cái' in t and 'Sổ đã ghi đủ thuế' in t and '1.090.000' in t, t[:900])
    ev("()=>{KT.S.journal.push({id:'n1',ct:'D9',ng:'2026-03-20',dg:'Dịch vụ dựng phim',no:'131',co:'5113',st:1e7,dt:'KH1',hd:'HD9'});KT.touch(true);KT.ui.render()}")
    cho(1200)
    ck('Thêm hóa đơn: thuế tự tính lại, tăng 10 triệu × 5% × 80%', ev(CT, '2026-Q1')['31'] == 5760000 and sum(int(x.split(',')[3]) for x in ev(BT, '2026-Q1')) == 5760000, ev(BT, '2026-Q1'))

    # 2. đổi mức giảm, nhóm ngành, điều chỉnh tay ngay trên màn hình
    ev(NAP, [BAN, {}])
    cho(400)
    g.uncheck('#page [data-c=giam04][data-k="24"]')
    cho(900)
    ck('Bỏ dấu giảm 20% của dịch vụ: tính đủ 5%', ev(CT, '2026-Q1')['25'] == 6e6 and ev("()=>KT.compute().bal('3331','2026-03-31')") == -6360000, ev(CT, '2026-Q1'))
    g.select_option('#page [data-c=nhom04][data-k="5113"]', '26')
    cho(900)
    c = ev(CT, '2026-Q1')
    ck('Đổi 5113 sang nhóm vận tải 3%', [c['24'], c['26'], c['27']] == [0, 120e6, 120e6 * 0.03 - 100e6 * 0.03 * 0.2], c)
    g.fill('#page [data-k=t22]', '1.000.000')
    g.press('#page [data-k=t22]', 'Tab')
    cho(900)
    c = ev(CT, '2026-Q1')
    ck('Nhập phần chênh của hóa đơn: cộng vào [22], thuế theo cùng mức giảm', [c['22'], c['23']] == [46e6, 368000], c)
    for _ in range(3):
        g.click('.top [data-a=undo]')
        cho(500)
    ck('  hoàn tác ba lần là về như đầu', ev(CT, '2026-Q1')['31'] == 5360000, ev(CT, '2026-Q1'))

    # 3. thuế đã tách lúc bán, thuế đầu vào ghi nhầm
    ev(NAP, [BAN + [['D5', '2026-03-12', 'Bán hàng', '1121', '5111', 9920000, '', 'HD5', 'KH1'], ['D5', '2026-03-12', 'Thuế GTGT', '1121', '33311', 80000, '', 'HD5', 'KH1']], {}])
    cho(900)
    c = ev(CT, '2026-Q1')
    ck('Đã tách thuế lúc bán: doanh thu tính thuế gồm cả thuế, chỉ ghi thêm phần thiếu', c['22'] == 55e6 and ev("()=>KT.compute().bal('3331','2026-03-31')") == -c['31'], (c, ev(BT, '2026-Q1')))
    ev(NAP, [BAN + MUA, {}])
    cho(900)
    r = [x for x in ev(LOI) if x.startswith('D43')]
    ck('Thuế đầu vào ghi 133: báo một chỗ, không báo lặp ở mục khác', len(r) == 1 and len(ev(LOI)) == 1, ev(LOI))
    r = ev("()=>{const q=KT.fix.propose(KT.audit().find(x=>x.code==='D43'));q.apply({});KT.touch(true);KT.autoResync();return [q.desc,KT.S.journal.filter(l=>l.ct==='M1').map(l=>[l.no,l.st].join())]}")
    ck('  sửa: cộng 1 triệu vào chi phí thuê phòng', r[1] == ['6427,11000000'] and '1.000.000' in r[0] and not ev(LOI), (r, ev(LOI)))

    # 4. nhập liệu đúng cách tính
    r = ev("()=>['mua_cp','mua_hang','ban_hang'].map(id=>{const t=KT.tpl(id),f={};t.fields.forEach(x=>{f[x.k]=typeof x.def==='function'?x.def():x.def!=null?x.def:''});Object.assign(f,{ng:'2026-03-15',tien:1e7,thue:'10',dt:id==='ban_hang'?'KH1':'NCC1',vt:id==='mua_cp'?'':'MA',sl:2,gia:5e6,gb:1e7,dg:'x'});return KT.tplBuild(id,f,'CT1').map(l=>[l.no,l.co,l.st||0,l.gia||''].join())})")
    ck('Lập chứng từ mua chi phí: thuế nằm trong chi phí, không có dòng 133', len(r[0]) == 1 and '11000000' in r[0][0], r[0])
    ck('  mua hàng: đơn giá nhập kho gồm thuế', len(r[1]) == 1 and '11000000' in r[1][0] and '5500000' in r[1][0], r[1])
    ck('  bán hàng: không tách thuế đầu ra', not any('3331' in x for x in r[2]) and any('5111,10000000' in x for x in r[2]), r[2])
    ev("()=>{KT.ui.nn=Object.assign(KT.ui.nn,{loai:'MUA',ng:'2026-03-16',dt:'NCC1',tt:'331',hd:'A9',lines:[{vt:'MA',sl:2,gia:'',thue:'10'}]});KT.ui.go('nn')}")
    cho()
    t = g.inner_text('#page')
    ck('Nhập nhanh mua hàng: ghi 8.800.000 vào 156, không có 133', '8.800.000' in t and '1331' not in t, t[-900:])
    ck('Dòng bán không bị nhắc tách thuế', ev("()=>KT.S.journal.filter(j=>KT.vatCand(j)).length") == 0)

    # 5. in, bảng kê, XML, chốt tháng, lịch
    ev(NAP, [BAN, {}])
    cho(400)
    h = ev("()=>KT.forms2.gtgt04(KT.tax.vatSeries('2026-03-31')[0])")
    ck('Tờ khai quý 1: mẫu Thông tư 80, chỉ tiêu [21] gộp, kèm phụ lục giảm thuế', '80/2021' in h and '[21]' in h and '[21a]' not in h and '204/2025/QH15' in h and '1.090.000' in h)
    ev("()=>{KT.S.journal.push({id:'n2',ct:'D10',ng:'2026-08-20',dg:'Dịch vụ',no:'131',co:'5113',st:1e7,dt:'KH1',hd:'H10'},{id:'n3',ct:'D11',ng:'2027-02-20',dg:'Dịch vụ',no:'131',co:'5113',st:1e7,dt:'KH1',hd:'H11'});KT.touch(true)}")
    h = ev("()=>KT.forms2.gtgt04(KT.tax.vatSeries('2027-03-31').find(x=>x.per.key==='2026-Q3'))")
    ck('Tờ khai quý 3/2026: mẫu Thông tư 89, tách [21a], [21b], [30a]', '89/2026' in h and all(x in h for x in ('[21a]', '[21b]', '[30a]')))
    ck('Năm 2027 hết chính sách giảm: tính đủ 5%, không còn phụ lục', ev(CT, '2027-Q1')['25'] == 500000 and '204/2025' not in ev("()=>KT.forms2.gtgt04(KT.tax.vatSeries('2027-03-31').find(x=>x.per.key==='2027-Q1'))"))
    r = ev("()=>KT.ui.printCat({from:'2026-01-01',to:'2026-03-31',label:'Quý 1/2026'},{ky:'2026-Q1'}).filter(x=>/GTGT|bán ra|mua vào/i.test(x.name+x.mau)).map(x=>x.id+'|'+x.mau)")
    ck('Trung tâm in: có 04/GTGT và bảng kê bán ra, không còn bảng kê mua vào', r == ['gt|04/GTGT', 'g1|Bảng kê'], r)
    ev(NAP, [BAN, {}])
    cho(400)
    g.click('#page [data-a=in04]')
    cho(500)
    ck('Nút In, tải tờ khai mở đúng tờ, hai trang', 'Tờ khai 04/GTGT' in g.inner_text('#modal') and ev('()=>KT.ui.vp.T.length') == 2, ev('()=>KT.ui.vp.T.length'))
    ev("()=>{KT.ui.closeModal();KT.ui.act.htkk()}")
    g.set_input_files('#hkfile', files=[{'name': 'tk04.xml', 'mimeType': 'application/xml', 'buffer': b'<HSoThue><CTieu><ct22/><ct23/><ct24/><ct25/><ct30/><ct31/></CTieu></HSoThue>'}])
    cho(400)
    ck('Điền số vào XML của HTKK', '<ct31>5360000</ct31>' in ev('()=>KT.ui.hkxml'), ev('()=>KT.ui.hkxml'))
    ev("()=>KT.ui.closeModal()")
    r = ev("()=>{const n=KT.nghiaVu('2026-03').rows.find(x=>x.k==='gtgt');return n&&[n.t,n.tinh,n.so,n.tt,n.giay[0]]}")
    ck('Chốt tháng 3: thuế phải tính bằng số đã ghi sổ', r and r[1] == r[2] == 5360000 and r[3] == 'du' and '04/GTGT' in r[4], r)
    ck('Lịch nghĩa vụ ghi tờ khai 04/GTGT', ev("()=>KT.tax.calendar(2026,2026).filter(x=>x.type==='GTGT')[0].name").startswith('Tờ khai 04/GTGT'))

    # 6. chọn cách tính theo năm
    ev(NAP, [BAN + MUA + [['D6', '2026-03-28', 'Thuế bán ra', '131', '33311', 3e6, '10', 'HD3', 'KH1']], {'ppNamGTGT': {}}])
    cho(400)
    ck('Mặc định là khấu trừ, màn 01/GTGT như cũ', 'Phương pháp khấu trừ' in g.inner_text('#page') and ev(CT, '2026-Q1') is None)
    ev("()=>{KT.S.journal.push({id:'n4',ct:'E1',ng:'2027-01-10',dg:'Dịch vụ',no:'131',co:'5113',st:1e7,dt:'KH1',hd:'E1'});KT.touch(true);KT.ui.per={k:'year',y:2027,m:1,q:1};KT.ui.go('ht',{ht:{t:'hachtoan'}})}")
    cho()
    g.click('#page input[data-c=tt88][value=trucTiep]')
    cho(900)
    ck('Chọn trực tiếp từ năm 2027: năm 2026 vẫn khấu trừ', ev("()=>[KT.tax.trucTiep('2026-12-31'),KT.tax.trucTiep('2027-01-01')]") == [False, True] and ev(CT, '2027-Q1')['31'] == 500000)
    ev("()=>{KT.S.lockedUntil='2027-01-31';KT.touch(true);KT.ui.render()}")
    g.click('#page input[data-c=tt88][value=khautru]')
    cho()
    ck('  năm đã khóa sổ thì không đổi được', ev("()=>KT.tax.trucTiep('2027-01-01')") is True and 'khóa sổ' in g.inner_text('.toast'))
    ev(NAP, [BAN, {'ppNamGTGT': {}, 'cheDo': {'2026': '58'}, 'pp58': '6'}])
    cho(400)
    ck('Siêu nhỏ nộp GTGT theo tỷ lệ: cũng ra 04/GTGT', ev(CT, '2026-Q1')['31'] == 5360000 and '04/GTGT' in g.inner_text('#page'))
    ev(NAP, [BAN, {'ppNamGTGT': {}, 'cheDo': {'2026': '152'}}])
    ck('Hộ kinh doanh không bị chuyển sang 04/GTGT', ev(CT, '2026-Q1') is None)
    ev(NAP, [BAN, {}])
    g.set_viewport_size({'width': 390, 'height': 800})
    cho()
    ck('Điện thoại: không tràn ngang', ev('()=>document.documentElement.scrollWidth<=innerWidth'))
    ck('Không có lỗi JavaScript', not loi, loi[:4])
    b.close()
print(f'\n{sum(kq)}/{len(kq)} đạt')
sys.exit(0 if all(kq) else 1)
