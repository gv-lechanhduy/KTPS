"""Đối chiếu lương với thang lương, chấm công, C12 và tiền đã trả. Bảng mẫu của công ty nhỏ, số so sánh tính tay.
Nộp bảo hiểm tháng 1 đến 7: (10.760.232 − 165.032) ÷ 7 ÷ 32% = 4.730.000; tháng 8, 9: (3.439.937 − 67.137) ÷ 2 ÷ 32% = 5.270.000.
Thực lĩnh đúng: 4.730.000 × 89,5% = 4.233.350; 5.270.000 × 89,5% = 4.716.650. Chạy: python3 kiem_doi_chieu_luong.py"""

import os
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mau_cong_ty_nho as C

F = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'KeToanPS.html')
TEN = 'Lê Văn Cường'
kq = []


def ck(t, ok, ct=''):
    kq.append(bool(ok))
    print(('ĐẠT  ' if ok else 'HỎNG ') + t)
    if not ok:
        print('     phần mềm:', ct)


# [thực lĩnh đúng, đã trả, chênh]
DUNG = (
    [[4233350, 4730000, 496650]] * 5
    + [[4233350, 4425000, 191650]] * 2
    + [[4716650, 4425000, -291650], [4716650, 5722500, 1005850], [4716650, 0, 0]]
)
BANG = "()=>KT.dl.bang('Lê Văn Cường',2026).map(q=>[q.dung.nhan,q.tra,q.chenh])"
SO = '()=>JSON.stringify(KT.S.journal.map(l=>[l.ng,l.ct,l.no,l.co,l.st]))'
TIEN = '()=>KT.S.journal.filter(l=>/^112/.test(l.co)).reduce((s,l)=>s+l.st,0)'
CON = "()=>-['3383','3384','3386'].reduce((s,k)=>s+KT.compute().bal(k,'2026-12-31'),0)"
AP = "()=>{KT.motBuoc(()=>{KT.dl.lap('','',()=>KT.touch(true));KT.touch(true)},true)}"

