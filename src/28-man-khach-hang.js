// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== GIAO DIỆN: khách hàng – nhà cung cấp, mẫu chứng từ in, hướng dẫn, thiết kế & luồng dữ liệu ===== */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    E = KT.esc,
    S = () => KT.S,
    F = KT.f;

  /* ---------- Khách hàng & nhà cung cấp ---------- */
  const khP = o => {
    if (!o.pk || o.pk === 'global') return UI.P();
    const last = KT.compute().last || D.today(),
      y = o.y || +last.slice(0, 4),
      m = o.m || +last.slice(5, 7);
    return KT.period(
      o.pk === 'custom'
        ? { k: 'custom', from: o.from || last.slice(0, 4) + '-01-01', to: o.to || last }
        : { k: o.pk, y, m, q: o.pq || Math.ceil(m / 3) },
    );
  };
  UI.khP = khP;
  const khBar = (o, p, key) => {
    key = key || 'kh';
    const last = KT.compute().last || D.today(),
      y = o.y || +last.slice(0, 4),
      m = o.m || +last.slice(5, 7),
      q = o.pq || Math.ceil(m / 3);
    const sel = (k, arr, v) =>
      '<select data-c="khper" data-o="' +
      key +
      '" data-k="' +
      k +
      '">' +
      arr.map(a => '<option value="' + a[0] + '"' + (String(v) === String(a[0]) ? ' selected' : '') + '>' + a[1] + '</option>').join('') +
      '</select>';
    const yrs = [];
    for (let i = +last.slice(0, 4) - 4; i <= +last.slice(0, 4) + 1; i++) yrs.push([i, i]);
    return (
      '<div class="card"><div class="row"><b>Kỳ thống kê</b>' +
      sel(
        'pk',
        [
          ['global', 'Theo kỳ trên thanh (' + UI.P().label + ')'],
          ['month', 'Tháng'],
          ['quarter', 'Quý'],
          ['year', 'Năm'],
          ['custom', 'Tùy chọn'],
        ],
        o.pk,
      ) +
      (o.pk === 'month'
        ? sel(
            'm',
            Array.from({ length: 12 }, (_, i) => [i + 1, 'Tháng ' + (i + 1)]),
            m,
          )
        : '') +
      (o.pk === 'quarter'
        ? sel(
            'pq',
            [1, 2, 3, 4].map(i => [i, 'Quý ' + i]),
            q,
          )
        : '') +
      (['month', 'quarter', 'year'].includes(o.pk) ? sel('y', yrs, y) : '') +
      (o.pk === 'custom'
        ? '<input type="date" data-c="khper" data-o="' +
          key +
          '" data-k="from" value="' +
          E(p.from) +
          '"> đến <input type="date" data-c="khper" data-o="' +
          key +
          '" data-k="to" value="' +
          E(p.to) +
          '">'
        : '') +
      '<span class="muted small">' +
      E(p.label) +
      ' · ' +
      D.fmt(p.from) +
      ' – ' +
      D.fmt(p.to) +
      '</span></div></div>'
    );
  };
  UI.khBar = khBar;
  UI.chg.khper = el => {
    const o = (UI.sub[el.dataset.o || 'kh'] = UI.sub[el.dataset.o || 'kh'] || {}),
      k = el.dataset.k;
    o[k] = ['y', 'm', 'pq'].includes(k) ? +el.value : el.value;
    if (k === 'm') o.pq = Math.ceil(o.m / 3);
    if (k === 'pq') o.m = o.pq * 3 - 2;
    UI.render();
  };
  UI.act.khdcall = el => {
    const p = khP(UI.sub.kh || {});
    const html = KT.dmdoc.doichieuAll(el.dataset.k, p.from, p.to);
    if (!html) {
      UI.toast('Không có đối tượng nào có công nợ trong kỳ này');
      return;
    }
    const nm = 'Biên bản đối chiếu công nợ ' + (el.dataset.k === '131' ? 'phải thu' : 'phải trả');
    UI.preview(nm, html, { name: 'doi-chieu-cong-no-tk' + el.dataset.k, excel: () => UI.xlsDirect('doi-chieu-cong-no', nm, html) });
  };

  UI.route('kh', 'Khách hàng & nhà cung cấp', 'Danh mục', true, () => {
    const o = (UI.sub.kh = Object.assign({ t: 'all', q: '', pk: 'global' }, UI.sub.kh));
    const p = khP(o);
    const L = KT.compute();
    const q = o.q.toLowerCase();
    const list = S().partners.filter(
      x => (o.t === 'all' || x.type === o.t) && (!q || (x.code + ' ' + x.name + ' ' + (x.mst || '')).toLowerCase().includes(q)),
    );
    const d0 = D.addDays(p.from, -1);
    const rows = list.map(x => {
      const a = L.bal('131', p.to, { dt: x.code }),
        b = L.bal('331', p.to, { dt: x.code }),
        a0 = L.bal('131', d0, { dt: x.code }),
        b0 = L.bal('331', d0, { dt: x.code });
      const m1 = L.mov('131', p.from, p.to, { dt: x.code, noClose: true }),
        m2 = L.mov('331', p.from, p.to, { dt: x.code, noClose: true });
      return { x, a, b, a0, b0, ps: m1.n + m1.c + m2.n + m2.c, doanhso: m1.n, thu: m1.c, mua: m2.c, tra: m2.n };
    });
    const rec = rows.reduce((s, r) => s + Math.max(r.a, 0), 0),
      pay = rows.reduce((s, r) => s + Math.max(-r.b, 0), 0);
    const typ = { KH: 'Khách hàng', NCC: 'Nhà cung cấp', CSH: 'Chủ sở hữu', KHAC: 'Khác' };
    const N = (v, neg) => (v ? F(neg ? -v : v) : '');
    const act = r =>
      r.a || r.b || r.a0 || r.b0 || r.doanhso || r.thu || r.mua || r.tra
        ? '<button class="btn sm' +
          (o.open === r.x.code ? ' pri' : '') +
          '" data-a="khopen" data-k="' +
          E(r.x.code) +
          '">' +
          (o.open === r.x.code ? 'Đang xem' : 'Xem chi tiết') +
          '</button> <button class="btn sm" data-a="khdc" data-k="' +
          E(r.x.code) +
          '" title="Biên bản đối chiếu công nợ theo mẫu, gửi đối tác xác nhận">Biên bản đối chiếu</button>'
        : '';
    const body = rows
      .map(
        r =>
          '<tr><td>' +
          E(r.x.code) +
          '</td><td>' +
          E(r.x.name) +
          '</td><td>' +
          E(typ[r.x.type] || r.x.type) +
          '</td><td>' +
          E(r.x.mst || '') +
          (r.x.mst ? '' : '<span class="pill warn">thiếu MST</span>') +
          '</td><td class="r">' +
          N(r.a0) +
          '</td><td class="r">' +
          N(r.doanhso) +
          '</td><td class="r">' +
          N(r.thu) +
          '</td><td class="r">' +
          N(r.a) +
          '</td><td class="r">' +
          N(r.b0, 1) +
          '</td><td class="r">' +
          N(r.mua) +
          '</td><td class="r">' +
          N(r.tra) +
          '</td><td class="r">' +
          N(r.b, 1) +
          '</td><td>' +
          act(r) +
          '</td></tr>',
      )
      .join('');
    const sm = k => rows.reduce((s, r) => s + (r[k] || 0), 0),
      smp = k => rows.reduce((s, r) => s + Math.max(r[k], 0), 0),
      smn = k => rows.reduce((s, r) => s + Math.max(-r[k], 0), 0);
    const tot = rows.length
      ? '<tr class="tot"><td colspan="4">TỔNG CỘNG (' +
        rows.length +
        ' đối tượng)</td><td class="r">' +
        F(smp('a0')) +
        '</td><td class="r">' +
        F(sm('doanhso')) +
        '</td><td class="r">' +
        F(sm('thu')) +
        '</td><td class="r">' +
        F(smp('a')) +
        '</td><td class="r">' +
        F(smn('b0')) +
        '</td><td class="r">' +
        F(sm('mua')) +
        '</td><td class="r">' +
        F(sm('tra')) +
        '</td><td class="r">' +
        F(smn('b')) +
        '</td><td></td></tr>'
      : '';
    const tabs = [
      ['all', 'Tất cả'],
      ['KH', 'Khách hàng'],
      ['NCC', 'Nhà cung cấp'],
      ['CSH', 'Chủ sở hữu'],
      ['KHAC', 'Khác'],
    ]
      .map(t => '<button class="' + (o.t === t[0] ? 'on' : '') + '" data-a="khtab" data-k="' + t[0] + '">' + t[1] + '</button>')
      .join('');
    return (
      '<div class="ph"><div><h1>Khách hàng và nhà cung cấp</h1><div class="sub">Danh sách đối tượng, công nợ ' +
      E(p.label) +
      '. Thêm hoặc sửa tại Danh mục, mục Đối tượng; hoặc nhập mã mới ở sổ PS rồi bổ sung thông tin tại đây.</div></div><span class="sp"></span><button class="btn" data-a="go" data-id="dm_dt">Sửa danh mục đối tượng</button><button class="btn" data-a="khdcall" data-k="131" title="Mỗi khách hàng có công nợ một biên bản, một trang">Biên bản đối chiếu: tất cả khách hàng</button><button class="btn" data-a="khdcall" data-k="331">Biên bản đối chiếu: tất cả NCC</button><button class="btn" data-a="khxls">In, xuất Excel bảng tổng hợp</button></div>' +
      '<div class="grid g3"><div class="kpi"><span>Phải thu khách hàng</span><b>' +
      F(rec) +
      '</b></div><div class="kpi"><span>Phải trả nhà cung cấp</span><b>' +
      F(pay) +
      '</b></div><div class="kpi"><span>Số đối tượng</span><b>' +
      list.length +
      '</b></div></div>' +
      khBar(o, p) +
      '<div class="card"><div class="row"><div class="tabs">' +
      tabs +
      '</div><input data-i="khq" placeholder="Tìm mã, tên, mã số thuế" value="' +
      E(o.q) +
      '" size="26"></div><div class="tw" style="margin-top:8px"><table class="t"><thead><tr><th rowspan="2">Mã</th><th rowspan="2">Tên</th><th rowspan="2">Loại</th><th rowspan="2">MST</th><th colspan="4" class="c">Phải thu khách hàng (131)</th><th colspan="4" class="c">Phải trả người bán (331)</th><th rowspan="2"></th></tr><tr><th class="r">Đầu kỳ</th><th class="r">Bán ra (Nợ)</th><th class="r">Đã thu (Có)</th><th class="r">Cuối kỳ</th><th class="r">Đầu kỳ</th><th class="r">Mua vào (Có)</th><th class="r">Đã trả (Nợ)</th><th class="r">Cuối kỳ</th></tr></thead><tbody>' +
      (body || '<tr><td colspan="13" class="muted">Chưa có đối tượng nào</td></tr>') +
      tot +
      '</tbody></table></div></div>' +
      khLedger(o, p) +
      '<div class="notice small">Công nợ lấy từ sổ PS theo mã đối tượng ở cột Mã KH/NCC. Muốn xem tuổi nợ chọn Sổ sách, mục Phân tích tuổi nợ.</div>'
    );
  });
  const khLedger = (o, p) => {
    if (!o.open) return '';
    const M = KT.dmdoc,
      tks = M.tkOf(o.open, p.from, p.to);
    const pt = S().partners.find(x => x.code === o.open) || { code: o.open, name: o.open };
    const sd = v => (v === 0 ? '0' : F(Math.abs(v)) + (v > 0 ? ' Nợ' : ' Có'));
    const one = tk => {
      const g = M.ledger(o.open, tk, p.from, p.to);
      const ar = tk === '131';
      const body = g.rows
        .map(
          (r, i) =>
            '<tr><td class="c">' +
            (i + 1) +
            '</td><td class="c">' +
            (r.d ? E(D.fmt(r.d)) : '<span class="pill warn">thiếu ngày</span>') +
            '</td><td>' +
            (r.ct ? E(r.ct) : '<span class="pill warn" title="Dòng chưa có số chứng từ, xem Kiểm tra dữ liệu W32">thiếu số CT</span>') +
            '</td><td>' +
            E(r.hd) +
            '</td><td>' +
            E(r.dg) +
            '</td><td class="r">' +
            (r.n ? F(r.n) : '') +
            '</td><td class="r">' +
            (r.c ? F(r.c) : '') +
            '</td><td class="r">' +
            sd(r.r) +
            '</td></tr>',
        )
        .join('');
      return (
        '<h3 style="margin:10px 0 4px">TK ' +
        tk +
        ' · ' +
        (ar ? 'Phải thu khách hàng' : 'Phải trả người bán') +
        (g.bad ? ' <span class="pill warn">' + g.bad + ' dòng thiếu ngày/số CT</span>' : '') +
        '</h3><div class="tw"><table class="t"><thead><tr><th class="c">STT</th><th class="c">Ngày</th><th>Số CT</th><th>Hóa đơn</th><th>Diễn giải</th><th class="r">' +
        (ar ? 'Tăng phải thu (Nợ)' : 'Giảm phải trả (Nợ)') +
        '</th><th class="r">' +
        (ar ? 'Giảm phải thu (Có)' : 'Tăng phải trả (Có)') +
        '</th><th class="r">Số dư</th></tr></thead><tbody><tr><td colspan="7"><b>Số dư đầu kỳ ' +
        E(D.fmt(D.addDays(p.from, -1))) +
        '</b></td><td class="r"><b>' +
        sd(g.op) +
        '</b></td></tr>' +
        (body || '<tr><td colspan="8" class="muted">Không có phát sinh trong kỳ</td></tr>') +
        '<tr><td colspan="5"><b>Cộng phát sinh · Số dư cuối kỳ ' +
        E(D.fmt(p.to)) +
        '</b></td><td class="r"><b>' +
        F(g.tn) +
        '</b></td><td class="r"><b>' +
        F(g.tc) +
        '</b></td><td class="r"><b>' +
        sd(g.cl) +
        '</b></td></tr></tbody></table></div>'
      );
    };
    return (
      '<div class="card"><div class="row"><h2 style="margin:0">Chi tiết công nợ: ' +
      E(pt.code + ' – ' + (pt.name || '')) +
      '</h2><span class="sp"></span><button class="btn sm" data-a="khdc" data-k="' +
      E(o.open) +
      '">Biên bản đối chiếu (in)</button><button class="btn sm" data-a="khopen" data-k="">Đóng</button></div><div class="muted small">Kỳ ' +
      E(p.label) +
      '. Đây là sổ chi tiết nội bộ (mẫu S31-DN), lấy từ sổ PS. Gửi đối tác xác nhận thì dùng nút Biên bản đối chiếu (có số dư đầu kỳ, từng chứng từ, số dư cuối kỳ, chữ ký hai bên).</div>' +
      (tks.length ? tks.map(one).join('') : '<p class="muted">Không có số dư hoặc phát sinh công nợ trong kỳ.</p>') +
      '</div>'
    );
  };
  UI.act.khopen = el => {
    UI.sub.kh.open = el.dataset.k && UI.sub.kh.open !== el.dataset.k ? el.dataset.k : '';
    UI.render();
  };
  UI.act.khdc = el => {
    const p = khP(UI.sub.kh || {});
    UI.preview('Biên bản đối chiếu công nợ ' + el.dataset.k, KT.dmdoc.doichieu(el.dataset.k, p.from, p.to), {
      name: 'doi-chieu-' + el.dataset.k,
    });
  };
  UI.act.khtab = el => {
    UI.sub.kh.t = el.dataset.k;
    UI.render();
  };
  UI.chg.khq = el => {
    UI.sub.kh.q = el.value;
    UI.render();
  };
  UI.act.khxls = () => {
    const o = UI.sub.kh || {},
      p = khP(o),
      html = KT.dmdoc.congNo(p, o.t);
    UI.preview('Bảng tổng hợp công nợ ' + p.label, html, {
      name: 'tong-hop-cong-no',
      excel: () => UI.xlsDirect('tong-hop-cong-no', 'Bảng tổng hợp công nợ ' + p.label, html),
    });
  };

  /* ---------- Mẫu chứng từ in từ sổ PS ---------- */
  const FORMS = {
    thu: ['01-TT', 'PHIẾU THU'],
    chi: ['02-TT', 'PHIẾU CHI'],
    nhap: ['01-VT', 'PHIẾU NHẬP KHO'],
    xuat: ['02-VT', 'PHIẾU XUẤT KHO'],
    chung: ['', 'CHỨNG TỪ KẾ TOÁN'],
  };
  const grp = a => /^(152|153|155|156|157|158)/.test(a);
  const kindOf = v => {
    const ls = v.lines;
    if (ls.some(l => /^111/.test(l.no) && !/^11[12]/.test(l.co))) return 'thu';
    if (ls.some(l => /^111/.test(l.co) && !/^11[12]/.test(l.no))) return 'chi';
    if (ls.some(l => grp(l.no) && l.vt && l.sl > 0 && !grp(l.co))) return 'nhap';
    if (ls.some(l => grp(l.co) && l.vt && l.sl > 0 && !grp(l.no))) return 'xuat';
    return 'chung';
  };
  const voucherHtml = (v, kind) => {
    const c = S().company,
      f = FORMS[kind];
    const d = v.date.split('-');
    const x = KT.du.phieu(v),
      pn = x.ten;
    const total = v.lines.reduce((s, l) => s + (l.amt || 0), 0);
    const cashAmt =
      kind === 'thu'
        ? v.lines.filter(l => /^111/.test(l.no)).reduce((s, l) => s + l.amt, 0)
        : kind === 'chi'
          ? v.lines.filter(l => /^111/.test(l.co)).reduce((s, l) => s + l.amt, 0)
          : total;
    const trong = t => E(t) || '.'.repeat(60); // thiếu thì để dòng chấm viết tay
    const sign = (ts, n) => '<div><b>' + ts + '</b><br><i>(Ký, họ tên)</i><br><br><br>' + E(n || '') + '</div>';
    const head =
      '<div style="display:flex;justify-content:space-between;gap:16px"><div><b>' +
      E(c.name || 'Tên đơn vị') +
      '</b><br>' +
      E(c.address || '') +
      (c.mst ? '<br>MST: ' + E(c.mst) : '') +
      '</div><div style="text-align:center">' +
      (f[0] ? '<b>Mẫu số ' + f[0] + '</b><br>' : '') +
      '<i>(Ban hành theo Thông tư 99/2025/TT-BTC)</i></div></div>';
    const title =
      '<div style="text-align:center;margin:14px 0"><h2 style="font-size:20px;margin:0">' +
      f[1] +
      '</h2><i>Ngày ' +
      d[2] +
      ' tháng ' +
      d[1] +
      ' năm ' +
      d[0] +
      '</i><br>Số: <b>' +
      E(v.key) +
      '</b></div>';
    const tkRows =
      '<table style="width:100%;border-collapse:collapse;margin-top:8px"><tr><th style="border:1px solid #000;padding:4px">Diễn giải</th><th style="border:1px solid #000;padding:4px">TK Nợ</th><th style="border:1px solid #000;padding:4px">TK Có</th><th style="border:1px solid #000;padding:4px;text-align:right">Số tiền</th></tr>' +
      v.lines
        .map(
          l =>
            '<tr><td style="border:1px solid #000;padding:4px">' +
            E(l.dg) +
            '</td><td style="border:1px solid #000;padding:4px;text-align:center">' +
            E(l.no) +
            '</td><td style="border:1px solid #000;padding:4px;text-align:center">' +
            E(l.co) +
            '</td><td style="border:1px solid #000;padding:4px;text-align:right">' +
            F(l.amt) +
            '</td></tr>',
        )
        .join('') +
      '<tr><td colspan="3" style="border:1px solid #000;padding:4px"><b>Cộng</b></td><td style="border:1px solid #000;padding:4px;text-align:right"><b>' +
      F(total) +
      '</b></td></tr></table>';
    let mid = '';
    if (kind === 'thu' || kind === 'chi')
      mid =
        '<p>' +
        (kind === 'thu' ? 'Họ tên người nộp tiền: ' : 'Họ tên người nhận tiền: ') +
        '<b>' +
        trong(pn) +
        '</b><br>Địa chỉ: ' +
        trong(x.dc) +
        '<br>Lý do: ' +
        E(v.lines[0].dg) +
        '<br>Số tiền: <b>' +
        F(cashAmt) +
        ' đồng</b><br>Viết bằng chữ: <i>' +
        KT.docTien(cashAmt) +
        '</i><br>Kèm theo: ' +
        (E(x.kem) || '........ chứng từ gốc') +
        '.</p>' +
        tkRows;
    else if (kind === 'nhap' || kind === 'xuat') {
      const ls = v.lines.filter(l => l.vt && l.sl > 0);
      const items = new Map(S().items.map(x => [x.code, x]));
      mid =
        '<p>' +
        (kind === 'nhap' ? 'Họ tên người giao: ' : 'Họ tên người nhận: ') +
        '<b>' +
        trong(pn) +
        '</b><br>Lý do: ' +
        E(v.lines[0].dg) +
        '</p><table style="width:100%;border-collapse:collapse"><tr>' +
        ['STT', 'Mã hàng', 'Tên, quy cách', 'ĐVT', 'Số lượng', 'Đơn giá', 'Thành tiền']
          .map(h => '<th style="border:1px solid #000;padding:4px">' + h + '</th>')
          .join('') +
        '</tr>' +
        ls
          .map((l, i) => {
            const it = items.get(l.vt) || {};
            return (
              '<tr><td style="border:1px solid #000;padding:4px;text-align:center">' +
              (i + 1) +
              '</td><td style="border:1px solid #000;padding:4px">' +
              E(l.vt) +
              '</td><td style="border:1px solid #000;padding:4px">' +
              E(it.name || '') +
              '</td><td style="border:1px solid #000;padding:4px;text-align:center">' +
              E(it.unit || it.dvt || '') +
              '</td><td style="border:1px solid #000;padding:4px;text-align:right">' +
              KT.fq(l.sl) +
              '</td><td style="border:1px solid #000;padding:4px;text-align:right">' +
              F(l.sl ? KT.rnd(l.amt / l.sl) : 0) +
              '</td><td style="border:1px solid #000;padding:4px;text-align:right">' +
              F(l.amt) +
              '</td></tr>'
            );
          })
          .join('') +
        '<tr><td colspan="6" style="border:1px solid #000;padding:4px"><b>Cộng</b></td><td style="border:1px solid #000;padding:4px;text-align:right"><b>' +
        F(ls.reduce((s, l) => s + l.amt, 0)) +
        '</b></td></tr></table><p>Tổng số tiền viết bằng chữ: <i>' +
        KT.docTien(ls.reduce((s, l) => s + l.amt, 0)) +
        '</i></p>' +
        tkRows;
    } else mid = '<p>Nội dung: ' + E(v.lines[0].dg) + '</p>' + tkRows + '<p>Viết bằng chữ: <i>' + KT.docTien(total) + '</i></p>';
    const sg =
      kind === 'thu'
        ? '<div style="display:flex;justify-content:space-around;text-align:center;margin-top:16px">' +
          sign('Giám đốc', c.giamDoc) +
          sign('Kế toán trưởng', c.ktt) +
          sign('Người nộp tiền', '') +
          sign('Người lập phiếu', c.nguoiLap) +
          sign('Thủ quỹ', c.thuQuy) +
          '</div>'
        : kind === 'chi'
          ? '<div style="display:flex;justify-content:space-around;text-align:center;margin-top:16px">' +
            sign('Giám đốc', c.giamDoc) +
            sign('Kế toán trưởng', c.ktt) +
            sign('Người lập phiếu', c.nguoiLap) +
            sign('Thủ quỹ', c.thuQuy) +
            sign('Người nhận tiền', '') +
            '</div>'
          : kind === 'chung'
            ? '<div style="display:flex;justify-content:space-around;text-align:center;margin-top:16px">' +
              sign('Người lập', c.nguoiLap) +
              sign('Kế toán trưởng', c.ktt) +
              sign('Giám đốc', c.giamDoc) +
              '</div>'
            : '<div style="display:flex;justify-content:space-around;text-align:center;margin-top:16px">' +
              sign('Người lập phiếu', c.nguoiLap) +
              sign(kind === 'nhap' ? 'Người giao hàng' : 'Người nhận hàng', '') +
              sign('Thủ kho', '') +
              sign('Kế toán trưởng', c.ktt) +
              '</div>';
    return (
      '<div class="in-phieu" style="font:14px/1.5 \'Times New Roman\',serif;color:#000;background:#fff;padding:16px">' +
      head +
      title +
      mid +
      sg +
      '</div>'
    );
  };
  /* các phần khác sửa phiếu in qua locPhieu: (nội dung, chứng từ) → nội dung */
  UI.locPhieu = [];
  UI.voucherHtml = (v, k) => UI.locPhieu.reduce((h, f) => f(h, v), voucherHtml(v, k));
  UI.voucherKind = kindOf;
  UI.VFORMS = FORMS;
  UI.route('mauct', 'In mẫu chứng từ', 'Sổ sách & báo cáo', true, () => ''); // vẽ ở phần 78
  UI.act.mctab = el => {
    UI.sub.mc.k = el.dataset.k;
    UI.render();
  };
  UI.chg.mcq = el => {
    UI.sub.mc.q = el.value;
    UI.render();
  };
  UI.act.vprint = el => UI.act.phieuin({ dataset: { d: el.dataset.k + '|' + el.dataset.d } });

  /* ---------- Hướng dẫn ---------- */
  const sec = (t, b) => '<div class="card"><h2>' + t + '</h2><div style="margin-top:6px">' + b + '</div></div>';
  const VT = [
    [
      'Chung',
      [
        ['PS', 'Phát sinh – sổ nhập chứng từ (sổ nhật ký chung dạng bảng)'],
        ['TK', 'Tài khoản kế toán'],
        ['TK Nợ / TK Có', 'Tài khoản ghi Nợ / ghi Có của bút toán'],
        ['TK đối ứng', 'Tài khoản ở vế còn lại của bút toán'],
        ['CT', 'Chứng từ'],
        ['Số CT', 'Số chứng từ (phiếu thu, phiếu chi, phiếu nhập…)'],
        ['HĐ', 'Hóa đơn'],
        ['ĐT', 'Đối tượng: khách hàng, nhà cung cấp, nhân viên'],
        ['ĐK / đầu kỳ', 'Số dư đầu kỳ'],
        ['CK / cuối kỳ', 'Số dư cuối kỳ'],
        ['DN', 'Doanh nghiệp'],
        ['MST', 'Mã số thuế'],
        ['CCCD', 'Căn cước công dân'],
        ['TT 99/2025', 'Thông tư 99/2025/TT-BTC về chế độ kế toán doanh nghiệp'],
        ['BCTC', 'Báo cáo tài chính'],
        ['B01, B02, B03', 'Bảng cân đối kế toán, Báo cáo kết quả kinh doanh, Báo cáo lưu chuyển tiền tệ'],
      ],
    ],
    [
      'Tiền, công nợ, kho',
      [
        ['TGNH', 'Tiền gửi ngân hàng (TK 112)'],
        ['KPCĐ', 'Kinh phí công đoàn 2% quỹ lương đóng BHXH, doanh nghiệp đóng (Có 3382)'],
        ['Đoàn phí', 'Đoàn phí công đoàn, đoàn viên đóng 0,5% lương đóng BHXH, trừ vào lương (Nợ 334 / Có 3388)'],
        ['ZIP', 'File nén chứa nhiều file; dùng khi tải hàng loạt sổ, chứng từ'],
        ['Dở dang (154)', 'Chi phí sản xuất, dịch vụ, công trình chưa hoàn thành, theo dõi theo mã đơn hàng'],
        ['Sơ đồ hạch toán', 'Định khoản chuẩn của một nghiệp vụ (Nợ/Có); xem ở Sổ sách, báo cáo → Thư viện sơ đồ hạch toán'],
        ['Vốn điều lệ / vốn góp', 'Vốn đăng ký trên Giấy chứng nhận / vốn thực góp ghi Có TK 4111'],
        ['TKTT', 'Tài khoản thanh toán tại ngân hàng'],
        ['Sổ phụ / sao kê', 'Bảng giao dịch ngân hàng gửi cho doanh nghiệp'],
        ['Ghi nợ / Ghi có (sổ phụ)', 'Góc nhìn ngân hàng: Ghi nợ = tiền ra khỏi tài khoản, Ghi có = tiền vào'],
        ['NCC', 'Nhà cung cấp'],
        ['KH', 'Khách hàng'],
        ['NVL', 'Nguyên vật liệu (TK 152)'],
        ['CCDC', 'Công cụ, dụng cụ (TK 153)'],
        ['TP', 'Thành phẩm (TK 155)'],
        ['HH', 'Hàng hóa (TK 156)'],
        ['TSCĐ', 'Tài sản cố định (TK 211, 213)'],
        ['CPTT', 'Chi phí trả trước (TK 242)'],
        ['XDCB', 'Xây dựng cơ bản dở dang (TK 241)'],
      ],
    ],
    [
      'Hóa đơn',
      [
        ['HĐ điều chỉnh', 'Hóa đơn lập để tăng/giảm số lượng, giá trị, thuế của hóa đơn đã lập sai'],
        ['HĐ thay thế', 'Hóa đơn lập mới thay toàn bộ hóa đơn đã lập sai'],
        ['Từ chối cấp mã', 'Cơ quan thuế không cấp mã: hóa đơn không có giá trị, phải lập hóa đơn mới'],
        ['04/SS-HĐĐT', 'Mẫu thông báo hóa đơn điện tử đã lập sai gửi cơ quan thuế'],
        ['01/BK-ĐCTT', 'Bảng kê các hóa đơn lập sai cùng người mua, kèm hóa đơn điều chỉnh/thay thế'],
        ['KKKNT', 'Không kê khai, tính nộp thuế GTGT'],
        ['Đầu vào rủi ro', 'Hóa đơn của người bán bỏ trốn, ngừng hoạt động: có thể không được khấu trừ'],
      ],
    ],
    [
      'Thuế, lương',
      [
        ['GTGT', 'Thuế giá trị gia tăng'],
        ['TNDN', 'Thuế thu nhập doanh nghiệp'],
        ['TNCN', 'Thuế thu nhập cá nhân'],
        ['KCT / KKK', 'Không chịu thuế / Không kê khai, tính nộp thuế'],
        ['BHXH, BHYT, BHTN', 'Bảo hiểm xã hội, y tế, thất nghiệp'],
        ['KPCĐ', 'Kinh phí công đoàn'],
        ['NSDLĐ / NLĐ', 'Người sử dụng lao động / Người lao động'],
        ['NPT', 'Người phụ thuộc (giảm trừ gia cảnh)'],
        ['NSNN', 'Ngân sách nhà nước'],
      ],
    ],
    [
      'Mã số chứng từ tự sinh',
      [
        ['BLyy-mm', 'Bút toán lương, bảo hiểm, thuế TNCN tháng mm năm yy'],
        ['KHyy-mm', 'Khấu hao TSCĐ'],
        ['PByy-mm', 'Phân bổ chi phí trả trước'],
        ['SXyy-mm', 'Kết chuyển chi phí sản xuất / dịch vụ (621, 622, 627 → 154 → 632)'],
        ['KTyy-mmG', 'Khấu trừ thuế GTGT (Nợ 3331 / Có 133)'],
        ['KCyy-mm', 'Kết chuyển xác định kết quả kinh doanh (911)'],
        ['CNyy-01', 'Chuyển lợi nhuận năm trước (4212/421 → 4211) khi đóng sổ năm'],
        ['Dòng nền xám', 'Bút toán tự động, sinh lại sẽ thay thế bản cũ'],
      ],
    ],
    [
      'Kiểm tra dữ liệu',
      [
        ['E..', 'Lỗi (sai nguyên tắc, thiếu dữ liệu bắt buộc)'],
        ['W..', 'Cảnh báo (nên xem lại)'],
        ['I.., Gợi ý', 'Thông tin, gợi ý bổ sung'],
        ['D..', 'Định khoản bất thường'],
        ['V..', 'Vốn điều lệ, góp vốn (hạn góp 90 ngày, vốn chưa gắn thành viên)'],
        ['T09', 'Đơn hàng dịch vụ / công trình đã hoàn thành còn chi phí dở dang 154'],
        ['T10', 'Tài khoản dùng không hợp loại hình kinh doanh'],
        ['T..', 'Thiếu bút toán cuối kỳ'],
        ['X..', 'Xung đột giữa bút toán tự động và nhập tay'],
        [
          'K..',
          'Bút toán kết chuyển sai: ngược chiều (K01), bỏ qua 911 (K02), lệch số dư (K03), ghi trước nghiệp vụ (K05), chi phí 62x sang kỳ sau mới chuyển vào 154 (K06)',
        ],
        ['C01', 'Kỳ đã chốt số dư nhưng số liệu bị sửa sau đó'],
        ['H..', 'Hóa đơn: trùng số bán ra (H01), đầu vào rủi ro còn khấu trừ (H02), chờ xử lý sai sót (H03), thiếu người bán (H04)'],
        ['Chốt kỳ', 'Lưu số dư cuối tháng/quý/năm (sổ cái, công nợ, tồn kho) làm số dư đầu kỳ kỳ sau'],
      ],
    ],
  ];
  UI.route(
    'viettat',
    'Chú giải viết tắt',
    'Tổng quan',
    false,
    () =>
      '<div class="ph"><div><h1>Chú giải viết tắt</h1><div class="sub">Các chữ viết tắt, mã lưu chuyển tiền tệ (LCTT) và mã chứng từ dùng trong phần mềm.</div></div></div>' +
      '<div class="grid g2">' +
      VT.map(
        ([g, rows]) =>
          '<div class="card"><h2>' +
          E(g) +
          '</h2><table class="t"><tbody>' +
          rows.map(r => '<tr><td class="nw"><b>' + E(r[0]) + '</b></td><td>' + E(r[1]) + '</td></tr>').join('') +
          '</tbody></table></div>',
      ).join('') +
      '<div class="card"><h2>Mã lưu chuyển tiền tệ (LCTT)</h2><p class="muted small">Cột “Mã LCTT” trong Sổ PS cho biết dòng tiền thuộc chỉ tiêu nào trên Báo cáo lưu chuyển tiền tệ (B03). Hậu tố <b>-T</b> là thu, <b>-C</b> là chi. Để trống thì phần mềm tự xếp theo TK đối ứng.</p><table class="t"><thead><tr><th>Mã</th><th>Mã số B03</th><th>Nội dung</th></tr></thead><tbody>' +
      KT.LCTT.map(
        x =>
          '<tr><td class="nw"><b>' +
          E(x.code) +
          '</b></td><td class="c">' +
          x.ms +
          '</td><td>' +
          E(x.name) +
          ' <span class="muted small">(' +
          ({ KD: 'kinh doanh', DT: 'đầu tư', TC: 'tài chính' }[x.grp] || x.grp) +
          ')</span></td></tr>',
      ).join('') +
      '</tbody></table></div></div>',
  );
  UI.act.viettat = () => {
    UI.closeModal();
    UI.go('viettat');
  };
  UI.route('huongdan', 'Hướng dẫn sử dụng', 'Tổng quan', false, () => {
    const li = a => '<ol style="margin:0;padding-left:20px;display:grid;gap:5px">' + a.map(x => '<li>' + x + '</li>').join('') + '</ol>';
    const ul = a => '<ul style="margin:0;padding-left:20px;display:grid;gap:5px">' + a.map(x => '<li>' + x + '</li>').join('') + '</ul>';
    return (
      '<div class="ph"><div><h1>Hướng dẫn sử dụng</h1><div class="sub">Làm gì, theo thứ tự nào, và phần nào chạy tự động.</div></div><span class="sp"></span><button class="btn" data-a="go" data-id="thietke">Xem luồng dữ liệu</button></div>' +
      sec(
        'Trả lời ngắn: có phải chỉ nhập ở sổ PS không?',
        '<p style="margin:0">Về <b>nghiệp vụ phát sinh</b> thì đúng: mọi chứng từ (thu, chi, mua, bán, kho, lương, khấu hao, thuế…) chỉ nhập một lần ở <b>Sổ PS</b>. Sổ cái, nhật ký, sổ quỹ, công nợ, kho, báo cáo tài chính, tờ khai thuế, lương và bảo hiểm đều tự tính từ đó. Nhưng có <b>4 thứ khác phải khai báo</b> một lần (hoặc khi có thay đổi), vì chúng không phải chứng từ phát sinh:</p>' +
          ul([
            '<b>Hồ sơ công ty và hình thức kế toán, phương pháp tính giá</b> (mục Công ty và hệ thống).',
            '<b>Danh mục</b>: tài khoản, khách hàng, nhà cung cấp, hàng hóa, nhân viên, tài sản cố định, chi phí trả trước. Nếu quên, sổ PS vẫn nhập được nhưng sẽ có cảnh báo.',
            '<b>Số dư đầu kỳ</b> khi bắt đầu dùng phần mềm giữa chừng.',
            '<b>Biến động lương hằng tháng</b> (ngày công, phụ cấp, thưởng) để bảng lương và bảo hiểm tính đúng.',
          ]) +
          '<p class="muted small" style="margin:8px 0 0">Ngoài ra, có vài việc phải làm thủ công: ký và lưu chứng từ giấy, nộp tờ khai và nộp tiền, sao lưu dữ liệu.</p>',
      ) +
      sec(
        'Quy trình hằng ngày',
        li([
          'Mở <b>Sổ PS</b>. Chọn <b>Mẫu nghiệp vụ</b> (bán hàng, mua hàng, thu tiền, chi tiền, nhập kho…) để điền sẵn định khoản, hoặc nhập thẳng từng dòng, hoặc dán từ Excel.',
          'Mỗi dòng là một bút toán một Nợ một Có. Một chứng từ gồm nhiều dòng cùng <b>Số CT</b> và cùng ngày.',
          'Điền <b>Mã KH/NCC</b> cho công nợ, <b>Mã hàng và số lượng</b> cho kho, <b>Số HĐ, MST, thuế suất</b> cho hóa đơn đầu vào, đầu ra. Có thể để trống số tiền ở dòng xuất kho: phần mềm tự định giá theo phương pháp đã chọn.',
          'Màn hình <b>Kiểm tra dữ liệu</b> liệt kê lỗi và cảnh báo (E là lỗi chặn, W là cảnh báo). Sửa hết lỗi trước khi lập báo cáo.',
        ]),
      ) +
      sec(
        'Quy trình cuối tháng',
        li([
          'Vào <b>Bút toán tự động</b>: sinh lương, bảo hiểm, khấu hao, phân bổ chi phí trả trước, kết chuyển thuế GTGT. Xem trước rồi áp dụng; các dòng sinh ra có thẻ tự động và có thể sinh lại.',
          'Có sản xuất: ghi nhập kho thành phẩm Nợ 155 / Có 154, để trống số tiền. Phần mềm tự chuyển 621, 622, 627 sang 154 và tính giá thành.',
          'Xem <b>Kiểm tra dữ liệu</b>, <b>Sổ sách</b> (cân đối số phát sinh phải cân), <b>Báo cáo tài chính</b>.',
          'Lập <b>tờ khai GTGT</b> (và TNCN, BHXH nếu đến kỳ), xuất bảng kê, đối chiếu rồi mới nộp.',
          'Sao lưu dữ liệu; sau khi chốt thì <b>khóa sổ</b> đến cuối tháng.',
        ]),
      ) +
      sec(
        'Đưa dữ liệu vào nhanh, quán ăn, nhà máy, nhiều địa điểm',
        ul([
          '<b>Bán lẻ, máy tính tiền</b>: đưa bảng kê hóa đơn vào, mỗi ngày mỗi cửa hàng thành một chứng từ; xem lãi lỗ từng cửa hàng.',
          '<b>Định mức, giá thành</b>: khai món ăn, thành phẩm dùng bao nhiêu nguyên liệu; lập phiếu xuất nguyên liệu và chia giá thành cho nhiều thành phẩm.',
          '<b>Địa điểm, chi nhánh</b>: khai cửa hàng, chi nhánh, xưởng, văn phòng đại diện, kho, công trình; phần mềm cho biết nơi nào khai thuế ở đâu và chia thuế cho từng tỉnh.',
          '<b>Sổ phụ ngân hàng</b>: kéo file thả vào màn hình, chọn cấu trúc nếu phần mềm nhận chưa đúng, xem số dư khớp rồi mới nhận.',
          'Ở sổ PS, chọn mã nơi đó ở cột <b>Đơn hàng</b> để doanh thu, chi phí, thuế về đúng nơi.',
        ]),
      ) +
      sec(
        'Cuối năm',
        li([
          'Chạy bút toán khấu hao, trích lập dự phòng (nếu có), kết chuyển 911 (kết quả kinh doanh) và thuế TNDN.',
          'Lập 03/TNDN, quyết toán TNCN 05/QTT, báo cáo tài chính B01, B02, B03, B09.',
          'Màn hình <b>Hồ sơ sổ sách theo luật</b> có danh sách kiểm tra và nút xuất bộ sổ cả năm; in, ký hoặc ký số, lưu theo thời hạn quy định.',
        ]),
      ) +
      sec(
        'Lương, thưởng, phụ cấp: khoản nào tính bảo hiểm, khoản nào chịu thuế',
        '<p style="margin:0 0 6px">Mỗi nhân viên khai báo lương cơ bản, ăn trưa và các khoản phụ cấp, hỗ trợ (Danh mục, Nhân viên, nút Phụ cấp, hỗ trợ). Mỗi khoản đánh dấu <b>tính vào lương đóng BH</b> hay không, và <b>chịu thuế TNCN</b> hay được miễn. Bảng lương tự tính từ đó.</p>' +
          ul([
            '<b>Tính vào lương đóng BH</b> (Luật BHXH 2024, Nghị định 158/2025): mức lương, phụ cấp lương (chức vụ, trách nhiệm, nặng nhọc độc hại, thâm niên, khu vực, thu hút, lưu động) và khoản bổ sung có số tiền xác định, trả thường xuyên, ghi trong hợp đồng.',
            '<b>Không tính BH</b>: thưởng, ăn giữa ca, xăng xe, điện thoại, đi lại, nhà ở, giữ trẻ, hiếu hỷ, chuyên cần, kiêm nhiệm.',
            '<b>Sàn và trần</b>: sàn bằng lương tối thiểu vùng (nhân thêm 7% nếu đánh dấu đã qua đào tạo, cần đối chiếu cơ quan BHXH); trần BHXH, BHYT bằng 20 lần lương cơ sở (46,8 triệu đến 30/06/2026, 50,6 triệu từ 01/07/2026); trần BHTN bằng 20 lần lương tối thiểu vùng.',
            '<b>Chịu thuế TNCN</b>: toàn bộ thu nhập có tính chất tiền lương, tiền công, kể cả thưởng và phụ cấp, trừ khoản được miễn: ăn giữa ca đến mức trần (730.000 đồng, từ 01/07/2026 là 1,2 triệu theo Nghị định 253/2026), làm thêm giờ, ban đêm (từ kỳ tính thuế 2026 miễn toàn bộ phần theo luật), ngày phép chưa nghỉ, trợ cấp thôi việc, và các khoản bạn đánh dấu miễn.',
            '<b>Được trừ khi tính thuế</b>: bảo hiểm bắt buộc người lao động đóng, giảm trừ gia cảnh, bảo hiểm hưu trí bổ sung và nhân thọ có trần.',
          ]),
      ) +
      sec(
        'Sổ quản lý lao động và chứng từ lương',
        ul([
          '<b>Sổ quản lý lao động</b> (mục Nhân sự – bảo hiểm): hồ sơ từng người (giới tính, ngày sinh, nơi cư trú, trình độ, bậc kỹ năng, loại và số hợp đồng, ngày vào làm, chấm dứt) cùng quá trình nâng lương, đào tạo, nghỉ phép, kỷ luật, tai nạn lao động. Giờ làm thêm lấy từ cột Giờ làm thêm của bảng lương. Xem, in và xuất Excel được.',
          '<b>Bảng thanh toán tiền lương</b> chi tiết (in khổ ngang): thu nhập, bảo hiểm từng loại, giảm trừ, thu nhập tính thuế, thuế, tạm ứng, thực lĩnh, nhóm theo bộ phận, kèm tổng quỹ lương và chi phí nhân công doanh nghiệp.',
          'Khai báo bộ phận cho từng nhân viên ở Danh mục để bảng lương nhóm theo bộ phận.',
        ]),
      ) +
      sec(
        'Các nghiệp vụ có sẵn theo từng mô hình',
        '<p style="margin:0 0 6px">Tất cả nhập ở sổ PS; mục Mẫu nghiệp vụ điền sẵn định khoản.</p>' +
          ul([
            '<b>Thương mại</b>: mua hàng, nhập khẩu (thuế nhập khẩu, GTGT hàng nhập khẩu), bán hàng kèm giá vốn, chiết khấu thương mại, giảm giá, hàng bán bị trả lại, hàng mua trả lại, thu tiền, trả tiền, khách hàng ứng trước, kiểm kê kho.',
            '<b>Sản xuất</b>: xuất nguyên vật liệu, lương và chi phí sản xuất chung, kết chuyển giá thành 154, nhập kho thành phẩm, giá vốn, theo đơn hàng.',
            '<b>Dịch vụ</b>: doanh thu dịch vụ, doanh thu nhận trước và phân bổ, chi phí trả trước, công cụ dụng cụ.',
            '<b>Chung cho mọi mô hình</b>: góp vốn, vay, trả gốc, lãi, TSCĐ (mua, khấu hao, thanh lý), đầu tư tài chính, cổ tức, dự phòng, xóa nợ, thu nhập khác, chi phí khác, ký quỹ, tạm ứng, lương, bảo hiểm, thuế GTGT, TNDN, TNCN, môn bài, phân phối lợi nhuận.',
            '<b>Chưa hỗ trợ</b>: ngoại tệ và chênh lệch tỷ giá; doanh thu hợp đồng xây dựng theo tiến độ; giá bán lẻ và chi phí chuẩn; thuế hoãn lại; hợp nhất báo cáo; chi nhánh hạch toán độc lập ghi chung một sổ (nên mở file riêng); hợp đồng thuê (TT99 mới); công cụ tài chính phức tạp. Những nghiệp vụ này có thể nhập tay bút toán ở sổ PS nhưng phần mềm không tự tính hoặc kiểm tra.',
          ]),
      ) +
      sec(
        'Chọn hình thức kế toán và phương pháp tính giá',
        ul([
          '<b>Nhật ký chung</b> là hình thức phổ biến nhất; kèm các sổ nhật ký đặc biệt (thu tiền, chi tiền, mua hàng, bán hàng). <b>Nhật ký – Sổ Cái</b> và <b>Chứng từ ghi sổ</b> dùng được: phần mềm tạo đúng bộ sổ tương ứng từ cùng một dữ liệu PS. <b>Nhật ký chứng từ</b> chưa hỗ trợ.',
          '<b>Giá xuất kho</b>: bình quân cả kỳ (mặc định), bình quân sau mỗi lần nhập, nhập trước xuất trước, hoặc đích danh (phải nhập đơn giá ở dòng xuất). Chọn một phương pháp và dùng nhất quán trong năm.',
          'Hình thức và phương pháp tính giá chọn ở <b>Công ty và hệ thống</b>. Doanh nghiệp nhỏ, hộ kinh doanh có chế độ riêng; phần mềm này theo chế độ doanh nghiệp (TT99/2025).',
        ]),
      ) +
      sec(
        'Câu hỏi thường gặp',
        '<div style="display:grid;gap:10px">' +
          [
            [
              'Sửa hoặc xóa một chứng từ thì sổ khác có tự đổi không?',
              'Có. Mọi sổ, báo cáo và tờ khai được tính lại từ sổ PS ngay khi dữ liệu đổi. Dòng đã khóa sổ (ngày ≤ ngày khóa) không sửa được.',
            ],
            [
              'Lãi tiền gửi ngân hàng có chịu thuế GTGT không?',
              'Không. Lãi tiền gửi, lãi cho vay, cổ tức, chiết khấu thanh toán được hưởng (đều ghi Có TK 515) không thuộc đối tượng chịu thuế GTGT: không xuất hóa đơn, không kê khai đầu ra, chỉ ghi Nợ 112 / Có 515 và tính vào doanh thu tài chính chịu thuế TNDN. Ngược lại phí dịch vụ ngân hàng (phí chuyển tiền, duy trì tài khoản, SMS) có thuế GTGT trên hóa đơn của ngân hàng: ghi Nợ 6428, Nợ 1331 / Có 112. Lãi vay trả ngân hàng (635) cũng không có thuế GTGT.',
            ],
            [
              'Có thể hoàn tác không?',
              'Có: nút “↶ Hoàn tác (số bước)” trên thanh trên cùng hoặc phím Ctrl+Z; sau mỗi lần xóa, nhập hàng loạt, sửa tự động có thông báo kèm nút Hoàn tác trong vài giây. Lịch sử sửa, xóa và điểm khôi phục ở Kiểm tra dữ liệu → Lịch sử. Ngoài ra có bản sao tự động hằng ngày trong Công ty và hệ thống.',
            ],
            [
              'Dữ liệu lưu ở đâu?',
              'Trong trình duyệt của máy đang dùng. Hãy xuất file sao lưu thường xuyên; xóa dữ liệu trình duyệt hoặc đổi máy mà chưa sao lưu sẽ mất dữ liệu.',
            ],
            [
              'Tờ khai xuất ra nộp được luôn chưa?',
              'Phần mềm tính số liệu theo từng chỉ tiêu và điền vào file XML xuất từ HTKK. Bạn vẫn phải kiểm tra, ký số và nộp qua cổng thuế. Cần đối chiếu mẫu tờ khai hiện hành trước khi nộp.',
            ],
            [
              'Nhiều người dùng chung được không?',
              'Chưa: đây là bản chạy trên một máy. Muốn nhiều người nhập cùng lúc cần bản có máy chủ và cơ sở dữ liệu.',
            ],
          ]
            .map(x => '<div><b>' + x[0] + '</b><div class="muted">' + x[1] + '</div></div>')
            .join('') +
          '</div>',
      )
    );
  });

  /* ---------- Thiết kế và luồng dữ liệu ---------- */
  const box = (x, y, w, h, t, s, cls) =>
    '<g><rect x="' +
    x +
    '" y="' +
    y +
    '" width="' +
    w +
    '" height="' +
    h +
    '" rx="8" fill="var(--' +
    (cls || 'surface2') +
    ')" stroke="var(--' +
    (cls ? 'accent-line' : 'line') +
    ')"/><text x="' +
    (x + w / 2) +
    '" y="' +
    (y + (s ? h / 2 - 3 : h / 2 + 4)) +
    '" text-anchor="middle" font-size="12" font-weight="600" fill="var(--ink)">' +
    E(t) +
    '</text>' +
    (s
      ? '<text x="' +
        (x + w / 2) +
        '" y="' +
        (y + h / 2 + 12) +
        '" text-anchor="middle" font-size="10" fill="var(--ink2)">' +
        E(s) +
        '</text>'
      : '') +
    '</g>';
  const arr = (x1, y1, x2, y2) =>
    '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="var(--ink3)" stroke-width="1.4" marker-end="url(#ar)"/>';
  UI.route('thietke', 'Thiết kế và luồng dữ liệu', 'Tổng quan', false, () => {
    const svg =
      '<svg viewBox="0 0 900 470" width="900" style="max-width:none;min-width:900px;display:block" role="img" aria-label="Sơ đồ luồng dữ liệu"><defs><marker id="ar" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" fill="var(--ink3)"/></marker></defs>' +
      '<text x="10" y="18" font-size="11" fill="var(--ink3)">1. NHẬP</text><text x="190" y="18" font-size="11" fill="var(--ink3)">2. XỬ LÝ (tự động)</text><text x="470" y="18" font-size="11" fill="var(--ink3)">3. SỔ SÁCH</text><text x="700" y="18" font-size="11" fill="var(--ink3)">4. BÁO CÁO, TỜ KHAI</text>' +
      box(10, 40, 150, 56, 'Sổ PS', 'nhập duy nhất chứng từ', 'accent-soft') +
      box(10, 120, 150, 48, 'Danh mục', 'đối tượng, hàng, TK, NV') +
      box(10, 190, 150, 48, 'Số dư đầu kỳ', 'nhập một lần') +
      box(10, 260, 150, 48, 'Biến động lương', 'ngày công, phụ cấp') +
      box(10, 330, 150, 48, 'Hồ sơ công ty', 'hình thức, phương pháp giá') +
      box(10, 400, 150, 48, 'Bút toán tự động', 'sinh ra dòng PS có thẻ') +
      box(190, 40, 200, 56, 'Chuẩn hóa dòng PS', 'ngày, TK, số tiền, số CT') +
      box(190, 120, 200, 56, 'Định giá kho', 'bqgq | bqdd | fifo | đích danh') +
      box(190, 200, 200, 56, 'Chỉ mục theo tài khoản', 'mọi tiền tố TK, đối tượng, hàng') +
      box(190, 280, 200, 56, 'Kiểm tra', 'E01–E10 lỗi, W07–W22 cảnh báo') +
      box(190, 360, 200, 56, 'Tham số pháp lý', 'thuế suất, lương cơ sở, BH, giảm trừ') +
      box(470, 40, 190, 44, 'Nhật ký chung S03a') +
      box(470, 94, 190, 44, 'Sổ Cái S03b, NK–SC S01') +
      box(470, 148, 190, 44, 'Sổ quỹ, tiền gửi S07, S08') +
      box(470, 202, 190, 44, 'Nhật ký thu, chi, mua, bán') +
      box(470, 256, 190, 44, 'Công nợ, tuổi nợ S31') +
      box(470, 310, 190, 44, 'Kho, thẻ kho S11, S12') +
      box(470, 364, 190, 44, 'TSCĐ, chi phí, bán hàng') +
      box(470, 418, 190, 44, 'Chứng từ ghi sổ S02a, S02b') +
      box(700, 40, 190, 52, 'B01, B02, B03, B09', 'báo cáo tài chính') +
      box(700, 112, 190, 52, '01/GTGT, 04/GTGT', 'bảng kê, đối chiếu, XML HTKK') +
      box(700, 184, 190, 52, '03/TNDN, môn bài', 'lỗ chuyển, tạm nộp') +
      box(700, 256, 190, 52, 'Lương, BHXH, TNCN', '05/KK, 05/QTT') +
      box(700, 328, 190, 52, 'Lịch nghĩa vụ', 'hạn nộp theo kỳ') +
      box(700, 400, 190, 52, 'Xuất Excel, in, sao lưu', 'bộ sổ năm, JSON') +
      arr(160, 68, 190, 68) +
      arr(160, 144, 190, 150) +
      arr(160, 214, 190, 228) +
      arr(160, 284, 190, 300) +
      arr(160, 354, 190, 380) +
      arr(85, 400, 85, 98) +
      arr(390, 68, 470, 62) +
      arr(390, 148, 470, 116) +
      arr(390, 228, 470, 170) +
      arr(390, 228, 470, 224) +
      arr(390, 228, 470, 278) +
      arr(390, 228, 470, 332) +
      arr(390, 228, 470, 386) +
      arr(390, 228, 470, 440) +
      arr(660, 62, 700, 66) +
      arr(660, 116, 700, 138) +
      arr(660, 224, 700, 210) +
      arr(660, 278, 700, 282) +
      arr(660, 386, 700, 354) +
      arr(660, 440, 700, 426) +
      '</svg>';
    const mod = [
      ['01-loi.js', 'Trạng thái, lưu trong trình duyệt, hoàn tác, bản sao hằng ngày, tham số pháp lý'],
      ['04-tai-khoan.js', 'Hệ thống tài khoản Thông tư 99/2025, cờ theo dõi đối tượng và hàng'],
      ['05-tinh-so.js', 'Chuẩn hóa dòng sổ, định giá kho, chỉ mục, kiểm tra'],
      ['06 đến 09', 'Sổ sách và báo cáo tài chính, bố cục theo mẫu'],
      ['10-thue.js, 13-mau-to-khai.js', 'GTGT, TNDN, TNCN, tờ khai'],
      ['11-nhan-su.js', 'Lương, bảo hiểm, bút toán cuối kỳ'],
      ['14-soat-dinh-khoan.js, 16-doi-chieu.js', 'Soát bút toán, đối chiếu giữa các sổ'],
      ['19-mau-but-toan.js', 'Mẫu nghiệp vụ cho sổ PS'],
      ['62-mau-giay-to.js', 'Mẫu đề nghị, quyết định, biên bản, hợp đồng'],
      ['84-dan-trang.js, 85-tao-pdf.js', 'Dàn trang in, tạo PDF'],
      ['89-ban-le-may-tinh-tien.js', 'Bán lẻ, hóa đơn máy tính tiền, lãi lỗ cửa hàng'],
      ['91-dinh-muc.js', 'Định mức nguyên liệu, giá thành nhiều thành phẩm'],
      ['93-dia-diem.js', 'Địa điểm, chi nhánh, chia thuế cho các tỉnh'],
      ['95-doc-tep.js, 96-doc-pdf.js', 'Đọc file Excel mới và cũ, CSV, trang web, PDF có chữ'],
      ['97-doc-so-phu.js', 'Nhận cấu trúc sổ phụ các ngân hàng, kiểm bằng số dư'],
      ['NN-man-*.js', 'Các màn hình'],
    ];
    const map = [
      ['Luật Kế toán 2015, Điều 24, 41', 'Nội dung sổ, thời hạn lưu trữ (5, 10 năm hoặc vĩnh viễn), hồ sơ sổ sách, đăng ký chứng từ'],
      ['Thông tư 99/2025/TT-BTC', 'Hệ thống tài khoản, chứng từ, sổ kế toán, báo cáo tài chính, phương pháp tính giá hàng tồn kho'],
      ['Hình thức sổ', 'Nhật ký chung S03a, S03b + nhật ký đặc biệt S03a1–a4; Nhật ký – Sổ Cái S01; Chứng từ ghi sổ S02a, S02b'],
      [
        'Thuế',
        'Luật Quản lý thuế, luật thuế GTGT, TNDN, TNCN; mẫu tờ khai 01/GTGT, 04/GTGT, 03/TNDN, 05/KK, 05/QTT theo hướng dẫn hiện hành, cần đối chiếu mẫu mới nhất',
      ],
    ];
    const model =
      '<pre style="margin:0;white-space:pre-wrap;font:12px/1.5 var(--mono)">Dòng PS = { ng, ct, hd, nhd, kh(mẫu), no, co, st, dg, pt(đối tượng), vt, sl, gia, dh(đơn hàng), thue, gt, mst… }\nChứng từ  = các dòng cùng số CT (phần trước dấu / ) và cùng ngày\nTrạng thái = { company, accounts, partners, items, orders, employees, assets, prepaids,\n              opening(số dư đầu), ps(dòng PS), payVars, vdoc(lưu chứng từ), legal, lockedUntil }</pre>';
    return (
      '<div class="ph"><div><h1>Thiết kế và luồng dữ liệu</h1><div class="sub">Dữ liệu đi từ sổ PS qua bộ xử lý rồi ra mọi sổ, báo cáo và tờ khai.</div></div><span class="sp"></span><button class="btn" data-a="go" data-id="huongdan">Hướng dẫn sử dụng</button></div>' +
      '<div class="card"><h2>Sơ đồ luồng dữ liệu</h2><p class="muted small" style="margin:4px 0 8px">Sửa một dòng PS thì toàn bộ cột bên phải được tính lại ngay; không có số liệu nào nhập thứ hai ở bất kỳ sổ nào.</p><div style="overflow-x:auto">' +
      svg +
      '</div></div>' +
      '<div class="grid g2"><div class="card"><h2>Nguyên tắc thiết kế</h2><ul style="margin:6px 0 0;padding-left:20px;display:grid;gap:5px"><li><b>Một nguồn sự thật</b>: sổ PS. Mọi sổ khác là phép chiếu, không lưu số liệu riêng.</li><li><b>Tính lại toàn bộ</b> mỗi khi dữ liệu đổi, nên không thể lệch số giữa các sổ.</li><li><b>Tự động có thẻ</b>: dòng do máy sinh có thẻ <code>auto-loại:khóa</code>, sinh lại không bị trùng.</li><li><b>Tham số pháp lý có hiệu lực theo ngày</b>: đổi luật chỉ sửa bảng tham số, không sửa chương trình.</li><li><b>Kiểm tra trước, báo cáo sau</b>: lỗi được báo ngay tại dòng gây ra.</li><li><b>Chạy ngoại tuyến</b>, một file HTML, dữ liệu trong trình duyệt và sao lưu JSON.</li></ul></div>' +
      '<div class="card"><h2>Mô hình dữ liệu</h2><div style="margin-top:6px">' +
      model +
      '</div></div></div>' +
      '<div class="grid g2"><div class="card"><h2>Các thành phần</h2><table class="t" style="margin-top:6px"><tbody>' +
      mod.map(m => '<tr><td><code>' + m[0] + '</code></td><td>' + E(m[1]) + '</td></tr>').join('') +
      '</tbody></table></div>' +
      '<div class="card"><h2>Đối chiếu quy định</h2><table class="t" style="margin-top:6px"><tbody>' +
      map.map(m => '<tr><td><b>' + E(m[0]) + '</b></td><td>' + E(m[1]) + '</td></tr>').join('') +
      '</tbody></table></div></div>' +
      '<div class="card"><h2>Chưa làm được, cần biết</h2><ul class="muted" style="margin:6px 0 0;padding-left:20px;display:grid;gap:5px"><li>Chưa có ngoại tệ, chênh lệch tỷ giá; chưa có Nhật ký chứng từ; chưa có phương pháp giá bán lẻ và chi phí chuẩn.</li><li>Tờ khai: điền số vào XML do HTKK xuất ra, chưa tạo XML từ đầu theo lược đồ chính thức.</li><li>Một máy, một người dùng; chưa có đăng nhập và phân quyền.</li><li>Chứng từ điện tử, chữ ký số và quy định in, ký, đóng dấu sổ điện tử cần đối chiếu văn bản hiện hành của đơn vị.</li></ul></div>'
    );
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
