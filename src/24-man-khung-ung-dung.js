// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== GIAO DIỆN: khung ứng dụng, tiện ích, tổng quan, sổ PS, nhập theo mẫu, dán từ Excel, kiểm tra ===== */
(function (G) {
  'use strict';
  const KT = G.KT,
    D = KT.d,
    E = KT.esc;
  const UI = (KT.ui = {
    at: 'dash',
    per: null,
    sub: {},
    ps: { ym: '', q: '', only: '', page: null, wide: true },
    routes: {},
    act: {},
    chg: {},
  });
  const $ = (s, r) => (r || document).querySelector(s),
    $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  UI.$ = $;
  UI.$$ = $$;
  const S = () => KT.S;

  /* ---------- tiện ích hiển thị ---------- */
  UI.fv = (c, v) => {
    if (v == null || v === '') return '';
    switch (c.f) {
      case 'd':
        return D.fmt(v);
      case 'n':
        return KT.f(v);
      case 'p':
        return KT.fp(v);
      case 'q':
        return KT.fq(v);
      case '%':
        return KT.pct(v);
      default:
        return E(v);
    }
  };
  UI.isNumCol = c => c.f === 'n' || c.f === 'p' || c.f === 'q' || c.f === '%';
  UI.repTable = KT.lop((r, o) => {
    o = o || {};
    const cols = r.cols;
    const th = cols
      .map(
        c =>
          '<th class="' +
          (c.a === 'r' || UI.isNumCol(c) ? 'r' : c.a === 'c' ? 'c' : '') +
          '"' +
          (c.w && !o.exp ? ' style="min-width:' + Math.min(c.w, 360) + 'px"' : '') +
          '>' +
          E(c.t) +
          '</th>',
      )
      .join('');
    const body = r.rows
      .map(
        row =>
          '<tr class="' +
          (row._cls || '') +
          '">' +
          cols
            .map(c => {
              const v = row[c.k];
              const num = UI.isNumCol(c);
              const neg = num && typeof v === 'number' && v < -0.5;
              return (
                '<td class="' + (c.a === 'r' || num ? 'r' : c.a === 'c' ? 'c' : '') + (neg ? ' neg' : '') + '">' + UI.fv(c, v) + '</td>'
              );
            })
            .join('') +
          '</tr>',
      )
      .join('');
    return '<table class="t"><thead><tr>' + th + '</tr></thead><tbody>' + body + '</tbody></table>';
  });
  UI.repHead = r => {
    const c = S().company;
    return (
      '<div class="rep-co"><b>' +
      E(c.name) +
      '</b>' +
      (c.address ? '<br>' + E(c.address) : '') +
      (c.mst ? ' · MST ' + E(c.mst) : '') +
      '</div><div class="rep-h"><span class="faint small">' +
      E(r.form || '') +
      '</span><b>' +
      E(r.title) +
      '</b><span class="muted">' +
      E(r.sub || '') +
      '</span></div>'
    );
  };
  UI.report = KT.lop((r, o) => {
    o = o || {};
    if (r.tables)
      return (
        UI.repHead(r) +
        r.tables
          .map(
            t =>
              '<h3 style="margin:14px 0 6px">' +
              E(t.title) +
              '</h3><div class="tw"><table class="t"><thead><tr>' +
              t.head.map((h, i) => '<th class="' + (i ? 'r' : '') + '">' + E(h) + '</th>').join('') +
              '</tr></thead><tbody>' +
              t.rows
                .map(
                  rw =>
                    '<tr>' +
                    rw
                      .map(
                        (x, i) =>
                          '<td class="' + (i ? 'r' : '') + '">' + (typeof x === 'number' ? KT.fp(x) : E(x == null ? '' : x)) + '</td>',
                      )
                      .join('') +
                    '</tr>',
                )
                .join('') +
              '</tbody></table></div>',
          )
          .join('')
      );
    return UI.repHead(r) + '<div class="tw">' + UI.repTable(r, o) + '</div>';
  });
  UI.signs = () => {
    const c = S().company;
    return (
      '<div class="row" style="justify-content:space-around;margin-top:22px;text-align:center"><div><b>Người lập biểu</b><br><span class="faint small">(Ký, họ tên)</span><br><br><br>' +
      E(c.nguoiLap) +
      '</div><div><b>Kế toán trưởng</b><br><span class="faint small">(Ký, họ tên)</span><br><br><br>' +
      E(c.ktt) +
      '</div><div><b>Giám đốc</b><br><span class="faint small">(Ký, họ tên, đóng dấu)</span><br><br><br>' +
      E(c.giamDoc) +
      '</div></div>'
    );
  };

  /* ---------- xuất file ---------- */
  UI.exportReport = KT.lop(r => {
    const num = c => UI.isNumCol(c);
    const t = r.tables
      ? r.tables
          .map(
            x =>
              '<table><tr><th colspan="' +
              x.head.length +
              '">' +
              E(x.title) +
              '</th></tr><tr>' +
              x.head.map(h => '<th>' + E(h) + '</th>').join('') +
              '</tr>' +
              x.rows
                .map(
                  rw =>
                    '<tr>' +
                    rw.map(v => '<td>' + (typeof v === 'number' ? Math.round(v) : E(v == null ? '' : v)) + '</td>').join('') +
                    '</tr>',
                )
                .join('') +
              '</table><br>',
          )
          .join('')
      : '<table><tr>' +
        r.cols.map(c => '<th>' + E(c.t) + '</th>').join('') +
        '</tr>' +
        r.rows
          .map(
            row =>
              '<tr>' +
              r.cols
                .map(c => {
                  const v = row[c.k];
                  return (
                    '<td' +
                    (num(c) ? ' style="mso-number-format:\'#,##0\'"' : '') +
                    '>' +
                    (num(c) && typeof v === 'number'
                      ? c.f === 'q'
                        ? v
                        : c.f === '%'
                          ? v
                          : Math.round(v)
                      : c.f === 'd'
                        ? D.fmt(v)
                        : E(v == null ? '' : v)) +
                    '</td>'
                  );
                })
                .join('') +
              '</tr>',
          )
          .join('') +
        '</table>';
    UI.xls((r.form || 'bao-cao') + '-' + (r.title || '').slice(0, 24).replace(/\s+/g, '_'), r.title + ' ' + (r.sub || ''), t);
  });

  /* ---------- toast / modal ---------- */
  /* UI.inl = mã phần tử: đặt nội dung vào trang thay vì mở cửa sổ (dùng cho màn Lập chứng từ) */
  UI.modal = KT.lop((title, body, foot, wide) => {
    if (UI.inl) {
      const h = $('#' + UI.inl);
      if (h) {
        h.innerHTML =
          '<h2>' + E(title) + '</h2><div class="inl">' + body + '</div><div class="row inlf">' + (UI.inlFoot || foot || '') + '</div>';
        return;
      }
    }
    const cu = $('#modal h2'),
      tra = cu && cu.textContent === String(title) ? UI.nhoCho($('#mbody')) : null; // mở lại đúng cửa sổ đang xem
    UI.closeModal();
    const d = document.createElement('div');
    d.className = 'modal-bg';
    d.id = 'modal';
    d.innerHTML =
      '<div class="modal' +
      (wide ? ' wide' : '') +
      '" role="dialog" aria-modal="true" aria-label="' +
      E(title) +
      '"><header><h2>' +
      E(title) +
      '</h2><button class="btn sm" data-a="close">✕</button></header><div class="bd" id="mbody">' +
      body +
      '</div>' +
      (foot ? '<footer id="mfoot">' + foot + '</footer>' : '') +
      '</div>';
    d.addEventListener('mousedown', e => {
      if (e.target === d) UI.closeModal();
    });
    document.body.appendChild(d);
    if (tra) tra($('#mbody'));
    const f = $('input:not([type=hidden]),select,textarea', d);
    if (f && !d.contains(document.activeElement) && !('ontouchstart' in G)) f.focus({ preventScroll: !!tra });
  });
  UI.closeModal = () => {
    const m = $('#modal');
    if (m) m.remove();
    UI.cb = null;
  };
  /* phân trang dùng chung: ‹ Trước, Sau ›, Đầu, Cuối và ô gõ số trang (Enter để đi) */
  UI.pgState = {};
  UI.pagerHtml = (key, p, np, total, size) =>
    np <= 1
      ? ''
      : '<div class="row pager" style="justify-content:center;align-items:center;gap:6px;margin:8px 0;flex-wrap:wrap">' +
        '<button class="btn sm" data-a="pgo" data-k="' +
        E(key) +
        '" data-p="0"' +
        (p <= 0 ? ' disabled' : '') +
        ' title="Trang đầu">« Đầu</button><button class="btn sm" data-a="pgo" data-k="' +
        E(key) +
        '" data-p="' +
        (p - 1) +
        '"' +
        (p <= 0 ? ' disabled' : '') +
        '>‹ Trước</button>' +
        '<span class="muted small">Trang</span><input class="num" data-c="pgi" data-k="' +
        E(key) +
        '" data-np="' +
        np +
        '" value="' +
        (p + 1) +
        '" style="width:58px;text-align:center" title="Gõ số trang rồi bấm Enter" inputmode="numeric"><span class="muted small">/ ' +
        np +
        ' · dòng ' +
        (p * size + 1) +
        '–' +
        Math.min(total, (p + 1) * size) +
        ' / ' +
        total +
        '</span>' +
        '<button class="btn sm" data-a="pgo" data-k="' +
        E(key) +
        '" data-p="' +
        (p + 1) +
        '"' +
        (p >= np - 1 ? ' disabled' : '') +
        '>Sau ›</button><button class="btn sm" data-a="pgo" data-k="' +
        E(key) +
        '" data-p="' +
        (np - 1) +
        '"' +
        (p >= np - 1 ? ' disabled' : '') +
        ' title="Trang cuối">Cuối »</button></div>';
  UI.pager = (key, total, size) => {
    const np = Math.max(1, Math.ceil(total / size));
    let p = UI.pgState[key] || 0;
    if (p >= np) p = np - 1;
    if (p < 0) p = 0;
    UI.pgState[key] = p;
    return { a: p * size, b: Math.min(total, (p + 1) * size), p, np, html: UI.pagerHtml(key, p, np, total, size) };
  };
  const pgSet = (k, v, np) => {
    v = Math.max(0, Math.min(np == null ? v : np - 1, v));
    if (k === 'ps') UI.ps.page = v;
    else UI.pgState[k] = v;
    UI.render();
    const t = document.querySelector('#page .tw');
    if (t) t.scrollTop = 0;
  };
  UI.act.pgo = el => pgSet(el.dataset.k, +el.dataset.p);
  UI.chg.pgi = el => {
    const v = parseInt(String(el.value).replace(/\D/g, ''), 10);
    if (!v) {
      UI.toast('Gõ số trang từ 1 đến ' + el.dataset.np);
      return;
    }
    pgSet(el.dataset.k, v - 1, +el.dataset.np);
  };
  document.addEventListener(
    'keydown',
    e => {
      const el = e.target;
      if (e.key === 'Enter' && el && el.matches && el.matches('input[data-c="pgi"]')) {
        e.preventDefault();
        UI.chg.pgi(el);
      }
    },
    true,
  );
  UI.ask = (msg, label, fn, dng) => {
    UI.modal(
      'Xác nhận',
      '<p>' + msg + '</p>',
      '<button class="btn" data-a="close">Hủy</button><button class="btn ' +
        (dng ? 'dng' : 'pri') +
        '" data-a="ok">' +
        E(label || 'Đồng ý') +
        '</button>',
    );
    UI.cb = fn;
  };
  UI.act.close = () => UI.closeModal();
  UI.act.ok = () => {
    const f = UI.cb;
    UI.closeModal();
    if (f) f();
  };

  /* ---------- kỳ báo cáo ---------- */
  UI.initPer = KT.lop(() => {
    const L = KT.compute();
    const last = L.last || D.today();
    const y = +last.slice(0, 4),
      m = +last.slice(5, 7);
    UI.per = { k: 'month', y, m, q: Math.ceil(m / 3), from: last.slice(0, 4) + '-01-01', to: last };
  });
  UI.P = () => {
    if (!UI.per) UI.initPer();
    return KT.period(UI.per);
  };

  /* ---------- khung ---------- */
  /* Menu theo công việc: nhóm và thứ tự mục. Mục không có trong bảng (ví dụ bản HKD) giữ nhóm khai báo ở UI.route. */
  const NAVGROUPS = [
    ['Tổng quan', 'M3 11l9-7 9 7v9H3z', ['dash']],
    ['Nhập liệu', 'M4 5h16v14H4zM4 10h16M10 5v14', ['lap', 'nhap', 'maytt', 'ps', 'nn', 'dm_dk', 'xcheck']],
    ['Bút toán, kiểm tra', 'M4 7h11M4 12h8M4 17h6M15 15l2.5 2.5L22 12', ['tudong', 'sodo', 'chk', 'doichieu', 'khoaso']],
    [
      'Chứng từ, sổ quản lý',
      'M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM9 9h6M9 13h6',
      ['ctu', 'soql', 'dinhmuc', 'hoadon', 'mauct', 'luat'],
    ],
    ['Sổ sách, báo cáo', 'M4 20V10M10 20V4M16 20v-8M21 20H3', ['sach', 'bctc', 'bcky', 'in']],
    [
      'Thuế',
      'M5 19L19 5M7 7h.01M17 17h.01',
      ['gtgt', 'hoanthue', 'tndn', 'gdlk', 'tncn', 'nhathau', 'khbs', 'diadiem', 'thuehk', 'lich', 'nghiavu', 'monbai'],
    ],
    [
      'Lương, bảo hiểm',
      'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.5-4 3-6 6.5-6s6 2 6.5 6M17 11a3 3 0 0 0 0-6',
      ['luong', 'bhxh', 'chungtuluong', 'solaodong', 'bangmuc', 'thangluong', 'phanloai'],
    ],
    ['Danh mục', 'M4 6h16M4 12h16M4 18h16', ['dm_dt', 'kh', 'dm_vt', 'dm_dh', 'dm_nv', 'dm_ts', 'dm_tk', 'vongop', 'quyuoc', 'dm']],
    ['Thiết lập', 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 2v3M12 19v3M2 12h3M19 12h3', ['khai', 'ht', 'huongdan', 'viettat', 'thietke']],
  ];
  const NAVOF = {};
  NAVGROUPS.forEach(g =>
    g[2].forEach((id, i) => {
      NAVOF[id] = [g[0], i];
    }),
  );
  const GROUPS = NAVGROUPS.map(g => g[0]);
  UI.route = function (id, t, g, per, fn) {
    UI.routes[id] = { id, t, g, per, fn };
  };
  UI.go = KT.lop((id, sub) => {
    if (!UI.routes[id]) id = 'dash';
    UI.at = id;
    if (sub) UI.sub = Object.assign(UI.sub, sub);
    else if (UI.routes[id].tuDau) UI.routes[id].tuDau();
    UI.render();
    const p = $('#page');
    if (p) p.scrollTop = 0;
  });
  /* việc các phần khác góp vào quanh mỗi lần vẽ trang: truocVe chạy trước, sauVe chạy sau, một phần hỏng không làm hỏng phần khác */
  UI.truocVe = [];
  UI.sauVe = [];
  const chay = L =>
    L.forEach(f => {
      try {
        f();
      } catch (e) {
        console.error(e);
      }
    });
  /* ---- vẽ lại mà không làm mất việc đang làm ----
     Rời một ô vừa gõ thì ô đó báo đổi TRƯỚC khi cú bấm, phím Tab tới đích. Vẽ lại ngay lúc ấy thì đích biến mất,
     nên việc vẽ chờ bấm xong, chuyển ô xong mới chạy. Chỗ đang cuộn và ô đang đứng được trả lại sau khi vẽ. */
  let nhan = false,
    phim = false,
    dangDoi = false;
  const cho = new Map();
  const xaCho = () => {
    const L = [...cho.values()];
    cho.clear();
    chay(L);
  };
  /** chạy fn ngay, hoặc ngay sau cú bấm, phím Tab đang dở. ten: cùng tên thì chỉ chạy một lần */
  UI.khiRanh = (ten, fn) => {
    if (!dangDoi || !(nhan || phim)) return fn();
    if (!cho.size) setTimeout(() => cho.size && xaCho(), 1500);
    cho.set(ten, fn);
  };
  document.addEventListener('mousedown', () => (nhan = true), true);
  ['mouseup', 'dragend'].forEach(k =>
    document.addEventListener(
      k,
      () => {
        nhan = false;
        if (cho.size) setTimeout(xaCho, 0);
      },
      true,
    ),
  );
  document.addEventListener(
    'keydown',
    e => {
      nhan = false;
      if (e.key !== 'Tab' && e.key !== 'Enter') return;
      phim = true;
      setTimeout(() => {
        phim = false;
        if (cho.size) xaCho();
      }, 0);
    },
    true,
  );
  const tenO = e => e.id || JSON.stringify(e.dataset);
  /** nhớ ô đang đứng và chỗ cuộn trong khung g; trả hàm đặt lại vào khung mới */
  UI.nhoCho = g => {
    if (!g) return () => {};
    const a = document.activeElement,
      dung = a && a !== g && g.contains(a) && a.matches('input,select,textarea,button,a,summary') ? a : null,
      cung = (r, t, k) => [...r.querySelectorAll(t)].filter(e => tenO(e) === k),
      o = dung && { t: dung.tagName, k: tenO(dung) },
      khoaBang = e => {
        const b = e.querySelector('table'),
          d = b && b.tBodies[0] && b.tBodies[0].rows[0];
        return (
          e.className + '|' + (b && b.tHead ? b.tHead.textContent : '') + '|' + (d ? (d.dataset.id || '') + d.textContent.slice(0, 80) : '')
        );
      },
      cuon = [...g.querySelectorAll('.tw,.ngan35')]
        .filter(e => e.scrollTop || e.scrollLeft)
        .map(e => [khoaBang(e), e.scrollTop, e.scrollLeft]),
      y = g.scrollTop;
    if (o) {
      o.i = cung(g, o.t, o.k).indexOf(dung);
      if (/^(text|search|tel|url|)$/.test(dung.type || '') || o.t === 'TEXTAREA') o.v = [dung.selectionStart, dung.selectionEnd];
    }
    return m => {
      if (!m) return;
      m.scrollTop = y;
      if (cuon.length) {
        const L = [...m.querySelectorAll('.tw,.ngan35')];
        cuon.forEach(([k, t, l]) => {
          const e = L.find(q => khoaBang(q) === k);
          if (e) {
            e.scrollTop = t;
            e.scrollLeft = l;
          }
        });
      }
      const n = document.activeElement;
      if (!o || (n && n !== document.body)) return;
      const e = cung(m, o.t, o.k)[o.i];
      if (!e) return;
      e.focus({ preventScroll: true });
      if (o.v && e.setSelectionRange) e.setSelectionRange(...o.v);
    };
  };
  UI.render = () => UI.khiRanh('ve', veTrang);
  let daVe = {}, // dữ liệu lúc vẽ xong lần gần nhất
    henVe = 0;
  const luc = () => ({ v: KT.version, S: S(), n: (S().fixlog || []).length }),
    khac = (a, b) => a.v !== b.v || a.S !== b.S || a.n !== b.n;
  const veTrang = () => {
    const cu = UI._rt,
      tra = UI.nhoCho($('#page'));
    clearTimeout(henVe);
    cho.delete('ve');
    chay(UI.truocVe);
    ve();
    chay(UI.sauVe);
    if (cu === UI.at) tra($('#page'));
    daVe = luc();
  };
  const ve = () => {
    if (!UI.per) UI.initPer();
    const R = UI.routes[UI.at] || UI.routes['dash'];
    const L = KT.compute();
    const ne = L.issues.filter(i => i.sev === 'err').length,
      nw = L.issues.filter(i => i.sev === 'warn').length;
    let nav = '';
    for (const g of GROUPS) {
      const items = Object.values(UI.routes).filter(
        r => (NAVOF[r.id] ? NAVOF[r.id][0] === g : r.g === g) && (!r.show || r.show()) && !(KT.anMenu && KT.anMenu(r.id)),
      );
      if (!items.length) continue;
      items.sort((x, y) => (NAVOF[x.id] ? NAVOF[x.id][1] : 99) - (NAVOF[y.id] ? NAVOF[y.id][1] : 99));
      const ng = NAVGROUPS.find(x => x[0] === g),
        single = items.length === 1;
      const icon = ng
        ? '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="' +
          ng[1] +
          '"/></svg>'
        : '';
      const bdg = r => (r.id === 'chk' && (ne || nw) ? '<span class="bd' + (ne ? '' : ' w') + '">' + (ne || nw) + '</span>' : '');
      /* mỗi nhóm một dòng; nhóm đang mở hiện các màn hình bên trong */
      const act = items.some(r => r.id === UI.at),
        k0 = ng ? '<span class="tx">' + E(g) + '</span>' : E(g);
      if (!ng) {
        nav +=
          '<div class="nav-g">' +
          E(g) +
          '</div>' +
          items
            .map(
              r =>
                '<a data-a="go" data-id="' +
                r.id +
                '" class="sub ' +
                (r.id === UI.at ? 'on' : '') +
                '" tabindex="0" role="link">' +
                E(r.t) +
                bdg(r) +
                '</a>',
            )
            .join('');
        continue;
      }
      if (single) {
        nav +=
          '<a data-a="go" data-id="' +
          items[0].id +
          '" class="top1' +
          (act ? ' act on' : '') +
          '" tabindex="0" role="link">' +
          icon +
          k0 +
          '</a>';
        continue;
      }
      nav +=
        '<div class="nav-g">' +
        icon +
        k0 +
        '</div>' +
        items
          .map(
            r =>
              '<a data-a="go" data-id="' +
              r.id +
              '" class="sub ' +
              (r.id === UI.at ? 'on' : '') +
              '" tabindex="0" role="link">' +
              E(r.t) +
              bdg(r) +
              '</a>',
          )
          .join('');
    }
    if (KT.cheDo && KT.anMenu && (UI.sub.hienHet || KT.anMenu('bctc')))
      nav +=
        '<a data-a="hienhet" class="sub" tabindex="0" role="button">' +
        (UI.sub.hienHet ? 'Ẩn mục dành cho công ty' : 'Hiện mục dành cho công ty') +
        '</a>';
    const si = KT.saveInfo();
    const c = S().company;
    let body;
    try {
      body = R.fn();
    } catch (e) {
      console.error(e);
      body =
        '<div class="notice bad"><b>Lỗi hiển thị màn hình này.</b> ' +
        E(e.message) +
        '<br><span class="small">Dữ liệu vẫn an toàn. Hãy thử sao lưu rồi tải lại trang.</span></div>';
    }
    UI._rt = UI.at;
    $('#app').innerHTML =
      '<aside class="side"><div class="brand"><i>PS</i><div>Kế toán PS<small>' +
      E(c.name.length > 26 ? c.name.slice(0, 26) + '…' : c.name) +
      '</small></div></div><nav class="nav">' +
      nav +
      '</nav><div class="side-foot">' +
      (S().meta.demo ? '<span class="pill warn">Dữ liệu mẫu</span><br>' : '') +
      'Lưu: <span class="savelbl">' +
      E(KT.saveLabel(si)) +
      '</span>' +
      '<br>' +
      (si.last ? 'Lần cuối ' + si.last : '') +
      '</div></aside>' +
      '<section class="main"><div class="top noprint"><button class="btn sm menu-btn" data-a="menu" aria-label="Mở menu">☰ Menu</button>' +
      (R.per ? UI.perHtml() : '<b>' + E(R.t) + '</b>') +
      '<span class="sp"></span>' +
      (L.first
        ? '<span class="pill ' +
          (ne ? 'bad' : nw ? 'warn' : 'ok') +
          '" data-a="go" data-id="chk" style="cursor:pointer" title="Mở màn hình kiểm tra dữ liệu">' +
          (ne ? ne + ' lỗi' : nw ? nw + ' cảnh báo' : 'Dữ liệu sạch') +
          '</span>'
        : '') +
      (UI.backupPill ? UI.backupPill() : '') +
      '<button class="btn pri sm" data-a="go" data-id="lap" title="Chọn loại chứng từ và ghi sổ">+ Lập chứng từ</button><button class="btn sm" data-a="undo"' +
      (KT.canUndo() ? '' : ' disabled') +
      ' title="Hoàn tác thao tác gần nhất (Ctrl+Z). Mỗi lần xóa, nhập hàng loạt, sửa tự động đều có thể hoàn tác; lịch sử ở màn hình Kiểm tra dữ liệu.">↶ Hoàn tác' +
      (KT.canUndo() ? ' (' + KT.undoCount() + ')' : '') +
      '</button><button class="btn sm" data-a="theme" title="Đổi giao diện sáng/tối">Sáng/Tối</button></div><div class="page" id="page">' +
      body +
      '</div></section><div class="scrim" data-a="menu"></div><nav class="mbar noprint" aria-label="Điều hướng nhanh">' +
      [
        ['dash', 'Tổng quan', 0],
        ['lap', 'Lập', 1],
        ['nhap', 'Sổ phụ', 2],
        ['ctu', 'Theo dõi', 3],
      ]
        .map(
          x =>
            '<a data-a="go" data-id="' +
            x[0] +
            '" class="' +
            (UI.at === x[0] ? 'on' : '') +
            '" role="link" tabindex="0"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="' +
            NAVGROUPS[x[2]][1] +
            '"/></svg>' +
            x[1] +
            '</a>',
        )
        .join('') +
      '<a data-a="menu" role="button" tabindex="0"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>Thêm</a></nav>';
    if (R.after)
      try {
        R.after();
      } catch (e) {
        console.error(e);
      }
  };
  /* dữ liệu đổi mà nút vừa bấm, ô vừa sửa chưa vẽ lại thì tự vẽ, để số ở menu, thẻ tổng, cột khác không đứng yên.
     Ô đang gõ dở ở biểu mẫu chưa lưu thì giữ nguyên chữ. Sổ lớn chờ ngừng gõ mới vẽ */
  const gocO = e => (e.type === 'checkbox' || e.type === 'radio' ? 'checked' : 'value'),
    dangSua = e =>
      e.tagName === 'SELECT'
        ? [...e.options].some(o => o.selected !== o.defaultSelected)
        : gocO(e) === 'checked'
          ? e.checked !== e.defaultChecked
          : e.value !== e.defaultValue;
  const tuVe = () => {
    const a = document.activeElement;
    if (a && a.matches('#page input,#page textarea') && gocO(a) === 'value' && dangSua(a) && !dangDoi) {
      henVe = setTimeout(tuVe, 700);
      return;
    }
    UI.khiRanh('ve', () => {
      const giu = [...document.querySelectorAll('#page input[id],#page select[id],#page textarea[id]')]
        .filter(e => !e.dataset.c && !e.dataset.i && e.type !== 'file' && dangSua(e))
        .map(e => [e.id, gocO(e), e[gocO(e)]]);
      veTrang();
      giu.forEach(([id, k, v]) => {
        const e = document.getElementById(id);
        if (e) e[k] = v;
      });
    });
  };
  const theoDoi = viec => {
    const truoc = luc();
    viec();
    const nay = luc();
    if (!khac(truoc, nay) || !khac(daVe, nay) || cho.has('ve')) return;
    clearTimeout(henVe);
    if (S().journal.length < 3000) tuVe();
    else henVe = setTimeout(tuVe, 700);
  };
  UI.act.menu = () => {
    const a = $('#app');
    if (a) a.classList.toggle('menu');
  };
  UI.act.go = el => {
    const a = $('#app');
    if (a) a.classList.remove('menu');
    UI.go(el.dataset.id, el.dataset.sub ? JSON.parse(el.dataset.sub) : null);
  };
  UI.act.theme = () => {
    const r = document.documentElement;
    const dark = r.dataset.theme === 'dark' || (!r.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches);
    r.dataset.theme = dark ? 'light' : 'dark';
  };
  UI.act.undo = () => {
    if (KT.undo && KT.undo()) {
      UI.render();
      UI.toast('Đã hoàn tác');
    }
  };

  document.addEventListener('click', e => {
    const el = e.target.closest('[data-a]');
    if (!el) return;
    const f = UI.act[el.dataset.a];
    if (f) {
      e.preventDefault();
      theoDoi(() => f(el, e));
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') UI.closeModal();
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.nav a')) {
      e.preventDefault();
      e.target.click();
    }
  });
  document.addEventListener('change', e => {
    const el = e.target.closest('[data-c]');
    if (!el) return;
    const f = UI.chg[el.dataset.c];
    if (!f) return;
    dangDoi = true;
    try {
      if (UI.at === 'ps') f(el, e);
      else theoDoi(() => f(el, e));
    } finally {
      dangDoi = false;
    }
  });
  document.addEventListener('input', e => {
    const el = e.target.closest('[data-i]');
    if (!el) return;
    const f = UI.chg[el.dataset.i];
    if (!f) return;
    if (UI.at !== 'ps' && /^(checkbox|radio|select-one)$/.test(el.type)) theoDoi(() => f(el, e));
    else f(el, e);
  });

  /* ====================== TỔNG QUAN ====================== */
  const niceMax = v => {
    if (v <= 0) return 1;
    const p = Math.pow(10, Math.floor(Math.log10(v)));
    const n = v / p;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
  };
  const short = v => {
    const a = Math.abs(v);
    const s = v < 0 ? '-' : '';
    return a >= 1e9
      ? s + (a / 1e9).toFixed(a >= 1e10 ? 0 : 1).replace('.', ',') + ' tỷ'
      : a >= 1e6
        ? s + Math.round(a / 1e6) + ' tr'
        : a >= 1e3
          ? s + Math.round(a / 1e3) + ' k'
          : s + Math.round(a);
  };
  UI.chart = (labels, series, o) => {
    o = o || {};
    const W = 640,
      H = 220,
      pl = 52,
      pr = 10,
      pt = 14,
      pb = 26;
    const n = labels.length;
    let mx = 0,
      mn = 0;
    series.forEach(s =>
      s.v.forEach(x => {
        mx = Math.max(mx, x);
        mn = Math.min(mn, x);
      }),
    );
    const top = niceMax(mx),
      bot = mn < 0 ? -niceMax(-mn) : 0;
    const y = v => pt + (H - pt - pb) * (1 - (v - bot) / (top - bot || 1));
    const gw = (W - pl - pr) / n;
    let g = '';
    for (let i = 0; i <= 4; i++) {
      const v = bot + ((top - bot) * i) / 4;
      g +=
        '<line x1="' +
        pl +
        '" x2="' +
        (W - pr) +
        '" y1="' +
        y(v) +
        '" y2="' +
        y(v) +
        '" stroke="var(--line2)"/><text x="' +
        (pl - 6) +
        '" y="' +
        (y(v) + 4) +
        '" text-anchor="end" font-size="10.5" fill="var(--ink3)">' +
        short(v) +
        '</text>';
    }
    labels.forEach((l, i) => {
      g +=
        '<text x="' +
        (pl + gw * (i + 0.5)) +
        '" y="' +
        (H - 8) +
        '" text-anchor="middle" font-size="10.5" fill="var(--ink3)">' +
        E(l) +
        '</text>';
    });
    const cols = ['var(--accent)', 'var(--info)', 'var(--warn)'];
    if (o.line)
      series.forEach((s, k) => {
        const pts = s.v.map((v, i) => pl + gw * (i + 0.5) + ',' + y(v));
        g += '<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + cols[k] + '" stroke-width="2.2"/>';
        s.v.forEach((v, i) => {
          if (i === n - 1 || o.dots) g += '<circle cx="' + (pl + gw * (i + 0.5)) + '" cy="' + y(v) + '" r="3.6" fill="' + cols[k] + '"/>';
        });
      });
    else
      series.forEach((s, k) => {
        const bw = Math.min(26, (gw * 0.7) / series.length);
        s.v.forEach((v, i) => {
          const x0 = pl + gw * (i + 0.5) - (bw * series.length) / 2 + k * bw;
          const y0 = y(0),
            y1 = y(v);
          g +=
            '<rect x="' +
            x0 +
            '" y="' +
            Math.min(y0, y1) +
            '" width="' +
            (bw - 2) +
            '" height="' +
            Math.max(1, Math.abs(y0 - y1)) +
            '" fill="' +
            cols[k] +
            '" rx="2"><title>' +
            E(s.n + ' ' + labels[i] + ': ' + KT.f(v)) +
            '</title></rect>';
        });
      });
    const leg =
      series.length > 1 || o.legend
        ? '<div class="row small muted" style="gap:14px">' +
          series
            .map(
              (s, k) =>
                '<span><i style="display:inline-block;width:10px;height:10px;border-radius:2px;background:' +
                cols[k] +
                '"></i> ' +
                E(s.n) +
                '</span>',
            )
            .join('') +
          '</div>'
        : '';
    return (
      leg +
      '<svg class="spark" viewBox="0 0 ' +
      W +
      ' ' +
      H +
      '" role="img" aria-label="' +
      E(o.title || 'Biểu đồ') +
      '" preserveAspectRatio="xMidYMid meet" style="height:auto;max-height:240px">' +
      g +
      '</svg>'
    );
  };
  UI.route('dash', 'Tổng quan', 'Tổng quan', false, () => {
    const L = KT.compute();
    if (!L.first && !S().journal.length)
      return (
        '<div class="ph"><div><h1>Chào mừng đến Kế toán PS</h1><div class="sub">Nhập chứng từ ở một nơi duy nhất là sổ PS. Sổ cái, báo cáo tài chính, tờ khai thuế và nghĩa vụ nhân sự tự chạy từ đó.</div></div></div>' +
        '<div class="grid g3"><div class="card"><h2>Xem thử với dữ liệu mẫu</h2><p class="muted">Công ty giả định, 10 tháng năm 2026, đủ hóa đơn, lương, BHXH, tờ khai.</p><button class="btn pri" data-a="demo">Nạp dữ liệu mẫu</button></div><div class="card"><h2>Bắt đầu với công ty của bạn</h2><p class="muted">Khai báo công ty, danh mục, số dư đầu kỳ, rồi nhập PS.</p><button class="btn" data-a="go" data-id="ht">Khai báo công ty</button> <button class="btn" data-a="go" data-id="ps">Mở sổ PS</button></div><div class="card"><h2>Đã có bản sao lưu</h2><p class="muted">Khôi phục từ file .json đã xuất trước đó.</p><button class="btn" data-a="restore">Chọn file sao lưu</button></div></div>'
      );
    const p = UI.P(),
      to = p.to,
      from = p.from,
      y = +to.slice(0, 4),
      k = (UI.per && UI.per.k) || 'month',
      K = k === 'quarter' ? 'Q' : k === 'year' ? 'Y' : 'M';
    /* các kỳ cùng loại: kỳ đang xem + 11 (tháng) / 7 (quý) / 4 (năm) kỳ trước */
    const perAt = (kk, d) => {
      if (kk === 'Y') {
        const yy = d.slice(0, 4);
        return { from: yy + '-01-01', to: yy + '-12-31', l: yy };
      }
      if (kk === 'Q') {
        const yy = +d.slice(0, 4),
          q = Math.ceil(+d.slice(5, 7) / 3),
          [a, b] = D.qRange(yy, q);
        return { from: a, to: b, l: 'Q' + q + '/' + String(yy).slice(2) };
      }
      const ym = d.slice(0, 7);
      return { from: D.bom(ym), to: D.eom(ym), l: 'T' + +ym.slice(5) + '/' + ym.slice(2, 4) };
    };
    const back = (kk, d, n) => (kk === 'Y' ? +d.slice(0, 4) - n + '-06-30' : D.addMonths(d.slice(0, 7), -(kk === 'Q' ? 3 : 1) * n) + '-15');
    const N = K === 'M' ? 12 : K === 'Q' ? 8 : 5,
      ser = [];
    for (let i = N - 1; i >= 0; i--) ser.push(perAt(K, back(K, to, i)));
    const tuy = k === 'range',
      prv = tuy ? UI.truoc31(from, to) : ser[ser.length - 2],
      lyp = K === 'Y' ? null : { from: y - 1 + from.slice(4), to: y - 1 + to.slice(4) };
    const b2 = (a, b) => KT.rep.b02(a, b).cur,
      C = b2(from, to),
      P = b2(prv.from, prv.to),
      LY = lyp ? b2(lyp.from, lyp.to) : null;
    const cash = d => L.bal('111', d) + L.bal('112', d) + L.bal('113', d),
      inv = d => ['151', '152', '153', '154', '155', '156', '157'].reduce((s, a) => s + L.bal(a, d), 0);
    const days = D.diff(from, to) + 1,
      rev = C[10],
      cogs = C[11],
      B1 = KT.rep.b01(to).cur || {},
      ar = B1[131] != null ? B1[131] : L.bal('131', to),
      ap = B1[311] != null ? B1[311] : -L.bal('331', to),
      stock = B1[140] != null ? B1[140] : inv(to);
    const outF = (a, b) =>
        L.lines.filter(l => l.date >= a && l.date <= b && /^11[12]/.test(l.co) && !/^11[123]/.test(l.no)).reduce((s, l) => s + l.amt, 0),
      inF = (a, b) =>
        L.lines.filter(l => l.date >= a && l.date <= b && /^11[12]/.test(l.no) && !/^11[123]/.test(l.co)).reduce((s, l) => s + l.amt, 0);
    const m3 = D.addMonths(to.slice(0, 7), -2) + '-01',
      burn = outF(m3, to) / 3,
      runway = burn > 0 ? cash(to) / burn : null,
      netCash = inF(from, to) - outF(from, to);
    const pct = (a, b) => (b ? Math.round(((a - b) / Math.abs(b)) * 1000) / 10 : null),
      mg = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : null);
    const chg = (a, b, inv2) => {
      const c = pct(a, b);
      if (c == null || !isFinite(c)) return '<span class="muted">–</span>';
      const good = inv2 ? c <= 0 : c >= 0;
      return (
        '<span style="color:var(--' +
        (Math.abs(c) < 0.5 ? 'ink3' : good ? 'ok' : 'bad') +
        ')">' +
        (c > 0 ? '▲ ' : c < 0 ? '▼ ' : '') +
        (KT.fq(Math.abs(c)) || '0') +
        '%</span>'
      );
    };
    const kpi = (l, v, s, cls) =>
      '<div class="kpi ' +
      (cls || '') +
      '"><div class="l">' +
      l +
      '</div><div class="v">' +
      v +
      '</div><div class="s">' +
      s +
      '</div></div>';
    const PL = tuy ? 'khoảng liền trước' : K === 'Y' ? 'năm trước' : K === 'Q' ? 'quý trước' : 'tháng trước';
    const TC = b => b[11] + b[23] + b[25] + b[26] + b[32] + (b[51] || 0),
      OP = b => b[23] + b[25] + b[26] + b[32]; // tổng chi phí; chi phí hoạt động (ngoài giá vốn)
    const accCost = (a, b) => {
      const m = new Map();
      L.lines.forEach(l => {
        if (l.date < a || l.date > b || l.close) return;
        if (/^(6|8)/.test(l.no) && !/^(621|622|623|627)/.test(l.no)) m.set(l.no, (m.get(l.no) || 0) + l.amt);
        if (/^(6|8)/.test(l.co) && !/^(621|622|623|627)/.test(l.co) && !/^154/.test(l.no)) m.set(l.co, (m.get(l.co) || 0) - l.amt);
      });
      return m;
    };
    const kpis =
      '<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(210px,1fr))">' +
      kpi('Doanh thu thuần', KT.f(rev, 1), chg(rev, P[10]) + ' so ' + PL + (LY ? ' · ' + chg(rev, LY[10]) + ' cùng kỳ' : '')) +
      kpi(
        'Lợi nhuận gộp',
        KT.f(C[20], 1),
        'Biên gộp <b>' + KT.tyLe(C[20], rev) + '</b> (' + PL + ' ' + KT.tyLe(P[20], P[10]) + ')',
        C[20] < 0 ? 'bad' : '',
      ) +
      kpi(
        'Tổng chi phí',
        KT.f(TC(C), 1),
        (rev ? '<b>' + KT.tyLe(TC(C), rev) + '</b> doanh thu · ' : '') +
          chg(TC(C), TC(P), 1) +
          ' so ' +
          PL +
          '<br>ngoài giá vốn ' +
          KT.f(OP(C), 1) +
          ' (' +
          chg(OP(C), OP(P), 1) +
          ')',
        rev && TC(C) > rev ? 'bad' : '',
      ) +
      kpi(
        'Lợi nhuận sau thuế',
        KT.fp(C[60]),
        'Biên ròng <b>' + KT.tyLe(C[60], rev) + '</b> · ' + chg(C[60], P[60]) + ' so ' + PL,
        C[60] < 0 ? 'bad' : 'ok',
      ) +
      kpi(
        'Tiền cuối kỳ',
        KT.f(cash(to), 1),
        'Dòng tiền thuần ' +
          (netCash >= 0 ? '+' : '') +
          KT.f(netCash, 1) +
          (runway != null ? ' · đủ chi <b>' + (runway > 24 ? '> 24' : KT.fq(Math.round(runway * 10) / 10) || '0') + ' tháng</b>' : ''),
        runway != null && runway < 3 ? 'bad' : '',
      ) +
      kpi(
        'Phải thu khách hàng',
        KT.f(ar, 1),
        rev > 0 ? 'Thu tiền bình quân <b>' + Math.round((ar / rev) * days) + ' ngày</b>' : 'Chưa có doanh thu trong kỳ',
        rev > 0 && (ar / rev) * days > 60 ? 'bad' : '',
      ) +
      kpi('Tồn kho', KT.f(stock, 1), cogs > 0 ? 'Đủ bán <b>' + Math.round((stock / cogs) * days) + ' ngày</b>' : 'Cuối kỳ') +
      kpi(
        'Phải trả người bán',
        KT.f(ap, 1),
        cogs > 0 ? 'Trả tiền bình quân <b>' + Math.round((ap / (cogs + OP(C) || 1)) * days) + ' ngày</b>' : 'Cuối kỳ',
      ) +
      '</div>';
    /* xu hướng */
    const sb = ser.map(s => b2(s.from, s.to)),
      labels = ser.map(s => s.l);
    const trend =
      '<div class="grid g2"><div class="card"><h2>Doanh thu, chi phí, lợi nhuận – ' +
      ser.length +
      ' ' +
      (K === 'Y' ? 'năm' : K === 'Q' ? 'quý' : 'tháng') +
      ' gần nhất</h2>' +
      UI.chart(
        labels,
        [
          { n: 'Doanh thu thuần', v: sb.map(b => b[10]) },
          { n: 'Tổng chi phí', v: sb.map(TC) },
          { n: 'LNST', v: sb.map(b => b[60]) },
        ],
        { title: 'Doanh thu, chi phí và lợi nhuận' },
      ) +
      '</div>' +
      '<div class="card"><h2>Tiền cuối kỳ và dòng tiền thuần</h2>' +
      UI.chart(
        labels,
        [
          { n: 'Tiền cuối kỳ', v: ser.map(s => cash(s.to)) },
          { n: 'Dòng tiền thuần', v: ser.map(s => inF(s.from, s.to) - outF(s.from, s.to)) },
        ],
        { title: 'Tiền' },
      ) +
      '</div></div>';
    /* cơ cấu chi phí và khách hàng lớn */
    const cost = [
      ['Giá vốn', cogs, P[11]],
      ['Chi phí bán hàng', C[25], P[25]],
      ['Chi phí quản lý', C[26], P[26]],
      ['Chi phí tài chính', C[23], P[23]],
      ['Chi phí khác', C[32], P[32]],
      ['Thuế TNDN', C[51], P[51]],
    ]
      .filter(x => Math.abs(x[1]) > 0.5 || Math.abs(x[2] || 0) > 0.5)
      .sort((a, b) => b[1] - a[1]);
    const ac = accCost(from, to),
      ap0 = accCost(prv.from, prv.to),
      inc = [...new Set([...ac.keys(), ...ap0.keys()])]
        .map(a => [a, (ac.get(a) || 0) - (ap0.get(a) || 0), ac.get(a) || 0])
        .filter(x => x[1] > 0.5 && !/^(632|821)/.test(x[0]))
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3);
    const totC = cost.reduce((s, x) => s + x[1], 0);
    const custM = new Map();
    for (const e of L.byAcc.get('131') || []) {
      if (e.s !== 'N' || e.l.date < from || e.l.date > to || /^11/.test(e.l.co)) continue;
      const kx = e.p || '(chưa gắn đối tượng)';
      custM.set(kx, (custM.get(kx) || 0) + e.l.amt);
    }
    const cashSale = L.lines
      .filter(l => l.date >= from && l.date <= to && /^11[12]/.test(l.no) && /^51/.test(l.co))
      .reduce((s, l) => s + l.amt, 0);
    if (cashSale > 0.5) custM.set('(bán thu tiền ngay)', cashSale);
    const cust = [...custM].sort((a, b) => b[1] - a[1]),
      totS = cust.reduce((s, x) => s + x[1], 0),
      pm = L.pm || new Map(),
      top1 = cust[0] && totS ? cust[0][1] / totS : 0;
    const bar = (v, t) =>
      '<div style="height:6px;background:var(--line2);border-radius:3px"><div style="height:6px;width:' +
      Math.max(2, Math.min(100, t ? (v / t) * 100 : 0)) +
      '%;background:var(--accent);border-radius:3px"></div></div>';
    const mix =
      '<div class="grid g2"><div class="card"><h2>Chi phí</h2>' +
      (cost.length
        ? '<table class="t"><thead><tr><th>Khoản</th><th class="r">Kỳ này</th><th class="r">% DT</th><th class="r">So ' +
          PL +
          '</th><th></th></tr></thead><tbody>' +
          cost
            .map(
              ([n, v, pv]) =>
                '<tr><td>' +
                n +
                '</td><td class="r nw">' +
                KT.f(v, 1) +
                '</td><td class="r nw"><b>' +
                KT.tyLe(v, rev) +
                '</b></td><td class="r nw">' +
                chg(v, pv, 1) +
                '</td><td style="width:22%">' +
                bar(v, totC) +
                '</td></tr>',
            )
            .join('') +
          '<tr class="tot"><td><b>Tổng</b></td><td class="r nw"><b>' +
          KT.f(totC, 1) +
          '</b></td><td class="r nw"><b>' +
          KT.tyLe(totC, rev) +
          '</b></td><td class="r nw">' +
          chg(totC, TC(P), 1) +
          '</td><td></td></tr></tbody></table>' +
          (inc.length
            ? '<div class="small" style="margin-top:8px"><b>Tăng nhiều nhất so ' +
              PL +
              ':</b> ' +
              inc
                .map(
                  ([a, d, v]) =>
                    E(KT.acc.name(a) || a) + (KT.cheDo(+UI.P().to.slice(0, 4)) === '152' ? ' +' : ' (' + a + ') +') + KT.f(d, 1),
                )
                .join(' · ') +
              '</div>'
            : '')
        : '<p class="muted">Chưa có chi phí trong kỳ.</p>') +
      '</div>' +
      '<div class="card"><h2>Doanh thu theo khách hàng</h2>' +
      (cust.length
        ? '<table class="t"><tbody>' +
          cust
            .slice(0, 5)
            .map(
              ([c, v]) =>
                '<tr><td style="width:45%">' +
                E(c) +
                ' <span class="muted small">' +
                E((pm.get(c) || {}).name || '') +
                '</span></td><td class="r nw">' +
                KT.f(v, 1) +
                '</td><td class="r nw" style="width:60px"><b>' +
                Math.round((v / totS) * 100) +
                '%</b></td><td style="width:25%">' +
                bar(v, totS) +
                '</td></tr>',
            )
            .join('') +
          '</tbody></table><p class="muted small">' +
          (top1 > 0.4
            ? '<b style="color:var(--bad)">Phụ thuộc lớn: một khách chiếm ' + Math.round(top1 * 100) + '% doanh thu.</b>'
            : 'Tính theo phát sinh bán (gồm thuế) trong kỳ.') +
          '</p>'
        : '<p class="muted">Chưa có bán hàng trong kỳ.</p>') +
      '</div></div>';
    /* điểm cần quyết định */
    const pts = [];
    if (runway != null && runway < 3)
      pts.push([
        'bad',
        'Tiền chỉ đủ chi khoảng ' +
          (KT.fq(Math.round(runway * 10) / 10) || '0') +
          ' tháng theo mức chi 3 tháng gần nhất: cần kế hoạch thu nợ, giãn chi hoặc huy động vốn.',
      ]);
    if (P[10] && rev < P[10] * 0.85) pts.push(['warn', 'Doanh thu giảm ' + KT.fq(Math.abs(pct(rev, P[10]))) + '% so ' + PL + '.']);
    const cg = pct(TC(C), TC(P)),
      rg = pct(rev, P[10]);
    if (TC(P) > 0 && cg != null && cg > 10 && (rg == null || cg > rg + 10))
      pts.push([
        'warn',
        'Chi phí tăng ' +
          KT.fq(cg) +
          '% so ' +
          PL +
          (rg != null ? ' trong khi doanh thu ' + (rg >= 0 ? 'tăng ' : 'giảm ') + (KT.fq(Math.abs(rg)) || '0') + '%' : '') +
          (inc[0] ? '; tăng mạnh nhất: ' + (KT.acc.name(inc[0][0]) || inc[0][0]).toLowerCase() + ' (+' + KT.f(inc[0][1]) + ')' : '') +
          '.',
      ]);
    const g0 = mg(C[20], rev),
      g1 = mg(P[20], P[10]);
    if (g0 != null && g1 != null && g0 < g1 - 3)
      pts.push([
        'warn',
        'Biên lợi nhuận gộp giảm từ ' + KT.tyLe(P[20], P[10]) + ' xuống ' + KT.tyLe(C[20], rev) + ': xem lại giá bán hoặc giá vốn.',
      ]);
    if (C[60] < 0)
      pts.push([
        'bad',
        'Kỳ này lỗ ' +
          KT.f(-C[60]) +
          '.' +
          (cost[0]
            ? ' Khoản chi lớn nhất: ' +
              cost[0][0].toLowerCase() +
              ' (' +
              (rev ? KT.tyLe(cost[0][1], rev) + ' doanh thu' : KT.f(cost[0][1])) +
              ').'
            : ''),
      ]);
    if (rev > 0 && (ar / rev) * days > 60)
      pts.push(['warn', 'Thu tiền khách hàng chậm (~' + Math.round((ar / rev) * days) + ' ngày), phải thu ' + KT.f(ar) + '.']);
    if (top1 > 0.4) pts.push(['warn', 'Doanh thu tập trung vào một khách (' + Math.round(top1 * 100) + '%).']);
    const ne = L.issues.filter(i => i.sev === 'err').length;
    if (ne) pts.push(['warn', ne + ' lỗi dữ liệu chưa sửa: số liệu trên chỉ đáng tin sau khi xử lý ở Kiểm tra dữ liệu.']);
    const cal = KT.tax
      .calendar(y, y)
      .filter(x => x.state === 'late' || x.state === 'soon')
      .sort((a, b) => (a.deadline < b.deadline ? -1 : 1));
    if (cal.length)
      pts.push([
        cal[0].state === 'late' ? 'bad' : 'warn',
        (cal[0].state === 'late' ? 'Quá hạn: ' : 'Sắp đến hạn ' + D.fmt(cal[0].deadline) + ': ') +
          cal[0].name +
          (cal.length > 1 ? ' (và ' + (cal.length - 1) + ' nghĩa vụ khác)' : '') +
          '.',
      ]);
    if (!pts.length)
      pts.push(['ok', 'Không có điểm bất thường: doanh thu, biên lợi nhuận, dòng tiền và công nợ đều ổn định so ' + PL + '.']);
    const notes =
      '<div class="card"><h2>Điểm cần chú ý để ra quyết định</h2>' +
      pts
        .slice(0, 5)
        .map(
          ([s, t]) =>
            '<div class="row" style="gap:8px;padding:5px 0;align-items:flex-start"><span class="pill ' +
            s +
            '" style="min-width:12px">' +
            (s === 'ok' ? '✓' : '!') +
            '</span><span>' +
            t +
            '</span></div>',
        )
        .join('') +
      '<div class="row" style="gap:6px;margin-top:6px"><button class="btn sm" data-a="go" data-id="bcky">Báo cáo theo tháng, quý, năm</button><button class="btn sm" data-a="go" data-id="chk">Kiểm tra dữ liệu</button><button class="btn sm" data-a="go" data-id="lich">Lịch nghĩa vụ</button></div></div>';
    const tabs =
      '<div class="tabs" style="margin:0">' +
      [
        ['month', 'Tháng'],
        ['quarter', 'Quý'],
        ['year', 'Năm'],
      ]
        .map(([kk, t]) => '<button class="' + (k === kk ? 'on' : '') + '" data-a="dashk" data-k="' + kk + '">' + t + '</button>')
        .join('') +
      '</div>';
    return (
      '<div class="ph"><div><h1>Tổng quan – ' +
      E(p.label) +
      '</h1><div class="sub">' +
      E(S().company.name) +
      ' · so với ' +
      PL +
      (LY ? ' và cùng kỳ năm trước' : '') +
      '</div></div><span class="sp"></span>' +
      tabs +
      '<button class="btn sm" data-a="dashmv" data-d="-1" title="Kỳ trước">‹</button><button class="btn sm" data-a="dashmv" data-d="1" title="Kỳ sau">›</button></div>' +
      kpis +
      notes +
      trend +
      mix
    );
  });
  UI.act.dashk = el => {
    const d = UI.P().to,
      kk = el.dataset.k,
      yy = +d.slice(0, 4),
      mm = +d.slice(5, 7);
    UI.per =
      kk === 'year'
        ? { k: 'year', y: yy, m: mm, q: Math.ceil(mm / 3) }
        : kk === 'quarter'
          ? { k: 'quarter', y: yy, q: Math.ceil(mm / 3), m: mm }
          : { k: 'month', y: yy, m: mm, q: Math.ceil(mm / 3) };
    UI.render();
  };
  UI.act.dashmv = el => {
    const d = +el.dataset.d,
      u = UI.per || {};
    if (u.k === 'year') u.y += d;
    else if (u.k === 'quarter') {
      u.q += d;
      if (u.q < 1) {
        u.q = 4;
        u.y--;
      }
      if (u.q > 4) {
        u.q = 1;
        u.y++;
      }
    } else {
      u.k = 'month';
      u.m = (u.m || 1) + d;
      if (u.m < 1) {
        u.m = 12;
        u.y--;
      }
      if (u.m > 12) {
        u.m = 1;
        u.y++;
      }
    }
    UI.per = u;
    UI.render();
  };
  UI.act.demo = () => {
    KT.setState(KT.buildDemo());
    KT.scheduleSave();
    UI.initPer();
    KT.compute();
    UI.go('dash');
    UI.toast('Đã nạp dữ liệu mẫu (có thể xóa ở Thiết lập)');
  };

  /* ====================== SỔ PS ====================== */
  const COLS = [
    { k: 'ct', t: 'Số CT', w: 122, g: 'b' },
    { k: 'ng', t: 'Ngày', w: 92, ty: 'd', g: 'b' },
    { k: 'dg', t: 'Diễn giải', w: 270, g: 'b' },
    { k: 'no', t: 'TK Nợ', w: 62, l: 'dl-acc', g: 'b' },
    { k: 'co', t: 'TK Có', w: 62, l: 'dl-acc', g: 'b' },
    { k: 'st', t: 'Số tiền', w: 100, ty: 'n', g: 'b' },
    { k: 'dt', t: 'Đối tượng', w: 92, l: 'dl-pt', g: 'b' },
    { k: 'vt', t: 'Mã hàng', w: 76, l: 'dl-it', g: 'b' },
    { k: 'sl', t: 'SL', w: 66, ty: 'q', g: 'b' },
    { k: 'gia', t: 'Đơn giá', w: 92, ty: 'n', g: 'b' },
    { k: 'dh', t: 'Đơn hàng', w: 74, l: 'dl-dh', g: 'b' },
    { k: 'hd', t: 'Số HĐ', w: 84, g: 't' },
    { k: 'kh', t: 'Ký hiệu', w: 78, g: 't' },
    { k: 'nhd', t: 'Ngày HĐ', w: 104, ty: 'd', g: 't' },
    { k: 'thue', t: 'Thuế suất', w: 84, s: 'thue', g: 't' },
    { k: 'gt', t: 'Giá trị chưa thuế', w: 108, ty: 'n', g: 't' },
    { k: 'kt', t: 'Khấu trừ', w: 66, s: 'kt', g: 't' },
    { k: 'lc', t: 'Mã LCTT', w: 90, s: 'lc', g: 'x' },
    { k: 'tn', t: 'Điều chỉnh TNDN', w: 120, s: 'tn', g: 'x' },
    { k: 'nth', t: 'Người nhận/nộp', w: 110, g: 'x' },
    { k: 'dvth', t: 'Đơn vị', w: 110, g: 'x' },
  ];
  const selOpts = {
    thue: () => KT.THUE.map(x => [x.c, x.n]),
    kt: () => [
      ['', 'Tự động'],
      ['Y', 'Được khấu trừ'],
      ['N', 'Không khấu trừ'],
    ],
    lc: () => [['', 'Tự động']].concat(KT.LCTT.map(x => [x.code, x.code + ' · ' + x.name.slice(0, 38)])),
    tn: () => [['', '(không)']].concat(KT.TN_CATS.map(x => [x.c, x.c + ' · ' + x.n.slice(0, 40)])),
  };
  const dls = () =>
    '<datalist id="dl-acc">' +
    S()
      .accounts.filter(a => !KT.acc.hasChildren(a.code) || a.code.length >= 3)
      .map(a => '<option value="' + E(a.code) + '">' + E(a.name) + '</option>')
      .join('') +
    '</datalist><datalist id="dl-pt">' +
    S()
      .partners.concat(S().employees)
      .map(p => '<option value="' + E(p.code) + '">' + E(p.name) + '</option>')
      .join('') +
    '</datalist><datalist id="dl-it">' +
    S()
      .items.map(p => '<option value="' + E(p.code) + '">' + E(p.name) + '</option>')
      .join('') +
    '</datalist><datalist id="dl-dh">' +
    S()
      .orders.map(p => '<option value="' + E(p.code) + '">' + E(p.name) + '</option>')
      .join('') +
    '</datalist>';
  const dispVal = (c, j) => {
    const v = j[c.k];
    if (c.ty === 'd') return D.fmt(D.parse(v)) || v || '';
    if (c.ty === 'n') return KT.f(KT.num(v));
    if (c.ty === 'q') return KT.fq(KT.num(v));
    return v == null ? '' : v;
  };
  const cellHtml = (c, j, ro) => {
    const ro_ = ro ? ' disabled' : '';
    if (c.s)
      return (
        '<td style="min-width:' +
        c.w +
        'px"><select data-c="psf" data-k="' +
        c.k +
        '"' +
        ro_ +
        '>' +
        selOpts[c.s]()
          .map(o => '<option value="' + E(o[0]) + '"' + (String(j[c.k] || '') === o[0] ? ' selected' : '') + '>' + E(o[1]) + '</option>')
          .join('') +
        '</select></td>'
      );
    const cls = (c.ty === 'n' || c.ty === 'q' ? 'num' : '') + (c.k === 'ct' ? ' ct' : '');
    return (
      '<td class="' +
      (c.ty === 'n' || c.ty === 'q' ? 'r' : '') +
      '" style="min-width:' +
      c.w +
      'px"><input class="' +
      cls +
      '" data-c="psf" data-k="' +
      c.k +
      '" value="' +
      E(dispVal(c, j)) +
      '"' +
      (c.l ? ' list="' + c.l + '"' : '') +
      (c.k === 'no' || c.k === 'co'
        ? ' title="' + E(KT.acc.name(j[c.k]) || (j[c.k] ? 'Tài khoản chưa có trong hệ thống' : '')) + '"'
        : '') +
      (c.k === 'dg' ? ' title="' + E(j.dg || '') + '"' : '') +
      ro_ +
      ' autocomplete="off"></td>'
    );
  };
  /** số giấy bắt buộc còn thiếu của chứng từ chứa dòng này; null khi chưa rõ nghiệp vụ hoặc dòng tự ghi */
  const psDoc = j => {
    const L = j.tag ? null : UI.giayDong(j);
    return L && { miss: L.filter(d => d.r && !d.ok).length };
  };
  /** giấy tờ của chứng từ chứa dòng j; dòng chưa có số chứng từ thì xét riêng dòng đó */
  UI.giayDong = j => {
    const id = String(j.ct || '').trim() && KT.vdk(j.ct, j.ng);
    return id && KT.dongCT(id).length ? KT.giayCT(id) : KT.giayCan([j]);
  };
  /** bỏ mọi bộ lọc Sổ PS rồi tìm theo q */
  UI.locPs = q => Object.assign(UI.ps, { ym: '', q: q || '', only: '', page: null, cot: null, ds: null, toi: null });
  /** các dòng khớp bộ lọc; boCot: cột không tính, dùng khi liệt kê giá trị của chính cột đó */
  const psFiltered = boCot => {
    const cot = UI.khopCot39(boCot),
      f = UI.ps,
      J = S().journal,
      out = [];
    const q = (f.q || '').toLowerCase().trim();
    const L = KT.compute(),
      chi = f.ds && new Set(f.ds.ids); // chỉ các dòng của một lỗi, mở từ màn kiểm tra
    const bad =
      f.only === 'issue'
        ? new Set(L.issues.map(i => i.id).filter(Boolean))
        : f.only === 'don'
          ? new Set(KT.cp.canGan('', '9999').map(x => x.l.id))
          : f.only === 'thua'
            ? new Set(KT.thua.ds().flatMap(g => g.dong.map(l => l.id)))
            : null;
    for (let i = 0; i < J.length; i++) {
      const j = J[i];
      if (chi && !chi.has(j.id)) continue;
      if (f.ym && !UI.trongPs31(j.ng, f.ym)) continue;
      if (cot && !cot(j)) continue;
      if (f.only === 'thieu') {
        const d = psDoc(j);
        if (!d || !d.miss) continue;
      }
      if (f.only === 'manual' && j.tag) continue;
      if (f.only === 'auto' && !j.tag) continue;
      if (bad && !bad.has(j.id)) continue;
      if (
        q &&
        !(
          (j.ct || '') +
          ' ' +
          (j.dg || '') +
          ' ' +
          (j.no || '') +
          ' ' +
          (j.co || '') +
          ' ' +
          (j.dt || '') +
          ' ' +
          (j.vt || '') +
          ' ' +
          (j.dh || '') +
          ' ' +
          (j.hd || '')
        )
          .toLowerCase()
          .includes(q)
      )
        continue;
      out.push(i);
    }
    return out;
  };
  UI.act.psthieu = () => {
    UI.ps.only = 'thieu';
    UI.ps.page = null;
    UI.render();
  };
  const PAGE = 120;
  UI.route('ps', 'Sổ PS – nhập chứng từ', 'Nhập liệu', false, () => ''); // vẽ ở phần 78
  /** cảnh báo nặng nhất của từng dòng */
  const psSev = () => {
    const m = new Map();
    KT.compute()
      .issues.concat(KT.audit())
      .forEach(i => {
        if (!i.id) return;
        const o = m.get(i.id);
        if (
          !o ||
          (i.sev === 'err' && o.sev !== 'err') ||
          (o.sev === 'info' && i.sev === 'warn') ||
          (/^D/.test(i.code) && o.sev === i.sev && !/^D/.test(o.code))
        )
          m.set(i.id, i);
      });
    return m;
  };
  /** số chứng từ còn thiếu giấy bắt buộc trong các dòng đang lọc */
  const psThieu = idx => {
    const J = S().journal,
      m = new Set();
    idx.forEach(i => {
      const d = psDoc(J[i]);
      if (d && d.miss) m.add((J[i].ct || i) + '|' + J[i].ng);
    });
    return m.size;
  };
  UI.ps35 = { COLS, PAGE, dls, cellHtml, sev: psSev, thieu: psThieu };
  UI.chg.psfil = el => {
    const k = el.dataset.k;
    UI.ps[k] = el.type === 'checkbox' ? el.checked : el.value;
    UI.ps.page = null;
    UI.render();
    if (k === 'q') {
      const q = $('#psq');
      if (q) {
        q.focus();
        q.setSelectionRange(q.value.length, q.value.length);
      }
    }
  };
  let psqT = 0;
  UI.chg.psq = el => {
    clearTimeout(psqT);
    psqT = setTimeout(() => {
      UI.ps.q = el.value;
      UI.ps.page = null;
      UI.render();
      const q = $('#psq');
      if (q) {
        q.focus();
        q.setSelectionRange(q.value.length, q.value.length);
      }
    }, 280);
  };
  UI.chg.psgross = el => {
    UI.ps.gross = el.checked;
    UI.toast(el.checked ? 'Số tiền gõ vào dòng có thuế suất sẽ được tách: giá chưa thuế + dòng thuế' : 'Số tiền nhập là giá chưa thuế');
  };
  const rowOf = el => {
    const tr = el.closest('tr');
    return tr ? S().journal[+tr.dataset.i] : null;
  };
  /** sổ vừa thêm, bớt dòng ngầm trong lúc đang gõ: đánh lại số dòng đang hiện để ô nhập không ghi nhầm sang dòng khác */
  UI.psDanhSo = () => {
    const m = new Map(S().journal.map((l, i) => [l.id, i]));
    $$('#psb tr[data-id]').forEach(tr => {
      const i = m.get(tr.dataset.id);
      if (i === undefined) return tr.remove();
      if (UI.psSel === +tr.dataset.i && tr.contains(document.activeElement)) UI.psSel = i;
      tr.dataset.i = i;
      $$('button[data-i]', tr).forEach(b => {
        b.dataset.i = i;
      });
    });
  };
  UI.chg.psf = KT.lop(el => {
    const j = rowOf(el);
    if (!j) return;
    const k = el.dataset.k;
    let v = el.value.trim();
    const c = COLS.find(x => x.k === k);
    KT.snapshot();
    if (c.ty === 'd') {
      const p = D.parse(v);
      if (v && !p) {
        UI.toast('Ngày không hợp lệ (dùng dd/mm/yyyy)');
        el.value = dispVal(c, j);
        return;
      }
      if (k === 'ng' && p && S().lockedUntil && p <= S().lockedUntil) {
        UI.toast('Kỳ đã khóa sổ đến ' + D.fmt(S().lockedUntil));
        el.value = dispVal(c, j);
        return;
      }
      v = p;
    } else if (c.ty === 'n' || c.ty === 'q') v = v === '' ? '' : KT.num(v);
    else if (k === 'no' || k === 'co') v = v.replace(/\s/g, '');
    j[k] = v;
    if (c.ty) el.value = dispVal(c, j);
    if (k === 'no' || k === 'co') {
      el.title = KT.acc.name(v) || (v ? 'Tài khoản chưa có trong hệ thống' : '');
    }
    if ((k === 'sl' || k === 'gia') && j.sl && j.gia && !KT.num(j.st)) {
      j.st = KT.rnd(KT.num(j.sl) * KT.num(j.gia));
      const tr = el.closest('tr');
      const si = $('[data-k="st"]', tr);
      if (si) si.value = KT.f(j.st);
    }
    KT.touch(true);
    psRefresh();
  });

  /* gợi ý định khoản, chứng từ và hồ sơ đi kèm cho dòng đang chọn trong lưới Sổ PS */
  const psNvPaint = j => {
    const el = $('#psnv');
    if (!el) return;
    const td = j ? KT.viecTuDong(j) : null,
      docs = j ? UI.giayDong(j) : null,
      viec = j && !td ? KT.viecCT(j.ct ? KT.dongCT(KT.vdk(j.ct, j.ng)) : [j]) : [],
      id = viec.length ? (viec.find(x => x[0] === j) || viec[0])[1] : '';
    if (!docs || (!id && !td)) {
      el.hidden = true;
      UI.tomPs30(j);
      return;
    }
    const miss = docs.filter(d => d.r && !d.ok).length;
    UI.tomPs30(j, docs);
    el.hidden = !UI.psMo35();
    if (el.hidden) return;
    const key = j.ct ? KT.vdk(j.ct, j.ng) : '',
      mot = d => UI.giay30(d, { d: key, ok: d.ok, chk: 'data-i="psnvk" data-n="' + docs.indexOf(d) + '"' }),
      phu = docs.filter(d => !d.r),
      mo = el.dataset.k === key ? [...el.querySelectorAll('.phu35')].map(x => x.open) : [],
      moPhu = mo[0] || phu.some(d => d.ok || KT.hs.ds().some(h => h.ct === key && h.gt === d.t && h.tt !== 'huy'));
    el.dataset.k = key;
    el.innerHTML =
      UI.psDau35 +
      '<h3>' +
      E(td ? td.ten : KT.nvName(id)) +
      '</h3><p class="muted">' +
      (j.ct ? E(j.ct) + ', ' + E(String(j.dg || '').slice(0, 90)) : 'Chưa có số chứng từ. Nhập số CT để đánh dấu giấy tờ.') +
      '</p>' +
      (td ? UI.viTuDong(j, td) : '') +
      UI.loiDong102(j) +
      UI.thuaCua(j) +
      UI.phieuLuongCua(j) +
      UI.don38Cua(j) +
      UI.lechCT36(key) +
      KT.nvWarnBox(j) +
      '<h4>Bắt buộc <span class="pill ' +
      (miss ? 'bad' : 'ok') +
      '">' +
      (miss ? 'còn thiếu ' + miss : 'đủ') +
      '</span></h4>' +
      docs
        .filter(d => d.r)
        .map(mot)
        .join('') +
      (phu.length
        ? '<details class="phu35"' +
          (moPhu ? ' open' : '') +
          '><summary>Giấy tờ liên quan, có thì tốt (' +
          phu.length +
          ')</summary>' +
          phu.map(mot).join('') +
          '</details>'
        : '') +
      (td
        ? ''
        : '<details class="phu35"' +
          (mo[mo.length - 1] && mo.length > (phu.length ? 1 : 0) ? ' open' : '') +
          '><summary>Cách định khoản, lưu ý</summary>' +
          (KT.nvHint(id) ? '<p>' + E(KT.nvHint(id)) + '</p>' : '') +
          KT.nvExplain() +
          '</details>') +
      UI.chan30();
  };
  UI.psVe = () => psNvPaint(S().journal[UI.psSel]);
  UI.chg.psnvk = el => {
    const j = S().journal[UI.psSel];
    if (!j) return;
    if (!j.ct) {
      UI.toast('Dòng chưa có số chứng từ');
      el.checked = false;
      return;
    }
    UI.tichGiay(KT.vdk(j.ct, j.ng), UI.giayDong(j)[+el.dataset.n].t, el.checked);
  };
  /** tích, bỏ tích một giấy ở bất kỳ màn nào rồi vẽ lại mọi chỗ đang hiện số đủ, thiếu */
  UI.tichGiay = (id, t, ok) => {
    const to = KT.datGiay(id, t, ok);
    KT.touch(true);
    if (to)
      UI.toast(
        'Giấy này đang ghi “đã có” ở Sổ quản lý giấy tờ' + (to.so ? ', số ' + to.so : '') + '. Hủy tờ đó trước thì mới bỏ dấu được.',
      );
    if (UI.at === 'ps') UI.psVeGiay();
    else UI.render();
  };
  document.addEventListener('focusin', e => {
    const tr = e.target && e.target.closest && e.target.closest('#psb tr[data-i]');
    if (tr) {
      UI.psSel = +tr.dataset.i;
      psNvPaint(S().journal[UI.psSel]);
    }
  });
  /* sổ nhỏ thì soát lỗi ngay khi rời ô; sổ lớn thì đợi ngừng gõ rồi mới soát, ô nhập không bị khựng */
  let henSoat = 0;
  const psRefresh = () => {
    clearTimeout(henSoat);
    if (S().journal.length < 3000) soatLai();
    else
      henSoat = setTimeout(() => {
        if (UI.at === 'ps') soatLai();
      }, 700);
  };
  /** số lỗi ở menu, nhãn tình trạng dữ liệu, số bước hoàn tác: cập nhật khi sửa trong bảng mà không vẽ lại cả trang */
  const veDem = (ne, nw) => {
    const pill = document.querySelector('.pill[data-id=chk]'),
      chot = document.querySelector('.nav a[data-v=chot]'),
      ht = document.querySelector('.top [data-a=undo]');
    if (pill) {
      pill.className = 'pill ' + (ne ? 'bad' : nw ? 'warn' : 'ok');
      pill.textContent = ne ? ne + ' lỗi' : nw ? nw + ' cảnh báo' : 'Dữ liệu sạch';
    }
    if (chot && !chot.querySelector('.bd') && ne + nw) chot.insertAdjacentHTML('beforeend', '<span class="bd"></span>');
    document.querySelectorAll('.nav .bd').forEach(b => {
      const n = b.parentNode === chot ? ne + nw : ne || nw;
      b.className = 'bd' + (ne ? '' : ' w');
      b.textContent = n || '';
      b.hidden = !n;
    });
    if (ht) {
      ht.disabled = !KT.canUndo();
      ht.lastChild.textContent = ht.lastChild.textContent.replace(/ \(\d+\)$/, '') + (KT.canUndo() ? ' (' + KT.undoCount() + ')' : '');
    }
  };
  const soatLai = () => UI.khiRanh('soat', soatNgay);
  const soatNgay = () => {
    const L = KT.compute();
    const sev = new Map();
    for (const i of L.issues.concat(KT.audit()))
      if (i.id) {
        const o = sev.get(i.id);
        if (
          !o ||
          (i.sev === 'err' && o.sev !== 'err') ||
          (o.sev === 'info' && i.sev === 'warn') ||
          (/^D/.test(i.code) && o.sev === i.sev && !/^D/.test(o.code))
        )
          sev.set(i.id, i);
      }
    $$('#psb tr[data-i]').forEach(tr => {
      const j = S().journal[+tr.dataset.i];
      if (!j) return;
      const d = $('.dot', tr);
      const s = sev.get(j.id);
      if (d) {
        d.className = 'dot ' + (s ? s.sev : '');
        d.title = s ? s.code + ': ' + s.msg : '';
      }
    });
    const ne = L.issues.filter(i => i.sev === 'err').length,
      nw = L.issues.filter(i => i.sev === 'warn').length;
    veDem(ne, nw);
    UI.psVeGiay();
    const chip = $('#thua17');
    if (chip) chip.innerHTML = UI.chipThua();
    let tot = 0;
    const idx = psFiltered();
    for (const i of idx) tot += KT.num(S().journal[i].st);
    const t = $('#pstot');
    if (t) t.textContent = idx.length + ' dòng, tổng ' + KT.f(tot);
  };
  UI.act.psdup = el => {
    const J = S().journal;
    const i = +el.closest('tr').dataset.i;
    KT.snapshot();
    const n = Object.assign({}, J[i], { id: KT.newId() });
    delete n.tag;
    J.splice(i + 1, 0, n);
    KT.touch(true);
    UI.render();
  };
  UI.act.psdel = el => {
    const J = S().journal;
    const i = +el.closest('tr').dataset.i;
    KT.snapshot();
    J.splice(i, 1);
    KT.touch(true);
    UI.render();
    UI.toast('Đã xóa dòng (có thể hoàn tác)');
  };
  UI.psFiltered = psFiltered;
  UI.act.psxls = () => {
    const idx = psFiltered();
    const J = S().journal;
    const keys = [
      'ct',
      'ng',
      'dg',
      'no',
      'co',
      'st',
      'dt',
      'vt',
      'sl',
      'gia',
      'dh',
      'hd',
      'kh',
      'nhd',
      'thue',
      'gt',
      'lc',
      'tn',
      'nth',
      'dvth',
    ];
    const T = [
      'Số CT',
      'Ngày',
      'Diễn giải',
      'TK Nợ',
      'TK Có',
      'Số tiền',
      'Đối tượng',
      'Mã hàng',
      'SL',
      'Đơn giá',
      'Đơn hàng',
      'Số HĐ',
      'Ký hiệu',
      'Ngày HĐ',
      'Thuế suất',
      'Giá trị chưa thuế',
      'Mã LCTT',
      'Điều chỉnh TNDN',
      'Người nhận/nộp',
      'Đơn vị',
    ];
    UI.xls(
      'so-PS',
      'SỔ PS (nhật ký nhập liệu)',
      '<table><tr>' +
        T.map(t => '<th>' + t + '</th>').join('') +
        '</tr>' +
        idx
          .map(
            i =>
              '<tr>' +
              keys
                .map(k => {
                  const j = J[i];
                  let v = j[k];
                  if (k === 'ng' || k === 'nhd') v = D.fmt(D.parse(v));
                  return '<td>' + E(v == null ? '' : v) + '</td>';
                })
                .join('') +
              '</tr>',
          )
          .join('') +
        '</table>',
    );
  };

  /* ---------- dán từ Excel (cột C..W của sheet PS) ---------- */
  const PASTE_MAP = [
    'ct',
    null,
    'ng',
    'hd',
    'nhd',
    'lc',
    'dn',
    'dc',
    'dg',
    'no',
    'co',
    'st',
    'vt',
    'dh',
    'dt',
    'thue',
    null,
    'sl',
    'gia',
    'nth',
    'dvth',
  ];
  const parsePaste0 = (txt, force) => {
    const byH = KT.imp && KT.imp.psByHeader ? KT.imp.psByHeader(txt) : null; // có tiêu đề TK Nợ, TK Có, Số tiền: đọc theo tên cột
    if (!byH && KT.imp && KT.imp.alignPS) txt = KT.imp.alignPS(txt, force); // không có tiêu đề: căn theo vị trí cột
    const out = [];
    for (const line of byH ? byH.rows : txt.replace(/\r/g, '').split('\n')) {
      let o = {};
      if (byH) o = line;
      else {
        if (!line.trim()) continue;
        const c = line.split('\t');
        PASTE_MAP.forEach((k, i) => {
          if (k && c[i] != null && String(c[i]).trim() !== '') o[k] = String(c[i]).trim();
        });
      }
      /* dòng không có ngày, chỉ một TK (hoặc ghi “… N154” / “… C334” cuối diễn giải) và có số tiền → số dư đầu kỳ, không phải bút toán phát sinh */
      if (!D.parse(o.ng) && KT.num(o.st) > 0) {
        const mk = /(?:^|\s)([NC])\s?(\d{3,5})\s*$/.exec(o.dg || '');
        let tk = '',
          sd = '';
        if (mk && !o.no && !o.co) {
          sd = mk[1] === 'N' ? 'no' : 'co';
          tk = mk[2];
          o.dg = o.dg.replace(mk[0], '').trim();
        } else if (/^\d/.test(o.no || '') && !o.co) {
          sd = 'no';
          tk = o.no;
        } else if (/^\d/.test(o.co || '') && !o.no) {
          sd = 'co';
          tk = o.co;
        }
        if (tk) {
          out.push({ _open: true, tk, side: sd, st: KT.num(o.st), dg: o.dg || '' });
          continue;
        }
      }
      if (/^(tk\s*)?nợ$/i.test(o.no || '')) continue;
      if (o.no && !/^\d/.test(o.no)) continue;
      if (!o.no && !o.co && !(o.dg && KT.num(o.st) && D.parse(o.ng))) continue;
      o.ng = D.parse(o.ng) || '';
      o.nhd = D.parse(o.nhd) || '';
      o.st = KT.num(o.st);
      if (o.sl) o.sl = KT.num(o.sl);
      if (o.gia) o.gia = KT.num(o.gia);
      if (o.thue != null) {
        const t = String(o.thue).replace('%', '').trim();
        o.thue = /^(kct|kkk)$/i.test(t) ? t.toUpperCase() : KT.num(t) > 0 && KT.num(t) < 1 ? String(Math.round(KT.num(t) * 100)) : t;
      }
      /* kết chuyển lãi/lỗ ghi số âm: Nợ 911 / Có 421 (-X) → Nợ 421 / Có 911 (X), cách ghi đúng khi lỗ */
      if (o.st < 0 && /^(911|421)/.test(o.no || '') && /^(911|421)/.test(o.co || '') && o.no !== o.co) {
        const t = o.no;
        o.no = o.co;
        o.co = t;
        o.st = -o.st;
        o._sug = 'Số âm: đã đảo thành Nợ ' + o.no + ' / Có ' + o.co + ' số dương';
      }
      out.push(o);
    }
    /* dòng không có ngày: lấy ngày dòng liền trước; dòng kết chuyển / trích / phân bổ cuối kỳ lấy ngày cuối tháng của dòng liền trước */
    let last = '';
    const CLOSING = /kết chuyển|chi phí quản lý chung|chi phi quan ly chung|cuối (kỳ|tháng)|trích|phân bổ|khấu hao|ket chuyen/i;
    for (const o of out) {
      if (o._open) continue;
      if (o.ng) {
        last = o.ng;
        continue;
      }
      if (!last) continue;
      const cl = CLOSING.test(o.dg || '');
      o.ng = cl ? D.eom(last.slice(0, 7)) : last;
      o._sug =
        (o._sug ? o._sug + '; ' : '') +
        (cl ? 'Không có ngày: lấy cuối tháng của dòng liền trước' : 'Không có ngày: lấy ngày dòng liền trước');
    }
    return out;
  };
  UI.act.gonn = () => UI.go('nn');
  /* dán lẫn số dư đầu kỳ (không ngày, một TK) với bút toán có ngày: tách hai nhóm, căn cột riêng từng nhóm */
  const openLike = l => {
    const c = l.split('\t').map(x => x.trim()),
      ne = c.filter(Boolean);
    if (ne.length < 2 || ne.length > 4 || c.slice(0, 3).some(x => D.parse(x))) return false;
    const am = ne[ne.length - 1];
    if (!(KT.num(am) > 0) || !/^[\d.,\s]+$/.test(am)) return false;
    const rest = ne.slice(0, -1).join(' ');
    return /(?:^|\s)[NC]\s?\d{3,5}\s*$/.test(rest) || ne.slice(0, -1).filter(x => /^\d{3,5}$/.test(x)).length === 1;
  };
  const parsePaste = (txt, force) => {
    if (KT.imp && KT.imp.psByHeader && KT.imp.psByHeader(txt)) return parsePaste0(txt, force);
    const ls = txt
        .replace(/\r/g, '')
        .split('\n')
        .filter(x => x.trim()),
      op = ls.filter(openLike),
      rs = ls.filter(x => !openLike(x));
    if (
      op.length &&
      rs.length &&
      rs.some(l =>
        l
          .split('\t')
          .slice(0, 3)
          .some(x => D.parse(x.trim())),
      )
    )
      return parsePaste0(op.join('\n'), force).concat(parsePaste0(rs.join('\n'), force));
    return parsePaste0(txt, force);
  };
  UI.parsePaste = parsePaste;

  /* ---------- nhập theo mẫu ---------- */
  UI.act.tpl = () => {
    let h = '';
    let g = '';
    for (const t of KT.TPL) {
      if (t.grp !== g) {
        g = t.grp;
        h += (h ? '</div>' : '') + '<h3 style="margin:12px 0 6px">' + E(g) + '</h3><div class="tpls">';
      }
      h += '<button data-a="tplpick" data-id="' + t.id + '"><div>' + (t.icon || '') + ' <b>' + E(t.name) + '</b></div></button>';
    }
    UI.modal(
      'Chọn loại chứng từ',
      '<p class="muted small">Mẫu chỉ giúp sinh các dòng Nợ/Có. Kết quả vẫn nằm ở sổ PS và sửa được tại đó.</p>' + h + '</div>',
      '',
      true,
    );
  };
  UI.act.tplpick = KT.lop(el => {
    const t = KT.tpl(el.dataset.id);
    const f = {};
    const today = UI.lastDate || D.today();
    t.fields.forEach(x => {
      f[x.k] = x.k === 'ng' ? today : x.def != null ? (typeof x.def === 'function' ? x.def() : x.def) : '';
    });
    UI.wz = { t, f, ct: '', kem: null };
    if (!el.quiet) UI.wzOpen();
  });
  UI.wzOpen = () => {
    if (UI.at === 'lap' && !UI.inl) {
      UI.lapMount();
      return;
    }
    const { t, f } = UI.wz;
    const opt = (a, v) =>
      a.map(o => '<option value="' + E(o[0]) + '"' + (String(v) === o[0] ? ' selected' : '') + '>' + E(o[1]) + '</option>').join('');
    const fld = x => {
      const id = 'wz_' + x.k;
      let inp;
      const v = f[x.k];
      if (x.type === 'select') inp = '<select id="' + id + '" data-i="wz" data-k="' + x.k + '">' + opt(x.opts, v) + '</select>';
      else if (x.type === 'num')
        inp =
          '<input id="' +
          id +
          '" class="num" inputmode="decimal" data-i="wz" data-k="' +
          x.k +
          '" value="' +
          E(v === '' ? '' : KT.f(KT.num(v))) +
          '">';
      else if (x.type === 'date')
        inp = '<input id="' + id + '" data-i="wz" data-k="' + x.k + '" value="' + E(D.fmt(v)) + '" placeholder="dd/mm/yyyy">';
      else if (x.type === 'month')
        inp = '<input id="' + id + '" data-i="wz" data-k="' + x.k + '" value="' + E(D.chuThang(D.docThang(v))) + '" placeholder="mm/yyyy">';
      else if (x.type === 'partner')
        inp = '<input id="' + id + '" list="dl-pt" data-i="wz" data-k="' + x.k + '" value="' + E(v) + '" autocomplete="off">';
      else if (x.type === 'item')
        inp = '<input id="' + id + '" list="dl-it" data-i="wz" data-k="' + x.k + '" value="' + E(v) + '" autocomplete="off">';
      else if (x.type === 'order')
        inp = '<input id="' + id + '" list="dl-dh" data-i="wz" data-k="' + x.k + '" value="' + E(v) + '" autocomplete="off">';
      else if (x.type === 'acc')
        inp = '<input id="' + id + '" list="dl-acc" data-i="wz" data-k="' + x.k + '" value="' + E(v) + '" autocomplete="off">';
      else
        inp =
          '<input id="' +
          id +
          '" data-i="wz" data-k="' +
          x.k +
          '" value="' +
          E(v) +
          '"' +
          (x.ph ? ' placeholder="' + E(x.ph) + '"' : '') +
          '>';
      return '<label class="f' + (x.k === 'dg' ? ' w2' : '') + '">' + E(x.t) + (x.req ? ' *' : '') + inp + '</label>';
    };
    UI.modal(
      t.name,
      dls() +
        '<div class="form">' +
        t.fields.map(fld).join('') +
        '<label class="f">Số chứng từ (để trống = tự đánh số)<input id="wz_ct" data-i="wz" data-k="__ct" value="' +
        E(UI.wz.ct) +
        '" placeholder="' +
        E(wzNextCt()) +
        '"></label></div><div id="wzpv" style="margin-top:14px"></div><div id="wzdoc" style="margin-top:14px"></div>',
      '<button class="btn" data-a="close">Hủy</button><button class="btn" data-a="wzsave" data-more="1">Ghi và nhập tiếp</button><button class="btn pri" data-a="wzsave">Ghi vào PS</button>',
      true,
    );
    wzPreview();
  };
  const wzNextCt = () => {
    const { t, f } = UI.wz;
    const y = D.parse(f.ng) ? +D.parse(f.ng).slice(0, 4) : new Date().getFullYear();
    return KT.auto.nextCt(KT.tplPre(t, f), y);
  };
  const wzVals = () => {
    const { t, f } = UI.wz;
    const o = {};
    for (const x of t.fields) {
      const v = f[x.k];
      o[x.k] = x.type === 'num' ? KT.num(v) : x.type === 'date' ? D.parse(v) || '' : v == null ? '' : String(v).trim();
    }
    return o;
  };
  const wzPreview0 = () => {
    const { t } = UI.wz;
    const f = wzVals();
    const el = $('#wzpv');
    if (!el) return;
    const miss = t.fields.filter(x => x.req && (f[x.k] === '' || f[x.k] === 0)).map(x => x.t);
    if (miss.length) {
      el.innerHTML = '<div class="notice small">Còn thiếu: ' + miss.map(E).join(', ') + '</div>';
      return;
    }
    let ls;
    try {
      ls = KT.tplBuild(t.id, f, UI.wz.ct.trim() || undefined);
    } catch (e) {
      el.innerHTML = '<div class="notice bad small">' + E(e.message) + '</div>';
      return;
    }
    const warn = [];
    const pt = f.dt || '';
    if (
      t.fields.some(x => x.k === 'dt' && x.req) &&
      pt &&
      !S()
        .partners.concat(S().employees)
        .some(p => p.code === pt)
    )
      warn.push('Mã đối tượng “' + pt + '” chưa có trong danh mục');
    if (KT.nvWarn) warn.push(...KT.nvWarn(ls, t, f));
    if (f.vt && !S().items.some(i => i.code === f.vt)) warn.push('Mã hàng “' + f.vt + '” chưa có trong danh mục');
    ls.forEach(l => {
      const sd = l._open ? [l.no || l.co] : [l.no, l.co];
      if (sd.some(x => !KT.acc.has(x))) warn.push('Tài khoản ' + sd.join('/') + ' chưa có trong hệ thống');
    });
    el.innerHTML =
      '<h3>' +
      (t.open ? 'Sẽ ghi vào Số dư đầu kỳ (không vào sổ PS)' : 'Bút toán sẽ ghi vào PS') +
      '</h3><div class="tw"><table class="t"><thead><tr><th>Số CT</th><th>Diễn giải</th><th>Nợ</th><th>Có</th><th class="r">Số tiền</th><th>Đối tượng</th></tr></thead><tbody>' +
      ls
        .map(
          l =>
            '<tr><td>' +
            E(l.ct) +
            '</td><td>' +
            E(l.dg) +
            '</td><td>' +
            E(l.no) +
            '</td><td>' +
            E(l.co) +
            '</td><td class="r">' +
            (l.st || (l.sl && l.gia) ? KT.f(l.st || l.sl * l.gia) : '<span class="faint">tự tính (giá bình quân)</span>') +
            '</td><td>' +
            E(l.dt || '') +
            '</td></tr>',
        )
        .join('') +
      '</tbody></table></div>' +
      (KT.soBox ? KT.soBox(ls, t.id) : '') +
      (t.info && t.info(f) ? '<div class="notice ok small" style="margin-top:8px">' + E(t.info(f)) + '</div>' : '') +
      (warn.length ? '<div class="notice warn small" style="margin-top:8px">' + [...new Set(warn)].map(E).join('<br>') + '</div>' : '');
  };
  UI.chg.wz = el => {
    const k = el.dataset.k;
    if (k === '__ct') {
      UI.wz.ct = el.value;
    } else {
      const x = UI.wz.t.fields.find(q => q.k === k);
      let v = el.value;
      if (x && x.type === 'date') v = D.parse(v) || v;
      if (x && x.type === 'month') v = D.docThang(v);
      UI.wz.f[k] = v;
    }
    wzPreview();
  };
  document.addEventListener('focusout', e => {
    const el = e.target;
    if (el.dataset && el.dataset.i === 'wz' && UI.wz) {
      const x = UI.wz.t.fields.find(q => q.k === el.dataset.k);
      if (x && x.type === 'num') el.value = KT.f(KT.num(el.value));
      if (x && x.type === 'date') {
        const p = D.parse(el.value);
        if (p) el.value = D.fmt(p);
      }
      if (x && x.type === 'month') el.value = D.chuThang(D.docThang(el.value));
    }
  });
  /* gợi ý định khoản, chứng từ và hồ sơ đi kèm (nv.js): tích “đã có” để xác nhận; lưu ở Sổ theo dõi chứng từ */
  const wzDocs = () => {
    const { t } = UI.wz,
      el = $('#wzdoc');
    if (!el) return;
    const fv = wzVals(),
      docs = KT.nvDocs(t.id, fv),
      hint = KT.nvHint(t.id, fv) || t.hint,
      dk = docs.map(d => d.t).join('|');
    if (!UI.wz.kem || UI.wz.kem.length !== docs.length || UI.wz.kdk !== dk) {
      UI.wz.kem = docs.map(() => false);
      UI.wz.kdk = dk;
    }
    const miss = docs.filter((d, i) => d.r && !UI.wz.kem[i]).length;
    let bal = '';
    if (t.open) {
      const s = KT.nvOpenSum(),
        d = Math.round(s.no - s.co);
      bal =
        '<div class="notice small' +
        (d ? '' : ' ok') +
        '" style="margin-top:8px">Số dư đầu kỳ đang có: Nợ <b>' +
        KT.f(s.no) +
        '</b> · Có <b>' +
        KT.f(s.co) +
        '</b>' +
        (d
          ? ' · còn lệch <b>' +
            KT.f(Math.abs(d)) +
            '</b> (' +
            (d > 0 ? 'Nợ lớn hơn Có' : 'Có lớn hơn Nợ') +
            ') – nhập tiếp cho đến khi cân.'
          : ' · đã cân.') +
        '</div>';
    }
    el.innerHTML =
      (hint ? '<div class="notice small"><b>Định khoản thường gặp:</b> ' + E(hint) + '</div>' : '') +
      bal +
      '<h3 style="margin:12px 0 4px">Chứng từ, hồ sơ đi kèm</h3><div class="muted small" style="margin-bottom:4px">Tích khi đã có đủ bản giấy hoặc bản điện tử. Mục “cần” nên có trước khi ghi sổ; chưa có thì vẫn ghi được và sẽ nhắc ở Sổ theo dõi chứng từ. Nghiệp vụ này cần: ' +
      KT.nvSummary(docs) +
      '.</div>' +
      KT.nvExplain() +
      docs.map((d, i) => UI.giay30(d, { d: 'wz', ok: UI.wz.kem[i], chk: 'data-i="wzk" data-n="' + i + '"' })).join('') +
      UI.chan30(1) +
      '<div class="small" style="margin-top:6px;color:var(--' +
      (miss ? 'bad' : 'ok') +
      ',inherit)">' +
      (miss ? 'Còn ' + miss + ' mục cần có chưa xác nhận.' : 'Đã xác nhận đủ các mục cần có.') +
      '</div>';
  };
  UI.wzVe = () => wzDocs();
  UI.wzVals = () => wzVals();
  const wzPreview = () => {
    wzPreview0();
    wzDocs();
    const c = $('#wz_ct');
    if (c) c.placeholder = wzNextCt();
  };
  UI.chg.wzk = el => {
    if (UI.wz && UI.wz.kem) {
      UI.wz.kem[+el.dataset.n] = el.checked;
      wzDocs();
    }
  };
  UI.act.wzsave = el => {
    const { t } = UI.wz;
    const f = wzVals();
    const miss = t.fields.filter(x => x.req && (f[x.k] === '' || f[x.k] === 0));
    if (miss.length) {
      UI.toast('Còn thiếu: ' + miss.map(x => x.t).join(', '));
      return;
    }
    if (S().lockedUntil && f.ng <= S().lockedUntil) {
      UI.toast('Ngày chứng từ thuộc kỳ đã khóa sổ');
      return;
    }
    let ls;
    try {
      ls = KT.tplBuild(t.id, f, UI.wz.ct.trim() || undefined);
    } catch (e) {
      UI.toast(e.message);
      return;
    }
    KT.snapshot();
    if (t.open) KT.nvOpenSave(ls);
    else {
      ls.forEach(l => {
        l.id = KT.newId();
        l.tp = t.id;
        S().journal.push(l);
      });
      if (t.after) t.after(f, ls);
      KT.nvSyncVon();
      const docs = KT.nvDocs(t.id, f),
        kem = UI.wz.kem || docs.map(() => false),
        vd = (S().vdoc = S().vdoc || {});
      new Set(ls.map(l => KT.vdk(l.ct, f.ng))).forEach(c => {
        const o = (vd[c] = vd[c] || {});
        o.kem = docs.map((d, i) => ({ t: d.t, r: d.r, ok: !!kem[i] }));
        o.mau = 1;
        o.goc = docs.every((d, i) => !d.r || kem[i]);
      });
    }
    KT.touch(true);
    if (!t.open) UI.lastDate = f.ng;
    UI.locPs();
    if (el.dataset.more) {
      UI.wz.t = t;
      UI.wz.ct = '';
      UI.wz.kem = null;
      UI.wz.f = Object.assign({}, UI.wz.f, { dg: '', hd: '', tien: '', gia: '', sl: '' });
      UI.wzOpen();
      UI.toast('Đã ghi ' + ls.length + ' dòng · ' + ls[0].ct);
      UI.render();
      UI.wzOpen();
    } else {
      UI.closeModal();
      UI.go('ps');
      UI.toast('Đã ghi ' + ls.length + ' dòng · ' + ls[0].ct);
    }
  };

  /* ====================== KIỂM TRA DỮ LIỆU ====================== */
  UI.rvKey = i => i.code + '|' + (i.id || '') + '|' + (i.tag || i.kcm || i.emp || '') + '|' + String(i.msg).slice(0, 60);
  const auditCard = () => {
    const rv = S().reviewed || (S().reviewed = {}),
      rk = UI.rvKey,
      showRv = !!UI.sub.chkrv;
    const au0 = KT.audit(),
      nRv = au0.filter(i => rv[rk(i)]).length,
      au = showRv ? au0 : au0.filter(i => !rv[rk(i)]),
      g = UI.sub.chkg || '',
      GR = ['Định khoản', 'Kết chuyển', 'Hóa đơn', 'Thiếu bút toán', 'Xung đột', 'Khai trùng', 'Vốn'],
      sh = g ? au.filter(x => x.group === g) : au;
    const auPg = UI.pager('chka-' + g + (showRv ? '1' : ''), sh.length, 100);
    UI.sub._rvk = sh.slice(auPg.a, auPg.b).map(rk);
    const tabs =
      '<div class="tabs"><button class="' +
      (!g ? 'on' : '') +
      '" data-a="chkg" data-g="">Tất cả (' +
      au.length +
      ')</button>' +
      GR.map(
        x =>
          '<button class="' +
          (g === x ? 'on' : '') +
          '" data-a="chkg" data-g="' +
          x +
          '">' +
          x +
          ' (' +
          au.filter(y => y.group === x).length +
          ')</button>',
      ).join('') +
      '</div>';
    const row = i =>
      '<tr class="' +
      (rv[rk(i)] ? 'faint' : '') +
      '"><td class="c"><input type="checkbox" data-c="rvone" data-k="' +
      E(rk(i)) +
      '"' +
      (rv[rk(i)] ? ' checked' : '') +
      ' title="Đánh dấu đã kiểm tra"></td><td><span class="pill ' +
      (i.sev === 'err' ? 'bad' : i.sev === 'warn' ? 'warn' : 'info') +
      '">' +
      i.code +
      '</span>' +
      (rv[rk(i)] ? '<div class="faint small">đã kiểm tra ' + D.fmt(String(rv[rk(i)]).slice(0, 10)) + '</div>' : '') +
      '</td><td>' +
      E(i.msg) +
      '<div class="faint small">' +
      (i.date ? D.fmt(i.date) : '') +
      (i.ct ? ' · ' + E(i.ct) : '') +
      '</div>' +
      (KT.fix ? KT.fix.html(i) : '') +
      '</td><td class="small">' +
      E(i.fix) +
      '</td><td class="nw">' +
      (i.id
        ? '<button class="btn sm" data-a="chkgo" data-id="' + E(i.id) + '" data-ct="' + E(i.ct) + '">Mở dòng</button>'
        : i.go
          ? '<button class="btn sm" data-a="auditgo" data-go="' +
            i.go +
            '">' +
            (i.go === 'ps' ? 'Mở Sổ PS' : 'Mở ' + E((UI.routes[i.go] || {}).t || 'màn hình')) +
            '</button>'
          : '') +
      '</td></tr>' +
      dongVet(i);
    const dongVet = i => {
      const h = UI.vet(i);
      return h ? '<tr class="r102"><td></td><td></td><td colspan="3">' + h + '</td></tr>' : '';
    };
    return (
      '<div class="card"><h2>Soát định khoản và bút toán</h2><p class="muted small">Phát hiện định khoản bất thường, thiếu bút toán đi kèm (giá vốn, thuế, lương, khấu hao, kết chuyển) và dòng nhập tay trùng với bút toán tự động của phần mềm. Đây là gợi ý nghiệp vụ, hãy kiểm tra chứng từ gốc trước khi sửa. Tick ô ✓ khi đã xem xong mục nào (mục đó được ẩn đi, vẫn xem lại được).</p>' +
      tabs +
      '<div class="row" style="margin:8px 0;gap:6px;flex-wrap:wrap;align-items:center">' +
      (sh.some(i => KT.fix && KT.fix.propose(i))
        ? '<button class="btn sm pri" data-a="auall">Chấp nhận mọi đề xuất trong bảng (' +
          sh.filter(i => {
            const q = KT.fix && KT.fix.propose(i);
            return q && q.apply;
          }).length +
          ')</button>'
        : '') +
      (sh.length ? '<button class="btn sm" data-a="rvall">Đánh dấu tất cả đang hiện là đã kiểm tra</button>' : '') +
      (nRv
        ? '<label class="small" style="display:flex;gap:4px;align-items:center"><input type="checkbox" data-c="rvshow"' +
          (showRv ? ' checked' : '') +
          '> Hiện cả ' +
          nRv +
          ' mục đã kiểm tra</label><button class="btn sm" data-a="rvclr">Bỏ mọi đánh dấu</button>'
        : '') +
      '</div>' +
      (sh.length
        ? '<div class="tw" style="margin-top:8px"><table class="t"><thead><tr><th class="c" title="Đã kiểm tra">✓</th><th>Mã</th><th>Vấn đề</th><th>Cách xử lý</th><th></th></tr></thead><tbody>' +
          sh.slice(auPg.a, auPg.b).map(row).join('') +
          '</tbody></table></div>' +
          auPg.html
        : '<div class="notice ok" style="margin-top:8px">Không phát hiện định khoản bất thường, thiếu bút toán hay trùng với bút toán tự động.</div>') +
      '</div>'
    );
  };
  UI.act.chkg = el => {
    UI.sub.chkg = el.dataset.g;
    UI.render();
  };
  UI.chg.rvone = el => {
    const rv = S().reviewed || (S().reviewed = {});
    if (el.checked) rv[el.dataset.k] = new Date().toISOString();
    else delete rv[el.dataset.k];
    KT.logAct(
      (el.checked ? 'Đánh dấu đã kiểm tra: ' : 'Bỏ đánh dấu: ') +
        el.dataset.k.split('|')[0] +
        ' ' +
        el.dataset.k.split('|').pop().slice(0, 80),
      1,
    );
    KT.touch(true);
    UI.render();
  };
  UI.chg.rvshow = el => {
    UI.sub.chkrv = el.checked;
    UI.render();
  };
  UI.act.rvall = () => {
    const rv = S().reviewed || (S().reviewed = {}),
      t = new Date().toISOString(),
      ks = UI.sub._rvk || [];
    ks.forEach(k => (rv[k] = rv[k] || t));
    KT.logAct('Đánh dấu ' + ks.length + ' mục soát định khoản là đã kiểm tra', ks.length);
    KT.touch(true);
    UI.render();
  };
  UI.act.rvclr = () =>
    UI.ask('Bỏ đánh dấu “đã kiểm tra” của mọi mục soát định khoản?', 'Bỏ đánh dấu', () => {
      const n = Object.keys(S().reviewed || {}).length;
      S().reviewed = {};
      KT.logAct('Bỏ ' + n + ' đánh dấu đã kiểm tra', n);
      KT.touch(true);
      UI.closeModal();
      UI.render();
    });
  UI.act.auall = () => {
    const rv = S().reviewed || {},
      g = UI.sub.chkg || '';
    const ks = [
      ...new Set(
        KT.audit()
          .filter(i => (!g || i.group === g) && !rv[UI.rvKey(i)])
          .map(i => {
            const q = KT.fix.propose(i);
            if (q && q.apply) KT.fix._reg.set(q.key, q);
            return q && q.apply && !(UI.fx && UI.fx.skip[q.key]) ? q.key : null;
          })
          .filter(Boolean),
      ),
    ];
    if (!ks.length) {
      UI.toast('Không có đề xuất nào');
      return;
    }
    UI.ask(
      'Áp dụng <b>' + ks.length + '</b> đề xuất trong bảng Soát định khoản? Có thể hoàn tác hoặc khôi phục ở Lịch sử.',
      'Áp dụng',
      () => {
        UI.closeModal();
        KT.fix.run(ks);
      },
    );
  };
  const histCard = () => {
    const L = S().fixlog || [];
    const hp = UI.sub.histAll ? UI.pager('hist', L.length, 50) : { a: 0, b: Math.min(12, L.length), html: '' };
    const sh = L.slice(hp.a, hp.b);
    return (
      '<div class="card"><div class="row" style="align-items:center"><h2 style="flex:1">Lịch sử sửa, xóa</h2>' +
      (KT.canUndo() ? '<button class="btn sm" data-a="histundo">↶ Hoàn tác thao tác gần nhất</button>' : '') +
      (L.length ? '<button class="btn sm" data-a="histclr">Xóa lịch sử</button>' : '') +
      '</div>' +
      '<p class="muted small">Ghi lại mọi lần chấp nhận đề xuất, xóa dòng, xóa dữ liệu, đánh dấu đã kiểm tra. 10 thao tác sửa, xóa gần nhất có điểm khôi phục. Từng dòng lịch sử: thêm ghi chú, khôi phục về trước lúc đó, hoặc xóa dòng lịch sử.</p>' +
      (sh.length
        ? '<div class="tw"><table class="t"><thead><tr><th>Thời gian</th><th>Thao tác</th><th class="r">Số mục</th><th></th></tr></thead><tbody>' +
          sh
            .map(
              (e, k0, arr, k = k0 + hp.a) =>
                '<tr><td class="nw small">' +
                D.fmt(e.t.slice(0, 10)) +
                ' ' +
                new Date(e.t).toTimeString().slice(0, 5) +
                '</td><td class="small">' +
                E(e.what) +
                '<input class="small" style="display:block;width:100%;margin-top:3px" data-c="histnote" data-k="' +
                k +
                '" placeholder="Ghi chú (lý do, người kiểm tra…)" value="' +
                E(e.note || '') +
                '"></td><td class="r">' +
                (e.n || '') +
                '</td><td class="nw">' +
                (e.snap ? '<button class="btn sm" data-a="histrest" data-k="' + k + '">Khôi phục về trước lúc này</button>' : '') +
                '<button class="btn sm" data-a="histdel1" data-k="' +
                k +
                '" title="Xóa dòng lịch sử này (không đổi dữ liệu sổ)">✕</button></td></tr>',
            )
            .join('') +
          '</tbody></table></div>' +
          hp.html +
          (L.length > 12 && !UI.sub.histAll
            ? '<button class="btn sm" style="margin-top:6px" data-a="histmore">Xem tất cả ' + L.length + ' mục</button>'
            : '')
        : '<div class="muted small">Chưa có thao tác nào.</div>') +
      '</div>'
    );
  };
  UI.act.histmore = () => {
    UI.sub.histAll = 1;
    UI.render();
  };
  UI.chg.histnote = el => {
    const e = (S().fixlog || [])[+el.dataset.k];
    if (!e) return;
    e.note = el.value.trim();
    KT.touch(true);
  };
  UI.act.histdel1 = el => {
    const L = S().fixlog || [];
    const e = L[+el.dataset.k];
    if (!e) return;
    UI.ask(
      'Xóa dòng lịch sử “' + E(e.what.slice(0, 120)) + '”' + (e.snap ? ' (kèm điểm khôi phục)' : '') + '? Dữ liệu sổ không đổi.',
      'Xóa',
      () => {
        L.splice(+el.dataset.k, 1);
        KT.touch(true);
        UI.closeModal();
        UI.render();
      },
      true,
    );
  };
  UI.act.histundo = () => {
    if (KT.undo()) {
      UI.render();
      UI.toast('Đã hoàn tác');
    }
  };
  UI.act.histclr = () =>
    UI.ask(
      'Xóa toàn bộ lịch sử sửa, xóa (kể cả các điểm khôi phục)? Dữ liệu sổ không bị ảnh hưởng.',
      'Xóa lịch sử',
      () => {
        S().fixlog = [];
        KT.touch(true);
        UI.closeModal();
        UI.render();
      },
      true,
    );
  UI.act.histrest = el => {
    const e = (S().fixlog || [])[+el.dataset.k];
    if (!e || !e.snap) return;
    UI.ask(
      'Khôi phục sổ về trạng thái <b>trước</b> thao tác “' +
        E(e.what) +
        '” (' +
        D.fmt(e.t.slice(0, 10)) +
        ')? Các thay đổi sau thời điểm đó sẽ mất; có thể hoàn tác lại.',
      'Khôi phục',
      () =>
        (KT.autoHold || (f => f()))(() => {
          KT.snapshot();
          const o = JSON.parse(e.snap);
          Object.keys(o).forEach(k => {
            if (k !== '_k') KT.S[k] = o[k];
          });
          KT.logAct('Khôi phục về trước: ' + e.what, 0, true);
          KT.touch();
          UI.closeModal();
          UI.render();
          UI.toast('Đã khôi phục');
        }),
    );
  };
  UI.act.auditgo = el => UI.go(el.dataset.go);
  UI.act.gohd = () => UI.go('hoadon');
  UI.route('chk', 'Kiểm tra dữ liệu', 'Nhập liệu', false, () => {
    const L = KT.compute();
    const iss = UI.locKy31(L.issues).sort(
      (a, b) => ({ err: 0, warn: 1, info: 2 })[a.sev] - { err: 0, warn: 1, info: 2 }[b.sev] || (a.date < b.date ? -1 : 1),
    );
    const f = UI.sub.chk || '';
    const sh = f ? iss.filter(i => i.sev === f) : iss;
    const cnt = s => iss.filter(i => i.sev === s).length;
    return (
      '<div class="ph"><div><h1>Kiểm tra dữ liệu PS</h1><div class="sub">Hệ thống soát lỗi nhập liệu và lỗi nguyên lý kế toán trên toàn bộ sổ.</div></div></div>' +
      '<div class="tabs"><button class="' +
      (!f ? 'on' : '') +
      '" data-a="chkf" data-f="">Tất cả (' +
      iss.length +
      ')</button><button class="' +
      (f === 'err' ? 'on' : '') +
      '" data-a="chkf" data-f="err">Lỗi (' +
      cnt('err') +
      ')</button><button class="' +
      (f === 'warn' ? 'on' : '') +
      '" data-a="chkf" data-f="warn">Cảnh báo (' +
      cnt('warn') +
      ')</button><button class="' +
      (f === 'info' ? 'on' : '') +
      '" data-a="chkf" data-f="info">Gợi ý (' +
      cnt('info') +
      ')</button></div>' +
      UI.dangLoc31('chk', 'Toàn bộ sổ') +
      (KT.fix ? KT.fix.bar() : '') +
      '<div class="card flat">' +
      (sh.length
        ? ((UI._ciPg = UI.pager('chki-' + f, sh.length, 100)), sh.slice(UI._ciPg.a, UI._ciPg.b))
            .map(
              i =>
                '<div class="sev">' +
                (i.id
                  ? '<input type="checkbox" data-c="fxsel" data-id="' +
                    E(i.id) +
                    '"' +
                    (UI.fx && UI.fx.sel[i.id] ? ' checked' : '') +
                    ' title="Chọn dòng này để xóa" style="margin:4px 8px 0 0">'
                  : '') +
                '<span class="pill ' +
                (i.sev === 'err' ? 'bad' : i.sev === 'warn' ? 'warn' : 'info') +
                '">' +
                i.code +
                '</span><div class="m">' +
                E(i.msg) +
                '<div class="faint small">' +
                (i.date ? D.fmt(i.date) : '') +
                (i.ct ? ' · ' + E(i.ct) : '') +
                '</div>' +
                UI.vet(i) +
                (KT.fix ? KT.fix.html(i) : '') +
                '</div>' +
                (i.id
                  ? '<span style="display:flex;gap:6px"><button class="btn sm" data-a="chkgo" data-id="' +
                    E(i.id) +
                    '" data-ct="' +
                    E(i.ct) +
                    '">Mở dòng</button><button class="btn sm dng" data-a="fxdel1" data-id="' +
                    E(i.id) +
                    '" title="Xóa dòng bút toán này">Xóa dòng</button></span>'
                  : '') +
                '</div>',
            )
            .join('') + UI._ciPg.html
        : '<div style="padding:22px;text-align:center" class="muted">Không có mục nào.</div>') +
      '</div>' +
      '<div class="card"><div class="row"><div style="flex:1"><h2>Bổ sung tự động</h2><div class="muted small">Tìm bút toán còn thiếu hoặc sai (kết chuyển 911, thuế GTGT, bút toán tự động chưa sinh) và số dư đầu kỳ còn thiếu. Xem trước, tick chọn rồi mới ghi; hoàn tác được.</div></div><button class="btn pri" data-a="fillmiss">Gợi ý bổ sung bút toán thiếu</button><button class="btn" data-a="filldk">Gợi ý số dư đầu kỳ</button></div></div>' +
      auditCard() +
      histCard() +
      '<div class="card"><h2>Các kiểm tra đang chạy</h2><p class="muted small">D01–D11 định khoản bất thường · D41 nộp thuế, bảo hiểm ghi nhầm tài khoản · D42 trả trước nhiều tháng ghi hết vào chi phí · T01–T06 thiếu bút toán (giá vốn, thuế GTGT, lương, khấu hao, phân bổ, kết chuyển) · T11 chi phí hằng tháng bị vắng · T12 nợ vay chưa ghi lãi · T13 tài sản, chi phí trả trước chưa khai để phân bổ · X01–X07 trùng hoặc lệch với bút toán tự động · E01 Nợ/Có thiếu hoặc tài khoản không tồn tại · E02 số tiền ≤ 0 · E03 ngày sai · E04 thiếu đối tượng khi TK theo dõi công nợ · E05 thiếu mã hàng khi TK kho · E06 quỹ tiền mặt/tiền gửi âm · E08 tồn kho âm · E10 mã đối tượng không có trong danh mục · W07 số dư tiền âm theo ngày · W13 chi tiền mặt ≥ 5 triệu · W14 thuế ≠ giá trị × thuế suất · W15 trùng số chứng từ khác ngày · W16 số dư bất thường · W17–W21 hóa đơn, thuế suất 8%, trùng hóa đơn đầu vào, thiếu MST.</p></div>'
    );
  });
  UI.act.chkf = el => {
    UI.sub.chk = el.dataset.f;
    UI.render();
  };
})(window);
