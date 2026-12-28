// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== GIAO DIỆN: Sổ PS lọc theo từng cột, chuyển vị trí dòng · tên dùng riêng có đuôi 39 ===== */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    E = KT.esc,
    S = () => KT.S,
    num = KT.num,
    $ = UI.$,
    F = n => KT.f(n) || '0',
    COT = k => UI.ps35.COLS.find(c => c.k === k),
    laSo = c => c.ty === 'n' || c.ty === 'q';

  /* ================= 1. LỌC THEO CỘT =================
   UI.ps.cot = { mã cột: { v: [giá trị được chọn] } hoặc { tu, den } }, '' là ô trống */
  const gt = (c, j) => (c.ty === 'd' ? D.parse(j[c.k]) || '' : laSo(c) ? num(j[c.k]) : String(j[c.k] == null ? '' : j[c.k]).trim());
  UI.khopCot39 = bo => {
    const ds = Object.entries(UI.ps.cot || {})
      .filter(x => x[0] !== bo && COT(x[0]))
      .map(([k, d]) => {
        const c = COT(k),
          v = d.v && new Set(d.v),
          tu = laSo(c) && d.tu !== '' ? num(d.tu) : d.tu,
          den = laSo(c) && d.den !== '' ? num(d.den) : d.den;
        return v
          ? j => v.has(String(gt(c, j)))
          : j => {
              const x = gt(c, j);
              return (tu === '' || x >= tu) && (den === '' || (x !== '' && x <= den));
            };
      });
    return ds.length ? j => ds.every(t => t(j)) : null;
  };
  UI.nutLoc39 = c => {
    const on = (UI.ps.cot || {})[c.k];
    return (
      '<button class="loc39' +
      (on ? ' on' : '') +
      '" data-a="pscot" data-k="' +
      c.k +
      '" title="Lọc cột ' +
      E(c.t) +
      '" aria-label="Lọc cột ' +
      E(c.t) +
      (on ? ', đang lọc' : '') +
      '"><svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true"><path d="M1 2h10L7.2 6.6V11L4.8 9.4V6.6z" fill="currentColor"/></svg></button>'
    );
  };
  const tenGt = (c, v) => (v === '' ? '(ô trống)' : c.ty === 'd' ? D.fmt(v) : laSo(c) ? F(+v) : v);
  UI.dangLoc39 = () => {
    const L = Object.entries(UI.ps.cot || {}).filter(x => COT(x[0])),
      ds = UI.ps.ds;
    if (!L.length && !ds) return '';
    const hien = (c, d) => {
      if (d.v)
        return (
          d.v
            .slice(0, 3)
            .map(v => tenGt(c, v))
            .join(', ') + (d.v.length > 3 ? ' và ' + (d.v.length - 3) + ' giá trị' : '')
        );
      const x = v => (c.ty === 'd' ? D.fmt(v) : F(num(v)));
      return (d.tu !== '' ? 'từ ' + x(d.tu) : '') + (d.den !== '' ? ' đến ' + x(d.den) : '');
    };
    return (
      '<div class="dang39"><span class="muted">Đang lọc</span>' +
      (ds
        ? '<span class="the39"><button data-a="psbo1" data-k="ds" title="Bấm để xem lại cả sổ"><b>' +
          ds.ids.length +
          ' dòng của</b> ' +
          E(ds.t) +
          '</button><button data-a="psbo1" data-k="ds" aria-label="Bỏ, xem cả sổ">✕</button></span>'
        : '') +
      L.map(([k, d]) => {
        const c = COT(k);
        return (
          '<span class="the39"><button data-a="pscot" data-k="' +
          k +
          '"><b>' +
          E(c.t) +
          '</b> ' +
          E(hien(c, d)) +
          '</button><button data-a="psbo1" data-k="' +
          k +
          '" aria-label="Bỏ lọc cột ' +
          E(c.t) +
          '">✕</button></span>'
        );
      }).join('') +
      '<button class="lk" data-a="psbo1">Bỏ hết bộ lọc cột</button></div>'
    );
  };
  UI.act.psbo1 = el => {
    const k = el.dataset.k;
    if (k === 'ds' || !k) UI.ps.ds = null;
    if (k === 'ds') {
      /* chỉ bỏ danh sách dòng của lỗi, giữ các bộ lọc cột */
    } else if (k && UI.ps.cot) {
      delete UI.ps.cot[k];
      if (!Object.keys(UI.ps.cot).length) UI.ps.cot = null;
    } else UI.ps.cot = null;
    UI.ps.page = null;
    dong();
    UI.render();
  };

  /* bảng chọn giá trị mở ngay dưới đầu cột */
  let mo = null;
  const TOI_DA = 400,
    dong = () => {
      const b = $('#bang39');
      if (b) b.remove();
      mo = null;
    };
  const ghiChu = (c, v) =>
    c.l === 'dl-acc'
      ? KT.acc.name(v)
      : c.l === 'dl-pt'
        ? (
            S()
              .partners.concat(S().employees)
              .find(p => p.code === v) || {}
          ).name
        : c.l === 'dl-it'
          ? (S().items.find(p => p.code === v) || {}).name
          : '';
  const veDs = () => {
    const q = KT.imp.norm(mo.q),
      ds = mo.ds.filter(x => !q || KT.imp.norm(x.t + ' ' + x.phu).includes(q));
    mo.hien = ds;
    $('#bang39 .ds39').innerHTML =
      ds
        .slice(0, TOI_DA)
        .map(
          x =>
            '<label><input type="checkbox" data-c="pscot1" value="' +
            E(x.v) +
            '"' +
            (mo.chon.has(x.v) ? ' checked' : '') +
            '><span>' +
            E(x.t) +
            (x.phu ? ' <span class="muted">' + E(x.phu) + '</span>' : '') +
            '</span><span class="muted">' +
            x.n +
            '</span></label>',
        )
        .join('') +
      (ds.length > TOI_DA
        ? '<p class="muted small">Còn ' + (ds.length - TOI_DA) + ' giá trị, gõ vào ô tìm để thu gọn.</p>'
        : ds.length
          ? ''
          : '<p class="muted">Không có giá trị nào.</p>');
    const h = $('#bang39 [data-c=pscotall]'),
      n = ds.filter(x => mo.chon.has(x.v)).length;
    h.checked = n > 0 && n === ds.length;
    h.indeterminate = n > 0 && n < ds.length;
  };
  UI.act.pscot = el => {
    const k = el.dataset.k,
      c = COT(k);
    if (mo && mo.k === k) return dong();
    dong();
    const J = S().journal,
      dem = new Map();
    UI.psFiltered(k).forEach(i => {
      const v = String(gt(c, J[i]));
      dem.set(v, (dem.get(v) || 0) + 1);
    });
    const cu = (UI.ps.cot || {})[k] || {},
      ds = [...dem]
        .map(([v, n]) => ({ v, n, t: tenGt(c, v), phu: ghiChu(c, v) || '' }))
        .sort((a, b) => (laSo(c) ? b.v - a.v : c.ty === 'd' ? (a.v < b.v ? -1 : 1) : a.v.localeCompare(b.v, 'vi', { numeric: true })));
    mo = { k, ds, q: '', chon: new Set(cu.v || (cu.tu !== undefined ? [] : ds.map(x => x.v))), hien: ds };
    const kho = laSo(c) || c.ty === 'd',
      o = (id, t, v) =>
        '<label class="f"><span>' +
        t +
        '</span><input id="' +
        id +
        '" value="' +
        E(v ? (c.ty === 'd' ? D.fmt(v) : F(num(v))) : '') +
        '"' +
        (c.ty === 'd' ? ' placeholder="dd/mm/yyyy"' : ' inputmode="decimal"') +
        '></label>';
    document.body.insertAdjacentHTML(
      'beforeend',
      '<div id="bang39" role="dialog" aria-label="Lọc cột ' +
        E(c.t) +
        '"><b>' +
        E(c.t) +
        '</b>' +
        (kho ? '<div class="kho39">' + o('c39tu', 'Từ', cu.tu) + o('c39den', 'Đến', cu.den) + '</div>' : '') +
        '<input id="c39q" type="search" data-i="pscotq" placeholder="Tìm trong danh sách" aria-label="Tìm giá trị"><label class="het39"><input type="checkbox" data-c="pscotall"><span>Chọn tất cả</span></label><div class="ds39"></div><div class="row"><button class="btn sm" data-a="psbo1" data-k="' +
        k +
        '">Bỏ lọc cột này</button><span class="sp"></span><button class="btn sm pri" data-a="pscotok">Lọc</button></div></div>',
    );
    veDs();
    const b = $('#bang39'),
      n = document.querySelector('#page th [data-a=pscot][data-k="' + k + '"]') || el,
      r = n.getBoundingClientRect(),
      w = b.offsetWidth;
    b.style.left = Math.max(8, Math.min(r.left - 12, innerWidth - w - 8)) + 'px';
    b.style.top = Math.max(8, Math.min(r.bottom + 6, innerHeight - b.offsetHeight - 8)) + 'px';
    $(kho ? '#c39tu' : '#c39q').focus();
  };
  UI.chg.pscotq = el => {
    mo.q = el.value;
    veDs();
  };
  UI.chg.pscot1 = el => {
    mo.chon[el.checked ? 'add' : 'delete'](el.value);
    veDs();
  };
  UI.chg.pscotall = el => {
    mo.hien.forEach(x => mo.chon[el.checked ? 'add' : 'delete'](x.v));
    veDs();
  };
  /* đang gõ tìm thì chỉ lấy các giá trị tìm thấy, giống bộ lọc của Excel */
  UI.act.pscotok = () => {
    const { k } = mo,
      c = COT(k),
      o = id => {
        const v = ($(id) || {}).value;
        if (!v || !v.trim()) return '';
        return c.ty === 'd' ? D.parse(v.trim()) || null : num(v);
      },
      tu = o('#c39tu'),
      den = o('#c39den');
    if (tu === null || den === null) return UI.toast('Ngày dạng 31/12/2026');
    const cot = Object.assign({}, UI.ps.cot),
      chon = (mo.q ? mo.hien : mo.ds).filter(x => mo.chon.has(x.v)).map(x => x.v);
    if (tu !== '' || den !== '') cot[k] = { tu, den };
    else if (!chon.length) return UI.toast('Chọn ít nhất một giá trị');
    else if (chon.length === mo.ds.length) delete cot[k];
    else cot[k] = { v: chon };
    UI.ps.cot = Object.keys(cot).length ? cot : null;
    UI.ps.page = null;
    dong();
    UI.render();
  };
  document.addEventListener('mousedown', e => {
    if (mo && !e.target.closest('#bang39,[data-a=pscot]')) dong();
  });
  document.addEventListener(
    'keydown',
    e => {
      if (!mo) return;
      if (e.key === 'Escape') {
        e.stopPropagation();
        dong();
      } else if (e.key === 'Enter' && e.target.closest('#bang39') && e.target.type !== 'button') {
        e.preventDefault();
        UI.act.pscotok();
      }
    },
    true,
  );
  UI.truocVe.push(dong);

  /* ================= 2. CHUYỂN VỊ TRÍ DÒNG =================
   Các dòng của một chứng từ luôn đi cùng nhau: kéo trong chứng từ thì đổi thứ tự dòng, kéo ra ngoài thì cả chứng từ đi theo.
   Chỉ đổi thứ tự hiện trong Sổ PS; sổ in ra vẫn xếp theo ngày, cùng ngày thì theo thứ tự ở đây. */
  const khoa = l => (l.ct ? KT.vkey(l.ct) + '|' + (D.parse(l.ng) || '') : 'id|' + l.id),
    daKhoa = l => {
      const k = S().lockedUntil,
        d = D.parse(l.ng);
      return !!(k && d && d <= k);
    };
  /** đoạn dòng liền nhau cùng chứng từ với dòng i: [đầu, cuối] */
  const doan = i => {
    const J = S().journal,
      k = khoa(J[i]);
    let a = i,
      b = i;
    while (a > 0 && khoa(J[a - 1]) === k) a--;
    while (b < J.length - 1 && khoa(J[b + 1]) === k) b++;
    return [a, b];
  };
  /** chuyển dòng i đến trước hoặc sau dòng t; trả về số dòng đã chuyển, 0 nếu không đổi gì */
  KT.chuyenDong = (i, t, sau) => {
    const J = S().journal;
    if (i === t || !J[i] || !J[t]) return 0;
    const [a, b] = doan(i),
      trong = t >= a && t <= b,
      [x, y] = doan(t),
      lay = trong ? [i, i] : [a, b],
      den = trong ? t + (sau ? 1 : 0) : sau ? y + 1 : x;
    if (den >= lay[0] && den <= lay[1] + 1) return 0;
    if (J.slice(lay[0], lay[1] + 1).some(daKhoa)) return -1;
    const n = lay[1] - lay[0] + 1;
    KT.snapshot();
    const kh = J.splice(lay[0], n);
    J.splice(den > lay[0] ? den - n : den, 0, ...kh);
    KT.touch(true);
    return n;
  };
  const xong = (n, id) => {
    if (n < 0) return UI.toast('Dòng thuộc kỳ đã khóa sổ nên không chuyển được');
    if (!n) return;
    const k = $('#page .cao35'),
      c = k ? [k.scrollTop, k.scrollLeft] : [0, 0];
    UI.render();
    const m = $('#page .cao35'),
      tr = document.querySelector('#psb tr[data-id="' + CSS.escape(id) + '"]');
    if (m) {
      m.scrollTop = c[0];
      m.scrollLeft = c[1];
    }
    if (tr) {
      tr.classList.add('vua39');
      tr.scrollIntoView({ block: 'nearest' });
    }
    return tr;
  };
  /** nhích một nấc lên (-1) hoặc xuống (1) trong các dòng đang hiện */
  const nhich = (tr, h, o) => {
    const J = S().journal,
      i = +tr.dataset.i,
      ds = UI.psFiltered(),
      [a, b] = doan(i),
      trong = i + h >= a && i + h <= b,
      p = ds.indexOf(i);
    let q = p + h;
    if (!trong) while (ds[q] >= a && ds[q] <= b) q += h;
    const t = trong ? i + h : ds[q];
    if (t === undefined || KT.readOnly) return;
    const id = J[i].id,
      n = KT.chuyenDong(i, t, h > 0);
    if (n) {
      const vt = UI.psFiltered().findIndex(x => S().journal[x].id === id);
      if (vt >= 0) UI.ps.page = Math.floor(vt / UI.ps35.PAGE);
    }
    const m = xong(n, id);
    if (m) {
      const e = (o && m.querySelector('[data-k="' + o + '"]:not([disabled])')) || m.querySelector('.keo39');
      if (e) e.focus({ preventScroll: true });
    }
  };
  document.addEventListener(
    'keydown',
    e => {
      if (!/^Arrow(Up|Down)$/.test(e.key) || !e.target.closest) return;
      const tr = e.target.closest('#psb tr[data-id]'),
        nam = e.target.matches('.keo39');
      if (!tr || !(e.altKey || nam)) return;
      e.preventDefault();
      if (e.target.matches('input')) e.target.blur();
      nhich(tr, e.key === 'ArrowUp' ? -1 : 1, e.target.dataset.k);
    },
    true,
  );
  UI.act.psdoi = () => {};

  /* kéo bằng chuột hoặc ngón tay */
  let keo = null;
  const vach = () => {
    let v = $('#vach39');
    if (!v) {
      document.body.insertAdjacentHTML('beforeend', '<div id="vach39"></div>');
      v = $('#vach39');
    }
    return v;
  };
  const timCho = y => {
    const ds = [...document.querySelectorAll('#psb tr[data-id]')],
      i = +keo.tr.dataset.i,
      [a, b] = doan(i);
    let tr =
      ds.find(t => {
        const r = t.getBoundingClientRect();
        return y < r.bottom;
      }) || ds[ds.length - 1];
    const r = tr.getBoundingClientRect(),
      t = +tr.dataset.i,
      trong = t >= a && t <= b;
    let sau = y > r.top + r.height / 2,
      cho = tr;
    if (!trong) {
      const [x, z] = doan(t),
        nh = ds.filter(q => +q.dataset.i >= x && +q.dataset.i <= z),
        d1 = nh[0].getBoundingClientRect(),
        d2 = nh[nh.length - 1].getBoundingClientRect();
      sau = y > (d1.top + d2.bottom) / 2;
      cho = sau ? nh[nh.length - 1] : nh[0];
    }
    const c = cho.getBoundingClientRect();
    return { t, sau, y: sau ? c.bottom : c.top };
  };
  const cuonMep = () => {
    if (!keo) return;
    const k = keo.khung,
      r = k.getBoundingClientRect(),
      v = keo.y < r.top + 60 ? -12 : keo.y > r.bottom - 36 ? 12 : 0;
    if (v) {
      k.scrollTop += v;
      ve();
    }
    keo.raf = requestAnimationFrame(cuonMep);
  };
  const ve = () => {
    const r = keo.khung.getBoundingClientRect();
    keo.cho = timCho(Math.max(r.top + 30, Math.min(r.bottom - 4, keo.y)));
    const v = vach();
    v.style.cssText = 'display:block;left:' + r.left + 'px;width:' + keo.khung.clientWidth + 'px;top:' + (keo.cho.y - 1) + 'px';
  };
  const thoi = () => {
    if (!keo) return;
    cancelAnimationFrame(keo.raf);
    const v = $('#vach39');
    if (v) v.remove();
    document.querySelectorAll('.dangkeo39').forEach(t => t.classList.remove('dangkeo39'));
    keo = null;
  };
  document.addEventListener('pointerdown', e => {
    const n = e.target.closest && e.target.closest('.keo39');
    if (!n || n.disabled || e.button > 0) return;
    e.preventDefault();
    n.focus({ preventScroll: true });
    keo = { tr: n.closest('tr'), khung: n.closest('.cao35'), y: e.clientY, y0: e.clientY, n };
    try {
      n.setPointerCapture(e.pointerId);
    } catch (x) {}
  });
  document.addEventListener('pointermove', e => {
    if (!keo) return;
    keo.y = e.clientY;
    if (!keo.raf) {
      if (Math.abs(e.clientY - keo.y0) < 5) return;
      const [a, b] = doan(+keo.tr.dataset.i);
      document.querySelectorAll('#psb tr[data-id]').forEach(t => {
        if (+t.dataset.i >= a && +t.dataset.i <= b) t.classList.add('dangkeo39');
      });
      keo.raf = requestAnimationFrame(cuonMep);
    }
    ve();
  });
  document.addEventListener('pointerup', () => {
    if (!keo) return;
    const { tr, cho } = keo;
    thoi();
    if (cho) xong(KT.chuyenDong(+tr.dataset.i, cho.t, cho.sau), tr.dataset.id);
  });
  document.addEventListener('pointercancel', thoi);
  document.addEventListener('keydown', e => {
    if (keo && e.key === 'Escape') thoi();
  });

  /* sắp lại cả sổ một lần, hoàn tác được. Kỳ đã khóa chỉ xếp theo ngày, thứ tự trong ngày giữ nguyên */
  UI.act.pssap = el => {
    if (KT.readOnly) return;
    const J = S().journal,
      ct = el.dataset.k === 'ct',
      R = J.map((l, i) => ({ l, i, d: D.parse(l.ng) || '9999', c: ct && !daKhoa(l) ? KT.vkey(l.ct) || '\uffff' : '' })),
      so = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
    R.sort((a, b) => (ct && a.c && b.c ? a.c.localeCompare(b.c, 'vi', { numeric: true }) || so(a.d, b.d) : so(a.d, b.d)) || a.i - b.i);
    if (R.every((x, i) => x.i === i)) {
      UI.toast('Sổ đã đúng thứ tự này');
      return;
    }
    KT.snapshot();
    S().journal = R.map(x => x.l);
    KT.logAct('Sắp xếp Sổ PS theo ' + (ct ? 'số chứng từ' : 'ngày'), J.length, true);
    KT.touch(true);
    UI.ps.page = 0;
    UI.render();
    UI.toast('Đã xếp ' + J.length + ' dòng theo ' + (ct ? 'số chứng từ' : 'ngày'));
  };
})(window);
