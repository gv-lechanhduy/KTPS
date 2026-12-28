// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== GIAO DIỆN: khung giấy tờ dùng chung cho mọi chỗ nhập · tên dùng riêng có đuôi 30 =====
   Mỗi giấy: do ai lập, lấy ở đâu, có mẫu nào, đã lập tờ nào, đang lưu ở đâu.
   Đang nhập, chưa ghi sổ thì tờ giấy chờ ở phiếu nhập ('wz', 'nn', 'imp:số dòng'); ghi sổ xong thì gắn vào đúng chứng từ */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    E = KT.esc,
    S = () => KT.S,
    num = KT.num,
    HS = KT.hs,
    MAU = KT.mau;
  const CHO = /^(wz|nn|imp:\d+)$/;
  /** danh sách tờ đang chờ của phiếu đang nhập */
  const cho = d => {
    if (d === 'wz') {
      const w = UI.wz;
      return w ? (w.hs27 = w.hs27 || []) : null;
    }
    if (d === 'nn') return (UI.nn.hs = UI.nn.hs || []);
    const m = /^imp:(\d+)$/.exec(d || ''),
      r = m && UI.impKem()[+m[1]];
    return r ? (r.ref._hs = r.ref._hs || []) : null;
  };
  UI.laCho30 = d => CHO.test(d || '');
  UI.them30 = (d, id) => {
    const a = cho(d);
    if (a && !a.includes(id)) a.push(id);
  };
  /** vẽ lại chỗ đang nhập mà không mất ô đang gõ */
  UI.ve30 = d => {
    if (d === 'wz') UI.wzVe();
    else {
      UI.render();
      if (UI.at === 'ps') UI.psVe();
    }
  };
  /** gắn các tờ đang chờ vào chứng từ vừa ghi */
  UI.gan30 = (ids, l) => {
    const key = KT.vdk(l.ct, l.ng);
    (ids || [])
      .map(HS.tim)
      .filter(h => h && !h.ct)
      .forEach(h => {
        h.ct = key;
        HS.doi(h, h.tt);
      });
  };
  const ten = k => MAU.M[k].t.charAt(0).toLowerCase() + MAU.M[k].t.slice(1);
  /** một giấy trong danh sách đề xuất. o: { d chỗ nhập hoặc khóa chứng từ, ok đã có, chk thuộc tính của ô tích } */
  UI.giay30 = (k, o) => {
    const w = KT.nguon(k.t),
      dangCho = CHO.test(o.d || ''),
      ids = dangCho ? cho(o.d) || [] : [],
      L = HS.ds().filter(h => h.tt !== 'huy' && h.gt === k.t && (dangCho ? ids.includes(h.id) : o.d && h.ct === o.d)),
      ok = o.ok || L.some(h => h.tt === 'xong'),
      M = w.mau.filter(m => MAU.M[m]),
      khac = w.mau.length - M.length,
      wzNgoai = o.d === 'wz' && !document.getElementById('laphost');
    let nut = '';
    if (L.length)
      nut = L.map(
        h =>
          '<button class="btn sm" data-a="hsmo" data-id="' +
          h.id +
          '">' +
          E(h.so || 'Mở') +
          '</button> <span class="muted small">' +
          HS.TT[h.tt][0].toLowerCase() +
          (h.luu ? ', lưu ' + E(h.luu) : h.tt === 'xong' ? ', chưa ghi nơi lưu' : '') +
          '</span>',
      ).join(' ');
    else if (!o.d || wzNgoai)
      nut = M.length
        ? '<span class="muted small">Có mẫu: ' +
          E(M.map(ten).join(', ')) +
          '. ' +
          (wzNgoai ? 'Ghi sổ xong thì soạn ở dòng này.' : 'Nhập số chứng từ để soạn.') +
          '</span>'
        : '';
    else if (dangCho)
      nut =
        M.map(
          m =>
            '<button class="btn sm" data-a="mauin" data-k="' +
            m +
            '" data-d="' +
            o.d +
            '" data-gt="' +
            E(k.t) +
            '">Soạn: ' +
            E(ten(m)) +
            '</button>',
        ).join(' ') +
        (w.n === 'nb' ? '' : ' <button class="btn sm" data-a="hsnhan" data-d="' + o.d + '" data-t="' + E(k.t) + '">Ghi đã nhận</button>') +
        (khac && !M.length
          ? '<span class="muted small">' +
            (w.mau.some(m => /^(P$|L:)/.test(m)) ? 'Phần mềm lập sẵn, in ở đây sau khi ghi sổ' : E(w.noi)) +
            '</span>'
          : '');
    else nut = UI.nutGiay27(k.t, o.d);
    return (
      '<div class="g30"><label><input type="checkbox" ' +
      o.chk +
      (ok ? ' checked' : '') +
      '><span>' +
      KT.nvPill(k.t) +
      E(k.t) +
      (ok ? ' <span class="pill ok">Đã có</span>' : k.r ? ' <span class="pill bad">cần</span>' : '') +
      '</span></label><div class="g30b">' +
      (w.n === 'nb' && w.mau.length ? '' : '<span class="muted small">' + E(w.noi) + '</span>') +
      nut +
      '</div></div>'
    );
  };
  /** đã có tờ giấy này, đã ký hoặc đã nhận, trong sổ quản lý */
  UI.coTo30 = (t, d) => HS.ds().some(h => h.tt === 'xong' && h.gt === t && h.ct === d);
  UI.chan30 = nhap =>
    '<p class="muted small g30c">Tờ soạn hoặc ghi nhận ở đây được cấp số và nằm trong Sổ quản lý giấy tờ' +
    (nhap
      ? ' (In sổ, nộp hồ sơ → Giấy tờ chứng minh). Ghi sổ xong thì tự gắn vào chứng từ này.'
      : '. <button class="lk" data-a="s30so">Mở sổ quản lý</button>') +
    '</p>';
  UI.act.s30so = () => {
    UI.closeModal();
    UI.go('giayto26');
    UI.act.gttab({ dataset: { k: 'so' } });
  };

  /* ---- số liệu điền mẫu khi đang nhập ---- */
  {
    const tu = ls =>
      ls.length
        ? MAU.tu({
            lines: ls.map(l => Object.assign({ amt: num(l.st), src: l }, l)),
            date: D.parse(ls[0].ng) || '',
            dg: ls[0].dg,
            tot: ls.reduce((s, l) => s + num(l.st), 0),
            hd: ls[0].hd || '',
            pt: ls[0].dt || '',
          })
        : {};
    UI.nguonMau.nn = () => tu(UI.nnDong().ls);
    UI.nguonMau['imp:'] = (k, i) => {
      const R = UI.impKem(),
        l = (R[+i] || {}).l;
      return l ? tu(l.ct ? R.map(r => r.l).filter(x => x.ct === l.ct && x.ng === l.ng) : [l]) : {};
    };
  }

  /* ---- Sổ PS: khung giấy tờ nằm dưới bảng, nên báo ngắn ở thanh trên và có nút đưa tới ---- */
  UI.tomPs30 = (j, docs) => {
    const el = document.getElementById('psnvt');
    if (!el) return;
    if (!docs) {
      el.textContent = 'Bấm vào một dòng để xem giấy tờ của dòng đó: lấy từ đâu, soạn mẫu nào.';
      return;
    }
    const t = KT.giay35(j).chinh.filter(d => !d.ok),
      n = t.filter(d => d.ng === 'bn').length;
    el.innerHTML =
      'Dòng ' +
      E(j.ct || 'chưa có số') +
      ': ' +
      (t.length
        ? 'còn ' +
          [t.length - n ? t.length - n + ' giấy công ty tự lập hoặc ký' : '', n ? n + ' giấy phải xin bên ngoài' : '']
            .filter(Boolean)
            .join(', ')
        : 'đủ giấy bắt buộc') +
      '. <button class="btn sm" data-a="s30ps">Xem và soạn</button>';
  };

  /* ---- nhập nhanh ---- */
  const MAUNN = { BAN: ['131', '5111'], MUA: ['156', '331'], THU: ['112', '131'], CHI: ['331', '112'] };
  const giayNN = () => {
    const n = UI.nn,
      r = UI.nnDong().ls,
      a = MAUNN[n.loai],
      ls = r.length ? r : [{ no: a[0], co: a[1], st: 1, dg: '' }],
      D0 = [];
    ls.forEach(l => {
      const id = KT.nvClassify(l);
      if (id)
        KT.nvDocs(id).forEach(d => {
          if (!D0.some(x => x.t === d.t)) D0.push(d);
        });
    });
    return D0;
  };
  UI.nnGiay = () => {
    const L = giayNN(),
      co = (UI.nn.co30 = UI.nn.co30 || {});
    return L.length
      ? '<h3 style="margin:14px 0 4px">Chứng từ, hồ sơ đi kèm</h3><p class="muted small">Cần: ' +
          KT.nvSummary(L) +
          '. Chưa có vẫn ghi được, phần thiếu được nhắc sau.</p>' +
          L.map((d, i) => UI.giay30(d, { d: 'nn', ok: co[d.t], chk: 'data-c="nnkem" data-n="' + i + '"' })).join('') +
          UI.chan30(1)
      : '';
  };
  UI.chg.nnkem = el => {
    UI.nn.co30[giayNN()[+el.dataset.n].t] = el.checked;
    UI.render();
  };
  {
    const bo = () => {
      UI.nn.hs = [];
      UI.nn.co30 = {};
    };
    UI.act.nnsave.boc((tiep, ...a) => {
      const ids = UI.nn.hs || [],
        co = UI.nn.co30 || {},
        n = S().journal.length,
        r = tiep(),
        moi = S().journal.slice(n);
      if (moi.length) {
        const kem = {};
        moi.forEach(l => {
          const id = KT.nvClassify(l);
          if (id) kem[id] = KT.nvDocs(id).map(d => !!co[d.t]);
        });
        KT.nvKemApply(moi, kem);
        UI.gan30(ids, moi[0]);
        bo();
        KT.touch(true);
        UI.render();
      }
      return r;
    });
    ['nnclear', 'nntab'].forEach(a => {
      const h = UI.act[a];
      UI.act[a] = function () {
        bo();
        return h.apply(this, arguments);
      };
    });
  }

  /* ---- nhập từ bảng, sổ phụ ---- */
  UI.act.impgo.boc((tiep, ...a) => {
    const r = tiep(),
      L = S().journal.filter(l => l._hs);
    if (L.length) {
      L.forEach(l => {
        UI.gan30(l._hs, l);
        delete l._hs;
      });
      KT.touch(true);
      UI.render();
    }
    return r;
  });
  /** tóm tắt giấy tờ của các dòng sắp ghi, theo nguồn */
  UI.tomGiay30 = () => {
    const c = { nb: 0, hb: 0, bn: 0, ca: 0 },
      thay = new Set();
    UI.impKem().forEach(r => {
      const id = KT.nvClassify(r.l);
      if (!id) return;
      KT.nvDocs(id)
        .filter(d => d.r)
        .forEach(d => {
          const k = (r.l.ct || '') + '|' + r.l.ng + '|' + d.t;
          if (!thay.has(k)) {
            thay.add(k);
            c[KT.nguon(d.t).n]++;
          }
        });
    });
    const t = Object.keys(c)
      .filter(k => c[k])
      .map(k => c[k] + ' giấy ' + KT.NGUON[k][0].toLowerCase());
    return t.length
      ? '<div class="notice small" style="margin-top:8px"><b>Giấy tờ bắt buộc của các dòng này:</b> ' +
          t.join(', ') +
          '. Bước 3 cho xem từng dòng, soạn mẫu hoặc ghi giấy đã nhận.</div>'
      : '';
  };
  UI.xong30 = () => {
    const y = (KT.compute().last || D.today()).slice(0, 4),
      T = KT.gt.tom(...D.yRange(+y));
    let nb = 0,
      bn = 0;
    T.ds.forEach(r => r.thieu.forEach(t => (KT.nguon(t.t).n === 'bn' ? bn++ : nb++)));
    return nb + bn
      ? '<p>Năm ' +
          y +
          ' còn thiếu <b>' +
          nb +
          '</b> giấy công ty tự lập hoặc ký, <b>' +
          bn +
          '</b> giấy phải xin bên ngoài. <button class="btn sm" data-a="go" data-id="giayto26">Làm giấy tờ còn thiếu</button></p>'
      : '';
  };
})(window);
