// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== KHÓA SỔ, CHỐT SỐ DƯ VÀ CHUYỂN SỐ DƯ ĐẦU KỲ =====
   Chốt tháng / quý / năm: lưu ảnh số dư cuối kỳ (sổ cái, chi tiết công nợ theo đối tượng, tồn kho theo mã hàng) làm số dư đầu kỳ của kỳ sau.
   Đóng sổ năm: chốt năm, khóa sổ, chuyển lợi nhuận năm nay (4212) sang năm trước (4211) ngày 01/01 năm sau; tùy chọn chuyển sổ năm cũ vào lưu trữ
   và đưa số dư cuối năm thành số dư đầu kỳ của sổ năm mới (mở lại được). Sau khi chốt, nếu số liệu kỳ đó bị đổi, Kiểm tra dữ liệu báo C01. */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    E = KT.esc,
    S = () => KT.S,
    f = KT.f;
  const PARTY = /^(131|331|136|336|138|338|141|334|244|344|3388|1388)/;
  /** ảnh số dư tại ngày `to`: gl {tk: số dư Nợ−Có}, sub {tk|đối tượng: số dư}, stock {mã hàng: [số lượng, giá trị, tk]} */
  KT.closeSnap = to => {
    const L = KT.compute(),
      gl = {},
      sub = {},
      stock = {};
    S().opening.forEach(o => {
      const v = KT.num(o.no) - KT.num(o.co);
      if (!o.tk) return;
      gl[o.tk] = (gl[o.tk] || 0) + v;
      if (o.dt) sub[o.tk + '|' + o.dt] = (sub[o.tk + '|' + o.dt] || 0) + v;
    });
    const ga = a => (/^[5-9]/.test(a) ? a.slice(0, 3) : a); // TK doanh thu, chi phí, 911: gộp về cấp 1 (cuối kỳ phải bằng 0)
    L.lines.forEach(l => {
      if (l.date > to) return;
      gl[ga(l.no)] = (gl[ga(l.no)] || 0) + l.amt;
      gl[ga(l.co)] = (gl[ga(l.co)] || 0) - l.amt;
    });
    for (const [acc, arr] of L.byAcc) {
      if (!PARTY.test(acc) || acc.length !== 3) continue;
      for (const e of arr) {
        if (e.l.date > to || !e.p) continue;
        const k = (e.s === 'N' ? e.l.no : e.l.co) + '|' + e.p;
        sub[k] = (sub[k] || 0) + (e.s === 'N' ? e.l.amt : -e.l.amt);
      }
    }
    const codes = new Set([
      ...L.stockEv.keys(),
      ...S()
        .opening.filter(o => o.vt)
        .map(o => o.vt),
    ]);
    codes.forEach(vt => {
      const o = L.openTbl('15', { vt });
      let q = o.q,
        v = o.n - o.c;
      for (const ev of L.stockEv.get(vt) || [])
        if (ev.l.date <= to) {
          q += ev.dq;
          v += ev.dv;
        }
      const it = L.items.get(vt);
      if (Math.abs(q) > 1e-6 || Math.abs(v) > 0.5) stock[vt] = [KT.rnd(q * 1000) / 1000, KT.rnd(v), (it && it.tk) || ''];
    });
    const rnd = o => {
      Object.keys(o).forEach(k => {
        o[k] = KT.rnd(o[k]);
        if (!o[k]) delete o[k];
      });
      return o;
    };
    return { gl: rnd(gl), sub: rnd(sub), stock };
  };
  const cmp = (a, b) => {
    const d = [];
    const ks = new Set([...Object.keys(a.gl || {}), ...Object.keys(b.gl || {})]);
    ks.forEach(k => {
      const x = (a.gl || {})[k] || 0,
        y = (b.gl || {})[k] || 0;
      if (Math.abs(x - y) > 1) d.push([k, x, y]);
    });
    return d;
  };
  const dc = { v: -1, m: {} };
  KT.closeDiff = key => {
    const c = (S().closes || {})[key];
    if (!c) return [];
    if (dc.v !== KT.version) {
      dc.v = KT.version;
      dc.m = {};
    }
    return dc.m[key] || (dc.m[key] = cmp(c.snap, KT.closeSnap(c.to)));
  };
  const perOf = key => {
    const [k, v] = key.split(':');
    if (k === 'M') return { k, from: D.bom(v), to: D.eom(v), label: 'Tháng ' + v.slice(5) + '/' + v.slice(0, 4) };
    if (k === 'Q') {
      const y = +v.slice(0, 4),
        q = +v.slice(6);
      const [a, b] = D.qRange(y, q);
      return { k, from: a, to: b, label: 'Quý ' + q + '/' + y };
    }
    return { k, from: v + '-01-01', to: v + '-12-31', label: 'Năm ' + v };
  };
  KT.perOf = perOf;
  /** điều kiện trước khi chốt kỳ */
  const preCheck = key => {
    const p = perOf(key),
      L = KT.compute(),
      out = [];
    const ne = L.issues.filter(i => i.sev === 'err' && i.date >= p.from && i.date <= p.to).length;
    if (ne) out.push(ne + ' lỗi trong kỳ (Kiểm tra dữ liệu)');
    const au = KT.audit().filter(i => {
      if (!/^(T06|K0\d|X0[89])$/.test(i.code)) return false;
      const d = i.kcm ? D.eom(i.kcm) : String(D.parse(i.date) || '');
      return d >= p.from && d <= p.to;
    });
    if (au.length)
      out.push(au.length + ' vấn đề kết chuyển / bút toán tự động chưa xử lý (' + [...new Set(au.map(i => i.code))].join(', ') + ')');
    const ky = KT.auto.kyKC(p.to.slice(0, 7)),
      dau = ky.from < p.from ? ky.from : p.from; // kết chuyển theo quý, năm: giữa kỳ thì doanh thu, chi phí còn số là đúng
    const left =
      ky.to > p.to
        ? []
        : ['511', '515', '711', '632', '635', '641', '642', '811', '821', '911']
            .map(a => [a, (x => x.n - x.c)(L.mov(a, dau, p.to))])
            .filter(x => Math.abs(x[1]) > 1);
    if (left.length) out.push('Chưa kết chuyển hết: ' + left.map(x => x[0]).join(', '));
    if (p.k !== 'M') {
      const ms = [];
      let m = p.from.slice(0, 7);
      while (m <= p.to.slice(0, 7)) {
        if (KT.S.journal.some(l => !l.tag && String(l.ng || '').slice(0, 7) === m) && !(S().closes || {})['M:' + m])
          ms.push(m.slice(5) + '/' + m.slice(0, 4));
        m = D.addMonths(m, 1);
      }
      if (ms.length) out.push('Chưa chốt tháng ' + ms.join(', '));
    }
    try {
      const y0 = p.to.slice(0, 7),
        t = KT.thuChot(y0),
        n = t.but.length,
        r = t.nv.rows.filter(x => /thieu|thua/.test(x.tt)),
        h = [];
      for (let m = p.from.slice(0, 7); m <= y0; m = D.addMonths(m, 1))
        KT.dauHieu(m).forEach(x => {
          if (!h.some(z => z.k === x.k)) h.push(x);
        });
      if (n) out.push('Còn ' + n + ' bút toán cuối kỳ chưa ghi (lương, khấu hao, trích thuế, kết chuyển)');
      r.forEach(x => out.push(x.t + ' ' + x.ky.toLowerCase() + ': phải tính ' + KT.f(x.tinh) + ', sổ ghi ' + (KT.f(x.so) || 0)));
      if (h.length) out.push(h.length + ' khoản thuế, phí có dấu hiệu phát sinh chưa xác nhận');
    } catch (e) {
      console.error(e);
    }
    return out;
  };
  const tuGhi = to => {
    const n = KT.thuChot(to.slice(0, 7)).but.length;
    return n
      ? '<label class="small" style="display:flex;gap:6px;align-items:center;margin:6px 0"><input type="checkbox" id="cpauto" checked> Tự ghi ' +
          n +
          ' bút toán cuối kỳ còn thiếu trước khi chốt (lương, khấu hao, trích thuế phí, kết chuyển)</label>'
      : '';
  };
  const chayTuGhi = (to, fn) => {
    const c = document.getElementById('cpauto'),
      g = !!(c && c.checked);
    KT.motBuoc(() => {
      if (g) KT.autoRunAll(to.slice(0, 7));
      fn();
    }, true);
  };
  KT.closePeriod = (key, opt) => {
    const p = perOf(key);
    S().closes = S().closes || {};
    const prev = S().closes[key];
    S().closes[key] = {
      k: p.k,
      from: p.from,
      to: p.to,
      t: new Date().toISOString(),
      snap: KT.closeSnap(p.to),
      note: (opt && opt.note) || (prev && prev.note) || '',
    };
    if (opt && opt.lock && (!S().lockedUntil || S().lockedUntil < p.to)) {
      S().lockedUntil = p.to;
      S().lockedAt = new Date().toISOString();
    }
  };

  /** đóng sổ năm: chốt + khóa + chuyển 4212 → 4211 ngày 01/01 năm sau (+ tùy chọn chuyển sổ năm cũ vào lưu trữ) */
  KT.closeYear = (y, opt) => {
    const yEnd = y + '-12-31',
      nx = y + 1 + '-01-01',
      A = KT.auto;
    KT.closePeriod('Y:' + y, { lock: opt.lock });
    const has = a => KT.acc.has(a);
    const tag = A.tagOf('cn', String(y));
    S().journal = S().journal.filter(l => l.tag !== tag);
    if (has('4211')) {
      KT.touch(true);
      const g0 = KT.closeSnap(yEnd).gl;
      ['4212', '421'].forEach(src => {
        const b = g0[src] || 0;
        if (!(Math.abs(b) > 0.5) || (src === '4212' && !has('4212'))) return;
        S().journal.push({
          ct: 'CN' + String(y + 1).slice(2) + '-01',
          ng: nx,
          no: b < 0 ? src : '4211',
          co: b < 0 ? '4211' : src,
          st: KT.rnd(Math.abs(b)),
          dg: 'Kết chuyển lợi nhuận sau thuế năm ' + y + ' sang lợi nhuận năm trước (TK ' + src + ' → 4211)',
          tag,
          id: KT.newId(),
          mod: D.today(),
        });
      });
    }
    if (opt.archive) {
      KT.touch(true);
      const snap = KT.closeSnap(yEnd),
        op = [];
      Object.keys(snap.gl).forEach(tk => {
        const v = snap.gl[tk];
        if (/^15/.test(tk)) return;
        const subs = Object.keys(snap.sub).filter(k => k.split('|')[0] === tk);
        let rest = v;
        subs.forEach(k => {
          const x = snap.sub[k];
          rest -= x;
          op.push({ tk, dt: k.split('|')[1], vt: '', sl: '', no: x > 0 ? x : 0, co: x < 0 ? -x : 0 });
        });
        if (Math.abs(rest) > 0.5) op.push({ tk, dt: '', vt: '', sl: '', no: rest > 0 ? rest : 0, co: rest < 0 ? -rest : 0 });
      });
      Object.keys(snap.gl)
        .filter(tk => /^15/.test(tk))
        .forEach(tk => {
          let rest = snap.gl[tk];
          Object.keys(snap.stock)
            .filter(vt => (snap.stock[vt][2] || '') === tk || (!snap.stock[vt][2] && tk.startsWith('15')))
            .forEach(vt => {
              const [q, v] = snap.stock[vt];
              if (snap.stock[vt]._used) return;
              snap.stock[vt]._used = 1;
              rest -= v;
              op.push({ tk, dt: '', vt, sl: q, no: v > 0 ? v : 0, co: v < 0 ? -v : 0 });
            });
          if (Math.abs(rest) > 0.5) op.push({ tk, dt: '', vt: '', sl: '', no: rest > 0 ? rest : 0, co: rest < 0 ? -rest : 0 });
        });
      S().archive = S().archive || {};
      S().archive[y] = {
        t: new Date().toISOString(),
        journal: S().journal.filter(l => (D.parse(l.ng) || '') <= yEnd),
        opening: S().opening,
        fyStart: S().company.fyStart,
      };
      S().journal = S().journal.filter(l => (D.parse(l.ng) || '') > yEnd);
      S().opening = op.map(o => Object.assign(o, { no: KT.rnd(o.no), co: KT.rnd(o.co) }));
      S().company.fyStart = nx;
    }
  };
  KT.reopenYear = y => {
    const a = (S().archive || {})[y];
    if (!a) return false;
    S().journal = a.journal.concat(S().journal);
    S().opening = a.opening;
    if (a.fyStart) S().company.fyStart = a.fyStart;
    delete S().archive[y];
    return true;
  };

  /* ---------- giao diện ---------- */
  const months = () => {
    const ms = [
      ...new Set(
        S()
          .journal.filter(l => !l.tag)
          .map(l => String(D.parse(l.ng) || '').slice(0, 7))
          .filter(Boolean),
      ),
    ].sort();
    if (!ms.length) return [];
    const out = [];
    let m = ms[0];
    while (m <= ms[ms.length - 1] && out.length < 240) {
      out.push(m);
      m = D.addMonths(m, 1);
    }
    return out;
  };
  const stCell = key => {
    const c = (S().closes || {})[key];
    if (!c) return '<span class="pill">Chưa chốt</span>';
    const d = KT.closeDiff(key);
    return (
      '<span class="pill ' +
      (d.length ? 'bad' : 'ok') +
      '" title="Chốt lúc ' +
      E(c.t.replace('T', ' ').slice(0, 16)) +
      '">' +
      (d.length ? 'Đã chốt, số liệu đã đổi (' + d.length + ' TK)' : 'Đã chốt ' + D.fmt(c.t.slice(0, 10))) +
      '</span>'
    );
  };
  const btns = key => {
    const c = (S().closes || {})[key];
    return (
      '<button class="btn sm' +
      (c ? '' : ' pri') +
      '" data-a="cpgo" data-k="' +
      key +
      '">' +
      (c ? 'Chốt lại' : 'Chốt') +
      '</button>' +
      (c
        ? '<button class="btn sm" data-a="cpview" data-k="' +
          key +
          '">Số dư chuyển kỳ sau</button><button class="btn sm" data-a="cpdel" data-k="' +
          key +
          '">Bỏ chốt</button>'
        : '')
    );
  };
  UI.route('khoaso', 'Khóa sổ, chuyển số dư', 'Sổ sách & báo cáo', true, () => {
    const ms = months(),
      ys = [...new Set(ms.map(m => +m.slice(0, 4)))],
      arc = S().archive || {};
    const rowsY = ys
      .map(y => {
        const qs = [1, 2, 3, 4].filter(q => ms.some(m => +m.slice(0, 4) === y && Math.ceil(+m.slice(5) / 3) === q));
        return (
          '<div class="card"><div class="row" style="align-items:center"><h2 style="flex:1">Năm ' +
          y +
          '</h2>' +
          stCell('Y:' + y) +
          '<button class="btn sm pri" data-a="cyopen" data-y="' +
          y +
          '">' +
          ((S().closes || {})['Y:' + y] ? 'Đóng sổ lại năm ' + y : 'Đóng sổ năm ' + y) +
          '</button>' +
          ((S().closes || {})['Y:' + y]
            ? '<button class="btn sm" data-a="cpview" data-k="Y:' + y + '">Số dư chuyển sang ' + (y + 1) + '</button>'
            : '') +
          '</div>' +
          '<div class="tw"><table class="t"><thead><tr><th>Kỳ</th><th>Trạng thái</th><th></th></tr></thead><tbody>' +
          qs
            .map(q => {
              const mq = ms.filter(m => +m.slice(0, 4) === y && Math.ceil(+m.slice(5) / 3) === q);
              return (
                mq
                  .map(
                    m =>
                      '<tr><td>Tháng ' +
                      m.slice(5) +
                      '/' +
                      y +
                      '</td><td>' +
                      stCell('M:' + m) +
                      '</td><td class="nw">' +
                      btns('M:' + m) +
                      '</td></tr>',
                  )
                  .join('') +
                '<tr style="background:var(--surface2)"><td><b>Quý ' +
                q +
                '/' +
                y +
                '</b></td><td>' +
                stCell('Q:' + y + '-Q' + q) +
                '</td><td class="nw">' +
                btns('Q:' + y + '-Q' + q) +
                '</td></tr>'
              );
            })
            .join('') +
          '</tbody></table></div></div>'
        );
      })
      .join('');
    return (
      '<div class="ph"><div><h1>Khóa sổ, chốt số dư và chuyển số dư đầu kỳ</h1><div class="sub">Chốt từng tháng, quý, năm: lưu số dư cuối kỳ của sổ cái, công nợ từng đối tượng và tồn kho từng mã hàng; số đó là số dư đầu kỳ của kỳ sau. Đóng sổ năm thì khóa sổ và chuyển lợi nhuận sang năm sau.</div></div></div>' +
      '<div class="notice small">Thứ tự nên làm: sửa hết lỗi → sinh bút toán tự động và kết chuyển 911 của tháng → <b>Chốt tháng</b> → hết quý <b>Chốt quý</b> → cuối năm <b>Đóng sổ năm</b>. Đã chốt mà sau đó số liệu kỳ đó bị sửa, trạng thái chuyển đỏ và Kiểm tra dữ liệu báo lỗi C01 kèm đề xuất. Khóa sổ hiện tại: <b>' +
      (S().lockedUntil ? 'đến ' + D.fmt(S().lockedUntil) : 'chưa khóa') +
      '</b>.</div>' +
      (ms.length ? rowsY : '<div class="card">Chưa có dữ liệu để chốt.</div>') +
      (Object.keys(arc).length
        ? '<div class="card"><h2>Sổ các năm đã chuyển vào lưu trữ</h2><table class="t"><thead><tr><th>Năm</th><th>Chuyển lúc</th><th class="r">Số dòng</th><th></th></tr></thead><tbody>' +
          Object.keys(arc)
            .sort()
            .map(
              y =>
                '<tr><td>' +
                y +
                '</td><td>' +
                D.fmt(arc[y].t.slice(0, 10)) +
                '</td><td class="r">' +
                arc[y].journal.length +
                '</td><td class="nw"><button class="btn sm" data-a="cyreopen" data-y="' +
                y +
                '">Mở lại sổ năm ' +
                y +
                '</button></td></tr>',
            )
            .join('') +
          '</tbody></table></div>'
        : '')
    );
  });
  UI.act.cpgo = el => {
    const key = el.dataset.k,
      p = perOf(key),
      pc = preCheck(key);
    UI.modal(
      'Chốt ' + p.label.toLowerCase(),
      (pc.length
        ? '<div class="notice warn small"><b>Chưa đủ điều kiện chốt:</b><ul style="margin:4px 0 0 18px">' +
          pc.map(x => '<li>' + E(x) + '</li>').join('') +
          '</ul>Vẫn có thể chốt, số dư lưu theo số liệu hiện tại.</div>'
        : '<div class="notice ok small">Đủ điều kiện chốt: không có lỗi, đã kết chuyển hết.</div>') +
        '<p class="small">Lưu số dư cuối ' +
        p.label.toLowerCase() +
        ' (' +
        D.fmt(p.to) +
        ')  làm số dư đầu kỳ kỳ sau.</p>' +
        tuGhi(p.to) +
        '<label class="small" style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="cplock"' +
        (pc.length ? '' : ' checked') +
        '> Khóa sổ đến ' +
        D.fmt(p.to) +
        ' (không cho thêm, sửa chứng từ của kỳ này)</label><label class="f" style="margin-top:6px">Ghi chú<input id="cpnote" placeholder="vd: đã đối chiếu sổ phụ, kiểm kê quỹ"></label>',
      '<button class="btn" data-a="close">Hủy</button><button class="btn pri" data-a="cpok" data-k="' + key + '">Chốt</button>',
    );
  };
  UI.act.cpok = el => {
    const key = el.dataset.k,
      p = perOf(key),
      lock = !!(document.getElementById('cplock') || {}).checked,
      note = ((document.getElementById('cpnote') || {}).value || '').trim();
    chayTuGhi(p.to, () => {
      KT.closePeriod(key, { lock, note });
      KT.touch(true);
    });
    KT.logAct &&
      KT.logAct('Chốt số dư ' + p.label.toLowerCase() + (lock ? ', khóa sổ đến ' + D.fmt(p.to) : '') + (note ? ' – ' + note : ''), 1);
    KT.touch(true);
    UI.closeModal();
    UI.render();
    UI.toast('Đã chốt ' + p.label.toLowerCase());
  };
  UI.act.cpdel = el => {
    const key = el.dataset.k,
      p = perOf(key);
    UI.ask(
      'Bỏ chốt ' +
        p.label.toLowerCase() +
        '? Không ảnh hưởng số liệu, chỉ xóa bản số dư đã lưu.' +
        (S().lockedUntil && S().lockedUntil >= p.from
          ? ' Khóa sổ (đến ' + D.fmt(S().lockedUntil) + ') giữ nguyên, mở khóa ở Công ty & hệ thống nếu cần.'
          : ''),
      'Bỏ chốt',
      () => {
        delete S().closes[key];
        KT.logAct && KT.logAct('Bỏ chốt ' + p.label.toLowerCase(), 1);
        KT.touch(true);
        UI.closeModal();
        UI.render();
      },
    );
  };
  UI.act.cpview = el => {
    const key = el.dataset.k,
      c = (S().closes || {})[key],
      p = perOf(key);
    if (!c) return;
    const now = KT.closeSnap(c.to),
      d = KT.closeDiff(key),
      pm = new Map(
        S()
          .partners.concat(S().employees)
          .map(x => [x.code, x.name]),
      ),
      im = new Map(S().items.map(x => [x.code, x.name]));
    const nx = D.addDays(p.to, 1),
      gl = Object.keys(c.snap.gl).sort(),
      sub = Object.keys(c.snap.sub).sort(),
      st = Object.keys(c.snap.stock).sort(),
      nb = v => (v > 0 ? f(v) : ''),
      nc = v => (v < 0 ? f(-v) : '');
    UI.modal(
      'Số dư cuối ' + p.label.toLowerCase() + ' = số dư đầu kỳ từ ' + D.fmt(nx),
      '<div class="muted small">Chốt lúc ' +
        E(c.t.replace('T', ' ').slice(0, 16)) +
        (c.note ? ' · ' + E(c.note) : '') +
        '</div>' +
        (d.length
          ? '<div class="notice bad small">Số liệu hiện tại khác số đã chốt ở ' +
            d.length +
            ' tài khoản: ' +
            d
              .slice(0, 8)
              .map(x => x[0] + ' (chốt ' + f(x[1]) + ', nay ' + f(x[2]) + ')')
              .join('; ') +
            '</div>'
          : '<div class="notice ok small">Khớp với số liệu hiện tại.</div>') +
        '<h3>Sổ cái</h3><div class="tw" style="max-height:30vh"><table class="t"><thead><tr><th>TK</th><th>Tên</th><th class="r">Dư Nợ</th><th class="r">Dư Có</th><th class="r">Hiện tại</th></tr></thead><tbody>' +
        gl
          .map(k => {
            const v = c.snap.gl[k],
              n = now.gl[k] || 0;
            return (
              '<tr><td>' +
              k +
              '</td><td>' +
              E(KT.acc.name(k) || '') +
              '</td><td class="r">' +
              nb(v) +
              '</td><td class="r">' +
              nc(v) +
              '</td><td class="r' +
              (Math.abs(n - v) > 1 ? '" style="color:var(--bad)' : '') +
              '">' +
              f(n) +
              '</td></tr>'
            );
          })
          .join('') +
        '</tbody></table></div>' +
        (sub.length
          ? '<h3>Công nợ theo đối tượng</h3><div class="tw" style="max-height:26vh"><table class="t"><thead><tr><th>TK</th><th>Đối tượng</th><th class="r">Dư Nợ</th><th class="r">Dư Có</th></tr></thead><tbody>' +
            sub
              .map(k => {
                const [tk, dt] = k.split('|'),
                  v = c.snap.sub[k];
                return (
                  '<tr><td>' +
                  tk +
                  '</td><td>' +
                  E(dt) +
                  ' ' +
                  E(pm.get(dt) || '') +
                  '</td><td class="r">' +
                  nb(v) +
                  '</td><td class="r">' +
                  nc(v) +
                  '</td></tr>'
                );
              })
              .join('') +
            '</tbody></table></div>'
          : '') +
        (st.length
          ? '<h3>Tồn kho theo mã hàng</h3><div class="tw" style="max-height:26vh"><table class="t"><thead><tr><th>Mã</th><th>Tên</th><th class="r">Số lượng</th><th class="r">Giá trị</th></tr></thead><tbody>' +
            st
              .map(
                k =>
                  '<tr><td>' +
                  E(k) +
                  '</td><td>' +
                  E(im.get(k) || '') +
                  '</td><td class="r">' +
                  KT.fq(c.snap.stock[k][0]) +
                  '</td><td class="r">' +
                  f(c.snap.stock[k][1]) +
                  '</td></tr>',
              )
              .join('') +
            '</tbody></table></div>'
          : ''),
      '<button class="btn" data-a="close">Đóng</button>' +
        (d.length ? '<button class="btn pri" data-a="cpgo" data-k="' + key + '">Chốt lại theo số hiện tại</button>' : ''),
      true,
    );
  };
  UI.act.cyopen = el => {
    const y = +el.dataset.y,
      pc = preCheck('Y:' + y),
      has = KT.acc.has('4211');
    UI.modal(
      'Đóng sổ năm ' + y,
      (pc.length
        ? '<div class="notice warn small"><b>Chưa đủ điều kiện:</b><ul style="margin:4px 0 0 18px">' +
          pc.map(x => '<li>' + E(x) + '</li>').join('') +
          '</ul></div>'
        : '<div class="notice ok small">Đủ điều kiện đóng sổ năm ' + y + '.</div>') +
        '<p class="small">Đóng sổ năm sẽ:</p><ol class="small" style="margin:0 0 6px 18px"><li>Chốt số dư cuối năm 31/12/' +
        y +
        ' (sổ cái, công nợ, tồn kho) làm số dư đầu kỳ năm ' +
        (y + 1) +
        '.</li>' +
        (has
          ? '<li>Ghi bút toán ngày 01/01/' +
            (y + 1) +
            ' chuyển lợi nhuận năm nay (4212, hoặc 421 nếu kết chuyển vào 421) sang lợi nhuận năm trước (4211).</li>'
          : '<li class="muted">Hệ thống tài khoản chưa có 4211 nên không chuyển lợi nhuận năm.</li>') +
        '</ol>' +
        tuGhi(y + '-12-31') +
        '<label class="small" style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="cylock" checked> Khóa sổ đến 31/12/' +
        y +
        '</label>' +
        '<label class="small" style="display:flex;gap:6px;align-items:center;margin-top:4px"><input type="checkbox" id="cyarc"> Chuyển sổ năm ' +
        y +
        ' vào lưu trữ, sổ năm ' +
        (y + 1) +
        ' bắt đầu bằng số dư đầu kỳ chi tiết (giảm dữ liệu; mở lại được bất cứ lúc nào)</label>',
      '<button class="btn" data-a="close">Hủy</button><button class="btn pri" data-a="cyok" data-y="' +
        y +
        '">Đóng sổ năm ' +
        y +
        '</button>',
    );
  };
  UI.act.cyok = el => {
    const y = +el.dataset.y,
      lock = !!(document.getElementById('cylock') || {}).checked,
      archive = !!(document.getElementById('cyarc') || {}).checked;
    chayTuGhi(y + '-12-31', () => {
      KT.closeYear(y, { lock, archive });
      KT.touch(true);
    });
    KT.logAct &&
      KT.logAct('Đóng sổ năm ' + y + (lock ? ', khóa sổ' : '') + (archive ? ', chuyển sổ năm ' + y + ' vào lưu trữ' : ''), 1, true);
    KT.touch(true);
    UI.closeModal();
    UI.render();
    UI.toast('Đã đóng sổ năm ' + y);
  };
  UI.act.cyreopen = el => {
    const y = +el.dataset.y;
    UI.ask(
      'Mở lại sổ năm ' + y + ' từ lưu trữ? Các bút toán năm ' + y + ' được đưa trở lại Sổ PS, số dư đầu kỳ trở về như trước khi chuyển.',
      'Mở lại',
      () => {
        KT.snapshot();
        KT.reopenYear(y);
        KT.logAct && KT.logAct('Mở lại sổ năm ' + y + ' từ lưu trữ', 1, true);
        KT.touch(true);
        UI.closeModal();
        UI.render();
      },
    );
  };
})(window);
