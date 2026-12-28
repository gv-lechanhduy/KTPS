// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== CHI PHÍ THEO ĐƠN: mỗi đồng ở 621, 622, 623, 627, 154, 632 thuộc đơn hàng, công trình nào =====
   Đường đi chuẩn: chi phí (621, 622, 623, 627) → dở dang 154 → thành phẩm 155 hoặc giá vốn 632.
   Thông tư 133, 58 không dùng nhóm 62x, ghi thẳng vào 154: phần này nhận ra khoản mục theo tài khoản đối ứng.
   KT.cp.so(from, to)     bảng theo đơn: dau, cuoi dở dang 154; truc chi phí ghi trực tiếp; chia phần chi phí chung; cho phần chưa kết chuyển;
                          nk nhập kho 155; gv giá vốn từ 154; gt giá vốn không qua 154; dt doanh thu; lai, có dòng “chưa gắn đơn”, tổng khớp Sổ cái
   KT.cp.dong(dh, a, b)   từng dòng sổ của một đơn, gom theo nhóm
   KT.cp.chua(a, b)       dòng chi phí chưa rõ của đơn nào, kèm đơn gợi ý và lý do
   KT.cp.thang632(a, b)   dòng ghi thẳng vào 632 không qua 154, 155, 156 */
(function (G) {
  'use strict';
  const KT = G.KT,
    D = KT.d,
    S = () => KT.S,
    f = KT.f,
    num = KT.num,
    nz = KT.imp.norm,
    st = v => String(v == null ? '' : v),
    CP = (KT.cp = {});
  const goc = l => l.src || l,
    chu = s =>
      ' ' +
      nz(s)
        .replace(/[^a-z0-9]+/g, ' ')
        .trim() +
      ' ',
    co = (cau, t) => t.length > 3 && cau.includes(t); // cả hai đã qua chu(): so nguyên từ
  const donCua = ma => S().orders.find(o => o.code === ma),
    sua = l => {
      const lk = S().lockedUntil;
      return !l.tag && !(lk && l.date <= lk);
    };
  CP.KHOAN = [
    ['621', 'Nguyên vật liệu'],
    ['622', 'Nhân công'],
    ['623', 'Máy thi công'],
    ['627', 'Chi phí chung'],
  ];

  /* ================= 1. MỘT DÒNG SỔ LÀ GÌ TRONG GIÁ THÀNH ================= */
  const theoCo = c => (/^15[23]/.test(c) ? '621' : /^(334|338)/.test(c) ? '622' : '627');
  /** { k: nhóm, kh: khoản mục, v: số tiền có dấu }. Nhóm: cp chi phí phát sinh, kc kết chuyển vào 154, nk nhập kho thành phẩm, gv giá vốn từ 154,
    gt giá vốn không qua 154, vuot chi phí không tính vào giá thành, giam giảm khác của 154, dt doanh thu, bh chi phí bán hàng, quản lý gắn đơn */
  const loai = l => {
    const n = st(l.no),
      c = st(l.co),
      v = l.amt,
      k = /^62[1237]/,
      kn = (k.exec(n) || [])[0],
      kc = (k.exec(c) || [])[0];
    if (l.close || !v || /^911/.test(n) || /^911/.test(c)) return null;
    if (/^154/.test(n))
      return kc
        ? { k: 'kc', kh: kc, v }
        : /^(154|155|632)/.test(c)
          ? /^154/.test(c)
            ? null
            : { k: /^155/.test(c) ? 'nk' : 'gv', v: -v }
          : { k: 'cp', kh: theoCo(c), v, vao: 1 };
    if (/^154/.test(c)) return /^15[57]/.test(n) ? { k: 'nk', v } : /^632/.test(n) ? { k: 'gv', v } : kn ? null : { k: 'giam', v };
    if (kn) return kc ? null : { k: 'cp', kh: kn, v };
    if (kc) return /^632/.test(n) ? { k: 'vuot', kh: kc, v } : { k: 'cp', kh: kc, v: -v };
    if (/^632/.test(n)) return { k: 'gt', v };
    if (/^632/.test(c)) return { k: 'gt', v: -v };
    if (/^511/.test(c)) return { k: 'dt', v };
    if (/^(511|521)/.test(n)) return /^521/.test(c) ? null : { k: 'dt', v: -v };
    if (/^521/.test(c)) return { k: 'dt', v };
    if (/^64/.test(n)) return { k: 'bh', v };
    return null;
  };
  CP.loai = loai;

  /* ================= 2. SỔ THEO DÕI ================= */
  const RONG = () => ({
    dau: 0,
    truc: { 621: 0, 622: 0, 623: 0, 627: 0 },
    chia: { 621: 0, 622: 0, 623: 0, 627: 0 },
    vao: 0,
    nk: 0,
    gv: 0,
    giam: 0,
    vuot: 0,
    gt: 0,
    dt: 0,
    bh: 0,
    cuoi: 0,
    cho: 0,
    n: 0,
  });
  /** chi phí chung chia cho đơn = số kết chuyển vào 154 của đơn trừ số ghi trực tiếp; tính theo từng kỳ giá thành đã kết chuyển.
    Chi phí 62x ghi trước ngày from nhưng kết chuyển trong kỳ xem (giá thành theo quý, năm) thì tính vào kỳ xem */
  CP.so = (from, to) => {
    const kyNho = new Map(),
      kyCua = m => kyNho.get(m) || kyNho.set(m, KT.auto.kySX(m)).get(m),
      tre = KT.auto.ketTre();
    const L = KT.compute(),
      m = new Map(),
      lay = d => m.get(d) || m.set(d, RONG()).get(d),
      thang = new Map();
    S().orders.forEach(o => lay(o.code));
    lay('');
    S().opening.forEach(o => {
      if (!/^154/.test(st(o.tk))) return;
      const v = num(o.no) - num(o.co),
        r = lay(o.dh || '');
      r.dau += v;
      r.cuoi += v;
    });
    L.lines.forEach(l => {
      if (l.date > to) return;
      const x = loai(l);
      if (!x || (x.k === 'bh' && !l.dh)) return;
      const r = lay(l.dh || ''),
        vao = x.k === 'kc' || x.vao ? x.v : 0,
        bien = vao || (/^(nk|gv|giam)$/.test(x.k) ? -x.v : 0);
      r.cuoi += bien;
      const thg = l.date.slice(0, 7);
      if (l.date < from) {
        r.dau += bien;
        if (!x.kh || x.vao || x.k === 'kc') return;
        const k = kyCua(thg);
        if (k.dau === k.cuoi || k.to < from || k.to > to) return;
      }
      r.n++;
      r.vao += vao;
      if (x.k === 'cp') r.truc[x.kh] += x.v;
      else if (x.k === 'vuot') {
        r.vuot += x.v;
        r.gt += x.v;
        r.truc[x.kh] -= x.v;
      } else if (x.k !== 'kc') r[x.k] += x.v;
      if (x.k === 'kc' || (x.kh && !x.vao)) {
        const ph = x.k === 'kc' && tre.get(l.id),
          kt = kyCua(ph ? ph[0].m : thg).key + x.kh,
          t = thang.get(kt) || thang.set(kt, { kh: x.kh, kc: new Map(), cp: new Map(), co: 0 }).get(kt),
          o = x.k === 'kc' ? t.kc : t.cp,
          d = l.dh || '';
        if (x.k === 'kc') t.co = 1;
        o.set(d, (o.get(d) || 0) + (x.k === 'vuot' ? -x.v : x.v));
      }
    });
    thang.forEach(t => {
      if (!t.co) {
        t.cp.forEach((v, d) => {
          lay(d).cho += v;
        });
        return;
      }
      new Set([...t.kc.keys(), ...t.cp.keys()]).forEach(d => {
        lay(d).chia[t.kh] += (t.kc.get(d) || 0) - (t.cp.get(d) || 0);
      });
    });
    const tt = new Map(KT.dmdoc.orderStat(to).map(x => [x.o.code, x.tt])),
      sum = o => Object.values(o).reduce((a, b) => a + b, 0);
    const rows = [...m].map(([dh, r]) => {
      const o = donCua(dh);
      return Object.assign(r, {
        dh,
        o,
        ten: o ? o.name : '',
        loai: o ? o.loai || 'SX' : '',
        kh: o ? o.kh || '' : '',
        cp: sum(r.truc),
        cc: sum(r.chia),
        giaVon: r.gv + r.gt,
        lai: r.dt - r.gv - r.gt - r.bh,
        tt: tt.get(dh) || '',
        moi: !!dh && !o,
      });
    });
    const TONG = ['dau', 'cp', 'cc', 'vao', 'nk', 'gv', 'giam', 'vuot', 'gt', 'dt', 'bh', 'cuoi', 'giaVon', 'lai'],
      tong = Object.fromEntries(TONG.map(k => [k, rows.reduce((s, r) => s + r[k], 0)]));
    ['truc', 'chia'].forEach(k => {
      tong[k] = {};
      CP.KHOAN.forEach(h => {
        tong[k][h[0]] = rows.reduce((s, r) => s + r[k][h[0]], 0);
      });
    });
    const co0 = r => r.dau || r.n || Math.abs(r.cuoi) > 0.5;
    return {
      rows: rows.filter(r => r.dh && (co0(r) || r.o)).sort((a, b) => !!co0(b) - !!co0(a) || (a.dh < b.dh ? -1 : 1)),
      chua: rows.find(r => !r.dh),
      tong,
      coDon: S().orders.length > 0 || rows.some(r => r.moi),
    };
  };
  /** Sổ cái: dư 154 và phát sinh các tài khoản, để đối chiếu với tổng của sổ theo đơn */
  CP.khop = (from, to) => {
    const L = KT.compute(),
      t = CP.so(from, to).tong,
      p = (a, s) => L.mov(a, from, to, { noClose: true })[s],
      dem = [
        ['Dư cuối TK 154', t.cuoi, L.bal('154', to)],
        ['Dư đầu TK 154', t.dau, L.balBefore('154', from)],
        ['Giá vốn TK 632', t.giaVon, p('632', 'n') - p('632', 'c')],
      ];
    return dem.map(([ten, so, cai]) => ({ ten, so, cai, lech: KT.rnd(so - cai) }));
  };

  /** đang ở giữa kỳ tính giá thành (theo quý, năm): chi phí nằm ở 62x là đúng */
  const giuaKy = to => {
    const m = to.slice(0, 7),
      k = KT.auto.kySX(m);
    return k.cuoi > m && !KT.auto.hetKyKC(k, String(KT.compute().last).slice(0, 7));
  };
  /** việc còn phải làm của một đơn: [mức, câu, nút, việc] */
  CP.viec = (r, to) => {
    const o = r.o,
      L = [],
      them = (...x) => L.push(x);
    if (r.moi) {
      them('canh', 'Mã ' + r.dh + ' có trong sổ nhưng chưa có trong danh mục đơn hàng.', 'Tạo đơn', 'don38sua');
      return L;
    }
    if (!o) return L;
    const ht = D.parse(o.ht),
      dk = D.parse(o.dk),
      con = r.cuoi > 0.5;
    if (r.cho > 0.5 && !giuaKy(to)) them('canh', f(r.cho) + ' chi phí chưa kết chuyển vào 154.', 'Ghi bút toán tháng', 'mo38tudong');
    if (con && o.loai !== 'SX' && ht && ht <= to)
      them('canh', 'Đã hoàn thành ' + D.fmt(ht) + ' nhưng còn ' + f(r.cuoi) + ' ở 154.', 'Ghi bút toán tháng', 'mo38tudong');
    else if (con && r.dt > 0 && !r.giaVon)
      them('canh', 'Đã có doanh thu nhưng chi phí còn nằm ở 154. Xong rồi thì ghi ngày hoàn thành.', 'Ghi ngày', 'don38sua');
    else if (con && !ht && dk && dk < KT.d.today())
      them('hoi', 'Quá ngày dự kiến xong ' + D.fmt(dk) + '. Đã xong thì ghi ngày hoàn thành, chưa thì dời ngày.', 'Ghi ngày', 'don38sua');
    if (r.cuoi < -0.5) them('canh', 'Dở dang âm ' + f(-r.cuoi) + ': đã chuyển sang giá vốn, thành phẩm nhiều hơn chi phí tập hợp được.');
    if (r.dt > 0 && !r.giaVon && !con && !r.cp && o.loai !== 'BH')
      them('hoi', 'Có doanh thu ' + f(r.dt) + ' mà chưa thấy chi phí nào gắn với đơn.');
    if (r.dt > 0 && r.lai < -0.5) them('hoi', 'Đang lỗ ' + f(-r.lai) + '.');
    return L;
  };
  /** thẻ tính giá thành: dở dang đầu, phát sinh, giá thành, dở dang cuối theo khoản mục. Phần đã ra khỏi 154 chia theo tỷ trọng chi phí đã vào */
  CP.the = (dh, from, to) => {
    const K = CP.KHOAN.map(k => k[0]),
      t = [{}, {}],
      ra = [0, 0],
      mo = S()
        .opening.filter(o => /^154/.test(st(o.tk)) && (o.dh || '') === dh)
        .reduce((s, o) => s + num(o.no) - num(o.co), 0);
    t.forEach(o => {
      K.forEach(k => {
        o[k] = 0;
      });
      o.dk = mo;
    });
    KT.compute().lines.forEach(l => {
      if ((l.dh || '') !== dh || l.date > to) return;
      const x = loai(l);
      if (!x) return;
      const v = x.k === 'kc' || x.vao ? x.v : 0,
        r = /^(nk|gv|giam)$/.test(x.k) ? x.v : 0;
      [0, 1].forEach(i => {
        if (i || l.date < from) {
          if (v) t[i][x.kh] += v;
          ra[i] += r;
        }
      });
    });
    const con = i => {
        const T = Object.values(t[i]).reduce((a, b) => a + b, 0),
          q = T ? 1 - ra[i] / T : 0;
        return Object.fromEntries(Object.keys(t[i]).map(k => [k, t[i][k] * q]));
      },
      dau = con(0),
      cuoi = con(1),
      cot = K.concat(mo ? ['dk'] : []).filter(k => t[1][k]),
      ps = Object.fromEntries(cot.map(k => [k, t[1][k] - t[0][k]]));
    const dong = (ten, g, c) =>
      Object.assign({ ten, tong: cot.reduce((s, k) => s + g(k), 0), _cls: c || '' }, Object.fromEntries(cot.map(k => [k, g(k)])));
    const o = donCua(dh) || { name: dh };
    return {
      form: 'S37-DN',
      title: 'THẺ TÍNH GIÁ THÀNH SẢN PHẨM, DỊCH VỤ',
      sub: 'Đơn hàng, công trình: ' + dh + ' ' + (o.name || ''),
      period: { from, to },
      cols: [
        { k: 'ten', t: 'Chỉ tiêu', w: 260 },
        { k: 'tong', t: 'Tổng số tiền', f: 'n', a: 'r' },
      ].concat(
        cot.map(k => ({
          k,
          t: k === 'dk' ? 'Số đầu kỳ chưa tách khoản mục' : CP.KHOAN.find(h => h[0] === k)[1] + ' ' + k,
          f: 'n',
          a: 'r',
        })),
      ),
      rows: [
        dong('1. Chi phí sản xuất, kinh doanh dở dang đầu kỳ', k => dau[k]),
        dong('2. Chi phí sản xuất, kinh doanh phát sinh trong kỳ', k => ps[k]),
        dong('3. Giá thành sản phẩm, dịch vụ trong kỳ', k => dau[k] + ps[k] - cuoi[k], 'tot'),
        dong('4. Chi phí sản xuất, kinh doanh dở dang cuối kỳ', k => cuoi[k]),
      ],
    };
  };

  /** bản in, Excel của sổ theo đơn */
  KT.rep.cpDon = (from, to) => {
    const t = CP.so(from, to),
      G = r => r.truc,
      C = (r, k) => G(r)[k] + r.chia[k],
      ten = k => CP.KHOAN.find(h => h[0] === k)[1],
      K = CP.KHOAN.map(k => k[0]).filter(k => k !== '623' || C(t.tong, k)),
      dong = (r, dh, name, c) =>
        Object.assign(
          { dh, name, tt: r.tt, dau: r.dau, nk: r.nk, gv: r.giaVon, giam: r.giam, cuoi: r.cuoi, dt: r.dt, lai: r.lai, _cls: c || '' },
          Object.fromEntries(K.map(k => ['c' + k, C(r, k)])),
        ),
      n = (k, x) => ({ k, t: x, f: 'n', a: 'r' });
    const co1 = r => r.dau || r.n || Math.abs(r.cuoi) > 0.5,
      rows = t.rows.filter(co1).map(r => dong(r, r.dh, r.ten || '(chưa có trong danh mục)'));
    if (co1(t.chua)) rows.push(dong(t.chua, '', 'Chưa gắn đơn', 'sub'));
    if (rows.length) rows.push(dong(t.tong, '', 'TỔNG CỘNG', 'tot'));
    return {
      form: '',
      title: 'SỔ THEO DÕI CHI PHÍ THEO ĐƠN HÀNG, CÔNG TRÌNH',
      sub: 'Chi phí gồm phần ghi trực tiếp và phần chi phí chung được chia',
      period: { from, to },
      cols: [
        { k: 'dh', t: 'Mã' },
        { k: 'name', t: 'Đơn hàng, công trình', w: 200 },
        { k: 'tt', t: 'Tình trạng', w: 130 },
        n('dau', 'Dở dang đầu kỳ'),
      ]
        .concat(K.map(k => n('c' + k, ten(k))))
        .concat([n('nk', 'Nhập kho 155'), n('gv', 'Giá vốn 632')], t.tong.giam ? [n('giam', 'Giảm khác')] : [], [
          n('cuoi', 'Dở dang cuối kỳ 154'),
          n('dt', 'Doanh thu'),
          n('lai', 'Lãi gộp'),
        ]),
      rows,
    };
  };

  const NHOM = [
    ['cp', 'Chi phí ghi trực tiếp cho đơn'],
    ['kc', 'Kết chuyển vào dở dang 154, gồm phần chi phí chung được chia'],
    ['nk', 'Nhập kho thành phẩm 155'],
    ['gv', 'Chuyển sang giá vốn 632'],
    ['gt', 'Ghi thẳng vào giá vốn, không qua 154'],
    ['vuot', 'Phần vượt mức, không tính vào giá thành'],
    ['giam', 'Giảm chi phí dở dang'],
    ['dt', 'Doanh thu, giảm trừ doanh thu'],
    ['bh', 'Chi phí bán hàng, quản lý của đơn'],
  ];
  CP.dong = (dh, from, to) => {
    const m = new Map(NHOM.map(n => [n[0], { k: n[0], ten: n[1], ds: [], v: 0 }]));
    KT.compute().lines.forEach(l => {
      if ((l.dh || '') !== dh || l.date > to || l.date < from) return;
      const x = loai(l);
      if (!x) return;
      const g = m.get(x.k);
      g.ds.push({ l, v: x.v, kh: x.kh || '' });
      g.v += x.v;
    });
    return [...m.values()].filter(g => g.ds.length);
  };

  /* ================= 3. CHI PHÍ CHƯA RÕ ĐƠN, ĐOÁN ĐƠN ================= */
  const dangLam = (q, d) => (!q.bd || q.bd <= d) && (!q.ht || q.ht >= d);
  const nguCanh = KT.nho(() => {
    const ct = new Map(),
      ncc = new Map();
    KT.compute().lines.forEach(l => {
      if (!l.dh || l.tag) return;
      const k = l.ct + '|' + l.date;
      ct.set(k, (ct.get(k) || new Set()).add(l.dh));
      const x = loai(l),
        p = l.pt || goc(l).dt;
      if (x && x.k === 'cp' && p) ncc.set(p, (ncc.get(p) || new Set()).add(l.dh));
    });
    const ten = new Map(S().partners.map(p => [p.code, p.name]));
    return {
      ct,
      ncc,
      O: S().orders.map(o => ({
        o,
        ma: chu(o.code),
        hd: chu(o.hd),
        ten: chu(o.name),
        kh: chu(ten.get(o.kh)),
        bd: D.parse(o.bd),
        ht: D.parse(o.ht),
      })),
    };
  });
  const mot = s => (s && s.size === 1 ? [...s][0] : '');
  /** đơn gợi ý cho một dòng: { dh, vi, chac }. chac: có căn cứ ghi trên chứng từ, còn lại chỉ là suy ra */
  CP.doan = l => {
    const N = nguCanh(),
      cau = chu(l.dg + ' ' + st(goc(l).hd)),
      ra = (dh, vi, chac) => ({ dh, vi, chac: !!chac }),
      qua = g => {
        const h = N.O.filter(g);
        return h.length === 1 ? h[0].o : null;
      },
      lam = q => dangLam(q, l.date);
    const c = mot(N.ct.get(l.ct + '|' + l.date));
    if (c) return ra(c, 'dòng khác của chứng từ này đã gắn', 1);
    let o;
    if ((o = qua(q => co(cau, q.ma)))) return ra(o.code, 'mã đơn có trong diễn giải', 1);
    if ((o = qua(q => co(cau, q.hd)))) return ra(o.code, 'số hợp đồng ' + o.hd + ' có trong diễn giải', 1);
    if ((o = qua(q => q.ten.length > 7 && co(cau, q.ten)))) return ra(o.code, 'tên đơn có trong diễn giải', 1);
    if ((o = qua(q => lam(q) && co(cau, q.kh)))) return ra(o.code, 'khách của đơn có trong diễn giải', 1);
    if (/^62[37]$/.test((loai(l) || {}).kh)) return ra('', 'dùng chung cho nhiều đơn');
    const n = mot(N.ncc.get(l.pt || goc(l).dt));
    if (n && N.O.some(q => q.o.code === n && lam(q))) return ra(n, 'các lần trước của đối tượng này đều gắn đơn này');
    if ((o = qua(q => q.o.loai !== 'BH' && lam(q)))) return ra(o.code, 'đơn duy nhất đang làm vào ngày này');
    return null;
  };
  /** dòng chi phí chưa gắn đơn và chưa được xác nhận là chi phí chung. Dòng phần mềm tự ghi (lương, khấu hao, phân bổ) chia theo cách chia chi phí chung */
  CP.chua = (from, to) =>
    KT.compute()
      .lines.filter(l => !l.dh && !l.tag && l.date >= from && l.date <= to && !goc(l).chung && (loai(l) || {}).k === 'cp')
      .map(l => {
        const g = CP.doan(l),
          kh = loai(l).kh;
        return { l, kh, g, ro: /^62[37]$/.test(kh) && !(g && g.dh), khoa: !sua(l) };
      });
  /** số dòng thật sự phải làm: chi phí trực tiếp chưa rõ đơn, hoặc chi phí chung nhưng chứng từ có ghi mã đơn; chỉ tính khi công ty có theo dõi theo đơn */
  const canGan = KT.nho(() => (S().orders.some(o => o.loai !== 'BH') ? CP.chua('', '9999').filter(x => !x.ro && !x.khoa) : []));
  CP.canGan = (from, to) => canGan().filter(x => x.l.date >= from && x.l.date <= to);
  /** gắn các dòng vào đơn; ma '' là chi phí chung. Bút toán giá thành, kết chuyển đã ghi thì tính lại theo */
  CP.gan = (ids, ma) => {
    const I = new Set(ids);
    let n = 0;
    S().journal.forEach(j => {
      if (!I.has(j.id) || !sua({ tag: j.tag, date: D.parse(j.ng) || '' })) return;
      if (ma) {
        j.dh = ma;
        delete j.chung;
      } else {
        j.dh = '';
        j.chung = 1;
      }
      n++;
    });
    if (n) {
      KT.touch(true);
      KT.autoResync();
    }
    return n;
  };
  CP.go = ids => {
    const I = new Set(ids);
    S().journal.forEach(j => {
      if (I.has(j.id) && sua({ tag: j.tag, date: D.parse(j.ng) || '' })) {
        j.dh = '';
        delete j.chung;
      }
    });
    KT.touch(true);
    KT.autoResync();
  };
  CP.maMoi = lo => {
    const t = { SX: 'DH', BH: 'BH', DV: 'DV', XD: 'CT' }[lo] || 'DH';
    for (let i = 1; ; i++) {
      const c = t + String(i).padStart(2, '0');
      if (!donCua(c)) return c;
    }
  };

  /* ================= 4. NỢ 632 KHÔNG QUA 154, 155, 156 ================= */
  /** [mã, tên, tài khoản Có, giấy tờ (có * là bắt buộc), khi nào dùng] */
  CP.LYDO = [
    [
      'vuot',
      'Hao phí vượt mức bình thường',
      /^(62[123]|15[23]|334|338)/,
      ['*Biên bản xác định hao phí vượt mức bình thường', '*Phiếu xuất kho, bảng chấm công của phần vượt', 'Định mức vật tư, nhân công'],
      'Vật tư, nhân công dùng quá mức bình thường không được tính vào giá thành, ghi ngay vào giá vốn.',
    ],
    [
      'codinh',
      'Chi phí chung cố định khi làm dưới công suất',
      /^(627|214)/,
      ['*Bảng tính chi phí sản xuất chung không phân bổ', 'Công suất bình thường của máy, xưởng'],
      'Khấu hao, thuê xưởng vẫn tốn khi làm ít hơn công suất bình thường; phần không phân bổ được ghi vào giá vốn.',
    ],
    [
      'thang',
      'Mua bán thẳng, hàng không qua kho',
      /^(111|112|331|141|151|3388)/,
      ['*Hóa đơn mua vào', '*Hóa đơn bán ra', '*Biên bản giao nhận hàng giao thẳng cho khách', 'Hợp đồng'],
      'Nhà cung cấp giao thẳng cho khách. Cùng lúc phải có doanh thu 511 của lô hàng đó.',
    ],
    [
      'phu',
      'Thuê thầu phụ, thuê ngoài trọn việc',
      /^(111|112|331|141|3388)/,
      ['*Hợp đồng thầu phụ, hợp đồng thuê ngoài', '*Biên bản nghiệm thu khối lượng', '*Hóa đơn của bên nhận việc'],
      'Bên nhận việc làm trọn một phần của đơn, đã nghiệm thu và khách đã nhận.',
    ],
    [
      'bds',
      'Chi phí của bất động sản cho thuê',
      /^(111|112|331|141|214|335)/,
      ['*Hợp đồng cho thuê', '*Hóa đơn hoặc bảng tính khấu hao'],
      'Sửa chữa, khấu hao, dịch vụ của nhà xưởng, văn phòng mua để cho thuê (217).',
    ],
  ];
  const HOI632 = /^(62[1237]|111|112|331|141|15[123]|334|335|338|214)/;
  /** lý do gợi ý theo tài khoản và diễn giải; '154' nghĩa là nên tách qua 154, '156' là hàng về kho rồi mới bán */
  CP.doan632 = l => {
    const t = chu(l.dg),
      c = st(l.co),
      lh = (S().company || {}).loaiHinh;
    if (/^62/.test(c))
      return /vuot|hao hut|qua dinh muc|hong/.test(t)
        ? 'vuot'
        : /^627/.test(c) && /duoi cong suat|khong phan bo|ngung san xuat/.test(t)
          ? 'codinh'
          : '154';
    if (/ (cho thue|toa nha|mat bang) /.test(t)) return 'bds';
    if (/ (thau phu|thue ngoai|khoan gon|giao khoan) /.test(t)) return 'phu';
    if (/^(151|15)/.test(c) && /vuot|hao hut/.test(t)) return 'vuot';
    if (/ (hang|san pham|vat tu|thiet bi) /.test(t) && /^(111|112|331|141|151)/.test(c))
      return /giao thang|khong qua kho|van chuyen thang/.test(t) ? 'thang' : /^(DV|XL|SX)$/.test(lh) ? '154' : '';
    return /^(15[23]|334|338)/.test(c) || /^(DV|XL|SX)$/.test(lh) ? '154' : '';
  };
  CP.thang632 = (from, to) =>
    KT.compute()
      .lines.filter(l => !l.tag && !l.close && l.date >= from && l.date <= to && l.amt && /^632/.test(l.no) && HOI632.test(l.co))
      .map(l => ({ l, ld: goc(l).ld632 || '', g: CP.doan632(l), khoa: !sua(l) }));
  /** các cách xử lý dùng được cho một dòng: [mã, tên] */
  CP.cach632 = l =>
    CP.LYDO.filter(x => x[2].test(l.co))
      .map(x => [x[0], x[1]])
      .concat(
        [['154', /^62/.test(l.co) ? 'Bình thường: tách qua 154 rồi mới vào 632' : 'Làm dịch vụ, sản xuất: tách qua 154 rồi mới vào 632']],
        /^(111|112|331|141)/.test(l.co)
          ? [
              ['156', 'Hàng có về kho: ghi Nợ 156, bán thì xuất kho sau'],
              ['642', 'Không phải giá vốn: đổi sang chi phí quản lý 642'],
            ]
          : [],
      );
  CP.xu632 = (id, k) => {
    const J = S().journal,
      i = J.findIndex(x => x.id === id),
      j = J[i];
    if (!j) return 'Không tìm thấy dòng gốc';
    if (!sua({ tag: j.tag, date: D.parse(j.ng) || '' })) return 'Dòng này nằm trong kỳ đã khóa';
    if (!k) return 'Chọn lý do hoặc cách sửa';
    if (k === '154') {
      j.no = '154';
      J.splice(i + 1, 0, {
        id: KT.newId(),
        ct: j.ct,
        ng: j.ng,
        dg: st(j.dg || 'Giá vốn').replace(/^ket chuyen gia von/i, 'Kết chuyển giá vốn từ 154'),
        no: '632',
        co: '154',
        st: j.st,
        dh: j.dh || '',
      });
    } else if (k === '156') {
      j.no = KT.acc.has('1561') ? '1561' : '156';
    } else if (k === '642') {
      j.no = KT.acc.has('6428') ? '6428' : '642';
      j.dh = '';
    } else j.ld632 = k;
    if (/^(154|156|642)$/.test(k)) delete j.ld632;
    return '';
  };
  CP.LYDO.forEach(x => {
    const id = 'gv_' + x[0];
    KT.NV[id] = { hint: x[4], docs: x[3].map(t => ({ t: t.replace(/^\*/, ''), r: t[0] === '*' ? 1 : 0 })) };
    KT.NVNAME[id] = x[1];
  });
  KT.nvClassify.boc((tiep, l) => (l && !l.tag && l.ld632 && /^632/.test(st(l.no)) && KT.NV['gv_' + l.ld632] ? 'gv_' + l.ld632 : tiep()));

  /* ================= 5. KIỂM TRA DỮ LIỆU ================= */
  const theoId = KT.nho(() => new Map(KT.compute().lines.map(l => [l.id, l]))),
    thangChu = m => m.slice(5) + '/' + m.slice(0, 4);
  KT.soat.push(out => {
    const L = KT.compute();
    if (!L.first) return;
    const M = new Map();
    CP.canGan(L.first, L.last).forEach(x => {
      const m = x.l.date.slice(0, 7),
        o = M.get(m) || M.set(m, { n: 0, v: 0, chac: 0 }).get(m);
      o.n++;
      o.v += loai(x.l).v;
      if (x.g && x.g.chac) o.chac++;
    });
    M.forEach((o, m) =>
      out.push({
        sev: 'warn',
        code: 'D38',
        group: 'Chi phí theo đơn',
        msg: 'Tháng ' + thangChu(m) + ' có ' + o.n + ' dòng chi phí sản xuất, ' + f(o.v) + ', chưa rõ thuộc đơn nào.',
        fix:
          'Gắn đơn cho từng dòng, hoặc xác nhận là chi phí chung để chia cho các đơn.' +
          (o.chac ? ' Đọc được đơn của ' + o.chac + ' dòng từ chứng từ.' : ''),
        date: D.eom(m),
        go: 'don',
      }),
    );
    CP.thang632(L.first, L.last).forEach(x => {
      if (x.ld || x.khoa || /^62/.test(x.l.co)) return;
      const l = x.l;
      out.push({
        sev: 'warn',
        code: 'D39',
        group: 'Chi phí theo đơn',
        msg: 'Ghi thẳng Nợ 632 / Có ' + l.co + ' ' + f(l.amt) + ', chưa ghi lý do không qua kho hoặc qua 154.',
        fix: 'Đúng khi hàng giao thẳng cho khách, thuê thầu phụ, hoặc chi phí của nhà cho thuê. Ngoài ra thì đi qua 156 hoặc 154.',
        id: l.id,
        ct: l.ct,
        date: l.date,
        go: 'don',
      });
    });
  });
  KT.fix.propose.boc((tiep, i) => {
    if (i.code === 'D38') return { key: 'D38|' + i.date, link: 'mo38chua', desc: 'Mở danh sách, đơn gợi ý đã chọn sẵn.' };
    if (!/^D3[29]$/.test(i.code || '')) return tiep();
    const l = theoId().get(i.id);
    if (!l) return null;
    const g = CP.doan632(l);
    return {
      key: 'K|' + i.id,
      desc: /^62/.test(l.co)
        ? 'Phần bình thường thì tách thành Nợ 154 / Có ' +
          l.co +
          ' và Nợ 632 / Có 154. Chỉ phần vượt mức bình thường mới ghi thẳng vào 632.'
        : 'Chọn lý do để phần mềm nhắc đúng giấy tờ, hoặc chọn cách sửa.',
      fields: [{ k: 'act', label: 'Đây là', ty: 'sel', opts: [['', 'Chọn…']].concat(CP.cach632(l)), value: g }],
      apply: v => CP.xu632(i.id, v.act),
    };
  });
})(window);
