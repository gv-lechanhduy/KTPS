"""Chọn kỳ bằng thao tác thật ở mọi màn: chọn được, số đổi theo, các màn đi cùng một kỳ."""

import pathlib
from playwright.sync_api import sync_playwright

F = pathlib.Path(__file__).resolve().parent.parent / 'KeToanPS.html'
kq = []


def ck(t, ok, ct=''):
    kq.append(bool(ok))
    print(('ĐẠT  ' if ok else 'HỎNG ') + t + ('' if ok else f'\n     phần mềm: {ct}'))


with sync_playwright() as p:
    b = p.chromium.launch()
    g = b.new_page(viewport={'width': 1360, 'height': 900})
    loi = []
    g.on('pageerror', lambda e: loi.append(str(e)))
    g.goto(F.as_uri())
    g.wait_for_timeout(700)
    ev = g.evaluate
    ev("()=>{KT.setState(KT.buildDemo());KT.ui.sub={};KT.ui.per=null;KT.ui.go('dash')}")
    di = lambda r: (ev("r=>KT.ui.go(r)", r), g.wait_for_timeout(60))
    chon = lambda k, v: (g.select_option(f'.top [data-c=per][data-k={k}]', v), g.wait_for_timeout(80))
    nhanh = lambda v: (g.select_option('.top [data-c=per31]', v), g.wait_for_timeout(80))
    P = lambda: ev("()=>{const p=KT.ui.P();return [p.from,p.to]}")
    page = lambda: g.inner_text('#page')

    KY = [
        'dash',
        'ps',
        'chk',
        'sach',
        'bctc',
        'tudong',
        'ctu',
        'kh',
        'mauct',
        'nghiavu',
        'in',
        'doichieu',
        'hoadon',
        'soql',
        'pb',
        'giayto26',
    ]
    for r in KY:
        di(r)
        chon('k', 'month')
        chon('m', '3')
        chon('y', '2026')
        a = page()
        chon('k', 'range')
        g.fill('.top [data-k=from]', '10/02/2026')
        g.press('.top [data-k=from]', 'Tab')
        g.wait_for_timeout(60)
        g.fill('.top [data-k=to]', '15/07/2026')
        g.press('.top [data-k=to]', 'Tab')
        g.wait_for_timeout(80)
        ck(
            f'{r}: chọn được tháng, quý, năm, từ ngày đến ngày',
            P() == ['2026-02-10', '2026-07-15'] and (page() != a or r in ('in', 'chk', 'giayto26')),
            P(),
        )
    for r in ['luong', 'bhxh', 'chungtuluong', 'chamcong']:
        di(r)
        chon('m', '3')
        a = page()
        g.click('.top [data-a=permv][data-d="1"]')
        g.wait_for_timeout(80)
        ck(f'{r}: chọn tháng, bấm sang tháng sau', P() == ['2026-04-01', '2026-04-30'] and page() != a and '04/2026' in page(), P())
    for r in ['luat', 'solaodong', 'thuehk', 'viec', 'cv', 'kiemsoat', 'hosokt', 'luong28', 'csh28', 'gd29']:
        di(r)
        chon('y', '2025')
        x = P()[1][:4]
        g.click('.top [data-a=permv][data-d="1"]')
        g.wait_for_timeout(80)
        ck(
            f'{r}: chỉ cho chọn năm và chọn được',
            x == '2025' and P()[1][:4] == '2026' and g.locator('.top [data-k=m]').count() == 0,
            (x, P()),
        )
    for r in ['bcky', 'xcheck', 'khoaso', 'kiemke26']:
        di(r)
        ck(f'{r}: không hiện thanh kỳ không có tác dụng', g.locator('.top [data-c=per]').count() == 0)

    di('sach')
    nhanh('dau6')
    ck('Chọn nhanh: 6 tháng đầu năm', P() == ['2026-01-01', '2026-06-30'], P())
    nhanh('hetso')
    ck('Chọn nhanh: toàn bộ số liệu', P() == ev("()=>[KT.compute().first,KT.compute().last]"), P())
    chon('k', 'quarter')
    chon('q', '2')
    g.click('.top [data-a=permv][data-d="-1"]')
    g.wait_for_timeout(60)
    g.click('.top [data-a=permv][data-d="-1"]')
    g.wait_for_timeout(60)
    ck('Lùi quý qua đầu năm sang năm trước', P() == ['2025-10-01', '2025-12-31'], P())
    chon('k', 'range')
    g.fill('.top [data-k=from]', '31/12/2026')
    g.press('.top [data-k=from]', 'Tab')
    g.wait_for_timeout(80)
    ck('Ngày đầu sau ngày cuối thì không nhận', P()[0] == '2025-10-01', P())

    di('sach')
    chon('k', 'month')
    chon('m', '5')
    chon('y', '2026')
    di('gtgt')
    ck(
        'Tờ khai GTGT đi theo kỳ đang chọn',
        '05/2026' in g.inner_text('#page h1') or '5/2026' in g.inner_text('#page h1') or 'Quý 2/2026' in g.inner_text('#page h1'),
        g.inner_text('#page h1'),
    )
    k = g.locator('[data-c=sub][data-k=gtgt] option').first.get_attribute('value')
    g.select_option('[data-c=sub][data-k=gtgt]', k)
    g.wait_for_timeout(80)
    ck('Đổi kỳ ở tờ khai thì sổ sách đi theo', P()[1] <= '2026-03-31', P())
    di('tncn')
    ck('Tờ khai TNCN cùng kỳ', ev("()=>KT.ui.sub.tncn") and '2026' in g.locator('[data-c=sub][data-k=tncn]').input_value())
    di('lich')
    g.select_option('[data-k=lichY]', '2025')
    g.wait_for_timeout(80)
    ck('Lịch nghĩa vụ đổi năm được', '2025' in g.inner_text('#page h1') and P()[1][:4] == '2025', g.inner_text('#page h1'))
    di('lamso')
    ck('Làm sổ cùng năm', ev("()=>KT.ui.sub.lsY") == 2025)

    ev("()=>{KT.ui.sub.ky31={};KT.ui.per={k:'month',y:2026,m:8,q:3};KT.ui.ps.ym='';KT.ui.go('ps')}")
    n = lambda: ev("()=>KT.ui.psFiltered().length")
    het = n()
    ck('Sổ PS mặc định vẫn xem tất cả', het == ev("()=>KT.S.journal.length"), het)
    g.select_option('[data-c=psfil][data-k=ym]', '2026-Q1')
    q1 = n()
    t = 0
    for m in ('2026-01', '2026-02', '2026-03'):
        g.select_option('[data-c=psfil][data-k=ym]', m)
        t += n()
    ck('Sổ PS lọc theo quý bằng ba tháng cộng lại', 0 < q1 == t < het, (q1, t, het))
    chon('m', '2')
    ck('Đổi thanh trên thì Sổ PS lọc theo', g.input_value('[data-c=psfil][data-k=ym]') == 'ky' and 0 < n() < q1, n())
    di('giayto26')
    tong = g.inner_text('#page')
    ck('Giấy tờ mặc định xem cả năm', 'Cả năm 2026' in tong, tong[:200])
    chon('m', '3')
    r = g.inner_text('#page')
    ck('Giấy tờ lọc theo tháng, xem lại cả năm được', 'Tháng 3/2026' in r and r != tong and g.locator('[data-a=kyhet]').count() == 1)
    g.click('[data-a=kyhet]')
    g.wait_for_timeout(60)
    ck('Bỏ lọc về cả năm', 'Cả năm 2026' in g.inner_text('#page'))
    di('chk')
    ck('Kiểm tra dữ liệu mặc định toàn bộ sổ, không giấu lỗi', 'Toàn bộ sổ' in g.inner_text('#page'))
    ev("()=>{KT.S.journal.push({id:'zz1',ct:'ZZ1',ng:'15/03/2026',dg:'thử',no:'6428',co:'9999',st:1000});KT.touch(true)}")
    chon('m', '3')
    a = 'ZZ1' in page()
    chon('m', '4')
    ck('Kiểm tra dữ liệu lọc lỗi theo kỳ', a and 'ZZ1' not in page(), a)
    ev("()=>{KT.S.journal=KT.S.journal.filter(l=>l.id!=='zz1');KT.touch(true)}")
    s = ev("()=>[KT.ui.truoc31('2026-04-01','2026-06-30'),KT.ui.truoc31('2026-02-10','2026-02-19')]")
    ck(
        'Tổng quan so với khoảng liền trước cùng độ dài',
        [s[0]['from'], s[0]['to'], s[1]['from'], s[1]['to']] == ['2026-01-01', '2026-03-31', '2026-01-31', '2026-02-09'],
        s,
    )
    g.set_viewport_size({'width': 390, 'height': 800})
    di('sach')
    ck(
        'Điện thoại: thanh kỳ không tràn ngang',
        ev(
            "()=>document.documentElement.scrollWidth<=391&&[...document.querySelectorAll('.top select')].every(s=>s.getBoundingClientRect().right<=391)"
        ),
    )
    ck('Không lỗi khi chạy', not loi, loi)
    b.close()
print(f'\n{sum(kq)}/{len(kq)} đạt')
