// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== GIAO DIỆN: sổ sách, BCTC, thuế, nhân sự, bút toán tự động, lịch ===== */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    E = KT.esc,
    S = () => KT.S,
    T = KT.tax,
    H = KT.hr,
    A = KT.auto,
    R = KT.rep;
  const f = KT.f,
    fp = KT.fp;
  const tools = r =>
    '<div class="row noprint"><button class="btn sm" data-a="xlsrep">Xuất Excel</button><button class="btn sm" data-a="printrep">In</button></div>';
  UI.act.xlsrep = () => {
    if (UI.cur) UI.exportReport(UI.cur);
  };
  const showRep = (r, signs) => {
    UI.cur = r;
    return '<div class="card">' + tools(r) + UI.report(r) + (signs ? UI.signs() : '') + '</div>';
  };
  const ymOf = d => d.slice(0, 7);
  const prevYear = d => {
    const y = +d.slice(0, 4) - 1;
    const isEom = D.eom(ymOf(d)) === d;
    const m = d.slice(5, 7);
    if (isEom) return D.eom(y + '-' + m);
    return D.valid(y + d.slice(4)) || D.eom(y + '-' + m);
  };
  UI.chg.sub = KT.lop(el => {
    UI.sub[el.dataset.k] = el.value;
    UI.render();
  });
  UI.chg.subo = el => {
    const o = (UI.sub[el.dataset.o] = UI.sub[el.dataset.o] || {});
    o[el.dataset.k] = el.value;
    UI.render();
  };
  UI.chg.fil = el => {
    const key = el.dataset.key,
      k = el.dataset.k;
    const o = (S().filings[key] = S().filings[key] || {});
    let v = el.value.trim();
    if (el.type === 'checkbox') v = el.checked ? 1 : 0;
    else if (el.dataset.t === 'n') v = v === '' ? '' : KT.num(v);
    o[k] = v;
    KT.touch(true);
    UI.render();
  };
  UI.chg.done = KT.lop(el => {
    S().filings['done:' + el.dataset.key] = el.checked ? 1 : 0;
    KT.touch(true);
    UI.render();
  });
  UI.navTo = nav => {
    const [a, b] = nav.split(':');
    if (a === 'gtgt') UI.go('gtgt', { gtgt: b });
    else if (a === 'tncn') UI.go('tncn', { tncn: b });
    else if (a === 'tndn') UI.go('tndn', { tndn: +b });
    else if (a === 'nhathau') {
      UI.per = { k: 'month', y: +b.slice(0, 4), m: +b.slice(5), q: Math.ceil(+b.slice(5) / 3) };
      UI.go(a);
    } else UI.go(a);
  };
  UI.act.nav = el => UI.navTo(el.dataset.n);
  const numIn = (key, k, v, w) =>
    '<input class="num" size="' +
    (w || 14) +
    '" data-c="fil" data-t="n" data-key="' +
    key +
    '" data-k="' +
    k +
    '" value="' +
    (v === '' || v == null ? '' : f(KT.num(v))) +
    '">';

  /* ====================== SỔ SÁCH ====================== */
  const BOOKS = [
    ['socai', 'Sổ cái / sổ chi tiết tài khoản'],
    ['nhatky', 'Sổ nhật ký chung'],
    ['soquy', 'Sổ quỹ tiền mặt / tiền gửi'],
    ['cdps', 'Bảng cân đối số phát sinh'],
    ['congno', 'Tổng hợp công nợ'],
    ['tuoino', 'Phân tích tuổi nợ'],
    ['nxt', 'Nhập – xuất – tồn kho'],
    ['thekho', 'Thẻ kho'],
    ['donhang', 'Kết quả theo đơn hàng'],
    ['tscd', 'Sổ tài sản cố định'],
    ['chiphi', 'Sổ chi phí sản xuất, kinh doanh'],
    ['banhang', 'Sổ chi tiết bán hàng'],
    ['nkthu', 'Sổ nhật ký thu tiền (S03a1-DN)'],
    ['nkchi', 'Sổ nhật ký chi tiền (S03a2-DN)'],
    ['nkmua', 'Sổ nhật ký mua hàng (S03a3-DN)'],
    ['nkban', 'Sổ nhật ký bán hàng (S03a4-DN)'],
    ['nksc', 'Nhật ký – Sổ Cái (S01-DN)'],
    ['ctgsdk', 'Sổ đăng ký chứng từ ghi sổ (S02b-DN)'],
    ['ctgs', 'Chứng từ ghi sổ (S02a-DN)'],
  ];
  UI.route('sach', 'Sổ sách kế toán', 'Sổ sách & báo cáo', true, () => {
    const o = (UI.sub.bk = Object.assign({ r: 'socai', tk: '112', dt: '', vt: '', cn: '131', qk: '111' }, UI.sub.bk));
    const p = UI.P();
    let r,
      ctl = '';
    const accl =
      '<datalist id="dl-acc">' +
      S()
        .accounts.map(a => '<option value="' + E(a.code) + '">' + E(a.name) + '</option>')
        .join('') +
      '</datalist><datalist id="dl-pt">' +
      S()
        .partners.concat(S().employees)
        .map(x => '<option value="' + E(x.code) + '">' + E(x.name) + '</option>')
        .join('') +
      '</datalist>';
    const inp = (k, t, w, l) =>
      '<label class="f">' +
      t +
      '<input data-c="subo" data-o="bk" data-k="' +
      k +
      '" value="' +
      E(o[k]) +
      '" size="' +
      w +
      '"' +
      (l ? ' list="' + l + '"' : '') +
      '></label>';
    if (o.r === 'socai') {
      ctl = inp('tk', 'Tài khoản', 8, 'dl-acc') + inp('dt', 'Đối tượng (tùy chọn)', 10, 'dl-pt');
      r = R.soCai(o.tk, p.from, p.to, o.dt ? { dt: o.dt } : {});
    } else if (o.r === 'nhatky') r = R.nhatKy(p.from, p.to);
    else if (o.r === 'soquy') {
      ctl =
        '<label class="f">Sổ<select data-c="subo" data-o="bk" data-k="qk"><option value="111"' +
        (o.qk === '111' ? ' selected' : '') +
        '>Tiền mặt (111)</option><option value="112"' +
        (o.qk === '112' ? ' selected' : '') +
        '>Tiền gửi ngân hàng (112)</option></select></label>';
      r = R.soQuy(o.qk, p.from, p.to);
    } else if (o.r === 'cdps') r = R.cdps(p.from, p.to);
    else if (o.r === 'congno') {
      ctl =
        '<label class="f">Tài khoản<select data-c="subo" data-o="bk" data-k="cn">' +
        [
          ['131', '131 Phải thu khách hàng'],
          ['331', '331 Phải trả người bán'],
          ['141', '141 Tạm ứng'],
          ['136', '136 Phải thu nội bộ'],
          ['138', '138 Phải thu khác'],
          ['334', '334 Phải trả người lao động'],
          ['338', '338 Phải trả khác'],
          ['411', '411 Vốn chủ sở hữu'],
        ]
          .map(x => '<option value="' + x[0] + '"' + (o.cn === x[0] ? ' selected' : '') + '>' + x[1] + '</option>')
          .join('') +
        '</select></label>';
      r = R.congNo(o.cn, p.from, p.to);
    } else if (o.r === 'tuoino') {
      ctl =
        '<label class="f">Tài khoản<select data-c="subo" data-o="bk" data-k="cn"><option value="131"' +
        (o.cn === '131' ? ' selected' : '') +
        '>131 Phải thu</option><option value="331"' +
        (o.cn === '331' ? ' selected' : '') +
        '>331 Phải trả</option></select></label>';
      r = R.aging(o.cn === '331' ? '331' : '131', p.to);
    } else if (o.r === 'nxt') r = R.nxt(p.from, p.to);
    else if (o.r === 'thekho') {
      const its = S().items;
      if (!o.vt || !its.some(x => x.code === o.vt)) o.vt = its[0] ? its[0].code : '';
      ctl =
        '<label class="f">Mã hàng<select data-c="subo" data-o="bk" data-k="vt">' +
        its
          .map(
            x =>
              '<option value="' + E(x.code) + '"' + (o.vt === x.code ? ' selected' : '') + '>' + E(x.code + ' – ' + x.name) + '</option>',
          )
          .join('') +
        '</select></label>';
      r = o.vt ? R.theKho(o.vt, p.from, p.to) : { title: 'THẺ KHO', sub: '', form: '', cols: [], rows: [] };
    } else if (o.r === 'tscd') r = R.tscd(p.from, p.to);
    else if (o.r === 'chiphi') r = R.chiPhi(p.from, p.to);
    else if (o.r === 'banhang') r = R.banHang(p.from, p.to);
    else if (o.r === 'nkthu') r = R.nkTien('thu', p.from, p.to);
    else if (o.r === 'nkchi') r = R.nkTien('chi', p.from, p.to);
    else if (o.r === 'nkmua') r = R.nkMua(p.from, p.to);
    else if (o.r === 'nkban') r = R.nkBan(p.from, p.to);
    else if (o.r === 'nksc') r = R.nkSoCai(p.from, p.to);
    else if (o.r === 'ctgsdk') r = R.ctgsDk(p.from, p.to);
    else if (o.r === 'ctgs') r = R.ctgs(p.from, p.to);
    else r = R.donHang(p.from, p.to);
    r.sub = (r.sub ? r.sub + ' · ' : '') + p.label;
    return (
      accl +
      '<div class="ph"><div><h1>Sổ sách kế toán</h1><div class="sub">Mọi sổ đều được tính từ sổ PS theo kỳ chọn ở thanh trên.</div></div></div><div class="card"><div class="row"><label class="f">Loại sổ<select data-c="subo" data-o="bk" data-k="r">' +
      BOOKS.map(b => '<option value="' + b[0] + '"' + (o.r === b[0] ? ' selected' : '') + '>' + E(b[1]) + '</option>').join('') +
      '</select></label>' +
      ctl +
      '</div></div>' +
      (r.ok === false ? '<div class="notice bad">Bảng cân đối số phát sinh không cân. Kiểm tra màn hình Kiểm tra dữ liệu.</div>' : '') +
      showRep(r, ['nhatky', 'cdps', 'soquy', 'socai'].includes(o.r))
    );
  });

  /* ====================== BÁO CÁO TÀI CHÍNH ====================== */
  UI.route('bctc', 'Báo cáo tài chính', 'Sổ sách & báo cáo', true, () => {
    const tab = UI.sub.bt || 'b01';
    const p = UI.P();
    const y = +p.to.slice(0, 4);
    const tabs = [
      ['b01', 'B01 Tình hình tài chính'],
      ['b02', 'B02 Kết quả kinh doanh'],
      ['b03', 'B03 Lưu chuyển tiền tệ'],
      ['b09', 'B09 Thuyết minh'],
      ['rt', 'Chỉ tiêu'],
    ];
    let body = '',
      warn = '';
    if (tab === 'b01') {
      const r = R.b01(p.to, D.addDays(D.iso(y, 1, 1), -1));
      r.sub = 'Tại ngày ' + D.fmt(p.to);
      body = showRep(r, true);
      warn =
        Math.abs(r.diff) > 0.5
          ? '<div class="notice bad">Bảng cân đối lệch ' +
            f(r.diff) +
            ' đồng giữa Tổng tài sản và Tổng nguồn vốn. Kiểm tra số dư đầu kỳ và dữ liệu PS.</div>'
          : '<div class="notice ok">Tổng tài sản bằng tổng nguồn vốn.</div>';
    } else if (tab === 'b02') {
      const r = R.b02(p.from, p.to, prevYear(p.from), prevYear(p.to));
      body = showRep(r, true);
    } else if (tab === 'b03') {
      const r = R.b03(p.from, p.to, prevYear(p.from), prevYear(p.to));
      warn =
        Math.abs(r.diff) > 0.5
          ? '<div class="notice bad">Tiền cuối kỳ trên B03 lệch ' + f(r.diff) + ' so với số dư sổ quỹ và tiền gửi.</div>'
          : '<div class="notice ok">Tiền cuối kỳ khớp số dư sổ quỹ và tiền gửi ngân hàng.</div>';
      const det = r.det
        .slice()
        .sort((a, b) => (a.l.date < b.l.date ? -1 : 1))
        .slice(0, 300);
      body =
        showRep(r, true) +
        '<div class="card flat"><div style="padding:12px 14px"><h2>Chi tiết dòng tiền và mã chỉ tiêu</h2><div class="muted small">Mã tự gợi ý theo tài khoản đối ứng. Muốn đổi, nhập mã ở cột “Mã LCTT” của dòng PS. Chuyển tiền giữa các tài khoản tiền không tính vào dòng tiền.</div></div><div class="tw" style="max-height:340px"><table class="t"><thead><tr><th>Ngày</th><th>Số CT</th><th>Diễn giải</th><th>Mã</th><th class="r">Số tiền</th><th></th></tr></thead><tbody>' +
        det
          .map(
            x =>
              '<tr><td>' +
              D.fmt(x.l.date) +
              '</td><td>' +
              E(x.l.ct) +
              '</td><td>' +
              E(x.l.dg) +
              '</td><td>' +
              E(x.code) +
              '</td><td class="r">' +
              fp(x.v) +
              '</td><td>' +
              (x.auto ? '<span class="pill">tự gợi ý</span>' : '<span class="pill ok">đã gán</span>') +
              '</td></tr>',
          )
          .join('') +
        '</tbody></table></div></div>';
    } else if (tab === 'b09') {
      const r = R.b09(p.from, p.to);
      UI.cur = r;
      body = '<div class="card">' + tools(r) + UI.report(r) + '</div>';
    } else {
      const rt = R.ratios(p.from, p.to);
      body =
        '<div class="card"><h2>Chỉ tiêu tài chính nhanh</h2><table class="t" style="width:auto"><tbody>' +
        rt
          .map(
            x =>
              '<tr><td>' +
              E(x[0]) +
              '</td><td class="r">' +
              (x[1] == null
                ? '-'
                : Math.abs(x[1]) < 5 && !/%|suất|tỷ suất/i.test(x[0])
                  ? x[1].toFixed(2).replace('.', ',')
                  : KT.pct(x[1])) +
              '</td></tr>',
          )
          .join('') +
        '</tbody></table></div>';
    }
    return (
      '<div class="ph"><div><h1>Báo cáo tài chính</h1><div class="sub">Kỳ: ' +
      E(p.label) +
      '. Cột so sánh lấy cùng kỳ năm trước (B01: đầu năm).</div></div></div><div class="tabs">' +
      tabs.map(t => '<button class="' + (tab === t[0] ? 'on' : '') + '" data-a="bt" data-k="' + t[0] + '">' + t[1] + '</button>').join('') +
      '</div>' +
      warn +
      body
    );
  });
  UI.act.bt = el => {
    UI.sub.bt = el.dataset.k;
    UI.render();
  };

  /* ====================== BÚT TOÁN TỰ SINH: xem trước / áp dụng ====================== */
  UI.autoPrev = g => {
    UI.apv = g;
    const ex = A.lines(g.tag).length;
    const tot = g.lines.reduce((s, l) => s + KT.num(l.st), 0);
    const kp3 =
      g.regen && g.lines.some(l => l.co === '334' || l.no === '334')
        ? '<div class="notice small" style="margin:8px 0"><b>Đề xuất, bạn quyết định (334):</b> chi phí lương Nợ chi phí / Có 334; BH phần công ty Có 3383, 3384, 3386; trừ lương người lao động Nợ 334 / Có 3383, 3384, 3386; thuế TNCN Nợ 334 / Có 3335.<label class="row small" style="flex-wrap:nowrap;gap:6px;margin-top:4px"><input type="checkbox" data-i="apvkp"' +
          (S().company.kpcd === '0' ? '' : ' checked') +
          '> Trích kinh phí công đoàn 2% (Có 3382). Đơn vị chưa có tổ chức công đoàn thường bỏ khoản này.</label></div>'
        : '';
    UI.modal(
      g.title,
      kp3 +
        (g.note ? '<div class="notice warn small">' + E(g.note) + '</div>' : '') +
        (ex
          ? '<div class="notice small" style="margin:8px 0">Đã có ' +
            ex +
            ' dòng của bút toán này trong PS. Áp dụng sẽ thay thế các dòng đó bằng kết quả mới.</div>'
          : '') +
        (g.lines.length
          ? '<div class="tw" style="max-height:50vh;margin-top:8px"><table class="t"><thead><tr><th>Ngày</th><th>Số CT</th><th>Diễn giải</th><th>Nợ</th><th>Có</th><th class="r">Số tiền</th></tr></thead><tbody>' +
            g.lines
              .map(
                l =>
                  '<tr><td>' +
                  D.fmt(l.ng) +
                  '</td><td>' +
                  E(l.ct) +
                  '</td><td>' +
                  E(l.dg) +
                  '</td><td>' +
                  E(l.no) +
                  '</td><td>' +
                  E(l.co) +
                  '</td><td class="r">' +
                  f(l.st) +
                  '</td></tr>',
              )
              .join('') +
            '<tr class="tot"><td colspan="5">Tổng</td><td class="r">' +
            f(tot) +
            '</td></tr></tbody></table></div>'
          : '<p class="muted">Không có bút toán nào cần sinh cho kỳ này.</p>'),
      '<button class="btn" data-a="close">Đóng</button>' +
        (ex ? '<button class="btn dng" data-a="apvdel">Xóa bút toán đã sinh</button>' : '') +
        ((g.gop || []).length ? '<button class="btn pri" data-a="apvthay">Thay bằng bảng lương</button>' : '') +
        (g.lines.length ? '<button class="btn pri" data-a="apvok">' + (ex ? 'Thay thế' : 'Ghi vào PS') + '</button>' : ''),
      true,
    );
  };
  UI.act.apvok = () => {
    const g = UI.apv;
    if (S().lockedUntil && g.lines.some(l => l.ng <= S().lockedUntil)) {
      UI.toast('Có dòng thuộc kỳ đã khóa sổ');
      return;
    }
    A.apply(
      g.tag,
      g.lines.map(l => Object.assign({}, l)),
    );
    UI.closeModal();
    UI.toast('Đã ghi ' + g.lines.length + ' dòng vào PS');
  };
  /* bỏ dòng lương gộp nhập tay và ghi bút toán từng người; bảng lương trống thì giữ nguyên sổ */
  UI.act.apvthay = () => {
    const g = UI.apv,
      bo = new Set(g.gop),
      ym = g.tag.split(':')[1],
      J = S().journal;
    if (S().lockedUntil && J.some(l => bo.has(l.id) && D.parse(l.ng) <= S().lockedUntil)) return UI.toast('Kỳ này đã khóa sổ');
    let n = null;
    KT.motBuoc(() => {
      S().journal = J.filter(l => !bo.has(l.id));
      KT.touch(true);
      n = A.payroll(ym);
      if (n.lines.length) A.apply(n.tag, n.lines);
      else S().journal = J;
      KT.touch(true);
    }, true);
    if (!n.lines.length) return UI.toast('Bảng lương tháng này chưa có ai, giữ nguyên dòng cũ');
    KT.logAct('Thay dòng lương gộp tháng ' + ym.slice(5) + '/' + ym.slice(0, 4) + ' bằng bút toán từng người', bo.size);
    KT.touch(true);
    UI.closeModal();
    UI.render();
    UI.toast('Đã thay ' + bo.size + ' dòng gộp bằng ' + n.lines.length + ' dòng theo bảng lương. Hoàn tác được ở thanh trên.');
  };
  UI.act.apvdel = () => {
    A.remove(UI.apv.tag);
    UI.closeModal();
    UI.toast('Đã xóa bút toán tự sinh');
  };

  /* ====================== THUẾ GTGT ====================== */
  const GT = [
    ['22', 'Thuế GTGT còn được khấu trừ kỳ trước chuyển sang'],
    ['23', 'Giá trị hàng hóa, dịch vụ mua vào'],
    ['24', 'Thuế GTGT của hàng hóa, dịch vụ mua vào'],
    ['25', 'Tổng số thuế GTGT được khấu trừ kỳ này'],
    ['26', 'Hàng hóa, dịch vụ bán ra không chịu thuế GTGT'],
    ['29', 'Bán ra chịu thuế suất 0%'],
    ['30', 'Bán ra chịu thuế suất 5% (giá trị)'],
    ['31', 'Thuế GTGT bán ra 5%'],
    ['32', 'Bán ra chịu thuế suất 10% và 8% (giá trị)'],
    ['33', 'Thuế GTGT bán ra 10% và 8%'],
    ['32a', 'Bán ra không tính thuế'],
    ['27', 'Tổng giá trị bán ra chịu thuế'],
    ['28', 'Tổng thuế GTGT bán ra'],
    ['34', 'Tổng doanh thu bán ra (26 + 27)'],
    ['35', 'Tổng thuế GTGT phát sinh bán ra'],
    ['36', 'Thuế GTGT phát sinh trong kỳ (35 − 25)'],
    ['37', 'Điều chỉnh giảm'],
    ['38', 'Điều chỉnh tăng'],
    ['39', 'Thuế đã nộp ở địa phương khác của hoạt động kinh doanh xây dựng, lắp đặt, bán hàng, bất động sản ngoại tỉnh'],
    ['40a', 'Thuế GTGT phải nộp của hoạt động sản xuất kinh doanh trong kỳ'],
    ['40b', 'Thuế GTGT phải nộp của dự án đầu tư được bù trừ'],
    ['40', 'Thuế GTGT còn phải nộp trong kỳ'],
    ['41', 'Thuế GTGT chưa khấu trừ hết kỳ này'],
    ['42', 'Thuế GTGT đề nghị hoàn'],
    ['43', 'Thuế GTGT còn được khấu trừ chuyển kỳ sau'],
  ];
  T.CT01 = GT;
  UI.route('gtgt', 'Thuế GTGT (01/GTGT)', 'Thuế', false, () => {
    const L = KT.compute();
    const ser = T.vatSeries(L.last || D.today());
    if (!ser.length)
      return '<div class="ph"><div><h1>Thuế GTGT</h1></div></div><div class="notice">Chưa có dữ liệu PS để lập tờ khai.</div>';
    let key = UI.sub.gtgt;
    let r = ser.find(x => x.per.key === key) || ser[ser.length - 1];
    key = r.per.key;
    const fk = 'gtgt:' + key;
    const fl = S().filings[fk] || {};
    const v = r.v;
    const rc = T.vatReconcile(r);
    const bk = (arr, title, ex) =>
      '<div class="card flat"><div style="padding:12px 14px"><h2>' +
      title +
      ' (' +
      arr.length +
      ' dòng)</h2></div><div class="tw" style="max-height:340px"><table class="t"><thead><tr><th>Ký hiệu</th><th>Số HĐ</th><th>Ngày</th><th>Đối tượng</th><th>MST</th><th class="r">Giá trị chưa thuế</th><th class="c">TS</th><th class="r">Thuế</th><th>Ghi chú</th></tr></thead><tbody>' +
      arr
        .map(
          x =>
            '<tr><td>' +
            E(x.kh) +
            '</td><td>' +
            E(x.hd) +
            '</td><td>' +
            D.fmt(x.date) +
            '</td><td>' +
            E(x.name || x.pt) +
            '</td><td>' +
            E(x.mst) +
            '</td><td class="r">' +
            fp(x.base) +
            '</td><td class="c">' +
            E(x.rate === 'KCT' || x.rate === 'KKK' ? x.rate : x.rate + '%') +
            '</td><td class="r">' +
            fp(x.tax) +
            '</td><td>' +
            (ex ? (x.eligible ? '' : '<span class="pill bad" title="' + E(x.reason) + '">' + E(x.reason) + '</span>') : '') +
            '</td></tr>',
        )
        .join('') +
      '<tr class="tot"><td colspan="5">Cộng</td><td class="r">' +
      fp(arr.reduce((s, x) => s + x.base, 0)) +
      '</td><td></td><td class="r">' +
      fp(arr.reduce((s, x) => s + x.tax, 0)) +
      '</td><td></td></tr></tbody></table></div></div>';
    const adj = (k, t) => '<label class="f">' + t + numIn(fk, k, fl[k]) + '</label>';
    const ofs = A.lines(A.tagOf('gtgt', key)).length;
    const done = !!S().filings['done:' + fk];
    return (
      '<div class="ph"><div><h1>Tờ khai thuế GTGT – ' +
      E(r.per.label) +
      '</h1><div class="sub">Phương pháp khấu trừ · hạn nộp ' +
      D.fmt(T.deadline(S().company.kyGTGT, r.per)) +
      '</div></div><span class="sp"></span><label class="f">Kỳ<select data-c="sub" data-k="gtgt">' +
      ser
        .map(x => '<option value="' + x.per.key + '"' + (x.per.key === key ? ' selected' : '') + '>' + E(x.per.label) + '</option>')
        .join('') +
      '</select></label><label class="row small" style="gap:5px"><input type="checkbox" data-c="done" data-key="' +
      fk +
      '"' +
      (done ? ' checked' : '') +
      '> Đã nộp tờ khai</label></div>' +
      UI.baoBoSung(fk) +
      (() => {
        const ne = L.issues.filter(i => i.sev === 'err').length,
          o1 = Math.abs(rc.vatOut - v[35]) <= 1,
          o2 = Math.abs(rc.vatIn - v[24]) <= 1,
          allOk = o1 && o2 && !ne;
        const ck = [
          [
            o1 ? 'ok' : 'err',
            'Thuế đầu ra khớp sổ cái',
            o1
              ? 'Ghi Có 3331 trong kỳ ' + f(rc.vatOut)
              : 'Tờ khai lệch sổ cái ' +
                f(v[35] - rc.vatOut) +
                ': kiểm tra dòng thuế chưa gắn thuế suất, số hóa đơn hoặc có điều chỉnh giảm',
          ],
          [
            o2 ? 'ok' : 'err',
            'Thuế đầu vào khớp sổ cái',
            o2 ? 'Ghi Nợ 133 trong kỳ ' + f(rc.vatIn) : 'Tờ khai lệch sổ cái ' + f(v[24] - rc.vatIn),
          ],
          [
            ne ? 'warn' : 'ok',
            ne ? ne + ' lỗi dữ liệu chưa sửa' : 'Dữ liệu PS không còn lỗi nghiêm trọng',
            ne ? 'Số liệu tờ khai chỉ đáng tin sau khi xử lý ở Kiểm tra dữ liệu' : '',
          ],
          [
            ofs ? 'ok' : 'warn',
            ofs ? 'Đã sinh bút toán khấu trừ thuế' : 'Chưa sinh bút toán khấu trừ thuế',
            'Số dư TK 3331 ' + f(rc.gl3331 * -1 * -1) + ' · TK 133 ' + f(rc.gl133),
          ],
        ];
        const st = [
          ['Chọn kỳ', 'ok'],
          ['Kiểm tra số liệu', allOk ? 'ok' : 'cur'],
          ['Xem tờ khai', allOk ? 'cur' : ''],
          ['In và nộp', done ? 'ok' : ''],
        ];
        return (
          '<div class="steps">' +
          st.map((x, i) => '<div class="' + x[1] + '"><i>' + (x[1] === 'ok' ? '✓' : i + 1) + '</i>' + x[0] + '</div>').join('') +
          '</div>' +
          '<div class="card gck"><h2>Kiểm tra trước khi nộp</h2>' +
          ck
            .map(
              c =>
                '<div class="ck"><span class="d ' +
                c[0] +
                '">' +
                (c[0] === 'ok' ? '✓' : '!') +
                '</span><div><b>' +
                c[1] +
                '</b>' +
                (c[2] ? '<div class="small muted">' + c[2] + '</div>' : '') +
                '</div></div>',
            )
            .join('') +
          '</div>'
        );
      })() +
      '<div class="grid g4"><div class="kpi"><div class="l">Thuế đầu ra [35]</div><div class="v">' +
      f(v[35], 1) +
      '</div></div><div class="kpi"><div class="l">Thuế đầu vào được khấu trừ [25]</div><div class="v">' +
      f(v[25], 1) +
      '</div></div><div class="kpi ' +
      (v[40] > 0 ? 'bad' : 'ok') +
      '"><div class="l">' +
      (v[40] > 0 ? 'Phải nộp [40]' : 'Chuyển kỳ sau [43]') +
      '</div><div class="v">' +
      f(v[40] > 0 ? v[40] : v[43], 1) +
      '</div></div><div class="kpi"><div class="l">Bút toán khấu trừ</div><div class="v" style="font-size:16px">' +
      (ofs ? 'Đã sinh (' + ofs + ' dòng)' : 'Chưa sinh') +
      '</div><div class="s"><a href="#" data-a="gtoff">Xem trước và sinh bút toán</a></div></div></div>' +
      '<div class="grid g2"><div class="card flat"><div style="padding:12px 14px"><h2>Các chỉ tiêu tờ khai</h2></div><div class="tw"><table class="t"><thead><tr><th class="c">Chỉ tiêu</th><th>Nội dung</th><th class="r">Giá trị</th></tr></thead><tbody>' +
      GT.map(x => {
        const val = v[x[0]];
        return (
          '<tr' +
          (['40', '43', '36'].includes(x[0]) ? ' class="sub"' : '') +
          '><td class="c">[' +
          x[0] +
          ']</td><td>' +
          E(x[1]) +
          '</td><td class="r">' +
          (val == null ? '' : f(val, 1)) +
          '</td></tr>'
        );
      }).join('') +
      '</tbody></table></div></div>' +
      '<div class="card"><h2>Nhập tay (nếu có)</h2><div class="form" style="grid-template-columns:1fr">' +
      adj('c22', 'Ghi đè chỉ tiêu [22] (để trống = tự chuyển từ kỳ trước)') +
      adj('a37', 'Điều chỉnh giảm [37]') +
      adj('a38', 'Điều chỉnh tăng [38]') +
      adj('a39', 'Thuế đã nộp ở địa phương khác [39]') +
      adj('a40b', 'Thuế phải nộp được bù trừ dự án đầu tư [40b]') +
      adj('a42', 'Đề nghị hoàn [42]') +
      adj('23a', 'Giá trị hàng nhập khẩu trong kỳ [23a]') +
      adj('24a', 'Thuế GTGT hàng nhập khẩu đã nộp ở khâu nhập khẩu [24a]') +
      adj('32b', 'Giá trị không tính vào giá tính thuế [32b]') +
      adj('34a', 'Bán ra không thuộc phạm vi điều chỉnh của Luật Thuế GTGT [34a]') +
      adj('39a', 'Thuế còn được khấu trừ nhận bàn giao [39a]') +
      '</div><p class="muted small">Các chỉ tiêu được tính tự động từ dòng thuế ở sổ PS (Nợ 133 là đầu vào, Có 3331 là đầu ra). Hóa đơn thiếu số, thanh toán tiền mặt từ 5 triệu hoặc đánh dấu “Không khấu trừ” bị loại khỏi chỉ tiêu [25]. Mã chỉ tiêu bám theo hướng dẫn mẫu 01/GTGT của Thông tư 89/2026/TT-BTC (áp dụng từ 01/07/2026); các chỉ tiêu 27, 28, 34, 35, 36, 39, 40, 41, 42, 43 HTKK tự cập nhật, hãy đối chiếu số app tính với số HTKK hiển thị trước khi nộp.</p>' +
      (v.giam2
        ? '<div class="notice small">Số thuế giảm 2% theo chính sách giảm thuế của kỳ này: ' +
          f(v.giam2) +
          ' đồng (dùng cho phụ lục 01-2/GTGT).</div>'
        : '') +
      '</div></div>' +
      '<div class="row noprint"><button class="btn" data-a="gtxls" data-t="in">Xuất bảng kê mua vào (Excel)</button><button class="btn" data-a="gtxls" data-t="out">Xuất bảng kê bán ra (Excel)</button></div>' +
      bk(r.out, 'Bảng kê hóa đơn bán ra (01-1/GTGT)') +
      bk(r.inn, 'Bảng kê hóa đơn mua vào (01-2/GTGT)', 1)
    );
  });
  UI.act.gtoff = () => {
    const ser = T.vatSeries(KT.compute().last || D.today());
    const k = UI.sub.gtgt || (ser[ser.length - 1] || { per: {} }).per.key;
    const g = A.vatOffset(k);
    g.title = 'Bút toán thuế GTGT cuối kỳ';
    UI.autoPrev(g);
  };
  UI.act.gtxls = el => {
    const ser = T.vatSeries(KT.compute().last || D.today());
    const r = ser.find(x => x.per.key === UI.sub.gtgt) || ser[ser.length - 1];
    const arr = el.dataset.t === 'in' ? r.inn : r.out;
    const c = S().company;
    UI.xls(
      'bang-ke-' + el.dataset.t + '-' + r.per.key,
      'BẢNG KÊ HÓA ĐƠN ' + (el.dataset.t === 'in' ? 'MUA VÀO' : 'BÁN RA') + ' – ' + r.per.label + ' – MST ' + c.mst,
      '<table><tr><th>STT</th><th>Ký hiệu hóa đơn</th><th>Số hóa đơn</th><th>Ngày</th><th>Tên người ' +
        (el.dataset.t === 'in' ? 'bán' : 'mua') +
        '</th><th>MST</th><th>Giá trị chưa thuế</th><th>Thuế suất</th><th>Thuế GTGT</th><th>Ghi chú</th></tr>' +
        arr
          .map(
            (x, i) =>
              '<tr><td>' +
              (i + 1) +
              '</td><td>' +
              E(x.kh) +
              '</td><td>' +
              E(x.hd) +
              '</td><td>' +
              D.fmt(x.date) +
              '</td><td>' +
              E(x.name || x.pt) +
              '</td><td>' +
              E(x.mst) +
              '</td><td>' +
              Math.round(x.base) +
              '</td><td>' +
              E(x.rate) +
              '</td><td>' +
              Math.round(x.tax) +
              '</td><td>' +
              E(x.eligible === false ? x.reason : '') +
              '</td></tr>',
          )
          .join('') +
        '</table>',
    );
  };

  /* ====================== THUẾ TNDN ====================== */
  UI.route('tndn', 'Thuế TNDN (03/TNDN)', 'Thuế', false, () => {
    const L = KT.compute();
    const y0 = L.first ? +L.first.slice(0, 4) : new Date().getFullYear(),
      y1 = L.last ? +L.last.slice(0, 4) : y0;
    const year = UI.sub.tndn || y1;
    const c = T.cit(year);
    const v = c.v;
    const fk = 'tndn:' + year;
    const fl = S().filings[fk] || {};
    const ys = [];
    for (let y = y0; y <= y1 + 1; y++) ys.push([y, 'Năm ' + y]);
    const ln = (code, t, val, bold, edit) =>
      '<tr' +
      (bold ? ' class="sub"' : '') +
      '><td class="c">' +
      code +
      '</td><td>' +
      E(t) +
      '</td><td class="r">' +
      (edit ? numIn(fk, edit, fl[edit]) : f(val, 1)) +
      '</td></tr>';
    const cats = Object.keys(c.adj)
      .map(k => {
        const cat = KT.TN_CATS.find(x => x.c === k);
        return (
          '<tr><td>' + E(k) + '</td><td>' + E(cat ? cat.n : 'Chi tiền mặt từ 5 triệu') + '</td><td class="r">' + f(c.adj[k]) + '</td></tr>'
        );
      })
      .join('');
    const cf = c.cash;
    const loss = (fl.loss || [])
      .map(
        (x, i) =>
          '<tr><td><input size="5" data-c="loss" data-i2="' +
          i +
          '" data-k="y" value="' +
          E(x.y) +
          '"></td><td><input class="num" size="14" data-c="loss" data-i2="' +
          i +
          '" data-k="amt" value="' +
          f(KT.num(x.amt)) +
          '"></td><td><button class="btn sm dng" data-a="lossdel" data-i="' +
          i +
          '">✕</button></td></tr>',
      )
      .join('');
    const cit = v.C12;
    const ofs = A.lines(A.tagOf('tndn', String(year))).length;
    return (
      '<div class="ph"><div><h1>Thuế thu nhập doanh nghiệp – ' +
      year +
      '</h1><div class="sub">Thuế suất ' +
      KT.pct(v.rate, 0) +
      ' (' +
      E(c.rate.why || 'theo doanh thu năm trước') +
      ') · quyết toán trước ' +
      D.fmt(D.nextWorkday(D.iso(year + 1, 3, 31))) +
      '</div></div><span class="sp"></span><label class="f">Năm<select data-c="sub" data-k="tndn">' +
      ys.map(x => '<option value="' + x[0] + '"' + (x[0] === year ? ' selected' : '') + '>' + x[1] + '</option>').join('') +
      '</select></label><label class="row small" style="gap:5px"><input type="checkbox" data-c="done" data-key="tndnqt:' +
      year +
      '"' +
      (S().filings['done:tndnqt:' + year] ? ' checked' : '') +
      '> Đã nộp quyết toán</label></div>' +
      UI.baoBoSung('tndnqt:' + year) +
      '<div class="grid g4"><div class="kpi"><div class="l">Lợi nhuận kế toán trước thuế</div><div class="v">' +
      fp(v.A1) +
      '</div></div><div class="kpi"><div class="l">Thu nhập tính thuế [C4]</div><div class="v">' +
      f(v.C4, 1) +
      '</div></div><div class="kpi"><div class="l">Thuế TNDN phải nộp [C12]</div><div class="v">' +
      f(cit, 1) +
      '</div></div><div class="kpi ' +
      (v.H > 0 ? 'bad' : 'ok') +
      '"><div class="l">' +
      (v.H >= 0 ? 'Còn phải nộp [H]' : 'Nộp thừa [H]') +
      '</div><div class="v">' +
      f(Math.abs(v.H), 1) +
      '</div><div class="s">Đã tạm nộp ' +
      f(v.G) +
      '</div></div></div>' +
      (!c.rate.known && c.rate.known !== undefined
        ? '<div class="notice warn"><b>Chưa có doanh thu năm trước</b> nên tạm tính thuế suất 20%. Khai ở <a href="#" data-a="go" data-id="ht">Công ty và hệ thống</a> (Doanh thu năm trước, ngày đăng ký kinh doanh) để áp đúng 15%, 17% hoặc diện miễn thuế.</div>'
        : '') +
      (c.rate.mien
        ? '<div class="notice ok"><label class="row" style="gap:8px;flex-wrap:nowrap;align-items:flex-start"><input type="checkbox" data-c="tatmien"' +
          (c.filing.tatMien ? '' : ' checked') +
          '><span><b>Miễn thuế TNDN, doanh thu không quá 1 tỷ</b> (Nghị định 141/2026): ' +
          E(c.rate.why) +
          '. Không phải tạm nộp quý, vẫn nộp hồ sơ quyết toán.</span></label></div>'
        : '') +
      UI.the32(year, c) +
      (c.g30.ap && !v.mien1 && !(v.mien3 && !v.g30)
        ? '<div class="notice ' +
          (c.g30.on ? 'ok' : 'warn') +
          '"><label class="row" style="gap:8px;flex-wrap:nowrap;align-items:flex-start"><input type="checkbox" data-c="tat30"' +
          (c.g30.tat ? '' : ' checked') +
          (c.g30.ok ? '' : ' disabled') +
          '><span><b>Giảm 30% thuế TNDN</b> (Nghị định 398/2026): doanh thu năm đến nay ' +
          f(c.g30.dt, 1) +
          ', hạn mức ' +
          f(c.g30.tran) +
          '. ' +
          (!c.g30.ok
            ? 'Đã vượt hạn mức, không được giảm.'
            : c.g30.tat
              ? 'Đang tắt.'
              : 'Đang giảm ' + f(v.g30, 1) + '. Cuối năm vượt hạn mức thì phải nộp bù.') +
          '</span></label></div>'
        : '') +
      (v.under80
        ? '<div class="notice bad">Tổng thuế tạm nộp bốn quý mới đạt ' +
          KT.pct(v.pct80, 0) +
          ' số quyết toán, thấp hơn ngưỡng ' +
          KT.pct(S().legal.tndn.tamNopTyLeToiThieu, 0) +
          '. Có thể bị tính tiền chậm nộp trên phần chênh.</div>'
        : '') +
      '<div class="grid g2"><div class="card flat"><div style="padding:12px 14px"><h2>Tờ khai quyết toán (chỉ tiêu chính)</h2></div><div class="tw"><table class="t"><thead><tr><th class="c">Mã</th><th>Chỉ tiêu</th><th class="r">Số tiền</th></tr></thead><tbody>' +
      ln('A1', 'Tổng lợi nhuận kế toán trước thuế', v.A1, 1) +
      ln('B1', 'Điều chỉnh tăng tổng lợi nhuận trước thuế', v.B1, 1) +
      ln('B2', 'Các khoản điều chỉnh tăng doanh thu', 0, 0, 'B2') +
      ln('B3', 'Chi phí của phần doanh thu điều chỉnh giảm', 0, 0, 'B3') +
      ln('B4', 'Các khoản chi không được trừ (tự động từ nhãn dòng PS và chi tiền mặt)', v.B4) +
      ln('B5', 'Thuế TNDN đã nộp cho phần thu nhập nhận được ở nước ngoài', 0, 0, 'B5') +
      ln('B6', 'Điều chỉnh tăng lợi nhuận do xác định giá thị trường', 0, 0, 'B6') +
      ln('B7', 'Các khoản điều chỉnh làm tăng lợi nhuận trước thuế khác', 0, 0, 'B7') +
      ln('B8', 'Điều chỉnh giảm tổng lợi nhuận trước thuế', v.B8, 1) +
      ln('B9', 'Giảm trừ các khoản doanh thu đã tính thuế kỳ trước', 0, 0, 'B9') +
      ln('B10', 'Chi phí của phần doanh thu điều chỉnh tăng', 0, 0, 'B10') +
      ln('B11', 'Các khoản điều chỉnh làm giảm lợi nhuận trước thuế khác', 0, 0, 'B11') +
      ln('B12', 'Tổng thu nhập chịu thuế (A1 + B1 − B8)', v.B12, 1) +
      ln('B14', 'Thu nhập chịu thuế từ hoạt động chuyển nhượng BĐS, dự án đầu tư', 0, 0, 'B14') +
      ln('B13', 'Thu nhập chịu thuế từ hoạt động sản xuất kinh doanh', v.B13) +
      ln('C1', 'Thu nhập chịu thuế', v.C1) +
      ln('C2', 'Thu nhập được miễn thuế (gồm nhãn TNGIAM)', v.C2) +
      ln('C3', 'Lỗ từ các năm trước chuyển sang (tối đa 5 năm)', v.C3, 0) +
      ln('C4', 'Thu nhập tính thuế (C1 − C2 − C3)', v.C4, 1) +
      ln('C5', 'Trích lập quỹ khoa học công nghệ (tối đa 20%)', 0, 0, 'C5') +
      ln('C6', 'Thu nhập tính thuế sau trích quỹ', v.C6) +
      ln(
        '',
        'Trong đó thu nhập không được ưu đãi: chuyển nhượng vốn, bất động sản, ở nước ngoài (thuế suất ' +
          KT.pct(S().legal.tndn.thueSuatChung, 0) +
          ')',
        0,
        0,
        'KM',
      ) +
      ln('C8', 'Thuế TNDN phải nộp theo thuế suất ' + KT.pct(v.rate, 0), v.C8) +
      ln('C9', 'Thuế TNDN được miễn, giảm khác (ưu đãi, nhập tay)', 0, 0, 'C9') +
      ln('', 'Miễn 3 năm đầu theo Nghị định 20/2026', v.mien3) +
      ln('', 'Giảm 30% theo Nghị định 398/2026', v.g30) +
      ln('', 'Tổng miễn, giảm [C9] trên tờ khai', v.C9) +
      ln('C11', 'Thuế TNDN đã nộp ở ngoài Việt Nam được trừ', 0, 0, 'C11') +
      ln('C12', 'Thuế TNDN phải nộp (C8 − C9 − C11)', v.C12, 1) +
      ln('G', 'Thuế đã tạm nộp trong năm (từ sổ PS)', v.G) +
      ln('G1', 'Điều chỉnh thuế đã nộp (nếu có)', 0, 0, 'G1') +
      ln('H', 'Thuế TNDN còn phải nộp (C12 − G − G1)', v.H, 1) +
      '</tbody></table></div></div><div class="grid"><div class="card"><h2>Lỗ chuyển sang</h2><table class="t" style="width:auto"><thead><tr><th>Năm phát sinh lỗ</th><th class="r">Số lỗ</th><th></th></tr></thead><tbody>' +
      (loss || '<tr><td colspan="3" class="muted">Chưa khai báo.</td></tr>') +
      '</tbody></table><div class="row" style="margin-top:8px"><button class="btn sm" data-a="lossadd">+ Thêm</button><span class="muted small">Chỉ chuyển trong 5 năm. Năm này lỗ: ' +
      f(v.loss) +
      '</span></div></div>' +
      '<div class="card"><h2>Chi phí không được trừ</h2><p class="muted small" style="margin:0 0 6px">Gắn nhãn ở cột “Điều chỉnh TNDN” của dòng PS chi phí. Hệ thống tự phát hiện chi tiền mặt từ ' +
      f(S().legal.tndn.nguongTienMat) +
      ' đồng.</p>' +
      (cats
        ? '<table class="t"><thead><tr><th>Nhãn</th><th>Nội dung</th><th class="r">Số tiền</th></tr></thead><tbody>' +
          cats +
          '</tbody></table>'
        : '<div class="muted">Chưa có khoản nào.</div>') +
      (cf.length
        ? '<h3 style="margin:12px 0 6px">Chi tiền mặt từ ngưỡng</h3><table class="t"><tbody>' +
          cf
            .map(
              (x, i) =>
                '<tr><td>' +
                D.fmt(x.date) +
                '</td><td>' +
                E(x.vk) +
                '</td><td class="r">' +
                f(x.amt) +
                '</td><td><button class="btn sm" data-a="cfok" data-i="' +
                i +
                '" title="Xác nhận chi phí này hợp lệ (ví dụ đã thanh toán qua ngân hàng nhưng hạch toán sai)">Đã kiểm tra, được trừ</button></td></tr>',
            )
            .join('') +
          '</tbody></table>'
        : '') +
      '</div></div></div>' +
      '<div class="card flat"><div style="padding:12px 14px"><h2>Tạm nộp theo quý (lũy kế)</h2><div class="muted small">Quý nộp tiền, không nộp tờ khai. Hạn nộp: ngày cuối cùng của tháng đầu quý sau (Điều 24 Nghị định 252/2026).</div></div><div class="tw"><table class="t"><thead><tr><th>Quý</th><th class="r">LNTT lũy kế</th><th class="r">Điều chỉnh tăng</th><th class="r">Thuế lũy kế</th><th class="r">Phải nộp quý</th><th class="r">Đã nộp quý</th><th>Hạn</th></tr></thead><tbody>' +
      c.q
        .map(
          q =>
            '<tr><td>Quý ' +
            q.q +
            '</td><td class="r">' +
            fp(q.lnt) +
            '</td><td class="r">' +
            f(q.adjUp, 1) +
            '</td><td class="r">' +
            f(q.cum, 1) +
            '</td><td class="r">' +
            f(q.due, 1) +
            '</td><td class="r">' +
            f(q.paidQ, 1) +
            '</td><td>' +
            D.fmt(q.deadline) +
            '</td></tr>',
        )
        .join('') +
      '</tbody></table></div></div>' +
      '<div class="row noprint"><button class="btn pri" data-a="citexp">Hạch toán chi phí thuế TNDN năm ' +
      year +
      (ofs ? ' (đã sinh)' : '') +
      '</button><span class="muted small">Sinh Nợ 8211 / Có 3334 theo số quyết toán. Nếu đã hạch toán chi phí tạm tính từng quý, hãy kiểm tra để không ghi trùng.</span></div>'
    );
  });
  UI.chg.loss = el => {
    const y = UI.sub.tndn || +(KT.compute().last || D.today()).slice(0, 4);
    const o = S().filings['tndn:' + y];
    const r = o.loss[+el.dataset.i2];
    r[el.dataset.k] = el.dataset.k === 'y' ? +el.value : KT.num(el.value);
    KT.touch(true);
    UI.render();
  };
  UI.chg.tatmien = el => {
    const y = UI.sub.tndn || +(KT.compute().last || D.today()).slice(0, 4);
    const o = (S().filings['tndn:' + y] = S().filings['tndn:' + y] || {});
    o.tatMien = !el.checked;
    KT.touch(true);
    UI.render();
  };
  UI.chg.tat30 = el => {
    const y = UI.sub.tndn || +(KT.compute().last || D.today()).slice(0, 4);
    const o = (S().filings['tndn:' + y] = S().filings['tndn:' + y] || {});
    o.tat30 = !el.checked;
    KT.touch(true);
    UI.render();
  };
  UI.act.lossadd = () => {
    const y = UI.sub.tndn || +(KT.compute().last || D.today()).slice(0, 4);
    const o = (S().filings['tndn:' + y] = S().filings['tndn:' + y] || {});
    (o.loss = o.loss || []).push({ y: y - 1, amt: 0 });
    KT.touch(true);
    UI.render();
  };
  UI.act.lossdel = el => {
    const y = UI.sub.tndn || +(KT.compute().last || D.today()).slice(0, 4);
    S().filings['tndn:' + y].loss.splice(+el.dataset.i, 1);
    KT.touch(true);
    UI.render();
  };
  UI.act.cfok = el => {
    const y = UI.sub.tndn || +(KT.compute().last || D.today()).slice(0, 4);
    const r = T.cit(y).cash[+el.dataset.i];
    KT.snapshot();
    r.lines.forEach(l => {
      l.src.tn = 'OK';
    });
    KT.touch(true);
    UI.render();
    UI.toast('Đã đánh dấu được trừ');
  };
  UI.act.citexp = () => {
    const y = UI.sub.tndn || +(KT.compute().last || D.today()).slice(0, 4);
    const g = A.citExpense(y);
    g.title = 'Chi phí thuế TNDN hiện hành năm ' + y;
    UI.autoPrev(g);
  };

  /* ====================== MÔN BÀI, LỊCH ====================== */
  UI.route('monbai', 'Môn bài (bãi bỏ từ 2026)', 'Thuế', false, () => {
    const y = UI.sub.mbY || +(KT.compute().last || D.today()).slice(0, 4);
    const m = T.monBai(y);
    return (
      '<div class="ph"><div><h1>Lệ phí môn bài ' +
      y +
      '</h1></div><span class="sp"></span><label class="f">Năm<select data-c="sub" data-k="mbY">' +
      [y - 1, y, y + 1].map(x => '<option' + (x === y ? ' selected' : '') + '>' + x + '</option>').join('') +
      '</select></label></div><div class="card"><div class="grid g3"><div class="kpi"><div class="l">Vốn điều lệ</div><div class="v">' +
      f(m.von, 1) +
      '</div></div><div class="kpi"><div class="l">Mức lệ phí phải nộp</div><div class="v">' +
      f(m.muc, 1) +
      '</div><div class="s">' +
      (m.mienNamDau
        ? 'Miễn trong năm thành lập'
        : 'Vốn ' + (m.von > 10e9 ? 'trên' : 'từ 10 tỷ trở xuống') + (m.von > 10e9 ? ' 10 tỷ' : '')) +
      '</div></div><div class="kpi ' +
      (m.paid >= m.muc ? 'ok' : '') +
      '"><div class="l">Đã nộp</div><div class="v">' +
      f(m.paid, 1) +
      '</div><div class="s">Hạn nộp ' +
      D.fmt(m.hanNop) +
      '</div></div></div><p class="muted small">Doanh nghiệp mới thành lập được miễn lệ phí môn bài trong năm đầu. Từ năm thứ hai nộp theo vốn điều lệ, hạn 30/1. Hạch toán Nợ 6425 / Có 3338, nộp tiền Nợ 3338 / Có 112. Mức lệ phí chỉnh được ở mục Công ty và hệ thống.</p></div>'
    );
  });
  UI.route('lich', 'Lịch nghĩa vụ', 'Thuế', false, () => {
    const L = KT.compute();
    const y = UI.sub.lichY || +(L.last || D.today()).slice(0, 4);
    const items = T.calendar(y, y);
    const st = { late: 'Quá hạn', soon: 'Sắp đến hạn', open: 'Chưa đến hạn', done: 'Hoàn thành', unpaid: 'Đã khai, chưa nộp tiền' };
    const cnt = s => items.filter(x => x.state === s).length;
    return (
      '<div class="ph"><div><h1>Lịch nghĩa vụ thuế, bảo hiểm ' +
      y +
      '</h1><div class="sub">Tờ khai, nộp tiền, báo cáo tài chính. Trạng thái tự đối chiếu với tiền đã nộp trong sổ PS.</div></div><span class="sp"></span><label class="f">Năm<select data-c="sub" data-k="lichY">' +
      [y - 1, y, y + 1].map(x => '<option' + (x === y ? ' selected' : '') + '>' + x + '</option>').join('') +
      '</select></label></div>' +
      '<div class="row"><span class="pill late">' +
      cnt('late') +
      ' quá hạn</span><span class="pill soon">' +
      cnt('soon') +
      ' sắp đến hạn</span><span class="pill unpaid">' +
      cnt('unpaid') +
      ' chưa nộp tiền</span><span class="pill open">' +
      cnt('open') +
      ' chưa đến hạn</span><span class="pill done">' +
      cnt('done') +
      ' hoàn thành</span></div>' +
      '<div class="card flat">' +
      items
        .map(
          x =>
            '<div class="cal-i"><span class="d">' +
            D.fmt(x.deadline).slice(0, 5) +
            '</span><div><div>' +
            E(x.name) +
            '</div><div class="faint small">' +
            E(x.note || '') +
            '</div></div><span class="num">' +
            (x.amount > 0 ? f(x.amount) + (x.paidAmt ? ' <span class="faint small">(đã nộp ' + f(x.paidAmt) + ')</span>' : '') : '') +
            '</span><span class="row" style="gap:6px"><span class="pill ' +
            x.state +
            '">' +
            st[x.state] +
            '</span><label class="row small noprint" style="gap:3px" title="Đánh dấu đã nộp tờ khai/hoàn thành"><input type="checkbox" data-c="done" data-key="' +
            E(x.key) +
            '"' +
            (x.done ? ' checked' : '') +
            '>xong</label>' +
            (x.nav
              ? '<button class="btn sm noprint" data-a="nav" data-n="' +
                E(x.nav) +
                '">Mở</button>' +
                (/^(gtgt|tncn|tndn|monbai|bhxh|b01)/.test(x.nav)
                  ? '<button class="btn sm pri" data-a="nvprint" data-n="' + E(x.nav) + '">In theo mẫu</button>'
                  : '') +
                ''
              : '') +
            '</span></div>',
        )
        .join('') +
      '</div>'
    );
  });

  /* ====================== NHÂN SỰ ====================== */
  const mkey = () => {
    const p = UI.P();
    return p.to.slice(0, 7);
  };
  UI.route('luong', 'Bảng lương', 'Nhân sự – bảo hiểm', true, () => {
    const ym = mkey();
    const m = H.month(ym);
    const tuSo = H.tinh(ym).rows.filter(r => r.nguon);
    const lg = H.legalAt(ym);
    const inp = (code, k, v, w) =>
      '<input class="num" size="' +
      (w || 11) +
      '" data-c="pay" data-ym="' +
      ym +
      '" data-code="' +
      E(code) +
      '" data-k="' +
      k +
      '" value="' +
      (v === '' || v == null ? '' : f(KT.num(v))) +
      '">';
    const ofs = A.lines(A.tagOf('bl', ym)).length;
    return (
      '<div class="ph"><div><h1>Bảng lương tháng ' +
      ym.slice(5) +
      '/' +
      ym.slice(0, 4) +
      '</h1><div class="sub">Lương tối thiểu vùng ' +
      f(lg.luongTT) +
      ' · giảm trừ bản thân ' +
      f(lg.gt.ban) +
      ' · phụ thuộc ' +
      f(lg.gt.pt) +
      '. Chọn tháng ở thanh trên.</div></div><span class="sp"></span><label class="f">Ngày công chuẩn<input class="num" size="4" data-c="paystd" data-ym="' +
      ym +
      '" value="' +
      m.std +
      '"></label><label class="row small" style="gap:4px" title="Đề xuất trích 2% quỹ lương đóng BH vào TK 3382. Đơn vị chưa có tổ chức công đoàn thường không trích: bỏ tick để không tính. Sau khi đổi, sinh lại bút toán lương."><input type="checkbox" data-i="kpcdtog"' +
      (S().company.kpcd === '0' ? '' : ' checked') +
      '> Trích KPCĐ 2% (3382)</label><button class="btn pri" data-a="genpay">Sinh bút toán lương' +
      (ofs ? ' (đã sinh)' : '') +
      '</button></div>' +
      UI.luongTuSo(ym) +
      UI.muc14(m.std) +
      '<div class="card flat"><div class="tw"><table class="t nm"><thead><tr><th>Mã</th><th>Họ tên</th><th class="r">Ngày công</th><th class="r">Thưởng</th><th>Nguồn thưởng</th><th class="r" title="Tổng giờ làm thêm trong tháng, ghi vào sổ quản lý lao động">Giờ làm thêm</th><th class="r">Tăng ca</th><th class="r">TC miễn thuế</th><th class="r">Thu nhập khác</th><th class="r" title="Ngày phép chưa nghỉ, trợ cấp thôi việc… (không chịu thuế)">Thu nhập miễn thuế khác</th><th class="r" title="BH hưu trí bổ sung, nhân thọ đã đóng (được trừ có trần)">BH tự nguyện</th><th class="r">Khấu trừ khác</th><th class="r">Tạm ứng</th><th class="c">Không đóng BH</th><th class="r">Tổng thu nhập</th><th class="r">BH người LĐ</th><th class="r">Giảm trừ GC</th><th class="r">TN tính thuế</th><th class="r">Thuế TNCN</th><th class="r">Thực lĩnh</th><th class="r">Chi phí DN</th></tr></thead><tbody>' +
      tuSo
        .map(
          x =>
            '<tr><td>–</td><td>' +
            E(x.e.name || 'Chưa rõ tên') +
            '</td><td colspan="12" class="muted">Số tổng lấy từ Sổ PS, chưa có hồ sơ nên chưa nhập được ngày công, tăng ca. <button class="btn sm pri" data-a="l28tao">Tạo hồ sơ để nhập chi tiết</button></td>' +
            [x.c.tong, x.c.bhNLD, x.c.giamTruGC, x.c.tntt, x.c.tncn, x.c.thucLinh, x.c.chiPhiDN]
              .map(v => '<td class="r">' + f(v, 1) + '</td>')
              .join('') +
            '</tr>',
        )
        .join('') +
      (m.rows.length
        ? m.rows
            .map(x => {
              const c = x.c,
                r = x.rec,
                code = x.e.code;
              return (
                '<tr><td>' +
                E(code) +
                '</td><td>' +
                E(x.e.name) +
                '</td><td class="r"><input class="num" size="4" data-c="pay" data-ym="' +
                ym +
                '" data-code="' +
                E(code) +
                '" data-k="ngayCong" value="' +
                (r.ngayCong == null || r.ngayCong === '' ? '' : r.ngayCong) +
                '" placeholder="' +
                KT.fq(c.cong) +
                '"></td><td class="r">' +
                inp(code, 'thuong', r.thuong) +
                '</td><td><select data-c="pay" data-ym="' +
                ym +
                '" data-code="' +
                E(code) +
                '" data-k="thuongNguon"><option value="">Chi phí</option><option value="quy"' +
                (r.thuongNguon === 'quy' ? ' selected' : '') +
                '>Quỹ khen thưởng 3531</option></select></td><td class="r">' +
                inp(code, 'gioOT', r.gioOT) +
                '</td><td class="r">' +
                inp(code, 'ot', r.ot) +
                '</td><td class="r">' +
                inp(code, 'otMienThue', r.otMienThue) +
                '</td><td class="r">' +
                inp(code, 'thuNhapKhac', r.thuNhapKhac) +
                '</td><td class="r">' +
                inp(code, 'mienKhac', r.mienKhac) +
                '</td><td class="r">' +
                inp(code, 'bhTuNguyen', r.bhTuNguyen) +
                '</td><td class="r">' +
                inp(code, 'khauTruKhac', r.khauTruKhac) +
                '</td><td class="r">' +
                inp(code, 'ung', r.ung) +
                '</td><td class="c"><input type="checkbox" data-c="pay" data-ym="' +
                ym +
                '" data-code="' +
                E(code) +
                '" data-k="khongDongBH"' +
                (r.khongDongBH || c.nghi14 ? ' checked' : '') +
                '></td><td class="r">' +
                f(c.tong, 1) +
                '</td><td class="r">' +
                f(c.bhNLD, 1) +
                '</td><td class="r">' +
                f(c.giamTruGC, 1) +
                '</td><td class="r">' +
                f(c.tntt, 1) +
                '</td><td class="r">' +
                f(c.tncn, 1) +
                '</td><td class="r"><b>' +
                f(c.thucLinh, 1) +
                '</b></td><td class="r">' +
                f(c.chiPhiDN, 1) +
                '</td></tr>'
              );
            })
            .join('') +
          '<tr class="tot"><td colspan="10">Cộng</td><td class="r">' +
          f(m.T.tong) +
          '</td><td class="r">' +
          f(m.T.bhNLD) +
          '</td><td></td><td class="r">' +
          f(m.T.tntt) +
          '</td><td class="r">' +
          f(m.T.tncn) +
          '</td><td class="r">' +
          f(m.T.thucLinh) +
          '</td><td class="r">' +
          f(m.T.chiPhiDN) +
          '</td></tr>'
        : tuSo.length
          ? ''
          : '<tr><td colspan="17" style="padding:18px" class="muted">Không có nhân viên đang làm việc trong tháng này. Thêm nhân viên ở Danh mục.</td></tr>') +
      '</tbody></table></div></div>' +
      '<div class="notice small">Bảng lương chỉ là bảng tính. Bút toán lương, BHXH, thuế TNCN chỉ vào sổ khi bấm “Sinh bút toán lương” (Nợ chi phí / Có 334, 3383, 3384, 3386, 3382; trừ lương Nợ 334 / Có 3383, 3384, 3386, 3335). Thanh toán lương và nộp BHXH nhập ở sổ PS bằng mẫu “Trả lương” và “Nộp BHXH”.</div>'
    );
  });
  UI.chg.pay = el => {
    const ym = el.dataset.ym;
    const pr = (S().payroll[ym] = S().payroll[ym] || { rows: {}, std: H.month(ym).std });
    const r = (pr.rows[el.dataset.code] = pr.rows[el.dataset.code] || {});
    const k = el.dataset.k;
    KT.snapshot();
    r[k] = el.tagName === 'SELECT' ? el.value : el.type === 'checkbox' ? el.checked : el.value.trim() === '' ? '' : KT.num(el.value);
    KT.touch(true);
    UI.render();
  };
  UI.chg.apvkp = el => {
    KT.snapshot();
    S().company.kpcd = el.checked ? '1' : '0';
    KT.touch(true);
    UI.act.genpay();
  };
  UI.chg.kpcdtog = el => {
    KT.snapshot();
    S().company.kpcd = el.checked ? '1' : '0';
    KT.touch(true);
    UI.toast(el.checked ? 'Có trích KPCĐ 2% (TK 3382)' : 'Không trích KPCĐ; sinh lại bút toán lương tháng cần đổi');
    UI.render();
  };
  UI.chg.paystd = el => {
    const ym = el.dataset.ym;
    const pr = (S().payroll[ym] = S().payroll[ym] || { rows: {} });
    pr.std = KT.num(el.value) || KT.cc.chuan(ym);
    KT.touch(true);
    UI.render();
  };
  UI.act.genpay = () => {
    const g = A.payroll(mkey());
    g.regen = true;
    g.title = 'Bút toán lương, bảo hiểm, thuế TNCN tháng ' + mkey().slice(5) + '/' + mkey().slice(0, 4);
    UI.autoPrev(g);
  };

  UI.route('bhxh', 'Bảo hiểm xã hội', 'Nhân sự – bảo hiểm', true, () => {
    const ym = mkey();
    const bh = H.bhMonth(ym);
    const d = H.d02(ym);
    const L = KT.compute();
    const to = D.eom(ym),
      from = D.bom(ym);
    const accs = [
      ['3383', 'BHXH'],
      ['3384', 'BHYT'],
      ['3386', 'BHTN'],
      ['3382', 'Kinh phí công đoàn'],
    ];
    const rec = accs
      .map(a => {
        const bal = -L.bal(a[0], to);
        const paid = L.mov(a[0], from, D.addDays(to, 15), { counter: '11', only: 'N' }).n;
        return '<tr><td>' + a[0] + ' ' + a[1] + '</td><td class="r">' + f(bal, 1) + '</td><td class="r">' + f(paid, 1) + '</td></tr>';
      })
      .join('');
    return (
      '<div class="ph"><div><h1>Bảo hiểm xã hội tháng ' +
      ym.slice(5) +
      '/' +
      ym.slice(0, 4) +
      '</h1><div class="sub">Hạn nộp ' +
      D.fmt(KT.tax.hanBH(ym)) +
      ' · mức đóng NLĐ 10,5%, NSDLĐ ' +
      KT.pct(H.legalAt(ym).bh.nsd.bhxh + H.legalAt(ym).bh.nsd.bhyt + H.legalAt(ym).bh.nsd.bhtn, 1) +
      ' (' +
      KT.pct(H.legalAt(ym).bh.nsd.bhxh, 1) +
      ' BHXH, 3% BHYT, 1% BHTN) và 2% kinh phí công đoàn. Khung mức đóng tháng này: sàn BHXH, BHYT, BHTN = lương tối thiểu vùng ' +
      f(H.legalAt(ym).luongTT) +
      ' (cộng 7% nếu nhân viên đánh dấu đã qua đào tạo); trần BHXH, BHYT = 20 lần lương cơ sở = ' +
      f(H.legalAt(ym).luongCoSo * 20) +
      '; trần BHTN = 20 lần lương tối thiểu vùng = ' +
      f(H.legalAt(ym).luongTT * 20) +
      '.</div></div></div>' +
      UI.luongTuSo(ym) +
      '<div class="grid g4"><div class="kpi"><div class="l">Người lao động đóng</div><div class="v">' +
      f(bh.nld, 1) +
      '</div></div><div class="kpi"><div class="l">Doanh nghiệp đóng</div><div class="v">' +
      f(bh.nsd, 1) +
      '</div></div><div class="kpi"><div class="l">Tổng nộp BHXH, BHYT, BHTN</div><div class="v">' +
      f(bh.total, 1) +
      '</div></div><div class="kpi"><div class="l">Kinh phí công đoàn</div><div class="v">' +
      f(bh.kpcd, 1) +
      '</div></div></div>' +
      '<div class="grid g2"><div class="card flat"><div style="padding:12px 14px"><h2>Danh sách lao động tham gia (D02-LT)</h2></div><div class="tw"><table class="t"><thead><tr><th>STT</th><th>Họ tên</th><th>Số sổ BHXH</th><th>Chức danh</th><th class="r">Mức đóng BH</th><th class="r">NLĐ</th><th class="r">NSDLĐ</th><th>Biến động</th></tr></thead><tbody>' +
      d.rows
        .map(
          r =>
            '<tr><td>' +
            r.stt +
            '</td><td>' +
            E(r.ten) +
            '</td><td>' +
            E(r.so) +
            '</td><td>' +
            E(r.chucDanh) +
            '</td><td class="r">' +
            f(r.baseBH) +
            '</td><td class="r">' +
            f(r.nld) +
            '</td><td class="r">' +
            f(r.nsd) +
            '</td><td>' +
            (r.ghi ? '<span class="pill ' + (r.ghi.startsWith('Tăng') ? 'ok' : 'warn') + '">' + E(r.ghi) + '</span>' : '') +
            '</td></tr>',
        )
        .join('') +
      d.giam
        .map(
          r =>
            '<tr><td></td><td>' +
            E(r.ten) +
            '</td><td>' +
            E(r.so) +
            '</td><td></td><td></td><td></td><td></td><td><span class="pill bad">' +
            r.ghi +
            '</span></td></tr>',
        )
        .join('') +
      (d.rows.length ? '' : '<tr><td colspan="8" class="muted" style="padding:14px">Chưa có lao động đóng BH.</td></tr>') +
      '</tbody></table></div></div>' +
      '<div class="card"><h2>Đối chiếu với sổ cái</h2><table class="t"><thead><tr><th>Tài khoản</th><th class="r">Số dư cuối tháng (phải nộp)</th><th class="r">Đã nộp (tiền chi)</th></tr></thead><tbody>' +
      rec +
      '</tbody></table><p class="muted small">Số dư các tài khoản 3382, 3383, 3384, 3386 sau khi nộp tiền phải về 0. Nếu còn dư, kiểm tra bút toán trích hoặc nộp.</p></div></div>'
    );
  });

  UI.route('tncn', 'Thuế TNCN (05/KK, 05/QTT)', 'Thuế', false, () => {
    const L = KT.compute();
    const last = L.last || D.today();
    const pers = T.periodsTN(L.first || last, last);
    let key = UI.sub.tncn;
    const year = /^\d{4}$/.test(String(key)) ? +key : null;
    const per = pers.find(x => x.key === key) || pers[pers.length - 1];
    if (!per) return '<div class="notice">Chưa có dữ liệu.</div>';
    const yq = year || +per.from.slice(0, 4);
    const p = H.pitPeriod(per.from, per.to, '');
    const q = H.qtt(yq);
    const rows = [];
    const chuaGhi = [];
    T.periods('thang', per.from, per.to).forEach(x => {
      const R = H.bang(x.key).rows;
      R.forEach(r => rows.push(r));
      if (R.some(r => r.c.tong) && !KT.lg.so().has(x.key)) chuaGhi.push(x.key);
    });
    const gl = -L.bal('3335', per.to);
    const dl = T.deadlineTN(per);
    const fk = 'tncn:' + per.key;
    const tot = q.reduce(
      (s, x) => ({ tong: s.tong + x.tong, tnct: s.tnct + x.tnct, thue: s.thue + x.thue, daKT: s.daKT + x.daKT, chenh: s.chenh + x.chenh }),
      { tong: 0, tnct: 0, thue: 0, daKT: 0, chenh: 0 },
    );
    return (
      '<div class="ph"><div><h1>Thuế thu nhập cá nhân</h1><div class="sub">Khấu trừ từ tiền lương, tính theo ' +
      (T.periods && yq >= 2026 ? 'biểu thuế lũy tiến 5 bậc' : 'biểu 7 bậc') +
      ' và giảm trừ gia cảnh theo ngày hiệu lực.</div></div><span class="sp"></span><label class="f">Kỳ khai<select data-c="sub" data-k="tncn">' +
      pers.map(x => '<option value="' + x.key + '"' + (x.key === per.key ? ' selected' : '') + '>' + E(x.label) + '</option>').join('') +
      '</select></label><label class="row small" style="gap:5px"><input type="checkbox" data-c="done" data-key="' +
      fk +
      '"' +
      (S().filings['done:' + fk] ? ' checked' : '') +
      '> Đã nộp tờ khai</label></div>' +
      UI.baoBoSung(fk) +
      '<div class="grid g4"><div class="kpi"><div class="l">Tờ khai 05/KK-TNCN ' +
      E(per.label) +
      '</div><div class="v">' +
      f(p.withheld, 1) +
      '</div><div class="s">Thuế đã khấu trừ · hạn ' +
      D.fmt(dl) +
      '</div></div><div class="kpi"><div class="l">Tổng thu nhập chịu thuế</div><div class="v">' +
      f(p.income, 1) +
      '</div><div class="s">' +
      p.n +
      ' người' +
      (chuaGhi.length ? '; tháng ' + chuaGhi.map(D.chuThang).join(', ') + ' chưa ghi sổ, đang lấy theo bảng lương' : '') +
      '</div></div><div class="kpi ' +
      (Math.abs(gl - p.withheld) > 1 && !S().journal.every(l => !l.tag) ? '' : '') +
      '"><div class="l">Số dư TK 3335 cuối kỳ</div><div class="v">' +
      f(gl, 1) +
      '</div><div class="s">' +
      (Math.abs(gl - p.withheld) < 1 ? 'Khớp bảng lương' : 'Chưa nộp hoặc chưa hạch toán lương') +
      '</div></div></div>' +
      (per.from >= '2026-07-01'
        ? '<div class="card"><h2>Chỉ tiêu bổ sung mẫu 05/KK-TNCN mới (TT 89/2026)</h2><p class="muted small" style="margin:2px 0 8px">Nhập tay, chỉ in trên tờ khai, không làm đổi số thuế đã khấu trừ. Mã chỉ tiêu theo bài tổng hợp, cần đối chiếu mẫu chính thức trên HTKK hoặc eTax.</p><div class="form" style="grid-template-columns:1fr">' +
          [
            ['m26', 'Thu nhập được miễn thuế từ nhiệm vụ khoa học, công nghệ, đổi mới sáng tạo [26]'],
            ['m27', 'Thu nhập được miễn thuế của chuyên gia hỗ trợ khởi nghiệp sáng tạo [27]'],
            ['m37', 'Thu nhập được miễn của nhân lực công nghệ số chất lượng cao [37]'],
            ['t38', 'Số thuế được miễn tương ứng [38]'],
            ['m39', 'Thu nhập được miễn của nhân lực công nghệ cao làm R&D công nghệ cao, công nghệ chiến lược [39]'],
            ['t40', 'Số thuế được miễn tương ứng [40]'],
            ['t41', 'Số thuế được miễn khác [41]'],
          ]
            .map(x => '<label class="f">' + x[1] + numIn(fk, x[0], (S().filings[fk] || {})[x[0]]) + '</label>')
            .join('') +
          '</div></div>'
        : '') +
      '<div class="card flat"><div style="padding:12px 14px"><h2>Chi tiết khấu trừ trong kỳ</h2></div><div class="tw"><table class="t"><thead><tr><th>Mã</th><th>Họ tên</th><th>MST</th><th class="r">Thu nhập chịu thuế</th><th class="r">BH</th><th class="r">Giảm trừ</th><th class="r">TN tính thuế</th><th class="r">Thuế</th></tr></thead><tbody>' +
      rows
        .map(
          r =>
            '<tr><td>' +
            E(r.e.code) +
            '</td><td>' +
            E(r.e.name) +
            '</td><td>' +
            E(r.e.mst || '') +
            '</td><td class="r">' +
            f(r.c.tnct) +
            '</td><td class="r">' +
            f(r.c.bhNLD) +
            '</td><td class="r">' +
            f(r.c.giamTruGC) +
            '</td><td class="r">' +
            f(r.c.tntt) +
            '</td><td class="r">' +
            f(r.c.tncn) +
            '</td></tr>',
        )
        .join('') +
      '</tbody></table></div></div>' +
      '<div class="card flat"><div style="padding:12px 14px"><h2>Quyết toán năm ' +
      yq +
      ' (05/QTT-TNCN)</h2><div class="muted small">Tính lại theo biểu lũy tiến cả năm. Chênh lệch dương là phải nộp thêm, âm là nộp thừa. Hạn ' +
      D.fmt(D.nextWorkday(D.iso(yq + 1, 3, 31))) +
      '.</div></div><div class="tw"><table class="t"><thead><tr><th>Họ tên</th><th class="r">Tháng</th><th class="r">Tổng thu nhập</th><th class="r">TN chịu thuế</th><th class="r">BH</th><th class="r">Giảm trừ</th><th class="r">TN tính thuế</th><th class="r">Thuế cả năm</th><th class="r">Đã khấu trừ</th><th class="r">Chênh lệch</th></tr></thead><tbody>' +
      q
        .map(
          x =>
            '<tr><td>' +
            E(x.e.name) +
            '</td><td class="r">' +
            x.months +
            '</td><td class="r">' +
            f(x.tong) +
            '</td><td class="r">' +
            f(x.tnct) +
            '</td><td class="r">' +
            f(x.bh) +
            '</td><td class="r">' +
            f(x.gc) +
            '</td><td class="r">' +
            f(x.tntt) +
            '</td><td class="r">' +
            f(x.thue) +
            '</td><td class="r">' +
            f(x.daKT) +
            '</td><td class="r ' +
            (x.chenh < 0 ? 'neg' : '') +
            '">' +
            fp(x.chenh) +
            '</td></tr>',
        )
        .join('') +
      '<tr class="tot"><td>Cộng</td><td></td><td class="r">' +
      f(tot.tong) +
      '</td><td class="r">' +
      f(tot.tnct) +
      '</td><td></td><td></td><td></td><td class="r">' +
      f(tot.thue) +
      '</td><td class="r">' +
      f(tot.daKT) +
      '</td><td class="r">' +
      fp(tot.chenh) +
      '</td></tr></tbody></table></div></div>'
    );
  });

  /* ====================== BÚT TOÁN TỰ ĐỘNG ====================== */
  // bỏ những dòng tự sinh mà tháng đó đã nhập tay cùng cặp tài khoản (tránh ghi hai lần khi đã tự nhập đủ)
  const dedupMan = r => {
    if (!r || !r.lines) return r;
    const keep = A.boTrung(r.lines);
    return Object.assign({}, r, { lines: keep, skipped: r.lines.length - keep.length });
  };
  const GENS = () => GENS0().map(g => (/^(pay|dep|pre|prod)$/.test(g.id) ? Object.assign({}, g, { run: () => dedupMan(g.run()) }) : g));
  const GENS0 = () => {
    const p = UI.P();
    const ym = p.to.slice(0, 7);
    const y = +p.to.slice(0, 4);
    const vk = T.periods(S().company.kyGTGT, D.bom(ym), D.eom(ym))[0].key,
      ky = A.kyKC(ym),
      ks = A.kySX(ym),
      kp = ky.dau === ky.cuoi ? p : { from: ky.from, to: ky.to, label: ky.ten[0].toUpperCase() + ky.ten.slice(1) };
    const vp = T.periods(S().company.kyGTGT, D.bom(ym), D.eom(ym))[0];
    return [
      {
        id: 'pay',
        t: 'Lương, BHXH, thuế TNCN',
        d: 'Tính từ bảng lương và danh sách nhân viên: chi phí lương, BHXH 17,5%, BHYT 3%, BHTN 1%, KPCĐ 2%, các khoản trừ vào lương, thuế TNCN.',
        tag: A.tagOf('bl', ym),
        run: () => A.payroll(ym),
        lbl: 'tháng ' + ym.slice(5),
      },
      {
        id: 'dep',
        t: 'Khấu hao TSCĐ',
        d: 'Khấu hao đường thẳng theo danh mục TSCĐ, từ tháng kế tiếp tháng đưa vào sử dụng.',
        tag: A.tagOf('kh', ym),
        run: () => A.depreciation(ym),
      },
      {
        id: 'pre',
        t: 'Phân bổ chi phí chờ phân bổ',
        d: 'Phân bổ đều chi phí trả trước (242) theo số tháng khai báo.',
        tag: A.tagOf('pb', ym),
        run: () => A.prepaid(ym),
      },
      {
        id: 'prod',
        kp: ks,
        t: 'Kết chuyển chi phí sản xuất, dịch vụ (154 → 632)' + (ks.dau === ks.cuoi ? '' : ' – ' + ks.ten),
        d: 'Gom 621, 622, 623, 627 vào 154 theo đơn hàng (chi phí chưa gắn đơn hàng phân bổ theo chi phí trực tiếp). Đơn hàng Sản xuất giữ ở 154 đến khi nhập kho 155; đơn hàng Dịch vụ, Công trình chuyển giá vốn 632 khi có ngày hoàn thành hoặc khi ghi doanh thu có gắn mã; không gắn đơn hàng thì theo loại hình công ty.',
        tag: A.tagOf('sx', ks.key),
        run: () => A.production(ks.key),
      },
      {
        id: 'accr',
        t: 'Ghi nhận chi phí còn thiếu (trước kết chuyển)',
        d: 'Khoản phải trả đã chi tiền nhưng chưa trích chi phí (vd. đã trả lương Nợ 334 mà chưa Nợ 642 / Có 334; BHXH, KPCĐ, môn bài). Làm sau lương, trước kết chuyển 911.',
        tag: A.tagOf('dc', ym),
        run: () => A.accrue(ym),
      },
      {
        id: 'vat',
        t: (T.trucTiep(vp.to) ? 'Thuế GTGT trực tiếp ' : 'Khấu trừ thuế GTGT ') + vp.label,
        d: T.trucTiep(vp.to)
          ? 'Nợ 511 / Có 33311 theo tỷ lệ trên doanh thu của kỳ khai.'
          : 'Nợ 3331 / Có 133 theo số được khấu trừ của kỳ khai.',
        tag: A.tagOf('gtgt', vk),
        run: () => A.vatOffset(vk),
      },
      ...(/-(03|06|09)$/.test(ym)
        ? [
            {
              id: 'citq',
              t: 'Thuế TNDN tạm tính quý ' + +ym.slice(5) / 3 + '/' + y,
              d: 'Nợ 8211 / Có 3334 theo lãi lũy kế từ đầu năm, trừ phần đã ghi. Ghi trước kết chuyển.',
              tag: A.tagOf('tndnq', y + '-Q' + +ym.slice(5) / 3),
              run: () => A.citQuarter(y + '-Q' + +ym.slice(5) / 3),
            },
          ]
        : []),
      {
        id: 'close',
        t: 'Kết chuyển xác định kết quả (911) – ' + kp.label,
        kp,
        d: 'Kết chuyển doanh thu, chi phí vào 911 và lãi/lỗ vào 421. Phần đã kết chuyển (nhập tay hoặc kỳ khác) được trừ ra, chỉ kết chuyển phần còn lại nên không chồng bút toán. Làm sau cùng, sau khi đã sinh các bút toán khác.',
        tag: A.tagOf('kc', kp.from + '_' + kp.to),
        run: () => A.closing(kp.from, kp.to, kp.label.toLowerCase()),
      },
      {
        id: 'cit',
        t: 'Chi phí thuế TNDN năm ' + y,
        d: 'Nợ 8211 / Có 3334 theo số thuế TNDN quyết toán của năm.',
        tag: A.tagOf('tndn', String(y)),
        run: () => A.citExpense(y),
      },
    ];
  };
  UI.act.tdper = el => {
    const m = el.dataset.m,
      y = +m.slice(0, 4),
      mo = +m.slice(5);
    UI.per = { k: 'month', y, m: mo, q: Math.ceil(mo / 3), from: m.slice(0, 4) + '-01-01', to: D.eom(m) };
    UI.render();
  };
  const tdPick = p => {
    const J = S().journal,
      ms = [
        ...new Set(
          J.filter(l => !l.tag)
            .map(l => String(D.parse(l.ng) || '').slice(0, 7))
            .filter(Boolean),
        ),
      ].sort();
    if (!ms.length) return '';
    const cur = p.to.slice(0, 7),
      has = J.some(l => !l.tag && String(D.parse(l.ng) || '').slice(0, 7) === cur && p.from.slice(0, 7) === cur);
    const st = m => {
      const k = A.kyKC(m);
      return J.some(l => {
        const d = String(D.parse(l.ng) || '');
        return d >= k.from && d <= k.to && (String(l.no).startsWith('911') || String(l.co).startsWith('911'));
      });
    };
    return (
      '<div class="card" style="padding:10px 14px"><div class="row" style="gap:6px;flex-wrap:wrap;align-items:center"><b class="small">Chọn tháng có dữ liệu:</b>' +
      ms
        .slice(-12)
        .map(
          m =>
            '<button class="btn sm' +
            (m === cur && p.from.slice(0, 7) === cur ? ' pri' : '') +
            '" data-a="tdper" data-m="' +
            m +
            '" title="' +
            (st(m) ? 'Đã kết chuyển' : 'Chưa kết chuyển') +
            '">' +
            m.slice(5) +
            '/' +
            m.slice(0, 4) +
            (st(m) ? ' ✓' : '') +
            '</button>',
        )
        .join('') +
      '</div>' +
      (has
        ? ''
        : '<div class="notice warn small" style="margin-top:8px">Kỳ đang chọn (' +
          E(p.label) +
          ') không có nghiệp vụ nhập tay nào, nên bút toán tự động sẽ trống hoặc sinh nhầm kỳ. Bấm một tháng ở trên để chọn đúng kỳ cần chốt.</div>') +
      '</div>'
    );
  };
  /** kỳ đang chọn không có nghiệp vụ nhập tay → tự chuyển sang tháng PS đang xem, hoặc tháng gần nhất có dữ liệu (khỏi phải đổi tháng bằng tay) */
  const autoPer = () => {
    const p = UI.P(),
      J = S().journal;
    const mo = l => String(D.parse(l.ng) || '').slice(0, 7);
    if (J.some(l => !l.tag && mo(l) && mo(l) >= p.from.slice(0, 7) && mo(l) <= p.to.slice(0, 7))) return false;
    const ms = [
      ...new Set(
        J.filter(l => !l.tag)
          .map(mo)
          .filter(Boolean),
      ),
    ].sort();
    if (!ms.length) return false;
    const want = UI.ps && UI.ps.ym && ms.includes(UI.ps.ym) ? UI.ps.ym : ms[ms.length - 1];
    const y = +want.slice(0, 4),
      m = +want.slice(5);
    UI.per = { k: 'month', y, m, q: Math.ceil(m / 3), from: y + '-01-01', to: D.eom(want) };
    return want;
  };
  /** bút toán chỉ ghi ở tháng cuối năm, cuối kỳ kết chuyển thì chưa nhắc khi đang ở giữa kỳ */
  const chuaToi = (g, p) =>
    g.id === 'cit'
      ? p.to.slice(5, 7) !== '12'
      : /^(close|prod)$/.test(g.id) &&
        g.kp.to > p.to &&
        !A.hetKyKC(g.id === 'prod' ? g.kp : A.kyKC(p.to.slice(0, 7)), String(KT.compute().last).slice(0, 7));
  /** đề xuất bút toán cuối kỳ còn thiếu (chi phí → 154, khấu hao, phân bổ, lương, GTGT, kết chuyển 911) */
  const propose = () => {
    const p = UI.P();
    const out = [];
    for (const g of GENS()) {
      if (chuaToi(g, p)) continue;
      let r;
      try {
        r = g.run();
      } catch (e) {
        continue;
      }
      const n = r && r.lines ? r.lines.length : 0,
        have = A.lines(g.tag).length;
      if (n && !have) out.push({ g, n, why: 'chưa sinh' });
      else if (n && have && n !== have) out.push({ g, n, why: 'lệch so với dữ liệu hiện tại, nên sinh lại' });
    }
    return out;
  };
  /** Bảng kết chuyển từng tháng + lũy kế: mỗi dòng = một tháng từ tháng đầu có dữ liệu đến tháng hiện tại */
  KT.kcTable = () => {
    const J = S().journal,
      mo = l => String(D.parse(l.ng) || '').slice(0, 7);
    const ms0 = [
      ...new Set(
        J.filter(l => !l.tag)
          .map(mo)
          .filter(Boolean),
      ),
    ].sort();
    if (!ms0.length) return [];
    const last = [ms0[ms0.length - 1], D.today().slice(0, 7)].sort().pop(),
      het = ms0[ms0.length - 1],
      L = KT.compute(),
      rows = [],
      nho = new Map();
    let cum = 0,
      cy = '';
    const xet = ky => {
      if (nho.has(ky.key)) return nho.get(ky.key);
      let rest = 0;
      try {
        const r = A.closing(ky.from, ky.to, ky.ten),
          own = A.lines(r.tag),
          sg = ls =>
            ls
              .map(l => [l.no, l.co, Math.round(KT.num(l.st))].join('|'))
              .sort()
              .join(';');
        rest = own.length && sg(own) === sg(r.lines) ? 0 : r.lines.length;
      } catch (e) {}
      const o = {
        rest,
        has: L.lines.some(l => l.date >= ky.from && l.date <= ky.to && l.close),
        cho: ky.dau !== ky.cuoi && ky.cuoi !== het && !A.hetKyKC(ky, het),
      };
      nho.set(ky.key, o);
      return o;
    };
    for (let m = ms0[0]; m <= last; m = D.addMonths(m, 1)) {
      if (m.slice(0, 4) !== cy) {
        cy = m.slice(0, 4);
        cum = 0;
      }
      const from = D.bom(m),
        to = D.eom(m);
      const g = (a, side) => {
        const x = L.mov(a, from, to, { noClose: true });
        return side === 'C' ? x.c - x.n : x.n - x.c;
      };
      const rev = g('511', 'C') - g('521', 'D') + g('515', 'C') + g('711', 'C'),
        cost = ['632', '635', '641', '642', '811', '821'].reduce((t, a) => t + g(a, 'D'), 0),
        pl = KT.rnd(rev - cost);
      cum += pl;
      const ky = A.kyKC(m),
        k = xet(ky),
        act = KT.rnd(rev) || KT.rnd(cost),
        has = ky.dau === ky.cuoi ? k.has : L.lines.some(l => l.date >= from && l.date <= to && l.close);
      rows.push({
        m,
        rev: KT.rnd(rev),
        cost: KT.rnd(cost),
        pl,
        cum,
        ky,
        st: !act && !has ? 'trống' : !k.rest ? 'đã' : k.cho ? 'chờ' : k.has ? 'lệch' : 'chưa',
      });
    }
    return rows;
  };
  /** chọn kết chuyển theo tháng, quý hay năm; đổi là ghi lại ngay */
  UI.chonKC = () =>
    '<div class="kc39"><label>Kết chuyển 911 theo <select data-c="kykc">' +
    [
      ['thang', 'từng tháng'],
      ['quy', 'từng quý'],
      ['nam', 'cả năm'],
    ]
      .map(
        o =>
          '<option value="' + o[0] + '"' + (((S().company || {}).kyKC || 'thang') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>',
      )
      .join('') +
    '</select></label><span class="muted small">Đổi được bất cứ lúc nào. Doanh thu, chi phí, lãi lỗ trên báo cáo không đổi, chỉ khác ngày ghi bút toán.</span></div>' +
    UI.chonSX();
  UI.chg.kykc = el => {
    if (KT.readOnly) return UI.render();
    const k = el.value,
      t = { thang: 'từng tháng', quy: 'từng quý', nam: 'cả năm' }[k];
    let r;
    KT.motBuoc(() => {
      r = A.doiKyKC(k);
    }, true);
    KT.logAct('Kết chuyển 911 theo ' + t, r.moi.length, true);
    UI.render();
    UI.toast(
      'Kết chuyển theo ' +
        t +
        '. ' +
        (r.moi.length
          ? 'Đã ghi lại ' +
            r.moi.length +
            ' kỳ: ' +
            r.moi
              .slice(0, 4)
              .map(x => x.ten)
              .join(', ') +
            (r.moi.length > 4 ? '…' : '') +
            '.'
          : r.bo
            ? 'Đã bỏ ' + r.bo + ' lần kết chuyển cũ, sẽ ghi một lần khi hết kỳ.'
            : 'Áp dụng từ lần chạy bút toán tới.') +
        (S().lockedUntil && r.bo ? ' Kỳ đã khóa sổ giữ nguyên.' : ''),
    );
  };
  UI.kcCard = () => {
    const rows = KT.kcTable();
    if (!rows.length) return '';
    const f = KT.f,
      todo = rows.filter(r => r.st === 'chưa' || r.st === 'lệch').length,
      cho = rows.find(r => r.st === 'chờ');
    const pill = (s, ky) =>
      s === 'chờ'
        ? '<span class="pill">Ghi vào ' + D.fmt(ky.to) + '</span>'
        : '<span class="pill ' +
          (s === 'đã' ? 'ok' : s === 'trống' ? '' : s === 'lệch' ? 'warn' : 'bad') +
          '">' +
          { đã: 'Đã kết chuyển', trống: 'Không phát sinh', lệch: 'Có nhưng lệch', chưa: 'Chưa kết chuyển' }[s] +
          '</span>';
    const t = rows[rows.length - 1];
    return (
      '<div class="card flat"><div class="row" style="padding:10px 14px;align-items:center"><h2 style="flex:1">Kết chuyển từng tháng và lũy kế đến ' +
      t.m.slice(5) +
      '/' +
      t.m.slice(0, 4) +
      '</h2>' +
      (todo
        ? '<button class="btn sm pri" data-a="autorunall">⚙ Kết chuyển ' + todo + ' tháng còn thiếu</button>'
        : '<span class="pill ok">' + (cho ? 'Đến kỳ nào đã kết chuyển kỳ đó' : 'Tất cả các tháng đã kết chuyển') + '</span>') +
      '</div>' +
      UI.chonKC() +
      '<div class="tw"><table class="t"><thead><tr><th>Tháng</th><th class="r">Doanh thu + thu nhập</th><th class="r">Chi phí</th><th class="r">Lãi / (lỗ) tháng</th><th class="r">Lũy kế năm</th><th>Tình trạng</th></tr></thead><tbody>' +
      rows
        .map(
          r =>
            '<tr><td>' +
            r.m.slice(5) +
            '/' +
            r.m.slice(0, 4) +
            '</td><td class="r">' +
            f(r.rev) +
            '</td><td class="r">' +
            f(r.cost) +
            '</td><td class="r' +
            (r.pl < 0 ? ' neg' : '') +
            '">' +
            f(r.pl) +
            '</td><td class="r' +
            (r.cum < 0 ? ' neg' : '') +
            '">' +
            f(r.cum) +
            '</td><td>' +
            pill(r.st, r.ky) +
            '</td></tr>',
        )
        .join('') +
      '</tbody></table></div><div class="muted small" style="padding:8px 14px">' +
      ({ quy: 'Mỗi quý kết chuyển một lần vào ngày cuối quý', nam: 'Cả năm kết chuyển một lần vào ngày 31/12' }[(S().company || {}).kyKC] ||
        'Mỗi tháng kết chuyển riêng') +
      ' vào 911 rồi vào 421; “Lũy kế năm” là tổng lãi/lỗ các tháng từ đầu năm, bằng số dư 421 phát sinh trong năm sau khi kết chuyển đủ.</div></div>'
    );
  };
  UI.route('tudong', 'Bút toán tự động', 'Nhập liệu', true, () => {
    const sw = autoPer();
    const gs = GENS();
    const p = UI.P();
    const pr = propose();
    return (
      '<div class="ph"><div><h1>Bút toán tự động cuối kỳ</h1><div class="sub">Chọn kỳ ở thanh trên (tháng nên chọn tháng cần chốt). Bút toán sinh ra nằm trong sổ PS với nền xám, sinh lại bao nhiêu lần cũng thay thế bản cũ.' +
      ((S().company || {}).autoSync === '0'
        ? ' Đang tắt tự điều chỉnh: sửa sổ PS xong cần sinh lại bằng tay.'
        : ' Đã sinh rồi thì khi sửa sổ PS, các bút toán này tự điều chỉnh theo (tắt ở Công ty và hệ thống → Cách hạch toán).') +
      '</div></div><span class="sp"></span><button class="btn pri" data-a="genall">Chạy tuần tự các bút toán của tháng</button></div>' +
      (sw
        ? '<div class="notice small">Kỳ trước đó chưa có nghiệp vụ nên đã tự chuyển sang <b>' +
          E(p.label) +
          '</b> (tháng gần nhất có dữ liệu / tháng đang xem ở sổ PS). Đổi tháng ở các nút bên dưới nếu cần.</div>'
        : '') +
      (pr.length
        ? '<div class="card" style="padding:10px 14px;border-color:var(--warn)"><div class="row" style="align-items:center"><b style="flex:1">Đề xuất cho ' +
          E(p.label) +
          ': còn ' +
          pr.length +
          ' bút toán cuối kỳ chưa có hoặc lệch</b><button class="btn sm pri" data-a="genall">Chạy tất cả theo thứ tự</button></div><ul class="small" style="margin:6px 0 0 18px">' +
          pr
            .map(
              x =>
                '<li><b>' +
                E(x.g.t) +
                '</b>: ' +
                x.n +
                ' dòng, ' +
                x.why +
                ' <button class="btn sm" data-a="gen" data-id="' +
                x.g.id +
                '">Xem trước</button></li>',
            )
            .join('') +
          '</ul></div>'
        : '<div class="notice ok small">Kỳ ' + E(p.label) + ': không còn bút toán cuối kỳ nào cần đề xuất.</div>') +
      UI.kcCard() +
      tdPick(p) +
      '<div class="grid g2">' +
      gs
        .map(g => {
          const n = A.lines(g.tag).length;
          return (
            '<div class="card"><div class="row"><h2 style="flex:1">' +
            E(g.t) +
            '</h2><span class="pill ' +
            (n ? 'ok' : '') +
            '">' +
            (n ? 'Đã sinh ' + n + ' dòng' : 'Chưa sinh') +
            '</span></div><p class="muted small">' +
            E(g.d) +
            '</p><button class="btn" data-a="gen" data-id="' +
            g.id +
            '">Xem trước và áp dụng</button></div>'
          );
        })
        .join('') +
      '</div>' +
      UI.dsUngTruoc()
    );
  });
  UI.act.gen = el => {
    if (autoPer()) UI.render();
    const g = GENS().find(x => x.id === el.dataset.id);
    const r = g.run();
    r.title = g.t;
    UI.autoPrev(r);
  };
  UI.act.genall = () => {
    autoPer();
    UI.ask(
      'Sinh lần lượt: lương, khấu hao, phân bổ, ghi nhận chi phí còn thiếu, giá thành, thuế GTGT, thuế TNDN cuối quý, kết chuyển 911 cho kỳ đang chọn. Các bút toán cũ cùng kỳ sẽ được thay thế.',
      'Chạy',
      () => {
        const ids = ['pay', 'dep', 'pre', 'accr', 'prod', 'vat', 'citq', 'cit', 'close'];
        let n = 0;
        KT.motBuoc(() => {
          for (const id of ids) {
            const g = GENS().find(x => x.id === id);
            if (!g || chuaToi(g, UI.P())) continue;
            const r = g.run();
            if (id === 'accr') r.lines = r.lines.filter(l => A.uocDuoc(r.tag.slice(8), l));
            if (r.lines.length) {
              A.apply(r.tag, r.lines);
              n += r.lines.length;
            }
          }
        }, true);
        UI.toast('Đã sinh ' + n + ' dòng bút toán');
        if (UI.uocAsk) UI.uocAsk();
      },
    );
  };
})(window);
