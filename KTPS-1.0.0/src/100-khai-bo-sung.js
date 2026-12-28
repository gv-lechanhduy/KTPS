// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== KHAI BỔ SUNG: giữ số trên tờ khai lúc nộp, so với số trong sổ, lập 01/KHBS và 01-1/KHBS, tính tiền chậm nộp, sổ theo dõi các lần bổ sung =====
   Lưu ở S.soql.kb[khóa tờ khai] = { ngay, ct: {mã: số đã khai}, sua: {mã: số đúng nhập tay}, ly, lan: [các lần đã nộp bổ sung] }. Khóa giống S.filings['done:…'].
   Khoản 5 Điều 12, Điều 16 Luật Quản lý thuế 108/2025/QH15; Điều 26 Nghị định 252/2026/NĐ-CP; mẫu theo Phụ lục I Thông tư 89/2026/TT-BTC, đối chiếu trên bản đăng lại. */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    E = KT.esc,
    T = KT.tax,
    F2 = KT.forms2,
    S = () => KT.S,
    num = KT.num,
    rnd = KT.rnd,
    f = v => KT.f(v, 1) || '0',
    dau = v => (v > 0 ? '+' : v < 0 ? '−' : '') + (KT.f(Math.abs(v)) || '0'),
    MUC = 0.0003, // 0,03% một ngày
    LOAI = /^(gtgt|tncn|tndnqt|qttncn|ntnn):[^@]+$/;
  const KB = (KT.kb = {});
  const kho = () => {
    const o = (S().soql = S().soql || {});
    return (o.kb = o.kb || {});
  };

  /* ================= 1. CHỈ TIÊU CỦA TỪNG TỜ KHAI ================= */
  const TNDN = [
    ['A1', 'Tổng lợi nhuận kế toán trước thuế'],
    ['B1', 'Các khoản điều chỉnh tăng lợi nhuận trước thuế'],
    ['B4', 'Các khoản chi không được trừ'],
    ['B8', 'Các khoản điều chỉnh giảm lợi nhuận trước thuế'],
    ['B12', 'Tổng thu nhập chịu thuế'],
    ['C2', 'Thu nhập miễn thuế'],
    ['C3', 'Lỗ được chuyển'],
    ['C4', 'Thu nhập tính thuế'],
    ['C9', 'Thuế được miễn, giảm'],
    ['C12', 'Thuế TNDN của hoạt động sản xuất kinh doanh'],
  ];
  const kyTN = k => T.periodsTN(k.slice(0, 4) + '-01-01', k.slice(0, 4) + '-12-31').find(p => p.key === k);
  /** tờ khai tính từ sổ hiện tại: { mau, ten, han, ct: [[mã, tên, số]], nop: mã số thuế phải nộp, tru: mã số được khấu trừ, tm: tiểu mục, tmCham, in } */
  KB.to = key => {
    const [loai, k] = [key.slice(0, key.indexOf(':')), key.slice(key.indexOf(':') + 1)];
    if (loai === 'gtgt') {
      const r = T.vatSeries(KT.compute().last || D.today()).find(x => x.per.key === k);
      if (!r) return null;
      const c = {
        loai,
        ky: r.per.label,
        per: r.per,
        han: T.deadline(S().company.kyGTGT, r.per),
        tm: ['1701', 'Thuế giá trị gia tăng'],
        tmCham: '4931',
      };
      if (r.truc)
        return Object.assign(c, {
          mau: '04/GTGT',
          ct: r.dong
            .flatMap(g => [
              [g.k, 'Doanh thu: ' + g.t, g.dt],
              [g.th, 'Thuế phải nộp: ' + g.t, g.thue],
            ])
            .concat([
              ['30', 'Cộng doanh thu chịu thuế', r.c[30]],
              ['31', 'Cộng số thuế phải nộp', r.c[31]],
              ['37', 'Thuế thu hộ, khấu trừ, nộp thay', r.c[37]],
            ]),
          nop: ['31', '37'],
          in: () => F2.gtgt04(r),
        });
      return Object.assign(c, {
        mau: '01/GTGT',
        ct: T.CT01.map(x => [x[0], x[1], num(r.v[x[0]])]),
        nop: ['40'],
        tru: '43',
        in: () => F2.gtgt(r),
      });
    }
    if (loai === 'tncn') {
      const per = kyTN(k);
      if (!per) return null;
      return {
        loai,
        mau: '05/KK-TNCN',
        ky: per.label,
        per,
        han: T.deadlineTN(per),
        ct: F2.ctTNCN(per).L.map(x => [x[0].slice(1, -1), x[1], x[2]]),
        nop: ['29'],
        tm: ['1001', 'Thuế thu nhập từ tiền lương, tiền công'],
        tmCham: '4917',
        in: () => F2.tncn(per),
      };
    }
    if (loai === 'ntnn') {
      const q = KT.nt.ky(k),
        cong = m => q.rows.reduce((s, r) => s + r[m], 0);
      return {
        loai,
        mau: '01/NTNN, NCCNN',
        ky: 'Tháng ' + D.chuThang(k),
        per: { from: k + '-01', to: D.eom(k), key: k },
        han: q.han,
        ct: [
          ['7', 'Doanh thu tính thuế GTGT', cong('G')],
          ['9', 'Thuế GTGT phải nộp', q.v],
          ['10', 'Doanh thu tính thuế TNDN', cong('dt')],
          ['13', 'Thuế TNDN phải nộp', q.c],
        ],
        nop: ['9', '13'],
        tm: ['1701, 1052', 'Thuế GTGT và TNDN nhà thầu nước ngoài'],
        tmCham: '4931, 4918',
        in: () => F2.ntnn(k),
      };
    }
    const y = +k,
      han = D.nextWorkday(D.iso(y + 1, 3, 31)),
      per = { from: D.iso(y, 1, 1), to: D.iso(y, 12, 31), key: k };
    if (loai === 'tndnqt') {
      const v = T.cit(y).v;
      return {
        loai,
        mau: '03/TNDN',
        ky: 'Năm ' + y,
        per,
        han,
        ct: TNDN.map(x => [x[0], x[1], num(v[x[0]])]),
        nop: ['C12'],
        tm: ['1052', 'Thuế thu nhập doanh nghiệp'],
        tmCham: '4918',
        in: () => F2.tndn(y),
      };
    }
    return {
      loai,
      mau: '05/QTT-TNCN',
      ky: 'Năm ' + y,
      per,
      han,
      ct: F2.ctQTT(y).map(x => [x[0].slice(1, -1), x[1], x[2]]),
      nop: ['28'],
      tm: ['1001', 'Thuế thu nhập từ tiền lương, tiền công'],
      tmCham: '4917',
      in: () => F2.qtt(y),
    };
  };

  /* ================= 2. SO SỐ ĐÃ NỘP VỚI SỐ ĐÚNG ================= */
  const chup = to => Object.fromEntries(to.ct.map(x => [x[0], rnd(x[2])]));
  /** đổi số được khấu trừ kỳ trước chuyển sang về đúng số đã khai: sai của kỳ trước không khai lại ở các kỳ sau */
  const giu22 = (m, c22) => {
    if (c22 == null || m[22] === c22) return m;
    const x = m[41] > 0 ? -m[41] : m['40a'],
      k = x + m[22] - c22,
      a = Math.max(0, k),
      b = Math.max(0, -k);
    return Object.assign({}, m, {
      22: c22,
      '40a': a,
      40: Math.max(0, a - m['40b']),
      41: b,
      42: Math.min(m[42], b),
      43: b - Math.min(m[42], b),
    });
  };
  /** kết quả so một tờ khai: null khi không lập được; cu = null khi chưa giữ số lúc nộp */
  KB.so = KT.nhoTheo(key => {
    const to = KB.to(key);
    if (!to) return null;
    const luu = kho()[key] || {},
      cu = luu.ct || null,
      sua = luu.sua || {};
    let moi = chup(to);
    if (to.mau === '01/GTGT' && cu) moi = giu22(moi, cu[22]);
    Object.keys(sua).forEach(k => {
      if (sua[k] !== '') moi[k] = num(sua[k]);
    });
    const dong = to.ct.map(([ma, ten]) => ({ ma, ten, cu: cu ? num(cu[ma]) : null, moi: num(moi[ma]) })),
      d = ma => (cu && ma ? num(moi[ma]) - num(cu[ma]) : 0),
      dNop = to.nop.reduce((s, k) => s + d(k), 0);
    dong.forEach(x => (x.lech = cu ? x.moi - x.cu : 0));
    return {
      key,
      to,
      cu,
      moi,
      dong,
      luu,
      dNop,
      dTru: d(to.tru),
      dRa: to.mau === '01/GTGT' ? d('35') : 0,
      dVao: to.mau === '01/GTGT' ? d('25') : 0,
      khop: !cu || dong.every(x => Math.abs(x.lech) <= 1),
    };
  });
  /** cách xử lý phần lệch: bs phải lập 01/KHBS; dc37 số đưa vào [37] (âm) hoặc [38] (dương) của kỳ này */
  KB.cach = x => {
    if (x.khop) return { t: 'Số trong sổ vẫn khớp tờ khai đã nộp.' };
    if (D.today() <= x.to.han)
      return { t: 'Còn trong hạn nộp: nộp lại tờ khai đúng, không cần 01/KHBS, không có tiền chậm nộp.', nopLai: 1 };
    if (D.today() > D.iso(+x.to.han.slice(0, 4) + 5, +x.to.han.slice(5, 7), +x.to.han.slice(8)))
      return { t: 'Đã quá 5 năm kể từ hạn nộp hồ sơ, không còn được tự khai bổ sung. Hỏi cơ quan thuế quản lý.' };
    if (x.to.mau === '01/GTGT' && x.dNop <= 0 && !x.dRa && x.dVao)
      return {
        t:
          'Chỉ sai thuế đầu vào và không làm tăng số phải nộp: không lập 01/KHBS, đưa ' +
          f(Math.abs(x.dVao)) +
          ' vào chỉ tiêu ' +
          (x.dVao > 0 ? '[38] điều chỉnh tăng' : '[37] điều chỉnh giảm') +
          ' của tờ khai kỳ này.',
        dc37: x.dVao,
      };
    return {
      bs: 1,
      dc37: x.dTru,
      t:
        (x.dNop > 0
          ? 'Phải nộp thêm ' + f(x.dNop) + ' và tiền chậm nộp: lập 01/KHBS cho kỳ này.'
          : x.dNop < 0
            ? 'Đã nộp thừa ' + f(-x.dNop) + ': lập 01/KHBS, số thừa bù vào kỳ sau hoặc xin hoàn.'
            : 'Số thuế không đổi nhưng chỉ tiêu trên tờ khai sai: lập 01/KHBS để sửa.') +
        (x.dTru
          ? ' Phần được khấu trừ chuyển kỳ sau ' +
            (x.dTru > 0 ? 'tăng' : 'giảm') +
            ' ' +
            f(Math.abs(x.dTru)) +
            ', đưa vào ' +
            (x.dTru > 0 ? '[38]' : '[37]') +
            ' của tờ khai kỳ này.'
          : ''),
    };
  };
  /** tiền chậm nộp của phần thuế tăng thêm, tính từ ngày sau hạn đến ngày liền trước ngày nộp */
  KB.cham = (x, ngayNop) => {
    const ngay = Math.max(0, D.diff(x.to.han, ngayNop) - 1);
    return { ngay, tien: x.dNop > 0 ? rnd(x.dNop * MUC * ngay) : 0 };
  };
  KB.ds = () =>
    Object.keys(S().filings)
      .filter(k => k.startsWith('done:') && S().filings[k] && LOAI.test(k.slice(5)))
      .map(k => KB.so(k.slice(5)))
      .filter(Boolean)
      .sort((a, b) => (a.to.per.to < b.to.per.to ? 1 : -1));

  /* giữ số ngay lúc đánh dấu đã nộp */
  UI.chg.done.boc((tiep, el) => {
    const key = el.dataset.key;
    if (LOAI.test(key)) {
      const k = kho(),
        to = el.checked && KB.to(key);
      if (to && !k[key]) k[key] = { ngay: D.today(), ct: chup(to) };
      else if (!el.checked && k[key] && !(k[key].lan || []).length) delete k[key];
    }
    return tiep(el);
  });
  UI.baoBoSung = key => {
    const x = S().filings['done:' + key] && KB.so(key);
    return x && !x.khop
      ? '<div class="notice warn"><b>Số trong sổ đã khác tờ khai lúc nộp</b> (' +
          x.dong.filter(q => Math.abs(q.lech) > 1).length +
          ' chỉ tiêu' +
          (x.dNop ? ', thuế phải nộp ' + dau(x.dNop) : '') +
          '). ' +
          E(KB.cach(x).t) +
          ' <button class="btn sm pri" data-a="kb100" data-k="' +
          E(key) +
          '">Xem và khai bổ sung</button></div>'
      : '';
  };
  KT.soat.push(out =>
    Object.keys((S().soql || {}).kb || {}).forEach(key => {
      const x = S().filings['done:' + key] && KB.so(key);
      if (x && !x.khop)
        out.push({
          sev: 'warn',
          code: 'T14',
          group: 'Tờ khai thuế',
          msg:
            'Tờ khai ' +
            x.to.mau +
            ' ' +
            x.to.ky.toLowerCase() +
            ' đã nộp khác số trong sổ' +
            (x.dNop ? ', thuế phải nộp ' + dau(x.dNop) : '') +
            '.',
          fix: KB.cach(x).t,
          id: '',
          ct: '',
          date: '',
          per: x.to.per,
          loai: x.to.loai,
          go: 'khbs',
        });
    }),
  );

  /* ================= 3. TỜ IN 01/KHBS, 01-1/KHBS ================= */
  const K = F2.khung,
    lanMoi = x => (x.luu.lan || []).length + 1,
    dauTo = (x, mau, ten, kem, lan) =>
      '<table style="width:100%"><tr><td></td><td style="width:46%;text-align:center"><b>Mẫu số: ' +
      mau +
      '</b><br><i>(Kèm theo Thông tư số 89/2026/TT-BTC của Bộ trưởng Bộ Tài chính)</i></td></tr></table><div style="text-align:center"><b>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</b><br><b><u>Độc lập – Tự do – Hạnh phúc</u></b></div><h2 style="text-align:center;margin:12px 0 2px;font-size:19px">' +
      ten +
      '</h2>' +
      kem +
      [
        ['01', 'Mẫu tờ khai', x.to.mau],
        ['02', 'Mã giao dịch điện tử', x.luu.maGD || K.cham(30)],
        ['03', 'Kỳ tính thuế', x.to.ky],
        ['04', 'Bổ sung lần thứ', lan],
        ['05', 'Tên người nộp thuế', S().company.name || ''],
        ['06', 'Mã số thuế', S().company.mst || ''],
      ]
        .map(q => '<p style="margin:3px 0">[' + q[0] + '] ' + q[1] + ': <b>' + E(q[2]) + '</b></p>')
        .join(''),
    B = q => '<tr style="font-weight:700">' + q + '</tr>',
    CAM = '<p>Tôi cam đoan số liệu, tài liệu khai trên là đúng và chịu trách nhiệm trước pháp luật về những số liệu, tài liệu đã khai.</p>';
  F2.khbs = (x, ngayKhai, ngayNop) => {
    const c = KB.cham(x, ngayNop),
      lan = lanMoi(x),
      muc = (t, ma, v, ten) =>
        '<p style="margin:10px 0 0"><b>' +
        t +
        '</b></p>' +
        K.bang(K.th('STT', 40) + K.th('Tên tiểu mục') + K.th(ten, 190), [
          v ? '<tr>' + K.o(1, K.GI) + K.o(x.to.tm[0] + ' – ' + x.to.tm[1]) + K.o(dau(v), K.PH) + '</tr>' : '',
          B(K.o('') + K.o('Tổng cộng') + K.o('[' + ma + '] ' + dau(v), K.PH)),
        ]);
    const dv =
      '<p style="margin:3px 0">[07] Tổ chức, cá nhân làm dịch vụ thuế (nếu có): ' +
      K.cham(30) +
      ' [08] Mã số thuế: ' +
      K.cham(18) +
      ' [09] Hợp đồng số: ' +
      K.cham(12) +
      ' ngày ' +
      K.cham(12) +
      '</p>';
    const lech = x.dong.filter(q => Math.abs(q.lech) > 1),
      nghia = q => (x.to.nop.includes(q.ma) || q.ma === x.to.tru ? dau(q.lech) : '');
    return (
      '<div style="page-break-after:always">' +
      K.goi(
        dauTo(x, '01/KHBS', 'TỜ KHAI BỔ SUNG', '', lan) +
          dv +
          '<p style="margin:10px 0 0"><b>A. Xác định tăng, giảm số thuế phải nộp, tiền chậm nộp, số được khấu trừ, số đề nghị hoàn</b> <i>(đơn vị: đồng Việt Nam)</i></p><p style="margin:8px 0 0"><b>I. Số thuế phải nộp điều chỉnh tăng, giảm và tiền chậm nộp</b></p>' +
          muc('1. Số thuế phải nộp trên tờ khai', '10', x.dNop, 'Số thuế phải nộp tăng (+), giảm (−)') +
          muc('2. Số thuế phải nộp trên phụ lục phân bổ', '11', 0, 'Số thuế phải nộp tăng (+), giảm (−)') +
          '<p style="margin:10px 0 0"><b>3. Tiền chậm nộp</b></p><p style="margin:3px 0">a) Số ngày chậm nộp đến ngày ' +
          D.fmt(ngayNop) +
          ': <b>' +
          (x.dNop > 0 ? c.ngay : 0) +
          '</b></p><p style="margin:3px 0">b) Số tiền chậm nộp tăng (+), giảm (−): <b>' +
          dau(c.tien) +
          '</b></p>' +
          muc('II. Số thuế được khấu trừ điều chỉnh tăng, giảm', '12', x.dTru, 'Số được khấu trừ tăng (+), giảm (−)') +
          muc('III. Số thuế đề nghị hoàn điều chỉnh tăng, giảm', '13', 0, 'Số đề nghị hoàn tăng (+), giảm (−)') +
          '<p style="margin:10px 0 0"><b>B. Số thuế thu hồi hoàn và tiền chậm nộp (nếu có):</b> không có</p>' +
          CAM +
          K.ky(),
      ) +
      '</div>' +
      K.goi(
        dauTo(
          x,
          '01-1/KHBS',
          'BẢN GIẢI TRÌNH KHAI BỔ SUNG',
          '<div style="text-align:center"><i>(Kèm theo Tờ khai bổ sung mẫu số 01/KHBS)</i></div>',
          lan,
        ) +
          '<p style="margin:10px 0 0"><b>A. Thông tin khai bổ sung</b> <i>(đơn vị: đồng Việt Nam)</i></p>' +
          K.bang(
            K.th('STT', 36) +
              K.th('Tên chỉ tiêu điều chỉnh') +
              K.th('Mã số chỉ tiêu', 56) +
              K.th('Số đã kê khai', 96) +
              K.th('Số điều chỉnh', 96) +
              K.th('Chênh lệch', 92) +
              K.th('Điều chỉnh tăng, giảm nghĩa vụ thuế', 92) +
              K.th('Lý do', 120),
            [
              '<tr>' + ['(1)', '(2)', '(3)', '(4)', '(5)', '(6)=(5)−(4)', '(7)', '(8)'].map(q => K.o(q, K.GI)).join('') + '</tr>',
              ...lech.map(
                (q, i) =>
                  '<tr>' +
                  K.o(i + 1, K.GI) +
                  K.o(E(q.ten)) +
                  K.o('[' + q.ma + ']', K.GI) +
                  K.o(f(q.cu), K.PH) +
                  K.o(f(q.moi), K.PH) +
                  K.o(dau(q.lech), K.PH) +
                  K.o(nghia(q), K.PH) +
                  K.o(i ? '' : E(x.luu.ly || '')) +
                  '</tr>',
              ),
              ...[
                ['phải nộp', '07', x.dNop],
                ['khấu trừ', '08', x.dTru],
                ['đề nghị hoàn', '09', 0],
              ].map(q =>
                B(
                  '<td colspan="6" style="border:1px solid #000;padding:4px 6px">Tổng cộng (tăng +, giảm −) ' +
                    q[0] +
                    '</td>' +
                    K.o('[' + q[1] + '] ' + dau(q[2]), K.PH) +
                    K.o(''),
                ),
              ),
            ],
          ) +
          '<p><b>B. Tài liệu kèm theo:</b> tờ khai ' +
          E(x.to.mau) +
          ' đã sửa; hóa đơn, chứng từ của các khoản điều chỉnh.</p><p>Ngày khai bổ sung: ' +
          D.fmt(ngayKhai) +
          '</p>' +
          CAM +
          K.ky(),
      )
    );
  };
  /** tờ khai của kỳ gốc, đánh dấu lần bổ sung */
  F2.toBoSung = x =>
    x.to
      .in()
      .replace('[02] Lần đầu: [X]', '[02] Lần đầu: [ &nbsp;]')
      .replace('[03] Bổ sung lần thứ: [ &nbsp;]', '[03] Bổ sung lần thứ: [ <b>' + lanMoi(x) + '</b> ]');

  /** sổ theo dõi tờ khai đã nộp và các lần khai bổ sung */
  KT.rep.khaiBoSung = () => {
    const n = (k, t) => ({ k, t, f: 'n', a: 'r' }),
      L = KB.ds(),
      tu = L.map(x => x.to.per.from).sort()[0] || D.today();
    return {
      form: '',
      title: 'SỔ THEO DÕI TỜ KHAI THUẾ VÀ KHAI BỔ SUNG',
      sub: '',
      period: { from: tu, to: D.today() },
      cols: [
        { k: 'mau', t: 'Tờ khai' },
        { k: 'ky', t: 'Kỳ' },
        { k: 'han', t: 'Hạn nộp', f: 'd' },
        { k: 'lan', t: 'Lần' },
        { k: 'ngay', t: 'Ngày khai', f: 'd' },
        n('thue', 'Thuế phải nộp'),
        n('dNop', 'Tăng, giảm'),
        n('cham', 'Tiền chậm nộp'),
        { k: 'ly', t: 'Lý do', w: 180 },
      ],
      rows: L.flatMap(x => {
        const thue = m => (m ? x.to.nop.reduce((s, k) => s + num(m[k]), 0) : 0),
          B = x.luu.lan || [],
          chung = { mau: x.to.mau, ky: x.to.ky, han: x.to.han };
        return [
          Object.assign({ lan: 'Lần đầu', ngay: B.length ? '' : x.luu.ngay || '', thue: thue(B.length ? B[0].cu : x.cu) }, chung),
        ].concat(
          B.map(q =>
            Object.assign(
              {
                lan: q.lan ? 'Bổ sung ' + q.lan : 'Điều chỉnh ' + q.vao,
                ngay: q.ngay,
                thue: thue(q.moi),
                dNop: q.dNop,
                cham: q.cham,
                ly: q.ly,
              },
              chung,
            ),
          ),
        );
      }),
    };
  };

  /* ================= 4. MÀN HÌNH ================= */
  const r = (v, c) => '<td class="r' + (c ? ' ' + c : '') + '">' + v + '</td>',
    nut = (a, t, c, d) => '<button class="btn' + (c ? ' ' + c : '') + '" data-a="' + a + '"' + (d || '') + '>' + t + '</button>',
    st = () => (UI.sub.khbs = UI.sub.khbs || {}),
    ngayO = k => D.parse(st()[k] || '') || D.today(),
    luu = g => {
      KT.motBuoc(() => {
        g();
        KT.touch(true);
      }, true);
      UI.render();
    };
  const chiTiet = x => {
    const c = KB.cach(x),
      cham = KB.cham(x, ngayO('nop'));
    return (
      '<div class="card"><div class="row"><h2 style="margin:0">' +
      E(x.to.mau + ', ' + x.to.ky.toLowerCase()) +
      '</h2><span class="sp"></span>' +
      nut('kb100', 'Thu gọn', 'sm', ' data-k=""') +
      '</div><p class="muted small">Hạn nộp ' +
      D.fmt(x.to.han) +
      (x.luu.ngay ? ', giữ số lúc nộp ngày ' + D.fmt(x.luu.ngay) : '') +
      '</p>' +
      (x.cu
        ? '<div class="notice ' + (x.khop ? 'ok' : 'warn') + '"><b>' + E(c.t) + '</b></div>'
        : '<div class="notice warn">Tờ khai này nộp trước khi phần mềm giữ số. Nhập số trên tờ khai đã nộp vào cột “Đã kê khai”, hoặc ' +
          nut('kb100lay', 'Lấy số trong sổ hiện tại', 'sm', ' data-k="' + E(x.key) + '"') +
          ' nếu từ lúc nộp chưa sửa gì.</div>') +
      '<div class="tw" style="max-height:52vh"><table class="t"><thead><tr><th>Mã</th><th>Chỉ tiêu</th><th class="r">Đã kê khai</th><th class="r">Số đúng</th><th class="r">Chênh lệch</th></tr></thead><tbody>' +
      x.dong
        .filter(q => !x.cu || st().du || q.cu || q.moi)
        .map(q => {
          const o = (cot, v, cho) =>
              '<input class="num" size="14" data-c="kb100o" data-cot="' +
              cot +
              '" data-k="' +
              E(q.ma) +
              '" value="' +
              E(v == null || v === '' ? '' : f(v)) +
              '" placeholder="' +
              E(cho) +
              '" aria-label="' +
              E(q.ten) +
              '">',
            sua = (x.luu.sua || {})[q.ma];
          return (
            '<tr' +
            (Math.abs(q.lech) > 1 ? ' style="background:var(--warn-soft)"' : '') +
            '><td>[' +
            E(q.ma) +
            ']</td><td>' +
            E(q.ten) +
            '</td>' +
            r(o('ct', q.cu, '')) +
            r(o('sua', sua, f(q.moi))) +
            r(Math.abs(q.lech) > 1 ? '<b>' + dau(q.lech) + '</b>' : '–') +
            '</tr>'
          );
        })
        .join('') +
      '</tbody></table></div><p class="small muted">Cột “Số đúng” lấy từ sổ. Chỉ nhập đè khi sửa sai bằng bút toán ở kỳ sau nên sổ kỳ này không đổi.' +
      (x.cu
        ? ' <label class="row small" style="display:inline-flex;gap:5px"><input type="checkbox" data-c="kb100du"' +
          (st().du ? ' checked' : '') +
          '> Hiện cả chỉ tiêu bằng 0</label>'
        : '') +
      '</p>' +
      (x.khop
        ? ''
        : '<div class="row" style="gap:12px;flex-wrap:wrap;align-items:end;margin-top:10px">' +
          (c.bs
            ? '<label class="f">Ngày nộp tiền<input size="10" data-c="kb100n" data-k="nop" value="' +
              D.fmt(ngayO('nop')) +
              '"></label><label class="f">Mã giao dịch tờ khai lần đầu<input size="22" data-c="kb100l" data-k="maGD" value="' +
              E(x.luu.maGD || '') +
              '"></label>'
            : '') +
          '<label class="f" style="flex:1;min-width:240px">Lý do<input data-c="kb100l" data-k="ly" value="' +
          E(x.luu.ly || '') +
          '" placeholder="Ví dụ: kê khai sót hóa đơn bán ra số 125"></label></div>' +
          (c.bs && x.dNop > 0
            ? '<p>Tiền chậm nộp: ' +
              f(x.dNop) +
              ' × 0,03% × ' +
              cham.ngay +
              ' ngày = <b>' +
              f(cham.tien) +
              '</b>. Tổng phải nộp <b>' +
              f(x.dNop + cham.tien) +
              '</b> (tiểu mục thuế ' +
              x.to.tm[0] +
              ', chậm nộp ' +
              x.to.tmCham +
              ').</p>'
            : '') +
          '<div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap">' +
          (c.bs ? nut('kb100in', 'Xem 01/KHBS và giải trình') + nut('kb100to', 'Xem tờ khai đã sửa') : '') +
          (c.nopLai ? nut('kb100to', 'Xem tờ khai đã sửa') : '') +
          nut(
            'kb100xong',
            c.bs ? 'Đã nộp tờ khai bổ sung' : c.nopLai ? 'Đã nộp lại tờ khai' : 'Đưa vào ' + (c.dc37 > 0 ? '[38]' : '[37]') + ' kỳ này',
            'pri',
          ) +
          '</div>') +
      '</div>'
    );
  };
  UI.route('khbs', 'Khai bổ sung (01/KHBS)', 'Thuế', false, () => {
    const L = KB.ds(),
      x = st().k && L.find(q => q.key === st().k),
      lan = L.flatMap(q => (q.luu.lan || []).map(n => [q, n]));
    return (
      '<div class="ph"><div><h1>Khai bổ sung hồ sơ thuế</h1><div class="sub">Đánh dấu “Đã nộp tờ khai” thì phần mềm giữ lại số lúc nộp. Sau đó sửa sổ làm số đổi, tờ khai sẽ báo lệch ở đây.</div></div></div>' +
      (x ? chiTiet(x) : '') +
      '<div class="card"><div class="row"><h2 style="margin:0">Các tờ khai đã nộp</h2><span class="sp"></span>' +
      nut('kb100so', 'In sổ theo dõi', 'sm') +
      '</div>' +
      (L.length
        ? '<div class="tw"><table class="t"><thead><tr><th>Tờ khai</th><th>Kỳ</th><th class="r">Thuế đã khai</th><th class="r">Số đúng</th><th>Tình trạng</th><th></th></tr></thead><tbody>' +
          L.map(q => {
            const s = m => q.to.nop.reduce((t, k) => t + num(m[k]), 0);
            return (
              '<tr><td>' +
              E(q.to.mau) +
              '</td><td>' +
              E(q.to.ky) +
              '</td>' +
              r(q.cu ? f(s(q.cu)) : '–') +
              r(f(s(q.moi))) +
              '<td>' +
              (!q.cu
                ? '<span class="pill">Chưa giữ số lúc nộp</span>'
                : q.khop
                  ? '<span class="pill ok">Khớp</span>'
                  : '<span class="pill warn">Lệch ' + q.dong.filter(d => Math.abs(d.lech) > 1).length + ' chỉ tiêu</span>') +
              ((q.luu.lan || []).length ? ' <span class="muted small">đã bổ sung ' + q.luu.lan.length + ' lần</span>' : '') +
              '</td><td>' +
              nut('kb100', 'Xem', 'sm' + (q.cu && !q.khop ? ' pri' : ''), ' data-k="' + E(q.key) + '"') +
              '</td></tr>'
            );
          }).join('') +
          '</tbody></table></div>'
        : '<p class="muted">Chưa đánh dấu tờ khai nào đã nộp. Mở tờ khai GTGT, TNCN, TNDN hoặc nhà thầu, nộp xong thì tích “Đã nộp tờ khai”.</p>') +
      '</div>' +
      (lan.length
        ? '<div class="card"><h2>Sổ theo dõi khai bổ sung</h2><div class="tw"><table class="t"><thead><tr><th>Ngày khai</th><th>Tờ khai, kỳ</th><th>Lần</th><th class="r">Thuế tăng, giảm</th><th class="r">Tiền chậm nộp</th><th>Điều chỉnh khấu trừ</th><th>Lý do</th></tr></thead><tbody>' +
          lan
            .map(
              ([q, n]) =>
                '<tr><td>' +
                D.fmt(n.ngay) +
                '</td><td>' +
                E(q.to.mau + ', ' + q.to.ky) +
                '</td><td>' +
                (n.lan || 'Kỳ này') +
                '</td>' +
                r(dau(n.dNop)) +
                r(f(n.cham)) +
                '<td>' +
                (n.dc37 ? dau(n.dc37) + ' vào ' + E(n.vao || '') : '') +
                '</td><td>' +
                E(n.ly || '') +
                '</td></tr>',
            )
            .join('') +
          '</tbody></table></div></div>'
        : '')
    );
  });
  UI.act.kb100so = () => {
    UI.cur = KT.rep.khaiBoSung();
    UI.act.printrep();
  };
  const xem = () => KB.so(st().k);
  UI.act.kb100 = el => {
    st().k = el.dataset.k;
    if (UI.at === 'khbs') UI.render();
    else UI.go('khbs');
  };
  UI.act.kb100lay = el =>
    luu(() => (kho()[el.dataset.k] = Object.assign(kho()[el.dataset.k] || {}, { ngay: D.today(), ct: chup(KB.to(el.dataset.k)) })));
  UI.chg.kb100o = el => {
    const x = xem(),
      o = (kho()[x.key] = kho()[x.key] || {}),
      v = el.value.trim(),
      cot = el.dataset.cot;
    luu(() => {
      if (cot === 'ct' && !o.ct) o.ct = chup(x.to); // ô chưa nhập thì coi như đúng bằng sổ
      const m = (o[cot] = Object.assign({}, o[cot]));
      if (v === '') {
        if (cot === 'sua') delete m[el.dataset.k];
        else m[el.dataset.k] = 0;
      } else m[el.dataset.k] = num(v);
    });
  };
  UI.chg.kb100l = el => {
    const o = (kho()[st().k] = kho()[st().k] || {});
    luu(() => (o[el.dataset.k] = el.value.trim()));
  };
  UI.chg.kb100du = el => {
    st().du = el.checked;
    UI.render();
  };
  UI.chg.kb100n = el => {
    st()[el.dataset.k] = el.value;
    UI.render();
  };
  UI.act.kb100in = () => {
    const x = xem();
    UI.preview('Khai bổ sung ' + x.to.mau + ' ' + x.to.ky.toLowerCase(), F2.khbs(x, D.today(), ngayO('nop')), {
      name: 'khai-bo-sung-' + x.key.replace(/\W+/g, '-'),
    });
  };
  UI.act.kb100to = () => {
    const x = xem();
    UI.preview('Tờ khai ' + x.to.mau + ' đã sửa, ' + x.to.ky.toLowerCase(), F2.toBoSung(x), {
      name: 'to-khai-bo-sung-' + x.key.replace(/\W+/g, '-'),
      land: x.to.loai === 'ntnn',
    });
  };
  /** kỳ GTGT đầu tiên sau kỳ sai mà chưa nộp tờ khai */
  const kyNay = x =>
    T.vatSeries(KT.compute().last).find(p => p.per.from > x.to.per.to && !p.truc && !S().filings['done:gtgt:' + p.per.key]);
  UI.act.kb100xong = () => {
    const x = xem(),
      c = KB.cach(x),
      cham = c.bs ? KB.cham(x, ngayO('nop')) : { tien: 0 },
      n = c.dc37 ? kyNay(x) : null;
    if (c.dc37 && !n && !c.bs) return UI.toast('Sổ chưa có kỳ GTGT nào sau kỳ này đang chờ nộp. Nhập chứng từ của kỳ này rồi làm lại.');
    if (!x.luu.ly) return UI.toast('Ghi lý do trước, vì bản giải trình phải nêu lý do');
    const ngay = D.today(),
      ghiCham = cham.tien > 0 && !(S().lockedUntil && ngayO('nop') <= S().lockedUntil);
    luu(() => {
      const o = kho()[x.key];
      o.lan = o.lan || [];
      if (!c.nopLai)
        o.lan.push({
          lan: c.bs ? o.lan.filter(q => q.lan).length + 1 : 0,
          ngay,
          cu: x.cu,
          moi: x.moi,
          ly: o.ly,
          dNop: x.dNop,
          cham: cham.tien,
          dc37: c.dc37 || 0,
          vao: n ? (c.dc37 > 0 ? '[38] ' : '[37] ') + n.per.label.toLowerCase() : '',
        });
      if (n) {
        const k = 'gtgt:' + n.per.key,
          fl = (S().filings[k] = Object.assign({}, S().filings[k])),
          truoc = T.vatSeries(KT.compute().last)
            .filter(p => p.per.to < n.per.from)
            .pop(),
          daKhai = truoc && S().filings['done:gtgt:' + truoc.per.key] && (kho()['gtgt:' + truoc.per.key] || {}).ct;
        if (fl.c22 == null || fl.c22 === '') fl.c22 = daKhai ? num(daKhai[43]) : num(n.v[22]) - c.dc37;
        const m = c.dc37 > 0 ? 'a38' : 'a37';
        fl[m] = num(fl[m]) + Math.abs(c.dc37);
      }
      Object.assign(o, { ct: x.moi, ngay, sua: {}, ly: '' });
      if (ghiCham)
        S().journal.push({
          id: KT.newId(),
          ct: 'KB' + ngay.slice(2, 4) + ngay.slice(5, 7) + '-' + ngay.slice(8),
          ng: ngayO('nop'),
          dg: 'Tiền chậm nộp thuế, khai bổ sung ' + x.to.mau + ' ' + x.to.ky.toLowerCase(),
          no: '811',
          co: '3339',
          st: cham.tien,
          tn: 'PHAT',
          mod: ngay,
        });
      KT.logAct('Khai bổ sung ' + x.to.mau + ' ' + x.to.ky, 1, true);
    });
    UI.toast(
      'Đã ghi nhận' +
        (ghiCham ? ', đã ghi ' + f(cham.tien) + ' tiền chậm nộp vào 811' : '') +
        (n ? '; điều chỉnh ' + n.per.label.toLowerCase() : ''),
    );
  };
})(window);
