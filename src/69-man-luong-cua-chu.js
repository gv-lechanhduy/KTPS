// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== GIAO DIỆN: lương của chủ, giám đốc; thuế TNCN nhiều nơi; các loại chứng từ · tên dùng riêng có đuôi 29 ===== */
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
    GD = KT.gdl,
    CT = KT.ct,
    co = () => S().company;
  const F = v => (v < 0 ? '−' : '') + (f(Math.abs(v)) || '0'),
    sua = g => {
      KT.snapshot();
      g();
      KT.touch(true);
      UI.render();
    },
    nam = () => +(UI.sub.lsY || (KT.compute().last || D.today()).slice(0, 4)),
    mAy = m => m.slice(5) + '/' + m.slice(0, 4),
    opt = (L, v) =>
      L.map(x => '<option value="' + E(x[0]) + '"' + (String(x[0]) === String(v) ? ' selected' : '') + '>' + E(x[1]) + '</option>').join(
        '',
      );
  const bang = (c, r) =>
    '<div class="card flat"><div class="tw"><table class="t doc26"><thead><tr>' +
    c.map(x => '<th' + (/^>/.test(x) ? ' class="r"' : '') + '>' + x.replace(/^>/, '') + '</th>').join('') +
    '</tr></thead><tbody>' +
    r.join('') +
    '</tbody></table></div></div>';
  const st = () => (UI.sub.gd29 = UI.sub.gd29 || { tab: 'lai' });
  UI.act.gdtab = el => {
    st().tab = el.dataset.k;
    UI.render();
  };

  /* ================= TRẢ LƯƠNG THEO LÃI ================= */
  const DE = { tra: ['ok', 'Có lãi, trả đủ được'], giam: ['warn', 'Lãi không đủ trả hết'], khong: ['', 'Không lãi'] };
  const tLai = () => {
    const k = GD.kho(),
      vai = st().vai || GD.vai(),
      l = GD.LUAT[vai],
      e = GD.nguoi(),
      y = nam();
    const khai =
      '<div class="card"><div class="form"><label class="f">Họ tên<input id="gd1" value="' +
      E(e ? e.name : co().giamDoc || '') +
      '"></label><label class="f">Lương một tháng<input id="gd2" class="num" inputmode="numeric" value="' +
      f(num(k.muc)) +
      '"></label><label class="f w2">Người này là<select id="gd3" data-c="gdvai">' +
      opt([['', 'Chọn vai trò']].concat(GD.VAI), vai) +
      '</select></label></div>' +
      (l
        ? '<table class="t"><tbody><tr><td class="nw"><b>Thuế TNDN</b></td><td>' +
          E(l.tndn) +
          '</td></tr><tr><td class="nw"><b>Thuế TNCN</b></td><td>' +
          E(l.tncn) +
          '</td></tr><tr><td class="nw"><b>Bảo hiểm</b></td><td>' +
          E(l.bh) +
          '</td></tr></tbody></table>' +
          (l.theoLai
            ? '<label class="chk25"><input type="checkbox" id="gd4"' +
              (k.theoLai || k.theoLai == null ? ' checked' : '') +
              '> Tháng có lãi mới trả lương, tháng không lãi thì không trả</label>'
            : '<div class="notice warn">Giám đốc làm thuê có hợp đồng lao động thì phải được trả lương hằng tháng, không thấp hơn lương tối thiểu vùng, dù công ty lỗ. Muốn gắn với lãi thì trả lương cố định và thêm thưởng theo lợi nhuận.</div>')
        : '') +
      '<div class="row"><button class="btn" data-a="mauin" data-k="qd_luong_gd">Soạn quyết định chế độ lương</button><span class="sp"></span><button class="btn pri" data-a="gdluu">Lưu</button></div></div>';
    if (!GD.bat())
      return (
        khai +
        '<p class="muted">Lương là tiền trả cho công việc quản lý, là chi phí, ghi Nợ 642 / Có 334. Lợi nhuận là phần còn lại sau mọi chi phí và thuế, chia theo vốn góp sau khi quyết toán năm. Hai khoản này không thay cho nhau.</p>'
      );
    const T = GD.thang(y),
      R = T.map(GD.xet),
      tra = R.filter(x => x.q && x.q.k === 'tra').length,
      cho = R.filter(x => !x.q).length;
    return (
      khai +
      '<div class="notice"><b>Năm ' +
      y +
      ':</b> ' +
      R.filter(x => x.lai > 0).length +
      ' tháng có lãi, đã quyết định trả ' +
      tra +
      ' tháng, còn ' +
      cho +
      ' tháng chưa quyết định. Tháng chưa quyết định thì bảng lương để 0.</div>' +
      bang(
        ['Tháng', '>Doanh thu', '>Chi phí khác', '>Lãi trước lương chủ', 'Đề xuất', 'Quyết định', ''],
        R.map(
          x =>
            '<tr><td class="nw">' +
            mAy(x.ym) +
            '</td><td class="r">' +
            F(x.dt) +
            '</td><td class="r">' +
            F(x.cp) +
            '</td><td class="r ' +
            (x.lai < 0 ? 'neg' : '') +
            '"><b>' +
            F(x.lai) +
            '</b></td><td><span class="pill ' +
            DE[x.de][0] +
            '">' +
            DE[x.de][1] +
            '</span>' +
            (x.de === 'giam' ? '<div class="muted small">Trả đủ thì tháng này lỗ. Tối đa khoảng ' + F(x.giam) + '</div>' : '') +
            '</td><td>' +
            (x.q ? (x.q.k === 'tra' ? 'Trả ' + F(x.q.st) : 'Không trả') : '<span class="muted">Chưa</span>') +
            '</td><td class="nw">' +
            (x.q
              ? '<button class="btn sm" data-a="gdq" data-m="' + x.ym + '" data-k="bo">Đổi</button>'
              : (x.de !== 'khong'
                  ? '<button class="btn sm pri" data-a="gdq" data-m="' +
                    x.ym +
                    '" data-k="tra" data-v="' +
                    (x.de === 'giam' ? x.giam : x.muc) +
                    '">Trả ' +
                    F(x.de === 'giam' ? x.giam : x.muc) +
                    '</button> '
                  : '') +
                '<button class="btn sm" data-a="gdq" data-m="' +
                x.ym +
                '" data-k="khong">Không trả</button>') +
            '</td></tr>',
        ),
      ) +
      '<p class="muted">Chốt xong sổ của tháng rồi mới quyết định, vì thêm hóa đơn sau thì lãi đổi. Quyết định trả thì tháng đó có trong bảng lương và ghi sổ như mọi người. Bảo hiểm của tháng không lương: hỏi trước cơ quan bảo hiểm cách báo tăng, giảm.</p>'
    );
  };
  UI.chg.gdvai = el => {
    st().vai = el.value;
    UI.render();
  };
  UI.act.gdluu = () => {
    const o = { ten: $('#gd1').value.trim(), muc: num($('#gd2').value), vai: $('#gd3').value, theoLai: !!($('#gd4') || {}).checked };
    if (!o.ten || !o.vai) {
      UI.toast('Nhập họ tên và chọn vai trò');
      return;
    }
    if (o.theoLai && !o.muc) {
      UI.toast('Nhập mức lương một tháng');
      return;
    }
    if (o.vai === 'thue' && o.muc && o.muc < H.legalAt(D.today().slice(0, 7)).luongTT) {
      UI.toast('Thấp hơn lương tối thiểu vùng ' + F(H.legalAt(D.today().slice(0, 7)).luongTT));
      return;
    }
    st().vai = '';
    sua(() => GD.dat(o));
    UI.toast('Đã lưu. Soạn quyết định và ký trước khi trả lương.');
  };
  UI.act.gdq = el => {
    const m = el.dataset.m,
      k = el.dataset.k;
    if (k === 'bo' && KT.auto.exists(KT.auto.tagOf('bl', m))) {
      UI.toast('Tháng ' + mAy(m) + ' đã ghi lương vào sổ. Đổi xong nhớ ghi lại bút toán lương.');
    }
    sua(() => GD.quyet(m, k, el.dataset.v));
  };

  /* ================= LÀM NHIỀU NƠI ================= */
  const ai = () => {
    const N = S().employees.filter(e => !e.tapThe);
    return N.find(e => e.code === st().ng) || GD.nguoi() || N[0];
  };
  const tNoi = () => {
    const e = ai(),
      y = nam();
    if (!e) return '<div class="notice">Chưa có ai trong danh mục nhân viên. Khai giám đốc ở thẻ đầu, hoặc thêm nhân viên.</div>';
    const n = GD.nam(e.code, y),
      t = n.het;
    return (
      '<div class="row"><label class="f">Người<select data-c="gdng">' +
      opt(
        S()
          .employees.filter(q => !q.tapThe)
          .map(q => [q.code, q.name]),
        e.code,
      ) +
      '</select></label><span class="muted" style="flex:1">Năm ' +
      y +
      '. Khai mọi nơi có trả thu nhập hoặc có làm quản lý, kể cả nơi không nhận lương.</span><button class="btn pri" data-a="gdnoi">Thêm nơi làm việc</button></div>' +
      bang(
        ['Nơi', 'Tư cách', '>Thu nhập chịu thuế', '>Bảo hiểm đã đóng', '>Thuế đã trừ', ''],
        n.R.map(
          r =>
            '<tr><td><b>' +
            E(r.ten) +
            '</b>' +
            (r.day
              ? '<div class="muted small">Lấy từ bảng lương</div>'
              : r.mst
                ? '<div class="muted small">MST ' + E(r.mst) + '</div>'
                : '') +
            '</td><td>' +
            E(GD.NOI.find(q => q[0] === r.loai)[1]) +
            '</td><td class="r">' +
            F(r.tn) +
            '</td><td class="r">' +
            F(r.bh) +
            '</td><td class="r">' +
            F(r.thue) +
            '</td><td class="nw">' +
            (r.day
              ? ''
              : '<button class="btn sm" data-a="gdnoi" data-id="' +
                r.id +
                '">Sửa</button> <button class="btn sm" data-a="gdnoix" data-id="' +
                r.id +
                '">Bỏ</button>') +
            '</td></tr>',
        ),
      ) +
      '<div class="hai25"><section class="card"><h2>Ở công ty này</h2><label class="chk25"><input type="checkbox" data-c="gdco" data-k="gtNoiKhac"' +
      (e.gtNoiKhac ? ' checked' : '') +
      '> Giảm trừ gia cảnh đã đăng ký ở nơi khác</label><label class="chk25"><input type="checkbox" data-c="gdco" data-k="bhNoiKhac"' +
      (e.bhNoiKhac ? ' checked' : '') +
      '> Đang đóng bảo hiểm xã hội ở nơi khác</label><p class="muted">Đánh dấu thì bảng lương tính lại: không trừ gia cảnh, và chỉ đóng quỹ tai nạn lao động 0,5%.</p>' +
      n.BH.map(q => '<p>' + E(q) + '</p>').join('') +
      '</section><section class="card"><h2>Thuế TNCN cả năm</h2><table class="t"><tbody>' +
      [
        ['Thu nhập chịu thuế các nơi', t.tn],
        ['Trừ bảo hiểm', t.bh],
        ['Trừ gia cảnh cả năm', n.gc],
        ['Thu nhập tính thuế', t.tt],
        ['Thuế phải nộp', t.thue],
        ['Đã trừ ở các nơi', t.da],
      ]
        .map(q => '<tr><td>' + q[0] + '</td><td class="r">' + F(q[1]) + '</td></tr>')
        .join('') +
      '<tr class="tot"><td>' +
      (t.them > 0 ? 'Còn phải nộp thêm' : t.them < 0 ? 'Nộp thừa, được hoàn hoặc bù kỳ sau' : 'Không phải nộp thêm') +
      '</td><td class="r">' +
      F(Math.abs(t.them)) +
      '</td></tr></tbody></table></section></div>' +
      '<div class="notice ' +
      (n.uq ? 'ok' : 'warn') +
      '"><b>' +
      (n.uq
        ? 'Được ủy quyền cho công ty này quyết toán.'
        : n.hd.length
          ? 'Tự quyết toán với cơ quan thuế.'
          : 'Chưa có khoản nào phải quyết toán.') +
      '</b> ' +
      n.vi.map(E).join(' ') +
      (n.hd.length ? ' Hạn ' + D.fmt(n.han) + '.' : '') +
      '</div><div class="row">' +
      (n.uq
        ? '<button class="btn" data-a="mauin" data-k="uq_quyet_toan" data-d="gd29:' + E(e.code) + '|' + y + '">Soạn giấy ủy quyền</button>'
        : '') +
      '<button class="btn" data-a="mauin" data-k="bk_tncn" data-d="gd29:' +
      E(e.code) +
      '|' +
      y +
      '">Soạn bảng tổng hợp thu nhập</button><button class="btn" data-a="go" data-id="tncn">Tờ khai của công ty</button></div><p class="muted">Số của nơi khác lấy ở chứng từ khấu trừ thuế nơi đó cấp. Không xin được thì tra trên ứng dụng eTax Mobile của chính người đó.</p>'
    );
  };
  UI.chg.gdng = el => {
    st().ng = el.value;
    UI.render();
  };
  UI.chg.gdco = el =>
    sua(() => {
      ai()[el.dataset.k] = el.checked;
    });
  UI.act.gdnoi = el => {
    const e = ai(),
      x = GD.dsNoi(e.code, nam()).find(q => q.id === el.dataset.id) || {},
      i = (k, t, v, c) =>
        '<label class="f' +
        (c || '') +
        '">' +
        t +
        '<input id="gn_' +
        k +
        '" value="' +
        E(v || '') +
        '"' +
        (/^(tn|bh|thue)$/.test(k) ? ' class="num" inputmode="numeric"' : '') +
        '></label>';
    UI.modal(
      'Nơi làm việc khác của ' + e.name,
      '<div class="form">' +
        i('ten', 'Tên công ty', x.ten, ' w2') +
        i('mst', 'Mã số thuế công ty', x.mst) +
        '<label class="f">Tư cách<select id="gn_loai">' +
        opt(GD.NOI, x.loai || 'hd') +
        '</select></label>' +
        i('tn', 'Thu nhập chịu thuế cả năm', f(num(x.tn))) +
        i('bh', 'Bảo hiểm người này đã đóng', f(num(x.bh))) +
        i('thue', 'Thuế đã trừ', f(num(x.thue))) +
        '</div>',
      '<button class="btn" data-a="close">Hủy</button><button class="btn pri" data-a="gdnoiok" data-id="' +
        E(x.id || '') +
        '">Lưu</button>',
    );
  };
  UI.act.gdnoiok = el => {
    const g = k => $('#gn_' + k).value.trim(),
      o = { ten: g('ten'), mst: g('mst'), loai: g('loai'), tn: num(g('tn')), bh: num(g('bh')), thue: num(g('thue')) };
    if (!o.ten) {
      UI.toast('Nhập tên công ty');
      return;
    }
    if (o.loai === 'khong') o.tn = o.bh = o.thue = 0;
    const e = ai();
    UI.closeModal();
    sua(() => {
      const L = GD.dsNoi(e.code, nam()),
        c = L.find(q => q.id === el.dataset.id);
      if (c) Object.assign(c, o);
      else L.push(Object.assign({ id: KT.newId() }, o));
    });
  };
  UI.act.gdnoix = el =>
    sua(() => {
      const L = GD.dsNoi(ai().code, nam()),
        i = L.findIndex(q => q.id === el.dataset.id);
      if (i >= 0) L.splice(i, 1);
    });
  UI.nguonMau['gd29:'] = (k, d) => {
    const [c, y] = d.split('|'),
      n = GD.nam(c, +y);
    return {
      ma: c,
      ten: n.e.name,
      mst: n.e.mst || '',
      cccd: n.e.cccd || '',
      nam29: n,
      ng: y + '-12-31',
      dg: 'Quyết toán thuế TNCN năm ' + y,
    };
  };
  UI.route('gd29', 'Lương chủ, giám đốc; làm nhiều nơi', 'Nhân sự – bảo hiểm', false, () => {
    const k = st().tab;
    return (
      '<div class="v26"><div class="ph"><div><h1>Lương của chủ, giám đốc</h1><div class="sub">Trả lương khi có lãi, và khai thuế, bảo hiểm khi làm ở nhiều công ty.</div></div></div><div class="tabs">' +
      [
        ['lai', 'Trả lương theo lãi'],
        ['noi', 'Làm nhiều nơi, thuế TNCN'],
      ]
        .map(t => '<button class="' + (k === t[0] ? 'on' : '') + '" data-a="gdtab" data-k="' + t[0] + '">' + t[1] + '</button>')
        .join('') +
      '</div>' +
      (k === 'noi' ? tNoi() : tLai()) +
      '</div>'
    );
  });

  /* ================= CÁC LOẠI CHỨNG TỪ ================= */
  UI.tabLoai29 = (o, y) => {
    const [a, b] = D.yRange(y),
      N = CT.dem(a, b),
      L = o.lop || '',
      nut = k =>
        !k
          ? ''
          : k === 'P'
            ? '<button class="btn sm" data-a="go" data-id="mauct">Mở mẫu phiếu</button>'
            : k.startsWith('L:')
              ? '<button class="btn sm" data-a="go" data-id="chungtuluong">Mở mẫu</button>'
              : k.startsWith('R:')
                ? '<button class="btn sm" data-a="go" data-id="' + k.slice(2) + '">Mở</button>'
                : '<button class="btn sm" data-a="mauin" data-k="' + k + '">Soạn mẫu</button>',
      bk = KT.rep
        .dangKy(a, b)
        .rows.filter(
          r =>
            r.lines.some(l => /^112/.test(l.no) || /^112/.test(l.co)) &&
            (r.kem || []).some(k => /(sao ke|giay bao|uy nhiem chi)/.test(KT.imp.norm(k.t)) && !k.ok),
        ).length;
    return (
      '<div class="hai25"><section class="card"><h2>Chứng từ</h2><p>Chứng minh tiền, hàng đã phát sinh, dùng để ghi sổ. Thiếu thì chi phí có thể bị loại. Ví dụ: hóa đơn, giấy báo Nợ, phiếu chi, bảng lương.</p></section><section class="card"><h2>Hồ sơ</h2><p>Giải thích vì sao có khoản đó và ai cho phép. Không dùng để ghi sổ, nhưng phải đưa ra khi bị hỏi. Ví dụ: hợp đồng, quyết định, quy chế, giấy đề nghị.</p></section></div>' +
      (bk
        ? '<section class="card row"><div style="flex:1"><b>' +
          bk +
          ' khoản qua ngân hàng chưa có giấy báo Nợ, báo Có</b><div class="muted">Có sao kê cả tháng hoặc cả năm thì đánh dấu một lần cho mọi khoản trong kỳ.</div></div><button class="btn pri" data-a="ctsk">Đã có sao kê</button></section>'
        : '') +
      '<div class="tabs">' +
      [
        ['', 'Tất cả'],
        ['ct', 'Chứng từ'],
        ['hs', 'Hồ sơ'],
        ['bn', 'Lấy từ bên ngoài'],
        ['nb', 'Công ty tự lập'],
      ]
        .map(t => '<button class="' + (L === t[0] ? 'on' : '') + '" data-a="ctlop" data-k="' + t[0] + '">' + t[1] + '</button>')
        .join('') +
      '</div>' +
      bang(
        ['Loại', 'Ai lập', 'Dùng khi nào', 'Lưu ý', '>Trong sổ ' + y, ''],
        CT.LOAI.map((x, i) => [x, N[i]])
          .filter(([x]) => !L || x[1] === L || x[2] === L)
          .map(
            ([x, n]) =>
              '<tr><td><b>' +
              E(x[0]) +
              '</b><div><span class="pill ' +
              (x[1] === 'ct' ? 'info' : '') +
              '">' +
              CT.TEN[x[1]] +
              '</span> <span class="pill ' +
              KT.NGUON[x[2]][1] +
              '">' +
              E(KT.NGUON[x[2]][0]) +
              '</span></div></td><td>' +
              E(x[3]) +
              '</td><td>' +
              E(x[4]) +
              '</td><td>' +
              E(x[5]) +
              '</td><td class="r">' +
              (n && n.n ? n.co + ' / ' + n.n : '') +
              '</td><td>' +
              nut(x[6]) +
              '</td></tr>',
          ),
      ) +
      '<p class="muted">Cột cuối: số chứng từ đã đánh dấu có trên số chứng từ cần. Một khoản mua hàng thường cần cả hai loại: hóa đơn chứng minh mua gì, giấy báo Nợ chứng minh đã trả.</p>'
    );
  };
  UI.act.ctlop = el => {
    UI.sub.gt.lop = el.dataset.k;
    UI.render();
  };
  UI.act.ctsk = () => {
    const y = nam();
    UI.modal(
      'Đã có sao kê ngân hàng',
      '<p>Phần mềm đánh dấu giấy ngân hàng cho mọi khoản qua tài khoản trong kỳ này và ghi một tờ sao kê vào sổ quản lý. Hóa đơn, hợp đồng vẫn phải có riêng.</p><div class="form"><label class="f">Từ ngày<input id="sk1" value="01/01/' +
        y +
        '"></label><label class="f">Đến ngày<input id="sk2" value="' +
        D.fmt([KT.compute().last || '', y + '-12-31'].sort()[0] || y + '-12-31') +
        '"></label><label class="f">Ngân hàng<input id="sk3"></label><label class="f">Bản<select id="sk4"><option>Bản điện tử</option><option>Bản giấy có dấu ngân hàng</option></select></label><label class="f">Nơi lưu<input id="sk5" placeholder="Tủ 1, quyển 3"></label><label class="f">Tên file<input id="sk6"></label></div>',
      '<button class="btn" data-a="close">Hủy</button><button class="btn pri" data-a="ctskok">Đánh dấu</button>',
    );
  };
  UI.act.ctskok = () => {
    const a = D.parse($('#sk1').value),
      b = D.parse($('#sk2').value),
      o = { nh: $('#sk3').value.trim(), ban: $('#sk4').value, luu: $('#sk5').value.trim(), file: $('#sk6').value.trim() };
    if (!a || !b || a > b) {
      UI.toast('Ngày chưa đúng');
      return;
    }
    UI.closeModal();
    let n;
    sua(() => {
      n = CT.saoKe(a, b, o);
    });
    UI.toast('Đã đánh dấu ' + n + ' khoản qua ngân hàng');
  };

  /* ================= GẮN VÀO MENU ================= */
  {
    const a = KT.VIEC.find(x => x[0] === 'luong')[3],
      i = a.indexOf('r:luong28');
    a.splice(i + 1, 0, 'r:gd29');
    const p = KT.PH.find(x => x[0] === 'luong')[4].find(x => x[0] === 'Hằng tháng');
    p[1].push('r:gd29');
    const s = KT.CV25.luong.s,
      j = s.findIndex(x => x[1] === 'r:luong28');
    s.splice(j + 1, 0, [
      'Lương của chủ, giám đốc; làm nhiều nơi',
      'r:gd29',
      () => {
        if (!GD.bat()) return co().gdLuong ? ['ok', 'Đã khai'] : ['can', 'Chưa khai'];
        const n = GD.thang(nam()).filter(m => !GD.kho().thang[m]).length;
        return n ? ['can', n + ' tháng chưa quyết định'] : ['ok', 'Đủ'];
      },
    ]);
    Object.assign(KT.HD24, {
      gd29: [
        'Lương của chủ, giám đốc khi có lãi; khai thuế khi làm nhiều công ty',
        [
          'Chọn vai trò, nhập mức lương, soạn quyết định',
          'Chốt sổ từng tháng rồi chọn trả hoặc không trả',
          'Làm nhiều nơi thì khai từng nơi để tính thuế cả năm',
        ],
      ],
    });
  }
})(window);
