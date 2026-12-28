"""Thử giấy nội bộ tự lấy dữ liệu, chỗ lệch và cách xử lý, cột chứng từ gọn, quy tắc kiêm nhiệm, tốc độ, xung đột mã nguồn. Chạy: python3 kiem_dien_giay.py"""

import os, shutil, subprocess, sys
from playwright.sync_api import sync_playwright
from mau_cong_ty_nho import BANG

G = os.path.dirname(os.path.abspath(__file__))
F = os.path.join(G, '..', 'KeToanPS.html')
kq = []


def ck(t, ok, ct=''):
    kq.append(bool(ok))
    print(('ĐẠT  ' if ok else 'HỎNG ') + t + ('' if ok else f'\n     phần mềm: {str(ct)[:700]}'))


MOI = "()=>{const S=KT.newState();S.accounts=KT.defaultAccounts();Object.assign(S.company,{name:'CÔNG TY A',address:'12 Đường Mẫu',mst:'0312345678',giamDoc:'Trần Văn Bình',ktt:'Trần Văn Bình',nguoiLap:'Lê Thu',loaiDN:'mtv_cn',vonDieuLe:100000000,vung:2,tknh:'0011002345',nganHang:'Ngân hàng B'});KT.setState(S);KT.ui.sub={};KT.ui.per={k:'year',y:2026,m:12,q:4}}"
NAP = 't=>{const L=KT.ui.parsePaste(t);KT.dk.ghi(L.filter(x=>x._open),L.filter(x=>!x._open));L.filter(x=>!x._open).forEach(o=>{o.id=KT.newId();KT.S.journal.push(o)});KT.touch(true)}'
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--no-sandbox'])
    g = b.new_page(viewport={'width': 1360, 'height': 820})
    loi = []
    g.on('pageerror', lambda e: loi.append(str(e)))
    g.goto(f'file://{F}')
    g.wait_for_timeout(600)
    ev = g.evaluate
    md = lambda: g.inner_text('#modal')
    dong = lambda: ev('()=>KT.ui.closeModal()')
    lg = lambda k, ym, d='': (ev('([k,ym,d])=>KT.ui.act.luongin({dataset:{k,ym,d}})', [k, ym, d]), g.wait_for_timeout(60))[0]
    mau = lambda k, d: (ev('([k,d])=>KT.ui.act.mauin({dataset:{k,d}})', [k, d]), g.wait_for_timeout(60), g.inner_text('#s27giay'))[2]

    # 1. giấy tờ lương khi danh mục nhân viên trống
    ev(MOI)
    ev(NAP, BANG)
    ev("()=>{KT.ui.go('ps');KT.ui.act.ps35mo({dataset:{i:KT.S.journal.findIndex(l=>l.ct==='BN26-0001')}})}")
    g.wait_for_timeout(80)
    ck(
        'Trả lương tháng 12 vào ngày 05/01: nút in mở bảng lương tháng 12 năm trước',
        g.get_attribute('#psnv [data-a=luongin][data-k=tl]', 'data-ym') == '2025-12',
    )
    g.click('#psnv [data-a=luongin][data-k=tl]')
    g.wait_for_timeout(80)
    t = md()
    ck(
        '  có tên, số thực lĩnh; nói rõ phần còn thiếu nằm ở sổ năm trước',
        'Lê Văn Cường' in t and '4.420.000' in t and 'sổ năm trước' in t and 'khớp nợ lương đầu kỳ' in t,
        t[:500],
    )
    ck(
        '  số chưa biết để trống, không in số 0',
        ev(
            "()=>[...document.querySelectorAll('#modal table tr')].find(r=>r.innerText.includes('Lê Văn Cường')).innerText.split('\\t').filter(x=>x.trim()==='0').length"
        )
        == 0,
    )
    n36 = lambda k, v: g.fill(f'#modal [data-n36={k}]', str(v))
    n36('tong', 5000000)
    n36('bh', 496650)
    g.click('#modal [data-a=nhap36]')
    g.wait_for_timeout(80)
    ck(
        '  điền sai tổng: không nhận, nói còn lệch bao nhiêu',
        'chưa khớp' in g.inner_text('.toast') and ev('()=>!Object.keys(KT.lg.truoc()).length'),
    )
    n36('tong', 4916650)
    g.click('#modal [data-a=nhap36]')
    g.wait_for_timeout(120)
    t = md()
    ck(
        '  điền đúng: bảng lương đầy đủ, tách đủ BHXH, BHYT, BHTN',
        '4.916.650' in t and '378.400' in t and '70.950' in t and '47.300' in t,
        t[:700],
    )
    dong()
    lg('tl', '2026-01', 'BN26-0002|2026-02-06')
    t = md()
    ck(
        'Tháng có bút toán lương: lấy đủ từ sổ',
        all(x in t for x in ('Lê Văn Cường', '5.226.650', '378.400', '496.650', '4.730.000', 'BL26-01')),
        t[:600],
    )
    ck(
        '  đầu bảng thẳng cột với thân bảng',
        ev(
            "()=>{const T=[...document.querySelectorAll('#modal table')].find(t=>/Thực lĩnh/.test(t.innerText)),r=T.rows,a=[...r[0].cells].reduce((s,c)=>s+c.colSpan,0),b=[...r[0].cells].filter(c=>c.colSpan>1||c.rowSpan<2).reduce((s,c)=>s+c.colSpan,0);return [a===r[2].cells.length,b===r[1].cells.length]}"
        )
        == [True, True],
    )
    ck(
        '  không phải cuộn ngang',
        ev(
            "()=>[...document.querySelectorAll('#modal div')].every(d=>d.scrollWidth<=d.clientWidth+1||getComputedStyle(d).overflowX==='visible')"
        ),
    )
    for k, ten, so in (('pb', 'phân bổ', '6.243.600'), ('bk', 'trích nộp', '827.750'), ('cc', 'chấm công', 'Lê Văn Cường')):
        dong()
        lg(k, '2026-01')
        t = md()
        ck(f'  bảng {ten} cũng có số liệu', 'Lê Văn Cường' in t or k == 'pb', t[:300])
        ck('    đúng số trong sổ', so in t, t[-600:])
    ck(
        '  bảng chấm công chưa ai chấm thì không tự ghi công',
        ev("()=>[...document.querySelectorAll('#modal td')].every(c=>c.innerText.trim()!=='X')"),
    )
    dong()
    r = ev(
        "()=>[KT.ui.html6.slips('2026-01').includes('Lê Văn Cường'),/BL26-01/.test(KT.ui.html6.slips('2026-01')),KT.auto.payroll('2026-01').lines.length]"
    )
    ck('  phiếu lương có số, không sinh thêm bút toán lương', r == [True, True, 0], r)
    lg('tl', '2026-01')
    g.click('#modal [data-a=xl36]')
    g.wait_for_timeout(150)
    t = md()
    r = ev('()=>[KT.S.employees.map(e=>[e.name,e.luongCB,e.thamGiaBH]),KT.S.employees.length]')
    ck('Bấm “Tạo hồ sơ từ sổ”: có nhân viên, mở lại đúng bảng', r[1] == 1 and r[0][0][2] is True and 'BẢNG THANH TOÁN' in t, [r, t[:200]])
    ck(
        '  bảng lương khác sổ thì nói lệch bao nhiêu, có nút xử lý',
        'bảng lương tính 4.730.000, sổ ghi 5.226.650, lệch 496.650' in t and 'Xử lý chênh lệch' in t,
        t[:400],
    )
    dong()
    ev('()=>KT.ui.act.undo&&KT.ui.act.undo()')
    ck('  hoàn tác một lần là về như cũ', ev('()=>KT.S.employees.length') == 0)
    ev(MOI)
    lg('tl', '2026-03')
    t = md()
    ck(
        'Tháng không có gì: bảng trống, nói lý do và chỗ làm tiếp',
        'chưa có nhân viên và sổ chưa có bút toán lương' in t and 'Thêm nhân viên' in t,
        t[:300],
    )
    dong()
    r = ev(
        "()=>['LUONG THANG 12 2025|2026-01-05','LUONG THANG 1 NAM 2026|2026-02-06','Trả lương T3/2026|2026-04-05','Trả lương nhân viên|2026-04-05','Trả lương nhân viên|2026-04-28'].map(x=>{const [dg,ng]=x.split('|');return KT.lg.thangCua({no:'3341',co:'1121',dg,ng})})"
    )
    ck('Đọc tháng lương trong nhiều kiểu diễn giải', r == ['2025-12', '2026-01', '2026-03', '2026-03', '2026-04'], r)

    ev(MOI)
    ev(
        "()=>{[['BL1','2026-02-28','6421','3341',6000000,'Tiền lương T02/2026'],['BL1','2026-02-28','3341','3383',480000,'BHXH trừ lương T02/2026'],['UNC1','2026-03-05','3341','1121',5520000,'LUONG NHAN SU LE VAN CUONG THANG 2 2026']].forEach(x=>KT.S.journal.push({id:KT.newId(),ct:x[0],ng:x[1],no:x[2],co:x[3],st:x[4],dg:x[5]}));KT.touch(true)}"
    )
    r = ev("()=>KT.lg.bang('2026-02').rows.map(r=>[r.e.name,r.c.tong,r.c.thucLinh,r.so.tra])")
    ck('Bút toán lương không ghi tên: lấy tên từ lệnh chuyển tiền', r == [['Le Van Cuong', 6000000, 5520000, 5520000]], r)

    # 2. mẫu tự điền
    ev(MOI)
    ev(NAP, BANG)
    MH = 'MH26-0004|2026-02-05'
    t = mau('de_nghi_tt', MH)
    ck(
        'Đề nghị thanh toán: người đề nghị là người của công ty, trả cho ai, hình thức, hóa đơn',
        all(x in t for x in ('Người đề nghị: Lê Thu', 'Trả cho: DELI', 'Hình thức: Tiền mặt', 'hóa đơn số 3339', '72.000 đồng')),
        t,
    )
    dong()
    t = mau('bk_chi_tien', MH)
    ck('Bảng kê chi tiền: có dòng thuế, cộng đúng tổng', all(x in t for x in ('66.667', '5.333', '72.000')), t)
    dong()
    t = mau('unc', 'BN26-0015|2026-08-03')
    ck('Ủy nhiệm chi: có tài khoản, ngân hàng của công ty', '0011002345' in t and 'Ngân hàng B' in t and '328.000' in t, t)
    dong()
    t = mau('nghiem_thu', 'HD26-0001|2026-02-23')
    r = ev(
        "()=>[...document.querySelectorAll('#s27giay div div')].filter(d=>/Ký, họ tên/.test(d.innerText)).pop().parentNode.innerText.replace(/\\s+/g,' ')"
    )
    ck(
        'Nghiệm thu dịch vụ bán ra: tách thuế, không nhắc số hóa đơn, giám đốc ký bên nhận việc',
        '100.000' in t and '10.000' in t and 'hóa đơn' not in t.split('Giá trị nghiệm thu')[0] and r.strip().endswith('Trần Văn Bình'),
        [t, r],
    )
    dong()
    t = mau('muon_tien', 'BC26-0001|2026-01-05')
    ck('Hợp đồng mượn tiền: tiền vào công ty thì công ty là bên vay', 'Bên vay: CÔNG TY A' in t and 'Bên cho vay: Trần Văn Bình' in t, t)
    dong()
    t = mau('kk_quy', 'BC26-0001|2026-01-05')
    ck(
        'Kiểm kê quỹ: có sẵn số dư sổ quỹ, không tự ghi tên người chứng kiến',
        ev("()=>KT.f(KT.compute().bal('111','2026-01-05'))") in t and 'chứng kiến: ....' in t,
        t,
    )
    dong()
    ev("()=>KT.ui.act.phieuin({dataset:{d:'MH26-0004|2026-02-05'}})")
    g.wait_for_timeout(80)
    t = md()
    ck(
        'Phiếu chi: có người nhận, chứng từ kèm theo dù chưa gắn đối tượng',
        'người nhận tiền: DELI' in t and 'hóa đơn số 3339' in t,
        t[:700],
    )

    # 3. chỗ lệch và cách xử lý
    ck('Chứng từ chưa gắn đối tượng: đề xuất tạo và gắn', 'chưa gắn đối tượng' in t and 'Tạo NCC001' in t, t[:300])
    g.click('#modal [data-a=xl36] >> nth=0')
    g.wait_for_timeout(150)
    r = ev("()=>[KT.S.partners.map(p=>p.name),KT.S.journal.filter(l=>l.dt==='NCC001').length]")
    ck('  bấm một lần: có đối tượng, gắn đủ các dòng, phiếu mở lại', 'DELI' in r[0] and r[1] >= 4 and 'PHIẾU CHI' in md(), r)
    ck('  hóa đơn mới nằm trong diễn giải: đề xuất ghi vào cột', 'cột hóa đơn trong sổ để trống' in md())
    g.click('#modal .lech36 button:has-text("Ghi vào cột hóa đơn")')
    g.wait_for_timeout(150)
    r = ev("()=>KT.S.journal.filter(l=>l.ct==='MH26-0004').map(l=>[l.hd,l.kh])")
    ck('  ghi xong: đủ số, ký hiệu ở cả dòng hàng và dòng thuế', r == [['3339', '1C26TDL']] * 2, r)
    dong()
    ev("()=>{KT.S.journal.filter(l=>l.ct==='MH26-0004').forEach(l=>{l.hd='3340'});KT.touch(true)}")
    mau('de_nghi_tt', MH)
    t = md()
    ck(
        'Cột ghi một số, diễn giải ghi số khác: cho chọn số nào đúng',
        'ghi số 3340, diễn giải ghi số 3339' in t and 'Lấy số 3339' in t and 'Giữ số 3340' in t,
        t[:400],
    )
    g.click('#modal .lech36 button:has-text("Lấy số 3339")')
    g.wait_for_timeout(120)
    ck('  chọn xong thì hết lệch', 'diễn giải ghi số' not in md() and ev("()=>KT.S.journal.find(l=>l.ct==='MH26-0004').hd") == '3339')
    dong()
    ev(
        "()=>{KT.S.ls=KT.ls.dl();KT.S.ls.inv.push({id:'i1',dir:'in',so:'3339',kh:'1C26TDL',ten:'CÔNG TY DELI',mst:'0109999999',ck:70000,th:5600,tt:75600,ng:'2026-02-05'});KT.touch(true)}"
    )
    mau('de_nghi_tt', MH)
    t = md()
    ck('Hóa đơn và sổ khác số tiền: nói rõ hai số, số lệch', 'tổng thanh toán 75.600, sổ ghi 72.000, lệch 3.600' in t, t[:600])
    g.click('#modal .lech36 button:has-text("Chép mã số thuế")')
    g.wait_for_timeout(120)
    ck('  chép mã số thuế từ hóa đơn sang danh mục', ev("()=>KT.S.partners.find(p=>p.name==='DELI').mst") == '0109999999')
    dong()
    CT = 'BN26-0019|2026-01-28'
    t = mau('cu_cong_tac', CT)
    ck('Công tác chưa rõ ai đi: hỏi bằng nút chọn tên', 'Chưa biết ai đi công tác' in md() and '24/01/2026' in t, md()[:400])
    g.click('#modal .lech36 button:has-text("Trần Văn Bình")')
    g.wait_for_timeout(150)
    ck('  chọn xong tên vào giấy', 'Cử ông, bà Trần Văn Bình' in g.inner_text('#s27giay'), g.inner_text('#s27giay'))
    dong()
    ck('  và vào bảng thanh toán công tác phí', 'Người đi công tác: Trần Văn Bình' in mau('bang_ctp', CT))
    dong()
    r = ev(
        "()=>[KT.du.nguoi().size>0,KT.mau.tu({lines:[{no:'3334',co:'1121',dg:'Nộp lệ thuế quý 1',amt:1}],date:'2026-02-01',tot:1}).nguoi]"
    )
    ck('Tên người chỉ khớp nguyên từ: “lệ thuế” không thành “Lê Thu”', r == [True, ''], r)

    # 4. Sổ PS
    ev(MOI)
    ev(NAP, BANG)
    ev("()=>{KT.ui.ps.ym='';KT.ui.ps.page=0;KT.ui.go('ps')}")
    g.wait_for_timeout(150)
    r = ev(
        "()=>{const c=[...document.querySelectorAll('.cg35')].map(x=>x.getBoundingClientRect()),h=[...document.querySelectorAll('#psb tr')].map(x=>x.offsetHeight),n=[...document.querySelectorAll('.ct35')].map(x=>x.querySelectorAll('.g35').length);return [Math.max(...c.map(x=>x.width)),Math.max(...h),Math.max(...n)]}"
    )
    ck('Cột chứng từ: một cột, một dòng, tối đa hai tên', r[0] <= 280 and r[1] <= 36 and r[2] <= 2, r)
    ck(
        '  rê chuột thấy đủ, ghi rõ giấy nào bắt buộc, lấy ở đâu',
        ev("()=>{const t=document.querySelector('.ct35').title;return t.includes('bắt buộc')&&t.includes('bên ngoài')}"),
    )
    ev("()=>KT.ui.act.ps35mo({dataset:{i:KT.S.journal.findIndex(l=>l.ct==='MH26-0004')}})")
    g.wait_for_timeout(100)
    t = g.inner_text('#psnv')
    ck(
        'Bấm vào: giấy bắt buộc hiện trước, giấy liên quan gập lại',
        'Bắt buộc' in t and 'liên quan, có thì tốt' in t and ev("()=>![...document.querySelectorAll('#psnv details')].some(d=>d.open)"),
        t[:400],
    )
    ck('  chỗ lệch hiện ngay trong ngăn', 'chưa gắn đối tượng' in t, t[:300])
    ev("()=>{KT.ui.act.phieuin({dataset:{d:'BN26-0019|2026-01-28'}});KT.ui.closeModal()}")
    g.click('#psnv .lech36 button:has-text("Tạo NCC001")')
    g.wait_for_timeout(150)
    r = ev("()=>[KT.S.partners.map(p=>p.name).join(),!document.querySelector('#psnv').hidden]")
    ck('  mở giấy khác rồi quay lại, nút trong ngăn vẫn làm đúng việc của ngăn', 'DELI' in r[0] and r[1], r)

    # 5. kiêm nhiệm
    LON = "l=>{Object.assign(KT.S.company,{loaiDN:l,thuQuy:'Trần Văn Bình',nguoiLap:'Trần Văn Bình',ccKtt:'',doanhThuNamTruoc:9e10});KT.S.opening=[{tk:'112',no:9e9,co:0},{tk:'4111',no:0,co:9e9}];KT.touch(true);const t=KT.ky.trung();return [KT.ky.xet().kq,t.muc,t.tc,t.n]}"
    r = [ev(LON, x) for x in ('mtv_cn', 'dntn', 'htv', 'cp')]
    ck(
        'Vượt siêu nhỏ: TNHH một cá nhân làm chủ, DNTN vẫn được kiêm cả 4 vị trí; hai thành viên, cổ phần thì không',
        [x[:2] for x in r] == [['duoc', 'canh'], ['duoc', 'canh'], ['khong', 'cam'], ['khong', 'cam']] and r[0][2:] == [True, 4],
        r,
    )
    ev(LON, 'mtv_cn')
    ev("()=>KT.ui.go('aiky')")
    t = g.inner_text('#page')
    ck(
        '  nêu tiêu chuẩn kế toán trưởng và ý kiến khác của Bộ Tài chính, không chặn',
        'chứng chỉ kế toán trưởng' in t and '103350' in t and 'Không được phép' not in t,
        t[:700],
    )
    g.fill('[data-k=ccKtt]', 'CC-01')
    g.press('[data-k=ccKtt]', 'Tab')
    g.wait_for_timeout(100)
    ck('  khai số chứng chỉ thì thôi nhắc', ev('()=>KT.ky.trung().tc') is False)

    # 6. nhẹ, nhanh, không xung đột
    ev(
        """()=>{KT.setState(KT.buildDemo());const S=KT.S;for(let i=0;i<12000;i++){const m='2026-'+String(i%12+1).padStart(2,'0')+'-'+String(i%27+1).padStart(2,'0'),o=i%2;S.journal.push({id:'b'+i,ct:'BH'+i,ng:m,no:o?'131':'6427',co:o?'5111':'331',st:1e6+i,dt:'',dg:o?'Bán hàng cho Công ty Số '+(i%300):'Tiền dịch vụ của NCC '+(i%200)+', hóa đơn 1C26TAA số '+i});S.journal.push({id:'t'+i,ct:'BH'+i,ng:m,no:o?'131':'1331',co:o?'33311':'331',st:Math.round((1e6+i)*.1),dt:'',dg:'Thuế GTGT'})}KT.touch(true)}"""
    )
    r = ev(
        "()=>{const o={};let t=performance.now();KT.ui.go('chk');o.chk=Math.round(performance.now()-t);KT.ui.ps.ym='';KT.ui.ps.page=5;KT.ui.go('ps');const i=document.querySelector('#psb tr:not(.auto) [data-k=st]');t=performance.now();i.value='123456';KT.ui.chg.psf(i);o.sua=Math.round(performance.now()-t);return o}"
    )
    ck('Sổ 25.000 dòng: soát lỗi dưới 15 giây, sửa một ô dưới 0,4 giây', r['chk'] < 15000 and r['sua'] < 400, r)
    ck(
        'File giao dưới 2,7 MB, không gọi ra mạng',
        os.path.getsize(F) < 2700000 and not ev("()=>[...document.querySelectorAll('script[src],link[href],img[src^=http]')].length"),
    )
    ck('Không có lỗi JavaScript', not loi, loi[:3])
    b.close()
N = os.path.join(G, '..')
if shutil.which('node') and os.path.isdir(os.path.join(N, 'node_modules')):
    r = subprocess.run(['node', 'cong-cu/kiem_ma.mjs'], cwd=N, capture_output=True, text=True)
    ck('Mã nguồn: không phần nào ghi đè mất hàm, CSS, nút của phần khác', r.returncode == 0, r.stdout + r.stderr)
print(f'{sum(kq)}/{len(kq)} đạt')
sys.exit(0 if all(kq) else 1)
