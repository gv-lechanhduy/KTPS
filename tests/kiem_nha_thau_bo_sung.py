#!/usr/bin/env python3
# © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Thuế nhà thầu nước ngoài (01/NTNN) và khai bổ sung (01/KHBS): số tính tay, ghi sổ, tờ in, tiền chậm nộp, hoàn tác."""

import os, re, sys
from playwright.sync_api import sync_playwright

F = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'KeToanPS.html')
ok = tong = 0


def ck(t, c, d=None):
    global ok, tong
    tong += 1
    ok += bool(c)
    print(('ĐẠT  ' if c else 'HỎNG ') + t + ('' if c or d is None else '\n        ' + str(d)[:1200]))


MOI = """ds=>{const S=KT.newState();S.accounts=KT.defaultAccounts();S.company.name='CÔNG TY TNHH AN PHÚ';S.company.mst='0312345678';S.company.kyGTGT='thang';
S.partners=[{code:'FB',name:'Meta Platforms Ireland',loai:'ncc'},{code:'TV',name:'ABC Pte Ltd',loai:'ncc'},{code:'KH1',name:'Khách A',loai:'kh'},{code:'N1',name:'Cung cấp B',loai:'ncc'}];
S.journal=ds.map((a,i)=>({id:'a'+i,ct:a[6]||'C'+i,ng:a[0],dg:a[1],no:a[2],co:a[3],st:a[4],dt:a[5]||'',hd:/^133|^3331/.test(a[2]+'|'+a[3])||/^133/.test(a[2])||/^3331/.test(a[3])?'10'+i:'',thue:/^133/.test(a[2])||/^3331/.test(a[3])?'10':''}));
KT.setState(S);KT.touch(true);KT.ui.closeModal()}"""


