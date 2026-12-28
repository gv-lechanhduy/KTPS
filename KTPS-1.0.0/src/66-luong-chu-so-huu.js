// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== NGHIỆP VỤ · tên dùng riêng có đuôi 28 =====
   KT.ls   đoán đúng hơn các dòng sổ phụ không có hóa đơn: tiền của chủ, chuyển nhầm, hoàn ứng, đồ dùng nhỏ
   KT.lg   lương: mức lương theo giai đoạn, khớp bảng lương với sổ PS và tiền thực trả, đề xuất khoản chênh, thưởng, kỷ luật, phiếu lương
   KT.csh  chủ sở hữu hưởng lợi, điều kiện và mức được chia lợi nhuận */
(function (G) {
  'use strict';
  const KT = G.KT,
    D = KT.d,
    E = KT.esc,
    H = KT.hr,
    A = KT.auto,
    S = () => KT.S,
    f = KT.f,
    num = KT.num,
    rnd = KT.rnd,
    nz = KT.imp.norm,
    LS = KT.ls,
    MAU = KT.mau,
    CC = KT.cc,
    co = () => S().company;
  const so = () => (S().soql = S().soql || {}),
    tk = (...a) => a.find(x => KT.acc.has(x)) || a[a.length - 1],
    co2 = n => String(n).padStart(2, '0');
  const mAy = m => m.slice(5) + '/' + m.slice(0, 4);

  /* ================= 1. SỔ PHỤ ================= */
  const CSH = () => S().partners.filter(p => p.type === 'CSH');
  /** dòng tiền có tên chủ sở hữu hoặc giám đốc đứng tên một mình */
  LS.laChu = t => {
    const n = nz(t);
    return CSH()
      .map(p => p.name)
      .concat(co().giamDoc || [])
      .map(nz)
      .some(x => x.split(' ').length > 1 && n.includes(x));
  };
  LS.CHU = [
    ['von', 'Góp vốn', () => tk('4111', '411')],
    ['muon', 'Cho công ty mượn', () => tk('3388', '338')],
    ['quy', 'Tiền mặt của công ty, nhờ chủ nộp vào', () => tk('1111', '111')],
  ];
  LS.tienChu = () =>
    LS.dl().bank.filter(
      b =>
        b.use !== false &&
        b.dir === 'in' &&
        !b.m &&
        (/(gop von|von gop|gop tien cong ty)/.test(nz(b.dg)) || LS.laChu(b.dg)) &&
        !/(hoan ung|tam ung)/.test(nz(b.dg)),
    );
  /** mặc định: còn phải góp thì coi là góp vốn, đã đủ vốn điều lệ thì coi là cho mượn */
  LS.cachChu = () => {
    const o = LS.dl(),
      c = LS.CHU.find(x => x[0] === o.bo.chu);
    if (c) return { k: c[0], tk: c[2](), why: 'Theo lựa chọn của bạn' };
    const v = num(co().vonDieuLe),
      da =
        -LS.duDau('411') +
        S().journal.reduce((s, l) => s + (/^411/.test(l.co || '') ? num(l.st) : /^411/.test(l.no || '') ? -num(l.st) : 0), 0),
      cho = LS.tienChu().reduce((s, b) => s + b.st, 0),
      qua = v && da >= v - 1;
    return {
      k: qua ? 'muon' : 'von',
      tk: LS.CHU[qua ? 1 : 0][2](),
      why: qua
        ? 'Vốn đã góp đủ ' + f(v) + ' theo điều lệ, phần thêm tạm coi là cho công ty mượn'
        : v && da + cho > v + 1
          ? 'Nếu là góp vốn thì vượt vốn điều lệ ' + f(da + cho - v) + ': đăng ký tăng vốn, hoặc phần vượt là cho mượn'
          : 'Chủ sở hữu chuyển tiền vào',
    };
  };
  {
    const g = LS.CHI;
    LS.CHI = () => g().map(x => (x[1] === 'Phí ngân hàng' ? [x[0], 'Phí ngân hàng, công tác phí, chi bằng tiền khác'] : x));
  }
  {
    const g = LS.doanSP;
    LS.doanSP = b => {
      const r = g(b),
        t = nz(b.dg),
        vao = b.dir === 'in';
      if (/^Như lần/.test(r.why || '')) return r;
      const la = (a, why) => ({ du: a, why });
      if (/(nham|nhan nham|chuyen nham)/.test(t) && /(tien|chuyen|tra lai|hoan)/.test(t))
        return la(tk('3388', '338'), vao ? 'Tiền người khác chuyển nhầm, phải trả lại' : 'Trả lại tiền chuyển nhầm');
      if (vao && LS.tienChu().includes(b)) {
        const c = LS.cachChu();
        return la(c.tk, c.why);
      }
      if (vao) return r;
      if (/(hoan|tra lai|thanh toan).*(ung truoc|da ung|chi ho)/.test(t))
        return la(tk('6428', '642'), 'Hoàn tiền nhân viên đã bỏ ra chi hộ: đổi sang đúng loại chi phí');
      const nho = /(ban ghe|may (tinh|in|anh|lanh|photo)|do dung|thiet bi|dien thoai|ke tu|tu ho so|laptop)/.test(t),
        lon = b.st >= (num(S().legal.tscdTu) || 30e6);
      if ((nho || /^21/.test(r.du)) && !lon)
        return b.st > (num(co().ccdcNho) || 5e6)
          ? la('242', 'Đồ dùng dưới 30 triệu, phân bổ dần')
          : la(tk('6423', '642'), 'Đồ dùng nhỏ, tính thẳng vào chi phí');
      if (r.ro === 0 || (/^331/.test(r.du) && !/hoa don|\bhd\b/.test(t))) {
        if (/(van phong pham|giay in|muc in|\bsach\b)/.test(t))
          return la(tk('6423', '642'), 'Văn phòng phẩm. Có hóa đơn đưa vào sau thì tự nối');
        if (/(ten mien|hosting|website|phan mem|internet|vien thong|cuoc)/.test(t))
          return la(tk('6427', '642'), 'Dịch vụ mua ngoài. Có hóa đơn đưa vào sau thì tự nối');
      }
      return r;
    };
  }
  /** nộp bảo hiểm khi sổ chưa có bảng lương nào: không phải nợ năm trước */
  LS.dauKy.boc(tiep => {
    const r = tiep(),
      J = S().journal;
    r.rows.forEach(x => {
      if (
        /^(338[346]?|3335)/.test(x.k) &&
        x.de &&
        !x.da &&
        !J.some(l => String(l.co || '').startsWith(x.k.slice(0, 4)) && /^(6|334|154|241)/.test(l.no || ''))
      ) {
        x.vi = 'Đã nộp ' + f(x.de) + ' nhưng sổ chưa có bảng lương năm nay. Ghi bảng lương trước; chỉ nhập ở đây phần còn nợ của năm trước';
        x.de = 0;
      }
    });
    return r;
  });

  /* ================= 2. LƯƠNG ================= */
  const LG = (KT.lg = {});
  /** mức lương theo giai đoạn: e.muc = [{ tu: 'yyyy-mm', luongCB, luongDongBH }]; tháng nào lấy mức có hiệu lực gần nhất */
  LG.muc = (e, ym) => {
    const m = (e.muc || []).filter(x => x.tu <= ym).sort((a, b) => (a.tu < b.tu ? 1 : -1))[0];
    return m ? Object.assign({}, e, { luongCB: m.luongCB, luongDongBH: m.luongDongBH || 0 }) : e;
  };
  {
    const g = CC.luongGio,
      t = H.month;
    H.calcEmp.boc((tiep, e, ym, rec, std) => tiep(LG.muc(e, ym), ym, rec, std));
    CC.luongGio = (e, ym) => g(LG.muc(e, ym), ym);
    H.month = ym => {
      const m = t(ym);
      m.rows.forEach(r => {
        if ((r.e.muc || []).length) r.e = LG.muc(r.e, ym);
      });
      return m;
    };
  }
  LG.datMuc = (e, tu, luongCB, luongDongBH) => {
    if (!(e.muc || []).length && num(e.luongCB))
      e.muc = [{ tu: (D.parse(e.vao) || '2000-01-01').slice(0, 7), luongCB: num(e.luongCB), luongDongBH: num(e.luongDongBH) }];
    e.muc = (e.muc || []).filter(x => x.tu !== tu);
    e.muc.push({ tu, luongCB, luongDongBH: luongDongBH || 0 });
    e.muc.sort((a, b) => (a.tu < b.tu ? -1 : 1));
    const c = e.muc[e.muc.length - 1];
    e.luongCB = c.luongCB;
    e.luongDongBH = c.luongDongBH;
  };

  /* ---- đọc lương từ sổ PS ---- */
  const thangGhi = (dg, ng) => {
    const m = /\bT(\d{1,2})\s*\/\s*(\d{4})\b/.exec(dg || '') || /th[áa]ng\s+(\d{1,2})\s*\/\s*(\d{4})/i.exec(dg || '');
    return m && +m[1] >= 1 && +m[1] <= 12 ? m[2] + '-' + co2(m[1]) : ng.slice(0, 7);
  };
  /** tiền lương trả trong tháng này là của tháng nào: theo lời ghi, không ghi thì trả đến ngày 20 là lương tháng trước */
  const thangTra = (dg, ng) => {
    const m = /thang\s*0?(\d{1,2})\b(?:\s*(?:\/|-|nam)?\s*(20\d\d))?/.exec(nz(dg)) || /\bt0?(\d{1,2})\b(?:\s*\/\s*(20\d\d))?/.exec(nz(dg));
    if (m && +m[1] >= 1 && +m[1] <= 12) {
      const y = +ng.slice(0, 4),
        t = +m[1];
      return (m[2] || (t > +ng.slice(5, 7) ? y - 1 : y)) + '-' + co2(t);
    }
    return +ng.slice(8) <= 20 ? D.addMonths(ng.slice(0, 7), -1) : ng.slice(0, 7);
  };
  const tenGhi = dg => {
    const m = /[–-]\s*([^–\-,]{4,60}?)\s+T\d{1,2}\s*\/\s*\d{4}/.exec(dg || '');
    return m ? m[1].trim() : '';
  };
  /** mọi tên người đã biết: hồ sơ nhân viên và tên ghi ở dòng tính lương */
  const tenBiet = KT.nho(() => [
    ...new Set(
      S()
        .employees.map(e => e.name)
        .concat(
          S()
            .journal.filter(l => /^334/.test(l.co || ''))
            .map(l => tenGhi(l.dg)),
        )
        .filter(Boolean)
        .map(t => ' ' + nz(t) + ' '),
    ),
  ]);
  /** diễn giải có nhắc đúng người này không: đủ họ tên, và không phải người khác có tên dài hơn (Lê Văn An, Lê Văn Anh; Trần Thị Mai, Trần Thị Mai Anh) */
  LG.noiVe = (dg, ten) => {
    const w = ' ' + nz(ten) + ' ',
      s = ' ' + nz(dg) + ' ';
    return w.length > 5 && s.includes(w) && !tenBiet().some(t => t.length > w.length && t.includes(w) && s.includes(t));
  };
  /** dòng bút toán này nói về lương của tháng nào */
  LG.thangCua = l => {
    const ng = D.parse(l.ng) || D.today();
    return /^334/.test(l.no || '') && /^11/.test(l.co || '') ? thangTra(l.dg, ng) : thangGhi(l.dg, ng);
  };
  /** Map 'yyyy-mm' → [{ ten, code, tk, tong, bhNLD, bhNSD, nld và nsd: { bhxh, bhyt, bhtn }, kpcd, tncn, khac (gồm cả ung), ung, tra, cts, trat }] lấy từ bút toán đã ghi */
  const QUY = { 3383: 'bhxh', 3384: 'bhyt', 3386: 'bhtn' },
    CONG = ['tong', 'bhNLD', 'bhNSD', 'kpcd', 'tncn', 'khac', 'ung'],
    QUY3 = ['bhxh', 'bhyt', 'bhtn'];
  const docTen = dg => {
    const q = KT.ten35(dg);
    return q && q.nguoi ? q.ten : '';
  };
  const docSo = () => {
    const out = new Map(),
      NV = S().employees.filter(e => !e.tapThe),
      J = S().journal.filter(l => D.parse(l.ng) && num(l.st)),
      tra = [],
      TEN = [
        ...new Set(
          J.filter(l => /^334/.test(l.co || ''))
            .map(l => tenGhi(l.dg))
            .filter(Boolean),
        ),
      ];
    const ai = l => {
      const c = NV.find(e => [l.dt, l.dn, l.dc].includes(e.code)) || NV.find(e => LG.noiVe(l.dg, e.name));
      return c ? { ten: c.name, code: c.code } : { ten: tenGhi(l.dg) || TEN.find(t => LG.noiVe(l.dg, t)) || docTen(l.dg), code: '' };
    };
    /* các dòng của một chứng từ lương là của cùng một người, cùng một tháng: lấy theo dòng tính lương (Có 334), dòng trừ bảo hiểm ghi tên khác cũng về đúng người */
    const goc = new Map(),
      khoaCT = l => (l.ct ? l.ct + '|' + D.parse(l.ng) : '');
    J.forEach(l => {
      if (!khoaCT(l) || !/^(6[2-4]|154|241|353)/.test(l.no || '') || !/^334/.test(l.co || '')) return;
      const a = ai(l),
        ym = thangGhi(l.dg, D.parse(l.ng)),
        k = ym + '|' + (a.code || nz(a.ten)),
        g = goc.get(khoaCT(l));
      if (!g) goc.set(khoaCT(l), { k, a, ym });
      else if (g.k !== k) g.nhieu = true;
    });
    const cua = l => {
      const g = goc.get(khoaCT(l));
      return g && !g.nhieu ? [g.ym, g.a] : [thangGhi(l.dg, D.parse(l.ng)), ai(l)];
    };
    const la = (x, a) => (a.code ? x.code === a.code : !x.code && nz(x.ten) === nz(a.ten)),
      o = (ym, a) => {
        const L = out.get(ym) || out.set(ym, []).get(ym);
        let r = L.find(x => la(x, a));
        if (!r)
          L.push(
            (r = {
              ten: a.ten,
              code: a.code,
              tk: '',
              tong: 0,
              bhNLD: 0,
              bhNSD: 0,
              bhxh: 0,
              kpcd: 0,
              tncn: 0,
              khac: 0,
              ung: 0,
              tra: 0,
              nld: { bhxh: 0, bhyt: 0, bhtn: 0 },
              nsd: { bhxh: 0, bhyt: 0, bhtn: 0 },
              cts: [],
              trat: [],
              ids: [],
              tay: false,
              vl: false,
            }),
          );
        return r;
      };
    J.forEach(l => {
      const no = String(l.no || ''),
        c = String(l.co || ''),
        v = num(l.st),
        ng = D.parse(l.ng),
        cp = /^(6[2-4]|154|241|353)/.test(no),
        tru = no.startsWith('334'),
        q = QUY[c.slice(0, 4)],
        R = () => {
          const r = o(...cua(l));
          if (!l.tag && !r.ids.includes(l.id)) r.ids.push(l.id); // các dòng tính lương nhập tay, để ghi lại theo bảng lương
          return r;
        };
      if (cp && c.startsWith('334')) {
        const r = R();
        r.tong += v;
        r.tk = r.tk || no;
        if (KT.vl.isLine(l)) r.vl = true;
        if (!r.cts.includes(l.ct)) r.cts.push(l.ct);
        if (!l.tag) r.tay = true;
      } else if (cp && q) {
        const r = R();
        r.bhNSD += v;
        r.nsd[q] += v;
      } else if (cp && c.startsWith('3382')) R().kpcd += v;
      else if (tru && q) {
        const r = R();
        r.bhNLD += v;
        r.nld[q] += v;
        if (q === 'bhxh') r.bhxh += v;
      } else if (tru && c.startsWith('3335')) R().tncn += v;
      else if (tru && /^11/.test(c)) tra.push([thangTra(l.dg, ng), ai(l), v, ng, l.ct]);
      else if (tru) {
        const r = R();
        r.khac += v;
        if (c.startsWith('141')) r.ung += v;
      }
    });
    /* dòng không ghi tên: tháng đó chỉ có một người thì là của người đó */
    out.forEach((L, ym) => {
      const t = L.filter(x => x.ten || x.code),
        k = L.find(x => !x.ten && !x.code);
      if (k && t.length === 1) {
        t[0].ids.push(...k.ids);
        CONG.concat('bhxh').forEach(q => {
          t[0][q] += k[q];
        });
        QUY3.forEach(q => {
          t[0].nld[q] += k.nld[q];
          t[0].nsd[q] += k.nsd[q];
        });
        out.set(ym, t);
      }
    });
    tra.forEach(([ym, a, v, ng, ct]) => {
      const L = out.get(ym) || [];
      let r = a.code || a.ten ? L.find(x => la(x, a)) : null;
      if (!r) {
        const t = (J.find(l => l.ct === ct) || {}).dg;
        r = L.find(x => x.ten && LG.noiVe(t, x.ten)) || (L.length === 1 ? L[0] : null);
      }
      if (!r) r = o(ym, a);
      if (!r.ten && !r.code) Object.assign(r, a);
      r.tra += v;
      r.trat.push([ng, ct, v]);
    });
    /* cả tháng chỉ một người có lương: dòng trừ bảo hiểm, dòng trả tiền đọc ra tên khác mà số khớp hoặc tên na ná thì là của người đó */
    const naNa = (a, b) => {
      const x = nz(a).split(' '),
        y = nz(b).split(' ');
      return x.some(t => t.length > 1 && y.includes(t));
    };
    out.forEach((L, ym) => {
      const co = L.filter(x => x.tong);
      if (co.length !== 1) return;
      const c = co[0],
        con = L.filter(x => {
          if (x === c || x.tong || x.code) return true;
          const nhan = c.tong - c.bhNLD - x.bhNLD - c.tncn - x.tncn - c.khac - x.khac;
          if (x.tra && x.ten && !naNa(x.ten, c.ten) && (c.tra || Math.abs(x.tra - nhan) > 1)) return true;
          CONG.concat('bhxh', 'tra').forEach(q => (c[q] += x[q]));
          QUY3.forEach(q => {
            c.nld[q] += x.nld[q];
            c.nsd[q] += x.nsd[q];
          });
          c.ids.push(...x.ids);
          c.trat.push(...x.trat);
          return false;
        });
      if (con.length < L.length) out.set(ym, con);
    });
    return [...out].sort((a, b) => (a[0] < b[0] ? -1 : 1));
  };
  /** số ngày đi làm của một người trong tháng, trừ phép, lễ */
  LG.ngayDi = (e, ym) => {
    const r = ((S().payroll[ym] || {}).rows || {})[e.code] || {};
    return H.ngayDi(e, ym, r, H.calcEmp(e, ym, r).cong);
  };
  /** phần ngoài lương bằng đúng bảo hiểm người lao động phải tự đóng: nhiều khả năng công ty trả hộ */
  LG.traHo = c => c.phuCapKhac > 0 && Math.abs(c.phuCapKhac - c.bhNLD) < 2;
  /** gợi ý mức mỗi ngày cho ăn ca và xăng xe từ phần trả thêm v; tính theo tháng nhiều ngày nhất để không tháng nào vượt số trong sổ */
  LG.goiYChia = (e, thang, v) => {
    const n = Math.max(...thang.map(m => LG.ngayDi(e, m)), 1),
      nghin = x => Math.floor(x / 1000) * 1000,
      moi = nghin((v * 0.85) / n),
      xang = moi < 15000 ? 0 : Math.min(20000, nghin(moi / 3));
    return moi ? { an: Math.min(moi - xang, nghin(H.anTruaCap(thang[0]) / n)), xang } : null;
  };
  /** chia phần v của từng tháng: khoản có mức mỗi ngày thì nhân số ngày đi làm, còn lại để ở du. ds = [[khóa, số tiền tháng, mức mỗi ngày]] */
  LG.chiaThang = (e, thang, ds, v) =>
    thang.map(ym => {
      const ngay = LG.ngayDi(e, ym),
        phan = ds.map(q => [q[0], q[2] ? rnd(q[2] * ngay) : q[1]]);
      return { ym, ngay, phan, du: v - phan.reduce((t, q) => t + q[1], 0) };
    });
  const soNho = KT.nho(docSo); // đọc sổ một lần cho mỗi phiên bản dữ liệu
  LG.so = y => new Map(soNho().filter(e => !y || e[0].slice(0, 4) === String(y)));
  /* ---- bảng lương để in: có hồ sơ thì theo bảng lương, chưa có thì dựng từ bút toán trong sổ ---- */
  /** số người dùng khai thêm cho tháng mà sổ chỉ có tiền đã trả: { 'yyyy-mm': { tên: { tong, bh, tncn } } } */
  LG.truoc = () => {
    const q = (S().soql = S().soql || {});
    return (q.luongTruoc = q.luongTruoc || {});
  };
  /** một dòng bảng lương dựng từ sổ. nguon: 'so' đủ số, 'tra' mới có tiền đã trả */
  LG.tuSo = (x, ym) => {
    const b = H.legalAt(ym).bh.nld,
      kh = x.tong ? null : (LG.truoc()[ym] || {})[nz(x.ten)],
      tl = b.bhxh + b.bhyt + b.bhtn,
      tong = kh ? num(kh.tong) : x.tong,
      bh = kh ? num(kh.bh) : x.bhNLD,
      nld = kh
        ? { bhxh: rnd((bh * b.bhxh) / tl), bhyt: rnd((bh * b.bhyt) / tl), bhtn: bh - rnd((bh * b.bhxh) / tl) - rnd((bh * b.bhyt) / tl) }
        : x.nld,
      tncn = kh ? num(kh.tncn) : x.tncn,
      goc = nld.bhxh ? rnd(nld.bhxh / b.bhxh) : 0,
      cb = goc && goc < tong ? goc : tong;
    const p = S().employees.find(e => e.code && e.code === x.code),
      e = p
        ? Object.assign({}, p, { luongCB: cb, khoan: [], muc: [] })
        : {
            code: '',
            name: x.ten,
            chucDanh: '',
            boPhan: '',
            luongCB: cb,
            luongDongBH: goc,
            thamGiaBH: !!goc,
            tkChiPhi: x.tk || '642',
            npt: [],
            khoan: [],
          },
      c = H.calcEmp(e, ym, {}),
      sau = Math.max(0, tong - bh - c.giamTruGC);
    Object.assign(c, {
      luongCB: cb,
      phuCapLuong: 0,
      anTrua: 0,
      anTruaMien: 0,
      phuCapKhac: tong - cb,
      khoan: [],
      khoanTong: 0,
      thuong: 0,
      ot: 0,
      otMien: 0,
      mienKhac: 0,
      tong,
      baseBH: goc,
      baseTN: goc,
      nld,
      nsd: x.nsd,
      bhNLD: bh,
      bhNSD: x.bhNSD,
      kpcd: x.kpcd,
      doanPhi: 0,
      mienThue: 0,
      tnct: tong,
      bhTN: 0,
      tntt: tncn ? sau : 0,
      tncn,
      ung: x.ung,
      khauTruKhac: x.khac - x.ung,
      thucLinh: tong ? tong - bh - tncn - x.khac : x.tra,
      chiPhiDN: tong + x.bhNSD + x.kpcd,
      cong: null,
    });
    return { e, c, rec: {}, nguon: tong ? 'so' : 'tra', so: x };
  };
  const congT = (m, rows) =>
    Object.assign({}, m, { rows, T: Object.fromEntries(Object.keys(m.T).map(k => [k, rows.reduce((s, r) => s + num(r.c[k]), 0)])) });
  const khoaThang = ym => (S().lockedUntil || '') >= D.eom(ym);
  /** số của một người theo sổ. Lương ghi tay khác bảng lương thì phần chênh là một khoản riêng (c.chenh), chờ gọi tên ở màn Lương khớp với sổ.
    Khoản nào sổ chưa có bút toán thì giữ số của bảng lương */
  LG.theoSo = (r, s, ym) => {
    if (!s || !s.tong || !(s.tay || khoaThang(ym))) return s ? Object.assign({}, r, { so: s }) : r;
    const c = Object.assign({}, r.c),
      lg = H.legalAt(ym),
      chenh = rnd(s.tong - c.tong),
      coBH = s.bhNLD || s.bhNSD;
    if (Math.abs(chenh) >= 2) {
      c.chenh = chenh;
      c.tong = s.tong;
      c.tnct += chenh;
    }
    if (coBH) {
      const goc = s.nld.bhxh ? rnd(s.nld.bhxh / lg.bh.nld.bhxh) : s.nsd.bhxh ? rnd(s.nsd.bhxh / lg.bh.nsd.bhxh) : 0;
      if (s.bhNLD) Object.assign(c, { nld: s.nld, bhNLD: s.bhNLD });
      if (s.bhNSD) Object.assign(c, { nsd: s.nsd, bhNSD: s.bhNSD });
      if (goc && Math.abs(goc - c.baseBH) > 13) c.baseBH = c.baseTN = goc; // lệch vài đồng là do làm tròn, giữ mức đã khai
      c.kpcd = s.kpcd;
    }
    const luyTien = !/^(vanglai|khongkhautru)$/.test(r.e.thueKieu || '');
    if (luyTien) c.tntt = Math.max(0, c.tnct - c.bhNLD - c.bhTN - c.giamTruGC);
    c.tncn = s.tncn || (luyTien ? H.bieu(c.tntt, lg.bieu) : c.tncn);
    if (s.ung) c.ung = s.ung;
    if (s.khac > s.ung) c.khauTruKhac = Math.max(0, s.khac - s.ung - c.doanPhi);
    c.thucLinh = c.tong - c.bhNLD - c.tncn - c.ung - c.khauTruKhac - c.doanPhi;
    c.chiPhiDN = c.tong + c.bhNSD + c.kpcd;
    return Object.assign({}, r, { c, so: s });
  };
  const soCua = (ym, code) => (LG.so().get(ym) || []).find(x => code && x.code === code);
  /* thù lao khoán việc (x.vl) có dòng riêng trên tờ khai TNCN, xem KT.vl. Dòng lương gộp cả công ty, không ghi tên,
    thì chỉ dùng khi chưa có bảng lương: đã có bảng lương mà cộng thêm là tính hai lần */
  H.tinh.boc((tiep, ym) => {
    const m = tiep(ym),
      them = (LG.so().get(ym) || [])
        .filter(x => x.tong && !x.vl && (x.ten || x.code || !m.rows.length) && !m.rows.some(r => x.code && r.e.code === x.code))
        .map(x => LG.tuSo(x, ym))
        .filter(r => !H.chi || H.chi(r.e));
    return them.length ? congT(m, m.rows.concat(them)) : m;
  });
  H.bang.boc((tiep, ym) => {
    const m = tiep(ym);
    return congT(
      m,
      m.rows.map(r => (r.nguon ? r : LG.theoSo(r, soCua(ym, r.e.code), ym))),
    );
  });
  /** như H.bang, thêm người nhận khoán và người mới thấy tiền lương đã trả mà chưa thấy bút toán tính lương */
  LG.bang = ym => {
    const m = H.bang(ym),
      them = (LG.so().get(ym) || []).filter(x => (!x.tong || x.vl) && (x.ten || x.tra) && !m.rows.some(r => x.code && r.e.code === x.code));
    return them.length ? congT(m, m.rows.concat(them.map(x => LG.tuSo(x, ym)))) : m;
  };
  /** tên một người, không phải tên chung của một nhóm */
  LG.laNguoi = ten =>
    !!nz(ten) &&
    !/(^| )(tap the|nguoi lao dong|nhan vien|cong nhan|nhan su|can bo|bo phan|phong|to doi|toan cong ty|ca cong ty)( |$)/.test(nz(ten));
  /** những người có lương trong sổ mà loc nhận, kèm tháng đầu, tháng cuối và mức lương suy từ tiền bảo hiểm đã trừ */
  const mucTuSo = loc => {
    const m = new Map();
    LG.so().forEach((L, ym) =>
      L.forEach(x => {
        if (!x.ten || !x.tong || x.vl || !loc(x)) return;
        const r = m.get(nz(x.ten)) || m.set(nz(x.ten), { ten: x.ten, code: x.code, tu: ym, muc: [], tkcp: '' }).get(nz(x.ten)),
          b = x.bhxh ? rnd(x.bhxh / H.legalAt(ym).bh.nld.bhxh) : x.tong,
          c = r.muc[r.muc.length - 1];
        if (b && (!c || Math.abs(c.luongCB - b) > 1)) r.muc.push({ tu: ym, luongCB: b, luongDongBH: 0 });
        if (!x.bhxh) r.khongBH = 1;
        r.den = ym;
      }),
    );
    return [...m.values()];
  };
  /** người có lương trong sổ nhưng chưa có trong danh mục, hoặc hồ sơ bị đánh dấu tập thể */
  LG.nguoiMoi = () => mucTuSo(x => !x.code && (LG.laNguoi(x.ten) || !S().employees.some(e => nz(e.name) === nz(x.ten))));
  const hoSo = code => S().employees.find(e => e.code === code);
  /** người đã có hồ sơ nhưng hồ sơ trái với sổ: chưa có mức lương, hoặc sổ có lương ngoài thời gian làm việc đã khai */
  LG.hoSoTrai = () =>
    mucTuSo(x => x.code && LG.laNguoi(x.ten)).filter(n => {
      const e = hoSo(n.code);
      return e && (!(num(e.luongCB) || (e.muc || []).length) || !H.activeIn(e, n.tu) || !H.activeIn(e, n.den));
    });
  /** sửa hồ sơ theo sổ, giữ nguyên thông tin đã nhập */
  LG.chinhHoSo = n => {
    const e = hoSo(n.code),
      c = n.muc[n.muc.length - 1];
    if (!(num(e.luongCB) || (e.muc || []).length) && c) Object.assign(e, { luongCB: c.luongCB, muc: n.muc.slice(), thamGiaBH: !n.khongBH });
    if (!H.activeIn(e, n.tu) && !(e.nghi && e.nghi < n.tu)) e.vao = n.tu + '-01';
    if (e.nghi && e.nghi < n.den + '-01') e.nghi = D.eom(n.den);
    if (e.vao > n.tu + '-31') e.vao = n.tu + '-01';
  };
  LG.taoNguoi = n => {
    const cu = S().employees.find(e => nz(e.name) === nz(n.ten)),
      mucCuoi = n.muc[n.muc.length - 1];
    if (cu && cu.code && !cu.tapThe) return null;
    if (cu && !LG.laNguoi(n.ten)) return null;
    let i = 1,
      code;
    do {
      code = 'NV' + co2(i++);
    } while (S().employees.some(e => e.code === code));
    if (cu) {
      /* hồ sơ có sẵn nhưng bị đánh dấu tập thể hoặc thiếu mã: dùng lại hồ sơ đó, không tạo người thứ hai */
      code = cu.code || code;
      Object.assign(cu, {
        code,
        vao: n.tu + '-01',
        nghi: '',
        thueKieu: 'luytien',
        thamGiaBH: !n.khongBH,
        npt: cu.npt || [],
        khoan: cu.khoan || [],
      });
      delete cu.tapThe;
      if (mucCuoi) Object.assign(cu, { luongCB: mucCuoi.luongCB, luongDongBH: 0, muc: n.muc.slice() });
      ganMa(n.ten, code);
      return code;
    }
    const c = mucCuoi || { luongCB: 0 },
      l = S().journal.find(q => /^334/.test(q.co || '') && LG.noiVe(q.dg, n.ten));
    S().employees.push({
      code,
      name: n.ten,
      chucDanh: '',
      cccd: '',
      mst: '',
      soBHXH: '',
      vao: n.tu + '-01',
      luongCB: c.luongCB,
      phuCap: 0,
      anTrua: 0,
      luongDongBH: 0,
      tkChiPhi: l ? String(l.no) : '642',
      thueKieu: 'luytien',
      npt: [],
      khoan: [],
      muc: n.muc.slice(),
      thamGiaBH: !n.khongBH,
    });
    ganMa(n.ten, code);
    return code;
  };
  /** gắn mã người vào các dòng lương có tên trong diễn giải, trừ kỳ đã khóa */
  const ganMa = (ten, code) =>
    S().journal.forEach(q => {
      if (
        !q.dt &&
        !q.dn &&
        !q.dc &&
        (/^334/.test(q.no || '') || /^334/.test(q.co || '')) &&
        (D.parse(q.ng) || '') > (S().lockedUntil || '') &&
        LG.noiVe(q.dg, ten)
      )
        q.dt = code;
    });

  /* ---- so bảng lương với sổ ---- */
  const BA = ['tong', 'bhNLD', 'bhNSD', 'tncn'];
  LG.khop = y => {
    const R = [],
      T = LG.so(y),
      ds = new Set(T.keys());
    Object.keys(S().payroll || {})
      .filter(m => m.startsWith(String(y)) && Object.keys((S().payroll[m] || {}).rows || {}).length)
      .forEach(m => ds.add(m));
    [...ds].sort().forEach(ym => {
      const M = H.month(ym),
        L = T.get(ym) || [],
        nl = [];
      M.rows.forEach(r => {
        const s = L.find(x => x.code === r.e.code);
        nl.push({
          ym,
          code: r.e.code,
          ten: r.e.name,
          bang: { tong: r.c.tong, bhNLD: r.c.bhNLD, bhNSD: r.c.bhNSD, tncn: r.c.tncn, nhan: r.c.thucLinh },
          c: r.c,
          e: r.e,
          so: s || null,
        });
      });
      L.filter(x => !M.rows.some(r => r.e.code === x.code)).forEach(x =>
        nl.push({ ym, code: x.code, ten: x.ten || 'Chưa rõ người', bang: null, so: x }),
      );
      nl.forEach(x => {
        x.nhanSo = x.so ? rnd(x.so.tong - x.so.bhNLD - x.so.tncn - x.so.khac) : 0;
        x.lech = x.bang && x.so && x.so.tong ? Object.fromEntries(BA.map(k => [k, rnd(x.so[k] - x.bang[k])])) : null;
        x.tt = !x.so || !x.so.tong ? 'chua' : !x.bang ? 'nguoi' : BA.every(k => Math.abs(x.lech[k]) < 2) ? 'khop' : 'lech';
        R.push(x);
      });
    });
    return R;
  };

  /* ---- đề xuất khoản cho phần chênh ---- */
  /** [khóa, tên, loại phụ cấp, tính BH, thuế, mức rủi ro BH, điều kiện] */
  LG.KHOAN = ym => {
    const an = H.anTruaCap(ym);
    return [
      [
        'an',
        'Tiền ăn giữa ca',
        'an',
        0,
        'tran',
        'thap',
        'Không tính đóng bảo hiểm. Miễn thuế TNCN đến ' + f(an) + ' một tháng, chi theo ngày đi làm.',
        an,
      ],
      [
        'xang',
        'Hỗ trợ xăng xe, đi lại',
        'xang',
        0,
        'ct',
        'vua',
        'Không tính đóng bảo hiểm khi ghi thành mục hỗ trợ riêng trong hợp đồng. Chịu thuế TNCN.',
      ],
      ['dt', 'Hỗ trợ điện thoại', 'dt', 0, 'ct', 'vua', 'Như xăng xe. Mức theo chức danh, ghi trong quy chế.'],
      [
        'thuong',
        'Thưởng theo kết quả công việc',
        '',
        0,
        'ct',
        'vua',
        'Không tính đóng bảo hiểm nếu có quy chế, có quyết định và mức thay đổi theo kết quả. Thưởng đều một số mỗi tháng thì dễ bị coi là lương.',
      ],
      [
        'cc',
        'Chuyên cần',
        'cc',
        0,
        'ct',
        'vua',
        'Phải lên xuống theo ngày công thật. Tháng nào cũng trả đủ thì dễ bị coi là phụ cấp cố định.',
      ],
      ['tn', 'Phụ cấp trách nhiệm, chức vụ', 'tn', 1, 'ct', 'dong', 'Phải đóng bảo hiểm. Chọn khoản này thì tiền bảo hiểm tăng theo.'],
      ['luong', 'Tăng lương chính', '', 1, 'ct', 'dong', 'Phải đóng bảo hiểm và ký phụ lục hợp đồng.'],
      [
        'bhh',
        'Bảo hiểm công ty trả hộ người lao động',
        '',
        0,
        'ct',
        'vua',
        'Phần 10,5% của người lao động do công ty chịu. Là thu nhập chịu thuế TNCN; trả đều hằng tháng thì cơ quan bảo hiểm có thể yêu cầu tính đóng.',
      ],
    ];
  };
  /** xem phần chênh của một người một tháng: từ tháng nào đến tháng nào lặp lại đúng số đó, dấu hiệu nào đáng ngờ */
  LG.xetChenh = (x, K = LG.khop(+x.ym.slice(0, 4))) => {
    if (!x.lech || Math.abs(x.lech.tong) < 2) return null;
    const v = x.lech.tong,
      L = K.filter(q => q.code === x.code),
      i = L.findIndex(q => q.ym === x.ym),
      giong = q => q && q.lech && Math.abs(q.lech.tong - v) < 2;
    let a = i,
      b = i;
    while (giong(L[a - 1])) a--;
    while (giong(L[b + 1])) b++;
    const canh = [],
      n = b - a + 1;
    if (v > 0 && Math.abs(v - x.so.bhNLD) < 2)
      canh.push(
        'Số này đúng bằng phần bảo hiểm người lao động phải tự đóng (' +
          f(v) +
          '). Nếu công ty trả hộ phần đó thì đây là thu nhập của người lao động, chịu thuế TNCN, và trả đều hằng tháng thì cơ quan bảo hiểm có thể yêu cầu đóng.',
      );
    if (v > 0 && n >= 3)
      canh.push(
        'Trả đúng một số trong ' +
          n +
          ' tháng liền. Khoản cố định, thường xuyên, ghi trong hợp đồng thì theo Nghị định 158/2025 phải tính đóng bảo hiểm, trừ các khoản phúc lợi ghi mục riêng.',
      );
    if (v < 0 && x.so.tong < H.calcEmp(x.e, x.ym, {}).baseBH)
      canh.push(
        'Lương trong sổ ' +
          f(x.so.tong) +
          ' thấp hơn mức đang đóng bảo hiểm ' +
          f(H.calcEmp(x.e, x.ym, {}).baseBH) +
          '. Kiểm tra: nghỉ không lương mấy ngày, hay mức khai bảo hiểm cao hơn lương hợp đồng.',
      );
    return { v, tu: L[a].ym, den: L[b].ym, n, thang: L.slice(a, b + 1).map(q => q.ym), canh };
  };
  /** thêm phí bảo hiểm phải đóng nếu chọn khoản có tính BH */
  LG.themBH = (ym, v) => {
    const b = H.legalAt(ym).bh,
      s = o => o.bhxh + o.bhyt + o.bhtn;
    return { nld: rnd(v * s(b.nld)), nsd: rnd(v * s(b.nsd)) };
  };
  /** ghi các khoản người dùng đã xác nhận vào hồ sơ lương. ds = [[khóa, số tiền tháng, mức mỗi ngày]] cho các tháng của phần chênh */
  LG.ghiKhoan = (code, thang, ds, duoi = '', that = 0) => {
    const e = S().employees.find(x => x.code === code),
      tu = thang[0],
      den = thang[thang.length - 1];
    if (!e) return;
    e.khoan = e.khoan || [];
    const K = LG.KHOAN(tu),
      rec = m => {
        const p = (S().payroll[m] = S().payroll[m] || { rows: {} });
        p.rows = p.rows || {};
        return (p.rows[code] = p.rows[code] || {});
      };
    ds.forEach(([k, v, moi]) => {
      const d = K.find(x => x[0] === k);
      if (k === 'thuong')
        thang.forEach(m => {
          const r = rec(m);
          r.thuong = num(r.thuong) + v;
          if (duoi) r.thuongDX = duoi;
        });
      else if (k === 'luong') {
        const c = LG.muc(e, tu),
          sau = LG.muc(e, D.addMonths(den, 1));
        const l0 = num(c.luongCB),
          l1 = num(sau.luongCB);
        LG.datMuc(e, tu, l0 + v, 0);
        if (!(e.muc || []).some(m => m.tu > tu && m.tu <= D.addMonths(den, 1)) && LG.so().has(D.addMonths(den, 1)))
          LG.datMuc(e, D.addMonths(den, 1), l1, 0);
      } else if (k === 'nghi')
        thang.forEach(m => {
          const std = H.std(m),
            r = rec(m),
            l = num(LG.muc(e, m).luongCB);
          r.ngayCong = Math.max(0, std * (1 + v / l));
        });
      else if (k === 'bhcao') {
        const c = LG.muc(e, tu),
          sau = LG.muc(e, D.addMonths(den, 1)),
          c0 = { l: num(c.luongCB), b: H.calcEmp(e, tu, {}).baseBH },
          s0 = { l: num(sau.luongCB), b: num(sau.luongDongBH) };
        LG.datMuc(e, tu, c0.l + v, c0.b);
        if (!(e.muc || []).some(m => m.tu > tu && m.tu <= D.addMonths(den, 1))) LG.datMuc(e, D.addMonths(den, 1), s0.l, s0.b);
      } else
        e.khoan.push({
          ten: d[1] + duoi,
          k: d[0],
          that,
          loai: d[2],
          so: moi || v,
          cach: moi ? 'ngay' : '',
          bh: !!d[3],
          thue: d[4],
          tran: d[4] === 'tran' ? Math.max(0, d[7] - num(e.anTrua)) : 0,
          codinh: moi ? 0 : 1,
          ow: !d[2],
          tu: tu + '-01',
          den: D.eom(den),
        });
    });
  };
  /* ---- chia chi tiết phần sổ chỉ ghi số tổng ---- */
  /** phiếu của dòng này còn phần chưa rõ là khoản gì, hoặc người chưa có hồ sơ */
  LG.chuaRo = (x, ym) =>
    (x.nguon === 'so' ? LG.laNguoi(x.e.name) && x.c.tong > 0 : Math.abs(num(x.c.chenh)) >= 2) || (!!ym && KT.dl.can(x, ym));
  /** tạo hồ sơ từ sổ, gọi tên phần chênh của mọi tháng cho khớp sổ. ten: chỉ một người, bỏ trống là mọi người; duoi: chữ gắn sau tên khoản.
      Phần thừa bằng đúng bảo hiểm phải tự đóng là công ty trả hộ; còn lại là ăn ca, xăng xe theo ngày đi làm, phần lẻ là thưởng.
      Lương trong sổ thấp hơn mức đóng bảo hiểm thì lương hợp đồng lấy theo sổ, mức đóng giữ nguyên */
  LG.chiTietHoa = (ten, duoi, tinhLai) => {
    const cua = t => !ten || nz(t) === nz(ten),
      chia = (x, K) => {
        const { v, thang } = LG.xetChenh(x, K);
        if (v < 0) LG.ghiKhoan(x.code, thang, [[x.so.bhNLD ? 'bhcao' : 'luong', v]]);
        else if (Math.abs(v - x.so.bhNLD) < 2) LG.ghiKhoan(x.code, thang, [['bhh', v]], duoi);
        else {
          const ds = Object.entries(LG.goiYChia(x.e, thang, v) || {})
            .filter(q => q[1])
            .map(q => [q[0], 0, q[1]]);
          LG.ghiKhoan(x.code, thang, ds, duoi);
          LG.chiaThang(x.e, thang, ds, v).forEach(t => t.du > 0.5 && LG.ghiKhoan(x.code, [t.ym], [['thuong', t.du]], duoi));
        }
        return thang;
      };
    LG.nguoiMoi()
      .filter(n => cua(n.ten))
      .forEach(n => LG.taoNguoi(n));
    tinhLai();
    LG.hoSoTrai()
      .filter(n => cua(n.ten))
      .forEach(LG.chinhHoSo);
    tinhLai();
    new Set([...LG.so().keys()].map(m => m.slice(0, 4))).forEach(y => {
      /* mỗi lượt lấy một phần chênh của từng người rồi tính lại một lần, để công ty đông người không phải chờ */
      const xong = new Set();
      for (;;) {
        const luot = new Map(),
          K = LG.khop(+y);
        K.forEach(
          q => q.lech && Math.abs(q.lech.tong) >= 2 && cua(q.ten) && !xong.has(q.code + q.ym) && !luot.has(q.code) && luot.set(q.code, q),
        );
        if (!luot.size) break;
        luot.forEach(x => chia(x, K).forEach(m => xong.add(x.code + m)));
        tinhLai();
      }
    });
  };
  /* bản nháp: chép dữ liệu, chia chi tiết trên bản chép để phiếu in ra đã đủ khoản trước khi người dùng xác nhận */
  let nhap = {};
  const trongNhap = fn => {
    const goc = KT.S,
      v = KT.version,
      nac = () => {
        KT.version += 0.001;
        KT._cache = null;
      };
    if (nhap.goc !== goc || nhap.v !== v) nhap = { goc, v, S: null, vS: 0, phieu: new Map() };
    try {
      if (nhap.S) {
        KT.S = nhap.S;
        KT.version = nhap.vS;
        KT._cache = null;
      } else {
        KT.S = JSON.parse(JSON.stringify(goc));
        nac();
        KT.dl.lap('', ' (đề xuất)', nac);
        Object.assign(nhap, { S: KT.S, vS: KT.version });
      }
      return fn(nhap.phieu);
    } finally {
      KT.S = goc;
      KT.version = v;
      KT._cache = null;
    }
  };
  /** phiếu lương để xem và in: phần chưa rõ được chia sẵn, ghi (đề xuất) sau tên khoản. Trả { html, tncn } */
  LG.phieuChia = (x, ym) => {
    const goc = () => ({ html: LG.phieu(x, ym), tncn: x.c.tncn, nhan: x.c.thucLinh });
    if (!LG.chuaRo(x, ym)) return goc();
    const khoa = r => ym + '|' + nz(r.e.name),
      cu = nhap.goc === KT.S && nhap.v === KT.version && nhap.phieu.get(khoa(x));
    if (cu) return cu;
    const ma = new Map(LG.bang(ym).rows.map(r => [khoa(r), r.e.code]));
    return (
      trongNhap(m => {
        LG.bang(ym).rows.forEach(r =>
          m.set(khoa(r), { html: LG.phieu(r, ym, ma.get(khoa(r)) || '', 1), tncn: r.c.tncn, nhan: r.c.thucLinh }),
        );
        return m.get(khoa(x));
      }) || goc()
    );
  };
  /** tính trên bản nháp đã lập lại lương, không đổi dữ liệu */
  LG.nhapLuong = fn => trongNhap(() => fn());
  LG.phieuDu = (x, ym) => LG.phieuChia(x, ym).html;
  /** thu nhập, bảo hiểm, thuế, thực lĩnh từng tháng của mỗi người trong năm */
  const tienTra = (r, ym) => {
    const s = r.so || (LG.so().get(ym) || []).find(q => r.e.code && q.code === r.e.code);
    return { co: !!(s && (s.tong || s.tra)), con: s ? r.c.thucLinh + (s.ung ? 0 : r.c.ung) - s.tra : 0 };
  };
  const caNam = KT.nhoTheo(y => {
    const m = new Map();
    for (let i = 1; i <= 12; i++) {
      const ym = y + '-' + co2(i);
      H.bang(ym).rows.forEach(r => {
        const k = H.khoa(r);
        m.set(k, (m.get(k) || []).concat({ ym, v: [r.c.tong, r.c.bhNLD, r.c.tncn, r.c.thucLinh], ...tienTra(r, ym) }));
      });
    }
    return m;
  });

  /** bút toán lương tự sinh bỏ qua người đã có lương ghi tay trong tháng, để không ghi hai lần */
  LG.daGhi = (ym, code) => (LG.so().get(ym) || []).some(x => x.code === code && x.tay && x.tong > 0);
  {
    const g = A.payroll;
    A.tinhLuong = g; // đủ mọi người, kể cả người đã ghi tay
    A.payroll = ym => {
      const r = g(ym),
        T = (LG.so().get(ym) || []).filter(x => x.tay && x.tong > 0),
        bo = S().employees.filter(e => T.some(x => x.code === e.code));
      if (bo.length) {
        r.lines = r.lines.filter(l => !bo.some(e => l.dt === e.code || (l.dg || '').includes(' – ' + e.name + ' T')));
        r.boqua = bo.length;
        r.note =
          'Sổ PS đã có lương nhập tay của ' +
          bo.map(e => e.name + ' ' + f(T.find(x => x.code === e.code).tong)).join(', ') +
          '. Không ghi thêm để khỏi trùng. Muốn đổi theo bảng lương thì vào Phiếu lương, bấm Ghi lại bút toán.';
      }
      const gop = T.filter(x => !x.ten && !x.code);
      if (gop.length) {
        const t = r.lines.reduce((s, l) => s + (/^334/.test(l.co) ? num(l.st) : 0), 0);
        r.lines = [];
        r.gop = gop.flatMap(x => x.ids);
        r.note =
          'Sổ PS đã có dòng lương gộp nhập tay ' +
          f(gop.reduce((s, x) => s + x.tong, 0)) +
          ' (' +
          gop.flatMap(x => x.cts).join(', ') +
          '), không ghi tên người. Bảng lương tháng này tính ra ' +
          f(t) +
          '. Ghi thêm là trùng, nên phần mềm dừng lại. Bấm Thay bằng bảng lương nếu muốn có chi tiết từng người.';
        return r;
      }
      LG.tru()
        .filter(x => x.ym === ym && !bo.some(e => e.code === x.code))
        .forEach(x => {
          const e = S().employees.find(q => q.code === x.code),
            l0 = r.lines.find(l => l.dt === x.code);
          if (e && l0)
            r.lines.push(
              Object.assign({}, l0, {
                no: '334',
                co: tk('1388', '138'),
                st: x.st,
                dg: 'Trừ tiền bồi thường – ' + e.name + ' T' + mAy(ym),
                dt: e.code,
                dh: '',
              }),
            );
        });
      return r;
    };
  }

  /* ---- bảng lương tiêu chuẩn sẵn ---- */
  /** [chức danh, hệ số so với lương tối thiểu vùng, phụ cấp chức vụ, xăng xe, điện thoại, TK chi phí] */
  LG.CHUAN = [
    ['Giám đốc', 2.4, 3e6, 1e6, 5e5, '642'],
    ['Kế toán', 1.6, 5e5, 5e5, 2e5, '642'],
    ['Trưởng nhóm, quản lý', 1.8, 15e5, 5e5, 3e5, '642'],
    ['Nhân viên văn phòng', 1.2, 0, 3e5, 0, '642'],
    ['Nhân viên kinh doanh', 1.15, 0, 5e5, 3e5, '641'],
    ['Kỹ thuật, lập trình', 1.6, 0, 3e5, 0, '622'],
    ['Thợ, công nhân có tay nghề', 1.3, 0, 3e5, 0, '622'],
    ['Lao động phổ thông', 1.05, 0, 2e5, 0, '622'],
  ];
  const tron = v => Math.ceil(v / 5e4) * 5e4;
  LG.bangChuan = ym => {
    const lg = H.legalAt(ym),
      an = H.anTruaCap(ym),
      sua = so().luongchuan28 || {};
    return LG.CHUAN.map((x, i) => {
      const u = sua[i] || {},
        r = {
          i,
          cd: x[0],
          tkcp: x[5],
          luong: u.luong != null ? u.luong : tron(lg.luongTT * x[1]),
          cv: u.cv != null ? u.cv : x[2],
          an: u.an != null ? u.an : an,
          xang: u.xang != null ? u.xang : x[3],
          dt: u.dt != null ? u.dt : x[4],
        };
      const e = LG.nvChuan(r, {});
      r.c = H.calcEmp(e, ym, {});
      r.duoi = r.luong < lg.luongTT;
      return r;
    });
  };
  LG.nvChuan = (r, e) =>
    Object.assign({}, e, {
      chucDanh: r.cd,
      luongCB: r.luong,
      luongDongBH: 0,
      phuCap: 0,
      anTrua: r.an,
      tkChiPhi: r.tkcp,
      npt: e.npt || [],
      khoan: [
        ['Phụ cấp chức vụ, chức danh', 'chucvu', r.cv, true],
        ['Hỗ trợ xăng xe', 'xang', r.xang, false],
        ['Hỗ trợ điện thoại', 'dt', r.dt, false],
      ]
        .filter(k => k[2])
        .map(k => ({ ten: k[0], loai: k[1], so: k[2], bh: k[3], thue: 'ct', ow: false })),
    });
  /** áp mức chuẩn cho một người từ một tháng; khoản cũ được đóng lại ở tháng trước, không xóa */
  LG.apChuan = (code, i, tu) => {
    const e = S().employees.find(x => x.code === code),
      r = LG.bangChuan(tu)[i],
      n = LG.nvChuan(r, e),
      het = D.addDays(tu + '-01', -1);
    e.khoan = (e.khoan || [])
      .filter(k => !k.tu || k.tu < tu + '-01')
      .map(k => (!k.den || k.den > het ? Object.assign({}, k, { den: het }) : k))
      .concat(n.khoan.map(k => Object.assign(k, { tu: tu + '-01' })));
    LG.datMuc(e, tu, r.luong, 0);
    e.chucDanh = e.chucDanh || r.cd;
    if (!num(e.anTrua))
      e.khoan.push({
        ten: 'Tiền ăn giữa ca',
        loai: '',
        so: r.an,
        bh: false,
        thue: 'tran',
        tran: H.anTruaCap(tu),
        ow: true,
        tu: tu + '-01',
      });
  };

  /* ---- đề xuất phụ cấp theo chức danh ---- */
  /** [nhận theo chức danh, tên nhóm, [[loại khoản, mức, cách tính]]]; mức là gợi ý để sửa, ăn ca lấy theo mức miễn thuế của tháng */
  LG.NHOMPC = [
    [
      /giam doc|truong|quan ly|quan doc|pho phong|dieu hanh/,
      'Quản lý',
      [['chucvu', 2e6, ''], ['an'], ['xang', 25e3, 'ngay'], ['dt', 3e5, 'thang']],
    ],
    [
      /kinh doanh|sale|ban hang|thi truong|marketing|cham soc/,
      'Kinh doanh, bán hàng',
      [['an'], ['xang', 3e4, 'ngay'], ['dt', 3e5, 'thang'], ['cc', 3e5, '']],
    ],
    [
      /lai xe|tai xe|giao hang|shipper|van chuyen/,
      'Lái xe, giao hàng',
      [['an'], ['xang', 3e4, 'ngay'], ['dt', 2e5, 'thang'], ['tn', 5e5, '']],
    ],
    [
      /cong nhan|tho|van hanh|san xuat|lao dong|kho|bep|to truong/,
      'Sản xuất, kho, bếp',
      [['an'], ['cc', 5e5, ''], ['tp', 1e5, 'thang'], ['doc', 5e5, '']],
    ],
    [/bao ve|tap vu|phuc vu|don dep/, 'Phục vụ, bảo vệ', [['an'], ['cc', 3e5, ''], ['tp', 1e5, 'thang']]],
    [
      /ky thuat|lap trinh|thiet ke|ky su|quay|dung phim/,
      'Kỹ thuật, thiết kế',
      [['an'], ['xang', 15e3, 'ngay'], ['kn', 5e5, ''], ['dt', 1e5, 'thang']],
    ],
    [/./, 'Văn phòng', [['an'], ['xang', 15e3, 'ngay'], ['cc', 3e5, '']]],
  ];
  /** khoản nên có của một người: [{ loai, ten, so, cach, bh, thue, tran, note, chon }]; độc hại, trách nhiệm… chỉ gợi ý, không chọn sẵn; đã có thì bỏ qua */
  LG.deXuatPC = (e, ym) => {
    const n = nz(e.chucDanh || ''),
      g = LG.NHOMPC.find(x => x[0].test(n || 'van phong')),
      cat = H.pcCat(),
      std = CC.chuan(ym),
      dang = new Set(H.khoanActive(e, ym).map(k => k.loai || (/ăn/i.test(k.ten) ? 'an' : k.ten)));
    if (num(e.anTrua)) dang.add('an');
    const chinh = new Map(g[2].map(q => [q[0], q])),
      ds = [
        ...chinh.values(),
        ...cat.filter(c => !chinh.has(c.loai) && c.loai !== 'bs').map(c => [c.loai, 0, /^(ctp|hh)$/.test(c.loai) ? 'thang' : '']),
      ];
    return {
      nhom: g[1],
      ds: ds
        .filter(q => !dang.has(q[0]))
        .map(([loai, so, cach]) => {
          const c = cat.find(x => x.loai === loai);
          if (loai === 'an') [so, cach] = [Math.floor(H.anTruaCap(ym) / std / 1000) * 1000, 'ngay'];
          return {
            loai,
            ten: c.ten,
            so,
            cach,
            bh: !!c.bh,
            thue: c.thue,
            tran: loai === 'dt' && so ? so : num(c.tran),
            note: c.note,
            chinh: chinh.has(loai),
            chon: chinh.has(loai) && !/^(doc|tn|kn)$/.test(loai),
          };
        }),
    };
  };
  /** khoản lưu vào hồ sơ, hiệu lực từ đầu tháng ym */
  LG.khoanTu = (q, ym) => ({
    ten: q.ten,
    loai: q.loai,
    so: num(q.so),
    bh: q.bh,
    thue: q.thue,
    tran: num(q.tran),
    cach: q.cach === 'ngay' ? 'ngay' : '',
    codinh: q.cach === 'thang',
    ow: q.loai === 'dt' && num(q.tran) > 0,
    tu: ym + '-01',
  });
  /** thử thêm các khoản: { truoc, sau } là kết quả tính lương tháng ym */
  LG.thuPC = (e, ym, ds) => {
    const r = ((S().payroll[ym] || {}).rows || {})[e.code] || {},
      std = H.std(ym),
      g = S().employees.find(x => x.code === e.code) || e;
    return {
      truoc: H.calcEmp(g, ym, r, std),
      sau: H.calcEmp(Object.assign({}, g, { khoan: (g.khoan || []).concat(ds.map(q => LG.khoanTu(q, ym))) }), ym, r, std),
    };
  };

  /* ---- thưởng, kỷ luật, bồi thường ---- */
  LG.VIEC = [
    ['th_kq', 'Thưởng kết quả công việc', 'thuong', 'qd_thuong'],
    ['th_le', 'Thưởng lễ, tết, tháng 13', 'thuong', 'qd_thuong'],
    ['th_sk', 'Thưởng sáng kiến', 'thuong', 'qd_thuong'],
    ['kl_kt', 'Khiển trách', 'kl', 'qd_ky_luat'],
    ['kl_kd', 'Kéo dài thời hạn nâng lương, tối đa 6 tháng', 'kl', 'qd_ky_luat'],
    ['kl_cc', 'Cách chức', 'kl', 'qd_ky_luat'],
    ['kl_st', 'Sa thải', 'kl', 'qd_ky_luat'],
    ['bt', 'Bồi thường thiệt hại, trừ dần vào lương', 'tru', 'dong_y_tru'],
  ];
  LG.tkl = () => {
    const q = so();
    return (q.tkl28 = q.tkl28 || []);
  };
  LG.tru = () =>
    LG.tkl()
      .filter(x => x.loai === 'bt')
      .flatMap(x => x.ky.map(k => ({ ym: k[0], st: k[1], code: x.code })));
  const recL = (code, ym) => {
    const p = (S().payroll[ym] = S().payroll[ym] || { rows: {} });
    p.rows = p.rows || {};
    return (p.rows[code] = p.rows[code] || {});
  };
  /** mức trừ tối đa một tháng: 30% lương còn lại sau khi trừ bảo hiểm, thuế TNCN (Bộ luật Lao động, Điều 102) */
  LG.tranTru = (code, ym) => {
    const e = S().employees.find(x => x.code === code),
      r = ((S().payroll[ym] || {}).rows || {})[code] || {},
      c = H.calcEmp(e, ym, r, H.std(ym));
    return Math.max(0, Math.floor((c.tong - c.bhNLD - c.tncn) * 0.3) - num(r.khauTruKhac));
  };
  LG.chiaTru = (code, ym, v) => {
    const K = [];
    for (let i = 0, m = ym; i < 36 && v > 0.5; i++, m = D.addMonths(m, 1)) {
      const x = Math.min(v, LG.tranTru(code, m));
      if (x > 0) {
        K.push([m, rnd(x)]);
        v -= x;
      }
    }
    return { ky: K, du: rnd(v) };
  };
  LG.themTKL = o => {
    const d = LG.VIEC.find(x => x[0] === o.loai),
      r = { id: KT.newId(), code: o.code, ng: o.ng, loai: o.loai, st: d[2] === 'kl' ? 0 : rnd(num(o.st)), ly: o.ly || '', ky: [] },
      ym = o.ng.slice(0, 7);
    if (d[2] === 'thuong') {
      r.ky = [[ym, r.st]];
      const q = recL(o.code, ym);
      q.thuong = num(q.thuong) + r.st;
    }
    if (d[2] === 'tru') {
      r.ky = LG.chiaTru(o.code, ym, r.st).ky;
      r.ky.forEach(k => {
        const q = recL(o.code, k[0]);
        q.khauTruKhac = num(q.khauTruKhac) + k[1];
      });
      if (o.du) {
        const e = S().employees.find(x => x.code === o.code),
          mk = KT.imp.ctMaker();
        r.jid = KT.newId();
        S().journal.push({
          id: r.jid,
          ct: mk('PK', +ym.slice(0, 4)),
          ng: o.ng,
          dg: 'Xác định ' + e.name + ' phải bồi thường: ' + r.ly,
          no: tk('1388', '138'),
          co: o.du,
          st: r.st,
          dt: o.code,
        });
      }
    }
    LG.tkl().push(r);
    return r;
  };
  LG.boTKL = id => {
    const r = LG.tkl().find(x => x.id === id);
    if (!r) return;
    const d = LG.VIEC.find(x => x[0] === r.loai);
    r.ky.forEach(k => {
      const q = recL(r.code, k[0]),
        c = d[2] === 'thuong' ? 'thuong' : 'khauTruKhac';
      q[c] = Math.max(0, num(q[c]) - k[1]);
    });
    if (r.jid) S().journal = S().journal.filter(l => l.id !== r.jid);
    so().tkl28 = LG.tkl().filter(x => x !== r);
  };

  /* ---- phiếu lương chi tiết ---- */
  const TD = 'border:1px solid #000;padding:2px 6px',
    dong = (o, b) =>
      '<tr' +
      (b ? ' style="font-weight:700"' : '') +
      '>' +
      o
        .map(
          (x, i) =>
            '<td style="' +
            TD +
            (typeof x === 'number'
              ? ';text-align:right;white-space:nowrap'
              : i && o.length > 3 && i < o.length - 1 && String(x).length < 6
                ? ';text-align:center'
                : '') +
            '">' +
            (typeof x === 'number' ? (x < 0 ? '−' : '') + (f(Math.abs(x)) || '0') : x) +
            '</td>',
        )
        .join('') +
      '</tr>',
    bangP = (cot, r) =>
      '<table style="width:100%;border-collapse:collapse;margin:3px 0 6px"><tr>' +
      cot.map(t => '<th style="' + TD + '">' + t + '</th>').join('') +
      '</tr>' +
      r.join('') +
      '</table>';
  const CHAM = '……………………',
    /** 5% × 10.000.000 + 10% × 3.000.000 */
    bacThue = (tn, bieu) => {
      let truoc = 0;
      return bieu
        .map(([tran, r]) => {
          const v = Math.min(tn, tran == null ? tn : tran) - truoc;
          truoc = tran == null ? tn : tran;
          return v > 0 ? KT.pct(r, 0) + ' × ' + f(v) : '';
        })
        .filter(Boolean)
        .join(' + ');
    };
  /** ma: mã thật của người này, để bản nháp không in mã chưa có */
  LG.phieu = (x, ym, ma = x.e.code, deXuat = 0) => {
    const c = x.c,
      e = x.e,
      r = x.rec,
      std = H.month(ym).std,
      B = v => (v && c.baseBH ? 'Có' : 'Không'),
      lg = H.legalAt(ym),
      pt = v => KT.pct(v, 1),
      T = [],
      tl = LG.tkl().filter(q => q.code === e.code && (q.ng.slice(0, 7) === ym || q.ky.some(k => k[0] === ym))),
      nhan = q => LG.VIEC.find(v => v[0] === q.loai);
    const tn = (t, can, bh, th, v) => {
      if (v) T.push(dong([E(t), can, bh, th, v]));
    };
    const so2 = v => KT.fq(Math.round(v * 100) / 100) || '0',
      cc = c.cong != null && CC.dung(e.code, ym) ? CC.tinh(e, ym) : null,
      /* ngày nghỉ vẫn hưởng lương tách riêng: phép, lễ, việc riêng, nghỉ bù, ngừng việc, tai nạn lao động */
      nghiCo = cc
        ? ['P', 'P2', 'L', 'R', 'NB', 'NV', 'TN']
            .filter(k => cc.dem[k])
            .map(k => [CC.MA.find(m => m[0] === k)[1].toLowerCase(), cc.dem[k] * (k === 'P2' ? 0.5 : 1), k])
        : c.cong != null && c.cong > LG.ngayDi(e, ym)
          ? [['nghỉ lễ, tết', c.cong - LG.ngayDi(e, ym), 'L']]
          : [],
      nNghi =
        c.luongCB && c.cong <= std
          ? Math.min(
              c.cong,
              nghiCo.reduce((s, q) => s + q[1], 0),
            )
          : 0,
      tNghi = nNghi ? rnd((c.luongCB * nNghi) / c.cong) : 0,
      chiaCong = n => f(num(e.luongCB)) + ' ÷ ' + std + ' × ' + so2(n) + ' ngày';
    tn(
      c.cong == null ? 'Lương tháng' : nNghi ? 'Lương ngày đi làm' : 'Lương theo ngày công',
      c.cong == null ? 'Theo bút toán ' + E(x.so.cts.join(', ')) + ', chưa chấm công' : chiaCong(c.cong - nNghi),
      B(1),
      'Có',
      c.luongCB - tNghi,
    );
    tn('Lương ngày nghỉ hưởng lương', chiaCong(nNghi) + ': ' + E(nghiCo.map(q => q[0] + ' ' + so2(q[1])).join(', ')), B(1), 'Có', tNghi);
    tn('Phụ cấp lương', 'Theo hợp đồng', B(1), 'Có', c.phuCapLuong);
    const khong = t => T.push(dong([t, 'Không có', '', '', 0]).replace('<tr', '<tr class="phu40"')), // giấy A5 không đủ chỗ thì bỏ các dòng này
      coLoai = (...l) => c.khoan.some(q => q.amt && l.includes(q.loai));
    if (!c.phuCapLuong && !coLoai('chucvu', 'tn', 'doc', 'tnien', 'kv')) khong('Phụ cấp chức vụ, trách nhiệm');
    tn('Tiền ăn giữa ca', 'Miễn thuế đến ' + f(H.anTruaCap(ym)), 'Không', c.anTrua > c.anTruaMien ? 'Phần vượt' : 'Không', c.anTrua);
    if (x.nguon)
      tn(
        LG.traHo(c) ? 'Bảo hiểm công ty trả hộ người lao động (đề xuất)' : 'Phụ cấp, thưởng ngoài lương (đề xuất)',
        LG.traHo(c)
          ? 'BHXH ' + f(c.nld.bhxh) + ', BHYT ' + f(c.nld.bhyt) + ', BHTN ' + f(c.nld.bhtn) + ', bằng số trừ ở mục 2'
          : 'Tổng thu nhập trong sổ trừ lương đóng bảo hiểm',
        'Không',
        'Có',
        c.phuCapKhac,
      );
    else tn('Phụ cấp khác', '', 'Không', 'Có', c.phuCapKhac);
    c.khoan.forEach(q =>
      tn(
        q.ten,
        q.k === 'bhh' && Math.abs(q.amt - c.bhNLD) < 2
          ? 'BHXH ' + f(c.nld.bhxh) + ', BHYT ' + f(c.nld.bhyt) + ', BHTN ' + f(c.nld.bhtn) + ', bằng số trừ ở mục 2'
          : q.tinh,
        B(q.bh),
        q.mien >= q.amt ? 'Không' : q.mien ? 'Phần vượt' : 'Có',
        q.amt,
      ),
    );
    if (!c.anTrua && !coLoai('an')) khong('Tiền ăn giữa ca');
    if (!coLoai('xang', 'dl', 'dt')) khong('Hỗ trợ xăng xe, điện thoại');
    tn(
      'Thưởng' + (r.thuongDX || ''),
      E(
        tl
          .filter(q => nhan(q)[2] === 'thuong')
          .map(q => q.ly || nhan(q)[1])
          .join('; ') || (r.thuongDX ? 'Phần còn lại sau ăn ca, xăng xe' : 'Theo quy chế thưởng'),
      ),
      'Không',
      'Có',
      c.thuong,
    );
    /* làm thêm, làm đêm: mỗi hệ số một dòng */
    const lamThem = new Map();
    ((cc && cc.ot) || []).forEach(q => {
      const k = CC.TEN[q.k].toLowerCase() + '|' + q.hs.join('|'),
        g = lamThem.get(k) || lamThem.set(k, { ngay: 0, dem: 0, tien: 0, hs: q.hs, k: q.k, d: [] }).get(k);
      ['ngay', 'dem', 'tien'].forEach(i => (g[i] += q[i]));
      g.d.push(+q.d.slice(8));
    });
    const tongOT = [...lamThem.values()].reduce((t, g) => t + g.tien, 0);
    if (lamThem.size && Math.abs(tongOT - c.ot) < 2)
      lamThem.forEach(g =>
        tn(
          (g.ngay ? 'Làm thêm ' : 'Làm đêm ') + CC.TEN[g.k].toLowerCase(),
          f(rnd(cc.gio)) +
            ' một giờ: ' +
            [
              [g.ngay, g.hs[0], ' giờ'],
              [g.dem, g.hs[1], ' giờ đêm'],
            ]
              .filter(q => q[0])
              .map(q => so2(q[0]) + q[2] + ' × ' + Math.round(q[1] * 100) + '%')
              .join(' + ') +
            '; ngày ' +
            [...new Set(g.d)].join(', '),
          'Không',
          c.otMien >= c.ot ? 'Không' : 'Phần vượt',
          g.tien,
        ),
      );
    else
      tn(
        'Tiền làm thêm giờ',
        num(r.gioOT) ? so2(num(r.gioOT)) + ' giờ' : 'Theo bảng lương',
        'Không',
        c.otMien >= c.ot ? 'Không' : 'Phần vượt',
        c.ot,
      );
    if (!c.ot) khong('Tiền làm thêm giờ');
    if (!c.thuong) khong('Thưởng');
    tn('Thu nhập khác', '', 'Không', 'Có', num(r.thuNhapKhac));
    tn(
      c.chenh > 0 ? 'Khoản trả thêm theo sổ' : 'Giảm so với lương hợp đồng',
      'Phần Sổ PS ghi khác bảng lương, chưa ghi là khoản gì',
      'Không',
      'Có',
      c.chenh,
    );
    tn('Thu nhập miễn thuế khác', '', 'Không', 'Không', c.mienKhac);
    T.push(dong(['TỔNG THU NHẬP', '', '', '', c.tong], 1));
    const K = [],
      kt = (t, can, v) => {
        if (v) K.push(dong([t, can, v]));
      },
      m = lg.bh.nld;
    if (!c.bhNLD)
      K.push(
        dong([
          'Bảo hiểm',
          c.nghi14 || r.ccBH
            ? 'Không đóng: ' + so2(c.khongLuong) + ' ngày không hưởng lương, từ 14 ngày làm việc trở lên'
            : c.duoiMuc
              ? 'Làm bán thời gian, lương dưới mức tham chiếu nên không thuộc diện đóng bắt buộc'
              : 'Không đóng tháng này',
          0,
        ]),
      );
    kt('BHXH', pt(m.bhxh) + ' × ' + f(c.baseBH), c.nld.bhxh);
    kt('BHYT', pt(m.bhyt) + ' × ' + f(c.baseBH), c.nld.bhyt);
    kt('BHTN', pt(m.bhtn) + ' × ' + f(c.baseTN), c.nld.bhtn);
    K.push(
      dong([
        'Thuế TNCN',
        'Thu nhập chịu thuế ' +
          f(c.tnct) +
          ' − bảo hiểm ' +
          (f(c.bhNLD) || '0') +
          (c.bhTN ? ' − bảo hiểm tự nguyện ' + f(c.bhTN) : '') +
          ' − giảm trừ bản thân ' +
          f(lg.gt.ban) +
          (c.giamTruGC > lg.gt.ban ? ' − ' + H.nptCount(e, ym) + ' người phụ thuộc ' + f(c.giamTruGC - lg.gt.ban) : '') +
          ' = tính thuế ' +
          (f(c.tntt) || '0') +
          (c.tntt && Math.abs(H.bieu(c.tntt, lg.bieu) - c.tncn) < 2 ? '. Thuế: ' + bacThue(c.tntt, lg.bieu) : ''),
        c.tncn,
      ]),
    );
    kt('Đoàn phí công đoàn', '', c.doanPhi);
    kt('Tạm ứng đã nhận', '', c.ung);
    const bt = tl.filter(q => q.loai === 'bt');
    kt(
      bt.length ? 'Bồi thường thiệt hại' : 'Trừ khác',
      bt.map(q => E(q.ly) + ', tổng ' + f(q.st) + ', trừ kỳ này không quá 30% lương').join('; '),
      c.khauTruKhac,
    );
    K.push(dong(['TỔNG KHOẢN TRỪ', '', c.tong ? c.tong - c.thucLinh : 0], 1));
    const s = x.so || (LG.so().get(ym) || []).find(q => q.code === e.code),
      kl = tl.filter(q => nhan(q)[2] === 'kl'),
      n = lg.bh.nsd,
      ghiSo = s && (s.cts || []).filter(Boolean).length ? 'Ghi sổ ' + s.cts.filter(Boolean).join(', ') : '',
      nam = (caNam(ym.slice(0, 4)).get(H.khoa(x)) || []).filter(q => q.ym <= ym),
      ngayCua = (...k) => nghiCo.reduce((t, q) => t + (k.includes(q[2]) ? q[1] : 0), 0),
      /* từng ngày trong tháng theo bảng chấm công */
      lich =
        c.cong == null || !e.code
          ? ''
          : (() => {
              const o = (t, b) =>
                  '<td style="border:1px solid #000;padding:1px 0;text-align:center;font-size:10.5px' +
                  (b ? ';font-weight:700' : '') +
                  '">' +
                  t +
                  '</td>',
                N = CC.ngay(ym);
              return (
                '<div class="phu40"><table style="width:100%;border-collapse:collapse;table-layout:fixed;margin:0 0 3px"><tr>' +
                N.map(d => o(+d.slice(8), 1)).join('') +
                '</tr><tr>' +
                N.map(d => o(E(CC.ma(e, d, r) || ''))).join('') +
                '</tr></table><p style="margin:0 0 6px;font-size:11.5px"><i>' +
                [...new Set(N.map(d => CC.ma(e, d, r)))]
                  .filter(k => k && k !== '-')
                  .map(k => k + ': ' + E((CC.MA.find(q => q[0] === k) || [k, k])[1].toLowerCase()))
                  .join('; ') +
                '; ô trống: nghỉ hằng tuần.</i></p></div>'
              );
            })(),
      truoc = nam.filter(q => q.ym < ym && q.co).reduce((t, q) => t + q.con, 0),
      c12 = e.name ? KT.dl.muc(e.name, ym) : null,
      bac = KT.dl.bac(e, num(e.luongCB)),
      bangCong =
        c.cong == null
          ? ''
          : bangP(
              ['Công chuẩn', 'Đi làm', 'Lễ, tết', 'Phép năm', 'Nghỉ khác có lương', 'Không lương', 'Tính lương', 'Làm thêm'],
              [
                dong(
                  [
                    std + ' ngày',
                    so2(c.cong - nghiCo.reduce((t, q) => t + q[1], 0)),
                    so2(ngayCua('L')),
                    so2(ngayCua('P', 'P2')),
                    so2(ngayCua('R', 'NB', 'NV', 'TN')),
                    so2(c.khongLuong),
                    '<b>' + so2(c.cong) + '</b>',
                    so2(num(r.gioOT)) + ' giờ',
                  ].map(q => '<div style="text-align:center">' + q + '</div>'),
                ),
              ],
            ),
      conLai = s ? c.thucLinh + (s.ung ? 0 : c.ung) - s.tra : 0; // tạm ứng lương đã nhận nằm trong số đã trả
    return (
      '<div class="in-phieu" style="font:13px/1.35 \'Times New Roman\',serif;color:#000;background:#fff;padding:16px"><b>' +
      E(co().name || '') +
      '</b><br>' +
      E(co().address || '') +
      '<h2 style="text-align:center;font-size:19px;margin:8px 0 0">PHIẾU LƯƠNG</h2><p style="text-align:center;margin:0 0 8px"><i>Tháng ' +
      mAy(ym) +
      '</i></p><table style="width:100%"><tr><td>Họ tên: <b>' +
      E(e.name) +
      '</b>' +
      (ma ? ' (mã ' + E(ma) + ')' : '') +
      '</td><td>Chức danh: ' +
      E(e.chucDanh || CHAM) +
      (e.boPhan ? ', ' + E(e.boPhan) : '') +
      '</td></tr><tr><td>Mã số thuế cá nhân: ' +
      E(e.mst || CHAM) +
      '</td><td>Số sổ BHXH: ' +
      E(e.soBHXH || CHAM) +
      '</td></tr><tr><td>Lương hợp đồng: <b>' +
      f(num(e.luongCB)) +
      '</b></td><td>Mức đóng bảo hiểm: <b>' +
      (f(c.baseBH) || 'không đóng') +
      '</b></td></tr><tr><td>Ngày công: <b>' +
      (c.cong == null ? '....... / ' + std : KT.fq(Math.round(c.cong * 100) / 100) + ' / ' + std) +
      '</b>' +
      (c.cong != null && !cc && (r.ngayCong == null || r.ngayCong === '') ? ' (theo lịch, chưa chấm công)' : '') +
      (c.cong != null && c.khongLuong ? ', không hưởng lương ' + so2(c.khongLuong) + ' ngày' : '') +
      ((e.vao || '').slice(0, 7) === ym && e.vao > D.bom(ym) ? ', vào làm ' + D.fmt(e.vao) : '') +
      ((e.nghi || '').slice(0, 7) === ym && e.nghi < D.eom(ym) ? ', nghỉ việc ' + D.fmt(e.nghi) : '') +
      '</td><td>Người phụ thuộc: ' +
      H.nptCount(e, ym) +
      '</td></tr><tr><td>Một ngày công: ' +
      f(rnd(num(e.luongCB) / std)) +
      ', một giờ: ' +
      f(rnd(num(e.luongCB) / std / 8)) +
      '</td><td>Ngạch, bậc: ' +
      (bac ? E(bac.ma) + ', bậc ' + bac.bac : CHAM) +
      '</td></tr></table>' +
      bangCong +
      lich +
      (cc ? '<p style="margin:0 0 6px">Phép năm còn ' + so2(CC.phep(e, +ym.slice(0, 4)).con) + ' ngày.</p>' : '') +
      '<b>1. Thu nhập</b>' +
      bangP(['Khoản', 'Cách tính', 'Đóng BH', 'Chịu thuế', 'Số tiền'], T) +
      (T.some(q => q.includes('(đề xuất)'))
        ? '<p style="margin:0 0 4px;font-size:12px"><i>(đề xuất): Sổ PS chỉ ghi số tổng, phần chia này công ty chưa xác nhận.</i></p>'
        : '') +
      '<b>2. Các khoản trừ</b>' +
      bangP(['Khoản', 'Cách tính', 'Số tiền'], K) +
      '<p style="font-size:16px;margin:4px 0"><b>THỰC LĨNH: ' +
      f(c.thucLinh) +
      ' đồng</b></p><p style="margin:0 0 8px">Bằng chữ: <i>' +
      KT.docTien(c.thucLinh) +
      '</i></p>' +
      (s && (s.tong || s.tra)
        ? '<b>3. Thanh toán</b>' +
          bangP(
            ['Nội dung', 'Chứng từ', 'Số tiền'],
            [
              truoc
                ? dong([truoc > 0 ? 'Công ty còn nợ các tháng trước trong năm' : 'Đã nhận dư các tháng trước trong năm', '', truoc])
                : '',
              dong(['Thực lĩnh tháng này', E(ghiSo), c.thucLinh]),
              ...s.trat.map(q => dong(['Đã trả ngày ' + D.fmt(q[0]), E(q[1] || ''), -q[2]])),
              s.trat.length ? '' : dong(['Đã trả', 'Sổ chưa ghi trả lương tháng này', 0]),
              dong(
                [
                  Math.abs(truoc + conLai) < 2 ? 'ĐÃ TRẢ ĐỦ' : truoc + conLai > 0 ? 'CÔNG TY CÒN PHẢI TRẢ' : 'NHẬN DƯ, CHUYỂN SANG KỲ SAU',
                  '',
                  Math.abs(truoc + conLai) < 2 ? 0 : Math.abs(truoc + conLai),
                ],
                1,
              ),
            ],
          )
        : '') +
      '<p style="margin:0 0 6px"><b>Căn cứ:</b> ' +
      [
        bac ? 'thang lương ngạch ' + E(bac.ma) + ' bậc ' + bac.bac : 'lương hợp đồng ' + f(num(e.luongCB)),
        cc ? 'bảng chấm công tháng ' + mAy(ym) : 'lịch làm việc tháng ' + mAy(ym) + ', chưa chấm công',
        c12
          ? 'mức đóng bảo hiểm ' + f(c12.muc) + ' (' + E(c12.nguon) + ')'
          : c.baseBH
            ? 'mức đóng bảo hiểm ' + f(c.baseBH) + ', chưa có C12'
            : '',
      ]
        .filter(Boolean)
        .join('; ') +
      '.</p>' +
      (nam.length > 1
        ? '<p style="margin:0 0 6px">Cộng từ đầu năm (' +
          nam.length +
          ' tháng): thu nhập ' +
          ['', ', bảo hiểm ', ', thuế TNCN ', ', thực lĩnh '].map((t, i) => t + (f(nam.reduce((s, q) => s + q.v[i], 0)) || '0')).join('') +
          '.</p>'
        : '') +
      (deXuat ? '<p style="margin:0 0 6px;font-size:12px"><i>Bản đề xuất, công ty chưa áp dụng vào Sổ PS.</i></p>' : '') +
      /* luật không bắt buộc có phần này trên phiếu, chỉ in khi công ty chọn */
      (co().plCty === '1'
        ? '<b>4. Công ty nộp thêm cho cơ quan bảo hiểm, công đoàn, ngoài lương</b>' +
          bangP(
            ['BHXH ' + pt(n.bhxh), 'BHYT ' + pt(n.bhyt), 'BHTN ' + pt(n.bhtn), 'Kinh phí công đoàn', 'Tổng chi phí của công ty'],
            [dong([c.nsd.bhxh, c.nsd.bhyt, c.nsd.bhtn, c.kpcd, c.chiPhiDN])],
          )
        : '') +
      (kl.length
        ? '<p><b>Kỷ luật trong tháng:</b> ' +
          kl.map(q => nhan(q)[1].toLowerCase() + ' ngày ' + D.fmt(q.ng) + ', lý do ' + E(q.ly)).join('; ') +
          '. Không trừ lương.</p>'
        : '') +
      '<p class="phu40" style="font-size:12px;margin:4px 0">Có chỗ chưa rõ thì báo lại trong 5 ngày làm việc kể từ ngày nhận phiếu.</p><div style="display:flex;justify-content:space-around;text-align:center;margin-top:10px"><div><b>Người lập</b><br><i>(Ký, họ tên)</i><br><br><br>' +
      E(co().nguoiLap || '') +
      '</div><div><b>Người nhận</b><br><i>(Ký, họ tên)</i><br><br><br>' +
      E(e.name) +
      '</div></div></div>'
    );
  };

  /* ---- phiếu lương, bảng lương, bảo hiểm, thuế và Sổ PS có cùng số không ---- */
  const CPL = /^(6[2-4]|154|241|353)/,
    BH3 = /^338[346]/;
  /** cộng thẳng từ Sổ PS, không qua phiếu lương, để so hai bên. Mỗi dòng: { ten, phieu, so, tk, lech } */
  LG.thong = ym => {
    const T = LG.bang(ym).T,
      R = LG.bang(ym).rows,
      J = S().journal.filter(
        l => D.parse(l.ng) && num(l.st) && /(^| )(334|338)/.test((l.no || '') + ' ' + (l.co || '')) && LG.thangCua(l) === ym,
      ),
      cong = (no, c) => J.reduce((s, l) => (no.test(l.no || '') && c.test(l.co || '') ? s + num(l.st) : s), 0),
      tru = R.reduce((s, r) => s + r.c.khauTruKhac + r.c.doanPhi + ((r.so || {}).ung ? r.c.ung : 0), 0),
      khac = cong(/^334/, /^(?!11|338[2346]|3335)/),
      nhan = cong(CPL, /^334/) - cong(/^334/, BH3) - cong(/^334/, /^3335/) - khac,
      ung = R.reduce((s, r) => s + ((r.so || {}).ung ? 0 : r.c.ung), 0);
    return [
      ['Tổng thu nhập', T.tong, cong(CPL, /^334/), 'Có 334'],
      ['Bảo hiểm trừ vào lương', T.bhNLD, cong(/^334/, BH3), 'Nợ 334 / Có 3383, 3384, 3386'],
      ['Bảo hiểm công ty đóng', T.bhNSD, cong(CPL, BH3), 'Có 3383, 3384, 3386'],
      ['Kinh phí công đoàn', T.kpcd, cong(CPL, /^3382/), 'Có 3382'],
      ['Thuế TNCN', T.tncn, cong(/^334/, /^3335/), 'Nợ 334 / Có 3335'],
      ['Khoản trừ khác', tru, khac, 'Nợ 334 / Có 138, 141, 3388'],
      ['Còn phải trả người lao động', T.thucLinh + ung, nhan, 'Nợ, Có 334'],
    ].map(([ten, phieu, soPS, tk]) => ({ ten, phieu: rnd(phieu), so: rnd(soPS), tk, lech: Math.abs(phieu - soPS) >= 2 }));
  };
  /** khoản trừ trên bảng lương mà Sổ PS chưa có bút toán: [{ ym, code, ten, st, ung }] */
  LG.truChuaGhi = () => {
    const R = [];
    Object.keys(S().payroll || {})
      .sort()
      .forEach(ym => {
        const T = LG.so().get(ym) || [];
        if (!T.some(x => x.tong)) return;
        H.month(ym).rows.forEach(r => {
          const s = T.find(x => x.code === r.e.code),
            c = r.c;
          if (!s || !s.tong) return;
          const tru = rnd(c.khauTruKhac - Math.max(0, s.khac - s.ung - c.doanPhi)),
            nhan = s.tong - s.bhNLD - s.tncn - s.khac;
          if (tru > 1) R.push({ ym, code: r.e.code, ten: r.e.name, st: tru, ung: 0 });
          /* tạm ứng ghi 141 thì phải có bút toán trừ lương; tạm ứng ghi thẳng vào 334 thì đã nằm trong tiền trả */
          if (c.ung && !s.ung && s.tra && Math.abs(nhan - s.tra - c.ung - Math.max(0, tru)) < 2)
            R.push({ ym, code: r.e.code, ten: r.e.name, st: rnd(c.ung), ung: 1 });
        });
      });
    return R;
  };
  KT.soat.push(out => {
    const L = (sev, code, msg, fix, them) =>
        out.push(Object.assign({ sev, code, group: 'Lương khớp với sổ', msg, fix, id: '', ct: '', date: '', go: 'luong28' }, them)),
      moi = LG.nguoiMoi(),
      xet = new Set();
    if (moi.length)
      L(
        'warn',
        'L01',
        'Sổ PS có lương của ' + moi.length + ' người chưa có hồ sơ nhân viên: ' + moi.map(x => x.ten).join(', ') + '.',
        'Chưa có hồ sơ thì phiếu lương, D02-LT và tờ khai thuế TNCN vẫn lấy được số từ sổ, nhưng thiếu số định danh, mã số thuế, số sổ BHXH.',
        { date: moi.map(x => x.tu).sort()[0] + '-28' },
      );
    [...new Set([...LG.so().keys()].map(m => m.slice(0, 4)))].forEach(y =>
      LG.khop(y).forEach(x => {
        const c = x.tt === 'lech' && x.so.tay ? LG.xetChenh(x) : null;
        if (!c || xet.has(x.code + c.tu)) return;
        xet.add(x.code + c.tu);
        L(
          'info',
          'L02',
          'Lương của ' +
            x.ten +
            ' trong Sổ PS ' +
            (c.v > 0 ? 'nhiều' : 'ít') +
            ' hơn bảng lương ' +
            f(Math.abs(c.v)) +
            (c.n > 1 ? ' mỗi tháng, từ ' + mAy(c.tu) + ' đến ' + mAy(c.den) : ', tháng ' + mAy(c.tu)) +
            '.',
          'Phiếu lương đang theo số của sổ. Ghi rõ phần chênh là khoản gì để biết có phải đóng bảo hiểm, chịu thuế TNCN không.',
          { date: D.eom(c.tu), nv: x.code },
        );
      }),
    );
    LG.truChuaGhi().forEach(x =>
      L(
        'warn',
        'L03',
        'Bảng lương ' +
          mAy(x.ym) +
          (x.ung ? ' trừ tạm ứng ' : ' trừ khoản khác ') +
          f(x.st) +
          ' của ' +
          x.ten +
          ' nhưng Sổ PS chưa ghi, nên TK 334 còn treo đúng số đó.',
        'Ghi Nợ 334 / Có 141 nếu trừ tạm ứng, Có 1388 nếu thu bồi thường, Có 3388 nếu giữ hộ để trả cho người khác.',
        { date: D.eom(x.ym), tru: x },
      ),
    );
    return out;
  });
  KT.fix.propose.boc((tiep, i) => {
    if (i.code === 'L01')
      return {
        key: 'L01',
        desc: 'Tạo hồ sơ nhân viên từ các bút toán lương, mức lương suy từ tiền bảo hiểm đã trừ.',
        fields: [],
        apply: () => {
          LG.nguoiMoi().forEach(LG.taoNguoi);
          return '';
        },
      };
    if (i.code === 'L02') return { key: 'L02|' + i.nv + i.date, link: 'l28mo', desc: 'Chia phần chênh vào đúng khoản.' };
    if (i.code !== 'L03') return tiep(i);
    const x = i.tru;
    return {
      key: 'L03|' + x.ym + x.code + x.ung,
      desc: 'Ghi Nợ 334 / Có ' + (x.ung ? '141' : '1388') + ' ngày ' + D.fmt(D.eom(x.ym)) + '.',
      fields: [
        {
          k: 'co',
          label: 'Trừ để làm gì',
          ty: 'sel',
          opts: [
            ['141', 'Trừ tạm ứng công tác'],
            [tk('1388', '138'), 'Thu bồi thường, thu lại khoản đã chi'],
            [tk('3388', '338'), 'Giữ hộ để trả người khác'],
          ],
          value: x.ung ? '141' : tk('1388', '138'),
        },
        { k: 'st', label: 'Số tiền', value: f(x.st), w: 100 },
      ],
      apply: v => {
        const a = rnd(num(v.st));
        if (!(a > 0)) return 'Chưa nhập số tiền';
        S().journal.push({
          id: KT.newId(),
          ct: KT.imp.ctMaker()('KT', +x.ym.slice(0, 4)),
          ng: D.eom(x.ym),
          dg:
            'Trừ lương ' +
            (v.co === '141' ? 'hoàn tạm ứng' : /^138/.test(v.co) ? 'thu bồi thường' : 'giữ hộ') +
            ' – ' +
            x.ten +
            ' T' +
            mAy(x.ym),
          no: '334',
          co: v.co,
          st: a,
          dt: x.code,
        });
        return '';
      },
    };
  });

  /* ---- lương đã ghi tay trong Sổ PS: ghi lại theo bảng lương sau khi chấm công, thêm thưởng ---- */
  /** { cu, moi: { tong, tru, nhan }, tra, ids, dong } hoặc chuỗi nói vì sao không ghi lại được. Giữ số chứng từ, ngày và tài khoản chi tiết đang dùng */
  LG.xemGhiLai = (ym, code, K = LG.khoLuong()) => {
    const s = (LG.so().get(ym) || []).find(q => q.code === code),
      r = K.nguoi(ym, code);
    if (!s || !s.ids.length || !s.tay || !r) return 'Tháng này không có bút toán lương nhập tay của người này';
    const cu = K.dong(s.ids),
      goc = cu.find(l => /^334/.test(l.co)) || cu[0];
    if ((S().lockedUntil || '') >= cu.reduce((a, l) => (D.parse(l.ng) < a ? D.parse(l.ng) : a), '9999')) return 'Kỳ này đã khóa sổ';
    const tkCu = (a, k) => {
        const g = String(a).slice(0, /^338|^333/.test(a) ? 4 : 3),
          l = cu.find(q => String(q[k]).startsWith(g) || String(q[k === 'no' ? 'co' : 'no']).startsWith(g));
        return l ? (String(l[k]).startsWith(g) ? l[k] : l[k === 'no' ? 'co' : 'no']) : a;
      },
      ten = ' – ' + r.e.name + ' T',
      khac = cu.filter(l => /^334/.test(l.no) && !/^338[2346]|^3335/.test(l.co)), // trừ tạm ứng, bồi thường: giữ nguyên
      dongMoi = K.luong(ym)
        .filter(l => (l.dt === code || l.dg.includes(ten)) && !(/^3382/.test(l.co) && !s.kpcd))
        .map(l => Object.assign({}, l, { ct: goc.ct, ng: goc.ng, no: tkCu(l.no, 'no'), co: tkCu(l.co, 'co'), dt: goc.dt || '' })),
      cong = (L, no, c) => L.reduce((t, l) => (no.test(l.no) && c.test(l.co) ? t + num(l.st) : t), 0),
      tom = L => {
        const tong = cong(L, CPL, /^334/),
          tru = cong(L, /^334/, /^(?!11)/);
        return { tong, tru, nhan: tong - tru };
      };
    return {
      cu: tom(cu),
      moi: tom(dongMoi.concat(khac)),
      tra: s.tra,
      ids: cu.filter(l => !khac.includes(l)).map(l => l.id),
      dong: dongMoi,
    };
  };
  LG.ghiLai = (ym, code) => {
    const x = LG.xemGhiLai(ym, code);
    if (typeof x === 'string') return x;
    LG.thayDong([x]);
    return '';
  };
  /** thay các dòng cũ của mỗi kết quả xemGhiLai bằng dòng mới, đúng chỗ dòng cũ đầu tiên */
  LG.thayDong = X => {
    const cua = new Map(X.flatMap(x => x.ids.map(id => [id, x]))),
      da = new Set();
    S().journal = S().journal.flatMap(l => {
      const x = cua.get(l.id);
      if (!x) return [l];
      if (da.has(x)) return [];
      da.add(x);
      return x.dong.map(q => Object.assign({}, q, { id: KT.newId(), mod: D.today() }));
    });
  };
  /** bảng lương, bút toán lương từng tháng và mục lục dòng sổ, tính một lần khi xét nhiều người, nhiều tháng */
  LG.khoLuong = () => {
    const M = new Map(),
      B = new Map(),
      nho = (m, k, fn) => (m.has(k) ? m : m.set(k, fn())).get(k);
    let id;
    return {
      nguoi: (ym, code) => nho(M, ym, () => new Map(H.month(ym).rows.map(r => [r.e.code, r]))).get(code),
      luong: ym => nho(B, ym, () => A.tinhLuong(ym).lines),
      dong: ids => {
        id = id || new Map(S().journal.map((l, i) => [l.id, [i, l]]));
        return ids
          .map(q => id.get(q))
          .filter(Boolean)
          .sort((a, b) => a[0] - b[0])
          .map(q => q[1]);
      },
    };
  };

  /* ================= 3. CHỦ SỞ HỮU HƯỞNG LỢI, CHIA LỢI NHUẬN ================= */
  const CS = (KT.csh = {});
  CS.kho = () => {
    const q = so();
    const k = (q.csh28 = q.csh28 || {});
    k.ng = k.ng || {};
    k.them = k.them || [];
    k.khai = k.khai || null;
    return k;
  };
  CS.QUYEN = [
    'Quyết định chính sách tài chính, đầu tư, hoạt động',
    'Bổ nhiệm, miễn nhiệm đa số người quản lý',
    'Sửa đổi điều lệ',
    'Thay đổi cơ cấu tổ chức, tổ chức lại, giải thể',
  ];
  /** mọi người liên quan: thành viên góp vốn và người sở hữu gián tiếp, người kiểm soát, người quản lý khai thêm */
  CS.nguoi = () => {
    const K = KT.capital(),
      k = CS.kho(),
      tong = K.vdl || K.members.reduce((s, m) => s + (m.ck || m.gop), 0);
    return K.members
      .map(m => {
        const x = k.ng[m.code] || {},
          v = m.ck || m.gop;
        return Object.assign(
          { id: m.code, ten: m.name, gop: m.gop, ck: m.ck, tt: tong ? Math.round((v * 1e4) / tong) / 100 : 0, gt: num(x.gt), gopVon: 1 },
          x,
          { ten: m.name },
        );
      })
      .concat(k.them.map(x => Object.assign({ tt: 0, gop: 0 }, x, { gt: num(x.gt) })));
  };
  /** xét theo thứ tự Điều 17 Nghị định 168/2025, sửa đổi bởi Nghị định 296/2026 (từ 23/7/2026) */
  CS.xet = () => {
    const L = CS.nguoi(),
      nhom = new Map(),
      hopDanh = co().loaiDN === 'hd';
    L.forEach(x => {
      x.tong = Math.round((num(x.tt) + num(x.gt)) * 100) / 100;
      if (x.nhom && !x.toChuc) nhom.set(x.nhom, (nhom.get(x.nhom) || 0) + x.tong);
    });
    const s1 = x =>
      x.toChuc
        ? ''
        : x.tong >= 25
          ? 'Nắm ' +
            KT.fq(x.tong) +
            '% vốn, từ 25% trở lên' +
            (num(x.gt) ? ' (trực tiếp ' + KT.fq(x.tt) + '%, gián tiếp ' + KT.fq(num(x.gt)) + '%)' : '')
          : x.nhom && nhom.get(x.nhom) >= 25
            ? 'Nhóm “' + x.nhom + '” cùng nắm ' + KT.fq(Math.round(nhom.get(x.nhom) * 100) / 100) + '% vốn'
            : hopDanh && x.gopVon
              ? 'Thành viên hợp danh'
              : '';
    let buoc = 0;
    L.forEach(x => {
      x.vi = s1(x);
      if (x.vi) buoc = 1;
    });
    if (!buoc)
      L.forEach(x => {
        if (!x.toChuc && (x.quyen || []).length) {
          x.vi = 'Không ai đủ 25% vốn, người này có quyền: ' + x.quyen.map(i => CS.QUYEN[i].toLowerCase()).join('; ');
          buoc = 2;
        }
      });
    if (!buoc) {
      const q = L.find(x => !x.toChuc && x.ql);
      if (q) {
        q.vi = 'Không ai đạt hai tiêu chí trên, khai người quản lý có quyền cao nhất';
        buoc = 3;
      }
    }
    L.forEach(x => {
      x.huong = !!x.vi;
      if (!x.vi)
        x.vi = x.toChuc
          ? 'Là tổ chức, không khai. Tìm cá nhân đứng sau tổ chức này'
          : (x.tong ? 'Nắm ' + KT.fq(x.tong) + '% vốn, dưới 25%' : 'Không nắm vốn') + (buoc === 1 ? '' : ', không có quyền kiểm soát');
    });
    const canh = [],
      tt = L.reduce((s, x) => s + num(x.tt), 0);
    if (!L.length) canh.push('Chưa khai thành viên góp vốn nào.');
    else {
      if (tt && Math.abs(tt - 100) > 0.5)
        canh.push(
          'Tỷ lệ góp vốn cộng lại ' + KT.fq(Math.round(tt * 100) / 100) + '%, chưa đủ 100%. Kiểm tra vốn cam kết của từng thành viên.',
        );
      L.filter(x => x.toChuc && x.tong >= 25 && !L.some(q => !q.toChuc && nz(q.qua) === nz(x.ten))).forEach(x =>
        canh.push(x.ten + ' là tổ chức nắm ' + KT.fq(x.tong) + '%. Phải tìm cá nhân đứng sau và khai phần sở hữu gián tiếp của họ.'),
      );
      if (!buoc)
        canh.push(
          'Chưa xác định được ai. Luật yêu cầu khai ít nhất một người: đánh dấu người có quyền kiểm soát hoặc người quản lý cao nhất.',
        );
      L.filter(x => x.huong && !x.cccd).forEach(x => canh.push(x.ten + ' chưa có số định danh cá nhân.'));
    }
    const dau = L.filter(x => x.huong)
        .map(x => [nz(x.ten), x.cccd || '', x.tong].join('|'))
        .sort()
        .join(';'),
      kh = CS.kho().khai;
    return { ds: L, buoc, canh, dau, doi: !!(kh && kh.dau !== dau), khai: kh };
  };
  /** lãi lỗ lũy kế và điều kiện chia. Luật Doanh nghiệp Điều 69 (TNHH hai thành viên), Điều 77 khoản 6 (một thành viên), Điều 135 (cổ phần) */
  CS.loiNhuan = y => {
    const L = KT.compute(),
      den = [D.yRange(y)[1], L.last || ''].sort()[0] || D.yRange(y)[1],
      dauNam = D.addDays(y + '-01-01', -1);
    /* số dư Nợ trừ Có của một nhóm tài khoản đến hết một ngày */
    const du = (re, d) =>
      rnd(
        S().opening.reduce((s, o) => s + (re.test(o.tk) ? num(o.no) - num(o.co) : 0), 0) +
          L.lines.reduce((s, l) => s + (l.date <= d ? (re.test(l.no) ? l.amt : 0) - (re.test(l.co) ? l.amt : 0) : 0), 0),
      );
    const LN = /^(421|[5-9])/,
      tong = -du(LN, den),
      truoc0 = -du(LN, dauNam),
      ve = re => Math.max(0, -du(re, den));
    const daChia = rnd(
        L.lines
          .filter(l => l.date > dauNam && l.date <= den && /^421/.test(l.no) && /^(332|338|353|41[48]|3334)/.test(l.co))
          .reduce((s, l) => s + l.amt, 0),
      ),
      truoc = truoc0 - daChia,
      nay = tong - truoc,
      vat = Math.max(0, -du(/^3331/, den) - Math.max(0, du(/^133/, den))),
      thue = rnd(vat + ve(/^333[^1]/)),
      no = rnd([/^331/, /^334/, /^335/, /^338/, /^341/, /^332/].reduce((s, t) => s + ve(t), 0)),
      tien = du(/^11/, den),
      K = KT.capital(),
      thieu = K.vdl ? Math.max(0, K.vdl - K.tot) : 0;
    const max = Math.max(0, Math.min(truoc, tong, tien - no - thue)),
      dk = [
        {
          t: 'Có lãi các năm trước chưa chia',
          ok: truoc > 0,
          ct:
            truoc > 0 ? 'Còn ' + f(truoc) : truoc < 0 ? 'Đang lỗ lũy kế ' + f(-truoc) + ', phải bù hết lỗ trước' : 'Chưa có lãi năm trước',
        },
        {
          t: 'Năm nay không lỗ đến mức ăn hết phần đó',
          ok: tong > 0,
          ct:
            (nay < 0 ? 'Năm nay đang lỗ ' + f(-nay) : 'Năm nay đang lãi ' + (f(nay) || '0') + ', chỉ chia được sau khi quyết toán') +
            '. Lũy kế ' +
            (tong < 0 ? 'lỗ ' : 'lãi ') +
            (f(Math.abs(tong)) || '0'),
        },
        { t: 'Đã nộp đủ thuế', ok: thue < 1, ct: thue ? 'Sổ còn phải nộp ' + f(thue) : 'Sổ không còn nợ thuế' },
        {
          t: 'Chia xong vẫn trả đủ nợ đến hạn',
          ok: tien - no - thue > 0,
          ct: 'Tiền ' + (f(tien) || '0') + ', nợ phải trả ' + (f(no + thue) || '0'),
        },
        { t: 'Vốn điều lệ đã góp đủ', ok: thieu < 1, ct: thieu ? 'Còn thiếu ' + f(thieu) : 'Đã góp đủ hoặc chưa khai vốn điều lệ' },
      ];
    return { y, den, tong, truoc, nay, thue, no, tien, thieu, dk, max, duoc: dk.slice(0, 4).every(x => x.ok) && max > 0, lo: tong < 0 };
  };
  /** ai được chia, bao nhiêu, thuế TNCN. Chủ là cá nhân của công ty một thành viên không chịu thuế khoản này */
  CS.chia = v => {
    const L = CS.nguoi(),
      mot = /^(mtv_cn|dntn)$/.test(co().loaiDN || ''),
      t = L.reduce((s, x) => s + num(x.gop), 0);
    let con = rnd(v);
    const co1 = L.filter(x => x.gop > 0);
    return L.map(x => {
      if (!(x.gop > 0) || !t)
        return {
          x,
          duoc: false,
          st: 0,
          thue: 0,
          vi: x.gopVon
            ? 'Chưa góp vốn nên chưa được chia'
            : 'Không góp vốn vào công ty, chỉ được khai là người kiểm soát hoặc sở hữu gián tiếp',
        };
      const st = x === co1[co1.length - 1] ? con : rnd((v * x.gop) / t);
      con -= st;
      const thue = x.toChuc || mot ? 0 : rnd(st * 0.05);
      return {
        x,
        duoc: true,
        tl: x.gop / t,
        st,
        thue,
        vi: x.toChuc
          ? 'Tổ chức nhận lợi nhuận sau thuế, không khấu trừ TNCN'
          : mot
            ? 'Chủ công ty một thành viên là cá nhân, không chịu thuế TNCN khoản này'
            : 'Khấu trừ thuế TNCN 5%',
      };
    });
  };
  CS.ghiChia = (v, ng, ds) => {
    const y = +ng.slice(0, 4),
      ct = KT.imp.ctMaker()('PP', y),
      p = tk('3388', '338'),
      ln = tk('4211', '421'),
      J = (dg, no, c, st, dt) => S().journal.push({ id: KT.newId(), ct, ng, dg, no, co: c, st, dt });
    ds.filter(r => r.duoc && r.st > 0).forEach(r => {
      J('Chia lợi nhuận cho ' + r.x.ten, ln, p, r.st, r.x.id);
      if (r.thue) J('Khấu trừ thuế TNCN 5% lợi nhuận được chia – ' + r.x.ten, p, tk('3335', '333'), r.thue, r.x.id);
    });
    return ct;
  };

  /* ================= 4. MẪU GIẤY TỜ ================= */
  const { v, cham, tien, GD, NL, quyetDinh } = MAU.d,
    chu = (o, x) => (o ? '☒ ' : '☐ ') + x;
  Object.assign(MAU.M, {
    ds_cshhl: {
      t: 'Danh sách chủ sở hữu hưởng lợi',
      nhom: 'Vốn',
      qh: 1,
      so2: 'CSHHL',
      than: () => {
        const R = CS.xet();
        return [
          '~Nội dung theo Điều 17, Điều 18 Nghị định 168/2025/NĐ-CP, sửa đổi bởi Nghị định 296/2026/NĐ-CP. Khi nộp thì chép sang Mẫu số 10, Phụ lục I Thông tư 121/2026/TT-BTC.',
          {
            cot: [
              'STT',
              'Họ và tên',
              'Ngày sinh',
              'Số định danh cá nhân, hộ chiếu',
              'Quốc tịch',
              'Địa chỉ liên lạc',
              'Tỷ lệ trực tiếp',
              'Tỷ lệ gián tiếp',
              'Căn cứ xác định',
            ],
            dong: R.ds
              .filter(x => x.huong)
              .map((x, i) => [
                String(i + 1),
                x.ten,
                x.sinh ? D.fmt(D.parse(x.sinh)) || x.sinh : '',
                x.cccd || '',
                x.qt || 'Việt Nam',
                x.dc || '',
                KT.fq(num(x.tt)) + '%',
                KT.fq(num(x.gt)) + '%' + (x.qua ? ' qua ' + x.qua : ''),
                x.vi,
              ]),
          },
          '<b>Đã xem xét và xác định không phải chủ sở hữu hưởng lợi:</b>',
          {
            cot: ['Họ tên, tên tổ chức', 'Lý do'],
            dong: R.ds
              .filter(x => !x.huong)
              .map(x => [x.ten, x.vi])
              .concat(R.ds.every(x => x.huong) ? [['Không có', '']] : []),
          },
        ];
      },
      ky: [NL, ['Người đại diện theo pháp luật', 'gd']],
    },
    qd_chia_ln: {
      t: 'Quyết định chia lợi nhuận',
      nhom: 'Vốn',
      qh: 1,
      so2: 'QĐ',
      than: x => {
        const R = x.chia || CS.chia(num(x.st)),
          n = CS.loiNhuan(+(x.ng || D.today()).slice(0, 4));
        return quyetDinh(x, {
          ai: 'CHỦ SỞ HỮU, HỘI ĐỒNG THÀNH VIÊN',
          cu: ['báo cáo tài chính năm trước đã được thông qua'],
          dieu: [
            [
              'Số tiền chia',
              'Chia lợi nhuận sau thuế của các năm trước, tổng số ' + tien(num(x.st)) + '.',
              {
                cot: ['STT', 'Người nhận', 'Tỷ lệ', 'Được chia', 'Thuế TNCN', 'Thực nhận'],
                dong: R.filter(r => r.duoc).map((r, i) => [
                  String(i + 1),
                  r.x.ten,
                  KT.fq(Math.round(r.tl * 1e4) / 100) + '%',
                  r.st,
                  r.thue,
                  r.st - r.thue,
                ]),
              },
            ],
            [
              'Điều kiện chia',
              'Trước khi chia, lợi nhuận các năm trước còn ' +
                v(f(n.truoc)) +
                '. Công ty đã nộp thuế, và sau khi chia vẫn trả đủ các khoản nợ, nghĩa vụ tài sản đến hạn.',
            ],
            ['Cách trả', 'Trả bằng ' + cham(20) + ', trước ngày ' + cham(14) + '. Chia sai điều kiện thì người nhận phải hoàn trả.'],
          ],
        });
      },
      ky: [NL, ['Chủ sở hữu, Chủ tịch hội đồng thành viên', 'gd']],
    },
    qd_ky_luat: {
      t: 'Quyết định xử lý kỷ luật lao động',
      nhom: 'Người lao động',
      qh: 1,
      so2: 'QĐ',
      than: x =>
        quyetDinh(x, {
          cu: [
            'Bộ luật Lao động số 45/2019/QH14, Điều 122 đến Điều 127',
            'nội quy lao động của công ty',
            'biên bản họp xử lý kỷ luật ngày ' + cham(14),
          ],
          dieu: [
            [
              'Người bị xử lý, hình thức',
              'Xử lý kỷ luật ông, bà ' + v(x.ten) + ', chức danh ' + v(x.cd) + '.',
              'Hình thức: ' +
                [
                  ['kl_kt', 'Khiển trách'],
                  ['kl_kd', 'Kéo dài thời hạn nâng lương không quá 6 tháng'],
                  ['kl_cc', 'Cách chức'],
                  ['kl_st', 'Sa thải'],
                ]
                  .map(q => chu(x.loai === q[0], q[1]))
                  .join('&nbsp;&nbsp; '),
            ],
            ['Hành vi vi phạm', v(x.dg, 80) + ', xảy ra ngày ' + cham(14) + ', theo điều ' + cham(8) + ' nội quy lao động.'],
            [
              'Tiền lương, thiệt hại',
              'Không phạt tiền, không cắt lương thay việc xử lý kỷ luật. Thiệt hại về tài sản nếu có thì xử lý bằng biên bản bồi thường riêng.',
            ],
            ['Khiếu nại', 'Người lao động có quyền khiếu nại trong thời hạn luật định.'],
          ],
        }),
      ky: [['Người lao động', ''], GD],
    },
    pl_hdld: {
      t: 'Phụ lục hợp đồng lao động',
      nhom: 'Người lao động',
      qh: 1,
      so2: 'PLHĐ',
      than: x => {
        const e = LG.muc(S().employees.find(q => q.code === x.ma || q.name === x.ten) || {}, String(x.tu || D.today()).slice(0, 7)),
          k = x.khoan || [];
        return [
          ['Người sử dụng lao động', v(co().name) + ', đại diện ' + v(co().giamDoc)],
          ['Người lao động', v(e.name || x.ten) + ', số định danh ' + v(e.cccd, 20)],
          'Hai bên sửa đổi, bổ sung hợp đồng lao động số ' + cham(14) + ' ngày ' + cham(14) + ' như sau:',
          '<b>Điều 1. Lương và phụ cấp lương</b> (tính đóng bảo hiểm): lương chính ' +
            v(f(num(e.luongCB))) +
            ' đồng một tháng' +
            k
              .filter(q => q.bh)
              .map(q => '; ' + E(q.ten.toLowerCase()) + ' ' + H.khoanChu(q))
              .join('') +
            '.',
          '<b>Điều 2. Các khoản phúc lợi, hỗ trợ</b> (mục riêng, không phải lương, không tính đóng bảo hiểm):',
          {
            cot: ['Khoản', 'Mức', 'Điều kiện được hưởng'],
            dong: k.filter(q => !q.bh).length
              ? k
                  .filter(q => !q.bh)
                  .map(q => [q.ten, H.khoanChu(q), q.cach === 'ngay' ? 'Có mặt làm việc trong ngày; nghỉ phép, lễ không tính' : ''])
              : [
                  ['Tiền ăn giữa ca', '', ''],
                  ['Hỗ trợ xăng xe', '', ''],
                  ['Hỗ trợ điện thoại', '', ''],
                ],
          },
          '<b>Điều 3.</b> Phụ lục có hiệu lực từ ngày ' +
            (x.tu ? v(D.fmt(x.tu)) : cham(14)) +
            ', là một phần của hợp đồng, lập thành 02 bản.',
        ];
      },
      ky: [['Người lao động', ''], GD],
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
