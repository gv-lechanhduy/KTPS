"""Thử làm sổ từ sổ phụ và hóa đơn: ghép trùng, đầu kỳ, tiền mặt, giá vốn, kết chuyển, in; nhiều trường hợp công ty. Chạy: python3 kiem_lam_so.py [thư mục ảnh]"""

import sys, pathlib, tempfile, zipfile, os
from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).resolve().parent.parent / 'KeToanPS.html'
kq = []
A = sys.argv[1] if len(sys.argv) > 1 else ''


def ck(t, co, dung=True):
    ok = co == dung
    kq.append(ok)
    print(('ĐẠT  ' if ok else 'HỎNG ') + t + ('' if ok else f'\n     phần mềm: {str(co)[:1200]}\n     đúng ra:  {str(dung)[:700]}'))


CO = '1801234567'
TEN = 'CÔNG TY TNHH AN PHÚ'
H = 'Ký hiệu hóa đơn\tSố hóa đơn\tNgày lập\tMST người bán\tTên người bán\tMST người mua\tTên người mua\tTổng tiền chưa thuế\tTổng tiền thuế\tTổng tiền thanh toán\tTrạng thái hóa đơn\n'


def I(so, ng, mst, ten, ck_, r, tt='Hóa đơn mới', kh='C26TAA'):
    return f'{kh}\t{so}\t{ng}\t{mst}\t{ten}\t{CO}\t{TEN}\t{ck_}\t{round(ck_ * r)}\t{ck_ + round(ck_ * r)}\t{tt}'


def O(so, ng, mst, ten, ck_, r, tt='Hóa đơn mới', kh='C26TAP'):
    return f'{kh}\t{so}\t{ng}\t{CO}\t{TEN}\t{mst}\t{ten}\t{ck_}\t{round(ck_ * r)}\t{ck_ + round(ck_ * r)}\t{tt}'


def bang(*a):
    return H + '\n'.join(a)


def sp(dau, *a):
    s = 'Ngày giao dịch\tSố tiền ghi nợ\tSố tiền ghi có\tSố dư\tMô tả\n'
    for ng, v, dg in a:
        dau += v
        s += (
            f"{ng}\t{f'{-v:,}'.replace(',', '.') if v < 0 else ''}\t{f'{v:,}'.replace(',', '.') if v > 0 else ''}\t{dau:,}".replace(
                ',', '.'
            )
            + f'\t{dg}\n'
        )
    return s


