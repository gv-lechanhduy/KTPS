"""Sinh sổ phụ giả theo nhiều bố cục ngân hàng, cùng một danh sách giao dịch biết trước. Dùng cho kiem_so_phu.py. Tên người, tên công ty, số tài khoản đều bịa."""

import io
import pathlib
import subprocess
import zipfile
from datetime import datetime

import openpyxl
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas
from reportlab.platypus import Paragraph, SimpleDocTemplate, Table, TableStyle

DAU = 100_000_000
# ngày, mã, nội dung, vào, ra, đối ứng
GD = [
    ('2026-01-05', '5078-001', 'CTY TNHH HOA SEN THANH TOAN HD 15', 55_000_000, 0, 'CTY TNHH HOA SEN'),
    ('2026-01-06', '5078-002', 'TT TIEN HANG CTY CP THEP MINH QUAN HOA DON 1201 NGAY 04/01/2026', 0, 33_000_000, 'CTY CP THEP MINH QUAN'),
    ('2026-01-06', '5078-003', 'PHI CHUYEN TIEN', 0, 22_000, ''),
    ('2026-01-13', '5078-004', 'DIEN LUC CAN THO THU TIEN DIEN T12', 0, 2_200_000, 'DIEN LUC CAN THO'),
    ('2026-01-15', '5078-005', 'RUT TIEN MAT SEC 00123', 0, 20_000_000, ''),
    ('2026-01-20', '5078-006', 'NGUYEN VAN BINH CHUYEN KHOAN TRA NO', 12_500_000, 0, 'NGUYEN VAN BINH'),
    ('2026-01-28', '5078-007', 'CONG TY AN PHAT TAM UNG HOP DONG 07', 40_000_000, 0, 'CONG TY AN PHAT'),
    ('2026-01-31', '5078-008', 'TRA LAI TIEN GUI', 45_123, 0, ''),
]
DU = []
_d = DAU
for g in GD:
    _d += g[3] - g[4]
    DU.append(_d)
CUOI = _d
VAO = sum(g[3] for g in GD)
RA = sum(g[4] for g in GD)
DUNG = [(g[0], g[3], g[4]) for g in GD]


def p(x):
    return f'{x:,.0f}' if x else ''


def p2(x):
    return f'{x:,.2f}' if x else ''


def cham(x):
    return f'{x:,.0f}'.replace(',', '.') if x else ''


def ng(d, f='%d/%m/%Y'):
    return datetime.strptime(d, '%Y-%m-%d').strftime(f)


def xlsx(rows, gop=(), ten='Sheet1', them=None):
    w = openpyxl.Workbook()
    s = w.active
    s.title = ten
    for r in rows:
        s.append(r)
    for g in gop:
        s.merge_cells(g)
    if them:
        them(w, s)
    b = io.BytesIO()
    w.save(b)
    return b.getvalue()


def dau_sk(nh, stk, cot=3):
    t = [''] * cot
    return [
        t + [nh],
        t + ['SAO KÊ TÀI KHOẢN / ACCOUNT STATEMENT'],
        [],
        ['', 'Chủ tài khoản:', 'CÔNG TY TNHH AN PHÚ'],
        ['', 'Số tài khoản:', stk],
        ['', 'Loại tiền:', 'VND'],
        ['', 'Từ ngày 01/01/2026 đến ngày 31/01/2026'],
        [],
    ]


CHAN = [[], ['', 'Trân trọng cảm ơn quý khách đã sử dụng dịch vụ!'], ['', 'Người lập', '', 'Kiểm soát']]


def html(rows, dau='', charset='utf-8'):
    o = lambda r: ''.join(f'<td>{x}</td>' if not isinstance(x, tuple) else f'<td {x[1]}>{x[0]}</td>' for x in r)
    return (
        f'<html><head><meta http-equiv="Content-Type" content="text/html; charset={charset}"></head><body>{dau}<table border=1>'
        + ''.join(f'<tr>{o(r)}</tr>' for r in rows)
        + '</table></body></html>'
    ).encode(charset)


