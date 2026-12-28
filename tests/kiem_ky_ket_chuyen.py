"""Thử kết chuyển 911 theo tháng, quý, năm: số liệu báo cáo không đổi, soát lỗi và nhắc việc theo đúng kỳ, đổi qua lại, khóa sổ. Chạy: python3 kiem_ky_ket_chuyen.py"""

import os, sys
from playwright.sync_api import sync_playwright
from mau_cong_ty_nho import BANG

F = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'KeToanPS.html')
kq = []


def ck(t, ok, ct=''):
    kq.append(bool(ok))
    print(('ĐẠT  ' if ok else 'HỎNG ') + t + ('' if ok else f'\n     phần mềm: {str(ct)[:700]}'))


MAU = "()=>{KT.setState(KT.buildDemo());KT.touch(true);KT.autoRunAll();KT.autoResync();KT.ui.per={k:'month',y:2026,m:5,q:2}}"
NAP = "t=>{const S=KT.newState();S.accounts=KT.defaultAccounts();Object.assign(S.company,{name:'CÔNG TY A',mst:'0312345678'});KT.setState(S);const L=KT.ui.parsePaste(t);KT.dk.ghi(L.filter(x=>x._open),L.filter(x=>!x._open));L.filter(x=>!x._open).forEach(o=>{o.id=KT.newId();KT.S.journal.push(o)});KT.autoRunAll();KT.touch(true)}"
KC = "()=>[...new Set(KT.S.journal.filter(l=>/^auto-kc/.test(l.tag||'')).map(l=>l.tag.slice(8)))]"
SO = "()=>{const r=KT.rep.b02('2026-01-01','2026-12-31').cur,b=KT.rep.b01('2026-09-30','2025-12-31');const m=c=>{const x=b.rows.find(r=>String(r.ms)===c);return x?Math.round(KT.num(x.cur||x.ck||x.v)):null};return JSON.stringify([10,11,20,22,50,51,60].map(k=>Math.round(r[k]||0)))+KT.recon('2026-09-30','2026-01-01').bad.map(x=>x.code)}"
LOI = "()=>KT.audit().filter(i=>/^(T06|K0|X05|R0[89])/.test(i.code)).map(i=>i.code+' '+i.msg.slice(0,80))"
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
    doi = lambda k: (ev("()=>KT.ui.go('tudong')"), g.select_option('#page [data-c=kykc]', k), cho(900))

    # 1. đổi kỳ, số liệu báo cáo giữ nguyên
    ev(MAU)
    s0 = ev(SO)
    b0 = ev("()=>Math.round(KT.compute().bal('421','2026-09-30'))")
    ck('Mặc định từng tháng: mười tháng, mười lần', len(ev(KC)) == 10 and not ev(LOI), ev(KC))
    n0 = ev("()=>KT.S.journal.filter(l=>!/^auto-kc/.test(l.tag||'')).length")
    doi('quy')
    r = ev(KC)
    ck('Theo quý: mỗi quý một lần, ghi ngày cuối quý', r == ['2026-01-01_2026-03-31', '2026-04-01_2026-06-30', '2026-07-01_2026-09-30'], r)
    ck(
        '  số chứng từ KC và ngày đúng cuối quý',
        ev(
            "()=>KT.S.journal.filter(l=>/^auto-kc/.test(l.tag||'')).every(l=>/-(03-31|06-30|09-30)$/.test(l.ng)&&/^KC26-0[369]$/.test(l.ct))"
        ),
    )
    ck('  doanh thu, chi phí, lãi lỗ và đối chiếu không đổi', ev(SO) == s0, (ev(SO), s0))
    ck('  số dư 421 cuối quý 3 bằng khi kết chuyển tháng', ev("()=>Math.round(KT.compute().bal('421','2026-09-30'))") == b0)
    ck('  quý 4 chưa hết: không báo thiếu, không báo lệch', not ev(LOI), ev(LOI))
    r = ev("()=>KT.kcTable().map(x=>x.st).join()")
    ck('  bảng theo dõi: chín tháng đã kết chuyển, tháng 10 chờ cuối quý', r == ','.join(['đã'] * 9 + ['chờ'] + ['trống'] * 2), r)
    ck('  màn hình ghi rõ ngày sẽ ghi', 'Ghi vào 31/12/2026' in g.inner_text('#page'))
    ck('  không đụng dòng nào khác', ev("()=>KT.S.journal.filter(l=>!/^auto-kc/.test(l.tag||'')).length") == n0)
    r = ev("()=>[...KT.rep.b01('2026-05-31','2025-12-31').rows].length&&KT.recon('2026-05-31','2026-05-01').bad.map(x=>x.code)")
    ck('  xem giữa quý: báo cáo vẫn cân, các sổ khớp nhau', r == [], r)
    r = ev("()=>KT.recon('2026-03-31','2026-03-01').bad.map(x=>x.code+x.diff)")
    ck('  xem riêng tháng 3 (kết chuyển gồm cả quý): không báo lệch oan', r == [], r)
    doi('nam')
    ck('Cả năm: chưa hết năm thì chưa ghi, cũng không báo thiếu', ev(KC) == [] and not ev(LOI) and ev(SO) == s0, (ev(KC), ev(LOI)))
    doi('thang')
    ck('Về lại từng tháng: đủ mười tháng, số liệu như ban đầu', len(ev(KC)) == 10 and ev(SO) == s0, ev(KC))
    g.click('.top [data-a=undo]')
    cho(900)
    ck('  hoàn tác một lần là về cả năm', ev(KC) == [] and ev("()=>KT.S.company.kyKC") == 'nam', ev(KC))

    # 2. chọn từ đầu rồi mới chạy
    ev(MAU)
    ev(
        "()=>{KT.S.journal=KT.S.journal.filter(l=>!/^auto-kc/.test(l.tag||''));KT.S.company.kyKC='quy';KT.S.company.autoSync='0';KT.touch(true)}"
    )
    r = ev(LOI)
    ck('Chọn quý, chưa kết chuyển: nhắc mỗi quý một lần, nói rõ quý nào', len(r) == 3 and all('quý' in x for x in r), r)
    r = ev("()=>{const i=KT.audit().find(x=>x.code==='T06');const p=KT.fix.propose(i);p.apply({});KT.touch(true);return p.desc}")
    ck('  sửa theo đề xuất: ghi kết chuyển cả quý', '2026-01-01_2026-03-31' in ev(KC) and 'quý 1/2026' in r, (r, ev(KC)))
    r = ev("()=>[KT.thuChot('2026-05').but.some(x=>x.kind==='kc'),KT.thuChot('2026-06').but.filter(x=>x.kind==='kc').map(x=>x.lab).join()]")
    ck('Chốt tháng 5 không đòi kết chuyển, chốt tháng 6 thì có quý 2', r[0] is False and 'quý 2/2026' in r[1], r)
    ev("()=>{KT.ui.sub.b34='but';KT.ui.go('chot34')}")
    cho()
    r = ev(
        "()=>{KT.ui.per={k:'month',y:2026,m:5,q:2};const o=document.querySelector('#page .b34');KT.ui.render();[...document.querySelectorAll('#page .b34 button, #page .b34 [data-a]')].forEach(x=>{if(/kết chuyển/.test(x.innerText))x.click()});return document.querySelector('#page').innerText}"
    )
    ck('  màn Chốt tháng nói rõ kết chuyển ghi ngày nào', '30/06/2026' in r, r[:400])
    ev("()=>{KT.autoRunAll()}")
    ck('Chạy tự động: chỉ ghi các quý đã đủ số liệu', len(ev(KC)) == 3, ev(KC))
    ev(
        "()=>{KT.S.journal.push({id:KT.newId(),ct:'TEST',ng:'2026-12-20',no:'6427',co:'1111',st:1000,dg:'Chi cuối năm'});KT.touch(true);KT.autoRunAll()}"
    )
    ck('  có số liệu tháng 12: ghi luôn quý 4', '2026-10-01_2026-12-31' in ev(KC), ev(KC))

    ev("()=>{KT.S.company.autoSync='1';KT.touch(true)}")
    r = ev("()=>[KT.auto.lines('auto-tndn:2026').some(l=>/^8211/.test(l.co)),KT.audit().some(i=>i.code==='K01')]")
    ck('  thuế TNDN cả năm ít hơn số tạm tính: kết chuyển Nợ 821 / Có 911 không bị báo ngược chiều', r == [True, False], r)

    # 3. sửa sổ sau khi đã kết chuyển quý, kỳ khóa sổ
    ev(
        "()=>{KT.S.journal.push({id:KT.newId(),ct:'BS1',ng:'2026-02-10',no:'6427',co:'1111',st:777000,dg:'Bổ sung tháng 2'});KT.touch(true);KT.ui.render()}"
    )
    cho(900)
    r = ev("()=>{const L=KT.compute(),x=L.mov('642','2026-01-01','2026-03-31');return Math.round(x.n-x.c)}")
    ck('Thêm chi phí tháng 2: bút toán kết chuyển quý 1 tự tính lại', r == 0 and not ev(LOI), (r, ev(LOI)))
    ev(MAU)
    ev("()=>{KT.S.lockedUntil='2026-02-28';KT.touch(true)}")
    doi('quy')
    r = ev(KC)
    ck(
        'Đã khóa sổ hết tháng 2: giữ hai tháng cũ, quý 1 chỉ kết chuyển phần còn lại',
        r[:2] == ['2026-01-01_2026-01-31', '2026-02-01_2026-02-28'] and '2026-01-01_2026-03-31' in r and ev(SO) == s0 and not ev(LOI),
        (r, ev(LOI)),
    )
    ev(MAU)
    ev("()=>{KT.S.lockedUntil='2026-06-30';KT.S.company.kyKC='quy';KT.touch(true)}")
    ev("()=>{KT.S.lockedUntil='';KT.auto.doiKyKC('quy');KT.S.lockedUntil='2026-06-30';KT.touch(true)}")
    doi('thang')
    r = ev(KC)
    ck(
        'Quý đã khóa, chuyển sang tháng: quý cũ giữ nguyên, từ tháng 7 ghi từng tháng',
        '2026-04-01_2026-06-30' in r and '2026-07-01_2026-07-31' in r and '2026-04-01_2026-04-30' not in r and not ev(LOI),
        (r, ev(LOI)),
    )

    # 4. kết chuyển tay, chốt kỳ, cài đặt
    ev(NAP, BANG)
    ev(
        "()=>{KT.S.company.kyKC='quy';KT.S.journal=KT.S.journal.filter(l=>!/^auto-kc/.test(l.tag||''));KT.touch(true);const r=KT.auto.ketChuyen('2026-03');r.lines.forEach(l=>KT.S.journal.push(Object.assign(l,{id:KT.newId(),tag:''})));KT.touch(true)}"
    )
    r = [x for x in ev(LOI) if '1/2026' in x or '03/2026' in x]
    ck('Kết chuyển tay cả quý 1: không báo lệch', not r, r)
    ev("()=>{const l=KT.S.journal.find(x=>/^KC26-03/.test(x.ct)&&/^642/.test(x.co));l.st-=1000;KT.touch(true)}")
    r = [x for x in ev(LOI) if x.startswith('K03')]
    ck('  sửa sai 1.000: báo đúng quý 1', len(r) == 1 and 'Quý 1/2026' in r[0], r)
    r = ev(
        "()=>{const m=KT.fill.missing();return m.out?m.out.filter(x=>/911/.test(x.grp||'')).map(x=>x.grp):JSON.stringify(m).slice(0,200)}"
    )
    ck('  Dò bút toán thiếu: nhóm theo quý', isinstance(r, list) and any('quý 1/2026' in x for x in r), r)
    ev(MAU)
    g.set_viewport_size({'width': 390, 'height': 800})
    ev("()=>KT.ui.go('ht',{ht:{t:'hachtoan'}})")
    cho()
    g.click('#page input[data-k=kyKC][value=nam]')
    cho(900)
    ck('Chọn ở Công ty và hệ thống cũng có tác dụng ngay', ev("()=>KT.S.company.kyKC") == 'nam' and ev(KC) == [])
    ck(
        '  kỳ tính giá thành chọn riêng, không đổi theo',
        ev("()=>KT.S.company.kySX") == 'thang' and '621, 622, 623, 627 phải hết số dư' in g.inner_text('#page'),
    )
    r = ev("()=>document.documentElement.scrollWidth<=innerWidth")
    ck('  không tràn ngang trên điện thoại', r)
    r = ev(
        "()=>{KT.S.company.kyKC='nam';KT.touch(true);KT.ui.per={k:'year',y:2026,m:12,q:4};const k=KT.ls.tinhKC(2026);const t=KT.ls.buoc(2026).find(x=>x.k==='cuoi');KT.ui.sub.lsY=2026;return [k.cho&&k.cho.ten,k.chua.length,t.xong]}"
    )
    ck('Làm sổ từ sổ phụ: bước cuối kỳ hiểu lựa chọn cả năm', r == ['năm 2026', 0, True], r)
    # 5. hết năm: ba cách kết chuyển cho cùng một số dư, đóng sổ sang năm sau như nhau
    N = """k=>{KT.setState(KT.buildDemo());KT.S.company.kyKC=k;KT.S.journal=KT.S.journal.filter(l=>!/^auto-kc/.test(l.tag||''));KT.S.journal.push({id:'z1',ct:'Z1',ng:'2026-12-15',no:'6427',co:'1111',st:500000,dg:'Chi phí tháng 12'});KT.touch(true);KT.autoRunAll('2026-12');for(let i=0;i<4;i++)if(!KT.autoResync().length)break;
      const L=KT.compute(),n=new Set(L.lines.filter(l=>/^auto-kc/.test(l.tag||'')).map(l=>l.tag)).size,du=['511','632','642','821','911','515','635'].map(a=>Math.round(L.bal(a,'2026-12-31'))),b=KT.rep.b01('2026-12-31').cur;KT.closeYear(2026,{lock:true,archive:true});KT.touch(true);const c=KT.rep.b01('2027-01-01').cur;return [n,du.every(x=>x===0),[b[280],b[440],b[420]],[c[280],c[440],c[420]]]}"""
    T, Q, Y = [ev(N, k) for k in ('thang', 'quy', 'nam')]
    ck(
        'Hết năm: 12 lần, 4 lần hay 1 lần đều hết số dư loại 5 đến 9',
        [T[0], Q[0], Y[0]] == [12, 4, 1] and T[1] and Q[1] and Y[1],
        (T, Q, Y),
    )
    ck('  báo cáo cuối năm và số dư chuyển sang năm sau giống hệt nhau', T[2:] == Q[2:] == Y[2:] and T[2] == T[3], (T, Q, Y))
    ck('Không có lỗi trang', not loi, loi)
print(f'{sum(kq)}/{len(kq)} đạt')
sys.exit(0 if all(kq) else 1)
