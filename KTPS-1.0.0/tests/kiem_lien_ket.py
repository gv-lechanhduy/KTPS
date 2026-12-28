"""Các phân hệ chạy cùng nhau: sản xuất theo đơn và không theo đơn, bán lẻ, nhiều địa điểm, đủ chế độ và cách tính giá, qua hai năm.
Giá thành kỳ vọng tính tay; công ty ngẫu nhiên thì kiểm điều luôn phải đúng. Chạy: python3 kiem_lien_ket.py"""

import os
import random
import sys
from playwright.sync_api import sync_playwright

F = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'KeToanPS.html')
kq = []


def ck(t, ok, ct=''):
    kq.append(bool(ok))
    print(('ĐẠT  ' if ok else 'HỎNG ') + t + ('' if ok else f'\n     phần mềm: {str(ct)[:1200]}'))


MOI = """([J,noi,c])=>{const S=KT.newState();S.accounts=KT.defaultAccounts();Object.assign(S.company,{name:'CÔNG TY A',mst:'0312345678',giamDoc:'Trần An',tinh:'Cần Thơ',fyStart:'2026-01-01',vonDieuLe:1e9,loaiHinh:'TH',ngayDangKy:'2020-01-01'},c);
S.partners=[['K1','KH'],['N1','NCC'],['N2','NCC']].map(x=>({code:x[0],name:x[0],type:x[1],mst:'0301111111'}));S.items=[['VAI','152'],['BUN','1561'],['AO','155'],['QUAN','155']].map(x=>({code:x[0],name:x[0],unit:'cái',tk:x[1]}));S.orders=noi;
S.opening=[{tk:'112',no:2e10,co:0},{tk:'111',no:1e9,co:0},{tk:'4111',no:0,co:2.1e10}];S.journal=J.map((l,i)=>Object.assign({id:'j'+i,dg:'x'},l));KT.setState(S);KT.ui.sub={}}"""
CHAY = '()=>{KT.autoRunAll();return 1}'
CON = "k=>Math.round(KT.compute().bal(k,'2027-12-31'))"
VAO = "()=>Object.fromEntries(KT.compute().lines.filter(l=>/^155/.test(l.no)&&/^154/.test(l.co)).map(l=>[(l.dh||'-')+' '+l.vt,l.amt]))"
GV = "()=>KT.compute().lines.filter(l=>/^632/.test(l.no)&&/^154/.test(l.co)).map(l=>[l.dh||'-',l.amt])"


def d(ct, ng, no, co, st=0, **x):
    return dict(ct=ct, ng=ng, no=no, co=co, st=st, **x)


