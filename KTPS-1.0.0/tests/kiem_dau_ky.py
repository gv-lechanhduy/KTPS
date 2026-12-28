"""Dán bảng phát sinh có sẵn số dư đầu kỳ: nhận đủ, không đòi nhập lại ở bất kỳ màn nào."""

import pathlib
from playwright.sync_api import sync_playwright
from mau_cong_ty_nho import BANG, DK

F = pathlib.Path(__file__).resolve().parent.parent / 'KeToanPS.html'
kq = []


def ck(t, ok, ct=''):
    kq.append(bool(ok))
    print(('ĐẠT  ' if ok else 'HỎNG ') + t + ('' if ok else f'\n     phần mềm: {ct}'))


MOI = "()=>{const S=KT.newState();S.accounts=KT.defaultAccounts();S.company.name='CTY A';S.company.giamDoc='Nguyễn An';KT.setState(S);KT.ui.sub.lamso=null;KT.ui.go('ps');KT.ui.act.paste()}"
DU = [['1111', 86129945, 0], ['1121', 899956, 0], ['1331', 402279, 0], ['4111', 0, 100000000], ['3341', 0, 4420000], ['4211', 16987820, 0]]
O = "()=>KT.S.opening.map(o=>[o.tk,o.no,o.co])"
CR = lambda t: '\n'.join('01-01-26' + x if i < 6 else x for i, x in enumerate(t.split('\n')))
BO = {
    'như người dùng dán': BANG,
    'mất dấu tab ở dòng đầu': BANG.lstrip('\t'),
    'nằm trong ngoặc kép': '"' + BANG + '\n"',
    'mất tab và còn ngoặc kép': '"' + BANG.lstrip('\t') + '"',
    'có dòng tiêu đề': 'Ngày\tSố CT\tDiễn giải\tTK Nợ\tTK Có\tSố tiền\n' + BANG,
    'đầu kỳ ghi ngày 01/01': CR(BANG),
    'xuống dòng kiểu Windows': BANG.replace('\n', '\r\n'),
    'đầu kỳ nằm cuối bảng': '\n'.join(BANG.split('\n')[6:] + DK),
}
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--no-sandbox'])
    g = b.new_page(viewport={'width': 1360, 'height': 900})
    loi = []
    g.on('pageerror', lambda e: loi.append(str(e)))
    g.goto(f'file://{F}')
    g.wait_for_timeout(600)
    ev = g.evaluate
    for ten, bang in reversed(BO.items()):
        ev(MOI)
        g.fill('#impx', bang)
        g.wait_for_timeout(500)
        g.click('#impnext')
        g.wait_for_timeout(150)
        xt = g.inner_text('main' if g.locator('main').count() else 'body')
        g.click('#impgo')
        g.wait_for_timeout(250)
        r = [ev(O), ev("()=>KT.S.journal.length")]
        ck(f'Bảng {ten}: đủ 6 dòng đầu kỳ, 154 dòng phát sinh', sorted(r[0]) == sorted(DU) and r[1] == 154, r)
    ck(
        'Lúc dán: báo hai bên bằng nhau, không kể khoản còn thiếu',
        'không phải nhập lại' in xt and 'hay bị quên' not in xt and 'nợ những ai' not in xt,
        xt[-1500:],
    )
    ck('Lúc dán: nói rõ dòng 4212 ghi nhầm lời diễn giải', 'phần mềm theo số tài khoản' in xt, xt[-1500:])
    # ---- bước Số dư đầu kỳ
    ev("()=>KT.ui.act.lsb({dataset:{k:'dauky'}})")
    g.wait_for_timeout(150)
    r = g.inner_text('body')
    ck(
        'Bước Số dư đầu kỳ: chỉ cho xem, không có ô nhập, không có nút ghi',
        'Không phải nhập lại' in r and g.locator('[data-c=lsdk]').count() == 0 and g.locator('[data-a=lsdkok]').count() == 0,
        r[:900],
    )
    ck('Nợ lương đầu kỳ nối với phiếu trả ngày 05/01', 'Đã trả hết ngày 05/01/2026, chứng từ BN26-0001' in r)
    ev("()=>KT.ui.act.lsb({dataset:{k:'dua'}})")
    r = g.locator('[data-a=lsb].pri').last.get_attribute('data-k')
    ck('Nút làm tiếp bỏ qua bước đầu kỳ đã xong', r not in ('dauky', 'dua', 'ghep'), r)
    ev("()=>KT.ui.act.lsb({dataset:{k:'dauky'}})")
    g.click('[data-a=dksuaso]')
    ck('Vẫn sửa được khi cần', g.locator('[data-c=lsdk]').count() >= 5)
    g.click('[data-a=lsdkok]')
    g.wait_for_timeout(120)
    r = ev(O)
    ck('Mở sửa rồi ghi lại mà không đổi gì thì số giữ nguyên', sorted(r) == sorted(DU), r)
    r = ev("()=>[KT.dk.soat(KT.S.opening).filter(x=>x.muc!=='hoi').map(x=>x.t),KT.fill.opening().length]")
    ck('Màn soát không còn chỗ nào đòi sửa, bổ sung', r == [[], 0], r)
    ev("()=>KT.ui.go('dksoat')")
    ck(
        'Câu hỏi thêm khoản khác được gấp lại',
        g.locator('details:not([open]) [data-dkhoi]').count() > 5 and not g.locator('[data-dkhoi]').first.is_visible(),
    )
    r = ev("()=>{const L=KT.compute();return ['111','112','133','334','3383','3384','3386','131','331'].map(t=>L.bal(t,'2026-12-31'))}")
    ck('Số dư cuối 9 tài khoản đúng như cộng tay', r == [12055225, 4575275, 854113, -5722500, -1275000, -225000, -100000, 0, -1259855], r)
    r = ev("()=>KT.ls.quy().min")
    ck('Quỹ tiền mặt không ngày nào âm', r > 0, r)
    # ---- vẫn phải hỏi khi thật sự thiếu
    ev(MOI)
    g.fill('#impx', '\n'.join(BANG.split('\n')[6:]))
    g.wait_for_timeout(400)
    g.click('#impnext')
    g.click('#impgo')
    g.wait_for_timeout(200)
    ev("()=>KT.ui.act.lsb({dataset:{k:'dauky'}})")
    ck('Bảng không có đầu kỳ thì vẫn hỏi', g.locator('[data-c=lsdk]').count() >= 5)
    ev(MOI)
    g.fill('#impx', '\n'.join(BANG.split('\n')[1:]))
    g.wait_for_timeout(400)
    g.click('#impnext')
    g.wait_for_timeout(100)
    r = g.inner_text('body')
    ck('Thiếu một dòng đầu kỳ thì báo lệch', 'lệch 86.129.945' in r, r[-900:])
    ev(
        "()=>{const S=KT.newState();S.accounts=KT.defaultAccounts();KT.setState(S);KT.dk.ghi([{tk:'334',side:'co',st:100}],[{no:'3341',co:'1121'},{no:'3348',co:'1121'}])}"
    )
    r = ev(O)
    ck('Sổ dùng cả 3341 và 3348 thì giữ 334, không đoán', r == [['334', 0, 100]], r)
    # ---- dán nhầm ô ở Làm sổ
    LS0 = (
        "()=>{const S=KT.newState();S.accounts=KT.defaultAccounts();KT.setState(S);KT.ui.sub.lamso=null;KT.ui.act.lsb({dataset:{k:'dua'}})}"
    )
    SO = "()=>[KT.S.journal.length,KT.S.journal.filter(l=>l.nth==='Từ sổ phụ').length,KT.ls.dl().bank.length,KT.ls.dl().sp.length]"
    for o in ('sp', 'in', 'out', 'ps'):
        ev(LS0)
        g.click(f'[data-a=lsdan][data-k={o}]')
        g.fill('#lstxt', BANG)
        g.click('[data-a=lsdanok]')
        g.wait_for_timeout(250)
        a = ev(SO)
        g.click('#impgo')
        g.wait_for_timeout(300)
        r = [a, ev(SO), sorted(ev(O)) == sorted(DU), 'Không phải nhập lại' in g.inner_text('body'), ev("()=>KT.ui.at")]
        ck(
            f'Làm sổ, dán ở ô {o}: chờ xem lại, ghi đúng bảng, về bước đầu kỳ đã xong',
            r == [[0] * 4, [154, 0, 0, 0], True, True, 'lamso'],
            r,
        )
    ev(LS0)
    with g.expect_file_chooser() as fc:
        g.click('[data-a=lsfile][data-k=sp]')
    fc.value.set_files({'name': 'ps.csv', 'mimeType': 'text/csv', 'buffer': BANG.encode()})
    g.wait_for_timeout(500)
    g.click('#impgo')
    g.wait_for_timeout(300)
    r = [ev(SO), sorted(ev(O)) == sorted(DU)]
    ck('Chọn file bảng định khoản ở ô sổ phụ: ghi đúng', r == [[154, 0, 0, 0], True], r)
    # ---- dọn dữ liệu đã hỏng từ bản trước: 154 dòng đọc như sao kê, đầu kỳ bấm "Dùng" theo gợi ý sai
    HONG = "t=>{const L=KT.ls,r=L.docSaoKe(t,'112');L.themSP(r,'112','');L.ghep();L.ghi();KT.S.opening=[{tk:'33311',no:0,co:221980},{tk:'3383',no:0,co:11697000},{tk:'4211',no:11918980,co:0}];KT.S.journal.push({id:'giu',ct:'PC9',ng:'2026-03-03',dg:'dòng tự ghi',no:'6428',co:'1111',st:5000});KT.touch(true)}"
    ev(LS0)
    ev(HONG, BANG)
    a = ev(SO)
    ck('Dựng lại đúng lỗi trong ảnh', a[:2] == [155, 154] and ev("()=>KT.S.opening.length") == 3, a)
    g.click('[data-a=lsdan][data-k=sp]')
    g.fill('#lstxt', BANG)
    g.click('[data-a=lsdanok]')
    g.wait_for_timeout(250)
    r = g.inner_text('body')
    ck('Báo 154 dòng ghi nhầm lần trước, tích sẵn để gỡ', 'Gỡ 154 dòng sai' in r and g.locator('[data-c=impnham]').is_checked(), r[:800])
    g.click('#impgo')
    g.wait_for_timeout(300)
    r = [ev(SO), sorted(ev(O)) == sorted(DU), ev("()=>KT.S.journal.some(l=>l.id==='giu')"), ev("()=>KT.compute().bal('112','2026-12-31')")]
    ck('Dán lại: gỡ dòng sai, thay đầu kỳ sai, giữ dòng tự ghi', r == [[155, 0, 0, 0], True, True, 4575275], r)
    ev("()=>KT.ui.act.undo()")
    g.wait_for_timeout(100)
    ck('Hoàn tác được cả lần gỡ', ev(SO)[1] == 154 and ev("()=>KT.S.opening.length") == 3, ev(SO))
    SP = 'Ngày\tSố CT\tDiễn giải\tGhi nợ\tGhi có\tSố dư\n05/01/2026\tA1\tPhi SMS\t11.000\t\t989.000\n06/01/2026\tA2\tKH A chuyen tien\t\t500.000\t1.489.000\n07/01/2026\tA3\tKH B chuyen tien\t\t1121\t1.490.121'
    ev(LS0)
    g.click('[data-a=lsdan][data-k=sp]')
    g.fill('#lstxt', SP)
    g.click('[data-a=lsdanok]')
    g.wait_for_timeout(200)
    g.click('[data-a=ok98]')
    g.wait_for_timeout(200)
    r = ev(SO)
    ck('Sao kê thật vẫn đọc như sao kê', r[2] == 3 and ev("()=>KT.ui.at") == 'lamso', r)
    ev("()=>{KT.ls.ghep();KT.ls.ghi()}")
    r = ev("t=>KT.dk.nham(KT.ui.parsePaste(t)).so.length", BANG)
    ck('Dòng từ sao kê thật không bị coi là ghi nhầm', r == 0, r)
    ev(LS0)
    g.click('[data-a=lsdan][data-k=ps]')
    g.fill('#lstxt', SP)
    g.click('[data-a=lsdanok]')
    g.wait_for_timeout(100)
    ck('Dán sao kê vào ô bảng định khoản: báo rõ, không ghi', ev(SO) == [0] * 4)
    ck('Không có lỗi trình duyệt', loi == [], loi)
print(f'{sum(kq)}/{len(kq)} đạt')
raise SystemExit(0 if all(kq) else 1)
