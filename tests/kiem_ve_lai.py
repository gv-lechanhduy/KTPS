"""Sửa ở một chỗ thì mọi chỗ khác đang hiện phải đổi theo; bấm nút, phím Tab, chỗ cuộn không bị mất khi vẽ lại.
Dùng bảng mẫu của công ty nhỏ, thao tác bằng chuột và bàn phím thật. Chạy: python3 kiem_ve_lai.py"""

import os
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mau_cong_ty_nho as C

F = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'KeToanPS.html')
kq = []


def ck(t, ok, ct=''):
    kq.append(bool(ok))
    print(('ĐẠT  ' if ok else 'HỎNG ') + t)
    if not ok:
        print('     phần mềm:', ct)


NAP = """R=>{KT.setState(KT.newState());const S=KT.S;S.accounts=S.accounts&&S.accounts.length?S.accounts:KT.defaultAccounts();S.company.name='CTY AN PHU';S.company.giamDoc='Trần Bình';
S.journal=R.filter(r=>r[0]).map((r,i)=>({id:'m'+i,ng:'20'+r[0].slice(6)+'-'+r[0].slice(3,5)+'-'+r[0].slice(0,2),ct:r[1],dg:r[2],no:r[3],co:r[4],st:r[5]}));KT.touch(true);
KT.ui.sub={};KT.ui.per={k:'month',y:2026,m:9,q:3};KT.ui.locPs();KT.ui.ps.only='';KT.ui.go('ps')}"""
# chữ, ô nhập, nhãn màu của phần đang hiện, bỏ khung nổi
CHUP = r"""()=>{const o=[];const di=e=>{for(const c of e.childNodes){if(c.nodeType===3){const t=c.textContent.trim();if(t)o.push(t);continue}
if(c.nodeType!==1||c.matches('.modal-bg,.toast,script,style,datalist,.ngan35,[hidden],#psnvt,.save,.savelbl'))continue;if(c.matches('input,select,textarea')){o.push('['+(c.type==='checkbox'?c.checked:c.value)+']');continue}di(c)}};
di(document.body);return o.filter(x=>!/Hoàn tác|Vừa xem|Quay lại|^Lưu|Lần cuối|^\d\d:\d\d/.test(x)).join('|')}"""