def ngau_nhien(hat):
    """sản xuất, mua bán, chi phí mỗi tháng trong hai năm, rải ngẫu nhiên cho các địa điểm"""
    R = random.Random(hat)
    J, noi = [], []
    for i, (ld, t) in enumerate([('CH', 'Cần Thơ'), ('CH', 'Vĩnh Long'), ('CNPT', 'Hà Nội'), ('SX', 'Đồng Nai'), ('SX', 'Cần Thơ'), ('VPDD', 'Huế'), ('CT', 'Đà Nẵng')]):
        o = dict(code=f'D{i}', name=f'Nơi {i}', loai='CH', ld=ld, tinh=t)
        if ld in ('CH', 'CNPT') and R.random() < 0.5:
            o.update(gtgt='rieng', tncn='rieng')
        noi.append(o)
    ban = ['D0', 'D1', 'D2', '']
    xuong = ['D3', 'D4', '']
    n = 0
    for y in (2026, 2027):
        for m in range(1, 13):
            n += 1
            ng = lambda k: f'{y}-{m:02d}-{k:02d}'
            q = R.randint(100, 900)
            hd = dict(kh='C26TAA', nhd=ng(2), thue='10')
            J += [
                d(f'N{n}', ng(2), '152', '331', q * 20000, vt='VAI', sl=q, dt='N1'),
                d(f'N{n}', ng(2), '1331', '331', q * 2000, dt='N1', hd=f'V{n}', gt=q * 20000, dh=R.choice(ban), **hd),
            ]
            for x in xuong:
                if R.random() < 0.7:
                    J += [
                        d(f'X{n}{x}', ng(5), '621', '152', vt='VAI', sl=q // 6, dh=x),
                        d(f'L{n}{x}', ng(20), '622', '334', R.randint(1, 9) * 10**6, dh=x),
                        d(f'C{n}{x}', ng(21), '627', '112', R.randint(1, 5) * 10**6 + R.randint(1, 999), dh=R.choice([x, ''])),
                        d(f'T{n}{x}', ng(28), '155', '154', vt='AO', sl=R.randint(20, 60), dh=x),
                        d(f'T{n}{x}', ng(28), '155', '154', vt='QUAN', sl=R.randint(20, 60), dh=x),
                    ]
            for x in ban:
                if R.random() < 0.8:
                    s = R.randint(3, 30) * 10**6
                    J += [
                        d(f'B{n}{x}', ng(28), '131', '5112', s, dt='K1', dh=x, vt='AO', sl=R.randint(1, 8)),
                        d(f'B{n}{x}', ng(28), '131', '33311', s // 10, dt='K1', dh=x, hd=f'{n}{x}', gt=s, **hd),
                        d(f'G{n}{x}', ng(28), '632', '155', vt='AO', sl=R.randint(1, 5), dh=x),
                        d(f'P{n}{x}', ng(18), R.choice(['6411', '6422']), '112', R.randint(1, 20) * 10**5, dh=x),
                    ]
    return J, noi


XET = """()=>{const R=KT.rep,T=KT.tax,out=[],c=KT.compute(),J=c.lines,L=c.last,n=(t,a,b)=>Math.abs(a-b)>2&&out.push(t+': '+a+' / '+b);
const all={};[''].concat(KT.dd.rieng().map(o=>o.code)).forEach(x=>T.vatCua(L+'|'+x).forEach(r=>{const q=all[r.per.key]=all[r.per.key]||{f:r.per.from,t:r.per.to,ra:0,vao:0};q.ra+=r.v[35];q.vao+=r.v[24]}));
for(const k in all){const q=all[k],s=(p,re)=>J.filter(l=>l.date>=q.f&&l.date<=q.t&&re.test(l[p])).reduce((x,l)=>x+l.amt,0);n('GTGT ra '+k,q.ra,s('co',/^3331/));n('GTGT vào '+k,q.vao,s('no',/^133/))}
for(const y of [2026,2027]){const e=y+'-12-31',B={133:'b01a',58:'b01s'}[KT.cheDo(y)]||'b01';n(B+' '+y,R[B](e).diff||0,0);n('B03 '+y,R.b03(y+'-01-01',e).diff,0);
KT.recon(e,y+'-01-01').bad.forEach(x=>out.push(y+' '+x.code+' '+x.name+' '+x.causes));['621','622','627','154','511','632','641','642','911'].forEach(k=>n('dư '+k+' '+y,c.bal(k,e),0))}
const m={};J.forEach(l=>{const k=l.dh||'-';if(/^154/.test(l.no))m[k]=(m[k]||0)+l.amt;if(/^154/.test(l.co)&&(m[k]=(m[k]||0)-l.amt)<-1)out.push('154 âm '+k+' '+l.date)});return out.slice(0,8)}"""
SO = "()=>KT.S.journal.map(l=>[l.ct,KT.d.parse(l.ng),l.no,l.co,l.st,l.dg,l.tag||'',l.dh||''].join('|')).sort().join('\\n')"
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--no-sandbox'])
    g = b.new_page(viewport={'width': 1366, 'height': 850})
    g.set_default_timeout(200000)
    loi = []
    g.on('pageerror', lambda e: loi.append(str(e)))
    g.on('console', lambda m: loi.append(m.text) if m.type == 'error' and 'ERR_' not in m.text else None)
    g.goto(f'file://{F}')
    g.wait_for_timeout(700)
    ev = g.evaluate

    # 1. nhập kho thành phẩm không theo đơn, công ty không khai loại hình sản xuất
    CP = [
        d('A1', '2026-01-02', '152', '112', 20e6, vt='VAI', sl=1000),
        d('A2', '2026-01-05', '621', '152', vt='VAI', sl=300),
        d('A3', '2026-01-20', '622', '334', 3e6),
        d('A4', '2026-01-21', '627', '112', 1e6),
    ]
    TP = [d('A5', '2026-01-28', '155', '154', vt='AO', sl=50), d('A5', '2026-01-28', '155', '154', vt='QUAN', sl=50)]
    for lh in ('TH', 'DV', 'TM', 'SX'):
        ev(MOI, [CP + TP, [], {'loaiHinh': lh}])
        ev(CHAY)
        ck(f'Loại hình {lh}: chi phí 10 triệu vào đúng 100 thành phẩm, 154 hết số dư', [ev(VAO), ev(CON, '154'), ev(GV)] == [{'- AO': 5e6, '- QUAN': 5e6}, 0, []], [ev(VAO), ev(CON, '154'), ev(GV)])
    ev(MOI, [CP, [], {'loaiHinh': 'DV'}])
    ev(CHAY)
    ck('Dịch vụ không nhập kho: chi phí vẫn vào giá vốn', [ev(GV), ev(CON, '154')] == [[['-', 10e6]], 0], ev(GV))
    ev(MOI, [CP + [d('A5', '2026-01-28', '155', '154', 6e6, vt='AO', sl=50)], [], {'loaiHinh': 'DV'}])
    ev(CHAY)
    ck('Nhập kho có ghi sẵn tiền: phần còn lại giữ ở dở dang, không trừ hai lần', [ev(GV), ev(CON, '154')] == [[], 4e6], [ev(GV), ev(CON, '154')])

    # 2. vừa làm theo đơn vừa làm không theo đơn. 621: đơn 2 triệu, ngoài đơn 6 triệu; 622: 2 và 6; 627 chung 4 triệu chia 1:3
    LAN = [
        d('A1', '2026-01-02', '152', '112', 20e6, vt='VAI', sl=1000),
        d('A2', '2026-01-05', '621', '152', 2e6, vt='VAI', sl=100, dh='L1'),
        d('A2', '2026-01-05', '621', '152', 6e6, vt='VAI', sl=300),
        d('A3', '2026-01-20', '622', '334', 2e6, dh='L1'),
        d('A3', '2026-01-20', '622', '334', 6e6),
        d('A4', '2026-01-21', '627', '112', 4e6),
        d('A5', '2026-01-28', '155', '154', vt='AO', sl=10, dh='L1'),
        d('A5', '2026-01-28', '155', '154', vt='QUAN', sl=10),
    ]
    L1 = [{'code': 'L1', 'name': 'Lô 1', 'loai': 'SX'}]
    ev(MOI, [LAN, L1, {'loaiHinh': 'SX'}])
    ev(CHAY)
    ck('Lô 1 nhận 5 triệu, thành phẩm không theo đơn nhận 15 triệu', [ev(VAO), ev(CON, '154')] == [{'L1 AO': 5e6, '- QUAN': 15e6}, 0], ev(VAO))
    ev("()=>{KT.ui.per={k:'month',y:2026,m:1,q:1};KT.ui.go('don');KT.ui.sub.don38=Object.assign({},KT.ui.sub.don38,{tab:'chia'})}")
    ev("()=>{const n=[...document.querySelectorAll('#page button')].find(x=>/^Chia chi phí chung/.test(x.innerText));n&&n.click()}")
    g.wait_for_timeout(200)
    ck('Màn chia chi phí chung nêu phần không theo đơn', 'Thành phẩm không theo đơn' in g.inner_text('#page'), g.inner_text('#page')[:600])

    # 3. đơn dịch vụ có doanh thu và cũng nhập kho thành phẩm
    ev(MOI, [[*[dict(x, dh='Q1') for x in CP + TP], d('A6', '2026-01-29', '131', '5111', 30e6, dt='K1', dh='Q1')], [{'code': 'Q1', 'name': 'Quán 1', 'loai': 'CH', 'ld': 'CH'}], {}])
    ev(CHAY)
    ck('Cửa hàng tự làm hàng: chi phí vào thành phẩm, không ghi thêm giá vốn', [ev(GV), ev(CON, '154')] == [[], 0], [ev(GV), ev(CON, '154'), ev(VAO)])

    # 4. chia cho ba đơn không lệch một đồng
    BA = [d(f'B{i}', '2026-01-10', '622', '334', 1e6, dh=f'L{i}') for i in (1, 2, 3)] + [d('B9', '2026-01-11', '627', '112', 1000001)]
    ev(MOI, [BA, [{'code': f'L{i}', 'name': f'Lô {i}', 'loai': 'SX'} for i in (1, 2, 3)], {'loaiHinh': 'SX'}])
    ev(CHAY)
    ck('Chia 1.000.001 đồng cho ba đơn: 627 về 0, 154 đủ', [ev(CON, '627'), ev(CON, '154')] == [0, 4000001], [ev(CON, '627'), ev(CON, '154')])

    # 5. công ty ngẫu nhiên, mỗi công ty một tổ hợp cách làm
    for h, c in enumerate(
        [
            {'cheDo': {'2020': '99'}, 'phuongPhapGia': 'bqgq', 'kyGTGT': 'quy', 'chiaChung': 'tt'},
            {'cheDo': {'2020': '133'}, 'phuongPhapGia': 'fifo', 'kyGTGT': 'thang', 'chiaChung': 'nc', 'kyKC': 'quy', 'loaiHinh': 'SX'},
            {'cheDo': {'2020': '58'}, 'phuongPhapGia': 'bqdd', 'kyGTGT': 'quy', 'chiaChung': 'deu', 'kyKC': 'nam', 'loaiHinh': 'TM'},
            {'cheDo': {'2020': '99'}, 'phuongPhapGia': 'fifo', 'kyGTGT': 'thang', 'chiaChung': 'dt', 'kySX': 'quy', 'loaiHinh': 'DV'},
        ],
        1,
    ):
        J, noi = ngau_nhien(h)
        ev(MOI, [J, noi, c])
        ev(CHAY)
        ten = f'Công ty {h}, Thông tư {c["cheDo"]["2020"]}, {c["phuongPhapGia"]}'
        r = ev(XET)
        ck(f'{ten}: sổ cân, thuế các nơi cộng lại bằng toàn công ty, 154 không âm', not r, r)
        a = ev(SO)
        ck('  chạy lại và nạp lại dữ liệu: sổ giữ nguyên', [ev('()=>KT.autoRunAll().length+KT.autoResync().length'), ev('()=>{KT.setState(JSON.parse(JSON.stringify(KT.S)));return 1}') and ev(SO) == a] == [0, True])
    ck('Không có lỗi JavaScript', not loi, loi[:3])
    b.close()
print(f'{sum(kq)}/{len(kq)} đạt')
sys.exit(0 if all(kq) else 1)
