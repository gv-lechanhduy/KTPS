// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== BÁN LẺ, MÁY TÍNH TIỀN (phần tính, không có giao diện) =====
   Quán ăn, cửa hàng bán lẻ mỗi ngày có hàng trăm hóa đơn nhỏ. Phần này đọc bảng kê hóa đơn từ máy tính tiền, gộp theo ngày, cửa hàng, ký hiệu
   rồi ghi mỗi nhóm một chứng từ: Nợ tiền, 131 / Có 511, 33311 theo thuế suất và cách khách trả. Sổ giữ dải số “từ – đến”, tờ hủy, số bị thiếu;
   từng hóa đơn vẫn nằm ở máy tính tiền và cổng hóa đơn.
   Ký hiệu có chữ M ở vị trí thứ tư là hóa đơn từ máy tính tiền; chữ đầu C là có mã, K là không có mã của cơ quan thuế (Phụ lục I Thông tư 91/2026/TT-BTC).
   KT.bl.nhan(list, nguon)  nhận bảng kê vào danh sách chờ    KT.bl.gom()   nhóm chờ ghi, kèm điều cần xem
   KT.bl.ghi()              ghi sổ                            KT.bl.daGhi() các ngày đã ghi    KT.bl.cuaHang(a, b) lãi lỗ từng cửa hàng */
