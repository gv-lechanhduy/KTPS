// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== THUẾ NHÀ THẦU NƯỚC NGOÀI: nhận khoản trả ra nước ngoài trong Sổ PS, tính và ghi thuế, tờ khai 01/NTNN, NCCNN, sổ theo dõi theo nhà thầu =====
   Tỷ lệ và công thức ở phần 10 (KT.nt.LOAI, KT.nt.tinh), mẫu nhập ở phần 54 (nha_thau), dò khoản còn thiếu ở phần 74 (KT.nhaThau34).
   Dòng trả tiền giữ nt = { loai, rg, rt, hd, soHD, ngayHD }; dòng thuế sinh ra có n34 là mã dòng trả tiền.
   Mẫu tờ khai theo Phụ lục I Thông tư 89/2026/TT-BTC, đối chiếu trên bản đăng lại, chưa đối chiếu file gốc. */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    E = KT.esc,
    T = KT.tax,
    F2 = KT.forms2,
    NT = KT.nt,
    S = () => KT.S,
    num = KT.num,
    f = v => KT.f(v, 1) || '–',
    nz = KT.imp.norm,
    mAy = D.chuThang,
    st = x => String(x || '');

  /* ================= 1. SỐ LIỆU ================= */
  const laThue = l => /^3338/.test(st(l.co)) && (l.n34 || /nha thau/.test(nz(st(l.dg)))),
    laGT = l => /^133/.test(st(l.no)) || /gtgt/.test(nz(st(l.dg))),
    bo = l => ((S().soql || {}).bo34 || {})['nt|' + l.id];
  /** thông tin thuế nhà thầu của một dòng trả tiền: người dùng đã chọn, chưa chọn thì đoán theo diễn giải */
  NT.cua = l => {
    const loai = (l.nt && l.nt.loai) || (/nha thau|tu van|thiet ke/.test(nz(st(l.dg))) ? 'dv' : 'so');
    return Object.assign({ loai, hd: '' }, NT.tyLe(loai, D.parse(l.ng)), l.nt);
  };
  /** các khoản trả ra nước ngoài trong tháng, thuế tính được và thuế đã ghi sổ */
  NT.ky = KT.nhoTheo(ym => {
    const J = S().journal.filter(l => (D.parse(l.ng) || '').startsWith(ym)),
      khoa = l => (l.ct ? l.ct + '|' + D.parse(l.ng) : l.id),
      cung = new Map(),
      dung = new Set(),
      ten = c => (KT.compute().pm.get(c) || {}).name || '';
    J.forEach(l => cung.set(khoa(l), (cung.get(khoa(l)) || []).concat(l)));
    const rows = J.filter(l => {
      if (!num(l.st) || laThue(l) || !/^(6|154|241|242|211|213)/.test(st(l.no)) || !/^(11|331|141|3388)/.test(st(l.co))) return false;
      if (l.nt) return true;
      if (KT.nvClassify(l) !== 'x_qc_nn') return false;
      return !cung.get(khoa(l)).some(x => /^133/.test(st(x.no)) && /^(11|331)/.test(st(x.co)));
    }).map(l => {
      const nt = NT.cua(l),
        ng = D.parse(l.ng),
        thue = S().journal.filter(
          x =>
            laThue(x) &&
            !dung.has(x) &&
            (x.n34 ? x.n34 === l.id : D.parse(x.ng) === ng && khoa(x) === khoa(l) && st(x.dg).endsWith(st(l.dg))),
        ),
        q = NT.tinh(Object.assign({ tien: l.st, ngay: ng }, nt)),
        can = !bo(l) && (nt.loai !== 'so' || ng < '2026-07-01' || T.khauTru(ng) || !!l.nt);
      thue.forEach(x => dung.add(x));
      const soV = thue.filter(laGT).reduce((s, x) => s + num(x.st), 0),
        soC = thue.reduce((s, x) => s + num(x.st), 0) - soV,
        gt = thue.find(laGT);
      return Object.assign(q, {
        l,
        ng,
        nt,
        ten: ten(l.dt),
        mst: (KT.compute().pm.get(l.dt) || {}).mst || '',
        tien: num(l.st),
        can,
        thue,
        soV,
        soC,
        hdGT: gt ? gt.hd || '' : '',
        tt: !can
          ? 'khong'
          : !thue.length
            ? q.v + q.c
              ? 'chua'
              : 'khop'
            : Math.abs(soV - q.v) <= 2 && Math.abs(soC - q.c) <= 2
              ? 'khop'
              : 'lech',
      });
    });
    /* thuế ghi tay gộp cho cả tháng, không biết của khoản nào */
    const gop = J.filter(l => laThue(l) && !dung.has(l)),
      gV = gop.filter(laGT).reduce((s, x) => s + num(x.st), 0),
      gC = gop.reduce((s, x) => s + num(x.st), 0) - gV;
    if (gop.length) rows.forEach(r => (r.tt = r.tt === 'chua' ? 'gop' : r.tt));
    const R = rows.filter(r => r.can),
      cong = k => R.reduce((s, r) => s + r[k], 0),
      lan = R.length === 1 && S().company.ntKy !== 'thang';
    return {
      ym,
      rows: R,
      khong: rows.filter(r => !r.can),
      gop,
      v: cong('v'),
      c: cong('c'),
      soV: cong('soV') + gV,
      soC: cong('soC') + gC,
      lan,
      han: D.nextWorkday(lan ? D.addDays(R[0].ng, 10) : D.addMonths(ym, 1) + '-20'),
    };
  });
  NT.thangCo = y => Array.from({ length: 12 }, (_, i) => NT.ky(y + '-' + String(i + 1).padStart(2, '0'))).filter(k => k.rows.length);
  NT.lich = (y, them, nop) => {
    if (KT.cheDo(y) === '152') return;
    NT.thangCo(y).forEach(k =>
      them({
        key: 'ntnn:' + k.ym,
        type: 'NHÀ THẦU',
        name: 'Tờ khai thuế nhà thầu 01/NTNN – tháng ' + mAy(k.ym),
        deadline: k.han,
        amount: k.v + k.c,
        paidAmt: nop('3338', k.ym + '-01', D.addDays(k.han, 7)),
        nav: 'nhathau:' + k.ym,
        note: k.lan ? 'Khai theo lần trả, trong 10 ngày kể từ ngày trả' : 'Khai theo tháng',
      }),
    );
  };

  /* ================= 2. TỜ KHAI 01/NTNN, NCCNN ================= */
  const K = F2.khung;
  F2.ntnn = ym => {
    const k = NT.ky(ym),
      c = S().company,
      nut = x => '[' + (x ? 'X' : '&nbsp; ') + '] ',
      so = k.rows.filter(r => r.nt.loai === 'so'),
      nhom = k.rows.filter(r => r.nt.loai !== 'so'),
      p = x => K.o(f(x), K.PH),
      dau = m =>
        '<th rowspan="2" style="border:1px solid #000;padding:3px;width:26px">STT</th>' +
        [
          ['Nội dung', 0],
          ['Mã số thuế ' + m + ' tại Việt Nam (nếu có)', 74],
          ['Hợp đồng', 0, 2],
          ['Số tiền thanh toán', 82],
          ['Ngày thanh toán', 66],
          ['Thuế GTGT', 0, 3],
          ['Thuế TNDN', 0, 4],
          ['Tổng số thuế phải nộp', 82],
        ]
          .map(
            x =>
              '<th style="border:1px solid #000;padding:3px' +
              (x[1] ? ';width:' + x[1] + 'px' : '') +
              '"' +
              (x[2] ? ' colspan="' + x[2] + '"' : ' rowspan="2"') +
              '>' +
              x[0] +
              '</th>',
          )
          .join('') +
        '</tr><tr>' +
        [
          'Số',
          'Ngày',
          'Doanh thu tính thuế',
          '%',
          'Thuế phải nộp',
          'Doanh thu tính thuế',
          '%',
          'Miễn, giảm theo hiệp định',
          'Thuế phải nộp',
        ]
          .map(x => '<th style="border:1px solid #000;padding:3px">' + x + '</th>')
          .join('') +
        '</tr><tr>' +
        [
          '',
          '(1)',
          '(2)',
          '(3)',
          '(4)',
          '(5)',
          '(6)',
          '(7)',
          '(8)',
          '(9)=(7)×(8)',
          '(10)',
          '(11)',
          '(12)',
          '(13)=(10)×(11)−(12)',
          '(14)=(9)+(13)',
        ]
          .map(x => '<td style="border:1px solid #000;text-align:center;font-size:10.5px">' + x + '</td>')
          .join(''),
      bang = (R, m) =>
        K.bang(
          dau(m),
          R.map(
            (r, i) =>
              '<tr>' +
              K.o(i + 1, K.GI) +
              K.o(E(r.ten || r.l.dg)) +
              K.o(E(r.mst)) +
              K.o(E(r.nt.soHD || '')) +
              K.o(E(r.nt.ngayHD ? D.fmt(D.parse(r.nt.ngayHD)) : '')) +
              p(r.tien) +
              K.o(D.fmt(r.ng), K.GI) +
              p(r.G) +
              K.o(r.nt.rg + '%', K.GI) +
              p(r.v) +
              p(r.dt) +
              K.o(r.nt.rt + '%', K.GI) +
              p(r.mien) +
              p(r.c) +
              p(r.v + r.c) +
              '</tr>',
          ).concat(
            '<tr style="font-weight:700">' +
              K.o('') +
              K.o('Tổng') +
              K.o('').repeat(3) +
              p(R.reduce((s, r) => s + r.tien, 0)) +
              K.o('') +
              p(R.reduce((s, r) => s + r.G, 0)) +
              K.o('') +
              p(R.reduce((s, r) => s + r.v, 0)) +
              p(R.reduce((s, r) => s + r.dt, 0)) +
              K.o('') +
              p(R.reduce((s, r) => s + r.mien, 0)) +
              p(R.reduce((s, r) => s + r.c, 0)) +
              p(R.reduce((s, r) => s + r.v + r.c, 0)) +
              '</tr>',
          ),
        );
    return K.goi(
      '<div style="font-size:12px"><table style="width:100%"><tr><td></td><td style="width:36%;text-align:center"><b>Mẫu số: ' +
        (ym >= '2026-07' ? '01/NTNN, NCCNN' : '01/NTNN') +
        '</b><br><i>(Kèm theo Thông tư số ' +
        (ym >= '2026-07' ? '89/2026' : '80/2021') +
        '/TT-BTC của Bộ trưởng Bộ Tài chính)</i></td></tr></table><div style="text-align:center"><b>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</b><br><b><u>Độc lập – Tự do – Hạnh phúc</u></b></div><h2 style="text-align:center;margin:10px 0 2px;font-size:17px">TỜ KHAI THUẾ NHÀ THẦU NƯỚC NGOÀI' +
        (ym >= '2026-07' ? '; NHÀ CUNG CẤP NƯỚC NGOÀI, CÁ NHÂN KHÔNG CƯ TRÚ KINH DOANH TRÊN NỀN TẢNG SỐ' : '') +
        '</h2><div>' +
        nut(nhom.length) +
        'Bên Việt Nam khấu trừ và nộp thuế thay cho nhà thầu nước ngoài<br>' +
        nut(so.length) +
        'Tổ chức kinh doanh tại Việt Nam khấu trừ, nộp thay cho nhà cung cấp nước ngoài trên nền tảng số</div><div style="text-align:center;margin:6px 0">[01] Kỳ tính thuế: <b>' +
        (k.lan ? 'Lần phát sinh ngày ' + D.fmt(k.rows[0].ng) : 'Tháng ' + ym.slice(5) + ' năm ' + ym.slice(0, 4)) +
        '</b> &nbsp; [02] Lần đầu: [X] &nbsp; [03] Bổ sung lần thứ: [ &nbsp;]</div><p style="margin:3px 0">[04] Tên bên Việt Nam khấu trừ và nộp thay: <b>' +
        E(c.name || '') +
        '</b></p><p style="margin:3px 0">[05] Mã số thuế: <b>' +
        E(c.mst || '') +
        '</b></p><p style="margin:3px 0">[06] Tổ chức, cá nhân làm dịch vụ thuế (nếu có): ' +
        K.cham(40) +
        ' [07] Mã số thuế: ' +
        K.cham(20) +
        ' [08] Hợp đồng dịch vụ: số ' +
        K.cham(14) +
        ' ngày ' +
        K.cham(14) +
        '</p><p style="text-align:right;margin:3px 0"><i>Đơn vị tiền: đồng Việt Nam</i></p>' +
        (nhom.length || !so.length
          ? '<p style="margin:6px 0 0"><b>I. Khấu trừ, nộp thay cho nhà thầu nước ngoài</b></p>' + bang(nhom, 'nhà thầu')
          : '') +
        (so.length
          ? '<p style="margin:6px 0 0"><b>II. Khấu trừ, nộp thay cho nhà cung cấp nước ngoài trên nền tảng số</b></p>' +
            bang(so, 'nhà cung cấp')
          : '') +
        '<p>Tôi cam đoan số liệu, tài liệu khai trên là đúng và chịu trách nhiệm trước pháp luật về những số liệu, tài liệu đã khai.</p>' +
        K.ky() +
        '</div>',
    );
  };

  /** sổ theo dõi thuế nhà thầu cả năm, từng khoản trả */
  KT.rep.nhaThau = y => {
    const n = (k, t) => ({ k, t, f: 'n', a: 'r' }),
      rows = NT.thangCo(y).flatMap(k =>
        k.rows.map(x => Object.assign({}, x, { ten: x.ten || '', dg: x.l.dg, ngay: x.ng, soHD: x.nt.soHD || '', so: x.soV + x.soC })),
      );
    return {
      form: '',
      title: 'SỔ THEO DÕI THUẾ NHÀ THẦU NƯỚC NGOÀI',
      sub: 'Năm ' + y,
      period: { from: D.iso(y, 1, 1), to: D.iso(y, 12, 31) },
      cols: [
        { k: 'ngay', t: 'Ngày trả', f: 'd' },
        { k: 'ten', t: 'Nhà thầu', w: 150 },
        { k: 'dg', t: 'Nội dung', w: 180 },
        { k: 'soHD', t: 'Hợp đồng' },
        n('tien', 'Đã trả'),
        n('v', 'Thuế GTGT'),
        n('c', 'Thuế TNDN'),
        n('so', 'Sổ đã ghi'),
      ],
      rows,
      total: Object.assign({ dg: 'Cộng' }, Object.fromEntries(['tien', 'v', 'c', 'so'].map(q => [q, rows.reduce((s, x) => s + x[q], 0)]))),
    };
  };

  /* ================= 3. MÀN HÌNH ================= */
  const thang = () => UI.P().to.slice(0, 7),
    hkd = () => KT.cheDo(+thang().slice(0, 4)) === '152',
    r = (x, k) => '<td class="r' + (k ? ' ' + k : '') + '">' + x + '</td>',
    TT = {
      khop: ['ok', 'Đã ghi sổ'],
      chua: ['bad', 'Chưa ghi thuế'],
      lech: ['warn', 'Khác cách tính'],
      gop: ['info', 'Ghi chung cả tháng'],
      khong: ['', 'Không phải nộp'],
    },
    nut = (a, t, c, d) => '<button class="btn' + (c ? ' ' + c : '') + '" data-a="' + a + '"' + (d || '') + '>' + t + '</button>',
    dongSo = id => S().journal.find(l => l.id === id),
    khoa = l => !!S().lockedUntil && D.parse(l.ng) <= S().lockedUntil,
    luu = g => {
      KT.motBuoc(() => {
        g();
        KT.touch(true);
      }, true);
      UI.closeModal();
      UI.render();
    };
  UI.route('nhathau', 'Thuế nhà thầu nước ngoài (01/NTNN)', 'Thuế', true, () => {
    const ym = thang(),
      k = NT.ky(ym),
      key = 'ntnn:' + ym,
      nam = NT.thangCo(+ym.slice(0, 4)),
      theo = new Map(),
      cho = k.rows.filter(x => x.tt === 'chua').length,
      dong = x =>
        '<tr><td class="nw">' +
        D.fmt(x.ng) +
        '</td><td>' +
        (x.ten ? '<b>' + E(x.ten) + '</b><br>' : '') +
        '<span class="small">' +
        E(x.l.dg) +
        '</span></td><td class="small">' +
        E(NT.LOAI.find(q => q[0] === x.nt.loai)[1]) +
        '</td>' +
        r(f(x.tien)) +
        r(x.can ? f(x.v) + '<div class="muted small">' + x.nt.rg + '%</div>' : '–') +
        r(x.can ? f(x.c) + '<div class="muted small">' + x.nt.rt + '%' + (x.mien ? ', giảm ' + f(x.mien) : '') + '</div>' : '–') +
        '<td><span class="pill ' +
        TT[x.tt][0] +
        '">' +
        TT[x.tt][1] +
        '</span>' +
        (x.tt === 'lech' ? '<div class="muted small">Sổ ghi ' + f(x.soV + x.soC) + '</div>' : '') +
        (x.thue.length && x.soV && !x.hdGT && T.khauTru(x.ng)
          ? '<div class="muted small">GTGT chưa khấu trừ được: thiếu số giấy nộp tiền</div>'
          : '') +
        '</td><td class="nw">' +
        nut('nt99', x.tt === 'chua' ? 'Xem và ghi thuế' : 'Sửa', x.tt === 'chua' ? 'sm pri' : 'sm', ' data-id="' + E(x.l.id) + '"') +
        '</td></tr>';
    nam.forEach(q =>
      q.rows.forEach(x => {
        const t = x.ten || 'Chưa gắn nhà cung cấp',
          o = theo.get(t) || { n: 0, tien: 0, v: 0, c: 0, so: 0 };
        theo.set(t, o);
        o.n++;
        o.tien += x.tien;
        o.v += x.v;
        o.c += x.c;
        o.so += x.soV + x.soC;
      }),
    );
    return (
      '<div class="ph"><div><h1>Thuế nhà thầu – tháng ' +
      mAy(ym) +
      '</h1><div class="sub">Trả tiền cho công ty nước ngoài thì công ty phải khấu trừ, nộp thay thuế GTGT và TNDN của họ.' +
      '</div></div><span class="sp"></span>' +
      (k.rows.length
        ? '<label class="row small" style="gap:5px"><input type="checkbox" data-c="done" data-key="' +
          key +
          '"' +
          (S().filings['done:' + key] ? ' checked' : '') +
          '> Đã nộp tờ khai</label>' +
          nut('nt99in', 'Xem tờ khai 01/NTNN')
        : '') +
      nut('nt99them', '+ Khoản trả nước ngoài khác') +
      '</div>' +
      (UI.baoBoSung ? UI.baoBoSung(key) : '') +
      (k.rows.length
        ? '<div class="grid g4"><div class="kpi"><div class="l">Đã trả nhà thầu</div><div class="v">' +
          f(k.rows.reduce((s, x) => s + x.tien, 0)) +
          '</div><div class="s">Hạn khai, nộp: <b>' +
          D.fmt(k.han) +
          '</b></div></div><div class="kpi"><div class="l">Thuế GTGT nộp thay</div><div class="v">' +
          f(k.v) +
          '</div></div><div class="kpi"><div class="l">Thuế TNDN nộp thay</div><div class="v">' +
          f(k.c) +
          '</div></div><div class="kpi ' +
          (Math.abs(k.v + k.c - k.soV - k.soC) <= 2 ? 'ok' : 'bad') +
          '"><div class="l">Sổ đã ghi' +
          (hkd() ? '' : ' (Có 3338)') +
          '</div><div class="v">' +
          f(k.soV + k.soC) +
          '</div><div class="s">' +
          (Math.abs(k.v + k.c - k.soV - k.soC) <= 2 ? 'Khớp tờ khai' : 'Tờ khai phải nộp ' + f(k.v + k.c)) +
          '</div></div></div>'
        : '') +
      '<div class="card"><div class="row"><h2 style="margin:0">Các khoản trả trong tháng</h2><span class="sp"></span>' +
      (cho > 1 ? nut('nt99het', 'Ghi thuế cả ' + cho + ' khoản', 'sm pri') : '') +
      (k.soV + k.soC ? nut('nt99nop', 'Ghi việc nộp thuế', 'sm') : '') +
      '</div>' +
      (k.rows.length + k.khong.length
        ? '<div class="tw"><table class="t"><thead><tr><th>Ngày trả</th><th>Nhà thầu, nội dung</th><th>Loại</th><th class="r">Số đã trả</th><th class="r">Thuế GTGT</th><th class="r">Thuế TNDN</th><th>Sổ PS</th><th></th></tr></thead><tbody>' +
          k.rows.concat(k.khong).map(dong).join('') +
          '</tbody></table></div>'
        : '<p class="muted">Không thấy khoản nào trả cho Facebook, Google, phần mềm nước ngoài… trong tháng. Có khoản trả công ty nước ngoài khác thì bấm “Khoản trả nước ngoài khác”.</p>') +
      (k.gop.length
        ? '<p class="small muted">Sổ có ' +
          f(k.gop.reduce((s, x) => s + num(x.st), 0)) +
          ' thuế nhà thầu ghi chung cả tháng, không gắn với khoản trả nào.</p>'
        : '') +
      '</div><div class="card"><h2>Cách tính của công ty</h2><div class="row" style="gap:16px;flex-wrap:wrap;align-items:end"><label class="f">Doanh thu tính thuế TNDN<select data-c="nt99co" data-k="ntCach">' +
      [
        ['', 'Tự chọn theo ngày trả'],
        ['chung', 'Gồm cả thuế GTGT (Thông tư 20/2026)'],
        ['tru', 'Trừ thuế GTGT trước (Thông tư 103/2014)'],
      ]
        .map(x => '<option value="' + x[0] + '"' + ((S().company.ntCach || '') === x[0] ? ' selected' : '') + '>' + x[1] + '</option>')
        .join('') +
      '</select></label><label class="f">Tháng chỉ trả một lần<select data-c="nt99co" data-k="ntKy">' +
      [
        ['', 'Khai trong 10 ngày kể từ ngày trả'],
        ['thang', 'Vẫn khai theo tháng, hạn ngày 20 tháng sau'],
      ]
        .map(x => '<option value="' + x[0] + '"' + ((S().company.ntKy || '') === x[0] ? ' selected' : '') + '>' + x[1] + '</option>')
        .join('') +
      '</select></label></div><p class="small muted">Thông tư 20/2026 bỏ cụm từ “không bao gồm thuế GTGT” trong doanh thu tính thuế TNDN, nên khoản trả từ 12/3/2026 tính hai thuế trên cùng một doanh thu. Một số nơi vẫn hiểu theo cách cũ; hợp đồng lớn thì hỏi cơ quan thuế quản lý rồi chọn ở đây.</p></div>' +
      (theo.size
        ? '<div class="card"><div class="row"><h2 style="margin:0">Sổ theo dõi theo nhà thầu, năm ' +
          ym.slice(0, 4) +
          '</h2><span class="sp"></span>' +
          nut('nt99so', 'In, tải Excel', 'sm') +
          '</div><div class="tw"><table class="t"><thead><tr><th>Nhà thầu</th><th class="r">Số lần trả</th><th class="r">Đã trả</th><th class="r">Thuế GTGT</th><th class="r">Thuế TNDN</th><th class="r">Sổ đã ghi</th></tr></thead><tbody>' +
          [...theo]
            .map(([t, o]) => '<tr><td>' + E(t) + '</td>' + r(o.n) + r(f(o.tien)) + r(f(o.v)) + r(f(o.c)) + r(f(o.so)) + '</tr>')
            .join('') +
          '</tbody></table></div><p class="small muted">Hợp đồng kết thúc thì quyết toán bằng mẫu 02/NTNN trong 45 ngày, lấy số ở bảng này.</p></div>'
        : '')
    );
  });
  UI.chg.nt99co = el => {
    KT.snapshot();
    S().company[el.dataset.k] = el.value;
    KT.touch(true);
    UI.render();
  };
  UI.act.nt99so = () => {
    UI.cur = KT.rep.nhaThau(+thang().slice(0, 4));
    UI.act.printrep();
  };
  UI.act.nt99in = () =>
    UI.preview('Tờ khai thuế nhà thầu tháng ' + mAy(thang()), F2.ntnn(thang()), { name: 'to-khai-01-ntnn-' + thang(), land: true });

  /* ---- xem, sửa, ghi thuế một khoản ---- */
  let dang = null;
  const docHop = () => {
    const v = k => document.querySelector('[data-nt="' + k + '"]').value.trim();
    return {
      loai: v('loai'),
      rg: num(v('rg')),
      rt: num(v('rt')),
      hd: v('hd') === '' ? '' : num(v('hd')),
      soHD: v('soHD'),
      ngayHD: v('ngayHD'),
    };
  };
  const ketQua = () => {
    const l = dongSo(dang),
      n = docHop(),
      q = NT.tinh(Object.assign({ tien: l.st, ngay: D.parse(l.ng) }, n)),
      so = KT.thueNhaThau(Object.assign({}, l, { nt: n }));
    document.querySelector('#nt99kq').innerHTML =
      '<p>Số trả ' +
      f(l.st) +
      ' là số nhà thầu thực nhận. Doanh thu tính thuế: <b>' +
      f(q.G) +
      '</b>' +
      (q.dt === q.G ? '' : ' (GTGT), <b>' + f(q.dt) + '</b> (TNDN)') +
      '. Thuế GTGT <b>' +
      f(q.v) +
      '</b>, thuế TNDN <b>' +
      f(q.c) +
      '</b>, cộng <b>' +
      f(q.v + q.c) +
      '</b>.</p>' +
      (so.length && !hkd()
        ? '<table class="t"><thead><tr><th>Diễn giải</th><th>Nợ</th><th>Có</th><th class="r">Số tiền</th></tr></thead><tbody>' +
          so.map(x => '<tr><td>' + E(x.dg) + '</td><td>' + E(x.no) + '</td><td>' + E(x.co) + '</td>' + r(f(x.st)) + '</tr>').join('') +
          '</tbody></table>'
        : '');
  };
  const oNhap = (k, t, v, w) =>
    '<label class="f">' +
    t +
    '<input data-nt="' +
    k +
    '" data-i="nt99" value="' +
    E(v == null ? '' : v) +
    '" size="' +
    (w || 8) +
    '"></label>';
  UI.act.nt99 = el => {
    const l = dongSo(el.dataset.id),
      n = NT.cua(l);
    dang = l.id;
    UI.modal(
      'Thuế nhà thầu: ' + st(l.dg).slice(0, 70),
      '<label class="f">Trả cho việc gì<select data-nt="loai" data-c="nt99loai">' +
        NT.LOAI.map(x => '<option value="' + x[0] + '"' + (x[0] === n.loai ? ' selected' : '') + '>' + E(x[1]) + '</option>').join('') +
        '</select></label><div class="row" style="gap:12px;flex-wrap:wrap;align-items:end;margin-top:8px">' +
        oNhap('rg', 'GTGT %', n.rg, 5) +
        oNhap('rt', 'TNDN %', n.rt, 5) +
        oNhap('hd', 'TNDN % theo hiệp định thuế', n.hd, 8) +
        oNhap('soHD', 'Số hợp đồng', n.soHD, 14) +
        oNhap('ngayHD', 'Ngày hợp đồng', n.ngayHD, 10) +
        '</div><p class="small muted">Hiệp định để trống nếu không áp dụng, nhập 0 nếu được miễn hẳn; phải có hồ sơ gửi cơ quan thuế. Nhà cung cấp ở Việt Nam hoặc mua qua đại lý có hóa đơn GTGT thì bấm “Không phải nộp”.</p><div id="nt99kq"></div>',
      '<button class="btn" data-a="close">Đóng</button>' +
        nut('nt99bo', ((S().soql || {}).bo34 || {})['nt|' + l.id] ? 'Phải nộp lại' : 'Không phải nộp') +
        nut(
          'nt99ghi',
          NT.ky(D.parse(l.ng).slice(0, 7)).rows.some(x => x.l === l && x.thue.length) ? 'Ghi lại thuế' : 'Ghi thuế vào sổ',
          'pri',
        ),
      true,
    );
    ketQua();
  };
  UI.chg.nt99 = () => ketQua();
  UI.chg.nt99loai = el => {
    const t = NT.tyLe(el.value, D.parse(dongSo(dang).ng));
    document.querySelector('[data-nt="rg"]').value = t.rg;
    document.querySelector('[data-nt="rt"]').value = t.rt;
    ketQua();
  };
  /** thay các dòng thuế cũ của khoản trả bằng số tính lại, giữ số giấy nộp tiền */
  const ghiThue = (l, n) => {
    const x = NT.ky(D.parse(l.ng).slice(0, 7))
        .rows.concat(NT.ky(D.parse(l.ng).slice(0, 7)).khong)
        .find(q => q.l === l),
      cu = x ? x.thue : [];
    if (n) l.nt = n;
    S().journal = S().journal.filter(q => !cu.includes(q));
    const vt = S().journal.indexOf(l) + 1;
    S().journal.splice(
      vt,
      0,
      ...KT.thueNhaThau(l).map(q =>
        Object.assign(q, { id: KT.newId(), mod: D.today(), nth: 'Thuế nhà thầu' }, /^133/.test(q.no) && x && x.hdGT ? { hd: x.hdGT } : {}),
      ),
    );
  };
  UI.act.nt99ghi = () => {
    const l = dongSo(dang),
      n = docHop();
    if (khoa(l)) return UI.toast('Khoản này thuộc kỳ đã khóa sổ');
    if (n.rg + n.rt >= 100) return UI.toast('Tỷ lệ thuế chưa đúng');
    luu(() => {
      if ((S().soql || {}).bo34) delete S().soql.bo34['nt|' + l.id];
      ghiThue(l, n);
    });
    UI.toast('Đã ghi thuế nhà thầu');
  };
  UI.act.nt99bo = () => {
    luu(() => {
      const o = (S().soql = S().soql || {}),
        b = (o.bo34 = o.bo34 || {});
      if (b['nt|' + dang]) delete b['nt|' + dang];
      else b['nt|' + dang] = D.today();
    });
  };
  UI.act.nt99het = () => {
    const L = NT.ky(thang())
      .rows.filter(x => x.tt === 'chua' && !khoa(x.l))
      .map(x => x.l);
    luu(() => L.forEach(l => ghiThue(l)));
    UI.toast('Đã ghi thuế cho ' + L.length + ' khoản');
  };

  /* ---- khoản trả phần mềm không tự nhận ra ---- */
  UI.act.nt99them = () => {
    const ym = thang(),
      co = new Set(
        NT.ky(ym)
          .rows.concat(NT.ky(ym).khong)
          .map(x => x.l),
      ),
      L = S()
        .journal.filter(
          l =>
            (D.parse(l.ng) || '').startsWith(ym) &&
            !l.tag &&
            num(l.st) > 0 &&
            /^(6|154|241|242|211|213)/.test(st(l.no)) &&
            /^(11|331|141|3388)/.test(st(l.co)) &&
            !co.has(l),
        )
        .sort((a, b) => num(b.st) - num(a.st))
        .slice(0, 80);
    UI.modal(
      'Chọn khoản đã trả cho công ty nước ngoài, tháng ' + mAy(ym),
      L.length
        ? '<div class="tw" style="max-height:52vh"><table class="t"><tbody>' +
            L.map(
              l =>
                '<tr><td class="nw">' +
                D.fmt(D.parse(l.ng)) +
                '</td><td>' +
                E(l.dg) +
                '</td>' +
                r(f(l.st)) +
                '<td>' +
                nut('nt99chon', 'Chọn', 'sm', ' data-id="' + E(l.id) + '"') +
                '</td></tr>',
            ).join('') +
            '</tbody></table></div>'
        : '<p>Tháng này chưa có khoản chi phí nào khác. Ghi khoản trả trước, hoặc nhập bằng mẫu “Mua dịch vụ nước ngoài”.</p>',
      '<button class="btn" data-a="close">Đóng</button>' + nut('tplpick', 'Nhập khoản mới', 'pri', ' data-id="nha_thau"'),
      true,
    );
  };
  UI.act.nt99chon = el => {
    const l = dongSo(el.dataset.id),
      loai = 'dv';
    luu(() => (l.nt = Object.assign({ loai }, NT.tyLe(loai, D.parse(l.ng)))));
    UI.act.nt99(el);
  };

  /* ---- nộp tiền: ghi 3338, điền số giấy nộp tiền để khấu trừ thuế GTGT ---- */
  UI.act.nt99nop = () => {
    const k = NT.ky(thang());
    UI.modal(
      'Nộp thuế nhà thầu tháng ' + mAy(k.ym),
      '<div class="row" style="gap:12px;flex-wrap:wrap;align-items:end">' +
        oNhap('ng', 'Ngày nộp', D.fmt(D.today()), 10).replace(' data-i="nt99"', '') +
        oNhap('st', 'Số tiền', f(k.soV + k.soC), 14).replace(' data-i="nt99"', '') +
        oNhap('gnt', 'Số giấy nộp tiền', '', 16).replace(' data-i="nt99"', '') +
        '<label class="f">Từ<select data-nt="tk"><option value="112">Ngân hàng</option><option value="111">Tiền mặt</option></select></label></div><p class="small muted">Tiểu mục 1701 (GTGT) ' +
        f(k.soV) +
        ', 1052 (TNDN) ' +
        f(k.soC) +
        '. Có số giấy nộp tiền thì thuế GTGT nộp thay mới được khấu trừ.</p>',
      '<button class="btn" data-a="close">Hủy</button>' + nut('nt99luunop', 'Ghi sổ', 'pri'),
    );
  };
  UI.act.nt99luunop = () => {
    const v = q => document.querySelector('[data-nt="' + q + '"]').value.trim(),
      k = NT.ky(thang()),
      ng = D.parse(v('ng')),
      tien = num(v('st')),
      gnt = v('gnt'),
      tk = v('tk');
    if (!ng || !(tien > 0)) return UI.toast(ng ? 'Chưa có số tiền' : 'Ngày ghi dạng 31/12/2026');
    if (S().lockedUntil && ng <= S().lockedUntil) return UI.toast('Ngày này thuộc kỳ đã khóa sổ');
    luu(() => {
      if (gnt) k.rows.forEach(x => x.thue.filter(q => /^133/.test(st(q.no)) && !q.hd).forEach(q => Object.assign(q, { hd: gnt, nhd: ng })));
      S().journal.push({
        id: KT.newId(),
        ct: 'NT' + k.ym.slice(2, 4) + '-' + k.ym.slice(5),
        ng,
        dg: 'Nộp thuế nhà thầu tháng ' + mAy(k.ym) + (gnt ? ', giấy nộp tiền ' + gnt : ''),
        no: '3338',
        co: tk,
        st: tien,
        mod: D.today(),
      });
    });
    UI.toast('Đã ghi nộp thuế nhà thầu');
  };
})(window);
