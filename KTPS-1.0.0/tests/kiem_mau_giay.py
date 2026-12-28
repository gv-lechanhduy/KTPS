"""Thử mẫu giấy nội bộ: khung quyết định, biên bản, hợp đồng; người đi công tác, nơi nhận tiền, ngày lập trễ, tên gõ lẫn. Chạy: python3 kiem_mau_giay.py"""

import os, re, sys
from playwright.sync_api import sync_playwright

F = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'KeToanPS.html')
kq = []


def ck(t, ok, ct=''):
    kq.append(bool(ok))
    print(('ĐẠT  ' if ok else 'HỎNG ') + t + ('' if ok else f'\n     phần mềm: {str(ct)[:900]}'))


MOI = """()=>{const S=KT.newState();S.accounts=KT.defaultAccounts();Object.assign(S.company,{name:'CÔNG TY A',address:'12 Đường Mẫu, Hà Nội',mst:'0312345678',giamDoc:'Trần Văn Bình',ktt:'Trần Văn Bình',nguoiLap:'Lê Thu',loaiDN:'mtv_cn',vonDieuLe:100000000,vung:2,tknh:'0011002345',nganHang:'Ngân hàng B'});
S.employees=[{code:'TAPTHE',name:'Tập thể ngLê Văn Cườngười lao động'},{code:'NV01',name:'Lê Văn Cường',chucDanh:'Kỹ thuật',cccd:'001099000001'}];
S.journal=[{id:'a',ct:'BN26-0019',ng:'2026-01-28',no:'6428',co:'1121',st:850000,dg:'Công tác phí: tiền lưu trú ngày 24/01/2026 (chuyển cho HOANG GIA PHUC)'},{id:'b',ct:'PK1',ng:'2026-02-25',no:'632',co:'621',st:2000000,dg:'Tôn hỏng vượt định mức',ld632:'vuot',dh:'CT01'}];KT.setState(S);KT.ui.sub={};KT.ui.per={k:'year',y:2026,m:12,q:4};KT.ui.go('ps')}"""
DL = "{ng:'2026-02-01',lap:'2026-02-02',so:'X26-001',dg:'Việc X',st:5000000,ten:'Tên Y',mst:'0312345678',dc:'ĐC',hd:'12',ma:'',bt:[{no:'6428',co:'1121',amt:5000000,dg:'Việc X'}],kc:[['a','b',5000000]],nguoi:'Lê Văn Cường'}"
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--no-sandbox'])
    g = b.new_page(viewport={'width': 1366, 'height': 900})
    loi = []
    g.on('pageerror', lambda e: loi.append(str(e)))
    g.goto(f'file://{F}')
    g.wait_for_timeout(600)
    ev = g.evaluate
    cho = lambda n=120: g.wait_for_timeout(n)
    md = lambda: g.inner_text('#modal')
    giay = lambda: g.inner_text('#s27giay')
    mau = lambda k, d='BN26-0019|2026-01-28': (ev("([k,d])=>{KT.ui.closeModal();KT.ui.act.mauin({dataset:{k,d}})}", [k, d]), cho(), giay())[
        2
    ]

    # 1. mọi mẫu đều dựng được, đủ phần bắt buộc của loại giấy đó
    ev(MOI)
    T = ev(
        "()=>Object.keys(KT.mau.M).map(k=>{const m=KT.mau.M[k];let t;try{const d=document.createElement('div');d.innerHTML=KT.mau.html(k,"
        + DL
        + ");document.body.append(d);t=d.innerText;d.remove()}catch(e){t='LỖI '+e}return [k,m.t,m.so2||'',m.kieu==null?'':'rieng',t]})"
    )
    x = [t[0] for t in T if re.search(r'LỖI|undefined|NaN|\[object|null', t[4])]
    ck(f'{len(T)} mẫu đều dựng được, không có chữ lỗi', len(T) > 95 and not x, x)
    qd = [t for t in T if t[1].startswith('Quyết định') and t[2] == 'QĐ']
    x = [
        t[0]
        for t in qd
        if not (
            re.search(r'Về (việc )?\S', t[4])
            and t[4].count('Căn cứ') >= 2
            and '\nQUYẾT ĐỊNH:' in t[4]
            and 'Điều 1.' in t[4]
            and 'hiệu lực từ ngày ký' in t[4]
            and 'Nơi nhận:' in t[4]
        )
        and t[0] not in ('qd_thoi_viec', 'qd_ky_luat', 'qd_chia_ln')
    ]
    ck(f'{len(qd)} quyết định có trích yếu, căn cứ, các điều, hiệu lực, nơi nhận', len(qd) >= 11 and not x, x)
    bb = [t for t in T if t[1].startswith('Biên bản') and not t[3] and t[0] != 'doi_chieu']
    x = [
        t[0]
        for t in bb
        if not ('Hôm nay, ngày 02 tháng 02 năm 2026, tại 12 Đường Mẫu' in t[4] and ('mỗi bên giữ 01 bản' in t[4] or 'đã đọc lại' in t[4]))
    ]
    ck(f'{len(bb)} biên bản có ngày, nơi lập, thành phần, câu kết', len(bb) >= 18 and not x, x)
    x = [t[0] for t in bb if 'Bên A' not in t[4] and not ('Trần Văn Bình, chức vụ: Giám đốc' in t[4])]
    ck('  biên bản nội bộ ghi sẵn người dự, chức vụ', not x, x)
    hd = [t for t in T if t[1].startswith(('Hợp đồng', 'Thỏa thuận đặt cọc'))]
    x = [
        t[0] for t in hd if not (re.search(r'Căn cứ (Bộ luật|Luật)', t[4]) and 'Hôm nay' in t[4] and 'Điều 3.' in t[4] and '02 bản' in t[4])
    ]
    ck(f'{len(hd)} hợp đồng có căn cứ, các điều, số bản', len(hd) >= 10 and not x, x)
    x = {t[0]: t[4] for t in hd}
    ck(
        '  hợp đồng lao động căn cứ Bộ luật Lao động, không phải Luật Thương mại',
        'Bộ luật Lao động số 45/2019' in x['hdld'] and 'Luật Thương mại' not in x['hdld'],
    )
    ck(
        '  mức phạt nhắc giới hạn 8% theo ngày ký',
        'tối đa 8%' in x['hd_dich_vu'] and 'tối đa 8%' not in ev("()=>KT.mau.html('hd_dich_vu',{lap:'2028-02-01'})"),
    )
    ngan = [(t[0], len(t[4])) for t in T if len(t[4]) < 400 and t[0] not in ('bk_tncn',)]
    ck('Không còn mẫu nội dung quá ngắn', not ngan, ngan)

    # 2. công tác: người đi, nơi nhận tiền, ngày lập trễ
    t = mau('cu_cong_tac')
    ck(
        'Nơi nhận tiền không bị ghi thành người đi công tác',
        'Cử ông, bà HOANG' not in t and 'HOANG GIA PHUC)' not in t and 'trả cho HOANG GIA PHUC' in t,
        t,
    )
    ck('  nói rõ đó là nơi nhận tiền, hỏi ai đi', '“HOANG GIA PHUC” là nơi nhận tiền' in md() and 'Chưa biết ai đi công tác' in md())
    r = ev("()=>[...document.querySelectorAll('#modal .lech36 > div:first-child button')].map(b=>b.innerText)")
    ck('  tên gõ lẫn, tập thể không nằm trong danh sách chọn', r == ['Lê Văn Cường', 'Trần Văn Bình', 'Lê Thu'], r)
    ck('  khoản chi không bị chép thành nội dung công việc', 'Nội dung công việc: ....' in t and '850.000 đồng' in t, t)
    g.click('#modal .lech36 button:has-text("Lê Văn Cường")')
    cho()
    t = giay()
    ck(
        'Chọn người: điền tên, chức vụ, số CCCD',
        'Cử ông, bà Lê Văn Cường, chức vụ Kỹ thuật, số CCCD 001099000001' in t and 'trả cho HOANG GIA PHUC' in t,
        t,
    )
    ck('Lập sau ngày đi: báo không ghi lùi ngày', 'không được ghi lùi ngày' in md())
    g.click('#modal .lech36 button:has-text("Lập giấy xác nhận")')
    cho()
    t = giay()
    ck(
        '  mở giấy xác nhận đã đi công tác, đúng ngày hôm nay',
        'GIẤY XÁC NHẬN ĐÃ ĐI CÔNG TÁC' in t and 'Lê Văn Cường' in t and ev("()=>KT.d.today().slice(0,4)") in t and '850.000' in t,
        t,
    )
    g.fill('#s27ngay', '05/03/2026')
    g.press('#s27ngay', 'Tab')
    cho()
    ck('  đổi ngày lập: giấy đổi theo', 'gày 05 tháng 03 năm 2026' in giay())
    mau('ban_giao')
    g.fill('#s27ngay', '05/03/2026')
    g.press('#s27ngay', 'Tab')
    cho()
    ck(
        '  biên bản đổi cả câu “Hôm nay”',
        'Hôm nay, ngày 05 tháng 03 năm 2026' in giay() and giay().count('gày 05 tháng 03 năm 2026') == 2,
        giay()[:400],
    )
    t = mau('bang_ctp')
    ck(
        'Bảng công tác phí: người đi, trả cho ai, tổng',
        'Người đi công tác: Lê Văn Cường' in t and 'HOANG GIA PHUC' in t and '850.000' in t,
        t,
    )
    ck('  đề nghị thanh toán ghi trả cho nơi cung cấp', 'Trả cho: HOANG GIA PHUC' in mau('de_nghi_tt'))
    ev(
        "()=>{KT.S.journal[0].dg='Công tác phí: tiền phòng từ 24/12/2026 đến 26/12/2026, khảo sát (chuyển cho Khách sạn Sen)';KT.touch(true)}"
    )
    ev("()=>{const x=KT.mau.tu({lines:KT.compute().lines.filter(l=>l.id==='a'),date:'2026-01-28',tot:850000});window._x=x}")
    r = ev("()=>[_x.nhanTien,_x.di,_x.ve]")
    ck('Đọc nơi nhận tiền, ngày đi, ngày về trong diễn giải', r == ['Khách sạn Sen', '2026-12-24', '2026-12-26'], r)

    # 3. tên nhân viên gõ lẫn
    ev(MOI)
    r = ev("()=>KT.audit().filter(i=>i.code==='H17').map(i=>[i.nv,i.ten])")
    ck('Kiểm tra dữ liệu báo tên nhân viên gõ lẫn, đoán đúng tên', r == [['TAPTHE', 'Tập thể người lao động']], r)
    r = ev(
        "()=>{const i=KT.audit().find(q=>q.code==='H17'),p=KT.fix.propose(i);const l=p.apply({name:p.fields[0].value});KT.touch(true);const e=KT.S.employees[0];return [l,e.name,e.tapThe,KT.audit().filter(q=>q.code==='H17').length]}"
    )
    ck('  bấm sửa: tên đúng, tính là tập thể', r == ['', 'Tập thể người lao động', True, 0], r)
    r = ev("()=>['Nguyễn Văn An','TRẦN VĂN B','Lê Thị Ánh Nguyệt','H’Hen Niê'].map(KT.tenLan)")
    ck('  tên bình thường không bị báo', r == ['', '', '', ''], r)

    # 4. hao phí vượt mức
    ck(
        'Biên bản hao phí vượt mức: đơn hàng, số tiền, cách ghi sổ',
        all(q in mau('hao_phi_vuot', 'PK1|2026-02-25') for q in ('CT01', '2.000.000', 'Nợ 632')),
    )
    r = ev(
        "()=>['Biên bản xác định hao phí vượt mức bình thường','Bảng tính chi phí sản xuất chung không phân bổ','Biên bản giao nhận hàng giao thẳng cho khách','Hợp đồng thầu phụ, hợp đồng thuê ngoài','Quyết định cử đi công tác, kế hoạch hoặc giấy đi đường'].map(t=>KT.nguon(t).mau[0])"
    )
    ck('Giấy tờ của dòng ghi thẳng 632 có mẫu để soạn', r == ['hao_phi_vuot', 'sxc_khong_pb', 'giao_nhan', 'hd_dich_vu', 'cu_cong_tac'], r)
    ck('Không có lỗi trang', not loi, loi)
print(f'{sum(kq)}/{len(kq)} đạt')
sys.exit(0 if all(kq) else 1)
