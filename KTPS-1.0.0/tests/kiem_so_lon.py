"""Thử với khối lượng lớn: nhà máy 60.000 dòng sổ, chuỗi 10 quán 62.000 hóa đơn một tháng. Vừa so số với phép cộng độc lập, vừa canh thời gian để vòng lặp lồng nhau không quay lại. Chạy: python3 kiem_so_lon.py"""

import os
import random
import sys
import time
from playwright.sync_api import sync_playwright

F = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'KeToanPS.html')
kq = []


def ck(t, ok, ct=''):
    kq.append(bool(ok))
    print(('ĐẠT  ' if ok else 'HỎNG ') + t + (f' ({ct})' if ok and ct != '' else '' if ok else f'\n     phần mềm: {str(ct)[:600]}'))


NHA_MAY = r"""N=>{const S=KT.newState();S.accounts=KT.defaultAccounts();Object.assign(S.company,{name:'NHÀ MÁY',mst:'0312345678',giamDoc:'Trần An',loaiHinh:'SX',vonDieuLe:5e10});
let h=7;const r=n=>{h=(h*1103515245+12345)&0x7fffffff;return h%n},J=S.journal,T={dt:0,no331:0,thue:0};let id=0;const ngay=k=>new Date(Date.UTC(2026,0,1+k)).toISOString().slice(0,10);
const P=(ct,ng,dg,no,co,st,x)=>J.push(Object.assign({id:'g'+id++,ct,ng,dg,no,co,st},x||{}));
for(let i=0;i<300;i++)S.partners.push({code:'KH'+i,name:'Khách hàng số '+i,type:'KH',mst:'03'+(1e7+i)});for(let i=0;i<150;i++)S.partners.push({code:'NCC'+i,name:'Nhà cung cấp số '+i,type:'NCC',mst:'01'+(1e7+i)});
for(let i=0;i<200;i++)S.items.push({code:'NL'+i,name:'Nguyên liệu '+i,unit:'kg',tk:'152'});for(let i=0;i<80;i++)S.items.push({code:'TP'+i,name:'Thành phẩm '+i,unit:'cái',tk:'155',giaBan:5e5+i*1000});
S.opening=[{tk:'1121',no:5e10,co:0},{tk:'4111',no:0,co:5e10}];for(let i=0;i<200;i++)S.opening.push({tk:'152',vt:'NL'+i,sl:1e6,no:3e10,co:0},{tk:'331',dt:'NCC'+(i%150),no:0,co:3e10});
let k=0;while(J.length<N){const ng=ngay(Math.floor(J.length/N*364)),c=String(k++).padStart(6,'0'),a=k%5,hd={hd:String(k),nhd:ng,thue:'8'};
if(a<2){const dt='NCC'+r(150),sl=100+r(900),gia=20000+r(50000),v=Math.round(sl*gia*.08);T.no331+=sl*gia+v;P('PN'+c,ng,'Mua nguyên liệu nhập kho','152','331',sl*gia,{vt:'NL'+r(200),sl,gia,dt,kh:'C26TAA',...hd});P('PN'+c,ng,'Thuế GTGT đầu vào','1331','331',v,{dt,kh:'C26TAA',...hd})}
else if(a===2)for(let i=0;i<3;i++)P('PX'+c,ng,'Xuất nguyên liệu sản xuất','621','152',0,{vt:'NL'+r(200),sl:20+r(100)});
else if(a===3)P('NT'+c,ng,'Nhập kho thành phẩm','155','154',0,{vt:'TP'+r(80),sl:10+r(50)});
else{const dt='KH'+r(300),tp='TP'+r(80),sl=1+r(9),gia=5e5+r(2e5),v=Math.round(sl*gia*.08);T.dt+=sl*gia;T.thue+=v;P('BH'+c,ng,'Bán thành phẩm','131','5112',sl*gia,{vt:tp,sl,gia,dt,kh:'C26TBB',...hd});P('BH'+c,ng,'Thuế GTGT đầu ra','131','33311',v,{dt,kh:'C26TBB',...hd});P('XB'+c,ng,'Giá vốn thành phẩm','632','155',0,{vt:tp,sl})}}
KT.setState(S);T.n=J.length;return T}"""
MAN = """async([id,k])=>{KT.ui.per=k==='nam'?{k:'year',y:2026,m:12,q:4}:{k:'month',y:2026,m:6,q:2};const t=performance.now();KT.ui.go(id);await new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)));return Math.round(performance.now()-t)}"""
DO = "()=>{const t=performance.now();%s;return Math.round(performance.now()-t)}"
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--no-sandbox'])
    g = b.new_page(viewport={'width': 1366, 'height': 850})
    g.set_default_timeout(180000)
    loi = []
    g.on('pageerror', lambda e: loi.append(str(e)))
    g.on('console', lambda m: loi.append(m.text) if m.type == 'error' and 'ERR_' not in m.text else None)
    g.goto(f'file://{F}')
    g.wait_for_timeout(700)
    ev = g.evaluate

    # 1. nhà máy 60.000 dòng, 80 thành phẩm nhập kho không ghi tiền
    T = ev(NHA_MAY, 60000)
    t = ev(DO % 'KT.touch(true);KT.compute()')
    ck('Nhà máy 60.000 dòng: tính lại toàn bộ sổ dưới 3 giây', t < 3000, f'{t} ms')
    t = ev(DO % 'KT.autoRunAll();KT.autoResync()')
    ck('  sinh bút toán tự động 12 tháng dưới 25 giây', t < 25000, f'{t} ms')
    r = ev("()=>{const L=KT.compute(),m=(a,k)=>L.mov(a,'2026-01-01','2026-12-31',{noClose:true})[k];return {dt:m('511','c'),no331:m('331','c'),thue:m('33311','c')}}")
    ck('  doanh thu, công nợ, thuế đầu ra bằng số tự cộng', all(abs(r[k] - T[k]) < 1 for k in r), (r, T) if any(abs(r[k] - T[k]) >= 1 for k in r) else '')
    r = ev("()=>[KT.compute().bal('154','2026-12-31'),KT.compute().mov('155','2026-01-01','2026-12-31').n-KT.compute().mov('621','2026-01-01','2026-12-31',{noClose:true}).n,KT.recon('2026-12-31','2026-01-01').bad.length]")
    ck('  chi phí nguyên liệu vào hết giá thành, các sổ khớp nhau', abs(r[0]) < 1 and abs(r[1]) < 1 and r[2] == 0, r if r != [0, 0, 0] else '')
    cham = {}
    for m in ('ps', 'chk', 'dash', 'chot34', 'gtgt', 'hoadon', 'kh', 'sach', 'in', 'don', 'dinhmuc', 'dm_vt', 'ctu', 'viec', 'thuehk'):
        for k in ('thang', 'nam'):
            x = ev(MAN, [m, k])
            if x > 8000:
                cham[m + ' ' + k] = x
    ck('  mọi màn hay dùng mở dưới 8 giây', not cham, cham or '')
    ev("()=>{KT.ui.per={k:'month',y:2026,m:6,q:2};KT.ui.go('ps')}")
    t = ev(DO % "KT.S.journal.push({id:'z1',ct:'PC1',ng:'2026-06-15',dg:'Tiền điện',no:'6427',co:'1121',st:1e6});KT.touch()")
    ck('  ghi thêm một dòng rồi vẽ lại dưới 8 giây', t < 8000, f'{t} ms')
    r = ev("()=>{for(let i=0;i<12;i++)KT.snapshot();return KT.undoCount()}")
    ck('  hoàn tác giữ ít nhất 5 bước, không tích tới đầy bộ nhớ', 5 <= r <= 40, r)

    # 2. chuỗi 10 quán, 200 hóa đơn một ngày mỗi quán, một tháng
    rd, ds, tong, thue = random.Random(3), [], 0, 0
    for c in range(10):
        for i in range(31 * 200):
            v = rd.randint(30, 900) * 1000
            tong += v
            thue += v * 8 // 100
            ds.append(f'1K26MA{chr(65 + c)}\t{i + 1}\t{i // 200 + 1:02d}/08/2026\t{v}\t{v * 8 // 100}\t{v + v * 8 // 100}\t{rd.choice(["Tiền mặt", "Chuyển khoản", "GrabFood"])}\tQuán {c + 1}')
    bang = 'Ký hiệu hóa đơn\tSố hóa đơn\tNgày lập\tTổng tiền chưa thuế\tTổng tiền thuế\tTổng tiền thanh toán\tHình thức thanh toán\tCửa hàng\n' + '\n'.join(ds)
    ev("()=>{const S=KT.newState();S.accounts=KT.defaultAccounts();Object.assign(S.company,{name:'CHUỖI',mst:'0312345678',loaiHinh:'DV',giamDoc:'Trần An'});KT.setState(S);KT.touch(true);KT.ui.go('maytt')}")
    t0 = time.time()
    n = ev("t=>{const r=KT.ls.docDan(t,'out');const n=KT.bl.nhan(r.out,'x').n;KT.bl.hoi().ch.forEach(x=>KT.bl.datCH(x.k,KT.bl.themCH(x.t)));KT.bl.ghi();return n}", bang)
    t = time.time() - t0
    r = ev("()=>[KT.S.journal.length,KT.compute().mov('511','2026-08-01','2026-08-31').c,KT.compute().mov('3331','2026-08-01','2026-08-31').c,KT.bl.dsCH().length]")
    ck('Chuỗi 10 quán, 62.000 hóa đơn: đọc và ghi dưới 15 giây', n == 62000 and t < 15, f'{t:.1f} giây')
    ck('  thành 1.860 dòng sổ, doanh thu và thuế bằng số tự cộng', r == [1860, tong, thue, 10], r if r != [1860, tong, thue, 10] else '')
    ck('Không có lỗi JavaScript', not loi, loi[:4] if loi else '')
    b.close()
print(f'\n{sum(kq)}/{len(kq)} đạt')
sys.exit(0 if all(kq) else 1)
