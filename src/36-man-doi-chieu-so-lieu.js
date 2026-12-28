// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== GIAO DIỆN: đối chiếu số liệu, quy trình làm việc, tự điền Sổ PS, hoàn tác, gợi ý số hóa đơn =====
   - Màn hình “Đối chiếu số liệu” (recon.js): CĐPS, B01, B02, B03, sổ chi tiết, nguyên nhân dự đoán, đề xuất xử lý
   - Thẻ “Quy trình làm việc” đầu Tổng quan: 7 bước, mỗi bước nói rõ còn thiếu gì
   - Tự điền dòng mới ở Sổ PS (ngày, số chứng từ) theo tùy chọn
   - Thông báo có nút Hoàn tác, phím Ctrl+Z
   - Gợi ý số hóa đơn, ký hiệu hóa đơn ở Nhập nhanh */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    E = KT.esc,
    $ = UI.$,
    S = () => KT.S,
    f = KT.f;

  /* ---------- Đối chiếu số liệu ---------- */
  const reconBody = r => {
    const groups = [];
    r.checks.forEach((c, i) => {
      let g = groups.find(x => x.t === c.group);
      if (!g) groups.push((g = { t: c.group, cs: [] }));
      g.cs.push([c, i]);
    });
    return groups
      .map(
        g =>
          '<div class="card flat"><div style="padding:10px 14px;border-bottom:1px solid var(--line)"><h2>' +
          E(g.t) +
          '</h2></div><table class="t"><thead><tr><th style="width:70px">Mã</th><th>Kiểm tra</th><th class="r">Vế 1</th><th class="r">Vế 2</th><th class="r">Chênh lệch</th><th></th></tr></thead><tbody>' +
          g.cs
            .map(
              ([c, i]) =>
                '<tr><td class="mono">' +
                E(c.code) +
                '</td><td>' +
                E(c.name) +
                '</td><td class="r small" title="' +
                E(c.a.l) +
                '">' +
                f(c.a.v) +
                '</td><td class="r small" title="' +
                E(c.b.l) +
                '">' +
                f(c.b.v) +
                '</td><td class="r ' +
                (c.ok ? '' : 'neg') +
                '">' +
                (c.ok ? '0' : f(c.diff)) +
                '</td><td><span class="pill ' +
                (c.ok ? 'ok' : 'bad') +
                '">' +
                (c.ok ? 'Khớp' : 'Lệch') +
                '</span></td></tr>' +
                (c.ok
                  ? ''
                  : '<tr><td></td><td colspan="5" style="background:var(--bad-soft)"><div class="small"><b>' +
                    E(c.a.l) +
                    '</b> ' +
                    f(c.a.v) +
                    ' ≠ <b>' +
                    E(c.b.l) +
                    '</b> ' +
                    f(c.b.v) +
                    '</div>' +
                    (c.causes.length
                      ? '<ul class="small" style="margin:6px 0 6px 18px;padding:0">' +
                        c.causes.map(t => '<li>' + E(t) + '</li>').join('') +
                        '</ul>'
                      : '') +
                    UI.vetDC(c, i) +
                    '<div class="row" style="gap:6px;margin-top:4px">' +
                    c.fixes
                      .map(
                        (x, j) =>
                          '<button class="btn sm' +
                          (x.op ? ' pri' : '') +
                          '" data-a="rcfix" data-i="' +
                          i +
                          '" data-j="' +
                          j +
                          '">' +
                          E(x.t) +
                          '</button>',
                      )
                      .join('') +
                    '</div></td></tr>'),
            )
            .join('') +
          '</tbody></table></div>',
      )
      .join('');
  };
  UI.route('doichieu', 'Đối chiếu số liệu', 'Nhập liệu', true, () => {
    const p = UI.P(),
      r = (UI._rc = KT.recon(p.to, p.to.slice(0, 4) + '-01-01'));
    const n = r.checks.length,
      bad = r.bad.length;
    return (
      '<div class="ph"><div><h1>Đối chiếu số liệu</h1><div class="sub">So khớp các sổ và báo cáo với nhau: bảng cân đối phát sinh, cân đối kế toán, kết quả kinh doanh, lưu chuyển tiền tệ, sổ chi tiết công nợ, kho, TSCĐ. Số liệu từ đầu năm đến ' +
      E(D.fmt(r.to)) +
      '. Chỗ nào lệch, phần mềm nêu nguyên nhân có thể và cách xử lý.</div></div></div>' +
      '<div class="notice ' +
      (bad ? 'warn' : 'ok') +
      '"><b>' +
      (bad ? bad + ' trên ' + n + ' kiểm tra đang lệch.' : 'Cả ' + n + ' kiểm tra đều khớp.') +
      '</b> ' +
      (bad
        ? 'Sửa từ trên xuống: lệch ở bảng cân đối phát sinh thường kéo theo lệch ở bảng cân đối kế toán.'
        : 'Các sổ và báo cáo nhất quán với nhau (kết quả này không thay thế việc đối chiếu với sao kê, biên bản kiểm kê).') +
      '</div>' +
      reconBody(r)
    );
  });
  UI.act.rcfix = el => {
    const c = UI._rc && UI._rc.checks[+el.dataset.i],
      x = c && c.fixes[+el.dataset.j];
    if (!x) return;
    if (x.op) {
      const m = KT.recon.apply(x);
      UI.render();
      if (m) UI.toast(m);
    } else UI.go(x.go, x.sub);
  };

  /* thẻ tóm tắt đưa vào màn hình Kiểm tra dữ liệu */
  const chk0 = UI.routes.chk.fn;
  UI.routes.chk.fn = () => {
    let card = '';
    try {
      const r = KT.recon(),
        bad = r.bad;
      card =
        '<div class="card"><div class="row" style="align-items:center"><div style="flex:1"><h2>Đối chiếu số liệu giữa các sổ và báo cáo</h2><div class="muted small">' +
        (bad.length
          ? '<b class="neg">' +
            bad.length +
            ' mục lệch</b>: ' +
            E(
              bad
                .slice(0, 3)
                .map(c => c.code + ' ' + c.name.replace(/:.*/, ''))
                .join('; '),
            ) +
            (bad.length > 3 ? '…' : '')
          : 'Cân đối phát sinh, cân đối kế toán, kết quả kinh doanh, sổ chi tiết đều khớp.') +
        '</div></div><button class="btn' +
        (bad.length ? ' pri' : '') +
        '" data-a="go" data-id="doichieu">Mở đối chiếu</button></div></div>';
    } catch (e) {}
    const h = chk0();
    const k = h.indexOf('<div class="tabs">');
    return k > 0 ? h.slice(0, k) + card + h.slice(k) : card + h;
  };

  /* ---------- Quy trình làm việc (Tổng quan) ---------- */
  KT.setup = () => {
    const s = S(),
      c = s.company,
      J = s.journal,
      steps = [];
    const miss = [
      ['name', 'tên'],
      ['mst', 'mã số thuế'],
      ['address', 'địa chỉ'],
      ['giamDoc', 'người đại diện'],
      ['ktt', 'kế toán trưởng / người lập'],
      ['coQuanThue', 'cơ quan thuế'],
      ['fyStart', 'ngày bắt đầu năm tài chính'],
      ['kyGTGT', 'kỳ kê khai GTGT'],
      ['ppGTGT', 'phương pháp tính GTGT'],
      ['phuongPhapGia', 'phương pháp giá xuất kho'],
    ]
      .filter(x => !String(c[x[0]] == null ? '' : c[x[0]]).trim())
      .map(x => x[1]);
    steps.push({
      t: '1. Thông tin công ty',
      ok: !miss.length,
      d: miss.length
        ? 'Còn thiếu: ' + miss.join(', ') + '. Các mục này đi vào tờ khai, chứng từ và sổ in.'
        : 'Đủ thông tin bắt buộc của tờ khai và sổ.',
      go: 'ht',
    });
    const kh = s.partners.filter(p => p.type === 'KH').length,
      ncc = s.partners.filter(p => p.type === 'NCC').length,
      nv = s.employees.length;
    steps.push({
      t: '2. Danh mục',
      ok: kh + ncc > 0,
      d:
        kh + ncc
          ? kh +
            ' khách hàng, ' +
            ncc +
            ' nhà cung cấp, ' +
            s.items.length +
            ' hàng hóa, ' +
            nv +
            ' nhân viên, ' +
            ((s.payScale && s.payScale.length) || 0) +
            ' thang lương.'
          : 'Chưa có khách hàng, nhà cung cấp. Có thể bỏ qua, phần mềm sẽ đề xuất tạo khi nhập chứng từ.',
      go: 'dm_dt',
    });
    let o = 0;
    try {
      const r = KT.recon();
      const c1 = r.checks.find(x => x.code === 'R01');
      o = c1 && !c1.ok ? 1 : 0;
    } catch (e) {}
    steps.push({
      t: '3. Số dư đầu kỳ',
      ok: s.opening.some(x => KT.num(x.no) || KT.num(x.co)) && !o,
      d: !s.opening.length
        ? 'Chưa có. Công ty mới thành lập thì bỏ qua; đang hoạt động thì nhập theo bảng cân đối kỳ trước (tiền, công nợ, hàng, TSCĐ, thuế GTGT được khấu trừ, vốn).'
        : o
          ? 'Tổng dư Nợ khác tổng dư Có: xem Đối chiếu số liệu mục R01.'
          : 'Đã nhập và cân.',
      go: 'dm_dk',
    });
    steps.push({
      t: '4. Nhập chứng từ',
      ok: J.length > 0,
      d: J.length
        ? J.length + ' dòng PS. Hóa đơn, phiếu thu chi dùng Nhập nhanh; nghiệp vụ khác và dán từ Excel dùng Sổ PS.'
        : 'Chưa có chứng từ. Bắt đầu bằng Nhập nhanh hoặc dán từ Excel.',
      go: J.length ? 'ps' : 'nn',
    });
    let ne = 0,
      nw = 0;
    try {
      const L = KT.compute();
      const a = L.issues.concat(KT.audit()).filter(i => !/^R/.test(i.code));
      ne = a.filter(i => i.sev === 'err').length;
      nw = a.filter(i => i.sev === 'warn').length;
    } catch (e) {}
    steps.push({
      t: '5. Kiểm tra dữ liệu',
      ok: J.length > 0 && !ne,
      d: ne
        ? ne + ' lỗi cần sửa' + (nw ? ', ' + nw + ' cảnh báo' : '') + '.'
        : nw
          ? 'Không có lỗi; ' + nw + ' cảnh báo cần xem.'
          : 'Không có lỗi hoặc cảnh báo.',
      go: 'chk',
    });
    let rb = 0;
    try {
      rb = KT.recon().bad.length;
    } catch (e) {}
    steps.push({
      t: '6. Đối chiếu số liệu',
      ok: J.length > 0 && !rb,
      d: rb ? rb + ' mục lệch giữa sổ và báo cáo.' : 'Bảng cân đối phát sinh, B01, B02, B03, sổ chi tiết khớp nhau.',
      go: 'doichieu',
    });
    steps.push({
      t: '7. Báo cáo, tờ khai, nộp',
      ok: Object.keys(s.filings || {}).some(k => /^done:/.test(k)),
      d: 'Bút toán tự động (khấu hao, lương, kết chuyển theo tháng, quý, năm) → Báo cáo tài chính → Tờ khai → Nghĩa vụ với cơ quan nhà nước.',
      go: 'tudong',
    });
    return steps;
  };
  const dash0 = UI.routes.dash.fn;
  let moTam = null; // trình duyệt chặn bộ nhớ cục bộ thì chỉ nhớ trong lần mở này
  const wfOpen = () => {
    try {
      const v = localStorage.getItem('ktps_wf');
      return v ? v !== '0' : KT.setup().filter(x => x.ok).length < 5;
    } catch (e) {
      return moTam !== false;
    }
  };
  UI.act.wftoggle = () => {
    try {
      localStorage.setItem('ktps_wf', wfOpen() ? '0' : '1');
    } catch (e) {
      moTam = !wfOpen();
    }
    UI.render();
  };
  UI.routes.dash.fn = () => {
    const st = KT.setup(),
      done = st.filter(x => x.ok).length,
      nxt = st.find(x => !x.ok),
      open = wfOpen();
    const fresh = !S().journal.length
      ? '<button class="btn sm" data-a="starter" title="Thang lương đề xuất, chủ sở hữu, bút toán góp vốn, việc cần làm tháng đầu">Công ty mới thành lập: khởi tạo nhanh</button>'
      : '';
    const head =
      '<div class="row" style="align-items:center;gap:8px"><h2 style="flex:1">Quy trình làm việc <span class="muted small" style="font-weight:400">' +
      done +
      '/' +
      st.length +
      ' bước xong' +
      (!open && nxt ? ' · tiếp theo: ' + E(nxt.t.replace(/^\d+\. /, '')) : '') +
      '</span></h2>' +
      fresh +
      (!open && nxt ? '<button class="btn sm" data-a="go" data-id="' + nxt.go + '">Mở</button>' : '') +
      '<button class="btn sm" data-a="wftoggle" aria-expanded="' +
      open +
      '">' +
      (open ? 'Thu gọn ▴' : 'Mở rộng ▾') +
      '</button></div>';
    const card =
      '<div class="card">' +
      head +
      (open
        ? '<div style="display:grid;gap:6px;margin-top:8px">' +
          st
            .map(
              x =>
                '<div class="row" style="gap:8px;align-items:flex-start"><span class="pill ' +
                (x.ok ? 'ok' : 'warn') +
                '" style="min-width:56px;text-align:center">' +
                (x.ok ? 'Xong' : 'Cần làm') +
                '</span><div style="flex:1"><b>' +
                E(x.t) +
                '</b><div class="muted small">' +
                E(x.d) +
                '</div></div><button class="btn sm" data-a="go" data-id="' +
                x.go +
                '">Mở</button></div>',
            )
            .join('') +
          '</div>'
        : '<div class="wfc24">' +
          st
            .map(
              x =>
                '<button data-a="go" data-id="' +
                x.go +
                '" class="' +
                (x.ok ? 'xong' : 'can') +
                '" title="' +
                E(x.d) +
                '"><i>' +
                (x.ok ? '✓' : '!') +
                '</i>' +
                E(x.t.replace(/^\d+\. /, '')) +
                '</button>',
            )
            .join('') +
          '</div>') +
      '</div>';
    return dash0().replace(/(<div class="ph">[^]*?<\/div><\/div>)/, '$1' + card);
  };

  /* ---------- Tự điền dòng mới ở Sổ PS ---------- */
  const NG = [
      ['same', 'Ngày giống dòng trước'],
      ['next', 'Ngày tăng 1 ngày'],
      ['today', 'Ngày hôm nay'],
      ['blank', 'Ngày để trống'],
    ],
    CT = [
      ['same', 'Số CT giống dòng trước'],
      ['next', 'Số CT tăng 1 (/001 → /002)'],
      ['blank', 'Số CT để trống'],
    ];
  KT.psFill = () => Object.assign({ ng: 'same', ct: 'same' }, S().company.psFill || {});
  const bump = ct => {
    const m = /^(.*?)(\d+)$/.exec(String(ct || ''));
    return m ? m[1] + String(+m[2] + 1).padStart(m[2].length, '0') : ct;
  };
  UI.psFillHtml = () => {
    const c = KT.psFill();
    return (
      '<span class="small muted" style="display:inline-flex;gap:4px;align-items:center" title="Cách điền sẵn ngày và số chứng từ khi bấm + Dòng trống">Dòng mới: <select data-c="psfill" data-k="ng">' +
      NG.map(o => '<option value="' + o[0] + '"' + (c.ng === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') +
      '</select><select data-c="psfill" data-k="ct">' +
      CT.map(o => '<option value="' + o[0] + '"' + (c.ct === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') +
      '</select></span>'
    );
  };
  UI.chg.psfill = el => {
    S().company.psFill = Object.assign(KT.psFill(), { [el.dataset.k]: el.value });
    KT.touch(true);
    UI.render();
  };
  UI.act.psadd = () => {
    const J = S().journal,
      l = J[J.length - 1] || {},
      c = KT.psFill();
    KT.snapshot();
    const ng =
      c.ng === 'blank'
        ? ''
        : c.ng === 'today'
          ? D.today()
          : c.ng === 'next' && l.ng
            ? D.addDays(D.parse(l.ng) || l.ng, 1)
            : l.ng || D.today();
    const ct = c.ct === 'blank' ? '' : c.ct === 'next' ? bump(l.ct) : l.ct || '';
    J.push({ id: KT.newId(), ct, ng, dg: '', no: '', co: '', st: '' });
    KT.touch(true);
    UI.ps.page = null;
    UI.ps.cot = null;
    UI.render();
    const r = $('#psb tr:last-child [data-k="dg"]');
    if (r) r.focus();
  };

  /* ---------- Hoàn tác: thông báo có nút, Ctrl+Z ---------- */
  const snap0 = KT.snapshot;
  KT.snapshot = function () {
    KT._snapAt = Date.now();
    return snap0.apply(this, arguments);
  };
  let tt;
  UI.toast = KT.lop(m => {
    let t = $('.toast');
    if (!t) {
      t = document.createElement('div');
      t.className = 'toast';
      t.setAttribute('role', 'status');
      document.body.appendChild(t);
    }
    const can = KT.canUndo() && Date.now() - (KT._snapAt || 0) < 2500;
    t.innerHTML =
      '<span>' +
      E(m) +
      '</span>' +
      (can ? ' <button class="btn sm" data-a="undo" style="margin-left:10px">↶ Hoàn tác</button>' : '') +
      ' <button class="btn sm" data-a="toastx" aria-label="Đóng thông báo" title="Đóng" style="margin-left:6px;padding:0 7px">✕</button>';
    clearTimeout(tt);
    tt = setTimeout(() => t.remove(), can ? 7000 : 3200);
  });
  UI.act.toastx = () => {
    const t = $('.toast');
    if (t) t.remove();
  };
  document.addEventListener('keydown', e => {
    if (!(e.ctrlKey || e.metaKey) || e.shiftKey || (e.key !== 'z' && e.key !== 'Z')) return;
    const t = e.target;
    if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
    e.preventDefault();
    UI.act.undo();
  });

  /* ---------- Gợi ý số hóa đơn, ký hiệu ---------- */
  /** hóa đơn đầu ra: số kế tiếp theo ký hiệu dùng gần nhất; hóa đơn đầu vào: ký hiệu gần nhất của nhà cung cấp */
  const dongMua = KT.nho(() => S().journal.filter(l => l.hd && /^(133|15|21|24|6)/.test(l.no) && /^(11|331|141|338)/.test(l.co)));
  /** đối tượng → dòng mua có hóa đơn gần nhất */
  const khMua = KT.nho(() => {
    const m = new Map();
    dongMua().forEach(l =>
      new Set([l.dt, l.dn, l.dc]).forEach(d => {
        if (d && (!m.has(d) || l.ng > m.get(d).ng)) m.set(d, l);
      }),
    );
    return m;
  });
  /** số kế tiếp của dãy hóa đơn bán ra đang dùng */
  const banKe = KT.nho(() => {
    const own = S().journal.filter(l => l.hd && /^(511|3331|33311|711)/.test(l.co) && /^\d+$/.test(String(l.hd).trim()));
    if (!own.length) return { hd: '', kh: '' };
    const kh = own.reduce((a, l) => (l.ng > a.ng ? l : a)).kh || '',
      same = own.filter(l => (l.kh || '') === kh);
    return { hd: String(same.reduce((m, l) => Math.max(m, +l.hd), 0) + 1).padStart(String(same[0].hd).length, '0'), kh };
  });
  KT.invSuggest = (loai, dt) => {
    if (loai === 'BAN') return banKe();
    const x = dt ? khMua().get(dt) : null;
    return { hd: '', kh: x ? x.kh || '' : '' };
  };
  UI.invHint = n => {
    const sg = KT.invSuggest(n.loai, n.dt);
    const dup = n.hd
      ? S().journal.find(
          l =>
            l.hd === n.hd &&
            (l.kh || '') === (n.kh || '') &&
            l.hd &&
            (n.loai === 'BAN' ? /^(511|3331|33311|711)/.test(l.co) : /^(133|15|21|24|6)/.test(l.no)),
        )
      : null;
    const msg = [];
    if (n.loai === 'BAN' && sg.hd)
      msg.push('Số hóa đơn kế tiếp: <b>' + E(sg.hd) + '</b>' + (sg.kh ? ', ký hiệu <b>' + E(sg.kh) + '</b>' : ''));
    if (n.loai === 'MUA' && sg.kh) msg.push('Nhà cung cấp này lần trước dùng ký hiệu <b>' + E(sg.kh) + '</b>');
    if (dup)
      msg.push(
        '<b class="neg">Số hóa đơn ' +
          E(n.hd) +
          (n.kh ? ' ký hiệu ' + E(n.kh) : '') +
          ' đã có ở chứng từ ' +
          E(dup.ct) +
          '</b> – kiểm tra trùng.',
      );
    if (!msg.length)
      return '<div class="muted small" style="grid-column:1/-1">Số hóa đơn, ký hiệu, ngày hóa đơn lấy từ hóa đơn điện tử. Chưa có hóa đơn: để trống, sau bổ sung ở Quản lý hóa đơn.</div>';
    return (
      '<div class="notice small" style="grid-column:1/-1">' +
      msg.join(' · ') +
      ((sg.hd || sg.kh) && !(n.hd && n.kh) ? ' <button class="btn sm" data-a="nnsug">Dùng gợi ý</button>' : '') +
      '</div>'
    );
  };
  UI.act.nnsug = () => {
    const n = UI.nn,
      sg = KT.invSuggest(n.loai, n.dt);
    if (!n.hd && sg.hd) n.hd = sg.hd;
    if (!n.kh && sg.kh) n.kh = sg.kh;
    if (!n.nhd) n.nhd = n.ng;
    UI.render();
  };
})(window);
