"""Khai báo ban đầu và lọc trùng hai chiều với Sổ PS. Số liệu trông đợi tính tay. Chạy: python3 kiem_khai_bao.py"""

import os
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mau_cong_ty_nho as C

F = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'KeToanPS.html')
kq = []


def ck(t, ok, ct=''):
    kq.append(bool(ok))
    print(('ĐẠT  ' if ok else 'HỎNG ') + t)
    if not ok:
        print('     phần mềm:', ct)


MOI = """x=>{const S=KT.newState();S.accounts=KT.defaultAccounts();S.legal=S.legal||KT.defaultLegal();Object.assign(S.company,{name:'CTY AN PHU',mst:'0100109106',fyStart:'2026-01-01'},x||{});KT.setState(S);KT.ui.sub={};KT.ui.closeModal();KT.ui.go('viec')}"""
DK = "()=>KT.S.opening.filter(o=>KT.num(o.no)||KT.num(o.co)).map(o=>[o.tk,o.dt||'',o.vt||'',KT.num(o.no)-KT.num(o.co)].join('|')).sort()"
TRUNG = '()=>KT.trung.ds().map(x=>[x.ma,x.chac?1:0,x.def])'
GIAY = """CÔNG TY TRÁCH NHIỆM HỮU HẠN MỘT THÀNH VIÊN
Mã số doanh nghiệp: 0100109106
Đăng ký lần đầu, ngày 05 tháng 03 năm 2024
Tên công ty viết bằng tiếng Việt: CÔNG TY TNHH MTV AN PHÚ
2. Địa chỉ trụ sở chính
Số 12 đường Lê Lợi, Phường Bến Thành, Thành phố Hồ Chí Minh, Việt Nam
Điện thoại: 0909123456   Email: anphu@example.com
3. Vốn điều lệ: 1.000.000.000 đồng.
4. Thông tin về chủ sở hữu
Họ, chữ đệm và tên: TRẦN VĂN AN   Giới tính: Nam
5. Người đại diện theo pháp luật của công ty
Họ, chữ đệm và tên: TRẦN VĂN AN   Giới tính: Nam
Số giấy tờ pháp lý của cá nhân: 079090001234"""
SAU_DONG = ['1111||' + '|86129945', '1121|||899956', '1331|||402279', '3341|||-4420000', '4111|||-100000000', '4211|||16987820']

