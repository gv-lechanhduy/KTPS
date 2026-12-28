// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== ĐỊA ĐIỂM: trụ sở, chi nhánh, văn phòng đại diện, cửa hàng, nhà xưởng, kho, công trình và nghĩa vụ thuế của từng nơi (phần tính) =====
   Địa điểm là một “đơn” loại CH (dùng chung với cửa hàng bán lẻ), có thêm: ld loại, tinh, mst, cqt, gtgt và tncn ('chung' | 'rieng'), sxTu ngày bắt đầu sản xuất, kt ngày đóng.
   Dòng sổ thuộc địa điểm nào: mã đơn là địa điểm đó, hoặc đơn hàng làm tại địa điểm đó (đơn.dd). Người lao động: e.dd.
   Căn cứ: Điều 15, khoản 2 Điều 74 Nghị định 252/2026/NĐ-CP; Điều 19, 21, 22 Thông tư 89/2026/TT-BTC.
   - GTGT: khai chung ở trụ sở; nơi khác tỉnh tự bán hàng, có tài khoản và hóa đơn riêng thì khai riêng; xưởng khác tỉnh chia 2%, 1% doanh thu và công trình khác tỉnh 1% đến hết 31/12/2026.
   - TNDN: quyết toán chung; xưởng khác tỉnh chia theo tỷ lệ chi phí.   - TNCN: theo nơi người lao động làm việc. */
