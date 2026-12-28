// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== GIAO DIỆN: QUAY VỀ TRANG ĐANG XEM · tên dùng riêng có đuôi 37 =====
   Mỗi lần sang trang khác, trang cũ được nhớ lại nguyên trạng: kỳ, loại sổ, tài khoản, bộ lọc, chỗ đang cuộn, dòng vừa bấm.
   Quay về bằng nút trên đầu trang, danh sách Vừa xem, nút lùi của trình duyệt hoặc Alt + mũi tên trái.
   UI.quayVe(n)   về trang thứ n trong lịch sử, bỏ trống là trang liền trước
   UI.henMo(fn)   gọi ngay trước khi sang trang khác: quay về thì chạy fn, dùng để mở lại đúng tờ giấy đang xem */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    E = KT.esc,
    $ = UI.$,
    PHIEN = KT.newId();
  const NHO = 40,
    L = [],
    GAN = new Map();
  let i = -1,
    dangVe = false,
    thay = false,
    mo = null,
    dong = null;
  const sao = x => {
      try {
        return JSON.parse(JSON.stringify(x === undefined ? null : x));
      } catch (e) {
        return null;
      }
    },
    chu = e => (e ? e.textContent.trim() : '');

  /* ---- nhớ một trang ---- */
  const loaiSo = r => {
    const s = $('#page select[data-o=bk][data-k=r]');
    return s ? chu([...s.options].find(o => o.value === r)).split(' / ')[0] : '';
  }; // đọc theo dữ liệu, không theo ô đang chọn: lúc đổi loại sổ hai thứ khác nhau
  /** tên trang đủ để nhận ra: sổ sách thì kèm loại sổ và tài khoản */
  const ten = () => {
    const o = UI.sub.bk || {},
      h = $('#page h1'),
      t = h && h.firstChild ? h.firstChild.textContent.trim() : (UI.routes[UI.at] || {}).t || '';
    if (UI.at === 'sach')
      return loaiSo(o.r) + (o.r === 'socai' ? ' TK ' + o.tk + (o.dt ? ', ' + o.dt : '') : o.r === 'soquy' ? ' ' + o.qk : '');
    if (UI.at === 'soql') return chu($('#page .lapl .on')) || t;
    return t;
  };
  const khoa = x => x.at + '|' + x.ten + (x.at === 'ps' ? '|' + ((x.ps || {}).q || '') : '');
  const cuon = () =>
    [...document.querySelectorAll('#page, #page .tw')].map((e, k) => [k, e.scrollTop, e.scrollLeft]).filter(x => x[1] || x[2]);
  const chup = () => ({
    at: UI.at,
    ten: ten(),
    ky: (UI.routes[UI.at] || {}).per ? UI.P().label : '',
    per: sao(UI.per),
    ps: sao(UI.ps),
    sub: sao(UI.sub),
    pg: sao(UI.pgState),
    ph: UI.ph,
    viec: UI.viec,
    muc: UI.mucDang,
    cuon: cuon(),
    dong,
  });
  /** cập nhật trang đang mở trong lịch sử, và đưa lên đầu danh sách vừa xem */
  const dat = x => {
    L[i] = x;
    const k = khoa(x);
    GAN.delete(k);
    GAN.set(k, x);
    if (GAN.size > 12) GAN.delete(GAN.keys().next().value);
  };
  /* ghi lại ngay trước mỗi lần bấm, gõ xong ô, nhấn Enter: lúc đó trang còn nguyên như người dùng đang thấy */
  const truocKhi = e => {
    if (i < 0 || dangVe) return;
    const tr = e.target.closest && e.target.closest('#page tr');
    dong = tr ? [[...document.querySelectorAll('#page table')].indexOf(tr.closest('table')), tr.rowIndex] : null;
    const m = L[i].mo;
    dat(Object.assign(chup(), { mo: m }));
  };
  document.addEventListener('click', truocKhi, true);
  document.addEventListener('change', truocKhi, true);
  document.addEventListener(
    'keydown',
    e => {
      if (e.key === 'Enter') truocKhi(e);
    },
    true,
  );
  UI.henMo = fn => {
    mo = fn || null;
  };

  /* ---- sau mỗi lần vẽ: cùng trang thì cập nhật, trang khác thì thêm vào lịch sử ---- */
  const ghi = them => {
    const s = { kt: i, p: PHIEN },
      h = '#' + UI.at;
    try {
      them ? history.pushState(s, '', h) : history.replaceState(s, '', h);
    } catch (e) {}
  };
  const dangGo = (a, b) => a.at === 'ps' && b.at === 'ps' && document.activeElement && document.activeElement.id === 'psq'; // đang gõ ô tìm thì chưa phải sang trang
  UI.sauVe.unshift(() => {
    const x = chup();
    let them = false;
    if (i < 0) {
      i = 0;
      dat(x);
    } else if (dangVe || thay || khoa(x) === khoa(L[i]) || dangGo(x, L[i])) dat(Object.assign(x, { mo: L[i].mo }));
    else {
      L[i].mo = mo;
      L.length = i + 1;
      i++;
      dat(x);
      them = true;
      if (i >= NHO) L[i - NHO] = null;
    }
    mo = null;
    thay = false;
    ghi(them);
    thanh();
  });

  /* ---- thanh quay về ---- */
  const nhan = x =>
    E(x.ten + (x.at === 'ps' && x.ps && x.ps.q ? ', lọc “' + x.ps.q + '”' : '')) +
    (x.ky ? ' <span class="muted">' + E(x.ky) + '</span>' : '');
  const thanh = () => {
    const pg = $('#page');
    if (!pg || !pg.parentNode) return;
    const nay = khoa(L[i]),
      vua = [...GAN.values()]
        .reverse()
        .filter(x => khoa(x) !== nay)
        .slice(0, 10),
      b = document.createElement('div');
    if (!L[i - 1] && !vua.length) return;
    b.className = 've37 noprint';
    b.innerHTML =
      (L[i - 1]
        ? '<button class="btn sm" data-a="ve37" data-n="' +
          (i - 1) +
          '" title="Alt + mũi tên trái">‹ Quay lại ' +
          nhan(L[i - 1]) +
          '</button>'
        : '') +
      (vua.length > 1 || !L[i - 1]
        ? '<details class="cot35"><summary>Vừa xem</summary><div>' +
          vua
            .map(x => '<button class="lk" data-a="gan37" data-k="' + E(khoa(x)) + '" title="' + E(x.ten) + '">' + nhan(x) + '</button>')
            .join('') +
          '</div></details>'
        : '');
    pg.before(b);
  };
  document.addEventListener('click', e => {
    document.querySelectorAll('.ve37 details[open]').forEach(d => {
      if (!d.contains(e.target)) d.open = false;
    });
  });

  /* ---- quay về ---- */
  const khoiPhuc = x => {
    UI.closeModal();
    UI.per = sao(x.per);
    Object.assign(UI.ps, sao(x.ps));
    const s = sao(x.sub) || {};
    Object.keys(s).forEach(k => {
      if (s[k] !== null) UI.sub[k] = s[k];
    });
    UI.pgState = sao(x.pg) || {};
    UI.ph = x.ph;
    UI.viec = x.viec;
    UI.mucDang = x.muc;
    UI.at = x.at;
    UI.render();
    const khung = [...document.querySelectorAll('#page, #page .tw')];
    x.cuon.forEach(([k, t, l]) => {
      if (khung[k]) {
        khung[k].scrollTop = t;
        khung[k].scrollLeft = l;
      }
    });
    if (x.dong) {
      const b = document.querySelectorAll('#page table')[x.dong[0]],
        r = b && b.rows[x.dong[1]];
      if (r) r.classList.add('vua37');
    }
  };
  const veLai = n => {
    const x = L[n];
    if (!x || n === i) return;
    dat(Object.assign(chup(), { mo: L[i].mo }));
    const m = x.mo;
    x.mo = null;
    i = n;
    dangVe = true;
    try {
      khoiPhuc(x);
    } finally {
      dangVe = false;
    }
    if (m) m();
  };
  UI.quayVe = n => {
    n = n == null ? i - 1 : n;
    if (!L[n] || n === i) return;
    const cu = i;
    let s = null;
    try {
      s = history.state;
    } catch (e) {}
    if (s && s.p === PHIEN && s.kt === i) {
      try {
        history.go(n - i);
        setTimeout(() => {
          if (i === cu) veLai(n);
        }, 300);
        return;
      } catch (e) {}
    }
    veLai(n);
  };
  UI.act.ve37 = el => UI.quayVe(+el.dataset.n);
  UI.act.gan37 = el => {
    const x = GAN.get(el.dataset.k);
    if (x) khoiPhuc(x);
  };
  G.addEventListener('popstate', e => {
    const s = e.state;
    if (!s) return;
    if (s.p === PHIEN && L[s.kt]) veLai(s.kt);
    else thay = true;
  }); // trang của lần mở trước hoặc đã quá cũ: mở đúng trang, không thêm mục mới
  UI.lichSu37 = () => ({ i, ds: L.filter(Boolean).map(x => x.ten) });
})(window);
