"""Thử quay về trang đang xem: kỳ, bộ lọc, chỗ cuộn, nút lùi trình duyệt, danh sách vừa xem. Chạy: python3 kiem_quay_ve.py"""

import os, sys
from playwright.sync_api import sync_playwright
from mau_cong_ty_nho import BANG

F = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'KeToanPS.html')
kq = []


def ck(t, ok, ct=''):
    kq.append(bool(ok))
    print(('ĐẠT  ' if ok else 'HỎNG ') + t + ('' if ok else f'\n     phần mềm: {str(ct)[:700]}'))


NAP = "t=>{const S=KT.newState();S.accounts=KT.defaultAccounts();Object.assign(S.company,{name:'CÔNG TY A',address:'12 Đường Mẫu',mst:'0312345678',giamDoc:'Trần Văn Bình',ktt:'Trần Văn Bình',nguoiLap:'Lê Thu',loaiDN:'mtv_cn'});KT.setState(S);const L=KT.ui.parsePaste(t);KT.dk.ghi(L.filter(x=>x._open),L.filter(x=>!x._open));L.filter(x=>!x._open).forEach(o=>{o.id=KT.newId();KT.S.journal.push(o)});KT.autoRunAll();KT.touch(true)}"
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--no-sandbox'])
    g = b.new_page(viewport={'width': 1366, 'height': 768})
    loi = []
    g.on('pageerror', lambda e: loi.append(str(e)))
    g.goto(f'file://{F}')
    g.wait_for_timeout(600)
    ev = g.evaluate
    cho = lambda n=150: g.wait_for_timeout(n)
    h1 = lambda: g.inner_text('#page h1')
    ve = lambda: g.inner_text('.ve37') if g.query_selector('.ve37') else ''
    lui = lambda: (g.click('.ve37 > button'), cho(400))
    ev(NAP, BANG)

    # 1. sổ sách: đổi loại sổ, tài khoản, kỳ, cuộn, rồi sang trang khác
    ev("()=>{KT.ui.per={k:'month',y:2026,m:3,q:1};KT.ui.go('sach')}")
    cho()
    g.fill('#page input[data-k=tk]', '642')
    g.press('#page input[data-k=tk]', 'Tab')
    cho()
    ck('Sổ cái 642 tháng 3 mở được', 'Tài khoản 642' in g.inner_text('#page'))
    y = ev(
        "()=>{const p=document.querySelector('#page');p.scrollTop=240;const y=p.scrollTop;document.querySelectorAll('#page table tbody button[data-a=chkgo]')[1].click();return y}"
    )
    cho(300)
    q = ev("()=>[KT.ui.at,KT.ui.ps.q]")
    ck('Bấm số chứng từ ở sổ cái: sang Sổ PS đúng chứng từ', q[0] == 'ps' and q[1], q)
    ck('  có nút quay về, ghi rõ trang và kỳ', 'Quay lại Sổ cái TK 642' in ve() and 'Tháng 3/2026' in ve(), ve())
    lui()
    r = ev("()=>[KT.ui.at,KT.ui.sub.bk.tk,KT.ui.P().label,document.querySelector('#page').scrollTop,!!document.querySelector('.vua37')]")
    ck(
        '  bấm về: đúng sổ, tài khoản, kỳ, chỗ cuộn, dòng vừa bấm được tô',
        r[0] == 'sach' and r[1] == '642' and r[2] == 'Tháng 3/2026' and y > 50 and r[3] == y and r[4],
        r,
    )
    g.click('.nav a:has-text("Khai và nộp thuế")')
    cho()
    ev("()=>{KT.ui.per={k:'year',y:2026,m:12,q:4};KT.ui.render()}")
    cho()
    ck('Bấm menu bên trái cũng quay về được', 'Sổ cái TK 642' in ve(), ve())
    lui()
    r = ev("()=>[KT.ui.at,KT.ui.P().label]")
    ck('  về đúng trang, đúng kỳ cũ dù đã đổi kỳ ở trang kia', r == ['sach', 'Tháng 3/2026'], r)
    g.go_forward()
    cho(400)
    ck('  nút tiến của trình duyệt: lại sang trang kia', ev("()=>KT.ui.at") == 'cv')
    g.go_back()
    cho(400)
    ck('  nút lùi của trình duyệt: về sổ', ev("()=>KT.ui.at") == 'sach')

    # 2. Sổ PS: giữ ô tìm, bộ lọc
    ev("()=>KT.ui.go('ps')")
    cho()
    g.select_option('#page .loc35 select[data-k=only]', 'manual')
    cho()
    g.click('#psq')
    g.keyboard.type('DELI', delay=40)
    cho(700)
    n0 = ev("()=>document.querySelector('#pstot').innerText")
    r = ev("()=>KT.ui.lichSu37().ds.filter(t=>t==='Sổ PS').length")
    ck('Gõ ô tìm không sinh thêm trang trong lịch sử', r == 1, r)
    ev("()=>KT.ui.go('kh')")
    cho()
    ck('  sang trang khác: nút ghi cả từ đang lọc', 'lọc “DELI”' in ve(), ve())
    lui()
    r = ev("()=>[KT.ui.at,KT.ui.ps.q,KT.ui.ps.only,document.querySelector('#pstot').innerText]")
    ck('  về: còn nguyên từ tìm, bộ lọc, số dòng', r == ['ps', 'DELI', 'manual', n0], [r, n0])

    # 3. đổi loại sổ là một trang riêng; danh sách vừa xem
    ev("()=>{KT.ui.ps.q='';KT.ui.ps.only='';KT.ui.go('sach')}")
    cho()
    g.select_option('#page select[data-k=r]', 'nhatky')
    cho()
    ck('Đổi loại sổ: quay lại được sổ trước', 'Sổ cái TK 642' in ve(), ve())
    lui()
    ck('  về đúng Sổ cái', ev("()=>KT.ui.sub.bk.r") == 'socai')
    g.click('.ve37 summary')
    cho(80)
    t = g.inner_text('.ve37 details')
    ck('Danh sách Vừa xem có các trang đã mở, không lặp', 'Sổ PS' in t and t.count('Sổ nhật ký chung') <= 1, t)
    g.click('.ve37 details button:has-text("Khách hàng")')
    cho(400)
    ck('  bấm một trang trong danh sách: tới đúng trang', ev("()=>KT.ui.at") == 'kh')

    # 4. đang soạn giấy, sang trang khác xử lý, quay về thì tờ giấy mở lại
    ev("()=>{KT.ui.go('ps');KT.S.company.mst='';KT.touch(true);KT.ui.act.mauin({dataset:{k:'de_nghi_tt',d:'MH26-0004|2026-02-05'}})}")
    cho()
    g.click('#modal .lech36 button:has-text("Khai thông tin công ty")')
    cho(300)
    ck('Từ tờ giấy sang trang khai công ty', ev("()=>KT.ui.at") == 'ht')
    ev("()=>{KT.S.company.mst='0312345678';KT.touch(true)}")
    lui()
    t = g.inner_text('#modal') if g.is_visible('#modal') else ''
    ck('  quay về: tờ giấy mở lại, đã có mã số thuế vừa khai', 'Giấy đề nghị thanh toán' in t and '0312345678' in t, t[:200])
    ev("()=>KT.ui.closeModal()")

    # 5. dữ liệu không bị kéo lùi theo; giới hạn bộ nhớ; tải lại trang; điện thoại
    ev("()=>{KT.ui.go('sach');KT.ui.go('ps');KT.snapshot();KT.S.journal[0].dg='ĐÃ SỬA';KT.touch(true)}")
    cho()
    lui()
    ck('Quay về không làm mất chỗ vừa sửa', ev("()=>KT.S.journal[0].dg") == 'ĐÃ SỬA')
    ev("()=>{for(let i=0;i<60;i++)KT.ui.go(i%2?'ps':'kh')}")
    cho()
    r = ev("()=>KT.ui.lichSu37().ds.length")
    ck('Lịch sử chỉ giữ 40 trang gần nhất', r <= 40, r)
    lui()
    ck('  vẫn quay về được', ev("()=>KT.ui.at") == 'kh')
    ev("()=>KT.saveNow()")
    cho(300)
    ev("()=>KT.ui.go('gtgt')")
    cho()
    g.reload()
    cho(900)
    ck('Tải lại trang: ở đúng màn đang xem', ev("()=>KT.ui.at") == 'gtgt')
    g.go_back()
    cho(500)
    ck('  nút lùi sau khi tải lại không lỗi', ev("()=>!!document.querySelector('#page h1')"))
    g.set_viewport_size({'width': 390, 'height': 800})
    ev("()=>{KT.ui.go('kh');KT.ui.go('ps')}")
    cho(200)
    r = ev(
        "()=>{const b=document.querySelector('.ve37 > button').getBoundingClientRect();return [b.right<=innerWidth,b.height>=28,document.documentElement.scrollWidth<=innerWidth]}"
    )
    ck('Điện thoại: nút quay về nằm trọn màn hình', all(r), r)
    ck('Không có lỗi trang', not loi, loi)
print(f'{sum(kq)}/{len(kq)} đạt')
sys.exit(0 if all(kq) else 1)
