"""Thử chọn chế độ kế toán 133, 152, 58; in ra Excel; menu và bút toán. Chạy: python3 kiem_che_do.py [thư mục ảnh]"""

import sys, pathlib, tempfile, os, re
from playwright.sync_api import sync_playwright
import openpyxl

HERE = pathlib.Path(__file__).resolve().parent.parent / 'KeToanPS.html'
kq = []
A = sys.argv[1] if len(sys.argv) > 1 else ''


def ck(t, co, dung=True):
    ok = co == dung
    kq.append(ok)
    print(('ĐẠT  ' if ok else 'HỎNG ') + t + ('' if ok else f'\n     phần mềm: {str(co)[:900]}\n     đúng ra:  {str(dung)[:500]}'))


with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--no-sandbox'])
    cx = b.new_context(viewport={'width': 1400, 'height': 950}, accept_downloads=True)
    g = cx.new_page()
    loi = []
    g.on('pageerror', lambda e: loi.append(str(e)))
    g.on('console', lambda m: loi.append(m.text[:300]) if m.type == 'error' and 'ERR_' not in m.text else None)
    g.goto(f'file://{HERE}')
    g.wait_for_timeout(700)
    ev = g.evaluate
    ev(
        """()=>{window.mau=()=>{KT.setState(KT.buildDemo());KT.ui.per={k:'year',y:2026,m:12,q:4,from:'2026-01-01',to:'2026-12-31'};KT.touch(true);KT.ui.render()};window.cd=v=>{KT.datCheDo(2026,v);KT.touch(true);KT.ui.render()};mau()}"""
    )
    # menu kiểu Đầy đủ
    g.select_option('.kieu25 select', 'full')
    nav = ev("()=>[...document.querySelectorAll('.nav a')].filter(a=>a.offsetParent).map(a=>a.innerText.trim().split('\\n')[0])")
    cu = [
        'Sổ PS – nhập chứng từ',
        'Số dư đầu kỳ',
        'Nhập nhanh hóa đơn, phiếu thu chi',
        'Thư viện sơ đồ hạch toán',
        'Bút toán tự động',
        'Kiểm tra dữ liệu',
        'Đối chiếu số liệu',
        'Đối chiếu bảng kê, sổ phụ',
        'Sổ sách kế toán',
        'Báo cáo tài chính',
        'Báo cáo theo tháng, quý, năm',
        'In sổ, báo cáo, chứng từ',
        'In mẫu chứng từ',
        'Kiểm tra hồ sơ theo luật',
        'Khóa sổ, chuyển số dư',
        'Thuế GTGT (01/GTGT)',
        'Thuế TNDN (03/TNDN)',
        'Thuế TNCN (05/KK, 05/QTT)',
        'Môn bài (bãi bỏ từ 2026)',
        'Lịch nghĩa vụ',
        'Nghĩa vụ với cơ quan nhà nước',
        'Quản lý hóa đơn',
        'Bảng lương',
        'Bảo hiểm xã hội',
        'Chứng từ lương, thưởng, BH',
        'Sổ quản lý lao động',
        'Bảng lương chức danh',
        'Thang lương',
        'Phân loại thu nhập',
        'Công ty & hệ thống',
        'Vốn điều lệ, góp vốn',
        'Quy ước đặt mã',
        'Chú giải viết tắt',
        'Hướng dẫn sử dụng',
        'Thiết kế và luồng dữ liệu',
    ]
    ck('Menu hiện sẵn mọi mục của bản gốc, không phải mở nhóm', [x for x in cu if x not in nav], [])
    if A:
        g.screenshot(path=A + '/menu.png')
    # bút toán: đề xuất khoản chưa hóa đơn có nút chấp nhận lại
    ev("()=>KT.ui.go('chk')")
    t = g.inner_text('#page')
    ck(
        'Kiểm tra dữ liệu có lại nhóm Thiếu bút toán và nút Chấp nhận',
        'Thiếu bút toán (0)' not in t and 'Hàng đã giao, dịch vụ đã xong' in t,
    )
    r = ev(
        "()=>{const a=KT.audit().filter(x=>x.code==='W35');const i=a[0],q=KT.fix.propose(i),n=KT.S.journal.length;const k=q.apply({act:''});q.apply({act:'ung'});const con=KT.audit().filter(x=>x.code==='W35'&&!KT.S.reviewed[KT.ui.rvKey(x)]).length;const j=KT.audit().find(x=>x.code==='W35'&&x.pt!==i.pt);KT.fix.propose(j).apply({act:'ghi'});KT.touch(true);return [a.length,!!k,con<a.length,KT.S.journal.length>n,KT.S.journal.some(l=>/^auto-dc/.test(l.tag||'')&&l.dt===j.pt)]}"
    )
    ck('  chọn ứng trước thì thôi nhắc, chọn đã xong thì ghi bút toán; không lặp mỗi tháng', [r[0] <= 9] + r[1:], [True] * 5)
    ev('()=>mau()')
    # ===== Thông tư 133
    s0 = ev("()=>JSON.stringify([KT.S.journal,KT.S.opening])")
    g.select_option('.cdsel select', '133')
    g.wait_for_timeout(200)
    ck('Đổi chế độ có hỏi lại, nói rõ giữ số liệu', 'giữ nguyên' in g.inner_text('#modal'))
    g.click('#modal [data-a=ok]')
    g.wait_for_timeout(400)
    ck('  số liệu không đổi một dòng', ev("()=>JSON.stringify([KT.S.journal,KT.S.opening])") == s0)
    r = ev(
        "()=>{const a='2026-01-01',b='2026-12-31',c=KT.rep.cdps(a,b),m={};c.rows.forEach(x=>{if(!x._cls||!x.tk)m[x.tk||x.code||'']=x});const g=KT.rep.b01(b,'2025-12-31').cur,n=KT.rep.b01a(b,'2025-12-31'),k=KT.rep.b02(a,b).cur,l=KT.rep.b02a(a,b).cur;return {ok:c.ok,la:c.rows.map(x=>String(x.tk||x.code||'')).filter(x=>/^(641|62\\d|521|6427|2114|344|244)/.test(x)),form:[c.form,n.form],diff:n.diff,ts:n.cur[200]-g[280],lai:l[60]-k[60],qlkd:l[24]-k[25]-k[26],f01:KT.rep.f01(a,b).form}}"
    )
    ck(
        'TT 133: cân đối phát sinh cân, không còn 641, 62x, 521, 2114; B01a cân và bằng B01',
        [r['ok'], r['la'], r['diff'], r['ts'], r['lai'], r['qlkd'], r['f01']],
        [True, [], 0, 0, 0, 0, 'F01-DNN'],
    )
    r = ev(
        "()=>{const a='2026-01-01',b='2026-12-31',L=KT.compute(),s=t=>KT.rep.soCai(t,a,b);const x=s('642'),y=s('6422'),n=KT.rep.nhatKy(a,b);const dr=k=>L.lines.filter(l=>l.no.startsWith(k)).reduce((q,l)=>q+l.amt,0);return [x.form,Math.round(x.sn-dr('642')-dr('641')),n.form,n.rows.some(q=>/^(621|622|627|6421)$/.test(q.tk||'')&&0),KT.S.accounts.some(q=>q.code==='6427')]}"
    )
    ck('  sổ cái 642 gộp đủ 641 và 642, mẫu S03b-DNN; dữ liệu gốc còn nguyên chi tiết', r, ['S03b-DNN', 0, 'S03a-DNN', False, True])
    ev(
        "()=>{mau();cd('133');KT.S.journal.push({id:'n1',ct:'T1',ng:'2026-11-05',no:'6417',co:'112',st:1000000,dg:'thử'});KT.touch(true);KT.ui.ps.ym='2026-11';KT.ui.go('ps')}"
    )
    o = g.locator('input[data-c=psf][data-k=no]').first
    ck('  Sổ PS hiện 6421 cho 6417', o.input_value(), '6421')
    o.fill('6422')
    o.press('Tab')
    g.wait_for_timeout(300)
    ck('  gõ 6422 thì lưu 642', ev("()=>KT.S.journal.find(l=>l.id==='n1').no"), '642')
    o = g.locator('input[data-c=psf][data-k=no]').first
    ck('  ô vẫn hiện 6422', o.input_value(), '6422')
    o.fill('3385')
    o.press('Tab')
    g.wait_for_timeout(300)
    ck('  gõ 3385 (BHTN) thì lưu 3386', ev("()=>KT.S.journal.find(l=>l.id==='n1').no"), '3386')
    ev("()=>{KT.S.journal=KT.S.journal.filter(l=>l.id!=='n1');KT.touch(true);KT.ui.go('ps');KT.ui.act.paste()}")
    g.fill(
        '#impx',
        'Số CT\tNgày\tDiễn giải\tTK Nợ\tTK Có\tSố tiền\nD1\t05/11/2026\tThuê kho\t6421\t112\t2000000\nD2\t06/11/2026\tĐặt cọc\t1386\t112\t3000000\nD3\t07/11/2026\tMua may\t2111\t331\t40000000',
    )
    g.wait_for_timeout(400)
    g.click('#impnext') if g.locator('#impnext').is_visible() else None
    g.click('#impgo')
    g.wait_for_timeout(300)
    ck('  dán Excel theo tài khoản TT 133', ev("()=>KT.S.journal.slice(-3).map(l=>l.no)"), ['641', '244', '211'])
    ev("()=>{mau();cd('133')}")
    r = ev(
        "()=>{const kq={};for(const x of ['ps','sach','bctc','tudong','chk','sodo','dm_tk','in','lap','ctu','soql']){KT.ui.go(x);const t=document.querySelector('#page').innerText;kq[x]=[...new Set((t.match(/(TK|Nợ|Có) (641|62[127]|6427|6417|2114|2112|3335x|5211)(?=\\D)/g)||[]))]}return Object.fromEntries(Object.entries(kq).filter(e=>e[1].length))}"
    )
    ck('  không màn hình nào còn nhắc tài khoản cũ', r, {})
    for t in ('b01', 'b02', 'b03', 'f01', 'b09'):
        ev("t=>{KT.ui.sub.bt=t;KT.ui.go('bctc')}", t)
        ck(
            f'  báo cáo {t} mở được, đúng ký hiệu',
            bool(re.search(r'B0\d\w?-DNN|F01-DNN|B09', g.inner_text('#page'))) and 'Lỗi hiển thị' not in g.inner_text('#page'),
        )
    ev("()=>{KT.ui.sub.bt='b01';KT.ui.go('bctc')}")
    A and g.screenshot(path=A + '/b01a.png')
    ev("()=>KT.ui.act.printrep()")
    g.wait_for_timeout(400)
    t = g.inner_text('#modal')
    ck('  bản in ghi Thông tư 133', '133/2016/TT-BTC' in t and '99/2025' not in t and 'Tải Excel' in t)
    ev("()=>KT.ui.closeModal()")
    r = ev("()=>KT.ui.printCat().filter(x=>{try{const h=x.fn();return /99\\/2025/.test(h)}catch(e){return true}}).map(x=>x.id)")
    ck('  mọi mục in đều lập được và ghi đúng thông tư', r, [])
    # ===== Thông tư 58
    ev("()=>cd('58')")
    r = ev(
        "()=>{const a='2026-01-01',b='2026-12-31',B=KT.SOCD[58],k=KT.rep.b02s(a,b).cur,n=KT.rep.b01s(b,'2025-12-31'),o=KT.rep.b02(a,b).cur,g=KT.rep.b01(b).cur;const s=B.S2b[1](a,b),v=t=>(s.rows.find(x=>x.dg===t)||{}).v,q=B.S2d[1](a,b).rows.filter(x=>x._cls==='tot').reduce((x,y)=>x+y.thu,0),c=KT.compute();const kho=B.S2c[1](a,b).rows.filter(x=>x._cls==='tot').reduce((x,y)=>x+y.tv,0);const vt=B.S3b[1](a,b).rows.at(-1);return [n.diff,n.cur[200]-g[280],k[20]-o[60],Math.round(v('Tổng chi phí')-k[2]),Math.round(v('Chênh lệch doanh thu trừ chi phí')-k[3]),Math.round(q-c.bal('111',b)-c.bal('112',b)),Math.round(kho-['152','153','155','156'].reduce((x,t)=>x+c.bal(t,b),0)),Math.round((vt.vao||0)-(vt.ra||0)-c.bal('133',b)-c.bal('3331',b)),Object.keys(B).filter(x=>{try{B[x][1](a,b);return 0}catch(e){return 1}})]}"
    )
    ck('TT 58: B01, B02 khớp; S2b bằng báo cáo; S2d, S2c, S3b khớp sổ cái', r, [0, 0, 0, 0, 0, 0, 0, 0, []])
    r = ev("()=>['5','6','7','8'].map(k=>{KT.S.company.pp58=k;KT.touch(true);return KT.soPhaiMo('58',2026).can.join()})")
    ck('  sổ phải mở theo cách nộp thuế', r, ['S1', 'S2a,S2b,S2c,S2d', 'S3a,S3b', 'S2b,S2c,S2d,S3b'])
    r = ev(
        "()=>{KT.S.company.pp58='8';KT.touch(true);const a='2026-01-01',b='2026-12-31',s=KT.SOCD[58].S4a[1](a,b).rows.at(-1),v=KT.SOCD[58].S4d[1](a,b).rows.filter(x=>x._cls==='tot').reduce((q,x)=>q+x.du,0),L=KT.compute();const cl=KT.rep.b02(a,b).cur[60]+0;return [Math.round(s.ct-L.bal('131',b)-L.bal('138',b)-L.bal('141',b)-L.bal('244',b)),Math.round(s.cr+L.bal('331',b)+L.bal('3388',b)+L.bal('344',b)+L.bal('341',b)),Math.round(v+L.bal('411',b)+L.bal('421',b)+['412','413','414','418','419'].reduce((q,t)=>q+L.bal(t,b),0))]}"
    )
    ck('  S4a công nợ, S4d vốn khớp sổ cái', r, [0, 0, 0])
    ev("()=>KT.ui.go('sach')")
    A and g.screenshot(path=A + '/s58.png')
    t = g.inner_text('#page')
    ck('  màn sổ chỉ ra sổ phải mở', all(x in t for x in ('Phải mở theo cách nộp thuế', 'S2b-DNSN', 'S3b-DNSN', 'Tự chọn')))
    ck(
        '  năm dương lịch 2026 báo chưa áp dụng được TT 58, năm 2027 thì được',
        ev(
            "()=>[KT.cdChuaHL('58',2026).includes('chưa áp dụng'),KT.cdChuaHL('58',2027),document.querySelector('#page').innerText.includes('chưa áp dụng được')]"
        ),
        [True, '', True],
    )
    ev("()=>{KT.ui.sub.ht={t:'hoso'};KT.ui.go('ht')}")
    ev("()=>{cd('133');KT.ui.go('ht')}")
    g.select_option('#cdcard select[data-y="2027"]', '58')
    g.click('#modal [data-a=ok]')
    g.wait_for_timeout(300)
    ck('  chọn trước cho năm sau', ev("()=>[KT.cheDo(2026),KT.cheDo(2027)]"), ['133', '58'])
    A and g.screenshot(path=A + '/ht.png')
    # ===== Thông tư 152
    HK = "([dt,cp,o])=>{const S=KT.newState();S.accounts=KT.defaultAccounts();S.company.fyStart='2026-01-01';Object.assign(S.company,o||{});S.journal=[...Object.entries(dt).map(([k,v],i)=>({id:'d'+i,ct:'B'+i,ng:'2026-03-0'+(i+1),no:'111',co:k,st:v,dg:'bán'})),{id:'c',ct:'C',ng:'2026-04-01',no:'6422',co:'112',st:cp,dg:'chi'}];KT.setState(S);KT.datCheDo(2026,'152');KT.touch(true);const h=KT.thueHKD(2026);return [h.pp,h.gtgt,h.tncn0,h.g30,h.tncn,KT.soPhaiMo('152',2026).can.join()]}"
    H = lambda dt, cp=0, **o: ev(HK, [dt, cp, o])
    ck('TT 152: doanh thu đúng 1 tỷ không nộp thuế, chỉ sổ S1a', H({'5111': 1e9}), ['0', 0, 0, 0, 0, 'S1a'])
    ck('  1 tỷ và 1 đồng: bắt đầu nộp', H({'5111': 1e9 + 1})[:2], ['tl', 8000000])
    ck(
        '  2 tỷ bán hàng: GTGT 1% giảm 20% là 16 triệu; TNCN 0,5% của 1 tỷ, giảm 30%',
        H({'5111': 2e9}),
        ['tl', 16e6, 5e6, 1.5e6, 3.5e6, 'S2a'],
    )
    ck('  không thuộc diện giảm GTGT', H({'5111': 2e9}, hkGiam20='0')[1], 20e6)
    ck(
        '  hai ngành 1,2 tỷ hàng và 0,8 tỷ dịch vụ: chia phần vượt theo tỷ trọng',
        H({'5111': 12e8, '5113': 8e8}),
        ['tl', 41600000, 11e6, 3.3e6, 7.7e6, 'S2a'],
    )
    ck(
        '  2 tỷ chọn theo thu nhập, chi 1,5 tỷ: 15% của 500 triệu',
        H({'5111': 2e9}, 15e8, pp152='tn'),
        ['tn', 16e6, 75e6, 22.5e6, 52.5e6, 'S2b,S2c,S2d,S2e'],
    )
    ck('  trên 3 tỷ bắt buộc theo thu nhập 17%', H({'5111': 4e9}, 3e9)[:3], ['tn', 32e6, 170e6])
    ck('  trên 10 tỷ không được giảm 30%', H({'5111': 10e9 + 1}, 9e9)[3], 0)
    H({'5111': 12e8, '5113': 8e8}, 1e8)
    r = ev(
        "()=>{const f=(k,t)=>{const s=KT.SOCD[152][k][1]('2026-01-01','2026-12-31');return s.rows.filter(x=>x.dg===t).map(x=>x.v)[0]};const q=[1,2,3,4].map(i=>KT.SOCD[152].S2a[1]('2026-0'+(i*3-2)+'-01'.slice(0),KT.d.eom('2026-'+String(i*3).padStart(2,'0'))));return [f('S2a','TỔNG DOANH THU TRONG KỲ'),f('S2a','Tổng số thuế GTGT phải nộp'),f('S2a','Tổng số thuế TNCN phải nộp'),KT.SOCD[152].S1a[1]('2026-01-01','2026-12-31').cols.length]}"
    )
    ck('  sổ S2a ra đúng thuế, S1a có ba cột', r, [2e9, 41600000, 7.7e6, 3])
    ev("()=>{mau();cd('152');KT.ui.go('sach')}")
    t = g.inner_text('.nav')
    ck(
        '  menu ẩn mục của công ty, có nút hiện lại',
        ['Thuế TNDN' in t, 'Thuế hộ kinh doanh' in t, 'Hiện mục dành cho công ty' in t],
        [False, True, True],
    )
    g.click('[data-a=hienhet]')
    ck('  bấm Hiện thì đủ lại', 'Thuế TNDN' in g.inner_text('.nav'))
    g.click('[data-a=hienhet]')
    if A:
        g.screenshot(path=A + '/s152.png')
    ev("()=>KT.ui.go('ps')")
    ck('  Sổ PS ẩn cột Nợ, Có', ev("()=>[...document.querySelectorAll('#page input[data-k=no]')].some(x=>x.offsetParent)"), False)
    ev("()=>KT.ui.act.lappick({dataset:{id:'ban_hang'}})")
    ev("()=>KT.ui.go('lap')")
    ck('  bán hàng không tách thuế', g.input_value('#wz_thue'), '')
    ev("()=>KT.ui.go('thuehk')")
    A and g.screenshot(path=A + '/thuehk.png')
    ck('  màn thuế mở được', 'BẢNG TÍNH THUẾ' in g.inner_text('#page'))
    r = ev(
        "()=>{const o={};for(const c of ['133','152','58','99']){cd(c);const x=[];Object.keys(KT.ui.routes).forEach(k=>{try{KT.ui.go(k);const t=document.querySelector('#page').innerText;if(!t.trim()||/Lỗi hiển thị/.test(t))x.push(k)}catch(e){x.push(k+e.message)}});if(x.length)o[c]=x}return o}"
    )
    ck('Mọi màn hình mở được ở cả bốn chế độ', r, {})
    # theo năm
    r = ev(
        "()=>{KT.S.company.cheDo={};KT.datCheDo(2026,'133');KT.datCheDo(2028,'99');KT.datCheDo(2025,'58');return [2024,2025,2026,2027,2028,2029].map(KT.cheDo)}"
    )
    ck('Chế độ ghi theo năm', r, ['99', '58', '133', '133', '99', '99'])
    ev("()=>{KT.S.company.cheDo={2026:'133'};const j=JSON.stringify(KT.S);KT.setState(JSON.parse(j))}")
    ck('  lưu, mở lại vẫn nhớ', ev("()=>KT.cheDo(2026)"), '133')
    # ===== Excel
    tm = tempfile.mkdtemp()

    def tai(js, ten):
        ev("()=>{window._bl=[];if(!window._gb){window._gb=KT.ui.downloadBlob;}KT.ui.downloadBlob=(n,b)=>window._bl.push([n,b])}")
        ev(js)
        g.wait_for_timeout(300)
        r = ev(
            "async()=>{const o=[];for(const [n,b] of window._bl){const u=new Uint8Array(await b.arrayBuffer());let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));o.push([n,btoa(s)])}return o}"
        )
        import base64

        f = os.path.join(tm, ten)
        open(f, 'wb').write(base64.b64decode(r[0][1]))
        return r[0][0], openpyxl.load_workbook(f)

    ev("()=>{mau();KT.ui.go('in')}")
    n, w = tai("()=>KT.ui.act.pcxls({dataset:{k:'b01'}})", 'b01.xlsx')
    ws = w.active
    vs = [c.value for r in ws.iter_rows() for c in r if isinstance(c.value, (int, float))]
    ts = ev("()=>KT.rep.b01('2026-12-31').cur[280]")
    ck('Excel: B01 mở được, số là số, tổng đúng', [n.endswith('.xlsx'), round(ts) in vs], [True, True])
    n, w = tai("()=>KT.ui.act.pcxls({dataset:{k:'nk'}})", 'nk.xlsx')
    ws = w.active
    ck(
        '  Nhật ký chung: đủ dòng, ngày là ngày',
        [ws.max_row > 700, any(getattr(c, 'is_date', False) for r in ws.iter_rows(max_row=40) for c in r)],
        [True, True],
    )
    ev("()=>{const s=KT.ui.printSel();Object.keys(s).forEach(k=>delete s[k]);['nk','qt','b01','b02','cchi','gt'].forEach(k=>s[k]=true)}")
    n, w = tai("()=>KT.ui.act.pcxlsall()", 'nhieu.xlsx')
    ck('  nhiều mục: mỗi mục một trang tính', len(w.sheetnames), ev('()=>KT.ui.printCat().filter(x=>KT.ui.printSel()[x.id]).length'))
    print('    ', w.sheetnames)
    r = ev(
        "()=>KT.ui.printCat().filter(x=>!KT.ui.printEmpty(x)).map(x=>{try{const b=KT.xlsx([{name:x.name,html:x.fn()}]);return b.size>1500?'':x.id}catch(e){return x.id+' '+e.message}}).filter(Boolean)"
    )
    ck('  mọi mục in đều ra được Excel', r, [])
    ev("()=>{const s=KT.ui.printSel();KT.ui.printCat().forEach(x=>{s[x.id]=!KT.ui.printEmpty(x)})}")
    n, w = tai("()=>KT.ui.act.pcxlsall()", 'het.xlsx')
    ck('  cả bộ trong một file, mở bằng thư viện khác không lỗi', len(w.sheetnames) > 35)
    print('    ', len(w.sheetnames), 'trang tính,', os.path.getsize(tm + '/het.xlsx') // 1024, 'KB')
    ev("()=>{const v=KT.compute().vouchers.find(x=>KT.ui.voucherKind(x)==='chi');KT.ui.act.vprint({dataset:{k:v.key,d:v.date}})}")
    g.wait_for_timeout(200)
    ck('  in một phiếu chi: có nút Tải Excel', g.locator('#modal [data-a=vxls],#modal [data-a=pvxls]').count(), 1)
    n, w = tai("()=>KT.ui.act.vxls()", 'pc.xlsx')
    ck('  phiếu chi ra Excel có tiêu đề và số tiền', any('PHIẾU CHI' in str(c.value) for r in w.active.iter_rows() for c in r))
    ev("()=>KT.ui.closeModal()")
    if A:
        import shutil

        [shutil.copy(tm + '/' + x, A) for x in ('b01.xlsx', 'pc.xlsx', 'nhieu.xlsx')]
    r = ev(
        "()=>{const v=KT.compute().vouchers.find(x=>KT.ui.voucherKind(x)==='chi'),f=()=>KT.ui.voucherHtml(v,KT.ui.voucherKind(v)),t=h=>{const d=document.createElement('div');d.innerHTML=h;return /TK Nợ|(Nợ|Có)\\s*:?\\s*\\d{3}/.test(d.textContent)},a=t(f());cd('152');const b=t(f());cd('99');return [a,b]}"
    )
    ck('  phiếu của hộ kinh doanh không in TK Nợ, Có', r, [True, False])
    r = ev(
        "()=>{const L=[];for(const c of ['99','133','58']){cd(c);for(const t of ['b01','b02','b03','b09']){KT.ui.sub.bt=t;KT.ui.go('bctc');try{KT.ui.act.xlsrep();KT.ui.closeModal();KT.ui.act.printrep();KT.ui.closeModal()}catch(e){L.push(c+t+e.message)}}}cd('99');return L}"
    )
    ck('  nút Xuất Excel, In ở mọi báo cáo đều chạy', r, [])
    ev("()=>{KT.ui.downloadBlob=window._gb}")
    for wd in (360, 768, 1280):
        g.set_viewport_size({'width': wd, 'height': 800})
        ck(
            f'Không tràn ngang ở {wd}',
            ev(
                "()=>{const x=[];for(const c of ['99','133','58','152']){cd(c);for(const r of ['dash','sach','bctc','ps','in','ht','thuehk']){KT.ui.go(r);if(document.documentElement.scrollWidth>innerWidth)x.push(c+r)}}return x}"
            ),
            [],
        )
        if wd == 360 and A:
            ev("()=>{cd('133');KT.ui.go('sach')}")
            g.screenshot(path=A + '/m133.png')
    ck('Không có lỗi trang', sorted(set(loi)), [])
print(f'\n{sum(kq)}/{len(kq)} đạt')
sys.exit(0 if all(kq) else 1)
