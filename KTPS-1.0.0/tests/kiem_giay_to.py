"""Giấy tờ: nguồn nội bộ hay bên ngoài, đủ mẫu, soạn và cấp số, sổ quản lý từng tờ."""

import pathlib
from playwright.sync_api import sync_playwright

F = pathlib.Path(__file__).resolve().parent.parent / 'KeToanPS.html'
kq = []


def ck(t, ok, ct=''):
    kq.append(bool(ok))
    print(('ĐẠT  ' if ok else 'HỎNG ') + t + ('' if ok else f'\n     phần mềm: {ct}'))


MOI = "()=>{const S=KT.newState();S.accounts=KT.defaultAccounts();S.company.name='CÔNG TY TNHH AN PHÚ';S.company.address='12 Trần Phú, Cần Thơ';S.company.mst='1801234567';S.company.giamDoc='Nguyễn An';S.journal=[{id:'a',ng:'2026-06-10',ct:'PC1',no:'6428',co:'1111',st:2000000,dg:'Tiếp khách công ty Hoa Sen'},{id:'b',ng:'2026-06-12',ct:'PC2',no:'6422',co:'331',st:9000000,dg:'Thuê tư vấn'}];KT.setState(S);KT.ui.per={k:'year',y:2026,m:12,q:4}}"
PL1 = (
    [f'0{i}-LĐTL' for i in range(1, 9)]
    + [f'0{i}-VT' for i in range(1, 8)]
    + ['01-BH', '02-BH']
    + [f'0{i}-TT' for i in range(1, 8)]
    + ['08a-TT', '08b-TT', '09-TT']
    + [f'0{i}-TSCĐ' for i in range(1, 7)]
)
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--no-sandbox'])
    g = b.new_page(viewport={'width': 1360, 'height': 900})
    loi = []
    g.on('pageerror', lambda e: loi.append(str(e)))
    g.on('console', lambda m: loi.append(m.text[:200]) if m.type == 'error' and 'ERR_' not in m.text else None)
    g.goto(f'file://{F}')
    g.wait_for_timeout(600)
    ev = g.evaluate
    ev(MOI)
    # ---- nguồn và mẫu
    r = ev(
        "()=>{const T=new Set();KT.SODO.filter(s=>s.kind).forEach(s=>KT.nvDocs(s.kind).forEach(d=>T.add(d.t)));const A=[...T].map(t=>[t,KT.nguon(t)]);return {n:A.length,ho:A.filter(x=>!x[1].co).map(x=>x[0]),tr:A.filter(x=>x[1].n!=='bn'&&!x[1].mau.length&&!x[1].noi).map(x=>x[0]),nb:A.filter(x=>/nb|hb/.test(x[1].n)&&!x[1].mau.length).map(x=>x[0]),sai:A.flatMap(x=>x[1].mau).filter(k=>!(KT.mau.M[k]||k==='P'||(k.startsWith('L:')&&KT.ui.html6.DOC[k.slice(2)])||(k.startsWith('R:')&&KT.ui.routes[k.slice(2)]))),noi:A.filter(x=>x[1].n==='bn'&&!x[1].noi).map(x=>x[0])}}"
    )
    ck(f"Mọi giấy tờ ({r['n']} loại) đều ghi rõ nguồn", r['n'] > 200 and not r['ho'], r['ho'])
    ck('Mọi giấy nội bộ và hai bên ký đều có mẫu', not r['nb'], r['nb'])
    ck('Mọi mẫu được trỏ tới đều mở được', not r['sai'], r['sai'])
    ck('Mọi giấy bên ngoài đều nói lấy ở đâu', not r['noi'], r['noi'])
    r = ev("()=>['Hóa đơn GTGT','Bảng chấm công','Hợp đồng lao động','Sổ phụ ngân hàng','Giấy đề nghị thanh toán'].map(t=>KT.nguon(t).n)")
    ck('Hóa đơn, sổ phụ: bên ngoài. Bảng công, đề nghị: nội bộ. Hợp đồng: hai bên', r == ['bn', 'nb', 'hb', 'bn', 'nb'], r)
    r = ev("()=>Object.values(KT.mau.M).map(m=>m.so).concat(KT.ui.NOI_KHAC27.map(x=>x[2])).filter(Boolean).join(' | ')")
    ck('Đủ 33 mẫu của Phụ lục I Thông tư 99', len(PL1) == 33 and all(x in r for x in PL1), [x for x in PL1 if x not in r])
    r = ev(
        "()=>Object.keys(KT.mau.M).map(k=>{const h=KT.mau.html(k,{so:'X26-009',lap:'2026-12-22'}),d=new DOMParser().parseFromString(h,'text/html').body.textContent,m=[];if(!d.includes('AN PHÚ'))m.push('tên');if(!d.includes('Trần Phú'))m.push('địa chỉ');if(!d.includes('X26-009'))m.push('số');if(!/22 tháng 12 năm 2026/.test(d))m.push('ngày');if(!/[Kk]ý|KÝ/.test(d))m.push('ký');if(/undefined|NaN|\\[object/.test(d))m.push('rác');return m.length?k+': '+m.join(','):''}).filter(Boolean)"
    )
    ck('Mọi mẫu có tên, địa chỉ, số, ngày, chỗ ký', not r, r)
    # ---- soạn từ dòng thiếu giấy
    ev("()=>{KT.ui.go('giayto26')}")
    g.wait_for_timeout(150)
    r = g.inner_text('.v26')
    ck(
        'Đếm riêng phần nội bộ và phần bên ngoài',
        'Công ty tự lập hoặc ký (' in r and 'Phải xin bên ngoài (' in r and 'bên ngoài' in r,
        r[:500],
    )
    g.click('[data-a=gtng][data-k=bn]')
    g.wait_for_timeout(80)
    g.locator('[data-a=gtmo]', has_text='PC1').click()
    g.wait_for_timeout(100)
    r = g.inner_text('.chitiet26')
    ck('Mở dòng thấy nguồn từng giấy', 'Nội bộ lập' in r and 'Bên ngoài cấp' in r, r[:600])
    nut = g.locator('.gt26 [data-a=mauin][data-gt]').first
    gt = nut.get_attribute('data-gt')
    nut.click()
    g.wait_for_timeout(200)
    so = g.input_value('#s27so')
    r = g.inner_text('#s27giay')
    ck('Soạn mẫu: có số, điền sẵn nội dung chứng từ', so.endswith('26-001') and 'Hoa Sen' in r and so in r, [so, r[:300]])
    ev(
        "()=>{window.__in='';KT.ui.printHtml=h=>{window.__in=h};const i=document.querySelector('#s27giay');i.insertAdjacentHTML('beforeend','<p>Khách: ông Bình</p><img src=x onerror=\"window.__hong=1\"><scr'+'ipt>1</scr'+'ipt>')}"
    )
    g.fill('#s27ngay', '20/12/2026')
    g.locator('#s27ngay').blur()
    g.click('#modal [data-in]')
    g.wait_for_timeout(200)
    r = ev(
        "()=>{const r=KT.hs.ds()[0];return [r.tt,r.lap,r.ct,r.gt,/ông Bình/.test(r.h),/onerror|<script|<img/.test(r.h),/ông Bình/.test(window.__in),/Ngày 20 tháng 12 năm 2026/.test(r.h)]}"
    )
    ck(
        'Lưu và in: vào sổ, chờ ký, giữ chữ đã gõ, đổi ngày trên giấy, bỏ mã lạ',
        r[0] == 'choky' and r[1] == '2026-12-20' and r[3] == gt and r[4:] == [True, False, True, True],
        r,
    )
    ck('Chờ ký thì chứng từ vẫn tính là thiếu giấy', not ev("t=>!!(KT.S.vdoc[KT.hs.ds()[0].ct]||{kem:[]}).kem.find(k=>k.t===t&&k.ok)", gt))
    ck('Dòng chứng từ hiện số tờ đã lập', so in g.inner_text('.chitiet26'))
    # ---- sổ quản lý
    g.click('[data-a=gttab][data-k=so]')
    g.wait_for_timeout(100)
    g.click('[data-a=s27xong]')
    g.wait_for_timeout(100)
    g.fill('#x27luu', 'Tủ 1')
    g.click('[data-a=s27xongok]')
    g.wait_for_timeout(100)
    KEM = "t=>{const r=KT.hs.ds()[0];return [r.tt,r.luu,!!KT.S.vdoc[r.ct].kem.find(k=>k.t===t&&k.ok)]}"
    r = ev(KEM, gt)
    ck('Ký đủ: hồ sơ chứng từ tự đánh dấu đã có', r == ['xong', 'Tủ 1', True], r)
    g.locator('[data-a=hsmo]').first.click()
    g.wait_for_timeout(100)
    ck('Tờ đã ký đủ thì khóa, không sửa', g.locator('#s27giay[contenteditable]').count() == 0 and g.locator('#s27so').is_disabled())
    ev("()=>KT.ui.closeModal()")
    g.click('[data-a=s27huy]')
    g.click('[data-a=s27huyok]')
    ck('Hủy phải có lý do', ev("()=>KT.hs.ds()[0].tt") == 'xong')
    g.fill('#h27', 'Ghi sai tên khách')
    g.click('[data-a=s27huyok]')
    g.wait_for_timeout(100)
    r = ev(KEM, gt)
    ck('Hủy: hồ sơ chứng từ bỏ dấu', r[0] == 'huy' and r[2] is False, r)
    r = ev("()=>{const r=KT.hs.ds()[0];return KT.hs.soMoi(r.mau,'2026')}")
    ck('Tờ hủy giữ số, tờ sau lấy số tiếp', r == so[:-1] + '2', r)
    ev("()=>KT.ui.act.undo?KT.ui.act.undo():KT.undo()")
    g.wait_for_timeout(150)
    ck('Hoàn tác trả lại tờ vừa hủy', ev("()=>KT.hs.ds()[0].tt") == 'xong')
    # ---- giấy bên ngoài
    ev("()=>KT.ui.act.hsnhan({dataset:{d:KT.hs.ds()[0].ct,t:'Hóa đơn GTGT'}})")
    g.fill('#n27so', 'C26TNH-90')
    g.click('[data-a=n27ok][data-tt=xong]')
    ck('Giấy bên ngoài phải có ngày', ev("()=>KT.hs.ds().length") == 1)
    g.fill('#n27ngay', '10/06/2026')
    g.fill('#n27dt', 'Nhà hàng Sông Hậu')
    g.fill('#n27luu', 'Tủ 2')
    g.click('[data-a=n27ok][data-tt=xong]')
    g.wait_for_timeout(120)
    r = ev("()=>{const r=KT.hs.ds()[1];return [r.n,r.tt,r.so,r.lap,r.luu,r.ban]}")
    ck('Ghi giấy bên ngoài đã nhận', r == ['bn', 'xong', 'C26TNH-90', '2026-06-10', 'Tủ 2', 'Bản gốc'], r)
    r = ev("()=>[KT.hs.han(KT.hs.ds()[1]),KT.hs.han({lap:'2026-05-01',mau:'',ct:''})]")
    ck('Hạn lưu 10 năm với chứng từ ghi sổ, 5 năm giấy quản lý', r == ['2036-12-31', '2031-12-31'], r)
    r = ev("()=>KT.hs.hanChu({ten:'Hợp đồng lao động',lap:'2026-05-01',mau:'hdld'})")
    ck('Hợp đồng: hạn lưu đếm từ khi hết hiệu lực', 'hết hiệu lực' in r, r)
    ev(
        "()=>{const h=KT.hs;h.them({mau:'tiep_khach',so:'ZZ26-001',lap:'2026-12-01',x:{}}).tao='2026-01-01';h.them({mau:'tiep_khach',so:'ZZ26-004',lap:'2026-12-01',x:{}});KT.ui.render()}"
    )
    r = g.inner_text('.v26')
    ck('Báo tờ treo quá 7 ngày và số bị nhảy', 'ZZ26-002' in r and 'quá 7 ngày' in r, r[:500])
    r = ev("()=>KT.ks.chot(2026).filter(x=>/ký, lưu đủ/.test(x.t)).map(x=>x.kq)")
    ck('Kiểm soát nội bộ có chốt giấy tờ treo', r == ['can'], r)
    g.locator('#s27tim').press_sequentially('song hau')
    g.wait_for_timeout(100)
    ck(
        'Tìm không dấu trong sổ, gõ liền không mất con trỏ',
        g.locator('.doc26 tbody tr').count() == 1 and g.input_value('#s27tim') == 'song hau',
        g.locator('.doc26 tbody tr').count(),
    )
    ev("()=>{KT.ui.sub.s27.q='';KT.ui.render()}")
    r = ev(
        "()=>{const id='PC2|2026-06-12';KT.gt.co(id,'-',false);const t=KT.S.vdoc[id].kem[1].t;KT.gt.co(id,t,true);const r=KT.hs.them({mau:'de_nghi_tt',ct:id,gt:t});KT.hs.doi(r,'choky');KT.hs.doi(r,'huy');return KT.S.vdoc[id].kem[1].ok}"
    )
    ck('Dấu người dùng tự đánh không bị gỡ khi hủy một tờ nháp', r is True, r)
    r = ev("()=>{const s=JSON.parse(JSON.stringify(KT.S));KT.setState(s);return KT.hs.ds().length}")
    ck('Lưu và mở lại vẫn đủ sổ', r == 5, r)
    # ---- soạn lúc đang nhập
    ev("()=>{KT.ui.go('lap');KT.ui.act.lappick({dataset:{id:'mua_cp'}})}")
    g.wait_for_timeout(200)
    g.fill('#wz_ng', '10/07/2026')
    g.fill('#wz_tien', '2000000')
    g.fill('#wz_dt', 'Điện máy Cần Thơ')
    g.fill('#wz_dg', 'Thuê bảo trì máy lạnh')
    g.wait_for_timeout(200)
    n0 = ev("()=>[KT.hs.ds().length,KT.S.journal.length]")
    g.locator('#wzdoc [data-a=mauin]').first.click()
    g.wait_for_timeout(200)
    g.click('#modal [data-a=s27luu]:not([data-in])')
    g.wait_for_timeout(100)
    ck('Lưu nháp giữa lúc nhập: ô đang nhập còn nguyên', g.input_value('#wz_dg') == 'Thuê bảo trì máy lạnh')
    g.locator('[data-a=lapsave],[data-a=wzsave]').first.click()
    g.wait_for_timeout(300)
    r = ev("([a,b])=>{const r=KT.hs.ds()[a],l=KT.S.journal[b];return [r&&r.ct,l&&l.ct+'|'+KT.d.parse(l.ng)]}", n0)
    ck('Ghi sổ xong thì tờ nháp gắn đúng chứng từ', r[0] and r[0] == r[1], r)
    for w in (1360, 390):
        g.set_viewport_size({'width': w, 'height': 860})
        for t in ('thieu', 'so', 'mau', 'tra'):
            ev("t=>{KT.ui.go('giayto26');KT.ui.act.gttab({dataset:{k:t}})}", t)
            g.wait_for_timeout(120)
            r = ev(
                "()=>{const v=document.querySelector('.v26');return [v.innerText.length,document.documentElement.scrollWidth-innerWidth,/undefined|NaN|\\[object/.test(v.innerText)]}"
            )
            ck(f'Thẻ {t} ở {w}px', r[0] > 60 and r[1] <= 1 and not r[2], r)
    ck('Không có lỗi trình duyệt', loi == [], loi)
print(f'{sum(kq)}/{len(kq)} đạt')
raise SystemExit(0 if all(kq) else 1)
