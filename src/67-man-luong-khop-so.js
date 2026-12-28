// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== GIAO DIỆN: lương khớp với sổ, mức lương chuẩn, thưởng và kỷ luật, phiếu lương; chủ sở hữu hưởng lợi, chia lợi nhuận · tên dùng riêng có đuôi 28 ===== */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    E = KT.esc,
    $ = UI.$,
    S = () => KT.S,
    f = KT.f,
    num = KT.num,
    H = KT.hr,
    LG = KT.lg,
    CS = KT.csh,
    LS = KT.ls,
    co = () => S().company;
  const F = v => (v < 0 ? '−' : '') + (f(Math.abs(v)) || '0'),
    sua = g => {
      KT.snapshot();
      g();
      KT.touch(true);
      UI.render();
    },
    nam = () => +(UI.sub.lsY || (KT.compute().last || D.today()).slice(0, 4)),
    thang = () => UI.P().to.slice(0, 7),
    mAy = m => m.slice(5) + '/' + m.slice(0, 4);
  const dau = (t, s, nut) =>
      '<div class="ph"><div><h1>' +
      E(t) +
      '</h1>' +
      (s ? '<div class="sub">' + s + '</div>' : '') +
      '</div><span class="sp"></span>' +
      (nut || '') +
      '</div>',
    the = (a, L, on) =>
      '<div class="tabs">' +
      L.map(t => '<button class="' + (on === t[0] ? 'on' : '') + '" data-a="' + a + '" data-k="' + t[0] + '">' + t[1] + '</button>').join(
        '',
      ) +
      '</div>',
    bang = (dauB, r) =>
      '<div class="card flat"><div class="tw"><table class="t doc26"><thead><tr>' +
      dauB.map(x => '<th' + (/^>/.test(x) ? ' class="r"' : '') + '>' + x.replace(/^>/, '') + '</th>').join('') +
      '</tr></thead><tbody>' +
      r.join('') +
      '</tbody></table></div></div>',
    opt = (L, v) =>
      L.map(x => '<option value="' + E(x[0]) + '"' + (String(x[0]) === String(v) ? ' selected' : '') + '>' + E(x[1]) + '</option>').join(
        '',
      );

  /* ================= SỔ PHỤ: TIỀN CỦA CHỦ ================= */
  UI.hopChu = () => {
    const L = LS.tienChu().filter(b => !b.tay);
    if (!L.length) return '';
    const c = LS.cachChu(),
      t = L.reduce((s, b) => s + b.st, 0);
    return (
      '<section class="card"><h2>Tiền chủ sở hữu chuyển vào: ' +
      L.length +
      ' lần, ' +
      F(t) +
      '</h2><p class="muted">Chọn đúng việc đã xảy ra. Ba cách này ghi sổ khác nhau và cần giấy tờ khác nhau. ' +
      E(c.why) +
      '.</p><div class="tabs">' +
      LS.CHU.map(x => '<button class="' + (x[0] === c.k ? 'on' : '') + '" data-a="lschu" data-k="' + x[0] + '">' + x[1] + '</button>').join(
        '',
      ) +
      '</div><p class="muted">' +
      {
        von: 'Ghi tăng vốn chủ sở hữu. Tổng góp không được vượt vốn điều lệ đã đăng ký; vượt thì đăng ký tăng vốn trước.',
        muon: 'Ghi công ty nợ chủ, trả lại lúc nào cũng được. Cần hợp đồng mượn tiền.',
        quy: 'Ghi giảm quỹ tiền mặt. Chỉ đúng khi chủ đã cầm tiền mặt của công ty; cần phiếu chi giao tiền đi nộp.',
      }[c.k] +
      '</p></section>'
    );
  };
  UI.act.lschu = el => {
    KT.snapshot();
    LS.dl().bo.chu = el.dataset.k;
    KT.touch(true);
    UI.render();
  };

  /* ================= LƯƠNG ================= */
  const st = () => (UI.sub.l28 = UI.sub.l28 || { tab: 'khop' });
  UI.act.l28mo = () => {
    st().tab = 'khop';
    UI.go('luong28');
  };
  UI.act.l28tab = el => {
    st().tab = el.dataset.k;
    UI.render();
  };
  const PILL = { khop: ['ok', 'Khớp'], lech: ['warn', 'Lệch'], chua: ['', 'Chưa ghi sổ'], nguoi: ['warn', 'Chưa có hồ sơ'] };
  /** một tháng: từng khoản trên phiếu lương so với số cộng thẳng từ Sổ PS */
  const theThong = ym => {
    if (!LG.bang(ym).rows.length) return '';
    const R = LG.thong(ym).filter(r => r.phieu || r.so),
      sai = R.filter(r => r.lech).length;
    if (R.every(r => !r.so))
      return (
        '<div class="notice">Bảng lương tháng ' +
        mAy(ym) +
        ' chưa ghi vào Sổ PS. <button class="btn sm pri" data-a="l28ghi" data-m="' +
        ym +
        '">Ghi sổ</button></div>'
      );
    return (
      '<section class="card"><h2>Tháng ' +
      mAy(ym) +
      ': phiếu lương ' +
      (sai ? 'còn ' + sai + ' khoản khác Sổ PS' : 'khớp Sổ PS') +
      '</h2><p class="muted">Phiếu lương, bảng thanh toán lương, D02-LT và tờ khai 05/KK-TNCN cùng lấy cột Phiếu lương. Cột Sổ PS cộng thẳng từ bút toán.</p><div class="tw"><table class="t doc26"><thead><tr><th>Khoản</th><th class="r">Phiếu lương</th><th class="r">Sổ PS</th><th>Tài khoản</th><th>Kết quả</th></tr></thead><tbody>' +
      R.map(
        r =>
          '<tr><td>' +
          E(r.ten) +
          '</td><td class="r">' +
          F(r.phieu) +
          '</td><td class="r">' +
          F(r.so) +
          '</td><td>' +
          E(r.tk) +
          '</td><td>' +
          (r.lech
            ? '<span class="pill warn">' + (r.so ? 'Lệch ' + F(r.so - r.phieu) : 'Sổ chưa ghi') + '</span>'
            : '<span class="pill ok">Khớp</span>') +
          '</td></tr>',
      ).join('') +
      '</tbody></table></div></section>'
    );
  };
  /** nhắc trên màn Bảng lương, Bảo hiểm, Thuế TNCN: người và số tháng này đang lấy từ sổ */
  UI.luongTuSo = ym => {
    const R = H.bang(ym).rows,
      gop = R.filter(r => r.nguon && !r.e.name),
      moi = R.filter(r => r.nguon && r.e.name),
      ch = R.filter(r => r.c.chenh);
    return (
      (moi.length
        ? '<div class="notice"><b>' +
          moi.map(r => E(r.e.name)).join(', ') +
          '</b> có lương tháng này trong Sổ PS nhưng chưa có hồ sơ. Phiếu lương, D02-LT và tờ khai thuế TNCN đang lấy số từ sổ: lương ' +
          F(moi.reduce((s, r) => s + r.c.tong, 0)) +
          ', thực lĩnh ' +
          F(moi.reduce((s, r) => s + r.c.thucLinh, 0)) +
          '. <button class="btn sm pri" data-a="l28tao">Tạo hồ sơ từ sổ</button></div>'
        : '') +
      (gop.length
        ? '<div class="notice"><b>Sổ PS ghi lương gộp ' +
          F(gop.reduce((s, r) => s + r.c.tong, 0)) +
          ', không có tên người.</b> Phiếu lương, D02-LT, tờ khai thuế TNCN cần từng người: khai nhân viên rồi lập bảng lương, hoặc ghi tên trong diễn giải, ví dụ “Tiền lương – Nguyễn Văn An T' +
          mAy(ym) +
          '”. <button class="btn sm" data-a="go" data-id="dm_nv">Khai nhân viên</button></div>'
        : '') +
      (ch.length
        ? '<div class="notice"><b>Sổ PS khác bảng tính:</b> ' +
          ch.map(r => E(r.e.name) + ' ' + (r.c.chenh > 0 ? 'nhiều hơn ' : 'ít hơn ') + F(Math.abs(r.c.chenh))).join(', ') +
          '. Phiếu lương theo số của sổ. <button class="btn sm" data-a="l28mo">Ghi rõ phần chênh</button></div>'
        : '')
    );
  };
  const tKhop = () => {
    const y = nam(),
      R = LG.khop(y),
      moi = LG.nguoiMoi(),
      n = k => R.filter(x => x.tt === k).length,
      T = R.reduce(
        (t, x) => {
          if (x.so) {
            t[0] += x.so.tong;
            t[1] += x.nhanSo;
            t[2] += x.so.tra;
          }
          return t;
        },
        [0, 0, 0],
      );
    const hai = (a, b, ok) => F(a) + (ok || b == null ? '' : '<div class="small neg nw">bảng ' + F(b) + '</div>');
    return (
      (moi.length
        ? '<div class="notice warn"><b>Sổ có lương của ' +
          moi.length +
          ' người chưa có trong danh mục nhân viên:</b> ' +
          moi.map(x => E(x.ten) + ' (' + x.muc.map(m => f(m.luongCB) + ' từ ' + mAy(m.tu)).join(', ') + ')').join('; ') +
          '. Mức lương này suy ra từ tiền bảo hiểm đã trừ. <button class="btn sm pri" data-a="l28tao">Tạo hồ sơ từ sổ</button></div>'
        : '') +
      theThong(thang()) +
      (!R.length
        ? '<div class="notice">Năm ' +
          y +
          ' chưa có lương trong sổ và chưa có bảng lương. Thêm nhân viên ở Danh mục, chọn mức ở thẻ Mức lương chuẩn.</div>'
        : '<div class="grid g4"><div class="kpi"><span>Lương trong sổ</span><b>' +
          F(T[0]) +
          '</b></div><div class="kpi"><span>Phải trả sau khi trừ</span><b>' +
          F(T[1]) +
          '</b></div><div class="kpi"><span>Đã trả</span><b>' +
          F(T[2]) +
          '</b><div class="s">' +
          (T[1] - T[2] > 1 ? 'Còn nợ ' + F(T[1] - T[2]) : 'Đã trả đủ') +
          '</div></div><div class="kpi"><span>Bảng lương so với sổ</span><b>' +
          n('khop') +
          ' khớp, ' +
          n('lech') +
          ' lệch</b></div></div>' +
          bang(
            ['Tháng', 'Người', '>Lương', '>Bảo hiểm trừ lương', '>Công ty đóng', '>Phải trả', '>Đã trả', 'Kết quả', ''],
            R.map(x => {
              const s = x.so || { tong: 0, bhNLD: 0, bhNSD: 0, tra: 0 },
                b = x.bang || {},
                l = x.lech || {},
                k = q => !x.lech || Math.abs(l[q]) < 2,
                no = x.so && x.so.tong ? x.nhanSo - s.tra : 0;
              return (
                '<tr><td class="nw">' +
                mAy(x.ym) +
                '</td><td>' +
                E(x.ten) +
                (x.so && x.so.cts.length ? '<div class="muted small">' + E(x.so.cts.join(', ')) + '</div>' : '') +
                '</td><td class="r">' +
                (x.tt === 'chua' ? '<span class="muted">' + F(b.tong) + '</span>' : hai(s.tong, b.tong, k('tong'))) +
                '</td><td class="r">' +
                (x.tt === 'chua' ? '<span class="muted">' + F(b.bhNLD) + '</span>' : hai(s.bhNLD, b.bhNLD, k('bhNLD'))) +
                '</td><td class="r">' +
                (x.tt === 'chua' ? '<span class="muted">' + F(b.bhNSD) + '</span>' : hai(s.bhNSD, b.bhNSD, k('bhNSD'))) +
                '</td><td class="r">' +
                (x.tt === 'chua' ? '<span class="muted">' + F(b.nhan) + '</span>' : F(x.nhanSo)) +
                '</td><td class="r">' +
                F(s.tra) +
                (Math.abs(no) > 1
                  ? '<div class="small ' + (no > 0 ? 'muted' : 'neg') + '">' + (no > 0 ? 'còn ' : 'dư ') + F(Math.abs(no)) + '</div>'
                  : '') +
                '</td><td><span class="pill ' +
                PILL[x.tt][0] +
                '">' +
                PILL[x.tt][1] +
                (x.tt === 'lech' && l.tong ? ' ' + (l.tong > 0 ? '+' : '−') + f(Math.abs(l.tong)) : '') +
                '</span></td><td class="nw">' +
                (x.tt === 'lech'
                  ? '<button class="btn sm pri" data-a="l28xl" data-k="' + E(x.code) + '" data-m="' + x.ym + '">Xử lý</button> '
                  : x.tt === 'chua' && x.bang && x.bang.tong
                    ? '<button class="btn sm" data-a="l28ghi" data-m="' + x.ym + '">Ghi sổ</button> '
                    : '') +
                (x.bang
                  ? '<button class="btn sm" data-a="l28phieu" data-k="' +
                    E(x.code) +
                    '" data-m="' +
                    x.ym +
                    '" title="Phiếu lương">Phiếu</button>'
                  : '') +
                '</td></tr>'
              );
            }),
          ) +
          '<p class="muted">Số lớn là số trong sổ. Dòng đỏ là số của bảng lương khi khác sổ. Tháng đã có lương ghi tay thì phần mềm không sinh thêm bút toán.</p>')
    );
  };
  UI.act.l28tao = () => {
    const n = LG.nguoiMoi();
    sua(() => n.forEach(LG.taoNguoi));
    if (n.length) KT.logAct('Tạo hồ sơ ' + n.length + ' nhân viên từ bút toán lương', n.length);
    UI.toast('Đã tạo hồ sơ ' + n.length + ' người. Bổ sung số định danh, mã số thuế, số sổ bảo hiểm ở Danh mục nhân viên.');
  };
  UI.act.l28ghi = el => {
    const m = el.dataset.m,
      g = KT.auto.payroll(m);
    if (!g.lines.length) {
      UI.toast('Không có gì để ghi');
      return;
    }
    g.regen = true;
    g.title = 'Bút toán lương, bảo hiểm tháng ' + mAy(m);
    UI.autoPrev(g);
  };
  /* xử lý phần chênh */
  const RUI = { thap: ['ok', 'Ít rủi ro'], vua: ['warn', 'Cần giấy tờ'], dong: ['bad', 'Phải đóng BH'] };
  UI.act.l28xl = el => {
    const x = LG.khop(+el.dataset.m.slice(0, 4)).find(q => q.code === el.dataset.k && q.ym === el.dataset.m),
      c = LG.xetChenh(x);
    if (!c) {
      UI.modal(
        'Chênh lệch bảo hiểm, thuế',
        '<p>Lương khớp nhưng bảo hiểm hoặc thuế khác sổ. Trong sổ: bảo hiểm trừ lương ' +
          F(x.so.bhNLD) +
          ', công ty đóng ' +
          F(x.so.bhNSD) +
          ', thuế ' +
          F(x.so.tncn) +
          '. Bảng lương tính: ' +
          F(x.bang.bhNLD) +
          ', ' +
          F(x.bang.bhNSD) +
          ', ' +
          F(x.bang.tncn) +
          '.</p><p>Tiền bảo hiểm đã nộp theo thông báo của cơ quan bảo hiểm thì sổ đúng: sửa mức đóng của người này. Ngược lại thì sửa bút toán trong Sổ PS.</p>',
        '<button class="btn" data-a="close">Đóng</button><button class="btn" data-a="go" data-id="ps">Mở Sổ PS</button>',
      );
      return;
    }
    const khoang = c.n > 1 ? 'từ ' + mAy(c.tu) + ' đến ' + mAy(c.den) + ', ' + c.n + ' tháng cùng số này' : 'tháng ' + mAy(c.tu);
    st().xl = { code: x.code, thang: c.thang, v: c.v };
    const goiY = c.v > 0 ? (Math.abs(c.v - x.so.bhNLD) < 2 ? { bhh: c.v } : LG.goiYChia(x.e, c.thang, c.v)) : null,
      ngay = c.thang.map(m => LG.ngayDi(x.e, m)),
      lech = Math.min(...ngay) !== Math.max(...ngay);
    st().xl.goiY = goiY;
    const than =
      c.v > 0
        ? '<table class="t"><thead><tr><th>Khoản</th><th>Bảo hiểm</th><th class="r">Mỗi ngày đi làm</th><th class="r">Hoặc khoán cả tháng</th></tr></thead><tbody>' +
          LG.KHOAN(x.ym)
            .map(
              k =>
                '<tr><td><b>' +
                E(k[1]) +
                '</b><div class="muted small">' +
                E(k[6]) +
                '</div></td><td><span class="pill ' +
                RUI[k[5]][0] +
                '">' +
                RUI[k[5]][1] +
                '</span></td><td class="r">' +
                (/^(an|xang)$/.test(k[0])
                  ? '<input class="num" inputmode="numeric" size="8" data-l28n="' +
                    k[0] +
                    '" data-i="l28so" aria-label="' +
                    E(k[1]) +
                    ', mỗi ngày">'
                  : '') +
                '</td><td class="r"><input class="num" inputmode="numeric" size="12" data-l28="' +
                k[0] +
                '" data-i="l28so" aria-label="' +
                E(k[1]) +
                '"></td></tr>',
            )
            .join('') +
          '</tbody></table>'
        : '<table class="t"><tbody><tr><td><b>Nghỉ không lương</b><div class="muted small">Tương đương ' +
          KT.fq(Math.round((-c.v / (num(x.e.luongCB) / H.month(x.ym).std)) * 100) / 100) +
          ' ngày công mỗi tháng. Cần đơn xin nghỉ.</div></td><td class="r"><input type="radio" name="l28am" value="nghi" aria-label="Nghỉ không lương"></td></tr><tr><td><b>Lương hợp đồng đúng là ' +
          F(num(x.e.luongCB) + c.v) +
          ', còn mức đóng bảo hiểm là ' +
          F(x.c.baseBH) +
          '</b><div class="muted small">Dùng khi mức khai bảo hiểm cao hơn lương hợp đồng, ví dụ mức tối thiểu vùng cộng 7% cho việc cần qua đào tạo. Lương hợp đồng vẫn không được thấp hơn lương tối thiểu vùng ' +
          F(H.legalAt(x.ym).luongTT) +
          '.</div></td><td class="r"><input type="radio" name="l28am" value="bhcao" aria-label="Mức đóng bảo hiểm cao hơn lương"></td></tr></tbody></table>';
    UI.modal(
      x.ten + ': sổ ' + (c.v > 0 ? 'nhiều' : 'ít') + ' hơn bảng lương ' + f(Math.abs(c.v)),
      '<p>Phần chênh ' +
        khoang +
        '. ' +
        (c.v > 0
          ? 'Khoản này thật ra là gì? Ăn ca, xăng xe nhập mức mỗi ngày, phần mềm nhân số ngày đi làm từng tháng.' +
            (lech ? ' Sổ ghi cùng một số cho các tháng có số ngày đi làm khác nhau, nên số trong sổ không phải nhân từ ngày công.' : '') +
            (goiY
              ? ' <button class="btn sm" data-a="l28goiy">Điền theo gợi ý</button> <span class="muted small">rồi sửa theo khoản công ty trả thật.</span>'
              : '')
          : 'Vì sao trả ít hơn?') +
        '</p>' +
        c.canh.map(t => '<div class="notice warn">' + E(t) + '</div>').join('') +
        than +
        (c.v > 0 ? '<div id="l28con" class="muted">Còn phải chia ' + F(c.v) + '</div>' : '') +
        (c.n > 1
          ? '<label class="chk25"><input type="checkbox" id="l28het" data-c="l28so" checked> Áp dụng cho cả ' + c.n + ' tháng</label>'
          : '') +
        '<label class="chk25"><input type="checkbox" id="l28that"> Khoản này có thật, có trong hợp đồng hoặc quy chế, hoặc sẽ ký phụ lục đúng ngày thật</label>',
      '<button class="btn" data-a="close">Để sau</button><button class="btn pri" data-a="l28ok">Đưa vào bảng lương</button>',
      true,
    );
  };
  UI.act.l28goiy = () => {
    const g = st().xl.goiY;
    document.querySelectorAll('[data-l28]').forEach(i => (i.value = i.dataset.l28 === 'bhh' ? f(g.bhh) : ''));
    document.querySelectorAll('[data-l28n]').forEach(i => (i.value = f(g[i.dataset.l28n])));
    UI.chg.l28so();
  };
  /** đọc bảng chia khoản: ds [[khóa, tiền tháng, mức mỗi ngày]], T từng tháng, theoNgay khi có khoản tính theo ngày */
  const docChia = () => {
    const x = st().xl,
      e = S().employees.find(q => q.code === x.code),
      het = $('#l28het'),
      thang = het && !het.checked ? x.thang.slice(0, 1) : x.thang,
      moi = k => num((document.querySelector('[data-l28n="' + k + '"]') || {}).value),
      ds = [...document.querySelectorAll('[data-l28]')]
        .map(i => [i.dataset.l28, moi(i.dataset.l28) ? 0 : num(i.value), moi(i.dataset.l28)])
        .filter(q => q[1] || q[2]);
    return { x, thang, ds, T: LG.chiaThang(e, thang, ds, x.v), theoNgay: ds.some(q => q[2]) };
  };
  UI.chg.l28so = () => {
    const { x, thang, ds, T, theoNgay } = docChia(),
      bh = ds.filter(q => /^(tn|luong)$/.test(q[0])).reduce((s, q) => s + q[1], 0),
      b = bh ? LG.themBH(thang[0], bh) : null,
      K = LG.KHOAN(thang[0]),
      ten = k => K.find(q => q[0] === k)[1],
      qua = T.find(t => t.du < -0.5),
      o = $('#l28con');
    document.querySelectorAll('[data-l28n]').forEach(i => {
      const q = document.querySelector('[data-l28="' + i.dataset.l28n + '"]');
      q.disabled = !!num(i.value);
      if (q.disabled) q.value = '';
    });
    if (!o) return;
    o.innerHTML =
      (theoNgay
        ? bang(
            ['Tháng', '>Ngày đi làm', ...ds.map(q => '>' + ten(q[0])), '>Thưởng theo kết quả, phần còn lại', '>Cộng, bằng sổ'],
            T.map(
              t =>
                '<tr><td>' +
                mAy(t.ym) +
                '</td>' +
                [
                  KT.fq(t.ngay),
                  ...t.phan.map(
                    (p, i) => (ds[i][2] ? '<span class="muted small">' + f(ds[i][2]) + ' × ' + KT.fq(t.ngay) + ' =</span> ' : '') + f(p[1]),
                  ),
                  t.du < -0.5 ? '<b>vượt ' + f(-t.du) + '</b>' : f(t.du) || '0',
                  f(x.v),
                ]
                  .map(v => '<td class="r">' + v + '</td>')
                  .join('') +
                '</tr>',
            ),
          ) + (qua ? '<p><b>Mức mỗi ngày đang cao quá, tháng ' + mAy(qua.ym) + ' vượt số trong sổ.</b></p>' : '')
        : Math.abs(T[0].du) < 1
          ? '<b>Đã chia đủ.</b>'
          : 'Còn phải chia ' + F(T[0].du)) +
      (b ? ' Phần phải đóng bảo hiểm làm tăng mỗi tháng: người lao động ' + F(b.nld) + ', công ty ' + F(b.nsd) + '.' : '');
  };
  UI.act.l28ok = () => {
    const x = st().xl,
      het = $('#l28het'),
      th = het && !het.checked ? x.thang.slice(0, 1) : x.thang;
    let ds,
      du = [];
    if (x.v > 0) {
      const c = docChia(),
        lech = c.T.find(t => (c.theoNgay ? t.du < -0.5 : Math.abs(t.du) >= 1));
      ds = c.ds;
      if (lech) {
        UI.toast('Tháng ' + mAy(lech.ym) + ' cộng lại ' + F(x.v - lech.du) + ', chưa đúng ' + F(x.v));
        return;
      }
      if (c.theoNgay) du = c.T.filter(t => t.du > 0.5);
    } else {
      const r = document.querySelector('[name=l28am]:checked');
      if (!r) {
        UI.toast('Chọn một lý do');
        return;
      }
      ds = [[r.value, x.v]];
    }
    if (!$('#l28that').checked) {
      UI.toast('Đánh dấu xác nhận khoản này có thật');
      return;
    }
    UI.closeModal();
    sua(() => {
      LG.ghiKhoan(x.code, th, ds, '', 1);
      du.forEach(t => LG.ghiKhoan(x.code, [t.ym], [['thuong', t.du]]));
    });
    const kh = ds.filter(q => !/^(thuong|nghi|bhcao)$/.test(q[0])).length,
      d = 'l28:' + x.code + '|' + th[0];
    UI.modal(
      'Đã đưa vào bảng lương',
      '<p>Giấy tờ cần có để giải trình với cơ quan bảo hiểm, thuế:</p><div class="row">' +
        (kh || ds[0][0] === 'bhcao'
          ? '<button class="btn" data-a="mauin" data-k="pl_hdld" data-d="' + d + '">Soạn phụ lục hợp đồng</button>'
          : '') +
        (du.length || ds.some(q => q[0] === 'thuong')
          ? '<button class="btn" data-a="mauin" data-k="qd_thuong" data-d="' + d + '">Soạn quyết định thưởng</button>'
          : '') +
        (ds[0][0] === 'nghi' ? '<button class="btn" data-a="mauin" data-k="don_nghi" data-d="' + d + '">Soạn đơn xin nghỉ</button>' : '') +
        '<button class="btn" data-a="mauin" data-k="qc_luong">Soạn quy chế lương</button></div><p class="muted">Lập sau thì ghi đúng ngày lập thật.</p>',
      '<button class="btn pri" data-a="close">Xong</button>',
    );
  };
  UI.nguonMau['l28:'] = (k, d) => {
    const [code, ym] = d.split('|'),
      e = S().employees.find(x => x.code === code) || {},
      t = LG.tkl().find(x => x.id === ym);
    return t
      ? { ma: code, ten: e.name, cd: e.chucDanh, dg: t.ly, st: t.st, loai: t.loai, ng: t.ng }
      : { ma: code, ten: e.name, cd: e.chucDanh, tu: ym + '-01', khoan: H.khoanActive(e, ym), st: 0, dg: '' };
  };
  /* mức chuẩn */
  const tChuan = () => {
    const ym = thang(),
      R = LG.bangChuan(ym),
      lg = H.legalAt(ym),
      N = S().employees.filter(e => H.activeIn(e, ym) && !e.tapThe),
      o = (r, k) =>
        '<input class="num" style="width:86px" inputmode="numeric" data-c="l28chuan" data-i="' +
        r.i +
        '" data-k="' +
        k +
        '" value="' +
        f(r[k]) +
        '" aria-label="' +
        k +
        '">';
    return (
      '<p class="muted">Mức gợi ý tính từ lương tối thiểu vùng ' +
      f(lg.luongTT) +
      ' (vùng ' +
      (co().vung || 2) +
      '), sửa được từng ô. Lương và phụ cấp chức vụ phải đóng bảo hiểm; ăn ca, xăng xe, điện thoại ghi mục riêng thì không.</p>' +
      bang(
        ['Chức danh', '>Lương', '>Phụ cấp chức vụ', '>Ăn giữa ca', '>Xăng xe', '>Điện thoại', '>Tổng', '>Thực lĩnh', ''],
        R.map(
          r =>
            '<tr><td>' +
            E(r.cd) +
            (r.duoi ? '<div class="neg small">Dưới lương tối thiểu vùng</div>' : '') +
            '</td><td class="r">' +
            o(r, 'luong') +
            '</td><td class="r">' +
            o(r, 'cv') +
            '</td><td class="r">' +
            o(r, 'an') +
            '</td><td class="r">' +
            o(r, 'xang') +
            '</td><td class="r">' +
            o(r, 'dt') +
            '</td><td class="r">' +
            F(r.c.tong) +
            '<div class="muted small nw">đóng BH ' +
            F(r.c.baseBH) +
            '</div></td><td class="r"><b>' +
            F(r.c.thucLinh) +
            '</b><div class="muted small nw">công ty chi ' +
            F(r.c.chiPhiDN) +
            '</div></td><td><select style="width:100px" data-c="l28ap" data-i="' +
            r.i +
            '" aria-label="Dùng mức ' +
            E(r.cd) +
            ' cho"><option value="">Dùng cho…</option>' +
            N.map(e => '<option value="' + E(e.code) + '">' + E(e.name) + '</option>').join('') +
            '<option value="+">Người mới</option></select></td></tr>',
        ),
      ) +
      '<div class="row"><button class="btn" data-a="go" data-id="thangluong">Thang lương</button><button class="btn" data-a="go" data-id="bangmuc">Bảng lương theo chức danh đang áp dụng</button><button class="btn" data-a="mauin" data-k="qc_luong">Soạn quy chế lương</button></div>'
    );
  };
  UI.chg.l28chuan = el =>
    sua(() => {
      const q = (S().soql = S().soql || {}),
        a = (q.luongchuan28 = q.luongchuan28 || {}),
        r = (a[el.dataset.i] = a[el.dataset.i] || {});
      r[el.dataset.k] = num(el.value);
    });
  UI.chg.l28ap = el => {
    const v = el.value,
      i = +el.dataset.i,
      ym = thang();
    if (!v) return;
    if (v === '+') {
      UI.modal(
        'Thêm người, mức ' + LG.CHUAN[i][0],
        '<div class="form"><label class="f">Họ tên<input id="l28ten"></label><label class="f">Làm từ tháng<input id="l28tu" value="' +
          mAy(ym) +
          '"></label></div>',
        '<button class="btn" data-a="close">Hủy</button><button class="btn pri" data-a="l28them" data-i="' + i + '">Thêm</button>',
      );
      return;
    }
    const e = S().employees.find(x => x.code === v);
    UI.ask(
      'Áp mức ' + E(LG.CHUAN[i][0]) + ' cho ' + E(e.name) + ' từ tháng ' + mAy(ym) + '? Các tháng trước giữ mức cũ.',
      'Áp dụng',
      () => {
        UI.closeModal();
        sua(() => LG.apChuan(v, i, ym));
      },
    );
  };
  UI.act.l28them = el => {
    const t = $('#l28ten').value.trim(),
      m = /^(\d{1,2})\/(\d{4})$/.exec($('#l28tu').value.trim());
    if (!t || !m) {
      UI.toast('Nhập họ tên và tháng dạng mm/yyyy');
      return;
    }
    const ym = m[2] + '-' + m[1].padStart(2, '0');
    UI.closeModal();
    sua(() => {
      const c = LG.taoNguoi({ ten: t, tu: ym, muc: [] });
      if (c) LG.apChuan(c, +el.dataset.i, ym);
    });
  };
  /* thưởng, kỷ luật */
  const tThuong = () => {
    const L = LG.tkl()
        .slice()
        .sort((a, b) => (a.ng < b.ng ? 1 : -1)),
      ten = c => (S().employees.find(e => e.code === c) || {}).name || c;
    return (
      '<div class="notice"><b>Không được phạt tiền, cắt lương thay cho kỷ luật</b> (Bộ luật Lao động, Điều 127). Làm hư, làm mất tài sản thì lập biên bản bồi thường, trừ dần không quá 30% lương mỗi tháng (Điều 102).</div><div class="row"><button class="btn pri" data-a="l28tk">Ghi thưởng, kỷ luật, bồi thường</button><button class="btn" data-a="go" data-id="chamcong">Chấm công, tăng ca</button></div>' +
      (L.length
        ? bang(
            ['Ngày', 'Người', 'Việc', 'Lý do', '>Số tiền', 'Vào bảng lương', ''],
            L.map(x => {
              const d = LG.VIEC.find(q => q[0] === x.loai);
              return (
                '<tr><td class="nw">' +
                D.fmt(x.ng) +
                '</td><td>' +
                E(ten(x.code)) +
                '</td><td>' +
                E(d[1]) +
                '</td><td>' +
                E(x.ly) +
                '</td><td class="r">' +
                (x.st ? F(x.st) : '') +
                '</td><td>' +
                (x.ky.length ? x.ky.map(k => mAy(k[0]) + ': ' + f(k[1])).join('<br>') : 'Không trừ lương') +
                '</td><td class="nw"><button class="btn sm" data-a="mauin" data-k="' +
                d[3] +
                '" data-d="l28:' +
                E(x.code) +
                '|' +
                x.id +
                '">Soạn quyết định</button> <button class="btn sm" data-a="l28xoa" data-id="' +
                x.id +
                '">Bỏ</button></td></tr>'
              );
            }),
          )
        : '<div class="notice">Chưa có quyết định nào.</div>')
    );
  };
  UI.act.l28tk = () => {
    const N = S().employees.filter(e => !e.nghi && !e.tapThe);
    if (!N.length) {
      UI.toast('Chưa có nhân viên');
      return;
    }
    UI.modal(
      'Ghi thưởng, kỷ luật, bồi thường',
      '<div class="form"><label class="f">Người<select id="tk1">' +
        opt(N.map(e => [e.code, e.name])) +
        '</select></label><label class="f">Ngày quyết định<input id="tk2" value="' +
        D.fmt(D.today()) +
        '"></label><label class="f w2">Việc<select id="tk3" data-c="l28loai">' +
        opt(LG.VIEC) +
        '</select></label><label class="f" id="tk4b">Số tiền<input id="tk4" class="num" inputmode="numeric"></label><label class="f" id="tk6b" style="display:none">Khoản thiệt hại đang ghi ở đâu<select id="tk6"><option value="">Đã ghi phải thu người này rồi</option><option value="1381">Tài sản thiếu chờ xử lý (1381)</option><option value="711">Chưa ghi, tài sản đã tính vào chi phí</option></select></label><label class="f w2">Lý do<input id="tk5"></label></div><p class="muted" id="tk7">Thưởng cộng vào bảng lương tháng đó, chịu thuế TNCN.</p>',
      '<button class="btn" data-a="close">Hủy</button><button class="btn pri" data-a="l28tkok">Ghi</button>',
    );
  };
  UI.chg.l28loai = el => {
    const d = LG.VIEC.find(x => x[0] === el.value)[2];
    $('#tk4b').style.display = d === 'kl' ? 'none' : '';
    $('#tk6b').style.display = d === 'tru' ? '' : 'none';
    $('#tk7').textContent = {
      thuong: 'Thưởng cộng vào bảng lương tháng đó, chịu thuế TNCN.',
      kl: 'Kỷ luật không kèm phạt tiền, không trừ lương. Phải họp xử lý và có nội quy lao động ghi rõ hành vi.',
      tru: 'Cần văn bản đồng ý khấu trừ. Phần mềm tự chia nhiều tháng để không quá 30% lương mỗi tháng.',
    }[d];
  };
  UI.act.l28tkok = () => {
    const o = {
        code: $('#tk1').value,
        ng: D.parse($('#tk2').value),
        loai: $('#tk3').value,
        st: num($('#tk4').value),
        ly: $('#tk5').value.trim(),
        du: $('#tk6').value,
      },
      d = LG.VIEC.find(x => x[0] === o.loai)[2];
    if (!o.ng || !o.ly || (d !== 'kl' && !o.st)) {
      UI.toast('Cần ngày, lý do' + (d !== 'kl' ? ' và số tiền' : ''));
      return;
    }
    if (d === 'tru') {
      const k = LG.chiaTru(o.code, o.ng.slice(0, 7), o.st);
      if (k.du > 1) {
        UI.toast('Trừ 36 tháng vẫn chưa hết ' + F(k.du) + '. Kiểm tra lại mức lương hoặc số tiền.');
        return;
      }
    }
    UI.closeModal();
    sua(() => LG.themTKL(o));
  };
  UI.act.l28xoa = el => sua(() => LG.boTKL(el.dataset.id));
  /* phiếu lương */
  /* người chưa có hồ sơ nhân viên thì phiếu lấy từ bút toán lương trong Sổ PS, khóa là ~ và tên */
  const khoaNg = r => r.e.code || '~' + r.e.name,
    tenNg = r => r.e.name || 'Chưa rõ tên';
  /** các tháng có lương, trong bảng lương hoặc trong sổ */
  const thangCoLuong = () => [...LG.so().keys()].filter(m => LG.bang(m).rows.length).sort();
  /* nhập ngày công, tăng ca, thưởng ngay trên màn phiếu lương */
  const theNhap = (x, ym, std) => {
    const code = x.e.code,
      cham = code && KT.cc.dung(code, ym),
      o = (k, t, v, khoa) =>
        '<label class="f">' +
        t +
        '<input class="num" size="9" inputmode="decimal" data-c="pay" data-ym="' +
        ym +
        '" data-code="' +
        E(code) +
        '" data-k="' +
        k +
        '" value="' +
        (v == null || v === '' ? '' : KT.fq(num(v)) || '0') +
        '"' +
        (khoa ? ' disabled' : '') +
        '></label>',
      nut = (g, t) =>
        '<button class="btn" data-a="l28nhap" data-k="' + E(khoaNg(x)) + '" data-m="' + ym + '" data-g="' + g + '">' + t + '</button>';
    return (
      '<section class="card"><h2>Ngày công, tăng ca, nghỉ phép, thưởng</h2>' +
      (code
        ? ''
        : '<p class="muted">Người này chưa có trong Danh mục nhân viên. Nhập hoặc bấm bất kỳ ô nào dưới đây, phần mềm tự tạo hồ sơ cho ' +
          E(tenNg(x)) +
          '.</p>') +
      '<div class="row">' +
      (code
        ? o('ngayCong', 'Ngày công, chuẩn ' + std, x.rec.ngayCong == null || x.rec.ngayCong === '' ? x.c.cong : x.rec.ngayCong, cham) +
          o('thuong', 'Thưởng', x.rec.thuong)
        : '') +
      [
        ['chucDanh', 'Chức danh', 14],
        ['mst', 'Mã số thuế', 12],
        ['soBHXH', 'Số sổ BHXH', 12],
      ]
        .map(
          q =>
            '<label class="f">' +
            q[1] +
            '<input size="' +
            q[2] +
            '" data-c="l28tt" data-k="' +
            q[0] +
            '" data-m="' +
            ym +
            '" data-ng="' +
            E(khoaNg(x)) +
            '" value="' +
            E(x.e[q[0]] || '') +
            '"></label>',
        )
        .join('') +
      nut('cham', 'Chấm công, tăng ca, nghỉ phép') +
      nut('thuong', 'Thưởng, kỷ luật, bồi thường') +
      nut('pc', 'Đề xuất phụ cấp') +
      '</div>' +
      (cham
        ? '<p class="muted small">Ngày công đang lấy từ bảng chấm công.</p>'
        : code && (x.rec.ngayCong == null || x.rec.ngayCong === '')
          ? '<p class="muted small">Chưa chấm công nên đang tính <b>' +
            KT.fq(x.c.cong) +
            ' ngày công</b> theo lịch, trong đó đi làm ' +
            KT.fq(LG.ngayDi(x.e, ym)) +
            ' ngày, còn lại là lễ. Có người nghỉ thì sửa ở đây hoặc chấm công.</p>'
          : '') +
      (x.e.banTG ? '' : UI.muc14(std)) +
      (code && (x.c.nghi14 || x.rec.khongDongBH)
        ? '<div class="notice">Tháng này không đóng bảo hiểm. Hai bên thỏa thuận vẫn đóng thì bỏ dấu “Không đóng BH” ở <a href="#" data-a="go" data-id="luong">Bảng lương</a>.</div>'
        : code && x.c.khongLuong && !x.e.banTG
          ? '<p class="muted small">Không hưởng lương ' +
            KT.fq(x.c.khongLuong) +
            ' ngày, dưới 14 ngày làm việc nên vẫn đóng bảo hiểm đủ tháng.</p>'
          : '') +
      '<label class="chk25"><input type="checkbox" data-c="l28cty"' +
      (co().plCty === '1' ? ' checked' : '') +
      '> In thêm phần công ty nộp bảo hiểm</label></section>'
    );
  };
  UI.chg.l28cty = el => sua(() => (co().plCty = el.checked ? '1' : ''));
  /** nhắc mốc 14 ngày bằng số của tháng đang xem */
  UI.muc14 = std =>
    '<p class="muted small">Đóng bảo hiểm hay không tính theo ngày <b>không hưởng lương</b>, không theo ngày đi làm. Tháng này chuẩn ' +
    std +
    ' ngày: ' +
    (std > 14
      ? 'hưởng lương từ ' + (std - 13) + ' ngày trở lên vẫn đóng đủ tháng, từ ' + (std - 14) + ' ngày trở xuống thì không đóng'
      : 'không hưởng lương từ 14 ngày thì không đóng') +
    '. Ngày phép, lễ tính là có hưởng lương.</p>';
  /** mã của người đang xem; chưa có hồ sơ thì tạo từ sổ. Trả '' khi không tạo được */
  const maNg = x => {
    if (x.e.code) return x.e.code;
    const n = LG.nguoiMoi().find(q => KT.imp.norm(q.ten) === KT.imp.norm(x.e.name));
    if (!n) {
      UI.toast('Khai người này ở Danh mục nhân viên trước');
      return '';
    }
    sua(() => (st().ng = LG.taoNguoi(n)));
    return st().ng;
  };
  UI.chg.l28tt = el => {
    const x = LG.bang(el.dataset.m).rows.find(r => khoaNg(r) === el.dataset.ng);
    KT.motBuoc(() => {
      const ma = x && maNg(x);
      if (ma) sua(() => (S().employees.find(e => e.code === ma)[el.dataset.k] = el.value.trim()));
    }, true);
  };
  /** chia sẵn phần sổ chỉ ghi số tổng: nhắc ở trên phiếu, bấm một lần là dùng cho mọi tháng. lai: mở lại bản in nào */
  /** phiếu đang là bản đề xuất: nói tính theo căn cứ nào, lệch số đã trả bao nhiêu, bấm một lần là dùng. lai: mở lại bản in nào */
  const theDX = (UI.nhacPhieu = (R, ym, lai) => {
    const L = R.filter(x => LG.chuaRo(x, ym));
    if (!L.length)
      return co().cachLuong === 'tra' && R.length
        ? '<div style="margin-bottom:8px">' + KT.dl.nutCach(R.length === 1 ? R[0].e.name : '', lai, ym) + '</div>'
        : '';
    const P = L.map(x => {
        const p = LG.phieuChia(x, ym),
          s = x.so || (LG.so().get(ym) || []).find(q => q.code && q.code === x.e.code) || {};
        return { du: num(s.tra) ? num(s.tra) - p.nhan : 0, tra: num(s.tra), nhan: p.nhan, tncn: p.tncn, soTncn: num(s.tncn) };
      }),
      cong = k => P.reduce((t, p) => t + num(p[k]), 0),
      ten = L.length === 1 ? L[0].e.name : '',
      theoTra = co().cachLuong === 'tra';
    return (
      '<div class="notice warn small" style="margin-bottom:8px">' +
      KT.dl.nutCach(ten, lai, ym) +
      '<p style="margin:6px 0">' +
      (theoTra
        ? 'Phiếu giữ đúng số đã chuyển, phần ngoài lương chia thành phụ cấp, thưởng. Chỉ dùng khi các khoản đó có trong hợp đồng hoặc quy chế. '
        : 'Thực lĩnh đúng <b>' +
          F(cong('nhan')) +
          '</b>' +
          (cong('tra')
            ? ', đã trả ' +
              F(cong('tra')) +
              (Math.abs(cong('du')) < 2
                ? ', vừa đủ. '
                : cong('du') > 0
                  ? ', trả dư <b>' + F(cong('du')) + '</b>. '
                  : ', còn thiếu <b>' + F(-cong('du')) + '</b>. ')
            : ', sổ chưa ghi trả. ')) +
      (Math.abs(cong('tncn') - cong('soTncn')) >= 2
        ? 'Thuế TNCN phải khấu trừ <b>' +
          F(cong('tncn')) +
          '</b> nhưng Sổ PS đang ghi ' +
          F(cong('soTncn')) +
          ', phiếu trừ theo số phải khấu trừ. '
        : '') +
      '</p><button class="btn sm pri" data-a="l28dung" data-m="' +
      ym +
      '" data-ten="' +
      E(ten) +
      '" data-lai="' +
      (lai || '') +
      '">Áp dụng cho mọi tháng</button> <button class="btn sm" data-a="dldoi">Xem đối chiếu từng tháng</button> ' +
      (theoTra && L.length === 1
        ? '<button class="btn sm" data-a="l28nhap" data-g="chia" data-k="' +
          E(khoaNg(L[0])) +
          '" data-m="' +
          ym +
          '">Sửa khoản, sửa mức</button>'
        : '') +
      '</div>'
    );
  });
  UI.moLaiPhieu = d => {
    if (d.lai === 'het') return UI.act.l28inhet({ dataset: d });
    const x = LG.bang(d.m).rows.find(r => KT.imp.norm(r.e.name) === KT.imp.norm(d.ten));
    if (x) UI.act[d.lai === 'nam' ? 'l28innam' : 'l28phieu']({ dataset: { m: d.m, k: khoaNg(x) } });
  };
  UI.act.l28dung = el => {
    const d = el.dataset;
    KT.motBuoc(() => {
      KT.dl.lap(d.ten, '', () => KT.touch(true));
      KT.touch(true);
    }, true);
    KT.logAct('Lập lại lương theo thang lương, chấm công, C12', 1, true);
    UI.render();
    UI.toast('Đã áp dụng. Phiếu lương, bảng lương và Sổ PS cùng một số');
    if (d.lai) UI.moLaiPhieu(d);
  };
  UI.act.l28nhap = el => {
    const x = LG.bang(el.dataset.m).rows.find(r => khoaNg(r) === el.dataset.k);
    if (!x || !maNg(x)) return;
    if (el.dataset.g === 'chia') {
      const k = x.e.code || st().ng,
        q = LG.khop(+el.dataset.m.slice(0, 4)).find(r => r.code === k && r.ym === el.dataset.m);
      if (q && LG.xetChenh(q)) UI.act.l28xl({ dataset: { m: el.dataset.m, k } });
      else UI.toast('Tháng này không còn phần chưa rõ');
    } else if (el.dataset.g === 'pc') UI.act.dxpc({ dataset: { k: x.e.code || st().ng } });
    else if (el.dataset.g === 'cham') UI.go('chamcong');
    else {
      UI.act.l28tk();
      if ($('#tk1')) $('#tk1').value = x.e.code || st().ng;
    }
  };
  UI.act.l28lai = el => {
    const { m, k } = el.dataset,
      x = LG.xemGhiLai(m, k);
    if (typeof x === 'string') return UI.toast(x);
    const h = (t, a, b) => '<tr><td>' + t + '</td><td class="r">' + F(a) + '</td><td class="r"><b>' + F(b) + '</b></td></tr>',
      con = x.moi.nhan - x.tra;
    UI.modal(
      'Ghi lại bút toán lương tháng ' + mAy(m),
      '<table class="t"><thead><tr><th></th><th class="r">Đang ghi</th><th class="r">Ghi lại</th></tr></thead><tbody>' +
        h('Tổng thu nhập, Có 334', x.cu.tong, x.moi.tong) +
        h('Các khoản trừ, Nợ 334', x.cu.tru, x.moi.tru) +
        h('Thực lĩnh', x.cu.nhan, x.moi.nhan) +
        '</tbody></table><p>Đã trả ' +
        F(x.tra) +
        (Math.abs(con) < 2 ? ', vừa đủ.' : con > 0 ? ', còn phải trả thêm ' + F(con) + '.' : ', trả dư ' + F(-con) + '.') +
        '</p><p class="muted">Giữ nguyên số chứng từ, ngày, tài khoản chi tiết. Chỉ ghi lại khi lương hợp đồng và ngày công đã nhập đúng.</p>',
      '<button class="btn" data-a="close">Để sau</button><button class="btn pri" data-a="l28laiok" data-k="' +
        E(k) +
        '" data-m="' +
        m +
        '">Ghi lại</button>',
    );
  };
  UI.act.l28laiok = el => {
    UI.closeModal();
    let loi = '';
    sua(() => (loi = LG.ghiLai(el.dataset.m, el.dataset.k)));
    if (!loi) KT.logAct('Ghi lại bút toán lương tháng ' + mAy(el.dataset.m) + ' theo bảng lương', 1);
    UI.toast(loi || 'Đã ghi lại bút toán lương. Hoàn tác được ở thanh trên.');
  };
  const tPhieu = () => {
    const ym = thang(),
      m = LG.bang(ym),
      c = m.rows.some(r => khoaNg(r) === st().ng) ? st().ng : m.rows[0] ? khoaNg(m.rows[0]) : '',
      x = m.rows.find(r => khoaNg(r) === c),
      co1 = x ? [] : thangCoLuong().slice(-6);
    return !x
      ? '<div class="notice">Tháng ' +
          mAy(ym) +
          ' chưa có lương, cả trong bảng lương lẫn trong Sổ PS.' +
          (co1.length
            ? ' Tháng có lương: ' +
              co1.map(q => '<button class="btn sm" data-a="l28thang" data-m="' + q + '">' + mAy(q) + '</button>').join(' ')
            : ' Khai nhân viên ở Danh mục, hoặc ghi bút toán lương có tên người trong diễn giải.') +
          '</div>'
      : '<div class="row"><label class="f">Nhân viên<select data-c="l28ng">' +
          opt(
            m.rows.map(r => [khoaNg(r), tenNg(r)]),
            c,
          ) +
          '</select></label><span class="sp"></span><button class="btn" data-a="l28inhet">In phiếu của ' +
          m.rows.length +
          ' người</button><button class="btn pri" data-a="l28phieu" data-k="' +
          E(c) +
          '" data-m="' +
          ym +
          '">In phiếu này</button><button class="btn" data-a="l28innam" data-k="' +
          E(c) +
          '" data-m="' +
          ym +
          '">In cả năm</button></div>' +
          theDX([x], ym) +
          theNhap(x, ym, m.std) +
          ((LG.khop(+ym.slice(0, 4)).find(q => q.code === c && q.ym === ym) || {}).tt === 'lech'
            ? '<div class="notice warn">Phiếu theo số đã ghi trong Sổ PS, khác bảng tính lương. Vừa thêm ngày công, tăng ca, thưởng thì ghi lại bút toán; lương hợp đồng khai chưa đúng thì ghi rõ phần chênh. <button class="btn sm pri" data-a="l28lai" data-k="' +
              E(c) +
              '" data-m="' +
              ym +
              '">Ghi lại bút toán theo bảng lương</button> <button class="btn sm" data-a="l28mo">Ghi rõ phần chênh</button></div>'
            : '') +
          '<div class="giay27" style="max-height:none">' +
          LG.phieuDu(x, ym) +
          '</div>';
  };
  UI.chg.l28ng = el => {
    st().ng = el.value;
    UI.render();
  };
  UI.act.l28phieu = el => {
    const x = LG.bang(el.dataset.m).rows.find(r => khoaNg(r) === el.dataset.k);
    if (!x) return UI.act.l28inhet(el);
    UI.preview('Phiếu lương ' + tenNg(x) + ' ' + mAy(el.dataset.m), LG.phieuDu(x, el.dataset.m), {
      tren: theDX([x], el.dataset.m, 'mot'),
      name: 'phieu-luong-' + (x.e.code || KT.imp.norm(x.e.name).replace(/ /g, '-')) + '-' + el.dataset.m,
    });
  };
  /** phiếu mọi tháng trong năm của một người */
  UI.act.l28innam = el => {
    const y = el.dataset.m.slice(0, 4),
      x = LG.bang(el.dataset.m).rows.find(r => khoaNg(r) === el.dataset.k),
      L = thangCoLuong()
        .filter(m => m.startsWith(y))
        .map(m => [m, LG.bang(m).rows.find(r => khoaNg(r) === el.dataset.k)])
        .filter(q => q[1]);
    UI.preview(
      'Phiếu lương ' + tenNg(x) + ' năm ' + y + ', ' + L.length + ' tháng',
      L.map(q => '<div style="page-break-after:always">' + LG.phieuDu(q[1], q[0]) + '</div>').join(''),
      { name: 'phieu-luong-' + (x.e.code || KT.imp.norm(x.e.name).replace(/ /g, '-')) + '-' + y, tren: theDX([x], el.dataset.m, 'nam') },
    );
  };
  UI.act.l28thang = el => {
    const m = el.dataset.m;
    UI.per = { k: 'month', y: +m.slice(0, 4), m: +m.slice(5), q: Math.ceil(+m.slice(5) / 3) };
    UI.render();
  };
  UI.act.phieuluong = el => {
    if (!LG.bang(el.dataset.m).rows.length) return UI.toast('Tháng ' + mAy(el.dataset.m) + ' chưa có lương trong bảng lương và trong sổ');
    el.dataset.k ? UI.act.l28phieu(el) : UI.act.l28inhet(el);
  };
  /** phiếu lương của chứng từ lương, trong ngăn bên phải Sổ PS */
  UI.phieuLuongCua = j => {
    const bl = /^auto-bl:(\d{4}-\d\d)/.exec(j.tag || '');
    if (!bl && !/^334/.test((j.no || '') + '') && !/^334/.test((j.co || '') + '')) return '';
    if (!bl && j.tag) return '';
    const ym = bl ? bl[1] : LG.thangCua(j),
      R = LG.bang(ym).rows,
      rieng = R.filter(r => LG.noiVe(j.dg, r.e.name)),
      ds = rieng.length ? rieng : R;
    return (
      '<div class="don38n"><b>Phiếu lương chi tiết tháng ' +
      mAy(ym) +
      '</b><br>' +
      (R.length
        ? ds
            .slice(0, 8)
            .map(
              r =>
                '<button class="btn sm" data-a="phieuluong" data-m="' +
                ym +
                '" data-k="' +
                E(khoaNg(r)) +
                '">' +
                E(tenNg(r)) +
                ', thực lĩnh ' +
                F(r.c.thucLinh) +
                '</button>',
            )
            .join(' ') +
          (R.length > 1 ? ' <button class="btn sm" data-a="phieuluong" data-m="' + ym + '">In cả ' + R.length + ' người</button>' : '')
        : '<span class="muted">Chưa có lương của tháng này trong sổ. Ghi bút toán lương có tên người, hoặc khai nhân viên, thì có phiếu.</span>') +
      '</div>'
    );
  };
  UI.act.l28inhet = el => {
    const ym = (el && el.dataset.m) || thang(),
      R = LG.bang(ym).rows;
    UI.preview(
      'Phiếu lương tháng ' + mAy(ym) + ', ' + R.length + ' người' + (R.length < 5 ? ': ' + R.map(tenNg).join(', ') : ''),
      R.map(x => '<div style="page-break-after:always">' + LG.phieuDu(x, ym) + '</div>').join(''),
      { name: 'phieu-luong-' + ym, tren: theDX(R, ym, 'het') },
    );
  };
  UI.route('luong28', 'Lương khớp với sổ', 'Nhân sự – bảo hiểm', true, () => {
    const k = st().tab;
    return (
      '<div class="v26">' +
      dau(
        'Lương khớp với sổ',
        'So bảng lương với Sổ PS và tiền đã trả, từng người, từng tháng.',
        '<button class="btn" data-a="go" data-id="luong">Bảng lương tháng</button><button class="btn" data-a="go" data-id="bhxh">Bảo hiểm</button>',
      ) +
      the(
        'l28tab',
        [
          ['nguon', 'Đối chiếu căn cứ'],
          ['khop', 'Khớp với sổ'],
          ['chuan', 'Mức lương chuẩn'],
          ['thuong', 'Thưởng, kỷ luật'],
          ['phieu', 'Phiếu lương'],
        ],
        k,
      ) +
      ({ nguon: KT.dl.man, khop: tKhop, chuan: tChuan, thuong: tThuong, phieu: tPhieu }[k] || tKhop)() +
      '</div>'
    );
  });

  /* ================= CHỦ SỞ HỮU ================= */
  const cs = () => (UI.sub.cs28 = UI.sub.cs28 || { tab: 'huong' });
  UI.act.cs28tab = el => {
    cs().tab = el.dataset.k;
    UI.render();
  };
  const tHuong = () => {
    if (co().loaiDN === 'dntn')
      return '<div class="notice">Doanh nghiệp tư nhân không có tư cách pháp nhân nên không phải khai chủ sở hữu hưởng lợi. Chủ doanh nghiệp là người hưởng toàn bộ lợi nhuận.</div>';
    const R = CS.xet(),
      k = R.khai;
    return (
      (R.canh.length ? '<div class="notice warn">' + R.canh.map(E).join('<br>') + '</div>' : '') +
      (R.doi
        ? '<div class="notice bad"><b>Thông tin đã khác lần khai ngày ' +
          D.fmt(k.ng) +
          '.</b> Phải thông báo thay đổi với cơ quan đăng ký kinh doanh trong 10 ngày kể từ ngày thay đổi.</div>'
        : !k
          ? '<div class="notice warn">Chưa ghi nhận đã khai với cơ quan đăng ký kinh doanh. Công ty lập từ 01/7/2025 khai ngay khi đăng ký; lập trước đó thì bổ sung ở lần thay đổi đăng ký gần nhất, một số tỉnh đặt hạn riêng.</div>'
          : '<div class="notice ok">Đã khai ngày ' + D.fmt(k.ng) + ', chưa có thay đổi.</div>') +
      bang(
        ['Người, tổ chức', '>Trực tiếp', '>Gián tiếp', 'Kết luận', 'Vì sao', ''],
        R.ds.map(
          x =>
            '<tr><td><b>' +
            E(x.ten) +
            '</b><div class="muted small">' +
            E(
              [x.toChuc ? 'Tổ chức' : x.cccd ? 'Số định danh ' + x.cccd : '', x.nhom ? 'nhóm ' + x.nhom : '', x.ql ? 'người quản lý' : '']
                .filter(Boolean)
                .join(', '),
            ) +
            '</div></td><td class="r">' +
            KT.fq(num(x.tt)) +
            (num(x.tt) ? '%' : '') +
            '</td><td class="r">' +
            (num(x.gt) ? KT.fq(num(x.gt)) + '%' : '') +
            '</td><td><span class="pill ' +
            (x.huong ? 'ok' : '') +
            '">' +
            (x.huong ? 'Hưởng lợi, phải khai' : 'Không hưởng lợi') +
            '</span></td><td>' +
            E(x.vi) +
            '</td><td><button class="btn sm" data-a="cs28sua" data-id="' +
            E(x.id) +
            '">Sửa</button></td></tr>',
        ),
      ) +
      '<div class="row"><button class="btn" data-a="cs28sua">Thêm người sở hữu gián tiếp, người kiểm soát</button><button class="btn" data-a="go" data-id="vongop">Thành viên góp vốn</button><span class="sp"></span><button class="btn" data-a="mauin" data-k="ds_cshhl">Soạn danh sách</button><button class="btn pri" data-a="cs28khai">Đã khai, ghi ngày</button></div><details class="card"><summary>Xét theo thứ tự nào</summary><p>1. Cá nhân nắm từ 25% vốn trở lên, tính cả trực tiếp và gián tiếp; nhóm gia đình hoặc nhóm có thỏa thuận cộng lại từ 25% thì tính cả nhóm; mọi thành viên hợp danh.</p><p>2. Không có ai ở bước 1: người có quyền quyết định tài chính, nhân sự quản lý, điều lệ, tổ chức lại công ty.</p><p>3. Vẫn không có: người quản lý có quyền cao nhất. Danh sách không được để trống.</p><p class="muted">Nghị định 168/2025, sửa đổi bởi Nghị định 296/2026 từ 23/7/2026. Khai sai hoặc không báo thay đổi có thể bị phạt từ 30 triệu đồng.</p></details>'
    );
  };
  UI.act.cs28sua = el => {
    const id = el.dataset.id || '',
      x = (id && CS.nguoi().find(q => q.id === id)) || { gopVon: 0 },
      i = (k, t, v, c) =>
        '<label class="f' + (c || '') + '">' + t + '<input id="cs_' + k + '" value="' + E(v == null ? '' : v) + '"></label>';
    UI.modal(
      id ? x.ten : 'Thêm người',
      '<div class="form">' +
        (x.gopVon ? '' : i('ten', 'Họ tên', x.ten, ' w2')) +
        i('cccd', 'Số định danh cá nhân, hộ chiếu', x.cccd) +
        i('sinh', 'Ngày sinh', x.sinh) +
        i('qt', 'Quốc tịch', x.qt || 'Việt Nam') +
        i('dc', 'Địa chỉ liên lạc', x.dc, ' w2') +
        i('gt', 'Sở hữu gián tiếp, %', num(x.gt) ? KT.fq(x.gt) : '') +
        i('qua', 'Qua tổ chức nào', x.qua) +
        i('nhom', 'Nhóm gia đình hoặc thỏa thuận (đặt cùng tên)', x.nhom, ' w2') +
        '</div><label class="chk25"><input type="checkbox" id="cs_tc"' +
        (x.toChuc ? ' checked' : '') +
        '> Là tổ chức, không phải cá nhân</label><label class="chk25"><input type="checkbox" id="cs_ql"' +
        (x.ql ? ' checked' : '') +
        '> Là người quản lý có quyền cao nhất</label><p class="muted" style="margin:8px 0 0">Quyền kiểm soát thực tế:</p>' +
        CS.QUYEN.map(
          (t, j) =>
            '<label class="chk25"><input type="checkbox" data-csq="' +
            j +
            '"' +
            ((x.quyen || []).includes(j) ? ' checked' : '') +
            '> ' +
            t +
            '</label>',
        ).join('') +
        '<p class="muted">Gián tiếp tính bằng cách nhân tỷ lệ qua từng tầng: nắm 60% công ty E, công ty E nắm 50% công ty này thì là 30%.</p>',
      (id && !x.gopVon ? '<button class="btn dng" data-a="cs28xoa" data-id="' + E(id) + '">Xóa</button>' : '') +
        '<button class="btn" data-a="close">Hủy</button><button class="btn pri" data-a="cs28luu" data-id="' +
        E(id) +
        '" data-g="' +
        (x.gopVon ? 1 : '') +
        '">Lưu</button>',
      true,
    );
  };
  UI.act.cs28luu = el => {
    const g = k => ($('#cs_' + k) || { value: '' }).value.trim(),
      id = el.dataset.id,
      o = {
        cccd: g('cccd'),
        sinh: g('sinh'),
        qt: g('qt'),
        dc: g('dc'),
        gt: Math.min(
          100,
          num(
            g('gt')
              .replace(',', '.')
              .replace(/[^\d.]/g, ''),
          ) || 0,
        ),
        qua: g('qua'),
        nhom: g('nhom'),
        toChuc: $('#cs_tc').checked,
        ql: $('#cs_ql').checked,
        quyen: [...document.querySelectorAll('[data-csq]:checked')].map(i => +i.dataset.csq),
      };
    o.gt = Math.min(100, parseFloat(g('gt').replace(',', '.')) || 0);
    if (!el.dataset.g && !g('ten')) {
      UI.toast('Chưa ghi họ tên');
      return;
    }
    UI.closeModal();
    sua(() => {
      const k = CS.kho();
      if (el.dataset.g) k.ng[id] = o;
      else {
        o.ten = g('ten');
        const c = k.them.find(x => x.id === id);
        if (c) Object.assign(c, o);
        else k.them.push(Object.assign({ id: KT.newId() }, o));
      }
    });
  };
  UI.act.cs28xoa = el => {
    UI.closeModal();
    sua(() => {
      const k = CS.kho();
      k.them = k.them.filter(x => x.id !== el.dataset.id);
    });
  };
  UI.act.cs28khai = () => {
    const R = CS.xet();
    if (!R.ds.some(x => x.huong)) {
      UI.toast('Chưa xác định được ai là chủ sở hữu hưởng lợi');
      return;
    }
    UI.modal(
      'Ghi nhận đã khai',
      '<p>Phần mềm nhớ nội dung hôm nay. Sau này đổi tỷ lệ vốn hoặc đổi người thì báo phải thông báo trong 10 ngày.</p><label class="f">Ngày nộp hồ sơ<input id="cskh" value="' +
        D.fmt(D.today()) +
        '"></label>',
      '<button class="btn" data-a="close">Hủy</button><button class="btn pri" data-a="cs28khaiok">Ghi nhận</button>',
    );
  };
  UI.act.cs28khaiok = () => {
    const d = D.parse($('#cskh').value);
    if (!d) {
      UI.toast('Ngày chưa đúng');
      return;
    }
    UI.closeModal();
    sua(() => {
      CS.kho().khai = { ng: d, dau: CS.xet().dau };
    });
  };
  const tChia = () => {
    const y = nam(),
      N = CS.loiNhuan(y),
      v = cs().v != null ? Math.min(cs().v, N.max) : N.max,
      R = CS.chia(v),
      kd = [['', 'Chưa chọn']].concat(KT.ky.LOAI.slice(1));
    return (
      '<div class="row"><label class="f">Loại hình<select data-c="cs28dn">' +
      opt(kd, co().loaiDN || '') +
      '</select></label><span class="muted" style="flex:1">Số liệu đến ' +
      D.fmt(N.den) +
      '</span></div><div class="notice ' +
      (N.duoc ? 'ok' : 'bad') +
      '"><b>' +
      (N.duoc
        ? 'Được chia tối đa ' + F(N.max) + '.'
        : N.lo
          ? 'Đang lỗ lũy kế ' + F(-N.tong) + ': chưa ai được chia.'
          : 'Chưa đủ điều kiện chia lợi nhuận.') +
      '</b> ' +
      (N.duoc
        ? 'Chỉ chia phần lãi của các năm đã quyết toán.'
        : 'Tiền chủ lấy ra lúc này không phải lợi nhuận: là công ty trả lại tiền đã mượn của chủ, hoặc cho chủ mượn và phải thu lại.' +
          (N.lo ? ' Lỗ được chuyển sang trừ vào thu nhập tính thuế TNDN trong 5 năm tiếp theo.' : '')) +
      '</div>' +
      bang(
        ['Điều kiện', 'Số trong sổ', ''],
        N.dk.map(
          d =>
            '<tr><td>' +
            E(d.t) +
            '</td><td>' +
            E(d.ct) +
            '</td><td><span class="pill ' +
            (d.ok ? 'ok' : 'bad') +
            '">' +
            (d.ok ? 'Đạt' : 'Chưa đạt') +
            '</span></td></tr>',
        ),
      ) +
      '<h2 class="t25">Ai được chia</h2>' +
      (N.duoc
        ? '<div class="row"><label class="f">Số muốn chia<input class="num" inputmode="numeric" data-c="cs28v" value="' +
          f(v) +
          '"></label></div>'
        : '') +
      bang(
        ['Người', '>Vốn đã góp', '>Được chia', '>Thuế TNCN', '>Thực nhận', 'Ghi chú'],
        R.map(
          r =>
            '<tr><td>' +
            E(r.x.ten) +
            '</td><td class="r">' +
            F(num(r.x.gop)) +
            '</td><td class="r">' +
            (N.duoc ? F(r.st) : '0') +
            '</td><td class="r">' +
            (N.duoc ? F(r.thue) : '0') +
            '</td><td class="r"><b>' +
            (N.duoc ? F(r.st - r.thue) : '0') +
            '</b></td><td>' +
            E(r.duoc && !N.duoc ? 'Được chia khi công ty đủ điều kiện' : r.vi) +
            '</td></tr>',
        ),
      ) +
      (R.length
        ? ''
        : '<div class="notice">Chưa có thành viên góp vốn. <button class="btn sm" data-a="go" data-id="vongop">Khai thành viên</button></div>') +
      (N.duoc && R.some(r => r.duoc)
        ? '<div class="row"><span class="sp"></span><button class="btn" data-a="mauin" data-k="qd_chia_ln" data-d="cs28:' +
          v +
          '">Soạn quyết định chia</button><button class="btn pri" data-a="cs28ghi" data-v="' +
          v +
          '">Ghi sổ chia lợi nhuận</button></div>'
        : '') +
      '<p class="muted">Chia theo tỷ lệ vốn đã góp, trừ khi điều lệ quy định khác. Người chỉ kiểm soát hoặc sở hữu gián tiếp không nhận trực tiếp từ công ty này. Luật Doanh nghiệp, Điều 69, 77, 135.</p>'
    );
  };
  UI.chg.cs28dn = el =>
    sua(() => {
      co().loaiDN = el.value;
    });
  UI.chg.cs28v = el => {
    cs().v = num(el.value);
    UI.render();
  };
  UI.act.cs28ghi = el => {
    const v = +el.dataset.v;
    UI.modal(
      'Ghi sổ chia lợi nhuận ' + f(v),
      '<p>Chỉ ghi khi đã có quyết định chia, có chữ ký.</p><label class="f">Ngày quyết định<input id="csng" value="' +
        D.fmt(D.today()) +
        '"></label>',
      '<button class="btn" data-a="close">Hủy</button><button class="btn pri" data-a="cs28ghiok" data-v="' + v + '">Ghi sổ</button>',
    );
  };
  UI.act.cs28ghiok = el => {
    const d = D.parse($('#csng').value),
      v = +el.dataset.v;
    if (!d) {
      UI.toast('Ngày chưa đúng');
      return;
    }
    UI.closeModal();
    let ct;
    cs().v = null;
    sua(() => {
      ct = CS.ghiChia(v, d, CS.chia(v));
      KT.logAct('Chia lợi nhuận ' + ct, 1, true);
    });
    UI.toast('Đã ghi ' + ct + '. Khi trả tiền thì ghi phiếu chi hoặc ủy nhiệm chi.');
  };
  UI.nguonMau['cs28:'] = (k, d) => ({ st: +d, ng: D.today() });
  UI.route('csh28', 'Chủ sở hữu, chia lợi nhuận', 'Hệ thống', false, () => {
    const k = cs().tab;
    return (
      '<div class="v26">' +
      dau('Chủ sở hữu, chia lợi nhuận', 'Ai phải khai là chủ sở hữu hưởng lợi, và khi nào ai được chia lợi nhuận.') +
      the(
        'cs28tab',
        [
          ['huong', 'Chủ sở hữu hưởng lợi'],
          ['chia', 'Chia lợi nhuận'],
        ],
        k,
      ) +
      (k === 'chia' ? tChia() : tHuong()) +
      '</div>'
    );
  });

  /* ================= GẮN VÀO MENU ================= */
  {
    KT.ky.LOAI.push(['hd', 'Công ty hợp danh']);
    const v = (k, sau, m) => {
        const a = KT.VIEC.find(x => x[0] === k)[3],
          i = a.indexOf(sau);
        a.splice(i < 0 ? a.length : i + 1, 0, m);
      },
      ph = (k, n, m) => {
        const p = KT.PH.find(x => x[0] === k)[4],
          g = p.find(x => x[0] === n);
        if (g) g[1].push(m);
        else p.push([n, [m]]);
      };
    v('luong', 'r:chamcong', 'r:luong28');
    v('bd', 'r:aiky', 'r:csh28');
    ph('luong', 'Hằng tháng', 'r:luong28');
    ph('tl', 'Công ty', 'r:csh28');
    KT.CV25.luong.s.splice(2, 0, [
      'Lương khớp với sổ, phiếu lương',
      'r:luong28',
      () => {
        const R = LG.khop(nam()),
          l = R.filter(x => /lech|nguoi/.test(x.tt)).length;
        return !R.length ? ['', ''] : l ? ['can', l + ' chỗ lệch'] : ['ok', 'Khớp'];
      },
    ]);
    KT.CV25.bd.s.splice(2, 0, [
      'Chủ sở hữu hưởng lợi, chia lợi nhuận',
      'r:csh28',
      () => {
        if (co().loaiDN === 'dntn') return ['', ''];
        const R = CS.xet();
        return R.doi
          ? ['loi', 'Phải báo thay đổi']
          : R.khai && !R.canh.length
            ? ['ok', 'Đã khai']
            : ['can', R.ds.length ? 'Chưa khai' : 'Chưa có thành viên'];
      },
    ]);
    /* tháng đã có lương ghi tay thì việc ghi lương coi như xong */
    {
      const i = KT.CV25.luong.s.findIndex(x => x[1] === 'r:tudong'),
        g = KT.CV25.luong.s[i] && KT.CV25.luong.s[i][2];
      if (g)
        KT.CV25.luong.s[i][2] = () => {
          const m = (KT.compute().last || D.today()).slice(0, 7),
            N = S().employees.filter(e => H.activeIn(e, m) && !e.tapThe);
          return N.length && N.every(e => LG.daGhi(m, e.code)) ? ['ok', 'Tháng ' + m.slice(5) + ' đã ghi'] : g();
        };
    }
    Object.assign(KT.HD24, {
      luong28: [
        'So bảng lương với sổ, tìm phần chênh, in phiếu lương',
        [
          'Tạo hồ sơ nhân viên từ sổ nếu chưa có',
          'Bấm Xử lý ở tháng lệch, chọn đúng khoản đã trả',
          'Soạn phụ lục hợp đồng, in phiếu lương',
        ],
      ],
      csh28: [
        'Khai chủ sở hữu hưởng lợi, xem khi nào được chia lợi nhuận',
        ['Khai thành viên góp vốn và người đứng sau tổ chức', 'Soạn danh sách, ghi ngày đã nộp', 'Xem điều kiện chia, soạn quyết định'],
      ],
    });
    KT.ks.chot.boc((tiep, y) => {
      const R = tiep(y),
        L = LG.khop(y),
        l = L.filter(x => /lech|nguoi/.test(x.tt)).length;
      if (L.length)
        R.push({
          nhom: 'Người lao động',
          t: 'Bảng lương khớp với sổ và tiền đã trả',
          kq: l ? 'can' : 'ok',
          ct: l ? l + ' tháng người còn lệch' : 'Khớp',
          go: 'luong28',
          vi: 'Bảo hiểm, thuế đối chiếu bảng lương với sổ và sao kê ngân hàng.',
        });
      return R;
    });
  }
})(window);
