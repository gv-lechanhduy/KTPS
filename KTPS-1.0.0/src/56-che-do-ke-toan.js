// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== CHẾ ĐỘ KẾ TOÁN: Thông tư 99 · 133 (nhỏ và vừa) · 58 (siêu nhỏ) · 152 (hộ kinh doanh) =====
   Dữ liệu luôn lưu theo tài khoản Thông tư 99. Chọn chế độ chỉ đổi cách hiện, sổ, báo cáo, bản in và cách đọc tài khoản khi nhập,
   nên đổi qua lại không mất và không sửa số liệu. Chế độ khai theo từng năm: S.company.cheDo = { 2026: '133' }. */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    E = KT.esc,
    S = () => KT.S,
    f = KT.f,
    num = KT.num,
    rnd = KT.rnd,
    R = KT.rep;
  const CD = {
    99: { t: 'Thông tư 99 (mọi doanh nghiệp)', d: 'TT 99 · Mọi doanh nghiệp', n: 'TT 99', vb: 'Thông tư số 99/2025/TT-BTC' },
    133: { t: 'Thông tư 133 (nhỏ và vừa)', d: 'TT 133 · Nhỏ và vừa', n: 'TT 133', vb: 'Thông tư số 133/2016/TT-BTC ngày 26/8/2016' },
    58: { t: 'Thông tư 58 (siêu nhỏ)', d: 'TT 58 · Siêu nhỏ', n: 'TT 58', vb: 'Thông tư số 58/2026/TT-BTC ngày 25/5/2026' },
    152: { t: 'Thông tư 152 (hộ kinh doanh)', d: 'TT 152 · Hộ kinh doanh', n: 'TT 152', vb: 'Thông tư số 152/2025/TT-BTC ngày 31/12/2025' },
  };
  KT.CHEDO = CD;
  const yOf = d => +String(d || '').slice(0, 4);
  /** chế độ áp dụng cho một năm: lấy khai báo gần nhất từ năm đó trở về trước */
  KT.cheDo = y => {
    const m = (S().company || {}).cheDo;
    if (!m) return '99';
    const k = Object.keys(m)
      .map(Number)
      .filter(x => x <= +y)
      .sort((a, b) => b - a)[0];
    return k && CD[m[k]] ? m[k] : '99';
  };
  const namXem = () => {
    try {
      return yOf(UI.P().to);
    } catch (e) {
      return yOf(D.today());
    }
  };
  const cd = () => KT.cheDo(namXem());
  KT.datCheDo = (y, v) => {
    const c = S().company;
    c.cheDo = Object.assign({}, c.cheDo);
    const sau = KT.cheDo(+y + 1),
      coSau = Object.keys(c.cheDo).some(k => +k > +y);
    c.cheDo[y] = v;
    if (coSau && !c.cheDo[+y + 1]) c.cheDo[+y + 1] = sau;
  };

  /* ================= TÀI KHOẢN THÔNG TƯ 133 ================= */
  const has = c => KT.acc.has(c);
  const NGUOC = {
    6421: '641',
    6422: '642',
    2111: '211',
    2112: '212',
    2113: '213',
    1386: '244',
    3386: '344',
    3385: '3386',
    3411: '34111',
    821: '8211',
  };
  /** tài khoản người dùng gõ theo Thông tư 133 → tài khoản lưu. goc = tài khoản đang lưu ở ô đó (giữ nguyên chi tiết nếu không đổi) */
  KT.tkVao = (a, goc) => {
    a = String(a || '').trim();
    if (goc && KT.tk133(goc) === a) return goc;
    return NGUOC[a] || a;
  };
  const TEN133 = {
    642: 'Chi phí quản lý kinh doanh',
    6421: 'Chi phí bán hàng',
    6422: 'Chi phí quản lý doanh nghiệp',
    211: 'Tài sản cố định',
    2111: 'TSCĐ hữu hình',
    2112: 'TSCĐ thuê tài chính',
    2113: 'TSCĐ vô hình',
    154: 'Chi phí sản xuất, kinh doanh dở dang',
    1386: 'Cầm cố, thế chấp, ký quỹ, ký cược',
    3385: 'Bảo hiểm thất nghiệp',
    3386: 'Nhận ký quỹ, ký cược',
    3411: 'Các khoản đi vay',
    3412: 'Nợ thuê tài chính',
    821: 'Chi phí thuế thu nhập doanh nghiệp',
    242: 'Chi phí trả trước',
    3387: 'Doanh thu chưa thực hiện',
    2413: 'Sửa chữa lớn TSCĐ',
    112: 'Tiền gửi ngân hàng',
    1288: 'Các khoản đầu tư khác nắm giữ đến ngày đáo hạn',
    4112: 'Thặng dư vốn cổ phần',
  };
  const dsTK = () => {
    const m = new Map();
    Object.keys(TEN133).forEach(k => m.set(k, { code: k, name: TEN133[k], type: 'A' }));
    S().accounts.forEach(a => {
      if (/^(62|641|521|158$|171|1383|2414|343|344|244|212$|213$)/.test(a.code)) return;
      const c = KT.tk133(a.code);
      if (!m.has(c)) m.set(c, Object.assign({}, a, { code: c, name: TEN133[c] || a.name }));
    });
    return [...m.values()].sort((a, b) => (a.code < b.code ? -1 : 1));
  };
  const ten133 = c => {
    const x = dsTK().find(a => a.code === c);
    return x ? x.name : KT.acc.name(c);
  };
  /** chạy fn trên bản sổ đã đổi sang tài khoản Thông tư 133. Dòng chỉ chuyển trong cùng một tài khoản (621 → 154, 521 → 511) thì bỏ */
  let vw = null;
  const tren133 = fn => {
    const S0 = KT.S,
      c0 = KT._cache,
      v0 = KT.version;
    if (S0._xem) return fn();
    if (!vw || vw.v !== v0 || vw.g !== S0) {
      const L = KT.compute(),
        J = [];
      L.lines.forEach(l => {
        const no = KT.tk133(l.no),
          co = KT.tk133(l.co);
        if (no === co && !/^(112|4111)/.test(no)) return;
        const o = Object.assign({}, l.src || l, {
          id: l.id,
          ct: l.ct,
          ng: l.date,
          dg: l.dg,
          no,
          co,
          st: l.amt,
          dt: l.pt || '',
          dn: l.dn,
          dc: l.dc,
          vt: l.vt || '',
          sl: '',
          gia: '',
          dh: l.dh || '',
          hd: l.hd || '',
          kh: l.kh || '',
          nhd: l.nhd || '',
          tag: l.tag || '',
        });
        delete o.src;
        J.push(o);
      });
      vw = {
        v: v0,
        g: S0,
        S: Object.assign({}, S0, {
          _xem: 1,
          accounts: dsTK(),
          journal: J,
          opening: S0.opening.map(o => Object.assign({}, o, { tk: KT.tk133(o.tk), vt: '', sl: '' })),
        }),
        c: null,
        ver: v0,
      };
    }
    KT.S = vw.S;
    KT._cache = vw.c;
    try {
      return fn();
    } finally {
      vw.c = KT._cache;
      KT.S = S0;
      KT._cache = c0;
      KT.version = v0;
    }
  };
  KT.tren133 = tren133;
  const M99 = {
    'S03a-DN': 'S03a-DNN',
    'S03b-DN': 'S03b-DNN',
    'S07-DN': 'S04a-DNN',
    'S08-DN': 'S05-DNN',
    'S11-DN': 'S06-DNN',
    'S12-DN': 'S08-DNN',
    'S21-DN': 'S09-DNN',
    'S31-DN': 'S12-DNN',
    'S35-DN': 'S16-DNN',
    'S36-DN': 'S17-DNN',
    'S01-DN': 'S01-DNN',
    'S02a-DN': 'S02a-DNN',
    'S02b-DN': 'S02b-DNN',
    'S03a1-DN': 'S03a1-DNN',
    'S03a2-DN': 'S03a2-DNN',
    'S03a3-DN': 'S03a3-DNN',
    'S03a4-DN': 'S03a4-DNN',
  };
  const kyCuoi = a => a.filter(x => /^\d{4}-\d{2}-\d{2}$/.test(String(x))).pop() || '';
  const dauRa = r => {
    if (!r || typeof r !== 'object') return r;
    r._nt = '133';
    if (M99[r.form]) r.form = M99[r.form];
    ['title', 'sub'].forEach(k => {
      if (r[k]) r[k] = String(r[k]).replace(/\((S\d\w*)-DN\)/g, '($1-DNN)');
    });
    return r;
  };
  /* sổ ghi theo tài khoản: tính lại trên bản sổ 133. Sổ theo hàng, tài sản: chỉ đổi ký hiệu và cột tài khoản */
  [
    'nhatKy',
    'soCai',
    'soQuy',
    'cdps',
    'congNo',
    'nkTien',
    'nkMua',
    'nkBan',
    'nkSoCai',
    'ctgs',
    'ctgsDk',
    'chiPhi',
    'qlTamUng',
    'qlKhac',
    'qlLuong',
    'qlThue',
  ].forEach(n => {
    const f0 = R[n];
    if (!f0) return;
    R[n] = function (...a) {
      if (KT.S._xem || KT.cheDo(yOf(kyCuoi(a))) !== '133') return f0.apply(this, a);
      if (n === 'soCai' || n === 'congNo') a[0] = KT.tk133(a[0]);
      return tren133(() => dauRa(f0.apply(this, a)));
    };
  });
  ['tscd', 'nxt', 'theKho', 'banHang', 'donHang', 'qlCcdc', 'qlVay', 'qlCoc'].forEach(n => {
    const f0 = R[n];
    if (!f0) return;
    R[n] = function (...a) {
      const r = f0.apply(this, a);
      if (KT.S._xem || KT.cheDo(yOf(kyCuoi(a))) !== '133') return r;
      r.rows.forEach(x =>
        ['tk', 'tkcp', 'no', 'co', 'acc'].forEach(k => {
          if (typeof x[k] === 'string' && /^\d{3,}$/.test(x[k])) x[k] = KT.tk133(x[k]);
        }),
      );
      r.cols = r.cols.map(c => (/\b(621|622|627)\b/.test(c.t) ? Object.assign({}, c, { t: c.t.replace(/\s*\b62[1237]\b/, '') }) : c));
      if (r.sub) r.sub = String(r.sub).replace(/\b(TK )(\d{3,5})/g, (m, x, y) => x + KT.tk133(y));
      return dauRa(r);
    };
  });

  /* ================= BÁO CÁO TÀI CHÍNH ================= */
  const cotBC = (a, b, c) => [
    { k: 't', t: a, w: 420 },
    { k: 'ms', t: 'Mã số', a: 'c', w: 60 },
    { k: 'cur', t: b, f: 'p', a: 'r' },
    { k: 'prev', t: c, f: 'p', a: 'r' },
  ];
  const lap = (lay, cur, prev) =>
    lay.map(([t, ms, k]) => ({
      t,
      ms: typeof ms === 'number' && ms < 10 ? '0' + ms : ms,
      cur: ms === '' ? null : cur[ms],
      prev: ms === '' || !prev ? null : prev[ms],
      _cls: k === 'h' ? 'grp' : k === 't' ? 'tot' : k === 's' ? 'sub' : k === 'i' ? 'ind' : '',
    }));
  /* mỗi chỉ tiêu Thông tư 99 vào đúng một chỉ tiêu của mẫu gọn, nên tổng tài sản, nguồn vốn không đổi */
  const G133 = {
    110: [111, 112],
    121: [121],
    122: [123, 125, 265],
    123: [261, 262, 263],
    124: [122, 124, 126, 264, 266],
    131: [131, 211],
    132: [132, 212],
    133: [213],
    134: [133, 134, 135, 214, 215],
    135: [137],
    136: [136, 216],
    141: [141, 151, 152, 251, 273],
    142: [142, 153],
    151: [222, 225, 228, 231, 236, 237],
    152: [223, 226, 229, 238],
    161: [241],
    162: [242],
    170: [252],
    181: [162],
    182: [161, 163, 164, 165, 271, 272, 274],
    311: [311, 331],
    312: [312, 332],
    313: [314, 333],
    314: [315],
    315: [313, 316, 318, 319, 320, 324, 325, 334, 336, 337, 338, 342],
    316: [321, 339, 340, 341],
    317: [317, 335],
    318: [322, 343],
    319: [323],
    320: [344],
    411: [411],
    412: [412],
    413: [413, 414, 416],
    414: [415],
    415: [417],
    416: [418, 419],
    417: [420],
  };
  const sumOf = (v, a) => a.reduce((s, k) => s + (v[k] || 0), 0);
  const c133 = v => {
    const o = {};
    Object.keys(G133).forEach(k => {
      o[k] = sumOf(v, G133[k]);
    });
    const T = (a, b) => {
      let s = 0;
      for (let k = a; k <= b; k++) s += o[k] || 0;
      return s;
    };
    o[120] = T(121, 124);
    o[130] = T(131, 136);
    o[140] = T(141, 142);
    o[150] = T(151, 152);
    o[160] = T(161, 162);
    o[180] = T(181, 182);
    o[200] = o[110] + o[120] + o[130] + o[140] + o[150] + o[160] + o[170] + o[180];
    o[300] = T(311, 320);
    o[400] = T(411, 417);
    o[500] = o[300] + o[400];
    return o;
  };
  const L01 = [
    ['TÀI SẢN', '', 'h'],
    ['I. Tiền và các khoản tương đương tiền', 110, 's'],
    ['II. Đầu tư tài chính', 120, 's'],
    ['1. Chứng khoán kinh doanh', 121],
    ['2. Đầu tư nắm giữ đến ngày đáo hạn', 122],
    ['3. Đầu tư góp vốn vào đơn vị khác', 123],
    ['4. Dự phòng tổn thất đầu tư tài chính (*)', 124],
    ['III. Các khoản phải thu', 130, 's'],
    ['1. Phải thu của khách hàng', 131],
    ['2. Trả trước cho người bán', 132],
    ['3. Vốn kinh doanh ở đơn vị trực thuộc', 133],
    ['4. Phải thu khác', 134],
    ['5. Tài sản thiếu chờ xử lý', 135],
    ['6. Dự phòng phải thu khó đòi (*)', 136],
    ['IV. Hàng tồn kho', 140, 's'],
    ['1. Hàng tồn kho', 141],
    ['2. Dự phòng giảm giá hàng tồn kho (*)', 142],
    ['V. Tài sản cố định', 150, 's'],
    ['- Nguyên giá', 151, 'i'],
    ['- Giá trị hao mòn lũy kế (*)', 152, 'i'],
    ['VI. Bất động sản đầu tư', 160, 's'],
    ['- Nguyên giá', 161, 'i'],
    ['- Giá trị hao mòn lũy kế (*)', 162, 'i'],
    ['VII. Xây dựng cơ bản dở dang', 170, 's'],
    ['VIII. Tài sản khác', 180, 's'],
    ['1. Thuế GTGT được khấu trừ', 181],
    ['2. Tài sản khác', 182],
    ['TỔNG CỘNG TÀI SẢN (200 = 110+120+130+140+150+160+170+180)', 200, 't'],
    ['NGUỒN VỐN', '', 'h'],
    ['I. Nợ phải trả', 300, 's'],
    ['1. Phải trả người bán', 311],
    ['2. Người mua trả tiền trước', 312],
    ['3. Thuế và các khoản phải nộp Nhà nước', 313],
    ['4. Phải trả người lao động', 314],
    ['5. Phải trả khác', 315],
    ['6. Vay và nợ thuê tài chính', 316],
    ['7. Phải trả nội bộ về vốn kinh doanh', 317],
    ['8. Dự phòng phải trả', 318],
    ['9. Quỹ khen thưởng, phúc lợi', 319],
    ['10. Quỹ phát triển khoa học và công nghệ', 320],
    ['II. Vốn chủ sở hữu', 400, 's'],
    ['1. Vốn góp của chủ sở hữu', 411],
    ['2. Thặng dư vốn cổ phần', 412],
    ['3. Vốn khác của chủ sở hữu', 413],
    ['4. Cổ phiếu quỹ (*)', 414],
    ['5. Chênh lệch tỷ giá hối đoái', 415],
    ['6. Các quỹ thuộc vốn chủ sở hữu', 416],
    ['7. Lợi nhuận sau thuế chưa phân phối', 417],
    ['TỔNG CỘNG NGUỒN VỐN (500 = 300 + 400)', 500, 't'],
  ];
  const b01g = R.b01,
    b02g = R.b02,
    b03g = R.b03;
  R.b01a = (d, p) => {
    const r = b01g(d, p),
      cur = c133(r.cur),
      prev = r.prev ? c133(r.prev) : null;
    return {
      form: 'B01a-DNN',
      _nt: '133',
      title: 'BÁO CÁO TÌNH HÌNH TÀI CHÍNH',
      sub: 'Tại ngày ' + D.fmt(d),
      date: d,
      cur,
      prev,
      rows: lap(L01, cur, prev),
      diff: cur[200] - cur[500],
      cols: cotBC('CHỈ TIÊU', 'Số cuối năm', 'Số đầu năm'),
    };
  };
  const L02 = [
    ['1. Doanh thu bán hàng và cung cấp dịch vụ', 1],
    ['2. Các khoản giảm trừ doanh thu', 2],
    ['3. Doanh thu thuần về bán hàng và cung cấp dịch vụ (10 = 01 - 02)', 10, 't'],
    ['4. Giá vốn hàng bán', 11],
    ['5. Lợi nhuận gộp về bán hàng và cung cấp dịch vụ (20 = 10 - 11)', 20, 't'],
    ['6. Doanh thu hoạt động tài chính', 21],
    ['7. Chi phí tài chính', 22],
    ['- Trong đó: Chi phí lãi vay', 23, 'i'],
    ['8. Chi phí quản lý kinh doanh', 24],
    ['9. Lợi nhuận thuần từ hoạt động kinh doanh (30 = 20 + 21 - 22 - 24)', 30, 't'],
    ['10. Thu nhập khác', 31],
    ['11. Chi phí khác', 32],
    ['12. Lợi nhuận khác (40 = 31 - 32)', 40, 't'],
    ['13. Tổng lợi nhuận kế toán trước thuế (50 = 30 + 40)', 50, 't'],
    ['14. Chi phí thuế thu nhập doanh nghiệp', 51],
    ['15. Lợi nhuận sau thuế thu nhập doanh nghiệp (60 = 50 - 51)', 60, 't'],
  ];
  const v02 = v =>
    v && {
      1: v[1],
      2: v[2],
      10: v[10],
      11: v[11],
      20: v[20] + v[21],
      21: v[22],
      22: v[23],
      23: v[24],
      24: v[25] + v[26],
      30: v[30],
      31: v[31],
      32: v[32],
      40: v[40],
      50: v[50],
      51: v[51] + v[52],
      60: v[60],
    };
  R.b02a = (a, b, c, d) => {
    const r = b02g(a, b, c, d),
      cur = v02(r.cur),
      prev = v02(r.prev);
    return {
      form: 'B02-DNN',
      _nt: '133',
      title: 'BÁO CÁO KẾT QUẢ HOẠT ĐỘNG KINH DOANH',
      sub: D.fmt(a) + ' – ' + D.fmt(b),
      period: { from: a, to: b },
      cur,
      prev,
      rows: lap(L02, cur, prev),
      cols: cotBC('CHỈ TIÊU', 'Năm nay', 'Năm trước'),
    };
  };
  const L03 = [
    ['I. Lưu chuyển tiền từ hoạt động kinh doanh', '', 'h'],
    ['1. Tiền thu từ bán hàng, cung cấp dịch vụ và doanh thu khác', 1],
    ['2. Tiền chi trả cho người cung cấp hàng hóa, dịch vụ', 2],
    ['3. Tiền chi trả cho người lao động', 3],
    ['4. Tiền lãi vay đã trả', 4],
    ['5. Thuế thu nhập doanh nghiệp đã nộp', 5],
    ['6. Tiền thu khác từ hoạt động kinh doanh', 6],
    ['7. Tiền chi khác cho hoạt động kinh doanh', 7],
    ['Lưu chuyển tiền thuần từ hoạt động kinh doanh', 20, 't'],
    ['II. Lưu chuyển tiền từ hoạt động đầu tư', '', 'h'],
    ['1. Tiền chi để mua sắm, xây dựng TSCĐ, BĐSĐT và các tài sản dài hạn khác', 21],
    ['2. Tiền thu từ thanh lý, nhượng bán TSCĐ, BĐSĐT và các tài sản dài hạn khác', 22],
    ['3. Tiền chi cho vay, đầu tư góp vốn vào đơn vị khác', 23],
    ['4. Tiền thu hồi cho vay, đầu tư góp vốn vào đơn vị khác', 24],
    ['5. Tiền thu lãi cho vay, cổ tức và lợi nhuận được chia', 25],
    ['Lưu chuyển tiền thuần từ hoạt động đầu tư', 30, 't'],
    ['III. Lưu chuyển tiền từ hoạt động tài chính', '', 'h'],
    ['1. Tiền thu từ phát hành cổ phiếu, nhận vốn góp của chủ sở hữu', 31],
    ['2. Tiền trả lại vốn góp cho các chủ sở hữu, mua lại cổ phiếu đã phát hành', 32],
    ['3. Tiền thu từ đi vay', 33],
    ['4. Tiền trả nợ gốc vay và nợ thuê tài chính', 34],
    ['5. Cổ tức, lợi nhuận đã trả cho chủ sở hữu', 35],
    ['Lưu chuyển tiền thuần từ hoạt động tài chính', 40, 't'],
    ['Lưu chuyển tiền thuần trong kỳ (50 = 20 + 30 + 40)', 50, 't'],
    ['Tiền và tương đương tiền đầu kỳ', 60],
    ['Ảnh hưởng của thay đổi tỷ giá hối đoái quy đổi ngoại tệ', 61],
    ['Tiền và tương đương tiền cuối kỳ (70 = 50 + 60 + 61)', 70, 't'],
  ];
  const v03 = v => v && Object.assign({}, v, { 23: v[23] + v[25], 24: v[24] + v[26], 25: v[27], 34: v[34] + v[35], 35: v[36] });
  R.b03a = (a, b, c, d) => {
    const r = b03g(a, b, c, d),
      cur = v03(r.cur),
      prev = v03(r.prev);
    return Object.assign({}, r, {
      form: 'B03-DNN',
      _nt: '133',
      cur,
      prev,
      rows: lap(L03, cur, prev),
      cols: cotBC('CHỈ TIÊU', 'Năm nay', 'Năm trước'),
    });
  };
  R.f01 = (a, b) => {
    const r = R.cdps(a, b);
    return Object.assign({}, r, { form: 'F01-DNN', title: 'BẢNG CÂN ĐỐI TÀI KHOẢN', _nt: '133' });
  };
  /* siêu nhỏ */
  const G58 = {
    110: [111, 112],
    120: [131, 132, 133, 134, 135, 136, 137, 211, 212, 213, 214, 215, 216],
    130: [141, 142, 151, 152, 153, 251, 273],
    140: [220, 240, 252, 230],
    150: [120, 260, 160, 271, 272, 274],
    310: [
      311, 312, 313, 315, 316, 317, 318, 319, 320, 321, 322, 323, 324, 325, 331, 332, 334, 335, 336, 337, 338, 339, 340, 341, 342, 343, 344,
    ],
    320: [314, 333],
    410: [411, 412, 413, 414, 415],
    420: [420],
    430: [416, 417, 418, 419],
  };
  const c58 = v => {
    const o = {};
    Object.keys(G58).forEach(k => {
      o[k] = sumOf(v, G58[k]);
    });
    o[200] = o[110] + o[120] + o[130] + o[140] + o[150];
    o[300] = o[310] + o[320];
    o[400] = o[410] + o[420] + o[430];
    o[500] = o[300] + o[400];
    return o;
  };
  const L581 = [
    ['TÀI SẢN', '', 'h'],
    ['1. Tiền', 110],
    ['2. Các khoản nợ phải thu', 120],
    ['3. Hàng tồn kho', 130],
    ['4. Tài sản cố định', 140],
    ['5. Tài sản khác', 150],
    ['TỔNG CỘNG TÀI SẢN (200 = 110+120+130+140+150)', 200, 't'],
    ['NGUỒN VỐN', '', 'h'],
    ['I. Nợ phải trả', 300, 's'],
    ['1. Các khoản nợ phải trả', 310],
    ['2. Thuế và các khoản phải nộp Nhà nước', 320],
    ['II. Vốn chủ sở hữu', 400, 's'],
    ['1. Vốn đầu tư của chủ sở hữu', 410],
    ['2. Lợi nhuận sau thuế chưa phân phối', 420],
    ['3. Các quỹ thuộc vốn chủ sở hữu', 430],
    ['TỔNG CỘNG NGUỒN VỐN (500 = 300 + 400)', 500, 't'],
  ];
  R.b01s = (d, p) => {
    const r = b01g(d, p),
      cur = c58(r.cur),
      prev = r.prev ? c58(r.prev) : null;
    return {
      form: 'B01-DNSN',
      _nt: '58',
      title: 'BÁO CÁO TÌNH HÌNH TÀI CHÍNH',
      sub: 'Tại ngày ' + D.fmt(d),
      date: d,
      cur,
      prev,
      rows: lap(L581, cur, prev),
      diff: cur[200] - cur[500],
      cols: cotBC('CHỈ TIÊU', 'Số cuối năm', 'Số đầu năm'),
    };
  };
  const v58 = v => {
    if (!v) return v;
    const o = { 1: v[10] + v[22] + v[31], 2: v[11] - v[21] + v[23] + v[25] + v[26] + v[32], 10: v[51] + v[52] };
    o[3] = o[1] - o[2];
    o[20] = o[3] - o[10];
    return o;
  };
  R.b02s = (a, b, c, d) => {
    const r = b02g(a, b, c, d),
      cur = v58(r.cur),
      prev = v58(r.prev);
    return {
      form: 'B02-DNSN',
      _nt: '58',
      title: 'BÁO CÁO KẾT QUẢ HOẠT ĐỘNG KINH DOANH',
      sub: D.fmt(a) + ' – ' + D.fmt(b),
      period: { from: a, to: b },
      cur,
      prev,
      rows: lap(
        [
          ['1. Doanh thu và thu nhập thuần', 1],
          ['2. Các khoản chi phí', 2],
          ['3. Lợi nhuận kế toán trước thuế (03 = 01 - 02)', 3, 't'],
          ['4. Chi phí thuế thu nhập doanh nghiệp', 10],
          ['5. Lợi nhuận sau thuế (20 = 03 - 10)', 20, 't'],
        ],
        cur,
        prev,
      ),
      cols: cotBC('CHỈ TIÊU', 'Năm nay', 'Năm trước'),
    };
  };
  KT.bcTC = (p, py) => {
    const y = yOf(p.to),
      dn = D.addDays(D.iso(y, 1, 1), -1),
      a = p.from,
      b = p.to,
      c = py ? py(a) : undefined,
      d = py ? py(b) : undefined;
    return {
      133: [
        ['b01', 'B01a Tình hình tài chính', () => R.b01a(b, dn)],
        ['b02', 'B02 Kết quả kinh doanh', () => R.b02a(a, b, c, d)],
        ['b03', 'B03 Lưu chuyển tiền tệ', () => R.b03a(a, b, c, d)],
        ['f01', 'F01 Bảng cân đối tài khoản', () => R.f01(a, b)],
      ],
      58: [
        ['b01', 'B01 Tình hình tài chính', () => R.b01s(b, dn)],
        ['b02', 'B02 Kết quả kinh doanh', () => R.b02s(a, b, c, d)],
      ],
    }[KT.cheDo(y)];
  };

  /* ================= THUẾ THEO TỶ LỆ, SỔ SIÊU NHỎ VÀ HỘ KINH DOANH ================= */
  /* tỷ lệ trên doanh thu: [GTGT, TNCN của hộ, TNDN của công ty]. Tên nhóm theo tài khoản doanh thu */
  const NGANH = {
    5111: ['Phân phối, cung cấp hàng hóa', 0.01, 0.005, 0.005],
    5112: ['Sản xuất, vận tải, dịch vụ có gắn với hàng hóa', 0.03, 0.015, 0.01],
    5113: ['Dịch vụ, xây dựng không bao thầu vật liệu', 0.05, 0.02, 0.02],
    5118: ['Hoạt động kinh doanh khác', 0.02, 0.01, 0.01],
  };
  const nhom = co => (/^511[23]/.test(co) ? co.slice(0, 4) : /^(5118|711|515)/.test(co) ? '5118' : '5111');
  const NGUONG = 1e9;
  /** doanh thu theo nhóm ngành trong khoảng ngày: gồm cả thuế GTGT ghi trên hóa đơn (người bán nộp theo tỷ lệ), trừ hàng trả lại */
  KT.dtNganh = (a, b) => {
    const m = {},
      ls = [];
    KT.compute().lines.forEach(l => {
      if (l.date < a || l.date > b || l.close) return;
      let k = '',
        v = 0;
      if (/^511/.test(l.co)) {
        k = nhom(l.co);
        v = l.amt;
      } else if (/^521/.test(l.no)) {
        k = '5111';
        v = -l.amt;
      } else if (/^511/.test(l.no) && !/^(911|3331)/.test(l.co)) {
        k = nhom(l.no);
        v = -l.amt;
      } else if (/^3331/.test(l.co) && !/^33312/.test(l.co) && /^(111|112|131)/.test(l.no)) {
        k = '5111';
        v = l.amt;
        const v0 = KT.compute().voucherOf(l),
          ban = v0 && v0.lines.find(x => /^511/.test(x.co));
        if (ban) k = nhom(ban.co);
      }
      if (!k) return;
      m[k] = (m[k] || 0) + v;
      ls.push({ l, k, v });
    });
    return { m, ls, tong: Object.values(m).reduce((s, x) => s + x, 0) };
  };
  const pp58 = () => (S().company || {}).pp58 || '8',
    pp152 = () => (S().company || {}).pp152 || 'auto';
  const nop = (tk, a, b) => {
    let s = 0;
    KT.compute().lines.forEach(l => {
      if (l.date >= a && l.date <= b && l.no.startsWith(tk) && /^11/.test(l.co)) s += l.amt;
    });
    return s;
  };
  /** thuế của hộ kinh doanh theo năm, tính lũy kế đến ngày b */
  KT.thueHKD = (y, b) => {
    const [a, z] = D.yRange(y),
      d = b || z,
      c = S().company,
      dt = KT.dtNganh(a, d),
      pt = KT.tax.pretax(a, d),
      cp = pt.exp,
      t = dt.tong,
      duoi = t <= NGUONG,
      chon = pp152(),
      pp = duoi ? '0' : t > 3e9 ? 'tn' : chon === 'tn' ? 'tn' : 'tl';
    const g20 = y <= 2026 && c.hkGiam20 !== '0' ? 0.8 : 1;
    let gt = 0,
      tl = 0;
    const rows = Object.keys(dt.m)
      .sort()
      .map(k => {
        const n = NGANH[k],
          v = dt.m[k],
          g = duoi ? 0 : rnd(v * n[1] * g20),
          vuot = t > 0 ? (v / t) * Math.max(0, t - NGUONG) : 0,
          x = pp === 'tl' ? rnd(vuot * n[2]) : 0;
        gt += g;
        tl += x;
        return { k, ten: n[0], dt: v, tg: n[1] * g20, gt: g, tn: n[2], vuot: rnd(vuot), tncn: x };
      });
    const ts = t <= 3e9 ? 0.15 : t <= 50e9 ? 0.17 : 0.2,
      ln = Math.max(0, t - cp - 0);
    let tn = pp === 'tl' ? tl : pp === 'tn' ? rnd(ln * ts) : 0;
    const g30 = !duoi && t <= 10e9 && y >= 2026 && y <= 2027 && c.hkGiam30 !== '0' ? rnd(tn * 0.3) : 0;
    return {
      y,
      dt: t,
      cp,
      ln: t - cp,
      duoi,
      pp,
      ts,
      rows,
      gtgt: gt,
      tncn0: tn,
      g30,
      tncn: tn - g30,
      nopG: nop('3331', a, d),
      nopT: nop('3335', a, d),
    };
  };
  const ngang = (t, v, cls) => ({ c: '', ng: '', dg: t, v, _cls: cls || 'sub' });
  const COT = [
    { k: 'c', t: 'Số hiệu', w: 90 },
    { k: 'ng', t: 'Ngày, tháng', f: 'd' },
    { k: 'dg', t: 'Diễn giải', w: 320 },
    { k: 'v', t: 'Số tiền', f: 'n', a: 'r' },
  ];
  const so_ = (form, title, sub, a, b, cols, rows, nt) => ({ form, title, sub, period: { from: a, to: b }, cols, rows, _nt: nt });
  /* sổ doanh thu. kieu: 0 chỉ doanh thu, 'g' có GTGT, 't' có thuế thu nhập, 'gt' cả hai */
  const soDT = (form, nt, kieu, cot) => (a, b) => {
    const x = KT.dtNganh(a, b),
      rows = [];
    let tg = 0,
      tt = 0;
    const y = yOf(b),
      hk = nt === '152',
      H = hk ? KT.thueHKD(y, D.yRange(y)[1]) : null;
    Object.keys(x.m)
      .sort()
      .forEach((k, i) => {
        const n = NGANH[k],
          tyG = hk ? 0 : n[1] * (KT.tax.giam04(KT.tax.nhom04(k), b) ? 0.8 : 1);
        rows.push(ngang(i + 1 + '. ' + n[0], null, 'grp'));
        x.ls.filter(z => z.k === k).forEach(z => rows.push({ c: z.l.hd || z.l.ct, ng: z.l.date, dg: z.l.dg, v: z.v }));
        rows.push(ngang('Tổng cộng', x.m[k]));
        const r = hk ? H.rows.find(q => q.k === k) : null,
          g = hk ? (H.duoi ? 0 : rnd(x.m[k] * r.tg)) : rnd(x.m[k] * tyG),
          t = hk ? (r && r.dt ? rnd((r.tncn * x.m[k]) / r.dt) : 0) : rnd(x.m[k] * n[3]);
        if (/g/.test(kieu)) {
          tg += g;
          rows.push(ngang('Thuế GTGT (' + KT.pct(hk ? r.tg : tyG, 2) + ')', g, ''));
        }
        if (/t/.test(kieu)) {
          tt += t;
          rows.push(
            ngang(
              hk
                ? 'Thuế TNCN (' + KT.pct(n[2], 2) + ' phần doanh thu cả năm vượt 1 tỷ, chia theo tỷ trọng)'
                : 'Thuế TNDN (' + KT.pct(n[3], 2) + ')',
              t,
              '',
            ),
          );
        }
      });
    if (!rows.length) return so_(form, 'SỔ DOANH THU BÁN HÀNG HÓA, DỊCH VỤ', 'Không có doanh thu trong kỳ', a, b, cot || COT, [], nt);
    rows.push(ngang('TỔNG DOANH THU TRONG KỲ', x.tong, 'tot'));
    if (/g/.test(kieu)) rows.push(ngang('Tổng số thuế GTGT phải nộp', tg, 'tot'));
    if (/t/.test(kieu)) {
      if (hk && H.g30 && H.tncn0) {
        const gi = rnd((tt * H.g30) / H.tncn0);
        rows.push(ngang('Giảm 30% thuế TNCN', -gi, ''));
        tt -= gi;
      }
      rows.push(ngang('Tổng số thuế ' + (hk ? 'TNCN' : 'TNDN') + ' phải nộp', tt, 'tot'));
    }
    if (/g/.test(kieu) && nt === '58') rows.push(ngang('Đã nộp thuế GTGT trong kỳ', nop('3331', a, b), ''));
    return so_(form, 'SỔ DOANH THU BÁN HÀNG HÓA, DỊCH VỤ', '', a, b, cot || COT, rows, nt);
  };
  /* chi phí theo nhóm của mẫu: đúng bằng tổng chi phí trên báo cáo kết quả */
  const LCP = [
    ['a', 'a) Chi phí nguyên liệu, vật liệu, hàng hóa'],
    ['b', 'b) Chi phí tiền lương, bảo hiểm và các khoản chi cho người lao động'],
    ['c', 'c) Chi phí khấu hao tài sản cố định'],
    ['d', 'd) Chi phí dịch vụ mua ngoài'],
    ['e', 'đ) Chi phí trả lãi tiền vay'],
    ['g', 'e) Chi phí khác trực tiếp phục vụ sản xuất, kinh doanh'],
  ];
  const loaiCP = (no, co) =>
    /^635/.test(no)
      ? 'e'
      : /^(33[45]|338)/.test(co)
        ? 'b'
        : /^214/.test(co)
          ? 'c'
          : /^(15[1235678])/.test(co) || /^632/.test(no)
            ? 'a'
            : /^(64|62)\d*7/.test(no) || /^331/.test(co)
              ? 'd'
              : 'g';
  const soCP = (form, nt) => (a, b) => {
    const ls = [],
      L = KT.compute();
    L.lines.forEach(l => {
      if (l.date < a || l.date > b || l.close) return;
      const no = l.no,
        co = l.co,
        dt = /^(511|515|711)/;
      if (dt.test(co)) ls.push({ n: 'dt', l, v: l.amt });
      if (/^521/.test(no) || (dt.test(no) && !/^(911|521)/.test(co))) ls.push({ n: 'dt', l, v: -l.amt });
      const cp = /^(632|635|641|642|811)/;
      if (cp.test(no)) ls.push({ n: loaiCP(no, co), l, v: l.amt });
      if (cp.test(co)) ls.push({ n: loaiCP(co, no), l, v: -l.amt });
    });
    const rows = [],
      add = (n, t) => {
        const x = ls.filter(z => z.n === n),
          s = x.reduce((q, z) => q + z.v, 0);
        if (n !== 'dt' && !x.length) {
          rows.push(ngang(t, 0, ''));
          return 0;
        }
        rows.push(ngang(t, null, n === 'dt' ? 'grp' : 'sub'));
        x.forEach(z => rows.push({ c: z.l.ct, ng: z.l.date, dg: z.l.dg, v: z.v }));
        rows.push(ngang('Cộng', s));
        return s;
      };
    const d = add('dt', '1. Doanh thu và thu nhập');
    rows.push(ngang('2. Các khoản chi phí', null, 'grp'));
    let c = 0;
    LCP.forEach(x => {
      c += add(x[0], x[1]);
    });
    rows.push(ngang('Tổng chi phí', c, 'tot'));
    rows.push(ngang('Chênh lệch doanh thu trừ chi phí', d - c, 'tot'));
    const y = yOf(b);
    if (nt === '58') {
      const t = L.mov('821', a, b, { noClose: true }),
        dk = -L.balBefore('3334', a),
        p = t.n - t.c,
        da = nop('3334', a, b);
      rows.push(
        ngang('Thuế TNDN còn phải nộp đầu kỳ (1)', dk, ''),
        ngang('Thuế TNDN phải nộp trong kỳ (2)', p, ''),
        ngang('Thuế TNDN đã tạm nộp (3)', da, ''),
        ngang('Thuế TNDN còn phải nộp cuối kỳ (4 = 1 + 2 - 3)', dk + p - da, 'tot'),
      );
    } else {
      const H = KT.thueHKD(y);
      if (H.pp === 'tn') {
        const [y0, y1] = D.yRange(y);
        if (a === y0 && b === y1)
          rows.push(ngang('Thuế TNCN cả năm (' + KT.pct(H.ts, 0) + ' thu nhập' + (H.g30 ? ', đã giảm 30%' : '') + ')', H.tncn, 'tot'));
      }
    }
    return so_(form, 'SỔ CHI TIẾT DOANH THU, CHI PHÍ', '', a, b, COT, rows, nt);
  };
  const soKho = (form, nt) => (a, b) => {
    const rows = [],
      L = KT.compute();
    S().items.forEach(it => {
      const r = R.theKho(it.code, a, b);
      const o = r.rows || [];
      if (!o.length && !L.stockQty(it.code, b)) return;
      const ev = L.stockEv ? L.stockEv.get(it.code) || [] : null;
      if (!ev) return;
      let q = L.stockQty(it.code, D.addDays(a, -1)),
        g = 0;
      (S().opening || []).forEach(x => {
        if (x.vt === it.code) g += num(x.no) - num(x.co);
      });
      ev.forEach(x => {
        if (x.l.date < a) g += x.dv;
      });
      const k = ev.filter(x => x.l.date >= a && x.l.date <= b);
      if (!k.length && Math.abs(q) < 1e-9 && Math.abs(g) < 0.5) return;
      rows.push({ dg: it.code + ' – ' + it.name, _cls: 'grp' }, { dg: 'Số dư đầu kỳ', dvt: it.dvt, tq: q, tv: g });
      let nq = 0,
        nv = 0,
        xq = 0,
        xv = 0;
      k.forEach(x => {
        q += x.dq;
        g += x.dv;
        const vao = x.dq > 0;
        if (vao) {
          nq += x.dq;
          nv += x.dv;
        } else {
          xq -= x.dq;
          xv -= x.dv;
        }
        rows.push({
          c: x.l.ct,
          ng: x.l.date,
          dg: x.l.dg,
          dvt: it.dvt,
          gia: x.dq ? Math.abs(x.dv / x.dq) : 0,
          nq: vao ? x.dq : null,
          nv: vao ? x.dv : null,
          xq: vao ? null : -x.dq,
          xv: vao ? null : -x.dv,
          tq: q,
          tv: g,
        });
      });
      rows.push({ dg: 'Cộng phát sinh trong kỳ', nq, nv, xq, xv, _cls: 'sub' }, { dg: 'Số dư cuối kỳ', tq: q, tv: g, _cls: 'tot' });
    });
    [
      ['152', 'Nguyên liệu, vật liệu'],
      ['153', 'Công cụ, dụng cụ'],
      ['155', 'Thành phẩm'],
      ['156', 'Hàng hóa'],
    ].forEach(([tk, ten]) => {
      let g = S()
          .opening.filter(o => String(o.tk).startsWith(tk) && !o.vt)
          .reduce((q, o) => q + num(o.no) - num(o.co), 0),
        nv = 0,
        xv = 0;
      const k = [];
      L.lines.forEach(l => {
        if (l.vt || l.date > b) return;
        const v = (l.no.startsWith(tk) ? l.amt : 0) - (l.co.startsWith(tk) ? l.amt : 0);
        if (!v) return;
        if (l.date < a) g += v;
        else k.push([l, v]);
      });
      if (!k.length && Math.abs(g) < 0.5) return;
      rows.push({ dg: ten + ' chưa theo mã', _cls: 'grp' }, { dg: 'Số dư đầu kỳ', tv: g });
      k.forEach(([l, v]) => {
        g += v;
        if (v > 0) nv += v;
        else xv -= v;
        rows.push({ c: l.ct, ng: l.date, dg: l.dg, nv: v > 0 ? v : null, xv: v < 0 ? -v : null, tv: g });
      });
      rows.push({ dg: 'Cộng phát sinh trong kỳ', nv, xv, _cls: 'sub' }, { dg: 'Số dư cuối kỳ', tv: g, _cls: 'tot' });
    });
    const Q = (k, t) => ({ k, t, f: 'q', a: 'r' }),
      N = (k, t) => ({ k, t, f: 'n', a: 'r' });
    return so_(
      form,
      'SỔ CHI TIẾT VẬT LIỆU, DỤNG CỤ, SẢN PHẨM, HÀNG HÓA',
      rows.length ? '' : 'Không có hàng tồn kho',
      a,
      b,
      [
        COT[0],
        COT[1],
        { k: 'dg', t: 'Diễn giải', w: 220 },
        { k: 'dvt', t: 'Đơn vị tính' },
        N('gia', 'Đơn giá'),
        Q('nq', 'Nhập, số lượng'),
        N('nv', 'Nhập, thành tiền'),
        Q('xq', 'Xuất, số lượng'),
        N('xv', 'Xuất, thành tiền'),
        Q('tq', 'Tồn, số lượng'),
        N('tv', 'Tồn, thành tiền'),
      ],
      rows,
      nt,
    );
  };
  const soTien = (form, nt) => (a, b) => {
    const L = KT.compute(),
      rows = [];
    const phan = (t, tks) =>
      tks.forEach(([tk, ten]) => {
        const d = L.balBefore(tk, a);
        const ls = L.lines.filter(l => l.date >= a && l.date <= b && l.no.startsWith(tk) !== l.co.startsWith(tk));
        if (!ls.length && Math.abs(d) < 0.5) return;
        rows.push({ dg: t + (ten ? ' – ' + ten : ''), _cls: 'grp' }, { dg: 'Tồn đầu kỳ', thu: d });
        let x = 0,
          c = 0;
        ls.forEach(l => {
          const v = l.no.startsWith(tk);
          if (v) x += l.amt;
          else c += l.amt;
          rows.push({ c: l.ct, ng: l.date, dg: l.dg, thu: v ? l.amt : null, chi: v ? null : l.amt });
        });
        rows.push(
          { dg: tk[2] === '1' ? 'Tổng thu, tổng chi trong kỳ' : 'Tổng gửi vào, tổng rút ra trong kỳ', thu: x, chi: c, _cls: 'sub' },
          { dg: 'Tồn cuối kỳ', thu: d + x - c, _cls: 'tot' },
        );
      });
    phan('Tiền mặt', [['111', '']]);
    const con = S().accounts.filter(q => /^112\d/.test(q.code) && L.lines.some(l => l.no === q.code || l.co === q.code));
    phan(
      'Tiền gửi không kỳ hạn',
      con.length && !L.lines.some(l => l.no === '112' || l.co === '112') && !S().opening.some(o => String(o.tk) === '112')
        ? con.map(q => [q.code, q.name])
        : [['112', '']],
    );
    return so_(
      form,
      'SỔ CHI TIẾT TIỀN',
      '',
      a,
      b,
      [COT[0], COT[1], COT[2], { k: 'thu', t: 'Thu, gửi vào', f: 'n', a: 'r' }, { k: 'chi', t: 'Chi, rút ra', f: 'n', a: 'r' }],
      rows,
      nt,
    );
  };
  const soGTGT = (a, b) => {
    const L = KT.compute(),
      rows = [],
      dk = L.balBefore('133', a) + (L.balBefore('3331', a) - L.balBefore('33312', a));
    rows.push({
      dg: dk >= 0 ? 'Số dư đầu kỳ: còn được khấu trừ' : 'Số dư đầu kỳ: còn phải nộp',
      vao: dk > 0 ? dk : null,
      ra: dk < 0 ? -dk : null,
      _cls: 'sub',
    });
    let v = 0,
      r = 0;
    L.lines.forEach(l => {
      if (l.date < a || l.date > b) return;
      const vao = (/^133/.test(l.no) && !/^3331[^2]?/.test(l.co)) || (/^133/.test(l.no) && /^33312/.test(l.co)),
        ra = /^3331/.test(l.co) && !/^33312/.test(l.co) && !/^133/.test(l.no),
        gv = /^133/.test(l.co) && !/^3331/.test(l.no),
        gr = /^3331/.test(l.no) && !/^33312/.test(l.no) && !/^(133|11)/.test(l.co);
      if (vao || gv) {
        const x = vao ? l.amt : -l.amt;
        v += x;
        rows.push({ c: l.hd || l.ct, ng: l.date, dg: l.dg, vao: x });
      }
      if (ra || gr) {
        const x = ra ? l.amt : -l.amt;
        r += x;
        rows.push({ c: l.hd || l.ct, ng: l.date, dg: l.dg, ra: x });
      }
    });
    let dn = 0;
    L.lines.forEach(l => {
      if (l.date >= a && l.date <= b && /^3331/.test(l.no) && !/^33312/.test(l.no) && /^11/.test(l.co)) dn += l.amt;
    });
    let ho = 0;
    L.lines.forEach(l => {
      if (l.date >= a && l.date <= b && /^133/.test(l.co) && /^11/.test(l.no)) ho += l.amt;
    });
    if (ho) {
      v += ho;
    }
    const ck = dk + v - r + dn - ho;
    rows.push(
      { dg: 'Cộng phát sinh trong kỳ', vao: v, ra: r, _cls: 'sub' },
      { dg: 'Thuế GTGT đã nộp trong kỳ', ra: dn },
      { dg: 'Thuế GTGT đã được hoàn', vao: ho },
      {
        dg: ck >= 0 ? 'Số dư cuối kỳ: còn được khấu trừ' : 'Số dư cuối kỳ: còn phải nộp',
        vao: ck >= 0 ? ck : null,
        ra: ck < 0 ? -ck : null,
        _cls: 'tot',
      },
    );
    return so_(
      'S3b-DNSN',
      'SỔ THEO DÕI NGHĨA VỤ THUẾ GTGT',
      '',
      a,
      b,
      [COT[0], COT[1], COT[2], { k: 'vao', t: 'Thuế GTGT đầu vào', f: 'n', a: 'r' }, { k: 'ra', t: 'Thuế GTGT đầu ra', f: 'n', a: 'r' }],
      rows,
      '58',
    );
  };
  const soNo = (a, b) => {
    const L = KT.compute(),
      rows = [],
      nm = c => {
        const p = S().partners.find(x => x.code === c) || S().employees.find(x => x.code === c);
        return p ? p.name : c || 'Chưa gắn đối tượng';
      };
    const m = new Map(),
      g = c => m.get(c) || m.set(c, { t0: 0, t: 0, dt: 0, r0: 0, r: 0, dr: 0 }).get(c);
    const T = /^(131|138|141|244)/,
      P = /^(331|3388|344|341)/;
    const di = (tk, v, d, c) => {
      const x = g(c || '');
      if (T.test(tk)) {
        if (d < a) x.t0 += v;
        else if (v > 0) x.t += v;
        else x.dt -= v;
      } else if (P.test(tk)) {
        if (d < a) x.r0 -= v;
        else if (v < 0) x.r -= v;
        else x.dr += v;
      }
    };
    S().opening.forEach(o => di(String(o.tk), num(o.no) - num(o.co), '', o.dt));
    L.lines.forEach(l => {
      if (l.date > b) return;
      if (T.test(l.no) || P.test(l.no)) di(l.no, l.amt, l.date, l.dn || l.pt);
      if (T.test(l.co) || P.test(l.co)) di(l.co, -l.amt, l.date, l.dc || l.pt);
    });
    const s = { t: 0, dt: 0, ct: 0, r: 0, dr: 0, cr: 0 };
    [...m]
      .sort((x, y) => nm(x[0]).localeCompare(nm(y[0])))
      .forEach(([c, x]) => {
        const q = { dg: nm(c), t0: x.t0, t: x.t, dt: x.dt, ct: x.t0 + x.t - x.dt, r0: x.r0, r: x.r, dr: x.dr, cr: x.r0 + x.r - x.dr };
        if (Object.values(x).every(v => Math.abs(v) < 0.5)) return;
        rows.push(q);
        ['t0', 't', 'dt', 'ct', 'r0', 'r', 'dr', 'cr'].forEach(k => {
          s[k] = (s[k] || 0) + q[k];
        });
      });
    if (rows.length) rows.push(Object.assign({ dg: 'CỘNG', _cls: 'tot' }, s));
    const N = (k, t) => ({ k, t, f: 'n', a: 'r' });
    return so_(
      'S4a-DNSN',
      'SỔ CHI TIẾT THANH TOÁN CÔNG NỢ',
      '',
      a,
      b,
      [
        { k: 'dg', t: 'Đối tượng', w: 220 },
        N('t0', 'Phải thu đầu kỳ'),
        N('t', 'Số phải thu'),
        N('dt', 'Đã thu'),
        N('ct', 'Còn phải thu'),
        N('r0', 'Phải trả đầu kỳ'),
        N('r', 'Số phải trả'),
        N('dr', 'Đã trả'),
        N('cr', 'Còn phải trả'),
      ],
      rows,
      '58',
    );
  };
  const soVon = (a, b) => {
    const L = KT.compute(),
      rows = [];
    [
      ['1. Vốn góp của chủ sở hữu', /^(411|419)/],
      ['2. Lợi nhuận sau thuế chưa phân phối', /^421/],
      ['3. Các quỹ thuộc vốn chủ sở hữu', /^(41[2-8])/],
    ].forEach(([t, re], i) => {
      const la = x => re.test(x) && !(i === 2 && /^(411|419)/.test(x));
      let d = 0;
      S().opening.forEach(o => {
        if (la(String(o.tk))) d += num(o.co) - num(o.no);
      });
      const ls = [];
      L.lines.forEach(l => {
        const x = la(l.co),
          y = la(l.no);
        if (x === y) return;
        if (l.date < a) d += x ? l.amt : -l.amt;
        else if (l.date <= b) ls.push([l, x]);
      });
      if (i && !ls.length && Math.abs(d) < 0.5) return;
      rows.push({ dg: t, _cls: 'grp' }, { dg: 'Số dư đầu kỳ', du: d });
      let u = 0,
        g = 0;
      ls.forEach(([l, x]) => {
        d += x ? l.amt : -l.amt;
        if (x) u += l.amt;
        else g += l.amt;
        rows.push({ c: l.ct, ng: l.date, dg: l.dg, tang: x ? l.amt : null, giam: x ? null : l.amt, du: d });
      });
      rows.push({ dg: 'Cộng phát sinh', tang: u, giam: g, _cls: 'sub' }, { dg: 'Số dư cuối kỳ', du: d, _cls: 'tot' });
    });
    const N = (k, t) => ({ k, t, f: 'n', a: 'r' });
    return so_(
      'S4d-DNSN',
      'SỔ THEO DÕI VỐN CHỦ SỞ HỮU',
      '',
      a,
      b,
      [COT[0], COT[1], COT[2], N('tang', 'Tăng trong kỳ'), N('giam', 'Giảm trong kỳ'), N('du', 'Số dư')],
      rows,
      '58',
    );
  };
  const muon = (fn, form, nt, t) => (a, b) => Object.assign({}, fn(a, b), { form, _nt: nt }, t ? { title: t } : {});
  const soThueK = (form, nt) => (a, b) => {
    const r = R.qlThue(a, b),
      rows = r.rows.filter(x => !x._cls && !/^(3331|3334|3335)/.test(x.tk));
    return so_(
      form,
      'SỔ THEO DÕI NGHĨA VỤ THUẾ KHÁC',
      rows.length ? '' : 'Không phát sinh thuế khác',
      a,
      b,
      r.cols.filter(c => c.k !== 'tk'),
      rows,
      nt,
    );
  };
  const C3 = [COT[1], COT[2], COT[3]];
  KT.SOCD = {
    58: {
      S1: ['Sổ doanh thu bán hàng hóa, dịch vụ', soDT('S1-DNSN', '58', 'gt')],
      S2a: ['Sổ doanh thu bán hàng hóa, dịch vụ', soDT('S2a-DNSN', '58', 'g')],
      S2b: ['Sổ chi tiết doanh thu, chi phí', soCP('S2b-DNSN', '58')],
      S2c: ['Sổ chi tiết vật liệu, dụng cụ, sản phẩm, hàng hóa', soKho('S2c-DNSN', '58')],
      S2d: ['Sổ chi tiết tiền', soTien('S2d-DNSN', '58')],
      S3a: ['Sổ doanh thu bán hàng hóa, dịch vụ', soDT('S3a-DNSN', '58', 't')],
      S3b: ['Sổ theo dõi nghĩa vụ thuế GTGT', soGTGT],
      S4a: ['Sổ chi tiết thanh toán công nợ', soNo],
      S4b: ['Sổ tài sản cố định', muon((a, b) => R.tscd(a, b), 'S4b-DNSN', '58')],
      S4c: ['Sổ theo dõi nghĩa vụ thuế khác', soThueK('S4c-DNSN', '58')],
      S4d: ['Sổ theo dõi vốn chủ sở hữu', soVon],
    },
    152: {
      S1a: ['Sổ doanh thu bán hàng hóa, dịch vụ', soDT('S1a-HKD', '152', '', C3)],
      S2a: ['Sổ doanh thu bán hàng hóa, dịch vụ', soDT('S2a-HKD', '152', 'gt')],
      S2b: ['Sổ doanh thu bán hàng hóa, dịch vụ', soDT('S2b-HKD', '152', 'g')],
      S2c: ['Sổ chi tiết doanh thu, chi phí', soCP('S2c-HKD', '152')],
      S2d: ['Sổ chi tiết vật liệu, dụng cụ, sản phẩm, hàng hóa', soKho('S2d-HKD', '152')],
      S2e: ['Sổ chi tiết tiền', soTien('S2e-HKD', '152')],
      S3a: ['Sổ theo dõi nghĩa vụ thuế khác', soThueK('S3a-HKD', '152')],
    },
  };
  const BO58 = { 5: ['S1'], 6: ['S2a', 'S2b', 'S2c', 'S2d'], 7: ['S3a', 'S3b'], 8: ['S2b', 'S2c', 'S2d', 'S3b'] };
  /** sổ phải mở theo cách nộp thuế và sổ tự chọn */
  KT.soPhaiMo = (c, y) => {
    if (c === '58') return { can: BO58[pp58()], them: ['S4a', 'S4b', 'S4c', 'S4d'] };
    const H = KT.thueHKD(y);
    return {
      can: H.pp === '0' ? ['S1a'] : H.pp === 'tl' ? ['S2a'] : ['S2b', 'S2c', 'S2d', 'S2e'],
      them: ['S3a'].concat(H.pp === '0' ? ['S2e', 'S2d'] : []),
    };
  };

  /* ================= ĐỔI CHỮ THEO CHẾ ĐỘ (tài khoản, tên thông tư) ================= */
  const doi = c => (has(c) ? KT.tk133(c) : c);
  const chu133 = s =>
    s
      .replace(
        /((?:\bTK|(?:^|[^\p{L}])Nợ|(?:^|[^\p{L}])Có|[Tt]ài khoản)\s+)(\d{3,5}x?(?:(?:\s*[\/,+]\s*|\s+và\s+)\d{3,5})*)/gu,
        (m, a, b) => a + b.replace(/\d{3,5}/g, doi),
      )
      .replace(/\((\d{3,5})\)/g, (m, a) => '(' + doi(a) + ')')
      .replace(/^(\d{3,5}) (?=\p{Lu})/u, (m, a) => {
        const c = doi(a);
        return c + ' ';
      });
  const cotTK = /^(tk|nợ|có|tài khoản|mã tk|số hiệu tk|tk nợ|tk có|tk đ\.ứng|tk đối ứng|tk chi phí|tài khoản đối ứng)$/i;
  const vb = (h, c) => (c === '99' ? h : h.replace(/Thông tư (số )?99\/2025\/TT-BTC( ngày 27\/10\/2025)?/g, CD[c].vb));
  /** đổi trong một cây phần tử. Phần đã theo chế độ (data-nt) thì bỏ qua */
  const doiDom = (goc, c) => {
    if (!goc || c === '99') return;
    const doc = goc.ownerDocument;
    if (c === '133') {
      goc.querySelectorAll('table').forEach(t => {
        if (t.closest('[data-nt]') || t.dataset.d133) return;
        t.dataset.d133 = 1;
        const h = t.querySelector('thead tr:last-child') || t.rows[0];
        if (!h) return;
        let i = 0;
        const cs = [];
        [...h.cells].forEach(x => {
          if (cotTK.test(x.textContent.trim())) cs.push(i);
          i += x.colSpan || 1;
        });
        if (!cs.length) return;
        [...t.rows].forEach(r => {
          if (r === h) return;
          let k = 0;
          [...r.cells].forEach(x => {
            if (cs.includes(k) && !x.children.length && /^\s*\d{3,5}(\s*\/\s*\d{3,5})*\s*$/.test(x.textContent)) {
              x.textContent = x.textContent.replace(/\d{3,5}/g, doi);
              if (x.title) x.title = ten133(x.textContent.trim()) || x.title;
            }
            k += x.colSpan || 1;
          });
        });
      });
    }
    const w = doc.createTreeWalker(goc, 4),
      ns = [];
    while (w.nextNode()) ns.push(w.currentNode);
    ns.forEach(n => {
      const p = n.parentElement;
      if (!p || p._d === c || /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.tagName) || p.closest('[data-nt]')) return;
      const s = n.nodeValue;
      if (!/\d{2,}/.test(s)) return;
      let r = vb(s, c);
      if (c === '133' && !p.closest('datalist')) r = chu133(r);
      if (r !== s) {
        n.nodeValue = r;
      }
    });
    ns.forEach(n => {
      if (n.parentElement) n.parentElement._d = c;
    });
  };
  KT.dichHtml = (h, c) => {
    if (!c || c === '99' || /^<div data-nt/.test(h)) return h;
    const d = new DOMParser().parseFromString('<body>' + h + '</body>', 'text/html');
    doiDom(d.body, c);
    return '<div data-nt="' + c + '">' + d.body.innerHTML + '</div>';
  };
  /* báo cáo đã theo chế độ thì đánh dấu để không đổi lần nữa */
  const danh = (r, h) => (r && r._nt && h ? '<div data-nt="' + r._nt + '">' + vb(h, r._nt) + '</div>' : h);
  {
    UI.report.boc((tiep, r, o) => danh(r, tiep(r, o)));
    KT.forms2.book.boc((tiep, r) => danh(r, tiep(r)));
    UI.repTable.boc((tiep, r, o) => tiep(r, o));
    const d = KT.forms.render;
    KT.forms.render = r => (r && r._nt ? null : d(r));
  }

  /* ---- ô nhập tài khoản: hiện theo Thông tư 133, lưu theo Thông tư 99. Đổi giá trị trước khi phần xử lý đọc, trả lại sau ---- */
  const oTK = el => el && el.tagName === 'INPUT' && el.getAttribute('list') === 'dl-acc';
  const hienO = goc => {
    if (cd() !== '133') return;
    goc.querySelectorAll('input[list="dl-acc"]').forEach(x => {
      if (x._tk) return;
      x._tk = 1;
      const v = x.value.trim();
      x._goc = v;
      if (/^\d{3,}$/.test(v)) {
        x.value = KT.tk133(v);
        if (x.title && has(v)) x.title = ten133(x.value);
      }
    });
    goc.querySelectorAll('datalist#dl-acc').forEach(d => {
      if (d._tk) return;
      d._tk = 1;
      d.innerHTML = dsTK()
        .map(a => '<option value="' + E(a.code) + '">' + E(a.name) + '</option>')
        .join('');
    });
  };
  let dang = null;
  const truoc = e => {
    if (cd() !== '133' || !oTK(e.target)) return;
    const el = e.target;
    dang = { el, v: el.value };
    const s = KT.tkVao(el.value, el._goc);
    if (e.type === 'change') el._goc = s;
    el.value = s;
  };
  const sau = () => {
    if (dang && dang.el.isConnected) dang.el.value = /^\d{3,}$/.test(dang.v.trim()) ? KT.tk133(KT.tkVao(dang.v, dang.el._goc)) : dang.v;
    dang = null;
  };
  ['input', 'change', 'focusout'].forEach(t => {
    document.addEventListener(t, truoc, true);
    G.addEventListener(t, sau);
  });
  {
    const p0 = UI.parsePaste;
    UI.parsePaste = (t, x) => {
      const ls = p0(t, x);
      if (cd() === '133')
        ls.forEach(l => {
          ['no', 'co', 'tk'].forEach(k => {
            if (l[k]) l[k] = KT.tkVao(l[k]);
          });
        });
      return ls;
    };
  }
  ['psXls', 'psCsv'].forEach(n => {
    const g = KT[n];
    KT[n] = (rows, t) =>
      g(
        rows.map(l => (KT.cheDo(yOf(D.parse(l.ng))) === '133' ? Object.assign({}, l, { no: KT.tk133(l.no), co: KT.tk133(l.co) }) : l)),
        t,
      );
  });

  /* ================= MÀN HÌNH ================= */
  /* hộ kinh doanh: giấu cột tài khoản, ô tài khoản */
  const giauTK = goc => {
    goc.querySelectorAll('table').forEach(t => {
      if (t._an || t.closest('[data-nt]')) return;
      t._an = 1;
      const h = t.querySelector('thead tr:last-child');
      if (!h) return;
      let i = 0;
      const cs = [];
      [...h.cells].forEach(x => {
        if (cotTK.test(x.textContent.trim()) && !x.classList.contains('r')) {
          cs.push(i);
          x.style.display = 'none';
        }
        i += x.colSpan || 1;
      });
      if (cs.length)
        [...t.tBodies].forEach(b =>
          [...b.rows].forEach(r => {
            let k = 0;
            [...r.cells].forEach(x => {
              if (cs.includes(k)) x.style.display = 'none';
              k += x.colSpan || 1;
            });
          }),
        );
    });
    goc.querySelectorAll('#laphost input[list="dl-acc"],#modal input[data-i="wz"][list="dl-acc"]').forEach(x => {
      const l = x.closest('label');
      if (l && x.value) l.style.display = 'none';
    });
    goc.querySelectorAll('#wzdoc > .notice').forEach(x => {
      if (/^Định khoản/.test(x.textContent)) x.style.display = 'none';
    });
  };
  const veLai = () => {
    const c = cd();
    if (c === '99') return;
    const vung = [document.getElementById('page'), document.getElementById('modal'), document.getElementById('laphost')]
      .filter(Boolean)
      .concat(
        [...document.body.children].filter(
          x => x.id !== 'app' && !/^(SCRIPT|STYLE|IFRAME)$/.test(x.tagName) && !x.querySelector('#page,#modal'),
        ),
      );
    vung.forEach(v => {
      if (c === '133') hienO(v);
      if (c === '152') giauTK(v);
      doiDom(v, c);
    });
  };
  let hen = 0;
  const ob = new MutationObserver(ms => {
    if (cd() === '99' || hen) return;
    hen = 1;
    queueMicrotask(() => {
      hen = 0;
      ob.disconnect();
      try {
        veLai();
      } catch (e) {
        console.error(e);
      }
      gan();
    });
  });
  const gan = () => {
    const a = document.getElementById('app');
    if (a) ob.observe(document.body, { childList: true, subtree: true });
  };
  const AN152 = ['chot34', 'bctc', 'tndn', 'gtgt', 'hoanthue', 'gdlk', 'monbai', 'tudong', 'vongop', 'doichieu', 'don'];
  KT.anMenu = id => cd() === '152' && !UI.sub.hienHet && AN152.includes(id);
  /* Thông tư 58: năm tài chính bắt đầu từ 01/7/2026; Thông tư 152: từ 01/01/2026 */
  const chuaHL = (v, y) => {
    const d = D.yRange(y)[0];
    return v === '58' && d < '2026-07-01'
      ? 'Thông tư 58 áp dụng cho năm tài chính bắt đầu từ 01/7/2026 trở đi. Năm ' +
          y +
          ' bắt đầu ' +
          D.fmt(d) +
          ' nên chưa áp dụng được: năm này dùng Thông tư 133 (hoặc 132 cũ), chọn Thông tư 58 từ năm sau.'
      : v === '152' && d < '2026-01-01'
        ? 'Thông tư 152 có hiệu lực từ 01/01/2026, chưa áp dụng cho năm ' + y + '.'
        : '';
  };
  KT.cdChuaHL = chuaHL;
  const thanh = nam => {
    const y = nam || namXem(),
      c = KT.cheDo(y);
    return (
      '<label class="cdsel" title="Chế độ kế toán áp dụng năm ' +
      y +
      '"><select data-c="chedo" data-y="' +
      y +
      '" aria-label="Chế độ kế toán năm ' +
      y +
      '">' +
      ['99', '133', '152', '58']
        .map(k => '<option value="' + k + '"' + (k === c ? ' selected' : '') + '>' + E(CD[k].d) + '</option>')
        .join('') +
      '</select></label>'
    );
  };
  const LOI = {
    99: 'Sổ, báo cáo B01-DN đến B09-DN.',
    133: 'Tài khoản hiện theo Thông tư 133 (6421, 6422, 154, 2111…), sổ mẫu DNN, báo cáo B01a, B02, B03, F01. Gõ tài khoản theo Thông tư 133 khi nhập.',
    58: 'Sổ S1 đến S4 theo cách nộp thuế, báo cáo B01-DNSN, B02-DNSN.',
    152: 'Ẩn tài khoản Nợ, Có. Sổ S1a đến S3a, tính thuế GTGT và TNCN của hộ. Các mục chỉ dành cho công ty được ẩn, bấm Hiện ở cuối menu để xem lại.',
  };
  UI.chg.chedo = el => {
    const v = el.value,
      y = +el.dataset.y || namXem(),
      cu = KT.cheDo(y);
    el.value = cu;
    if (v === cu) return;
    if (KT.readOnly) {
      UI.toast('Bạn chỉ có quyền xem.');
      return;
    }
    const khoa = S().lockedUntil && S().lockedUntil >= D.iso(y, 1, 1);
    UI.ask(
      '<b>Đổi năm ' +
        y +
        ' sang ' +
        E(CD[v].t) +
        '?</b><br>' +
        (chuaHL(v, y) ? '<span class="notice warn" style="display:block;margin:8px 0">' + E(chuaHL(v, y)) + '</span>' : '') +
        E(LOI[v]) +
        '<br><br>Số liệu đã nhập giữ nguyên, đổi lại lúc nào cũng được. ' +
        (khoa ? '<b>Năm này đã khóa sổ một phần:</b> sổ đã in, báo cáo đã nộp phải khớp chế độ đã dùng. ' : '') +
        'Theo quy định, chế độ kế toán dùng thống nhất trong cả năm, chỉ đổi từ đầu năm tài chính.',
      'Đổi chế độ',
      () => {
        UI.closeModal();
        KT.snapshot();
        KT.datCheDo(y, v);
        KT.logAct && KT.logAct('Đổi chế độ kế toán năm ' + y + ' sang ' + CD[v].n, 1);
        KT.touch(true);
        UI.sub.bt = '';
        if (v === '152' && AN152.includes(UI.at)) UI.go('sach');
        else UI.render();
      },
    );
  };
  UI.truocVe.unshift(() => ob.disconnect());
  UI.sauVe.push(() => {
    const t = document.querySelector('.top .sp');
    if (t && !document.querySelector('.cdsel')) t.insertAdjacentHTML('beforebegin', thanh());
    try {
      veLai();
    } finally {
      gan();
    }
  });
  /* thẻ ở Công ty và hệ thống */
  const ht = UI.routes.ht,
    h0 = ht.fn;
  ht.fn = function () {
    const h = h0.apply(this, arguments),
      t = (UI.sub.ht || {}).t;
    if (t && t !== 'hoso') return h;
    const y = namXem(),
      c = cd(),
      cs = S().company,
      sel = (k, v, o) =>
        '<select data-c="co" data-k="' +
        k +
        '">' +
        o.map(x => '<option value="' + x[0] + '"' + (v === x[0] ? ' selected' : '') + '>' + E(x[1]) + '</option>').join('') +
        '</select>';
    const card =
      '<div class="card" id="cdcard"><h2>Chế độ kế toán</h2><div class="form" style="margin-top:8px"><label class="f"><span>Áp dụng cho năm ' +
      y +
      '</span>' +
      thanh()
        .replace(/^<label[^>]*>.*?<select/, '<select')
        .replace('</label>', '') +
      '</label><label class="f"><span>Từ năm ' +
      (y + 1) +
      '</span>' +
      thanh(y + 1)
        .replace(/^<label[^>]*>.*?<select/, '<select')
        .replace('</label>', '') +
      '<small class="muted">Chọn trước cho năm sau</small></label>' +
      (c === '58'
        ? '<label class="f"><span>Cách nộp thuế</span>' +
          sel('pp58', pp58(), [
            ['8', 'GTGT khấu trừ, TNDN theo thu nhập (Điều 8)'],
            ['6', 'GTGT theo tỷ lệ, TNDN theo thu nhập (Điều 6)'],
            ['7', 'GTGT khấu trừ, TNDN theo tỷ lệ (Điều 7)'],
            ['5', 'GTGT và TNDN theo tỷ lệ doanh thu (Điều 5)'],
          ]) +
          '<small class="muted">Quyết định phải mở sổ nào</small></label>'
        : '') +
      (c === '152'
        ? '<label class="f"><span>Thuế TNCN khi doanh thu trên 1 đến 3 tỷ</span>' +
          sel('pp152', pp152(), [
            ['auto', 'Theo tỷ lệ trên doanh thu'],
            ['tn', 'Theo thu nhập (doanh thu trừ chi phí)'],
          ]) +
          '<small class="muted">Trên 3 tỷ bắt buộc theo thu nhập</small></label><label class="f"><span>Giảm 20% tỷ lệ GTGT năm 2026</span>' +
          sel('hkGiam20', cs.hkGiam20 || '1', [
            ['1', 'Áp dụng'],
            ['0', 'Không, ngành không được giảm'],
          ]) +
          '<small class="muted">Ngành thuộc diện giảm thuế GTGT</small></label><label class="f"><span>Giảm 30% thuế TNCN 2026, 2027</span>' +
          sel('hkGiam30', cs.hkGiam30 || '1', [
            ['1', 'Áp dụng khi doanh thu đến 10 tỷ'],
            ['0', 'Không áp dụng'],
          ]) +
          '</label>'
        : '') +
      '</div><p class="muted small">' +
      E(LOI[c]) +
      '</p></div>';
    const i = h.indexOf('<div class="card"');
    return i < 0 ? card + h : h.slice(0, i) + card + h.slice(i);
  };
  /* báo cáo tài chính */
  const bc = UI.routes.bctc,
    bc0 = bc.fn,
    py = d => {
      const y = +d.slice(0, 4) - 1,
        m = d.slice(5, 7);
      return D.eom(d.slice(0, 7)) === d ? D.eom(y + '-' + m) : D.valid(y + d.slice(4)) || D.eom(y + '-' + m);
    };
  const khung = r => {
    UI.cur = r;
    return (
      '<div class="card"><div class="row noprint" style="margin-bottom:10px"><button class="btn sm" data-a="xlsrep">Xuất Excel</button><button class="btn sm" data-a="printrep">In</button></div>' +
      UI.report(r) +
      (r._nt === '152'
        ? '<div class="row" style="justify-content:flex-end;margin-top:22px;text-align:center"><div><b>Người đại diện hộ kinh doanh</b><br><span class="faint small">(Ký, họ tên)</span><br><br><br>' +
          E(S().company.giamDoc || '') +
          '</div></div>'
        : UI.signs()) +
      '</div>'
    );
  };
  bc.fn = function () {
    const c = cd(),
      p = UI.P();
    if (c === '99') return bc0.apply(this, arguments);
    if (c === '152')
      return '<div class="ph"><div><h1>Báo cáo tài chính</h1></div></div><div class="notice">Hộ kinh doanh theo Thông tư 152 không phải lập báo cáo tài chính. Xem <a href="#" data-a="go" data-id="sach">sổ kế toán</a> và <a href="#" data-a="go" data-id="thuehk">thuế hộ kinh doanh</a>.</div>';
    const ds = KT.bcTC(p, py);
    let t = UI.sub.bt;
    if (c === '133' && (t === 'b09' || t === 'rt'))
      return bc0.apply(this, arguments).replace(/<div class="tabs">.*?<\/div>/, () => tabs(ds, t, c));
    if (!ds.some(x => x[0] === t)) t = 'b01';
    const r = ds.find(x => x[0] === t)[2]();
    const w =
      t === 'b01'
        ? Math.abs(r.diff) > 0.5
          ? '<div class="notice bad">Tổng tài sản lệch tổng nguồn vốn ' + f(r.diff) + '. Xem Đối chiếu số liệu.</div>'
          : '<div class="notice ok">Tổng tài sản bằng tổng nguồn vốn.</div>'
        : '';
    return (
      '<div class="ph"><div><h1>Báo cáo tài chính</h1><div class="sub">' +
      E(CD[c].t) +
      '. Kỳ: ' +
      E(p.label) +
      '.</div></div></div>' +
      tabs(ds, t, c) +
      (chuaHL(c, yOf(p.to)) ? '<div class="notice warn small">' + E(chuaHL(c, yOf(p.to))) + '</div>' : '') +
      (c === '58' && /^[57]$/.test(pp58())
        ? '<div class="notice small">Công ty nộp TNDN theo tỷ lệ trên doanh thu không bắt buộc nộp hai báo cáo này, trừ khi quy định khác yêu cầu.</div>'
        : '') +
      w +
      khung(r)
    );
  };
  const tabs = (ds, t, c) =>
    '<div class="tabs">' +
    ds
      .map(x => [x[0], x[1]])
      .concat(
        c === '133'
          ? [
              ['b09', 'B09 Thuyết minh'],
              ['rt', 'Chỉ tiêu'],
            ]
          : [],
      )
      .map(x => '<button class="' + (t === x[0] ? 'on' : '') + '" data-a="bt" data-k="' + x[0] + '">' + E(x[1]) + '</button>')
      .join('') +
    '</div>';
  /* sổ sách theo Thông tư 58, 152 */
  const sc = UI.routes.sach,
    sc0 = sc.fn;
  sc.fn = function () {
    const c = cd(),
      p = UI.P(),
      o = (UI.sub.scd = Object.assign({ k: '' }, UI.sub.scd)),
      hl = chuaHL(c, yOf(p.to));
    if (c !== '58' && c !== '152') return sc0.apply(this, arguments);
    const B = KT.SOCD[c],
      m = KT.soPhaiMo(c, yOf(p.to));
    const mau = c === '58' ? '-DNSN' : '-HKD';
    if (o.k !== '*' && !B[o.k]) o.k = m.can[0];
    const nut = (k, x) =>
      '<button class="' +
      (o.k === k ? 'on' : '') +
      '" data-a="socd" data-k="' +
      k +
      '">' +
      k +
      mau +
      ' ' +
      E(B[k][0]) +
      (x || '') +
      '</button>';
    const con = Object.keys(B).filter(k => !m.can.includes(k) && !m.them.includes(k)),
      menu =
        '<div class="card flat lapl"><h3>Phải mở theo cách nộp thuế</h3>' +
        m.can.map(k => nut(k)).join('') +
        '<h3>Tự chọn</h3>' +
        m.them.map(k => nut(k)).join('') +
        (con.length ? '<h3>Cách nộp thuế khác</h3>' + con.map(k => nut(k)).join('') : '') +
        '<h3>Khác</h3><button class="' +
        (o.k === '*' ? 'on' : '') +
        '" data-a="socd" data-k="*">Các sổ chi tiết đầy đủ</button></div>';
    const main =
      o.k === '*'
        ? sc0.apply(this, arguments).replace(/<div class="ph">.*?<\/h1>.*?<\/div><\/div><\/div>/, '')
        : (() => {
            const r = B[o.k][1](p.from, p.to);
            r.sub = [r.sub, p.label].filter(Boolean).join('. ');
            return khung(r);
          })();
    return (
      '<div class="ph"><div><h1>Sổ kế toán</h1><div class="sub">' +
      E(CD[c].t) +
      '. Tính từ chứng từ đã nhập, không phải ghi lại.</div></div></div>' +
      (hl ? '<div class="notice warn small">' + E(hl) + '</div>' : '') +
      '<div class="lapg">' +
      menu +
      '<div style="min-width:0">' +
      main +
      '</div></div>'
    );
  };
  UI.act.socd = el => {
    UI.sub.scd = { k: el.dataset.k };
    UI.render();
  };
  /* thuế hộ kinh doanh */
  UI.route('thuehk', 'Thuế hộ kinh doanh', 'Thuế', true, () => {
    const y = namXem(),
      H = KT.thueHKD(y),
      k = (l, v, s) =>
        '<div class="kpi"><div class="l">' + l + '</div><div class="v">' + v + '</div><div class="s">' + (s || '') + '</div></div>',
      N = (k1, t) => ({ k: k1, t, f: 'n', a: 'r' });
    const r = {
      form: '',
      _nt: '152',
      title: 'BẢNG TÍNH THUẾ HỘ KINH DOANH NĂM ' + y,
      sub: H.duoi
        ? 'Doanh thu không quá 1 tỷ: không phải nộp thuế GTGT, TNCN'
        : 'Thuế TNCN ' + (H.pp === 'tl' ? 'theo tỷ lệ, tính trên phần doanh thu vượt 1 tỷ' : 'theo thu nhập, thuế suất ' + KT.pct(H.ts, 0)),
      period: { from: D.iso(y, 1, 1), to: D.iso(y, 12, 31) },
      cols: [
        { k: 'ten', t: 'Nhóm ngành', w: 260 },
        N('dt', 'Doanh thu'),
        { k: 'tg1', t: 'Tỷ lệ GTGT', a: 'r' },
        N('gt', 'Thuế GTGT'),
      ].concat(H.pp === 'tl' ? [N('vuot', 'Phần vượt 1 tỷ'), { k: 'tn1', t: 'Tỷ lệ TNCN', a: 'r' }, N('tncn', 'Thuế TNCN')] : []),
      rows: H.rows.map(x => Object.assign({}, x, { tg1: KT.pct(x.tg, 2), tn1: KT.pct(x.tn, 2) })),
    };
    if (r.rows.length)
      r.rows.push({
        ten: 'CỘNG',
        dt: H.dt,
        gt: H.gtgt,
        vuot: H.pp === 'tl' ? Math.max(0, H.dt - NGUONG) : null,
        tncn: H.pp === 'tl' ? H.tncn0 : null,
        _cls: 'tot',
      });
    if (H.pp === 'tn')
      r.rows.push(
        { ten: 'Chi phí trong năm', dt: H.cp },
        { ten: 'Thu nhập tính thuế', dt: Math.max(0, H.ln) },
        { ten: 'Thuế TNCN ' + KT.pct(H.ts, 0), dt: H.tncn0 },
      );
    if (H.g30) r.rows.push({ ten: 'Giảm 30% thuế TNCN', dt: -H.g30 });
    r.rows.push({ ten: 'Thuế TNCN phải nộp', dt: H.tncn, _cls: 'sub' });
    return (
      '<div class="ph"><div><h1>Thuế hộ kinh doanh ' +
      y +
      '</h1><div class="sub">Tính theo doanh thu, chi phí đã ghi. Đổi cách tính ở Công ty và hệ thống.</div></div></div>' +
      (cd() !== '152'
        ? '<div class="notice warn small">Năm này đang chọn ' +
          E(CD[cd()].t) +
          ', không phải hộ kinh doanh. Bảng dưới chỉ để tham khảo.</div>'
        : '') +
      '<div class="grid g4">' +
      k('Doanh thu cả năm', f(H.dt, 1), H.duoi ? 'Còn ' + f(NGUONG - H.dt) + ' đến ngưỡng 1 tỷ' : 'Trên ngưỡng 1 tỷ') +
      k('Thuế GTGT', f(H.gtgt, 1), 'Đã nộp ' + f(H.nopG, 1)) +
      k('Thuế TNCN', f(H.tncn, 1), 'Đã nộp ' + f(H.nopT, 1)) +
      k('Còn phải nộp', f(Math.max(0, H.gtgt - H.nopG) + Math.max(0, H.tncn - H.nopT), 1), '') +
      '</div>' +
      khung(r) +
      '<div class="notice small">Doanh thu đến 1 tỷ: thông báo doanh thu năm chậm nhất 31/01 năm sau. Doanh thu bán qua sàn đã bị sàn khấu trừ thuế thì trừ ra khi khai. Cho thuê nhà, thuốc lá, rượu và ngành đặc thù có tỷ lệ khác, chưa có trong bảng này.</div>'
    );
  });
  UI.routes.thuehk.show = () => cd() === '152';
  /* nhóm ngành đi theo loại doanh thu; hộ kinh doanh bán không tách thuế */
  UI.act.tplpick.boc((tiep, el) => {
    const r = tiep(el),
      t = UI.wz && UI.wz.t;
    if (t && (cd() === '152' || (cd() === '58' && /^[56]$/.test(pp58()))) && t.fields.some(x => x.k === 'thue')) {
      UI.wz.f.thue = '';
      UI.wzOpen();
    }
    return r;
  });
  /* thư viện sơ đồ: tự hiện tài khoản theo chế độ */
  {
    const sd = UI.routes.sodo,
      s0 = sd.fn;
    sd.fn = function () {
      const c = cd(),
        st = UI.sub.sodo;
      if (st && st._cd !== c) {
        if (st._cd || c === '133') st.tt = c === '133' ? '133' : '';
        st._cd = c;
      } else if (!st) UI.sub.sodo = { q: '', m: (S().company || {}).loaiHinh || 'TH', _cd: c, tt: c === '133' ? '133' : '' };
      const h = s0.apply(this, arguments);
      return UI.sub.sodo.tt === '133' ? '<div data-nt="133">' + h + '</div>' : h;
    };
  }

  /* ================= IN VÀ TẢI HÀNG LOẠT ================= */
  KT.cdCat = (A, p) => {
    const c = KT.cheDo(yOf(p.to));
    const boc = x => {
      const g = x.fn;
      x.fn = () => KT.dichHtml(g(), c);
      return x;
    };
    if (c === '99') return A;
    const ht2 = r => KT.forms2.book(r);
    const bcs =
      c === '152'
        ? []
        : KT.bcTC(p, py).map(x => ({
            g: 'bc',
            id: x[0],
            name: x[1].replace(/^\S+ /, ''),
            mau: '',
            note: CD[c].n,
            fn: () => ht2(x[2]()),
            _r: x[2],
          }));
    bcs.forEach(x => {
      x.mau = { 133: { b01: 'B01a-DNN', b02: 'B02-DNN', b03: 'B03-DNN', f01: 'F01-DNN' }, 58: { b01: 'B01-DNSN', b02: 'B02-DNSN' } }[c][
        x.id
      ];
    });
    A = A.filter(x => !(x.g === 'bc' && (c !== '133' || x.id !== 'b09')) && !(c === '152' && /^(gt|g1|g2|tn)$/.test(x.id)));
    A.forEach(x => {
      if (c === '133' && M99[x.mau]) x.mau = M99[x.mau];
      if (c === '133' && x.id === 'b09') x.mau = 'B09-DNN';
      if (c === '133' && x.id === 'sc') {
        const o = /TK (\d+)$/.exec(x.name);
        x.ve = ht2;
        x.rs = () =>
          (o
            ? [o[1]]
            : tren133(() => {
                const L = KT.compute(),
                  s = new Set();
                L.lines.forEach(l => {
                  if (l.date >= p.from && l.date <= p.to) {
                    s.add(l.no.slice(0, 3));
                    s.add(l.co.slice(0, 3));
                  }
                });
                S()
                  .accounts.filter(q => q.code.length === 3)
                  .forEach(q => {
                    if (Math.abs(L.bal(q.code, p.to)) > 0.5) s.add(q.code);
                  });
                return [...s].filter(Boolean).sort();
              })
          ).map(tk => tren133(() => dauRa(R.soCai(tk, p.from, p.to))));
      }
      boc(x);
    });
    const them = KT.SOCD[c]
      ? Object.keys(KT.SOCD[c]).map(k => ({
          g: 'so',
          id: 'cd_' + k,
          name: KT.SOCD[c][k][0],
          mau: k + (c === '58' ? '-DNSN' : '-HKD'),
          note: KT.soPhaiMo(c, yOf(p.to)).can.includes(k) ? 'Phải mở theo cách nộp thuế' : 'Tự chọn',
          rs: () => [KT.SOCD[c][k][1](p.from, p.to)],
          fn: () => ht2(KT.SOCD[c][k][1](p.from, p.to)),
        }))
      : [];
    if (them.length)
      A.forEach(x => {
        if (x.g === 'so') {
          x.note = 'Sổ chi tiết thêm';
          if (/-DN$/.test(x.mau)) x.mau = 'Tự thiết kế';
        }
      });
    return them.concat(
      A.filter(x => x.g === 'so'),
      bcs,
      A.filter(x => x.g !== 'so'),
    );
  };
  UI.locXem.push(h => KT.dichHtml(h, cd()));
  UI.truocXem.push((t, h, o) => {
    const c = cd();
    if (!o.excel) o.excel = () => UI.xlsDirect(o.name || 'bao-cao', t, h);
    if (o.note && c !== '99') o.note = vb(o.note, c).replace('Khung sổ theo Thông tư 99/2025/TT-BTC', 'Khung sổ theo ' + CD[c].vb);
  });

  /* xem trước chứng từ và mẫu in riêng: cũng có nút tải Excel, bản in và bản tải theo đúng chế độ */
  const boTK = h => {
    const d = new DOMParser().parseFromString('<body>' + h + '</body>', 'text/html');
    d.querySelectorAll('table').forEach(t => {
      const cs = t.rows[0]
        ? [...t.rows[0].cells].map((x, i) => (/^TK (Nợ|Có)$/.test(x.textContent.trim()) ? i : -1)).filter(i => i >= 0)
        : [];
      if (!cs.length) return;
      [...t.rows].forEach(r => {
        if ([...r.cells].some(x => x.colSpan > 1)) {
          const x = [...r.cells].find(q => q.colSpan > cs.length);
          if (x) x.colSpan -= cs.length;
          return;
        }
        cs.slice()
          .reverse()
          .forEach(i => {
            if (r.cells[i]) r.cells[i].remove();
          });
      });
    });
    d.querySelectorAll('div,td,span,p').forEach(x => {
      if (!x.children.length && /^\s*(Nợ|Có)( TK)?\s*:?\s*(\d{3,5}[\s\d.,:;()]*|\.*)$/.test(x.textContent)) x.textContent = '';
    });
    const w = d.createTreeWalker(d.body, 4);
    while (w.nextNode()) {
      const n = w.currentNode;
      if (/^\s*(Nợ|Có)\s*(TK)?\s*:/.test(n.nodeValue)) n.nodeValue = '';
    }
    return d.body.innerHTML;
  };
  {
    UI.act.vxls = () => {
      UI.taiXlsx(UI.vp.name || 'chung-tu', [{ name: UI.vp.name || 'Chứng từ', html: UI.vp.h }]);
    };
    UI.modal.boc((tiep, t, b, ft, w) =>
      tiep(
        t,
        b,
        ft && /data-a="vdoprint"/.test(ft) && !/pvxls/.test(ft)
          ? ft.replace(/(<button[^>]*data-a="vdoprint")/, '<button class="btn" data-a="vxls">Tải Excel</button>$1')
          : ft,
        w,
      ),
    );
    UI.locPhieu.push((h, v) => (KT.cheDo(yOf(v.date)) === '152' ? boTK(h) : h));
  }

  /* ================= FILE EXCEL THẬT (.xlsx) TỪ BẢN IN ================= */
  const X = s =>
    String(s)
      .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  const cotX = i => {
    let s = '';
    i++;
    while (i) {
      const m = (i - 1) % 26;
      s = String.fromCharCode(65 + m) + s;
      i = (i - m - 1) / 26;
    }
    return s;
  };
  /* kiểu ô: 0 thường, 1 đậm, 2 tiêu đề, 3 đầu bảng, 4 chữ có khung, 5 chữ đậm có khung, 6 số, 7 số đậm, 8 ngày, 9 giữa có khung, 10 số lẻ, 11 giữa thường, 12 giữa đậm */
  const STY =
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="170" formatCode="#,##0;\\-#,##0;\\-"/><numFmt numFmtId="171" formatCode="dd/mm/yyyy"/></numFmts><fonts count="3"><font><sz val="11"/><name val="Times New Roman"/></font><font><b/><sz val="11"/><name val="Times New Roman"/></font><font><b/><sz val="14"/><name val="Times New Roman"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE8EDF7"/></patternFill></fill></fills><borders count="2"><border/><border><left style="thin"/><right style="thin"/><top style="thin"/><bottom style="thin"/></border></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="13">' +
    [
      [0, 0, 0, 0, 'left'],
      [0, 1, 0, 0, 'left'],
      [0, 2, 0, 0, 'center'],
      [0, 1, 2, 1, 'center'],
      [0, 0, 0, 1, 'left'],
      [0, 1, 0, 1, 'left'],
      [170, 0, 0, 1, 'right'],
      [170, 1, 0, 1, 'right'],
      [171, 0, 0, 1, 'center'],
      [0, 0, 0, 1, 'center'],
      [4, 0, 0, 1, 'right'],
      [0, 0, 0, 0, 'center'],
      [0, 1, 0, 0, 'center'],
    ]
      .map(
        x =>
          '<xf numFmtId="' +
          x[0] +
          '" fontId="' +
          x[1] +
          '" fillId="' +
          x[2] +
          '" borderId="' +
          x[3] +
          '" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="' +
          x[4] +
          '" vertical="center" wrapText="1"/></xf>',
      )
      .join('') +
    '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  const trang = html => {
    const d = new DOMParser().parseFromString('<body>' + html + '</body>', 'text/html'),
      rows = [],
      mg = [],
      wd = [];
    let W = 1;
    d.querySelectorAll('style,script,button').forEach(x => x.remove());
    const kieu = el => {
      let b = false,
        c = false,
        r = false;
      for (let e = el; e && e.tagName !== 'BODY' && e.tagName !== 'TABLE'; e = e.parentElement) {
        const s = e.getAttribute('style') || '';
        if (/font-weight:\s*(bold|[67]\d\d)/.test(s) || /^(TH|B|H[1-6])$/.test(e.tagName) || /\b(tot|sub|grp)\b/.test(e.className || ''))
          b = true;
        if (/text-align:\s*center/.test(s) || /\bc\b/.test(e.className || '')) c = true;
        if (/text-align:\s*right/.test(s) || /\b(r|num)\b/.test(e.className || '')) r = true;
      }
      return { b, c, r };
    };
    const chu = el => {
      const c = el.cloneNode(true);
      c.querySelectorAll('br').forEach(x => x.replaceWith('\n'));
      c.querySelectorAll('div,p,li,h1,h2,h3,h4').forEach(x => {
        x.prepend('\n');
        x.append('\n');
      });
      c.querySelectorAll('input[type=checkbox]').forEach(x => x.replaceWith(x.checked ? '[x] ' : '[ ] '));
      return c.textContent
        .replace(/[ \t\u00a0]+/g, ' ')
        .replace(/ ?\n ?/g, '\n')
        .replace(/\n{2,}/g, '\n')
        .trim();
    };
    const dong = (t, k) => {
      if (!t) return;
      rows.push({ full: 1, c: [{ t, s: k.h ? 2 : k.c ? (k.b ? 12 : 11) : k.b ? 1 : 0 }] });
    };
    const bang = tb => {
      if (
        !/border/.test(tb.innerHTML) &&
        !tb.querySelector('th,[colspan]') &&
        [...tb.rows].every(r => r.cells.length > 1 && r.cells.length < 5)
      ) {
        [...tb.rows].forEach(r => rows.push({ sign: 1, c: [...r.cells].map((x, i) => ({ x: i, t: chu(x), s: kieu(x).c ? 11 : 0 })) }));
        return;
      }
      const khung = /border[^;"]*1px|border:/.test(tb.innerHTML) || /\bt\b/.test(tb.className) || !!tb.querySelector('th'),
        occ = {};
      [...tb.rows].forEach((tr, i) => {
        const o = { c: [] },
          y = rows.length;
        let x = 0;
        [...tr.cells].forEach(td => {
          while (occ[i + ',' + x]) x++;
          const cs = td.colSpan || 1,
            rs = td.rowSpan || 1;
          for (let a = 0; a < rs; a++) for (let b = 0; b < cs; b++) if (a || b) occ[i + a + ',' + (x + b)] = 1;
          const t = chu(td),
            k = kieu(td),
            so = /^[(−-]?\d{1,3}(\.\d{3})+(,\d+)?\)?$/.test(t) || (k.r && /^[(−-]?\d+(,\d+)?\)?$/.test(t)),
            ng = /^\d{2}\/\d{2}\/\d{4}$/.test(t);
          let v = t,
            s = khung ? (td.tagName === 'TH' ? 3 : k.b ? 5 : k.c ? 9 : 4) : k.c ? (k.b ? 12 : 11) : k.b ? 1 : 0;
          if (so && khung) {
            v = +t.replace(/[().−-]/g, '').replace(',', '.') * (/^[(−-]/.test(t) ? -1 : 1);
            s = Number.isInteger(v) ? (k.b ? 7 : 6) : 10;
          } else if (khung && k.r && t === '-') {
            v = 0;
            s = k.b ? 7 : 6;
          } else if (khung && ng && td.tagName !== 'TH') {
            const [a, b, c] = t.split('/').map(Number);
            v = Math.round(Date.UTC(c, b - 1, a) / 864e5) + 25569;
            s = 8;
          }
          o.c.push({ x, v, t, s });
          if (cs > 1 || rs > 1) mg.push([y, x, y + rs - 1, x + cs - 1, s]);
          if (cs === 1 && khung) wd[x] = Math.max(wd[x] || 0, Math.min(46, ...[Math.max(...t.split('\n').map(z => z.length))]));
          x += cs;
        });
        W = Math.max(W, x);
        rows.push(o);
      });
      rows.push({ c: [] });
    };
    const di = el => {
      for (const n of [...el.childNodes]) {
        if (n.nodeType === 3) {
          const t = n.nodeValue.replace(/\s+/g, ' ').trim();
          if (t) dong(t, kieu(n.parentElement));
          continue;
        }
        if (n.nodeType !== 1) continue;
        if (n.tagName === 'TABLE') {
          if (n.querySelector('table')) {
            [...n.rows].forEach(r => [...r.cells].forEach(di));
          } else bang(n);
        } else if (n.querySelector('table')) di(n);
        else if (/page-break-before/.test(n.getAttribute('style') || '') && !n.textContent.trim()) rows.push({ c: [] });
        else {
          const con = [...n.children].filter(x => /^(DIV|P|H\d|UL|OL|LI)$/.test(x.tagName));
          if (con.length > 1 && !/flex/.test(n.getAttribute('style') || '')) di(n);
          else if (con.length > 1) {
            const o = { c: [] };
            con.forEach((x, i) => o.c.push({ x: i * 2, t: chu(x), s: 11 }));
            o.sign = 1;
            rows.push(o);
          } else
            dong(
              chu(n),
              Object.assign(kieu(n.firstElementChild && n.children.length === 1 ? n.firstElementChild : n), {
                h: /^H[12]$/.test(n.tagName) || !!n.querySelector('h1,h2'),
              }),
            );
        }
      }
    };
    di(d.body);
    return { rows, mg, wd, W: Math.max(W, 6) };
  };
  const sheet = html => {
    const t = trang(html),
      W = t.W,
      out = [],
      mg = t.mg.map(m => [m[0], m[1], m[2], m[3]]);
    const them = {};
    t.mg.forEach(m => {
      for (let y = m[0]; y <= m[2]; y++) for (let x = m[1]; x <= m[3]; x++) if (y !== m[0] || x !== m[1]) them[y + ',' + x] = m[4];
    });
    t.rows.forEach((r, y) => {
      const cs = {};
      let cao = 1;
      r.c.forEach((c, i) => {
        let x = c.x || 0;
        if (r.sign) {
          const n = r.c.length;
          x = Math.floor((i * W) / n);
          const z = Math.max(x, Math.floor(((i + 1) * W) / n) - 1);
          if (z > x) mg.push([y, x, y, z]);
        }
        cs[x] = c;
        const rong = r.full ? 100 : Math.max(8, t.wd[x] || 14);
        cao = Math.max(
          cao,
          String(c.t || '')
            .split('\n')
            .reduce((s, l) => s + Math.max(1, Math.ceil(l.length / (rong + 2))), 0),
        );
      });
      if (r.full && W > 1) mg.push([y, 0, y, W - 1]);
      Object.keys(them).forEach(k => {
        const [a, b] = k.split(',').map(Number);
        if (a === y && !cs[b]) cs[b] = { t: '', s: them[k] };
      });
      out.push(
        '<row r="' +
          (y + 1) +
          '"' +
          (cao > 1 ? ' ht="' + Math.min(400, cao * 15 + 2) + '" customHeight="1"' : '') +
          '>' +
          Object.keys(cs)
            .map(Number)
            .sort((a, b) => a - b)
            .map(x => {
              const c = cs[x],
                ref = cotX(x) + (y + 1);
              return typeof c.v === 'number'
                ? '<c r="' + ref + '" s="' + c.s + '"><v>' + c.v + '</v></c>'
                : c.t
                  ? '<c r="' + ref + '" s="' + c.s + '" t="inlineStr"><is><t xml:space="preserve">' + X(c.t) + '</t></is></c>'
                  : '<c r="' + ref + '" s="' + c.s + '"/>';
            })
            .join('') +
          '</row>',
      );
    });
    const co = [];
    for (let i = 0; i < W; i++)
      co.push('<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + (Math.max(9, t.wd[i] || 12) + 2) + '" customWidth="1"/>');
    return (
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><cols>' +
      co.join('') +
      '</cols><sheetData>' +
      out.join('') +
      '</sheetData>' +
      (mg.length
        ? '<mergeCells count="' +
          mg.length +
          '">' +
          mg.map(m => '<mergeCell ref="' + cotX(m[1]) + (m[0] + 1) + ':' + cotX(m[3]) + (m[2] + 1) + '"/>').join('') +
          '</mergeCells>'
        : '') +
      '<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="' +
      (W > 8 ? 'landscape' : 'portrait') +
      '" fitToWidth="1" fitToHeight="0"/></worksheet>'
    );
  };
  KT.xlsxBuf = async ds => new Uint8Array(await KT.xlsx(ds).arrayBuffer());
  /** ds = [{ name, html }] → Blob .xlsx, mỗi mục một trang tính, số là số, ngày là ngày */
  KT.xlsx = ds => {
    const ten = new Set(),
      nm = s => {
        let b =
            String(s || 'Trang')
              .replace(/[\\\/?*\[\]:']/g, ' ')
              .replace(/\s+/g, ' ')
              .trim()
              .slice(0, 31) || 'Trang',
          k = b,
          i = 2;
        while (ten.has(k.toLowerCase())) {
          const h = ' ' + i++;
          k = b.slice(0, 31 - h.length) + h;
        }
        ten.add(k.toLowerCase());
        return k;
      },
      sh = ds.map(x => ({ n: nm(x.name), x: sheet(x.html) })),
      H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    return KT.zip(
      [
        {
          name: '[Content_Types].xml',
          data:
            H +
            '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
            sh
              .map(
                (x, i) =>
                  '<Override PartName="/xl/worksheets/sheet' +
                  (i + 1) +
                  '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>',
              )
              .join('') +
            '</Types>',
        },
        {
          name: '_rels/.rels',
          data:
            H +
            '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
        },
        {
          name: 'xl/workbook.xml',
          data:
            H +
            '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' +
            sh.map((x, i) => '<sheet name="' + X(x.n) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>').join('') +
            '</sheets></workbook>',
        },
        {
          name: 'xl/_rels/workbook.xml.rels',
          data:
            H +
            '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
            sh
              .map(
                (x, i) =>
                  '<Relationship Id="rId' +
                  (i + 1) +
                  '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' +
                  (i + 1) +
                  '.xml"/>',
              )
              .join('') +
            '<Relationship Id="rIdS" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>',
        },
        { name: 'xl/styles.xml', data: H + STY },
      ].concat(sh.map((x, i) => ({ name: 'xl/worksheets/sheet' + (i + 1) + '.xml', data: x.x }))),
    );
  };
  const MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    sach = s =>
      String(s)
        .replace(/[\\\/:*?"<>|]+/g, '-')
        .slice(0, 90);
  UI.taiXlsx = (ten, ds) => {
    try {
      UI.downloadBlob(sach(ten) + '.xlsx', new Blob([KT.xlsx(ds)], { type: MIME }));
    } catch (e) {
      console.error(e);
      UI.toast('Không tạo được file Excel: ' + e.message);
    }
  };
  UI.xlsDirect = (name, title, html0) => {
    const html = UI.loc(html0),
      dau = /Đơn vị|Mẫu số/.test(html) || html.includes(S().company.name || '\u0001');
    UI.taiXlsx(name, [
      { name: title, html: (dau ? '' : '<b>' + E(S().company.name) + '</b><h2 style="text-align:center">' + E(title) + '</h2>') + html },
    ]);
  };
  /* Trung tâm in: tải Excel từng mục, nhiều mục (mỗi mục một trang tính) */
  const noi = x => {
    let h;
    try {
      h = x.fn();
    } catch (e) {
      h = '<p>Không lập được: ' + E(e.message) + '</p>';
    }
    return h;
  };
  UI.act.pcxls = el => {
    const x = UI.printCat().find(i => i.id === el.dataset.k);
    if (x)
      UI.taiXlsx((x.mau && !/tự thiết kế/i.test(x.mau) ? x.mau + ' ' : '') + x.name + ' ' + UI.P().label, [{ name: x.name, html: noi(x) }]);
  };
  UI.act.pcxlsall = () => {
    const o = (UI.sub.pc || UI.sub.in || {}).sel || UI.printSel(),
      l = UI.printCat().filter(x => o[x.id]),
      ne = l.filter(x => !UI.printEmpty(x));
    if (!ne.length) {
      UI.toast('Các mục đã chọn không có phát sinh trong kỳ');
      return;
    }
    UI.taiXlsx(
      'So sach bao cao ' + UI.P().label,
      ne.map(x => ({ name: x.name, html: noi(x) })),
    );
    if (ne.length < l.length) UI.toast('Đã bỏ ' + (l.length - ne.length) + ' mục không có phát sinh trong kỳ.');
  };

  /* ================= ĐỀ XUẤT CHO KHOẢN ĐÃ THU, ĐÃ CHI CHƯA CÓ HÓA ĐƠN ================= */
  KT.fix.propose.boc((tiep, i) => {
    if (i.code !== 'W35' || !i.ym) return tiep(i);
    const m = i.ym,
      t = m.slice(5) + '/' + m.slice(0, 4);
    return {
      key: 'W35|' + m + '|' + (i.pt || '') + '|' + i.lno + i.lco,
      desc: 'Chọn đúng bản chất khoản này. Ghi thì phần mềm ghi mọi khoản cùng loại của tháng ' + t + '.',
      fields: [
        {
          k: 'act',
          label: 'Khoản này là',
          ty: 'sel',
          opts: [
            ['', 'Chọn…'],
            ['ghi', 'Hàng đã giao, dịch vụ đã xong: ghi bút toán'],
            ['ung', 'Tiền ứng trước, đặt cọc: để nguyên, không nhắc nữa'],
          ],
          value: '',
        },
      ],
      apply: v => {
        if (!v.act) return 'W35: chưa chọn đây là khoản đã hoàn thành hay ứng trước';
        if (v.act === 'ung') {
          const r = S().reviewed || (S().reviewed = {});
          KT.audit()
            .filter(x => x.code === 'W35' && (x.pt || '') === (i.pt || '') && x.lno === i.lno && x.lco === i.lco)
            .forEach(x => {
              r[UI.rvKey(x)] = new Date().toISOString();
            });
          return '';
        }
        const A = KT.auto,
          a = A.accrue(m);
        if (!a.lines.length) return 'Không còn khoản nào của tháng ' + t;
        A.apply(a.tag, a.lines);
        return '';
      },
    };
  });
  veLai();
  gan();
})(typeof globalThis !== 'undefined' ? globalThis : window);
