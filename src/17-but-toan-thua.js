// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== BÚT TOÁN THỪA: đi vòng, ghi hai lần, triệt tiêu, dòng tổng lẫn dòng chi tiết, nộp gộp chưa chia =====
   KT.thua.ds()        các nhóm tìm được trong sổ
   KT.thua.cua(id)     nhóm có chứa dòng id
   KT.thua.xem(g, v)   dòng trước, dòng sau, số dư đổi ở tài khoản nào
   KT.thua.ghi(g, v)   điều chỉnh sổ, trả về chuỗi báo lỗi hoặc ''
   nhóm = { ma, key, sev, dong: [dòng], msg, vi, desc, truong: [ô nhập], tinh(v), ve: dòng nhận giấy tờ của phiếu bị bỏ }
   tinh(v) → { xoa: [id], doi: { id: trường mới }, them: [{ sau: id, l }] } hoặc chuỗi báo lỗi.
   Xem trước và ghi sổ cùng lấy một kết quả của tinh. */
(function (G) {
  'use strict';
  const KT = G.KT,
    D = KT.d,
    S = () => KT.S,
    f = KT.f,
    num = KT.num,
    rnd = KT.rnd,
    nz = KT.imp.norm,
    st = x => String(x || '');
  const T = (KT.thua = {}),
    ngay = l => D.parse(l.ng) || '',
    tien = a => /^11[1-3]/.test(st(a)),
    khoaCT = l => ngay(l) + '|' + st(l.ct),
    hkd = l => KT.cheDo(+ngay(l).slice(0, 4)) === '152',
    cach = (a, b) => Math.abs(D.diff(ngay(a), ngay(b))),
    cungThang = (a, b) => ngay(a).slice(0, 7) === ngay(b).slice(0, 7),
    tong = L => rnd(L.reduce((s, l) => s + num(l.st), 0)),
    gom = (L, k) => {
      const m = new Map();
      L.forEach(l => {
        const x = k(l);
        if (x) (m.get(x) || m.set(x, []).get(x)).push(l);
      });
      return m;
    },
    goi = l => (l.ct ? l.ct : 'dòng ngày ' + D.fmt(ngay(l))),
    boQua = (l, ma) => st(l.giu).includes(ma),
    CHON = ['', 'Chọn…'],
    GIU = ['giu', 'Giữ nguyên, không nhắc nữa'];
  /** bản sao của một dòng để tách thêm dòng cùng chứng từ */
  const banSao = l => Object.fromEntries(Object.entries(l).filter(x => !/^(id|sl|gia|vt|gt|thue|giu|vatOf)$/.test(x[0])));
  /** ghi nhớ người dùng đã xem và muốn giữ nguyên các dòng này */
  const giuLai = (L, ma) => ({ xoa: [], them: [], doi: Object.fromEntries(L.map(l => [l.id, { giu: st(l.giu) + ma }])) });

  /* ================= 1. HAI DÒNG CÓ PHẢI MỘT VIỆC KHÔNG ================= */
  const CHUNG = new Set(
    'tra tien thanh toan mua ban cho cua hoa don thue gtgt vat chuyen khoan ck tt nop chi thu hd theo so ngay va cong ty tnhh cp'.split(
      ' ',
    ),
  );
  let kho = new Map();
  const tu = dg => kho.get(dg) || kho.set(dg, new Set(nz(dg).split(' '))).get(dg);
  const chu = l => new Set([...tu(st(l.dg))].filter(x => x.length > 1 && !/\d/.test(x) && !CHUNG.has(x)));
  const soTrong = l => new Set([...tu(st(l.dg))].filter(x => /\d/.test(x)).map(x => x.replace(/^t(?=\d)/, '').replace(/^0+(?=\d)/, '')));
  const giong = (a, b) => {
    const x = chu(a),
      y = chu(b),
      n = [...x].filter(t => y.has(t)).length;
    return n / (x.size + y.size - n || 1);
  };
  const cungO = (a, b, k) => !!st(a[k]) && st(a[k]) === st(b[k]);
  /** có dấu hiệu là hai việc khác nhau: khác hóa đơn, đối tượng, mã hàng, số lượng, hoặc diễn giải ghi hai con số khác nhau */
  const khac = (a, b) => {
    if (['hd', 'dt', 'vt', 'dh', 'sl'].some(k => st(a[k]) && st(b[k]) && st(a[k]) !== st(b[k]))) return true;
    const x = soTrong(a),
      y = soTrong(b),
      n = [...x].filter(t => y.has(t)).length;
    return !!x.size && !!y.size && n < Math.min(x.size, y.size);
  };
  const motViec = (a, b) => !khac(a, b) && (cungO(a, b, 'hd') || (cungO(a, b, 'dt') && giong(a, b) >= 0.3) || giong(a, b) >= 0.6);

  /* ================= 2. ĐI VÒNG: ghi vào một tài khoản rồi chuyển ngay sang tài khoản khác ================= */
  const BH = a => /^338[2-6]/.test(a),
    THUE = a => /^333/.test(a),
    TAM = a => /^(138|338)$|^(1388|3388)/.test(a);
  /** tài khoản x chỉ là chỗ ghé qua trước khi sang y. no: tiền ghi Nợ x rồi chuyển Có x; ngược lại là ghi Có x rồi chuyển Nợ x */
  const gheQua = (x, y, no) => {
    if (x === y) return false;
    if (BH(x)) return BH(y) || (no && /^811/.test(y));
    if (THUE(x)) return (THUE(y) && !(/^3331/.test(x) && /^3331/.test(y))) || (no && /^811/.test(y) && !/^333[89]/.test(x));
    if (TAM(x)) return no ? /^(131|331|333|338[2-6]|334|341|244|344)/.test(y) : /^(131|331|3331|341|141|411|344|5|7)/.test(y);
    if (/^113/.test(x)) return no && tien(y);
    return /^242/.test(x) && no && /^6/.test(y);
  };
  const PHAN = {
    3382: 'kinh phí công đoàn',
    3383: 'BHXH',
    3384: 'BHYT',
    3385: 'BHTN',
    3386: 'BHTN',
    3331: 'thuế GTGT',
    3332: 'thuế tiêu thụ đặc biệt',
    3333: 'thuế xuất, nhập khẩu',
    3334: 'thuế TNDN',
    3335: 'thuế TNCN',
  };
  const tenPhan = (a, l) =>
    /^811/.test(a)
      ? /thue|cham nop/.test(nz(l.dg))
        ? 'tiền chậm nộp'
        : 'tiền chậm đóng'
      : 'phần ' + (PHAN[st(a).slice(0, 4)] || KT.acc.name(a));
  const CHIA = /(^| )(chia|tach|phan bo|phan loai|dieu chinh)( |$)/;
  const vong = () => {
    const J = tay().filter(l => !hkd(l) && !khoa(l) && !boQua(l, 'U01')),
      theoNo = gom(J, l => st(l.no)),
      theoCo = gom(J, l => st(l.co)),
      daDung = new Map(),
      nhom = new Map();
    const xet = no => {
      const phieu = gom(J, l => {
        const x = st(no ? l.co : l.no);
        return gheQua(x, st(no ? l.no : l.co), no) ? khoaCT(l) + '|' + x : '';
      });
      phieu.forEach(L => {
        const B = L.filter(l => !daDung.has(l.id));
        if (!B.length) return;
        const b = B[0],
          x = st(no ? b.co : b.no),
          t = tong(B),
          conLai = a => rnd(num(a.st) - (daDung.get(a.id) || 0));
        const a = ((no ? theoNo : theoCo).get(x) || [])
          .filter(l => {
            const z = st(no ? l.co : l.no),
              gan = ngay(l) === ngay(b);
            if (B.includes(l) || (!/^113/.test(x) && gheQua(x, z, no)) || B.some(q => st(no ? q.no : q.co) === z) || conLai(l) < t)
              return false;
            if (BH(x) || THUE(x)) return gan || (cungThang(l, b) && ngay(b) > ngay(l) && B.some(q => CHIA.test(nz(q.dg))));
            if (/^242/.test(x)) return cungThang(l, b) && num(l.st) === t && !S().prepaids.some(p => num(p.gia) === t) && motViec(l, b);
            return gan && tien(z) && (TAM(x) ? !khac(l, b) && (num(l.st) === t || giong(l, b) >= 0.3) : num(l.st) === t);
          })
          .sort((p, q) => conLai(p) - conLai(q))[0];
        if (!a) return;
        daDung.set(a.id, rnd((daDung.get(a.id) || 0) + t));
        B.forEach(l => daDung.set(l.id, Infinity));
        const g = nhom.get(a.id + no) || nhom.set(a.id + no, { a, b: [], no, x }).get(a.id + no);
        g.b.push(...B);
      });
    };
    xet(true);
    xet(false);
    return [...nhom.values()].map(({ a, b, no, x }) => {
      const con = rnd(num(a.st) - tong(b)),
        P = [...(con ? [{ tk: x, st: con, goc: a }] : []), ...b.map(l => ({ tk: st(no ? l.no : l.co), st: rnd(num(l.st)), goc: l }))],
        chung = BH(x) || THUE(x);
      const moi = p => {
        const ten = chung && P.length > 1 && tenPhan(p.tk, p.goc);
        return {
          [no ? 'no' : 'co']: p.tk,
          st: p.st,
          dg: ten ? st(a.dg) + ': ' + ten : p.goc === a || !chung ? st(p.goc.dg) : st(a.dg),
          dt: p.goc.dt || a.dt || '',
          tn: p.goc.tn || (/^811/.test(p.tk) ? 'PHAT' : ''),
        };
      };
      const phieu = [...new Set(b.map(goi))].join(', ');
      return {
        ma: 'U01',
        key: 'U01|' + b[0].id,
        sev: 'info',
        dong: [a, ...b],
        ve: a,
        msg:
          (b.some(l => khoaCT(l) !== khoaCT(a)) ? phieu : b.length + ' dòng') +
          ' chuyển tiếp ' +
          f(tong(b)) +
          ' của ' +
          goi(a) +
          ' (' +
          f(a.st) +
          ') qua TK ' +
          x +
          ': số dư đúng, không ghi hai lần, nhưng đi vòng.',
        vi:
          'Ghi thẳng trên ' +
          goi(a) +
          ': ' +
          P.map(p => (no ? 'Nợ ' : 'Có ') + p.tk + ' ' + f(p.st)).join(', ') +
          (no ? ' / Có ' + a.co : ' / Nợ ' + a.no) +
          '. Số dư mọi tài khoản giữ nguyên, phát sinh TK ' +
          x +
          ' không còn bị đội thêm ' +
          f(tong(b)) +
          '.' +
          (P.some(p => /^811/.test(p.tk) && !p.goc.tn) ? ' Tiền chậm đóng, chậm nộp được gắn nhãn không được trừ khi tính thuế TNDN.' : ''),
        desc: 'Gộp vào ' + goi(a) + ', bỏ ' + phieu + '. Phiếu đã in, đã ký thì có thể giữ nguyên.',
        truong: [
          {
            k: 'cach',
            label: 'Cách xử lý',
            ty: 'sel',
            opts: [['gop', 'Gộp vào ' + goi(a)], GIU],
            value: 'gop',
          },
        ],
        tinh: v => {
          if (v.cach === 'giu') return giuLai(b, 'U01');
          const id = a.id;
          return {
            xoa: b.map(l => l.id),
            doi: { [id]: moi(P[0]) },
            them: P.slice(1).map(p => ({ sau: id, l: Object.assign(banSao(a), moi(p)) })),
          };
        },
      };
    });
  };

  /* ================= 3. GHI HAI LẦN ================= */
  const khoa = l => !!S().lockedUntil && ngay(l) <= S().lockedUntil;
  const tay = () => S().journal.filter(l => !l.tag && l.id && l.no && l.co && num(l.st) > 0 && ngay(l));
  const coGiay = l => !!l.ct && (KT.giayCT(KT.vdk(l.ct, l.ng)) || []).some(x => x.ok);
  /** các dòng cùng chứng từ với l nếu cả chứng từ đều có dòng y hệt ở chứng từ kia, không thì chỉ dòng l */
  const caPhieu = (J, l, kia) => {
    const L = J.get(khoaCT(l)) || [l],
      K = (J.get(khoaCT(kia)) || []).slice();
    const du = L.every(x => {
      const i = K.findIndex(y => st(y.no) === st(x.no) && st(y.co) === st(x.co) && num(y.st) === num(x.st));
      return i >= 0 && K.splice(i, 1);
    });
    return du ? L : [l];
  };
  const trung = () => {
    const J = tay(),
      CT = gom(J, khoaCT),
      da = new Set(),
      R = [];
    const nhom = gom(J, l => {
      const no = st(l.no),
        c = st(l.co);
      if (num(l.st) < 5e4 || boQua(l, 'U02') || /^(911|421|133)/.test(no) || /^(911|421|3331|15)/.test(c)) return '';
      /* bán hàng thì phải có cùng số hóa đơn hoặc cùng khách mới xét: bán lẻ trùng số tiền là chuyện thường */
      const ban = !/^5/.test(c) ? '' : st(l.hd) ? '|h' + l.hd : st(l.dt) && num(l.st) >= 1e6 ? '|d' + l.dt : null;
      return ban === null || /^(phi_nh|lai_tg)$/.test(KT.nvClassify(l)) ? '' : no.slice(0, 3) + '/' + c.slice(0, 3) + '|' + num(l.st) + ban;
    });
    nhom.forEach(L => {
      if (L.length < 2) return;
      L.sort((a, b) => (ngay(a) < ngay(b) ? -1 : 1));
      const noiBo = tien(L[0].no) && tien(L[0].co),
        thang = /^(214|242)/.test(st(L[0].co)) || (/^(6|154|241)/.test(st(L[0].no)) && /^(334|338)/.test(st(L[0].co)));
      L.forEach((a, i) => {
        /* việc lặp lại đều đặn cùng số tiền (nộp quỹ, mua chợ hằng ngày) thì chỉ xét trong một ngày */
        const deu = !thang && L.length > 2 && L.filter(x => x !== a && giong(a, x) >= 0.75).length > 1;
        for (const b of L.slice(i + 1)) {
          if (thang ? !cungThang(a, b) : cach(a, b) > (deu ? 0 : 3)) break;
          if (da.has(a.id) || da.has(b.id) || khoaCT(a) === khoaCT(b) || khac(a, b)) continue;
          if (!noiBo && !cungO(a, b, 'hd') && giong(a, b) < 0.75) continue;
          const diem = l => (coGiay(l) ? 2 : 0) + (st(l.hd) || st(l.dt) ? 1 : 0) + (soTrong(l).size ? 0.5 : 0),
            [giu, bo] = diem(b) > diem(a) ? [b, a] : [a, b],
            X = caPhieu(CT, bo, giu),
            Y = caPhieu(CT, giu, bo);
          [...X, ...Y].forEach(l => da.add(l.id));
          R.push({
            ma: 'U02',
            key: 'U02|' + bo.id,
            sev: 'warn',
            dong: [...Y, ...X],
            chinh: bo,
            ve: giu,
            msg:
              goi(a) +
              ' ngày ' +
              D.fmt(ngay(a)) +
              ' và ' +
              goi(b) +
              ' ngày ' +
              D.fmt(ngay(b)) +
              ' cùng ' +
              (hkd(a) ? '' : a.no + '/' + a.co + ', cùng ') +
              'số tiền ' +
              f(a.st) +
              (noiBo ? ': một lần chuyển tiền giữa quỹ và ngân hàng có thể đã ghi hai lần.' : ', cùng nội dung: có thể đã ghi hai lần.'),
            vi: noiBo
              ? 'Tiền đi từ quỹ sang ngân hàng chỉ có một bút toán, dù có cả phiếu chi, phiếu thu lẫn sao kê.'
              : 'Một việc chỉ ghi sổ một lần. Hai lần thật thì giữ cả hai và ghi rõ diễn giải khác nhau.',
            desc: 'Xem lại hai chứng từ gốc rồi chọn.',
            truong: [
              {
                k: 'cach',
                label: 'Cách xử lý',
                ty: 'sel',
                opts: [
                  CHON,
                  ['bo', 'Xóa ' + goi(bo) + ', giữ ' + goi(giu)],
                  ['bo2', 'Xóa ' + goi(giu) + ', giữ ' + goi(bo)],
                  ['giu', 'Hai lần thật, giữ cả hai'],
                ],
                value: '',
              },
            ],
            tinh: v =>
              v.cach === 'giu'
                ? giuLai([a, b], 'U02')
                : /^bo2?$/.test(v.cach)
                  ? { xoa: (v.cach === 'bo' ? X : Y).map(l => l.id), doi: {}, them: [], ve: v.cach === 'bo' ? giu : bo }
                  : 'Chọn cách xử lý',
          });
        }
      });
    });
    return R;
  };

  /* ---- cùng một khoản: một lần qua công nợ, một lần ghi thẳng tiền ---- */
  const CHI = a => /^(6|154|15[1-7]|21[1-7]|241|242|811)/.test(a),
    THU = a => /^(5|711)/.test(a),
    NO = a => /^(331|334|335|3388|338)$|^(331|334|335|3388)/.test(a);
  const tenNo = a =>
    /^331/.test(a)
      ? 'phải trả người bán'
      : /^334/.test(a)
        ? 'phải trả người lao động'
        : /^335/.test(a)
          ? 'chi phí phải trả'
          : /^131/.test(a)
            ? 'phải thu khách hàng'
            : 'phải trả khác';
  /** bút toán ghi nhận của một chứng từ: { l dòng chính, L các dòng, tk đối ứng, v tổng gồm thuế } */
  const ghiNhan = (J, chi) =>
    [
      ...gom(
        J,
        l =>
          (chi ? CHI(st(l.no)) || /^133/.test(st(l.no)) : THU(st(l.co)) || /^3331/.test(st(l.co))) &&
          khoaCT(l) + '|' + st(chi ? l.co : l.no),
      ).values(),
    ]
      .map(L => ({ l: L.find(x => !/^(133|3331)/.test(st(chi ? x.no : x.co))), L, tk: st(chi ? L[0].co : L[0].no), v: tong(L) }))
      .filter(x => x.l);
  const haiDuong = () => {
    const J = S().journal.filter(l => l.no && l.co && num(l.st) > 0 && ngay(l) && !hkd(l)),
      R = [];
    const xet = chi => {
      const G0 = ghiNhan(J, chi),
        laNo = a => (chi ? NO(a) : /^131/.test(a)),
        noTC = G0.filter(x => laNo(x.tk) && !/^Hoàn nhập/.test(st(x.l.dg))).sort((a, b) => (ngay(a.l) < ngay(b.l) ? -1 : 1)),
        thanhToan = J.filter(l => (chi ? laNo(st(l.no)) && tien(l.co) : tien(l.no) && laNo(st(l.co)))).sort((a, b) =>
          ngay(a) < ngay(b) ? -1 : 1,
        ),
        noTien = gom(noTC, x => x.v),
        traTien = gom(thanhToan, l => rnd(num(l.st))),
        thangTien = gom(G0, x => x.v),
        no334 = noTC.filter(x => /^334/.test(x.tk)),
        xong = new Set(),
        daTra = new Set();
      /* ghép từng lần trả tiền với khoản đã ghi nợ; ghép được thì hai bên đều xong */
      thanhToan.forEach(p => {
        const ung = (noTien.get(rnd(num(p.st))) || []).filter(x => !xong.has(x) && x.tk.slice(0, 3) === st(chi ? p.no : p.co).slice(0, 3)),
          h = ung.find(x => motViec(x.l, p)) || ung.find(x => !khac(x.l, p) && (cungO(x.l, p, 'dt') || !st(x.l.dt) || !st(p.dt)));
        if (h) {
          xong.add(h);
          daTra.add(p.id);
        }
      });
      G0.filter(x => tien(x.tk) && x.L.every(l => !l.tag) && !boQua(x.l, 'U03')).forEach(x => {
        const gan = l => cach(l, x.l) <= (cungO(l, x.l, 'hd') ? 60 : 25),
          thangL = chi && /(^| )luong( |$)/.test(nz(x.l.dg)) && KT.lg.thangCua({ no: '334', co: '111', dg: x.l.dg, ng: x.l.ng }),
          deu = thangTien.get(x.v).filter(q => motViec(q.l, x.l)).length > 2, // mua đều đặn cùng số tiền: phải cùng số hóa đơn mới xét
          la = l => gan(l) && motViec(l, x.l) && (!deu || cungO(l, x.l, 'hd')),
          n = thangL
            ? x.v <= conLuong(J, thangL) && no334.find(q => KT.lg.thangCua(q.l) === thangL)
            : (noTien.get(x.v) || []).find(q => !xong.has(q) && la(q.l)),
          p = !n && !thangL && (traTien.get(x.v) || []).find(q => !daTra.has(q.id) && la(q));
        if (!n && !p) return;
        if (n) xong.add(n);
        else daTra.add(p.id);
        const k = n ? n.l : p,
          z = n ? n.tk : st(chi ? p.no : p.co),
          phu = x.L.filter(l => l !== x.l);
        R.push({
          ma: 'U03',
          key: 'U03|' + x.l.id,
          sev: 'warn',
          dong: [...(n && n.L.length < 6 ? n.L : [k]), ...x.L],
          chinh: x.l,
          ve: x.l,
          msg:
            goi(x.l) +
            ' ghi thẳng ' +
            (chi ? 'Nợ ' + x.l.no + ' / Có ' + x.tk : 'Nợ ' + x.tk + ' / Có ' + x.l.co) +
            ' ' +
            f(x.v) +
            ', trong khi ' +
            goi(k) +
            (n
              ? ' đã ghi khoản này vào ' + z + ' (' + tenNo(z) + ') và chưa tất toán'
              : ' đã ghi lần ' + (chi ? 'trả' : 'thu') + ' tiền này vào ' + z) +
            ': ' +
            (n ? (chi ? 'chi phí' : 'doanh thu') : 'tiền ' + (chi ? 'chi' : 'thu')) +
            ' bị ghi hai lần.',
          vi: n
            ? chi
              ? 'Tiền trả là trả khoản đã ghi nợ: Nợ ' + z + ' / Có ' + x.tk + '. Để nguyên thì chi phí gấp đôi và ' + z + ' còn treo mãi.'
              : 'Tiền thu là thu khoản khách còn nợ: Nợ ' +
                x.tk +
                ' / Có ' +
                z +
                '. Để nguyên thì doanh thu, thuế gấp đôi và ' +
                z +
                ' còn treo mãi.'
            : 'Tiền đã ghi ở ' + goi(k) + ', nên chứng từ này đối ứng ' + z + ' thay vì ' + x.tk + '.',
          desc: n
            ? 'Đổi ' + goi(x.l) + ' thành ' + (chi ? 'Nợ ' + z + ' / Có ' + x.tk : 'Nợ ' + x.tk + ' / Có ' + z) + ' ' + f(x.v) + '.'
            : 'Đổi ' + (chi ? 'Có ' : 'Nợ ') + x.tk + ' thành ' + (chi ? 'Có ' : 'Nợ ') + z + ' trên ' + goi(x.l) + '.',
          truong: [
            {
              k: 'cach',
              label: 'Cách xử lý',
              ty: 'sel',
              opts: [
                CHON,
                ['doi', n ? 'Cùng một khoản, đổi sang ' + (chi ? 'trả nợ' : 'thu nợ') : 'Cùng một lần tiền, đổi đối ứng'],
                ['giu', 'Hai khoản khác nhau, giữ nguyên'],
              ],
              value: '',
            },
          ],
          tinh: v => {
            if (v.cach === 'giu') return giuLai([x.l], 'U03');
            if (v.cach !== 'doi') return 'Chọn cách xử lý';
            if (!n)
              return {
                xoa: [],
                them: [],
                doi: Object.fromEntries(x.L.map(l => [l.id, { [chi ? 'co' : 'no']: z, dt: l.dt || k.dt || '' }])),
              };
            return {
              xoa: phu.map(l => l.id),
              them: [],
              doi: { [x.l.id]: { [chi ? 'no' : 'co']: z, st: x.v, dt: x.l.dt || k.dt || '', thue: '', gt: '', tn: '' } },
            };
          },
        });
      });
    };
    xet(true);
    xet(false);
    return R;
  };
  /** lương tháng m còn phải trả: đã ghi Có 334 trừ phần đã ghi Nợ 334 */
  const conLuong = (J, m) =>
    J.reduce((s, l) => {
      const no = /^334/.test(st(l.no)),
        c = /^334/.test(st(l.co));
      return (no || c) && KT.lg.thangCua(l) === m ? s + (c ? 1 : -1) * num(l.st) : s;
    }, 0);

  /* ================= 4. TRIỆT TIÊU, DÒNG TỔNG ================= */
  const DAO = /(^| )(hoan nhap|dao|dieu chinh|huy|tra lai|giam gia|hoan lai|thu hoi|ket chuyen|bu tru)( |$)/;
  const trietTieu = () => {
    const J = tay().filter(
        l => !hkd(l) && !khoa(l) && !boQua(l, 'U04') && num(l.st) >= 5e4 && !DAO.test(nz(l.dg)) && !/^(911|421|15|632)/.test(st(l.no)),
      ),
      m = gom(J, l => st(l.no) + '/' + st(l.co) + '|' + num(l.st)),
      da = new Set(),
      R = [];
    J.forEach(a => {
      if (da.has(a.id)) return;
      const b = (m.get(st(a.co) + '/' + st(a.no) + '|' + num(a.st)) || []).find(
        x =>
          !da.has(x.id) &&
          (tien(a.no) || tien(a.co) ? ngay(x) === ngay(a) : cungThang(x, a)) &&
          !khac(a, x) &&
          (cungO(a, x, 'dt') || giong(a, x) >= 0.4),
      );
      if (!b) return;
      da.add(a.id).add(b.id);
      R.push({
        ma: 'U04',
        key: 'U04|' + a.id,
        sev: 'info',
        dong: [a, b],
        ve: a,
        msg:
          goi(a) +
          ' và ' +
          goi(b) +
          ' ghi ngược chiều nhau ' +
          a.no +
          '/' +
          a.co +
          ' cùng ' +
          f(a.st) +
          ': hai dòng triệt tiêu, không để lại số nào.',
        vi: 'Một dòng ghi nhầm chiều, hoặc ghi rồi hủy. Nếu là hai việc thật thì giữ nguyên.',
        desc: 'Chọn sau khi xem chứng từ gốc.',
        truong: [
          {
            k: 'cach',
            label: 'Cách xử lý',
            ty: 'sel',
            opts: [
              CHON,
              ['ca2', 'Bỏ cả hai dòng'],
              ['a', 'Chỉ bỏ ' + goi(a) + ' (Nợ ' + a.no + ')'],
              ['b', 'Chỉ bỏ ' + goi(b) + ' (Nợ ' + b.no + ')'],
              GIU,
            ],
            value: '',
          },
        ],
        tinh: v =>
          v.cach === 'giu'
            ? giuLai([a, b], 'U04')
            : { ca2: 1, a: 1, b: 1 }[v.cach]
              ? { xoa: (v.cach === 'ca2' ? [a, b] : v.cach === 'a' ? [a] : [b]).map(l => l.id), doi: {}, them: [] }
              : 'Chọn cách xử lý',
      });
    });
    return R;
  };
  /** chứng từ nhập cả dòng tổng cộng lẫn các dòng chi tiết */
  const dongTong = () => {
    const R = [];
    gom(
      tay().filter(l => l.ct && !boQua(l, 'U05')),
      khoaCT,
    ).forEach(L => {
      if (L.length < 3) return;
      for (const k of ['co', 'no'])
        for (const B of gom(L, l => st(l[k])).values()) {
          if (B.length < 3) continue;
          const t = B.reduce((x, l) => (num(l.st) > num(x.st) ? l : x)),
            kia = B.filter(l => l !== t),
            nguoc = k === 'co' ? 'no' : 'co';
          if (Math.abs(tong(kia) - num(t.st)) >= 1 || /^(133|3331)/.test(st(t[nguoc]))) continue;
          if (!/(^| )(tong|cong)( |$)/.test(nz(t.dg)) && !kia.some(l => /^(133|3331)/.test(st(l[nguoc])))) continue;
          R.push({
            ma: 'U05',
            key: 'U05|' + t.id,
            sev: 'warn',
            dong: B,
            chinh: t,
            ve: kia[0],
            msg:
              goi(t) +
              ' có dòng ' +
              f(t.st) +
              ' đúng bằng tổng ' +
              kia.length +
              ' dòng còn lại: đã nhập cả dòng tổng cộng lẫn dòng chi tiết.',
            vi: 'Chỉ giữ các dòng chi tiết. Để nguyên thì cả chứng từ bị ghi gấp đôi.',
            desc: 'Xóa dòng tổng ' + (hkd(t) ? '' : t.no + '/' + t.co + ' ') + f(t.st) + '.',
            truong: [
              {
                k: 'cach',
                label: 'Cách xử lý',
                ty: 'sel',
                opts: [
                  ['bo', 'Xóa dòng tổng'],
                  ['giu', 'Không phải dòng tổng, giữ nguyên'],
                ],
                value: 'bo',
              },
            ],
            tinh: v => (v.cach === 'giu' ? giuLai([t], 'U05') : { xoa: [t.id], doi: {}, them: [] }),
          });
          return;
        }
    });
    return R;
  };

  /* ================= 5. NỘP GỘP MỘT LẦN, CHƯA CHIA CHO TỪNG KHOẢN ================= */
  const BHC = 'bhxh|bao hiem(?! (y te|that nghiep|xe|hang|chay|tai san|nhan tho|trach nhiem))', // “nộp BHXH”, “nộp bảo hiểm” thường gồm cả ba quỹ
    KHOAN = {
      bh: [
        ['3383', new RegExp(BHC)],
        ['3384', new RegExp(BHC + '|bhyt|bao hiem y te')],
        ['3386', new RegExp(BHC + '|bhtn( |$)|that nghiep')],
        ['3382', /kpcd|cong doan/],
      ],
      thue: [
        ['33311', /gtgt|gia tri gia tang|(^| )vat( |$)/],
        ['3334', /tndn|thu nhap doanh nghiep/],
        ['3335', /tncn|thu nhap ca nhan/],
        ['3338', /mon bai|nha thau/],
      ],
    };
  /** tháng cuối ghi trong diễn giải: “tháng 01–07/2026”, “T8+T9” */
  const thangCuoi = l => {
    const m = [...nz(l.dg).matchAll(/(?:thang|(?:^| )t|quy) ?((?:\d{1,2} ?)+)/g)].flatMap(x => x[1].trim().split(' ').map(Number)),
      d = ngay(l),
      ds = m.filter(x => x >= 1 && x <= 12);
    if (!ds.length || /quy/.test(nz(l.dg))) return +d.slice(8) >= 25 ? d.slice(0, 7) : D.addMonths(d.slice(0, 7), -1);
    const c = Math.max(...ds);
    return (c > +d.slice(5, 7) + 1 ? +d.slice(0, 4) - 1 : d.slice(0, 4)) + '-' + String(c).padStart(2, '0');
  };
  const nopGop = () => {
    const J = tay().filter(l => !hkd(l) && !khoa(l) && !boQua(l, 'U06') && tien(l.co) && (BH(st(l.no)) || THUE(st(l.no)))),
      daChia = new Set(vong().map(g => g.dong[0].id)),
      cung = gom(J, khoaCT),
      R = [];
    ['bh', 'thue'].forEach(loai => {
      const l = J.filter(x => (loai === 'bh' ? BH : THUE)(st(x.no)) && !daChia.has(x.id) && cung.get(khoaCT(x)).length === 1)
        .sort((a, b) => (ngay(a) < ngay(b) ? -1 : 1))
        .find(x => chia(x, loai));
      if (!l) return;
      const { P, thua } = chia(l, loai),
        ghiThua = loai === 'bh' ? 'Tiền chậm đóng' : 'Tiền chậm nộp',
        o = P.map(p => ({ k: 'k' + p.tk, label: KT.acc.name(p.tk) || p.tk, value: f(p.st) || '0', w: 100 }));
      R.push({
        ma: 'U06',
        key: 'U06|' + l.id,
        sev: 'warn',
        dong: [l],
        ve: l,
        msg:
          goi(l) +
          ' nộp gộp ' +
          f(l.st) +
          ' ghi hết vào ' +
          l.no +
          ', trong khi ' +
          P.filter(p => p.tk !== st(l.no) && p.st)
            .map(p => p.tk)
            .join(', ') +
          ' vẫn còn nợ: một tài khoản nộp thừa, tài khoản khác còn treo.',
        vi:
          'Chia ngay trên chứng từ nộp tiền, không cần phiếu chuyển tiếp. Số đề xuất lấy theo số còn phải nộp trong sổ' +
          (loai === 'bh'
            ? '; đối chiếu thông báo C12-TS của cơ quan bảo hiểm rồi sửa lại nếu khác.'
            : '; đối chiếu giấy nộp tiền rồi sửa lại nếu khác.'),
        desc: 'Chia ' + f(l.st) + ' cho từng khoản, cộng lại phải đúng số đã nộp.',
        truong: [...o, { k: 'cham', label: ghiThua + ' (811)', value: f(thua) || '0', w: 90 }],
        tinh: v => {
          const Q = [...P.map(p => ({ tk: p.tk, st: rnd(num(v['k' + p.tk])) })), { tk: '811', st: rnd(num(v.cham)) }].filter(q => q.st);
          if (Q.some(q => q.st < 0)) return 'Số tiền không được âm';
          const t = Q.reduce((s, q) => s + q.st, 0);
          if (Math.abs(t - num(l.st)) >= 1) return 'Cộng lại ' + f(t) + ', chưa đúng số đã nộp ' + f(l.st);
          const id = l.id,
            moi = q => ({
              no: q.tk,
              st: q.st,
              dg: st(l.dg) + ': ' + tenPhan(q.tk, l),
              tn: q.tk === '811' ? 'PHAT' : l.tn || '',
            });
          return { xoa: [], doi: { [id]: moi(Q[0]) }, them: Q.slice(1).map(q => ({ sau: id, l: Object.assign(banSao(l), moi(q)) })) };
        },
      });
    });
    return R;
  };
  /** số nên chia cho từng tài khoản khi nộp dòng l, lấy theo số còn phải nộp đến hết tháng ghi trong diễn giải; null nếu không cần chia */
  const chia = (l, loai) => {
    const t = nz(l.dg),
      K = KHOAN[loai].filter(k => k[1].test(t)).map(k => (KT.acc.has(k[0]) ? k[0] : k[0].slice(0, 4))),
      v = rnd(num(l.st));
    if (K.length < 2 || !K.some(k => st(l.no).startsWith(k) || k.startsWith(st(l.no)))) return null;
    const L = KT.compute(),
      dau = D.addDays(L.first || ngay(l), -1);
    let P = [];
    /* chưa đủ số thì xét thêm một tháng: bảo hiểm hay được đóng luôn cả tháng đang làm */
    for (let m = thangCuoi(l), i = 0; i < 3; i++, m = D.addMonths(m, 1)) {
      P = K.map(tk => ({
        tk,
        st: rnd(
          L.lines.reduce(
            (s, x) =>
              s +
              (x.co.startsWith(tk) && x.date <= D.eom(m) ? x.amt : 0) -
              (x.no.startsWith(tk) && x.date <= ngay(l) && x.id !== l.id ? x.amt : 0),
            -L.bal(tk, dau),
          ),
        ),
      }));
      if (v <= P.reduce((s, p) => s + p.st, 0) * 1.1) break;
    }
    const no = P.reduce((s, p) => s + Math.max(0, p.st), 0);
    if (P.filter(p => p.st > 0).length < 2 || P.some(p => st(l.no).startsWith(p.tk) && Math.abs(p.st - v) < 1)) return null;
    if (v < no) {
      const tl = v / no;
      P.forEach(p => (p.st = rnd(Math.max(0, p.st) * tl)));
      P[0].st += rnd(v - P.reduce((s, p) => s + p.st, 0));
      return { P, thua: 0 };
    }
    P.forEach(p => (p.st = Math.max(0, p.st)));
    return { P, thua: rnd(v - no) };
  };

  /* ================= 6. DANH SÁCH, XEM TRƯỚC, GHI SỔ ================= */
  T.TEN = {
    U01: 'Đi vòng',
    U02: 'Ghi hai lần',
    U03: 'Qua công nợ rồi lại ghi thẳng tiền',
    U04: 'Triệt tiêu nhau',
    U05: 'Nhập cả dòng tổng',
    U06: 'Nộp gộp, chưa chia khoản',
  };
  T.ds = KT.nho(() => {
    const da = new Set();
    kho = new Map();
    return [dongTong, haiDuong, trung, vong, nopGop, trietTieu]
      .flatMap(g => {
        try {
          return g();
        } catch (e) {
          console.error(e);
          return [];
        }
      })
      .filter(g => {
        const k = (g.chinh || g.dong[g.dong.length - 1]).id;
        return !da.has(k) && da.add(k);
      })
      .sort((a, b) => (a.ma < b.ma ? -1 : a.ma > b.ma ? 1 : ngay(a.dong[0]) < ngay(b.dong[0]) ? -1 : 1));
  });
  T.cua = id => T.ds().find(g => g.dong.some(l => l.id === id));
  T.macDinh = g => Object.fromEntries(g.truong.map(x => [x.k, x.value]));
  T.xem = (g, v) => {
    const r = g.tinh(v);
    if (typeof r === 'string') return r;
    const xoa = new Set(r.xoa),
      sau = g.dong
        .filter(l => !xoa.has(l.id))
        .flatMap(l => [Object.assign({}, l, r.doi[l.id]), ...r.them.filter(x => x.sau === l.id).map(x => x.l)]);
    const du = L => {
      const m = {};
      L.forEach(l => {
        m[l.no] = (m[l.no] || 0) + num(l.st);
        m[l.co] = (m[l.co] || 0) - num(l.st);
      });
      return m;
    };
    const a = du(g.dong),
      b = du(sau);
    return {
      truoc: g.dong,
      sau,
      doiDu: [...new Set([...Object.keys(a), ...Object.keys(b)])]
        .sort()
        .map(k => [k, rnd((b[k] || 0) - (a[k] || 0))])
        .filter(x => x[1]),
      ket: r,
    };
  };
  /** giấy tờ đã đánh dấu, đã lưu của chứng từ bị bỏ thì chuyển sang chứng từ còn lại */
  const chuyenGiay = (bo, ve) => KT.gopGiay(KT.vdk(bo.ct, bo.ng), KT.vdk(ve.ct, ve.ng));
  T.ghi = (g, v) => {
    const x = T.xem(g, v);
    if (typeof x === 'string') return x;
    const r = x.ket,
      xoa = new Set(r.xoa),
      bo = S().journal.filter(l => xoa.has(l.id));
    if (bo.length !== xoa.size) return 'Các dòng này đã thay đổi, mở lại để xem';
    S().journal = S().journal.flatMap(l =>
      xoa.has(l.id)
        ? []
        : [
            Object.assign(l, r.doi[l.id]),
            ...r.them.filter(q => q.sau === l.id).map(q => Object.assign({}, q.l, { id: KT.newId(), mod: D.today() })),
          ],
    );
    const con = new Set(S().journal.map(khoaCT)),
      ve = r.ve || g.ve;
    if (ve) gom(bo, khoaCT).forEach((L, k) => !con.has(k) && L[0].ct && chuyenGiay(L[0], ve));
    return '';
  };
  T.deXuat = i => {
    const g = T.ds().find(x => x.key === i.thua);
    return g ? { key: g.key, desc: g.vi + ' ' + g.desc, fields: g.truong, apply: v => T.ghi(g, v), xem: g.key } : null;
  };
  KT.soat.push(out => {
    const G1 = T.ds(),
      thay = new Set(G1.filter(g => g.ma === 'U03').map(g => g.chinh.id));
    return out
      .filter(i => !(thay.has(i.id) && /^(D22|H01|T07)$/.test(i.code)))
      .concat(
        G1.map(g => {
          const l = g.chinh || g.dong[g.dong.length - 1];
          return {
            sev: g.sev,
            code: g.ma,
            group: 'Bút toán thừa, đi vòng',
            msg: g.msg,
            fix: g.vi,
            id: l.id,
            ct: l.ct,
            date: ngay(l),
            go: 'ps',
            thua: g.key,
          };
        }),
      );
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
