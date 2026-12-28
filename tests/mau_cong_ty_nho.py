"""Bảng phát sinh năm 2026 của một công ty dịch vụ rất nhỏ (tên người, tên công ty đã đổi), giữ nguyên cách trình bày:
không có dòng tiêu đề, đầu kỳ không ngày, ngày dd-mm-yy, số tiền lẫn dấu chấm và dấu phẩy."""

NOP = 'Nộp tiền mặt của công ty vào tài khoản ngân hàng (Trần Văn Bình chuyển từ tài khoản cá nhân) – MBVCB.12449244173.6005 TRAN VAN BINH chuyen tien gop von.CT tu 0111000000001 toi 266000 ABC tai TECHCOMBANK'
D = []


def d(ng, ct, dg, no, co, st):
    D.append((f'{ng[:2]}-{ng[2:]}-26', ct, dg, str(no), str(co), st))


def hd(ng, ct, dg, no, co, st, thue):
    d(ng, ct, dg, no, co, st)
    d(ng, ct, 'Thuế GTGT – ' + dg, 1331, co, thue)


def luong(m, cuoi, l, bh):
    n = f'Lê Văn Cường T{m:02}/2026'
    for t, no, co, s in [
        ('Tiền lương, phụ cấp', 6421, 3341, l),
        ('BHXH 17,5% công ty', 6421, 3383, bh[0]),
        ('BHYT 3% công ty', 6421, 3384, bh[1]),
        ('BHTN 1% công ty', 6421, 3386, bh[2]),
        ('BHXH 8% trừ lương', 3341, 3383, bh[3]),
        ('BHYT 1,5% trừ lương', 3341, 3384, bh[4]),
        ('BHTN 1% trừ lương', 3341, 3386, bh[2]),
    ]:
        d(f'{cuoi}{m:02}', f'BL26-{m:02}', f'{t} – {n}', no, co, s)


B1, B2 = (827750, 141900, 47300, 378400, 70950), (875000, 150000, 50000, 400000, 75000)
nop = lambda ng, ct, st: d(ng, ct, NOP, 1121, 1111, st)
tra = lambda ng, ct, st, m: d(ng, ct, f'LUONG NHAN SU LE VAN CUONG THANG {m} 2026', 3341, 1121, st)
lai = lambda ng, ct, st: d(ng, ct, f'Tra lai so du tren tai khoan - thang {ng[2:]}/2026', 1121, 515, st)
nop('0501', 'BC26-0001', 4000000)
d('0501', 'BN26-0001', 'ABC CHUYEN TIEN LUONG THANG 12 - LE VAN CUONG', 3341, 1121, 4420000)
hd('0501', 'MH26-0003', 'Mua văn phòng phẩm của DELI, hóa đơn 1C26TDL số 109', 6423, 1111, 6481, 519)
nop('2801', 'BC26-0002', 1000000)
d('2801', 'BN26-0019', 'Công tác phí: tiền lưu trú ngày 24/01/2026', 6428, 1121, 1000000)
lai('3101', 'BC26-0003', 45)
luong(1, 31, 5226650, B1)
hd('0502', 'MH26-0004', 'Mua văn phòng phẩm của DELI, hóa đơn 1C26TDL số 3339', 6423, 1111, 66667, 5333)
nop('0602', 'BC26-0004', 4730000)
tra('0602', 'BN26-0002', 4730000, 1)
hd('1002', 'MH26-0005', 'Mua phụ kiện máy tính, hóa đơn 1C26THD số 1801', 6423, 1111, 84000, 6720)
d('1202', 'BC26-0025', 'LOTUS chuyển tiền dịch vụ (chờ hóa đơn bán)', 1121, 131, 600000)
d('1402', 'BN26-0003', 'Hoàn tiền nhân viên đã ứng trước: vệ sinh camera', 6278, 1121, 420000)
d('2302', 'BC26-0026', 'AMG LAND trả tiền cài đặt phần mềm (chờ hóa đơn bán)', 1121, 131, 110000)