def soffice(ten, du_lieu, ra, tmp):
    """đổi định dạng bằng LibreOffice để có file .xls, .pdf thật"""
    t = pathlib.Path(tmp)
    (t / ten).write_bytes(du_lieu)
    subprocess.run(['soffice', '--headless', '--convert-to', ra, '--outdir', str(t), str(t / ten)], capture_output=True, timeout=180, check=True)
    return (t / ten).with_suffix('.' + ra.split(':')[0]).read_bytes()


def phong():
    if 'LS' not in pdfmetrics.getRegisteredFontNames():
        for k in ('/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'):
            if pathlib.Path(k).exists():
                pdfmetrics.registerFont(TTFont('LS', k))
                return


def pdf_khung(nhieu=1, giua=False):
    """bảng kẻ khung, nội dung xuống dòng trong ô, tiêu đề lặp ở mỗi trang"""
    phong()
    b = io.BytesIO()
    s = ParagraphStyle('a', fontName='LS', fontSize=8, leading=10)
    P = lambda t: Paragraph(t, s)
    rows = [[P(x) for x in ('Ngày giao dịch', 'Số bút toán', 'Nội dung giao dịch', 'Phát sinh nợ', 'Phát sinh có', 'Số dư')]]
    du = DAU
    for _ in range(nhieu):
        for g in GD:
            du += g[3] - g[4]
            rows.append([ng(g[0]), g[1], P(g[2]), p(g[4]), p(g[3]), p(du)])
    t = Table(rows, colWidths=[60, 60, 150, 75, 75, 80], repeatRows=1)
    t.setStyle(TableStyle([('GRID', (0, 0), (-1, -1), 0.5, colors.black), ('FONT', (0, 0), (-1, -1), 'LS', 8), ('ALIGN', (3, 1), (-1, -1), 'RIGHT'), ('VALIGN', (0, 0), (-1, -1), 'MIDDLE' if giua else 'TOP')]))
    dau = [P('NGÂN HÀNG TMCP QUÂN ĐỘI – MB'), P('Số tài khoản: 0801000123456 &nbsp; Loại tiền: VND'), P('Từ ngày 01/01/2026 đến ngày 31/01/2026'), P(f'Số dư đầu kỳ: {p(DAU)}')]
    SimpleDocTemplate(b, pagesize=A4, leftMargin=40, rightMargin=40).build(dau + [t, P(f'Số dư cuối kỳ: {p(du)}'), P('Trang 1')])
    return b.getvalue()


