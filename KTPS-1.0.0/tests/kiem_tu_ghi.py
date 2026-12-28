"""Bút toán phần mềm tự ghi: nhận đúng việc, đúng giấy tờ, không ghi trùng khi hóa đơn về trễ, tiền ứng trước; phiếu lương từ bảng lương và từ sổ.
Số kỳ vọng tính tay. Chạy: python3 kiem_tu_ghi.py"""

import os
import sys

from playwright.sync_api import sync_playwright

F = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'KeToanPS.html')
kq = []


def ck(t, ok, ct=''):
    kq.append(bool(ok))
    print(('ĐẠT  ' if ok else 'HỎNG ') + t + ('' if ok else f'\n     phần mềm: {str(ct)[:1500]}'))


MOI = """([J,c])=>{const S=KT.newState();S.accounts=KT.defaultAccounts();Object.assign(S.company,{name:'CÔNG TY A',mst:'0312345678',giamDoc:'Trần An',fyStart:'2026-01-01',vonDieuLe:1e8,loaiHinh:'TH'},c||{});
S.partners=[{code:'ABC',name:'ABC chuyển dịch vụ đăng bài',type:'KH'},{code:'VT',name:'Viễn thông A',type:'NCC'},{code:'K2',name:'Khách hai',type:'KH'}];S.opening=[{tk:'112',no:5e7,co:0},{tk:'4111',no:0,co:5e7}];
S.journal=J.map((r,i)=>({id:'j'+i,ct:r[0],ng:r[1],dg:r[2],no:r[3],co:r[4],st:r[5],dt:r[6]||''}));KT.setState(S);KT.ui.sub={};KT.autoRunAll();return 1}"""
THU = ['BC26-0001', '2026-02-10', 'ABC chuyển tiền dịch vụ đăng bài', '112', '131', 600000, 'ABC']
CHI = ['BN26-0002', '2026-04-02', 'CK tien tu van', '331', '112', 3000000, 'VT']
CUOI = ['PK26-0009', '2026-11-22', 'Phí ngân hàng', '6428', '112', 11000, '']
LUONG = [
    ['PK26-0001', '2026-02-28', 'Lương tháng 2/2026 phải trả nhân viên Nguyễn Văn Bình', '6421', '334', 8000000, ''],
    ['BN26-0001', '2026-03-05', 'Trả lương tháng 2 Nguyễn Văn Bình', '334', '112', 8000000, ''],
]
DT = '()=>KT.S.journal.filter(l=>/^(511|33311)/.test(l.co)).map(l=>[l.ct,KT.d.parse(l.ng).slice(0,7),l.co,l.st,l.tag?1:0])'
HD = """([m,d])=>{KT.S.journal.push({id:'h1',ct:'HD26-1',ng:d,dg:'Dịch vụ đăng bài, hóa đơn 5',no:'131',co:'5113',st:555556,dt:'ABC',hd:'5'},{id:'h2',ct:'HD26-1',ng:d,dg:'Thuế GTGT',no:'131',co:'33311',st:44444,dt:'ABC',hd:'5'});KT.touch(true);KT.autoResync();KT.autoRunAll();return 1}"""