with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--no-sandbox'])
    g = b.new_context(viewport={'width': 1366, 'height': 768}, accept_downloads=True).new_page()
    loi = []
    g.on('pageerror', lambda e: loi.append(str(e)))
    g.on('console', lambda m: loi.append(m.text[:300]) if m.type == 'error' and 'ERR_' not in m.text else None)
    g.goto(f'file://{HERE}')
    g.wait_for_timeout(700)
    ev = g.evaluate

    def moi(**o):
        ev(
            "([c,t,o])=>{const S=KT.newState();S.accounts=KT.defaultAccounts();Object.assign(S.company,{mst:c,name:t,loaiHinh:'TM',vonDieuLe:100000000},o);const cd=S.company.cd;delete S.company.cd;KT.setState(S);if(cd)KT.datCheDo(2026,cd);KT.ui.sub.lsY=0;KT.ui.sub.lamso=null;KT.ui.per={k:'year',y:2026,m:12,q:4};KT.touch(true)}",
            [CO, TEN, o],
        )

    def dua(s='', v='', r=''):
        ev(
            "([s,v,r])=>{const L=KT.ls;if(s)L.themSP(L.docSaoKe(s,'112'),'112');if(v)L.themHD(L.docDan(v,'in').out);if(r)L.themHD(L.docDan(r,'out').out);return L.ghep()}",
            [s, v, r],
        )

    def ghi():
        return ev("()=>KT.ls.ghi()")

    J = lambda: ev("()=>KT.S.journal.filter(l=>!l.tag).map(l=>[l.ng,l.no,l.co,l.st,l.dt||'',l.hd||''].join('|'))")
    B = lambda t, d='2026-12-31': ev("([t,d])=>Math.round(KT.compute().bal(t,d))", [t, d])
    LECH = "()=>{const L=KT.compute(),r=KT.recon(L.last,'2026-01-01');return [Math.round(KT.rep.b01('2026-12-31').diff),r.bad.map(c=>c.name+' '+c.diff)]}"
    # ===== A. ghép
    moi()
    dua(
        sp(
            100000000,
            ('05/01/2026', 55000000, 'CTY TNHH HOA SEN TT HD 15'),
            ('06/01/2026', -33000000, 'TT CTY THEP MINH QUAN HD 1201'),
            ('31/01/2026', -11000, 'Phi SMS'),
            ('31/01/2026', -22000, 'Phi quan ly TK'),
            ('10/02/2026', 22000000, 'CHUYEN KHOAN'),
            ('20/02/2026', -27500000, 'MINH QUAN TT HD 1250 1260'),
            ('10/03/2026', 100000000, 'HOA SEN TAM TRA'),
        ),
        bang(
            I('1201', '04/01/2026', '0301111111', 'Công ty Cổ phần Thép Minh Quân', 30000000, 0.1),
            I('1250', '05/02/2026', '0301111111', 'Công ty Cổ phần Thép Minh Quân', 15000000, 0.1),
            I('1260', '12/02/2026', '0301111111', 'Công ty Cổ phần Thép Minh Quân', 10000000, 0.1),
            I('55', '31/01/2026', '0100112437', 'Ngân hàng TMCP Ngoại thương Việt Nam', 30000, 0.1),
            I('3', '20/03/2026', '1800666666', 'Công ty Bao Bì Xanh', 5000000, 0.1, 'Hóa đơn đã bị hủy'),
        ),
        bang(
            O('15', '03/01/2026', '1800777777', 'Công ty TNHH Hoa Sen', 50000000, 0.1),
            O('16', '08/02/2026', '1800888888', 'Công ty TNHH Đại Lộc', 20000000, 0.1),
            O('17', '05/03/2026', '1800777777', 'Công ty TNHH Hoa Sen', 120000000, 0.1),
        ),
    )
    ck(
        'Ghép: đúng tiền và tên; gộp hai hóa đơn; phí ngân hàng; trả một phần; chỉ đúng tiền thì hỏi lại',
        ev("()=>{const o=KT.S.ls,I=new Map(o.inv.map(x=>[x.id,x.so]));return o.bank.map(b=>b.m?b.m.k+':'+b.m.inv.map(i=>I.get(i)):b.du)}"),
        ['chac:15', 'chac:1201', 'chac:55', 'chac:55', 'cothe:16', 'chac:1250,1260', 'phan:17'],
    )
    ck('  số dư đầu, cuối đọc từ sổ phụ', ev("()=>KT.S.ls.sp.map(x=>[x.open,x.close,x.n])"), [[100000000, 216467000, 7]])
    r = ghi()
    ck('  ghi 7 hóa đơn (bỏ tờ hủy), 7 dòng sổ phụ', [r['hd'], r['sp']], [7, 7])
    ck(
        '  khoản có ở cả hai nơi chỉ ghi chi phí, doanh thu một lần',
        [
            ev("()=>KT.S.journal.filter(l=>/^112/.test(l.co)&&/^(6|15)/.test(l.no)).length"),
            ev("()=>KT.S.journal.filter(l=>/^112/.test(l.no)&&/^511/.test(l.co)).length"),
            B('156'),
            -B('511'),
            B('6428') + B('6427'),
        ],
        [0, 0, 55000000, 190000000, 30000],
    )
    ck(
        '  công nợ còn lại đúng từng bên',
        [B('131'), B('331'), ev("()=>KT.ls.congNo().filter(x=>x.con>1).map(x=>x.hd+':'+x.con)")],
        [32000000, 0, ['17:32000000']],
    )
    n = len(J())
    dua(
        sp(100000000, ('05/01/2026', 55000000, 'CTY TNHH HOA SEN TT HD 15'), ('06/01/2026', -33000000, 'TT CTY THEP MINH QUAN HD 1201')),
        bang(I('1201', '04/01/2026', '0301111111', 'Công ty Cổ phần Thép Minh Quân', 30000000, 0.1)),
    )
    ck('  đưa lại dữ liệu cũ: không ghi thêm dòng nào', [ev("()=>KT.S.ls.bank.length"), ghi()['hd'], len(J()) - n], [0, 0, 0])
    dua(sp(216467000, ('02/04/2026', 32000000, 'HOA SEN TT NOT HD 17')))
    ck('  kỳ sau khách trả nốt: ghép với hóa đơn đã ghi trước', [ev("()=>KT.S.ls.bank[0].m.k"), ghi()['sp'], B('131')], ['chac', 1, 0])
    ev("()=>KT.undo()")
    ck('  hoàn tác một lần trả lại cả sổ lẫn danh sách chờ', [B('131'), ev("()=>KT.S.ls.bank.length")], [32000000, 1])
    # đã ghi thẳng chi phí trước khi có hóa đơn
    moi()
    ev(
        "()=>{KT.S.journal=[{id:'a',ct:'BN1',ng:'2026-01-10',no:'6427',co:'112',st:2200000,dg:'Dien luc Can Tho tien dien'}];KT.touch(true)}"
    )
    dua('', bang(I('88', '08/01/2026', '1800222222', 'Công ty Điện lực Cần Thơ', 2000000, 0.1)))
    r = ghi()
    ck(
        'Sổ đã ghi thẳng chi phí, nay có hóa đơn: nối lại, không thành hai lần',
        [r['noi'], B('6427'), B('1331'), B('331')],
        [1, 2000000, 200000, 0],
    )
    # ===== B. đi hết 8 bước, có tháng 12, quỹ thiếu
    moi(doanhThuNamTruoc=2000000000)
    dua(
        sp(
            100000000,
            ('05/01/2026', 110000000, 'CTY HOA SEN TT HD 1'),
            ('10/01/2026', -66000000, 'TT THEP MINH QUAN HD 2'),
            ('15/01/2026', -5000000, 'RUT TIEN MAT'),
            ('05/02/2026', -15000000, 'CHI LUONG THANG 01/2026'),
            ('20/12/2026', 55000000, 'HOA SEN TT HD 9'),
        ),
        bang(
            I('2', '04/01/2026', '0301111111', 'Công ty CP Thép Minh Quân', 60000000, 0.1),
            I('3', '10/02/2026', '1800444444', 'Nhà hàng Sông Hậu', 3000000, 0.08),
            I('4', '12/02/2026', '1800444445', 'Công ty Văn phòng phẩm Mỹ', 4000000, 0.1),
            I('5', '14/02/2026', '1800444446', 'Công ty Quảng cáo Sáng', 9000000, 0.1),
        ),
        bang(
            O('1', '03/01/2026', '1800777777', 'Công ty TNHH Hoa Sen', 100000000, 0.1),
            O('9', '15/12/2026', '1800777777', 'Công ty TNHH Hoa Sen', 50000000, 0.1),
        ),
    )
    ghi()
    ck(
        'Đầu kỳ: tự lấy tiền gửi, nhắc hỏi lương',
        ev("()=>KT.ls.dauKy().rows.filter(r=>r.de).map(r=>r.k+':'+r.de)"),
        ['112:100000000', '4111:100000000'],
    )
    ev("()=>KT.ls.ghiDauKy({'112':100000000,'156':20000000,'4111':100000000})")
    ck(
        '  hai bên tự cân, phần còn lại vào lợi nhuận năm trước',
        ev("()=>KT.S.opening.map(o=>o.tk+':'+o.no+':'+o.co)"),
        ['112:100000000:0', '156:20000000:0', '4111:0:100000000', '4211:0:20000000'],
    )
    ck(
        'Tiền mặt: dưới 5 triệu gợi ý trả tiền mặt, từ 5 triệu gợi ý còn nợ',
        ev("()=>KT.ls.tienMat().map(x=>x.hd+x.goi).sort()"),
        ['3tm', '4tm', '5no'],
    )
    ev("()=>{const c={};KT.ls.tienMat().forEach(x=>c[x.key]=x.goi);KT.ls.ghiTienMat(c)}")
    ck('  quỹ thiếu đúng số, đúng ngày', ev("()=>{const q=KT.ls.quy();return [q.min,q.at]}"), [-2640000, '2026-02-12'])
    ev("()=>KT.ls.buQuy('muon',2640000,'')")
    ck('  bù bằng tiền mượn chủ sở hữu: quỹ hết âm, ghi nợ 3388', [ev("()=>KT.ls.quy().min>=0"), B('3388')], [True, -2640000])
    ck('  tiền mượn vào quỹ trước khi thiếu', ev("()=>KT.S.journal.at(-1).ng"), '2026-02-12')
    r = ev("()=>KT.ls.datGV(2026,{k:'ton',v156:15000000}).lines.map(l=>[l.ng,l.st])")
    ck(
        'Giá vốn = đầu kỳ + mua − tồn cuối, chia theo doanh thu, kho không âm',
        [sum(x[1] for x in r), B('156'), [x[0] for x in r]],
        [65000000, 15000000, ['2026-01-31', '2026-12-31']],
    )
    ev("()=>KT.ls.ketChuyen()")
    r = ev(
        "()=>{const k=KT.ls.tinhKC(2026),v=KT.rep.b02('2026-01-01','2026-12-31').cur;return [k.n,k.chua,k.tndn,v[50],v[51]+v[52],v[60]]}"
    )
    ln = 150000000 - 65000000 - 3000000 - 4000000 - 9000000 - 15000000
    th = round(ln * 0.15 * 0.7)
    ck('Kết chuyển đủ tháng, có thuế TNDN 15% giảm 30%, lãi đúng số tính tay', r, [3, [], True, ln, th, ln - th])
    ck('Mọi sổ và báo cáo khớp nhau', ev(LECH), [0, []])
    ck('  không còn số dư 5xx, 6xx, 911', [B(t) for t in ('511', '632', '642', '641', '821', '911')], [0] * 6)
    # liên kết: sửa một nơi, mọi nơi đổi theo
    r = ev(
        "()=>{const j=KT.S.journal,g=()=>{const v=KT.rep.b02('2026-01-01','2026-12-31').cur;return {hd:KT.invList().find(x=>x.hd==='9').base,no:Math.round(KT.compute().bal('131','2026-12-31')),dt:v[1],lai:v[60],tn:-KT.compute().bal('3334','2026-12-31'),kt:KT.kcTable().filter(x=>x.st==='chưa'||x.st==='lệch').length,kho:Math.round(KT.compute().bal('156','2026-12-31')),vat:KT.tax.vatSeries('2026-12-31').at(-1).v[28]}};const a=g(),l=j.find(x=>x.hd==='9'&&x.co==='5111'),t=j.find(x=>x.hd==='9'&&x.co==='33311');l.st+=10000000;t.st+=1000000;KT.touch(true);KT.autoResync();KT.autoResync();const b=g();return [a,b]}"
    )
    a, c = r
    ck(
        'Sửa một hóa đơn: quản lý hóa đơn, công nợ, tờ khai GTGT, doanh thu, thuế TNDN, lãi, kết chuyển cùng đổi',
        [
            c['hd'] - a['hd'],
            c['no'] - a['no'],
            c['vat'] - a['vat'],
            c['dt'] - a['dt'],
            c['tn'] - a['tn'],
            c['lai'] - a['lai'],
            c['kt'],
            c['kho'],
        ],
        [10000000, 11000000, 1000000, 10000000, 1050000, 8950000, 0, 15000000],
    )
    ck('  sau khi sửa các sổ vẫn khớp', ev(LECH), [0, []])
    r = ev(
        "()=>{const y=2026,C=KT.ui.printCat(),m=KT.ls.boSo(y).map(k=>C.find(x=>x.id===k));return [m.filter(x=>!x).length,m.filter(x=>x&&KT.ui.printEmpty(x)).map(x=>x.id),m.map(x=>{try{return /undefined|NaN/.test(x.fn())?x.id:''}catch(e){return x.id+e.message}}).filter(Boolean),m.length>10]}"
    )
    ck('Bộ sổ tối thiểu: mục nào cũng có và lập được', r, [0, ['tscd'] if r[1] == ['tscd'] else [], [], True])
    # ===== C. các trường hợp khác
    moi()
    dua(
        sp(
            0,
            ('05/01/2026', 200000000, 'NGUYEN VAN A GOP VON'),
            ('10/01/2026', -12000000, 'TT THUE VAN PHONG CHO BA TRAN THI LAN'),
            ('31/01/2026', 5000, 'TRA LAI TIEN GUI'),
            ('02/02/2026', -30000000, 'NOP THUE GTGT Q1'),
        )
    )
    ck(
        'Chỉ có sổ phụ: nhận góp vốn, lãi, nộp thuế; tiền thuê phải hỏi',
        ev("()=>KT.S.ls.bank.map(b=>b.du+(b.ro===0?'?':''))")[0::2],
        ['4111', '515'],
    )
    ghi()
    ck('  số dư ngân hàng bằng sổ phụ', B('112'), 158005000)
    moi()
    dua(
        '',
        bang(I('1', '05/01/2026', '0301111111', 'Công ty Thép A', 10000000, 0.1)),
        bang(
            O('1', '06/01/2026', '', 'Khách lẻ không lấy hóa đơn', 2000000, 0.1),
            O('2', '07/01/2026', '1800777777', 'Công ty B', 8000000, 0.1),
        ),
    )
    ghi()
    ck(
        'Chỉ có hóa đơn: khách lẻ gợi ý thu tiền mặt',
        ev("()=>KT.ls.tienMat().map(x=>x.dir+x.hd+x.goi).sort()"),
        ['in1no', 'out1tm', 'out2no'],
    )
    moi(loaiHinh='DV', ngayDangKy='2026-02-01')
    ck('Công ty mới: không hỏi số dư đầu kỳ', ev("()=>!!KT.ls.dauKy().moi"))
    dua(
        '',
        bang(I('1', '05/03/2026', '0301111111', 'Công ty TNHH Toàn Cầu', 10000000, 0.1)),
        bang(O('1', '06/03/2026', '1800777777', 'Công ty B', 80000000, 0.1)),
    )
    ck('  công ty dịch vụ: mua vào chi phí, bán vào 5113', ev("()=>KT.S.ls.inv.map(KT.ls.cach)"), ['ql', '5113'])
    moi()
    dua(
        '',
        bang(
            I('7', '05/03/2026', '0301111111', 'Công ty Gộp Thuế', 10000000, 0.09),
            I('8', '06/03/2026', '0301111111', 'Công ty Gộp Thuế', -2000000, 0.1, 'Hóa đơn điều chỉnh'),
        ),
    )
    ghi()
    ck(
        'Hóa đơn hai thuế suất tách 8% và 10%; hóa đơn điều chỉnh giảm ghi ngược',
        [B('156'), B('1331'), B('331'), ev("()=>KT.S.journal.filter(l=>l.hd==='7'&&l.no==='1331').map(l=>l.thue+':'+l.st).sort()")],
        [8000000, 700000, -8700000, ['10:500000', '8:400000']],
    )
    ck(
        '  tờ khai GTGT đúng số thuế đầu vào',
        ev("()=>{const s=KT.tax.vatSeries('2026-03-31').find(x=>x.per.key==='2026-03');return [s.v[23],s.v[24]]}"),
        [8000000, 700000],
    )
    # XML và ZIP
    X = lambda so, ban, mua: (
        f'<HDon><DLHDon><TTChung><KHMSHDon>1</KHMSHDon><KHHDon>C26TXX</KHHDon><SHDon>{so}</SHDon><NLap>2026-04-0{so}</NLap><DVTTe>VND</DVTTe></TTChung><NDHDon><NBan><Ten>{ban[0]}</Ten><MST>{ban[1]}</MST></NBan><NMua><Ten>{mua[0]}</Ten><MST>{mua[1]}</MST></NMua><DSHHDVu><HHDVu><STT>1</STT><THHDVu>Giấy A4 &amp; bút</THHDVu><DVTinh>Ram</DVTinh><SLuong>10</SLuong><DGia>50000</DGia><ThTien>500000</ThTien><TSuat>8%</TSuat></HHDVu></DSHHDVu><TToan><THTTLTSuat><LTSuat><TSuat>8%</TSuat><ThTien>500000</ThTien><TThue>40000</TThue></LTSuat></THTTLTSuat><TgTCThue>500000</TgTCThue><TgTThue>40000</TgTThue><TgTTTBSo>540000</TgTTTBSo></TToan></NDHDon></DLHDon></HDon>'
    )
    tm = tempfile.mkdtemp()
    z = os.path.join(tm, 'hd.zip')
    w = zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED)
    w.writestr('a/1.xml', X(1, ('Nhà sách Trẻ', '0309999999'), (TEN, CO)))
    w.writestr('a/2.xml', X(2, (TEN, CO), ('Trường Tiểu học 1', '1800999999')))
    w.close()
    import openpyxl

    wb = openpyxl.Workbook()
    ws = wb.active
    ws.append(['DANH SÁCH HÓA ĐƠN'])
    [
        ws.append([int(c) if c.lstrip('-').isdigit() and i in (7, 8, 9) else c for i, c in enumerate(l.split('\t'))])
        for l in bang(I('70', '05/04/2026', '0301111111', 'Công ty Thép A', 1000000, 0.1)).split('\n')
    ]
    xl = os.path.join(tm, 'mua.xlsx')
    wb.save(xl)
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.append(['SAO KÊ BIDV'])
    import datetime

    ws.append(['Ngày giao dịch', 'Số tiền ghi nợ', 'Số tiền ghi có', 'Số dư', 'Mô tả'])
    ws.append([datetime.datetime(2026, 4, 8), 1100000, None, 8900000, 'TT THEP A HD 70'])
    ws.append([datetime.datetime(2026, 4, 9), None, 540000, 9440000, 'TRUONG TIEU HOC 1 TT'])
    xs = os.path.join(tm, 'saoke.xlsx')
    wb.save(xs)
    moi()
    ev("()=>KT.ui.act.lsb({dataset:{k:'dua'}})")

    def file(k, f):
        with g.expect_file_chooser() as fc:
            g.click(f'[data-a=lsfile][data-k={k}]')
        fc.value.set_files(f)
        g.wait_for_timeout(700)

    file('out', [z, xl])
    file('sp', xs)
    g.click('[data-a=ok98]')
    g.wait_for_timeout(200)
    ck(
        'Chọn file ZIP chứa XML và bảng kê Excel, bỏ nhầm ô: tự xếp mua, bán',
        ev("()=>KT.S.ls.inv.map(x=>x.dir+x.so+':'+x.tt+':'+x.ts).sort()"),
        ['in1:540000:8', 'in70:1100000:10', 'out2:540000:8'],
    )
    ck('  sao kê Excel, ngày kiểu Excel, có số dư đầu', ev("()=>KT.S.ls.sp.map(x=>[x.from,x.open,x.n])"), [['2026-04-08', 10000000, 2]])
    g.click('.chan25 .pri')
    g.wait_for_timeout(200)
    ck('  ghép đủ', ev("()=>KT.S.ls.bank.map(b=>b.m&&b.m.k)"), ['chac', 'chac'])
    ck(
        'Đóng mở lại vẫn còn danh sách chờ ghi',
        ev("()=>{const j=KT.exportJSON();KT.importJSON(j);return [KT.S.ls.inv.length,KT.S.ls.bank.length]}"),
        [3, 2],
    )
    # chế độ khác
    for cd, so in (('133', 'f01'), ('58', 'cd_S2b'), ('152', 'cd_S')):
        moi(cd=cd)
        dua(
            sp(50000000, ('05/01/2026', 55000000, 'CTY HOA SEN TT HD 1'), ('10/01/2026', -22000000, 'TT THEP MINH QUAN HD 2')),
            bang(I('2', '04/01/2026', '0301111111', 'Công ty CP Thép Minh Quân', 20000000, 0.1)),
            bang(O('1', '03/01/2026', '1800777777', 'Công ty TNHH Hoa Sen', 50000000, 0.1)),
        )
        ghi()
        ev("()=>{KT.ls.ghiDauKy({'112':50000000,'4111':50000000});KT.ls.datGV(2026,{k:'het'});KT.ls.ketChuyen()}")
        r = ev("()=>[KT.ls.boSo(2026),KT.ls.boSo(2026).filter(k=>!KT.ui.printCat().some(x=>x.id===k)),KT.ls.tinhKC(2026).chua.length]")
        ck(f'TT {cd}: đi hết luồng, bộ sổ đúng chế độ', [any(x.startswith(so) for x in r[0]), r[1], r[2], ev(LECH)], [True, [], 0, [0, []]])
        if cd == '152':
            ck(
                '  hộ kinh doanh không khấu trừ: thuế đầu vào nằm trong giá mua',
                [B('133'), ev("()=>KT.S.journal.find(l=>l.hd==='2').st")],
                [0, 22000000],
            )
    moi()
    ev("()=>{KT.S.lockedUntil='2026-01-31';KT.touch(true)}")
    dua(
        '',
        bang(
            I('1', '05/01/2026', '0301111111', 'Công ty Thép A', 1000000, 0.1),
            I('2', '05/02/2026', '0301111111', 'Công ty Thép A', 1000000, 0.1),
        ),
    )
    r = ghi()
    ck('Kỳ đã khóa sổ: giữ lại, không ghi', [r['hd'], r['giu']], [1, 1])
    # khối lượng lớn
    moi()
    t = ev(
        "()=>{const L=KT.ls,o=L.dl();for(let i=1;i<=1200;i++){const d=KT.d.addDays('2026-01-01',i%360),k=i%80;o.inv.push({id:'i'+i,dir:i%2?'in':'out',ng:d,kh:'C26TAA',so:String(1000+i),mst:'03'+(10000000+k),ten:'Công ty Số '+k+' Thương Mại',ck:1000000+i*1000,th:100000+i*100,tt:1100000+i*1100,ts:'10'});if(i%3)o.bank.push({id:'b'+i,ng:KT.d.addDays(d,3),dg:'CTY SO '+k+' TT HD '+(1000+i),st:1100000+i*1100,dir:i%2?'out':'in',tk:'112',use:true})}const t0=performance.now();const r=L.ghep();const t1=performance.now();L.ghi();const t2=performance.now();L.buoc(2026);L.tienMat();return [r.chac,Math.round(t1-t0),Math.round(t2-t1),Math.round(performance.now()-t2)]}"
    )
    ck('1.200 hóa đơn, 800 dòng sổ phụ: ghép đủ, mỗi bước dưới 4 giây', [t[0], max(t[1:]) < 4000], [800, True])
    print('     mili giây ghép, ghi, tính bước:', t[1:])
    moi()
    dua('', '', bang(O('1', '03/12/2026', '1800777777', 'Công ty B', 50000000, 0.1)))
    ghi()
    ev("()=>KT.ui.act.lsb({dataset:{k:'cuoi'}})")
    ck('Chưa khai doanh thu năm trước: nhắc vì ảnh hưởng thuế suất TNDN', 'tạm tính mức 20%' in g.inner_text('#page'))
    g.fill('[data-c=lsdt]', '2000000000')
    g.keyboard.press('Tab')
    g.wait_for_timeout(200)
    ck('  khai xong thì hết nhắc', 'tạm tính mức 20%' in g.inner_text('#page'), False)
    # ===== D. menu theo việc
    ev(
        "()=>{localStorage.removeItem('ketoan-menu');KT.setState(KT.buildDemo());KT.ui.sub.lsY=0;KT.ui.per={k:'year',y:2026,m:12,q:4};KT.touch(true);KT.ui.go('viec')}"
    )
    r = ev(
        "()=>{const s=new Set(KT.VIEC.flatMap(v=>v[3]));KT.GHI25.forEach(g=>g[1].forEach(x=>s.add('t:'+x[0])));Object.values(KT.CV25).forEach(c=>{c.s.forEach(x=>s.add(x[1]));c.them().forEach(m=>s.add(m))});return [KT.TPL.filter(t=>!s.has('t:'+t.id)).map(t=>t.id),[...new Set(KT.PH.flatMap(p=>p[4].flatMap(g=>g[1])))].filter(m=>!s.has(m)&&KT.muc24(m))]}"
    )
    ck('Trang việc dẫn tới đủ 42 mẫu chứng từ và mọi chức năng', r, [[], []])
    r = ev(
        "()=>{const h=[];KT.VIEC.forEach(v=>{KT.ui.act.vc({dataset:{v:v[0]}});const a=document.querySelectorAll('.nav a.on');if(a.length!==1||a[0].dataset.v!==v[0]||/Lỗi hiển thị/.test(document.querySelector('#page').innerText))h.push(v[0]);v[3].forEach(m=>{if(!KT.muc24(m))return;KT.ui.act.vm({dataset:{m,v:v[0]}});const o=[...document.querySelectorAll('.nav a.on')].map(x=>x.dataset.m);if(o.length!==1||o[0]!==m)h.push(v[0]+' '+m+' '+o)})});return h}"
    )
    ck('Menu theo việc: bấm mục nào mở và sáng đúng mục đó', r, [])
    ev("()=>KT.ui.go('ghi')")
    g.fill('#ghiq', 'con dau')
    g.wait_for_timeout(100)
    ck('Ghi một việc: gõ không dấu ra đúng mục', g.locator('.ghi25 button').all_inner_texts(), ['Mua đồ dùng, con dấu, thiết bị'])
    g.click('.ghi25 button')
    ck('  bấm thì mở đúng mẫu', ev("()=>[KT.ui.at,KT.ui.sub.lap.id]"), ['lap', 'mua_dung'])
    for w, h in ((360, 740), (768, 1024), (1024, 768), (1366, 768), (1920, 1080)):
        g.set_viewport_size({'width': w, 'height': h})
        ck(
            f'Không tràn ngang ở {w}',
            ev(
                "()=>{const x=[];const t=n=>{const p=document.querySelector('#page');if(document.documentElement.scrollWidth>innerWidth+1||p.scrollWidth>p.clientWidth+1)x.push(n)};for(const v of KT.VIEC){KT.ui.act.vc({dataset:{v:v[0]}});t(v[0])}for(const k of ['dua','ghep','dauky','tien','giay','trong','cuoi','in']){KT.ui.act.lsb({dataset:{k}});t(k)}return x}"
            ),
            [],
        )
    ck('Không có lỗi trang', sorted(set(loi)), [])
print(f'\n{sum(kq)}/{len(kq)} đạt')
sys.exit(0 if all(kq) else 1)