def main():
    with sync_playwright() as p:
        b = p.chromium.launch(channel='chrome', args=['--no-sandbox'])
        g = b.new_page(viewport={'width': 1366, 'height': 900})
        loi = []
        g.on('pageerror', lambda e: loi.append(str(e)))
        g.goto('file://' + os.path.abspath(F))
        g.wait_for_function('()=>window.KT&&KT.ui&&KT.ui.at')
        ev = g.evaluate

        print('== 1. Công thức thuế nhà thầu')
        T = '(o)=>{const q=KT.nt.tinh(o);return [q.G,q.dt,q.v,q.c,q.mien,q.tra]}'
        # giá chưa gồm thuế 85 triệu, 10% và 5%, trả sau 12/3/2026: 85 ÷ 0,85 = 100
        r = ev(T, {'tien': 85e6, 'rg': 10, 'rt': 5, 'ngay': '2026-08-10'})
        ck('Từ 12/3/2026: hai thuế tính trên cùng một doanh thu', r == [100e6, 100e6, 10e6, 5e6, 0, 85e6], r)
        # trước đó: 85,5 ÷ 0,95 = 90; ÷ 0,9 = 100
        r = ev(T, {'tien': 855e5, 'rg': 10, 'rt': 5, 'ngay': '2026-03-11'})
        ck('Trước 12/3/2026: trừ thuế GTGT rồi mới tính TNDN', r == [100e6, 90e6, 10e6, 45e5, 0, 855e5], r)
        r = ev(T, {'tien': 100e6, 'gia': 'gross', 'rg': 5, 'rt': 5, 'ngay': '2026-08-10'})
        ck('Giá đã gồm thuế 100 triệu, 5% và 5%: nhà thầu nhận 90 triệu', r == [100e6, 100e6, 5e6, 5e6, 0, 90e6], r)
        r = ev(T, {'tien': 90e6, 'rg': 0, 'rt': 10, 'hd': 0, 'ngay': '2026-08-10'})
        ck('Bản quyền được miễn theo hiệp định: không phải nộp, vẫn khai số được miễn', r == [90e6, 90e6, 0, 0, 9e6, 90e6], r)
        r = ev(T, {'tien': 95e6, 'rg': 0, 'rt': 10, 'hd': 5, 'ngay': '2026-08-10'})
        ck('Hiệp định giảm từ 10% còn 5%', r == [100e6, 100e6, 0, 5e6, 5e6, 95e6], r)
        r = ev("()=>[KT.nt.tyLe('so','2025-06-30').rg,KT.nt.tyLe('so','2025-07-01').rg,KT.nt.tyLe('ks').rt]")
        ck('Dịch vụ nền tảng số: GTGT 5% trước 01/7/2025, 10% từ ngày đó', r == [5, 10, 10], r)

        print('== 2. Nhận khoản trả, ghi thuế, tờ khai')
        SO = [
            ['2026-07-05', 'Khách A góp vốn', '1121', '4111', 900e6],
            ['2026-08-10', 'Quảng cáo Facebook tháng 8', '6417', '1121', 85e6, 'FB'],
            ['2026-08-20', 'Google Ads tháng 8', '6417', '1121', 17e6],
            ['2026-08-25', 'Phí tư vấn quản lý ABC', '6427', '1121', 90e6, 'TV'],
            ['2026-09-09', 'Quảng cáo Facebook tháng 9', '6417', '1121', 85e6, 'FB'],
        ]
        ev(MOI, SO)
        K = 'm=>{const k=KT.nt.ky(m);return {tt:k.rows.map(r=>r.tt),v:k.v,c:k.c,sv:k.soV,sc:k.soC,han:k.han,lan:k.lan}}'
        r = ev(K, '2026-08')
        ck(
            'Tự nhận Facebook, Google; tháng trả hai lần thì hạn 21/9 (20/9 là chủ nhật)',
            r == {'tt': ['chua', 'chua'], 'v': 12e6, 'c': 6e6, 'sv': 0, 'sc': 0, 'han': '2026-09-21', 'lan': False},
            r,
        )
        r = ev(K, '2026-09')
        ck('Tháng chỉ trả một lần: hạn 10 ngày kể từ ngày trả', r['lan'] and r['han'] == '2026-09-21', r)
        ev("()=>{KT.ui.per={k:'month',y:2026,m:8,q:3};KT.ui.go('nhathau')}")
        g.click('[data-a=nt99them]')
        g.locator('tr', has_text='Phí tư vấn quản lý ABC').locator('[data-a=nt99chon]').click()
        r = g.inner_text('#nt99kq')
        ck('Chọn khoản tư vấn: mặc định 5% và 5%, 90 ÷ 0,9 = 100 triệu', '100.000.000' in r and r.count('5.000.000') >= 2, r)
        g.fill('[data-nt=soHD]', 'HD-01/ABC')
        g.fill('[data-nt=ngayHD]', '01/08/2026')
        g.click('[data-a=nt99ghi]')
        g.click('[data-a=nt99het]')
        r = ev(K, '2026-08')
        ck(
            'Ghi thuế từng khoản và ghi cả loạt: sổ khớp tờ khai',
            r['tt'] == ['khop'] * 3 and [r['v'], r['c'], r['sv'], r['sc']] == [17e6, 11e6, 17e6, 11e6],
            r,
        )
        r = ev('()=>KT.S.journal.filter(l=>l.n34).map(l=>[l.no,l.co,l.st])')
        ck(
            '  bút toán: TNDN vào chi phí, GTGT vào 1331, Có 3338',
            sorted(r)
            == sorted(
                [
                    ['6417', '3338', 5e6],
                    ['1331', '3338', 10e6],
                    ['6417', '3338', 1e6],
                    ['1331', '3338', 2e6],
                    ['6427', '3338', 5e6],
                    ['1331', '3338', 5e6],
                ]
            ),
            r,
        )
        t = ev("()=>KT.forms2.ntnn('2026-08')")
        ck(
            '  tờ khai: đủ phần I, II, hợp đồng, số tổng',
            all(
                x in t
                for x in (
                    '01/NTNN, NCCNN',
                    'HD-01/ABC',
                    '01/08/2026',
                    'I. Khấu trừ, nộp thay cho nhà thầu',
                    'II. Khấu trừ',
                    '12.000.000',
                    '18.000.000',
                )
            ),
            re.sub('<[^>]+>', ' ', t)[:1500],
        )
        r = ev(
            "()=>{const n=KT.nghiaVu('2026-08').rows.find(x=>x.k==='nt');const i=KT.tax.calendar(2026,2026).find(x=>x.key==='ntnn:2026-08');return [n.tinh,n.so,n.tt,i.amount,i.deadline]}"
        )
        ck('  bảng nghĩa vụ chốt tháng và lịch nộp cùng một số', r == [28e6, 28e6, 'du', 28e6, '2026-09-21'], r)
        r = ev("()=>KT.tax.vat('2026-08').v[25]")
        ck('  chưa có số giấy nộp tiền: chưa khấu trừ GTGT', r == 0, r)
        g.click('[data-a=nt99nop]')
        g.fill('[data-nt=ng]', '18/09/2026')
        g.fill('[data-nt=gnt]', '0099887')
        g.click('[data-a=nt99luunop]')
        r = ev("()=>[KT.tax.vat('2026-08').v[25],KT.compute().bal('3338','2026-09-30')]")
        ck('  nộp xong, có số giấy nộp tiền: được khấu trừ 17 triệu, 3338 hết nợ', r == [17e6, 0], r)
        ev('()=>KT.undo()')
        r = ev("()=>[KT.tax.vat('2026-08').v[25],KT.compute().bal('3338','2026-09-30')]")
        ck('  hoàn tác một lần trả lại đủ', r == [0, -28e6], r)
        g.locator('tr', has_text='Google Ads').locator('[data-a=nt99]').click()
        g.click('[data-a=nt99bo]')
        r = ev("()=>[KT.nt.ky('2026-08').rows.length,KT.nt.ky('2026-08').khong.length,KT.nhaThau34('2026-09-01','2026-09-30').length]")
        ck('Mua qua đại lý trong nước: đánh dấu không phải nộp', r == [2, 1, 1], r)
        r = ev("()=>{KT.S.company.ntCach='tru';KT.touch(true);return KT.nt.ky('2026-08').rows.map(x=>x.tt)}")
        ck('Đổi sang cách tính cũ: báo sổ khác cách tính', 'lech' in r, r)
        ev("()=>{KT.S.company.ntCach='';KT.S.company.ntKy='thang';KT.touch(true)}")
        r = ev(K, '2026-09')
        ck('Chọn khai theo tháng: hạn 20/10', r['han'] == '2026-10-20', r)

        print('== 3. Khai bổ sung')
        SO = [
            ['2026-07-01', 'Góp vốn', '1121', '4111', 900e6],
            ['2026-07-10', 'Bán hàng', '131', '5111', 100e6, 'KH1', 'B1'],
            ['2026-07-10', 'Thuế GTGT', '131', '33311', 10e6, 'KH1', 'B1'],
            ['2026-07-12', 'Mua dịch vụ', '6427', '331', 40e6, 'N1', 'M1'],
            ['2026-07-12', 'Thuế GTGT', '1331', '331', 4e6, 'N1', 'M1'],
            ['2026-08-12', 'Mua dịch vụ', '6427', '331', 200e6, 'N1', 'M2'],
            ['2026-08-12', 'Thuế GTGT', '1331', '331', 20e6, 'N1', 'M2'],
            ['2026-09-12', 'Bán hàng', '131', '5111', 50e6, 'KH1', 'B3'],
            ['2026-09-12', 'Thuế GTGT', '131', '33311', 5e6, 'KH1', 'B3'],
        ]
        ev(MOI, SO)
        ev("()=>{KT.d.today=()=>'2026-10-05'}")

        def nop(k):
            ev("k=>{KT.ui.go('gtgt',{gtgt:k});document.querySelector('[data-c=done]').click()}", k)

        nop('2026-07')
        nop('2026-08')
        r = ev('()=>KT.kb.ds().map(x=>[x.key,x.khop,x.to.nop.map(k=>x.cu[k])[0],x.cu[43]])')
        ck(
            'Đánh dấu đã nộp thì giữ số: tháng 7 nộp 6 triệu, tháng 8 còn khấu trừ 20 triệu',
            r == [['gtgt:2026-08', True, 0, 20e6], ['gtgt:2026-07', True, 6e6, 0]],
            r,
        )
        THEM = "a=>{a.forEach((x,i)=>KT.S.journal.push({id:'z'+x[1]+i,ct:'Z'+x[1],ng:x[0],dg:x[2],no:x[3],co:x[4],st:x[5],hd:'9'+x[1],thue:x[6]||'',dt:'KH1'}));KT.touch(true)}"
        ev(THEM, [['2026-07-20', 1, 'Bán hàng sót', '131', '5111', 30e6], ['2026-07-20', 1, 'Thuế GTGT', '131', '33311', 3e6, '10']])
        r = ev(
            "()=>{const x=KT.kb.so('gtgt:2026-07'),c=KT.kb.cach(x);return [x.dNop,x.dTru,!!c.bs,KT.kb.cham(x,'2026-10-05'),KT.kb.so('gtgt:2026-08').khop]}"
        )
        # hạn 20/8/2026, nộp 05/10: chậm từ 21/8 đến 04/10 là 45 ngày; 3.000.000 × 0,03% × 45 = 40.500
        ck(
            'Sót hóa đơn bán ra tháng 7: nộp thêm 3 triệu, chậm 45 ngày, 40.500; tháng 8 không bị báo oan',
            r == [3e6, 0, True, {'ngay': 45, 'tien': 40500}, True],
            r,
        )
        r = ev(
            "()=>[KT.audit().filter(i=>i.code==='T14').length,(KT.ui.go('gtgt',{gtgt:'2026-07'}),document.querySelector('#page').innerText.includes('đã khác tờ khai lúc nộp'))]"
        )
        ck('  báo ở Kiểm tra dữ liệu và ngay trên tờ khai', r == [1, True], r)
        g.click('[data-a=kb100][data-k="gtgt:2026-07"]')
        g.fill('[data-c=kb100l][data-k=ly]', 'Kê khai sót hóa đơn bán ra số 91')
        g.keyboard.press('Tab')
        t = ev("()=>KT.forms2.khbs(KT.kb.so('gtgt:2026-07'),'2026-10-05','2026-10-05')")
        ck(
            '  01/KHBS và 01-1/KHBS đủ chỉ tiêu',
            all(
                x in t
                for x in ('[10] +3.000.000', '[07] +3.000.000', '+40.500', '45', '01-1/KHBS', '[33]', 'Kê khai sót hóa đơn', '13.000.000')
            ),
            re.sub('<[^>]+>', ' ', t)[:1500],
        )
        t = ev("()=>KT.forms2.toBoSung(KT.kb.so('gtgt:2026-07'))")
        ck('  tờ khai sửa ghi bổ sung lần 1', '[03] Bổ sung lần thứ: [ <b>1</b> ]' in t and '[02] Lần đầu: [X]' not in t)
        g.click('[data-a=kb100xong]')
        r = ev(
            "()=>{const l=KT.S.journal.find(x=>x.co==='3339');return [l&&[l.no,l.st,l.tn,l.ng],KT.kb.so('gtgt:2026-07').khop,KT.S.soql.kb['gtgt:2026-07'].lan.map(n=>[n.lan,n.dNop,n.cham])]}"
        )
        ck(
            '  đánh dấu đã nộp bổ sung: ghi 811 tiền chậm nộp (không được trừ), tờ khai khớp lại, có sổ theo dõi',
            r == [['811', 40500, 'PHAT', '2026-10-05'], True, [[1, 3e6, 40500]]],
            r,
        )
        ev('()=>KT.undo()')
        r = ev("()=>[KT.S.journal.some(x=>x.co==='3339'),KT.kb.so('gtgt:2026-07').khop]")
        ck('  hoàn tác một lần trả lại đủ', r == [False, False], r)
        # sót hóa đơn mua vào tháng 8: chỉ tăng khấu trừ
        ev(THEM, [['2026-08-20', 2, 'Mua sót', '6427', '331', 10e6], ['2026-08-20', 2, 'Thuế GTGT', '1331', '331', 1e6, '10']])
        r = ev("()=>{const x=KT.kb.so('gtgt:2026-08'),c=KT.kb.cach(x);return [!!c.bs,c.dc37]}")
        ck('Sót hóa đơn mua vào: không lập 01/KHBS, đưa vào [38]', r == [False, 1e6], r)
        ev("()=>{KT.ui.sub.khbs={k:'gtgt:2026-08'};KT.ui.go('khbs')}")
        g.fill('[data-c=kb100l][data-k=ly]', 'Sót hóa đơn mua vào')
        g.keyboard.press('Tab')
        truoc = ev("()=>KT.tax.vat('2026-09').v[43]")
        g.click('[data-a=kb100xong]')
        r = ev(
            "()=>{const v=KT.tax.vat('2026-09').v;return [v[22],v[38],v[40],v[43],KT.kb.so('gtgt:2026-08').khop,KT.S.soql.kb['gtgt:2026-08'].lan[0].vao]}"
        )
        ck(
            '  tháng 9: [22] 20 triệu như đã khai, [38] 1 triệu, tổng không đổi',
            r == [20e6, 1e6, 0, truoc, True, '[38] tháng 9/2026'] or r == [20e6, 1e6, 0, truoc, True, '[38] tháng 09/2026'],
            [r, truoc],
        )
        # khai thừa mua vào làm tăng thuế phải nộp thì phải bổ sung kỳ gốc
        r = ev(
            "()=>{const l=KT.S.journal.find(x=>x.ct==='M1'&&x.no==='1331');l.kt='N';KT.touch(true);const x=KT.kb.so('gtgt:2026-07'),c=KT.kb.cach(x);l.kt='';KT.touch(true);return [x.dNop,!!c.bs]}"
        )
        ck('Khấu trừ thừa làm tăng số phải nộp: vẫn phải lập 01/KHBS', r == [7e6, True], r)
        # nộp trong hạn thì chỉ nộp lại
        r = ev(
            "()=>{const h=KT.d.today;KT.d.today=()=>'2026-08-15';const c=KT.kb.cach(KT.kb.so('gtgt:2026-07'));KT.d.today=h;return c.nopLai}"
        )
        ck('Còn trong hạn: nộp lại tờ khai, không cần 01/KHBS', r == 1, r)
        ev("()=>{KT.S.filings['done:tncn:2026-Q3']=1;KT.S.filings['done:tndnqt:2026']=1;KT.touch(true)}")
        ev("()=>{KT.ui.sub.khbs={k:'tndnqt:2026'};KT.ui.go('khbs')}")
        ck('Tờ khai nộp trước khi có tính năng: mời nhập số đã nộp', 'nộp trước khi phần mềm giữ số' in g.inner_text('#page'))
        ev("()=>{const i=document.querySelector('[data-cot=ct][data-k=C12]');i.value='5000000';KT.ui.chg.kb100o(i)}")
        r = ev("()=>{const x=KT.kb.so('tndnqt:2026');return [x.cu.C12,x.cu.A1===x.moi.A1,x.dNop===x.moi.C12-5e6]}")
        ck('  nhập một ô, ô khác lấy theo sổ', r == [5e6, True, True], r)
        ck(
            'Mọi tờ khai 05/KK, 03/TNDN, 05/QTT đều đọc được chỉ tiêu',
            ev(
                "()=>['tncn:2026-Q3','tndnqt:2026','qttncn:2026','ntnn:2026-08','gtgt:2026-07'].every(k=>{const t=KT.kb.to(k);return t&&t.ct.length&&t.nop.every(n=>t.ct.some(c=>c[0]===n))&&t.in().includes('Bổ sung lần thứ')})"
            ),
        )
        ck('Không có lỗi JavaScript', not loi, loi[:3])
        b.close()
    print(f'{ok}/{tong} đạt')
    sys.exit(ok != tong)


if __name__ == '__main__':
    main()
