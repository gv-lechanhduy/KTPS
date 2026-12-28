"""Thử giao diện phân hệ: không mất chức năng, thao tác bằng chuột và bàn phím như người dùng. Chạy: python3 kiem_giao_dien.py [thư mục ảnh]"""

import sys, pathlib
from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).resolve().parent.parent / 'KeToanPS.html'
kq = []
A = sys.argv[1] if len(sys.argv) > 1 else ''


def ck(t, co, dung=True):
    ok = co == dung
    kq.append(ok)
    print(('ĐẠT  ' if ok else 'HỎNG ') + t + ('' if ok else f'\n     phần mềm: {str(co)[:900]}\n     đúng ra:  {str(dung)[:400]}'))


with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--no-sandbox', '--lang=en-US'])
    g = b.new_context(viewport={'width': 1366, 'height': 768}, locale='en-US').new_page()
    loi = []
    g.on('pageerror', lambda e: loi.append(str(e)))
    g.on('console', lambda m: loi.append(m.text[:300]) if m.type == 'error' and 'ERR_' not in m.text else None)
    g.goto(f'file://{HERE}')
    g.wait_for_timeout(700)
    ev = g.evaluate
    ck(
        'Mở lần đầu: menu theo việc, 9 việc và lối vào mọi chức năng',
        [g.locator('.nav a.v25').count(), g.locator('.rail').count()],
        [10, 0],
    )
    g.select_option('.kieu25 select', 'ph')
    ck(
        'Kiểu menu theo phân hệ: khung hiện đủ',
        ev("()=>[document.querySelectorAll('.rail button').length,!!document.querySelector('#page h1')]"),
        [13, True],
    )
    ev("()=>{KT.setState(KT.buildDemo());KT.ui.per={k:'year',y:2026,m:12,q:4};KT.touch(true);KT.ui.render()}")
    r = ev(
        "()=>{const s=new Set(KT.PH.flatMap(p=>p[4].flatMap(g=>g[1])));return [Object.keys(KT.ui.routes).filter(r=>!['pb','tatca','viec','lamso','ghi','cv'].includes(r)&&!s.has('r:'+r)),KT.TPL.filter(t=>!s.has('t:'+t.id)).map(t=>t.id),KT.SOQL.filter(x=>!s.has('s:'+x.id)).map(x=>x.id),[...s].filter(m=>!KT.muc24(m))]}"
    )
    ck(
        'Phân hệ gồm đủ mọi màn hình, mẫu chứng từ, sổ', r, [[], [], ['ctu', 'cpdon', 'hoadon', 'gtgt', 'laodong', 'von'], ['r:thuehk']]
    )  # sáu sổ này chính là màn hình cùng tên, đã có mục riêng; thuế hộ chỉ hiện ở TT 152
    ck(
        'Mọi màn hình có mô tả và ba bước làm',
        ev(
            "()=>Object.keys(KT.ui.routes).filter(r=>!['pb','tatca','viec','lamso','ghi','cv'].includes(r)&&!(KT.HD24[r]&&KT.HD24[r][1].length===3))"
        ),
        [],
    )
    r = ev(
        "()=>{const h=[];KT.PH.forEach(p=>{KT.ui.act.ph24({dataset:{p:p[0]}});const t=document.querySelector('.rail .on span').innerText;if(t!==p[1])h.push(p[0]);[...new Set([...p[4].flatMap(g=>g[1]),...(p[3]||[]).map(x=>x[1])])].forEach(m=>{const x=KT.muc24(m);if(!x)return;KT.ui.act.mo24({dataset:{m,p:p[0]}});const pg=document.querySelector('#page').innerText,on=[...document.querySelectorAll('.pan .nav a.on')].map(a=>a.dataset.m);const f=p[4].flatMap(g=>g[1]).includes(m);if(document.querySelector('.rail .on').dataset.p!==p[0]||(f&&!on.includes(m))||on.length>1||/Lỗi hiển thị/.test(pg)||!pg.trim())h.push([p[0],m,KT.ui.at,on.join()])})});return h}"
    )
    ck('Bấm từng mục ở từng phân hệ: mở đúng, sáng đúng một mục', r, [])
    ev("()=>KT.ui.go('tatca')")
    g.fill('#tcq', 'khau hao')
    g.wait_for_timeout(100)
    t = g.inner_text('#page')
    ck('Tìm chức năng không cần gõ dấu', 'Bút toán tự động' in t and 'Bán hàng, dịch vụ' not in t)
    g.fill('#tcq', '')
    if A:
        g.screenshot(path=A + '/tatca.png')
    # một việc trọn vẹn bằng chuột: Tiền → Thu tiền → điền → Ghi
    g.click('.rail [data-p=tien]')
    A and g.screenshot(path=A + '/tien.png')
    g.click('.qt24 li:first-child button')
    n = ev('()=>KT.S.journal.length')
    g.fill('#wz_ng', '20/10/2026')
    g.press('#wz_ng', 'Enter')
    g.wait_for_timeout(80)
    k = ev("()=>document.activeElement.id")
    ck('Enter sang ô kế tiếp', k.startswith('wz_') and k != 'wz_ng')
    g.fill('#wz_dt', 'KH001')
    g.fill('#wz_tien', '2500000')
    g.fill('#wz_dg', 'Thu bằng phím')
    g.keyboard.press('Control+s')
    g.wait_for_timeout(300)
    ck('Ctrl+S ghi sổ', ev("n=>KT.S.journal.slice(n).map(l=>[l.no,l.co,l.st,l.dt])", n), [['112', '131', 2500000, 'KH001']])
    ck('  vẫn ở phân hệ Tiền', g.inner_text('.rail .on'), 'Tiền')
    g.click('.rail [data-p=bc]')
    g.keyboard.press('F2')
    g.wait_for_timeout(100)
    ck('F2 mở Lập chứng từ', ev('()=>KT.ui.at'), 'lap')
    # ngày trên máy tiếng Anh vẫn là ngày/tháng/năm
    ev("()=>KT.ui.go('nn')")
    o = g.locator('.ng24').first
    ck('Ô ngày hiện ngày/tháng/năm trên trình duyệt tiếng Anh', bool(__import__('re').match(r'\d\d/\d\d/2026$', o.input_value())))
    o.fill('5/11/2026')
    o.press('Tab')
    g.wait_for_timeout(150)
    ck(
        '  gõ 5/11/2026 thì lưu ngày 5 tháng 11',
        [ev("()=>KT.d.parse(KT.ui.nn?KT.ui.nn.ng:document.querySelector('.ng24').value)"), g.locator('.ng24').first.input_value()],
        ['2026-11-05', '05/11/2026'],
    )
    ev("()=>{const l=document.querySelector('.lich24');l.value='2026-12-09';l.dispatchEvent(new Event('change',{bubbles:true}))}")
    g.wait_for_timeout(100)
    ck('  chọn trên lịch', g.locator('.ng24').first.input_value(), '09/12/2026')
    # cách làm: ẩn từng màn, ẩn hết, mở lại
    ev("()=>KT.ui.go('ps')")
    ck('Dải cách làm mặc định ẩn cho gọn', g.locator('.hd24').is_visible(), False)
    g.click('.cl24')
    ck('  bấm Cách làm thì hiện', g.locator('.hd24').is_visible())
    ev("()=>KT.ui.go('chk')")
    ck('  màn khác vẫn ẩn', g.locator('.hd24').is_visible(), False)
    ev("()=>KT.ui.go('ps')")
    ck('  quay lại vẫn hiện', g.locator('.hd24').is_visible())
    ev("()=>{localStorage.removeItem('ketoan-hd');KT.ui.go('ps')}")
    g.click('.congcu25 summary')
    ck('  mở Công cụ khác thấy đủ nút cũ', g.locator('.congcu25 button').count() >= 5)
    ck('Bảng Sổ PS hiện ngay trên màn 768', ev("()=>document.querySelector('#psb').getBoundingClientRect().top") < 600)
    g.click('.viec24')
    g.wait_for_timeout(150)
    ck('Nút Việc cần xem mở trợ lý', g.locator('.as-panel').is_visible())
    A and g.screenshot(path=A + '/viec.png')
    g.click('.as-panel [data-a=asopen]')
    g.select_option('.kieu25 select', 'full')
    ck('Kiểu menu Đầy đủ', g.locator('.pan .nav a').count() > 45)
    g.select_option('.kieu25 select', 'ph')
    ck(
        'Bốn chế độ kế toán đều vẽ được',
        ev(
            "()=>['99','133','58','152'].map(c=>{KT.datCheDo(2026,c);KT.touch(true);KT.ui.act.ph24({dataset:{p:'thue'}});return [document.querySelectorAll('.cdsel').length,/Thuế hộ kinh doanh/.test(document.querySelector('.pan').innerText)]})"
        ),
        [[1, False], [1, False], [1, False], [1, True]],
    )
    ev("()=>{KT.datCheDo(2026,'99');KT.touch(true)}")
    TR = "()=>{const x=[];for(const r of Object.keys(KT.ui.routes)){KT.ui.go(r);const d=document.documentElement,p=document.querySelector('#page');if(d.scrollWidth>innerWidth+1||p.scrollWidth>p.clientWidth+1)x.push(r+':'+(p.scrollWidth-p.clientWidth));const t=document.querySelector('.top');if(innerWidth>1200&&t.offsetHeight>60)x.push('thanh trên '+r)}return x}"
    for w, h in ((360, 740), (768, 1024), (1024, 768), (1280, 720), (1366, 768), (1920, 1080)):
        g.set_viewport_size({'width': w, 'height': h})
        ck(f'Không tràn, không vỡ thanh trên ở {w}', ev(TR), [])
    g.set_viewport_size({'width': 360, 'height': 740})
    ev("()=>KT.ui.go('dash')")
    A and g.screenshot(path=A + '/m1.png')
    g.locator('.mbar a').last.click()
    g.wait_for_timeout(350)
    A and g.screenshot(path=A + '/m2.png')
    g.click('.rail [data-p=mua]')
    g.wait_for_timeout(300)
    ck('Điện thoại: chọn phân hệ thì danh sách mục còn mở', g.locator('.pan .nav a').first.is_visible())
    g.click('.pan .nav a >> nth=1')
    g.wait_for_timeout(350)
    ck('  chọn mục thì menu đóng', ev("()=>document.querySelector('#app').classList.contains('menu')"), False)
    A and g.screenshot(path=A + '/m3.png')
    g.set_viewport_size({'width': 1366, 'height': 768})
    ev("()=>{document.documentElement.dataset.theme='dark';KT.ui.act.ph24({dataset:{p:'mua'}})}")
    A and g.screenshot(path=A + '/toi.png')
    r = ev(
        "()=>[...document.querySelectorAll('button,a[role=link],input:not([type=hidden]),select')].filter(e=>e.offsetParent&&!(e.innerText||'').trim()&&!e.getAttribute('aria-label')&&!e.title&&!e.placeholder&&!e.closest('label')&&!e.getAttribute('aria-hidden')).map(e=>e.outerHTML.slice(0,90))"
    )
    ck('Nút, ô nhập đều có tên', r, [])
    ck('Không có lỗi trang', sorted(set(loi)), [])
print(f'\n{sum(kq)}/{len(kq)} đạt')
sys.exit(0 if all(kq) else 1)
