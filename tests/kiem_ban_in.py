"""Thử bản in, file PDF và khổ giấy: chữ ký không rời trang và thẳng hàng, không tràn lề, lặp đầu bảng, cộng chuyển trang, A5, thể thức văn bản. Chạy: python3 kiem_ban_in.py"""

import os, re, subprocess, sys, tempfile, zipfile
from playwright.sync_api import sync_playwright

F = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'KeToanPS.html')
kq = []
TM = tempfile.mkdtemp()


def ck(t, ok, ct=''):
    kq.append(bool(ok))
    print(('ĐẠT  ' if ok else 'HỎNG ') + t + ('' if ok else f'\n     phần mềm: {str(ct)[:900]}'))


def lenh(*a):
    return subprocess.run(a, capture_output=True, text=True).stdout


def pdf(f):
    i = lenh('pdfinfo', f)
    return (
        int(re.search(r'Pages:\s+(\d+)', i)[1]),
        tuple(round(float(x)) for x in re.search(r'Page size:\s+([\d.]+) x ([\d.]+)', i).groups()),
        lenh('pdftotext', '-layout', f, '-'),
    )


# dàn mọi bản in của dữ liệu mẫu rồi soi từng trang bằng toạ độ thật
SOI = r"""async kho=>{const UI=KT.ui,S=KT.S,ra={n:0,trang:0,loi:[]},H=[];const them=(n,h)=>{if(h)H.push([n,UI.loc(h)])};
 const k={};KT.compute().vouchers.filter(v=>v.key).forEach(v=>{const q=UI.voucherKind(v);k[q]=k[q]||v});for(const q in k)them('ct_'+q,UI.voucherHtml(k[q],q));
 UI.printCat().forEach(x=>{try{them(x.id,x.fn())}catch(e){ra.loi.push(x.id+' '+e)}});Object.keys(KT.mau.M).forEach(m=>them('mau_'+m,KT.mau.html(m,{so:'X26-001',lap:'2026-12-23'})));
 const khung=document.createElement('div');khung.style.cssText='position:absolute;left:0;top:0;visibility:hidden';document.body.append(khung);
 for(const [n,h] of H){ra.n++;const T=KT.dan.trang(h,{phieu:kho});khung.replaceChildren(...T);ra.trang+=T.length;
  T.forEach((t,i)=>{const r=t.getBoundingClientRect(),e=m=>ra.loi.push(n+' trang '+(i+1)+': '+m),phieu=t.querySelectorAll('.nd40');
   phieu.forEach(d=>{const o=d.closest('.to40').getBoundingClientRect(),b=d.getBoundingClientRect();if(b.bottom>o.bottom-6||b.right>o.right-4)e('tràn lề '+[b.right-o.right,b.bottom-o.bottom].map(Math.round));[...d.querySelectorAll('td,th,p')].some(x=>{const c=x.getBoundingClientRect();return c.right>o.right-3||c.left<o.left+3})&&e('chữ ra ngoài mép');});
   t.querySelectorAll('.ky40').forEach(y=>{const R=[...y.rows].map(x=>x.getBoundingClientRect());for(let j=1;j<R.length;j++)if(R[j].top<R[j-1].bottom-1)e('ô ký chồng nhau');const v=y.previousElementSibling||y.parentElement.previousElementSibling;if(!v&&i)e('chữ ký đứng một mình');const c=t.querySelector('.cuoi40,.chan40');if(c&&y.getBoundingClientRect().bottom>c.getBoundingClientRect().top+1&&c.closest('.to40')===y.closest('.to40'))e('chữ ký đè chân trang')});
   if(i&&t.dataset.loai==='so'&&T[i-1].querySelector('table[style]')){const a=t.querySelector('.nd40 table');if(a&&a.tBodies[0]&&!a.tHead&&T[i-1].querySelector('thead')&&!a.matches('.ky40')&&a.rows.length>4)e('bảng sang trang không có đầu bảng')}});
 }khung.remove();return ra}"""
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--no-sandbox'])
    g = b.new_page(viewport={'width': 1366, 'height': 800})
    loi = []
    g.set_default_timeout(20000)
    g.on('pageerror', lambda e: loi.append(str(e)))
    g.on('console', lambda m: loi.append(m.text) if m.type == 'error' and 'ERR_' not in m.text else None)
    g.goto(f'file://{F}')
    g.wait_for_timeout(600)
    ev = g.evaluate
    cho = lambda n=200: g.wait_for_timeout(n)
    ev("()=>{window.print=()=>{};HTMLIFrameElement&&0}")
    MAU = "()=>{KT.setState(KT.buildDemo());KT.touch(true);Object.assign(KT.S.company,{name:'CÔNG TY TNHH THƯƠNG MẠI AN PHÚ',mst:'0312345678',address:'12 Trần Phú, phường Ninh Kiều, thành phố Cần Thơ',dienThoai:'0292 3000 000'});KT.touch(true);KT.ui.sub={};KT.ui.per={k:'month',y:2026,m:3,q:1};KT.ui.go('in')}"
    ev(MAU)
    cho()

    def tai(chon, ten):
        with g.expect_download(timeout=60000) as d:
            g.click(chon)
        f = os.path.join(TM, ten)
        d.value.save_as(f)
        return f, d.value.suggested_filename

    # 1. soi mọi bản in
    for kho in ('a4', 'a5n', 'a5', 'a5x2'):
        r = ev(SOI, kho)
        ck(
            f"{r['n']} bản in, khổ phiếu {kho}, {r['trang']} trang: không tràn lề, chữ ký không rời trang, đầu bảng lặp lại",
            r['n'] > 150 and not r['loi'],
            r['loi'][:12],
        )
    r = ev(
        "()=>{const T=KT.dan.trang(KT.ui.printCat().find(x=>x.id==='bc:cdps'||/số phát sinh/i.test(x.name)).fn()),y=T[T.length-1].querySelector('.ky40');return y?[...y.rows].map(x=>x.innerText.replace(/\\s+/g,' ').trim()):T.length}"
    )
    ck(
        'Bảng cân đối số phát sinh: chức danh, (Ký, họ tên), họ tên mỗi thứ một hàng',
        isinstance(r, list) and any(x.count('(Ký') >= 2 for x in r) and len(r) >= 4,
        r,
    )

    # 2. sổ nhiều trang: cộng chuyển trang, số trang, đầu bảng
    r = ev(
        "()=>{const T=KT.dan.trang(KT.ui.printCat().find(x=>/nhật ký chung/i.test(x.name)).fn()),so=s=>+s.replace(/\\D/g,'');const c=T.map(t=>[...t.querySelectorAll('tr')].filter(x=>/^(Cộng chuyển sang trang sau|Số trang trước chuyển sang|Cộng phát sinh)/.test(x.innerText||x.textContent)).map(x=>[x.textContent.slice(0,10),so([...x.cells].pop().textContent)]));return {n:T.length,c,dau:T.every(t=>t.querySelector('thead')),chan:T.map(t=>t.querySelector('.chan40').textContent),co:/Sổ này có 0?(\\d+) trang/.exec(T[T.length-1].textContent)}}"
    )
    n = r['n']
    ck(
        f'Sổ Nhật ký chung {n} trang: trang nào cũng có đầu bảng và “Trang i/n”',
        n > 2 and r['dau'] and r['chan'] == [f'Trang {i + 1}/{n}' for i in range(n)],
        r,
    )
    ck('  số cộng cuối trang bằng số đầu trang sau', all(r['c'][i][-1][1] == r['c'][i + 1][0][1] > 0 for i in range(n - 1)), r['c'])
    tong = ev("()=>Math.round(KT.compute().lines.filter(l=>l.date>='2026-03-01'&&l.date<='2026-03-31').reduce((s,l)=>s+l.amt,0))")
    ck('  tổng cuối cùng bằng tổng phát sinh của tháng', r['c'][-1][-1][1] == tong, (r['c'][-1], tong))
    ck('  câu “Sổ này có … trang” điền đúng số trang', r['co'] and int(r['co'][1]) == n, r['co'])

    # 3. PDF, HTML tải về và bản in cùng số trang
    ev("()=>KT.ui.go('mauct')")
    cho()
    g.click('#page [data-a=vprint]')
    cho(300)
    g.select_option('#modal [data-c=kho40]', 'a4')
    f, ten = tai('#modal [data-a=vpdf]', 'a4.pdf')
    n, c, t = pdf(f)
    ck(
        'Phiếu kế toán tải PDF: một trang A4, đọc và tìm được chữ tiếng Việt',
        n == 1 and c == (595, 842) and 'CÔNG TY TNHH THƯƠNG MẠI AN PHÚ' in t and 'Người lập' in t and ten.endswith('.pdf'),
        (n, c, ten, t[:200]),
    )
    ck('  phông chữ nằm sẵn trong file', 'yes' in lenh('pdffonts', f).split('\n')[2])
    g.select_option('#modal [data-c=kho40]', 'a5n')
    cho()
    f, _ = tai('#modal [data-a=vpdf]', 'a5.pdf')
    n, c, t2 = pdf(f)
    ck(
        '  chọn A5 ngang: đúng khổ 210 × 148 mm, đủ nội dung',
        n == 1 and c == (595, 420) and re.sub(r'\s+', '', t2) == re.sub(r'\s+', '', t),
        (n, c),
    )
    g.select_option('#modal [data-c=kho40]', 'a5x2')
    cho()
    f, _ = tai('#modal [data-a=vpdf]', 'x2.pdf')
    n, c, t3 = pdf(f)
    ck(
        '  hai phiếu một tờ: một chứng từ thì ra hai liên trên một trang A4',
        n == 1 and c == (595, 842) and t3.count('Người lập') == 2,
        (n, c),
    )
    ck('  phần mềm nhớ khổ giấy đã chọn', ev("()=>KT.S.company.khoPhieu") == 'a5x2')
    f, _ = tai('#modal [data-a=vsave]', 'x.html')
    h = b.new_page()
    h.goto('file://' + f)
    h.wait_for_timeout(400)
    q = os.path.join(TM, 'h.pdf')
    h.pdf(path=q, prefer_css_page_size=True, print_background=True)
    ck('  file HTML tải về in ra cũng đúng một trang như vậy', pdf(q)[0] == 1, pdf(q)[:2])
    h.close()
    ev("()=>{KT.S.company.khoPhieu='a4';KT.ui.closeModal()}")
    ev("()=>{KT.ui.go('in');KT.ui.render()}")
    cho(300)
    f, _ = tai('#page [data-a=pcpdf]', 'so.pdf')
    n, c, t = pdf(f)
    m = ev(
        "()=>KT.dan.trang(KT.ui.loc(KT.ui.printCat().find(x=>x.id===document.querySelector('#page [data-a=pcpdf]').dataset.k).fn())).length"
    )
    ck('Trung tâm in: nút PDF từng mục, số trang bằng bản xem trước', n == m, (n, m))
    f, _ = tai('#page [data-a=pcpdfall]', 'ca.pdf')
    n, c, t = pdf(f)
    ck('  tải một file PDF gồm mọi mục đã chọn', n > 20 and 'NHẬT KÝ CHUNG' in t and 'Mẫu số B01' in t, n)
    r = ev("()=>{const h=KT.ui.printCat().find(x=>/thuyết minh/i.test(x.name)).fn();return h.replace(/<[^>]+>/g,' ').slice(0,600)}")
    ck('  Thuyết minh báo cáo tài chính in đúng nội dung thuyết minh', 'THUYẾT MINH' in r and 'B09' in r, r)

    # 4. thể thức văn bản theo Nghị định 30/2020/NĐ-CP
    r = ev(
        "()=>{const h=KT.mau.html('cu_cong_tac',{so:'QD26-001',lap:'2026-12-05'}),T=KT.dan.trang(h),k=document.createElement('div');k.style.cssText='position:absolute;left:0;top:0';document.body.append(k);k.append(...T);const mm=x=>x*25.4/96,a=T[0].getBoundingClientRect(),nd=T[0].querySelector('.nd40').getBoundingClientRect(),q=[...T[0].querySelectorAll('b')].find(x=>/CỘNG HÒA/.test(x.textContent)),dong=q.getClientRects().length,o={n:T.length,trai:mm(nd.left-a.left),tren:mm(nd.top-a.top),phai:mm(a.right-nd.right),w:mm(a.width),dong,so1:!!T[0].querySelector('.so40'),so2:T[1]&&T[1].querySelector('.so40').textContent,chu:T[0].innerText,phong:getComputedStyle(T[0].querySelector('p')).fontFamily,co:parseFloat(getComputedStyle(T[0].querySelector('p')).fontSize)*nd.width/T[0].querySelector('.nd40').offsetWidth*.75};k.remove();return o}"
    )
    ck(
        'Quyết định: lề trái 30, phải 15, trên 20 mm trên giấy A4',
        abs(r['trai'] - 30) < 0.6 and abs(r['phai'] - 15) < 0.6 and abs(r['tren'] - 20) < 0.6 and abs(r['w'] - 210) < 0.6,
        r,
    )
    ck(
        '  quốc hiệu một dòng, Times New Roman, cỡ chữ 13 đến 14',
        r['dong'] == 1 and 'Times New Roman' in r['phong'] and 12.9 <= r['co'] <= 14.1,
        (r['dong'], r['phong'], r['co']),
    )
    ck('  trang đầu không đánh số, trang sau có số', not r['so1'] and (r['n'] == 1 or r['so2'] == '2'), (r['n'], r['so2']))
    ck(
        '  địa danh và ngày tháng dưới tiêu ngữ, số ở bên trái, địa chỉ ở chân trang đầu',
        'Cần Thơ, ngày 05 tháng 12 năm 2026' in r['chu']
        and 'Số: QD26-001' in r['chu']
        and 'Địa chỉ: 12 Trần Phú' in r['chu'].split('\n')[-1],
        r['chu'][:300],
    )
    r = ev("()=>[KT.dan.trang(KT.mau.html('unc',{})).map(t=>t.textContent).join(),KT.mau.html('unc',{})]")
    ck('Lời nhắc người lập chỉ hiện khi soạn, không in ra giấy', 'Ngân hàng có mẫu riêng' not in r[0] and 'Ngân hàng có mẫu riêng' in r[1])
    r = ev(
        "()=>{const v=KT.compute().vouchers.find(v=>KT.ui.voucherKind(v)==='chi');return KT.ui.voucherHtml(v,'chi').replace(/<[^>]+>/g,'|')}"
    )
    ck('  phiếu chi thiếu tên, địa chỉ thì có dòng chấm để viết tay', '......' in r, r[:400])

    # 5. soạn giấy, ZIP, điện thoại
    ev("()=>{KT.S.company.khoPhieu='a5n';KT.ui.act.mauin({dataset:{k:'de_nghi_tu'}})}")
    cho(300)
    f, _ = tai('#modal [data-a=s27pdf]', 'tu.pdf')
    n, c, t = pdf(f)
    ck(
        'Soạn giấy đề nghị tạm ứng: có chọn khổ và tải PDF A5',
        g.locator('#modal [data-c=kho40]').count() == 1 and n == 1 and c == (595, 420) and 'GIẤY ĐỀ NGHỊ TẠM ỨNG' in t,
        (n, c),
    )
    ev("()=>KT.ui.closeModal()")
    ck('  quyết định thì không có khổ A5', ev("()=>KT.dan.coPhieu(KT.mau.html('cu_cong_tac',{}))") is False)
    ev("()=>{KT.ui.go('in')}")
    cho()
    g.click('#page summary[data-a=zip35]')
    cho()
    ck('Mục tải cả năm bấm là mở ra', g.is_visible('#page [data-a=zipgo]'))
    [g.uncheck(f'#page [data-c=zipo][data-k={k}]') for k in ('thang', 'nam', 'dm', 'ps')]
    g.check('#page [data-c=zipo][data-k=ky]')
    f, ten = tai('#page [data-a=zipgo]', 'k.zip')
    z = zipfile.ZipFile(f)
    L = [x for x in z.namelist() if x.endswith('.pdf')]
    q = os.path.join(TM, 'z.pdf')
    open(q, 'wb').write(z.read([x for x in L if 'S03a-DN' in x][0]))
    n, c, t = pdf(q)
    ck('  file ZIP của kỳ đang chọn toàn PDF, mở đọc được', len(L) > 20 and n > 2 and 'NHẬT KÝ CHUNG' in t, (len(L), n, z.namelist()[:5]))
    g.set_viewport_size({'width': 390, 'height': 800})
    ev("()=>{KT.ui.go('mauct');document.querySelector('#page [data-a=vprint]').click()}")
    cho(300)
    r = ev(
        "()=>[document.documentElement.scrollWidth,...[...document.querySelectorAll('#xem40>*')].map(x=>x.getBoundingClientRect().right)]"
    )
    ck('Điện thoại: trang giấy thu vừa màn hình', all(x <= 390.5 for x in r), r)
    ev("()=>KT.ui.closeModal()")
    ck('Không có lỗi JavaScript', not loi, loi[:4])
    b.close()
print(f'\n{sum(kq)}/{len(kq)} đạt')
sys.exit(0 if all(kq) else 1)
