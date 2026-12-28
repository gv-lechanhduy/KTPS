// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== CHỐT KỲ: đủ bút toán, đúng bút toán, đủ thuế phí, đủ giấy tờ · tên dùng riêng có đuôi 34 =====
   A.citQuarter   trích thuế TNDN tạm tính từng quý (Nợ 8211 / Có 3334)
   KT.nghiaVu     từng khoản thuế, phí của tháng: phải tính bao nhiêu, sổ đã ghi bao nhiêu, còn phải nộp, hạn nộp
   KT.dauHieu     khoản thuế, phí có dấu hiệu phát sinh mà sổ chưa có, chờ người dùng xác nhận
   KT.thuChot     chạy thử bút toán cuối kỳ trên bản nháp để xem trước
   KT.kemTuDong   giấy tờ kèm theo của bút toán phần mềm tự lập */
(function (G) {
  'use strict';
  const KT = G.KT,
    D = KT.d,
    S = () => KT.S,
    A = KT.auto,
    T = KT.tax,
    H = KT.hr,
    f = KT.f,
    num = KT.num,
    rnd = KT.rnd,
    nz = KT.imp.norm;
  const hkd = y => KT.cheDo(+y) === '152',
    tkCo = (a, b) => (KT.acc.has(a) ? a : b),
    st = x => String(x || '');
  const CHAM_NOP = 0.0003; // 0,03% một ngày: Luật Quản lý thuế 108/2025/QH15, Luật BHXH 41/2024/QH15
  const NHA_THAU_TU = '2026-07-01'; // Điều 43 Nghị định 252/2026/NĐ-CP

  /* ================= 1. TRÍCH THUẾ TNDN TỪNG QUÝ ================= */
  /** chi phí thuế TNDN hiện hành đã ghi từ đầu năm đến ngày d, không kể bút toán có nhãn bo */
  const cpThue = (y, d, bo) =>
    KT.compute().lines.reduce(
      (s, l) =>
        l.close || (bo && l.tag === bo) || l.date < y + '-01-01' || l.date > d
          ? s
          : s + l.amt * (/^821(1|$)/.test(l.no) - /^821(1|$)/.test(l.co)),
      0,
    );
  A.citQuarter = key => {
    const tag = A.tagOf('tndnq', key),
      m = /^(\d{4})-Q([1-3])$/.exec(key);
    if (!m || hkd(m[1])) return { tag, lines: [] };
    const c = T.cit(+m[1]).q[+m[2] - 1],
      st0 = rnd(c.cum - cpThue(+m[1], c.to, tag)),
      ky = 'quý ' + m[2] + '/' + m[1];
    /* chỉ ghi phần còn thiếu; đã trích cao hơn thì để đến cuối năm mới điều chỉnh một lần */
    return {
      tag,
      lines:
        st0 > 0
          ? [{ ct: 'KT' + m[1].slice(2) + 'Q' + m[2] + '-TNDN', ng: c.to, no: '8211', co: '3334', st: st0, dg: 'Thuế TNDN tạm tính ' + ky }]
          : [],
    };
  };
  A.citExpense.boc((tiep, y) => (hkd(y) ? { tag: A.tagOf('tndn', String(y)), lines: [] } : tiep(y)));

  /* ================= 2. NỘP THUẾ, BẢO HIỂM: đúng tài khoản nào ================= */
  /* [nhận theo diễn giải, tài khoản Nợ được chấp nhận, tài khoản đúng, tên, loại chứng từ] */
  const DICH = [
    [/cham nop|cham dong|tien phat|phat (vi pham|hanh chinh|thue)/, /^(811|33[389])/, '811', 'tiền phạt, chậm nộp', 'x_phat'],
    [
      /(gtgt|gia tri gia tang|vat).*nhap khau|nhap khau.*(gtgt|gia tri gia tang|vat)/,
      /^(3331|133)/,
      '33312',
      'thuế GTGT hàng nhập khẩu',
      'nop_thue',
    ],
    [/nha thau/, /^333/, '3338', 'thuế nhà thầu', 'nop_thue'],
    [/gtgt|gia tri gia tang|(^| )vat( |$)/, /^(3331|133)/, '33311', 'thuế GTGT', 'nop_thue'],
    [/tndn|thu nhap doanh nghiep/, /^3334/, '3334', 'thuế TNDN', 'nop_thue'],
    [/tncn|thu nhap ca nhan/, /^3335/, '3335', 'thuế TNCN', 'nop_thue'],
    [/thue (xuat|nhap) khau/, /^333/, '3333', 'thuế xuất, nhập khẩu', 'nop_thue'],
    [/mon bai/, /^(333|642)/, '3338', 'lệ phí môn bài', 'nop_thue'],
    [/cong doan|kpcd/, /^3382/, '3382', 'kinh phí công đoàn', 'nop_bh'],
    [/bhxh|bao hiem xa hoi|bhyt|bhtn|bao hiem bat buoc/, /^(338[346]|334|1388)/, '3383', 'bảo hiểm bắt buộc', 'nop_bh'],
  ];
  const NOP = /(^| )(nop|ntdt|nsnn|trich nop|(?<!hop )dong|tra tien)( |$)/;
  /** dòng chi tiền nộp thuế, bảo hiểm: trả về quy tắc khớp, không phải thì null */
  KT.dichNop = l => {
    if (!l || l.tag || !/^11/.test(st(l.co))) return null;
    const t = nz(st(l.dg));
    if (!NOP.test(t) || /dich vu|ke khai|khai thue|phan mem|tu van|ke toan|chu ky so/.test(t)) return null;
    const h = DICH.filter(x => x[0].test(t));
    return h.find(x => x[1].test(st(l.no))) || h[0] || null;
  }; // một lần nộp gồm nhiều khoản: đúng một khoản là được
  KT.nvClassify.boc((tiep, l) => {
    const id = tiep();
    if (!/^(mua_dvkhd|chi_phi|mua_cp)$/.test(id)) return id;
    const d = KT.dichNop(l);
    return d ? d[4] : id;
  });

  /* ================= 3. THUẾ NHÀ THẦU: mua của nhà cung cấp nước ngoài ================= */
  const cung = l => S().journal.filter(x => (l.ct ? x.ct === l.ct && D.parse(x.ng) === D.parse(l.ng) : x === l));
  const daBo = k => ((S().soql || {}).bo34 || {})[k];
  /** các khoản trả nhà cung cấp nước ngoài mà sổ chưa có thuế nhà thầu */
  KT.nhaThau34 = (a, b) => {
    const J = S().journal,
      thue = l => /^3338/.test(st(l.co)) && !l.tag,
      tm = new Set(J.filter(l => thue(l) && !l.n34 && /nha thau/.test(nz(st(l.dg)))).map(l => st(D.parse(l.ng)).slice(0, 7)));
    return J.filter(l => {
      const d = D.parse(l.ng) || '';
      if (
        d < a ||
        d > b ||
        !num(l.st) ||
        !/^(6|154|241|242)/.test(st(l.no)) ||
        !/^(11|331|141|3388)/.test(st(l.co)) ||
        KT.nvClassify(l) !== 'x_qc_nn'
      )
        return false;
      if (d >= NHA_THAU_TU && !KT.ls.khauTru(d)) return false;
      const c = cung(l);
      return (
        !tm.has(d.slice(0, 7)) &&
        !c.some(x => /^133/.test(st(x.no)) && /^(11|331)/.test(st(x.co))) &&
        !c.some(thue) &&
        !daBo('nt|' + l.id) &&
        !J.some(x => x.n34 === l.id)
      );
    });
  };
  /** dòng thuế nhà thầu cho một khoản đã trả, giá chưa gồm thuế */
  KT.thueNhaThau = l =>
    KT.tpl('nha_thau')
      .build(
        Object.assign(
          { ng: D.parse(l.ng), dt: l.dt || '', tien: num(l.st), gia: 'net', tk: l.no, tt: l.co, hd: '', dg: l.dg },
          KT.nt.cua(l),
        ),
      )
      .slice(1)
      .map(x => Object.assign(x, { ct: l.ct || '', n34: l.id, ng: D.parse(l.ng) }));

  /* ================= 3b. HẠN ĐÓNG VÀ SỐ ĐÃ ĐÓNG BẢO HIỂM ================= */
  /** từ kỳ tháng 7/2025 hạn đóng là ngày cuối tháng sau (Điều 34 khoản 4 Luật BHXH 41/2024/QH15), trước đó là ngày cuối tháng */
  T.hanBH = ym => D.nextWorkday(D.eom(ym >= '2025-07' ? D.addMonths(ym, 1) : ym));
  let nop = {};
  /** số đã đóng cho tháng ym: tiền đóng trừ dần vào tháng cũ nhất trước. k: 'bh' bảo hiểm, 'cd' kinh phí công đoàn */
  T.daNopBH = (k, ym) => {
    if (nop.v !== KT.version || nop.S !== S()) nop = { v: KT.version, S: S(), bh: {}, cd: {}, con: {}, den: {} };
    const L = KT.compute();
    if (!L.first || ym < L.first.slice(0, 7)) return 0;
    const tks = k === 'cd' ? ['3382'] : ['3383', '3384', '3386'];
    if (nop.con[k] === undefined) {
      nop.con[k] = tks.reduce(
        (s, t) => s + L.mov(t, L.first, '2999-12-31', { counter: '11', only: 'N' }).n + L.bal(t, D.addDays(L.first, -1)),
        0,
      );
      nop.den[k] = L.first.slice(0, 7);
    }
    for (; nop.den[k] <= ym; nop.den[k] = D.addMonths(nop.den[k], 1)) {
      const b = H.bhMonth(nop.den[k]),
        v = (k === 'cd' ? b.kpcd : b.total) || 0,
        t = Math.max(0, Math.min(v, nop.con[k]));
      nop[k][nop.den[k]] = t;
      nop.con[k] -= t;
    }
    return nop[k][ym] || 0;
  };

  /* ================= 4. BẢNG NGHĨA VỤ THUẾ, PHÍ CỦA THÁNG ================= */
  /** số ghi Có tài khoản trong khoảng ngày, trừ phần ghi Nợ không phải nộp tiền */
  const phaiTra = (tk, a, b, loc) =>
    KT.compute().lines.reduce(
      (s, l) =>
        l.date < a || l.date > b || (loc && !loc(l))
          ? s
          : s + (l.co.startsWith(tk) && !/^11/.test(l.no) ? l.amt : 0) - (l.no.startsWith(tk) && !/^11/.test(l.co) ? l.amt : 0),
      0,
    );
  const conNo = (tks, d) => tks.reduce((s, t) => s - KT.compute().bal(t, d), 0);
  KT.nghiaVu = ym => {
    const a = D.bom(ym),
      b = D.eom(ym),
      y = ym.slice(0, 4),
      m = +ym.slice(5),
      out = [],
      chua = [],
      c = S().company;
    if (hkd(y)) return { rows: [], chua: [], hkd: 1 };
    const them = (k, t, ky, tks, tinh, so, han, go, vi, giay) => {
      const lech = tinh == null ? 0 : rnd(so - tinh);
      out.push({
        k,
        t,
        ky,
        tk: tks.join(', '),
        tinh: tinh == null ? null : rnd(tinh),
        so: rnd(so),
        lech,
        con: rnd(conNo(tks, b)),
        han,
        go,
        vi: vi || '',
        giay,
        tt: tinh == null ? 'ro' : Math.abs(lech) <= 1 ? 'du' : lech < 0 ? 'thieu' : 'thua',
      });
    };
    const per = T.periods(c.kyGTGT, a, b)[0];
    if (per.to !== b) chua.push('GTGT khai theo quý, chốt ở tháng ' + per.to.slice(5, 7));
    else {
      const r = T.vatSeries(KT.compute().last > b ? KT.compute().last : b).find(x => x.per.key === per.key);
      if (r)
        them(
          'gtgt',
          r.truc ? 'Thuế GTGT trực tiếp trên doanh thu' : 'Thuế GTGT',
          per.label,
          ['3331'],
          r.v[40] + KT.dd.thueRieng(per.key),
          phaiTra('3331', per.from, b),
          T.deadline(c.kyGTGT, per),
          'gtgt',
          r.v[43] > 0 ? 'Không phải nộp, còn được khấu trừ chuyển kỳ sau ' + f(r.v[43]) : '',
          ['Tờ khai thuế GTGT ' + (r.truc ? '04' : '01') + '/GTGT', 'Giấy nộp tiền vào ngân sách nhà nước'],
        );
    }
    const bh = H.bhMonth(ym, H.tinh),
      pit = H.pitPeriod(a, b, undefined, H.tinh),
      tn = T.periodsTN(a, b)[0],
      BH = ['3383', '3384', '3386'],
      ghi = l => /^(6|154|241|242|334)/.test(l.no);
    const soBH = BH.reduce((s, t) => s + phaiTra(t, a, b, ghi), 0),
      soTN = phaiTra('3335', a, b, l => /^334/.test(l.no)),
      soCD = phaiTra('3382', a, b, ghi);
    const ns = S().employees.length || pit.n,
      chuaKhai = 'Chưa khai nhân viên nên không có số để so';
    if (pit.withheld || soTN)
      them(
        'tncn',
        'Thuế TNCN khấu trừ từ lương, thù lao',
        'Tháng ' + m,
        ['3335'],
        ns ? pit.withheld : null,
        soTN,
        T.deadlineTN(tn),
        'tncn',
        ns ? '' : chuaKhai,
        ['Bảng tính thuế TNCN', 'Tờ khai 05/KK-TNCN', 'Giấy nộp tiền vào ngân sách nhà nước'],
      );
    if (bh.total || soBH)
      them('bh', 'BHXH, BHYT, BHTN', 'Tháng ' + m, BH, ns ? bh.total : null, soBH, T.hanBH(ym), 'bhxh', ns ? '' : chuaKhai, [
        'Bảng thanh toán lương',
        'Thông báo đóng BHXH (C12-TS)',
        'Ủy nhiệm chi, giấy báo Nợ',
      ]);
    if (bh.kpcd || soCD)
      them(
        'kpcd',
        'Kinh phí công đoàn 2%',
        'Tháng ' + m,
        ['3382'],
        ns ? bh.kpcd : null,
        soCD,
        D.nextWorkday(D.eom(D.addMonths(ym, 1))),
        'bhxh',
        ns ? '' : chuaKhai,
        ['Bảng tính kinh phí công đoàn', 'Ủy nhiệm chi, giấy báo Nợ'],
      );
    if (m % 3) chua.push('TNDN tạm tính theo quý, chốt ở tháng ' + String(Math.ceil(m / 3) * 3).padStart(2, '0'));
    else {
      const ct = T.cit(+y),
        q = ct.q[m / 3 - 1],
        cuoi = m === 12;
      them(
        'tndn',
        'Thuế TNDN',
        (cuoi ? 'Cả năm ' : 'Lũy kế đến quý ' + m / 3 + '/') + y,
        ['3334'],
        cuoi ? ct.v.C12 : q.cum,
        cpThue(+y, b, ''),
        q.deadline,
        'tndn',
        ct.v.mien3 || (q.cum === 0 && q.taxable > 0)
          ? 'Đang được miễn thuế'
          : q.taxable <= 0
            ? 'Chưa có thu nhập tính thuế'
            : 'Bốn quý phải tạm nộp ít nhất 80% số thuế cả năm',
        ['Bảng tính thuế TNDN tạm nộp quý', 'Giấy nộp tiền vào ngân sách nhà nước'],
      );
      const r = out[out.length - 1];
      if (!cuoi && r.tt === 'thua') {
        r.tt = 'du';
        r.lech = 0;
        r.vi = 'Đã trích cao hơn số lũy kế, cuối năm điều chỉnh một lần';
      }
    }
    const nt = phaiTra('3338', a, b, l => !l.tag),
      kyNT = KT.nt.ky(ym);
    if (kyNT.rows.length && kyNT.soV + kyNT.soC)
      // khoản chưa ghi thuế thì hỏi ở phần cần xác nhận, không báo hai lần
      them(
        'nt',
        'Thuế nhà thầu nước ngoài',
        'Tháng ' + m,
        ['3338'],
        kyNT.v + kyNT.c,
        kyNT.soV + kyNT.soC,
        kyNT.han,
        'nhathau',
        kyNT.lan ? 'Chỉ trả một lần trong tháng: khai trong 10 ngày kể từ ngày trả' : 'Trả nhiều lần trong tháng: khai một tờ cho cả tháng',
        ['Bảng tính thuế nhà thầu', 'Tờ khai thuế nhà thầu', 'Giấy nộp tiền vào ngân sách nhà nước'],
      );
    else if (nt > 0 && !kyNT.rows.length)
      out.push({
        k: 'nt',
        t: 'Lệ phí, thuế khác',
        ky: 'Tháng ' + m,
        tk: '3338',
        tinh: null,
        so: nt,
        lech: 0,
        con: rnd(conNo(['3338'], b)),
        han: D.nextWorkday(D.addMonths(ym, 1) + '-20'),
        go: 'lich',
        vi: 'Khoản ghi ở 3338 không phải thuế nhà thầu',
        giay: ['Thông báo nộp tiền của cơ quan thuế', 'Giấy nộp tiền vào ngân sách nhà nước'],
        tt: 'ro',
      });
    return { rows: out, chua };
  };

  /* ================= 5. KHOẢN CÓ DẤU HIỆU PHÁT SINH ================= */
  /* nhận theo diễn giải, tên hàng: [mã, tên, lọc dòng, chữ, tài khoản Có phải thấy, giải thích, TK Nợ, TK Có] */
  const DAU = [
    [
      'truocba',
      'Lệ phí trước bạ',
      l => /^211/.test(l.no),
      /o to|xe (may|tai|con|hoi|ban tai)|nha dat|quyen su dung dat/,
      /^333[89]/,
      'Xe, nhà đất phải nộp lệ phí trước bạ khi đăng ký. Lệ phí này cộng vào nguyên giá tài sản.',
      '211',
      '3339',
    ],
    [
      'nhapkhau',
      'Thuế nhập khẩu, GTGT hàng nhập khẩu',
      l => /^(15|211|242)/.test(l.no),
      /nhap khau/,
      /^333(3|12)/,
      'Hàng nhập khẩu thường có thuế nhập khẩu và thuế GTGT theo tờ khai hải quan.',
      '156',
      '3333',
    ],
    [
      'ttdb',
      'Thuế tiêu thụ đặc biệt',
      l => /^511/.test(l.co),
      /(^| )(ruou|bia|thuoc la|xi ga|xang|karaoke|massage|mat xa|golf|vang ma|bai la|vu truong|casino|du thuyen)( |$)/,
      /^3332/,
      'Chỉ nơi sản xuất, nhập khẩu hoặc kinh doanh dịch vụ này phải nộp. Mua trong nước rồi bán lại thì không.',
      '511',
      '3332',
    ],
    [
      'bvmt',
      'Thuế bảo vệ môi trường',
      l => /^511/.test(l.co),
      /(^| )(xang|dau (diesel|hoa|nhon|mazut)|than da|tui (ni long|nilon|nylon)|hcfc|thuoc (diet co|tru moi))( |$)/,
      /^33381/,
      'Chỉ nơi sản xuất, nhập khẩu phải nộp. Mua trong nước rồi bán lại thì không.',
      '511',
      '33381',
    ],
    [
      'tainguyen',
      'Thuế tài nguyên',
      l => /^(511|15|62)/.test(l.co) || /^(62|154)/.test(l.no),
      /khai thac (cat|da|dat|soi|khoang|nuoc|quang|go)|nuoc ngam|mo da|mo cat/,
      /^3336/,
      'Khai thác cát, đá, đất, nước, khoáng sản thì khai thuế tài nguyên hằng tháng.',
      '6278',
      '3336',
    ],
  ];
  KT.dauHieu = ym => {
    const a = D.bom(ym),
      b = D.eom(ym),
      y = ym.slice(0, 4),
      m = +ym.slice(5),
      L = KT.compute(),
      W = L.lines.filter(l => l.date >= a && l.date <= b),
      out = [],
      c = S().company,
      ten = l => nz(st(l.dg) + ' ' + ((S().items.find(i => i.code === l.vt) || {}).name || ''));
    const them = o => {
      if (!daBo(o.k)) out.push(o);
    };
    KT.nhaThau34(a, b).forEach(l => {
      const ls = KT.thueNhaThau(l),
        t = ls.reduce((s, x) => s + x.st, 0);
      them({
        k: 'nt|' + l.id,
        t: 'Thuế nhà thầu: ' + st(l.dg).slice(0, 60),
        st: t,
        lines: ls,
        han: D.nextWorkday(D.addMonths(ym, 1) + '-20'),
        mau: 't:nha_thau',
        vi:
          b >= NHA_THAU_TU
            ? 'Từ 01/07/2026, công ty khai GTGT khấu trừ phải khấu trừ, nộp thay khi mua dịch vụ số của nước ngoài, kể cả khi họ đã đăng ký thuế ở Việt Nam. Mua qua đại lý trong nước có hóa đơn GTGT thì không phải nộp.'
            : 'Trước 01/07/2026 chỉ phải nộp thay khi nhà cung cấp chưa tự khai, nộp thuế ở Việt Nam.',
        ghiChu:
          'Tính GTGT ' +
          KT.nt.cua(l).rg +
          '%, TNDN ' +
          KT.nt.cua(l).rt +
          '% trên số trả ' +
          f(l.st) +
          ' chưa gồm thuế. Loại dịch vụ khác thì sửa ở màn Thuế nhà thầu. GTGT chỉ khấu trừ khi có giấy nộp tiền. Phần TNDN công ty chịu thay chỉ được trừ nếu hợp đồng ghi giá chưa gồm thuế này.',
      });
    });
    DAU.forEach(([k, t, loc, rx, co, vi, no, tk]) => {
      const h = W.filter(l => !l.tag && loc(l) && rx.test(ten(l)) && !/thue|le phi|sua|bao (duong|hiem)/.test(nz(st(l.dg))));
      if (!h.length || L.lines.some(l => co.test(l.co) && l.date >= a && l.date <= D.eom(D.addMonths(ym, 1)))) return;
      them({
        k: k + '|' + ym,
        t,
        vi,
        ghiChu: 'Thấy ở: ' + st(h[0].dg).slice(0, 80) + (h.length > 1 ? ' và ' + (h.length - 1) + ' dòng khác' : ''),
        st: null,
        lines: [{ ng: b, no: tkCo(no === '211' ? h[0].no : no, no.slice(0, 3)), co: tkCo(tk, '3338'), st: '', dg: t }],
      });
    });
    W.filter(l => !l.tag && /^635/.test(l.no) && /^(11|3388|335)/.test(l.co) && /lai/.test(nz(st(l.dg)))).forEach(l => {
      const p = S().partners.find(x => x.code === l.pt),
        t = nz((p ? p.name : '') + ' ' + st(l.dg));
      if (
        !p ||
        /ngan hang|bank|cong ty|tnhh|co phan|quy tin dung|tai chinh/.test(t) ||
        p.type === 'NH' ||
        L.lines.some(x => /^3335/.test(x.co) && x.pt === l.pt && x.date >= a && x.date <= b)
      )
        return;
      them({
        k: 'lai|' + l.id,
        t: 'Thuế TNCN 5% trên lãi vay trả ' + p.name,
        st: rnd(l.amt * 0.05),
        vi: 'Trả lãi cho cá nhân thì khấu trừ 5% trước khi trả.',
        ghiChu: 'Đã trả đủ mà chưa giữ lại thì đòi người nhận, hoặc công ty chịu thay (khoản chịu thay không được trừ).',
        lines: [
          {
            ng: l.date,
            no: tkCo('1388', '138'),
            co: '3335',
            st: rnd(l.amt * 0.05),
            dt: l.pt,
            dg: 'Thuế TNCN 5% lãi vay phải thu lại của ' + p.name,
          },
        ],
      });
    });
    const luong = W.some(l => !l.tag && (/^334/.test(l.no) || /^334/.test(l.co)));
    if (luong && !S().employees.length)
      them({
        k: 'nv|' + y,
        t: 'Bảo hiểm, công đoàn, thuế TNCN của người lao động',
        st: null,
        vi: 'Có trả lương nhưng chưa khai nhân viên, nên phần mềm chưa tính được các khoản này.',
        go: 'dm_nv',
        nut: 'Khai nhân viên',
      });
    if (c.kpcd === '0' && H.bhMonth(ym).total)
      them({
        k: 'kpcd|' + y,
        t: 'Kinh phí công đoàn 2%',
        st: null,
        vi: 'Công ty có đóng bảo hiểm nhưng đang tắt trích kinh phí công đoàn. Khoản này bắt buộc kể cả khi chưa có công đoàn cơ sở.',
        go: 'bhxh',
        nut: 'Mở bảo hiểm để bật',
      });
    if (m >= 7 && !L.lines.some(l => l.date.slice(0, 4) === y && /thien tai/.test(nz(st(l.dg))))) {
      let ts = 0;
      try {
        ts = KT.rep.b01(+y - 1 + '-12-31').cur[280] || 0;
      } catch (e) {
        ts = 0;
      }
      if (ts > 0) {
        const v = KT.quyThienTai({ ng: b, ts }).cty;
        them({
          k: 'pctt|' + y,
          t: 'Quỹ phòng, chống thiên tai ' + y,
          st: v,
          han: m < 8 ? y + '-07-31' : y + '-11-30',
          mau: 't:quy_pctt',
          vi: 'Doanh nghiệp đóng 0,02% tổng tài sản cuối năm trước, từ 500 nghìn đến 100 triệu. Nộp một nửa trước 31/7, phần còn lại trước 30/11.',
          ghiChu: 'Tính trên tài sản cuối năm trước ' + f(ts) + '. Phần người lao động đóng thì dùng mẫu “Quỹ phòng, chống thiên tai”.',
          lines: [{ ng: b, no: tkCo('6425', '642'), co: tkCo('3388', '338'), st: v, dg: 'Quỹ phòng, chống thiên tai năm ' + y }],
        });
      }
    }
    if (
      m === 10 &&
      S().assets.some(x => /^(2111|213)/.test(st(x.nhom)) || /nha xuong|quyen su dung dat|van phong/.test(nz(x.name))) &&
      !L.lines.some(l => l.date.slice(0, 4) === y && /^3337/.test(l.co))
    )
      them({
        k: 'dat|' + y,
        t: 'Thuế đất phi nông nghiệp, tiền thuê đất',
        st: null,
        vi: 'Công ty có nhà, đất: kiểm tra thông báo nộp thuế đất, tiền thuê đất trong năm.',
        lines: [{ ng: b, no: tkCo('6425', '642'), co: '3337', st: '', dg: 'Thuế đất, tiền thuê đất năm ' + y }],
      });
    return out;
  };

  /** ước tiền chậm nộp đến hôm nay, chỉ tính phần sổ còn đang nợ; khoản nợ được coi là của kỳ gần nhất trước */
  KT.chamNop34 = () => {
    const L = KT.compute(),
      nay = D.today();
    if (!L.first || hkd(nay.slice(0, 4))) return [];
    const TK = { GTGT: ['3331'], TNCN: ['3335'], TNDN: ['3334'], BHXH: ['3383', '3384', '3386'] },
      moc = L.last > nay ? L.last : nay,
      con = {};
    Object.keys(TK).forEach(k => {
      con[k] = Math.max(0, conNo(TK[k], moc));
    });
    return T.calendar(+L.first.slice(0, 4), +nay.slice(0, 4))
      .filter(
        i =>
          TK[i.type] &&
          !/^(kpcd|qttncn|tndnqt)/.test(i.key) &&
          i.amount > 0 &&
          i.deadline < nay &&
          !(i.type === 'BHXH' && i.key.slice(-7) > L.last.slice(0, 7)),
      )
      .reverse()
      .map(i => {
        const v = Math.min(con[i.type], i.amount);
        con[i.type] -= v;
        const n = D.diff(i.deadline, nay) - (i.type === 'BHXH' ? 0 : 1); // thuế: đến ngày liền trước ngày nộp
        return { key: i.key, t: i.name, han: i.deadline, no: v, ngay: n, tien: rnd(v * CHAM_NOP * n) };
      })
      .filter(x => x.no > 1);
  };

  /* ================= 6. SOÁT THÊM: bút toán thiếu, bút toán sai ================= */
  const DINH_KY = [
    ['Tiền điện', /tien dien|dien luc|evn/],
    ['Tiền nước', /tien nuoc|cap nuoc/],
    ['Internet, điện thoại', /internet|cuoc (vien thong|dien thoai|mang)|dien thoai co dinh|cap quang/],
    ['Thuê nhà, văn phòng', /thue (nha|van phong|mat bang|kho|cua hang)|tien nha/],
    ['Lãi vay', /lai vay/],
    ['Dịch vụ kế toán', /(dich vu|phi) ke toan/],
  ];
  /** một dòng có thuộc khoản định kỳ này không; ten là tên khoản ở DINH_KY */
  KT.dinhKy = ten => {
    const k = DINH_KY.find(x => x[0] === ten);
    return k ? l => /^(6|154|241|242|331|335)/.test(l.no) && k[1].test(nz(st(l.dg))) : null;
  };
  const TRUOC = /thue|tien nha|bao hiem|phan mem|ten mien|hosting|may chu|bao tri|goi |cuoc|internet|ke toan/;
  /** số tháng trả trước đọc từ diễn giải, 0 nếu không phải */
  const thangTruoc = t => {
    if (/bao hanh|thue (gtgt|tndn|tncn)/.test(t) || !TRUOC.test(t)) return 0;
    const m = /(?<!thang )(?:^| )(\d{1,2}) thang( |$)/.exec(t);
    return m ? +m[1] : /(^| )(1|mot|tron|ca) nam( |$)/.test(t) ? 12 : 0;
  };
  const soat = () => {
    const L = KT.compute(),
      out = [],
      add = (sev, code, group, msg, fix, l, x) =>
        out.push(
          Object.assign({ sev, code, group, msg, fix, id: l ? l.id : '', ct: l ? l.ct || '' : '', date: l ? l.ng : '', go: '' }, x || {}),
        );
    if (!L.first) return out;
    const thang = L.first.slice(0, 7),
      cuoi = L.last.slice(0, 7),
      mm = x => x.slice(5) + '/' + x.slice(0, 4),
      co = DINH_KY.map(() => new Set()),
      nho = new Map(),
      chu = d => {
        let t = nho.get(d);
        if (t === undefined) nho.set(d, (t = nz(st(d))));
        return t;
      };
    L.lines.forEach(l => {
      if (!/^(6|154|241|242|331|335)/.test(l.no)) return;
      const t = chu(l.dg);
      DINH_KY.forEach((k, i) => {
        if (k[1].test(t)) co[i].add(l.date.slice(0, 7));
      });
    });
    for (let x = D.addMonths(thang, 3); x <= cuoi; x = D.addMonths(x, 1))
      DINH_KY.forEach((k, i) => {
        if (!co[i].has(x) && [1, 2, 3].every(n => co[i].has(D.addMonths(x, -n))))
          add(
            'info',
            'T11',
            'Thiếu bút toán',
            'Tháng ' + mm(x) + ' chưa thấy ' + k[0].charAt(0).toLowerCase() + k[0].slice(1) + ', trong khi ba tháng liền trước đều có.',
            'Tìm hóa đơn tháng này. Đã dùng dịch vụ mà chưa có hóa đơn thì trích trước: Nợ chi phí / Có 335.',
            null,
            { date: D.eom(x), tag: k[0] + x, go: 'lap' },
          );
      });
    const no341 = -L.bal('341', L.last);
    if (no341 > 1 && !L.lines.some(l => /^(635|241)/.test(l.no) && l.date.slice(0, 4) === cuoi.slice(0, 4) && /lai/.test(chu(l.dg))))
      add(
        'info',
        'T12',
        'Thiếu bút toán',
        'Đang nợ vay ' + f(no341) + ' nhưng cả năm ' + cuoi.slice(0, 4) + ' chưa ghi lãi vay.',
        'Hợp đồng có lãi thì hằng tháng ghi Nợ 635 / Có 335 hoặc 112. Vay không lãi thì giữ hợp đồng ghi rõ lãi suất 0%.',
        null,
        { date: L.last, go: 'lap' },
      );
    try {
      KT.ls.taiSan().forEach(d =>
        add(
          'warn',
          'T13',
          'Thiếu bút toán',
          '“' +
            st(d.dg).slice(0, 60) +
            '” ' +
            f(d.st) +
            ' ghi vào ' +
            d.no +
            ' nhưng chưa khai để ' +
            (d.ts ? 'tính khấu hao' : 'phân bổ') +
            ', nên chi phí hằng tháng đang thiếu.',
          'Khai số tháng sử dụng, phần mềm tự tính từng tháng.',
          S().journal.find(l => l.id === d.id),
          { thang: d.thang },
        ),
      );
    } catch (e) {
      console.error(e);
    }
    S().journal.forEach(l => {
      if (l.tag || !num(l.st)) return;
      const no = st(l.no),
        d = KT.dichNop(l);
      if (d && !d[1].test(no) && /^(6|8|333|338|421|242|334)/.test(no) && !(d[2] === '811' && /^6/.test(no)))
        add(
          'warn',
          'D41',
          'Định khoản',
          'Nộp ' + d[3] + ' ' + f(l.st) + ' nhưng ghi Nợ ' + no + '. Đúng là Nợ ' + tkCo(d[2], d[2].slice(0, 4)) + '.',
          /^(6|8)/.test(no)
            ? 'Tiền nộp thuế, bảo hiểm trả khoản đã trích, không phải chi phí mới. Ghi vào chi phí thì chi phí bị tính hai lần.'
            : 'Nộp khoản nào thì ghi giảm đúng tài khoản của khoản đó, nếu không khoản này báo thừa, khoản kia báo thiếu.',
          l,
          { dung: tkCo(d[2], d[2].slice(0, 4)) },
        );
      else if (/^6(27|4[12])/.test(no) && /^(11|331)/.test(st(l.co)) && num(l.st) >= 1e6) {
        const n = thangTruoc(chu(l.dg));
        if (n > 1 && n <= 60)
          add(
            num(l.st) >= 1e7 ? 'warn' : 'info',
            'D42',
            'Định khoản',
            '“' + st(l.dg).slice(0, 60) + '” ' + f(l.st) + ' trả cho ' + n + ' tháng nhưng ghi hết vào chi phí một lần.',
            'Khoản trả trước nhiều tháng ghi 242 rồi phân bổ đều từng tháng.',
            l,
            { thang: n },
          );
      }
    });
    return out;
  };
  KT.soat.push(out => {
    let x = [];
    try {
      x = soat();
    } catch (e) {
      console.error(e);
    }
    const d = new Set(x.filter(i => i.code === 'D41').map(i => i.id));
    if (d.size) out = out.filter(i => !(d.has(i.id) && /^(D21|T07)$/.test(i.code)));
    const nn = i => {
      const j = i.code === 'T07' && i.id && S().journal.find(l => l.id === i.id);
      return j && KT.nvClassify(j) === 'x_qc_nn';
    }; // mua của nước ngoài: hỏi thuế nhà thầu, không hỏi tách GTGT
    return out.filter(i => !nn(i)).concat(x);
  });
  KT.fix.propose.boc((tiep, i) => {
    const j = i.id && /^(D4[12]|T13)$/.test(i.code) ? S().journal.find(x => x.id === i.id) : null;
    if (!j) return tiep(i);
    if (i.code === 'D41')
      return {
        key: 'D41|' + i.id,
        desc: 'Đổi Nợ ' + j.no + ' thành Nợ ' + i.dung + '.',
        fields: [{ k: 'no', label: 'TK Nợ', value: i.dung, list: 'fx-acc', w: 80 }],
        apply: v => {
          const a = st(v.no).trim();
          if (!KT.acc.has(a)) return 'TK chưa có trong hệ thống';
          j.no = a;
          return '';
        },
      };
    const truong = [{ k: 'thang', label: 'Số tháng', value: String(i.thang), w: 60 }],
      doc = v => {
        const n = Math.round(num(v.thang));
        return n > 0 && n <= 600 ? n : 0;
      };
    if (i.code === 'T13')
      return {
        key: 'T13|' + i.id,
        desc: 'Khai vào danh mục, tính từ ngày ' + D.fmt(D.parse(j.ng)) + '.',
        fields: truong,
        apply: v => {
          const n = doc(v);
          if (!n) return 'Số tháng chưa đúng';
          KT.ls.ghiTaiSan([{ id: i.id, thang: n }]);
          return '';
        },
      };
    return {
      key: 'D42|' + i.id,
      desc: 'Chuyển sang 242 và phân bổ đều.',
      fields: truong,
      apply: v => {
        const n = doc(v);
        if (!n) return 'Số tháng chưa đúng';
        const cp = j.no;
        j.no = '242';
        KT.ls.ghiTaiSan([{ id: i.id, thang: n, cp }]);
        return '';
      },
    };
  });

  /* ================= 7. GIẤY TỜ CỦA BÚT TOÁN TỰ LẬP ================= */
  const PKT = ['Phiếu kế toán', 1],
    KEM = {
      bl: [
        ['Bảng chấm công', 1],
        ['Bảng thanh toán lương', 1],
        ['Phiếu lương từng người, gửi cho người lao động', 1],
        ['Bảng tính thuế TNCN', 0],
      ],
      kh: [['Bảng tính khấu hao TSCĐ', 1]],
      pb: [['Bảng phân bổ chi phí chờ phân bổ', 1]],
      dc: [['Bảng tính chi phí trích trước', 1]],
      sx: [['Bảng tính giá vốn, giá thành', 1]],
      gv: [['Bảng tính giá vốn, giá thành', 1]],
      gtgt: [
        ['Tờ khai thuế GTGT 01/GTGT', 1],
        ['Thông báo tiếp nhận tờ khai của cơ quan thuế', 1],
      ],
      tndnq: [['Bảng tính thuế TNDN tạm nộp quý', 1]],
      tndn: [
        ['Tờ khai quyết toán thuế TNDN 03/TNDN', 1],
        ['Thông báo tiếp nhận tờ khai của cơ quan thuế', 1],
      ],
      kc: [PKT],
      cn: [PKT],
    };
  /* tên việc, vì sao phần mềm ghi, màn hình để sửa số gốc */
  const VIEC = {
    bl: ['Lương, bảo hiểm, thuế TNCN của tháng', 'Tính từ bảng lương và chấm công của tháng.', 'luong'],
    kh: ['Trích khấu hao', 'Tính từ danh mục tài sản cố định.', 'dm_ts'],
    pb: ['Phân bổ chi phí trả trước', 'Chia đều chi phí chờ phân bổ (TK 242) cho từng tháng.', 'pb'],
    sx: ['Tập hợp chi phí, tính giá thành', 'Gom chi phí sản xuất, dịch vụ vào 154 rồi chuyển vào thành phẩm hoặc giá vốn.', 'don'],
    gv: ['Giá vốn hàng bán trong kỳ', 'Tính theo hàng tồn đầu kỳ, hàng mua và hàng còn lại.', 'lamso'],
    gtgt: ['Thuế GTGT cuối kỳ', 'Bù trừ thuế đầu vào với thuế đầu ra theo tờ khai của kỳ.', 'gtgt'],
    tndnq: ['Thuế TNDN tạm nộp quý', 'Tính trên lãi lũy kế đến cuối quý.', 'tndn'],
    tndn: ['Chi phí thuế TNDN của năm', 'Lấy từ tờ khai quyết toán thuế TNDN.', 'tndn'],
    kc: ['Kết chuyển cuối kỳ', 'Chuyển doanh thu, chi phí sang 911 để tính lãi, lỗ của kỳ.', 'tudong'],
    cn: ['Kết chuyển lãi, lỗ sang năm trước', 'Lãi, lỗ năm nay chuyển thành lãi, lỗ năm trước.', 'tudong'],
  };
  const chua = (l, x) =>
    KT.nvDocs(KT.nvClassify(Object.assign({ hd: 'x', thue: '10', dg: '' }, x)) || (x.co === '331' ? 'mua_cp' : 'ban_hang'));
  /** việc của một dòng phần mềm tự ghi: { loai, ten, vi, noi, giay: [{ t, r }] }; dòng tự nhập trả null */
  KT.viecTuDong = l => {
    const k = (/^auto-(\w+):/.exec((l && l.tag) || '') || [])[1];
    if (!k) return null;
    const no = String(l.no || ''),
      c = String(l.co || ''),
      ng = D.parse(l.ng) || l.date || D.today(),
      V = (loai, ten, vi, noi, giay) => ({ loai, ten, vi, noi, giay });
    if (k === 'dc') {
      if (/^Hoàn nhập/.test(l.dg || ''))
        return V(
          'hoan',
          'Hoàn nhập khoản đã tạm ghi',
          'Tháng trước đã khóa sổ nên phần mềm ghi giảm ở tháng này, để doanh thu, chi phí không bị ghi hai lần khi hóa đơn về.',
          'hoadon',
          [
            { t: 'Phiếu kế toán', r: true },
            { t: /^331/.test(no) ? 'Hóa đơn mua vào' : 'Hóa đơn bán ra đã phát hành', r: true },
          ],
        );
      if (/^131/.test(no) && /^(511|3331)/.test(c)) {
        const dt = /^511/.test(c) ? c : (S().journal.find(x => x.tag === l.tag && x.ct === l.ct && /^511/.test(x.co)) || {}).co || '5111';
        return V('ban', 'Đã thu tiền, chưa xuất hóa đơn', '', '', chua(l, { no: '131', co: dt }));
      }
      if (/^331/.test(c)) return V('mua', 'Đã trả tiền, chưa nhận hóa đơn', '', '', chua(l, { no, co: '331', dg: l.dg }));
      if (/^632/.test(no))
        return V('gvu', 'Giá vốn ước tính', 'Chưa có mã hàng và số lượng nên lấy bằng hàng mua trong tháng.', 'lamso', [
          { t: 'Bảng tính giá vốn, giá thành', r: true },
          { t: 'Phiếu xuất kho', r: false },
        ]);
      return V(
        'trich',
        'Ghi chi phí còn thiếu',
        'Đã chi tiền nhưng sổ chưa có chi phí, nên ghi thêm trước khi kết chuyển lãi lỗ.',
        'tudong',
        KEM.dc.map(([t, r]) => ({ t, r: !!r })),
      );
    }
    if (!KEM[k] || !VIEC[k]) return null;
    return V(
      k,
      ...VIEC[k],
      KEM[k].map(([t, r]) => ({ t: k === 'gtgt' && T.trucTiep(ng) ? t.replace('01/GTGT', '04/GTGT') : t, r: !!r })),
    );
  };
  /** giấy tờ kèm theo của một chứng từ tự ghi, gộp theo bản chất từng dòng */
  KT.kemTuDong = lines => {
    const m = [];
    lines.forEach(l => {
      const v = KT.viecTuDong(l);
      (v ? v.giay : []).forEach(d => {
        const cu = m.find(x => x.t === d.t);
        if (!cu) m.push({ t: d.t, r: d.r, ok: false });
        else cu.r = cu.r || d.r;
      });
    });
    return m.length ? m : null;
  };

  /* ================= 8. CHẠY THỬ BÚT TOÁN CUỐI KỲ ================= */
  let nho = {};
  /** các bút toán sẽ được ghi nếu chốt đến hết tháng ym, và bảng nghĩa vụ sau khi ghi. Không đổi sổ thật */
  KT.thuChot = ym => {
    if (nho.v === KT.version && nho.ym === ym && nho.S === S()) return nho.r;
    const S0 = S(),
      j0 = S0.journal,
      giu = ['touch', 'snapshot'].map(k => [k, KT[k]]);
    let r = { but: [], nv: { rows: [], chua: [] } };
    S0.journal = j0.slice();
    KT.touch = () => {
      KT.version++;
      KT._cache = null;
    };
    KT.snapshot = () => {};
    try {
      const d = hkd(ym.slice(0, 4)) ? [] : KT.autoRunAll(ym);
      r = { but: d.map(x => ({ kind: x.kind, key: x.key, lab: x.lab, lines: A.lines(A.tagOf(x.kind, x.key)) })), nv: KT.nghiaVu(ym) };
    } catch (e) {
      console.error(e);
    } finally {
      S0.journal = j0;
      giu.forEach(([k, g]) => {
        KT[k] = g;
      });
      KT.version++;
      KT._cache = null;
    }
    nho = { v: KT.version, ym, S: S0, r };
    return r;
  };
})(window);
