"""Sổ phụ không có hóa đơn, lương khớp với sổ, thưởng kỷ luật, phiếu lương, chủ sở hữu hưởng lợi, chia lợi nhuận."""

import pathlib
from playwright.sync_api import sync_playwright
from mau_cong_ty_nho import BANG, sao_ke

F = pathlib.Path(__file__).resolve().parent.parent / 'KeToanPS.html'
kq = []


def ck(t, ok, ct=''):
    kq.append(bool(ok))
    print(('ĐẠT  ' if ok else 'HỎNG ') + t + ('' if ok else f'\n     phần mềm: {ct}'))


MOI = "()=>{const S=KT.newState();S.accounts=KT.defaultAccounts();S.company.name='CTY A';S.company.giamDoc='Trần Văn Bình';S.company.vonDieuLe=100000000;S.company.vung=2;KT.setState(S);KT.ui.sub={};KT.ui.per={k:'month',y:2026,m:9,q:3}}"
NAP = "t=>{const L=KT.ui.parsePaste(t);KT.dk.ghi(L.filter(x=>x._open),L.filter(x=>!x._open));L.filter(x=>!x._open).forEach(o=>{o.id=KT.newId();KT.S.journal.push(o)});KT.touch(true)}"
SP = "t=>{KT.ls.themSP(KT.ls.docSaoKe(t,'112'),'112','');KT.ls.ghep()}"
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--no-sandbox'])
    g = b.new_page(viewport={'width': 1360, 'height': 900})
    loi = []
    g.on('pageerror', lambda e: loi.append(str(e)))
    g.goto(f'file://{F}')
    g.wait_for_timeout(600)
    ev = g.evaluate
    # ---- sổ phụ
    ev(MOI)
    ev(SP, sao_ke())
    r = ev("()=>[KT.ls.dl().bank.length,KT.ls.dl().sp[0].open,KT.ls.dl().sp[0].close]")
    ck('Sao kê: đủ 48 dòng, đúng dư đầu, dư cuối', r == [48, 899956, 4575275], r)
    r = ev("()=>Object.fromEntries(KT.ls.dl().bank.map(b=>[b.dg.slice(0,14),b.du]))")
    du = lambda k: next(v for q, v in r.items() if q.startswith(k))
    ck('Chuyển nhầm và trả lại chuyển nhầm: 3388', du('Nhận nhầm') == '3388' and du('Trả lại tiền') == '3388', r)
    ck('Bàn ghế 3,3 triệu: chi phí đồ dùng, không phải tài sản cố định', du('Mua bàn ghế') == '6423', r)
    ck('Hoàn tiền nhân viên chi hộ: không phải rút tiền mặt', du('Hoàn tiền') == '6428', r)
    ck(
        'Tên miền 6427, văn phòng phẩm 6423, lương 334, bảo hiểm 3383',
        [du(x) for x in ('Mua tên miền', 'Mua văn phòng', 'LUONG', 'Nộp BHXH')] == ['6427', '6423', '334', '3383'],
        r,
    )
    C = "()=>[...new Set(KT.ls.tienChu().map(b=>b.du))]"
    ck('Tiền của chủ: còn phải góp thì là góp vốn', ev(C) == ['4111'], ev(C))
    ev("()=>{KT.S.opening=[{tk:'4111',no:0,co:100000000}];KT.ls.ghep()}")
    ck('Vốn đã góp đủ: tiền của chủ thành cho công ty mượn, không vượt vốn điều lệ', ev(C) == ['3388'], ev(C))
    ev("()=>KT.ui.act.lsb({dataset:{k:'ghep'}})")
    g.click('[data-a=lschu][data-k=quy]')
    g.wait_for_timeout(100)
    ck('Chọn một lần cho mọi khoản của chủ', ev(C) == ['1111'] and '13 lần' in g.inner_text('body'), ev(C))
    ev("()=>KT.ls.ghi()")
    r = ev("()=>[KT.compute().bal('112','2026-12-31'),KT.ls.dauKy().rows.filter(x=>/^338/.test(x.k)).map(x=>[x.de,x.vi])]")
    ck('Ghi xong: tiền tăng giảm đúng bằng sao kê', r[0] == 4575275 - 899956, r)
    ck(
        'Nộp bảo hiểm khi chưa có bảng lương: không gợi ý thành nợ năm trước',
        all(x[0] == 0 for x in r[1]) and 'chưa có bảng lương' in r[1][0][1],
        r[1],
    )
    ev(MOI)
    ev(NAP, BANG)
    r = ev("t=>KT.ls.themSP(KT.ls.docSaoKe(t,'112'),'112','')", sao_ke())
    ck('Đã có bảng PS rồi đưa sao kê vào: không ghi hai lần', r['n'] == 0 and r['tr'] == 48, r)
    # ---- lương từ sổ
    r = ev("()=>[...KT.lg.so(2026)].map(x=>[x[0],x[1].length,x[1][0].tong,x[1][0].tra])")
    ck(
        'Đọc 10 tháng lương từ sổ, tiền trả vào đúng tháng',
        len(r) == 10 and r[0] == ['2026-01', 1, 5226650, 4730000] and r[8] == ['2026-09', 1, 6247500, 5722500] and r[9][3] == 0,
        r,
    )
    ev("()=>KT.ui.go('luong28')")
    g.click('[data-a=l28tao]')
    g.wait_for_timeout(100)
    r = ev("()=>[KT.S.employees.length,KT.S.employees[0].muc.map(m=>[m.tu,m.luongCB]),KT.S.employees[0].tkChiPhi]")
    ck('Tạo hồ sơ từ sổ: hai mức lương 4,73 và 5 triệu', r == [1, [['2026-01', 4730000], ['2026-06', 5000000]], '6421'], r)
    r = ev("()=>KT.lg.khop(2026).map(x=>[x.tt,x.lech.tong,x.lech.bhNLD,x.lech.bhNSD])")
    ck(
        'Bảo hiểm khớp cả 10 tháng, chỉ lệch phần phụ cấp',
        [x[1] for x in r] == [496650] * 5 + [-50000] * 3 + [1247500] * 2 and all(x[2:] == [0, 0] for x in r),
        r,
    )
    ck(
        'Tháng đã ghi lương tay: không sinh bút toán lần hai',
        ev("()=>['2026-01','2026-09'].map(m=>KT.auto.payroll(m).lines.length)") == [0, 0],
    )
    ck('Tháng chưa ghi: vẫn sinh bút toán', ev("()=>KT.auto.payroll('2026-11').lines.length") > 4)
    X = lambda i: (g.locator('[data-a=l28xl]').nth(i).click(), g.wait_for_timeout(120))
    X(0)
    r = g.inner_text('#modal')
    ck('Cảnh báo khoản trả đều bằng đúng phần bảo hiểm người lao động', '5 tháng' in r and 'trả hộ' in r and '158/2025' in r, r[:700])
    g.fill('[data-l28=an]', '400000')
    g.click('[data-a=l28ok]')
    ck('Chia chưa đủ thì không nhận', 'chưa đúng' in g.inner_text('body'))
    g.fill('[data-l28=xang]', '96650')
    g.click('[data-a=l28ok]')
    ck('Chưa xác nhận là có thật thì không nhận', ev("()=>KT.S.employees[0].khoan.length") == 0)
    g.check('#l28that')
    g.click('[data-a=l28ok]')
    g.wait_for_timeout(120)
    ck('Nhắc soạn phụ lục hợp đồng', g.locator('[data-k=pl_hdld]').count() == 1)
    g.click('[data-k=pl_hdld]')
    g.wait_for_timeout(120)
    r = g.inner_text('#s27giay')
    ck('Phụ lục tách lương và phúc lợi thành hai mục, có sẵn số', '400.000' in r and '4.730.000' in r and 'Lê Văn Cường' in r, r[:900])
    ev("()=>KT.ui.closeModal()")
    X(0)
    g.check('[value=bhcao]')
    g.check('#l28that')
    g.click('[data-a=l28ok]')
    g.wait_for_timeout(120)
    ev("()=>KT.ui.closeModal()")
    X(0)
    g.fill('[data-l28=an]', '1000000')
    g.fill('[data-l28=thuong]', '247500')
    g.check('#l28that')
    g.click('[data-a=l28ok]')
    g.wait_for_timeout(120)
    ev("()=>KT.ui.closeModal()")
    r = ev("()=>KT.lg.khop(2026).map(x=>[x.tt,x.bang.nhan,x.nhanSo])")
    ck('Xử lý xong: 10 tháng đều khớp, thực lĩnh đúng từng đồng', all(x[0] == 'khop' and x[1] == x[2] for x in r), r)
    r = ev("()=>[KT.S.journal.length,KT.compute().bal('334','2026-12-31')]")
    ck('Khớp bảng lương không đụng vào sổ', r == [154, -5722500], r)
    # ---- phiếu lương
    r = ev("()=>KT.ui.html6.slip(KT.hr.month('2026-09').rows[0],'2026-09')")
    ck(
        'Phiếu lương: từng khoản, có đóng bảo hiểm, chịu thuế, đã trả ngày nào',
        all(x in r for x in ('PHIẾU LƯƠNG', 'Tiền ăn giữa ca', 'Đóng BH', 'Chịu thuế', '5.722.500', '09/10/2026', '3. Thanh toán', '5.964.150')),
        r[:300],
    )
    r = ev(
        "()=>{const T=KT.hr.month('2026-09').T;KT.S.employees.push({code:'NV02',name:'Phạm Thị Em',vao:'2026-09-01',luongCB:9000000,anTrua:0,tkChiPhi:'642',npt:[],khoan:[]});KT.touch(true);const m=KT.hr.month('2026-09'),l=KT.auto.payroll('2026-09').lines,s=(re,k)=>l.filter(x=>re.test(x[k])).reduce((a,x)=>a+x.st,0),c=m.rows[1].c;return [l.every(x=>!/Lê Văn Cường/.test(x.dg)),s(/^334/,'co')-s(/^334/,'no'),c.thucLinh,s(/^338[346]/,'co'),c.bhNLD+c.bhNSD]}"
    )
    ck('Người mới chưa ghi: chỉ sinh bút toán của người đó, cân với bảng lương', r[0] and r[1] == r[2] and r[3] == r[4], r)
    # ---- mức chuẩn
    r = ev("()=>KT.lg.bangChuan('2026-09').map(x=>[x.luong,x.duoi,x.c.baseBH-x.luong-x.cv])")
    ck(
        '8 mức chuẩn đều từ lương tối thiểu vùng, chỉ lương và phụ cấp chức vụ tính bảo hiểm',
        len(r) == 8 and all(x[0] >= 4730000 and not x[1] and x[2] == 0 for x in r),
        r,
    )
    r = ev(
        "()=>{KT.lg.apChuan('NV02',1,'2026-11');const f=m=>KT.hr.month(m).rows.find(x=>x.e.code==='NV02').c;return [f('2026-10').tong,f('2026-11').tong,f('2026-11').baseBH]}"
    )
    ck('Áp mức kế toán từ tháng 11: tháng 10 giữ mức cũ', r[0] == 9000000 and r[1] > 9e6 and r[2] == 8100000, r)
    # ---- thưởng, kỷ luật, bồi thường
    r = ev(
        "()=>{const L=KT.lg,a=KT.hr.month('2026-10').rows[1].c,k=L.themTKL({code:'NV02',ng:'2026-10-05',loai:'kl_kt',st:500000,ly:'Đi trễ'}),b=KT.hr.month('2026-10').rows[1].c;return [k.st,a.thucLinh===b.thucLinh]}"
    )
    ck('Kỷ luật không trừ được tiền, dù có nhập số', r == [0, True], r)
    r = ev(
        "()=>{const L=KT.lg,t=L.themTKL({code:'NV02',ng:'2026-10-05',loai:'bt',st:6000000,ly:'Làm vỡ máy',du:'1381'});const f=t.ky.map(k=>{const c=KT.hr.month(k[0]).rows.find(x=>x.e.code==='NV02').c;return k[1]<=(c.tong-c.bhNLD-c.tncn)*.3+1});const l=KT.auto.payroll('2026-10').lines.filter(x=>/^1388/.test(x.co));window.__t=t.id;return [t.ky.length,t.ky.reduce((s,k)=>s+k[1],0),f.every(x=>x),l.length===1&&l[0].st===t.ky[0][1],KT.S.journal.some(x=>x.no==='1388'&&x.co==='1381'&&x.st===6000000)]}"
    )
    ck(
        'Bồi thường 6 triệu: chia nhiều tháng, mỗi tháng không quá 30%, có bút toán trừ',
        r[0] >= 2 and r[1:] == [6000000, True, True, True],
        r,
    )
    r = ev(
        "()=>{const n=KT.S.journal.length;KT.lg.boTKL(window.__t);return [KT.S.journal.length-n,KT.hr.month('2026-10').rows[1].c.khauTruKhac]}"
    )
    ck('Bỏ bồi thường: gỡ hết phần trừ và bút toán', r == [-1, 0], r)
    r = ev(
        "()=>{const a=KT.hr.month('2026-10').rows[1].c.tong;KT.lg.themTKL({code:'NV02',ng:'2026-10-20',loai:'th_kq',st:700000,ly:'Vượt chỉ tiêu'});return KT.hr.month('2026-10').rows[1].c.tong-a}"
    )
    ck('Thưởng vào bảng lương', r == 700000, r)
    # ---- chủ sở hữu hưởng lợi
    ev(MOI)
    T = "L=>{const S=KT.S;S.partners=L.map((x,i)=>({code:'CSH0'+(i+1),name:x[0],type:'CSH',vonCK:x[1]}));S.soql={csh28:{ng:Object.fromEntries(L.map((x,i)=>['CSH0'+(i+1),x[2]||{}])),them:[],khai:null}};const R=KT.csh.xet();return [R.buoc,R.ds.map(x=>x.huong),R.canh.length]}"
    r = ev(T, [['An', 75e6], ['Bê', 25e6]])
    ck('Từ 25% vốn: đều phải khai', r[:2] == [1, [True, True]], r)
    r = ev(T, [['An', 80e6], ['Bê', 20e6]])
    ck('Dưới 25%: không hưởng lợi', r[:2] == [1, [True, False]], r)
    r = ev(T, [['An', 15e6, {'gt': 15}], ['Bê', 45e6], ['Công ty X', 40e6, {'toChuc': True}]])
    ck(
        'Trực tiếp 15% cộng gián tiếp 15%: phải khai; tổ chức thì không khai mà phải tìm người đứng sau',
        r[1] == [True, True, False] and r[2] >= 1,
        r,
    )
    r = ev(T, [['An', 20e6, {'nhom': 'Nhà A'}], ['Bê', 10e6, {'nhom': 'Nhà A'}], ['Cê', 24e6], ['Dê', 24e6], ['Em', 22e6]])
    ck('Nhóm gia đình cộng lại 30%: cả nhóm phải khai', r[1] == [True, True, False, False, False], r)
    L5 = [[x, 20e6] for x in ('An', 'Bê', 'Cê', 'Dê', 'Em')]
    r = ev(T, L5)
    ck('Không ai đủ 25%, chưa khai quyền: báo chưa xác định được', r[0] == 0 and r[2] >= 1, r)
    L5[1] = ['Bê', 20e6, {'quyen': [0]}]
    r = ev(T, L5)
    ck('Bước 2: người có quyền kiểm soát', r[:2] == [2, [False, True, False, False, False]], r)
    L5[1] = ['Bê', 20e6]
    L5[2] = ['Cê', 20e6, {'ql': True}]
    r = ev(T, L5)
    ck('Bước 3: người quản lý cao nhất', r[:2] == [3, [False, False, True, False, False]], r)
    r = ev(
        "()=>{const C=KT.csh;C.kho().khai={ng:'2026-10-01',dau:C.xet().dau};KT.S.partners[0].vonCK=40e6;KT.S.partners[4].vonCK=0;return C.xet().doi}"
    )
    ck('Đổi tỷ lệ vốn sau khi khai: báo phải thông báo', r is True, r)
    # ---- chia lợi nhuận
    ev(MOI)
    ev(NAP, BANG)
    r = ev("()=>{const n=KT.csh.loiNhuan(2026);return [n.duoc,n.lo,n.truoc,n.max]}")
    ck('Công ty đang lỗ: không ai được chia', r == [False, True, -16987820, 0], r)
    LAI = "dn=>{const S=KT.S;S.journal=[];S.company.loaiDN=dn;S.partners=[{code:'CSH01',name:'An',type:'CSH',vonCK:60e6},{code:'CSH02',name:'Bê',type:'CSH',vonCK:40e6}];S.opening=[{tk:'1121',no:150e6,co:0},{tk:'4111',dt:'CSH01',no:0,co:60e6},{tk:'4111',dt:'CSH02',no:0,co:40e6},{tk:'4211',no:0,co:30e6},{tk:'331',no:0,co:20e6}];KT.touch(true);const n=KT.csh.loiNhuan(2026);return [n.duoc,n.max,KT.csh.chia(20e6).map(x=>[x.st,x.thue])]}"
    r = ev(LAI, 'htv')
    ck('Có lãi năm trước 30 triệu: chia theo vốn góp, trừ thuế 5%', r == [True, 30e6, [[12e6, 600000], [8e6, 400000]]], r)
    r = ev(LAI, 'mtv_cn')
    ck('Công ty một thành viên, chủ là cá nhân: không trừ thuế TNCN', [x[1] for x in r[2]] == [0, 0], r)
    r = ev(
        "()=>{KT.S.company.loaiDN='htv';KT.csh.ghiChia(20e6,'2026-12-20',KT.csh.chia(20e6));KT.touch(true);const L=KT.compute();return [L.bal('421','2026-12-31'),L.bal('3388','2026-12-31'),L.bal('3335','2026-12-31'),KT.csh.loiNhuan(2026).truoc]}"
    )
    ck('Ghi sổ chia lợi nhuận: 4211 còn 10 triệu, phải trả 19 triệu, thuế 1 triệu', r == [-10e6, -19e6, -1e6, 10e6], r)
    r = ev(
        "()=>{KT.S.opening.find(o=>o.tk==='1121').no=35e6;KT.S.opening.push({tk:'211',no:115e6,co:0});KT.S.journal=[];KT.touch(true);return KT.csh.loiNhuan(2026).max}"
    )
    ck('Tiền chỉ đủ trả nợ một phần: mức chia bị chặn lại 15 triệu', r == 15e6, r)
    # ---- màn hình
    ev(MOI)
    ev(NAP, BANG)
    ev(
        "()=>{KT.lg.nguoiMoi().forEach(KT.lg.taoNguoi);KT.S.partners.push({code:'CSH01',name:'Trần Văn Bình',type:'CSH',vonCK:100e6});KT.touch(true)}"
    )
    for w in (1360, 390):
        g.set_viewport_size({'width': w, 'height': 860})
        for m, a, T1 in (('luong28', 'l28tab', ('khop', 'chuan', 'thuong', 'phieu')), ('csh28', 'cs28tab', ('huong', 'chia'))):
            for t in T1:
                ev("([m,a,t])=>{KT.ui.go(m);KT.ui.act[a]({dataset:{k:t}})}", [m, a, t])
                g.wait_for_timeout(100)
                r = ev(
                    "()=>{const v=document.querySelector('.v26');return [v.innerText.length,document.documentElement.scrollWidth-innerWidth,/undefined|NaN|\\[object/.test(v.innerText)]}"
                )
                ck(f'{m}, thẻ {t} ở {w}px', r[0] > 60 and r[1] <= 1 and not r[2], r)
    r = ev("()=>{const s=JSON.parse(JSON.stringify(KT.S));KT.setState(s);return [KT.S.employees[0].muc.length]}")
    ck('Lưu và mở lại vẫn đủ', r == [2], r)
    ck('Không có lỗi trình duyệt', loi == [], loi)
print(f'{sum(kq)}/{len(kq)} đạt')
raise SystemExit(0 if all(kq) else 1)
