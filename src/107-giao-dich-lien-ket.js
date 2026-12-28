// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== GIAO DỊCH LIÊN KẾT: bên liên kết, giao dịch đọc từ Sổ PS, miễn trừ, khống chế lãi vay, Phụ lục I · tên dùng riêng có đuôi 107 =====
   Căn cứ Nghị định 255/2026/NĐ-CP, áp dụng từ kỳ tính thuế TNDN 2026: Điều 5 (quan hệ liên kết), Điều 16 (lãi vay), Điều 18 (kê khai), Điều 20 (miễn).
   Đối tượng: p.lk chữ cái hình thức liên kết, p.lkQG nước cư trú, p.lkTS '0' cùng thuế suất và không ưu đãi, '1' khác.
   Dòng Sổ PS: j.lkl loại giao dịch người dùng chọn lại. Mỗi năm: S.filings['gdlk:NĂM'] = { apa, dl: { 'ban:1.2': giá trị độc lập }, chuyen: { năm: lãi vay chưa trừ } } */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    T = KT.tax,
    F2 = KT.forms2,
    E = KT.esc,
    S = () => KT.S,
    f = KT.f,
    num = KT.num,
    rnd = KT.rnd,
    nz = KT.imp.norm,
    F = n => f(n) || '0',
    LK = (KT.lk = {});
  const MUC = { lai: 0.3, soNam: 5, dtNho: 50e9, gdNho: 30e9, dtVua: 500e9, bien: { TM: 0.05, SX: 0.1, GC: 0.15 }, vay: 0.1 },
    CU = { dtVua: 200e9 }, // kỳ tính thuế trước 2026 còn theo Nghị định 132/2020/NĐ-CP
    muc = y => Object.assign({}, MUC, +y < 2026 && CU, (S().legal || {}).lienKet),
    vanBan = y => (+y < 2026 ? '132/2020/NĐ-CP' : '255/2026/NĐ-CP');
  LK.HT = [
    ['A', 'Nắm từ 25% vốn góp của bên kia, trực tiếp hoặc gián tiếp'],
    ['B', 'Hai bên cùng bị một bên thứ ba nắm từ 25% vốn góp'],
    ['C', 'Là cổ đông lớn nhất, nắm từ 10% cổ phần'],
    ['D', 'Cho vay, bảo lãnh từ 25% vốn chủ và trên 50% nợ trung, dài hạn'],
    ['Đ', 'Cử trên 50% ban điều hành, hoặc một người có quyền quyết định'],
    ['E', 'Hai bên cùng do một bên thứ ba cử trên 50% ban điều hành'],
    ['G', 'Do người cùng gia đình điều hành hoặc kiểm soát'],
    ['H', 'Trụ sở chính và cơ sở thường trú'],
    ['I', 'Cùng chịu sự kiểm soát của một cá nhân'],
    ['K', 'Một bên thực tế điều hành, kiểm soát, quyết định bên kia'],
    ['L', 'Người điều hành, chủ: chuyển nhượng từ 25% vốn, hoặc vay, mượn từ 10% vốn góp'],
    ['M', 'Tổ chức tín dụng với công ty con, công ty liên kết'],
  ];
  LK.LOAI = [
    ['1.1', 'Hàng hóa hình thành tài sản cố định'],
    ['1.2', 'Hàng hóa không hình thành tài sản cố định'],
    ['2.1', 'Nghiên cứu, phát triển'],
    ['2.2', 'Quảng cáo, tiếp thị'],
    ['2.3', 'Quản lý, tư vấn, đào tạo'],
    ['2.4.1', 'Phí bản quyền'],
    ['2.4.2', 'Lãi vay'],
    ['2.5', 'Dịch vụ khác'],
  ];
  const luu = y => S().filings['gdlk:' + y] || {},
    moiNguoi = () => S().partners.concat(S().employees),
    la = (a, ...t) => t.some(x => String(a || '').startsWith(x)),
    cua = l => [l.pt, l.dn, l.dc].filter(Boolean),
    LAI = /\blai (tien )?(vay|no vay|khoan vay|muon|ngan hang)|tien lai|tra lai/,
    LAI_GUI = /lai (tien )?(gui|cho vay|so du|khong ky han|ngan hang)|tra lai so du|tien lai/;
  LK.ds = () => moiNguoi().filter(p => p.lk);
  const ngoai = p => !!p.lkQG && !/^(vn|viet nam)$/.test(nz(p.lkQG));

  /* ================= 1. ĐỌC GIAO DỊCH TỪ SỔ ================= */
  /** dòng l với bên liên kết là gì: { ben: 'ban'|'mua'|'vay', loai } hoặc null. Trả công nợ, thuế GTGT, lương không phải giao dịch */
  const xep = l => {
    const t = nz(l.dg),
      j = l.src || {},
      dv = () =>
        /ban quyen|nhuong quyen/.test(t)
          ? '2.4.1'
          : /quang cao|tiep thi|marketing/.test(t)
            ? '2.2'
            : /nghien cuu|phat trien san pham/.test(t)
              ? '2.1'
              : /tu van|quan ly|dao tao/.test(t)
                ? '2.3'
                : '2.5';
    const r =
      la(l.co, '334') || la(l.no, '334', '133', '911') || la(l.co, '333', '911')
        ? null
        : la(l.co, '5111', '5112') || (l.co === '511' && l.vt)
          ? { ben: 'ban', loai: '1.2' }
          : la(l.co, '511')
            ? { ben: 'ban', loai: dv() }
            : la(l.co, '515') && LAI_GUI.test(t)
              ? { ben: 'ban', loai: '2.4.2' }
              : la(l.co, '711') && /thanh ly|nhuong ban/.test(t)
                ? { ben: 'ban', loai: '1.1' }
                : la(l.no, '521')
                  ? { ben: 'ban', loai: '1.2', am: 1 }
                  : la(l.no, '635') && (LAI.test(t) || la(l.no, '6351'))
                    ? { ben: 'mua', loai: '2.4.2' }
                    : !la(l.co, '331', '11', '3388', '335', '141')
                      ? null
                      : la(l.no, '211', '212', '213', '241')
                        ? { ben: 'mua', loai: '1.1' }
                        : la(l.no, '151', '152', '153', '155', '156', '157')
                          ? { ben: 'mua', loai: '1.2' }
                          : la(l.no, '154', '242', '621', '622', '623', '627', '632', '641', '642', '811')
                            ? { ben: 'mua', loai: dv() }
                            : null;
    if (r && j.lkl) r.loai = j.lkl;
    if (r) return r.loai === 'khong' ? null : r;
    return (la(l.co, '341', '3388') && la(l.no, '11')) || (la(l.no, '128', '1388') && la(l.co, '11'))
      ? { ben: 'vay', loai: la(l.co, '341', '3388') ? 'di' : 'cho' }
      : null;
  };
  LK.nam = KT.nhoTheo(y => {
    const [a, b] = D.yRange(+y),
      ma = new Set(LK.ds().map(p => p.code)),
      hang = LK.LOAI.map(([k, t]) => ({ k, t, ban: 0, mua: 0, dong: [] })),
      theo = new Map(),
      vay = [];
    if (ma.size)
      KT.compute().lines.forEach(l => {
        if (l.date < a || l.date > b) return;
        const p = cua(l).find(c => ma.has(c)),
          x = p && xep(l);
        if (!x) return;
        if (x.ben === 'vay') return vay.push({ l, p, loai: x.loai });
        const h = hang.find(q => q.k === x.loai) || hang[hang.length - 1],
          v = x.am ? -l.amt : l.amt,
          t = theo.get(p) || theo.set(p, { ban: 0, mua: 0 }).get(p);
        h[x.ben] += v;
        h.dong.push({ l, p, ben: x.ben, v });
        t[x.ben] += v;
      });
    const L = luu(y),
      dl = (k, ben, v) => {
        const d = (L.dl || {})[ben + ':' + k];
        return d === undefined || d === '' ? v : num(d);
      },
      daSo = (k, ben) => !['', undefined].includes((L.dl || {})[ben + ':' + k]);
    hang.forEach(h => {
      h.banDL = dl(h.k, 'ban', h.ban);
      h.muaDL = dl(h.k, 'mua', h.mua);
      /* chưa so với giá độc lập thì tờ khai để trống, không coi giá ghi sổ là giá độc lập */
      h.banSo = daSo(h.k, 'ban');
      h.muaSo = daSo(h.k, 'mua');
    });
    return {
      y: +y,
      hang,
      theo,
      vay,
      tong: hang.reduce((s, h) => s + h.ban + h.mua, 0),
      tang: hang.reduce((s, h) => s + Math.max(0, h.banDL - h.ban) + Math.max(0, h.mua - h.muaDL), 0),
      co: hang.some(h => h.dong.length) || vay.length > 0,
    };
  });

  /* ================= 2. MIỄN KÊ KHAI, MIỄN LẬP HỒ SƠ ================= */
  LK.mien = y => {
    const N = LK.nam(y),
      P = LK.ds(),
      M = muc(y),
      [a, b] = D.yRange(+y),
      c = KT.rep.b02(a, b).cur,
      dt = T.dtNam(a, b),
      thuan = num(c[10]),
      ln = num(c[20]) - num(c[25]) - num(c[26]),
      bien = thuan > 0 ? ln / thuan : 0,
      nganh = { SX: 'SX' }[S().company.loaiHinh] || 'TM',
      kq = (k, t) => ({ k, t, dt, bien, tong: N.tong });
    if (!P.length || !N.co) return kq('', 'Không có giao dịch liên kết trong năm, không phải kê khai.');
    if (P.every(p => !ngoai(p) && p.lkTS === '0'))
      return kq(
        '1',
        'Miễn kê khai mục III, IV và miễn lập hồ sơ: mọi bên liên kết đều trong nước, cùng thuế suất, không bên nào được ưu đãi. Vẫn nộp Phụ lục I với mục I, II.',
      );
    if (dt < M.dtNho && N.tong < M.gdNho)
      return kq(
        '2a',
        'Miễn lập hồ sơ: doanh thu ' +
          F(dt) +
          ' dưới ' +
          F(M.dtNho) +
          ' và giao dịch liên kết ' +
          F(N.tong) +
          ' dưới ' +
          F(M.gdNho) +
          '. Vẫn kê khai đủ Phụ lục I.',
      );
    if (luu(y).apa) return kq('2b', 'Miễn lập hồ sơ: đã ký thỏa thuận trước về phương pháp xác định giá và nộp báo cáo hằng năm.');
    if (!N.hang.find(h => h.k === '2.4.1').dong.length && dt < M.dtVua && bien >= M.bien[nganh])
      return kq(
        '2c',
        'Miễn lập hồ sơ: doanh thu dưới ' +
          F(M.dtVua) +
          ', không có tài sản vô hình, tỷ suất lợi nhuận thuần ' +
          KT.pct(bien, 1) +
          ' từ ' +
          KT.pct(M.bien[nganh], 0) +
          ' trở lên.',
      );
    return kq(
      'phai',
      'Phải lập đủ hồ sơ xác định giá (Phụ lục I, II, III) trước ngày nộp quyết toán thuế TNDN; cơ quan thuế yêu cầu thì cung cấp trong 30 ngày làm việc.',
    );
  };

  /* ================= 3. KHỐNG CHẾ LÃI VAY ================= */
  /** chi phí lãi vay ròng chỉ được trừ đến 30% của (lợi nhuận thuần + lãi vay − lãi tiền gửi, cho vay + khấu hao); phần vượt chuyển sang 5 năm sau */
  LK.lai = KT.nhoTheo(y => {
    y = +y;
    const [a, b] = D.yRange(y),
      M = muc(y),
      L = KT.compute().lines.filter(l => l.date >= a && l.date <= b && !la(l.no, '911') && !la(l.co, '911')),
      cong = (ds, g) => rnd(ds.reduce((s, l) => s + g(l), 0));
    const on = LK.nam(y).co,
      lai = cong(
        L,
        l =>
          (la(l.no, '635') && (la(l.no, '6351') || LAI.test(nz(l.dg))) ? l.amt : 0) -
          (la(l.co, '635') && (la(l.co, '6351') || LAI.test(nz(l.dg))) ? l.amt : 0),
      ),
      gui = cong(L, l => (la(l.co, '515') && LAI_GUI.test(nz(l.dg)) ? l.amt : 0)),
      kh = cong(L, l => (la(l.co, '214') && !la(l.no, '21') ? l.amt : 0)),
      ln = num(KT.rep.b02(a, b).cur[30]),
      goc = ln + lai - gui + kh,
      rong = Math.max(0, lai - gui),
      tran = Math.max(0, rnd(goc * M.lai)),
      khongTru = on ? Math.max(0, rong - tran) : 0;
    /* phần lãi vay các năm trước còn được chuyển: năm nào có trong sổ thì tự tính, không thì lấy số người dùng khai */
    const khai = luu(y).chuyen || {},
      dau = (KT.compute().first || '9999').slice(0, 4),
      truoc = [];
    for (let t = y - M.soNam; t < y; t++) {
      let con = 0;
      if (khai[t] !== undefined && khai[t] !== '') con = num(khai[t]);
      else if (String(t) >= dau) {
        con = LK.lai(t).khongTru;
        for (let k = t + 1; k < y; k++) if (String(k) >= dau) con -= (LK.lai(k).dung.find(x => x.nam === t) || { v: 0 }).v;
      }
      truoc.push({ nam: t, con: Math.max(0, con), tay: khai[t] !== undefined && khai[t] !== '' });
    }
    let cho = on ? Math.max(0, tran - rong) : 0;
    const dung = truoc
      .filter(x => x.con > 0)
      .map(x => {
        const v = Math.min(cho, x.con);
        cho -= v;
        return { nam: x.nam, v };
      })
      .filter(x => x.v > 0);
    return {
      on,
      lai,
      gui,
      kh,
      ln,
      goc,
      rong,
      tran,
      khongTru,
      truoc,
      dung,
      giam: dung.reduce((s, x) => s + x.v, 0),
      tyLe: goc > 0 ? rong / goc : 0,
    };
  });

  /* ================= 4. NGƯỜI CÓ THỂ LÀ BÊN LIÊN KẾT ================= */
  /** chủ, người điều hành cho công ty vay, mượn hoặc vay của công ty từ 10% vốn góp trong năm mà chưa đánh dấu */
  LK.doan = KT.nhoTheo(y => {
    const [a, b] = D.yRange(+y),
      von = Math.max(1, KT.capital().tot),
      gd = nz(S().company.giamDoc),
      ng = moiNguoi().filter(p => !p.lk && (p.type === 'CSH' || (gd && nz(p.name) === gd)));
    if (!ng.length || !KT.compute().first) return [];
    const m = new Map();
    KT.compute().lines.forEach(l => {
      if (l.date < a || l.date > b) return;
      const x = xep(l),
        p = x && x.ben === 'vay' && ng.find(q => cua(l).includes(q.code));
      if (!p) return;
      const o = m.get(p) || m.set(p, { p, v: 0, dong: [] }).get(p);
      o.v += l.amt;
      o.dong.push(l);
    });
    return [...m.values()].filter(o => o.v >= von * muc(y).vay).map(o => Object.assign(o, { von }));
  });

  /* ================= 5. QUYẾT TOÁN TNDN, CẢNH BÁO ================= */
  /** số đưa vào quyết toán: { tang: lãi vay không được trừ, gia: chênh lệch giá, giam: lãi vay năm trước được trừ năm nay } */
  LK.quyetToan = y => {
    if (!LK.ds().length) return { tang: 0, gia: 0, giam: 0 };
    const x = LK.lai(y);
    return { tang: x.khongTru, gia: LK.nam(y).tang, giam: x.giam };
  };
  KT.soat.push(out => {
    const L = KT.compute();
    if (!L.first) return;
    const them = (sev, code, msg, fix, x) =>
      out.push(Object.assign({ sev, code, group: 'Giao dịch liên kết', msg, fix, id: '', ct: '', date: '', go: 'gdlk' }, x));
    const nam = [...new Set([L.first.slice(0, 4), L.last.slice(0, 4)])];
    nam.forEach(y => {
      if (KT.cheDo(+y) === '152') return;
      LK.doan(y).forEach(o =>
        them(
          'info',
          'G01',
          o.p.name + ' vay, cho vay, cho mượn với công ty ' + F(o.v) + ' trong năm ' + y + ', từ 10% vốn góp trở lên.',
          'Chủ hoặc người điều hành vay, mượn từ 10% vốn góp là quan hệ liên kết (điểm l khoản 2 Điều 5 Nghị định 255/2026). Đánh dấu để kê khai Phụ lục I kèm quyết toán.',
          { date: y + '-12-31', lkp: o.p.code },
        ),
      );
      if (!LK.ds().length) return;
      const x = LK.lai(y);
      if (x.on && x.khongTru > 0)
        them(
          'warn',
          'G02',
          'Lãi vay năm ' + y + ' vượt mức được trừ ' + F(x.khongTru) + ' (mức 30% là ' + F(x.tran) + ').',
          'Phần vượt đã tự cộng vào quyết toán thuế TNDN và được chuyển sang trừ trong 5 năm sau.',
          { date: y + '-12-31' },
        );
    });
  });
  KT.fix.propose.boc((tiep, i) => {
    if (i.code !== 'G01') return tiep(i);
    return {
      key: 'G01|' + i.lkp,
      desc: 'Đánh dấu là bên liên kết, hình thức L.',
      fields: [],
      apply: () => {
        const p = moiNguoi().find(q => q.code === i.lkp);
        if (p) Object.assign(p, { lk: 'L', lkQG: p.lkQG || 'Việt Nam' });
        return '';
      },
    };
  });

  /* ================= 6. MÀN HÌNH ================= */
  const nam = () => +UI.P().to.slice(0, 4),
    r = v => '<td class="r">' + v + '</td>',
    ghi = g => {
      KT.snapshot();
      g();
      KT.touch(true);
      UI.render();
    },
    chon = (a, O, v) =>
      '<select ' +
      a +
      '>' +
      O.map(o => '<option value="' + E(o[0]) + '"' + (String(v || '') === o[0] ? ' selected' : '') + '>' + E(o[1]) + '</option>').join('') +
      '</select>';
  UI.route('gdlk', 'Giao dịch liên kết', 'Thuế', true, () => {
    const y = nam(),
      P = LK.ds(),
      N = LK.nam(y),
      m = LK.mien(y),
      x = LK.lai(y),
      doan = LK.doan(y),
      L = luu(y);
    const ben =
      '<section class="card"><h2>1. Ai là bên liên kết của công ty?</h2>' +
      doan
        .map(
          o =>
            '<div class="notice warn"><b>' +
            E(o.p.name) +
            '</b> vay, cho vay, cho mượn ' +
            F(o.v) +
            ', bằng ' +
            KT.pct(o.v / o.von, 0) +
            ' vốn góp. Từ 10% là bên liên kết. <button class="btn sm" data-a="lk107them" data-m="' +
            E(o.p.code) +
            '" data-k="L">Đánh dấu</button></div>',
        )
        .join('') +
      (P.length
        ? '<div class="tw"><table class="t"><thead><tr><th>Tên</th><th>Quan hệ</th><th>Nước cư trú</th><th>Thuế suất TNDN</th><th class="r">Bán cho</th><th class="r">Mua của</th><th></th></tr></thead><tbody>' +
          P.map(p => {
            const t = N.theo.get(p.code) || { ban: 0, mua: 0 },
              o = k => 'data-c="lk107o" data-m="' + E(p.code) + '" data-k="' + k + '" aria-label="' + k + ' của ' + E(p.name) + '"';
            return (
              '<tr><td><b>' +
              E(p.name) +
              '</b><div class="muted small">' +
              E(p.code + (p.mst ? ', MST ' + p.mst : '')) +
              '</div></td><td>' +
              chon(
                o('lk') + ' style="max-width:240px"',
                LK.HT.map(h => [h[0], h[0] + '. ' + h[1]]),
                p.lk,
              ) +
              '</td><td><input ' +
              o('lkQG') +
              ' size="10" value="' +
              E(p.lkQG || 'Việt Nam') +
              '"></td><td>' +
              chon(
                o('lkTS'),
                [
                  ['', 'Chưa rõ'],
                  ['0', 'Cùng thuế suất, không ưu đãi'],
                  ['1', 'Khác, hoặc có ưu đãi'],
                ],
                p.lkTS,
              ) +
              '</td>' +
              r(F(t.ban)) +
              r(F(t.mua)) +
              '<td><button class="btn sm dng" data-a="lk107bo" data-m="' +
              E(p.code) +
              '" title="Không phải bên liên kết" aria-label="Bỏ ' +
              E(p.name) +
              '">✕</button></td></tr>'
            );
          }).join('') +
          '</tbody></table></div>'
        : '<p class="muted">Chưa đánh dấu ai. Công ty mẹ, công ty con, công ty cùng chủ, công ty của vợ chồng, anh em, và chủ cho công ty vay từ 10% vốn góp đều là bên liên kết.</p>') +
      '<div class="row"><input id="lk107p" list="dl-pt" placeholder="Mã hoặc tên đối tượng" aria-label="Bên liên kết cần thêm" style="width:260px"><button class="btn" data-a="lk107them">+ Thêm bên liên kết</button></div>' +
      UI.ps35.dls() +
      '</section>';
    if (!P.length) return dau(y, '') + ben;
    const gd =
      '<section class="card"><h2>2. Giao dịch trong năm, đọc từ Sổ PS</h2>' +
      (N.co
        ? '<div class="tw"><table class="t"><thead><tr><th>Loại giao dịch</th><th class="r">Bán cho bên liên kết</th><th class="r">Theo giá độc lập</th><th class="r">Mua của bên liên kết</th><th class="r">Theo giá độc lập</th></tr></thead><tbody>' +
          N.hang
            .filter(h => h.dong.length)
            .map(h => {
              const o = (b, v) =>
                h[b]
                  ? '<input class="num" inputmode="numeric" style="width:120px" data-c="lk107dl" data-k="' +
                    b +
                    ':' +
                    h.k +
                    '" value="' +
                    (h[b + 'So'] ? F(v) : '') +
                    '" placeholder="chưa so giá" aria-label="Giá độc lập ' +
                    E(h.t) +
                    '">'
                  : '';
              return (
                '<tr><td><b>' +
                E(h.k + ' ' + h.t) +
                '</b></td>' +
                r(h.ban ? F(h.ban) : '') +
                r(o('ban', h.banDL)) +
                r(h.mua ? F(h.mua) : '') +
                r(o('mua', h.muaDL)) +
                '</tr><tr class="r102"><td colspan="5">' +
                UI.vetDong('LK|' + y + '|' + h.k, h.dong.map(d => S().journal.find(j => j.id === d.l.id)).filter(Boolean), {
                  ten: 'giao dịch liên kết ' + h.t,
                }) +
                '</td></tr>'
              );
            })
            .join('') +
          '<tr class="tot"><td>Cộng ' +
          F(N.tong) +
          '</td>' +
          r(F(N.hang.reduce((s, h) => s + h.ban, 0))) +
          '<td></td>' +
          r(F(N.hang.reduce((s, h) => s + h.mua, 0))) +
          '<td></td></tr></tbody></table></div><p class="muted">Giá độc lập là giá mua bán với người ngoài trong điều kiện tương tự. Chưa so thì để trống, Phụ lục I cũng để trống. Bán thấp hơn hoặc mua cao hơn giá đó thì phần chênh được cộng vào thu nhập chịu thuế' +
          (N.tang ? ': <b>' + F(N.tang) + '</b>' : '') +
          '.</p>' +
          (N.vay.length
            ? '<p>Vay, cho vay, cho mượn tiền gốc: <b>' +
              F(N.vay.reduce((s, v) => s + v.l.amt, 0)) +
              '</b>, không tính vào giá trị giao dịch nhưng lãi vay bị khống chế ở mục 4.</p>'
            : '')
        : '<p class="muted">Năm ' + y + ' chưa có giao dịch nào với các bên này.</p>') +
      '</section>';
    const mien =
      '<section class="card"><h2>3. Phải làm hồ sơ gì?</h2><div class="notice ' +
      ({ phai: 'warn', '': '' }[m.k] === undefined ? 'ok' : { phai: 'warn', '': '' }[m.k]) +
      '">' +
      E(m.t) +
      '</div>' +
      (m.k !== '1' && P.some(p => !p.lkTS) && !P.some(p => ngoai(p) || p.lkTS === '1')
        ? '<p class="muted">Nếu mọi bên đều trong nước, cùng thuế suất và không ai được ưu đãi thì miễn kê khai cả mục III, IV: chọn ở cột Thuế suất TNDN phía trên.</p>'
        : '') +
      '<label class="chk25"><input type="checkbox" data-c="lk107apa"' +
      (L.apa ? ' checked' : '') +
      '> Đã ký thỏa thuận trước về phương pháp xác định giá (APA) và đã nộp báo cáo hằng năm</label></section>';
    const lai =
      '<section class="card"><h2>4. Lãi vay được trừ khi tính thuế</h2><table class="t"><tbody>' +
      [
        ['Lợi nhuận thuần từ hoạt động kinh doanh', x.ln],
        ['Cộng chi phí lãi vay', x.lai],
        ['Trừ lãi tiền gửi, lãi cho vay', -x.gui],
        ['Cộng khấu hao trong năm', x.kh],
        ['Cộng lại', x.goc, 1],
        ['Mức lãi vay được trừ, ' + KT.pct(muc(y).lai, 0), x.tran],
        ['Lãi vay sau khi trừ lãi tiền gửi, cho vay', x.rong],
        ['Không được trừ năm nay, chuyển sang năm sau', x.khongTru, 1],
      ]
        .map(q => '<tr class="' + (q[2] ? 'tot' : '') + '"><td>' + q[0] + '</td>' + r(F(q[1])) + '</tr>')
        .join('') +
      '</tbody></table><h3>Lãi vay các năm trước chưa được trừ</h3><table class="t"><thead><tr><th>Năm</th><th class="r">Còn được chuyển</th><th class="r">Trừ năm nay</th></tr></thead><tbody>' +
      x.truoc
        .map(
          q =>
            '<tr><td>' +
            q.nam +
            '</td><td class="r"><input class="num" inputmode="numeric" style="width:130px" data-c="lk107chuyen" data-k="' +
            q.nam +
            '" value="' +
            (q.con ? f(q.con) : '') +
            '" aria-label="Lãi vay chưa trừ năm ' +
            q.nam +
            '"></td>' +
            r(F((x.dung.find(d => d.nam === q.nam) || { v: 0 }).v)) +
            '</tr>',
        )
        .join('') +
      '</tbody></table><p class="muted">Các số này tự đưa vào tờ quyết toán 03/TNDN năm ' +
      y +
      ': không được trừ thì cộng vào mục điều chỉnh tăng, trừ bù năm trước thì vào mục điều chỉnh giảm.</p></section>';
    return dau(y, m.k ? '<button class="btn pri" data-a="lk107in">Xem và in Phụ lục I</button>' : '') + ben + gd + mien + lai;
  });
  const dau = (y, nut) =>
    '<div class="ph"><div><h1>Giao dịch liên kết năm ' +
    y +
    '</h1><div class="sub">Mua bán, vay mượn với công ty mẹ con, công ty cùng chủ, người nhà của chủ. Kê khai Phụ lục I nộp cùng quyết toán thuế TNDN.</div></div><span class="sp"></span>' +
    nut +
    '</div>';
  UI.act.lk107them = el => {
    const q = el.dataset.m || (document.getElementById('lk107p') || {}).value.trim(),
      p = q && (moiNguoi().find(x => x.code === q) || moiNguoi().find(x => nz(x.name) === nz(q)));
    if (!p) return UI.toast(q ? 'Không thấy “' + q + '” trong danh mục đối tượng' : 'Chọn đối tượng trước');
    ghi(() => Object.assign(p, { lk: el.dataset.k || p.lk || (p.type === 'CSH' ? 'L' : 'A'), lkQG: p.lkQG || 'Việt Nam' }));
  };
  UI.act.lk107bo = el =>
    ghi(() => {
      const p = moiNguoi().find(x => x.code === el.dataset.m);
      ['lk', 'lkQG', 'lkTS'].forEach(k => delete p[k]);
    });
  UI.chg.lk107o = el =>
    ghi(() => {
      moiNguoi().find(x => x.code === el.dataset.m)[el.dataset.k] = el.value.trim();
    });
  const datNam = g =>
    ghi(() => {
      const k = 'gdlk:' + nam();
      S().filings[k] = Object.assign({}, S().filings[k]);
      g(S().filings[k]);
    });
  UI.chg.lk107apa = el => datNam(o => (o.apa = el.checked ? 1 : 0));
  UI.chg.lk107dl = el => datNam(o => (o.dl = Object.assign({}, o.dl, { [el.dataset.k]: el.value.trim() === '' ? '' : num(el.value) })));
  UI.chg.lk107chuyen = el =>
    datNam(o => (o.chuyen = Object.assign({}, o.chuyen, { [el.dataset.k]: el.value.trim() === '' ? '' : num(el.value) })));

  /* ================= 7. PHỤ LỤC I ================= */
  const K = F2.khung;
  LK.phuLuc1 = y => {
    const c = S().company,
      N = LK.nam(y),
      m = LK.mien(y),
      x = LK.lai(y),
      P = LK.ds(),
      [a, b] = D.yRange(y),
      v = KT.rep.b02(a, b).cur,
      dau1 = q => (q ? 'x' : ''),
      gon = m.k === '1';
    const th = (t, w) => K.th(t, w),
      o = t => K.o(t == null ? '' : t),
      s = t => K.o(t ? F(t) : '', K.PH),
      giua = t => K.o(t, K.GI),
      dam = h => '<tr style="font-weight:700">' + h + '</tr>',
      dong = h => '<tr>' + h + '</tr>',
      tt = t => '<p style="margin:12px 0 4px"><b>' + t + '</b></p>';
    const dongGD = (stt, ten, L, dd) => {
      const q = k => L.reduce((t, h) => t + h[k], 0),
        ban = q('ban'),
        mua = q('mua'),
        so = (k, co) => L.some(h => h[k]) && L.every(h => !h[k] || h[co]),
        bd = so('ban', 'banSo') ? q('banDL') : null,
        md = so('mua', 'muaSo') ? q('muaDL') : null;
      return (dd ? dam : dong)(
        o(stt + ' ' + ten) +
          s(ban) +
          s(bd) +
          s(bd != null && bd - ban) +
          o('') +
          s(mua) +
          s(md) +
          s(md != null && mua - md) +
          o('') +
          s((bd == null ? 0 : Math.max(0, bd - ban)) + (md == null ? 0 : Math.max(0, mua - md))) +
          o('') +
          giua(luu(y).apa && !dd ? 'x' : ''),
      );
    };
    const h = k => N.hang.filter(q => q.k.startsWith(k)),
      theoBen = q =>
        [...new Set(q.dong.map(d => d.p))]
          .map(code => {
            const p = P.find(z => z.code === code),
              t = k => q.dong.filter(d => d.p === code && d.ben === k).reduce((u, d) => u + d.v, 0),
              ty = (k, dl) => (q[k] ? rnd((t(k) * q[dl]) / q[k]) : 0);
            return dongGD('', '– ' + E(p.name), [
              { ban: t('ban'), mua: t('mua'), banDL: ty('ban', 'banDL'), muaDL: ty('mua', 'muaDL'), banSo: q.banSo, muaSo: q.muaSo },
            ]);
          })
          .join('');
    const III = gon
      ? ''
      : tt('MỤC III. THÔNG TIN XÁC ĐỊNH GIÁ GIAO DỊCH LIÊN KẾT') +
        K.bang(
          th('Nội dung (1)') +
            th('Bán ra: giá trị ghi sổ (2)', 90) +
            th('Theo giá độc lập (3)', 90) +
            th('Chênh lệch (4)', 80) +
            th('Phương pháp (5)', 50) +
            th('Mua vào: giá trị ghi sổ (6)', 90) +
            th('Theo giá độc lập (7)', 90) +
            th('Chênh lệch (8)', 80) +
            th('Phương pháp (9)', 50) +
            th('Lợi nhuận tăng do xác định lại (10)', 90) +
            th('Thu hộ, chi hộ, phân bổ cho cơ sở thường trú (11)', 80) +
            th('Thuộc phạm vi APA (12)', 50),
          [
            dam(
              o('I. Tổng giao dịch từ hoạt động kinh doanh') +
                s(num(v[10])) +
                o('').repeat(3) +
                s(num(v[11]) + num(v[25]) + num(v[26])) +
                o('').repeat(6),
            ),
            dongGD('II.', 'Tổng giao dịch liên kết', N.hang, 1),
            dongGD('1.', 'Hàng hóa', h('1'), 1),
            ...h('1').map(q => dongGD(q.k, q.t, [q]) + theoBen(q)),
            dongGD('2.', 'Dịch vụ', h('2'), 1),
            ...h('2').map(q => dongGD(q.k, q.t, [q]) + theoBen(q)),
          ],
        );
    const xk = T.vatSeries
      ? KT.compute()
          .lines.filter(l => l.date >= a && l.date <= b && la(l.co, '511') && l.src && l.src.thue === '0')
          .reduce((t, l) => t + l.amt, 0)
      : 0;
    const IV = gon
      ? ''
      : tt('MỤC IV. KẾT QUẢ SẢN XUẤT, KINH DOANH SAU KHI XÁC ĐỊNH GIÁ GIAO DỊCH LIÊN KẾT') +
        K.bang(
          th('STT', 50) + th('Chỉ tiêu') + th('Giá trị', 150),
          [
            ['1', 'Doanh thu bán hàng và cung cấp dịch vụ', num(v[1])],
            ['', 'Trong đó: doanh thu xuất khẩu', xk],
            ['2', 'Các khoản giảm trừ doanh thu', num(v[2])],
            ['3', 'Doanh thu thuần', num(v[10])],
            ['4', 'Giá vốn hàng bán', num(v[11])],
            ['5', 'Lợi nhuận gộp', num(v[20])],
            ['6', 'Chi phí bán hàng', num(v[25])],
            ['7', 'Chi phí quản lý doanh nghiệp', num(v[26])],
            ['8', 'Doanh thu hoạt động tài chính', num(v[21])],
            ['8.1', 'Trong đó: lãi tiền gửi và lãi cho vay', x.gui],
            ['9', 'Chi phí tài chính', num(v[23]) || num(v[22])],
            ['9.1', 'Trong đó: chi phí lãi vay', x.lai],
            ['9.1.a', 'Phần được trừ trong kỳ', x.lai - x.khongTru],
            ['9.1.b', 'Phần không được trừ, chuyển sang kỳ sau', x.khongTru],
            ['10', 'Chi phí khấu hao trong kỳ', x.kh],
            ['11', 'Lợi nhuận thuần từ hoạt động kinh doanh', x.ln],
            ['13', 'Lợi nhuận thuần cộng lãi vay, trừ lãi tiền gửi và cho vay, cộng khấu hao', x.goc],
            ['14', 'Tỷ lệ chi phí lãi vay trên chỉ tiêu 13', x.goc > 0 ? KT.pct(x.tyLe, 2) : ''],
          ]
            .concat(
              x.truoc
                .slice()
                .reverse()
                .map((q, i) => ['15.' + (i + 1), 'Lãi vay chưa trừ chuyển từ năm ' + q.nam, q.con]),
              [['17', 'Tỷ suất lợi nhuận thuần trên doanh thu thuần', num(v[10]) ? KT.pct(m.bien, 2) : '']],
            )
            .map(q => dong(giua(q[0]) + o(q[1]) + (typeof q[2] === 'number' ? K.o(F(q[2]), K.PH) : K.o(q[2], K.PH)))),
        );
    return K.goi(
      '<table style="width:100%"><tr><td></td><td style="width:46%;text-align:center"><b>Phụ lục I</b><br><i>(Kèm theo Nghị định số ' +
        vanBan(y) +
        ' của Chính phủ)</i></td></tr></table><div style="text-align:center"><b>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</b><br><b><u>Độc lập – Tự do – Hạnh phúc</u></b></div><h2 style="text-align:center;margin:12px 0 2px;font-size:18px">THÔNG TIN VỀ QUAN HỆ LIÊN KẾT VÀ GIAO DỊCH LIÊN KẾT</h2><p style="text-align:center;margin:0 0 8px"><i>(Kèm theo Tờ khai quyết toán thuế thu nhập doanh nghiệp mẫu số 03/TNDN)</i><br>Kỳ tính thuế: từ ' +
        D.fmt(a) +
        ' đến ' +
        D.fmt(b) +
        '</p>' +
        [
          ['01', 'Tên người nộp thuế', c.name],
          ['02', 'Mã số thuế', c.mst],
          ['03', 'Địa chỉ', c.address],
          ['06', 'Điện thoại', c.dienThoai],
          ['07', 'Email', c.email],
        ]
          .map(q => '<p style="margin:3px 0">[' + q[0] + '] ' + q[1] + ': <b>' + E(q[2] || K.cham(30)) + '</b></p>')
          .join('') +
        tt('MỤC I. THÔNG TIN VỀ CÁC BÊN LIÊN KẾT') +
        K.bang(
          th('STT (1)', 40) +
            th('Tên bên liên kết (2)') +
            th('Quốc gia (3)', 80) +
            th('Mã số thuế (4)', 100) +
            LK.HT.map(q => th(q[0], 26)).join(''),
          P.map((p, i) =>
            dong(
              giua(i + 1) +
                o(E(p.name)) +
                o(E(p.lkQG || 'Việt Nam')) +
                o(E(p.mst || p.cccd || '')) +
                LK.HT.map(q => giua(dau1(p.lk === q[0]))).join(''),
            ),
          ),
        ) +
        tt('MỤC II. CÁC TRƯỜNG HỢP ĐƯỢC MIỄN NGHĨA VỤ KÊ KHAI, MIỄN LẬP HỒ SƠ XÁC ĐỊNH GIÁ GIAO DỊCH LIÊN KẾT') +
        K.bang(
          th('STT (1)', 40) + th('Trường hợp (2)') + th('Thuộc diện miễn (3)', 90),
          [
            [
              '1',
              'Miễn kê khai mục III, mục IV và miễn lập hồ sơ: chỉ giao dịch với bên liên kết trong nước, cùng thuế suất, không bên nào được ưu đãi thuế',
              '1',
            ],
            ['2', 'Miễn lập hồ sơ xác định giá giao dịch liên kết', ''],
            ['a', 'Doanh thu dưới 50 tỷ đồng và tổng giá trị giao dịch liên kết dưới 30 tỷ đồng', '2a'],
            ['b', 'Đã ký thỏa thuận trước về phương pháp xác định giá và nộp báo cáo hằng năm', '2b'],
            [
              'c',
              'Không phát sinh doanh thu, chi phí từ tài sản vô hình, doanh thu dưới 500 tỷ đồng, tỷ suất lợi nhuận thuần: phân phối từ 5%, sản xuất từ 10%, gia công từ 15%',
              '2c',
            ],
          ].map(q => dong(giua(q[0]) + o(q[1]) + giua(dau1(q[2] && q[2] === m.k)))),
        ) +
        III +
        IV +
        '<p>Tôi cam đoan số liệu, tài liệu khai trên là đúng và chịu trách nhiệm trước pháp luật về những số liệu, tài liệu đã khai.</p>',
    );
  };
  UI.act.lk107in = () => {
    const y = nam();
    UI.preview('Phụ lục I – Giao dịch liên kết ' + y, LK.phuLuc1(y), {
      name: 'phu-luc-giao-dich-lien-ket-' + y,
      land: true,
      note: 'Khai chính thức trên HTKK hoặc cổng thuế điện tử, kèm tờ 03/TNDN. Tờ này để soát số trước khi gõ; đối chiếu lại thứ tự cột với mẫu đang dùng. Phương pháp xác định giá do công ty chọn nên để trống.',
    });
  };
})(window);
