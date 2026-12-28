// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== NGHIỆP VỤ: khai báo ban đầu (chỉ tính và ghi dữ liệu, không có giao diện) =====
   KT.khai.buoc()            chín bước, mỗi bước: đã xong chưa, còn thiếu gì, lấy được gì từ Sổ PS
   KT.khai.docDK(chữ)        đọc giấy chứng nhận đăng ký doanh nghiệp dán vào
   KT.khai.docBang(loại, bảng)  đọc danh sách nhân viên, đối tượng, hàng, tài sản dán từ Excel
   KT.khai.nhan(loại, ds)    đưa danh sách vào danh mục: trùng thì điền ô trống, khác số thì trả về để người dùng chọn
   KT.khai.dkSuy()           số dư đầu kỳ suy từ danh mục tài sản, chi phí chờ phân bổ */
(function (G) {
  'use strict';
  const KT = G.KT,
    D = KT.d,
    A = KT.auto,
    S = () => KT.S,
    f = KT.f,
    num = KT.num,
    rnd = KT.rnd,
    nz = KT.imp.norm,
    TR = KT.trung,
    DK = KT.dk,
    KH = (KT.khai = {});
  const co = () => S().company,
    fy = () => co().fyStart || '2026-01-01',
    trong = v => v == null || String(v).trim() === '' || v === 0,
    khong = k => !!(TR.nho().khong || {})[k];
  KH.TEN_MAU = /TNHH ABC$/;
  const coTen = () => !trong(co().name) && !KH.TEN_MAU.test(co().name);
  KH.hkd = () => KT.cheDo(+fy().slice(0, 4)) === '152';
  /** sổ chưa có gì: chưa khai công ty, chưa có bút toán, chưa có số dư */
  KH.moiTinh = () => !coTen() && !co().mst && !S().journal.length && !S().opening.length;
  /** công ty thành lập trong năm ghi sổ, hoặc người dùng nói là mới */
  KH.moi = () => {
    const n = D.parse(co().ngayDangKy) || '';
    return !!(KT.ls.dl().bo.moi || (n && n >= fy()));
  };

  /* ================= 1. KIỂM SỐ ĐỊNH DANH ================= */
  /** mã số thuế: 10 số có số kiểm tra, 13 số là đơn vị phụ thuộc, 12 số là số định danh cá nhân. Trả về lời báo, '' nếu đúng */
  KH.mstSai = v => {
    const s = String(v || '').replace(/[\s-]/g, '');
    if (!s) return '';
    if (/^\d{12}$/.test(s)) return '';
    if (!/^\d{10}(\d{3})?$/.test(s)) return 'Mã số thuế có 10 hoặc 13 số; cá nhân, hộ kinh doanh dùng 12 số định danh';
    const t = [31, 29, 23, 19, 17, 13, 7, 5, 3].reduce((q, w, i) => q + w * +s[i], 0);
    return 10 - (t % 11) === +s[9] ? '' : 'Mã số thuế này gõ sai số nào đó (số cuối không khớp)';
  };
  KH.cccdSai = v => (!v || /^\d{12}$/.test(String(v).replace(/\s/g, '')) ? '' : 'Số căn cước có 12 số');

  /* ================= 2. ĐỌC GIẤY ĐĂNG KÝ DOANH NGHIỆP ================= */
  const LOAI_DN = [
    [/mot thanh vien/, 'mtv_cn'],
    [/hai thanh vien/, 'htv'],
    [/co phan/, 'cp'],
    [/doanh nghiep tu nhan/, 'dntn'],
  ];
  KH.docDK = txt => {
    const t = String(txt || '').replace(/\r/g, ''),
      n = nz(t),
      r = {},
      lay = re => {
        const m = re.exec(t);
        return m
          ? m[1]
              .trim()
              .replace(/\s+/g, ' ')
              .replace(/[.;,]$/, '')
          : '';
      };
    const mst = /(?:mã số (?:doanh nghiệp|thuế|hộ kinh doanh)[^\d\n]{0,20})(\d{10}(?:-\d{3})?|\d{12})/i.exec(t);
    if (mst) r.mst = mst[1];
    r.name =
      lay(/tên (?:công ty|doanh nghiệp|hộ kinh doanh)[^:\n]*(?:tiếng việt)?[^:\n]*:\s*([^\n]+)/i) ||
      lay(/^\s*((?:CÔNG TY|DOANH NGHIỆP TƯ NHÂN|HỘ KINH DOANH)[^\n]{3,})$/m);
    r.address = lay(/địa chỉ (?:trụ sở(?: chính)?|kinh doanh|địa điểm)[^:\n]*:?\s*\n?\s*([^\n]{8,})/i);
    const von = /vốn (?:điều lệ|đầu tư|kinh doanh)[^\d\n]{0,30}([\d.,]{6,})/i.exec(t);
    if (von) r.vonDieuLe = num(von[1].replace(/[.,]$/, ''));
    const ng = /đăng ký lần đầu[^\d\n]{0,20}ngày\s*(\d{1,2})\s*tháng\s*(\d{1,2})\s*năm\s*(\d{4})/i.exec(t);
    if (ng) r.ngayDangKy = D.iso(+ng[3], +ng[2], +ng[1]);
    r.dienThoai = lay(/(?:điện thoại|đt)[^:\n]*:\s*([\d .+()-]{8,18})/i);
    r.email = lay(/e-?mail[^:\n]*:\s*(\S+@\S+)/i);
    const l = LOAI_DN.find(x => x[0].test(n));
    if (l) r.loaiDN = l[1];
    /* người đại diện đứng sau mục “Người đại diện”; chủ sở hữu đứng trước đó */
    const i = t.search(/người đại diện/i),
      nguoi = s => {
        const m = /họ(?:,? chữ đệm)?(?: và)? tên[^:\n]*:\s*([^\n]+?)(?:\s{2,}|\s+giới tính|\n|$)/i.exec(s);
        return m ? m[1].trim() : '';
      };
    r.giamDoc = nguoi(i >= 0 ? t.slice(i) : t);
    const chu = i > 0 ? nguoi(t.slice(0, i)) : '';
    if (chu || (r.giamDoc && r.loaiDN === 'mtv_cn')) r.chu = chu || r.giamDoc;
    const cc = /(?:số giấy tờ[^\d\n]*|căn cước[^\d\n]*)(\d{12})/i.exec(i >= 0 ? t.slice(i) : t);
    if (cc) r.ddCCCD = cc[1];
    Object.keys(r).forEach(k => trong(r[k]) && delete r[k]);
    return r;
  };
  KH.NHAN_CTY = {
    name: 'Tên',
    mst: 'Mã số thuế',
    address: 'Địa chỉ',
    vonDieuLe: 'Vốn điều lệ',
    ngayDangKy: 'Ngày cấp lần đầu',
    dienThoai: 'Điện thoại',
    email: 'Email',
    loaiDN: 'Loại hình',
    giamDoc: 'Người đại diện',
  };
  const HIEN = { vonDieuLe: f, ngayDangKy: D.fmt, loaiDN: v => (KT.ky.LOAI.find(x => x[0] === v) || ['', v])[1] };
  KH.hienCty = (k, v) => (HIEN[k] ? HIEN[k](v) : String(v));
  /** ghi thông tin đọc được: ô trống thì điền; ô đã có mà khác thì trả về [{ k, cu, moi }] để hỏi */
  KH.nhanDK = r => {
    const c = co(),
      khac = [];
    let n = 0;
    Object.keys(KH.NHAN_CTY).forEach(k => {
      if (r[k] == null) return;
      const cu = k === 'name' && !coTen() ? '' : c[k];
      if (trong(cu)) {
        c[k] = r[k];
        n++;
      } else if (nz(String(cu)) !== nz(String(r[k]))) khac.push({ k, cu, moi: r[k] });
    });
    if (r.chu) KH.themChu(r.chu, { cccd: r.chu === r.giamDoc ? r.ddCCCD : '', vonCK: r.loaiDN === 'mtv_cn' ? r.vonDieuLe : 0 });
    return { n, khac };
  };

  /* ================= 3. THÊM TỪNG HỒ SƠ ================= */
  const TIEN_TO = { nv: 'NV', KH: 'KH', NCC: 'NCC', CSH: 'CSH', KHAC: 'DT', vt: 'HH', ts: 'TS', cp: 'CP' };
  KH.maMoi = (kho, dau) => {
    const co1 = new Set(
      S()
        .partners.concat(S().employees, S().items, S().assets, S().prepaids)
        .map(x => x.code),
    );
    let i = 1,
      c;
    do {
      c = dau + String(i++).padStart(3, '0');
    } while (co1.has(c));
    return c;
  };
  const DOI_TUONG = () => ({
    code: '',
    name: '',
    type: 'KH',
    mst: '',
    address: '',
    phone: '',
    lienHe: '',
    email: '',
    stk: '',
    nganHang: '',
    dieuKhoan: 0,
    hanMuc: 0,
    nhom: '',
  });
  const MAU = {
    nv: () => ({
      code: '',
      name: '',
      chucDanh: '',
      cccd: '',
      mst: '',
      soBHXH: '',
      vao: fy(),
      luongCB: 0,
      phuCap: 0,
      anTrua: 0,
      luongDongBH: 0,
      tkChiPhi: '642',
      thueKieu: 'luytien',
      npt: [],
    }),
    dt: DOI_TUONG,
    vt: () => ({
      code: '',
      name: '',
      unit: '',
      tk: '156',
      loai: 'HH',
      nhom: '',
      tkDT: '5111',
      thue: '10',
      giaMua: 0,
      giaBan: 0,
      tonMin: 0,
    }),
    ts: () => ({ code: '', name: '', nhom: '211', nguyenGia: 0, thang: 60, batDau: fy(), tkChiPhi: '642' }),
    cp: () => ({ code: '', name: '', gia: 0, thang: 12, tu: fy(), tkChiPhi: '642' }),
  };
  KH.KHO = { nv: 'employees', dt: 'partners', vt: 'items', ts: 'assets', cp: 'prepaids' };
  KH.them = (loai, x) => {
    const r = Object.assign(MAU[loai](), x);
    if (!r.code) r.code = KH.maMoi(KH.KHO[loai], TIEN_TO[loai === 'dt' ? r.type : loai] || 'DT');
    S()[KH.KHO[loai]].push(r);
    return r;
  };
  KH.themChu = (ten, x) => {
    const p = TR.tim(
      { name: ten, cccd: (x || {}).cccd },
      S().partners.filter(q => q.type === 'CSH'),
    );
    if (!p) return KH.them('dt', Object.assign({ name: ten, type: 'CSH', vonCK: 0 }, x));
    Object.keys(x || {}).forEach(k => trong(p[k]) && (p[k] = x[k]));
    return p;
  };
  /** ghi một lần góp vốn. Sổ PS đã có dòng góp cùng số tiền trong mười ngày thì chỉ gắn người, không ghi thêm */
  KH.gopVon = (code, ng, tien, tk) => {
    const a = rnd(num(tien)),
      p = S().partners.find(x => x.code === code);
    if (!(a > 0) || !D.parse(ng) || !p) return { loi: 'Cần số tiền và ngày góp' };
    ng = D.parse(ng);
    const cu = S().journal.find(
      l =>
        /^411/.test(l.co || '') &&
        Math.abs(num(l.st) - a) < 1 &&
        Math.abs(D.diff(ng, D.parse(l.ng) || '1900-01-01')) <= 10 &&
        [l.dc || l.dt || code].includes(code),
    );
    if (cu) {
      cu.dc = code;
      return { trung: cu };
    }
    const ls = KT.tplBuild('gop_von', { ng, dt: code, tien: a, tk: tk || '112', dg: 'Góp vốn điều lệ – ' + p.name });
    ls.forEach(l => {
      l.id = KT.newId();
      S().journal.push(l);
    });
    return { n: ls.length };
  };
  /** thêm tài khoản ngân hàng. Ngân hàng đầu tiên dùng luôn 1121; thêm ngân hàng thứ hai thì tách 11211, 11212 và chuyển số đã ghi theo */
  KH.themNH = x => {
    const me = KT.acc.has('1121') ? '1121' : '112',
      L = TR.nganHang(),
      cu = x.stk && L.find(a => String(a.stk).replace(/\D/g, '') === String(x.stk).replace(/\D/g, ''));
    if (cu) return cu;
    const dat = a => Object.assign(a, { nh: x.nh, stk: x.stk || '', cn: x.cn || '' }),
      moi = () => {
        let i = 1;
        while (KT.acc.has(me + i)) i++;
        const a = dat({ code: me + i, name: 'Tiền gửi ' + x.nh, type: 'A' });
        S().accounts.push(a);
        S().accounts.sort((p, q) => (p.code < q.code ? -1 : 1));
        return a;
      },
      goc = S().accounts.find(a => a.code === me);
    if (!L.length && goc && !KT.acc.hasChildren(me)) return dat(goc);
    if (goc && goc.nh) {
      /* tách ngân hàng đang dùng chung tài khoản mẹ ra tài khoản riêng */
      const g = { nh: goc.nh, stk: goc.stk, cn: goc.cn };
      ['nh', 'stk', 'cn'].forEach(k => delete goc[k]);
      const t = x;
      x = g;
      const a = moi();
      x = t;
      KT.touch(true);
      TR.doiTK(me, a.code);
    }
    const a = moi();
    KT.touch(true);
    return a;
  };
  /** số dư đầu kỳ của một tài khoản, ghi thẳng số mới */
  KH.datDau = (tk, dt, v) => {
    const o = S().opening.filter(x => x.tk === tk && (x.dt || '') === (dt || '') && !x.vt);
    TR.congDau(tk, dt, v - rnd(o.reduce((s, x) => s + num(x.no) - num(x.co), 0)));
    S().opening = S().opening.filter(x => !(x.tk === tk && (x.dt || '') === (dt || '') && !x.vt && !num(x.no) && !num(x.co)));
  };
  KH.dau = (tk, dt) =>
    rnd(
      S()
        .opening.filter(o => String(o.tk).startsWith(tk) && (dt == null || (o.dt || '') === dt))
        .reduce((s, o) => s + num(o.no) - num(o.co), 0),
    );

  /* ================= 4. ĐỌC DANH SÁCH DÁN TỪ EXCEL ================= */
  const TIEN = 'tien',
    NGAY = 'ngay',
    COT = {
      nv: [
        ['name', /^(ho (va )?ten|ten nhan vien|nhan vien|ten)$/],
        ['code', /^ma( nv| nhan vien| so)?$/],
        ['chucDanh', /chuc (danh|vu)|vi tri/],
        ['boPhan', /bo phan|phong/],
        ['cccd', /cccd|can cuoc|cmnd|dinh danh/],
        ['mst', /mst|ma so thue/],
        ['soBHXH', /so (so )?bhxh|ma (so )?bhxh|so bao hiem/],
        ['ngaySinh', /ngay sinh|sinh ngay/, NGAY],
        ['gioiTinh', /gioi tinh/],
        ['cuTru', /dia chi|cu tru|cho o/],
        ['vao', /vao lam|ngay vao|bat dau|ngay nhan viec/, NGAY],
        ['loaiHD', /loai (hop dong|hd)/],
        ['soHD', /so (hop dong|hd)/],
        ['ngayHD', /ngay ky/, NGAY],
        ['hanHD', /het han|den ngay/, NGAY],
        ['luongDongBH', /(luong|muc) dong|dong bh/, TIEN],
        ['luongCB', /luong/, TIEN],
        ['phuCap', /phu cap/, TIEN],
        ['stk', /so tai khoan|stk/],
        ['nganHang', /ngan hang/],
        ['phone', /dien thoai|sdt/],
      ],
      dt: [
        ['name', /^(ten.*|khach hang|nha cung cap|don vi|doi tuong)$/],
        ['code', /^ma( kh| ncc| khach.*| nha.*| doi tuong| so)?$/],
        ['mst', /mst|ma so thue/],
        ['cccd', /cccd|can cuoc/],
        ['type', /^(loai|phan loai|nhom)$/],
        ['address', /dia chi/],
        ['phone', /dien thoai|sdt/],
        ['email', /email|thu dien tu/],
        ['lienHe', /lien he/],
        ['stk', /so tai khoan|stk/],
        ['nganHang', /ngan hang/],
        ['duCo', /(phai tra|du co|minh no|no ncc)/, TIEN],
        ['duNo', /(phai thu|du no|con no|khach no|cong no)/, TIEN],
      ],
      vt: [
        ['name', /^ten.*|^(hang hoa|mat hang|vat tu)$/],
        ['code', /^ma.*/],
        ['unit', /dvt|don vi/],
        ['loai', /^(loai|nhom)/],
        ['tk', /^tk|tai khoan/],
        ['sl', /so luong|ton dau|^ton$|^sl$/, TIEN],
        ['gt', /gia tri|thanh tien/, TIEN],
        ['giaBan', /gia ban/, TIEN],
        ['giaMua', /gia (mua|nhap|von)|don gia/, TIEN],
      ],
      ts: [
        ['name', /^ten.*|^(tai san)$/],
        ['code', /^ma.*/],
        ['nguyenGia', /nguyen gia|gia tri|gia mua/, TIEN],
        ['hm', /hao mon|da khau hao/, TIEN],
        ['batDau', /ngay/, NGAY],
        ['nam', /so nam|\(nam\)/, TIEN],
        ['thang', /thang|thoi gian/, TIEN],
        ['tkChiPhi', /tk|bo phan/],
      ],
    };
  KH.TIEU_DE = {
    nv: [
      'Họ và tên',
      'Chức danh',
      'CCCD',
      'Ngày sinh',
      'Giới tính',
      'Địa chỉ',
      'MST',
      'Số sổ BHXH',
      'Ngày vào làm',
      'Loại hợp đồng',
      'Số hợp đồng',
      'Lương cơ bản',
      'Lương đóng BH',
    ],
    dt: ['Tên', 'Loại', 'MST', 'Địa chỉ', 'Điện thoại', 'Email', 'Phải thu', 'Phải trả'],
    vt: ['Tên hàng', 'Mã', 'ĐVT', 'Loại', 'Số lượng tồn', 'Giá trị tồn', 'Giá mua', 'Giá bán'],
    ts: ['Tên tài sản', 'Nguyên giá', 'Ngày đưa vào dùng', 'Số tháng', 'Đã khấu hao'],
  };
  const chinhGia = (loai, k, kieu, v) => {
    v = String(v == null ? '' : v).trim();
    if (!v) return '';
    if (kieu === TIEN) return num(v);
    if (kieu === NGAY) return D.parse(v) || '';
    const t = nz(v);
    if (k === 'gioiTinh') return /^nu/.test(t) ? 'Nữ' : /^nam/.test(t) ? 'Nam' : '';
    if (k === 'loaiHD')
      return /khong xac dinh|kxd/.test(t)
        ? 'kxd'
        : /thu viec/.test(t)
          ? 'thuviec'
          : /thoi vu|duoi 1 thang/.test(t)
            ? 'thoivu'
            : /xac dinh|\d+ (thang|nam)/.test(t)
              ? 'xd'
              : '';
    if (loai === 'dt' && k === 'type')
      return /ncc|cung cap|ban/.test(t) ? 'NCC' : /kh|mua/.test(t) ? 'KH' : /chu|gop|co dong/.test(t) ? 'CSH' : 'KHAC';
    if (loai === 'vt' && k === 'loai')
      return /nguyen|vat lieu|nvl/.test(t)
        ? 'NVL'
        : /cong cu|ccdc|dung cu/.test(t)
          ? 'CCDC'
          : /thanh pham/.test(t)
            ? 'TP'
            : /dich vu/.test(t)
              ? 'DV'
              : 'HH';
    if (/^(cccd|mst|soBHXH|stk|phone)$/.test(k)) return v.replace(/^'/, '').replace(/\s+/g, k === 'phone' ? ' ' : '');
    return v;
  };
  /** Excel hay làm mất số 0 đứng đầu của căn cước, mã số thuế, sổ BHXH */
  const them0 = (k, v) => {
    const n = { cccd: 12, soBHXH: 10 }[k];
    if (n && /^\d+$/.test(v) && v.length < n && v.length >= n - 3) return v.padStart(n, '0');
    return k === 'mst' && /^\d{9}$/.test(v) ? '0' + v : v;
  };
  /** bảng (mảng dòng, mỗi dòng là mảng ô) → { ds: [hồ sơ], cot: [tên trường của từng cột], loi } */
  KH.docBang = (loai, rows) => {
    const B = rows.filter(r => r.some(c => String(c || '').trim()));
    if (!B.length) return { ds: [], cot: [], loi: 'Chưa có dòng nào' };
    let dong = -1,
      cot = [];
    for (let i = 0; i < Math.min(8, B.length) && dong < 0; i++) {
      const da = new Set(),
        c = B[i].map(x => {
          const t = nz(x)
              .replace(/[^a-z0-9() ]/g, ' ')
              .replace(/ +/g, ' ')
              .trim(),
            h = t && COT[loai].find(q => !da.has(q[0]) && q[1].test(t));
          if (h) da.add(h[0]);
          return h || null;
        });
      if (da.has('name') && (da.size > 1 || B[i].length === 1)) {
        dong = i;
        cot = c;
      }
    }
    if (dong < 0) {
      if (B[0].length > 1) return { ds: [], cot: [], loi: 'Không thấy dòng tiêu đề. Bảng cần có cột “' + KH.TIEU_DE[loai][0] + '”.' };
      cot = [COT[loai][0]]; // chỉ một cột tên
    }
    const ds = B.slice(dong + 1)
      .map(r => {
        const x = {};
        cot.forEach((h, i) => {
          if (!h) return;
          const v = them0(h[0], chinhGia(loai, h[0], h[2], r[i]));
          if (!trong(v)) x[h[0]] = v;
        });
        if (x.nam) {
          x.thang = x.thang || x.nam * 12;
          delete x.nam;
        }
        return x;
      })
      .filter(x => x.name && !/^(tong|cong)( cong)?$/.test(nz(x.name)));
    return { ds, cot: cot.map(h => h && h[0]), loi: ds.length ? '' : 'Không có dòng nào có tên' };
  };
  const DAU_VT = { HH: ['156', '5111'], NVL: ['152', '5111'], CCDC: ['153', '5111'], TP: ['155', '5112'], DV: ['156', '5113'] };
  /** đưa danh sách vào danh mục. Trả về { moi, dien, khac: [{ loai, code, name, k, cu, moi }] } */
  KH.nhan = (loai, ds, macDinh) => {
    const r = { moi: 0, dien: 0, giong: 0, khac: [] };
    ds.forEach(g => {
      const x = Object.assign({}, macDinh, g),
        { duNo, duCo, sl, gt } = x;
      ['duNo', 'duCo', 'sl', 'gt'].forEach(k => delete x[k]);
      const kho = S()[KH.KHO[loai]];
      let p = (x.code && kho.find(q => q.code === x.code)) || null;
      if (!p)
        p =
          loai === 'vt' || loai === 'ts'
            ? kho.find(q => nz(q.name) === nz(x.name) && (loai === 'vt' || !x.nguyenGia || num(q.nguyenGia) === x.nguyenGia))
            : TR.tim(
                x,
                kho.filter(q => loai !== 'dt' || !x.type || q.type === x.type || q.type === 'KHAC'),
              );
      if (!p) {
        if (loai === 'vt') {
          const d = DAU_VT[x.loai || 'HH'];
          x.tk = x.tk || d[0];
          x.tkDT = x.tkDT || d[1];
        }
        p = KH.them(loai, x);
        r.moi++;
      } else {
        let n = 0;
        if (loai === 'dt' && p.type === 'KHAC' && x.type) p.type = x.type;
        Object.keys(x).forEach(k => {
          if (k === 'code' || k === 'type' || trong(x[k])) return;
          if (trong(p[k])) {
            p[k] = x[k];
            n++;
          } else if (nz(String(p[k])) !== nz(String(x[k])) && !(k === 'name' && TR.khop(p, x)))
            r.khac.push({ loai, code: p.code, name: p.name, k, cu: p[k], moi: x[k] });
        });
        n ? r.dien++ : r.giong++;
      }
      /* số dư đầu kỳ đi kèm danh sách: chưa khai thì ghi, đã khai khác số thì hỏi */
      const dau = (tk, dt, vt, v, q) => {
        if (!v) return;
        const o = S().opening.find(y => y.tk === tk && (y.dt || '') === dt && (y.vt || '') === vt);
        if (!o) S().opening.push({ tk, dt, vt, sl: q || '', no: v > 0 ? v : 0, co: v < 0 ? -v : 0 });
        else if (Math.abs(num(o.no) - num(o.co) - v) > 1)
          r.khac.push({ loai: 'dk', code: p.code, name: p.name, k: tk, cu: num(o.no) - num(o.co), moi: v, dt, vt });
      };
      dau('131', p.code, '', duNo);
      dau('331', p.code, '', -(duCo || 0));
      if (loai === 'vt') dau(p.tk || '156', '', p.code, gt || (sl && x.giaMua ? rnd(sl * x.giaMua) : 0), sl);
    });
    return r;
  };
  /** nhận số mới cho một chỗ khác nhau của KH.nhan, KH.nhanDK */
  KH.lay = x => {
    if (!x.loai) co()[x.k] = x.moi;
    else if (x.loai === 'dk') {
      const o = S().opening.find(y => y.tk === x.k && (y.dt || '') === x.dt && (y.vt || '') === x.vt);
      if (o) Object.assign(o, { no: x.moi > 0 ? x.moi : 0, co: x.moi < 0 ? -x.moi : 0 });
    } else {
      const p = S()[KH.KHO[x.loai]].find(q => q.code === x.code);
      if (p) p[x.k] = x.moi;
    }
  };

  /* ================= 5. LẤY TỪ SỔ PS ================= */
  KH.tuPS = KT.nho(() => {
    const r = { nv: [], dt: [], ts: [] };
    if (!S().journal.length) return r;
    r.nv = KT.lg.nguoiMoi().filter(x => KT.lg.laNguoi(x.ten));
    const ten = new Set(r.nv.map(x => nz(x.ten)));
    r.dt = KT.dt35().ds.filter(x => x.moi && x.loai !== 'NV' && !ten.has(nz(x.ten)));
    r.ts = KT.ls.taiSan();
    return r;
  });
  KH.layNV = () => {
    const L = KH.tuPS().nv.slice();
    L.forEach(KT.lg.taoNguoi);
    return L.length;
  };
  KH.layDT = () => {
    const L = KH.tuPS().dt.slice();
    KT.dien35({ dt: L });
    return L.length;
  };

  /* ================= 6. SỐ DƯ ĐẦU KỲ SUY TỪ DANH MỤC ================= */
  /** [{ tk, v, cu, vi }]: nguyên giá, hao mòn, phần chưa phân bổ tính đến đầu kỳ, so với số đang khai */
  KH.dkSuy = () => {
    const d = fy(),
      m = new Map(),
      cong = (tk, v) => v && m.set(tk, (m.get(tk) || 0) + v);
    S()
      .assets.filter(a => a.batDau && a.batDau < d && !(a.thanhLy && a.thanhLy < d))
      .forEach(a => {
        cong(String(a.nhom || '211').slice(0, 3), num(a.nguyenGia));
        cong('214', -A.hmDau(a));
      });
    S()
      .prepaids.filter(p => p.tu && p.tu < d)
      .forEach(p => {
        const n = Math.max(1, +p.thang || 1),
          k = Math.max(0, Math.min(n, D.monthsBetween(D.ym(p.tu), D.ym(d))));
        cong('242', rnd(num(p.gia) - (k >= n ? num(p.gia) : rnd(num(p.gia) / n) * k)));
      });
    const VI = { 211: 'Nguyên giá', 213: 'Nguyên giá', 212: 'Nguyên giá', 214: 'Hao mòn đã trích', 242: 'Phần chưa phân bổ' };
    return [...m].map(([tk, v]) => ({ tk, v: rnd(v), cu: KH.dau(tk), vi: VI[tk] || '' }));
  };
  /** ghi các số suy được vào chỗ chưa khai. Trả về số tài khoản đã ghi */
  KH.ghiSuy = hetCa => {
    let n = 0;
    KH.dkSuy().forEach(x => {
      if (Math.abs(x.v - x.cu) < 1 || (x.cu && !hetCa)) return;
      const tk = x.tk === '214' && KT.acc.has('2141') ? '2141' : x.tk;
      S().opening = S().opening.filter(o => !String(o.tk).startsWith(x.tk));
      TR.congDau(tk, '', x.v);
      n++;
    });
    return n;
  };
  /** đưa phần lệch vào lợi nhuận các năm trước để hai bên bằng nhau */
  KH.can = () => {
    const d = DK.lech(S().opening);
    if (Math.abs(d) < 0.5) return 0;
    TR.congDau(KT.acc.has('4211') ? '4211' : '421', '', -d);
    return d;
  };

  /* ================= 7. CHÍN BƯỚC ================= */
  const nv = () => S().employees.filter(e => !e.tapThe),
    chu = () => S().partners.filter(p => p.type === 'CSH'),
    dt = () => S().partners.filter(p => p.type !== 'CSH');
  const BUOC = [
    [
      'cty',
      'Công ty',
      () => {
        const c = co();
        return [
          !coTen() && 'tên',
          !c.mst && 'mã số thuế',
          !c.address && 'địa chỉ',
          !KH.hkd() && !c.loaiDN && 'loại hình doanh nghiệp',
          !D.parse(c.ngayDangKy) && 'ngày thành lập',
          !c.coQuanThue && 'cơ quan thuế quản lý',
        ];
      },
    ],
    [
      'thue',
      'Thuế, cách ghi sổ',
      () => [
        !(TR.nho().xem || {}).thue && 'xem và xác nhận kỳ khai thuế, vùng lương',
        !KH.hkd() && !KH.moi() && !num(co().doanhThuNamTruoc) && 'doanh thu năm trước',
      ],
    ],
    [
      'von',
      'Chủ sở hữu, người ký',
      () => {
        const c = co(),
          ck = chu().reduce((s, p) => s + num(p.vonCK), 0),
          v = num(c.vonDieuLe);
        return KH.hkd()
          ? [!c.giamDoc && 'tên chủ hộ']
          : [
              !v && 'vốn điều lệ',
              !chu().length && 'người góp vốn',
              v && chu().length && Math.abs(ck - v) > 1 && 'phần vốn từng người (đang cộng ' + (f(ck) || '0') + ')',
              !c.giamDoc && 'người đại diện',
              !c.ktt && !KT.ky.kiem() && 'người phụ trách kế toán',
            ];
      },
    ],
    [
      'nh',
      'Ngân hàng, tiền',
      () => (khong('nh') ? [] : TR.nganHang().length ? [TR.nganHang().some(a => !a.stk) && 'số tài khoản'] : ['tài khoản ngân hàng']),
    ],
    [
      'nv',
      'Nhân sự, lương',
      () => {
        if (khong('nv')) return [];
        const L = nv().filter(e => !e.nghi),
          dem = (k, t) => {
            const n = L.filter(e => trong(e[k])).length;
            return n && t + (L.length > 1 ? ' của ' + n + ' người' : '');
          };
        return L.length ? [dem('cccd', 'số căn cước'), dem('luongCB', 'mức lương'), dem('loaiHD', 'loại hợp đồng')] : ['nhân viên'];
      },
    ],
    [
      'dt',
      'Khách hàng, nhà cung cấp',
      () => {
        const n = dt().filter(p => /^(KH|NCC)$/.test(p.type) && !p.mst && !p.cccd && p.code !== 'KHLE').length;
        return khong('dt') ? [] : dt().length ? [n && 'mã số thuế của ' + n + ' đối tượng'] : ['khách hàng, nhà cung cấp'];
      },
    ],
    [
      'hang',
      'Hàng hóa, tài sản',
      () => [
        !khong('vt') && !S().items.length && 'hàng hóa',
        !khong('ts') && !S().assets.length && !S().prepaids.length && 'tài sản, đồ dùng',
        KH.dkSuy().some(x => Math.abs(x.v - x.cu) > 1) && 'giá trị tài sản khác số dư đầu kỳ',
      ],
    ],
    [
      'dk',
      'Số dư đầu kỳ',
      () => {
        if (KH.moi() && !S().opening.some(o => num(o.no) || num(o.co))) return [];
        const L = S().opening.filter(o => num(o.no) || num(o.co)),
          d = DK.lech(L);
        return [!L.length && 'số dư đầu kỳ', Math.abs(d) > 0.5 && 'hai bên lệch ' + f(Math.abs(d))];
      },
    ],
    ['soat', 'Soát trùng, hoàn tất', () => [TR.ds().length && TR.ds().length + ' chỗ khai trùng cần chọn']],
  ];
  KH.buoc = () =>
    BUOC.map(([k, t, g]) => {
      const thieu = g().filter(Boolean);
      return { k, t, thieu, xong: !thieu.length };
    });
  KH.xong = () => KH.buoc().filter(b => b.xong).length;
})(typeof globalThis !== 'undefined' ? globalThis : window);
