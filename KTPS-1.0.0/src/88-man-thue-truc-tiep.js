// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== THUẾ GTGT TRỰC TIẾP TRÊN DOANH THU: tờ khai 04/GTGT, phụ lục giảm thuế, chọn cách tính, soát thuế đầu vào ghi nhầm 133 =====
   Cách tính ở phần 10 (T.trucTiep, T.nhom04, T.giam04, T.vatSeries trả kỳ có truc: 1), bút toán ở phần 11 (A.vatTruc), nhập liệu ở phần 19 (KT.gopThue).
   Chỉ tiêu theo Thông tư 89/2026/TT-BTC từ kỳ 07/2026, trước đó theo Thông tư 80/2021/TT-BTC; đối chiếu trên nguồn tổng hợp, chưa đối chiếu file mẫu gốc. */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    E = KT.esc,
    T = KT.tax,
    A = KT.auto,
    F2 = KT.forms2,
    S = () => KT.S,
    f = v => KT.f(v, 1),
    co = () => S().company;
  const pc = r => (r * 100).toFixed(2).replace(/0+$/, '').replace(/\.$/, '').replace('.', ',') + '%',
    mau89 = d => d >= '2026-07-01';

  /* ================= 1. TỜ IN ================= */
  const V = 'border:1px solid #000;padding:4px 6px',
    o = (h, s) => '<td style="' + V + (s || '') + '">' + h + '</td>',
    GI = ';text-align:center',
    PH = ';text-align:right;white-space:nowrap',
    th = (t, w) => '<th style="' + V + (w ? ';width:' + w + 'px' : '') + '">' + t + '</th>',
    cham = n => '.'.repeat(n);
  const goi = h => '<div style="font:13.5px/1.45 \'Times New Roman\',serif;color:#000;background:#fff;padding:16px">' + h + '</div>',
    bang = (dau, r) =>
      '<table style="width:100%;border-collapse:collapse;margin:8px 0"><thead><tr>' +
      dau +
      '</tr></thead><tbody>' +
      r.join('') +
      '</tbody></table>';
  const ky = () => {
    const n = new Date(D.today() + 'T00:00'),
      ten = co().giamDoc || '';
    return (
      '<table style="width:100%;margin-top:16px"><tr><td style="width:50%;text-align:center;vertical-align:top"><b>NGƯỜI TRỰC TIẾP LÀM DỊCH VỤ THUẾ (nếu có)</b><br><i>(Ký, họ tên)</i><br><br><br><br></td><td style="text-align:center;vertical-align:top"><i>Ngày ' +
      String(n.getDate()).padStart(2, '0') +
      ' tháng ' +
      String(n.getMonth() + 1).padStart(2, '0') +
      ' năm ' +
      n.getFullYear() +
      '</i><br><b>NGƯỜI NỘP THUẾ hoặc ĐẠI DIỆN HỢP PHÁP</b><br><i>(Ký, họ tên, đóng dấu)</i><br><br><br><br><b>' +
      E(ten) +
      '</b></td></tr></table>'
    );
  };
  F2.khung = { goi, bang, o, th, ky, cham, GI, PH };
  /** tờ khai 04/GTGT, kèm phụ lục giảm thuế khi kỳ có doanh thu được giảm */
  F2.gtgt04 = r => {
    const c = r.c,
      p = r.per,
      moi = mau89(p.to),
      tt = moi ? 'Thông tư số 89/2026/TT-BTC' : 'Thông tư số 80/2021/TT-BTC',
      x = (k, v) => '[' + k + '] <b>' + v + '</b>';
    const dong = r.dong.map(
        (g, i) => '<tr>' + o(i + 1, GI) + o(E(g.t)) + o(pc(g.r), GI) + o(x(g.k, f(g.dt)), PH) + o(x(g.th, f(g.thue)), PH) + '</tr>',
      ),
      rieng = moi
        ? [
            ['Doanh thu không chịu thuế GTGT', '21a'],
            ['Doanh thu chịu thuế suất 0%', '21b'],
          ]
        : [['Doanh thu chịu thuế suất 0% và không chịu thuế', '21']];
    const tong = (t, k, v, k2, v2) =>
      '<tr style="font-weight:700">' + o('') + o(t) + o('') + o(x(k, f(v)), PH) + o(k2 ? x(k2, f(v2)) : '', PH) + '</tr>';
    const A1 = rieng
      .map(q => '<tr>' + o('') + o(q[0]) + o('') + o(x(q[1], f(c[q[1]])), PH) + o('') + '</tr>')
      .concat(
        dong,
        tong('Cộng doanh thu chịu thuế và số thuế phải nộp', '30', c[30], '31', c[31]),
        moi
          ? [
              tong('Cộng doanh thu chịu thuế, gồm cả thuế suất 0% ([30a] = [21b] + [30])', '30a', c['30a']),
              tong('Tổng doanh thu ([32] = [21a] + [30a])', '32', c[32]),
            ]
          : [tong('Tổng doanh thu ([32] = [21] + [30])', '32', c[32])],
      );
    const to = goi(
      '<table style="width:100%"><tr><td></td><td style="width:46%;text-align:center"><b>Mẫu số: 04/GTGT</b><br><i>(Kèm theo ' +
        tt +
        ' của Bộ trưởng Bộ Tài chính)</i></td></tr></table><div style="text-align:center"><b>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</b><br><b><u>Độc lập – Tự do – Hạnh phúc</u></b></div><h2 style="text-align:center;margin:12px 0 2px;font-size:19px">TỜ KHAI THUẾ GIÁ TRỊ GIA TĂNG</h2><div style="text-align:center"><i>(Áp dụng đối với người nộp thuế tính thuế theo phương pháp trực tiếp trên doanh thu)</i></div>' +
        '<div style="text-align:center;margin:6px 0">[01] Kỳ tính thuế: <b>' +
        E(p.label) +
        '</b> &nbsp; [02] Lần đầu: [X] &nbsp; [03] Bổ sung lần thứ: [ &nbsp;]</div><p style="margin:3px 0">[04] Tên người nộp thuế: <b>' +
        E(co().name || '') +
        '</b></p><p style="margin:3px 0">[05] Mã số thuế: <b>' +
        E(co().mst || '') +
        '</b></p><p style="margin:3px 0">' +
        (moi ? '[06] Tổ chức, cá nhân làm dịch vụ thuế (nếu có): ' : '[06] Tên đại lý thuế (nếu có): ') +
        cham(40) +
        ' [07] Mã số thuế: ' +
        cham(20) +
        '</p><p style="margin:3px 0">[08] Hợp đồng ' +
        (moi ? 'dịch vụ' : 'đại lý thuế') +
        ': số ' +
        cham(16) +
        ' ngày ' +
        cham(16) +
        '</p>' +
        '<p style="margin:3px 0">[09] Đơn vị phụ thuộc, địa điểm kinh doanh khác tỉnh (nếu có): ' +
        cham(36) +
        ' [10] Mã số: ' +
        cham(18) +
        '</p><p style="margin:10px 0 0"><b>A. Khai thuế theo phương pháp trực tiếp trên doanh thu</b> <i>(đơn vị: đồng Việt Nam)</i></p>' +
        bang(th('STT', 36) + th('Nhóm ngành') + th('Tỷ lệ', 52) + th('Doanh thu', 150) + th('Thuế GTGT phải nộp', 150), A1) +
        (r.dong.some(g => g.bot)
          ? '<p style="margin:3px 0"><i>Số thuế đã trừ phần giảm 20% mức tỷ lệ theo Nghị quyết số 204/2025/QH15, chi tiết ở phụ lục kèm theo.</i></p>'
          : '') +
        '<p style="margin:10px 0 0"><b>B. Khoản thu hộ, khấu trừ, nộp thay</b></p>' +
        bang(th('STT', 36) + th('Doanh thu chưa có thuế GTGT') + th('Thuế suất', 90) + th('Thuế GTGT phải nộp', 150), [
          c[33] ? '<tr>' + o(1, GI) + o(x('33', f(c[33])), PH) + o('[34] ' + pc(c[34] / 100), GI) + o(x('35', f(c[35])), PH) + '</tr>' : '',
          '<tr style="font-weight:700">' + o('') + o('Cộng ' + x('36', f(c[36])), PH) + o('') + o(x('37', f(c[37])), PH) + '</tr>',
        ]) +
        '<p>Tôi cam đoan số liệu, tài liệu khai trên là đúng và chịu trách nhiệm trước pháp luật về những số liệu, tài liệu đã khai.</p>' +
        ky(),
    );
    const giam = r.dong.filter(g => g.bot);
    if (!giam.length) return to;
    return (
      '<div style="page-break-after:always">' +
      to +
      '</div>' +
      goi(
        '<div style="text-align:center"><b>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</b><br><b><u>Độc lập – Tự do – Hạnh phúc</u></b></div><h2 style="text-align:center;margin:12px 0 2px;font-size:18px">GIẢM THUẾ GIÁ TRỊ GIA TĂNG THEO NGHỊ QUYẾT SỐ 204/2025/QH15</h2><div style="text-align:center"><i>(Kèm theo tờ khai thuế GTGT kỳ tính thuế ' +
          E(p.label.toLowerCase()) +
          ')</i></div><p>[01] Tên người nộp thuế: <b>' +
          E(co().name || '') +
          '</b></p><p>[02] Mã số thuế: <b>' +
          E(co().mst || '') +
          '</b></p><p><b>Hàng hóa, dịch vụ bán ra trong kỳ được giảm thuế</b> <i>(đơn vị: đồng Việt Nam)</i></p>' +
          bang(
            th('STT', 36) +
              th('Tên hàng hóa, dịch vụ') +
              th('Doanh thu chịu thuế', 130) +
              th('Tỷ lệ theo quy định', 80) +
              th('Tỷ lệ sau giảm', 80) +
              th('Thuế GTGT được giảm', 120),
            giam
              .map(
                (g, i) =>
                  '<tr>' +
                  o(i + 1, GI) +
                  o(E(g.t)) +
                  o(f(g.dtGiam), PH) +
                  o(pc(g.r), GI) +
                  o(pc(g.r * 0.8), GI) +
                  o(f(g.bot), PH) +
                  '</tr>',
              )
              .concat(
                '<tr style="font-weight:700">' +
                  o('') +
                  o('Tổng cộng') +
                  o(f(giam.reduce((s, g) => s + g.dtGiam, 0)), PH) +
                  o('') +
                  o('') +
                  o(f(giam.reduce((s, g) => s + g.bot, 0)), PH) +
                  '</tr>',
              ),
          ) +
          ky(),
      )
    );
  };
  const TEN21 = { '21a': 'Không chịu thuế', '21b': 'Thuế suất 0%' },
    nhomCua = x => T.NHOM04.find(n => n.k === x.nhom),
    cot04 = r =>
      r.out.map((x, i) => {
        const n = nhomCua(x);
        return [
          i + 1,
          x.kh || '',
          x.hd || '',
          D.fmt(x.date),
          x.name || x.pt || x.l.dg || '',
          x.mst || '',
          x.base,
          n ? '[' + n.k + '] ' + pc(x.tyLe) : TEN21[x.loai],
          n ? x.base * x.tyLe : 0,
        ];
      }),
    DAU = ['STT', 'Ký hiệu', 'Số hóa đơn', 'Ngày', 'Người mua', 'Mã số thuế', 'Doanh thu', 'Nhóm, tỷ lệ', 'Thuế GTGT'];
  const bangBan = (r, in1) => {
    const L = cot04(r),
      so = [6, 8];
    return in1
      ? bang(
          DAU.map(t => th(t)).join(''),
          L.map(
            d =>
              '<tr>' + d.map((v, i) => o(so.includes(i) ? f(v) : E(String(v)), so.includes(i) ? PH : i === 0 ? GI : '')).join('') + '</tr>',
          ).concat(
            '<tr style="font-weight:700">' +
              o('Cộng').replace('<td', '<td colspan="6"') +
              o(f(L.reduce((s, d) => s + d[6], 0)), PH) +
              o('') +
              o(f(r.c[31]), PH) +
              '</tr>',
          ),
        )
      : '<table class="t"><thead><tr>' +
          DAU.map((t, i) => '<th' + (so.includes(i) ? ' class="r"' : '') + '>' + t + '</th>').join('') +
          '</tr></thead><tbody>' +
          L.map(
            d =>
              '<tr>' +
              d.map((v, i) => '<td' + (so.includes(i) ? ' class="r nw">' + f(v) : '>' + E(String(v))) + '</td>').join('') +
              '</tr>',
          ).join('') +
          '</tbody></table>';
  };
  F2.bk04 = r =>
    goi(
      '<b>' +
        E(co().name || '') +
        '</b><br>Mã số thuế: ' +
        E(co().mst || '') +
        '<h2 style="text-align:center;margin:10px 0 2px;font-size:18px">BẢNG KÊ HÓA ĐƠN BÁN RA</h2><div style="text-align:center"><i>' +
        E(r.per.label) +
        '</i></div>' +
        bangBan(r, 1),
    );

  /* ================= 2. MÀN TỜ KHAI ================= */
  const nhapSo = (key, k, v, t) =>
      '<label class="f">' +
      t +
      '<input class="num" size="14" data-c="fil" data-t="n" data-key="' +
      key +
      '" data-k="' +
      k +
      '" value="' +
      (v === '' || v == null ? '' : KT.f(KT.num(v))) +
      '"></label>',
    NGUOC = { ok: '✓', warn: '!', err: '!' };
  const kyDang = () => {
    const L = KT.compute(),
      s = T.vatSeries(L.last || D.today());
    return [s.find(x => x.per.key === UI.sub.gtgt) || s[s.length - 1], s];
  };
  const man04 = (r, ser) => {
    const c = r.c,
      p = r.per,
      key = 'gtgt:' + p.key,
      fl = S().filings[key] || {},
      L = KT.compute(),
      so = A.lines(A.tagOf('gtgt', p.key)),
      done = !!S().filings['done:' + key],
      bot = r.dong.reduce((s, g) => s + g.bot, 0),
      TK = [...new Set(r.out.filter(x => !x.loai).map(x => x.tk.slice(0, 4)))].sort();
    const nhap = ['21a', '21b', '22', '24', '26', '28'].reduce((s, k) => s + KT.num(fl['t' + k]), 0),
      m = L.mov('511', p.from, p.to, { noClose: true }),
      tr = L.mov('511', p.from, p.to, { noClose: true, counter: '3331' }),
      g5 = L.mov('521', p.from, p.to, { noClose: true }),
      gt5 = L.mov('521', p.from, p.to, { noClose: true, counter: '3331' }),
      rieng = r.out.filter(x => /^3331/.test(x.l.co) || /^711/.test(x.tk)).reduce((s, x) => s + x.base, 0);
    const cai = KT.rnd(m.c - m.n + tr.n - tr.c - (g5.n - g5.c - gt5.n + gt5.c) + rieng),
      khop = Math.abs(cai + nhap - c[32]) <= 2,
      da = -(L.bal('3331', p.to) - L.balBefore('3331', p.from)),
      n133 = L.lines.filter(l => l.date >= p.from && l.date <= p.to && /^133/.test(l.no)).length,
      thieu =
        A.vatTruc(r).lines.reduce((s, l) => s + (l.co === '33311' ? l.st : -l.st), 0) -
        so.reduce((s, l) => s + (l.co === '33311' ? l.st : -l.st), 0);
    const ck = [
      [
        khop ? 'ok' : 'err',
        'Doanh thu trên tờ khai khớp sổ cái',
        khop ? f(c[32]) : 'Lệch ' + f(c[32] - nhap - cai) + ': xem lại dòng ghi 511 nhập tay',
      ],
      [
        Math.abs(thieu) <= 1 ? 'ok' : 'warn',
        Math.abs(thieu) <= 1 ? 'Sổ đã ghi đủ thuế phải nộp' : 'Sổ chưa ghi đủ thuế phải nộp',
        Math.abs(thieu) <= 1
          ? 'Phát sinh Có 3331 trừ phần đã nộp trong kỳ: ' + f(da)
          : 'Còn ' + f(thieu) + ' ghi Nợ 511 / Có 33311. <button class="lk" data-a="gtoff">Xem và ghi</button>',
      ],
      [
        n133 ? 'warn' : 'ok',
        n133 ? n133 + ' dòng còn ghi thuế đầu vào ở 133' : 'Không có thuế đầu vào ghi ở 133',
        n133
          ? 'Tính trực tiếp thì không được khấu trừ. <button class="lk" data-a="go" data-id="chk">Mở Kiểm tra dữ liệu để cộng vào giá mua</button>'
          : '',
      ],
    ];
    if (bot)
      ck.push([
        'warn',
        'Đang tính giảm 20% mức tỷ lệ: ' + f(bot),
        'Hàng thuộc Phụ lục I, II Nghị định 174/2025/NĐ-CP (viễn thông, tài chính, bất động sản, kim loại, khoáng sản, hàng chịu thuế tiêu thụ đặc biệt trừ xăng) không được giảm: bỏ dấu ở nhóm đó, hoặc ghi thuế suất 10 ở dòng bán.',
      ]);
    return (
      '<div class="ph"><div><h1>Tờ khai thuế GTGT – ' +
      E(p.label) +
      '</h1><div class="sub">Trực tiếp trên doanh thu, mẫu 04/GTGT · hạn nộp ' +
      D.fmt(T.deadline(co().kyGTGT, p)) +
      '</div></div><span class="sp"></span><label class="f">Kỳ<select data-c="sub" data-k="gtgt">' +
      ser
        .map(x => '<option value="' + x.per.key + '"' + (x.per.key === p.key ? ' selected' : '') + '>' + E(x.per.label) + '</option>')
        .join('') +
      '</select></label><label class="row small" style="gap:5px"><input type="checkbox" data-c="done" data-key="' +
      key +
      '"' +
      (done ? ' checked' : '') +
      '> Đã nộp tờ khai</label><button class="btn pri" data-a="in04">In, tải tờ khai</button></div>' +
      UI.baoBoSung(key) +
      '<div class="card gck"><h2>Kiểm tra trước khi nộp</h2>' +
      ck
        .map(
          x =>
            '<div class="ck"><span class="d ' +
            x[0] +
            '">' +
            NGUOC[x[0]] +
            '</span><div><b>' +
            x[1] +
            '</b>' +
            (x[2] ? '<div class="small muted">' + x[2] + '</div>' : '') +
            '</div></div>',
        )
        .join('') +
      '</div>' +
      '<div class="grid g4">' +
      [
        ['Doanh thu chịu thuế [30]', f(c[30]), ''],
        ['Được giảm 20%', f(bot), ''],
        ['Phải nộp [31]', f(c[31]), c[31] > 0 ? ' bad' : ' ok'],
        ['Doanh thu 0%, không chịu thuế', f(c[21]), ''],
      ]
        .map(k => '<div class="kpi' + k[2] + '"><div class="l">' + k[0] + '</div><div class="v">' + k[1] + '</div></div>')
        .join('') +
      '</div>' +
      '<div class="card flat"><div style="padding:12px 14px"><h2>Thuế theo nhóm ngành</h2></div><div class="tw"><table class="t"><thead><tr><th>Nhóm ngành</th><th class="r">Doanh thu</th><th class="r">Tỷ lệ</th><th>Giảm 20%</th><th class="r">Được giảm</th><th class="r">Thuế phải nộp</th></tr></thead><tbody>' +
      r.dong
        .map(
          g =>
            '<tr><td>' +
            E(g.t) +
            '</td><td class="r nw">[' +
            g.k +
            '] ' +
            f(g.dt) +
            '</td><td class="r">' +
            pc(g.r) +
            '</td><td><label class="nw"><input type="checkbox" data-c="giam04" data-k="' +
            g.k +
            '"' +
            ((co().khongGiam04 || {})[g.k] ? '' : ' checked') +
            '> Có</label></td><td class="r nw">' +
            f(g.bot) +
            '</td><td class="r nw">[' +
            g.th +
            '] ' +
            f(g.thue) +
            '</td></tr>',
        )
        .join('') +
      '<tr class="tot"><td>Cộng</td><td class="r nw">[30] ' +
      f(c[30]) +
      '</td><td></td><td></td><td class="r nw">' +
      f(bot) +
      '</td><td class="r nw">[31] ' +
      f(c[31]) +
      '</td></tr></tbody></table></div></div>' +
      '<div class="grid g2"><div class="card"><h2>Tài khoản doanh thu thuộc nhóm nào</h2><p class="muted small">Đổi được cho đúng ngành của công ty, ví dụ vận tải ghi ở 5113 thì chọn nhóm 3%.</p><div class="form" style="grid-template-columns:1fr">' +
      (TK.map(
        a =>
          '<label class="f">' +
          E(a + ' ' + KT.acc.name(a)) +
          '<select data-c="nhom04" data-k="' +
          a +
          '">' +
          T.NHOM04.map(
            n => '<option value="' + n.k + '"' + (T.nhom04(a) === n.k ? ' selected' : '') + '>' + pc(n.r) + ' – ' + E(n.t) + '</option>',
          ).join('') +
          '</select></label>',
      ).join('') || '<p class="muted">Kỳ này chưa có doanh thu.</p>') +
      '</div></div>' +
      '<div class="card"><h2>Điều chỉnh tay (nếu có)</h2><p class="muted small">Tờ khai lấy doanh thu theo số ghi sổ. Hóa đơn ghi số tiền trước khi giảm lớn hơn số ghi sổ thì nhập phần chênh vào nhóm đó.</p><div class="form" style="grid-template-columns:1fr 1fr">' +
      T.NHOM04.map(n => nhapSo(key, 't' + n.k, fl['t' + n.k], 'Thêm vào [' + n.k + '], nhóm ' + pc(n.r))).join('') +
      nhapSo(key, 't21a', fl.t21a, 'Thêm vào [21a] không chịu thuế') +
      nhapSo(key, 't21b', fl.t21b, 'Thêm vào [21b] thuế suất 0%') +
      nhapSo(key, 'b33', fl.b33, 'Thu hộ, nộp thay: doanh thu [33]') +
      nhapSo(key, 'b34', fl.b34, 'Thu hộ, nộp thay: thuế suất % [34]') +
      '</div></div></div>' +
      '<div class="card flat"><div style="padding:12px 14px"><h2>Hóa đơn, doanh thu trong kỳ (' +
      r.out.length +
      ' dòng)</h2></div><div class="tw" style="max-height:340px">' +
      bangBan(r) +
      '</div></div>'
    );
  };
  {
    const rt = UI.routes.gtgt,
      f0 = rt.fn,
      ten = rt.t;
    Object.defineProperty(rt, 't', { get: () => (T.trucTiep(UI.P().to) ? ten.replace('01/', '04/') : ten), enumerable: true });
    rt.fn = function () {
      const [r, s] = kyDang();
      return r && r.truc ? man04(r, s) : f0.apply(this, arguments);
    };
  }
  UI.act.in04 = () => {
    const r = kyDang()[0];
    if (r && r.truc)
      UI.preview('Tờ khai 04/GTGT ' + r.per.label, F2.gtgt04(r), {
        name: 'to-khai-04-gtgt-' + r.per.key,
        excel: () => UI.xlsDirect('to-khai-04-gtgt-' + r.per.key, 'Tờ khai 04/GTGT', F2.gtgt04(r)),
      });
  };
  UI.chg.giam04 = el =>
    KT.motBuoc(() => {
      const c = co(),
        m = (c.khongGiam04 = Object.assign({}, c.khongGiam04));
      if (el.checked) delete m[el.dataset.k];
      else m[el.dataset.k] = 1;
      KT.touch(true);
      UI.render();
    }, true);
  UI.chg.nhom04 = el =>
    KT.motBuoc(() => {
      const c = co();
      c.nhom04 = Object.assign({}, c.nhom04, { [el.dataset.k]: el.value });
      KT.touch(true);
      UI.render();
    }, true);

  /* ================= 3. CHỌN CÁCH TÍNH ================= */
  const LUA = [
    ['khautru', 'Khấu trừ', 'Thuế bán ra trừ thuế mua vào, dùng hóa đơn GTGT, khai 01/GTGT. Phần lớn công ty dùng cách này.'],
    [
      'trucTiep',
      'Trực tiếp trên doanh thu',
      'Nộp theo tỷ lệ 1%, 2%, 3% hoặc 5% trên doanh thu, dùng hóa đơn bán hàng, khai 04/GTGT. Thuế mua vào không được khấu trừ nên cộng vào giá mua. Phải đúng với cách đã đăng ký với cơ quan thuế.',
    ],
  ];
  UI.chonTT = () => {
    const y = +UI.P().to.slice(0, 4),
      cd = KT.cheDo ? KT.cheDo(y) : '99',
      nay = T.khauTru(y + '-12-31') ? 'khautru' : 'trucTiep';
    if (cd === '152') return '';
    if (cd === '58')
      return (
        '<div class="notice small">Cách tính thuế GTGT năm ' +
        y +
        ' đi theo cách nộp thuế đã chọn cho Thông tư 58: ' +
        (nay === 'khautru' ? 'khấu trừ, khai 01/GTGT.' : 'theo tỷ lệ trên doanh thu, khai 04/GTGT.') +
        '</div>'
      );
    return (
      '<div class="card"><h2>Cách tính thuế GTGT, áp dụng từ năm ' +
      y +
      '</h2><div style="display:grid;gap:8px;margin-top:8px">' +
      LUA.map(
        x =>
          '<label style="display:flex;gap:10px;align-items:flex-start;padding:9px 11px;border:1px solid ' +
          (nay === x[0] ? 'var(--accent)' : 'var(--line)') +
          ';border-radius:8px;cursor:pointer;background:' +
          (nay === x[0] ? 'var(--accent-soft)' : 'transparent') +
          '"><input type="radio" name="r_tt88" data-c="tt88" value="' +
          x[0] +
          '"' +
          (nay === x[0] ? ' checked' : '') +
          ' style="margin-top:3px"><span><b>' +
          x[1] +
          '</b><br><span class="muted small">' +
          x[2] +
          '</span></span></label>',
      ).join('') +
      '</div></div>'
    );
  };
  UI.chg.tt88 = el => {
    const y = UI.P().to.slice(0, 4),
      c = co(),
      lk = S().lockedUntil || '';
    if (KT.readOnly) return UI.render();
    if (lk >= y + '-01-01') {
      UI.toast('Năm ' + y + ' đã khóa sổ đến ' + D.fmt(lk) + '. Mở khóa rồi mới đổi cách tính thuế.');
      return UI.render();
    }
    KT.motBuoc(() => {
      c.ppNamGTGT = Object.assign({}, c.ppNamGTGT, { [y]: el.value });
      KT.touch(true);
      if (c.autoSync !== '0') KT.autoResync();
    }, true);
    KT.logAct('Cách tính thuế GTGT từ năm ' + y + ': ' + (el.value === 'trucTiep' ? 'trực tiếp' : 'khấu trừ'), 1, true);
    UI.render();
    const n = KT.audit().filter(i => i.code === 'D43').length;
    UI.toast(
      'Từ năm ' +
        y +
        (el.value === 'trucTiep'
          ? ' tính thuế trực tiếp, khai 04/GTGT.' +
            (n ? ' Có ' + n + ' dòng thuế đầu vào cần cộng vào giá mua, xem ở Kiểm tra dữ liệu.' : '')
          : ' tính thuế theo khấu trừ, khai 01/GTGT.'),
    );
  };

  /* ================= 4. SOÁT THUẾ ĐẦU VÀO GHI NHẦM ================= */
  KT.soat.push(out => {
    S().journal.forEach(j => {
      const d = D.parse(j.ng);
      if (j.tag || !d || !/^133/.test(j.no || '') || (/^3331/.test(j.co || '') && !/^33312/.test(j.co)) || !T.trucTiep(d)) return;
      out.push({
        sev: 'warn',
        code: 'D43',
        group: 'Định khoản',
        msg: 'Thuế đầu vào ' + KT.f(KT.num(j.st)) + ' ghi Nợ ' + j.no + ', nhưng công ty tính thuế GTGT trực tiếp nên không được khấu trừ.',
        fix: 'Cộng vào giá mua: hàng hóa vào 156, chi phí vào 642, 641, 627.',
        id: j.id,
        ct: j.ct,
        date: d,
        go: 'ps',
      });
    });
  });
  const dongGoc = j =>
    S().journal.find(
      l =>
        l !== j &&
        !l.tag &&
        l.ct === j.ct &&
        D.parse(l.ng) === D.parse(j.ng) &&
        l.co === j.co &&
        /^(15|21|24|62|64|63|811)/.test(l.no || '') &&
        (!j.vatOf || l.id === j.vatOf),
    ) ||
    S().journal.find(
      l => l !== j && !l.tag && j.ct && l.ct === j.ct && D.parse(l.ng) === D.parse(j.ng) && /^(15|21|24|62|64|63|811)/.test(l.no || ''),
    );
  KT.fix.propose.boc((tiep, i) => {
    if (i.code !== 'D43') return tiep(i);
    const j = S().journal.find(l => l.id === i.id);
    if (!j) return null;
    const g = dongGoc(j),
      sua = () => {
        KT.touch(true);
        return '';
      };
    if (!g)
      return {
        key: 'D43|' + i.id,
        desc: 'Không thấy dòng hàng, chi phí của hóa đơn này. Ghi thẳng vào chi phí.',
        fields: [{ k: 'no', label: 'TK Nợ', value: '6427', list: 'fx-acc', w: 80 }],
        apply: v => {
          const a = String(v.no || '').trim();
          if (!KT.acc.has(a)) return 'TK chưa có trong hệ thống';
          j.no = a;
          delete j.vatOf;
          return sua();
        },
      };
    return {
      key: 'D43|' + i.id,
      desc: 'Cộng ' + KT.f(KT.num(j.st)) + ' vào dòng Nợ ' + g.no + ' “' + String(g.dg || '').slice(0, 50) + '”.',
      fields: [],
      apply: () => {
        if (g.co !== j.co) {
          j.no = g.no;
          j.vt = g.vt || '';
          j.dh = g.dh || '';
          delete j.vatOf;
          return sua();
        }
        g.st = KT.num(g.st) + KT.num(j.st);
        if (g.gia && KT.num(g.sl)) g.gia = Math.round((g.st / KT.num(g.sl)) * 100) / 100;
        g.mod = D.today();
        S().journal = S().journal.filter(l => l !== j);
        return sua();
      },
    };
  });
})(window);