(function (G) {
  'use strict';
  const KT = G.KT,
    D = KT.d,
    T = KT.tax,
    H = KT.hr,
    A = KT.auto,
    F2 = KT.forms2,
    num = KT.num,
    rnd = KT.rnd,
    S = () => KT.S,
    co = () => S().company;
  const DD = (KT.dd = {});
  DD.LOAI = [
    ['CH', 'Cửa hàng, địa điểm kinh doanh'],
    ['CNPT', 'Chi nhánh hạch toán phụ thuộc'],
    ['CNDL', 'Chi nhánh hạch toán độc lập'],
    ['SX', 'Nhà xưởng, cơ sở sản xuất'],
    ['VPDD', 'Văn phòng đại diện'],
    ['KHO', 'Kho hàng'],
    ['CT', 'Công trình xây dựng'],
  ];
  /** 34 tỉnh, thành phố từ 01/07/2025 */
  DD.TINH =
    'An Giang|Bắc Ninh|Cà Mau|Cao Bằng|Cần Thơ|Đà Nẵng|Đắk Lắk|Điện Biên|Đồng Nai|Đồng Tháp|Gia Lai|Hà Nội|Hà Tĩnh|Hải Phòng|Huế|Hưng Yên|Khánh Hòa|Lai Châu|Lạng Sơn|Lào Cai|Lâm Đồng|Nghệ An|Ninh Bình|Phú Thọ|Quảng Ngãi|Quảng Ninh|Quảng Trị|Sơn La|Tây Ninh|Thái Nguyên|Thanh Hóa|TP. Hồ Chí Minh|Tuyên Quang|Vĩnh Long'.split(
      '|',
    );
  const HET_PB = '2026-12-31'; // hết phân bổ GTGT (khoản 2 Điều 74 Nghị định 252/2026/NĐ-CP)
  DD.HET_PB = HET_PB;
  DD.ds = () => S().orders.filter(o => o.loai === 'CH');
  DD.loai = o => o.ld || 'CH';
  DD.tenLoai = o => DD.LOAI.find(x => x[0] === DD.loai(o))[1];
  DD.khacTinh = o => !!(o.tinh && co().tinh && o.tinh !== co().tinh);
  /** doanh nghiệp siêu nhỏ không phải chia thuế cho xưởng khác tỉnh */
  const sieuNho = d => KT.cheDo(+d.slice(0, 4)) === '58' || co().sieuNho === '1';

  /* ================= 1. DÒNG SỔ, NGƯỜI THUỘC NƠI NÀO ================= */
  const banDo = KT.nho(() => {
    const m = new Map();
    S().orders.forEach(o => m.set(o.code, o.loai === 'CH' ? o.code : o.dd || ''));
    return m;
  });
  DD.cua = l => (l.dh ? banDo().get(l.dh) || '' : '');
  DD.noiLam = e => e.dd || (e.dh ? banDo().get(e.dh) || '' : '');
  const tuKhai = (o, k) => !/^(VPDD|KHO|CT)$/.test(DD.loai(o)) && (DD.loai(o) === 'CNDL' || o[k] === 'rieng');
  /** các nơi khai GTGT riêng. Chi nhánh độc lập luôn khai riêng */
  DD.rieng = KT.nho(() => DD.ds().filter(o => tuKhai(o, 'gtgt')));
  DD.coRieng = () => DD.rieng().length > 0;
  DD.noiKhai = l => {
    const c = DD.cua(l);
    return c && DD.rieng().some(o => o.code === c) ? c : '';
  };
  const riengTN = o => DD.loai(o) === 'CNDL' || (DD.khacTinh(o) && o.tncn === 'rieng');
  DD.noiKhaiTN = e => {
    const o = DD.ds().find(x => x.code === DD.noiLam(e));
    return o && riengTN(o) ? o.code : '';
  };
  const kyGT = (key, noi) => T.vatCua((KT.compute().last || D.today()) + '|' + noi).find(x => x.per.key === key);
  DD.kyGT = kyGT;
  DD.thueRieng = key => DD.rieng().reduce((s, o) => s + ((kyGT(key, o.code) || { v: {} }).v[40] || 0), 0);

  /* ================= 2. MỖI NƠI PHẢI LÀM GÌ ================= */
  /** cách xử lý GTGT của một nơi ở ngày d: khong, doclap, rieng, xuong (chia 2%, 1%), congtrinh (1%), chung */
  DD.kieuGT = (o, d) => {
    const k = DD.loai(o);
    if (k === 'VPDD') return 'khong';
    if (k === 'CNDL') return 'doclap';
    if (tuKhai(o, 'gtgt')) return 'rieng';
    if (DD.khacTinh(o) && d <= HET_PB) {
      if (k === 'SX' && !sieuNho(d) && T.khauTru(d) && dangSX(o, d)) return 'xuong';
      if (k === 'CT' && !(num(o.gtHD) > 0 && num(o.gtHD) < 1e9)) return 'congtrinh';
    }
    return 'chung';
  };
  const dangSX = (o, d) => (!o.sxTu || o.sxTu <= d) && !(o.kt && o.kt < d.slice(0, 7));
  DD.chiaTNDN = (o, d) => DD.loai(o) === 'SX' && DD.khacTinh(o) && !sieuNho(d) && dangSX(o, d);
  /** { gtgt, tndn, tncn } bằng lời */
  DD.nghiaVu = (o, d) => {
    const g = DD.kieuGT(o, d),
      k = DD.loai(o),
      kt = DD.khacTinh(o);
    if (g === 'doclap')
      return {
        gtgt: 'Tự khai, tự nộp bằng mã số thuế chi nhánh',
        tndn: 'Tự tạm nộp, tự quyết toán. Nên mở sổ riêng cho chi nhánh',
        tncn: 'Tự khai cho người của chi nhánh',
      };
    return {
      gtgt: {
        khong: 'Không bán hàng nên không khai',
        rieng: 'Khai riêng tại ' + (o.cqt || 'cơ quan thuế nơi đó'),
        xuong:
          'Khai chung ở trụ sở, chia thuế cho ' + o.tinh + ': 2% doanh thu hàng thuế suất 10%, 1% hàng thuế suất 5%, đến hết 31/12/2026',
        congtrinh: 'Nộp 1% doanh thu cho ' + o.tinh + ', trụ sở trừ lại, đến hết 31/12/2026',
        chung: 'Khai chung ở trụ sở, không phải chia',
      }[g],
      tndn: DD.chiaTNDN(o, d)
        ? 'Quyết toán ở trụ sở, chia cho ' + o.tinh + ' theo tỷ lệ chi phí của xưởng'
        : k === 'VPDD'
          ? 'Không có'
          : 'Tính chung ở trụ sở, không phải chia',
      tncn: riengTN(o)
        ? 'Khai riêng tại ' + (o.cqt || 'cơ quan thuế nơi đó')
        : kt
          ? 'Khai chung ở trụ sở, chia thuế của người làm tại đây cho ' + o.tinh
          : 'Khai chung ở trụ sở',
    };
  };

  /* ================= 3. CHIA THUẾ GTGT ================= */
  /** doanh thu sản phẩm do từng nơi làm ra trong kỳ: Map mã nơi → { 10: , 5: }. Bán ở đâu cũng tính cho nơi sản xuất, theo tỷ trọng số lượng đã nhập kho */
  DD.doanhThuSX = (from, to) => {
    const L = KT.compute(),
      lam = new Map(),
      ra = new Map(),
      cong = (noi, ts, v) => {
        const x = ra.get(noi) || ra.set(noi, { 10: 0, 5: 0 }).get(noi);
        if (ts === '5') x[5] += v;
        else if (/^(8|10)$/.test(ts || '10')) x[10] += v;
      };
    L.lines.forEach(l => {
      if (l.date > to || !l.vt || !/^155/.test(l.no) || !/^154/.test(l.co)) return;
      const m = lam.get(l.vt) || lam.set(l.vt, new Map()).get(l.vt);
      m.set(DD.cua(l), (m.get(DD.cua(l)) || 0) + l.sl);
    });
    L.lines.forEach(l => {
      if (l.date < from || l.date > to || l.close || DD.noiKhai(l)) return;
      const ban = /^511/.test(l.co),
        tra = /^521/.test(l.no) && !/^511/.test(l.co);
      if (!ban && !tra) return;
      const v = ban ? l.amt : -l.amt,
        noi = DD.cua(l),
        o = noi && DD.ds().find(x => x.code === noi),
        m = lam.get(l.vt);
      if (o && /^(SX|CT)$/.test(DD.loai(o))) cong(noi, l.thue, v);
      else if (m) {
        const t = [...m.values()].reduce((s, x) => s + x, 0);
        if (t > 0) m.forEach((sl, n) => cong(n, l.thue, (v * sl) / t));
      } else if (/^5112/.test(l.co)) cong('', l.thue, v);
    });
    return ra;
  };
  /** bảng chia GTGT của một kỳ: { rows: [{ o, dt10, dt5, tinh, thue }], ct: [...], nop, theo } */
  DD.chiaGT = r => {
    const { from, to, key } = r.per,
      dt = DD.doanhThuSX(from, to),
      sua = S().filings['pbgt:' + key] || {},
      dong = (o, f) => {
        const x = dt.get(o.code) || { 10: 0, 5: 0 },
          lay = k => (sua[k + '@' + o.code] != null && sua[k + '@' + o.code] !== '' ? num(sua[k + '@' + o.code]) : rnd(x[k])),
          q = { o, dt10: lay('10'), dt5: lay('5') };
        q.tinh = q.thue = rnd(f(q));
        return q;
      };
    const rows = DD.ds()
        .filter(o => DD.kieuGT(o, to) === 'xuong')
        .map(o => dong(o, q => q.dt10 * 0.02 + q.dt5 * 0.01)),
      ct = DD.ds()
        .filter(o => DD.kieuGT(o, to) === 'congtrinh')
        .map(o => dong(o, q => Math.max(0, (q.dt10 + q.dt5) * 0.01))),
      nop = num(r.v[40]),
      tong = rows.reduce((s, q) => s + q.tinh, 0);
    rows.forEach(q => (q.tinh = Math.max(0, q.tinh)));
    let theo = 'ty le doanh thu';
    if (tong > nop) {
      // vượt số phải nộp: chia số phải nộp theo tỷ trọng doanh thu sản phẩm sản xuất ra của toàn công ty
      const ca =
        [...dt.entries()]
          .filter(([k]) => !ct.some(q => q.o.code === k) && !rows.some(q => q.o.code === k))
          .reduce((s, [, x]) => s + x[10] + x[5], 0) + rows.reduce((s, q) => s + q.dt10 + q.dt5, 0);
      rows.forEach(q => (q.thue = ca > 0 ? rnd((nop * (q.dt10 + q.dt5)) / ca) : 0));
      theo = 'vuot';
    }
    return { rows, ct, nop, theo, con: nop - rows.reduce((s, q) => s + q.thue, 0) };
  };
  /** bút toán khấu trừ GTGT khi có nơi khai riêng: bù trừ trong từng tờ khai, không lấy đầu vào nơi này trừ đầu ra nơi khác */
  DD.khauTru = (key, tag, ln) => {
    const out = [],
      ton = {},
      cu = A.lines(tag),
      duTk = (tk, to) => KT.compute().bal(tk, to) + cu.filter(l => l.co === tk).reduce((s, l) => s + num(l.st), 0);
    ['', ...DD.rieng().map(o => o.code)].forEach(noi => {
      const r = kyGT(key, noi);
      if (!r || r.truc) return;
      const to = r.per.to,
        v = Math.min(Math.max(0, num(r.v[35])), num(r.v[22]) + num(r.v[25]));
      let con = v;
      ['1331', '1332', '133'].forEach((tk, i) => {
        if (!con || !KT.acc.has(tk)) return;
        ton[tk] = ton[tk] == null ? Math.max(0, duTk(tk, to)) : ton[tk];
        const x = i === 2 ? con : Math.min(con, ton[tk]);
        if (x <= 0) return;
        ton[tk] -= x;
        con -= x;
        out.push(
          ln(
            'KT' + to.slice(2, 4) + '-' + to.slice(5, 7) + 'G',
            to,
            '33311',
            tk,
            x,
            'Khấu trừ thuế GTGT ' + r.per.label + (noi ? ' – ' + KT.bl.tenCH(noi) : ''),
            noi ? { dh: noi } : {},
          ),
        );
      });
    });
    return { tag, lines: out };
  };

  /* ================= 4. CHIA THUẾ TNDN, TNCN ================= */
  /** chi phí theo nơi, từ đầu năm đến ngày b: chi phí sản xuất, giá vốn hàng mua, chi phí bán hàng, quản lý, tài chính, khác. Không đếm hai lần phần chuyển qua 154, 155 */
  DD.chiPhi = (a, b) => {
    const m = new Map(),
      vao = (l, v) => m.set(DD.cua(l), (m.get(DD.cua(l)) || 0) + v),
      CP = /^(62[1237]|63[25]|64[12]|811)/,
      TRONG = /^(62[1237]|154|155|157|911)/;
    KT.compute().lines.forEach(l => {
      if (l.date < a || l.date > b || l.close) return;
      if ((CP.test(l.no) && !TRONG.test(l.co)) || (/^154/.test(l.no) && !TRONG.test(l.co) && !/^632/.test(l.co))) vao(l, l.amt);
      else if (CP.test(l.co) && !TRONG.test(l.no) && !/^632/.test(l.co)) vao(l, -l.amt);
    });
    return m;
  };
  /** { tong, rows: [{ o, cp, tl, quy: [4], nam, da, con }] } */
  DD.chiaTN = y => {
    const c = T.cit(y),
      sua = S().filings['pbtndn:' + y] || {},
      a = y + '-01-01',
      L = KT.compute(),
      ty = b => {
        const m = DD.chiPhi(a, b),
          tong = [...m.values()].reduce((s, x) => s + x, 0);
        return o => {
          const t = sua['tl@' + o.code];
          return t != null && t !== '' ? num(t) / 100 : tong > 0 ? Math.max(0, m.get(o.code) || 0) / tong : 0;
        };
      },
      qy = c.q.map(q => ({ q, f: ty(q.to) })),
      nam = ty(y + '-12-31'),
      cp = DD.chiPhi(a, y + '-12-31');
    const rows = DD.ds()
      .filter(o => DD.chiaTNDN(o, y + '-12-31'))
      .map(o => {
        const da = L.lines.reduce(
            (s, l) =>
              l.date >= a && l.date <= y + '-12-31' && /^3334/.test(l.no) && /^11/.test(l.co) && DD.cua(l) === o.code ? s + l.amt : s,
            0,
          ),
          x = {
            o,
            cp: cp.get(o.code) || 0,
            tl: nam(o),
            quy: qy.map(z => (dangSX(o, z.q.to) ? rnd(z.q.due * z.f(o)) : 0)),
            nam: rnd(c.v.C12 * nam(o)),
            da,
          };
        x.con = x.nam - da;
        return x;
      });
    return { rows, tong: [...cp.values()].reduce((s, x) => s + x, 0), C12: c.v.C12 };
  };
  /** thuế TNCN theo nơi làm việc trong kỳ: [{ o, n, thuNhap, thue, rieng }], o null là trụ sở và các nơi cùng tỉnh */
  DD.chiaCN = (from, to) => {
    const m = new Map();
    T.periods('thang', from, to).forEach(p =>
      H.bang(p.key).rows.forEach(r => {
        const o = DD.ds().find(x => x.code === DD.noiLam(r.e)),
          k = o && (DD.khacTinh(o) || riengTN(o)) ? o.code : '',
          x = m.get(k) || m.set(k, { o: k ? o : null, nguoi: new Set(), thuNhap: 0, thue: 0, rieng: !!k && riengTN(o) }).get(k);
        x.nguoi.add(H.khoa(r));
        x.thuNhap += r.c.tong;
        x.thue += r.c.tncn;
      }),
    );
    KT.vl.rows(from, to).forEach(v => {
      const x = m.get('') || m.set('', { o: null, nguoi: new Set(), thuNhap: 0, thue: 0, rieng: false }).get('');
      x.nguoi.add('vl|' + v.code);
      x.thuNhap += v.tong;
      x.thue += v.thue;
    });
    return [...m.values()].map(x => Object.assign(x, { n: x.nguoi.size })).sort((x, y) => (x.o ? 1 : 0) - (y.o ? 1 : 0));
  };

  /* ================= 5. TỜ KHAI CỦA NƠI KHAI RIÊNG, LỊCH ================= */
  /** chạy fn với tên, mã số thuế, cơ quan thuế và người lao động của nơi đó; noi '' là trụ sở, bỏ người thuộc nơi khai riêng */
  DD.trong = (noi, fn) => {
    const o = DD.ds().find(x => x.code === noi),
      c0 = co(),
      h0 = H.chi;
    try {
      H.chi = e => DD.noiKhaiTN(e) === noi;
      if (o)
        S().company = Object.assign({}, c0, {
          name: c0.name + ' – ' + o.name,
          mst: o.mst || c0.mst,
          address: o.dc || c0.address,
          coQuanThue: o.cqt || c0.coQuanThue,
        });
      return fn();
    } finally {
      S().company = c0;
      H.chi = h0;
    }
  };
  [F2.tncn, F2.ctTNCN].forEach(g => g.boc((tiep, per) => (H.chi || !DD.ds().some(riengTN) ? tiep(per) : DD.trong('', () => tiep(per)))));
  DD.toGT = (key, noi) => {
    const r = kyGT(key, noi);
    return r ? DD.trong(noi, () => (r.truc ? F2.gtgt04(r) : F2.gtgt(r))) : '';
  };
  DD.toTN = (per, noi) => DD.trong(noi, () => F2.tncn(per));
  /** thêm hạn nộp của từng nơi vào lịch nghĩa vụ */
  DD.lich = (y, them) => {
    const a = y + '-01-01',
      b = y + '-12-31',
      L = KT.compute(),
      nop = (tk, o, tu, den) =>
        L.lines.reduce(
          (s, l) => (l.date >= tu && l.date <= den && l.no.startsWith(tk) && /^11/.test(l.co) && DD.cua(l) === o.code ? s + l.amt : s),
          0,
        );
    DD.ds().forEach(o => {
      if (o.kt && o.kt < a) return;
      const tu = o.bd && o.bd > a ? o.bd : a;
      if (tu > b) return;
      if (tuKhai(o, 'gtgt'))
        T.periods(co().kyGTGT, tu, b).forEach(p => {
          const r = kyGT(p.key, o.code),
            han = T.deadline(co().kyGTGT, p);
          them({
            key: 'gtgt:' + p.key + '@' + o.code,
            type: 'GTGT',
            name: 'Tờ khai ' + (r && r.truc ? '04' : '01') + '/GTGT của ' + o.name + ' – ' + p.label,
            deadline: han,
            amount: r ? r.v[40] : 0,
            paidAmt: nop('3331', o, D.addDays(p.to, 1), D.addDays(han, 7)),
            nav: 'diadiem',
            note: 'Khai riêng tại ' + (o.cqt || o.tinh || 'cơ quan thuế nơi đó'),
          });
        });
      if (riengTN(o))
        T.periodsTN(tu, b).forEach(p => {
          const han = T.deadlineTN(p);
          them({
            key: 'tncn:' + p.key + '@' + o.code,
            type: 'TNCN',
            name: 'Tờ khai 05/KK-TNCN của ' + o.name + ' – ' + p.label,
            deadline: han,
            amount: H.pitPeriod(p.from, p.to, o.code).withheld,
            paidAmt: nop('3335', o, D.addDays(p.to, 1), D.addDays(han, 7)),
            nav: 'diadiem',
            note: 'Người làm việc tại ' + o.name,
          });
        });
    });
  };

  /* ================= 6. SOÁT ================= */
  KT.soat.push(out => {
    if (!DD.ds().length) return;
    const bao = (code, sev, msg, fix, l) =>
      out.push({
        sev,
        code,
        group: 'Địa điểm',
        msg,
        fix,
        id: l ? l.id : '',
        ct: l ? l.ct : '',
        date: l ? l.date : '',
        go: l ? 'ps' : 'diadiem',
      });
    const ds = new Map(DD.ds().map(o => [o.code, o])),
      dem = new Map();
    KT.compute().lines.forEach(l => {
      if (l.tag) return;
      const o = ds.get(DD.cua(l));
      if (!o) return;
      if (DD.loai(o) === 'VPDD' && /^511/.test(l.co))
        bao(
          'D44',
          'warn',
          'Doanh thu ' + KT.f(l.amt) + ' gắn cho văn phòng đại diện “' + o.name + '”.',
          'Văn phòng đại diện không được bán hàng. Gắn lại cho trụ sở, cửa hàng hoặc chi nhánh đã bán.',
          l,
        );
      if (DD.loai(o) === 'CNDL') dem.set(o, (dem.get(o) || 0) + 1);
    });
    dem.forEach((n, o) =>
      bao(
        'D45',
        'info',
        n + ' dòng sổ gắn cho chi nhánh hạch toán độc lập “' + o.name + '”.',
        'Chi nhánh độc lập có sổ và báo cáo riêng, nên mở một file riêng. Ở sổ này chỉ ghi khoản hai bên phải thu, phải trả nhau (136, 336).',
      ),
    );
    const co2 = DD.ds().filter(o => o.ld && !/^CNDL$/.test(o.ld));
    if (co2.length && (!co().tinh || co2.some(o => !o.tinh)))
      bao(
        'D46',
        'warn',
        'Chưa khai tỉnh của ' +
          [!co().tinh && 'trụ sở', ...co2.filter(o => !o.tinh).map(o => o.name)].filter(Boolean).slice(0, 4).join(', ') +
          '.',
        'Có tỉnh thì phần mềm mới biết nơi nào phải chia thuế, nơi nào khai chung.',
      );
  });

  /* ================= 7. BẢNG IN ================= */
  const n = (k, t) => ({ k, t, f: 'n', a: 'r' }),
    chu = (k, t, w) => ({ k, t, w }),
    cong = (rows, ks) => {
      if (rows.length)
        rows.push(ks.reduce((t, k) => ((t[k] = rows.reduce((s, r) => s + num(r[k]), 0)), t), { ten: 'TỔNG CỘNG', _cls: 'tot' }));
      return rows;
    },
    goc = o => ({ ten: o.name, mst: o.mst || '', tinh: o.tinh || '', cqt: o.cqt || '' }),
    COT = [chu('ten', 'Địa điểm', 170), chu('mst', 'Mã số thuế'), chu('tinh', 'Tỉnh, thành phố'), chu('cqt', 'Cơ quan thuế')];
  const GHI = 'Số liệu để lập phụ lục phân bổ trên HTKK, đối chiếu mẫu hiện hành trước khi nộp';
  KT.rep.chiaGTGT = r => {
    const c = DD.chiaGT(r);
    return {
      form: '01-6/GTGT',
      title: 'BẢNG PHÂN BỔ THUẾ GTGT PHẢI NỘP CHO TỈNH CÓ CƠ SỞ SẢN XUẤT, CÔNG TRÌNH',
      sub: GHI,
      period: { from: r.per.from, to: r.per.to },
      cols: COT.concat([n('dt10', 'Doanh thu thuế suất 10%'), n('dt5', 'Doanh thu thuế suất 5%'), n('thue', 'Thuế nộp cho tỉnh')]),
      rows: cong(
        c.rows.concat(c.ct).map(q => Object.assign(goc(q.o), { dt10: q.dt10, dt5: q.dt5, thue: q.thue })),
        ['dt10', 'dt5', 'thue'],
      ),
    };
  };
  KT.rep.chiaTNDN = y => {
    const c = DD.chiaTN(y);
    return {
      form: '',
      title: 'BẢNG PHÂN BỔ THUẾ TNDN PHẢI NỘP CHO TỈNH CÓ CƠ SỞ SẢN XUẤT NĂM ' + y,
      sub: GHI,
      period: { from: y + '-01-01', to: y + '-12-31' },
      cols: COT.concat([
        n('cp', 'Chi phí của xưởng'),
        chu('tl', 'Tỷ lệ'),
        n('nam', 'Thuế cả năm'),
        n('da', 'Đã nộp'),
        n('con', 'Còn phải nộp'),
      ]),
      rows: cong(
        c.rows.map(x =>
          Object.assign(goc(x.o), { cp: x.cp, tl: (x.tl * 100).toFixed(2).replace('.', ',') + '%', nam: x.nam, da: x.da, con: x.con }),
        ),
        ['cp', 'nam', 'da', 'con'],
      ),
    };
  };
  KT.rep.chiaTNCN = per => ({
    form: '',
    title: 'BẢNG XÁC ĐỊNH THUẾ TNCN PHẢI NỘP THEO NƠI LÀM VIỆC',
    sub: GHI,
    period: { from: per.from, to: per.to },
    cols: COT.concat([n('nguoi', 'Số người'), n('thuNhap', 'Thu nhập trả'), n('thue', 'Thuế đã khấu trừ')]),
    rows: cong(
      DD.chiaCN(per.from, per.to).map(x =>
        Object.assign(goc(x.o || { name: 'Trụ sở và nơi cùng tỉnh', mst: co().mst, tinh: co().tinh, cqt: co().coQuanThue }), {
          nguoi: x.n,
          thuNhap: x.thuNhap,
          thue: x.thue,
        }),
      ),
      ['nguoi', 'thuNhap', 'thue'],
    ),
  });
})(typeof window !== 'undefined' ? window : globalThis);
