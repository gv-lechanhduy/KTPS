"""Đề xuất phụ cấp, cách tính theo ngày đi làm, không ghi trùng lương với Sổ PS, mẫu thang lương, định mức giá thành cho sản xuất, thương mại, dịch vụ.
Số so sánh tính tay. Chạy: python3 kiem_phu_cap_dinh_muc.py"""

import os
import re
import sys

from playwright.sync_api import sync_playwright

F = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'KeToanPS.html')
kq = []


def ck(t, ok, ct=''):
    kq.append(bool(ok))
    print(('ĐẠT  ' if ok else 'HỎNG ') + t + ('' if ok else f'\n     phần mềm: {str(ct)[:700]}'))


MOI = """()=>{const S=KT.newState();S.accounts=KT.defaultAccounts();Object.assign(S.company,{name:'CTY AN PHÚ',loaiHinh:'TH',giamDoc:'Trần An',vonDieuLe:1e9});
S.employees=[['NV1','Trần Bình','Nhân viên kinh doanh',10400000],['NV2','Lý Hoa','Nhân viên kinh doanh',10400000],['NV3','Đỗ Tùng','Giám đốc',30000000]].map(x=>({code:x[0],name:x[1],chucDanh:x[2],luongCB:x[3],tkChiPhi:'642',vao:'2026-01-01',thamGiaBH:true,npt:[],khoan:[],thueKieu:'luytien'}));
S.opening=[{tk:'1121',no:9e8,co:0},{tk:'4111',no:0,co:9e8}];KT.setState(S);KT.ui.sub={};KT.ui.per={k:'month',y:2026,m:8,q:3}}"""
C = "c=>KT.hr.bang('2026-08').rows.find(r=>r.e.code===c).c"
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--no-sandbox'])
    g = b.new_page(viewport={'width': 1366, 'height': 900})
    loi = []
    g.on('pageerror', lambda e: loi.append(str(e)))
    g.on('console', lambda m: loi.append(m.text) if m.type == 'error' and 'ERR_' not in m.text else None)
    g.goto(f'file://{F}')
    g.wait_for_timeout(700)
    ev = g.evaluate

    print('== 1. Phụ cấp ==')
    ev(MOI)
    ev("()=>KT.ui.go('luong')")
    g.click('[data-a=dxpc]')
    t = g.inner_text('.modal')
    ck(
        'Đề xuất theo chức danh, ghi rõ bảo hiểm và thuế từng khoản',
        all(x in t for x in ('Kinh doanh, bán hàng', 'Tiền ăn giữa ca', 'Hỗ trợ xăng xe', 'Không BH', 'Chịu thuế', 'Miễn đến mức')),
        t[:600],
    )
    g.check('#dxcung')
    g.click('[data-a=dxok]')
    ck('  chưa xác nhận có trả thật thì không ghi', ev('()=>KT.S.employees[0].khoan.length') == 0)
    g.check('#dxthat')
    g.click('[data-a=dxok]')
    g.wait_for_timeout(200)
    r = ev('()=>KT.S.employees.map(e=>e.khoan.map(k=>[k.loai,k.so,k.cach,k.bh]))')
    # tháng 8/2026: chuẩn 26 ngày; 1.200.000 / 26 = 46.153 → 46.000 một ngày
    ck(
        '  ghi cho mọi người cùng chức danh, giám đốc không bị kèm',
        r[0] == r[1] == [['an', 46000, 'ngay', False], ['xang', 30000, 'ngay', False], ['dt', 300000, '', False], ['cc', 300000, '', False]]
        and r[2] == [],
        r,
    )
    c = ev(C, 'NV1')
    # tay: 10.400.000 + 26 × 46.000 + 26 × 30.000 + 300.000 + 300.000 = 12.976.000; miễn 1.196.000 + 300.000
    ck(
        '  đi làm đủ: tổng, miễn thuế, chịu thuế, mức đóng bảo hiểm đúng số tính tay',
        [c['tong'], c['mienThue'], c['tnct'], c['baseBH']] == [12976000, 1496000, 11480000, 10400000],
        c,
    )
    ev("()=>{const k=KT.cc;k.dat('NV1','2026-08-04','P');k.dat('NV1','2026-08-05','P');k.dat('NV1','2026-08-06','K');KT.touch(true)}")
    c = ev(C, 'NV1')
    # 23 ngày có mặt; chuyên cần 300.000 × 25/26 = 288.462; điện thoại giữ nguyên
    q = {x['loai']: x['amt'] for x in c['khoan']}
    ck(
        'Nghỉ phép 2, không lương 1: ăn ca, xăng xe chỉ tính 23 ngày có mặt',
        q == {'an': 23 * 46000, 'xang': 23 * 30000, 'dt': 300000, 'cc': 288462} and c['luongCB'] == 10000000,
        (q, c['luongCB']),
    )
    r = ev(
        "()=>{const x=KT.hr.bang('2026-08').rows[0];return [KT.lg.phieu(x,'2026-08'),KT.auto.payroll('2026-08').lines.filter(l=>l.dt==='NV1'&&/^334/.test(l.co)).map(l=>l.st),x.c.tong,KT.hr.pitPeriod('2026-08-01','2026-08-31','').income]}"
    )
    ck(
        '  phiếu lương ghi 46.000 × 23 ngày đi làm; bút toán, tờ khai cùng một tổng',
        '46.000 × 23 ngày đi làm' in r[0] and r[1] == [r[2]] and r[3] == ev("()=>KT.hr.bang('2026-08').T.tong"),
        r[1:],
    )
    r = ev(
        "()=>{const e={code:'z',luongCB:1e7,anTrua:1000000,npt:[],khoan:[{ten:'Ăn',loai:'an',so:40000,cach:'ngay',ow:false},{ten:'ĐT',loai:'dt',so:200000,ow:false}]};const c=KT.hr.calcEmp(e,'2026-08',{},26);return [c.mienThue,c.tnct]}"
    )
    # ăn 1.000.000 + 1.040.000, miễn chung 1.200.000; điện thoại chưa có mức khoán thì chịu thuế
    ck('Ăn ca khai hai chỗ vẫn chung một mức miễn; điện thoại chưa có quy chế thì chịu thuế', r == [1200000, 11040000], r)

    # lương chỉ có trong Sổ PS, dòng bảo hiểm và dòng trả tiền ghi tên khác nhau
    SO = """([bh,tra])=>{KT.S.employees=[];KT.S.payroll={};KT.S.company.cachLuong='tra';const L=[['31/08','BL8','6421','3341',6247500,'Tiền lương – Lê Văn Cường T08/2026']].concat([['3383',4e5],['3384',75e3],['3386',5e4]].map(x=>['31/08','BL8','3341',x[0],x[1],bh]),[['3383',875e3],['3384',15e4],['3386',5e4]].map(x=>['31/08','BL8','6421',x[0],x[1],'Bảo hiểm công ty đóng']),[['05/09','BN1','3341','1121',5722500,tra]]);
KT.S.journal=L.map((l,i)=>({id:'s'+i,ng:'2026-'+l[0].slice(3)+'-'+l[0].slice(0,2),ct:l[1],no:l[2],co:l[3],st:l[4],dg:l[5]}));KT.touch(true);return KT.lg.bang('2026-08').rows.map(r=>[r.e.name,r.c.tong,r.c.bhNLD,r.c.thucLinh,r.so.tra])}"""
    DUNG = [['Lê Văn Cường', 6247500, 525000, 5722500, 5722500]]
    for bh, tra in (
        ('BHXH trừ lương – Lê Văn Cường T08/2026', 'Trả lương tháng 8 Lê Văn Cường'),
        ('BHXH trừ lương – Nguyễn Thị Bé T07/2026', 'Trả lương tháng 8'),
        ('BHXH trừ lương', 'CONG TY AN PHU chuyen khoan LUONG THANG 8 - TRAN THI KE TOAN'),
        ('BHXH trừ lương – Lê V. Cường', 'LUONG THANG 8 - CUONG LE'),
    ):
        r = ev(SO, [bh, tra])
        ck(f'Sổ PS ghi “{bh[-22:]}”, “{tra[-24:]}”: vẫn một người, một phiếu', r == DUNG, r)
    ev("()=>{KT.ui.per={k:'month',y:2026,m:8,q:3};KT.ui.go('luong')}")
    t = g.inner_text('#page')
    ck(
        'Bảng lương hiện người chỉ có trong sổ, có nút đề xuất phụ cấp và mốc 14 ngày',
        'Lê Văn Cường' in t and '5.722.500' in t and g.locator('[data-a=dxpc]').count() == 1 and 'từ 12 ngày trở xuống' in t,
        t[:900],
    )
    ev("()=>{KT.ui.sub.l28={tab:'phieu'};KT.ui.go('luong28')}")
    # phiếu mở ra đã chia sẵn: 27.000 × 26 = 702.000, 13.000 × 26 = 338.000, còn 1.247.500 − 1.040.000 = 207.500
    CHU = r"h=>{const d=document.createElement('div');d.innerHTML=h;return [...d.querySelectorAll('tr,p,b')].map(x=>[...(x.cells||[x])].map(c=>c.textContent.trim()).join('|')).join('\n')}"
    PHIEU = 'm=>(' + CHU + ")(KT.lg.bang(m).rows.map(r=>KT.lg.phieuDu(r,m)).join(''))"
    r0 = ev(PHIEU, '2026-08')
    can = (
        '26 ngày|26|0|0|0|0|26|0 giờ',
        'Tiền ăn giữa ca (đề xuất)|27.000 × 26 ngày đi làm|Không|Không|702.000',
        'Hỗ trợ xăng xe, đi lại (đề xuất)|13.000 × 26 ngày đi làm|Không|Có|338.000',
        'Thưởng (đề xuất)|Phần còn lại sau ăn ca, xăng xe|Không|Có|207.500',
        'TỔNG THU NHẬP||||6.247.500',
        'THỰC LĨNH: 5.722.500 đồng',
        'Đã trả ngày 05/09/2026|BN1|−5.722.500',
        'ĐÃ TRẢ ĐỦ||0',
    )
    ck(
        '  phiếu mở ra đã chi tiết từng khoản, khoản suy ra ghi (đề xuất)',
        all(x in r0 for x in can) and 'ghi gộp' not in r0,
        [x for x in can if x not in r0],
    )
    ck('  xem phiếu không tự tạo hồ sơ, không đổi dữ liệu', ev('()=>[KT.S.employees.length,Object.keys(KT.S.payroll).length]') == [0, 0])
    ev('()=>KT.ui.closeModal()')
    g.click('#page [data-a=l28phieu]')
    g.wait_for_timeout(500)
    g.click('.modal [data-a=l28dung]')
    g.wait_for_timeout(500)
    r1 = ev(PHIEU, '2026-08')
    bo = lambda t: (
        re.sub(r'\(đề xuất\)[^|\n]*Sổ PS chỉ ghi[^\n]*\n', '', t)
        .replace('Bản đề xuất, công ty chưa áp dụng vào Sổ PS.\n', '')
        .replace(' (đề xuất)', '')
        .replace(' (mã NV01)', '')
        .replace('Phần còn lại sau ăn ca, xăng xe', 'Theo quy chế thưởng')
    )
    ck(
        '  xác nhận một lần: phiếu giữ nguyên từng số, chỉ bỏ chữ (đề xuất)',
        bo(r0) == bo(r1) and 'đề xuất' not in r1,
        [x for x in zip(bo(r0).split('\n'), bo(r1).split('\n')) if x[0] != x[1]][:3],
    )
    ck(
        '  sổ và bảng lương khớp, số dòng Sổ PS không đổi',
        ev('()=>[KT.lg.khop(2026).map(q=>q.tt).join(),KT.S.journal.length]') == ['khop', 8],
    )
    ev('()=>{KT.ui.closeModal();KT.undo()}')
    ck('  hoàn tác một lần là về như cũ', ev('()=>[KT.S.employees.length,Object.keys(KT.S.payroll).length]') == [0, 0])
    ev("()=>KT.ui.go('luong28')")
    ev('()=>KT.ui.closeModal()')
    g.click('[data-a=l28nhap][data-g=chia]')
    ck('  chưa bấm gợi ý thì các ô để trống', ev("()=>[...document.querySelectorAll('[data-l28]')].every(i=>!i.value)"))
    g.click('[data-a=l28goiy]')
    r = ev("()=>[...document.querySelectorAll('[data-l28n]')].map(i=>[i.dataset.l28n,KT.num(i.value)]).filter(x=>x[1])")
    # 1.247.500 × 85% ÷ 26 = 40.783 → 40.000 một ngày, xăng xe một phần ba
    ck('  gợi ý theo mức mỗi ngày, không phải số khoán tròn', r == [['an', 27000], ['xang', 13000]], r)
    t = g.inner_text('#l28con')
    ck('  thấy ngay phép nhân ngày công và phần còn lại', all(x in t for x in ('27.000 × 26', '702.000', '338.000', '207.500')), t)
    g.fill('[data-l28n=an]', '50000')
    g.check('#l28that')
    g.click('[data-a=l28ok]')
    ck('  mức mỗi ngày làm vượt số trong sổ thì chặn', g.locator('[data-l28n]').count() == 2 and 'vượt 390.500' in g.inner_text('#l28con'))
    g.click('[data-a=l28goiy]')
    g.click('[data-a=l28ok]')
    ev('()=>KT.ui.closeModal()')
    r = ev(
        "()=>[KT.lg.phieu(KT.lg.bang('2026-08').rows[0],'2026-08'),KT.lg.khop(2026)[0].tt,KT.lg.bang('2026-08').rows[0].c.thucLinh,KT.hr.month('2026-08').rows[0].c.mienThue]"
    )
    ck(
        '  chia xong: phiếu ghi mức × ngày đi làm, khớp sổ, ăn ca được miễn thuế',
        all(x in r[0] for x in ('27.000 × 26 ngày đi làm', '13.000 × 26 ngày đi làm')) and r[1:] == ['khop', 5722500, 702000],
        r[1:],
    )
    ev("()=>{KT.cc.dat(KT.S.employees[0].code,'2026-08-05','P');KT.touch(true)}")
    r = ev("()=>KT.hr.month('2026-08').rows[0].c.khoan.map(k=>k.amt)")
    ck('  chấm một ngày phép: tiền ăn, xăng xe giảm đúng một ngày', r == [675000, 325000], r)

    # bán thời gian: mức đóng thấp nhất là mức tham chiếu 2.530.000, không phải lương tối thiểu vùng
    r = ev(
        "()=>{const c=(L,b,k)=>{const x=KT.hr.calcEmp({code:'T',name:'T',vao:'2026-01-01',luongCB:L,banTG:b,npt:[],khoan:[]},'2026-08',k?{ngayCong:k}:{});return [x.baseBH,x.bhNLD]};return [c(4e6,true),c(4e6,false),c(2.4e6,true),c(4e6,true,12)]}"
    )
    san = ev("()=>KT.hr.legalAt('2026-08').luongTT")
    ck(
        'Bán thời gian 4 triệu đóng trên 4 triệu; 2,4 triệu không phải đóng; xếp lịch 12 ngày vẫn đóng; toàn thời gian theo mức sàn vùng',
        r[0] == [4e6, 420000] and r[1][0] == san and r[2] == [0, 0] and r[3] == [4e6, 420000],
        r,
    )

    # sổ cộng thêm đúng phần bảo hiểm người lao động phải tự đóng
    ev(SO.replace('6247500', '5525000').replace('5722500', '5000000'), ['BHXH trừ lương', 'Trả lương tháng 8 Lê Văn Cường'])
    ev("()=>KT.ui.go('luong28')")
    r = ev(PHIEU, '2026-08')
    ck(
        'Phần thừa đúng bằng 10,5% bảo hiểm: phiếu ghi công ty trả hộ, tách 8% + 1,5% + 1%',
        'Bảo hiểm công ty trả hộ người lao động (đề xuất)|BHXH 400.000, BHYT 75.000, BHTN 50.000, bằng số trừ ở mục 2|Không|Có|525.000' in r
        and 'THỰC LĨNH: 5.000.000 đồng' in r,
        r[:900],
    )

    g.click('[data-a=l28nhap][data-g=chia]')
    g.click('[data-a=l28goiy]')
    g.check('#l28that')
    g.click('[data-a=l28ok]')
    ev('()=>KT.ui.closeModal()')
    r = ev(
        "()=>{const c=KT.hr.month('2026-08').rows[0].c;return [c.khoan.map(k=>[k.ten,k.amt,k.bh,k.mien]),c.tnct,c.baseBH,KT.lg.khop(2026)[0].tt]}"
    )
    ck(
        '  ghi thành thu nhập chịu thuế, khớp sổ',
        r == [[['Bảo hiểm công ty trả hộ người lao động', 525000, False, 0]], 5525000, 5000000, 'khop'],
        r,
    )
    r = ev('()=>KT.S.journal.filter(l=>/^334/.test(l.no)||/^334/.test(l.co)).map(l=>[!!l.dt,/Cường/.test(l.dg)])')
    ck('  tạo hồ sơ xong, dòng lương có tên người được gắn mã luôn', all(x[0] == x[1] for x in r) and any(x[0] for x in r), r)
    r = ev('()=>[KT.tyLe(75401710,1600000),KT.tyLe(-73799922,1600000),KT.tyLe(1,8),KT.tyLe(0,5),KT.tyLe(5,0)]')
    ck('Tỷ lệ đọc được: từ 10 lần trở lên ghi số lần, dấu phẩy thập phân', r == ['gấp 47 lần', 'âm 46 lần', '12,5%', '0%', '–'], r)

    # thuế nhiều bậc: 40.000.000 − 4.200.000 − 15.500.000 − 6.200.000 = 14.100.000; 5% × 10 triệu + 10% × 4,1 triệu = 910.000
    ev(
        "()=>{KT.S.journal=[];KT.S.payroll={};KT.S.employees=[{code:'T1',name:'Trần Thị Én',chucDanh:'Kỹ sư',vao:'2026-01-01',luongCB:4e7,luongDongBH:4e7,thamGiaBH:true,tkChiPhi:'642',npt:[{ten:'Con',tu:'2026-01',den:''}],khoan:[]}];KT.touch(true)}"
    )
    r = ev(PHIEU, '2026-09')
    can = (
        '26 ngày|24|2|0|0|0|26|0 giờ',
        '1 người phụ thuộc 6.200.000 = tính thuế 14.100.000. Thuế: 5% × 10.000.000 + 10% × 4.100.000|910.000',
        'Cộng từ đầu năm (9 tháng): thu nhập 360.000.000, bảo hiểm 37.800.000, thuế TNCN 8.190.000, thực lĩnh 314.010.000.',
    )
    ck(
        'Phiếu ghi đủ giảm trừ, từng bậc thuế, cộng từ đầu năm; người có hồ sơ không có chữ đề xuất',
        all(x in r for x in can) and 'đề xuất' not in r,
        r,
    )

    # tên người này nằm trọn trong tên người kia: 6.000.000 + 500.000 − 630.000 = 5.870.000; 7.000.000 + 500.000 − 735.000 = 6.765.000
    HAI = """T=>{KT.S.employees=[];KT.S.payroll={};KT.S.journal=[];T.forEach((t,i)=>{const cb=6e6+i*1e6,a=(no,co,st,dg)=>KT.S.journal.push({id:'j'+KT.S.journal.length,ng:'2026-02-28',ct:'BL2',no,co,st,dg});a('6421','3341',cb+5e5,'Tiền lương – '+t+' T02/2026');[['3383',.08],['3384',.015],['3386',.01]].forEach(q=>a('3341',q[0],cb*q[1],'BHXH trừ lương – '+t+' T02/2026'));a('3341','1121',cb+5e5-cb*.105,'Trả lương '+t+' tháng 2')});KT.touch(true);
KT.lg.chiTietHoa('','',()=>KT.touch(true));KT.touch(true);const ma=n=>KT.S.employees.find(e=>e.name===n).code;return [KT.lg.bang('2026-02').rows.map(r=>[r.e.name,r.c.thucLinh,r.so.tra]),T.every(t=>KT.S.journal.filter(l=>l.dt===ma(t)).length===5)]}"""
    for hai in (['Lê Văn An', 'Lê Văn Anh'], ['Trần Thị Mai Anh', 'Trần Thị Mai'], ['Nguyễn Minh', 'Lê Nguyễn Minh']):
        r = ev(HAI, hai)
        ck(
            f'{hai[0]} và {hai[1]}: không lẫn lương, tiền trả, mã nhân viên',
            r == [[[hai[0], 5870000, 5870000], [hai[1], 6765000, 6765000]], True],
            r,
        )

    # lương cao mà sổ chưa trừ thuế: 40.000.000 − 4.200.000 − 15.500.000 = 20.300.000; 500.000 + 1.030.000 = 1.530.000
    ev(
        "()=>{KT.S.employees=[];KT.S.payroll={};KT.S.journal=[['6421','3341',4e7,'Tiền lương – Đỗ Văn Gấm T09/2026']].concat([['3383',32e5],['3384',6e5],['3386',4e5]].map(x=>['3341',x[0],x[1],'BHXH trừ lương – Đỗ Văn Gấm T09/2026'])).map((l,i)=>({id:'t'+i,ng:'2026-09-30',ct:'BL9',no:l[0],co:l[1],st:l[2],dg:l[3]}));KT.touch(true);KT.ui.sub.l28={tab:'phieu'};KT.ui.per={k:'month',y:2026,m:9,q:3};KT.ui.go('luong28')}"
    )
    r = g.inner_text('#page')
    ck(
        'Sổ PS chưa ghi khấu trừ thuế TNCN: nhắc đúng số phải trừ',
        'phải khấu trừ 1.530.000 nhưng Sổ PS đang ghi 0' in r and 'THỰC LĨNH: 34.270.000 đồng' in r,
        r[:900],
    )

    # danh mục đã có sẵn hồ sơ cùng tên nhưng dở dang: phiếu vẫn phải chi tiết, không tạo người thứ hai
    HS = {
        'bị đánh dấu tập thể': "{tapThe:true,vao:'1900-01-01',nghi:'1900-01-01',thamGiaBH:false,thueKieu:'khongkhautru'}",
        'tạo hôm nay khi gán đối tượng': "{vao:'2026-12-24'}",
        'ghi nghỉ việc trước khi có lương': "{vao:'2025-01-01',nghi:'2025-12-31'}",
    }
    for ten, js in HS.items():
        ev(SO, ['BHXH trừ lương – Lê Văn Cường T08/2026', 'Trả lương tháng 8 Lê Văn Cường'])
        ev(
            "()=>{KT.S.employees=[Object.assign({code:'LVC',name:'Lê Văn Cường',mst:'0123',luongCB:0,npt:[]},"
            + js
            + ")];KT.S.journal.forEach(l=>{if(/^334/.test(l.no)||/^334/.test(l.co))l.dt='LVC'});KT.touch(true)}"
        )
        r0 = ev(PHIEU, '2026-08')
        r = ev(
            "()=>{KT.lg.chiTietHoa('','',()=>KT.touch(true));KT.touch(true);return [KT.lg.khop(2026).map(q=>q.tt).join(),KT.S.employees.map(e=>[e.code,e.mst,!!e.tapThe])]}"
        )
        ck(
            f'Hồ sơ {ten}: phiếu chi tiết, dùng lại hồ sơ cũ',
            all(x in r0 for x in ('27.000 × 26 ngày đi làm', '26 ngày|26|0', 'THỰC LĨNH: 5.722.500 đồng'))
            and r == ['khop', [['LVC', '0123', False]]],
            [r, r0[:900]],
        )
    ev("()=>{KT.S.employees=[{code:'LVC',name:'Lê Văn Cường',luongCB:0,vao:'2026-12-24',npt:[]}];KT.touch(true)}")
    r = ev("()=>KT.audit().filter(i=>i.code==='X10').map(i=>KT.fix.propose(i).desc)")
    ck('Người có lương trong sổ: không đề xuất chuyển thành tập thể', len(r) == 1 and 'lấy mức lương' in r[0] and 'tập thể' not in r[0], r)

    # ngày công mặc định
    ev(
        "()=>{const N=(code,vao,nghi)=>({code,name:'Người '+code,vao,nghi,luongCB:13e6,npt:[],muc:[],khoan:[{ten:'Ăn',loai:'an',so:40000,cach:'ngay',thue:'tran',tu:'2026-01-01'}]});KT.S.payroll={};KT.S.employees=[N('A','2026-01-01',''),N('B','2026-08-17',''),N('C','2026-01-01','2026-08-10'),N('D','2026-02-02','')];KT.touch(true)}"
    )
    X = 'm=>KT.hr.month(m).rows.map(r=>[r.e.code,r.c.cong,r.c.luongCB,r.c.khoanTong,r.c.baseBH])'
    r = ev(X, '2026-08')
    ck(
        'Chưa chấm công: vào làm 17/08 tính 13 ngày, nghỉ việc 10/08 tính 8 ngày và không đóng bảo hiểm',
        r[:3] == [['A', 26, 13000000, 1040000, 13000000], ['B', 13, 6500000, 520000, 13000000], ['C', 8, 4000000, 320000, 0]],
        r,
    )
    r = ev(X, '2026-09')
    ck('  tháng 9 có 2 ngày lễ: hưởng đủ 26 công, tiền ăn chỉ 24 ngày', r[0][1:4] == [26, 13000000, 960000], r)
    r = ev(X, '2026-02')
    ck('  tháng 2 chuẩn 24 ngày; vào làm thứ hai 02/02 vẫn đủ công', [x[1] for x in r] == [24, 24, 24], r)
    ev("()=>{KT.ui.per={k:'month',y:2026,m:8,q:3};KT.ui.sub.l28={tab:'phieu'};KT.ui.go('luong28')}")
    ck('  màn Phiếu lương chọn được tháng', g.locator('.ky31 select[data-k=m]').count() == 1)

    print('== 2. Bảng lương và Sổ PS không trùng nhau ==')
    ev(MOI)
    TAY = "([dg,dt])=>{KT.S.journal=[{id:'a',ct:'BL8',ng:'2026-08-31',no:'642',co:'334',st:10400000,dg,dt}];KT.touch(true);const r=KT.auto.payroll('2026-08');return [r.lines.length,new Set(r.lines.map(l=>l.dt).filter(Boolean)).size,r.note||'',(r.gop||[]).length]}"
    r = ev(TAY, ['Tiền lương – Trần Bình T08/2026', ''])
    ck('Một người đã ghi tay: chỉ sinh cho hai người còn lại, nói rõ ai đã có', r[1] == 2 and 'Trần Bình 10.400.000' in r[2], r)
    r = ev(TAY, ['Lương tháng 8/2026 toàn công ty', ''])
    ck('Sổ có dòng lương gộp không tên: dừng lại, không ghi trùng', r[0] == 0 and r[3] == 1 and '10.400.000' in r[2], r)
    ev("()=>{KT.ui.go('luong');KT.ui.act.genpay()}")
    g.click('[data-a=apvthay]')
    g.wait_for_timeout(200)
    r = ev("()=>[KT.S.journal.some(l=>l.id==='a'),-KT.compute().mov('334','2026-08-01','2026-08-31').c,KT.hr.month('2026-08').T.tong]")
    ck('  bấm thay: dòng gộp đi, lương từng người vào, tổng bằng bảng lương', r[0] is False and -r[1] == r[2], r)
    g.click('.top [data-a=undo]')
    ck('  hoàn tác về dòng gộp cũ', ev('()=>KT.S.journal.map(l=>l.id)') == ['a'], ev('()=>KT.S.journal.length'))
    n = ev(
        "()=>{KT.S.journal=[];KT.touch(true);const f=()=>{const r=KT.auto.payroll('2026-08');KT.auto.apply(r.tag,r.lines);KT.touch(true);return KT.S.journal.length};return [f(),f()]}"
    )
    ck('  bấm sinh bút toán hai lần không nhân đôi', n[0] == n[1] > 0, n)

    print('== 3. Thang lương, bảng lương mẫu ==')
    ev("()=>{KT.S.payScale=[];KT.touch(true);KT.ui.go('thangluong')}")
    ck('Có thang lương mẫu hiện sẵn', 'Thang lương mẫu' in g.inner_text('#page'))
    g.click('[data-a=tlmau]')
    r = ev('()=>[KT.S.payScale.length,KT.S.payScale.every(x=>x.min>=KT.starter.minWage())]')
    ck('  dùng mẫu: bốn ngạch, không ngạch nào dưới lương tối thiểu vùng', r == [4, True], r)
    ev("()=>KT.ui.go('bangmuc')")
    t = g.inner_text('#page')
    ck('Có bảng lương mẫu theo chức danh', 'Bảng lương mẫu theo chức danh' in t and 'Lao động phổ thông' in t)
    g.click('[data-a=blmau]')
    g.wait_for_timeout(500)
    ck('  in, tải được', 'BẢNG LƯƠNG' in g.inner_text('.modal'))
    ev('()=>KT.ui.closeModal()')

    print('== 4. Định mức giá thành ==')
    ev(MOI)
    ev(
        "()=>{KT.S.items=[{code:'VAI',name:'Vải',unit:'m',tk:'152',giaMua:50000},{code:'MAY',name:'Máy lọc nước',unit:'cái',tk:'156',loai:'HH',giaMua:2000000,giaBan:3000000}];KT.S.employees=[];KT.touch(true);KT.ui.go('dinhmuc')}"
    )
    ck('Trang trống có ba mẫu: sản xuất, thương mại, dịch vụ', g.locator('[data-a=sua92][data-l]').count() == 3)
    g.click('[data-a=sua92][data-l=SX]')
    g.fill('#tp92', 'Áo thun')
    g.fill('#ban92', '200000')
    g.locator('.nl92').nth(0).fill('VAI')
    g.locator('.sl92').nth(0).fill('1,5')
    g.locator('.csl92').nth(0).fill('0,5')
    g.locator('.cg92').nth(0).fill('40000')
    g.locator('.cg92').nth(1).fill('5000')
    t = g.inner_text('#ket92')
    # 1,5 × 50.000 + 0,5 × 40.000 + 5.000 = 100.000; lãi 50%; muốn lãi 30%: 100.000 / 0,7 = 142.857 → 143.000
    ck(
        'Vừa nhập vừa thấy giá thành 100.000, lãi 50%, giá bán cho lãi 30% là 143.000',
        all(x in t for x in ('100.000', '50%', '143.000')),
        t,
    )
    g.click('[data-a=luu92]')
    g.wait_for_timeout(150)
    r = ev(
        '()=>{const k=KT.dm.dsGia()[0],c=KT.dm.coCau(k);return [KT.S.items.find(x=>x.code===k).name,c.nl,c.nc,c.chung,c.tong,KT.dm.cua(k)]}'
    )
    ck('  lưu: sản phẩm mới tự vào danh mục, đủ cơ cấu', r == ['Áo thun', 75000, 20000, 5000, 100000, [{'vt': 'VAI', 'sl': 1.5}]], r)
    ck('  thẻ có thanh cơ cấu', g.locator('.the92 .dm92 i').count() == 4, g.inner_text('#page')[:500])
    g.click('#page [data-a=sua92][data-k=""]')
    g.select_option('[data-c=loai92]', 'TM')
    g.fill('#tp92', 'MAY')
    g.locator('.cg92').nth(0).fill('100000')
    t = g.inner_text('#ket92')
    ck('Thương mại: giá mua 2.000.000 tự lấy, cộng vận chuyển', '2.100.000' in t, t)
    g.click('[data-a=luu92]')
    g.wait_for_timeout(150)
    ck(
        '  không nhập giá bán thì giữ giá bán trong danh mục',
        ev("()=>[KT.dm.coCau('MAY').tong,KT.S.items.find(x=>x.code==='MAY').giaBan]") == [2100000, 3000000],
    )
    g.click('#page [data-a=sua92][data-k=""]')
    g.select_option('[data-c=loai92]', 'DV')
    g.fill('#tp92', 'Thiết kế logo')
    g.fill('#ban92', '3000000')
    g.locator('.csl92').nth(0).fill('10')
    g.locator('.cg92').nth(0).fill('100000')
    g.click('[data-a=luu92]')
    g.wait_for_timeout(150)
    r = ev(
        "()=>{const x=KT.S.items.find(q=>q.name==='Thiết kế logo');return [x.loai,x.tkDT,KT.dm.coCau(x.code).tong,KT.dm.coCau(x.code).tyLe,KT.S.dinhMuc[x.code]===undefined]}"
    )
    ck(
        'Dịch vụ: tính theo giờ công, không cần nguyên liệu',
        [r[0], r[1], r[2], round(r[3], 4), r[4]] == ['DV', '5113', 1000000, 0.6667, True],
        r,
    )
    ev(
        "()=>{const L=[['155','154',220000,'Áo thun',2],['632','156',4300000,'Máy lọc nước',2]];const m=n=>KT.S.items.find(x=>x.name===n).code;L.forEach((l,i)=>KT.S.journal.push({id:'t'+i,ct:'T'+i,ng:'2026-08-1'+i,no:l[0],co:l[1],st:l[2],vt:m(l[3]),sl:l[4],dg:'x'}));KT.touch(true);KT.ui.render()}"
    )
    r = ev(
        "()=>['Áo thun','Máy lọc nước'].map(n=>KT.dm.thucTe(KT.S.items.find(x=>x.name===n).code,n==='Áo thun'?'SX':'TM','2026-08-01','2026-08-31'))"
    )
    ck('So với thực tế trong kỳ: 110.000 và 2.150.000', r == [110000, 2150000] and '+10%' in g.inner_text('#page'), r)
    r = ev('()=>KT.rep.giaDinhMuc().rows.map(x=>x.tong)')
    ck('In, tải Excel bảng định mức', r == [100000, 2100000, 1000000], r)
    ev('()=>KT.setState(JSON.parse(JSON.stringify(KT.S)))')
    ck('  lưu rồi mở lại còn đủ', ev('()=>KT.dm.dsGia().length') == 3)
    g.set_viewport_size({'width': 390, 'height': 800})
    ev("()=>{KT.ui.go('dinhmuc');KT.ui.act.sua92({dataset:{k:'MAY'}})}")
    ck('Điện thoại: không tràn ngang', ev('()=>document.documentElement.scrollWidth') <= 390)
    ck('Không có lỗi JavaScript', not loi, loi[:3])
    b.close()
print(f'{sum(kq)}/{len(kq)} đạt')
sys.exit(0 if all(kq) else 1)
