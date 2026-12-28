"""Mỗi lỗi ở Kiểm tra dữ liệu, Đối chiếu số liệu, Chốt tháng, Đối chiếu bảng kê phải hiện đúng dòng bút toán của nó, sửa được tại chỗ, mở đúng dòng ở Sổ PS.
Chạy: python3 kiem_dong_loi.py"""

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


MOI = """([J,O,x])=>{const S=KT.newState();S.accounts=KT.defaultAccounts();Object.assign(S.company,{name:'CTY AN PHU',mst:'0100109106',fyStart:'2026-01-01',loaiHinh:'TM'},x||{});
S.journal=J.map((r,i)=>({id:'d'+i,ct:r[0],ng:r[1],dg:r[2],no:r[3],co:r[4],st:r[5],...(r[6]||{})}));S.opening=(O||[]).map(r=>({tk:r[0],dt:r[3]||'',vt:'',sl:'',no:r[1],co:r[2]}));
KT.setState(S);KT.ui.sub={};KT.ui.per={k:'year',y:2026,m:12,q:4};KT.ui.closeModal();KT.ui.go('chk')}"""
VET = """ma=>{const i=KT.compute().issues.concat(KT.audit()).find(x=>x.code===ma);if(!i)return null;const r=KT.vet(i);
return {chinh:r.chinh.map(l=>l.ct+' '+l.ng).sort(),kem:r.kem.length,sai:r.sai,dk:r.dk.length,ho:r.ho.map(h=>h.x.code),du:r.so?r.ds.map(l=>r.du.get(l)):null}}"""
KHONG = """()=>{const o={};KT.compute().issues.concat(KT.audit()).forEach(i=>{const r=KT.vet(i);if(!r.ds.length&&!r.dk.length&&!r.ho.length)(o[i.code]=o[i.code]||i.msg.slice(0,90))});return o}"""

