"""Mọi chỗ nhập đều nói giấy tờ lấy từ bên ngoài hay lập nội bộ, soạn được mẫu, và tờ đã lập gắn đúng chứng từ."""

import pathlib
from playwright.sync_api import sync_playwright
from mau_cong_ty_nho import BANG, sao_ke

F = pathlib.Path(__file__).resolve().parent.parent / 'KeToanPS.html'
kq = []


def ck(t, ok, ct=''):
    kq.append(bool(ok))
    print(('ĐẠT  ' if ok else 'HỎNG ') + t + ('' if ok else f'\n     phần mềm: {ct}'))


MOI = "()=>{const S=KT.newState();S.accounts=KT.defaultAccounts();S.company.name='CTY A';S.company.giamDoc='Nguyễn An';S.partners=[{code:'NCC1',name:'Công ty Bình Minh',type:'NCC'}];S.items=[{code:'H1',name:'Máy in',unit:'cái',tk:'156',giaMua:2e6,giaBan:3e6,thue:'10'}];KT.setState(S);KT.ui.sub={}}"
DEM = "()=>{const R=[...document.querySelectorAll('.g30')];return {n:R.length,nhan:R.filter(r=>/Bên ngoài cấp|Nội bộ lập|Hai bên ký|Tùy cách trả/.test(r.innerText)).length,soan:document.querySelectorAll('.g30 [data-a=mauin]').length,nhanDuoc:document.querySelectorAll('.g30 [data-a=hsnhan]').length,noi:/Sổ quản lý giấy tờ/.test(document.body.innerText)}}"


def du(t, r):
    ck(
        f'{t}: giấy nào cũng ghi nguồn, có nút soạn mẫu, nút ghi đã nhận, chỉ chỗ lưu',
        r['n'] > 0 and r['n'] == r['nhan'] and r['soan'] > 0 and r['nhanDuoc'] > 0 and r['noi'],
        r,
    )


def nhan(g, so, ng='10/06/2026'):
    g.fill('#n27so', so)
    g.fill('#n27ngay', ng)
    g.fill('#n27luu', 'Tủ 1')
    g.click('[data-a=n27ok][data-tt=xong]')
    g.wait_for_timeout(120)