with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    g = b.new_page()
    loi = []
    g.on('pageerror', lambda e: loi.append(str(e)))
    ev = g.evaluate

    def moi():
        g.goto('file://' + os.path.abspath(F))
        g.wait_for_function('()=>window.KT&&KT.ui&&KT.dl&&KT.S')
        ev(
            "()=>{KT.setState(KT.emptyState?KT.emptyState():KT.S);KT.S.journal=[];KT.S.employees=[];KT.S.payroll={};KT.S.payScale=[];KT.S.soql={};KT.S.company.name='CTY AN PHU';KT.S.company.cachLuong=''}"
        )
        ev(
            """R=>{KT.S.journal=R.filter(r=>r[0]).map((r,i)=>({id:'m'+i,ng:'20'+r[0].slice(6)+'-'+r[0].slice(3,5)+'-'+r[0].slice(0,2),ct:r[1],dg:r[2],no:r[3],co:r[4],st:r[5]}));KT.touch(true)}""",
            C.D,
        )

    moi()
    r = ev('()=>[...KT.dl.suy()].map(q=>q[1].quy)')
    ck('Suy mức đóng thật từ tiền đã nộp bảo hiểm', r == [4730000] * 7 + [5270000] * 2, r)
    r = ev(
        "()=>['Nộp BHXH T8+T9/2026','Nop BHXH thang 01-03/2026','Nộp BHXH tháng 9/2026','Nộp BHXH tháng 11, 12/2025','Nộp BHXH'].map(t=>KT.dl.thangNop(t).join())"
    )
    ck('Đọc tháng nộp ghi nhiều kiểu', r == ['2026-08,2026-09', '2026-01,2026-02,2026-03', '2026-09', '2025-11,2025-12', ''], r)
    goc, tien = ev(SO), ev(TIEN)
    r = ev(BANG)
    ck('Thực lĩnh đúng, đã trả, chênh từng tháng', r == DUNG, r)
    r = ev("()=>KT.lg.bang('2026-09').rows.map(x=>KT.lg.phieuDu(x,'2026-09')).join('')")
    ck(
        'Phiếu lương theo thang lương và C12, có phần thanh toán, căn cứ, lịch chấm công',
        all(
            x in r
            for x in (
                'THỰC LĨNH: 4.716.650',
                '3. Thanh toán',
                'NHẬN DƯ, CHUYỂN SANG KỲ SAU',
                '3.580.750',
                'Một ngày công: 202.692',
                'BN26-0018',
                'Bản đề xuất',
            )
        ),
        r[-2500:],
    )
    ck('Xem phiếu, xem đối chiếu không đổi sổ', ev(SO) == goc and ev('()=>KT.S.employees.length') == 0)
    ck('Soát lỗi báo mức đóng sai', ev("()=>KT.audit().filter(i=>i.code==='L04').length") == 1)
    ev(AP)
    r = ev(BANG)
    ck('Áp dụng: lương đúng và tiền đã trả giữ nguyên', r == DUNG and ev(TIEN) == tien, r)
    ck('Bảo hiểm còn nợ đúng một tháng 10: 5.270.000 × 32%', ev(CON) == 1686400, ev(CON))
    r = ev(
        "()=>[KT.lg.khop(2026).every(q=>q.tt==='khop'),KT.audit().filter(i=>i.code==='L04').length,KT.lg.bang('2026-03').rows.some(x=>KT.lg.chuaRo(x,'2026-03'))]"
    )
    ck('Bảng lương khớp sổ, hết cảnh báo, hết đề xuất', r == [True, 0, False], r)
    sau = ev(SO)
    ev(AP)
    ck('Áp dụng lần hai không đổi gì', ev(SO) == sau)
    ev('()=>{KT.undo();KT.undo()}')
    ck('Hoàn tác về như cũ', ev(SO) == goc and ev('()=>KT.S.employees.length') == 0)

    # một tháng thu lại, một tháng là thu nhập thật
    ev("()=>{KT.dl.datCach('Lê Văn Cường','2026-01','khac');KT.dl.datCach('Lê Văn Cường','2026-09','tn');KT.touch(true)}")
    ev(AP)
    r = ev("()=>KT.S.journal.filter(l=>l.ct==='BN26-0002').map(l=>[l.no,l.st])")
    ck('Thu lại: tách 1388 trên đúng chứng từ chi', r == [['3341', 4233350], ['1388', 496650]] and ev(TIEN) == tien, r)
    r = ev("()=>{const x=KT.lg.bang('2026-09').rows[0].c;return [x.thucLinh,x.tong,x.bhNLD]}")
    ck('Là thu nhập thật: giữ thực lĩnh 5.722.500, bảo hiểm 553.350', r == [5722500, 6275850, 553350], r)

    # người dùng tự khai lương thì giữ, chỉ đặt mức đóng
    moi()
    ev("()=>{KT.S.employees=[{code:'A1',name:'Lê Văn Cường',vao:'2026-01-01',luongCB:9e6,npt:[],khoan:[]}];KT.touch(true)}")
    ev(AP)
    r = ev("()=>['2026-02','2026-09'].map(m=>{const x=KT.lg.bang(m).rows[0];return [x.e.luongCB,x.c.baseBH]})")
    ck('Lương người dùng tự khai giữ nguyên, mức đóng theo C12', r == [[9000000, 4730000], [9000000, 5270000]], r)

    # nhập C12, thang lương, chấm công
    moi()
    ev("()=>{KT.dl.ghiC12('2026-10',{so:'12/TB',quy:5310000});KT.touch(true)}")
    r = ev("()=>[KT.dl.muc('Lê Văn Cường','2026-10').muc,KT.dl.bang('Lê Văn Cường',2026)[9].dung.nhan]")
    ck('Nhập C12 tháng 10: 5.310.000 × 89,5% = 4.752.450', r == [5310000, 4752450], r)
    ev("()=>{KT.ui.per={k:'month',y:2026,m:9,q:3};KT.ui.sub.l28={tab:'nguon'};KT.ui.go('luong28')}")
    g.click('[data-a=dlbac]')
    g.click('[data-a=dlcham]')
    r = ev("()=>KT.dl.bang('Lê Văn Cường',2026).map(q=>[q.bac&&q.bac.bac,q.cham])")
    ck('Xếp bậc và chấm công đủ mọi tháng, chưa sửa Sổ PS', r == [[1, True]] * 7 + [[2, True]] * 2 + [[3, True]] and ev(SO) == goc, r)
    ev("()=>{KT.cc.dat(KT.S.employees[0].code,'2026-09-07','K');KT.touch(true)}")
    r = ev("()=>KT.dl.bang('Lê Văn Cường',2026)[8].dung.tong")
    ck('Nghỉ không lương một ngày: 5.270.000 ÷ 26 × 25', r == round(5270000 / 26 * 25), r)

    # nhiều người mà chỉ có tổng tiền nộp: không đoán cho từng người
    moi()
    ev(
        "()=>{KT.S.journal.push(...KT.S.journal.filter(l=>l.ct==='BL26-02').map(l=>Object.assign({},l,{id:l.id+'b',ct:'BL26-02B',dg:l.dg.replace('Lê Văn Cường','Trần Thị Én')})));KT.touch(true)}"
    )
    ck('Hai người cùng đóng, C12 chỉ có tổng: không tự gán', ev("()=>KT.dl.muc('Lê Văn Cường','2026-02')") is None)
    ev("()=>{KT.S.lockedUntil='2026-06-30';KT.touch(true)}")
    khoa = ev("()=>JSON.stringify(KT.S.journal.filter(l=>l.ng<='2026-06-30').map(l=>[l.no,l.co,l.st]))")
    ev(AP)
    ck(
        'Kỳ đã khóa sổ: không sửa dòng nào',
        ev("()=>JSON.stringify(KT.S.journal.filter(l=>l.ng<='2026-06-30').map(l=>[l.no,l.co,l.st]))") == khoa,
    )
    ck('Không có lỗi JavaScript', not loi, loi[:3])
    b.close()
print(f'{sum(kq)}/{len(kq)} đạt')
sys.exit(0 if all(kq) else 1)
