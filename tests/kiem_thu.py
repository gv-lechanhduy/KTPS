"""Kiểm thử KeToanPS.html trên trình duyệt thật. Chạy: python3 kiem_thu.py [file cũ để so]"""

import sys, tempfile, datetime, pathlib
from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).resolve().parent.parent / 'KeToanPS.html'
kq = []


def ck(ten, ok, ct=''):
    kq.append(ok)
    print(('ĐẠT  ' if ok else 'HỎNG ') + ten + (f'  [{ct}]' if ct != '' else ''))


PS = 'Số chứng từ\tNgày\tDiễn giải\tTK Nợ\tTK Có\tSố tiền\nPT001\t05/01/2026\tKhách A trả tiền\t111\t131\t5.000.000\nPC001\t2026-01-06\tTrả tiền điện\t6427\t111\t1.200.000\nBN001\t08/01/2026\tTrả NCC B\t331\t112\t20.000.000'
VT = 'VIETINBANK\t\t\t\t\nNgày giao dịch\tMô tả giao dịch\tNợ\tCó\tSố dư\n05/01/2026\tKhach B tra tien hang\t\t7.000.000\t7.000.000\n06/01/2026\tPhi dich vu\t11.000\t\t6.989.000\n07/01/2026\tLai tien gui\t\t2.000\t6.991.000'
Q = "()=>KT.S.journal.filter(l=>!l.tag).map(l=>[l.ct,l.ng,l.no,l.co,l.st].join('|'))"
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--no-sandbox'])

    def mo(f):
        g = b.new_context(viewport={'width': 1440, 'height': 900}).new_page()
        g.loi = []
        g.on('pageerror', lambda e: g.loi.append(str(e)))
        g.goto(f'file://{f}')
        g.wait_for_timeout(700)
        return g

    g = mo(HERE)
    dan = lambda t: (
        g.evaluate("()=>{KT.ui.go('ps');KT.ui.act.paste()}"),
        g.fill('#impx', t),
        g.wait_for_timeout(450),
        g.click('#impnext'),
        g.wait_for_timeout(100),
    )
    ck('Mở lần đầu có hệ thống tài khoản', g.evaluate('()=>KT.S.accounts.length') > 150)
    dan(PS)
    ck('Bảng nhật ký hiện 3 dòng để soát', g.locator('[data-c=imppsuse]').count() == 3)
    if len(sys.argv) > 2:
        g.screenshot(path=sys.argv[2] + '/dan1.png')
    g.click('#impgo')
    g.wait_for_timeout(300)
    ck(
        'Ghi đúng 3 dòng, đúng cột',
        g.evaluate(Q) == ['PT001|2026-01-05|111|131|5000000', 'PC001|2026-01-06|6427|111|1200000', 'BN001|2026-01-08|331|112|20000000'],
        g.evaluate(Q),
    )
    dan(PS)
    ck('Dán lần hai: bỏ chọn cả 3, khóa nút ghi', g.is_disabled('#impgo') and g.locator('[data-c=imppsuse]:checked').count() == 0)
    g.locator('[data-c=imppsuse]').first.check()
    g.click('#impgo')
    g.wait_for_timeout(300)
    ck('Tích lại 1 dòng thì ghi thêm đúng 1', len(g.evaluate(Q)) == 4)
    dan(VT)
    g.click('#impnext')
    t = g.inner_text('#impbody')
    ck(
        'Sổ phụ: bước soát hồ sơ có đủ 3 dòng, có danh sách cần có',
        g.locator('[data-a=kemcur]').count() == 3 and 'cần' in t and any(x in t for x in ('Bên ngoài cấp', 'Tùy cách trả')),
        t[-600:].replace('\n', ' '),
    )
    if len(sys.argv) > 2:
        g.screenshot(path=sys.argv[2] + '/dan2.png')
    g.locator('[data-a=kemcur]').nth(1).click()
    ck('Dòng phí nhận đúng nghiệp vụ', 'Phí ngân hàng' in g.inner_text('.dt'))
    g.locator('[data-c=kemr]').first.check()
    g.click('#impgo')
    g.wait_for_timeout(300)
    v = g.evaluate(
        "()=>KT.S.journal.filter(l=>/^112/.test(l.no+'')||/^112/.test(l.co+'')).slice(-3).map(l=>{const o=KT.S.vdoc[l.ct+'|'+l.ng];return [l.no,l.co,o&&o.kem&&o.kem.length,!!(o&&o.goc)]})"
    )
    ck('Hồ sơ của từng dòng sổ phụ được lưu', all(x[2] for x in v) and [x for x in v if str(x[0]).startswith('642')][0][3], v)
    try:
        import openpyxl

        w = openpyxl.Workbook()
        w.active.title = 'Bia'
        w.active['A1'] = 'x'
        s = w.create_sheet('NKC')
        s.append(['Số CT', 'Ngày', 'Diễn giải', 'TK Nợ', 'TK Có', 'Số tiền'])
        s.append(['UNC9', datetime.date(2026, 2, 3), 'Nộp BHXH', 3383, 112, 1234567])
        f = tempfile.mktemp('.xlsx')
        w.save(f)
        g.evaluate("()=>{KT.ui.go('ps');KT.ui.act.paste()}")
        with g.expect_file_chooser() as fc:
            g.click('[data-a=impfile]')
        fc.value.set_files(f)
        g.wait_for_timeout(600)
        g.click('#impgo')
        g.wait_for_timeout(300)
        ck('Mở file .xlsx, đúng trang tính và ngày', g.evaluate(Q)[-1] == 'UNC9|2026-02-03|3383|112|1234567', g.evaluate(Q)[-1])
    except ImportError:
        ck('Mở file .xlsx (cần openpyxl)', False)
    r = g.evaluate(
        '''()=>{const T=['Cong ty Hau Giang tra tien','Tổng công ty Điện lực thu tiền điện','Ton Hoa Sen mua hang','Cộng tác viên nhận thù lao','Cộng phát sinh','Tổng cộng','Số dư cuối kỳ','Cộng'];const x=KT.imp.table('Ngày\\tDiễn giải\\tThu\\tChi\\n'+T.map((d,i)=>'0'+(i+1)+'/11/2026\\t'+d+'\\t1000\\t').join('\\n'));return [KT.imp.build(x,x.roles,{tk:'112'}).map(e=>e.dg),x.skip.length]}'''
    )
    ck('Không bỏ nhầm “Công ty…”, vẫn bỏ dòng cộng', len(r[0]) == 4 and r[1] == 4, r)
    r = g.evaluate(
        "()=>[['Cong ty Hau Giang tra tien hang','in'],['Khach thanh toan HD 12','in'],['Rut tien mat','in'],['Tra tien NCC B','out'],['Nop tien mat vao TK','in']].map(x=>KT.imp.suggest({dg:x[0],dir:x[1]},{tk:'112'}).du)"
    )
    ck('Gợi ý tài khoản đúng chiều tiền', r == ['131', '131', '111', '331', '111'], r)
    # báo cáo
    DEMO = "()=>{KT.setState(KT.buildDemo());const x=KT.rep.b01('2026-10-31').cur,t=KT.rep.cdps('2026-01-01','2026-10-31').rows.at(-1),c=KT.tax.cit(2026).v;return {ts:x[280]??x[270],nv:x[440],a:x[100],bb:x[200],n:x[300],v:x[400],pn:t.pn,c8:c.C8,c12:c.C12,g:c.g30,cong:KT.rep.b02('2026-01-01','2026-10-31').cur[60]}}"
    d = g.evaluate(DEMO)
    ck('B01 dữ liệu mẫu cân', d['ts'] == d['nv'], d)
    ck('Giảm 30% TNDN', d['c12'] == 30244048 and d['c8'] == 43205783, (d['c8'], d['g'], d['c12']))
    if len(sys.argv) > 1 and sys.argv[1] != '-':
        d = g.evaluate(
            DEMO.replace(
                '()=>{',
                "()=>{const dl=KT.defaultLegal;KT.defaultLegal=()=>{const x=dl();x.tndn.giam30.tran=-1;return x};KT.S.legal.tndn.giam30.tran=-1;",
                1,
            )
        )
        g.reload()
        g.wait_for_timeout(700)
        o = mo(sys.argv[1]).evaluate(
            DEMO.replace(
                '()=>{',
                "()=>{const dl=KT.defaultLegal;KT.defaultLegal=()=>{const x=dl();if(x.tndn.giam30)x.tndn.giam30.tran=-1;return x};if(KT.S.legal.tndn.giam30)KT.S.legal.tndn.giam30.tran=-1;",
                1,
            )
        )
        ck(
            'Khi tắt giảm 30%, số liệu mẫu giống hệt bản trước',
            all(o[k] == d[k] for k in ('ts', 'nv', 'a', 'bb', 'n', 'v', 'pn', 'c8', 'cong')),
            o,
        )
    r = g.evaluate("""()=>{let bad=[];for(let s=0;s<40;s++){const S=KT.newState();S.accounts=KT.defaultAccounts();S.company.fyStart='2026-01-01';const A=S.accounts.map(a=>a.code).filter(c=>!/^(133|62|911)/.test(c)&&!S.accounts.some(x=>x.code!==c&&x.code.startsWith(c)));let q=s*7919+13;const R=()=>(q=(q*1103515245+12345)%2147483648)/2147483648;
      for(let i=0;i<150;i++){let n=A[Math.floor(R()*A.length)],c=A[Math.floor(R()*A.length)];if(n===c||/^133/.test(c)||/^133/.test(n))continue;S.journal.push({ct:'K'+i,ng:'2026-0'+(1+i%9)+'-10',no:n,co:c,st:Math.round(R()*1e7)+1,dt:R()<.5?'X':'Y',dg:'t'})}
      KT.setState(S);const b=KT.rep.b01('2026-12-31');if(Math.abs(b.diff)>1)bad.push([s,b.diff])}return bad}""")
    ck('B01 cân với 40 bộ bút toán ngẫu nhiên (trừ 133 dư Có và 62x chưa kết chuyển: phần mềm phải báo lệch)', r == [], r[:4])
    r = g.evaluate("""()=>{const S=KT.buildDemo();S.legal=JSON.parse(JSON.stringify(S.legal));for(const v of [1,2,3,4])S.legal.luongTT[v]=S.legal.luongTT[v].filter(x=>x.from<'2027');S.legal.luongCoSo[0].v=111;delete S.legal.tndn.giam30;delete S.legal.bh.tnldGiam;KT.setState(S);const a=m=>KT.hr.legalAt(m);
      return [a('2026-12').luongTT,a('2027-01').luongTT,a('2027-01').bh.nsd.bhxh,a('2027-02').bh.nsd.bhxh,a('2027-12').bh.nsd.bhxh,a('2028-01').bh.nsd.bhxh,!!KT.S.legal.tndn.giam30,KT.S.legal.luongCoSo[0].v]}""")
    ck('Dữ liệu cũ nhận mức 2027, giữ mức đã sửa', r == [4730000, 5080000, 0.175, 0.173, 0.173, 0.175, True, 111], r)
    r = g.evaluate(
        """()=>{KT.setState(KT.buildDemo());const P=(st)=>{KT.S.journal.push({id:'z',ct:'HDZ',ng:'2026-11-02',no:'131',co:'5111',st,dg:'x',dt:'KH001'});KT.touch(true)};const o=[KT.tax.cit(2026).g30.dt];P(10e9-o[0]);o.push(KT.tax.cit(2026).g30.on);P(1);o.push(KT.tax.cit(2026).g30.on,KT.tax.cit(2026).v.g30);KT.setState(KT.buildDemo());KT.S.filings['tndn:2026']={tat30:true};KT.touch(true);o.push(KT.tax.cit(2026).v.C12);return o}"""
    )
    ck('Ngưỡng 10 tỷ: bằng thì giảm, hơn 1 đồng thì thôi; tắt được', r[1:] == [True, False, 0, 43205783], r)
    # luồng 1: mọi mẫu chứng từ mở được trên trang; ghi và theo dõi
    g.evaluate("()=>{KT.setState(KT.buildDemo());KT.ui.go('lap')}")
    n = g.evaluate('()=>KT.TPL.length')
    hong = g.evaluate(
        "()=>KT.TPL.filter(t=>{KT.ui.act.lappick({dataset:{id:t.id}});return !document.querySelector('#laphost #wzpv')||document.querySelectorAll('#laphost [data-i=wz]').length!==t.fields.length+1}).map(t=>t.id)"
    )
    ck(f'Lập chứng từ: đủ {n} mẫu, đủ trường', n == 46 and not hong, hong)
    g.evaluate("()=>KT.ui.act.lappick({dataset:{id:'thu_kh'}})")
    g.fill('#wz_ng', '20/10/2026')
    g.fill('#wz_dt', 'KH001')
    g.fill('#wz_tien', '1500000')
    g.fill('#wz_dg', 'Thu thử')
    a = g.evaluate('()=>KT.S.journal.length')
    g.locator('#laphost [data-i=wzk]').first.check()
    g.click('[data-a=lapsave]:not([data-in])')
    g.wait_for_timeout(200)
    r = g.evaluate("n=>KT.S.journal.slice(n).map(l=>[l.no,l.co,l.st,l.dt])", a)
    ck(
        'Ghi phiếu thu, ở lại trang, form trống',
        r == [['112', '131', 1500000, 'KH001']]
        and g.evaluate("()=>KT.S.journal.at(-1).ct").startswith('BC26-')
        and g.input_value('#wz_tien') == '',
        r,
    )
    g.click('[data-a=lapxem]')
    g.wait_for_timeout(200)
    t = g.inner_text('.dt')
    ck('Mở đúng chứng từ ở sổ theo dõi', 'Thu thử' in t and 'Đã có' in t, t[:60].replace('\n', ' '))
    g.locator('.dt [data-c=ctkem]').nth(1).check()
    g.wait_for_timeout(150)
    ck('Tích hồ sơ ở sổ theo dõi được lưu', g.evaluate("()=>KT.S.vdoc[KT.ui.sub.ctu.sel].kem.every(x=>x.ok)"))
    r = g.evaluate(
        "()=>{const S=KT.newState();S.accounts=KT.defaultAccounts();S.journal=[{ct:'01/PT-12',ng:'2026-12-01',no:'111',co:'131',st:5,dg:'a'},{ct:'01/PC-12',ng:'2026-12-01',no:'331',co:'111',st:7,dg:'b'}];S.vdoc={'PT9/12|2026-12-02':{goc:true}};KT.setState(S);return [KT.compute().vouchers.map(v=>v.key+':'+(v.type||{}).p),Object.keys(S.vdoc)]}"
    )
    ck('Số kiểu 01/PT-12, 01/PC-12 là hai chứng từ', sorted(r[0]) == ['01/PC-12:PC', '01/PT-12:PT'] and r[1] == ['PT9|2026-12-02'], r)
    # so tính năng với bản cũ: từng màn hình, từng nút, ô nhập, cột
    INV = '''()=>{KT.setState(KT.buildDemo());const o={};for(const r of Object.keys(KT.ui.routes)){KT.ui.go(r);const P=document.querySelector('#page'),q=(s,f)=>[...new Set([...P.querySelectorAll(s)].map(f))];o[r]=[].concat(q('[data-a]',e=>'nút '+e.dataset.a+(e.dataset.a==='go'?':'+e.dataset.id:'')),q('[data-c]',e=>'ô '+e.dataset.c+(e.dataset.c==='vdoc'?':'+e.dataset.k:'')),q('[data-i]',e=>'ô gõ '+(isNaN(e.dataset.i)?e.dataset.i:'')),q('th',e=>'cột '+e.textContent.trim()),q('option',e=>'chọn '+e.textContent.trim()))}
      return {o,act:Object.keys(KT.ui.act),chg:Object.keys(KT.ui.chg),tpl:KT.TPL.map(t=>t.id+':'+t.fields.map(f=>f.k)),rep:Object.keys(KT.rep),nav:Object.keys(KT.ui.routes).filter(r=>{KT.ui.go(r);return !document.querySelector('.nav a.on')})}}'''
    if len(sys.argv) > 1 and sys.argv[1] != '-':
        A = mo(sys.argv[1]).evaluate(INV)
        B = g.evaluate(INV)
        mat = {r: [x for x in v if x not in B['o'].get(r, [])] for r, v in A['o'].items()}
        mat = {k: v for k, v in mat.items() if v}
        ck(
            f"Không mất gì: {len(A['o'])} màn hình, {sum(map(len, A['o'].values()))} nút, ô, cột, lựa chọn",
            set(sum(mat.values(), []))
            <= {
                'chọn Thiếu hồ sơ đi kèm (đã chọn mẫu nhập)',
                'chọn Sửa chữa lớn TSCĐ',
                'chọn Doanh thu chưa thực hiện',
                'chọn Thặng dư vốn cổ phần',
                'nút khdkem',
                'cột Chứng từ, hồ sơ kèm',
                'chọn Chỉ dòng còn thiếu hồ sơ kèm',
                'chọn (không)',
            },  # chỉ đổi tên theo TT 99
            mat,
        )
        for k in ('act', 'chg', 'tpl', 'rep'):
            x = [
                y
                for y in A[k]
                if y not in B[k]
                and not (
                    k == 'tpl'
                    and any(
                        z.split(':')[0] == y.split(':')[0] and set(y.split(':')[1].split(',')) <= set(z.split(':')[1].split(','))
                        for z in B[k]
                    )
                )
            ]
            ck(f'Không mất {k} ({len(A[k])} cũ, {len(B[k])} mới)', not x, x)
        print('Không có trong menu, cũ:', A['nav'], 'mới:', B['nav'])
    g.evaluate("()=>KT.setState(KT.buildDemo())")
    m = g.evaluate(
        "()=>Object.keys(KT.ui.routes).filter(r=>{try{KT.ui.go(r);return !document.querySelector('#page').innerText.trim()}catch(e){return true}})"
    )
    n = g.evaluate("()=>Object.keys(KT.ui.routes).length")
    ck('77 màn hình mở được, không lỗi', n == 77 and not m and not g.loi, (n, m, g.loi))
print(f'\n{sum(kq)}/{len(kq)} đạt')
sys.exit(0 if all(kq) else 1)