with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--no-sandbox'])
    g = b.new_page(viewport={'width': 1360, 'height': 900})
    loi = []
    g.on('pageerror', lambda e: loi.append(str(e)))
    g.goto(f'file://{F}')
    g.wait_for_timeout(600)
    ev = g.evaluate
    # ---- lập chứng từ
    ev(MOI)
    ev("()=>{KT.ui.go('lap');KT.ui.act.lappick({dataset:{id:'mua_cp'}})}")
    g.wait_for_timeout(250)
    g.fill('#wz_ng', '10/06/2026')
    g.fill('#wz_dt', 'NCC1')
    g.fill('#wz_tien', '2000000')
    g.fill('#wz_dg', 'Thuê bảo trì')
    g.wait_for_timeout(200)
    du('Lập chứng từ', ev(DEM))
    g.locator('.g30 [data-a=hsnhan]').first.click()
    nhan(g, 'C26-9')
    r = [g.input_value('#wz_dg'), g.inner_text('.g30 >> nth=0'), g.locator('.g30 input').first.is_checked()]
    ck(
        'Ghi hóa đơn đã nhận giữa lúc nhập: ô đang gõ còn nguyên, giấy tự tích, hiện nơi lưu',
        r[0] == 'Thuê bảo trì' and 'C26-9' in r[1] and 'Tủ 1' in r[1] and r[2],
        r,
    )
    g.locator('[data-a=lapsave]').first.click()
    g.wait_for_timeout(250)
    r = ev('()=>{const h=KT.hs.ds()[0],l=KT.S.journal[0];return [h.ct===KT.vdk(l.ct,l.ng),KT.S.vdoc[h.ct].kem.find(k=>k.t===h.gt).ok]}')
    ck('Ghi sổ xong: giấy gắn đúng chứng từ, hồ sơ được đánh dấu', r == [True, True], r)
    # ---- nhập nhanh
    ev(MOI)
    ev("()=>{KT.ui.go('nn');KT.ui.act.nntab({dataset:{k:'MUA'}})}")
    du('Nhập nhanh', ev(DEM))
    ev("()=>KT.ui.act.nntab({dataset:{k:'BAN'}})")
    ck('Hóa đơn bán ra: nói đúng là lập trên phần mềm hóa đơn điện tử', 'phần mềm hóa đơn điện tử' in g.inner_text('.g30 >> nth=0'))
    ev("()=>KT.ui.act.nntab({dataset:{k:'MUA'}})")
    ev("()=>{Object.assign(KT.ui.nn,{ng:'2026-06-10',dt:'NCC1',lines:[{vt:'H1',sl:'2',gia:'',thue:''}]});KT.ui.render()}")
    g.locator('.g30 [data-a=mauin]').first.click()
    g.wait_for_timeout(120)
    r = g.inner_text('#s27giay')
    ck('Mẫu soạn từ nhập nhanh có sẵn tên người bán', 'Bình Minh' in r, r[:500])
    g.click('#modal [data-a=s27luu]:not([data-in])')
    g.wait_for_timeout(120)
    g.locator('.g30 [data-a=hsnhan]').first.click()
    nhan(g, 'C26-10')
    ck('Phiếu đang nhập còn nguyên', ev('()=>KT.ui.nn.dt+KT.ui.nn.lines[0].sl') == 'NCC12')
    g.click('[data-a=nnsave]')
    g.wait_for_timeout(200)
    r = ev(
        '()=>[KT.S.journal.length>1,KT.hs.ds().length,KT.hs.ds().every(h=>h.ct===KT.vdk(KT.S.journal[0].ct,KT.S.journal[0].ng)),KT.ui.nn.hs.length]'
    )
    ck('Ghi sổ: cả hai tờ gắn vào chứng từ, phiếu mới không dính tờ cũ', r == [True, 2, True, 0], r)
    # ---- nhập bảng PS
    ev(MOI)
    ev("()=>{KT.ui.go('ps');KT.ui.act.paste()}")
    g.fill('#impx', BANG)
    g.wait_for_timeout(450)
    g.click('#impnext')
    g.wait_for_timeout(200)
    ck(
        'Bước soát dòng: đếm giấy nội bộ và bên ngoài',
        'Giấy tờ bắt buộc của các dòng này' in g.inner_text('body') and 'nội bộ lập' in g.inner_text('body'),
    )
    ev('()=>{KT.ui.imp.step=3;KT.ui.imp.kcur=2;KT.ui.render()}')
    g.wait_for_timeout(120)
    r = ev(DEM)
    ck('Bước soát hồ sơ: ghi nguồn, có nút', r['n'] == r['nhan'] > 0 and r['nhanDuoc'] > 0 and r['noi'], r)
    g.locator('.g30 [data-a=hsnhan]').first.click()
    nhan(g, '109', '05/01/2026')
    ev("()=>{const R=KT.ui.impKem();KT.ui.imp.kcur=R.findIndex(r=>r.l.ct==='BN26-0006');KT.ui.render()}")
    g.wait_for_timeout(100)
    ck('Dòng khác không dính tờ của dòng trước', '109' not in ev("()=>[...document.querySelectorAll('.g30')].map(x=>x.innerText).join()"))
    g.click('#impgo')
    g.wait_for_timeout(300)
    r = ev('()=>{const h=KT.hs.ds()[0];return [h.ct,KT.S.vdoc[h.ct].kem.find(k=>k.t===h.gt).ok,KT.S.journal.some(l=>l._hs)]}')
    ck(
        'Ghi xong: hóa đơn gắn đúng chứng từ MH26-0003, không để lại dữ liệu thừa',
        'MH26' in r[0].upper() and r[1] is True and r[2] is False,
        r,
    )
    ck('Màn ghi xong báo còn thiếu bao nhiêu giấy nội bộ, bên ngoài', 'giấy phải xin bên ngoài' in g.inner_text('body'))
    # ---- sổ PS
    ev("()=>KT.ui.go('ps')")
    g.wait_for_timeout(200)
    g.locator('#psb tr[data-i] input[data-k=dg]').first.focus()
    ev(
        "()=>{KT.ui.psSel=KT.S.journal.findIndex(l=>l.ct==='BN26-0006');KT.ui.act.s30ps();document.querySelectorAll('#psnv details').forEach(d=>{d.open=true})}"
    )
    g.wait_for_timeout(100)
    du('Dòng ở Sổ PS', ev(DEM))
    r = g.inner_text('#psnvt')
    ck(
        'Thanh trên Sổ PS báo dòng đang chọn còn thiếu gì',
        'BN26-0006: còn ' in r
        and 'bên ngoài' in r
        and int(r.split('còn ')[1].split()[0]) == ev("()=>KT.giayCT(KT.vdk('BN26-0006','2026-04-28')).filter(d=>d.r&&!d.ok).length"),
        r,
    )
    g.locator('#psnv [data-a=mauin]').first.click()
    g.wait_for_timeout(120)
    g.click('#modal [data-a=s27luu]:not([data-in])')
    g.wait_for_timeout(150)
    r = ev("()=>[KT.hs.ds()[1].ct.includes('BN26'),document.querySelector('#psnv').innerText.includes(KT.hs.ds()[1].so)]")
    ck('Soạn từ Sổ PS: vào sổ, hiện số ngay ở dòng đó', r == [True, True], r)
    r = ev(
        "()=>{const j=KT.S.journal[KT.ui.psSel],k=KT.vdk(j.ct,j.ng);KT.S.vdoc[k]={kem:[{t:'Giấy khác',r:false,ok:true}]};KT.touch(true);KT.ui.psVe();const i=document.querySelector('#psnv input[data-i=psnvk]');i.checked=true;KT.ui.chg.psnvk(i);return KT.S.vdoc[k].kem.some(x=>x.t==='Giấy khác'&&x.ok)}"
    )
    ck('Tích một giấy không làm mất giấy khác đã có của chứng từ', r is True, r)
    # ---- sổ theo dõi chứng từ, sao kê
    ev(
        "()=>{KT.ui.per={k:'year',y:2026,m:12,q:4};KT.ui.go('ctu');KT.ui.act.ctsel({dataset:{id:KT.rep.dangKy('2026-01-01','2026-12-31').rows.find(r=>r.key==='BN26-0021').id}})}"
    )
    g.wait_for_timeout(200)
    r = ev(DEM)
    ck('Sổ theo dõi chứng từ: ghi nguồn, có nút, chỉ chỗ lưu', r['n'] == r['nhan'] > 0 and r['nhanDuoc'] > 0 and r['noi'], r)
    ev(MOI)
    ev("()=>{KT.ui.go('ps');KT.ui.act.paste()}")
    g.fill('#impx', sao_ke())
    g.wait_for_timeout(450)
    ev('()=>{KT.ui.imp.step=3;KT.ui.imp.kcur=0;KT.ui.render()}')
    g.wait_for_timeout(150)
    r = ev(DEM)
    ck('Nhập sao kê: từng dòng cũng ghi nguồn', r['n'] == r['nhan'] > 0 and r['nhanDuoc'] > 0, r)
    g.locator('.g30 [data-a=hsnhan]').first.click()
    nhan(g, 'SK01', '31/01/2026')
    g.click('#impgo')
    g.wait_for_timeout(300)
    r = ev('()=>[KT.hs.ds().length,!!KT.hs.ds()[0].ct,KT.S.journal.some(l=>l._hs)]')
    ck('Sao kê ghi xong: tờ đã nhận gắn vào chứng từ', r == [1, True, False], r)
    ev(MOI)
    g.set_viewport_size({'width': 390, 'height': 860})
    ev("()=>{KT.ui.go('lap');KT.ui.act.lappick({dataset:{id:'mua_cp'}})}")
    g.wait_for_timeout(200)
    r = ev('()=>document.documentElement.scrollWidth-innerWidth')
    ck('Màn hẹp 390px không tràn', r <= 1, r)
    ck('Không có lỗi trình duyệt', loi == [], loi)
print(f'{sum(kq)}/{len(kq)} đạt')
raise SystemExit(0 if all(kq) else 1)