with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    g = b.new_page(viewport={'width': 1560, 'height': 720})
    loi = []
    g.on('pageerror', lambda e: loi.append(str(e)))
    ev = g.evaluate
    g.goto('file://' + os.path.abspath(F))
    g.wait_for_function('()=>window.KT&&KT.ui&&KT.S&&KT.giayCT')

    def nhu_ve_lai(ten):
        g.wait_for_timeout(60)
        a = ev(CHUP)
        ev('()=>KT.ui.render()')
        c = ev(CHUP)
        i = next((k for k, (x, y) in enumerate(zip(a, c)) if x != y), min(len(a), len(c)))
        ck(ten, a == c, a[max(0, i - 80) : i + 80] + '  ==>  ' + c[max(0, i - 80) : i + 80])

    # ---------- 1. tích “Đã có” ở ngăn bên phải
    ev(NAP, C.D)
    O = lambda ct: ev(
        "ct=>{const t=[...document.querySelectorAll('#psb tr')].find(r=>r.querySelector('[data-k=ct]').value===ct),b=t&&t.querySelector('.ct35 b');return b?b.textContent+' '+b.className:''}",
        ct,
    )
    mo = lambda ct: ev(
        "ct=>[...document.querySelectorAll('#psb tr')].find(r=>r.querySelector('[data-k=ct]').value===ct).querySelector('.ct35').click()",
        ct,
    )
    thieu = lambda: ev("()=>parseInt(document.querySelector('#psthieu').textContent)||0")
    t0 = thieu()
    ck('Bảng lương ghi chung với bảo hiểm: hai giấy bắt buộc cho cả chứng từ', O('BL26-09') == '0/2 thieu', O('BL26-09'))
    mo('BL26-09')
    ck(
        'Ngăn bên phải nói đúng việc, không phải “Bút toán khác”',
        'Bút toán khác' not in g.inner_text('#psnv') and 'lương' in g.inner_text('#psnv').lower(),
    )
    g.locator('#psnv input[data-i=psnvk]').nth(0).click()
    ck('Tích một giấy: cột ngoài bảng đổi ngay', O('BL26-09') == '1/2 thieu', O('BL26-09'))
    g.locator('#psnv input[data-i=psnvk]').nth(1).click()
    ck('Tích đủ: cột ngoài báo đủ, số chứng từ thiếu giảm một', O('BL26-09') == '2/2 du' and thieu() == t0 - 1, (O('BL26-09'), t0, thieu()))
    ck('  ngăn bên phải cũng ghi đủ', 'Bắt buộc đủ' in g.inner_text('#psnv').replace('\n', ' '), g.inner_text('#psnv')[:300])
    ck('  dòng tóm tắt dưới bảng cũng ghi đủ', 'đủ giấy bắt buộc' in g.inner_text('#psnvt'), g.inner_text('#psnvt'))
    nhu_ve_lai('  phần đang thấy giống hệt khi vẽ lại từ đầu')
    r = ev(
        "()=>{const x=KT.rep.dangKy('2026-09-30','2026-09-30').rows.find(r=>r.key==='BL26-09'),y=KT.gt.ds('2026-09-30','2026-09-30').find(r=>r.key==='BL26-09');return [x.goc,x.kem.filter(k=>k.r&&k.ok).length,y.thieu.length]}"
    )
    ck('  Sổ đăng ký chứng từ, Giấy tờ chứng minh cùng một số', r == [True, 2, 0], r)
    g.locator('#psnv input[data-i=psnvk]').nth(0).click()
    ck('Bỏ tích: cột ngoài trở lại thiếu', O('BL26-09') == '1/2 thieu' and thieu() == t0, O('BL26-09'))
    ev('()=>{KT.undo();KT.ui.render()}')
    ck('Hoàn tác một lần: đủ trở lại', O('BL26-09') == '2/2 du', O('BL26-09'))

    # ---------- 2. đang lọc “còn thiếu”: dòng vừa đủ vẫn đứng yên để làm tiếp
    ev("()=>{KT.ui.ps.only='thieu';KT.ui.ps.page=null;KT.ui.render()}")
    ck('Lọc còn thiếu: hiện cả chứng từ, không hiện lẻ dòng bảo hiểm', O('BL26-10') == '0/2 thieu' and O('BL26-09') == '', O('BL26-10'))
    mo('BL26-10')
    g.locator('#psnv input[data-i=psnvk]').nth(0).click()
    g.locator('#psnv input[data-i=psnvk]').nth(1).click()
    ck('  tích đủ thì ghi 2/2, dòng chưa biến mất', O('BL26-10') == '2/2 du', O('BL26-10'))
    ev("()=>{KT.ui.ps.only='';KT.ui.render()}")

    # ---------- 3. đánh dấu từ nơi khác
    ev("()=>{KT.ui.per={k:'month',y:2026,m:8,q:3};KT.ui.go('ctu')}")
    g.locator('[data-c=vdoc][data-k=goc][data-id^="BL26-08"]').click()
    ck(
        'Tích “đã có gốc” ở Sổ đăng ký: nút hồ sơ cùng hàng hết thiếu',
        'thiếu' not in g.locator('[data-a=kemopen][data-id^="BL26-08"]').inner_text(),
    )
    ev("()=>KT.ui.go('ps')")
    ck('  sang Sổ PS cũng đủ', O('BL26-08') == '2/2 du', O('BL26-08'))
    ev("()=>{KT.ui.per={k:'month',y:2026,m:9,q:3};KT.ui.go('ctu')}")
    g.locator('[data-a=kemopen][data-id^="BN26-0012"]').click()
    for i in range(3):
        g.locator('#modal input[data-i=kemchk]').nth(i).click()
    r = ev(
        "()=>[...document.querySelectorAll('#modal .g30')].filter(x=>x.querySelector('input').checked!==!!x.querySelector('.pill.ok:not([style])')).length"
    )
    ck('Cửa sổ hồ sơ: ô nào tích thì nhãn “Đã có” hiện ngay ô đó', r == 0 and g.locator('#modal input:checked').count() == 3, r)
    ck('  bảng phía sau đổi theo', 'thiếu' not in g.locator('[data-a=kemopen][data-id^="BN26-0012"]').inner_text())
    g.locator('#modal [data-a=close]').last.click()
    r = ev(
        "()=>{const id=KT.vdk('BN26-0013','2026-10-09'),t=KT.giayCT(id).filter(x=>x.r).map(x=>x.t);const h=t.map(x=>KT.hs.them({ten:x,gt:x,ct:id}));h.forEach(x=>KT.hs.doi(x,'xong'));KT.touch(true);return [KT.duGiay(id),KT.S.vdoc[id].kem.filter(k=>k.r&&k.ok).length]}"
    )
    ck('Ghi nhận ba tờ cùng lúc trong sổ quản lý: đủ cả ba, không tờ nào bị mất dấu', r == [True, 3], r)
    r = ev(
        "()=>{const id=KT.vdk('BN26-0013','2026-10-09'),t=KT.giayCT(id).find(x=>x.r).t;return [!!KT.datGiay(id,t,false),(KT.touch(true),KT.giayCT(id).find(x=>x.t===t).ok)]}"
    )
    ck('  tờ đã vào sổ quản lý thì không bỏ dấu lén được, có báo lý do', r == [True, True], r)

    # ---------- 4. đổi số, đổi ngày chứng từ: dấu “đã có” đi theo
    ev("()=>{KT.ui.per={k:'month',y:2026,m:9,q:3};KT.ui.go('ps')}")
    ev("()=>{KT.S.journal.forEach(l=>{if(l.ct==='BL26-09')l.ct='BL26-9A'});KT.touch(true);KT.ui.render()}")
    ck(
        'Đổi số chứng từ: giữ nguyên giấy đã có',
        O('BL26-9A') == '2/2 du' and not ev("()=>Object.keys(KT.S.vdoc).some(k=>k.startsWith('BL26-09|'))"),
        O('BL26-9A'),
    )
    ev("()=>{KT.S.journal.forEach(l=>{if(l.ct==='BL26-9A')l.ng='2026-09-29'});KT.touch(true);KT.ui.render()}")
    ck('Đổi ngày chứng từ: giữ nguyên giấy đã có', O('BL26-9A') == '2/2 du', O('BL26-9A'))

    # ---------- 5. sửa ngay trong bảng Sổ PS
    g.locator('#psb tr [data-k=no]').first.fill('9999')
    g.keyboard.press('Tab')
    nhu_ve_lai('Sửa tài khoản trong bảng: cột chứng từ, số lỗi ở menu, tổng đều đổi theo')

    # ---------- 6. bấm nút, phím Tab, chỗ cuộn
    ev(NAP, C.D)
    ev("()=>{KT.ui.sub.l28={tab:'phieu'};KT.ui.go('luong28')}")
    g.click('[data-c=l28tt][data-k=chucDanh]')
    g.keyboard.type('Giám đốc')
    h = g.locator('[data-a=l28inhet]').bounding_box()
    g.mouse.click(h['x'] + 8, h['y'] + 8)
    g.wait_for_timeout(500)
    r = [g.locator('#modal').count(), ev('()=>KT.S.employees[0]&&KT.S.employees[0].chucDanh')]
    ck('Gõ xong bấm thẳng vào nút: nút chạy ngay, chữ vừa gõ được lưu', r == [1, 'Giám đốc'], r)
    ev('()=>KT.ui.closeModal()')
    g.click('[data-c=l28tt][data-k=mst]')
    g.keyboard.type('0123456789')
    g.keyboard.press('Tab')
    g.wait_for_timeout(120)
    r = ev('()=>[document.activeElement.dataset.k,KT.S.employees[0].mst]')
    ck('Nhấn Tab: sang ô kế, không rơi con trỏ', r == ['soBHXH', '0123456789'], r)
    ev("()=>{KT.ui.per={k:'year',y:2026,m:9,q:3};KT.ui.go('ctu')}")
    g.wait_for_timeout(100)
    r = ev(
        "()=>{const c=()=>[...document.querySelectorAll('#page .tw')].find(e=>e.scrollHeight>e.clientHeight+300);c().scrollTop=260;const i=[...c().querySelectorAll('[data-k=goc]')].find(x=>x.getBoundingClientRect().top>c().getBoundingClientRect().top+90);i.click();return c().scrollTop}"
    )
    ck('Tích ở giữa bảng dài: bảng không nhảy về đầu', r == 260, r)

    # ---------- 7. thông tin công ty, vốn, phụ cấp
    ev("()=>KT.ui.go('ht')")
    g.fill('[data-c=co][data-k=name]', 'CÔNG TY MINH LONG')
    g.keyboard.press('Tab')
    g.wait_for_timeout(100)
    ck('Đổi tên công ty: tên ở góc trái đổi theo', 'MINH LONG' in g.inner_text('.side'), g.inner_text('.side')[:80])
    nhu_ve_lai('  mức hoàn thiện hồ sơ cũng đổi theo')
    ev("()=>KT.ui.go('vongop')")
    g.fill('[data-c=co][data-k=vonDieuLe]', '500000000')
    g.keyboard.press('Tab')
    nhu_ve_lai('Sửa vốn điều lệ: thẻ còn phải góp đổi theo')
    ev("()=>KT.ui.go('phanloai')")
    g.fill('[data-c=pcdef][data-l=xang][data-k=tran]', '500000')
    g.keyboard.press('Tab')
    g.wait_for_timeout(100)
    r = ev("()=>['thue','tran'].map(k=>document.querySelector('[data-c=pcdef][data-l=xang][data-k='+k+']').value)")
    ck('Gõ mức miễn thuế của phụ cấp: số không mất, tự chọn “Miễn đến mức”', r == ['tran', '500.000'], r)
    r = ev(
        "()=>{KT.ui.go('ht');const p=document.querySelector('#page');p.insertAdjacentHTML('beforeend','<input id=thuGo>');document.querySelector('#thuGo').value='đang gõ';const e=document.querySelector('[data-c=co][data-k=mst]');e.value='0312345678';e.dispatchEvent(new Event('change',{bubbles:true}));return KT.S.company.mst}"
    )
    ck('Ô chưa lưu ở biểu mẫu khác không làm hỏng việc vẽ lại', r == '0312345678', r)

    # ---------- 8. nhận đúng việc cho các cặp tài khoản hay gặp
    CAP = {
        '1111/5111': 'ban_hang', '6421/3383': 'trich_bh', '1541/331': 'mua_cp', '1131/1111': 'rut_nop', '1541/3341': 'luong_ht',
        '331/131': 't_bu_tru', '6421/335': 't_trich_truoc', '1541/622': 't_gia_thanh', '1561/3333': 't_nhap_khau', '1121/1331': 't_hoan_thue',
        '6422/2293': 't_du_phong', '3387/5113': 't_dt_chua', '131/1121': 't_hoan_khach', '1121/331': 't_ncc_hoan', '2111/2412': 't_ts_dung',
        '4131/515': 't_ty_gia', '1121/3383': 'x_om_dau', '33311/1331': 't_khau_tru',
    }  # fmt: skip
    r = ev("L=>L.map(c=>{const [no,co]=c.split('/');return KT.nvClassify({no,co,st:1e6,dg:'',hd:'12'})})", list(CAP))
    ck('Các nghiệp vụ hay gặp không rơi vào “Bút toán khác”', r == list(CAP.values()), [x for x in zip(CAP, r) if CAP[x[0]] != x[1]])
    r = ev("()=>Object.keys(KT.NV).flatMap(k=>KT.NV[k].docs.map(d=>KT.nguon(d.t).co?0:k+': '+d.t)).filter(Boolean)")
    ck('Giấy nào cũng nói rõ lấy từ đâu', not r, r[:5])

    # ---------- 9. quét ô tích, ô chọn của các màn chính: thấy gì phải giống vẽ lại
    r = ev(
        'async()=>{const U=KT.ui,goc=JSON.stringify(KT.S),out=[],chup=('
        + CHUP
        + """),S='#page input[type=checkbox][data-c],#page select[data-c],#page input[type=checkbox][data-i]';
        for(const m of ['ctu','giayto26','dm_nv','dm_dt','luong','luong28','chamcong','ht','vongop','chk','hoadon','khoaso','gtgt','tudong']){if(!U.routes[m])continue;U.per={k:'month',y:2026,m:9,q:3};U.go(m);
        const L=[...new Set([...document.querySelectorAll(S)].map(e=>e.dataset.c+'|'+e.dataset.i+'|'+(e.dataset.k||'')))].slice(0,14);
        for(const k of L){KT.setState(JSON.parse(goc));U.sub={};U.per={k:'month',y:2026,m:9,q:3};U.go(m);const e=[...document.querySelectorAll(S)].find(x=>x.dataset.c+'|'+x.dataset.i+'|'+(x.dataset.k||'')===k);if(!e||e.disabled)continue;
        if(e.type==='checkbox')e.checked=!e.checked;else{const o=[...e.options].find(x=>x.value!==e.value&&!x.disabled);if(!o)continue;e.value=o.value}
        e.dispatchEvent(new Event(e.dataset.c?'change':'input',{bubbles:true}));await new Promise(s=>setTimeout(s,8));const a=chup();U.render();if(a!==chup())out.push(m+' '+k)}}
        KT.setState(JSON.parse(goc));U.sub={};return out}"""
    )
    ck('Quét các màn chính: không ô nào đổi mà màn hình đứng yên', not r, r)
    ck('Không lỗi khi chạy', not loi, loi[:3])
    b.close()
print(f'\n{sum(kq)}/{len(kq)} đạt')
sys.exit(0 if all(kq) else 1)
