"""Thử gợi ý tài khoản theo diễn giải (tests/goi-y-dien-giai.txt) và soát định khoản không báo sai trên chứng từ do chính các mẫu lập ra. Chạy: python3 kiem_goi_y.py"""

import os
import re
import sys
from playwright.sync_api import sync_playwright

O = os.path.dirname(os.path.abspath(__file__))
F = os.path.join(O, '..', 'KeToanPS.html')
kq = []


def ck(t, ok, ct=''):
    kq.append(bool(ok))
    print(('ĐẠT  ' if ok else 'HỎNG ') + t + ('' if ok else f'\n     phần mềm: {str(ct)[:1500]}'))


MOI = """cty=>{const S=KT.newState();S.accounts=KT.defaultAccounts();Object.assign(S.company,{name:'CÔNG TY TNHH AN PHÚ',mst:'0312345678',loaiHinh:'TH',giamDoc:'Trần An',vonDieuLe:1e9},cty||{});
S.partners=[{code:'KH1',name:'Khách một',type:'KH',mst:'0301111111'},{code:'NCC1',name:'Nhà cung cấp một',type:'NCC',mst:'0302222222'},{code:'NV1',name:'Lê Thị Hoa',type:'NV'},{code:'CSH1',name:'Trần An',type:'CSH',vonCK:1e9}];
S.items=[{code:'MA',name:'Máy ảnh',unit:'cái',tk:'156',giaBan:5e6,giaMua:4e6,thue:'8'}];S.opening=[{tk:'1111',no:3e8,co:0},{tk:'1121',no:9e8,co:0},{tk:'156',vt:'MA',sl:100,no:4e8,co:0},{tk:'131',dt:'KH1',no:2e8,co:0},{tk:'331',dt:'NCC1',no:0,co:2e8},{tk:'4111',dt:'CSH1',no:0,co:1e9},{tk:'4212',no:0,co:6e8}];KT.setState(S);KT.touch(true)}"""
SO = "([dg,st])=>{const s=KT.sugAcc({ng:'2026-03-01',dg,st,no:'',co:''});return s&&!s.skip?[s.no,s.co]:null}"
SK = "([dg,dir,dt])=>{const s=KT.imp.suggest({ng:'2026-03-01',dg,dir,dt:'',st:1e6},{tk:'1121'});return [s.du,s.dt]}"
# lập đủ các mẫu bút toán, mỗi mẫu với từng lựa chọn, rồi đọc cảnh báo định khoản (D35 là nhắc thật: bán hàng mà chọn không ghi giá vốn)
MAU = """()=>{const ra=[],GOC=JSON.stringify(KT.S);KT.TPL.filter(t=>!/^(dau_ky|but_toan)$/.test(t.id)).forEach(t=>{const chon=t.fields.filter(x=>x.type==='select'&&x.opts.length>1&&!/^(thue|tt|kho)$/.test(x.k)).slice(0,2);
let bo=[{}];chon.forEach(x=>{bo=bo.flatMap(o=>x.opts.slice(0,7).map(v=>({...o,[x.k]:v[0]})))});bo.slice(0,14).forEach(o=>{KT.setState(JSON.parse(GOC));const f={};
t.fields.forEach(x=>{f[x.k]=typeof x.def==='function'?x.def():x.def!=null?x.def:'';if((f[x.k]===''||f[x.k]==null)&&x.k!=='thue')f[x.k]=x.type==='num'?(x.k==='sl'?2:4e6):x.type==='date'?'2026-03-10':x.type==='item'?'MA':x.type==='select'?(x.opts[0]||[''])[0]:x.type==='acc'?'6427':x.type==='order'||x.type==='partner'?'':'x';
if(x.type==='partner')f[x.k]=/nhân viên|người/i.test(x.t)?'NV1':/cung cấp|bán/i.test(x.t)||/mua|chi|ncc|phi|thue|khoan|nha_thau/.test(t.id)?'NCC1':/thành viên|góp|chủ/i.test(x.t)?'CSH1':'KH1'});
Object.assign(f,o,{ng:'2026-03-10'});f.dg=(!f.dg||f.dg==='x'?t.name:f.dg)+' '+chon.map(c=>(c.opts.find(v=>v[0]===f[c.k])||[])[1]).join(' ');let ls=[];try{ls=KT.tplBuild(t.id,f,'CT01')||[]}catch(e){return}
KT.S.journal=ls.map((l,i)=>({...l,id:'x'+i}));KT.touch(true);KT.audit().filter(i=>/^D(?!35)/.test(i.code)&&i.sev!=='info').forEach(i=>ra.push(t.id+' '+JSON.stringify(o)+' '+i.code+' '+i.msg.slice(0,140)))})});KT.setState(JSON.parse(GOC));KT.touch(true);return [KT.TPL.length,ra]}"""
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--no-sandbox'])
    g = b.new_page(viewport={'width': 1366, 'height': 850})
    loi = []
    g.on('pageerror', lambda e: loi.append(str(e)))
    g.goto(f'file://{F}')
    g.wait_for_timeout(700)
    ev = g.evaluate
    ev(MOI, {})
    sai = {'': [], 'thu': [], 'chi': []}
    dem = {'': 0, 'thu': 0, 'chi': 0}
    for dong in open(os.path.join(O, 'goi-y-dien-giai.txt'), encoding='utf-8'):
        if dong.startswith('#') or not dong.strip():
            continue
        huong, dg, dung = dong.rstrip('\n').split('|')
        dem[huong] += 1
        if huong:
            r = ev(SK, [dg, 'in' if huong == 'thu' else 'out', ''])
            ok = any(str(r[0]).startswith(x) for x in dung.split(';'))
        else:
            m = re.search(r'(\d+) triệu', dg)
            r = ev(SO, [dg, int(m[1]) * 1e6 if m else 1e6])
            ok = bool(r) and any(r[0].startswith(x.split('/')[0]) and r[1].startswith(x.split('/')[1]) for x in dung.split(';'))
        if not ok:
            sai[huong].append((dg, r, dung))
    ck(f'{dem[""]} diễn giải hay gặp ở Sổ PS: gợi ý đúng cặp tài khoản', dem[''] > 150 and not sai[''], sai[''])
    ck(f'{dem["chi"]} dòng tiền ra trên sao kê: đúng tài khoản đối ứng', dem['chi'] > 25 and not sai['chi'], sai['chi'])
    ck(f'{dem["thu"]} dòng tiền vào trên sao kê: đúng tài khoản đối ứng', dem['thu'] > 20 and not sai['thu'], sai['thu'])

    ck('Sao kê có tên khách, nhà cung cấp trong danh mục: đúng công nợ', [ev(SK, ['KHACH MOT chuyen tien', 'in', '']), ev(SK, ['Tra NHA CUNG CAP MOT', 'out', ''])] == [['131', 'KH1'], ['331', 'NCC1']])
    r = [ev(SK, ['Tra luong LE THI HOA', 'out', '']), ev(SK, ['Tam ung LE THI HOA', 'out', '']), ev(SK, ['TRAN AN gop von', 'in', ''])]
    ck('  tên nhân viên, chủ sở hữu: theo việc (lương, tạm ứng, góp vốn), không ghi thành công nợ người bán', r == [['334', 'NV1'], ['141', 'NV1'], ['4111', 'CSH1']], r)
    r = [ev(SO, ['Mua laptop cho giám đốc', 25e6]), ev(SO, ['Mua laptop cho giám đốc', 45e6])]
    ck('Đồ dùng dưới 30 triệu đưa vào 242, từ 30 triệu là tài sản cố định', r == [['242', '1111'], ['2114', '1111']] or [x[0] for x in r] == ['242', '2114'], r)
    ck('Diễn giải nói mua chịu: đối ứng 331', ev(SO, ['Mua văn phòng phẩm chưa thanh toán', 1e6])[1] == '331')
    ev("()=>{KT.S.journal.push({id:'h1',ct:'A',ng:'2026-01-05',dg:'Tiền thuê văn phòng',no:'6428',co:'1121',st:1e6},{id:'h2',ct:'B',ng:'2026-02-05',dg:'Tiền thuê văn phòng',no:'6428',co:'1121',st:1e6});KT.touch(true)}")
    ck('Cách bạn đã ghi trước đó vẫn được ưu tiên', ev(SO, ['Tiền thuê văn phòng', 1e6]) == ['6428', '1121'], ev(SO, ['Tiền thuê văn phòng', 1e6]))

    for cty in ({}, {'ppNamGTGT': {'2026': 'trucTiep'}}, {'cheDo': {'2026': '133'}}, {'cheDo': {'2026': '58'}, 'pp58': '6'}):
        ev(MOI, cty)
        n, ra = ev(MAU)
        ck(f'{n} mẫu bút toán, mọi lựa chọn, {cty or "Thông tư 99"}: không cảnh báo định khoản sai', n > 40 and not ra, '\n     '.join(ra[:12]))
    ev(MOI, {'cheDo': {'2026': '133'}})
    r = [ev(SO, ['Xuất nguyên vật liệu cho sản xuất', 1e6]), ev(SO, ['Lương công nhân sản xuất', 1e6])]
    ck('Thông tư 133: chi phí sản xuất ghi thẳng 154', r == [['154', '152'], ['154', '334']], r)
    ev(MOI, {})
    r = ev("()=>{KT.S.journal=[{id:'a',ct:'1',ng:'2026-03-01',dg:'Mua văn phòng phẩm',no:'511',co:'1111',st:1e6},{id:'b',ct:'2',ng:'2026-03-02',dg:'Khấu hao tài sản cố định',no:'6424',co:'156',st:1e6},{id:'c',ct:'3',ng:'2026-03-03',dg:'Bán hàng thu tiền mặt',no:'5111',co:'1111',st:1e6}];KT.touch(true);return ['a','b','c'].map(i=>KT.audit().some(x=>x.id===i&&/^D/.test(x.code)&&x.sev!=='info'))}")
    ck('Định khoản sai thật thì vẫn báo', r == [True, True, True], r)
    ck('Không có lỗi JavaScript', not loi, loi[:4])
    b.close()
print(f'\n{sum(kq)}/{len(kq)} đạt')
sys.exit(0 if all(kq) else 1)