with sync_playwright() as pw:
    b = pw.chromium.launch(channel='chrome', args=['--no-sandbox'])
    g = b.new_page(viewport={'width': 1366, 'height': 850})
    g.set_default_timeout(20000)
    loi = []
    g.on('pageerror', lambda e: loi.append(str(e)))
    g.on('console', lambda m: loi.append(m.text) if m.type == 'error' and 'ERR_' not in m.text else None)
    g.goto(f'file://{F}')
    g.wait_for_timeout(700)
    ev = g.evaluate
    cho = lambda n=250: g.wait_for_timeout(n)

    # 1. hỏi từng khoản, ghi đúng chỗ
    ev(MOI, [[THU, CHI, CUOI], {}])
    ck('Chưa đồng ý thì chưa ghi doanh thu', ev(DT) == [], ev(DT))
    ev('()=>KT.ui.uocAsk()')
    ck('Hỏi riêng từng khoản: khách đã trả, nhà cung cấp đã được trả', g.locator('[data-uoc]').count() == 2)
    g.select_option('[data-uoc="1"]', 'sau')
    g.click('[data-a=uocok]')
    cho()
    r = ev(DT)
    ck(
        'Ghi khoản đã chọn: 600.000 gồm thuế 8% thành 555.556 và 44.444, là doanh thu dịch vụ',
        r == [['DC26-02-ABC', '2026-02', '5113', 555556, 1], ['DC26-02-ABC', '2026-02', '33311', 44444, 1]],
        r,
    )
    ck(
        'Khoản để sau: không ghi, vẫn còn hỏi',
        [ev('()=>KT.S.journal.some(l=>/^331/.test(l.co))'), ev('()=>KT.uocList().map(x=>[x.m,x.a.length])')] == [False, [['2026-04', 1]]],
    )
    r = ev('()=>KT.S.journal.map(l=>KT.d.parse(l.ng))')
    ck('Dòng tự ghi đứng đúng theo ngày, không nằm lạc cuối bảng', r == sorted(r), r)

    # 2. nhận ra việc, đòi đúng giấy
    ev("()=>{KT.ui.per={k:'year',y:2026,m:12,q:4};KT.ui.go('ps')}")
    cho()
    i = ev('()=>KT.S.journal.findIndex(l=>/^5113/.test(l.co))')
    ck(
        'Cột Chứng từ của dòng 131/511: hóa đơn, hợp đồng, nghiệm thu; không phải bảng tính',
        ev('i=>KT.giay35(KT.S.journal[i]).chinh.map(x=>x.t)', i)
        == ['Hóa đơn bán ra đã phát hành', 'Hợp đồng, đơn đặt dịch vụ', 'Biên bản nghiệm thu, bàn giao kết quả'],
    )
    g.click(f'[data-a=ps35mo][data-i="{i}"]')
    cho()
    r = g.inner_text('#psnv')
    ck(
        'Ngăn bên phải nói rõ việc gì, vì sao phần mềm ghi',
        all(
            x in r
            for x in (
                'Đã thu tiền, chưa xuất hóa đơn',
                'Phần mềm tự ghi vì',
                'BC26-0001 ngày 10/02/2026',
                'Đã xuất hóa đơn: nhập số',
                'còn thiếu 3',
            )
        )
        and 'Chưa nhận ra' not in r,
        r[:600],
    )
    g.locator('#psnv [data-i=psnvk]').first.check()
    cho()
    ck(
        'Đánh dấu đã có giấy ngay trên dòng tự ghi',
        'còn thiếu 2' in g.inner_text('#psnv') and ev('i=>KT.giay35(KT.S.journal[i]).chinh[0].ok', i),
    )
    r = ev("()=>[...new Set(KT.S.journal.filter(l=>l.tag).map(l=>{const v=KT.viecTuDong(l);return v&&v.ten&&v.giay.length?'':l.tag}))]")
    ck('Mọi dòng tự ghi khác đều có tên việc và giấy tờ', r == [''], r)

    # 3. nhập hóa đơn từ dòng tự ghi
    g.click('[data-a=tdhd]')
    cho(400)
    r = [
        g.input_value('#wz_dt'),
        g.input_value('#wz_dtk'),
        g.input_value('#wz_tien').replace('.', ''),
        g.input_value('#wz_thue'),
        g.input_value('#wz_tt'),
    ]
    ck('Bấm “Đã xuất hóa đơn”: mở mẫu điền sẵn khách, tài khoản, số tiền, thuế suất', r == ['ABC', '5113', '555556', '8', '131'], r)
    g.fill('#wz_hd', '5')
    g.fill('#wz_kh', '1C26TAA')
    ev('()=>KT.ui.act.wzsave({dataset:{}})')
    cho(1200)
    r = ev(DT)
    ck(
        'Ghi hóa đơn xong: dòng tự ghi mất, doanh thu chỉ có một lần',
        len(r) == 2 and all(x[4] == 0 for x in r) and [x[3] for x in r] == [555556, 44444],
        r,
    )

    # 4. hóa đơn về trễ tháng sau
    ev(MOI, [[THU, CUOI], {}])
    ev('()=>KT.ui.act.uocok()')
    ev(HD, ['', '2026-03-10'])
    r = [ev(DT), ev("()=>KT.compute().bal('131','2026-12-31')")]
    ck(
        'Hóa đơn xuất tháng sau: không ghi doanh thu hai lần, công nợ về 0',
        r == [[['HD26-1', '2026-03', '5113', 555556, 0], ['HD26-1', '2026-03', '33311', 44444, 0]], 0],
        r,
    )
    ev(MOI, [[THU, CUOI], {}])
    ev('()=>KT.ui.act.uocok()')
    ev("()=>{KT.S.lockedUntil='2026-02-28';KT.touch(true)}")
    ev(HD, ['', '2026-03-10'])
    r = ev(
        "()=>[KT.S.journal.filter(l=>/^511/.test(l.co)).reduce((s,l)=>s+l.st,0)-KT.S.journal.filter(l=>/^511/.test(l.no)&&!/^911/.test(l.co)).reduce((s,l)=>s+l.st,0),KT.compute().bal('131','2026-12-31'),KT.compute().bal('33311','2026-12-31'),KT.S.journal.filter(l=>/^Hoàn nhập/.test(l.dg)).map(l=>[KT.d.parse(l.ng),l.no,l.co,l.st])]"
    )
    ck(
        'Tháng cũ đã khóa: hoàn nhập ở tháng có hóa đơn, tổng doanh thu vẫn một lần',
        r == [555556, 0, -44444, [['2026-03-31', '5113', '131', 555556], ['2026-03-31', '33311', '131', 44444]]],
        r,
    )
    # hóa đơn một phần, khách khác không bị ảnh hưởng
    ev(
        MOI,
        [
            [
                THU,
                ['BC26-0002', '2026-02-12', 'Khách hai chuyen tien mua hang', '112', '131', 1080000, 'K2'],
                ['HD26-9', '2026-03-05', 'Bán hàng hóa đơn 9', '131', '5111', 500000, 'K2'],
                ['HD26-9', '2026-03-05', 'Thuế GTGT', '131', '33311', 40000, 'K2'],
                CUOI,
            ],
            {},
        ],
    )
    ev('()=>KT.ui.act.uocok()')
    r = ev('()=>KT.S.journal.filter(l=>/^131/.test(l.no)&&l.tag).map(l=>[l.dt,l.st])')
    ck(
        'Hóa đơn về một nửa: chỉ ghi phần còn treo của đúng khách đó',
        sorted(r) == [['ABC', 44444], ['ABC', 555556], ['K2', 40000], ['K2', 500000]],
        r,
    )

    # 5. tiền ứng trước
    ev(MOI, [[THU, CUOI], {}])
    ev('()=>KT.ui.act.uocok()')
    ev("()=>{KT.ui.go('ps')}")
    cho()
    i = ev('()=>KT.S.journal.findIndex(l=>/^5113/.test(l.co))')
    g.click(f'[data-a=ps35mo][data-i="{i}"]')
    g.click('[data-a=tdung]')
    cho()
    r = [ev(DT), ev('()=>KT.uocList().length'), ev("()=>KT.compute().bal('131','2026-12-31')")]
    ck('Bấm “Là tiền khách đặt trước”: bỏ doanh thu, 131 dư Có 600.000, không hỏi lại', r == [[], 0, -600000], r)
    ev(
        "()=>{KT.S.journal.push({id:'t2',ct:'BC26-0003',ng:'2026-05-10',dg:'ABC chuyen tien',no:'112',co:'131',st:1080000,dt:'ABC'});KT.touch(true)}"
    )
    r = ev('()=>KT.uocList().map(x=>[x.m,x.a.map(l=>l.st)])')
    ck('Khách trả thêm: chỉ hỏi phần mới 1.080.000', r == [['2026-05', [1000000, 80000]]], r)
    ev("()=>{KT.ui.go('tudong')}")
    cho()
    ck('Xem lại và bỏ dấu được ở Bút toán tự động', g.locator('[data-a=boung]').count() == 1)
    ev("()=>KT.ui.act.boung({dataset:{k:'131|ABC'}})")
    ck('Bỏ dấu: hỏi lại từ đầu', ev('()=>KT.uocList().map(x=>x.m)') == ['2026-02', '2026-05'])
    ev('()=>KT.ui.closeModal()')

    # 6. phiếu lương
    ev(MOI, [LUONG + [CUOI], {}])
    ev("()=>{KT.ui.per={k:'month',y:2026,m:2,q:1};KT.ui.go('luong28')}")
    g.click('[data-a=l28tab][data-k=phieu]')
    cho()
    r = g.inner_text('#page')
    ck(
        'Lương chỉ ghi ở Sổ PS, chưa khai nhân viên: vẫn có phiếu lương',
        all(x in r for x in ('PHIẾU LƯƠNG', 'Nguyễn Văn Bình', 'THỰC LĨNH: 8.000.000', 'chưa có trong Danh mục nhân viên')),
        r[:700],
    )
    ev("()=>{KT.ui.per={k:'month',y:2026,m:6,q:2};KT.ui.render()}")
    cho()
    g.click('[data-a=l28thang]')
    cho()
    ck('Tháng chưa có lương: chỉ ra tháng có, bấm là sang', 'THỰC LĨNH: 8.000.000' in g.inner_text('#page'))
    ev("()=>{KT.ui.per={k:'year',y:2026,m:12,q:4};KT.ui.go('ps')}")
    cho()
    for t, dk in (('tính lương', '^334/.test(l.co)'), ('trả lương', '^334/.test(l.no)')):
        i = ev(f'()=>KT.S.journal.findIndex(l=>/{dk})')
        g.click(f'[data-a=ps35mo][data-i="{i}"]')
        cho()
        r = g.inner_text('#psnv')
        ck(
            f'Dòng {t} ở Sổ PS có nút phiếu lương đúng tháng, đúng người',
            'Phiếu lương chi tiết tháng 02/2026' in r and 'Nguyễn Văn Bình, thực lĩnh 8.000.000' in r,
            r[:400],
        )
    ck(
        'Trả lương phải có phiếu lương từng người',
        any('Phiếu lương' in x for x in ev('i=>KT.giay35(KT.S.journal[i]).chinh.map(x=>x.t)', i)),
    )
    g.click('#psnv [data-a=phieuluong]')
    cho(400)
    ck(
        'Bấm là mở phiếu để in',
        'PHIẾU LƯƠNG'
        in ev(
            "()=>document.body.innerText+[...document.querySelectorAll('iframe')].map(f=>{try{return f.contentDocument.body.innerText}catch(e){return ''}}).join()"
        ),
    )
    ev('()=>KT.ui.closeModal()')

    # 7. tên khách lẫn nội dung chuyển tiền
    ev(MOI, [[THU, CUOI], {}])
    r = ev("()=>KT.audit().filter(i=>i.code==='H16').map(i=>[i.pt,i.ten])")
    ck('Tên “ABC chuyển dịch vụ đăng bài”: đề xuất sửa thành ABC', r == [['ABC', 'ABC']], r)
    TEN = {
        'LOTUS chuyển dịch vụ đăng bài': 'LOTUS',
        'LOTUS CHUYEN DICH VU DANG BAI': 'LOTUS',
        'CTY TNHH AN PHU chuyen khoan tien hang': 'CTY TNHH AN PHU',
        'PHI CHUYEN TIEN': None,
        'TT TIEN HANG CTY CP THEP A HOA DON 1201': 'CTY CP THEP A',
    }
    r = ev('L=>L.map(t=>(KT.ten35(t)||{ten:null}).ten)', list(TEN))
    ck('Đọc tên khách từ nội dung chuyển khoản, có dấu hay không dấu', r == list(TEN.values()), r)
    ck('Không có lỗi JavaScript', not loi, loi[:3])
    b.close()
print(f'{sum(kq)}/{len(kq)} đạt')
sys.exit(0 if all(kq) else 1)
