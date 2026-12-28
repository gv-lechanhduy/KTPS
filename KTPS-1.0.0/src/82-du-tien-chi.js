// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== ĐỦ TIỀN CHI: tính lại sau mỗi lần nhập số dư đầu kỳ, góp vốn, thu chi =====
   Người dùng thấy ngay ở màn đang làm và trên báo cáo là tiền mặt, tiền gửi đủ chi hay còn thiếu, không phải sang Kiểm tra dữ liệu. */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    E = KT.esc,
    S = () => KT.S,
    num = KT.num,
    F = n => KT.f(n) || '0',
    TEN = { 111: 'Tiền mặt', 112: 'Tiền gửi ngân hàng' };

  /** số dư từng ngày của một tài khoản tiền: [ngày, số dư cuối ngày] */
  const theoNgay = tk => {
    const L = KT.compute(),
      o = L.openTbl(tk),
      R = [];
    let b = o.n - o.c;
    (L.byAcc.get(tk) || []).forEach(e => {
      b += e.s === 'N' ? e.l.amt : -e.l.amt;
      const c = R[R.length - 1];
      if (c && c[0] === e.l.date) c[1] = b;
      else R.push([e.l.date, b]);
    });
    return { dau: o.n - o.c, R };
  };
  /** { tk, ten, dau: đầu kỳ, thap: số dư thấp nhất, ng: ngày thấp nhất, cuoi, tu: ngày đầu tiên bị thiếu, so: số ngày thiếu, thieu: thiếu nhiều nhất } */
  KT.duTien = KT.nho(() =>
    ['111', '112']
      .map(tk => {
        const { dau, R } = theoNgay(tk),
          am = R.filter(x => x[1] < -0.5),
          min = R.reduce((a, x) => (x[1] < a[1] ? x : a), ['', dau]);
        return {
          tk,
          ten: TEN[tk],
          dau,
          thap: min[1],
          ng: min[0],
          cuoi: R.length ? R[R.length - 1][1] : dau,
          tu: am.length ? am[0][0] : '',
          so: am.length,
          thieu: Math.max(0, Math.ceil(-min[1] - 0.5)),
          co: R.length || Math.abs(dau) > 0.5,
        };
      })
      .filter(x => x.co),
  );

  /* ---- khoản bù đã ghi khi quỹ thiếu, nay có tiền thật thì không cần nữa ---- */
  const BU = ' (bổ sung theo kiểm tra)',
    laBu = l => !l.tag && String(l.dg || '').endsWith(BU);
  /** [{ l, thua }]: phần có thể bớt mà quỹ vẫn không âm ngày nào, xét khoản ghi sau trước */
  KT.buThua = KT.nho(() => {
    const out = [],
      lk = S().lockedUntil || '';
    ['111', '112'].forEach(tk => {
      const ds = S()
        .journal.filter(l => laBu(l) && String(l.no).startsWith(tk) && !(lk && D.parse(l.ng) <= lk))
        .sort((a, b) => (D.parse(a.ng) < D.parse(b.ng) ? 1 : -1));
      if (!ds.length) return;
      const { R } = theoNgay(tk),
        bot = [];
      ds.forEach(l => {
        const d = D.parse(l.ng),
          con = Math.min(num(l.st), ...R.filter(x => x[0] >= d).map(x => x[1] - bot.reduce((s, b) => s + (b[0] <= x[0] ? b[1] : 0), 0))),
          thua = Math.floor(con);
        if (thua > 0) {
          out.push({ l, thua });
          bot.push([d, thua]);
        }
      });
    });
    return out;
  });
  UI.act.bu39bo = () => {
    const ds = KT.buThua();
    if (KT.readOnly || !ds.length) return;
    const tong = ds.reduce((s, x) => s + x.thua, 0);
    KT.snapshot();
    const xoa = new Set();
    ds.forEach(({ l, thua }) => {
      if (num(l.st) - thua < 1) xoa.add(l);
      else l.st = KT.rnd(num(l.st) - thua);
    });
    S().journal = S().journal.filter(l => !xoa.has(l));
    KT.logAct('Bỏ khoản bù quỹ không còn cần', ds.length, true);
    KT.touch(true);
    UI.render();
    UI.toast('Đã bỏ ' + F(tong) + ' tiền bù, quỹ vẫn đủ chi');
  };
  UI.act.bu39giu = () => {
    if (KT.readOnly) return;
    KT.snapshot();
    KT.buThua().forEach(({ l }) => {
      l.dg = l.dg.slice(0, -BU.length);
    });
    KT.touch(true);
    UI.render();
    UI.toast('Đã giữ, coi là khoản tiền có thật');
  };

  /* ---- xử lý thiếu tiền ngay tại chỗ ---- */
  const loiTien = tk => KT.compute().issues.find(i => /^(E06|W07)$/.test(i.code) && i.tk === tk),
    deXuat = tk => {
      const i = loiTien(tk),
        p = i && KT.fix.propose(i);
      return p && p.apply ? p : null;
    };
  UI.act.tien39 = el => {
    const tk = el.dataset.tk,
      x = KT.duTien().find(y => y.tk === tk),
      p = deXuat(tk);
    if (!x || !p) return UI.go('chk');
    const [a, m] = p.fields;
    UI.modal(
      x.ten + ' thiếu ' + F(x.thieu),
      '<p>Từ ngày ' +
        D.fmt(x.tu) +
        ' đã chi nhiều hơn số tiền đang có' +
        (x.so > 1 ? ', tất cả ' + x.so + ' ngày' : '') +
        '. Tiền có thật từ đâu thì chọn khoản đó.</p><div class="chon39">' +
        a.opts
          .map(
            o =>
              '<label><input type="radio" name="t39" value="' +
              E(o[0]) +
              '"' +
              (o[0] === a.value ? ' checked' : '') +
              '><span>' +
              E(o[1]) +
              '</span></label>',
          )
          .join('') +
        '</div><label class="f" style="max-width:220px;margin-top:12px"><span>Số tiền</span><input id="t39st" inputmode="decimal" style="text-align:right" value="' +
        E(m.value) +
        '"></label>',
      '<button class="btn" data-a="close">Để sau</button><button class="btn pri" data-a="tien39ok" data-tk="' +
        tk +
        '">Ghi vào sổ</button>',
      true,
    );
  };
  UI.act.tien39ok = el => {
    const p = deXuat(el.dataset.tk),
      c = document.querySelector('[name=t39]:checked'),
      st = (UI.$('#t39st') || {}).value;
    if (!p || !c) return UI.toast('Chọn nguồn tiền');
    KT.snapshot();
    const loi = p.apply({ act: c.value, amt: st });
    if (loi) return UI.toast(loi);
    KT.logAct('Xử lý thiếu tiền: ' + p.desc.slice(0, 60), 1, true);
    KT.touch(true);
    UI.closeModal();
    UI.render();
  };

  /** dải báo đủ tiền chi; boQua: nút không cần hiện vì đang ở màn đó */
  UI.daiTien = boQua => {
    const ds = KT.duTien();
    if (!ds.length) return '';
    const thieu = ds.filter(x => x.thieu),
      bu = KT.buThua(),
      L = KT.compute(),
      nut = (a, t, p) => '<button class="btn sm' + (p ? ' pri' : '') + '" ' + a + '>' + t + '</button>';
    return (
      '<div class="dai39' +
      (thieu.length ? ' canh' : '') +
      '"><b>' +
      (thieu.length ? 'Thiếu tiền chi' : 'Đủ tiền chi') +
      '</b><div>' +
      ds
        .map(
          x =>
            '<span>' +
            (x.thieu
              ? x.ten + ' thiếu ' + F(x.thieu) + ' từ ' + D.fmt(x.tu)
              : x.ten +
                ' đầu kỳ ' +
                F(x.dau) +
                (x.ng ? ', thấp nhất ' + F(x.thap) + ' ngày ' + D.fmt(x.ng) : '') +
                ', đến ' +
                D.fmt(L.last) +
                ' còn ' +
                F(x.cuoi)) +
            '</span>',
        )
        .join('') +
      '</div>' +
      (thieu.length && !KT.readOnly
        ? '<div class="row">' +
          (boQua === 'dm_dk' ? '' : nut('data-a="go" data-id="dm_dk"', 'Nhập số dư đầu kỳ')) +
          (boQua === 'vongop' ? '' : nut('data-a="go" data-id="vongop"', 'Ghi góp vốn')) +
          thieu.map(x => nut('data-a="tien39" data-tk="' + x.tk + '"', 'Bù ' + x.ten.toLowerCase(), 1)).join('') +
          '</div>'
        : '') +
      (bu.length && !KT.readOnly
        ? '<div class="bu39"><span>Trước đây đã ghi ' +
          bu
            .map(
              x => F(num(x.l.st)) + ' ngày ' + D.fmt(D.parse(x.l.ng)) + ' (' + E(String(x.l.dg).slice(0, -BU.length).toLowerCase()) + ')',
            )
            .join(', ') +
          ' để bù quỹ. Nay có tiền thật nên thừa ' +
          F(bu.reduce((s, x) => s + x.thua, 0)) +
          '.</span>' +
          nut('data-a="bu39bo"', 'Bỏ phần thừa', 1) +
          nut('data-a="bu39giu"', 'Giữ, tiền này có thật') +
          '</div>'
        : '') +
      '</div>'
    );
  };
  /** bản gọn cho thanh lọc Sổ PS */
  UI.tienGon = () => {
    const t = KT.duTien().filter(x => x.thieu);
    return !KT.duTien().length
      ? ''
      : t.length
        ? t
            .map(
              x =>
                '<button class="lk canh39" data-a="tien39" data-tk="' +
                x.tk +
                '">' +
                x.ten +
                ' thiếu ' +
                F(x.thieu) +
                ' từ ' +
                D.fmt(x.tu) +
                '</button>',
            )
            .join('')
        : '<span class="pill ok" title="' +
          E(
            KT.duTien()
              .map(x => x.ten + ' thấp nhất ' + F(x.thap))
              .join(', '),
          ) +
          '">Đủ tiền chi</span>' +
          (KT.buThua().length ? '<button class="lk" data-a="bu39bo">Bỏ khoản bù không còn cần</button>' : '');
  };

  const NOI = /^(dm_dk|dksoat|vongop|bctc|bcky|chot34|chk|tudong)$/;
  /* vẽ lại dải báo tại chỗ, không đụng ô đang gõ */
  const veDai = () => {
    const e = UI.$('#tien39'),
      ph = UI.$('#page .ph'),
      cu = UI.$('#page .dai39');
    if (e) e.innerHTML = UI.tienGon();
    if (!ph || !NOI.test(UI.at)) return;
    const h = UI.daiTien(UI.at);
    if (cu) cu.outerHTML = h;
    else if (h) ph.insertAdjacentHTML('afterend', h);
  };
  /* báo một lần khi tình trạng tiền đổi, gộp với thông báo tự ghi bút toán vừa hiện */
  let cu = null,
    tin = ['', 0];
  UI.baoTu39.boc((tiep, t) => {
    tin = [t, Date.now()];
    tiep(t);
  });
  const baoDoi = () => {
    const s = S(),
      nay = new Map(KT.duTien().map(x => [x.tk, x]));
    if (cu && cu.s === s) {
      const t = [];
      nay.forEach((x, tk) => {
        const c = cu.m.get(tk),
          a = c ? c.thieu : 0;
        if (a && !x.thieu) t.push(x.ten + ' đã đủ chi' + (x.ng ? ', thấp nhất ' + F(x.thap) + ' ngày ' + D.fmt(x.ng) : ''));
        else if (a && x.thieu < a) t.push(x.ten + ' còn thiếu ' + F(x.thieu) + ' từ ' + D.fmt(x.tu));
      });
      if (t.length) UI.toast(t.join('. ') + '.' + (Date.now() - tin[1] < 1500 ? ' ' + tin[0] : ''));
    }
    cu = { s, m: nay };
  };
  UI.sauVe.push(() => {
    veDai();
    baoDoi();
  });
  KT.sauDoi.push(() => {
    if (!(UI.at === 'ps' || NOI.test(UI.at))) return;
    clearTimeout(veDai.t);
    veDai.t = setTimeout(() => {
      veDai();
      baoDoi();
    }, 300);
  });
})(window);