def ban(ng, ct, dg, st, thue):
    d(ng, ct, dg, 131, 5113, st)
    thue and d(ng, ct, 'Thuế GTGT – ' + dg, 131, 33311, thue)


ban('2302', 'HD26-0001', 'Bán dịch vụ cho AMG LAND, hóa đơn 1C26TWT số 1', 100000, 10000)
ban('2302', 'HD26-0002', 'Bán dịch vụ cho LOTUS, hóa đơn 1C26TWT số 2', 555556, 44444)
lai('2802', 'BC26-0005', 49)
luong(2, 28, 5226650, B1)
nop('0603', 'BC26-0006', 4000000)
tra('0603', 'BN26-0004', 4730000, 2)
hd('1103', 'MH26-0006', 'Mua văn phòng phẩm của DELI, hóa đơn 1C26TDL số 7277', 6423, 1111, 69444, 5556)
d('2703', 'BC26-0007', 'Nhận nhầm tiền chuyển khoản, sẽ trả lại', 1121, 3388, 6700000)
lai('3103', 'BC26-0008', 105)
luong(3, 31, 5226650, B1)
tra('0604', 'BN26-0005', 4730000, 3)
d('2804', 'BN26-0006', 'Trả trước THEVAN chương trình đào tạo (chưa có hóa đơn)', 331, 1121, 1500000)
lai('2904', 'BC26-0009', 218)
luong(4, 30, 5226650, B1)
nop('0705', 'BC26-0010', 10000000)
tra('0705', 'BN26-0007', 4730000, 4)
nop('0905', 'BC26-0011', 1000000)
d('0905', 'BN26-0008', 'Trả lại tiền chuyển khoản nhầm ngày 27/03/2026', 3388, 1121, 6700000)
lai('3005', 'BC26-0012', 45)
luong(5, 31, 5226650, B1)
nop('1006', 'BC26-0013', 5000000)
tra('1006', 'BN26-0009', 4730000, 5)
nop('3006', 'BC26-0014', 8000000)
lai('3006', 'BC26-0015', 43)
luong(6, 30, 4950000, B2)
d('3006', 'BN26-0021', 'Mua tên miền (chưa có hóa đơn)', 6427, 1121, 358000)
d('0107', 'BC26-0027', 'Khách lẻ trả tiền dịch vụ website (chờ hóa đơn bán)', 1121, 131, 1000000)
ban('0107', 'HD26-0003', 'Bán dịch vụ website, hóa đơn 1C26TWT số 3', 694444, 55556)
ban('0107', 'HD26-0004', 'Bán dịch vụ website, hóa đơn 1C26TWT số 4', 250000, 0)
tra('1407', 'BN26-0010', 4425000, 6)
hd('2907', 'MH26-0007', 'Mua đồ gỗ văn phòng, hóa đơn 1C26TTP số 305', 6423, 1111, 1944444, 155556)
lai('3107', 'BC26-0016', 546)
luong(7, 31, 4950000, B2)
d('0108', 'BN26-0014', 'Mua bàn ghế văn phòng', 6423, 1121, 3300000)
d('0308', 'BN26-0015', 'Trả tiền Mekong, hóa đơn 1C26TDT số 1265', 331, 1121, 328000)
hd('0308', 'MH26-0001', 'Mua đồ dùng văn phòng của Mekong, hóa đơn 1C26TDT số 1265', 6423, 331, 303704, 24296)
nop('0808', 'BC26-0017', 10000000)
tra('0808', 'BN26-0011', 4425000, 7)
d('0808', 'BN26-0016', 'Mua văn phòng phẩm, sách', 6423, 1121, 118800)
d('0808', 'BN26-0020', 'Trả tiền Mắt Bão, hóa đơn 1C26TBB số 39629', 331, 1121, 1474000)
d('0808', 'MH26-0002', 'Mua dịch vụ của Mắt Bão, hóa đơn 1C26TBB số 39629', 6427, 331, 300000)
hd('0808', 'MH26-0002', 'Mua dịch vụ của Mắt Bão, hóa đơn 1C26TBB số 39629', 6427, 331, 1150000, 24000)
nop('1508', 'BC26-0018', 10000000)
d('1508', 'BN26-0017', 'Nộp BHXH, BHYT, BHTN tháng 01–07/2026 và tiền chậm đóng', 3383, 1121, 10760232)
d('1508', 'KT26-0001', 'Chia khoản nộp BHXH: phần BHYT tháng 01–07', 3384, 3383, 1489950)
d('1508', 'KT26-0001', 'Chia khoản nộp BHXH: phần BHTN tháng 01–07', 3386, 3383, 662200)
d('1508', 'KT26-0001', 'Tiền chậm đóng BHXH, BHYT, BHTN', 811, 3383, 165032)
lai('2908', 'BC26-0019', 308)
luong(8, 31, 4950000, B2)
nop('0509', 'BC26-0020', 3000000)
tra('0509', 'BN26-0012', 4425000, 8)
nop('1509', 'BC26-0021', 1000000)
d('1509', 'BN26-0018', 'Nộp BHXH, BHYT, BHTN tháng 08–09/2026 và tiền chậm đóng', 3383, 1121, 3439937)
d('1509', 'KT26-0002', 'Chia khoản nộp BHXH: phần BHYT', 3384, 3383, 474300)
d('1509', 'KT26-0002', 'Chia khoản nộp BHXH: phần BHTN', 3386, 3383, 210800)
d('1509', 'KT26-0002', 'Tiền chậm đóng BHXH, BHYT, BHTN', 811, 3383, 67137)
lai('3009', 'BC26-0022', 134)
luong(9, 30, 6247500, B2)
nop('0910', 'BC26-0023', 10000000)
tra('0910', 'BN26-0013', 5722500, 9)
lai('3110', 'BC26-0024', 295)
luong(10, 31, 6247500, B2)
hd('1911', 'MH26-0008', 'Dịch vụ viễn thông VNPT, hóa đơn 1K26TKA số 46530', 6427, 331, 1157273, 92582)
hd('2211', 'MH26-0009', 'Dịch vụ viễn thông Viettel, hóa đơn 1K26DAB số 97784124', 6427, 331, 1145455, 114545)
hd('2211', 'MH26-0010', 'Dịch vụ viễn thông Viettel, hóa đơn 1K26DAB số 97789873', 6427, 331, 45455, 4545)
hd('2211', 'MH26-0011', 'Dịch vụ viễn thông Viettel, hóa đơn 1K26TVA số 1087561', 6427, 331, 181818, 18182)
DK = [
    '\t\tTiền mặt đầu kỳ\t1111\t\t86129945',
    '\t\tTiền gửi đầu kỳ\t1121\t\t899956',
    '\t\tThuế GTGT dc khấu trừ\t1331\t\t402279',
    '\t\tVốn chủ đầu kỳ\t\t4111\t100000000',
    '\t\tPhải trả người lao động đầu kỳ\t\t334\t4420000',
    '\t\tPhải trả người lao động đầu kỳ\t4212\t\t16.987.820',
]
BANG = '\n'.join(DK + ['\t'.join(x[:5]) + f'\t{x[5]:,}' for x in D])


def sao_ke():
    """Sao kê ngân hàng tương ứng của cùng công ty: chỉ các dòng qua tài khoản 1121, có số dư từng dòng."""
    du, R = 899956, []
    for ng, ct, dg, no, co, st in D:
        if '1121' not in (no, co):
            continue
        vao = no == '1121'
        du += st if vao else -st
        if dg == NOP:
            dg = NOP.split(' – ')[1]
        R.append('\t'.join((f'{ng[:2]}/{ng[3:5]}/2026', 'FT' + ct[2:], dg, '' if vao else f'{st:,}', f'{st:,}' if vao else '', f'{du:,}')))
    return 'NGÂN HÀNG TMCP KỸ THƯƠNG VIỆT NAM\nNgày giao dịch\tSố tham chiếu\tDiễn giải\tGhi nợ\tGhi có\tSố dư\n' + '\n'.join(R)
