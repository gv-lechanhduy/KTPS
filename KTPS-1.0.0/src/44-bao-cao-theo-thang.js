// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== BÁO CÁO THEO THÁNG, QUÝ, NĂM =====
   So sánh các kỳ cạnh nhau: kết quả kinh doanh (B02), tình hình tài chính cuối kỳ, dòng tiền, thuế và bảo hiểm, công nợ, kho; có cột lũy kế và trạng thái chốt sổ. */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    E = KT.esc,
    S = () => KT.S,
    f = KT.f;
  const pers = (k, y) => {
    const out = [];
    if (k === 'M')
      for (let m = 1; m <= 12; m++) {
        const ym = y + '-' + String(m).padStart(2, '0');
        out.push({ key: 'M:' + ym, l: 'T' + m, from: D.bom(ym), to: D.eom(ym) });
      }
    else if (k === 'Q')
      for (let q = 1; q <= 4; q++) {
        const [a, b] = D.qRange(y, q);
        out.push({ key: 'Q:' + y + '-Q' + q, l: 'Quý ' + q, from: a, to: b });
      }
    else {
      const ys = [
        ...new Set(
          S()
            .journal.map(l => +String(D.parse(l.ng) || '').slice(0, 4))
            .filter(Boolean),
        ),
      ].sort();
      (ys.length ? ys : [y]).forEach(x => out.push({ key: 'Y:' + x, l: 'Năm ' + x, from: x + '-01-01', to: x + '-12-31' }));
    }
    return out;
  };
  UI.route('bcky', 'Báo cáo theo tháng, quý, năm', 'Sổ sách & báo cáo', true, () => {
    const L = KT.compute(),
      st = UI.sub.bcky || (UI.sub.bcky = { k: 'M', y: +String(L.last || D.today()).slice(0, 4), cut: 1 });
    let ps = pers(st.k, st.y);
    const last = L.last || D.today(),
      first = L.first || last;
    if (st.cut && st.k !== 'Y') ps = ps.filter(p => p.from <= last && p.to >= first.slice(0, 7) + '-01');
    if (!ps.length) ps = pers(st.k, st.y).slice(0, 1);
    const all = { from: ps[0].from, to: ps[ps.length - 1].to },
      cols = ps.concat(st.k === 'Y' ? [] : [{ l: 'Lũy kế', from: all.from, to: all.to, tot: 1 }]);
    const b2 = cols.map(p => KT.rep.b02(p.from, p.to).cur),
      ns = n => (n == null || Math.abs(n) < 0.5 ? '' : n < 0 ? '(' + f(-n) + ')' : f(n));
    const tbl = (title, rows, note) =>
      '<div class="card"><h2>' +
      E(title) +
      '</h2>' +
      (note ? '<p class="muted small">' + note + '</p>' : '') +
      '<div class="tw"><table class="t"><thead><tr><th style="min-width:230px">Chỉ tiêu</th>' +
      cols.map(p => '<th class="r' + (p.tot ? '" style="background:var(--surface2)' : '') + '">' + E(p.l) + '</th>').join('') +
      '</tr></thead><tbody>' +
      rows
        .map(
          r =>
            '<tr class="' +
            (r.b ? 'tot' : '') +
            '"><td>' +
            (r.b ? '<b>' + E(r.t) + '</b>' : E(r.t)) +
            '</td>' +
            cols
              .map((p, k) => {
                const v = r.v(p, k);
                return (
                  '<td class="r' +
                  (p.tot ? '" style="background:var(--surface2)' : '') +
                  '">' +
                  (r.b ? '<b>' + ns(v) + '</b>' : ns(v)) +
                  '</td>'
                );
              })
              .join('') +
            '</tr>',
        )
        .join('') +
      '</tbody></table></div></div>';
    const kq = [
      ['Doanh thu bán hàng, cung cấp dịch vụ', 1],
      ['Các khoản giảm trừ doanh thu', 2],
      ['Doanh thu thuần', 10, 1],
      ['Giá vốn hàng bán', 11],
      ['Lợi nhuận gộp', 20, 1],
      ['Doanh thu hoạt động tài chính', 22],
      ['Chi phí tài chính', 23],
      ['Chi phí bán hàng', 25],
      ['Chi phí quản lý doanh nghiệp', 26],
      ['Lợi nhuận thuần từ HĐKD', 30, 1],
      ['Thu nhập khác', 31],
      ['Chi phí khác', 32],
      ['Lợi nhuận trước thuế', 50, 1],
      ['Chi phí thuế TNDN', 51],
      ['Lợi nhuận sau thuế', 60, 1],
    ].map(([t, ms, b]) => ({ t, b, v: (p, k) => b2[k][ms] }));
    kq.push({ t: 'Tỷ suất lợi nhuận gộp (%)', v: (p, k) => (b2[k][10] ? Math.round((b2[k][20] / b2[k][10]) * 1000) / 10 : null) });
    const bal = (tk, d, side) => {
      const v = L.bal(tk, d);
      return side === 'C' ? -v : v;
    };
    const tc = [
      ['Tiền và tương đương tiền', d => bal('111', d) + bal('112', d) + bal('113', d)],
      ['Phải thu khách hàng (131)', d => bal('131', d)],
      [
        'Trả trước cho người bán (331 dư Nợ)',
        d => Math.max(0, L.partnerBal ? [...L.partnerBal('331', d).values()].filter(x => x > 0).reduce((s, x) => s + x, 0) : 0),
      ],
      ['Hàng tồn kho (151–157)', d => ['151', '152', '153', '154', '155', '156', '157'].reduce((s, a) => s + bal(a, d), 0)],
      ['Tài sản cố định (giá trị còn lại)', d => bal('211', d) + bal('213', d) + bal('214', d)],
      ['Chi phí trả trước (242)', d => bal('242', d)],
      ['Phải trả người bán (331)', d => bal('331', d, 'C')],
      ['Thuế và các khoản phải nộp (333)', d => bal('333', d, 'C')],
      ['Phải trả người lao động (334)', d => bal('334', d, 'C')],
      ['Vay (341)', d => bal('341', d, 'C')],
      ['Vốn góp chủ sở hữu (411)', d => bal('411', d, 'C')],
      ['Lợi nhuận chưa phân phối (421)', d => bal('421', d, 'C')],
    ].map(([t, fn]) => ({ t, v: p => fn(p.to > last && !p.tot ? p.to : p.to) }));
    const mv = (tk, p, s) => {
      const x = L.mov(tk, p.from, p.to, { noClose: true });
      return s === 'N' ? x.n : x.c;
    };
    const cashIn = p =>
        L.lines
          .filter(l => l.date >= p.from && l.date <= p.to && /^11[12]/.test(l.no) && !/^11[123]/.test(l.co))
          .reduce((s, l) => s + l.amt, 0),
      cashOut = p =>
        L.lines
          .filter(l => l.date >= p.from && l.date <= p.to && /^11[12]/.test(l.co) && !/^11[123]/.test(l.no))
          .reduce((s, l) => s + l.amt, 0);
    const dt = [
      { t: 'Tiền đầu kỳ', v: p => ['111', '112', '113'].reduce((s, a) => s + bal(a, D.addDays(p.from, -1)), 0) },
      { t: 'Tiền thu vào', v: cashIn },
      { t: 'Tiền chi ra', v: p => -cashOut(p) },
      { t: 'Lưu chuyển tiền thuần', b: 1, v: p => cashIn(p) - cashOut(p) },
      { t: 'Tiền cuối kỳ', b: 1, v: p => ['111', '112', '113'].reduce((s, a) => s + bal(a, p.to), 0) },
    ];
    const th = [
      { t: 'Thuế GTGT đầu ra (Có 3331)', v: p => mv('3331', p, 'C') },
      { t: 'Thuế GTGT đầu vào (Nợ 133)', v: p => mv('133', p, 'N') },
      { t: 'Thuế TNCN khấu trừ (Có 3335)', v: p => mv('3335', p, 'C') },
      { t: 'BHXH, BHYT, BHTN, KPCĐ phát sinh (Có 338x)', v: p => ['3382', '3383', '3384', '3386'].reduce((s, a) => s + mv(a, p, 'C'), 0) },
      { t: 'Chi phí lương (Có 334)', v: p => mv('334', p, 'C') },
      { t: 'Đã nộp ngân sách (Nợ 333)', v: p => mv('333', p, 'N') },
    ];
    const kh = [
      { t: 'Mua vào nhập kho (Nợ 15x)', v: p => ['152', '153', '155', '156'].reduce((s, a) => s + mv(a, p, 'N'), 0) },
      { t: 'Xuất kho (Có 15x)', v: p => ['152', '153', '155', '156'].reduce((s, a) => s + mv(a, p, 'C'), 0) },
      { t: 'Bán chịu (Nợ 131)', v: p => mv('131', p, 'N') },
      { t: 'Thu nợ khách hàng (Có 131)', v: p => mv('131', p, 'C') },
      { t: 'Mua chịu (Có 331)', v: p => mv('331', p, 'C') },
      { t: 'Trả nợ người bán (Nợ 331)', v: p => mv('331', p, 'N') },
    ];
    const cl = S().closes || {},
      stt =
        '<div class="card flat" style="padding:8px 12px"><div class="row" style="gap:6px;flex-wrap:wrap;align-items:center"><b class="small">Chốt sổ:</b>' +
        ps
          .map(p => {
            const c = cl[p.key],
              d = c && KT.closeDiff ? KT.closeDiff(p.key) : [];
            return (
              '<span class="pill ' +
              (c ? (d.length ? 'bad' : 'ok') : '') +
              '" title="' +
              (c ? 'Chốt ' + D.fmt(c.t.slice(0, 10)) : 'Chưa chốt') +
              '">' +
              E(p.l) +
              (c ? (d.length ? ' ✗' : ' ✓') : '') +
              '</span>'
            );
          })
          .join('') +
        '<button class="btn sm" data-a="bckyks">Mở Khóa sổ</button></div></div>';
    const ys = [
      ...new Set(
        S()
          .journal.map(l => +String(D.parse(l.ng) || '').slice(0, 4))
          .filter(Boolean),
      ),
    ];
    if (!ys.includes(st.y)) ys.push(st.y);
    ys.sort();
    return (
      '<div class="ph"><div><h1>Báo cáo theo tháng, quý, năm</h1><div class="sub">Các kỳ đặt cạnh nhau để so sánh; số đầu kỳ của kỳ sau là số cuối kỳ của kỳ trước. Số âm để trong ngoặc.</div></div><span class="sp"></span><button class="btn" data-a="xlspage">Xuất Excel</button></div>' +
      '<div class="row" style="gap:8px;align-items:center;margin-bottom:8px"><div class="tabs" style="margin:0">' +
      [
        ['M', 'Theo tháng'],
        ['Q', 'Theo quý'],
        ['Y', 'Theo năm'],
      ]
        .map(([k, t]) => '<button class="' + (st.k === k ? 'on' : '') + '" data-a="bckyk" data-k="' + k + '">' + t + '</button>')
        .join('') +
      '</div>' +
      (st.k !== 'Y'
        ? '<select data-c="bckyy">' +
          ys.map(y => '<option' + (y === st.y ? ' selected' : '') + '>' + y + '</option>').join('') +
          '</select><label class="small" style="display:flex;gap:4px;align-items:center"><input type="checkbox" data-c="bckycut"' +
          (st.cut ? ' checked' : '') +
          '> Chỉ các kỳ có dữ liệu</label>'
        : '') +
      '</div>' +
      stt +
      tbl('Kết quả kinh doanh', kq, 'Theo mẫu B02-DN, số liệu từng kỳ (không tính bút toán kết chuyển 911).') +
      tbl('Tình hình tài chính cuối kỳ', tc, 'Số dư tại ngày cuối mỗi kỳ (cột Lũy kế = cuối kỳ cuối cùng).') +
      tbl('Dòng tiền (111, 112, 113)', dt, 'Không tính chuyển tiền nội bộ giữa quỹ và ngân hàng.') +
      tbl('Thuế, lương và bảo hiểm', th) +
      tbl('Mua bán, công nợ và kho', kh)
    );
  });
  UI.act.bckyk = el => {
    UI.sub.bcky.k = el.dataset.k;
    UI.render();
  };
  UI.chg.bckyy = KT.lop(el => {
    UI.sub.bcky.y = +el.value;
    UI.render();
  });
  UI.chg.bckycut = el => {
    UI.sub.bcky.cut = el.checked;
    UI.render();
  };
  UI.act.bckyks = () => UI.go('khoaso');
})(window);
