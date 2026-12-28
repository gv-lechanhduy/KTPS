// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== ĐỐI CHIẾU LƯƠNG: thang lương, chấm công, bảng lương, thông báo C12-TS, số thực trả trong Sổ PS · KT.dl =====
   Tiền đã chuyển là sự thật nên không sửa; phần tính lương, bảo hiểm mới là chỗ phải đúng. Lương đúng = lương hợp đồng × ngày công + phụ cấp đã khai,
   bảo hiểm theo mức đóng cơ quan BHXH đang ghi nhận. Chênh với số đã trả thì chọn một trong ba cách ở DL.CACH */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    E = KT.esc,
    H = KT.hr,
    LG = KT.lg,
    CC = KT.cc,
    S = () => KT.S,
    f = KT.f,
    num = KT.num,
    rnd = KT.rnd,
    nz = KT.imp.norm,
    co = () => S().company;
  const F = v => (v < 0 ? '−' : '') + (f(Math.abs(v)) || '0'),
    co2 = v => String(v).padStart(2, '0'),
    mAy = m => m.slice(5) + '/' + m.slice(0, 4);
  const DL = (KT.dl = {});
  DL.CACH = [
    ['du', 'Bù vào kỳ sau'],
    ['tn', 'Là phụ cấp, thưởng thật'],
    ['khac', 'Phải thu lại (1388)'],
  ];
  const kho = k => {
    const q = (S().soql = S().soql || {});
    return (q[k] = q[k] || {});
  };
  const xem = k => (S().soql || {})[k] || {},
    khoa = (ten, ym) => nz(ten) + '|' + ym;
  DL.cach = (ten, ym) => xem('dl')[khoa(ten, ym)] || (co().cachLuong === 'tra' ? 'tn' : 'du');

  /* ================= 1. C12: MỨC ĐÓNG CƠ QUAN BHXH GHI NHẬN ================= */
  const TIEN = /^11/,
    BH = /^338[346]/;
  /** các tháng ghi trong diễn giải nộp bảo hiểm: “tháng 01–07/2026”, “T8+T9/2026”, “tháng 9/2026” */
  DL.thangNop = dg => {
    const m =
      /(?:th[aá]ng|\bT)\s*(\d{1,2}(?:\s*(?:–|-|\+|,|và|den|đến|&)\s*(?:th[aá]ng\s*|T)?\d{1,2})*)\s*(?:\/|-|năm|nam)\s*(20\d\d)/i.exec(
        dg || '',
      );
    if (!m) return [];
    const n = m[1].match(/\d{1,2}/g).map(Number),
      khoang = n.length === 2 && /–|-|den|đến/i.test(m[1]),
      ds = khoang ? Array.from({ length: Math.max(0, n[1] - n[0] + 1) }, (_, i) => n[0] + i) : n;
    return ds.filter(x => x >= 1 && x <= 12).map(x => m[2] + '-' + co2(x));
  };
  /** Map tháng → { quy, ct, lai }: quỹ lương đóng bảo hiểm suy từ số tiền đã nộp. Chỉ nhận khi chia ra đúng số tròn, không nhận số ước chừng */
  DL.suy = KT.nho(() => {
    const out = new Map(),
      J = S().journal.filter(l => D.parse(l.ng) && num(l.st)),
      nhom = new Map();
    J.filter(l => BH.test(l.no || '') && TIEN.test(l.co || '')).forEach(l => {
      const k = D.parse(l.ng) + '|' + l.ct;
      (nhom.get(k) || nhom.set(k, []).get(k)).push(l);
    });
    nhom.forEach((L, k) => {
      const ng = k.slice(0, 10),
        thang = DL.thangNop(L[0].dg);
      if (!thang.length) return;
      const lai = J.filter(l => /^811/.test(l.no || '') && BH.test(l.co || '') && D.parse(l.ng) === ng).reduce((s, l) => s + num(l.st), 0),
        goc = L.reduce((s, l) => s + num(l.st), 0) - lai,
        tyLe = m => {
          const b = H.legalAt(m).bh;
          return ['bhxh', 'bhyt', 'bhtn'].reduce((s, q) => s + b.nld[q] + b.nsd[q], 0);
        },
        tl = thang.reduce((s, m) => s + tyLe(m), 0),
        quy = Math.round(goc / tl / 1000) * 1000;
      if (quy <= 0 || Math.abs(quy * tl - goc) > 3 * thang.length) return;
      thang.forEach(m => out.set(m, { quy, ct: L[0].ct, ng, lai: lai / thang.length }));
    });
    return out;
  });
  const dongBH = ym => (LG.so().get(ym) || []).filter(x => x.bhNLD || x.bhNSD);
  /** mức đóng của một người theo C12: { muc, nguon } hoặc null. Nhiều người mà C12 chỉ có tổng thì không đoán cho từng người */
  DL.muc = (ten, ym) => {
    const c = xem('c12')[ym],
      v = c && num((c.muc || {})[nz(ten)]);
    if (v) return { muc: v, nguon: 'C12' + (c.so ? ' số ' + c.so : ''), nhap: 1 };
    const L = dongBH(ym),
      mot = L.length === 1 && nz(L[0].ten) === nz(ten);
    if (!mot) return null;
    if (c && num(c.quy)) return { muc: num(c.quy), nguon: 'C12' + (c.so ? ' số ' + c.so : ''), nhap: 1 };
    const s = DL.suy().get(ym);
    return s ? { muc: s.quy, nguon: 'theo tiền nộp ' + s.ct } : null;
  };

  /* ================= 2. LẬP LẠI LƯƠNG CHO ĐÚNG ================= */
  const moKhoa = ym => (S().lockedUntil || '') < D.bom(ym);
  const hoSo = ten => S().employees.find(e => e.code && !e.tapThe && nz(e.name) === nz(ten));
  const soCua = (ten, ym) => (LG.so().get(ym) || []).find(x => nz(x.ten) === nz(ten) && x.tong && !x.vl);
  /** khoản do phần mềm tự chia từ số tổng, người dùng chưa xác nhận từng khoản là có thật */
  const tuChia = k => !!k.k && !k.that;
  const coTuChia = (e, ym) => (e.khoan || []).some(k => tuChia(k) && k.tu <= D.eom(ym) && (!k.den || k.den >= D.bom(ym)));
  /** dòng bảng lương này còn trái với thang lương, C12 hoặc còn khoản tự chia mà cách xử lý không phải là thu nhập */
  DL.can = (x, ym) => {
    const s = x.so || soCua(x.e.name, ym);
    if (!s || !s.tong || !s.tay || !moKhoa(ym) || !LG.laNguoi(x.e.name)) return false;
    const m = DL.muc(x.e.name, ym);
    return !!(m && x.c.baseBH && Math.abs(x.c.baseBH - m.muc) > 13) || (DL.cach(x.e.name, ym) !== 'tn' && coTuChia(x.e, ym));
  };
  /** mức lương trong hồ sơ lấy từ sổ chứ không phải người dùng tự khai */
  const mucTuSo = (e, thang) =>
    !e.ngach &&
    (e.muc || []).length > 0 &&
    e.muc.every(m =>
      thang.some(ym => {
        const s = soCua(e.name, ym),
          goc = s && s.bhxh ? s.bhxh / H.legalAt(ym).bh.nld.bhxh : s ? s.tong : 0;
        return ym >= m.tu && [m.luongCB, m.luongDongBH].some(v => v && Math.abs(v - goc) <= 13);
      }),
    );
  const datTheoC12 = (e, thang) => {
    const biet = new Map(thang.map(m => [m, DL.muc(e.name, m)]).filter(q => q[1]));
    if (!biet.size) return;
    if (!mucTuSo(e, thang) && !e.theoC12) {
      /* lương người dùng tự khai thì giữ, chỉ đặt mức đóng theo C12 */
      thang.forEach(m => {
        const v = biet.get(m),
          c = LG.muc(e, m);
        if (v && Math.abs(H.calcEmp(e, m, {}).baseBH - v.muc) > 13) LG.datMuc(e, m, num(c.luongCB), v.muc);
      });
      return;
    }
    const muc = [];
    let cuoi = 0;
    thang.forEach(m => {
      const s = soCua(e.name, m),
        v = biet.has(m) ? (cuoi = biet.get(m).muc) : cuoi || (s.bhxh ? rnd(s.bhxh / H.legalAt(m).bh.nld.bhxh) : num(LG.muc(e, m).luongCB));
      if (!muc.length || Math.abs(muc[muc.length - 1].luongCB - v) > 1) muc.push({ tu: m, luongCB: v, luongDongBH: 0 });
    });
    Object.assign(e, { muc, luongCB: muc[muc.length - 1].luongCB, luongDongBH: 0, thamGiaBH: true, theoC12: 1 });
  };
  /** bỏ khoản tự chia ở những tháng không xử lý theo cách “là thu nhập” */
  const boTuChia = (e, thang) => {
    const bo = thang.filter(m => DL.cach(e.name, m) !== 'tn' && moKhoa(m) && coTuChia(e, m));
    if (!bo.length) return;
    bo.forEach(m => {
      const r = ((S().payroll[m] || {}).rows || {})[e.code];
      if (r && !LG.tkl().some(q => q.code === e.code && q.ng.slice(0, 7) === m)) {
        delete r.thuong;
        delete r.thuongDX;
      }
    });
    e.khoan = e.khoan.flatMap(k => {
      if (!tuChia(k)) return [k];
      const giu = [];
      thang
        .filter(m => !bo.includes(m) && k.tu <= D.eom(m) && (!k.den || k.den >= D.bom(m)))
        .forEach(m => {
          const c = giu[giu.length - 1];
          if (c && D.addMonths(c.den.slice(0, 7), 1) === m) c.den = D.eom(m);
          else giu.push(Object.assign({}, k, { tu: m + '-01', den: D.eom(m) }));
        });
      return giu;
    });
  };
  /** đặt tổng tiền của các dòng khớp điều kiện; phần chênh dồn vào dòng lớn nhất */
  const datTong = (L, no, c, v) => {
    const K = L.filter(l => no.test(l.no || '') && c.test(l.co || '')).sort((a, b) => num(b.st) - num(a.st));
    if (K.length) K[0].st = num(K[0].st) + v - K.reduce((s, l) => s + num(l.st), 0);
  };
  const CP = /^(6[2-4]|154|241|353)/;
  /** giữ nguyên số thực lĩnh trong sổ, đổi bảo hiểm sang mức đóng đúng, tổng thu nhập tính ngược lại */
  const giuThucLinh = (e, ym, s, K) => {
    const c = K.nguoi(ym, e.code).c;
    if (Math.abs(c.bhNLD - s.bhNLD) < 2 && Math.abs(c.bhNSD - s.bhNSD) < 2) return;
    const L = K.dong(s.ids);
    datTong(L, CP, /^334/, s.tong - s.bhNLD + c.bhNLD);
    [
      ['3383', 'bhxh'],
      ['3384', 'bhyt'],
      ['3386', 'bhtn'],
    ].forEach(([tk, q]) => {
      datTong(L, /^334/, new RegExp('^' + tk), c.nld[q]);
      datTong(L, CP, new RegExp('^' + tk), c.nsd[q]);
    });
  };
  /** tách phần trả vượt khỏi dòng trả lương, chuyển sang phải thu. Số tiền ra khỏi ngân hàng giữ nguyên */
  const tachThu = (e, ym, du) => {
    const s = soCua(e.name, ym);
    let con = du;
    (s.trat || [])
      .slice()
      .reverse()
      .forEach(([ng, ct]) => {
        const i = S().journal.findIndex(l => D.parse(l.ng) === ng && l.ct === ct && /^334/.test(l.no || '') && TIEN.test(l.co || '')),
          l = S().journal[i];
        if (!l || con <= 0 || !moKhoa(ng.slice(0, 7))) return;
        const v = Math.min(con, num(l.st));
        con -= v;
        const m = Object.assign({}, l, {
          id: KT.newId(),
          no: '1388',
          st: v,
          dt: e.code,
          dg: 'Phải thu lại phần trả vượt lương – ' + e.name + ' T' + mAy(ym),
        });
        if (v === num(l.st)) S().journal.splice(i, 1, m);
        else {
          l.st = num(l.st) - v;
          S().journal.splice(i + 1, 0, m);
        }
      });
  };
  /** lập, sửa hồ sơ theo sổ và C12, chưa đụng tới Sổ PS. Trả Map hồ sơ → các tháng có lương */
  DL.lapHoSo = (ten, tinhLai) => {
    const cua = t => !ten || nz(t) === nz(ten);
    LG.nguoiMoi()
      .filter(n => cua(n.ten))
      .forEach(n => LG.taoNguoi(n));
    tinhLai();
    LG.hoSoTrai()
      .filter(n => cua(n.ten))
      .forEach(LG.chinhHoSo);
    tinhLai();
    const N = new Map();
    LG.so().forEach((L, ym) =>
      L.forEach(x => {
        const e = x.tong && !x.vl && x.tay && LG.laNguoi(x.ten) && cua(x.ten) && hoSo(x.ten);
        if (e) (N.get(e) || N.set(e, []).get(e)).push(ym);
      }),
    );
    N.forEach((thang, e) => {
      thang.sort();
      datTheoC12(e, thang);
    });
    tinhLai();
    return N;
  };
  /** sửa hồ sơ, bút toán lương của mọi tháng chưa khóa. ten: chỉ một người, bỏ trống là mọi người; duoi: chữ gắn sau tên khoản phần mềm tự chia */
  DL.lap = (ten, duoi, tinhLai) => {
    const N = DL.lapHoSo(ten, tinhLai);
    N.forEach((thang, e) => boTuChia(e, thang));
    tinhLai();
    const viec = [...N].flatMap(([e, thang]) => thang.filter(moKhoa).map(ym => ({ e, ym, s: soCua(e.name, ym), k: DL.cach(e.name, ym) })));
    const K = LG.khoLuong(),
      thay = [];
    viec.forEach(v => {
      if (v.k === 'tn') return giuThucLinh(v.e, v.ym, v.s, K);
      const x = LG.xemGhiLai(v.ym, v.e.code, K);
      if (
        typeof x !== 'string' &&
        x.dong.length &&
        (Math.abs(x.moi.tong - x.cu.tong) >= 2 || Math.abs(x.moi.tru - x.cu.tru) >= 2 || nsdKhac(v, K))
      )
        thay.push(x);
    });
    if (thay.length) LG.thayDong(thay);
    tinhLai();
    viec
      .filter(v => v.k === 'khac')
      .forEach(v => {
        const r = LG.bang(v.ym).rows.find(q => q.e.code === v.e.code),
          du = v.s.tra - r.c.thucLinh;
        if (du >= 1) tachThu(v.e, v.ym, du);
      });
    tinhLai();
    LG.chiTietHoa(ten, duoi, tinhLai);
  };
  const nsdKhac = (v, K) => {
    const r = K.nguoi(v.ym, v.e.code);
    return r && Math.abs(r.c.bhNSD - v.s.bhNSD) >= 2;
  };

  /* ================= 3. BẢNG ĐỐI CHIẾU ================= */
  /** ngạch, bậc có đúng mức lương này trong thang lương */
  DL.bac = (e, luong) => {
    const L = (S().payScale || []).slice().sort((a, b) => (b.code === e.ngach) - (a.code === e.ngach));
    for (const g of L)
      for (let i = 1; i <= 8; i++) if (luong && Math.abs(KT.scaleAmt(g, i) - luong) < 2) return { ma: g.code, ten: g.name, bac: i };
    return null;
  };
  /** thêm các mức lương đang trả vào thang lương: mức đầu là bậc 1, mức sau thành hệ số các bậc */
  DL.xepBac = e => {
    const M = [...new Set((e.muc || []).map(m => num(m.luongCB)).concat(num(e.luongCB)))]
      .filter(Boolean)
      .sort((a, b) => a - b)
      .slice(0, 8);
    if (!M.length) return false;
    let g = DL.bac(e, num(e.luongCB));
    if (!g || M.some(v => !DL.bac(e, v))) {
      let i = 1,
        ma;
      do ma = 'VT' + co2(i++);
      while ((S().payScale || []).some(q => q.code === ma));
      const he = v => {
        for (let n = 2; n < 9; n++) if (rnd(M[0] * +(v / M[0]).toFixed(n)) === rnd(v)) return +(v / M[0]).toFixed(n);
        return v / M[0];
      };
      (S().payScale = S().payScale || []).push({
        code: ma,
        name: e.chucDanh || 'Vị trí của ' + e.name,
        min: M[0],
        h: Array.from({ length: 8 }, (_, k) => (M[k] ? he(M[k]) : '')),
      });
      g = { ma, bac: M.indexOf(num(e.luongCB)) + 1 };
    }
    Object.assign(e, { ngach: g.ma, bac: g.bac });
    return true;
  };
  /** xác nhận những tháng chưa chấm công là đi làm đủ theo lịch */
  DL.chamDu = (e, thang) =>
    thang.forEach(m => {
      if (CC.dung(e.code, m) || !moKhoa(m)) return;
      const p = (S().payroll[m] = S().payroll[m] || { rows: {}, std: CC.chuan(m) });
      p.rows = p.rows || {};
      const r = (p.rows[e.code] = p.rows[e.code] || {});
      if (r.ngayCong != null && r.ngayCong !== '') return;
      r.cc = {};
      CC.ap(e.code, m);
    });
  /** từng tháng của một người trong năm. dung: số tính đúng; ten đúng như trong sổ */
  DL.bang = (ten, y) => {
    const goc = [...LG.so(y).keys()]
      .map(ym => ({ ym, s: soCua(ten, ym) }))
      .filter(q => q.s)
      .map(q => ({
        ym: q.ym,
        tong: q.s.tong,
        bh: q.s.bhNLD,
        nhan: rnd(q.s.tong - q.s.bhNLD - q.s.tncn - q.s.khac),
        tra: q.s.tra,
        tay: q.s.tay,
        cts: q.s.cts,
      }));
    return LG.nhapLuong(() => {
      let luy = 0;
      return goc.map(g => {
        const r = LG.bang(g.ym).rows.find(q => nz(q.e.name) === nz(ten)) || { c: {}, e: {} },
          c = r.c,
          m = DL.muc(ten, g.ym),
          s = soCua(ten, g.ym) || g;
        if (s.tra) luy += s.tra - num(c.thucLinh);
        return Object.assign(g, {
          luong: num(r.e.luongCB),
          bac: DL.bac(r.e, num(r.e.luongCB)),
          std: H.std(g.ym),
          cong: c.cong,
          cham: CC.dung(r.e.code, g.ym),
          c12: m,
          muc: num(c.baseBH),
          dung: { tong: num(c.tong), bh: num(c.bhNLD), nhan: num(c.thucLinh) },
          chenh: g.tra ? rnd(g.tra - num(c.thucLinh)) : 0,
          luy: rnd(luy),
          cach: DL.cach(ten, g.ym),
          khoa: !moKhoa(g.ym),
        });
      });
    });
  };
  /** số dư phải nộp bảo hiểm (3383, 3384, 3386) đang ghi và sau khi sửa */
  DL.duBH = () => {
    const t = () => {
      const L = KT.compute();
      return -['3383', '3384', '3386'].reduce((s, k) => s + L.bal(k, L.last || D.today()), 0);
    };
    return { cu: rnd(t()), moi: rnd(LG.nhapLuong(t)) };
  };
  /** tháng đã có số C12: tổng quỹ lương, tiền bảo hiểm trong sổ so với C12 */
  DL.soC12 = ym => {
    const L = dongBH(ym),
      c = xem('c12')[ym] || {},
      cong = q => rnd(L.reduce((s, x) => s + x.nld[q] + x.nsd[q], 0));
    return { c, so: { bhxh: cong('bhxh'), bhyt: cong('bhyt'), bhtn: cong('bhtn') }, L, suy: DL.suy().get(ym) };
  };
  DL.ghiC12 = (ym, v) => {
    const k = kho('c12');
    if (!Object.values(v).some(q => (q && typeof q === 'object' ? Object.keys(q).length : q))) delete k[ym];
    else k[ym] = v;
  };
  DL.datCach = (ten, ym, k) => (kho('dl')[khoa(ten, ym)] = k);
  DL.xoaCach = ten =>
    Object.keys(xem('dl'))
      .filter(k => !ten || k.startsWith(nz(ten) + '|'))
      .forEach(k => delete S().soql.dl[k]);

  /* ================= 4. MÀN HÌNH ================= */
  const st = () => UI.sub.l28,
    nam = () => +UI.P().to.slice(0, 4);
  const nguoi = y => {
    const m = new Map();
    LG.so(y).forEach(L => L.forEach(x => x.tong && !x.vl && LG.laNguoi(x.ten) && m.set(nz(x.ten), x.ten)));
    return [...m.values()];
  };
  const TEN_CACH = k => DL.CACH.find(q => q[0] === k)[1];
  const buoc = (ok, ten, noi, nut) =>
    '<tr><td><span class="pill ' +
    (ok ? 'ok">Đủ' : 'warn">Cần làm') +
    '</span></td><td><b>' +
    ten +
    '</b><div class="muted small">' +
    noi +
    '</div></td><td class="r">' +
    (nut || '') +
    '</td></tr>';
  const nutCach = (ten, lai, ym) =>
    '<span class="tabs" style="display:inline-flex">' +
    [
      ['', 'Theo thang lương, chấm công, C12'],
      ['tra', 'Theo số đã chuyển khoản'],
    ]
      .map(
        q =>
          '<button class="' +
          ((co().cachLuong || '') === q[0] ? 'on' : '') +
          '" data-a="dlcach" data-k="' +
          q[0] +
          '" data-lai="' +
          (lai || '') +
          '" data-m="' +
          (ym || '') +
          '" data-ten="' +
          E(ten || '') +
          '">' +
          q[1] +
          '</button>',
      )
      .join('') +
    '</span>';
  DL.nutCach = nutCach;
  DL.man = () => {
    const y = nam(),
      N = nguoi(y);
    if (!N.length)
      return (
        '<div class="notice">Năm ' +
        y +
        ' chưa có dòng lương có tên người trong Sổ PS. Ghi tên trong diễn giải, ví dụ “Tiền lương – Nguyễn Văn An T01/' +
        y +
        '”.</div>'
      );
    const ten = N.find(t => nz(t) === nz(st().dlTen)) || N[0],
      B = DL.bang(ten, y),
      e = hoSo(ten),
      x = B[B.length - 1],
      lech = B.filter(q => q.chenh),
      sai12 = B.filter(q => q.c12 && Math.abs(q.bh - q.dung.bh) >= 2),
      chuaC12 = B.filter(q => !q.c12),
      khacC12 = B.map(q => [q.ym, DL.soC12(q.ym)])
        .map(([ym, q]) => [ym, ['bhxh', 'bhyt', 'bhtn'].reduce((s, k) => s + (num(q.c[k]) ? q.so[k] - num(q.c[k]) : 0), 0)])
        .filter(q => Math.abs(q[1]) >= 2),
      chuaCham = B.filter(q => !q.cham),
      chuaBac = B.filter(q => !q.bac),
      chuaTra = B.filter(q => !q.tra),
      doi = B.filter(q => q.tay && !q.khoa && (Math.abs(q.tong - q.dung.tong) >= 2 || Math.abs(q.bh - q.dung.bh) >= 2)),
      bh = DL.duBH(),
      ds = L => L.map(q => mAy(q.ym).slice(0, 2)).join(', ');
    return (
      '<div class="row"><label class="f">Nhân viên<select data-c="dlten">' +
      N.map(t => '<option' + (t === ten ? ' selected' : '') + '>' + E(t) + '</option>').join('') +
      '</select></label><span class="sp"></span><button class="btn" data-a="dlin" data-ten="' +
      E(ten) +
      '">In bảng đối chiếu</button></div>' +
      '<section class="card"><h2>Bốn căn cứ của phiếu lương</h2><table class="t"><tbody>' +
      buoc(
        !chuaBac.length,
        'Thang lương',
        chuaBac.length
          ? 'Mức ' + [...new Set(chuaBac.map(q => F(q.luong)))].join(', ') + ' chưa có trong thang lương.'
          : 'Ngạch ' + E(x.bac.ma) + ', bậc ' + x.bac.bac + ', ' + F(x.luong) + '.',
        chuaBac.length
          ? '<button class="btn sm" data-a="dlbac" data-ten="' + E(ten) + '">Thêm vào thang lương</button>'
          : '<button class="btn sm" data-a="go" data-id="thangluong">Mở thang lương</button>',
      ) +
      buoc(
        !chuaCham.length,
        'Chấm công',
        chuaCham.length ? 'Tháng ' + ds(chuaCham) + ' chưa chấm, đang tính đủ công theo lịch.' : 'Đã chấm đủ các tháng.',
        (chuaCham.length ? '<button class="btn sm" data-a="dlcham" data-ten="' + E(ten) + '">Xác nhận đi làm đủ theo lịch</button> ' : '') +
          '<button class="btn sm" data-a="go" data-id="chamcong">Mở chấm công</button>',
      ) +
      buoc(
        !chuaC12.length && !sai12.length && !khacC12.length,
        'Thông báo C12-TS của cơ quan BHXH',
        (chuaC12.length ? 'Tháng ' + ds(chuaC12) + ' chưa có số C12. ' : '') +
          khacC12
            .map(q => 'Tháng ' + mAy(q[0]) + ' sổ ghi ' + (q[1] > 0 ? 'nhiều' : 'ít') + ' hơn C12 ' + F(Math.abs(q[1])) + '. ')
            .join('') +
          (sai12.length
            ? 'Tháng ' + ds(sai12) + ' sổ trừ bảo hiểm khác mức đóng thật.'
            : B.some(q => q.c12)
              ? 'Các tháng có số đều khớp sổ.'
              : ''),
        '<button class="btn sm" data-a="dlc12" data-m="' + (chuaC12[0] || x).ym + '">Nhập C12</button>',
      ) +
      buoc(
        !lech.length,
        'Tiền thực trả (Nợ 334 / Có 112, 111)',
        lech.length
          ? lech.length +
              ' tháng trả khác lương tính đúng, cộng lại ' +
              (x.luy >= 0 ? 'trả dư ' : 'còn thiếu ') +
              F(Math.abs(x.luy)) +
              '.' +
              (chuaTra.length ? ' Tháng ' + ds(chuaTra) + ' sổ chưa ghi trả.' : '')
          : 'Trả đúng các tháng.',
      ) +
      '</tbody></table></section><div class="row">' +
      nutCach(ten) +
      '</div><div class="card flat"><div class="tw"><table class="t doc26"><thead><tr><th>Tháng</th><th class="r">Lương hợp đồng</th><th class="r">Ngày công</th><th class="r">Mức đóng C12</th><th class="r">Tổng thu nhập</th><th class="r">Bảo hiểm trừ lương</th><th class="r">Thực lĩnh đúng</th><th class="r">Đã trả</th><th class="r">Chênh</th><th>Xử lý phần chênh</th></tr></thead><tbody>' +
      B.map(q => {
        const hai = (moi, cu) =>
          '<td class="r">' + F(moi) + (Math.abs(moi - cu) >= 2 ? '<div class="small neg nw">sổ ' + F(cu) + '</div>' : '') + '</td>';
        return (
          '<tr><td class="nw">' +
          mAy(q.ym) +
          '</td><td class="r">' +
          F(q.luong) +
          '</td><td class="r nw">' +
          KT.fq(q.cong) +
          ' / ' +
          q.std +
          (q.cham ? '' : '<div class="muted small">theo lịch</div>') +
          '</td><td class="r">' +
          (q.c12
            ? F(q.c12.muc) + '<div class="muted small">' + E(q.c12.nguon) + '</div>'
            : '<button class="btn sm" data-a="dlc12" data-m="' + q.ym + '">Nhập</button>') +
          '</td>' +
          hai(q.dung.tong, q.tong) +
          hai(q.dung.bh, q.bh) +
          hai(q.dung.nhan, q.nhan) +
          '<td class="r">' +
          F(q.tra) +
          '</td><td class="r">' +
          (q.tra
            ? q.chenh
              ? '<b class="' + (q.chenh > 0 ? 'neg' : '') + '">' + (q.chenh > 0 ? 'dư ' : 'thiếu ') + F(Math.abs(q.chenh)) + '</b>'
              : 'đúng'
            : '<span class="muted">chưa trả</span>') +
          '</td><td>' +
          (q.khoa || !q.tay
            ? '<span class="muted">' + (q.khoa ? 'Kỳ đã khóa sổ' : 'Bút toán tự động') + '</span>'
            : '<select style="width:160px" data-c="dlchon" data-m="' +
              q.ym +
              '" data-ten="' +
              E(ten) +
              '" aria-label="Xử lý tháng ' +
              mAy(q.ym) +
              '">' +
              DL.CACH.map(k => '<option value="' + k[0] + '"' + (k[0] === q.cach ? ' selected' : '') + '>' + k[1] + '</option>').join('') +
              '</select>') +
          '</td></tr>'
        );
      }).join('') +
      '</tbody></table></div></div>' +
      (doi.length || (e && B.some(q => DL.cach(ten, q.ym) === 'khac' && q.chenh > 0))
        ? '<div class="notice warn"><b>Áp dụng thì phần mềm sửa bút toán lương, bảo hiểm tháng ' +
          ds(doi) +
          '.</b> Tiền đã chuyển giữ nguyên. Bảo hiểm còn phải nộp trong sổ từ ' +
          F(bh.cu) +
          ' thành ' +
          F(bh.moi) +
          '. Hoàn tác được một lần bấm. Tháng nào đã nộp D02-LT, tờ khai thuế TNCN theo số cũ thì khai điều chỉnh. <div class="row"><button class="btn pri" data-a="l28dung" data-m="' +
          x.ym +
          '" data-ten="' +
          E(ten) +
          '">Áp dụng cho mọi tháng</button></div></div>'
        : '<div class="notice">Bút toán lương và bảo hiểm đã đúng với các căn cứ trên.</div>') +
      '<p class="muted">Trả dư thì bù vào kỳ sau theo thỏa thuận với người lao động. Chỉ chọn “Là phụ cấp, thưởng thật” khi khoản đó có trong hợp đồng hoặc quy chế.</p>'
    );
  };
  const sua = g => {
    KT.snapshot();
    g();
    KT.touch(true);
    UI.render();
  };
  UI.chg.dlten = el => {
    st().dlTen = el.value;
    UI.render();
  };
  UI.chg.dlchon = el => sua(() => DL.datCach(el.dataset.ten, el.dataset.m, el.value));
  UI.act.dlcach = el => {
    const d = el.dataset;
    sua(() => {
      co().cachLuong = d.k;
      DL.xoaCach(d.ten);
    });
    if (d.lai) UI.moLaiPhieu(d);
  };
  UI.act.dldoi = () => {
    UI.closeModal();
    (UI.sub.l28 = UI.sub.l28 || {}).tab = 'nguon';
    UI.go('luong28');
  };
  /** xếp bậc, chấm công cần hồ sơ: chưa có thì lập từ sổ */
  const canHoSo = ten => {
    DL.lapHoSo(ten, () => KT.touch(true));
    return hoSo(ten);
  };
  UI.act.dlbac = el =>
    KT.motBuoc(() => {
      const e = canHoSo(el.dataset.ten);
      const ok = e && DL.xepBac(e);
      KT.touch(true);
      UI.render();
      UI.toast(ok ? 'Đã thêm vào thang lương và xếp bậc. Sửa tên ngạch ở màn Thang lương.' : 'Chưa có mức lương để xếp bậc');
    }, true);
  UI.act.dlcham = el =>
    KT.motBuoc(() => {
      const e = canHoSo(el.dataset.ten);
      if (e)
        DL.chamDu(
          e,
          DL.bang(el.dataset.ten, nam()).map(q => q.ym),
        );
      KT.touch(true);
      UI.render();
      UI.toast('Đã ghi chấm công đủ theo lịch. Ngày nào nghỉ thì sửa ở bảng chấm công.');
    }, true);
  /* nhập C12 */
  const O = [
    ['so', 'Số thông báo', 0],
    ['ng', 'Ngày thông báo', 0],
    ['ld', 'Số lao động', 1],
    ['quy', 'Quỹ lương đóng bảo hiểm', 1],
    ['bhxh', 'BHXH phải đóng', 1],
    ['bhyt', 'BHYT phải đóng', 1],
    ['bhtn', 'BHTN phải đóng', 1],
    ['lai', 'Lãi, tiền chậm đóng', 1],
    ['nop', 'Đã nộp trong tháng', 1],
    ['con', 'Còn phải đóng cuối kỳ', 1],
  ];
  UI.act.dlc12 = el => {
    const ym = el.dataset.m,
      { c, so, L, suy } = DL.soC12(ym);
    UI.modal(
      'C12-TS tháng ' + mAy(ym),
      '<p class="muted">Chép từ thông báo của cơ quan BHXH. Chỉ cần quỹ lương hoặc mức đóng từng người là đối chiếu được.' +
        (suy ? ' Tiền đã nộp ' + E(suy.ct) + ' cho thấy quỹ lương ' + F(suy.quy) + '.' : '') +
        '</p><div class="form">' +
        O.map(
          q =>
            '<label class="f">' +
            q[1] +
            '<input ' +
            (q[2] ? 'class="num" inputmode="numeric" ' : '') +
            'data-c12="' +
            q[0] +
            '" value="' +
            E(q[2] ? f(num(c[q[0]])) : c[q[0]] || '') +
            '"' +
            (q[0] === 'quy' && suy ? ' placeholder="' + f(suy.quy) + '"' : '') +
            '></label>',
        ).join('') +
        '</div>' +
        (L.length
          ? '<table class="t"><thead><tr><th>Người tham gia</th><th class="r">Mức đóng trong sổ</th><th class="r">Mức đóng theo C12</th></tr></thead><tbody>' +
            L.map(
              x =>
                '<tr><td>' +
                E(x.ten) +
                '</td><td class="r">' +
                F(x.bhxh ? rnd(x.bhxh / H.legalAt(ym).bh.nld.bhxh) : 0) +
                '</td><td class="r"><input class="num" inputmode="numeric" size="12" data-c12n="' +
                E(nz(x.ten)) +
                '" value="' +
                f(num((c.muc || {})[nz(x.ten)])) +
                '" aria-label="Mức đóng của ' +
                E(x.ten) +
                '"></td></tr>',
            ).join('') +
            '</tbody></table>'
          : '') +
        '<p class="small">Sổ PS tháng này: BHXH ' +
        F(so.bhxh) +
        ', BHYT ' +
        F(so.bhyt) +
        ', BHTN ' +
        F(so.bhtn) +
        '.</p>',
      '<button class="btn" data-a="close">Đóng</button><button class="btn pri" data-a="dlc12ok" data-m="' +
        ym +
        '">Lưu, đối chiếu</button>',
      true,
    );
  };
  UI.act.dlc12ok = el => {
    const v = {},
      muc = {};
    document.querySelectorAll('[data-c12]').forEach(i => {
      const q = O.find(o => o[0] === i.dataset.c12),
        g = q[2] ? num(i.value) : i.value.trim();
      if (g) v[q[0]] = g;
    });
    document.querySelectorAll('[data-c12n]').forEach(i => num(i.value) && (muc[i.dataset.c12n] = num(i.value)));
    const t = Object.values(muc).reduce((a, b) => a + b, 0);
    if (Object.keys(muc).length) v.muc = muc;
    if (v.quy && t && Object.keys(muc).length === DL.soC12(el.dataset.m).L.length && Math.abs(v.quy - t) > 13)
      return UI.toast('Mức đóng từng người cộng lại ' + F(t) + ', khác quỹ lương ' + F(v.quy));
    UI.closeModal();
    sua(() => DL.ghiC12(el.dataset.m, v));
    UI.toast('Đã lưu C12 tháng ' + mAy(el.dataset.m));
  };
  UI.act.dlin = el => {
    const ten = el.dataset.ten,
      y = nam(),
      B = DL.bang(ten, y),
      td = (v, r) => '<td style="border:1px solid #000;padding:3px 5px' + (r ? ';text-align:right' : '') + '">' + v + '</td>',
      t = k => B.reduce((s, q) => s + k(q), 0);
    UI.preview(
      'Bảng đối chiếu lương ' + ten + ' năm ' + y,
      '<div style="font:13px/1.45 \'Times New Roman\',serif"><b>' +
        E(co().name || '') +
        '</b><h2 style="text-align:center;font-size:18px;margin:8px 0">BẢNG ĐỐI CHIẾU LƯƠNG VÀ TIỀN ĐÃ TRẢ</h2><p style="text-align:center">' +
        E(ten) +
        ', năm ' +
        y +
        '</p><table style="width:100%;border-collapse:collapse"><thead><tr>' +
        [
          'Tháng',
          'Lương hợp đồng',
          'Ngày công',
          'Mức đóng C12',
          'Thu nhập trong sổ',
          'Thu nhập đúng',
          'BH trong sổ',
          'BH đúng',
          'Thực lĩnh đúng',
          'Đã trả',
          'Dư (+), thiếu (−)',
          'Xử lý',
        ]
          .map(q => '<th style="border:1px solid #000;padding:3px">' + q + '</th>')
          .join('') +
        '</tr></thead><tbody>' +
        B.map(
          q =>
            '<tr>' +
            td(mAy(q.ym)) +
            [
              F(q.luong),
              KT.fq(q.cong) + '/' + q.std,
              q.c12 ? F(q.c12.muc) : 'chưa có',
              F(q.tong),
              F(q.dung.tong),
              F(q.bh),
              F(q.dung.bh),
              F(q.dung.nhan),
              q.tra ? F(q.tra) : 'chưa trả',
              F(q.chenh),
            ]
              .map(v => td(v, 1))
              .join('') +
            td(q.chenh ? TEN_CACH(q.cach) : '') +
            '</tr>',
        ).join('') +
        '<tr style="font-weight:700">' +
        td('Cộng') +
        [
          '',
          '',
          '',
          F(t(q => q.tong)),
          F(t(q => q.dung.tong)),
          F(t(q => q.bh)),
          F(t(q => q.dung.bh)),
          F(t(q => q.dung.nhan)),
          F(t(q => q.tra)),
          F(t(q => q.chenh)),
        ]
          .map(v => td(v, 1))
          .join('') +
        td('') +
        '</tr></tbody></table><div style="display:flex;justify-content:space-around;text-align:center;margin-top:16px"><div><b>Người lập</b><br><i>(Ký, họ tên)</i></div><div><b>Người lao động</b><br><i>(Ký, họ tên)</i></div><div><b>Giám đốc</b><br><i>(Ký, họ tên)</i></div></div></div>',
      { name: 'doi-chieu-luong-' + y, land: true },
    );
  };

  /* ================= 5. SOÁT ================= */
  KT.soat.push(out => {
    const m = new Map();
    LG.so().forEach((L, ym) =>
      L.forEach(x => {
        const c = x.tay && x.tong && !x.vl && moKhoa(ym) && LG.laNguoi(x.ten) && DL.muc(x.ten, ym),
          goc = c && x.bhxh ? x.bhxh / H.legalAt(ym).bh.nld.bhxh : 0;
        if (goc && Math.abs(goc - c.muc) > 13) (m.get(x.ten) || m.set(x.ten, []).get(x.ten)).push([ym, rnd(goc), c]);
      }),
    );
    m.forEach((L, ten) =>
      out.push({
        sev: 'warn',
        code: 'L04',
        group: 'Lương khớp với sổ',
        id: '',
        ct: '',
        date: D.eom(L[0][0]),
        go: 'luong28',
        msg:
          ten +
          ': tháng ' +
          L.map(q => mAy(q[0])).join(', ') +
          ' sổ trừ bảo hiểm theo mức ' +
          F(L[0][1]) +
          ', cơ quan BHXH đang ghi nhận ' +
          F(L[0][2].muc) +
          ' (' +
          L[0][2].nguon +
          ').',
        fix: 'Mở Lương khớp với sổ, thẻ Đối chiếu căn cứ, bấm Áp dụng cho mọi tháng.',
      }),
    );
  });
})(window);
