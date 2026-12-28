"""Thử bán lẻ, máy tính tiền: đọc bảng kê, ghi gộp theo ngày và cửa hàng, nhận lại file, hóa đơn không mã, thuế, đối chiếu, lãi lỗ cửa hàng. Chạy: python3 kiem_ban_le.py"""

import os
import random
import sys
from playwright.sync_api import sync_playwright

F = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'KeToanPS.html')
kq = []


def ck(t, ok, ct=''):
    kq.append(bool(ok))
    print(('ĐẠT  ' if ok else 'HỎNG ') + t + ('' if ok else f'\n     phần mềm: {str(ct)[:1200]}'))


DAU = 'Ký hiệu hóa đơn\tSố hóa đơn\tNgày lập\tMST người mua\tTên người mua\tTổng tiền chưa thuế\tTổng tiền thuế\tTổng tiền thanh toán\tHình thức thanh toán\tCửa hàng\tTrạng thái hóa đơn'


def quan(kh, ch, thang, ngay, moi, hat, bo=(), thue=0.08):
    """bảng kê của một quán: mỗi ngày `moi` hóa đơn, số chạy liên tục; trả (dòng, tổng tự cộng)"""
    r, ds, t = random.Random(hat), [], {'n': 0, 'ck': 0, 'th': 0, 'tm': 0, 'nh': 0, 'app': 0}
    so = 0
    for d in range(1, ngay + 1):
        for _ in range(moi):
            so += 1
            c, h = r.randint(30, 900) * 1000, r.choice(['Tiền mặt', 'Chuyển khoản', 'Quẹt thẻ', 'GrabFood'])
            v, huy = round(c * thue), so in bo
            ds.append(f'{kh}\t{so}\t{d:02d}/{thang:02d}/2026\t\tKhách lẻ\t{c}\t{v}\t{c + v}\t{h}\t{ch}\t{"Hóa đơn đã bị hủy" if huy else "Hóa đơn mới"}')
            if not huy:
                t['n'] += 1
                t['ck'] += c
                t['th'] += v
                t[{'Tiền mặt': 'tm', 'GrabFood': 'app'}.get(h, 'nh')] += c + v
    return ds, t


