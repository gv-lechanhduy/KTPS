// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== HOÀN THUẾ GTGT: số được hoàn, điều kiện, chỗ hồ sơ còn vướng, Phụ lục 01-8/GTGT · tên dùng riêng có đuôi 108 =====
   Căn cứ Điều 15 Luật Thuế giá trị gia tăng 48/2024/QH15 (sửa đổi bởi Luật 149/2025/QH15), Thông tư 89/2026/TT-BTC.
   Lựa chọn mỗi lần hoàn lưu ở S.filings['hoan:KỲ CUỐI'] = { k: trường hợp, tu, rieng: thuế đầu vào hạch toán riêng, dau: thuế đầu vào dự án, ht: hình thức nhận } */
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
    F = n => f(n) || '0',
    HT = (KT.hoan = {});
  const muc = () => Object.assign({ nguong: 300e6, tran: 0.1 }, ((S().legal || {}).gtgt || {}).hoan);
  HT.LOAI = [
    ['xk', 'Xuất khẩu hàng hóa, dịch vụ', 'khoản 1 Điều 15'],
    ['dt', 'Dự án đầu tư mới, mở rộng', 'khoản 2 Điều 15'],
    ['5', 'Chỉ bán hàng, dịch vụ thuế suất 5%', 'khoản 3 Điều 15'],
    ['gt', 'Giải thể, phá sản', 'khoản 4 Điều 15'],
  ];
  const chuoi = () => T.vatSeries(KT.compute().last || D.today()).filter(x => !x.truc),
    luu = k => S().filings['hoan:' + k] || {};

  /* ================= 1. TÍNH SỐ ĐƯỢC HOÀN ================= */
  /** den: khóa kỳ khai cuối của lần hoàn. Trả về null nếu chưa có kỳ nào khai theo phương pháp khấu trừ */
  HT.tinh = KT.nhoTheo(den => {
    const R = chuoi(),
      M = muc();
    if (!R.length) return null;
    let j = R.findIndex(x => x.per.key === den);
    if (j < 0) j = R.length - 1;
    const L = luu(R[j].per.key),
      s = (k, a) => rnd(a.reduce((t, x) => t + num(x.v[k]), 0));
    /* mặc định tính từ sau lần đề nghị hoàn gần nhất */
    let i = R.findIndex(x => x.per.key === L.tu);
    if (i < 0 || i > j) {
      i = 0;
      for (let q = 0; q < j; q++) if (num(R[q].v[42]) > 0) i = q + 1;
    }
    const ky = R.slice(i, j + 1),
      cuoi = R[j],
      xk = s(29, ky),
      chiu = xk + s(30, ky) + s(32, ky),
      tongRa = chiu + s(26, ky) + s('32a', ky),
      vao = rnd(num(ky[0].v[22]) + s(25, ky) + s(38, ky) + s(39, ky) + s('39a', ky) - s(37, ky)),
      ra = s(28, ky),
      loai = L.k || (xk ? 'xk' : chiu && s(30, ky) === chiu ? '5' : S().journal.some(l => /^1332/.test(l.no || '')) ? 'dt' : 'xk'),
      con41 = num(cuoi.v[41]),
      r = { R, ky, cuoi, loai, xk, chiu, vao, ra, con41, L, dong: [], dk: [] },
      dong = (t, v, dam) => r.dong.push([t, v, dam]);
    if (loai === 'xk') {
      const tyLe = chiu ? xk / chiu : 0,
        rieng = L.rieng !== undefined && L.rieng !== '' ? num(L.rieng) : null,
        cho = rieng == null ? rnd(vao * tyLe) : rieng,
        noiDia = ra - (vao - cho),
        sau = rnd(cho - Math.max(0, noiDia)),
        tran = rnd(xk * M.tran);
      dong('Doanh thu xuất khẩu (thuế suất 0%) trong kỳ hoàn', xk);
      dong('Tổng doanh thu chịu thuế', chiu);
      dong('Thuế đầu vào được khấu trừ, gồm số kỳ trước chuyển sang', vao);
      dong(
        rieng == null
          ? 'Phần của hàng xuất khẩu, chia theo tỷ lệ doanh thu ' + KT.pct(tyLe, 2)
          : 'Phần của hàng xuất khẩu, theo số hạch toán riêng',
        cho,
      );
      dong(noiDia > 0 ? 'Trừ thuế phải nộp của phần bán trong nước' : 'Phần bán trong nước không phải nộp thuế', Math.max(0, noiDia));
      dong('Còn lại', sau, 1);
      dong('Mức hoàn cao nhất, ' + KT.pct(M.tran, 0) + ' doanh thu xuất khẩu', tran);
      Object.assign(r, {
        cho,
        tyLe,
        noiDia,
        sau,
        tran,
        duNguong: sau >= M.nguong,
        duoc: Math.max(0, Math.min(sau, tran, con41)),
        vuot: Math.max(0, Math.min(sau, con41) - tran),
      });
    } else if (loai === 'dt') {
      const [a, b] = [ky[0].per.from, cuoi.per.to],
        so = rnd(
          KT.compute()
            .lines.filter(l => l.date <= b && l.date >= a && /^1332/.test(l.no))
            .reduce((t, l) => t + l.amt, 0),
        ),
        da = L.dau !== undefined && L.dau !== '' ? num(L.dau) : so,
        nop = Math.max(0, ra - (vao - da)),
        sau = rnd(da - nop);
      dong('Thuế đầu vào của dự án đầu tư (Nợ 1332 trong kỳ, sửa được)', da);
      dong('Bù trừ với thuế phải nộp của phần đang kinh doanh', nop);
      dong('Còn lại', sau, 1);
      Object.assign(r, { dau: da, sau, duNguong: sau >= M.nguong, duoc: Math.max(0, Math.min(sau, con41)) });
    } else if (loai === '5') {
      const thang = ky.reduce((t, x) => t + D.monthsBetween(D.ym(x.per.from), D.ym(x.per.to)) + 1, 0),
        chi = chiu > 0 && Math.abs(s(30, ky) - chiu) < 1 && !s(26, ky);
      dong('Doanh thu thuế suất 5%', s(30, ky));
      dong('Tổng doanh thu trong kỳ hoàn', tongRa);
      dong('Thuế đầu vào chưa khấu trừ hết đến cuối kỳ, chỉ tiêu [41]', con41, 1);
      Object.assign(r, { thang, chi, sau: con41, duNguong: con41 >= M.nguong && thang >= 12, duoc: con41 });
      r.dk.push([
        chi,
        'Chỉ bán hàng hóa, dịch vụ thuế suất 5%',
        chi ? '' : 'Trong kỳ có doanh thu thuế suất khác: phải phân bổ theo tỷ lệ, xem lại trước khi nộp.',
      ]);
      r.dk.push([thang >= 12, 'Đủ 12 tháng hoặc 4 quý liên tục', 'Đang có ' + thang + ' tháng.']);
    } else {
      dong('Thuế đầu vào chưa khấu trừ hết đến cuối kỳ, chỉ tiêu [41]', con41, 1);
      Object.assign(r, { sau: con41, duNguong: con41 > 0, duoc: con41 });
    }

    /* ---- điều kiện chung ---- */
    const c = S().company;
    if (loai !== 'gt')
      r.dk.unshift([
        r.sau >= M.nguong,
        'Còn lại từ ' + F(M.nguong) + ' trở lên',
        'Đang có ' + F(Math.max(0, r.sau)) + '. Chưa đủ thì chuyển khấu trừ tiếp.',
      ]);
    if (loai === 'xk') r.dk.push([xk > 0, 'Có doanh thu thuế suất 0%', 'Hóa đơn xuất khẩu ghi thuế suất 0% ở Sổ PS.']);
    if (loai === 'dt') {
      const K = KT.capital();
      r.dk.push([
        K.vdl > 0 && K.tot >= K.vdl - 1,
        'Đã góp đủ vốn điều lệ',
        'Đăng ký ' + F(K.vdl) + ', đã góp ' + F(K.tot) + '. Chưa góp đủ thì không được hoàn, chuyển kỳ sau.',
      ]);
    }
    r.dk.push([T.khauTru(cuoi.per.to), 'Tính thuế theo phương pháp khấu trừ', '']);
    r.dk.push([
      !!c.tknh || KT.trung.nganHang().some(a => a.stk),
      'Có tài khoản ngân hàng đứng tên công ty',
      'Khai số tài khoản ở Khai báo ban đầu, bước Ngân hàng.',
    ]);
    r.dat = r.dk.every(x => x[0]) && r.duoc > 0;
    return r;
  });

  /* ================= 2. CHỖ HỒ SƠ CÒN VƯỚNG ================= */
  /** [{ t: việc, vi, l: [id dòng], tien }] những thứ cơ quan thuế thường hỏi khi kiểm hồ sơ hoàn */
  HT.vuong = r => {
    const ra = [],
      nhom = (ds, t, vi, sai) => ds.length && ra.push({ t, vi, sai, tien: ds.reduce((s, x) => s + x.tax, 0), l: ds.map(x => x.l.id) }),
      vao = r.ky.flatMap(x => x.inn);
    nhom(
      vao.filter(x => !x.eligible && x.cashFlag),
      'Hóa đơn từ 5 triệu trả tiền mặt',
      'Không được khấu trừ nên không được hoàn. Trả nhầm cách ghi thì sửa TK Có.',
      ['co'],
    );
    nhom(
      vao.filter(x => !x.eligible && !x.cashFlag),
      'Thuế đầu vào chưa đủ điều kiện khấu trừ',
      'Thiếu số hóa đơn hoặc đã đánh dấu không khấu trừ.',
      ['hd', 'kh', 'nhd'],
    );
    nhom(
      vao.filter(x => x.eligible && !x.mst),
      'Người bán chưa có mã số thuế',
      'Bảng kê hóa đơn cần mã số thuế người bán để đối chiếu.',
      ['dt'],
    );
    nhom(
      vao.filter(
        x =>
          x.eligible &&
          /^331/.test(x.l.co || '') &&
          x.l.pt &&
          KT.compute().bal('331', r.cuoi.per.to, { dt: x.l.pt }) < -0.5 &&
          x.base + x.tax >= 5e6,
      ),
      'Mua chịu, chưa trả hết tiền cho người bán',
      'Trả qua ngân hàng rồi mới đủ chứng từ thanh toán. Chưa đến hạn thì chuẩn bị hợp đồng ghi rõ hạn trả.',
      [],
    );
    if (r.loai === 'xk') {
      const ban = r.ky.flatMap(x => x.zero.filter(z => z.code === '0').concat(x.out.filter(z => z.rate === '0')));
      const thu = ban.filter(z => /^111/.test(z.l.no || ''));
      if (thu.length)
        ra.push({
          t: 'Tiền hàng xuất khẩu thu bằng tiền mặt',
          vi: 'Hàng xuất khẩu phải được thanh toán qua ngân hàng mới được áp dụng 0% và hoàn thuế.',
          sai: ['no'],
          tien: thu.reduce((s, x) => s + x.base, 0),
          l: thu.map(x => x.l.id),
        });
      const no = ban.filter(z => /^131/.test(z.l.no || '') && z.l.pt && KT.compute().bal('131', KT.compute().last, { dt: z.l.pt }) > 0.5);
      if (no.length)
        ra.push({
          t: 'Khách nước ngoài còn nợ tiền hàng',
          vi: 'Cần chứng từ thanh toán qua ngân hàng, hoặc hợp đồng ghi trả chậm.',
          sai: [],
          tien: no.reduce((s, x) => s + x.base, 0),
          l: no.map(x => x.l.id),
        });
    }
    return ra;
  };
  /** giấy tờ cần chuẩn bị theo trường hợp */
  HT.giay = loai =>
    [
      ['Tờ khai 01/GTGT có ghi số đề nghị hoàn ở chỉ tiêu [42]', 'Công ty lập', 1],
      ['Phụ lục đề nghị hoàn thuế 01-8/GTGT', 'Công ty lập', 1],
    ].concat(
      {
        xk: [
          ['Hợp đồng bán hàng, gia công, dịch vụ với bên nước ngoài', 'Hai bên ký', 1],
          ['Tờ khai hải quan đã thông quan (hàng hóa)', 'Hải quan', 1],
          ['Hóa đơn thương mại, phiếu đóng gói, vận đơn', 'Công ty, hãng vận chuyển', 1],
          ['Chứng từ khách trả tiền qua ngân hàng', 'Ngân hàng', 1],
        ],
        dt: [
          ['Quyết định đầu tư, giấy chứng nhận đăng ký đầu tư (nếu thuộc diện phải có)', 'Cơ quan nhà nước', 1],
          ['Giấy phép xây dựng, hợp đồng thuê đất hoặc nhà xưởng', 'Bên ngoài', 1],
          ['Chứng từ góp đủ vốn điều lệ', 'Ngân hàng', 1],
          ['Giấy phép kinh doanh có điều kiện (nếu có)', 'Cơ quan nhà nước', 0],
        ],
        5: [['Danh mục hàng hóa, dịch vụ và căn cứ áp thuế suất 5%', 'Công ty lập', 1]],
        gt: [['Quyết định giải thể, phá sản; thông báo của cơ quan đăng ký kinh doanh', 'Cơ quan nhà nước', 1]],
      }[loai] || [],
      [
        ['Bảng kê hóa đơn, chứng từ mua vào của kỳ hoàn', 'Công ty lập', 1],
        ['Chứng từ trả tiền không dùng tiền mặt cho hóa đơn từ 5 triệu', 'Ngân hàng', 1],
      ],
    );

  /* ================= 3. MÀN HÌNH ================= */
  const so = v => '<td class="r">' + F(v) + '</td>',
    ghi = (k, g) => {
      KT.snapshot();
      const o = (S().filings['hoan:' + k] = Object.assign({}, S().filings['hoan:' + k]));
      g(o);
      KT.touch(true);
      UI.render();
    };
  const chon = (a, O, v) =>
    '<select ' +
    a +
    '>' +
    O.map(o => '<option value="' + E(o[0]) + '"' + (String(v) === o[0] ? ' selected' : '') + '>' + E(o[1]) + '</option>').join('') +
    '</select>';
  UI.route('hoanthue', 'Hoàn thuế GTGT', 'Thuế', false, () => {
    const r = HT.tinh(UI.sub.hoan || ''),
      dauTrang = nut =>
        '<div class="ph"><div><h1>Hoàn thuế GTGT</h1><div class="sub">Xem được hoàn bao nhiêu, còn vướng gì, rồi ghi vào tờ khai và in phụ lục.</div></div><span class="sp"></span>' +
        nut +
        '</div>';
    if (!r)
      return (
        dauTrang('') +
        '<div class="notice">Chưa có kỳ khai thuế GTGT nào theo phương pháp khấu trừ. Công ty tính thuế trực tiếp trên doanh thu thì không được hoàn thuế đầu vào.</div>'
      );
    const den = r.cuoi.per.key,
      V = HT.vuong(r),
      da = num((S().filings['gtgt:' + den] || {}).a42),
      ky = r.R.map(x => [x.per.key, x.per.label]);
    return (
      dauTrang(
        '<button class="btn" data-a="ht108in">Xem và in Phụ lục 01-8/GTGT</button>' +
          (r.duoc > 0 ? '<button class="btn pri" data-a="ht108ghi">Ghi ' + F(r.duoc) + ' vào chỉ tiêu [42]</button>' : ''),
      ) +
      '<section class="card"><div class="form"><label class="f"><span>Vì sao được hoàn</span>' +
      chon('data-c="ht108o" data-k="k"', HT.LOAI, r.loai) +
      '<small class="muted">' +
      E(HT.LOAI.find(x => x[0] === r.loai)[2]) +
      ' Luật Thuế giá trị gia tăng</small></label><label class="f"><span>Hoàn từ kỳ</span>' +
      chon('data-c="ht108o" data-k="tu"', ky.slice(0, ky.findIndex(x => x[0] === den) + 1), r.ky[0].per.key) +
      '</label><label class="f"><span>Đến kỳ</span>' +
      chon('data-c="ht108den"', ky, den) +
      '<small class="muted">Số đề nghị hoàn ghi ở tờ khai của kỳ này</small></label>' +
      (r.loai === 'xk'
        ? '<label class="f"><span>Thuế đầu vào của hàng xuất khẩu, nếu theo dõi riêng</span><input class="num" inputmode="numeric" data-c="ht108o" data-k="rieng" value="' +
          (r.L.rieng ? f(num(r.L.rieng)) : '') +
          '" placeholder="chia theo doanh thu"></label>'
        : r.loai === 'dt'
          ? '<label class="f"><span>Thuế đầu vào của dự án</span><input class="num" inputmode="numeric" data-c="ht108o" data-k="dau" value="' +
            F(r.dau) +
            '"></label>'
          : '') +
      '</div></section>' +
      '<div class="notice ' +
      (r.dat ? 'ok' : 'warn') +
      '"><b>' +
      (r.dat ? 'Đủ điều kiện đề nghị hoàn ' + F(r.duoc) + '.' : 'Chưa đề nghị hoàn được.') +
      '</b> ' +
      (r.vuot ? 'Phần vượt mức ' + F(r.vuot) + ' chuyển sang lần hoàn sau. ' : '') +
      (da ? 'Tờ khai ' + E(r.cuoi.per.label) + ' đang ghi đề nghị hoàn ' + F(da) + ' ở chỉ tiêu [42].' : '') +
      '</div><div class="grid g2"><section class="card"><h2>Cách tính</h2><table class="t"><tbody>' +
      r.dong.map(x => '<tr class="' + (x[2] ? 'tot' : '') + '"><td>' + E(x[0]) + '</td>' + so(x[1]) + '</tr>').join('') +
      '<tr class="tot"><td>Được đề nghị hoàn' +
      (r.duoc === r.con41 && r.loai !== 'gt' && r.loai !== '5' ? ', không quá chỉ tiêu [41]' : '') +
      '</td>' +
      so(r.dat || r.duoc ? r.duoc : 0) +
      '</tr></tbody></table></section><section class="card"><h2>Điều kiện</h2><ul class="dk108">' +
      r.dk
        .map(
          x =>
            '<li class="' +
            (x[0] ? 'x' : '') +
            '"><b>' +
            E(x[1]) +
            '</b>' +
            (x[0] || !x[2] ? '' : '<div class="muted">' + E(x[2]) + '</div>') +
            '</li>',
        )
        .join('') +
      '</ul></section></div>' +
      '<section class="card"><h2>Chỗ hồ sơ còn vướng</h2>' +
      (V.length
        ? V.map(
            (x, i) =>
              '<div class="tr106"><p><b>' +
              E(x.t) +
              '</b>: ' +
              x.l.length +
              ' dòng, ' +
              F(x.tien) +
              '<br><span class="muted">' +
              E(x.vi) +
              '</span></p>' +
              UI.vetDong('HT|' + den + '|' + i, x.l.map(id => S().journal.find(l => l.id === id)).filter(Boolean), {
                sai: x.sai,
                ten: x.t,
              }) +
              '</div>',
          ).join('')
        : '<p class="muted">Không thấy hóa đơn nào thiếu điều kiện trong kỳ hoàn.</p>') +
      '</section><section class="card"><h2>Giấy tờ cần chuẩn bị</h2><table class="t"><thead><tr><th>Giấy tờ</th><th>Lấy ở đâu</th><th></th></tr></thead><tbody>' +
      HT.giay(r.loai)
        .map(
          x =>
            '<tr><td>' +
            E(x[0]) +
            '</td><td>' +
            E(x[1]) +
            '</td><td>' +
            (x[2] ? '<span class="pill warn">Bắt buộc</span>' : '<span class="pill info">Nếu có</span>') +
            '</td></tr>',
        )
        .join('') +
      '</tbody></table><p class="muted">Từ 01/07/2026 hồ sơ hoàn nộp cùng tờ khai GTGT của kỳ đề nghị. Tiền về thì ghi Nợ 112 / Có 1331 ở Ghi một việc mới.</p></section>'
    );
  });
  UI.chg.ht108den = el => {
    UI.sub.hoan = el.value;
    UI.render();
  };
  UI.chg.ht108o = el => {
    const r = HT.tinh(UI.sub.hoan || '');
    ghi(
      r.cuoi.per.key,
      o => (o[el.dataset.k] = /^(rieng|dau)$/.test(el.dataset.k) ? (el.value.trim() === '' ? '' : num(el.value)) : el.value),
    );
  };
  UI.act.ht108ghi = () => {
    const r = HT.tinh(UI.sub.hoan || ''),
      k = r.cuoi.per.key,
      lam = () => {
        KT.snapshot();
        S().filings['gtgt:' + k] = Object.assign({}, S().filings['gtgt:' + k], { a42: r.duoc });
        KT.logAct('Đề nghị hoàn thuế GTGT ' + F(r.duoc) + ' ở tờ khai ' + r.cuoi.per.label, 1, true);
        KT.touch(true);
        UI.closeModal();
        UI.render();
        UI.toast('Đã ghi ' + F(r.duoc) + ' vào chỉ tiêu [42] của tờ khai ' + r.cuoi.per.label);
      };
    if (r.dat) return lam();
    UI.ask(
      'Còn điều kiện chưa đạt: ' +
        r.dk
          .filter(x => !x[0])
          .map(x => E(x[1].charAt(0).toLowerCase() + x[1].slice(1)))
          .join('; ') +
        '. Vẫn ghi vào tờ khai?',
      'Vẫn ghi',
      lam,
    );
  };

  /* ================= 4. PHỤ LỤC 01-8/GTGT ================= */
  const K = F2.khung;
  HT.phuLuc = r => {
    const c = S().company,
      nh = KT.trung.nganHang()[0] || {},
      p = r.cuoi.per,
      th = K.th,
      dong = h => '<tr>' + h + '</tr>',
      tt = t => '<p style="margin:12px 0 4px"><b>' + t + '</b></p>',
      vao = r.ky.flatMap(x => x.inn.filter(i => i.eligible));
    return K.goi(
      '<table style="width:100%"><tr><td></td><td style="width:46%;text-align:center"><b>Mẫu số: 01-8/GTGT</b><br><i>(Kèm theo Thông tư số 89/2026/TT-BTC của Bộ trưởng Bộ Tài chính)</i></td></tr></table><div style="text-align:center"><b>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</b><br><b><u>Độc lập – Tự do – Hạnh phúc</u></b></div><h2 style="text-align:center;margin:12px 0 2px;font-size:18px">PHỤ LỤC THÔNG TIN ĐỀ NGHỊ HOÀN THUẾ GIÁ TRỊ GIA TĂNG</h2><p style="text-align:center;margin:0 0 8px"><i>(Kèm theo Tờ khai thuế giá trị gia tăng mẫu số 01/GTGT)</i></p>' +
        [
          ['01b', 'Kỳ tính thuế', p.label],
          ['02', 'Lần đầu', 'X'],
          ['04', 'Tên người nộp thuế', c.name],
          ['05', 'Mã số thuế', c.mst],
        ]
          .map(q => '<p style="margin:3px 0">[' + q[0] + '] ' + q[1] + ': <b>' + E(q[2] || K.cham(30)) + '</b></p>')
          .join('') +
        tt('1. Thông tin đề nghị hoàn') +
        K.bang(
          th('STT (1)', 40) +
            th('Từ kỳ (2)', 100) +
            th('Đến kỳ (3)', 100) +
            th('Trường hợp đề nghị hoàn thuế (4)') +
            th('Số tiền đề nghị hoàn (5)', 130) +
            th('Ghi chú (6)', 90),
          [
            dong(
              K.o(1, K.GI) +
                K.o(r.ky[0].per.label) +
                K.o(p.label) +
                K.o(HT.LOAI.find(x => x[0] === r.loai)[1] + ', ' + HT.LOAI.find(x => x[0] === r.loai)[2] + ' Luật Thuế giá trị gia tăng') +
                K.o(F(r.duoc), K.PH) +
                K.o(''),
            ),
          ],
        ) +
        tt('2. Hóa đơn, chứng từ hàng hóa, dịch vụ mua vào') +
        K.bang(
          th('STT', 36) +
            th('Ký hiệu', 74) +
            th('Số hóa đơn', 74) +
            th('Ngày', 74) +
            th('Người bán') +
            th('Mã số thuế', 96) +
            th('Giá trị chưa thuế', 104) +
            th('Thuế GTGT', 96),
          vao
            .map((x, i) =>
              dong(
                K.o(i + 1, K.GI) +
                  K.o(E(x.kh || '')) +
                  K.o(E(x.hd || '')) +
                  K.o(D.fmt(x.date)) +
                  K.o(E(x.name)) +
                  K.o(E(x.mst)) +
                  K.o(F(x.base), K.PH) +
                  K.o(F(x.tax), K.PH),
              ),
            )
            .concat(
              '<tr style="font-weight:700">' +
                K.o('') +
                K.o('Tổng cộng') +
                K.o('').repeat(4) +
                K.o(F(vao.reduce((s, x) => s + x.base, 0)), K.PH) +
                K.o(F(vao.reduce((s, x) => s + x.tax, 0)), K.PH) +
                '</tr>',
            ),
        ) +
        (r.loai === 'xk'
          ? tt('3. Xác định số thuế giá trị gia tăng đủ điều kiện hoàn đối với hàng hóa, dịch vụ xuất khẩu') +
            K.bang(
              th('Chỉ tiêu') + th('Số tiền', 150),
              r.dong
                .concat([['Số thuế đủ điều kiện hoàn', r.duoc, 1]])
                .map(x => '<tr' + (x[2] ? ' style="font-weight:700"' : '') + '>' + K.o(E(x[0])) + K.o(F(x[1]), K.PH) + '</tr>'),
            )
          : '') +
        tt((r.loai === 'xk' ? '4' : '3') + '. Hình thức đề nghị hoàn trả') +
        '<p style="margin:3px 0">a) Bù trừ cho khoản phải nộp ngân sách nhà nước: ' +
        K.cham(40) +
        '</p><p style="margin:3px 0">b) Hoàn trả trực tiếp: chuyển khoản. Tên chủ tài khoản: <b>' +
        E(c.name || '') +
        '</b>. Số tài khoản: <b>' +
        E(nh.stk || c.tknh || K.cham(24)) +
        '</b>. Tại ngân hàng: <b>' +
        E([nh.nh, nh.cn].filter(Boolean).join(', ') || c.nganHang || K.cham(30)) +
        '</b></p><p>Tôi cam đoan số liệu khai trên là đúng và chịu trách nhiệm trước pháp luật về những số liệu đã khai.</p>',
    );
  };
  UI.act.ht108in = () => {
    const r = HT.tinh(UI.sub.hoan || '');
    UI.preview('Phụ lục 01-8/GTGT – ' + r.cuoi.per.label, HT.phuLuc(r), {
      name: 'phu-luc-01-8-GTGT-' + r.cuoi.per.key,
      land: true,
      note:
        (r.dat ? '' : 'Kỳ này chưa đủ điều kiện hoàn, chưa nộp phụ lục này. ') +
        'Khai chính thức trên HTKK hoặc cổng thuế điện tử, nơi có thể chọn hóa đơn đã có trong cơ sở dữ liệu của cơ quan thuế. Tờ này để soát số trước khi gõ.',
    });
  };

  /* ================= 5. NHẮC KHI ĐỦ ĐIỀU KIỆN ================= */
  KT.soat.push(out => {
    if (!KT.compute().first || KT.cheDo(+KT.compute().last.slice(0, 4)) === '152') return;
    const R = chuoi();
    if (!R.length) return;
    /* tiền hoàn đã về mà tờ khai chưa ghi [42]: số đó vẫn bị chuyển khấu trừ tiếp, dùng hai lần */
    const ve = T.daHoan(KT.compute().last),
      xin = R.reduce((s, x) => s + num(x.v[42]), 0),
      bao = (sev, code, msg, fix, date) => out.push({ sev, code, group: 'Thuế GTGT', msg, fix, id: '', ct: '', date, go: 'hoanthue' });
    if (ve > xin + 1)
      bao(
        'warn',
        'G04',
        'Đã nhận tiền hoàn thuế GTGT ' + F(ve) + ' nhưng các tờ khai mới ghi đề nghị hoàn ' + F(xin) + ' ở chỉ tiêu [42].',
        'Mở tờ khai GTGT của kỳ đã đề nghị hoàn, ghi đúng số ở [42]. Để thiếu thì số đã hoàn vẫn được khấu trừ tiếp.',
        KT.compute().last,
      );
    R.filter(x => num(x.v[42]) > 0).forEach(x => {
      const r = HT.tinh(x.per.key),
        thieu = r.dk.filter(q => !q[0]).map(q => q[1].charAt(0).toLowerCase() + q[1].slice(1));
      if (num(x.v[42]) > r.duoc + 1) thieu.push('số đề nghị ' + F(x.v[42]) + ' cao hơn số được hoàn ' + F(r.duoc));
      if (thieu.length)
        bao(
          'warn',
          'G05',
          'Tờ khai ' + x.per.label + ' đề nghị hoàn ' + F(x.v[42]) + ' nhưng cần xem lại: ' + thieu.join('; ') + '.',
          'Mở Hoàn thuế GTGT, chọn đúng trường hợp và kỳ hoàn, bổ sung điều kiện còn thiếu hoặc sửa số ở [42].',
          x.per.to,
        );
    });
    if (!R.some(x => num(x.v[29]) > 0 || (num(x.v[30]) > 0 && !num(x.v[32])))) return;
    const r = HT.tinh('');
    if (!r || !r.dat || num(r.cuoi.v[42])) return;
    out.push({
      sev: 'info',
      code: 'G03',
      group: 'Thuế GTGT',
      msg: 'Có thể đề nghị hoàn ' + F(r.duoc) + ' thuế GTGT (' + HT.LOAI.find(x => x[0] === r.loai)[1].toLowerCase() + ').',
      fix: 'Mở Hoàn thuế GTGT để xem điều kiện, chỗ còn vướng, rồi ghi vào chỉ tiêu [42] của tờ khai.',
      id: '',
      ct: '',
      date: r.cuoi.per.to,
      go: 'hoanthue',
    });
  });
})(window);