(function (G) {
  'use strict';
  const KT = G.KT,
    D = KT.d,
    LS = KT.ls,
    xc = KT.xc,
    nz = KT.imp.norm,
    num = KT.num,
    rnd = KT.rnd,
    f = KT.f,
    S = () => KT.S;
  const BL = (KT.bl = {});
  const tk = (...a) => a.find(c => KT.acc.has(c)) || a[a.length - 1];
  const P = (BL.luu = () => {
    const o = (S().pos = S().pos || {});
    ['ch', 'pt', 'ngay'].forEach(k => (o[k] = o[k] || {}));
    return o;
  });

  /* ================= 1. ĐỌC KÝ HIỆU, CÁCH KHÁCH TRẢ ================= */
  /** “1K26MAA” → { mau, coMa, nam, loai, may, duoi }; không đúng dạng thì null */
  BL.kyHieu = kh => {
    const m = /^(\d?)([CK])(\d{2})([A-Z])([A-Z0-9]{2})$/.exec(
      String(kh || '')
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, ''),
    );
    return m ? { mau: m[1], coMa: m[2] === 'C', nam: 2000 + +m[3], loai: m[4], may: m[4] === 'M', duoi: m[5] } : null;
  };
  BL.laMay = x => !!(BL.kyHieu(x.kh) || {}).may;
  /** cách khách trả: [mã, tên] */
  BL.TRA = [
    ['tm', 'Tiền mặt (111)'],
    ['nh', 'Ngân hàng, chờ sổ phụ (131)'],
    ['nhg', 'Ngân hàng, ghi thẳng 112'],
    ['app', 'Ứng dụng thu hộ (131)'],
    ['no', 'Khách nợ, ghi riêng từng tờ'],
  ];
  const APP = /(grab ?food|grab|shopee ?food|shopee|be ?food|gojek|baemin|loship|xanh ?sm|tiktok|lazada|tiki)/;
  BL.doanTra = t => {
    const n = nz(t);
    if (APP.test(n)) return 'app';
    if (/cong no|ghi no|^no$|tra sau/.test(n)) return 'no';
    const mat = /tien mat|\btm\b|\bcash\b/.test(n),
      ck = /chuyen khoan|\bck\b|\bqr|\bthe\b|\bpos\b|visa|master|napas|vi dien tu|momo|zalo|vnpay|ngan hang/.test(n);
    return mat === ck ? '' : mat ? 'tm' : 'nh'; // “TM/CK”, để trống: chưa rõ, người dùng chọn
  };
  const maTra = t => P().pt[nz(t)] || BL.doanTra(t);
  const doiTuong = (code, name) => {
    if (!S().partners.some(p => p.code === code))
      S().partners.push({
        code,
        name,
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
    return code;
  };
  const tenApp = t => (APP.exec(nz(t)) || ['ung dung'])[0].replace(/ /g, '').toUpperCase();
  /** cách trả → { tk, dt, ten } */
  const noiThu = (ma, t) =>
    ma === 'nh'
      ? { k: 'nh', tk: '131', dt: ['QUET', 'Khách chuyển khoản, quẹt thẻ, chờ tiền về'] }
      : ma === 'nhg'
        ? { k: 'nh', tk: tk('1121', '112'), dt: ['KHLE', 'Khách lẻ'] }
        : ma === 'app'
          ? { k: 'app', tk: '131', dt: [tenApp(t), tenApp(t) + ' (thu hộ)'] }
          : { k: 'tm', tk: tk('1111', '111'), dt: ['KHLE', 'Khách lẻ'] };
  /** dòng tiền về trên sổ phụ là tiền quẹt thẻ, QR hay ứng dụng trả: đối tượng đang treo 131 */
  BL.tienVe = dg => {
    const n = nz(dg),
      co = c => S().partners.some(p => p.code === c);
    if (APP.test(n) && co(tenApp(n))) return tenApp(n);
    return co('QUET') && /\bqr|\bthe\b|\bpos\b|vnpay|momo|zalopay|napas|merchant|quyet toan/.test(n) ? 'QUET' : '';
  };

  /* ================= 2. CỬA HÀNG ================= */
  /** cửa hàng là một “đơn” loại CH: mọi chi phí gắn mã đơn ở các màn khác tự tính cho cửa hàng đó */
  BL.dsCH = () => S().orders.filter(o => o.loai === 'CH');
  BL.themCH = name => {
    const ten = String(name || '').trim();
    if (!ten) return '';
    const cu = BL.dsCH().find(o => nz(o.name) === nz(ten) || nz(o.code) === nz(ten));
    if (cu) return cu.code;
    let i = 1,
      code;
    do code = 'CH' + String(i++).padStart(2, '0');
    while (S().orders.some(o => o.code === code));
    S().orders.push({ code, name: ten, loai: 'CH' });
    return code;
  };
  /** bảng kê có cột cửa hàng thì theo cột đó; không có thì theo ký hiệu (mỗi quán thường một ký hiệu) */
  const khoaCH = x => (x.ch ? 'ch|' + nz(x.ch) : 'kh|' + xc.normKh(x.kh));
  const maCH = x => {
    const k = P().ch[khoaCH(x)];
    if (k != null) return k;
    const o = x.ch && BL.dsCH().find(q => nz(q.name) === nz(x.ch) || nz(q.code) === nz(x.ch));
    return o ? o.code : null;
  };

  /* ================= 3. DANH SÁCH CHỜ GHI ================= */
  const CHO = { list: [], nguon: [], v: 0 };
  BL.cho = CHO;
  const khoaHD = x => xc.normKh(x.kh) + '|' + xc.normSo(x.so);
  /** nhận các hóa đơn đã đọc (LS.docBang). Trả { n, tr } */
  BL.nhan = (list, nguon) => {
    const co = new Set(CHO.list.map(khoaHD));
    let n = 0,
      tr = 0;
    list.forEach(x => {
      const k = khoaHD(x);
      if (co.has(k)) return tr++;
      co.add(k);
      CHO.list.push(x);
      n++;
    });
    if (n && nguon) CHO.nguon.push(nguon);
    CHO.trung = (CHO.trung || 0) + tr;
    CHO.v++;
    return { n, tr };
  };
  BL.bo = () => {
    Object.assign(CHO, { list: [], nguon: [], trung: 0 });
    CHO.v++;
  };
  /** các cách ghi khác nhau có trong bảng kê, để người dùng xác nhận một lần: { tra: [{ t, n, tt, ma }], ch: [{ k, t, n, ma }] } */
  BL.hoi = () => {
    const a = new Map(),
      b = new Map();
    CHO.list.forEach(x => {
      if (x.bo) return;
      const t = String(x.httt || '').trim(),
        q = a.get(nz(t)) || a.set(nz(t), { t, n: 0, tt: 0, ma: maTra(t) }).get(nz(t)),
        k = khoaCH(x),
        c = b.get(k) || b.set(k, { k, t: x.ch || x.kh, n: 0, tt: 0, ma: maCH(x) }).get(k);
      [q, c].forEach(o => {
        o.n++;
        o.tt += x.tt;
      });
    });
    const xep = m => [...m.values()].sort((x, y) => y.n - x.n);
    return { tra: xep(a), ch: xep(b) };
  };
  BL.datTra = (t, ma) => {
    P().pt[nz(t)] = ma;
    CHO.v++;
  };
  BL.datCH = (k, ma) => {
    P().ch[k] = ma;
    CHO.v++;
  };
  BL.tkBan = () => tk(P().tk || { SX: '5112', DV: '5113', XL: '5113' }[S().company.loaiHinh] || '5111', '511');

  /** gộp danh sách chờ theo ngày, cửa hàng, ký hiệu. Trả { nhom, rieng, soat: [{ sev, msg }], tong } */
  let nho = null;
  BL.gom = () => {
    const v = CHO.v + '|' + KT.version;
    if (nho && nho.v === v && nho.s === S()) return nho.r;
    const m = new Map(),
      rieng = [],
      soat = [],
      so = new Map(), // ký hiệu → các số trong bảng kê
      dem = {},
      vd = {},
      lk = S().lockedUntil || '',
      cong = (k, x) => {
        dem[k] = (dem[k] || 0) + 1;
        (vd[k] = vd[k] || []).length < 5 && vd[k].push(xc.normKh(x.kh) + ' số ' + x.so);
      };
    /* so với các nhóm đã ghi của cùng ngày, ký hiệu: bảng kê mới có đủ mọi số của nhóm cũ thì thay nhóm cũ;
       không đủ (ví dụ sáng một file, chiều một file) thì giữ nhóm cũ, chỉ ghi thêm số chưa có */
    const ghi = BL.daGhi(),
      moi = new Map(),
      thay = new Set(),
      giu = new Map(),
      nk = (ng, kh) => ng + '|' + xc.normKh(kh);
    CHO.list.forEach(x => {
      const k = nk(x.ng, x.kh);
      (moi.get(k) || moi.set(k, new Set()).get(k)).add(+xc.normSo(x.so));
    });
    ghi.forEach(g => {
      const k = nk(g.ng, g.kh),
        co = moi.get(k);
      if (!co) return;
      const ds = moSo(g);
      if (ds.every(n => co.has(n))) thay.add(g.k);
      else ds.forEach(n => (giu.get(k) || giu.set(k, new Set()).get(k)).add(n));
    });
    CHO.list.forEach(x => {
      const kh = xc.normKh(x.kh),
        n = +xc.normSo(x.so),
        q = BL.kyHieu(x.kh),
        daCo = giu.get(nk(x.ng, x.kh));
      if (n) (so.get(kh) || so.set(kh, []).get(kh)).push(n);
      if ((daCo && daCo.has(n)) || LS.trung(x)) return cong('daghi', x);
      if (q && q.nam !== +x.ng.slice(0, 4)) cong('nam', x);
      if (/(chua gui|cho gui|\bloi\b|tu choi|that bai|khong hop le|chua cap)/.test(nz(x.gui))) cong('gui', x);
      if (!x.bo && x.ng >= '2026-07-01' && /dieu chinh/.test(nz(x.tthai))) cong('dc', x);
      if (lk && x.ng <= lk) return cong('khoa', x);
      const ch = maCH(x) || '',
        k = [x.ng, ch, kh].join('|');
      let g = m.get(k);
      if (!g) m.set(k, (g = { k, ng: x.ng, ch, kh: x.kh, may: q, so: [], bo: [], n: 0, ck: 0, th: 0, tt: 0, o: new Map() }));
      if (x.bo) {
        if (n) g.so.push(n);
        g.bo.push(x.so);
        return;
      }
      const ma = maTra(x.httt);
      if (ma === 'no') {
        rieng.push(x);
        return;
      }
      if (n) g.so.push(n);
      const noi = noiThu(ma, x.httt),
        kt = LS.khauTru(x.ng);
      if (!ma) cong('tra', x);
      if (x.ts === 'gop') cong('gop', x);
      g.n++;
      g.ck += x.ck;
      g.th += x.th;
      g.tt += x.tt;
      const vao = (ts, ck, th) => {
        const z = noi.tk + '|' + noi.dt[0] + '|' + ts,
          c = g.o.get(z) || g.o.set(z, { noi, ts, ck: 0, th: 0 }).get(z);
        c.ck += ck;
        c.th += th;
      };
      LS.phanThue(x, kt).forEach(c => vao(c.ts, c.ck, c.th));
      const le = x.tt - x.ck - x.th; // phí dịch vụ, làm tròn ngoài tiền hàng
      if (le && Math.abs(le) <= Math.max(2, Math.abs(x.tt) * 0.1)) vao(kt ? 'KCT' : '', le, 0);
      else if (le) cong('lech', x);
    });
    const nhom = [...m.values()].filter(g => g.n || g.bo.length).sort((a, b) => (a.k < b.k ? -1 : 1)),
      thieu = [];
    nhom.forEach(g => {
      g.so.sort((a, b) => a - b);
      g.tu = g.so[0] || 0;
      g.den = g.so[g.so.length - 1] || 0;
      g.dai = gonSo(g.so);
      if (ghi.has(g.k) && !thay.has(g.k)) g.k += '|' + g.tu;
    });
    /* số bị bỏ quãng: tính trên cả ký hiệu, vì các quán có thể dùng chung một dãy số; nối với số đã ghi trước đó */
    so.forEach((a, kh) => {
      const dau = Math.min(...[...ghi.values()].filter(g => xc.normKh(g.kh) === kh).map(g => g.den + 1), Infinity),
        truoc = [...ghi.values()].reduce(
          (s, g) => (xc.normKh(g.kh) === kh && g.den > s && g.den < a.reduce((p, c) => (c < p ? c : p)) ? g.den : s),
          0,
        );
      a.sort((x, y) => x - y);
      const t = [];
      let den = truoc && dau !== Infinity ? truoc : a[0] - 1;
      a.forEach(n => {
        for (let i = den + 1; i < n && t.length < 200; i++) t.push(i);
        den = n;
      });
      if (t.length) thieu.push([kh, t]);
    });
    const noi = (k, sev, msg) => {
      if (dem[k]) soat.push({ sev, msg: msg(f(dem[k])) + ' Ví dụ: ' + vd[k].join(', ') + (dem[k] > 5 ? '…' : '.') });
    };
    noi('tra', 'err', n => n + ' hóa đơn chưa rõ khách trả bằng gì: chọn ở bảng Cách khách trả.');
    noi(
      'gui',
      'warn',
      n => n + ' hóa đơn chưa được cơ quan thuế nhận dữ liệu: gửi lại từ máy tính tiền, vì dữ liệu phải chuyển trong ngày.',
    );
    noi(
      'dc',
      'warn',
      n => n + ' hóa đơn máy tính tiền ghi là điều chỉnh: từ 01/07/2026 hóa đơn loại này lập sai thì lập hóa đơn thay thế.',
    );
    noi('nam', 'warn', n => n + ' hóa đơn có năm trong ký hiệu khác năm lập.');
    noi('lech', 'warn', n => n + ' hóa đơn có tổng thanh toán lệch hơn 10% so với tiền hàng cộng thuế: phần lệch chưa đưa vào sổ.');
    noi('gop', 'info', n => n + ' hóa đơn có nhiều thuế suất: tách 8% và 10% theo số thuế. Bảng kê có cột thuế suất thì chính xác hơn.');
    noi('khoa', 'warn', n => n + ' hóa đơn thuộc kỳ đã khóa sổ, không ghi.');
    thieu.forEach(([kh, t]) =>
      soat.push({
        sev: 'warn',
        msg:
          kh +
          ': thiếu ' +
          (t.length >= 200 ? 'từ 200' : t.length) +
          ' số (' +
          BL.daySo(t) +
          '). Tìm ở máy tính tiền xem tờ hủy, tờ lỗi hay bảng kê xuất thiếu.',
      }),
    );
    if (CHO.trung) soat.push({ sev: 'info', msg: f(CHO.trung) + ' hóa đơn trùng ký hiệu và số, chỉ tính một lần.' });
    noi('daghi', 'info', n => n + ' hóa đơn đã có trong sổ, bỏ qua.');
    if (thay.size)
      soat.push({ sev: 'info', msg: thay.size + ' chứng từ đã ghi trước đó sẽ được thay bằng số của bảng kê này, không cộng thêm.' });
    const chuaCH = BL.hoi().ch.filter(c => c.ma == null).length;
    if (chuaCH && BL.dsCH().length)
      soat.push({ sev: 'info', msg: chuaCH + ' nguồn chưa chọn cửa hàng: ghi chung, không vào lãi lỗ của cửa hàng nào.' });
    const tong = nhom.reduce((s, g) => ({ n: s.n + g.n, bo: s.bo + g.bo.length, ck: s.ck + g.ck, th: s.th + g.th, tt: s.tt + g.tt }), {
      n: 0,
      bo: 0,
      ck: 0,
      th: 0,
      tt: 0,
    });
    const r = { nhom, rieng, soat, tong, thieu, thay };
    nho = { v, s: S(), r };
    return r;
  };
  /** dãy số ghi gọn: [1,2,3,7] ↔ “1-3,7” */
  const gonSo = a => {
    const o = [];
    a.forEach(n => {
      const c = o[o.length - 1];
      if (c && n <= c[1] + 1) c[1] = Math.max(c[1], n);
      else o.push([n, n]);
    });
    return o.map(c => (c[0] === c[1] ? c[0] : c[0] + '-' + c[1])).join(',');
  };
  const moSo = g =>
    String(g.dai || g.tu + '-' + g.den)
      .split(',')
      .flatMap(q => {
        const [a, b] = q.split('-').map(Number);
        return Array.from({ length: Math.min((b || a) - a + 1, 1e5) }, (_, i) => a + i);
      });
  /** [1,2,3,7] → “1–3, 7”, tối đa 8 khoảng, để đọc */
  BL.daySo = a => {
    const o = gonSo(a).split(',');
    return o.slice(0, 8).join(', ').replace(/-/g, '–') + (o.length > 8 ? '…' : '');
  };

  /* ================= 4. GHI SỔ ================= */
  const tenCH = c => ((S().orders.find(o => o.code === c) || {}).name || c || '').trim();
  BL.tenCH = tenCH;
  /** các dòng Sổ PS của một nhóm */
  BL.dong = (g, ct) => {
    const doanh = BL.tkBan(),
      nd =
        'Bán lẻ ngày ' +
        D.fmt(g.ng).slice(0, 5) +
        (g.ch ? ', ' + tenCH(g.ch) : '') +
        ': ' +
        f(g.n) +
        ' hóa đơn máy tính tiền ' +
        (g.may ? (g.may.coMa ? 'có mã' : 'không có mã') + ' ' : '') +
        g.tu +
        '–' +
        g.den,
      out = [];
    [...g.o.values()].forEach(c => {
      const b = { ct, ng: g.ng, nhd: g.ng, kh: g.kh, hd: g.tu + '-' + g.den, dt: c.noi.dt[0], dh: g.ch, bl: g.k, nth: 'Từ máy tính tiền' },
        put = (co, v, dg, m) => {
          v = rnd(v);
          if (v) out.push(Object.assign({}, b, v > 0 ? { no: c.noi.tk, co, st: v } : { no: co, co: c.noi.tk, st: -v }, { dg }, m));
        },
        m = { thue: c.ts, gt: Math.abs(rnd(c.ck)) };
      put(c.ck < 0 ? tk('5213', '521') : doanh, c.ck, nd, m);
      put(tk('33311', '3331'), c.th, 'Thuế GTGT ' + c.ts + '% – ' + nd, m);
    });
    return out;
  };
  const xoaDong = ks => {
    S().journal = S().journal.filter(l => !l.bl || !ks.has(l.bl));
  };
  /** ghi mọi nhóm đang chờ, thay nhóm đã ghi trước đó. Trả { nhom, dong, thay, rieng } */
  BL.ghi = () => {
    const { nhom, rieng, thay } = BL.gom(),
      mk = KT.imp.ctMaker(),
      r = { nhom: 0, dong: 0, thay: 0, rieng: 0 },
      o = P(),
      so = new Map([...thay].map(k => [k, BL.daGhi().get(k).ct]));
    KT.snapshot();
    xoaDong(thay);
    thay.forEach(k => delete o.ngay[k]);
    r.thay = thay.size;
    const vd = (S().vdoc = S().vdoc || {});
    nhom.forEach(g => {
      const ct = so.get(g.k) || mk('HD', +g.ng.slice(0, 4)),
        ls = BL.dong(g, ct),
        pt = {};
      [...g.o.values()].forEach(c => {
        doiTuong(...c.noi.dt);
        pt[c.noi.k] = (pt[c.noi.k] || 0) + rnd(c.ck + c.th);
      });
      ls.forEach(l => S().journal.push(Object.assign(l, { id: KT.newId(), mod: D.today() })));
      o.ngay[g.k] = {
        n: g.n,
        tu: g.tu,
        den: g.den,
        dai: g.dai,
        bo: g.bo.slice(0, 200),
        ck: rnd(g.ck),
        th: rnd(g.th),
        tt: rnd([...g.o.values()].reduce((s, c) => s + c.ck + c.th, 0)),
        pt,
        nguon: CHO.nguon.join(', ').slice(0, 120),
        luc: D.today(),
      };
      const id = ls[0] && KT.nvClassify(ls[0]);
      if (id) {
        const kem = KT.nvDocs(id).map(x => ({ t: x.t, r: !!x.r, ok: /hoa don|bang ke|bang tong hop/.test(nz(x.t)) }));
        vd[KT.vdk(ct, g.ng)] = { kem, mau: 1, goc: kem.every(k => !k.r || k.ok) };
      }
      r.nhom++;
      r.dong += ls.length;
    });
    if (rieng.length) r.rieng = LS.themHD(rieng).n;
    KT.logAct('Ghi bán lẻ từ máy tính tiền: ' + r.nhom + ' nhóm ngày, cửa hàng', r.dong, true);
    BL.bo();
    KT.touch(true);
    return r;
  };
  BL.xoa = k => {
    const l = S().journal.find(x => x.bl === k);
    if (l && S().lockedUntil && D.parse(l.ng) <= S().lockedUntil) return 'Ngày này đã khóa sổ';
    KT.snapshot();
    xoaDong(new Set([k]));
    delete P().ngay[k];
    KT.logAct('Xóa bán lẻ ngày ' + k.slice(0, 10), 1, true);
    KT.touch(true);
    return '';
  };
  /** các nhóm đã ghi, lấy theo dòng còn trong Sổ PS: Map khóa → { k, ng, ch, kh, ct, n, tu, den, bo, ck, th, tt, pt } */
  BL.daGhi = KT.nho(() => {
    const m = new Map(),
      ngay = P().ngay;
    S().journal.forEach(l => {
      if (!l.bl) return;
      let g = m.get(l.bl);
      if (!g) {
        const [a, b] = String(l.hd || '').split('-'),
          i = ngay[l.bl] || {};
        m.set(
          l.bl,
          (g = {
            k: l.bl,
            ng: D.parse(l.ng),
            ch: l.dh || '',
            kh: l.kh,
            ct: l.ct,
            n: i.n || 0,
            dai: i.dai || '',
            tu: +a || 0,
            den: +(b || a) || 0,
            bo: i.bo || [],
            nguon: i.nguon || '',
            ck: 0,
            th: 0,
            pt: {},
            ts: {},
          }),
        );
      }
      const ra = /^(511|3331)/.test(l.co),
        v = ra ? num(l.st) : -num(l.st),
        thue = /^3331/.test(ra ? l.co : l.no),
        no = ra ? l.no : l.co,
        k = /^111/.test(no) ? 'tm' : /^112/.test(no) || l.dt === 'QUET' ? 'nh' : 'app';
      g[thue ? 'th' : 'ck'] += v;
      g.pt[k] = (g.pt[k] || 0) + v;
      const t = (g.ts[l.thue || ''] = g.ts[l.thue || ''] || [0, 0]);
      t[thue ? 1 : 0] += v;
    });
    m.forEach(g => (g.tt = g.ck + g.th));
    return m;
  });

  /* ================= 5. SO VỚI BẢNG KÊ CƠ QUAN THUẾ ================= */
  /* sổ ghi gộp theo ngày nên so tổng của từng ngày, từng ký hiệu thay vì từng tờ */
  xc.invCheck.boc((tiep, ext, sys, opt) => {
    const gop = new Map(),
      khoa = (kh, ng) => xc.normKh(kh) + '|' + ng;
    (sys || []).forEach(s => {
      if (!s.lines || !s.lines[0] || !s.lines[0].bl) return;
      const k = khoa(s.kh, s.ng),
        g =
          gop.get(k) || gop.set(k, { s: Object.assign({}, s, { hd: 'CẢ NGÀY ' + D.fmt(s.ng), base: 0, vat: 0, pt: '' }), x: null }).get(k);
      g.s.base += s.base;
      g.s.vat += s.vat;
    });
    if (!gop.size) return tiep(ext, sys, opt);
    const out = [];
    (ext.out || []).forEach(x => {
      const g = gop.get(khoa(x.kh, x.ng));
      if (!g) return out.push(x);
      if (/huy|bi thay the/.test(nz(x.tthai))) return;
      if (!g.x)
        out.push(
          (g.x = Object.assign({}, x, {
            so: g.s.hd,
            soGoc: g.s.hd,
            ck: 0,
            th: 0,
            tt: 0,
            mstM: '',
            tenM: 'Bán lẻ, máy tính tiền',
            tthai: '',
            xl: '',
          })),
        );
      g.x.ck += x.ck;
      g.x.th += x.th;
      g.x.tt += x.tt;
    });
    return tiep(
      Object.assign({}, ext, { out }),
      sys.filter(s => !(s.lines && s.lines[0] && s.lines[0].bl)).concat([...gop.values()].map(g => g.s)),
      opt,
    );
  });

  /* ================= 6. LÃI LỖ TỪNG CỬA HÀNG ================= */
  /** [{ ma, ten, dt, giam, gv, bh, ql, khac, cho, lai }], dòng cuối cùng là phần chưa chia cho cửa hàng nào */
  BL.cuaHang = (a, b) => {
    const m = new Map(BL.dsCH().map(o => [o.code, { ma: o.code, ten: o.name }])),
      con = { ma: '', ten: 'Chung, chưa chia cho cửa hàng' },
      K = ['dt', 'giam', 'gv', 'bh', 'ql', 'khac', 'cho', 'hd'];
    [...m.values(), con].forEach(x => K.forEach(k => (x[k] = 0)));
    KT.compute().lines.forEach(l => {
      if (l.date < a || l.date > b || l.close) return;
      const x = m.get(l.dh) || con,
        them = (tkx, dau) => {
          const k = /^511/.test(tkx)
            ? 'dt'
            : /^521/.test(tkx)
              ? 'giam'
              : /^632/.test(tkx)
                ? 'gv'
                : /^641/.test(tkx)
                  ? 'bh'
                  : /^642/.test(tkx)
                    ? 'ql'
                    : /^(515|711|635|811|821)/.test(tkx)
                      ? 'khac'
                      : /^62[1237]/.test(tkx)
                        ? 'cho'
                        : '';
          if (k) x[k] += (k === 'dt' ? -1 : 1) * dau * l.amt;
        };
      them(l.no, 1);
      them(l.co, -1);
    });
    BL.daGhi().forEach(g => {
      if (g.ng >= a && g.ng <= b) (m.get(g.ch) || con).hd += g.n;
    });
    const rows = [...m.values(), con];
    rows.forEach(x => (x.lai = x.dt - x.giam - x.gv - x.bh - x.ql - x.khac - x.cho));
    return rows;
  };

  /* ================= 7. BẢNG IN ================= */
  /** bảng tổng hợp bán lẻ của kỳ: chứng từ gốc nội bộ đi kèm chứng từ ghi sổ từng ngày */
  KT.rep.banLe = (from, to) => {
    const n = (k, t) => ({ k, t, f: 'n', a: 'r' }),
      gs = [...BL.daGhi().values()].filter(g => g.ng >= from && g.ng <= to).sort((x, y) => (x.k < y.k ? -1 : 1)),
      rows = gs.map(g => ({
        ng: D.fmt(g.ng),
        ct: g.ct,
        ch: tenCH(g.ch),
        kh: g.kh,
        so: g.tu + ' – ' + g.den,
        n: g.n,
        bo: g.bo.length,
        ck: g.ck,
        th: g.th,
        tt: g.tt,
        tm: g.pt.tm || 0,
        nh: g.pt.nh || 0,
        app: g.pt.app || 0,
      }));
    if (rows.length) {
      const t = { ng: '', ct: '', ch: 'TỔNG CỘNG', _cls: 'tot' };
      ['n', 'bo', 'ck', 'th', 'tt', 'tm', 'nh', 'app'].forEach(k => (t[k] = rows.reduce((s, r) => s + r[k], 0)));
      rows.push(t);
    }
    return {
      form: '',
      title: 'BẢNG TỔNG HỢP BÁN LẺ TỪ MÁY TÍNH TIỀN',
      sub: 'Lập từ bảng kê hóa đơn của máy tính tiền; mỗi dòng là một chứng từ ghi sổ',
      period: { from, to },
      cols: [
        { k: 'ng', t: 'Ngày' },
        { k: 'ct', t: 'Chứng từ' },
        { k: 'ch', t: 'Cửa hàng', w: 120 },
        { k: 'kh', t: 'Ký hiệu' },
        { k: 'so', t: 'Từ số – đến số' },
        n('n', 'Số hóa đơn'),
        n('bo', 'Hủy, bị thay thế'),
        n('ck', 'Tiền chưa thuế'),
        n('th', 'Thuế GTGT'),
        n('tt', 'Tổng cộng'),
        n('tm', 'Tiền mặt'),
        n('nh', 'Chuyển khoản, thẻ'),
        n('app', 'Ứng dụng thu hộ'),
      ],
      rows,
    };
  };
  KT.rep.cuaHang = (from, to) => {
    const n = (k, t) => ({ k, t, f: 'n', a: 'r' }),
      rows = BL.cuaHang(from, to).map(x => Object.assign({ _cls: x.ma ? '' : 'sub' }, x));
    const t = { ma: '', ten: 'TỔNG CỘNG', _cls: 'tot' };
    ['hd', 'dt', 'giam', 'gv', 'bh', 'ql', 'khac', 'cho', 'lai'].forEach(k => (t[k] = rows.reduce((s, r) => s + r[k], 0)));
    rows.push(t);
    return {
      form: '',
      title: 'KẾT QUẢ KINH DOANH THEO CỬA HÀNG',
      sub: 'Trước thuế thu nhập doanh nghiệp; dòng chưa chia là chi phí, doanh thu chưa gắn mã cửa hàng',
      period: { from, to },
      cols: [
        { k: 'ma', t: 'Mã' },
        { k: 'ten', t: 'Cửa hàng', w: 160 },
        n('hd', 'Số hóa đơn'),
        n('dt', 'Doanh thu'),
        n('giam', 'Giảm trừ'),
        n('gv', 'Giá vốn'),
        n('cho', 'Chi phí 621, 622, 627 chưa chuyển'),
        n('bh', 'Chi phí bán hàng'),
        n('ql', 'Chi phí quản lý'),
        n('khac', 'Khác'),
        n('lai', 'Lãi, lỗ'),
      ],
      rows,
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