MOI = """cty=>{const S=KT.newState();S.accounts=KT.defaultAccounts();Object.assign(S.company,{name:'CÔNG TY TNHH ĂN NGON',mst:'0312345678',loaiHinh:'DV',giamDoc:'Trần An',vonDieuLe:1e9},cty||{});
S.opening=[{tk:'1121',no:1e9,co:0},{tk:'4111',no:0,co:1e9}];KT.setState(S);KT.touch(true);KT.bl.bo();KT.ui.sub={};KT.ui.per={k:'month',y:2026,m:8,q:3};KT.ui.go('maytt')}"""
SO = "([tk,a,b])=>{const m=KT.compute().mov(tk,a,b);return [m.n,m.c]}"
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

    def dan(ds):
        g.click('#page [data-a=dan90]')
        g.fill('#dan90', '\n'.join([DAU] + ds))
        g.click('[data-a=dan90ok]')
        cho(500)

    # 1. hai quán, ba ngày, ký hiệu K (không có mã)
    A, ta = quan('1K26MAA', 'Quán Lê Lợi', 8, 3, 40, 1, bo=(5, 41))
    B, tb = quan('1K26MAB', 'Quán Hai Bà Trưng', 8, 3, 25, 2)
    tong = {k: ta[k] + tb[k] for k in ta}
    ck('Đọc ký hiệu: K là không có mã, C là có mã, M là máy tính tiền', ev("()=>['1K26MAA','C26MAB','1C26TAA','x'].map(k=>{const q=KT.bl.kyHieu(k);return q&&[q.coMa,q.may,q.nam]})") == [[False, True, 2026], [True, True, 2026], [True, False, 2026], None])
    ev(MOI, {})
    dan(A + B)
    t = g.inner_text('#page')
    ck('Dán bảng kê: hiện số hóa đơn, sẽ ghi 6 chứng từ (3 ngày × 2 quán)', f"{tong['n']}" in t and 'Ghi sổ 6 chứng từ' in t, t[:600])
    g.click('[data-a=chtat90]')
    cho()
    g.click('[data-a=ghi90]')
    cho(1500)
    r = [ev(SO, [x, '2026-08-01', '2026-08-31']) for x in ('5113', '3331', '1111')]
    ck('Doanh thu, thuế, tiền mặt trên sổ bằng số tự cộng từ bảng kê', [r[0][1], r[1][1], r[2][0]] == [tong['ck'], tong['th'], tong['tm']], (r, tong))
    r = ev("()=>['QUET','GRABFOOD'].map(k=>KT.S.journal.filter(l=>l.dt===k&&l.no==='131').reduce((s,l)=>s+l.st,0))")
    ck('  chuyển khoản, thẻ và GrabFood treo riêng ở 131', r == [tong['nh'], tong['app']], (r, tong))
    r = ev("()=>[KT.S.journal.length,[...KT.bl.daGhi().values()].map(g=>[g.ng,g.ch,g.tu,g.den,g.n,g.bo.length])]")
    ck('  195 hóa đơn chỉ thành 36 dòng sổ; giữ dải số và tờ hủy', r[0] == 36 and r[1][0] == ['2026-08-01', 'CH01', 1, 40, 39, 1] and r[1][5] == ['2026-08-03', 'CH02', 51, 75, 25, 0], r)
    ck('  không phát sinh cảnh báo sai', ev("()=>KT.compute().issues.concat(KT.audit()).filter(i=>i.sev!=='info').map(i=>i.code+' '+i.msg)") == [], ev("()=>KT.compute().issues.concat(KT.audit()).filter(i=>i.sev!=='info').map(i=>i.code+' '+i.msg)"))
    c = ev("()=>{const v=KT.tax.vatSeries('2026-08-31').pop().v;return [v[32],v[33]]}")
    ck('  tờ khai 01/GTGT: doanh thu 8% và thuế đầu ra khớp', c == [tong['ck'], tong['th']], (c, tong))

    # 2. nhận lại, nhận thêm
    n = ev('()=>KT.S.journal.length')
    g.click('[data-a=tab90][data-k=nhan]')
    dan(A + B)
    ck('Đưa lại đúng file cũ: báo sẽ thay', 'được thay' in g.inner_text('#page'))
    g.click('[data-a=ghi90]')
    cho(1200)
    ck('  không cộng thêm lần nào', ev('()=>KT.S.journal.filter(l=>!l.tag).length') == n and ev(SO, ['5113', '2026-08-01', '2026-08-31'])[1] == tong['ck'])
    C, tc = quan('1K26MAA', 'Quán Lê Lợi', 8, 4, 40, 1, bo=(5, 41))
    g.click('[data-a=tab90][data-k=nhan]')
    dan([x for x in C if x.split('\t')[2] == '03/08/2026'][20:] + [x for x in C if x.split('\t')[2] == '04/08/2026'])
    t = g.inner_text('#page')
    ck('File gối đầu: 20 hóa đơn đã có thì bỏ qua, chỉ ghi ngày mới', '20 hóa đơn đã có trong sổ' in t and 'Ghi sổ 1 chứng từ' in t, t[-900:])
    g.click('[data-a=ghi90]')
    cho(1200)
    ck('  tổng doanh thu quán 1 bằng 4 ngày', ev("()=>KT.compute().lines.filter(l=>l.dh==='CH01'&&/^511/.test(l.co)).reduce((s,l)=>s+l.amt,0)") == tc['ck'])

    # 3. điều cần xem
    ev(MOI, {})
    D, _ = quan('1K26MAC', 'Quán 3', 9, 1, 12, 3)
    D = [x for x in D if x.split('\t')[1] not in ('4', '5', '9')]
    D[0] = D[0].replace('Hóa đơn mới', 'Hóa đơn điều chỉnh')
    D[1] = D[1].replace('1K26MAC', '1K25MAC')
    D = [x.replace('Tiền mặt', 'TM/CK') for x in D]
    dan(D + ['1C26TAA\t99\t01/09/2026\t0301111111\tCông ty Khách\t1000000\t80000\t1080000\tCK\tQuán 3\tHóa đơn mới'])
    t = g.inner_text('#page')
    ck('Chỉ ra số bị thiếu, tờ điều chỉnh, năm trong ký hiệu sai', all(x in t for x in ('thiếu 4 số (2, 4–5, 9)', 'hóa đơn thay thế', 'khác năm lập')), t[-1500:])
    ck('Cách trả “TM/CK” chưa rõ thì chưa cho ghi', g.locator('[data-a=ghi90]').is_disabled() and 'chưa rõ khách trả bằng gì' in t)
    g.select_option('[data-c=tra90][data-t="TM/CK"]', 'tm')
    cho()
    ck('  chọn xong thì ghi được, lần sau tự nhớ', not g.locator('[data-a=ghi90]').is_disabled() and ev("()=>Object.values(KT.S.pos.pt)") == ['tm'], ev("()=>JSON.stringify([KT.S.pos.pt,KT.bl.gom().soat])"))
    ck('Hóa đơn thường (ký hiệu T) không bị gộp vào bán lẻ', ev("()=>KT.bl.cho.list.length") == len(D))

    # 4. đường vào từ Làm sổ; hóa đơn thường và máy tính tiền lẫn nhau
    ev(MOI, {})
    ev("()=>{KT.ui.go('lamso');KT.ui.act.lsdan({dataset:{k:'out'}})}")
    g.fill('#lstxt', '\n'.join([DAU] + A[:40] + ['1C26TAA\t99\t01/08/2026\t0301111111\tCông ty Khách\t1000000\t80000\t1080000\tCK\tQuán 3\tHóa đơn mới']))
    g.click('[data-a=lsdanok]')
    cho(600)
    ck('Màn Làm sổ tự tách: máy tính tiền sang bán lẻ, tờ thường ghi như cũ', ev("()=>[KT.bl.cho.list.length,KT.ls.dl().inv.length]") == [40, 1], ev("()=>[KT.bl.cho.list.length,KT.ls.dl().inv.length]"))

    # 5. sổ phụ trả tiền thẻ, Grab; so bảng kê cơ quan thuế
    ev(MOI, {})
    dan(A)
    g.click('[data-a=ghi90]')
    cho(1000)
    r = ev("()=>['QR THANH TOAN QUYET TOAN NGAY 01/08','GRABFOOD CHUYEN TIEN TUAN 1'].map(dg=>{const s=KT.imp.suggest({ng:'2026-08-05',dg,dir:'in',dt:'',st:1e6},{tk:'1121'});return [s.du,s.dt]})")
    ck('Tiền thẻ, Grab về theo sổ phụ: tự trừ khoản đang treo', r == [['131', 'QUET'], ['131', 'GRABFOOD']], r)
    r = ev("""t=>{const x=KT.ls.docDan(t,'out').out.map(q=>({dir:'out',ng:q.ng,kh:q.kh,so:q.so,ck:q.ck,th:q.th,tt:q.tt,tthai:q.tthai,mstB:'',mstM:'',xl:''}));const k=KT.xc.invCheck({out:x,inn:[]},KT.invList());return [k.sum.bad,k.rows.filter(z=>z.kind==='khop').length]}""", '\n'.join([DAU] + A))
    ck('So với bảng kê cơ quan thuế: khớp theo tổng từng ngày, không báo thiếu từng tờ', r == [0, 3], r)
    r = ev("""t=>{const x=KT.ls.docDan(t,'out').out.map(q=>({dir:'out',ng:q.ng,kh:q.kh,so:q.so,ck:q.ck,th:q.th,tt:q.tt,tthai:q.tthai,mstB:'',mstM:'',xl:''}));x[10].ck+=50000;const k=KT.xc.invCheck({out:x,inn:[]},KT.invList());return k.rows.filter(z=>z.sev==='bad').map(z=>[z.kind,z.dBase])}""", '\n'.join([DAU] + A))
    ck('  lệch một tờ 50.000 thì chỉ đúng ngày lệch', r == [['lech', -50000]], r)
    ev("()=>KT.ui.go('hoadon')")
    cho()
    ck('Quản lý hóa đơn: dải số liền nhau không bị báo nhảy số', 'nhảy số' not in g.inner_text('#page'))

    # 6. lãi lỗ cửa hàng, in, xóa, hoàn tác, khóa sổ
    ev("()=>{KT.bl.themCH('Quán Lê Lợi');KT.S.journal.push({id:'c1',ct:'PC1',ng:'2026-08-10',dg:'Tiền thuê quán',no:'6417',co:'1111',st:7e6,dh:'CH01'},{id:'c2',ct:'PC2',ng:'2026-08-10',dg:'Phí kế toán',no:'6427',co:'1111',st:1e6});KT.touch(true)}")
    r = ev("()=>KT.bl.cuaHang('2026-08-01','2026-08-31').map(x=>[x.ma,x.dt,x.bh,x.ql,x.lai])")
    ck('Lãi lỗ cửa hàng: chi phí gắn quán vào quán, còn lại ở dòng chung', r == [['CH01', 0, 7e6, 0, -7e6], ['', ta['ck'], 0, 1e6, ta['ck'] - 1e6]], r)
    ck('  cộng các quán bằng kết quả trên báo cáo', sum(x[4] for x in r) == ev("()=>KT.rep.b02('2026-08-01','2026-08-31').cur[50]"))
    ev("()=>KT.ui.go('maytt',{maytt:{tab:'ngay'}})")
    cho()
    g.click('[data-a=in90]')
    cho(600)
    ck('In bảng tổng hợp bán lẻ: có dải số và tổng cộng', all(x in g.inner_text('#modal') for x in ('BẢNG TỔNG HỢP BÁN LẺ', '1 – 40', 'TỔNG CỘNG')))
    ev('()=>KT.ui.closeModal()')
    g.click('#page [data-a=xoa90] >> nth=0')
    cho(600)
    n = ev("()=>KT.bl.daGhi().size")
    g.click('.top [data-a=undo]')
    cho(600)
    ck('Xóa một ngày rồi hoàn tác', n == 2 and ev("()=>KT.bl.daGhi().size") == 3)
    ev("()=>{KT.S.lockedUntil='2026-08-31';KT.touch(true)}")
    ck('Kỳ đã khóa: không xóa, không ghi thêm', ev("()=>KT.bl.xoa([...KT.bl.daGhi().keys()][0])") == 'Ngày này đã khóa sổ' and ev("t=>{KT.bl.nhan(KT.ls.docDan(t,'out').out);const r=KT.bl.gom();KT.bl.bo();return r.nhom.length}", '\n'.join([DAU] + B)) == 0)

    # 7. chế độ khác
    ev(MOI, {'ppNamGTGT': {'2026': 'trucTiep'}})
    H = [x.split('\t') for x in quan('2K26MAA', 'Quán', 8, 1, 10, 9, thue=0)[0]]
    dan(['\t'.join(x) for x in H])
    g.click('[data-a=ghi90]')
    cho(900)
    r = ev("()=>[...new Set(KT.S.journal.filter(l=>l.bl).map(l=>l.co+'|'+l.thue))]")
    ck('Công ty tính thuế trực tiếp: chỉ ghi doanh thu, không tách 3331', r == ['5113|'], r)
    ev(MOI, {'cheDo': {'2026': '152'}})
    dan(['\t'.join(x) for x in H])
    g.click('[data-a=ghi90]')
    cho(900)
    ck('Hộ kinh doanh cũng dùng được', ev("()=>KT.bl.daGhi().size") == 1)
    g.set_viewport_size({'width': 390, 'height': 800})
    for t in ('nhan', 'ngay', 'ch', 'luat'):
        ev("t=>KT.ui.go('maytt',{maytt:{tab:t}})", t)
        cho(150)
    ck('Điện thoại: không tràn ngang', ev('()=>document.documentElement.scrollWidth<=innerWidth'))
    ck('Không có lỗi JavaScript', not loi, loi[:4])
    b.close()
print(f'\n{sum(kq)}/{len(kq)} đạt')
sys.exit(0 if all(kq) else 1)
