// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===================== KỲ DÙNG CHUNG =====================
   Một kỳ cho cả phần mềm (UI.per). Màn tính theo tháng chỉ cho chọn tháng, màn tính theo năm chỉ cho chọn năm;
   đổi kỳ ở một màn thì các màn khác, kể cả tờ khai thuế, đi theo. */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    E = KT.esc,
    T = KT.tax;
  const THANG = ['chot34', 'nhathau', 'luong', 'bhxh', 'chungtuluong', 'chamcong'],
    NAM = ['luat', 'solaodong', 'thuehk', 'viec', 'cv', 'kiemsoat', 'hosokt', 'luong28', 'csh28', 'gd29', 'gdlk'],
    TU_CHON = ['bcky', 'xcheck', 'khoaso'],
    LOC = ['chk', 'giayto26'];
  THANG.concat(NAM, LOC, ['ps', 'dash']).forEach(r => {
    if (UI.routes[r]) UI.routes[r].per = true;
  });
  TU_CHON.forEach(r => {
    if (UI.routes[r]) UI.routes[r].per = false;
  });

  const cuoi = () => KT.compute().last || D.today(),
    namCua = d => +d.slice(0, 4),
    thangCua = d => +d.slice(5, 7);
  const datThang = ym => {
    const y = namCua(ym),
      m = thangCua(ym);
    return { k: 'month', y, m, q: Math.ceil(m / 3) };
  };
  const datQuy = (y, q) => ({ k: 'quarter', y, q, m: q * 3 });
  const doi = o => {
    UI.per = Object.assign({}, UI.per, o);
    if (UI.at === 'ps') {
      UI.ps.ym = 'ky';
      UI.ps.page = null;
    }
    if (LOC.includes(UI.at)) (UI.sub.ky31 = UI.sub.ky31 || {})[UI.at] = true;
    UI.render();
  };
  const luiQuy = (d, n) => {
    const x = D.addMonths(d.slice(0, 7), -3 * n);
    return datQuy(namCua(x), Math.ceil(thangCua(x) / 3));
  };
  const khoang = (from, to) => ({ k: 'range', from, to });

  /* ---- chọn nhanh ---- */
  const NHANH = [
    ['thangnay', 'Tháng này', () => datThang(D.today())],
    ['thangtruoc', 'Tháng trước', () => datThang(D.addMonths(D.today().slice(0, 7), -1))],
    ['quynay', 'Quý này', () => luiQuy(D.today(), 0)],
    ['quytruoc', 'Quý trước', () => luiQuy(D.today(), 1)],
    ['dau6', '6 tháng đầu năm', y => khoang(D.iso(y, 1, 1), D.iso(y, 6, 30))],
    ['cuoi6', '6 tháng cuối năm', y => khoang(D.iso(y, 7, 1), D.iso(y, 12, 31))],
    ['dau9', '9 tháng đầu năm', y => khoang(D.iso(y, 1, 1), D.iso(y, 9, 30))],
    ['namnay', 'Năm nay', () => ({ k: 'year', y: namCua(D.today()) })],
    ['namtruoc', 'Năm trước', () => ({ k: 'year', y: namCua(D.today()) - 1 })],
    ['hetso', 'Toàn bộ số liệu', () => khoang(KT.compute().first || D.today(), cuoi())],
  ];
  UI.chg.per31 = el => {
    const n = NHANH.find(x => x[0] === el.value);
    if (n) doi(n[2](namCua(UI.P().to)));
  };

  /* ---- lùi, tới một kỳ ---- */
  UI.act.permv = el => {
    const d = +el.dataset.d,
      p = UI.per,
      to = UI.P().to,
      loai = el.dataset.k;
    if (loai === 'month') return doi(datThang(D.addMonths(to.slice(0, 7), d)));
    if (loai === 'quarter') return doi(luiQuy(to, -d));
    doi(p.k === 'range' ? { k: 'year', y: namCua(to) + d } : { y: namCua(to) + d });
  };

  UI.chg.per = el => {
    const k = el.dataset.k,
      v = el.value,
      P = UI.P();
    if (k === 'from' || k === 'to') {
      const d = D.parse(v),
        o = { from: UI.per.from, to: UI.per.to };
      if (!d) {
        UI.toast('Ngày ghi dạng 31/12/2026');
        return UI.render();
      }
      o[k] = d;
      if (o.from > o.to) {
        UI.toast('Ngày bắt đầu phải trước ngày kết thúc');
        return UI.render();
      }
      return doi(o);
    }
    if (k === 'k')
      return doi(
        v === 'range'
          ? khoang(P.from, P.to)
          : v === 'month'
            ? datThang(P.to)
            : v === 'quarter'
              ? luiQuy(P.to, 0)
              : { k: 'year', y: namCua(P.to) },
      );
    if (k === 'm') return doi(datThang(D.iso(el.dataset.y ? +el.dataset.y : UI.per.y, +v, 1)));
    if (k === 'q') return doi(datQuy(UI.per.y, +v));
    if (el.dataset.l === 'month') return doi(datThang(D.iso(+v, thangCua(P.to), 1)));
    doi(UI.per.k === 'range' ? { k: 'year', y: +v } : { y: +v });
  };

  /* ---- thanh chọn kỳ ---- */
  const chon = (k, nhan, L, v, them) =>
    '<select data-c="per" data-k="' +
    k +
    '" aria-label="' +
    nhan +
    '"' +
    (them || '') +
    '>' +
    L.map(x => '<option value="' + x[0] + '"' + (x[0] === v ? ' selected' : '') + '>' + x[1] + '</option>').join('') +
    '</select>';
  const dsNam = y => {
    const L = KT.compute(),
      nay = namCua(D.today()),
      a = Math.min(L.first ? namCua(L.first) : nay, y, nay) - 5,
      b = Math.max(L.last ? namCua(L.last) : nay, y, nay) + 1;
    return Array.from({ length: b - a + 1 }, (_, i) => [b - i, 'Năm ' + (b - i)]);
  };
  const mui = (loai, d) =>
    '<button class="btn sm" data-a="permv" data-k="' +
    loai +
    '" data-d="' +
    d +
    '" aria-label="' +
    (d < 0 ? 'Kỳ trước' : 'Kỳ sau') +
    '" title="' +
    (d < 0 ? 'Kỳ trước' : 'Kỳ sau') +
    '">' +
    (d < 0 ? '‹' : '›') +
    '</button>';
  const DS_THANG = Array.from({ length: 12 }, (_, i) => [i + 1, 'Tháng ' + (i + 1)]),
    o = (k, h) => '<span class="ky31">' + (k ? mui(k, -1) : '') + h + (k ? mui(k, 1) : '') + '</span>';
  UI.perHtml = () => {
    const p = UI.per,
      to = UI.P().to,
      y = namCua(to);
    if (THANG.includes(UI.at) || (UI.at === 'luong28' && /^(chuan|phieu)$/.test(UI.sub.l28.tab)))
      return o(
        'month',
        chon('m', 'Tháng', DS_THANG, thangCua(to), ' data-y="' + y + '"') + chon('y', 'Năm', dsNam(y), y, ' data-l="month"'),
      );
    if (NAM.includes(UI.at)) return o('year', chon('y', 'Năm', dsNam(y), y));
    const ngay = (k, nhan) =>
      '<input type="text" size="10" data-c="per" data-k="' +
      k +
      '" value="' +
      D.fmt(p[k]) +
      '" aria-label="' +
      nhan +
      '" placeholder="31/12/2026">';
    const than =
      p.k === 'month'
        ? chon('m', 'Tháng', DS_THANG, p.m) + chon('y', 'Năm', dsNam(p.y), p.y)
        : p.k === 'quarter'
          ? chon(
              'q',
              'Quý',
              [1, 2, 3, 4].map(q => [q, 'Quý ' + q]),
              p.q,
            ) + chon('y', 'Năm', dsNam(p.y), p.y)
          : p.k === 'year'
            ? chon('y', 'Năm', dsNam(p.y), p.y)
            : ngay('from', 'Từ ngày') + '<span>đến</span>' + ngay('to', 'Đến ngày');
    return (
      o(
        p.k === 'range' ? '' : p.k,
        chon(
          'k',
          'Loại kỳ',
          [
            ['month', 'Tháng'],
            ['quarter', 'Quý'],
            ['year', 'Năm'],
            ['range', 'Tùy chọn'],
          ],
          p.k,
        ) + than,
      ) +
      '<select class="nhanh31" data-c="per31" aria-label="Chọn nhanh kỳ"><option value="">Chọn nhanh</option>' +
      NHANH.map(x => '<option value="' + x[0] + '">' + x[1] + '</option>').join('') +
      '</select>'
    );
  };

  /* ---- các ô kỳ riêng của từng màn đi theo kỳ chung, và ngược lại ---- */
  const kyThue = k => {
    const L = KT.compute();
    if (!L.first) return [];
    return k === 'gtgt' ? T.periods(KT.S.company.kyGTGT, L.first, L.last) : T.periodsTN(L.first, L.last);
  };
  const dongKy = () => {
    const to = UI.P().to,
      y = namCua(to),
      L = KT.compute(),
      doiNam = UI.sub.lsY && UI.sub.lsY !== y;
    UI.sub.lsY = UI.sub.lichY = UI.sub.mbY = y;
    if (doiNam && UI.sub.lamso) UI.sub.lamso.dk = UI.sub.lamso.tm = UI.sub.lamso.gv = null;
    if (UI.sub.bcky) {
      UI.sub.bcky.y = y;
      UI.sub.bcky.k = { month: 'M', quarter: 'Q', year: 'Y' }[UI.per.k] || UI.sub.bcky.k;
    }
    if (!L.first) return;
    if (y >= namCua(L.first) && y <= namCua(L.last)) UI.sub.tndn = y;
    /* cả năm hoặc khoảng ngày dài quá kỳ khai: lấy kỳ cuối cùng có số liệu trong khoảng đó */
    const moc = to > L.last && UI.P().from <= L.last ? L.last : to;
    ['gtgt', 'tncn'].forEach(k => {
      const x = kyThue(k).find(q => q.from <= moc && moc <= q.to);
      if (x) UI.sub[k] = x.key;
    });
  };
  const nguoc = { gtgt: 1, tncn: 1, tndn: 2, lichY: 2, mbY: 2 };
  UI.chg.sub.boc((tiep, el) => {
    const k = el.dataset.k,
      v = el.value,
      w = nguoc[k];
    if (w) {
      const x = w === 1 && kyThue(k).find(q => q.key === v),
        y = +v;
      UI.sub[k] = w === 1 ? v : y;
      if (x) UI.per = Object.assign({}, UI.per, x.from.slice(0, 7) === x.to.slice(0, 7) ? datThang(x.to) : luiQuy(x.to, 0));
      else if (/^\d{4}$/.test(v)) UI.per = Object.assign({}, UI.per, { y }, UI.per.k === 'range' ? { k: 'year' } : {});
    }
    tiep(el);
    if (w && UI.sub[k] !== (w === 1 ? v : +v)) {
      UI.sub[k] = w === 1 ? v : +v;
      UI.render();
    }
  });
  UI.chg.bckyy.boc((tiep, el) => {
    UI.per = Object.assign({}, UI.per, { y: +el.value }, UI.per.k === 'range' ? { k: 'year' } : {});
    tiep(el);
  });
  let truoc = null;
  UI.truocVe.unshift(() => {
    if (!UI.per) UI.initPer();
    const n = JSON.stringify(UI.P());
    if (truoc !== null && truoc !== n) dongKy();
    else if (UI.sub.lsY && UI.sub.lsY !== namCua(UI.P().to))
      UI.per = Object.assign({}, UI.per, { y: UI.sub.lsY }, UI.per.k === 'range' ? { k: 'year' } : {});
    truoc = JSON.stringify(UI.P());
  });

  /* ---- lọc theo kỳ ở màn vốn xem toàn bộ ---- */
  const bat = r => !!(UI.sub.ky31 || {})[r];
  UI.act.kyhet = el => {
    UI.sub.ky31 = Object.assign({}, UI.sub.ky31, { [el.dataset.r]: false });
    UI.render();
  };
  UI.dangLoc31 = (r, het) =>
    '<div class="row small ky31t"><span>Đang xem: <b>' +
    E(bat(r) ? UI.P().label : het) +
    '</b></span>' +
    (bat(r)
      ? '<button class="btn sm" data-a="kyhet" data-r="' + r + '">Xem ' + E(het.toLowerCase()) + '</button>'
      : '<span class="muted">Chọn kỳ ở thanh trên để lọc.</span>') +
    '</div>';
  UI.locKy31 = L => {
    if (!bat('chk')) return L.slice();
    const p = UI.P();
    return L.filter(i => !i.date || (i.date >= p.from && i.date <= p.to));
  };
  UI.kyGiay31 = y => {
    if (bat('giayto26')) {
      const p = UI.P();
      return [p.from, p.to, p.label];
    }
    return D.yRange(y).concat('Năm ' + y);
  };
  UI.trongGiay31 = d => {
    if (!bat('giayto26')) return true;
    const p = UI.P();
    return !!d && d >= p.from && d <= p.to;
  };

  /* ---- Sổ PS: lọc theo tháng, quý, năm hoặc kỳ ở thanh trên ---- */
  UI.trongPs31 = (ng, v) => {
    const d = D.parse(ng) || '';
    if (!d) return false;
    if (v === 'ky') {
      const p = UI.P();
      return d >= p.from && d <= p.to;
    }
    if (/Q/.test(v)) return d.slice(0, 4) === v.slice(0, 4) && Math.ceil(thangCua(d) / 3) === +v.slice(-1);
    return d.startsWith(v);
  };
  UI.chonPs31 = (M, v) => {
    const Y = [...new Set(M.map(m => m.slice(0, 4)))],
      Q = [...new Set(M.map(m => m.slice(0, 4) + '-Q' + Math.ceil(+m.slice(5) / 3)))],
      op = (k, t) => '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + E(t) + '</option>',
      nhom = (t, h) => (h ? '<optgroup label="' + t + '">' + h + '</optgroup>' : '');
    return (
      op('', 'Tất cả') +
      op('ky', 'Theo thanh trên: ' + UI.P().label) +
      nhom('Năm', Y.map(y => op(y, 'Năm ' + y)).join('')) +
      nhom('Quý', Q.map(q => op(q, 'Quý ' + q.slice(-1) + '/' + q.slice(0, 4))).join('')) +
      nhom('Tháng', M.map(m => op(m, m.slice(5) + '/' + m.slice(0, 4))).join(''))
    );
  };

  /* ---- Tổng quan: khoảng ngày tự chọn so với khoảng liền trước dài bằng nó ---- */
  UI.truoc31 = (from, to) => {
    const tron = from.slice(8) === '01' && to === D.eom(to.slice(0, 7));
    if (!tron) return { from: D.addDays(from, -(D.diff(from, to) + 1)), to: D.addDays(from, -1) };
    const n = (namCua(to) - namCua(from)) * 12 + thangCua(to) - thangCua(from) + 1;
    return { from: D.addMonths(from.slice(0, 7), -n) + '-01', to: D.addDays(from, -1) };
  };
})(window);