with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    g = b.new_page(viewport={'width': 1366, 'height': 850})
    loi = []
    g.on('pageerror', lambda e: loi.append(str(e)))
    ev = g.evaluate
    g.goto('file://' + os.path.abspath(F))
    g.wait_for_function('()=>window.KT&&KT.ui&&KT.S&&KT.khai&&KT.ui.at')
    cho = lambda: g.wait_for_timeout(120)

    def dan(txt):
        ev('t=>KT.ui.moPS(t)', txt)
        g.wait_for_timeout(350)

    # ---------- 1. sổ mới tinh: hỏi trường hợp nào, khai theo bước
    ev(MOI, {'name': 'CÔNG TY TNHH ABC', 'mst': ''})
    ck('Sổ chưa có gì thì trang chủ hỏi công ty đang ở trường hợp nào', g.locator('.lua106').count() == 3)
    g.click('.lua106[data-k=cu]')
    cho()
    ck(
        '  chọn chuyển sổ sang thì vào bước 1',
        ev('()=>[KT.ui.at,document.querySelector(".ph h1").firstChild.textContent]') == ['khai', 'Công ty của bạn là ai?'],
    )
    g.fill('#kh106dk', GIAY)
    g.click('[data-a=kh106doc]')
    cho()
    r = ev('()=>{const c=KT.S.company;return [c.name,c.mst,c.vonDieuLe,c.ngayDangKy,c.loaiDN,c.giamDoc,c.dienThoai,c.address.slice(0,20)]}')
    ck('  đọc giấy đăng ký ra tên, mã số thuế, vốn, ngày, loại hình, người đại diện',
       r == ['CÔNG TY TNHH MTV AN PHÚ', '0100109106', 1000000000, '2024-03-05', 'mtv_cn', 'TRẦN VĂN AN', '0909123456', 'Số 12 đường Lê Lợi, '], r)  # fmt: skip
    r = ev('()=>KT.S.partners.map(p=>[p.type,p.name,p.vonCK,p.cccd])')
    ck('  công ty một chủ: người đại diện là người góp đủ vốn', r == [['CSH', 'TRẦN VĂN AN', 1000000000, '079090001234']], r)
    ev("()=>{KT.S.company.address='Số 99 Trần Hưng Đạo'}")
    g.fill('#kh106dk', GIAY)
    g.click('[data-a=kh106doc]')
    cho()
    r = ev("()=>[KT.S.company.address,document.querySelectorAll('#modal input[value=moi]').length,KT.S.partners.length]")
    ck('  đọc lần nữa: ô khác thì hỏi, không ghi đè, không thêm người thứ hai', r == ['Số 99 Trần Hưng Đạo', 1, 1], r)
    g.check('#modal input[value=moi]')
    g.click('[data-a=kh106khac]')
    cho()
    ck('  chọn số mới thì mới thay', ev("()=>KT.S.company.address.startsWith('Số 12')"))
    r = [ev('v=>KT.khai.mstSai(v)', v) for v in ('0100109106', '0100109107', '0100109106-001', '079090001234', '123')]
    ck('  mã số thuế: đúng số kiểm tra thì qua, sai thì báo', [bool(x) for x in r] == [False, True, False, False, True], r)
    for _ in range(8):
        g.click('[data-a=kh106toi]')
        cho()
    ck(
        '  bấm Tiếp đi hết chín bước không lỗi',
        ev("()=>document.querySelector('.ph h1').firstChild.textContent") == 'Có chỗ nào khai hai lần không?' and not loi,
        loi,
    )

    # ---------- 2. khai trước, dán Sổ PS sau
    ev(MOI, None)
    ev("""()=>{const K=KT.khai;K.them('nv',{name:'Lê Văn Cường',cccd:'079090001111',luongCB:5000000,vao:'2025-01-01'});K.them('dt',{name:'DELI',type:'NCC',mst:'0301234567'});
    KT.S.opening=[['1111',86129945,0],['1121',899956,0],['1331',402279,0],['4111',0,100000000],['3341',0,4420000]].map(x=>({tk:x[0],dt:'',vt:'',sl:'',no:x[1],co:x[2]}));K.can();KT.touch(true)}""")
    ck('Đưa phần lệch vào lợi nhuận năm trước: lỗ 16.987.820', ev(DK) == SAU_DONG, ev(DK))
    dan(C.BANG)
    r = ev("()=>[...document.querySelectorAll('#impbody .pill')].map(x=>x.textContent).filter(t=>/Đã khai/.test(t)).length")
    ck('Bảng dán có đúng sáu số đã khai: báo trùng cả sáu', r == 6, r)
    g.click('#impgo')
    g.wait_for_timeout(500)
    ck('  ghi xong số dư đầu kỳ không bị nhân đôi', ev(DK) == SAU_DONG, ev(DK))
    r = ev("()=>[KT.S.employees.length,KT.khai.tuPS().nv.length,KT.khai.tuPS().dt.map(x=>x.ten).includes('DELI')]")
    ck('  nhân viên, nhà cung cấp đã khai thì không đề xuất tạo lại', r == [1, 0, False], r)
    r = ev(
        "()=>{KT.khai.layDT();KT.touch(true);return [KT.S.partners.filter(p=>p.name==='DELI').length,KT.S.partners.find(p=>p.name==='DELI').mst]}"
    )
    ck('  lấy đối tượng từ Sổ PS: DELI vẫn là một, giữ mã số thuế đã khai', r == [1, '0301234567'], r)

    # ---------- 3. số đã khai khác số trong bảng: cho chọn
    def khai_lech():
        ev(MOI, None)
        ev(
            "()=>{KT.S.opening=[{tk:'1111',dt:'',vt:'',sl:'',no:80000000,co:0},{tk:'4111',dt:'',vt:'',sl:'',no:0,co:100000000}];KT.touch(true)}"
        )
        dan(C.BANG)

    khai_lech()
    ck('Tiền mặt khai 80 triệu, bảng ghi 86.129.945: có ô chọn', g.locator('select[data-c=kh106giu]').count() == 1)
    g.click('#impgo')
    g.wait_for_timeout(400)
    ck('  để mặc định thì lấy số của bảng', '1111|||86129945' in ev(DK), ev(DK))
    khai_lech()
    g.select_option('select[data-c=kh106giu]', '1')
    g.click('#impgo')
    g.wait_for_timeout(400)
    ck('  chọn giữ thì giữ 80 triệu', '1111|||80000000' in ev(DK) and '1121|||899956' in ev(DK), ev(DK))

    # ---------- 4. khai số tổng, bảng ghi từng người
    def tong(chi):
        ev(MOI, None)
        ev(
            """L=>{KT.S.partners.push({code:'A1',name:'Công ty A',type:'NCC'},{code:'B1',name:'Công ty B',type:'NCC'});KT.S.opening=[{tk:'331',dt:'',vt:'',sl:'',no:0,co:50000000}].concat(L.map(x=>({tk:'331',dt:x[0],vt:'',sl:'',no:0,co:x[1]})));KT.touch(true)}""",
            chi,
        )

    tong([['A1', 30000000], ['B1', 20000000]])
    ck('Nợ nhà cung cấp 50 triệu khai tổng, lại có 30 + 20 từng người: chắc chắn trùng', ev(TRUNG) == [['N02', 1, 'bo']], ev(TRUNG))
    ev('()=>KT.trung.tuLoc()')
    ck('  tự lọc: còn đúng 50 triệu theo từng người', ev(DK) == ['331|A1||-30000000', '331|B1||-20000000'], ev(DK))
    for k, mong in (
        ('bo', ['331|A1||-30000000']),
        ('con', ['331|A1||-30000000', '331|||-20000000']),
        ('giu', ['331|A1||-30000000', '331|||-50000000']),
    ):
        tong([['A1', 30000000]])
        ev('k=>{const x=KT.trung.ds()[0];KT.trung.lam(x.key,k)}', k)
        ck('  tổng 50, chi tiết 30, chọn “' + k + '”', ev(DK) == sorted(mong) and ev(TRUNG) == [], [ev(DK), ev(TRUNG)])

    # ---------- 5. dòng đầu kỳ ghi đủ hai vế trong Sổ PS
    DONG = "()=>{KT.S.journal.push({id:'k1',ct:'DK01',ng:'2026-01-01',dg:'Số dư đầu kỳ tiền gửi',no:'1121',co:'4111',st:200000000},{id:'k2',ct:'BC01',ng:'2026-01-10',dg:'Khách trả tiền',no:'1121',co:'131',st:5000000});KT.touch(true)}"
    ev(MOI, None)
    ev(DONG)
    ck('Dòng “Số dư đầu kỳ” Nợ 1121 / Có 4111 nằm trong Sổ PS: đề xuất chuyển', ev(TRUNG) == [['N03', 0, 'chuyen']], ev(TRUNG))
    ev("()=>KT.trung.lam(KT.trung.ds()[0].key,'chuyen')")
    ck(
        '  chuyển xong: đầu kỳ 200 triệu hai bên, Sổ PS còn một dòng',
        ev(DK) == ['1121|||200000000', '4111|||-200000000'] and ev('()=>KT.S.journal.length') == 1,
        ev(DK),
    )
    ev(DONG)
    ck('  dán lại dòng đó khi đã khai: chắc chắn trùng', [x for x in ev(TRUNG) if x[0] == 'N03'] == [['N03', 1, 'bo']], ev(TRUNG))
    ev('()=>{KT.S.journal=KT.S.journal.filter((l,i,a)=>a.findIndex(x=>x.id===l.id)===i);KT.trung.tuLoc()}')
    ck(
        '  tự lọc: số dư không đổi, dòng thừa đã bỏ',
        ev(DK) == ['1121|||200000000', '4111|||-200000000'] and ev('()=>KT.S.journal.length') == 1,
        ev(DK),
    )

    # ---------- 6. vốn góp ghi cả hai nơi
    def von():
        ev(MOI, {'ngayDangKy': '2026-01-03'})
        ev(
            """()=>{KT.S.opening=[{tk:'1121',dt:'',vt:'',sl:'',no:500000000,co:0},{tk:'4111',dt:'',vt:'',sl:'',no:0,co:500000000}];KT.S.journal=[{id:'v1',ct:'BC1',ng:'2026-01-05',dg:'Góp vốn điều lệ',no:'1121',co:'4111',st:500000000}];KT.touch(true)}"""
        )

    von()
    ck(
        'Vốn 500 triệu có ở đầu kỳ và ở Sổ PS, công ty lập 03/01/2026: hỏi, nghiêng về góp trong năm',
        ev(TRUNG) == [['N04', 0, 'nam']],
        ev(TRUNG),
    )
    ev("()=>KT.trung.lam(KT.trung.ds()[0].key,'nam')")
    ck('  góp trong năm: đầu kỳ hết cả vốn và tiền', ev(DK) == [] and ev("()=>KT.compute().bal('4111','2026-12-31')") == -500000000, ev(DK))
    von()
    ev("()=>KT.trung.lam(KT.trung.ds()[0].key,'truoc')")
    ck(
        '  góp từ năm trước: bỏ dòng trong Sổ PS',
        ev('()=>KT.S.journal.length') == 0 and ev("()=>KT.compute().bal('4111','2026-12-31')") == -500000000,
    )
    ev(MOI, None)
    r = ev(
        """()=>{const p=KT.khai.themChu('Trần Văn An',{vonCK:5e8});const a=KT.khai.gopVon(p.code,'05/01/2026',5e8,'1121');KT.touch(true);const b=KT.khai.gopVon(p.code,'08/01/2026',5e8,'1121');KT.touch(true);return [a.n>=1,!!b.trung,-KT.compute().bal('4111','2026-12-31')]}"""
    )
    ck('Ghi góp vốn hai lần cho một khoản: lần sau chỉ gắn tên', r == [True, True, 500000000], r)

    # ---------- 7. nhân viên, đối tượng trùng
    ev(MOI, None)
    r = ev("""()=>{const t=(a,b)=>KT.trung.khop({name:a},{name:b});return [t('Công ty TNHH TM DV Minh Anh','CÔNG TY TNHH THƯƠNG MẠI VÀ DỊCH VỤ MINH ANH'),t('Công ty TNHH Minh Anh','Công ty CP Minh Anh'),t('Cty Minh Anh','Công ty CP Minh Anh'),
    KT.trung.khop({name:'Nguyễn Văn An',cccd:'079090001111'},{name:'Nguyễn Văn An',cccd:'079090002222'}),KT.trung.khop({name:'Nguyễn Văn An',cccd:'079090001111'},{name:'NGUYEN VAN AN'}),
    KT.trung.khop({name:'Công ty A',mst:'0301234567'},{name:'Công ty Á Châu',mst:'0301234567'}),KT.trung.khop({name:'Lê Văn An',luongCB:5e6},{name:'Lê Văn An',luongCB:6e6})]}""")
    ck(
        'So tên: chữ tắt là một; khác loại hình, khác căn cước là hai; hai người cùng tên có lương riêng thì hỏi',
        r == [2, 0, 1, 0, 2, 2, 1],
        r,
    )
    ev(
        """()=>{const S=KT.S;S.journal=[{id:'a1',ct:'BL01',ng:'2026-01-31',dg:'Tiền lương – Lê Văn Cường T01/2026',no:'6421',co:'3341',st:5000000},{id:'a2',ct:'PC01',ng:'2026-02-05',dg:'Tạm ứng',no:'141',co:'1111',st:1000000,dt:'DT001'}];
    S.partners.push({code:'DT001',name:'Lê Văn Cường',type:'KHAC'});KT.touch(true);KT.khai.layNV();KT.touch(true)}"""
    )
    ck(
        'Lương trong Sổ PS sinh ra nhân viên, người đó lại có sẵn là đối tượng: chắc chắn trùng',
        ev(TRUNG) == [['N01', 1, 'gop']],
        ev(TRUNG),
    )
    ev('()=>KT.trung.tuLoc()')
    r = ev('()=>[KT.S.employees.length,KT.S.partners.length,KT.S.journal.map(l=>l.dt===KT.S.employees[0].code)]')
    ck('  gộp: một người, mọi dòng mang mã nhân viên', r == [1, 0, [True, True]], r)
    ev("()=>{KT.ui.sub.khai={b:'nv'};KT.ui.go('khai')}")
    cho()
    g.click('[data-a=kh106them][data-l=nv]')
    cho()
    g.fill('.ng106:last-of-type [data-k=name], .ng106:nth-of-type(2) [data-k=name]', 'lê văn cường')
    g.keyboard.press('Tab')
    g.wait_for_timeout(250)
    r = ev('()=>[KT.S.employees.length,KT.S.employees[0].name]')
    ck('  gõ tay thêm người đã có trong Sổ PS: nhập vào hồ sơ cũ, không thành hai', r == [1, 'Lê Văn Cường'], r)
    ev(
        """()=>{const S=KT.S,a=S.employees[0];KT.khai.them('nv',{name:'Trần Thị Mai',cccd:'079090003333',luongCB:6e6});KT.khai.them('nv',{name:'Trần Thị Mai',cccd:'079090004444',luongCB:7e6});KT.touch(true)}"""
    )
    ck('  hai người trùng tên khác căn cước: không gộp, không hỏi', ev(TRUNG) == [], ev(TRUNG))
    ev(
        "()=>{KT.S.journal.push({id:'a3',ct:'MH1',ng:'2026-03-01',dg:'Mua hàng',no:'1561',co:'331',st:1e6,dt:'Cty TNHH TM Hoàng Long'});KT.S.partners.push({code:'NCC009',name:'CÔNG TY TNHH THƯƠNG MẠI HOÀNG LONG',type:'NCC',mst:'0301234567'});KT.touch(true);KT.trung.tuLoc()}"
    )
    ck('  Sổ PS ghi tên ở cột đối tượng, danh mục đã có: đổi thành mã', ev("()=>KT.S.journal.find(l=>l.id==='a3').dt") == 'NCC009')

    # ---------- 8. tài sản, chi phí chờ phân bổ thành số dư đầu kỳ
    ev(MOI, None)
    # 36 triệu, 36 tháng, dùng từ 10/01/2025: khấu hao từ 02/2025 đến 12/2025 là 11 tháng x 1 triệu. 12 triệu, 12 tháng từ 10/2025: đã phân bổ 3 tháng
    r = ev("""()=>{KT.khai.them('ts',{name:'Máy in',nguyenGia:36000000,thang:36,batDau:'2025-01-10'});KT.khai.them('cp',{name:'Thuê nhà',gia:12000000,thang:12,tu:'2025-10-01'});KT.touch(true);
    return [KT.khai.dkSuy().map(x=>[x.tk,x.v,x.cu]),KT.khai.ghiSuy(),(KT.touch(true),KT.khai.dkSuy().every(x=>x.v===x.cu))]}""")
    ck(
        'Tài sản dùng 11 tháng: nguyên giá 36 triệu, hao mòn 11 triệu; trả trước còn 9 triệu',
        r == [[['211', 36000000, 0], ['214', -11000000, 0], ['242', 9000000, 0]], 3, True],
        r,
    )
    ck('  ghi vào đầu kỳ', ev(DK) == ['211|||36000000', '2141|||-11000000', '242|||9000000'], ev(DK))
    r = ev(
        "()=>{const t=KT.rep.tscd('2026-01-01','2026-12-31').rows[0];return [t.ko,KT.auto.depreciation('2026-01').lines[0].st,KT.auto.depreciation('2028-01').lines[0].st,KT.auto.depreciation('2028-02').lines.length]}"
    )
    ck('  sổ tài sản nối tiếp: hao mòn đầu kỳ 11 triệu, khấu hao đến hết 01/2028', r == [11000000, 1000000, 1000000, 0], r)
    r = ev("()=>{KT.S.assets[0].hm=12500000;KT.touch(true);return KT.khai.dkSuy().find(x=>x.tk==='214').v}")
    ck('  khai số hao mòn theo sổ cũ thì theo số đó', r == -12500000, r)
    ev(
        "()=>{delete KT.S.assets[0].hm;KT.S.journal.push({id:'t1',ct:'MH2',ng:'2026-02-15',dg:'Mua máy in',no:'2111',co:'331',st:36000000});KT.touch(true)}"
    )
    ck('  Sổ PS lại ghi mua đúng tài sản đó trong năm: hỏi', ev(TRUNG) == [['N04', 0, 'nam']], ev(TRUNG))

    # ---------- 9. ngân hàng
    ev(MOI, None)
    r = ev("""()=>{const S=KT.S;S.journal=[{id:'b1',ct:'BC1',ng:'2026-01-05',dg:'Thu',no:'1121',co:'131',st:1e6}];S.opening=[{tk:'1121',dt:'',vt:'',sl:'',no:7e6,co:0}];KT.touch(true);
    const a=KT.khai.themNH({nh:'BIDV',stk:'111122223333'}).code;KT.touch(true);const b=KT.khai.themNH({nh:'ACB',stk:'999988887777'}).code;KT.touch(true);const c=KT.khai.themNH({nh:'BIDV',stk:'1111 2222 3333'}).code;KT.touch(true);
    return [a,b,c,S.journal[0].no,S.opening[0].tk,KT.compute().bal('112','2026-12-31'),KT.trung.nganHang().map(x=>x.nh)]}""")
    ck('Ngân hàng thứ nhất dùng 1121; thêm ngân hàng thì tách 11211, 11212, số cũ theo ngân hàng thứ nhất; khai lại số cũ không thêm',
       r == ['1121', '11212', '11211', '11211', '11211', 8000000, ['BIDV', 'ACB']], r)  # fmt: skip
    ev("()=>{KT.S.journal.push({id:'b2',ct:'BC2',ng:'2026-01-06',dg:'Thu',no:'1121',co:'131',st:2e6});KT.touch(true)}")
    ck('  dán thêm Sổ PS ghi chung 1121: hỏi của ngân hàng nào', ev(TRUNG) == [['N05', 0, '11211']], ev(TRUNG))
    ev("()=>KT.trung.lam(KT.trung.ds()[0].key,'11212')")
    ck('  chọn ACB thì dòng sang 11212', ev('()=>KT.S.journal[1].no') == '11212')

    # ---------- 10. dán danh sách từ Excel
    ev(MOI, None)
    ev("()=>{KT.khai.them('nv',{code:'NV001',name:'Lê Văn Cường',cccd:'079090001111',luongCB:5000000,vao:'2025-01-01'});KT.touch(true)}")
    NV = 'STT\tHọ và tên\tChức danh\tCCCD\tNgày vào làm\tLương cơ bản\tLoại hợp đồng\n1\tLê Văn Cường\tKế toán\t79090001111\t01/01/2025\t5.500.000\tKhông xác định thời hạn\n2\tTrần Thị Mai\tBán hàng\t079190002222\t15/02/2026\t6.000.000\t12 tháng\n\tTổng cộng\t\t\t\t11.500.000\t'
    r = ev(
        "t=>{const d=KT.khai.docBang('nv',KT.tep.tach(t));const q=KT.khai.nhan('nv',d.ds);KT.touch(true);return [d.ds.length,q.moi,q.dien,q.khac.map(x=>[x.code,x.k,x.cu,x.moi]),KT.S.employees.map(e=>[e.code,e.chucDanh,e.cccd,e.luongCB,e.loaiHD])]}",
        NV,
    )
    ck('Danh sách hai người, một người đã khai: điền thêm chức danh, bù số 0 căn cước, lương khác thì hỏi',
       r == [2, 1, 1, [['NV001', 'luongCB', 5000000, 5500000]], [['NV001', 'Kế toán', '079090001111', 5000000, 'kxd'], ['NV002', 'Bán hàng', '079190002222', 6000000, 'xd']]], r)  # fmt: skip
    r = ev(
        "t=>{const q=KT.khai.nhan('nv',KT.khai.docBang('nv',KT.tep.tach(t)).ds);KT.touch(true);return [q.moi,KT.S.employees.length]}", NV
    )
    ck('  dán lại lần hai không thêm ai', r == [0, 2], r)
    r = ev(
        """()=>{const t='Tên khách hàng\\tMST\\tPhải thu\\nCông ty A\\t0301234567\\t15.000.000\\nCông ty B\\t\\t2.500.000';const q=KT.khai.nhan('dt',KT.khai.docBang('dt',KT.tep.tach(t)).ds,{type:'KH'});KT.touch(true);KT.khai.nhan('dt',KT.khai.docBang('dt',KT.tep.tach(t)).ds,{type:'KH'});KT.touch(true);return [q.moi,KT.khai.dau('131')]}"""
    )
    ck('Danh sách khách kèm công nợ: vào số dư đầu kỳ, dán hai lần vẫn 17,5 triệu', r == [2, 17500000], r)
    r = ev(
        """()=>{const t='Tên hàng\\tĐVT\\tSố lượng tồn\\tGiá trị tồn\\nBút bi\\tCây\\t100\\t500.000';KT.khai.nhan('vt',KT.khai.docBang('vt',KT.tep.tach(t)).ds);KT.touch(true);const o=KT.S.opening.find(x=>x.vt);return [o.tk,o.sl,o.no,KT.S.items[0].unit]}"""
    )
    ck('Danh sách hàng kèm tồn kho: 100 cây, 500.000 ở 156', r == ['156', 100, 500000, 'Cây'], r)

    # ---------- 11. báo ở Kiểm tra dữ liệu, hoàn tác, giữ nguyên thì không hỏi lại
    tong([['A1', 30000000]])
    r = ev(
        "()=>{const i=KT.audit().find(x=>x.code==='N02');const q=KT.fix.propose(i);return [i.group,q.fields[0].opts.length,KT.fix.canTay(q),KT.vet(i).dk.length]}"
    )
    ck('Kiểm tra dữ liệu báo chỗ trùng, có ô chọn, không tự nhận hàng loạt, hiện đủ hai dòng đầu kỳ', r == ['Khai trùng', 3, True, 2], r)
    ev("()=>{KT.ui.sub.khai={b:'soat'};KT.ui.go('khai')}")
    cho()
    g.click('.tr106 [data-v=bo]')
    cho()
    ck('Chọn ở bước soát thì xử lý ngay', ev(DK) == ['331|A1||-30000000'], ev(DK))
    ev('()=>KT.undo()')
    ck('  hoàn tác trả lại như cũ', ev(DK) == ['331|A1||-30000000', '331|||-50000000'], ev(DK))
    ev("()=>{KT.trung.lam(KT.trung.ds()[0].key,'giu')}")
    ck('  giữ nguyên thì không hỏi lại', ev(TRUNG) == [] and ev(DK) == ['331|A1||-30000000', '331|||-50000000'])

    # ---------- 12. bốn chế độ, mọi bước: không lỗi, hộ kinh doanh không có tài khoản
    ev(MOI, None)
    dan(C.BANG)
    g.click('#impgo')
    g.wait_for_timeout(400)
    r = ev("()=>[!!document.querySelector('#page [data-a=kh106b]'),document.querySelector('#page').innerText.includes('1 nhân viên')]")
    ck('Dán Sổ PS xong: kể phần đọc được và mời khai tiếp', r == [True, True], r)
    xau = []
    for cd in ('99', '133', '58', '152'):
        for k in ('cty', 'thue', 'von', 'nh', 'nv', 'dt', 'hang', 'dk', 'soat'):
            ev("([c,k])=>{KT.datCheDo(2026,c);KT.touch(true);KT.ui.sub.khai={b:k};KT.ui.go('khai')}", [cd, k])
            g.wait_for_timeout(40)
            t = ev("()=>document.querySelector('.nd106').innerText")
            if len(t) < 40 or 'undefined' in t or 'NaN' in t or (cd == '152' and ('TK ' in t or '1121' in t)):
                xau.append([cd, k, t[:200]])
    ck('Chín bước ở bốn chế độ kế toán đều đủ chữ; hộ kinh doanh không hiện số tài khoản', not xau, xau[:3])
    ck('Không lỗi khi chạy', not loi, loi[:3])
    b.close()
print(f'\n{sum(kq)}/{len(kq)} đạt')
sys.exit(0 if all(kq) else 1)