with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    g = b.new_page(viewport={'width': 1366, 'height': 850})
    loi = []
    g.on('pageerror', lambda e: loi.append(str(e)))
    g.on('console', lambda m: loi.append(m.text) if m.type == 'error' and 'vet' in m.text else None)
    ev = g.evaluate
    g.goto('file://' + os.path.abspath(F))
    g.wait_for_function('()=>window.KT&&KT.ui&&KT.S&&KT.vet')

    # ---------- 1. quỹ âm: số dư sau từng dòng
    ev(MOI, [[['PT1', '2026-01-05', 'Thu tiền bán hàng', '1111', '131', 3000000], ['PC1', '2026-01-10', 'Mua văn phòng phẩm', '6422', '1111', 5000000],
              ['PT2', '2026-01-20', 'Thu tiền bán hàng', '1111', '131', 4000000]], [], None])  # fmt: skip
    r = ev(VET, 'E06')
    ck(
        'Quỹ âm: chỉ đúng phiếu chi gây âm, cột số dư 3 triệu, âm 2 triệu, 2 triệu',
        r and r['chinh'] == ['PC1 2026-01-10'] and r['du'] == [3000000, -2000000, 2000000],
        r,
    )
    ck('  hiện ngay dòng đó dưới lỗi, chưa cần bấm', 'PC1' in ev("()=>document.querySelector('.sev .vet102').innerText"))

    # ---------- 2. lỗi của một dòng: tô đúng ô, sửa tại chỗ thì hết lỗi
    ev(MOI, [[['HD1', '2026-02-01', 'Bán hàng cho Minh Anh', '131', '5111', 10000000], ['HD1', '2026-02-01', 'Thuế GTGT', '131', '33311', 1000000, {'hd': '15', 'kh': '1C26TAA', 'nhd': '2026-02-01'}],
              ['HD9', '2026-02-02', 'Bán hàng', '1111', '51119', 500000]], [], None])  # fmt: skip
    ev("()=>{KT.S.partners.push({code:'KH001',name:'Công ty Minh Anh',type:'KH',mst:'0301234567'});KT.touch(true)}")
    r = ev(VET, 'W09')
    ck(
        'Thiếu đối tượng: đúng dòng, tô ô đối tượng, kèm dòng thuế cùng chứng từ',
        r and r['chinh'] == ['HD1 2026-02-01'] and r['sai'] == ['dt'] and r['kem'] == 1,
        r,
    )
    r = ev(VET, 'E01')
    ck('Tài khoản không có: tô đúng ô TK Có', r and r['chinh'] == ['HD9 2026-02-02'] and r['sai'] == ['co'], r)
    ev("()=>KT.ui.go('chk')")
    n0 = ev("()=>KT.compute().issues.filter(i=>i.code==='E01').length")
    k = ev("()=>KT.ui.rvKey(KT.compute().issues.find(i=>i.code==='E01'))")
    g.locator(f'[data-a=vet102mo][data-k="{k}"]').first.click()
    g.wait_for_timeout(150)
    o = g.locator('.vet102.mo td.sai input[data-k=co]').first
    ck('  bấm mở thì ô sai là ô nhập, viền đỏ', o.input_value() == '51119')
    o.fill('5111')
    g.keyboard.press('Tab')
    g.wait_for_timeout(350)
    r = ev(
        "()=>[KT.compute().issues.filter(i=>i.code==='E01').length,KT.S.journal.find(l=>l.ct==='HD9').co,(document.querySelector('.toast')||{}).innerText||'']"
    )
    ck('  sửa ngay tại đó: hết lỗi, sổ đổi theo, có lời báo', n0 == 1 and r[0] == 0 and r[1] == '5111' and 'Đã hết' in r[2], r)
    ck('  hoàn tác được', ev("()=>{KT.undo();return KT.S.journal.find(l=>l.ct==='HD9').co}") == '51119')

    # ---------- 3. lỗi không thuộc riêng dòng nào
    ev(
        MOI,
        [
            [
                ['PC7', '2026-03-01', 'Chi tiền điện', '6427', '1111', 100000],
                ['PC7', '2026-03-09', 'Chi tiền nước', '6427', '1111', 200000],
            ],
            [['1111', 9000000, 0], ['4111', 0, 9000000]],
            None,
        ],
    )
    r = ev(VET, 'W15')
    ck('Trùng số chứng từ khác ngày: hiện cả hai dòng', r and r['chinh'] == ['PC7 2026-03-01', 'PC7 2026-03-09'] and r['sai'] == ['ct'], r)
    ev('()=>{KT.S.opening[0].no=11000000;KT.touch(true)}')
    r = ev("()=>{const c=KT.recon().checks.find(x=>x.code==='R01'),v=KT.vetDC(c);return [v.dk.length,v.dkSai]}")
    ck('Đầu kỳ lệch 2 triệu: hiện hai dòng số dư đầu kỳ', r == [2, []], r)
    ev(
        "()=>{KT.S.opening.push({tk:'331',dt:'',vt:'',sl:'',no:1000000,co:0});KT.S.opening[0].no=9000000;KT.S.opening[1].co=9000000-1000000;KT.touch(true)}"
    )
    r = ev("()=>{const c=KT.recon().checks.find(x=>x.code==='R01'),v=KT.vetDC(c);return [Math.abs(c.diff),v.dkSai]}")
    ck('  lệch 2 triệu, có dòng 331 ghi Nợ 1 triệu bằng một nửa: tô dòng đó (nhầm bên)', r == [2000000, [2]], r)
    ev("()=>KT.ui.go('doichieu')")
    g.wait_for_timeout(150)
    g.locator('.vet102 [data-a=vet102mo]').first.click()
    g.wait_for_timeout(150)
    d = g.locator('.vet102.mo tr.chinh [data-c=vet102dk][data-k=no]').first
    d.fill('0')
    g.keyboard.press('Tab')
    g.wait_for_timeout(200)
    d = g.locator('.vet102.mo [data-c=vet102dk][data-n="2"][data-k=co]').first
    d.fill('1.000.000')
    g.keyboard.press('Tab')
    g.wait_for_timeout(300)
    r = ev("()=>[KT.recon().checks.find(x=>x.code==='R01').ok,KT.S.opening[2].no,KT.S.opening[2].co]")
    ck('  sửa số dư ngay ở màn Đối chiếu thì khớp', r == [True, 0, 1000000], r)

    # ---------- 4. mở đúng dòng ở Sổ PS, kể cả sổ nhiều trang
    J = [
        [
            f'PC{i:03d}',
            f'2026-0{1 + i // 60}-{1 + i % 28:02d}',
            'Chi mua hàng' if i != 150 else 'Chi lỗi',
            '1561' if i != 150 else '15619',
            '1111',
            100000,
        ]
        for i in range(300)
    ]
    ev(MOI, [J, [['1111', 90000000, 0], ['4111', 0, 90000000]], None])
    ev(
        "()=>{const i=KT.compute().issues.find(x=>x.code==='E01');KT.S.journal.forEach(l=>{l.ct='PC1'});KT.touch(true);KT.ui.act.chkgo({dataset:{id:i.id,ct:'PC1'}})}"
    )
    g.wait_for_timeout(250)
    r = ev(
        "()=>{const t=document.querySelector('#psb tr.danh102');if(!t)return null;const a=t.getBoundingClientRect(),b=document.querySelector('.cao35').getBoundingClientRect();return [KT.ui.at,KT.ui.ps.page,t.querySelector('[data-k=no]').value,a.top>=b.top&&a.bottom<=b.bottom]}"
    )
    ck('Bấm mở dòng: sang đúng trang 2, cuộn tới dòng lỗi và đánh dấu', r == ['ps', 1, '15619', True], r)
    ev(
        MOI,
        [
            [
                ['PC7', '2026-03-01', 'Chi tiền điện', '6427', '1111', 100000],
                ['PC7', '2026-03-09', 'Chi tiền nước', '6427', '1111', 200000],
                ['PC8', '2026-03-09', 'Chi khác', '6428', '1111', 200000],
            ],
            [['1111', 9000000, 0], ['4111', 0, 9000000]],
            None,
        ],
    )
    ev("()=>{const i=KT.compute().issues.find(x=>x.code==='W15');KT.ui.sub.vet102={[KT.ui.rvKey(i)]:1};KT.ui.go('chk')}")
    g.wait_for_timeout(150)
    g.locator('[data-a=vet102ps]').first.click()
    g.wait_for_timeout(250)
    r = ev(
        "()=>[KT.ui.at,document.querySelectorAll('#psb tr[data-id]').length,document.querySelector('.dang39').innerText.includes('2 dòng')]"
    )
    ck('Mở cả nhóm: Sổ PS chỉ hiện hai dòng của lỗi, ghi rõ đang lọc', r == ['ps', 2, True], r)
    g.locator('.dang39 [data-k=ds]').first.click()
    g.wait_for_timeout(150)
    ck('  bỏ lọc thì thấy lại cả sổ', ev("()=>document.querySelectorAll('#psb tr[data-id]').length") == 3)
    r = ev(
        """()=>{const J=KT.S.journal;J[2].co='11119';KT.touch(true);KT.ui.locPs();KT.ui.go('ps');const d=document.querySelector('#psb tr[data-id="'+J[2].id+'"] .dot');d.click();const n=document.querySelector('#psnv');return [!n.hidden,/E01/.test(n.innerText)]}"""
    )
    ck('Bấm chấm màu đầu dòng ở Sổ PS: ngăn bên phải kể lỗi của dòng đó', r == [True, True], r)

    # ---------- 5. mọi lỗi của công ty nhỏ và của dữ liệu cố ý ghi sai đều có dòng hoặc hồ sơ để xem
    ev(
        """R=>{KT.setState(KT.newState());const S=KT.S;S.accounts=KT.defaultAccounts();S.company.name='CTY AN PHU';
    S.journal=R.filter(r=>r[0]).map((r,i)=>({id:'m'+i,ng:'20'+r[0].slice(6)+'-'+r[0].slice(3,5)+'-'+r[0].slice(0,2),ct:r[1],dg:r[2],no:r[3],co:r[4],st:r[5]}));KT.touch(true);KT.ui.sub={};KT.ui.go('chk')}""",
        C.D,
    )
    r = ev(KHONG)
    ck('Công ty nhỏ: lỗi nào cũng có chỗ xem dòng', not r, r)
    ev("""()=>{KT.khai.layNV();KT.touch(true);const e=KT.S.employees[0];e.hanHD='2026-12-20';e.loaiHD='xd';KT.S.assets.push({code:'TS001',name:'Máy in',nhom:'211',nguyenGia:36000000,thang:36,batDau:'2026-01-05',tkChiPhi:'642'});
    KT.S.prepaids.push({code:'CP001',name:'Bàn ghế',gia:12000000,thang:12,tu:'2026-02-01',tkChiPhi:'642'});KT.S.payroll['2026-03']={rows:{[e.code]:{}}};KT.touch(true)}""")
    ds = ev('()=>[...new Set(KT.compute().issues.concat(KT.audit()).map(i=>i.code))]')
    r = ev(KHONG)
    ck(
        f'  thêm nhân viên, tài sản, chi phí chờ phân bổ ({len(ds)} loại lỗi): vẫn đủ',
        not {k: v for k, v in r.items() if k not in ('Y01', 'T14')},
        r,
    )
    ev('()=>KT.ui.act.demo()')
    g.wait_for_timeout(900)
    r = ev(KHONG)
    ck('Công ty mẫu: vẫn đủ', not r, r)

    # ---------- 6. các màn có báo lỗi đều có khung xem dòng
    ev(
        """R=>{KT.setState(KT.newState());const S=KT.S;S.accounts=KT.defaultAccounts();S.company.name='CTY AN PHU';
    S.journal=R.filter(r=>r[0]).map((r,i)=>({id:'m'+i,ng:'20'+r[0].slice(6)+'-'+r[0].slice(3,5)+'-'+r[0].slice(0,2),ct:r[1],dg:r[2],no:r[3],co:r[4],st:r[5]}));KT.touch(true);KT.ui.sub={};KT.ui.per={k:'month',y:2026,m:2,q:1};KT.ui.go('chot34')}""",
        C.D,
    )
    g.wait_for_timeout(250)
    thay = 0
    for i in range(6):
        nut = ev(
            "i=>{const b=[...document.querySelectorAll('#page [data-a=c34tab],#page .b34 button,#page [data-a=c34b]')][i];if(b)b.click();return !!b}",
            i,
        )
        g.wait_for_timeout(120)
        thay = max(thay, ev("()=>document.querySelectorAll('.l34 .vet102').length"))
    ck('Chốt tháng: chỗ sai có hiện dòng', thay > 0, thay)
    # sao kê thiếu một dòng, lệch tiền một dòng
    ev(
        MOI,
        [
            [
                ['BC1', '2026-05-02', 'Thu tiền', '1121', '131', 7000000],
                ['BC2', '2026-05-10', 'Thu tiền', '1121', '131', 3000000],
                ['BC3', '2026-05-12', 'Thu nhầm', '1121', '131', 999000],
            ],
            [],
            None,
        ],
    )
    ev("()=>{KT.ui.go('xcheck');KT.ui.act.xctab({dataset:{t:'bank'}})}")
    g.wait_for_timeout(100)
    g.fill('#xcbtext', 'Ngày\tDiễn giải\tGhi có\tGhi nợ\n02/05/2026\tThu tiền\t7000000\t\n10/05/2026\tThu tiền\t3300000\t')
    g.click('[data-a=xcbrun]')
    g.wait_for_timeout(250)
    r = ev("()=>[...document.querySelectorAll('#page .r102 .vet102')].map(x=>x.innerText.match(/BC\\d/)[0]).sort()")
    ck('Đối chiếu sao kê: dòng lệch tiền và dòng thừa đều hiện ngay dưới', r == ['BC2', 'BC3'], r)
    g.locator('.r102:has-text("BC2") [data-a=vet102mo]').click()
    g.wait_for_timeout(150)
    s = g.locator('.vet102.mo input[data-k=st]').first
    s.fill('3300000')
    g.keyboard.press('Tab')
    g.wait_for_timeout(350)
    r = ev("()=>[...document.querySelectorAll('#page .r102 .vet102')].map(x=>x.innerText.match(/BC\\d/)[0])")
    ck('  sửa số tiền tại chỗ thì hai bên so lại, chỉ còn dòng thừa', r == ['BC3'], r)

    # ---------- 7. hộ kinh doanh, kỳ đã khóa, dòng tự ghi
    ev(MOI, [[['HD1', '2026-02-01', 'Bán hàng', '131', '5111', 10000000]], [], {'cheDo': {'2026': '152'}}])
    g.wait_for_timeout(100)
    r = ev("()=>{const v=document.querySelector('.vet102');return v?/5111/.test(v.innerText):'không có khung'}")
    ck('Hộ kinh doanh: dòng hiện ra không có số tài khoản', r is False, r)
    ev(MOI, [[['HD1', '2026-02-01', 'Bán hàng', '131', '5111', 10000000]], [], None])
    ev(
        "()=>{KT.S.lockedUntil='2026-03-31';KT.touch(true);const i=KT.compute().issues.find(x=>x.code==='W09');KT.ui.sub.vet102={[KT.ui.rvKey(i)]:1};KT.ui.go('chk')}"
    )
    r = ev(
        "()=>{const t=document.querySelector('.vet102.mo tr.chinh');return [[...t.querySelectorAll('input')].every(x=>x.disabled),/đã khóa/.test(t.innerText),!t.querySelector('[data-a=fxdel1]')]}"
    )
    ck('Kỳ đã khóa sổ: xem được, không sửa, không xóa', r == [True, True, True], r)
    ck('Không lỗi khi chạy', not loi, loi[:3])
    b.close()
print(f'\n{sum(kq)}/{len(kq)} đạt')
sys.exit(0 if all(kq) else 1)