def pdf_tron(giua=False):
    """không kẻ khung, chữ đặt theo tọa độ, nội dung hai dòng"""
    phong()
    b = io.BytesIO()
    c = canvas.Canvas(b, pagesize=landscape(A4))
    c.setFont('LS', 9)
    y = 560
    for t in ('NGÂN HÀNG TMCP Á CHÂU (ACB)', 'SAO KÊ TÀI KHOẢN', 'Số tài khoản: 123456789   Loại tiền: VND', f'Số dư đầu kỳ: {p(DAU)}'):
        c.drawString(40, y, t)
        y -= 14
    y -= 10
    for x, t, ph in ((40, 'Ngày GD', 0), (110, 'Số GD', 0), (180, 'Nội dung giao dịch', 0), (560, 'Rút ra', 1), (660, 'Gửi vào', 1), (780, 'Số dư', 1)):
        (c.drawRightString if ph else c.drawString)(x, y, t)
    y -= 20
    for g, du in zip(GD, DU):
        tu = g[2].split()
        d = [' '.join(tu[: len(tu) // 2 + 1]), ' '.join(tu[len(tu) // 2 + 1 :])]
        d = [x for x in d if x]
        y0 = y - (len(d) - 1) * 5.5 if giua else y
        c.drawString(40, y0, ng(g[0]))
        c.drawString(110, y0, g[1])
        c.drawRightString(560, y0, p(g[4]))
        c.drawRightString(660, y0, p(g[3]))
        c.drawRightString(780, y0, p(du))
        for i, t in enumerate(d):
            c.drawString(180, y - i * 11, t)
        y -= len(d) * 11 + 9
    c.drawString(180, y, 'Tổng cộng')
    c.drawRightString(560, y, p(RA))
    c.drawRightString(660, y, p(VAO))
    c.drawString(40, y - 20, f'Số dư cuối kỳ: {p(CUOI)}')
    c.save()
    return b.getvalue()


def tien_to(b):
    """viết lại .xlsx với thẻ có tiền tố x: như một số phần mềm ngân hàng"""
    import re

    vao, ra = zipfile.ZipFile(io.BytesIO(b)), io.BytesIO()
    with zipfile.ZipFile(ra, 'w', zipfile.ZIP_DEFLATED) as z:
        for n in vao.namelist():
            d = vao.read(n)
            if n.startswith('xl/') and n.endswith('.xml') and 'theme' not in n:
                t = re.sub(r'<(/?)([A-Za-z])', r'<\1x:\2', d.decode()).replace('<x:?', '<?')
                d = t.replace('xmlns="http://schemas.openxmlformats.org/spreadsheetml', 'xmlns:x="http://schemas.openxmlformats.org/spreadsheetml').encode()
            z.writestr(n, d)
    return ra.getvalue()


def tat_ca(tmp):
    """{tên: (tên file, dữ liệu, { nh, stk, tin, ... kỳ vọng thêm })}"""
    L = {}
    GN = list(zip(GD, DU))
    # Vietcombank: ngày năm trước, không cột số dư, đầu kỳ và cuối kỳ nằm chung một dòng
    L['Vietcombank, không cột số dư'] = (
        'vcb.xlsx',
        xlsx(
            [['', '', 'SAO KÊ TÀI KHOẢN'], ['Chủ tài khoản:', 'CÔNG TY TNHH AN PHÚ'], ['Số tài khoản:', '0011000123456'], ['Địa chỉ:', 'VCB CẦN THƠ'], ['Loại tiền:', 'VND'], ['Từ: 01/01/2026 Đến: 31/01/2026'], ['Số dư đầu kỳ', p2(DAU), 'Số dư cuối kỳ', p2(CUOI)], ['Ngày giao dịch', 'Số tham chiếu', 'Số tiền ghi nợ', 'Số tiền ghi có', 'Mô tả']]
            + [[g[0], g[1], p2(g[4]), p2(g[3]), g[2]] for g in GD]
            + [['', 'Cảm ơn quý khách đã sử dụng dịch vụ của Vietcombank!']]
        ),
        dict(nh='Vietcombank', stk='0011000123456'),
    )
    # ngày và số chứng từ chung một ô, xếp mới trước, ô gộp làm số lệch sang cột bên cạnh
    r = dau_sk('NGÂN HÀNG TMCP NGOẠI THƯƠNG VIỆT NAM', '0011000123456') + [['STT', 'Ngày GD/ TNX Date\nSố CT/ Doc No', '', 'Số tiền ghi nợ/ Debit', '', 'Số tiền ghi có/ Credit', '', 'Số dư/ Balance', '', 'Nội dung chi tiết/ Transactions in detail']]
    for i, (g, du) in enumerate(reversed(GN)):
        r.append([i + 1, ng(g[0]) + '\n' + g[1], '', '', p(g[4]), '', p(g[3]), '', p(du), g[2]])
    L['Vietcombank, ô gộp lệch cột, mới trước'] = ('vcb2.xlsx', xlsx(r + CHAN), dict(nh='Vietcombank'))
    r = dau_sk('VIETINBANK eFAST', '110002233445') + [['STT', 'Ngày giao dịch', 'Mô tả giao dịch', 'Nợ', 'Có', 'Số dư tài khoản', 'Mã giao dịch', 'Tài khoản đối ứng', 'Tên tài khoản đối ứng'], ['No.', 'Transaction date', 'Description', 'Debit', 'Credit', 'Account balance', 'Transaction Number', 'Corresponsive account', 'Corresponsive name']]
    for i, (g, du) in enumerate(GN):
        r.append([i + 1, datetime.strptime(g[0] + ' 09:15', '%Y-%m-%d %H:%M'), g[2], g[4] or None, g[3] or None, du, g[1], '1903' + str(5550000 + i), g[5]])
    L['VietinBank, tiêu đề hai thứ tiếng, ô ngày và ô số'] = ('ctg.xlsx', xlsx(r), dict(nh='VietinBank'))
    r = dau_sk('NGÂN HÀNG TMCP ĐẦU TƯ VÀ PHÁT TRIỂN VIỆT NAM - BIDV', '74110000123456') + [['STT', 'Ngày hiệu lực', 'Ngày giao dịch', 'Số bút toán', 'Ghi nợ', 'Ghi có', 'Số dư', 'Số nhân viên', 'Số chi nhánh', 'Mô tả']]
    for i, (g, du) in enumerate(GN):
        r.append([i + 1, ng('2026-02-01'), ng(g[0]), g[1], p2(g[4]), p2(g[3]), p2(du), '9999', '741', g[2]])
    L['BIDV, file .xls đời cũ, hai cột ngày'] = ('bidv.xls', soffice('bidv.xlsx', xlsx(r + [['', '', '', 'Tổng cộng', p2(RA), p2(VAO)]]), 'xls', tmp), dict(nh='BIDV'))
    r = dau_sk('BIDV iBank', '74110000123456') + [['Ngày giao dịch', 'Số tiền', 'Số dư', 'Mô tả', 'Mã giao dịch']]
    for g, du in GN:
        r.append([ng(g[0]) + ' 10:20:30', ('+' if g[3] else '-') + p(g[3] or g[4]) + ' VND', p(du) + ' VND', g[2], g[1]])
    L['BIDV, một cột có dấu'] = ('bidv1.xlsx', xlsx(r), dict(nh='BIDV'))
    r = dau_sk('AGRIBANK', '1800201123456') + [['No.', 'Ngày giao dịch', 'Số tiền giao dịch', 'Số dư đầu/trước', 'Số dư cuối/sau', 'Nội dung']]
    for i, (g, du) in enumerate(GN):
        r.append([i + 1, ng(g[0]), "'" + ('' if g[3] else '-') + p(g[3] or g[4]), p(du - g[3] + g[4]), p(du), g[2]])
    L['Agribank, một cột có dấu, hai cột số dư'] = ('agb.xlsx', xlsx(r), dict(nh='Agribank'))
    # Techcombank: hơn 30 dòng thông tin, tiêu đề gộp, một giao dịch nhiều dòng
    r = [['', 'Techcombank']] + [['', f'Thông tin {i}'] for i in range(28)] + dau_sk('TECHCOMBANK', '19031234567890')[3:]
    r += [['', 'Ngày giao dịch/\nTransaction Date', 'Đối tác/\nRemitter', 'NH Đối tác/\nRemitter Bank', 'Diễn giải/\nDetails', 'Số bút toán/\nTransaction No', 'Nợ TKTT/\nDebit', 'Có TKTT/\nCredit', 'Số dư/\nBalance'], ['', 'Số dư đầu kỳ/ Opening balance', '', '', '', '', '', '', p(DAU)]]
    for g, du in GN:
        t = g[2].split()
        r.append(['', ng(g[0]), g[5], 'Vietcombank' if g[5] else '', ' '.join(t[:4]), g[1], p(g[4]), p(g[3]), p(du)])
        if t[4:]:
            r.append(['', '', '', '', ' '.join(t[4:])])
    r += [['', 'Tổng cộng/ Total', '', '', '', '', p(RA), p(VAO)], ['', 'Số dư cuối kỳ/ Closing balance', '', '', '', '', '', '', p(CUOI)]] + CHAN
    L['Techcombank, giao dịch nhiều dòng'] = ('tcb.xlsx', xlsx(r), dict(nh='Techcombank', dg=True))
    r = [['STT', 'Ngày bút toán', 'Ngày giao dịch', 'Số bút toán', 'PS nợ', 'PS có', 'Số dư khả dụng', 'Nội dung', 'Đơn vị thụ hưởng', 'Số tài khoản', 'Ngân hàng đối tác']]
    for i, (g, du) in enumerate(GN):
        r.append([i + 1, ng(g[0]) + ' 08:00:00', ng(g[0]), g[1], p(g[4]) or 0, p(g[3]) or 0, p(du), g[2], g[5], '0123456789', 'Ngân hàng Á Châu'])
    L['MB, trang web lưu đuôi .xls'] = ('mb.xls', html(r, '<table><tr><td>NGÂN HÀNG TMCP QUÂN ĐỘI</td></tr><tr><td>Số tài khoản: 0801000123456</td></tr></table>'), dict(nh='MB Bank'))
    # nhóm “Phát sinh” gồm Nợ, Có; ngày chỉ ghi một lần cho nhiều giao dịch trong ngày
    r = [[('Ngày', 'rowspan=2'), ('Số hiệu chứng từ', 'rowspan=2'), ('Diễn giải', 'rowspan=2'), ('Doanh số phát sinh', 'colspan=2'), ('Số dư', 'rowspan=2')], ['Nợ', 'Có'], ['', '', 'Số dư đầu kỳ', '', '', cham(DAU)]]
    truoc = ''
    for g, du in GN:
        r.append(['' if g[0] == truoc else ng(g[0]), g[1], g[2], cham(g[4]), cham(g[3]), cham(du)])
        truoc = g[0]
    r += [['', '', 'Cộng phát sinh', cham(RA), cham(VAO), ''], ['', '', 'Số dư cuối kỳ', '', '', cham(CUOI)]]
    L['Sacombank, cột gộp Phát sinh, ngày ghi một lần'] = ('stb.xls', html(r, '<p>SACOMBANK</p>'), dict())
    r = [['Ngày giao dịch', 'Ngày hiệu lực', 'Nội dung', 'Ghi nợ', 'Ghi có', 'Số dư']] + [[ng(g[0]), ng(g[0]), '"' + g[2] + ', HET"', '"' + p(g[4]) + '"', '"' + p(g[3]) + '"', '"' + p(du) + '"'] for g, du in GN]
    L['VPBank, CSV UTF-16'] = ('vpb.csv', ('\ufeffVPBank - sao ke tai khoan\r\n' + '\r\n'.join(','.join(map(str, x)) for x in r)).encode('utf-16-le'), dict(nh='VPBank'))
    r = [['Thời gian', 'Số bút toán', 'Nội dung', 'Ghi nợ', 'Ghi có', 'Số dư']] + [['10:23:45 ' + ng(g[0], '%d-%m-%Y'), g[1], g[2], cham(g[4]), cham(g[3]), cham(du)] for g, du in GN]
    L['TPBank, giờ đứng trước ngày, dấu chấm phẩy'] = ('tpb.csv', ('TPBank\n' + '\n'.join(';'.join(x) for x in r)).encode(), dict(nh='TPBank'))
    r = dau_sk('OCB OMNI', '0123400056789') + [['Ngày giao dịch', 'Nội dung', 'PS giảm (Nợ)', 'PS tăng (Có)', 'Số dư']]
    # sang trang: tiêu đề lặp, dòng cộng mang sang
    for i, (g, du) in enumerate(GN):
        if i == 4:
            r += [['', 'Cộng mang sang', p(sum(x[4] for x in GD[:4])), p(sum(x[3] for x in GD[:4])), p(DU[3])], ['Trang 1/2'], ['Ngày giao dịch', 'Nội dung', 'PS giảm (Nợ)', 'PS tăng (Có)', 'Số dư'], ['', 'Số trang trước mang sang', '', '', p(DU[3])]]
        r.append([ng(g[0]), g[2], p(g[4]), p(g[3]), p(du)])
    L['OCB, tiêu đề lặp giữa bảng'] = ('ocb.xlsx', xlsx(r), dict(nh='OCB'))
    r = [['HSBC Bank (Vietnam) Ltd.'], ['Account number: 001-123456-001', '', 'Currency: VND'], ['Date', 'Description', 'Withdrawal', 'Deposit', 'Balance']] + [[ng(g[0], '%d-%b-%y'), g[2], p2(g[4]), p2(g[3]), p2(du) + ' CR'] for g, du in GN]
    L['Ngân hàng nước ngoài, tháng viết chữ'] = ('hsbc.xlsx', xlsx(r), dict(nh='HSBC'))
    r = [['Statement period from 01/01/2026 to 01/31/2026'], ['Transaction Date', 'Details', 'Debit Amount', 'Credit Amount', 'Running Balance']] + [[ng(g[0], '%m/%d/%Y'), g[2], p2(g[4]), p2(g[3]), p2(du)] for g, du in GN]
    L['Ngày kiểu Mỹ, tháng trước'] = ('us.xlsx', xlsx(r), dict())
    r = [['Ngày GD', 'Nội dung', 'Số tiền', 'D/C', 'Số dư']] + [[ng(g[0]), g[2], p(g[3] or g[4]), 'C' if g[3] else 'D', p(du)] for g, du in GN]
    L['Một cột tiền kèm cột D/C'] = ('dc.xlsx', xlsx(r), dict())
    r = [['Ngày GD', 'Nội dung', 'Số tiền', 'Số dư']] + [[ng(g[0]), g[2], p(g[3] or g[4]), p(du)] for g, du in GN]
    L['Một cột tiền không dấu, chiều lấy theo số dư'] = ('kd.xlsx', xlsx(r), dict(dau=1))
    L['Không có tiêu đề'] = ('kt.xlsx', xlsx([[ng(g[0]), g[1], p(g[4]), p(g[3]), p(du), g[2]] for g, du in GN]), dict())
    r = [['Sổ theo dõi tiền gửi của công ty'], ['Ngày', 'Nội dung', 'Nợ', 'Có', 'Số dư']] + [[ng(g[0]), g[2], p(g[3]), p(g[4]), p(du)] for g, du in GN]
    L['Sổ của công ty, Nợ là tiền vào'] = ('cty.xlsx', xlsx(r), dict(dao=True))
    # hai cột tiền bị đổi chỗ so với tên cột
    r = [['Ngày giao dịch', 'Nội dung', 'Ghi nợ', 'Ghi có', 'Số dư', 'Phí', 'Thuế GTGT']] + [[ng(g[0]), g[2], p(g[4]), p(g[3]), p(du - 11_000 * (i + 1)), '10,000', '1,000'] for i, (g, du) in enumerate(GN)]
    L['Có cột phí, thuế trừ thêm vào số dư'] = ('phi.xlsx', xlsx(r), dict(phi=True))
    L['Thẻ XML có tiền tố'] = ('x.xlsx', tien_to(L['VietinBank, tiêu đề hai thứ tiếng, ô ngày và ô số'][1]), dict(nh='VietinBank'))
    x = '<?xml version="1.0"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="SK"><Table>'
    o = lambda v, k='String': f'<Cell><Data ss:Type="{k}">{v}</Data></Cell>'
    x += '<Row ss:Index="3">' + ''.join(map(o, ('Ngày giao dịch', 'Diễn giải', 'Rút ra', 'Gửi vào', 'Số dư'))) + '</Row>'
    for g, du in GN:
        x += f'<Row>{o(g[0] + "T00:00:00.000", "DateTime")}{o(g[2])}{o(g[4], "Number")}{o(g[3], "Number")}{o(du, "Number")}</Row>'
    L['XML Excel 2003 lưu đuôi .xls'] = ('x2003.xls', (x + '</Table></Worksheet></Workbook>').encode(), dict())
    L['PDF kẻ khung, ô nhiều dòng'] = ('mb.pdf', pdf_khung(), dict(nh='MB Bank', stk='0801000123456', dg=True))
    L['PDF kẻ khung, canh giữa ô'] = ('mb2.pdf', pdf_khung(giua=True), dict(nh='MB Bank', dg=True))
    L['PDF không khung'] = ('acb.pdf', pdf_tron(), dict(nh='ACB', dg=True))
    L['PDF không khung, ngày canh giữa nội dung hai dòng'] = ('acb2.pdf', pdf_tron(True), dict(nh='ACB', dg=True))
    L['PDF in ra từ Excel'] = ('ctg.pdf', soffice('ctg_in.xlsx', xlsx([[None if i == 3 else c for i, c in enumerate(x[:8])] for x in r[:0]] or [['Ngày giao dịch', 'Nội dung', 'Ghi nợ', 'Ghi có', 'Số dư']] + [[ng(g[0]), g[2][:30], p(g[4]), p(g[3]), p(du)] for g, du in GN], them=lambda w, s: [setattr(s.column_dimensions[c], 'width', n) for c, n in zip('ABCDE', (13, 34, 13, 13, 14))]), 'pdf', tmp), dict())
    return L


def khoa_pdf(b, mk, bit, tmp):
    t = pathlib.Path(tmp)
    (t / 'k.pdf').write_bytes(b)
    them = ['--allow-weak-crypto'] if bit < 256 else []
    subprocess.run(['qpdf', *them, '--encrypt', mk, 'chu', str(bit), *(['--use-aes=y'] if bit == 128 else []), '--', str(t / 'k.pdf'), str(t / f'k{bit}.pdf')], check=True)
    return (t / f'k{bit}.pdf').read_bytes()
