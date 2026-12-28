// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== GIAO DIỆN: soát đầu kỳ, ai ký, giấy tờ chứng minh, chấm công, kiểm kê, kiểm soát, hồ sơ kiểm tra · tên dùng riêng có đuôi 26 ===== */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    E = KT.esc,
    $ = UI.$,
    S = () => KT.S,
    f = KT.f,
    num = KT.num,
    nz = KT.imp.norm,
    H = KT.hr;
  const DK = KT.dk,
    KY = KT.ky,
    GT = KT.gt,
    CC = KT.cc,
    KK = KT.kk,
    KS = KT.ks,
    MAU = KT.mau,
    LS = KT.ls;
  const co = () => S().company,
    F = n => f(n) || '0';
  const nam = () => +(UI.sub.lsY || (KT.compute().last || D.today()).slice(0, 4));
  const dau = (h, sub, nut) =>
    '<div class="ph"><div><h1>' +
    E(h) +
    '</h1>' +
    (sub ? '<div class="sub">' + sub + '</div>' : '') +
    '</div><span class="sp"></span>' +
    (nut || '') +
    '</div>';
  const vien = (kq, ct) => '<span class="pill ' + ({ ok: 'ok', can: 'warn', loi: 'bad', tay: 'info' }[kq] || '') + '">' + E(ct) + '</span>';
  const NHAN = { ok: 'Ổn', can: 'Cần xem', loi: 'Phải sửa', tay: 'Tự kiểm' };
  const nutMau = (k, d, t, gt) =>
    '<button class="btn sm" data-a="mauin" data-k="' +
    k +
    '"' +
    (d ? ' data-d="' + E(d) + '"' : '') +
    (gt ? ' data-gt="' + E(gt) + '"' : '') +
    ' title="' +
    E(MAU.M[k].t + (MAU.M[k].so ? ', mẫu số ' + MAU.M[k].so : '')) +
    '">' +
    E(t || 'Soạn mẫu') +
    '</button>';
  const mo = m => (/^[rst]:/.test(m) ? m : 'r:' + m);
  const den = (m, t, cls) =>
    '<button class="' + (cls || 'btn sm') + '" data-a="vm" data-m="' + mo(m) + '" data-v="' + (UI.viec || '') + '">' + E(t) + '</button>';
  const xem = (t, h, ten, land, tren) => UI.preview(t, h, { name: ten || 'mau', land, tren });
  const sua = g => {
    KT.snapshot();
    g();
    KT.touch(true);
    UI.render();
  };

  /* ================= SỐ DƯ ĐẦU KỲ ================= */
  {
    const p0 = UI.parsePaste;
    UI.parsePaste = (t, x) => DK.tach(p0(DK.lanh(t), x));
  }
  const MUC = { loi: ['bad', 'Phải sửa'], can: ['warn', 'Còn thiếu'], hoi: ['info', 'Cần xác nhận'] };
  const bangSoat = (R, a) =>
    R.length
      ? '<div class="soat26">' +
        R.map(
          x =>
            '<div class="s26 ' +
            MUC[x.muc][0] +
            '"><span class="pill ' +
            MUC[x.muc][0] +
            '">' +
            MUC[x.muc][1] +
            '</span><div><b>' +
            E(x.t) +
            '</b><div class="muted">' +
            E(x.vi) +
            '</div></div>' +
            (x.sua
              ? '<button class="btn sm" data-a="' +
                a +
                '" data-k="' +
                x.sua[0] +
                '" data-t="' +
                E(x.sua[2] || '') +
                '">' +
                E(x.sua[1]) +
                '</button>'
              : '') +
            '</div>',
        ).join('') +
        '</div>'
      : '<div class="notice ok">Hai bên đã cân, không thấy chỗ nào bất thường.</div>';
  /** khung soát ngay trong bước dán bảng */
  UI.dkDan = (op, ps) => {
    const L = DK.tuDan(op),
      R = DK.soat(DK.sua.t421(L), ps),
      th = DK.thieu(L),
      can = Math.abs(DK.lech(L)) < 0.5,
      lac = op.filter(o => /^421/.test(o.tk) && /phai tra|phai thu|luong|tien mat|tien gui/.test(nz(o.dg))),
      doi = op.filter(o => o._goc);
    return (
      '<div class="card" style="margin-top:8px"><h2>Soát số dư đầu kỳ trước khi ghi</h2>' +
      (doi.length
        ? '<div class="notice warn"><b>Đã chuyển bên cho đúng lời diễn giải:</b> ' +
          doi
            .map(o => E(o.tk + ' ' + KT.acc.name(o.tk)) + ' ' + f(o.st) + ' từ ' + (o._goc === 'no' ? 'Nợ sang Có' : 'Có sang Nợ'))
            .join('; ') +
          '. ' +
          (doi.some(o => /^334/.test(o.tk)) ? 'Công ty còn nợ lương thì ghi bên Có, và khoản đó là lỗ năm trước. ' : '') +
          '<button class="btn sm" data-a="dkgoc">Giữ như bảng dán</button></div>'
        : '') +
      bangSoat(R, 'dksuadan') +
      (can && !op.some(o => o._goc) && lac.length
        ? '<div class="notice">' +
          lac
            .map(
              o =>
                'Dòng “' +
                E(o.dg) +
                '” ghi tài khoản ' +
                E(o.tk) +
                ': phần mềm theo số tài khoản, đưa ' +
                f(o.st) +
                ' vào ' +
                (o.side === 'no' ? 'lỗ' : 'lãi') +
                ' các năm trước (4211).',
            )
            .join('<br>') +
          '</div>'
        : '') +
      (can
        ? '<p class="muted">Hai bên bằng nhau. Ghi xong là đủ, không phải nhập lại ở bước Số dư đầu kỳ.</p>'
        : th.length
          ? '<p class="muted">Hai bên chưa bằng nhau. Các khoản hay bị quên: ' +
            th.map(h => E(h[1].charAt(0).toLowerCase() + h[1].slice(1).replace('?', ''))).join('; ') +
            '.</p>'
          : '') +
      '</div>'
    );
  };
  UI.act.dksuadan = el => {
    const st = UI.imp,
      op = st.ps.filter(x => x._open),
      L = DK.sua[el.dataset.k](DK.tuDan(op), el.dataset.t);
    st.ps = st.ps
      .filter(x => !x._open)
      .concat(L.map(o => ({ _open: true, tk: o.tk, dt: o.dt, dg: o.dg, side: num(o.no) ? 'no' : 'co', st: num(o.no) || num(o.co) })));
    UI.render();
  };
  UI.act.dkgoc = () => {
    UI.imp.ps = DK.traLai(UI.imp.ps);
    UI.render();
  };
  UI.act.dksua = el =>
    sua(() => {
      S().opening = DK.sua[el.dataset.k](S().opening, el.dataset.t);
      KT.logAct('Sửa số dư đầu kỳ theo đề xuất', 1, true);
    });
  UI.route('dksoat', 'Soát số dư đầu kỳ', 'Danh mục', false, () => {
    const L = S().opening.filter(o => num(o.no) || num(o.co)),
      R = DK.soat(L),
      bo = LS.dl().bo.dkKhong || {},
      ngay = D.addDays(co().fyStart || '2026-01-01', -1),
      N = L.reduce((s, o) => s + num(o.no), 0),
      C = L.reduce((s, o) => s + num(o.co), 0),
      hoi = DK.HOI.filter(h => !L.some(o => h[3].test(o.tk)));
    const rs = L.map(o => {
      const g = DK.giay(o.tk);
      return (
        '<tr><td>' +
        E(o.tk) +
        '</td><td>' +
        E(KT.acc.name(o.tk)) +
        (o.dt || o.vt ? '<div class="muted small">' + E(tenDT(o.dt) || o.vt) + '</div>' : '') +
        (/^(131|331|334|141|1388|3388|341|244)/.test(o.tk)
          ? ' <button class="btn sm" data-a="dkchia" data-k="' +
            E(o.tk) +
            '|' +
            E(o.dt || '') +
            '">' +
            (o.dt ? 'Chia lại' : 'Của ai?') +
            '</button>'
          : '') +
        '</td><td class="r">' +
        (num(o.no) ? f(o.no) : '') +
        '</td><td class="r">' +
        (num(o.co) ? f(o.co) : '') +
        '</td><td>' +
        E(g[1]) +
        '</td><td>' +
        (g[2] ? nutMau(g[2], g[2] === 'kk_quy' ? 'dk' : '', '', g[1]) : '') +
        '</td></tr>'
      );
    }).join('');
    return (
      dau(
        'Soát số dư đầu kỳ',
        'Số có vào ngày ' + D.fmt(ngay) + '. Soát một lần, các năm sau tự nối tiếp.',
        '<button class="btn" data-a="go" data-id="dm_dk">Sửa từng dòng</button>' +
          (L.length ? '<button class="btn" data-a="mauin" data-k="dau_ky">In biên bản số dư</button>' : ''),
      ) +
      (L.length
        ? bangSoat(R, 'dksua') +
          '<div class="card flat"><div class="tw"><table class="t"><thead><tr><th>TK</th><th>Tên</th><th class="r">Nợ</th><th class="r">Có</th><th>Giấy tờ chứng minh</th><th></th></tr></thead><tbody>' +
          rs +
          '<tr class="tot"><td colspan="2">Cộng</td><td class="r">' +
          F(N) +
          '</td><td class="r">' +
          F(C) +
          '</td><td colspan="2">' +
          (Math.abs(N - C) > 0.5 ? 'Lệch ' + f(Math.abs(N - C)) : 'Đã cân') +
          '</td></tr></tbody></table></div></div>'
        : '<div class="notice">Chưa có số dư đầu kỳ. Công ty mới thành lập trong năm thì không cần khai. Có bảng sẵn thì dán vào màn Nhập từ sổ phụ, Excel; dòng chỉ có một tài khoản được hiểu là đầu kỳ.</div>') +
      (hoi.length
        ? (DK.du()
            ? '<details class="card" id="dkthemkhoan"' +
              (UI.sub.dkMo ? ' open' : '') +
              '><summary>Muốn thêm khoản khác vào đầu kỳ (không bắt buộc)</summary>'
            : '<h2 class="t25">Lúc đó công ty có thêm khoản nào không?</h2>') +
          '<div class="card flat"><div class="tw"><table class="t"><thead><tr><th>Khoản hay bị quên</th><th>Lấy số ở đâu</th><th>Của ai</th><th class="r">Số tiền</th><th class="c">Không có</th></tr></thead><tbody>' +
          hoi
            .map(
              h =>
                '<tr class="' +
                (bo[h[0]] ? 'faint' : '') +
                '"><td><b>' +
                E(h[1]) +
                '</b><div class="muted small">' +
                h[0] +
                ' ' +
                E(KT.acc.name(h[0])) +
                ', bên ' +
                (h[2] === 'no' ? 'Nợ' : 'Có') +
                '</div></td><td>' +
                E(h[4]) +
                '</td><td>' +
                (h[5] ? '<input list="dl-pt26" size="14" data-dkdt="' + h[0] + '" aria-label="Đối tượng" placeholder="Mã hoặc tên">' : '') +
                '</td><td class="r"><input class="num" inputmode="numeric" size="14" data-dkhoi="' +
                h[0] +
                '" aria-label="' +
                E(h[1]) +
                '"></td><td class="c"><input type="checkbox" data-c="dkkhong" data-k="' +
                h[0] +
                '"' +
                (bo[h[0]] ? ' checked' : '') +
                ' aria-label="Không có"></td></tr>',
            )
            .join('') +
          '</tbody></table></div></div>' +
          dlPt() +
          '<div class="row"><span class="sp"></span><button class="btn pri" data-a="dkthem">Ghi các khoản đã nhập</button></div><p class="muted">Thêm khoản mới thì hai bên sẽ lệch. Tìm khoản đối ứng thật; nếu đã đủ, phần lệch là lãi lỗ năm trước và phần mềm sẽ đề xuất đưa vào 4211.</p>' +
          (DK.du() ? '</details>' : '')
        : '')
    );
  });
  /** khung báo các dòng ghi nhầm lần trước, hiện ở bước xem lại bảng dán */
  UI.nhamBox = ps => {
    const x = DK.nham(ps),
      n = x.so.length + x.cho.length;
    return (
      (UI.imp.tuLamSo
        ? '<div class="notice">Bảng này đã có TK Nợ, TK Có nên sẽ ghi thẳng vào sổ, không đọc như sổ phụ. Chưa ghi gì cả: xem lại rồi bấm Ghi.</div>'
        : '') +
      (n
        ? '<div class="notice warn"><b>Lần trước ' +
          n +
          ' dòng của bảng này bị đọc như sổ phụ ngân hàng</b>, nên tài khoản sai và mất đầu kỳ. <label class="chk25"><input type="checkbox" data-c="impnham"' +
          (UI.imp.boNham === false ? '' : ' checked') +
          '> Gỡ ' +
          n +
          ' dòng sai đó khi ghi bảng này</label></div>'
        : '')
    );
  };
  UI.chg.impnham = el => {
    UI.imp.boNham = el.checked;
  };
  /** bảng đã định khoản dán hoặc chọn file ở Làm sổ: chuyển sang màn xem lại của Sổ PS, ghi xong quay về Làm sổ */
  UI.laPS = t => KT.imp.looksPS(DK.lanh(t));
  UI.nhanPSLamSo = t => {
    UI.closeModal();
    UI.moPS(t);
    UI.imp.tuLamSo = 1;
    UI.render();
  };
  {
    UI.act.impgo.boc((tiep, ...a) => {
      const st = UI.imp,
        tu = st.tuLamSo,
        dk = st.mode === 'ps' && st.ps.some(x => x._open);
      tiep();
      st.boNham = true;
      if (tu && st.step === 4) {
        st.tuLamSo = 0;
        const b = LS.buoc(nam())
          .slice(2)
          .find(x => !x.xong);
        UI.act.lsb({ dataset: { k: dk ? 'dauky' : (b || { k: 'in' }).k } });
      }
    });
    UI.act.paste.boc((tiep, ...a) => {
      UI.imp.tuLamSo = 0;
      UI.imp.boNham = true;
      return tiep();
    });
  }
  /** bước Số dư đầu kỳ của Làm sổ khi đã có số: chỉ cho xem, không hỏi lại */
  UI.dkTom = (y, them) => {
    const L = S().opening.filter(o => num(o.no) || num(o.co)),
      tr = DK.traLuong(L),
      can = DK.soat(L).filter(x => x.muc !== 'hoi').length;
    return (
      '<div class="notice ok"><b>Đã có số dư đầu kỳ, hai bên bằng nhau ' +
      F(L.reduce((s, o) => s + num(o.no), 0)) +
      '.</b> Không phải nhập lại.</div><div class="card flat"><div class="tw"><table class="t"><thead><tr><th>TK</th><th>Tên</th><th class="r">Nợ</th><th class="r">Có</th></tr></thead><tbody>' +
      L.map(
        o =>
          '<tr><td>' +
          E(o.tk) +
          '</td><td>' +
          E(KT.acc.name(o.tk)) +
          (o.dt || o.vt ? '<div class="muted small">' + E(tenDT(o.dt) || o.vt) + '</div>' : '') +
          (/^334/.test(o.tk) && num(o.co) && tr
            ? '<div class="muted small">Đã trả hết ngày ' + D.fmt(tr.ng) + (tr.ct ? ', chứng từ ' + E(tr.ct) : '') + '</div>'
            : '') +
          '</td><td class="r">' +
          (num(o.no) ? f(o.no) : '') +
          '</td><td class="r">' +
          (num(o.co) ? f(o.co) : '') +
          '</td></tr>',
      ).join('') +
      '</tbody></table></div></div>' +
      them +
      '<div class="chan25"><button class="btn" data-a="dksuaso">Sửa số dư đầu kỳ</button><button class="btn" data-a="go" data-id="dksoat">' +
      (can ? 'Xem ' + can + ' chỗ nên bổ sung' : 'Xem giấy tờ chứng minh') +
      '</button><span class="sp"></span><button class="btn pri" data-a="lsb" data-k="tien">Tiếp: tiền mặt</button></div>'
    );
  };
  document.addEventListener(
    'toggle',
    e => {
      if (e.target.id === 'dkthemkhoan') UI.sub.dkMo = e.target.open;
    },
    true,
  );
  UI.act.dksuaso = () => {
    UI.sub.lamso.dkSua = 1;
    UI.render();
  };
  const tenDT = c =>
    c
      ? (
          S()
            .partners.concat(S().employees)
            .find(p => p.code === c) || { name: c }
        ).name
      : '';
  /* chia một số dư cho nhiều người, nhiều đơn vị */
  const dongDK = k => {
    const i = k.indexOf('|');
    return S().opening.find(o => o.tk === k.slice(0, i) && (o.dt || '') === k.slice(i + 1) && !o.vt);
  };
  UI.act.dkchia = el => {
    const o = dongDK(el.dataset.k),
      v = Math.abs(num(o.no) - num(o.co)),
      sn = /^334/.test(o.tk)
        ? S()
            .employees.filter(e => !e.nghi)
            .slice(0, 7)
        : [];
    UI.modal(
      KT.acc.name(o.tk) + ' ' + f(v) + ': của ai?',
      dlPt() +
        '<p class="muted">Gõ mã hoặc tên. Tên chưa có thì phần mềm tự thêm vào danh mục. Chỉ một người thì để trống số tiền.</p><table class="t"><thead><tr><th>Tên</th><th class="r">Số tiền</th></tr></thead><tbody>' +
        Array.from(
          { length: 8 },
          (_, i) =>
            '<tr><td><input list="dl-pt26" data-chten style="width:100%" aria-label="Tên ' +
            (i + 1) +
            '" value="' +
            E(i === 0 && o.dt ? o.dt : (sn[i] || {}).code || '') +
            '"></td><td class="r"><input class="num" inputmode="numeric" data-chtien aria-label="Số tiền ' +
            (i + 1) +
            '"></td></tr>',
        ).join('') +
        '</tbody></table>',
      '<button class="btn" data-a="close">Hủy</button><button class="btn pri" data-a="dkchiaok" data-k="' +
        E(el.dataset.k) +
        '">Ghi</button>',
    );
  };
  UI.act.dkchiaok = el => {
    const o = dongDK(el.dataset.k),
      v = Math.abs(num(o.no) - num(o.co)),
      ben = num(o.no) ? 'no' : 'co',
      T = [...document.querySelectorAll('[data-chten]')],
      M0 = [...document.querySelectorAll('[data-chtien]')];
    let R = T.map((t, i) => [t.value.trim(), num(M0[i].value)]).filter(x => x[0]);
    const coTien = R.filter(x => x[1]);
    if (coTien.length) R = coTien;
    else if (R.length === 1) R[0][1] = v;
    else {
      UI.toast(R.length ? 'Nhiều người thì phải ghi số tiền từng người' : 'Chưa nhập tên');
      return;
    }
    const s = R.reduce((q, x) => q + x[1], 0);
    if (Math.abs(s - v) > 0.5) {
      UI.toast('Cộng lại ' + f(s) + ', còn lệch ' + f(Math.abs(v - s)) + ' so với ' + f(v));
      return;
    }
    UI.closeModal();
    sua(() => {
      const loai = { 131: 'KH', 331: 'NCC', 334: 'NLD' }[o.tk.slice(0, 3)] || 'DT',
        dt = R.map(x => [maDT(x[0], loai), x[1]]);
      S().opening = S().opening.filter(q => q !== o && !(q.tk === o.tk && !q.vt && dt.some(x => x[0] === (q.dt || '') && x[0] === o.dt)));
      dt.forEach(([c, a]) => {
        const cu = S().opening.find(q => q.tk === o.tk && (q.dt || '') === c && !q.vt);
        if (cu) cu[ben] = num(cu[ben]) + a;
        else S().opening.push({ tk: o.tk, dt: c, vt: '', sl: '', no: ben === 'no' ? a : 0, co: ben === 'co' ? a : 0 });
      });
      KT.logAct('Chia số dư đầu kỳ ' + o.tk, dt.length, true);
    });
    UI.toast('Đã chia cho ' + R.length + ' đối tượng');
  };
  const dlPt = () =>
    '<datalist id="dl-pt26">' +
    S()
      .partners.concat(S().employees)
      .map(p => '<option value="' + E(p.code) + '">' + E(p.name) + '</option>')
      .join('') +
    '</datalist>';
  /** mã đối tượng từ mã hoặc tên; chưa có thì tạo */
  const maDT = (v, loai) => {
    v = String(v || '').trim();
    if (!v) return '';
    const p = S()
      .partners.concat(S().employees)
      .find(x => x.code === v || nz(x.name) === nz(v));
    if (p) return p.code;
    let i = 1,
      c;
    do {
      c = loai + String(i++).padStart(3, '0');
    } while (S().partners.some(x => x.code === c));
    S().partners.push({ code: c, name: v, type: /^(NCC|KH|NLD)$/.test(loai) ? loai : 'KHAC', mst: '', address: '', phone: '' });
    return c;
  };
  UI.chg.dkkhong = el =>
    sua(() => {
      const b = LS.dl().bo;
      b.dkKhong = b.dkKhong || {};
      if (el.checked) b.dkKhong[el.dataset.k] = 1;
      else delete b.dkKhong[el.dataset.k];
    });
  UI.act.dkthem = () => {
    const v = [...document.querySelectorAll('[data-dkhoi]')].map(i => [i.dataset.dkhoi, num(i.value)]).filter(x => x[1]);
    if (!v.length) {
      UI.toast('Chưa nhập số tiền nào');
      return;
    }
    const dt = Object.fromEntries([...document.querySelectorAll('[data-dkdt]')].map(i => [i.dataset.dkdt, i.value]));
    sua(() =>
      DK.ghi(
        v.map(([tk, a]) => ({
          tk: KT.acc.has(tk) ? tk : tk.slice(0, 3),
          dt: maDT(dt[tk], tk === '131' ? 'KH' : tk === '331' ? 'NCC' : 'DT'),
          side: DK.HOI.find(h => h[0] === tk)[2],
          st: a,
        })),
      ),
    );
    UI.toast('Đã ghi ' + v.length + ' khoản');
  };
  {
    const r = UI.routes.dm_dk,
      g = r.fn;
    r.fn = function () {
      const h = g.apply(this, arguments),
        n = DK.soat(S().opening).filter(x => x.muc !== 'hoi').length;
      return (
        h +
        '<div class="card row"><div style="flex:1"><b>Soát số dư đầu kỳ</b><div class="muted">' +
        (n ? n + ' chỗ cần sửa hoặc bổ sung' : 'Tìm khoản còn thiếu, giấy tờ chứng minh') +
        '</div></div><button class="btn' +
        (n ? ' pri' : '') +
        '" data-a="go" data-id="dksoat">Mở</button></div>'
      );
    };
  }

  /* ================= AI KÝ ================= */
  UI.route('aiky', 'Ai ký chứng từ', 'Hệ thống', false, () => {
    const c = co(),
      x = KY.xet(),
      n = KY.sieuNho(),
      o = (k, t) => '<label class="f">' + t + '<input data-c="kyten" data-k="' + k + '" value="' + E(c[k] || '') + '"></label>';
    return (
      dau('Ai ký chứng từ', 'Khai một lần, tên in sẵn trên mọi phiếu, sổ, báo cáo.') +
      '<div class="card"><label class="f" style="max-width:420px">Loại hình doanh nghiệp<select data-c="kyten" data-k="loaiDN">' +
      KY.LOAI.map(l => '<option value="' + l[0] + '"' + ((c.loaiDN || '') === l[0] ? ' selected' : '') + '>' + l[1] + '</option>').join(
        '',
      ) +
      '</select></label><div class="notice ' +
      { duoc: 'ok', khong: 'bad', hoi: 'warn' }[x.kq] +
      '" style="margin-top:10px"><b>Giám đốc tự làm kế toán?</b> ' +
      E(x.vi) +
      (x.nhac ? ' ' + E(x.nhac) : '') +
      '</div>' +
      (x.nhac
        ? '<p class="muted">Bộ Tài chính từng trả lời một công ty cùng loại hình theo hướng chặt hơn: chủ công ty được làm kế toán nhưng không kiêm kế toán trưởng (hỏi đáp số 103350). Muốn chắc chắn thì hỏi bằng văn bản cơ quan thuế quản lý.</p>'
        : '') +
      '<p class="muted">Đang tính: ' +
      n.nld +
      ' người đóng BHXH, doanh thu ' +
      F(n.dt) +
      ', nguồn vốn ' +
      F(n.nv) +
      '. Căn cứ: Luật Kế toán Điều 52, Nghị định 174/2016 Điều 19, Thông tư 58/2026 Điều 3.</p></div>' +
      '<div class="card"><h2>Người ký</h2><label class="chk25"><input type="checkbox" data-c="kykiem"' +
      (KY.kiem() ? ' checked' : '') +
      '> Công ty chỉ có giám đốc, kiêm phụ trách kế toán và giữ quỹ</label><div class="form">' +
      o('giamDoc', 'Giám đốc, người đại diện') +
      (KY.kiem() ? '' : o('ktt', 'Kế toán trưởng hoặc phụ trách kế toán') + o('nguoiLap', 'Người lập') + o('thuQuy', 'Thủ quỹ')) +
      '</div>' +
      (KY.kiem()
        ? '<p class="muted">Tên giám đốc in ở cả ô phụ trách kế toán, người lập, thủ quỹ. Ô “Kế toán trưởng” đổi thành “Phụ trách kế toán”. Bạn ký đủ từng ô.</p>'
        : '') +
      '</div>' +
      '<h2 class="t25">Từng chứng từ</h2><div class="card flat"><div class="tw"><table class="t doc26"><thead><tr><th>Chứng từ</th><th>Các chỗ ký</th><th>Khi một người kiêm hết</th></tr></thead><tbody>' +
      KY.BANG.map(r => '<tr><td><b>' + E(r[0]) + '</b></td><td>' + E(r[1]) + '</td><td>' + E(r[2]) + '</td></tr>').join('') +
      '</tbody></table></div></div><div class="card"><h2>Quy tắc khi ký</h2><ul>' +
      KY.LUAT.map(t => '<li>' + E(t) + '</li>').join('') +
      '</ul></div>'
    );
  });
  const dongTen = () => {
    const c = co();
    if (KY.kiem())
      ['ktt', 'nguoiLap', 'thuQuy'].forEach(k => {
        c[k] = c.giamDoc;
      });
  };
  UI.chg.kyten = KT.lop(el =>
    sua(() => {
      co()[el.dataset.k] = el.value.trim();
      dongTen();
    }),
  );
  UI.chg.kykiem = KT.lop(el =>
    sua(() => {
      co().kiemNhiem = el.checked ? '1' : '';
      dongTen();
    }),
  );
  UI.locIn.push(KY.chucDanh);
  UI.locPhieu.push(h => {
    const n = KY.ghiChu(),
      x = KY.chucDanh(h);
    return n ? x.replace(/<\/div>\s*$/, n + '</div>') : x;
  });

  /* ================= GIẤY TỜ CHỨNG MINH ================= */
  /** số liệu điền sẵn vào mẫu, theo nơi đang mở mẫu. Tên có dấu hai chấm thì phần sau là tham số; các phần khác thêm nguồn của mình vào đây.
    Không khớp nguồn nào thì d là khóa chứng từ trong sổ */
  const NGUON = (UI.nguonMau = {
    wz: () => duNhap(),
    'kk:': (k, ngay) => duKK(k, ngay),
    dk: () => ({
      ng: D.addDays(co().fyStart || '2026-01-01', -1),
      kk: {
        so: S()
          .opening.filter(o => /^111/.test(o.tk))
          .reduce((s, o) => s + num(o.no) - num(o.co), 0),
      },
    }),
  });
  UI.duMau = (k, d) => {
    d = String(d || '');
    const n = Object.keys(NGUON).find(x => (x.endsWith(':') ? d.startsWith(x) : d === x));
    if (n) return NGUON[n](k, d.slice(n.length));
    const r = d && dong(d);
    return r ? MAU.tu(r) : {};
  };
  /** in mẫu ngay lúc đang nhập, lấy số liệu từ ô đang điền */
  const duNhap = () => {
    try {
      const v = UI.wzVals(),
        ls = KT.tplBuild(UI.wz.t.id, Object.assign({}, v, { ng: v.ng || D.today() })).map(l =>
          Object.assign({ amt: num(l.st), src: l }, l),
        );
      return Object.assign(
        MAU.tu({ lines: ls, date: v.ng, dg: v.dg, tot: ls.reduce((s, l) => s + l.amt, 0), hd: v.hd || '', pt: v.dt || '' }),
        v.noi ? { noi: v.noi, di: v.di, ve: v.ve, phu: num(v.phu) } : {},
      );
    } catch (e) {
      return {};
    }
  };
  const dong = id => {
    const ng = id.slice(id.lastIndexOf('|') + 1);
    return KT.rep.dangKy(ng, ng).rows.find(r => r.id === id);
  };
  UI.act.phieuin = el => {
    const id = el.dataset.d,
      i = id.lastIndexOf('|'),
      v = KT.compute().vouchers.find(x => x.key === id.slice(0, i) && x.date === id.slice(i + 1));
    if (v)
      xem(
        UI.VFORMS[UI.voucherKind(v)][1] + ' ' + v.key,
        UI.voucherHtml(v, UI.voucherKind(v)),
        v.key,
        0,
        UI.lech36(KT.du.xet(MAU.tu(dong(id))), () => UI.act.phieuin(el)),
      );
  };
  /** chứng từ trả lương thì mở bảng lương của tháng ghi trong diễn giải, không theo ngày chuyển tiền */
  const thangLuong = id => {
    const l = S().journal.find(q => /334/.test(q.no + '|' + q.co) && KT.vdk(q.ct, q.ng) === id);
    return l ? KT.lg.thangCua(l) : id.slice(id.lastIndexOf('|') + 1).slice(0, 7);
  };
  const nutGiay = (t, id) => {
    const x = KT.nguon(t);
    const nut = k =>
      k === 'L:phieu'
        ? '<button class="btn sm" data-a="phieuluong" data-m="' + thangLuong(id) + '">Xem, in phiếu lương</button>'
        : k === 'P'
          ? '<button class="btn sm" data-a="phieuin" data-d="' + E(id) + '">In phiếu</button>'
          : k.startsWith('L:')
            ? '<button class="btn sm" data-a="luongin" data-k="' +
              k.slice(2) +
              '" data-d="' +
              E(id) +
              '" data-ym="' +
              thangLuong(id) +
              '">In ' +
              E(UI.html6.DOC[k.slice(2)].name.toLowerCase()) +
              '</button>'
            : k.startsWith('R:')
              ? den(k.slice(2), 'Mở ' + (UI.routes[k.slice(2)] || {}).t)
              : nutMau(k, id, 'Soạn: ' + MAU.M[k].t.charAt(0).toLowerCase() + MAU.M[k].t.slice(1), t);
    return (
      x.mau.map(nut).join(' ') +
      (x.n === 'nb' ? '' : ' <button class="btn sm" data-a="hsnhan" data-d="' + E(id) + '" data-t="' + E(t) + '">Ghi đã nhận</button>')
    );
  };
  UI.nutGiay27 = nutGiay;
  UI.act.luongin = el => {
    const { k, ym, d } = el.dataset;
    xem(
      UI.html6.DOC[k].name,
      KY.chucDanh(UI.html6.doc(k, ym)),
      'luong-' + k + '-' + ym,
      1,
      UI.lech36(KT.du.luong(ym, d), () => UI.act.luongin(el)),
    );
  };
  const gt = () => (UI.sub.gt = UI.sub.gt || { tab: 'thieu', q: '' });
  UI.act.gttab = el => {
    gt().tab = el.dataset.k;
    gt().mo = '';
    UI.render();
  };
  UI.chg.gtq = el => {
    gt().q = el.value;
    const p = el.selectionStart;
    UI.render();
    const i = $('#gtq');
    if (i) {
      i.focus();
      i.setSelectionRange(p, p);
    }
  };
  UI.act.gtmo = el => {
    gt().mo = gt().mo === el.dataset.d ? '' : el.dataset.d;
    UI.render();
  };
  UI.chg.gtco = el => sua(() => GT.co(el.dataset.d, el.dataset.t, el.checked));
  UI.act.gtdu = el =>
    sua(() => {
      GT.co(el.dataset.d, '', true);
      gt().mo = '';
    });
  UI.act.gtloai = el => {
    let n = 0;
    sua(() => {
      n = GT.loai(el.dataset.d);
    });
    UI.toast(n ? 'Đã loại ' + n + ' dòng khỏi chi phí được trừ. Tờ khai TNDN tự cộng lại.' : 'Chứng từ này không có dòng chi phí');
  };
  UI.route('giayto26', 'Giấy tờ chứng minh', 'Kiểm tra', false, () => {
    const o = gt(),
      y = nam(),
      treo = KT.hs.treo().length,
      tabs = [
        ['thieu', 'Còn thiếu'],
        ['so', 'Sổ quản lý giấy tờ' + (treo ? ' (' + treo + ')' : '')],
        ['mau', 'Mẫu nội bộ'],
        ['loai', 'Các loại chứng từ'],
        ['tra', 'Tra theo tài khoản, tình huống'],
      ];
    return (
      dau('Giấy tờ chứng minh', '') +
      '<div class="tabs">' +
      tabs
        .map(t => '<button class="' + (o.tab === t[0] ? 'on' : '') + '" data-a="gttab" data-k="' + t[0] + '">' + t[1] + '</button>')
        .join('') +
      '</div>' +
      (o.tab === 'thieu' ? UI.dangLoc31('giayto26', 'Cả năm ' + y) : o.tab === 'so' ? UI.dangLoc31('giayto26', 'Mọi thời gian') : '') +
      { thieu: tabThieu, loai: UI.tabLoai29, so: UI.tabSo27, tra: tabTra, mau: tabMau }[o.tab](o, y)
    );
  });
  const tabThieu = (o, y) => {
    const [a, b, ky] = UI.kyGiay31(y),
      T = GT.tom(a, b);
    if (!T.tongSo) return '<div class="notice">' + E(ky) + ' chưa có chứng từ nào trong sổ.</div>';
    if (!T.n) return '<div class="notice ok">Cả ' + T.tongSo + ' chứng từ (' + E(ky) + ') đã đánh dấu đủ giấy tờ bắt buộc.</div>';
    const nh = t => (KT.nguon(t.t).n === 'bn' ? 'bn' : 'nb'),
      dem = k => T.ds.reduce((q, r) => q + r.thieu.filter(t => !k || nh(t) === k).length, 0),
      chon = [
        ['', 'Tất cả'],
        ['nb', 'Công ty tự lập hoặc ký'],
        ['bn', 'Phải xin bên ngoài'],
      ];
    const ds = T.ds
        .filter(r => !o.ng || r.thieu.some(t => nh(t) === o.ng))
        .sort((p, q) => q.cp + q.vatV - (p.cp + p.vatV) || q.tot - p.tot),
      n = Math.min(ds.length, 120);
    return (
      '<div class="grid g3"><div class="kpi"><span>Chứng từ thiếu giấy</span><b>' +
      T.n +
      ' / ' +
      T.tongSo +
      '</b></div><div class="kpi"><span>Chi phí có thể bị loại</span><b>' +
      F(T.cp) +
      '</b></div><div class="kpi"><span>Thuế có thể phải nộp thêm</span><b>' +
      F(T.tndn + T.vat) +
      '</b><div class="s">TNDN ' +
      F(T.tndn) +
      ', GTGT ' +
      F(T.vat) +
      '. Chưa kể tiền chậm nộp</div></div></div><p class="muted">Xếp theo số tiền. Bấm một dòng để đánh dấu giấy đã có, soạn mẫu, hoặc loại khỏi chi phí được trừ. Giấy lập sau thì ghi đúng ngày lập thật và ghi rõ là lập bổ sung.</p><div class="tabs">' +
      chon
        .map(
          c =>
            '<button class="' +
            ((o.ng || '') === c[0] ? 'on' : '') +
            '" data-a="gtng" data-k="' +
            c[0] +
            '">' +
            c[1] +
            ' (' +
            f(dem(c[0])) +
            ')</button>',
        )
        .join('') +
      '</div><div class="card flat"><div class="tw"><table class="t"><thead><tr><th>Ngày</th><th>Số CT</th><th>Diễn giải</th><th>Định khoản</th><th class="r">Số tiền</th><th>Còn thiếu</th></tr></thead><tbody>' +
      ds
        .slice(0, n)
        .map(
          r =>
            '<tr class="ck' +
            (o.mo === r.id ? ' sel' : '') +
            '" data-a="gtmo" data-d="' +
            E(r.id) +
            '"><td class="nw">' +
            D.fmt(r.date) +
            '</td><td class="nw">' +
            E(r.key) +
            '</td><td>' +
            E(r.dg) +
            '</td><td class="nw small">' +
            r.lines
              .slice(0, 3)
              .map(l => E(l.no + '/' + l.co))
              .join('<br>') +
            '</td><td class="r">' +
            f(r.tot) +
            '</td><td class="nw">' +
            [
              ['nb', ' nội bộ'],
              ['bn', ' bên ngoài'],
            ]
              .map(k => [r.thieu.filter(t => nh(t) === k[0]).length, k[1]])
              .filter(x => x[0])
              .map(x => x.join(''))
              .join(', ') +
            '</td></tr>' +
            (o.mo === r.id ? '<tr class="chitiet26"><td colspan="6">' + chiTiet(r) + '</td></tr>' : ''),
        )
        .join('') +
      '</tbody></table></div></div>' +
      (ds.length > n ? '<p class="muted">Đang hiện ' + n + ' dòng có số tiền lớn nhất trong ' + ds.length + ' dòng.</p>' : '')
    );
  };
  const chiTiet = r =>
    ['ct', 'hs']
      .map(lop => [lop, r.kem.filter(k => KT.ct.lop(k.t) === lop)])
      .filter(x => x[1].length)
      .map(
        ([lop, kem]) =>
          '<h3 class="lop29">' +
          (lop === 'ct' ? 'Chứng từ <span class="muted">để ghi sổ</span>' : 'Hồ sơ <span class="muted">để giải trình</span>') +
          '</h3><div class="gt26">' +
          kem
            .map(k => {
              const w = KT.nguon(k.t),
                da = KT.hs.ds().filter(h => h.ct === r.id && h.gt === k.t && h.tt !== 'huy');
              return (
                '<div class="g26"><label><input type="checkbox" data-c="gtco" data-d="' +
                E(r.id) +
                '" data-t="' +
                E(k.t) +
                '"' +
                (k.ok ? ' checked' : '') +
                '> <span>' +
                KT.nvPill(k.t) +
                ' ' +
                E(k.t) +
                '</span></label><span class="muted small">' +
                (k.r ? 'Bắt buộc' : 'Nên có') +
                '. ' +
                E(w.noi) +
                '</span><span class="nut27">' +
                (da.length
                  ? da
                      .map(
                        h =>
                          '<button class="btn sm" data-a="hsmo" data-id="' +
                          h.id +
                          '">' +
                          E(h.so || h.ten) +
                          ': ' +
                          KT.hs.TT[h.tt][0].toLowerCase() +
                          '</button>',
                      )
                      .join(' ')
                  : nutGiay(k.t, r.id)) +
                '</span></div>'
              );
            })
            .join('') +
          '</div>',
      )
      .join('') +
    '<div class="row" style="margin-top:8px"><button class="btn sm pri" data-a="gtdu" data-d="' +
    E(r.id) +
    '">Đã có đủ</button>' +
    (r.lines.some(l => /^(6|811)/.test(l.no))
      ? '<button class="btn sm" data-a="gtloai" data-d="' + E(r.id) + '">Không xin được, loại khỏi chi phí được trừ</button>'
      : '') +
    '</div>';
  UI.act.gtng = el => {
    gt().ng = el.dataset.k;
    UI.render();
  };
  const tabTra = o => {
    const q = nz(o.q),
      so = /^\d{3,5}(\s*[\/ ,-]\s*\d{3,5})?$/.test(o.q.trim()) ? o.q.trim().split(/[^\d]+/) : null,
      ds = KT.SODO.filter(s => s.kind).filter((s, i, a) => a.findIndex(z => z.kind === s.kind) === i);
    const hop = s => {
      if (!o.q.trim())
        return /^x_(dv_don_hang|tiep_khach|cong_tac|giam_gia|ck_thuong_mai|hang_tra_lai|bu_hang|den_hang|mat_hang|hu_hang|ncc_bu|quy_khen|quy_thien_tai|tien_gui_ky_han)$/.test(
          s.kind,
        );
      if (so) {
        const co1 = (t, v) =>
          t.split(/[\/,(]/).some(p => {
            const m = p.match(/\d{3,5}/);
            return (m && (m[0].startsWith(v) || v.startsWith(m[0]))) || (/\$/.test(p) && /^11/.test(v));
          });
        return s.steps.some(b => (so.length > 1 ? co1(b[0], so[0]) && co1(b[1], so[1]) : co1(b[0], so[0]) || co1(b[1], so[0])));
      }
      return nz(s.name + ' ' + s.note).includes(q) || (s.kw && s.kw.test(q));
    };
    const kq = ds.filter(hop);
    return (
      '<div class="row" style="margin:10px 0"><input id="gtq" type="search" data-i="gtq" value="' +
      E(o.q) +
      '" placeholder="Gõ tài khoản (642/331) hoặc chuyện xảy ra (tiếp khách, đền hàng)" aria-label="Tra giấy tờ" style="width:min(520px,100%)"></div>' +
      (kq.length
        ? kq
            .slice(0, 40)
            .map(
              s =>
                '<section class="card tra26"><h2>' +
                E(s.name) +
                '</h2><div class="hai25"><div><h3>Định khoản</h3><table class="t"><tbody>' +
                s.steps
                  .map(
                    b =>
                      '<tr><td class="nw">Nợ ' +
                      E(b[0].replace(/\$/g, '111, 112')) +
                      '</td><td class="nw">Có ' +
                      E(b[1].replace(/\$/g, '111, 112')) +
                      '</td><td class="muted">' +
                      E(b[2] || '') +
                      '</td></tr>',
                  )
                  .join('') +
                '</tbody></table></div><div><h3>Giấy tờ</h3><ul class="gl26">' +
                KT.nvDocs(s.kind)
                  .map(
                    d =>
                      '<li class="' +
                      (d.r ? 'bb' : '') +
                      '">' +
                      KT.nvPill(d.t) +
                      ' ' +
                      E(d.t) +
                      (d.r ? '' : ' <span class="muted">(nên có)</span>') +
                      ' ' +
                      KT.nguon(d.t)
                        .mau.filter(k => MAU.M[k])
                        .map(k => nutMau(k, '', MAU.M[k].t))
                        .join(' ') +
                      '</li>',
                  )
                  .join('') +
                '</ul></div></div>' +
                (s.note ? '<p>' + E(s.note) + '</p>' : '') +
                (s.tpl && KT.tpl(s.tpl) ? den('t:' + s.tpl, 'Ghi việc này') : '') +
                '</section>',
            )
            .join('')
        : '<div class="notice">Không thấy tình huống khớp. Thử từ ngắn hơn, hoặc gõ số tài khoản.</div>')
    );
  };
  /* mẫu làm sẵn ở màn khác, cộng vào cho đủ 33 mẫu của Phụ lục I Thông tư 99 */
  const NOI_KHAC = [
    ['Thu, chi', 'Phiếu thu', '01-TT', 'mauct'],
    ['Thu, chi', 'Phiếu chi', '02-TT', 'mauct'],
    ['Kho, hàng hóa', 'Phiếu nhập kho', '01-VT', 'mauct'],
    ['Kho, hàng hóa', 'Phiếu xuất kho', '02-VT', 'mauct'],
    ['Người lao động', 'Bảng thanh toán tiền lương', '01-LĐTL', 'chungtuluong'],
    ['Người lao động', 'Bảng thanh toán tiền thưởng', '02-LĐTL', 'chungtuluong'],
    ['Người lao động', 'Bảng thanh toán tiền làm thêm giờ', '03-LĐTL', 'chungtuluong'],
    ['Người lao động', 'Bảng kê trích nộp các khoản theo lương', '07-LĐTL', 'chungtuluong'],
    ['Người lao động', 'Bảng phân bổ tiền lương', '08-LĐTL', 'chungtuluong'],
    ['Người lao động', 'Bảng chấm công', '', 'chamcong'],
    ['Người lao động', 'Phiếu lương', '', 'chungtuluong'],
  ];
  UI.NOI_KHAC27 = NOI_KHAC;
  const tabMau = () => {
    const g = {};
    Object.keys(MAU.M).forEach(k =>
      (g[MAU.M[k].nhom] = g[MAU.M[k].nhom] || []).push([MAU.M[k].t, MAU.M[k].so || '', 'data-a="mauin" data-k="' + k + '"']),
    );
    NOI_KHAC.forEach(x => (g[x[0]] = g[x[0]] || []).push([x[1], x[2], 'data-a="go" data-id="' + x[3] + '"']));
    const n = Object.values(g).reduce((s, a) => s + a.length, 0),
      xep = (a, b) => (a[1] ? 0 : 1) - (b[1] ? 0 : 1) || (a[1] < b[1] ? -1 : 1);
    return (
      '<p class="muted" style="margin:10px 0">' +
      n +
      ' mẫu. Mẫu có số là mẫu theo Phụ lục I Thông tư 99. Mẫu không số do công ty thiết kế thêm, phải ghi trong Quy chế hạch toán kế toán. ' +
      nutMau('qc_hach_toan', '', 'Soạn quy chế') +
      '</p><div class="ghi25">' +
      Object.keys(g)
        .map(
          q =>
            '<section><h2>' +
            E(q) +
            '</h2>' +
            g[q]
              .sort(xep)
              .map(x => '<button ' + x[2] + '>' + E(x[0]) + (x[1] ? ' <span class="muted small">' + x[1] + '</span>' : '') + '</button>')
              .join('') +
            '</section>',
        )
        .join('') +
      '</div>'
    );
  };

  /* ================= CHẤM CÔNG ================= */
  const thang = () => UI.P().to.slice(0, 7),
    cc = () => (UI.sub.cc = UI.sub.cc || { but: 'P' });
  UI.act.ccbut = el => {
    cc().but = el.dataset.k;
    UI.render();
  };
  UI.act.ccd = el => sua(() => CC.dat(el.dataset.e, el.dataset.d, cc().but === '*' ? '' : cc().but));
  UI.act.ccle = el =>
    sua(() => {
      const d = el.dataset.d,
        L = (co().le = co().le || {}),
        le = CC.le(+d.slice(0, 4))[d];
      L[d] = le ? 0 : 1;
      CC.apThang(d.slice(0, 7));
    });
  UI.chg.cctuan = el =>
    sua(() => {
      co().nghiTuan = el.value;
      const ym = thang(),
        p = (S().payroll[ym] = S().payroll[ym] || { rows: {} });
      p.std = CC.chuan(ym);
      CC.apThang(ym);
    });
  UI.act.ccxac = () =>
    sua(() => {
      const ym = thang(),
        p = (S().payroll[ym] = S().payroll[ym] || { rows: {} });
      p.std = CC.chuan(ym);
      S()
        .employees.filter(e => H.activeIn(e, ym))
        .forEach(e => {
          const r = (p.rows[e.code] = p.rows[e.code] || {});
          r.cc = r.cc || {};
          CC.ap(e.code, ym);
        });
    });
  UI.act.ccot = el => {
    const ym = thang(),
      e = S().employees.find(x => x.code === el.dataset.e),
      r = ((S().payroll[ym] || {}).rows || {})[e.code] || {};
    UI.modal(
      'Làm thêm giờ: ' + e.name,
      ((r.lt || []).length
        ? '<table class="t"><tbody>' +
          r.lt
            .map(
              (x, i) =>
                '<tr><td>' +
                D.fmt(x.d) +
                '</td><td>' +
                E(x.tu + ' đến ' + x.den) +
                '</td><td>' +
                E(x.vi || '') +
                '</td><td><button class="btn sm" data-a="ccotxoa" data-e="' +
                E(e.code) +
                '" data-i="' +
                i +
                '">Xóa</button></td></tr>',
            )
            .join('') +
          '</tbody></table>'
        : '') +
        '<div class="form"><label class="f">Ngày<input id="ot_d" placeholder="dd/mm/yyyy" value="' +
        D.fmt(ym + '-01').replace(/^01/, '') +
        '"></label><label class="f">Từ giờ<input id="ot_a" placeholder="18:00"></label><label class="f">Đến giờ<input id="ot_b" placeholder="21:30"></label><label class="f">Công việc<input id="ot_v"></label></div><p class="muted">Giờ từ 22:00 đến 6:00 tự tính mức ban đêm. Ngày nghỉ, ngày lễ tự nhận theo lịch.</p>',
      '<button class="btn" data-a="close">Đóng</button><button class="btn pri" data-a="ccotthem" data-e="' + E(e.code) + '">Thêm</button>',
    );
  };
  UI.act.ccotthem = el => {
    const ym = thang(),
      d = D.parse($('#ot_d').value),
      a = $('#ot_a').value,
      b = $('#ot_b').value,
      q = CC.tachGio(a, b);
    if (!d || d.slice(0, 7) !== ym) {
      UI.toast('Ngày phải nằm trong tháng ' + ym.slice(5) + '/' + ym.slice(0, 4));
      return;
    }
    if (!q) {
      UI.toast('Giờ ghi dạng 18:00');
      return;
    }
    const vi = $('#ot_v').value;
    UI.closeModal();
    sua(() => {
      const p = (S().payroll[ym] = S().payroll[ym] || { rows: {}, std: CC.chuan(ym) }),
        r = (p.rows[el.dataset.e] = p.rows[el.dataset.e] || {});
      (r.lt = r.lt || []).push({ d, tu: a, den: b, vi });
      CC.ap(el.dataset.e, ym);
    });
  };
  UI.act.ccotxoa = el => {
    UI.closeModal();
    const ym = thang();
    sua(() => {
      S().payroll[ym].rows[el.dataset.e].lt.splice(+el.dataset.i, 1);
      CC.ap(el.dataset.e, ym);
    });
  };
  UI.route('chamcong', 'Chấm công, làm thêm', 'Nhân sự – bảo hiểm', true, () => {
    const ym = thang(),
      y = +ym.slice(0, 4),
      ds = CC.ngay(ym),
      E0 = S().employees.filter(e => H.activeIn(e, ym)),
      but = cc().but,
      L = CC.le(y),
      T7 = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'],
      chua = E0.filter(e => !CC.dung(e.code, ym)).length;
    if (!E0.length)
      return (
        dau('Chấm công, làm thêm', '') +
        '<div class="notice">Chưa có người lao động nào trong tháng ' +
        ym.slice(5) +
        '/' +
        y +
        '. ' +
        den('dm_nv', 'Khai nhân viên') +
        '</div>'
      );
    const R = E0.map(e => [e, CC.tinh(e, ym), CC.phep(e, y)]),
      canh = R.flatMap(([e, o, p]) =>
        o.canh
          .map(t => e.name + ': ' + t)
          .concat(
            p.con < 0 ? [e.name + ': nghỉ phép quá ' + -p.con + ' ngày'] : [],
            CC.otNam(e.code, y) > 200 ? [e.name + ': đã làm thêm ' + f(CC.otNam(e.code, y)) + ' giờ trong năm, mức thường là 200'] : [],
            o.khongBH ? [e.name + ': ' + o.khongTra + ' ngày không hưởng lương công ty, tháng này không đóng bảo hiểm, phải báo giảm'] : [],
          ),
      ),
      bh = R.flatMap(([e]) => CC.bhTra(e, ym).map(x => [e.name].concat(x)));
    return (
      dau(
        'Chấm công tháng ' + ym.slice(5) + '/' + y,
        'Ngày công chuẩn ' + CC.chuan(ym) + '. Mặc định đi làm đủ, chỉ cần đánh dấu ngày khác thường.',
        '<label class="f">Nghỉ tuần<select data-c="cctuan"><option value="CN">Chủ nhật</option><option value="T7CN"' +
          (co().nghiTuan === 'T7CN' ? ' selected' : '') +
          '>Thứ bảy, chủ nhật</option></select></label><button class="btn" data-a="ccin" data-k="cc">In bảng chấm công</button><button class="btn" data-a="ccin" data-k="ot">In bảng làm thêm</button>',
      ) +
      (chua
        ? '<div class="notice warn">' +
          chua +
          ' người chưa chấm công tháng này. <button class="btn sm pri" data-a="ccxac">Xác nhận đi làm đủ theo lịch</button></div>'
        : '') +
      '<div class="card"><h2>Chọn ký hiệu rồi bấm vào ngày</h2><div class="but26">' +
      CC.MA.map(
        m =>
          '<button class="' +
          (but === m[0] ? 'on' : '') +
          '" data-a="ccbut" data-k="' +
          m[0] +
          '" title="' +
          E(m[3] ? 'Giấy tờ: ' + m[3] : '') +
          '"><b>' +
          m[0] +
          '</b> ' +
          E(m[1]) +
          '</button>',
      ).join('') +
      '<button class="' +
      (but === '*' ? 'on' : '') +
      '" data-a="ccbut" data-k="*"><b>↺</b> Trả về theo lịch</button></div><p class="muted">Đánh X vào chủ nhật hoặc ngày lễ là đi làm 8 giờ hôm đó, tính 200% hoặc 300%. Bấm vào số ngày để đổi thành ngày lễ hoặc bỏ lễ.</p></div>' +
      '<div class="card flat"><div class="tw"><table class="t cc26"><thead><tr><th class="ten">Họ tên</th>' +
      ds
        .map(d => {
          const k = CC.loaiNgay(d);
          return (
            '<th class="' +
            k +
            '"><button data-a="ccle" data-d="' +
            d +
            '" title="' +
            E(L[d] || CC.TEN[k]) +
            '">' +
            +d.slice(8) +
            '<i>' +
            T7[new Date(d + 'T00:00:00Z').getUTCDay()] +
            '</i></button></th>'
          );
        })
        .join('') +
      '<th class="r">Công</th><th class="r">Nghỉ KL</th><th class="r">BHXH trả</th><th class="r">Phép còn</th><th class="r">Giờ thêm</th><th class="r">Tiền làm thêm</th><th></th></tr></thead><tbody>' +
      R.map(
        ([e, o, p]) =>
          '<tr><td class="ten"><b>' +
          E(e.name) +
          '</b></td>' +
          ds
            .map(d => {
              const m = CC.ma(e, d),
                k = CC.loaiNgay(d);
              return (
                '<td class="' +
                k +
                '">' +
                (m === '-'
                  ? ''
                  : '<button class="m' +
                    m +
                    '" data-a="ccd" data-e="' +
                    E(e.code) +
                    '" data-d="' +
                    d +
                    '" aria-label="' +
                    E(e.name + ' ngày ' + +d.slice(8) + ' ' + (m || 'nghỉ tuần')) +
                    '">' +
                    (m === 'X' && k === 'thuong' ? '·' : m) +
                    '</button>') +
                '</td>'
              );
            })
            .join('') +
          '<td class="r"><b>' +
          f(o.cong) +
          '</b></td><td class="r">' +
          (o.kl || '') +
          '</td><td class="r">' +
          (o.bh || '') +
          '</td><td class="r">' +
          p.con +
          '</td><td class="r">' +
          (o.gioOT ? KT.fq(o.gioOT) : '') +
          '</td><td class="r">' +
          (o.tienOT ? f(o.tienOT) : '') +
          '</td><td><button class="btn sm" data-a="ccot" data-e="' +
          E(e.code) +
          '">Thêm giờ</button></td></tr>',
      ).join('') +
      '</tbody></table></div></div>' +
      (canh.length ? '<div class="notice warn"><b>Cần xem</b><ul>' + canh.map(t => '<li>' + E(t) + '</li>').join('') + '</ul></div>' : '') +
      (bh.length
        ? '<div class="card"><h2>BHXH chi trả, ước tính</h2><table class="t"><tbody>' +
          bh
            .map(
              x =>
                '<tr><td>' +
                E(x[0]) +
                '</td><td>' +
                E(x[1]) +
                '</td><td class="r"><b>' +
                f(x[2]) +
                '</b></td><td class="muted">' +
                E(x[3]) +
                '</td></tr>',
            )
            .join('') +
          '</tbody></table><p class="muted">Số chính thức theo quyết định của cơ quan BHXH. Người lao động nộp giấy tờ trong 45 ngày, công ty nộp hồ sơ trong 7 ngày làm việc.</p></div>'
        : '') +
      '<div class="row"><span class="muted" style="flex:1">Ngày công, tiền làm thêm, tháng không đóng bảo hiểm đã chuyển sang bảng lương.</span>' +
      nutMau('dong_y_ot', '', 'Soạn thỏa thuận làm thêm') +
      nutMau('don_nghi', '', 'Soạn đơn xin nghỉ') +
      '<button class="btn pri" data-a="go" data-id="luong">Sang bảng lương</button></div>'
    );
  });
  UI.act.ccin = el => {
    const ym = thang(),
      k = el.dataset.k;
    xem(
      k === 'cc' ? 'Bảng chấm công' : 'Bảng chấm công làm thêm giờ',
      KY.chucDanh(UI.html6.doc(k, ym)),
      (k === 'cc' ? 'bang-cham-cong-' : 'bang-lam-them-') + ym,
      1,
    );
  };
  /* bảng in: khi đã chấm từng ngày thì in đủ 31 cột; chưa chấm thì giữ bảng tổng hợp cũ */
  {
    const DOC = UI.html6.DOC,
      cc0 = DOC.cc.build,
      ot0 = DOC.ot.build,
      ky = [
        ['Người chấm công', () => co().nguoiLap],
        ['Phụ trách bộ phận', () => ''],
        ['Giám đốc', () => co().giamDoc],
      ].map(x => x),
      chuKy = () => ky.map(x => [x[0], x[1]()]);
    const co26 = ym => S().employees.some(e => H.activeIn(e, ym) && CC.dung(e.code, ym));
    /* chưa có hồ sơ nhân viên thì in sẵn tên, ngày nghỉ, ngày lễ; ngày làm thật để người chấm công ghi */
    const deCham = ym => {
      const ds = CC.ngay(ym),
        R = KT.lg.bang(ym).rows;
      return {
        rows: R.map((x, i) =>
          [String(i + 1), x.e.name].concat(
            ds.map(d => ({ tuan: 'N', le: 'L', bu: 'L' })[CC.loaiNgay(d)] || ''),
            ['', '', '', '', ''],
          ),
        ),
        cols: ['STT', 'Họ và tên'].concat(
          ds.map(d => String(+d.slice(8))),
          ['Công', 'Phép', 'Không lương', 'BHXH', 'Giờ thêm'],
        ),
        foot: null,
        fs: '8px',
        sig: chuKy(),
        n: R.length,
        note: 'N ngày nghỉ hằng tuần; L nghỉ lễ, tết. Ô trống: người chấm công ghi X khi đi làm, P nghỉ phép, K nghỉ không lương.',
      };
    };
    DOC.cc.build = ym => {
      if (!co26(ym)) return KT.lg.bang(ym).rows.some(x => x.nguon) ? deCham(ym) : cc0(ym);
      const ds = CC.ngay(ym),
        E0 = S().employees.filter(e => H.activeIn(e, ym)),
        dung = new Set();
      const rows = E0.map((e, i) => {
        const o = CC.tinh(e, ym);
        return [String(i + 1), e.name].concat(
          ds.map(d => {
            const m = CC.ma(e, d);
            if (m && m !== '-') dung.add(m);
            return m === '-' ? '' : m;
          }),
          [o.cong, o.phep || '', o.kl || '', o.bh || '', o.gioOT || ''],
        );
      });
      return {
        rows,
        cols: ['STT', 'Họ và tên'].concat(
          ds.map(d => String(+d.slice(8))),
          ['Công', 'Phép', 'Không lương', 'BHXH', 'Giờ thêm'],
        ),
        foot: null,
        fs: '8px',
        sig: chuKy(),
        n: rows.length,
        note:
          'Ký hiệu: ' +
          CC.MA.filter(m => dung.has(m[0]))
            .map(m => m[0] + ' ' + m[1].charAt(0).toLowerCase() + m[1].slice(1))
            .join('; ') +
          '.',
      };
    };
    DOC.cc.land = true;
    DOC.ot.build = ym => {
      if (!co26(ym)) return ot0(ym);
      const rows = [];
      let n = 0;
      S()
        .employees.filter(e => H.activeIn(e, ym))
        .forEach(e => {
          const o = CC.tinh(e, ym);
          o.ot.forEach(x =>
            rows.push([
              String(++n),
              e.name,
              D.fmt(x.d),
              CC.TEN[x.k],
              x.vi,
              x.ngay || '',
              x.hs[0] ? x.hs[0] * 100 + '%' : '',
              x.dem || '',
              x.hs[1] ? Math.round(x.hs[1] * 100) + '%' : '',
              KT.rnd(o.gio),
              x.tien,
              '',
            ]),
          );
        });
      return {
        rows,
        cols: [
          'STT',
          'Họ và tên',
          'Ngày',
          'Loại ngày',
          'Nội dung',
          'Giờ ngày',
          'Mức',
          'Giờ đêm',
          'Mức',
          'Lương giờ',
          'Thành tiền',
          'Ký nhận',
        ],
        foot: [
          '',
          'Cộng',
          '',
          '',
          '',
          rows.reduce((s, r) => s + num(r[5]), 0),
          '',
          rows.reduce((s, r) => s + num(r[7]), 0),
          '',
          '',
          rows.reduce((s, r) => s + r[10], 0),
          '',
        ],
        sig: chuKy(),
        n: rows.length,
        note: 'Mức trả theo Bộ luật Lao động Điều 98. Lương giờ bằng lương và phụ cấp lương chia ngày công chuẩn, chia 8.',
      };
    };
    DOC.ot.land = true;
  }
  {
    const r = UI.routes.luong,
      g = r.fn;
    r.fn = function () {
      const h = g.apply(this, arguments),
        ym = thang(),
        n = S().employees.filter(e => H.activeIn(e, ym) && !CC.dung(e.code, ym)).length;
      return (
        h +
        '<div class="card row"><div style="flex:1"><b>Chấm công từng ngày</b><div class="muted">' +
        (n
          ? n + ' người chưa chấm. Chấm xong thì ngày công, tiền làm thêm tự điền vào bảng lương'
          : 'Ngày công, tiền làm thêm đang lấy từ bảng chấm công') +
        '</div></div><button class="btn" data-a="go" data-id="chamcong">Mở bảng chấm công</button><button class="btn" data-a="go" data-id="thld">Tình huống nghỉ, bảo hiểm</button></div>'
      );
    };
  }
  UI.route('thld', 'Tình huống nghỉ, bảo hiểm', 'Nhân sự – bảo hiểm', false, () => {
    const g = [...new Set(CC.TH.map(x => x[0]))];
    return (
      dau(
        'Tình huống nghỉ, làm thêm, bảo hiểm',
        'Ai trả lương, có đóng bảo hiểm không, cần giấy gì, ghi sổ ra sao.',
        '<button class="btn pri" data-a="go" data-id="chamcong">Mở bảng chấm công</button>',
      ) +
      (b =>
        '<div class="card"><label class="f" style="max-width:420px">Giám đốc ' +
        E(co().giamDoc || '') +
        ' có nhận lương không?<select data-c="kyten" data-k="gdLuong">' +
        KY.GD.map(l => '<option value="' + l[0] + '"' + ((co().gdLuong || '') === l[0] ? ' selected' : '') + '>' + l[1] + '</option>').join(
          '',
        ) +
        '</select></label><p style="margin:10px 0 0">' +
        vien(b.kq, b.ct) +
        ' ' +
        E(b.vi) +
        '</p></div>')(KY.bhGiamDoc()) +
      g
        .map(
          n =>
            '<h2 class="t25">' +
            E(n) +
            '</h2><div class="card flat"><div class="tw"><table class="t doc26"><thead><tr><th>Tình huống</th><th>Công ty trả lương</th><th>Bảo hiểm tháng đó</th><th>Thuế TNCN</th><th>Giấy tờ</th><th>Ghi sổ</th><th>Chấm công</th></tr></thead><tbody>' +
            CC.TH.filter(x => x[0] === n)
              .map(
                x =>
                  '<tr><td><b>' +
                  E(x[1]) +
                  '</b></td>' +
                  [2, 3, 4, 5, 6].map(i => '<td>' + E(x[i]) + '</td>').join('') +
                  '<td class="c">' +
                  E(x[7]) +
                  '</td></tr>',
              )
              .join('') +
            '</tbody></table></div></div>',
        )
        .join('') +
      '<p class="muted">Căn cứ: Bộ luật Lao động 2019, Luật Bảo hiểm xã hội 2024, Nghị định 158/2025, Luật Dân số 2025 (sinh con thứ hai), Nghị quyết 28/2026/QH16 (ngày 24/11). Thỏa ước hoặc hợp đồng ghi mức cao hơn thì theo mức cao hơn.</p>'
    );
  });

  /* ================= KIỂM KÊ ĐỊNH KỲ ================= */
  const kk = () => {
    const o = (UI.sub.kk = UI.sub.kk || { tab: 'quy' });
    if (!o.d) {
      const m = D.today().slice(0, 7),
        l = (KT.compute().last || D.today()).slice(0, 7);
      o.d = D.eom(l < m ? l : D.eom(m) <= D.today() ? m : D.addMonths(m, -1));
    }
    return o;
  };
  const duKK = (k, d) =>
    k === 'kk_quy'
      ? (q => ({ ng: d, kk: { dem: KK.dl(d).quy, tong: q.dem, so: q.so, lech: q.lech } }))(KK.quy(d))
      : k === 'kk_hang'
        ? { ng: d, hang: KK.hang(d) }
        : { ng: d, ts: KK.ts(d).map(t => Object.assign({ con: KK.dl(d).ts[t.ma] }, t)) };
  UI.act.kktab = el => {
    kk().tab = el.dataset.k;
    UI.render();
  };
  UI.chg.kkd = el => {
    const d = D.parse(el.value);
    if (d) kk().d = d;
    UI.render();
  };
  UI.chg.kknhap = el => {
    const o = KK.dl(kk().d)[el.dataset.g];
    if (el.value.trim() === '') delete o[el.dataset.k];
    else o[el.dataset.k] = num(el.value);
    KT.touch(true);
    UI.render();
  };
  UI.chg.kkts = el => {
    const o = KK.dl(kk().d).ts;
    if (el.value === '') delete o[el.dataset.k];
    else o[el.dataset.k] = +el.value;
    KT.touch(true);
    UI.render();
  };
  UI.act.kkdu = el =>
    sua(() => {
      const d = kk().d,
        o = KK.dl(d);
      if (el.dataset.k === 'ts')
        KK.ts(d).forEach(t => {
          if (o.ts[t.ma] == null) o.ts[t.ma] = 1;
        });
      else
        KK.hang(d).forEach(h => {
          if (h.dem == null) o.hang[h.vt] = h.so;
        });
    });
  UI.act.kkghi = el => {
    const d = kk().d,
      k = el.dataset.k;
    if (S().lockedUntil && d <= S().lockedUntil && KK.butToan(d, k).length) {
      UI.toast('Kỳ này đã khóa sổ. Mở khóa hoặc ghi chênh lệch vào kỳ sau');
      return;
    }
    let n = 0;
    sua(() => {
      if (k === 'quy') {
        const q = KK.quy(d);
        KK.vaoSo(d, 'Quỹ tiền mặt', q.so, q.dem, q.lech ? 'Chênh lệch chờ xử lý' : 'Khớp');
      }
      if (k === 'hang') {
        const h = KK.hang(d);
        KK.vaoSo(
          d,
          'Hàng tồn kho',
          h.reduce((s, x) => s + KT.rnd(x.gt), 0),
          h.reduce((s, x) => s + KT.rnd(x.gt) + KT.rnd((x.lech || 0) * x.dg), 0),
          h.some(x => x.lech) ? 'Chênh lệch chờ xử lý' : 'Khớp',
        );
      }
      if (k === 'ts') {
        const t = KK.ts(d),
          con = t.filter(x => KK.dl(d).ts[x.ma] !== 0).length;
        KK.vaoSo(d, 'Tài sản, công cụ', t.length, con, con < t.length ? 'Có tài sản mất' : 'Đủ');
      }
      n = KK.ghi(d, k);
    });
    UI.toast(n ? 'Đã vào sổ kiểm kê, ghi ' + n + ' bút toán chênh lệch' : 'Đã vào sổ kiểm kê, số liệu khớp');
  };
  const oNhap = (g, k, v, w) =>
    '<input class="num" inputmode="decimal" size="' +
    (w || 12) +
    '" data-c="kknhap" data-g="' +
    g +
    '" data-k="' +
    E(k) +
    '" value="' +
    (v == null || v === '' ? '' : KT.fq(num(v))) +
    '" aria-label="Số thực đếm">';
  const lechO = v =>
    v == null
      ? '<span class="muted">chưa kiểm</span>'
      : v
        ? '<b class="neg">' + (v > 0 ? 'Thừa ' : 'Thiếu ') + KT.fq(Math.abs(v)) + '</b>'
        : '<span class="pill ok">Khớp</span>';
  const KKT = {
    quy: d => {
      const q = KK.quy(d),
        o = KK.dl(d).quy;
      return (
        '<div class="hai25"><section class="card"><h2>Đếm tiền theo mệnh giá</h2><table class="t"><tbody>' +
        KK.MENH.map(
          m =>
            '<tr><td>' +
            f(m) +
            '</td><td>' +
            oNhap('quy', m, o[m], 6) +
            ' tờ</td><td class="r">' +
            (o[m] ? f(m * num(o[m])) : '') +
            '</td></tr>',
        ).join('') +
        '</tbody></table></section><section class="card"><h2>So với sổ</h2><table class="t"><tbody><tr><td>Trên sổ quỹ</td><td class="r"><b>' +
        F(q.so) +
        '</b></td></tr><tr><td>Đếm được</td><td class="r"><b>' +
        (q.dem == null ? 'Chưa đếm' : F(q.dem)) +
        '</b></td></tr><tr><td>Chênh lệch</td><td class="r">' +
        lechO(q.lech) +
        '</td></tr></tbody></table><p class="muted">Thiếu thì ghi Nợ 1381 / Có 111, thừa ghi Nợ 111 / Có 3381, chờ quyết định xử lý. Tìm phiếu chưa ghi sổ trước khi ghi chênh lệch.</p></section></div>' +
        chan('quy', d, 'kk_quy', q.dem != null)
      );
    },
    hang: d => {
      const h = KK.hang(d);
      return h.length
        ? '<div class="card flat"><div class="tw"><table class="t"><thead><tr><th>Mã</th><th>Tên hàng</th><th>ĐVT</th><th class="r">Theo sổ</th><th class="r">Thực đếm</th><th class="r">Chênh lệch</th><th class="r">Giá trị lệch</th></tr></thead><tbody>' +
            h
              .map(
                x =>
                  '<tr><td>' +
                  E(x.vt) +
                  '</td><td>' +
                  E(x.ten) +
                  '</td><td>' +
                  E(x.dvt || '') +
                  '</td><td class="r">' +
                  KT.fq(x.so) +
                  '</td><td class="r">' +
                  oNhap('hang', x.vt, x.dem) +
                  '</td><td class="r">' +
                  lechO(x.lech) +
                  '</td><td class="r">' +
                  (x.lech ? f(KT.rnd(x.lech * x.dg)) : '') +
                  '</td></tr>',
              )
              .join('') +
            '</tbody></table></div></div>' +
            chan(
              'hang',
              d,
              'kk_hang',
              h.every(x => x.dem != null),
              '<button class="btn" data-a="kkdu" data-k="hang">Các dòng còn lại đếm đúng như sổ</button>',
            )
        : '<div class="notice">Không có hàng theo mã tại ngày này. Hàng chưa chia mã thì nhập giá trị tồn ở bước Kết chuyển trong kỳ.</div>';
    },
    ts: d => {
      const t = KK.ts(d),
        o = KK.dl(d).ts;
      return t.length
        ? '<div class="card flat"><div class="tw"><table class="t"><thead><tr><th>Mã</th><th>Tên</th><th>Loại</th><th class="r">Nguyên giá</th><th>Kết quả kiểm</th></tr></thead><tbody>' +
            t
              .map(
                x =>
                  '<tr><td>' +
                  E(x.ma) +
                  '</td><td>' +
                  E(x.ten) +
                  '</td><td>' +
                  E(x.loai) +
                  '</td><td class="r">' +
                  F(x.ng) +
                  '</td><td><select data-c="kkts" data-k="' +
                  E(x.ma) +
                  '" aria-label="Kết quả kiểm"><option value="">Chưa kiểm</option><option value="1"' +
                  (o[x.ma] === 1 ? ' selected' : '') +
                  '>Còn, đang dùng</option><option value="2"' +
                  (o[x.ma] === 2 ? ' selected' : '') +
                  '>Còn, đã hư</option><option value="0"' +
                  (o[x.ma] === 0 ? ' selected' : '') +
                  '>Mất</option></select></td></tr>',
              )
              .join('') +
            '</tbody></table></div></div>' +
            (Object.values(o).includes(0)
              ? '<div class="notice warn">Tài sản mất thì ghi giảm bằng mẫu Bán, thanh lý tài sản, kèm quyết định xử lý và phần bồi thường. ' +
                den('t:thanh_ly', 'Ghi giảm') +
                '</div>'
              : '') +
            chan(
              'ts',
              d,
              'kk_ts',
              t.every(x => o[x.ma] != null),
              '<button class="btn" data-a="kkdu" data-k="ts">Các dòng còn lại vẫn còn, đang dùng</button>',
            )
        : '<div class="notice">Chưa khai tài sản, đồ dùng phân bổ nào. ' + den('dm_ts', 'Khai tài sản') + '</div>';
    },
    nh: d => {
      const n = KK.nh(d);
      return (
        (n.length
          ? '<div class="card flat"><div class="tw"><table class="t"><thead><tr><th>Tài khoản</th><th class="r">Theo sổ</th><th class="r">Theo sao kê</th><th class="r">Chênh lệch</th></tr></thead><tbody>' +
            n
              .map(
                x =>
                  '<tr><td>' +
                  E(x.tk + ' ' + KT.acc.name(x.tk)) +
                  '</td><td class="r">' +
                  F(x.so) +
                  '</td><td class="r">' +
                  oNhap('nh', x.tk, x.dem, 16) +
                  '</td><td class="r">' +
                  lechO(x.lech) +
                  '</td></tr>',
              )
              .join('') +
            '</tbody></table></div></div><p class="muted">Lệch thường do phí, lãi chưa ghi hoặc tiền đang chuyển. Không ghi bút toán cho cân: tìm đúng dòng còn thiếu ở màn đối chiếu. ' +
            den('xcheck', 'Đối chiếu từng dòng') +
            '</p>'
          : '<div class="notice">Không có số dư ngân hàng tại ngày này.</div>') +
        '<div class="card row"><div style="flex:1"><b>Công nợ khách hàng, nhà cung cấp</b><div class="muted">In biên bản đối chiếu, gửi từng bên ký xác nhận</div></div>' +
        den('kh', 'Mở đối chiếu công nợ', 'btn') +
        '</div>'
      );
    },
  };
  const chan = (k, d, m, du, them) =>
    '<div class="row">' +
    (them || '') +
    '<span class="sp"></span>' +
    nutMau(m, 'kk:' + d, 'Soạn biên bản').replace('btn sm', 'btn') +
    '<button class="btn pri" data-a="kkghi" data-k="' +
    k +
    '"' +
    (du ? '' : ' disabled title="Kiểm hết các dòng rồi mới ghi"') +
    '>Vào sổ kiểm kê' +
    (k === 'ts' ? '' : ', ghi chênh lệch') +
    '</button></div>';
  UI.route('kiemke26', 'Kiểm kê định kỳ', 'Kiểm tra', false, () => {
    const o = kk(),
      T = [
        ['quy', 'Quỹ tiền mặt', 'Quỹ tiền mặt'],
        ['hang', 'Hàng tồn kho', 'Hàng tồn kho'],
        ['ts', 'Tài sản, đồ dùng', 'Tài sản, công cụ'],
        ['nh', 'Ngân hàng, công nợ', ''],
      ];
    return (
      dau(
        'Kiểm kê định kỳ',
        'Quỹ: cuối mỗi tháng. Hàng, tài sản, công nợ: ít nhất ngày 31/12, trước khi khóa sổ. Thêm khi đổi người giữ, mất, cháy, sáp nhập, giải thể.',
        '<label class="f">Ngày kiểm kê<input data-c="kkd" value="' + D.fmt(o.d) + '" size="11"></label>',
      ) +
      '<div class="tabs">' +
      T.map(
        t =>
          '<button class="' +
          (o.tab === t[0] ? 'on' : '') +
          '" data-a="kktab" data-k="' +
          t[0] +
          '">' +
          t[1] +
          (t[2] && KK.daKiem(o.d, t[2]) ? ' ✓' : '') +
          '</button>',
      ).join('') +
      '</div>' +
      KKT[o.tab](o.d) +
      '<p class="muted" style="margin-top:12px">Các lần kiểm đã làm nằm ở ' +
      den('s:kiemke', 'Sổ kiểm kê') +
      '</p>'
    );
  });

  /* ================= KIỂM SOÁT NỘI BỘ ================= */
  const dongKS = (x, v) =>
    '<tr><td><b>' +
    E(x.t) +
    '</b>' +
    (x.vi ? '<div class="muted small">' + E(x.vi) + '</div>' : '') +
    '</td><td class="nw">' +
    vien(x.kq, NHAN[x.kq]) +
    '</td><td>' +
    E(x.ct || '') +
    '</td><td class="nw">' +
    (x.go ? den(x.go, 'Mở') : '') +
    '</td></tr>';
  const bangKS = R =>
    '<div class="card flat ks26"><div class="tw"><table class="t doc26"><tbody>' + R.map(dongKS).join('') + '</tbody></table></div></div>';
  UI.route('kiemsoat', 'Kiểm soát nội bộ', 'Kiểm tra', false, () => {
    const y = nam(),
      R = KS.chot(y),
      g = [...new Set(R.map(x => x.nhom))],
      d = k => R.filter(x => x.kq === k).length;
    return (
      dau(
        'Kiểm soát nội bộ năm ' + y,
        'Phần mềm tự kiểm từ sổ. Mục “Tự kiểm” thì bạn xác nhận ngoài đời.',
        '<button class="btn" data-a="ksqc">In quy chế kiểm soát nội bộ</button><button class="btn" data-a="ksin">In kết quả tự kiểm</button>',
      ) +
      '<div class="notice ' +
      (d('loi') ? 'bad' : d('can') ? 'warn' : 'ok') +
      '">' +
      (d('loi') || d('can')
        ? [d('loi') ? d('loi') + ' chỗ phải sửa' : '', d('can') ? d('can') + ' chỗ cần xem' : ''].filter(Boolean).join(', ') +
          ' trong ' +
          R.length +
          ' chốt.'
        : 'Không có chốt nào phải sửa.') +
      '</div>' +
      g.map(n => '<h2 class="t25">' + E(n) + '</h2>' + bangKS(R.filter(x => x.nhom === n))).join('')
    );
  });
  UI.act.ksin = () => {
    const y = nam(),
      R = KS.chot(y);
    xem(
      'Kết quả tự kiểm soát',
      to(
        'KẾT QUẢ TỰ KIỂM TRA KẾ TOÁN NĂM ' + y,
        '<table style="width:100%;border-collapse:collapse"><tr>' +
          ['STT', 'Nội dung', 'Kết quả', 'Chi tiết', 'Biện pháp, hạn xử lý']
            .map(t => '<th style="border:1px solid #000;padding:4px">' + t + '</th>')
            .join('') +
          '</tr>' +
          R.map(
            (x, i) =>
              '<tr>' +
              [i + 1, x.t, NHAN[x.kq], x.ct || '', '']
                .map(c => '<td style="border:1px solid #000;padding:4px">' + E(c) + '</td>')
                .join('') +
              '</tr>',
          ).join('') +
          '</table>',
      ),
      'tu-kiem-tra-' + y,
    );
  };
  const to = (t, h) =>
    '<div style="font:14px/1.6 \'Times New Roman\',serif;color:#000;background:#fff;padding:18px"><b>' +
    E(co().name || '') +
    '</b><h2 style="text-align:center;font-size:19px;margin:14px 0">' +
    t +
    '</h2>' +
    h +
    '<div style="display:flex;justify-content:space-around;text-align:center;margin-top:18px"><div><b>Phụ trách kế toán</b><br><i>(Ký, họ tên)</i><br><br><br>' +
    E(co().ktt || '') +
    '</div><div><b>Giám đốc</b><br><i>(Ký, họ tên)</i><br><br><br>' +
    E(co().giamDoc || '') +
    '</div></div></div>';
  /** quy chế mẫu, đổi theo việc công ty có một hay nhiều người */
  UI.act.ksqc = () => {
    const k = KY.kiem(),
      th = f(num(S().legal.tndn.nguongTienMat) || 5e6),
      D0 = [
        [
          'Phân công',
          k
            ? [
                'Giám đốc duyệt chi, phụ trách kế toán và giữ quỹ do công ty chưa có nhân sự riêng.',
                'Bù cho việc kiêm nhiệm: thu chi qua ngân hàng là chính; mỗi tháng đối chiếu toàn bộ sao kê với sổ; kiểm kê cuối năm có người ngoài bộ phận kế toán chứng kiến.',
                'Khi có thêm nhân sự thì tách người giữ quỹ và người ghi sổ.',
              ]
            : [
                'Giám đốc duyệt chi. Kế toán ghi sổ, không giữ tiền. Thủ quỹ giữ tiền, không ghi sổ. Thủ kho giữ hàng, không ghi sổ kho.',
                'Vắng mặt thì ủy quyền bằng văn bản, ghi rõ việc và thời hạn.',
              ],
        ],
        [
          'Thu, chi',
          [
            'Mọi khoản chi có đề nghị, có duyệt của giám đốc trước khi chi.',
            'Khoản từ ' + th + ' phải chuyển khoản. Lương từ mức này cũng chuyển khoản.',
            'Tồn quỹ cuối ngày không quá ' + '.'.repeat(16) + ' đồng, phần vượt nộp ngân hàng.',
            'Tiền khách trả vào tài khoản công ty, không dùng tài khoản cá nhân.',
            'Tạm ứng hoàn trong ' + '.'.repeat(6) + ' ngày sau khi xong việc. Chưa hoàn thì không ứng tiếp.',
          ],
        ],
        [
          'Mua hàng, bán hàng',
          [
            'Mua từ ' + '.'.repeat(14) + ' đồng phải có ít nhất hai báo giá và hợp đồng.',
            'Nhận hàng phải đếm, ký biên bản giao nhận, nhập kho theo số thực nhận.',
            'Bán hàng lập hóa đơn ngay khi giao. Giảm giá, nhận trả hàng phải có biên bản và giám đốc duyệt.',
            'Đền bù, bù hàng cho khách phải có thỏa thuận bằng văn bản.',
          ],
        ],
        [
          'Chứng từ, sổ sách',
          [
            'Chứng từ đánh số liên tục, không bỏ số. Chứng từ sai thì gạch hủy, lưu lại, không xé.',
            'Chưa đủ giấy tờ bắt buộc thì ghi vào danh sách còn thiếu, bổ sung trong ' + '.'.repeat(6) + ' ngày.',
            'Khóa sổ hằng tháng sau khi đối chiếu ngân hàng, quỹ, công nợ, thuế.',
            'Sao lưu dữ liệu mỗi tuần, giữ một bản ngoài máy tính làm việc.',
            'Lưu chứng từ ghi sổ, sổ kế toán, báo cáo tài chính ít nhất 10 năm.',
          ],
        ],
        [
          'Kiểm kê, đối chiếu',
          [
            'Quỹ tiền mặt: cuối mỗi tháng và kiểm bất ngờ ít nhất mỗi quý một lần.',
            'Hàng tồn kho, tài sản, công cụ: ngày 31/12 và khi đổi người giữ.',
            'Công nợ: đối chiếu có xác nhận hai bên ít nhất mỗi năm một lần.',
            'Chênh lệch phải tìm nguyên nhân và có quyết định xử lý, không tự sửa sổ cho khớp.',
          ],
        ],
        [
          'Người lao động',
          [
            'Chấm công hằng ngày, chốt vào ngày làm việc cuối tháng, người lao động được xem.',
            'Làm thêm phải được đồng ý bằng văn bản, không quá 40 giờ một tháng.',
            'Trả lương có phiếu lương ghi rõ lương, làm thêm, các khoản trừ.',
          ],
        ],
      ];
    xem(
      'Quy chế kiểm soát nội bộ',
      to(
        'QUY CHẾ KIỂM SOÁT NỘI BỘ VỀ KẾ TOÁN',
        '<p>Ban hành kèm quyết định số ........ ngày ................ của Giám đốc. Căn cứ Luật Kế toán, Thông tư 99/2025/TT-BTC Điều 3. Bản mẫu: sửa cho đúng cách công ty đang làm trước khi ký.</p>' +
          D0.map(
            (d, i) =>
              '<h3 style="margin:10px 0 4px">Điều ' +
              (i + 1) +
              '. ' +
              d[0] +
              '</h3>' +
              d[1].map((t, j) => '<p style="margin:3px 0">' + (j + 1) + '. ' + t + '</p>').join(''),
          ).join(''),
      ),
      'quy-che-kiem-soat-noi-bo',
    );
  };

  /* ================= HỒ SƠ KHI BỊ KIỂM TRA ================= */
  UI.act.hktab = el => {
    UI.sub.hk = el.dataset.k;
    UI.render();
  };
  const COQUAN = { thue: 'Cơ quan thuế', bh: 'Bảo hiểm, lao động', kt: 'Kiểm toán' };
  UI.route('hosokt', 'Hồ sơ khi bị kiểm tra', 'Kiểm tra', false, () => {
    const y = nam(),
      k = COQUAN[UI.sub.hk] ? UI.sub.hk : 'thue',
      H0 = KS.hoSo(y),
      R = H0[k],
      a = k === 'kt' ? KS.kiemToan(y) : null;
    return (
      dau(
        'Hồ sơ khi bị kiểm tra, năm ' + y,
        'Mục nào phần mềm tính được thì tự báo. Mục “Tự kiểm” là giấy tờ bạn giữ ngoài đời.',
        '<button class="btn" data-a="hkin">In danh mục hồ sơ</button>',
      ) +
      '<div class="tabs">' +
      Object.keys(COQUAN)
        .map(
          q =>
            '<button class="' +
            (q === k ? 'on' : '') +
            '" data-a="hktab" data-k="' +
            q +
            '">' +
            COQUAN[q] +
            (H0[q].some(x => x.kq === 'can' || x.kq === 'loi')
              ? ' (' + H0[q].filter(x => x.kq === 'can' || x.kq === 'loi').length + ')'
              : '') +
            '</button>',
        )
        .join('') +
      '</div>' +
      (a
        ? '<div class="notice ' +
          (a.bat ? 'warn' : 'ok') +
          '"><b>' +
          (a.bat ? 'Thuộc diện phải kiểm toán báo cáo tài chính.' : 'Theo quy mô thì chưa phải kiểm toán bắt buộc.') +
          '</b> Đạt từ hai tiêu chí trở lên là bắt buộc: ' +
          a.m.map(x => E(x[0]) + ' (đang ' + F(x[1]) + ')').join('; ') +
          '. Công ty có vốn nước ngoài, công ty đại chúng, tổ chức tín dụng, bảo hiểm luôn phải kiểm toán.</div>'
        : '') +
      bangKS(R)
    );
  });
  UI.act.hkin = () => {
    const y = nam(),
      k = COQUAN[UI.sub.hk] ? UI.sub.hk : 'thue',
      R = KS.hoSo(y)[k];
    xem(
      'Danh mục hồ sơ',
      to(
        'DANH MỤC HỒ SƠ NĂM ' + y + ': ' + COQUAN[k].toUpperCase(),
        '<table style="width:100%;border-collapse:collapse"><tr>' +
          ['STT', 'Hồ sơ', 'Tình trạng', 'Nơi lưu', 'Người giữ']
            .map(t => '<th style="border:1px solid #000;padding:4px">' + t + '</th>')
            .join('') +
          '</tr>' +
          R.map(
            (x, i) =>
              '<tr>' +
              [i + 1, x.t, (x.kq === 'tay' ? '' : NHAN[x.kq]) + (x.ct ? ' ' + x.ct : ''), '', '']
                .map(c => '<td style="border:1px solid #000;padding:4px">' + E(c) + '</td>')
                .join('') +
              '</tr>',
          ).join('') +
          '</table>',
      ),
      'danh-muc-ho-so-' + y,
    );
  };

  /* ================= GẮN VÀO MENU, TRANG VIỆC, PHÂN HỆ ================= */
  {
    const viec = (k, sau, m) => {
        const v = KT.VIEC.find(x => x[0] === k)[3],
          i = v.indexOf(sau);
        v.splice(i < 0 ? v.length : i + 1, 0, ...m);
      },
      ph = (k, nhom, m) => {
        const p = KT.PH.find(x => x[0] === k)[4],
          g = p.find(x => x[0] === nhom);
        if (g) g[1].push(...m);
        else p.push([nhom, m]);
      },
      buoc = (k, i, b) => KT.CV25[k].s.splice(i, 0, ...b);
    viec('luong', 'r:dm_nv', ['r:chamcong']);
    viec('luong', 'r:bhxh', ['r:thld']);
    viec('chot', 'r:chk', ['r:kiemke26', 'r:kiemsoat']);
    viec('inso', 'r:in', ['r:giayto26', 'r:hosokt']);
    viec('bd', 'r:ht', ['r:aiky']);
    viec('bd', 'r:dm_dk', ['r:dksoat']);
    ph('luong', 'Hằng tháng', ['r:chamcong', 'r:thld']);
    ph('th', 'Kiểm tra, khóa sổ', ['r:kiemke26', 'r:kiemsoat', 'r:hosokt']);
    ph('th', 'Số dư đầu, sổ chung', ['r:dksoat']);
    ph('bc', 'In và lưu trữ', ['r:giayto26', 'r:hosokt']);
    ph('tl', 'Công ty', ['r:aiky']);
    ph('mua', 'Ghi mua', ['t:dv_dh']);
    ph('kho', 'Nhập, xuất', ['t:su_co']);
    ph('tien', 'Thu, chi', ['t:cong_tac']);
    ph('th', 'Nghiệp vụ khác', ['t:quy_pctt']);
    const ym = () => (KT.compute().last || D.today()).slice(0, 7);
    buoc('luong', 1, [
      [
        'Chấm công, làm thêm, nghỉ',
        'r:chamcong',
        () => {
          const n = S().employees.filter(e => H.activeIn(e, ym()) && !CC.dung(e.code, ym())).length;
          return !S().employees.length
            ? ['', '']
            : n
              ? ['can', 'Tháng ' + ym().slice(5) + ' còn ' + n + ' người']
              : ['ok', 'Tháng ' + ym().slice(5) + ' đã chấm'];
        },
      ],
    ]);
    KT.CV25.luong.s.push(['Tra tình huống nghỉ, bảo hiểm', 'r:thld']);
    buoc('chot', 1, [
      [
        'Kiểm kê quỹ, hàng, tài sản',
        'r:kiemke26',
        () => {
          const c = KS.chot(nam()).find(x => x.go === 'kiemke26');
          return [c.kq, c.ct];
        },
      ],
      [
        'Kiểm soát nội bộ',
        'r:kiemsoat',
        () => {
          const R = KS.chot(nam()),
            l = R.filter(x => x.kq === 'loi').length,
            c = R.filter(x => x.kq === 'can').length;
          return l ? ['loi', l + ' chỗ phải sửa'] : c ? ['can', c + ' chỗ cần xem'] : ['ok', 'Ổn'];
        },
      ],
    ]);
    const gi = KT.CV25.inso.s.findIndex(x => x[1] === 'r:ctu');
    KT.CV25.inso.s.splice(gi, 0, [
      'Giấy tờ chứng minh từng khoản',
      'r:giayto26',
      () => {
        const t = GT.tom(...D.yRange(nam()));
        return t.n ? ['can', t.n + ' chứng từ còn thiếu'] : ['ok', 'Đủ'];
      },
    ]);
    KT.CV25.inso.s.push(['Hồ sơ khi thuế, bảo hiểm, kiểm toán làm việc', 'r:hosokt']);
    KT.CV25.bd.s.splice(1, 0, [
      'Ai ký chứng từ',
      'r:aiky',
      () => (co().giamDoc ? ['ok', KY.kiem() ? 'Một người kiêm' : 'Đã khai'] : ['can', 'Chưa khai']),
    ]);
    const di = KT.CV25.bd.s.findIndex(x => x[1] === 'r:dm_dk');
    KT.CV25.bd.s.splice(di + 1, 0, [
      'Soát số dư đầu kỳ',
      'r:dksoat',
      () => {
        const n = DK.soat(S().opening).filter(x => x.muc !== 'hoi').length;
        return n ? ['can', n + ' chỗ cần xem'] : ['', ''];
      },
    ]);
    const gh = (n, x) => KT.GHI25.find(g => g[0] === n)[1].push(...x);
    gh('Mua', [['dv_dh', 'Thuê ngoài làm cho một đơn hàng']]);
    gh('Bán', [['su_co', 'Bù hàng, đổi hàng, đền cho khách']]);
    gh('Kho, sản xuất, tài sản', [['su_co', 'Hàng mất, hư, nhà cung cấp giao thiếu']]);
    gh('Người lao động', [['cong_tac', 'Thanh toán công tác phí']]);
    gh('Tiền ra', [['quy_pctt', 'Nộp quỹ phòng, chống thiên tai']]);
  }
  Object.assign(KT.HD24, {
    dksoat: [
      'Tìm chỗ sai, khoản còn thiếu trong số dư đầu kỳ',
      ['Sửa các ô đỏ, vàng theo đề xuất', 'Trả lời từng khoản hay bị quên', 'In biên bản số dư, kẹp giấy tờ chứng minh'],
    ],
    aiky: [
      'Khai người ký, xem giám đốc có được kiêm kế toán',
      [
        'Chọn loại hình doanh nghiệp',
        'Đánh dấu nếu chỉ có một người, hoặc nhập tên từng người',
        'Xem cột cuối để biết ký từng chứng từ ra sao',
      ],
    ],
    giayto26: [
      'Dòng nào thiếu giấy tờ, lấy ở đâu, in mẫu nào',
      ['Bấm dòng có số tiền lớn nhất', 'Đánh dấu giấy đã có, in mẫu giấy tự lập', 'Không xin được thì loại khỏi chi phí được trừ'],
    ],
    chamcong: [
      'Chấm công từng ngày, tự tính làm thêm và ngày nghỉ',
      ['Chọn ký hiệu, bấm vào ngày khác thường', 'Bấm Thêm giờ để nhập giờ làm thêm', 'In bảng, sang bảng lương'],
    ],
    thld: [
      'Tra cách xử lý khi nghỉ, làm thêm, ốm đau, thai sản',
      ['Tìm tình huống', 'Xem ai trả lương, có đóng bảo hiểm không', 'Chuẩn bị giấy tờ, chấm công theo ký hiệu ở cột cuối'],
    ],
    kiemke26: ['Đếm tiền, hàng, tài sản rồi so với sổ', ['Chọn ngày kiểm kê', 'Nhập số đếm thực tế', 'In biên bản, vào sổ kiểm kê']],
    kiemsoat: [
      'Phần mềm tự kiểm các chốt dễ sai, dễ thất thoát',
      ['Sửa chỗ đỏ trước', 'Xem chỗ vàng', 'In quy chế, sửa cho đúng công ty rồi ký'],
    ],
    hosokt: ['Danh mục hồ sơ cho thuế, bảo hiểm, kiểm toán', ['Chọn cơ quan', 'Mở từng mục còn thiếu', 'In danh mục, ghi nơi lưu']],
  });
  ['dksoat', 'aiky', 'giayto26', 'chamcong', 'thld', 'kiemke26', 'kiemsoat', 'hosokt'].forEach(r => {
    const g = UI.routes[r].fn;
    UI.routes[r].fn = function () {
      return '<div class="v26">' + g.apply(this, arguments) + '</div>';
    };
  });
})(window);
