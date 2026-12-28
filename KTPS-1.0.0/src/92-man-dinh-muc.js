// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== MÀN ĐỊNH MỨC, GIÁ THÀNH: khai định mức, xuất nguyên liệu theo định mức, giá thành từng thành phẩm, so với thực xuất · đuôi 92 =====
   Phần tính ở phần 91 (KT.dm). */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    E = KT.esc,
    DM = KT.dm,
    num = KT.num,
    f = v => KT.f(v, 1),
    q = v => (v ? (+v.toFixed(3)).toLocaleString('vi-VN', { maximumFractionDigits: 3 }) : '–'),
    $ = s => document.querySelector(s);
  const o = () => (UI.sub.dinhmuc = Object.assign({ tab: 'dm', kieu: 'thang' }, UI.sub.dinhmuc)),
    nut = (a, t, c, d) => '<button class="btn' + (c ? ' ' + c : '') + '" data-a="' + a + '"' + (d || '') + '>' + t + '</button>',
    r = x => '<td class="r">' + x + '</td>',
    bang = (dau, than, chan) =>
      '<div class="tw"><table class="t"><thead><tr>' +
      dau.map(h => '<th' + (h[1] ? ' class="r"' : '') + '>' + h[0] + '</th>').join('') +
      '</tr></thead><tbody>' +
      than +
      '</tbody>' +
      (chan ? '<tfoot>' + chan + '</tfoot>' : '') +
      '</table></div>',
    vt = k => KT.S.items.find(x => x.code === k) || { code: k, name: k, unit: '' },
    ten = k => '<b>' + E(vt(k).name) + '</b> <span class="muted small">' + E(k) + '</span>',
    thang = () => UI.P().to.slice(0, 7),
    luu = fn => {
      KT.snapshot();
      const x = fn();
      KT.touch(true);
      UI.render();
      return x;
    };
  /** đọc bảng dán hoặc file Excel rồi trả các dòng */
  const tach = t => {
    const c = t.includes('\t') ? '\t' : t.includes(';') ? ';' : ',';
    return t
      .replace(/\r/g, '')
      .split('\n')
      .map(l => l.split(c).map(x => x.trim()));
  };
  const nhanBang = (tieuDe, goi, viDu, xong) => {
    UI.dan92 = xong;
    UI.modal(
      tieuDe,
      '<p>' +
        goi +
        '</p><p class="small muted">Ví dụ: ' +
        viDu +
        '</p><textarea id="dan92" rows="11" style="width:100%" aria-label="Bảng cần dán"></textarea>',
      nut('file92', 'Chọn file Excel') + nut('dan92ok', 'Nhận bảng này', 'pri'),
      true,
    );
  };
  const nhan = ds => {
    let kq = null;
    for (const rows of ds) if ((kq = UI.dan92(rows))) break;
    if (!kq) return UI.toast('Bảng thiếu cột cần có. Xem lại dòng tiêu đề.');
    UI.closeModal();
    UI.render();
    UI.toast(kq);
  };
  UI.act.dan92ok = () => {
    const t = $('#dan92').value;
    if (t.trim()) nhan([tach(t)]);
  };
  UI.act.file92 = () => {
    const i = document.createElement('input');
    i.type = 'file';
    i.accept = '.xlsx,.xls,.csv,.txt,.tsv';
    i.onchange = async () => {
      const x = i.files[0];
      if (!x) return;
      try {
        const b = await x.arrayBuffer();
        nhan(/\.xlsx?$/i.test(x.name) ? (await KT.tep.doc(x.name, b)).map(s => s.rows) : [tach(new TextDecoder().decode(b))]);
      } catch (e) {
        console.error(e);
        UI.toast('Không đọc được ' + x.name + ': ' + e.message);
      }
    };
    i.click();
  };

  /* ================= 1. ĐỊNH MỨC ================= */
  UI.act.nap92 = () =>
    nhanBang(
      'Đưa bảng định mức vào',
      'Mỗi dòng là một nguyên liệu của một món hoặc thành phẩm. Món nhiều nguyên liệu thì chỉ ghi tên món ở dòng đầu.',
      'Mã món | Tên món | Mã nguyên liệu | Tên nguyên liệu | ĐVT | Số lượng | Hao hụt %',
      rows => {
        KT.snapshot();
        const k = DM.doc(rows);
        if (!k) return '';
        KT.touch(true);
        return (
          'Đã nhận định mức của ' +
          k.mon +
          ' món, thành phẩm' +
          (k.moi ? ', thêm ' + k.moi + ' mặt hàng vào danh mục' : '') +
          (k.bad.length ? '. Bỏ ' + k.bad.length + ' dòng: ' + k.bad.slice(0, 3).join('; ') : '')
        );
      },
    );
  const phan = v => (Math.round(v * 1000) / 10).toLocaleString('vi-VN') + '%',
    NH = Object.keys(DM.NHOM);
  /** thanh cơ cấu giá thành; phần còn lại đến giá bán là lãi gộp */
  const thanh = c => {
    const m = Math.max(c.tong, c.ban) || 1,
      L = NH.filter(k => c[k] > 0).map(k => [k, DM.NHOM[k], c[k]]);
    if (c.ban > c.tong && c.tong) L.push(['lai', 'Lãi gộp', c.lai]);
    return (
      '<div class="dm92" role="img" aria-label="' +
      E(L.map(x => x[1] + ' ' + f(x[2])).join(', ')) +
      '">' +
      L.map(x => '<i class="m-' + x[0] + '" style="width:' + (x[2] / m) * 100 + '%"></i>').join('') +
      '</div><div class="chu92">' +
      L.map(x => '<span><i class="m-' + x[0] + '"></i>' + x[1] + ' <b>' + f(x[2]) + '</b> ' + phan(x[2] / m) + '</span>').join('') +
      '</div>'
    );
  };
  const soSo = (t, v, lop) =>
    '<div><span class="muted small">' + t + '</span><b' + (lop ? ' class="' + lop + '"' : '') + '>' + v + '</b></div>';
  const the = k => {
    const h = DM.hoSo(k),
      c = DM.coCau(k),
      p = UI.P(),
      tt = DM.thucTe(k, h.loai, p.from, p.to),
      lech = tt != null && c.tong ? (tt - c.tong) / c.tong : null,
      nl = DM.cua(k);
    return (
      '<section class="card the92"><div class="row"><div style="flex:1">' +
      ten(k) +
      ' <span class="pill">' +
      DM.LOAI[h.loai][0] +
      '</span></div>' +
      nut('sua92', 'Sửa', 'sm', ' data-k="' + E(k) + '"') +
      '</div><div class="so92">' +
      soSo('Giá thành một ' + E(vt(k).unit || 'đơn vị'), c.tong ? f(c.tong) : 'Chưa đủ số') +
      soSo('Giá bán chưa thuế', c.ban ? f(c.ban) : 'Chưa có') +
      soSo('Lãi gộp', c.tyLe == null ? '–' : f(c.lai) + ' (' + phan(c.tyLe) + ')', c.lai < 0 ? 'neg' : '') +
      soSo(
        'Thực tế ' + E(p.label),
        tt == null
          ? 'Chưa phát sinh'
          : f(tt) + (lech == null ? '' : ' (' + (lech > 0 ? '+' : lech < 0 ? '−' : '') + phan(Math.abs(lech)) + ')'),
        lech > 0.05 ? 'neg' : '',
      ) +
      '</div>' +
      (c.tong ? thanh(c) : '') +
      (nl.length || h.cp.length
        ? '<details><summary class="small">Gồm ' +
          (nl.length + h.cp.length) +
          ' khoản</summary><p class="small">' +
          nl
            .map(d => E(vt(d.vt).name) + ' ' + q(d.sl) + ' ' + E(vt(d.vt).unit || '') + ' × ' + f(DM.giaBQ(d.vt)))
            .concat(h.cp.map(d => E(d.ten) + ' ' + q(num(d.sl)) + ' ' + E(d.dvt) + ' × ' + f(num(d.gia))))
            .join('<br>') +
          '</p></details>'
        : '') +
      '</section>'
    );
  };
  const VD = {
    SX: 'Áo, bàn ghế, tô phở: nguyên liệu, giờ công, điện, khấu hao máy.',
    TM: 'Hàng nhập về bán: giá mua, vận chuyển, hao hụt, bao bì.',
    DV: 'Thiết kế, sửa chữa, đào tạo: giờ công, thuê ngoài, đi lại.',
  };
  const tabDM = () => {
    const loc = o().loai || '',
      tat = DM.dsGia(),
      ds = tat.filter(k => !loc || DM.hoSo(k).loai === loc),
      pg = UI.pager('dinhmuc', ds.length, 30);
    return (
      '<div class="row" style="margin-bottom:12px">' +
      (tat.length
        ? '<label class="f" style="margin:0">Loại<select data-c="loai92l"><option value="">Tất cả</option>' +
          Object.keys(DM.LOAI)
            .map(l => '<option value="' + l + '"' + (l === loc ? ' selected' : '') + '>' + DM.LOAI[l][0] + '</option>')
            .join('') +
          '</select></label><span class="sp"></span>'
        : '') +
      nut('sua92', '+ Thêm định mức', tat.length ? 'pri' : '', ' data-k=""') +
      nut('nap92', 'Đưa bảng định mức vào') +
      (tat.length ? nut('indm92', 'In, tải Excel') : '') +
      '</div>' +
      (tat.length
        ? ds.slice(pg.a, pg.b).map(the).join('') + pg.html
        : '<div class="card"><h2>Chưa có định mức. Chọn loại bạn đang làm</h2><p>Định mức cho biết một đơn vị tốn những khoản gì, giá thành bao nhiêu, bán vậy lãi mấy phần trăm.</p></div><div class="grid g3">' +
          Object.keys(DM.LOAI)
            .map(
              l =>
                '<div class="card"><h2>' +
                DM.LOAI[l][0] +
                '</h2><p class="muted">' +
                VD[l] +
                '</p>' +
                nut('sua92', 'Lập theo mẫu này', 'pri', ' data-k="" data-l="' + l + '"') +
                '</div>',
            )
            .join('') +
          '</div>')
    );
  };
  UI.chg.loai92l = el => {
    o().loai = el.value;
    UI.render();
  };
  UI.act.indm92 = () => {
    UI.cur = KT.rep.giaDinhMuc();
    UI.act.printrep();
  };
  /* cửa sổ khai định mức */
  let dm = null; // { k, loai, nl, cp, gio }
  const cpMau = l => DM.MAUCP[l].map(x => ({ n: x[0], ten: x[1], dvt: x[2], sl: x[3], gia: x[0] === 'nc' ? dm.gio : 0 }));
  const oN = (lop, v, t, rong) =>
    '<input class="' +
    lop +
    ' num" size="' +
    (rong || 8) +
    '" inputmode="decimal" data-i="tinh92" value="' +
    (num(v) ? KT.fq(num(v)) : '') +
    '" aria-label="' +
    t +
    '">';
  const than92 = () => {
    const l = dm.loai,
      nl = [...dm.nl, { vt: '', sl: '' }, { vt: '', sl: '' }];
    return (
      (l === 'TM'
        ? '<p class="muted small">Giá mua lấy theo giá bình quân trong kho; chưa nhập kho lần nào thì theo Giá mua trong danh mục hàng.</p>'
        : '') +
      '<h3>' +
      (l === 'DV' ? 'Vật tư dùng cho dịch vụ' : l === 'TM' ? 'Hàng ghép thành bộ, nếu có' : 'Nguyên liệu') +
      '</h3>' +
      bang(
        [['Mã hoặc tên trong danh mục'], ['Số lượng cho một đơn vị', 1], ['Đơn giá', 1]],
        nl
          .map(
            x =>
              '<tr><td><input class="nl92" list="fx-it" data-i="tinh92" value="' +
              E(x.vt) +
              '" aria-label="Nguyên liệu"> <span class="muted small">' +
              (x.vt ? E(vt(x.vt).name + ' ' + (vt(x.vt).unit || '')) : '') +
              '</span></td><td class="r">' +
              oN('sl92', x.sl, 'Số lượng') +
              '</td><td class="r muted gia92">' +
              (x.vt ? f(DM.giaBQ(x.vt)) : '') +
              '</td></tr>',
          )
          .join(''),
      ) +
      '<p class="small muted">Số lượng tính cả phần hao hụt thường gặp. Bỏ trống để xóa dòng.</p><h3>Các chi phí khác</h3>' +
      bang(
        [['Khoản'], ['Nhóm'], ['ĐVT'], ['Số lượng', 1], ['Đơn giá', 1]],
        [...dm.cp, { n: 'chung', ten: '', dvt: '', sl: 1, gia: 0 }]
          .map(
            x =>
              '<tr class="cp92"><td><input class="ten92" value="' +
              E(x.ten) +
              '" aria-label="Tên khoản" placeholder="Thêm khoản"></td><td><select class="n92" data-c="tinh92" aria-label="Nhóm">' +
              NH.filter(k => k !== 'nl')
                .map(k => '<option value="' + k + '"' + (k === x.n ? ' selected' : '') + '>' + DM.NHOM[k] + '</option>')
                .join('') +
              '</select></td><td><input class="dvt92" size="7" value="' +
              E(x.dvt) +
              '" aria-label="Đơn vị tính"></td><td class="r">' +
              oN('csl92', x.sl, 'Số lượng', 6) +
              '</td><td class="r">' +
              oN('cg92', x.gia, 'Đơn giá', 10) +
              '</td></tr>',
          )
          .join(''),
      ) +
      (dm.gio
        ? '<p class="small muted">Đơn giá giờ công ' +
          f(dm.gio) +
          ' lấy từ bảng lương: chi phí công ty trả một người chia số giờ chuẩn.</p>'
        : '<p class="small muted">Có bảng lương thì đơn giá giờ công tự điền.</p>')
    );
  };
  const doc92 = () => {
    const D0 = s => [...document.querySelectorAll(s)];
    const sl = D0('.sl92').map(x => num(x.value));
    return {
      nl: D0('.nl92')
        .map((x, i) => ({ go: x.value.trim(), vt: DM.maHang(x.value.trim()), sl: sl[i] }))
        .filter(x => x.go),
      cp: D0('.cp92')
        .map(t => ({
          n: t.querySelector('.n92').value,
          ten: t.querySelector('.ten92').value.trim(),
          dvt: t.querySelector('.dvt92').value.trim(),
          sl: num(t.querySelector('.csl92').value),
          gia: num(t.querySelector('.cg92').value),
        }))
        .filter(x => x.ten),
      ban: num($('#ban92').value),
      lai: num($('#lai92').value),
    };
  };
  const ket92 = () => {
    const x = doc92(),
      ma = dm.k || DM.maHang($('#tp92').value.trim()),
      c = DM.coCau(
        ma,
        { loai: dm.loai, cp: x.cp },
        x.nl.filter(d => d.vt).map(d => ({ vt: d.vt, sl: d.sl })),
      );
    c.ban = x.ban;
    c.lai = c.ban - c.tong;
    const de = x.lai > 0 && x.lai < 100 && c.tong ? Math.ceil(c.tong / (1 - x.lai / 100) / 1000) * 1000 : 0;
    dm.de = de;
    return (
      '<div class="so92">' +
      soSo('Giá thành', f(c.tong) || '0') +
      soSo('Lãi gộp', c.ban && c.tong ? f(c.lai) + ' (' + phan(c.lai / c.ban) + ')' : '–', c.ban && c.lai < 0 ? 'neg' : '') +
      (de
        ? '<div><span class="muted small">Muốn lãi ' +
          KT.fq(x.lai) +
          '% thì bán</span><button class="btn sm" data-a="de92">' +
          f(de) +
          '</button></div>'
        : '') +
      '</div>' +
      (c.tong ? thanh(c) : '')
    );
  };
  UI.chg.tinh92 = () => {
    document.querySelectorAll('.nl92').forEach((x, i) => {
      const m = DM.maHang(x.value.trim());
      document.querySelectorAll('.gia92')[i].textContent = m ? f(DM.giaBQ(m)) : '';
    });
    $('#ket92').innerHTML = ket92();
  };
  UI.act.de92 = () => {
    $('#ban92').value = f(dm.de);
    $('#ket92').innerHTML = ket92();
  };
  UI.chg.loai92 = el => {
    const x = doc92(),
      cu = DM.MAUCP[dm.loai].map(m => m[1]);
    dm.nl = x.nl.map(d => ({ vt: d.vt || d.go, sl: d.sl }));
    dm.loai = el.value;
    /* đổi loại thì thay các dòng mẫu chưa nhập giá, giữ dòng người dùng đã nhập */
    const giu = x.cp.filter(c => !cu.includes(c.ten) || (c.gia && c.n !== 'nc'));
    dm.cp = giu.concat(cpMau(dm.loai).filter(m => !giu.some(g => g.ten === m.ten)));
    $('#than92').innerHTML = than92();
    $('#ket92').innerHTML = ket92();
  };
  UI.act.sua92 = el => {
    const k = el.dataset.k,
      h = k ? DM.hoSo(k) : null,
      lh = (KT.S.company || {}).loaiHinh;
    dm = { k, loai: h ? h.loai : el.dataset.l || { SX: 'SX', TM: 'TM', DV: 'DV' }[lh] || 'SX', nl: DM.cua(k), gio: DM.giaGio(thang()) };
    dm.cp = h && h.cp.length ? h.cp : cpMau(dm.loai);
    UI.modal(
      k ? 'Định mức: ' + vt(k).name : 'Thêm định mức',
      KT.fix.goiY() +
        '<div class="form"><label class="f">Loại<select data-c="loai92">' +
        Object.keys(DM.LOAI)
          .map(l => '<option value="' + l + '"' + (l === dm.loai ? ' selected' : '') + '>' + DM.LOAI[l][0] + '</option>')
          .join('') +
        '</select></label>' +
        (k
          ? ''
          : '<label class="f">Tên hoặc mã<input id="tp92" list="fx-it" data-i="tinh92" placeholder="Chưa có thì tự thêm vào danh mục"></label>') +
        '<label class="f">Giá bán chưa thuế<input id="ban92" class="num" inputmode="numeric" data-i="tinh92" value="' +
        (k && num(vt(k).giaBan) ? f(num(vt(k).giaBan)) : '') +
        '"></label><label class="f">Muốn lãi gộp, %<input id="lai92" class="num" inputmode="decimal" data-i="tinh92" value="30"></label></div><div class="ket92" id="ket92"></div><div id="than92">' +
        than92() +
        '</div>',
      (k ? nut('xoa92', 'Xóa định mức', '', ' data-k="' + E(k) + '"') : '') + nut('luu92', 'Lưu', 'pri', ' data-k="' + E(k) + '"'),
      true,
    );
    $('#ket92').innerHTML = ket92();
  };
  UI.act.luu92 = el => {
    const goi = el.dataset.k || $('#tp92').value.trim(),
      x = doc92(),
      la = x.nl.find(d => !d.vt),
      ma = el.dataset.k || DM.maHang(goi),
      cp = x.cp.filter(c => c.sl > 0 && c.gia > 0);
    if (!goi) return UI.toast('Nhập tên sản phẩm, hàng hóa hoặc dịch vụ');
    if (la) return UI.toast('Chưa có “' + la.go + '” trong danh mục hàng');
    if (x.nl.some(d => !(d.sl > 0))) return UI.toast('Có nguyên liệu chưa nhập số lượng');
    if (x.nl.some(d => d.vt === ma)) return UI.toast('Nguyên liệu trùng với chính món đó');
    if (x.cp.some(c => c.sl < 0 || c.gia < 0)) return UI.toast('Số lượng, đơn giá không được âm');
    UI.closeModal();
    luu(() => {
      const k = ma || DM.maHang(goi, dm.loai);
      if (x.nl.length) KT.S.dinhMuc[k] = x.nl.map(d => ({ vt: d.vt, sl: d.sl }));
      else delete KT.S.dinhMuc[k];
      DM.datHoSo(k, { loai: dm.loai, cp });
      if (x.ban || el.dataset.k) vt(k).giaBan = x.ban;
    });
  };
  UI.act.xoa92 = el => {
    UI.closeModal();
    luu(() => {
      delete KT.S.dinhMuc[el.dataset.k];
      DM.datHoSo(el.dataset.k, null);
    });
  };

  /* ================= 2. XUẤT NGUYÊN LIỆU THEO ĐỊNH MỨC ================= */
  let ban = null; // món đã bán vừa đưa vào, chưa lập phiếu
  UI.act.ban92 = () =>
    nhanBang(
      'Đưa bảng món đã bán vào',
      'Xuất báo cáo bán theo món từ máy tính tiền. Không có cột ngày thì tính vào ngày cuối của kỳ đang xem.',
      'Ngày | Cửa hàng | Mã món | Tên món | Số lượng',
      rows => {
        const k = DM.docBan(rows, UI.P().to);
        if (!k || (!k.ds.length && !k.la.length)) return '';
        ban = k;
        return 'Đã nhận ' + f(k.ds.length) + ' dòng món bán' + (k.la.length ? ', ' + k.la.length + ' tên chưa có trong danh mục' : '');
      },
    );
  const nguonXuat = () => (ban ? ban.ds : DM.nhapTP(UI.P().from, UI.P().to));
  const tabXuat = () => {
    const ds = nguonXuat(),
      gs = DM.gom(ds, o().kieu),
      thieu = [...new Set(gs.flatMap(g => g.thieu))],
      m = new Map();
    gs.forEach(g => g.nl.forEach((sl, k) => m.set(k, (m.get(k) || 0) + sl)));
    const nl = [...m].sort((a, b) => b[1] * DM.giaBQ(b[0]) - a[1] * DM.giaBQ(a[0])),
      ton = k => (KT.compute().pool.get(k) || {}).q || 0;
    return (
      '<div class="card"><h2>Nguyên liệu cần xuất</h2><p class="small muted">' +
      (ban
        ? 'Tính từ ' + f(ds.length) + ' dòng món đã bán vừa đưa vào.'
        : 'Tính từ thành phẩm nhập kho trong ' + E(UI.P().label) + ' (' + f(ds.length) + ' dòng). Quán ăn thì đưa bảng món đã bán vào.') +
      '</p>' +
      (ban && ban.la.length
        ? '<div class="notice warn small">Chưa có trong danh mục, chưa tính: ' +
          ban.la
            .slice(0, 12)
            .map(x => E(x[0]) + ' (' + q(x[1]) + ')')
            .join(', ') +
          (ban.la.length > 12 ? '…' : '') +
          '</div>'
        : '') +
      (thieu.length
        ? '<div class="notice warn small">Chưa có định mức: ' +
          thieu
            .slice(0, 12)
            .map(k => E(vt(k).name))
            .join(', ') +
          (thieu.length > 12 ? '…' : '') +
          '</div>'
        : '') +
      (nl.length
        ? bang(
            [['Nguyên liệu'], ['ĐVT'], ['Cần xuất', 1], ['Tồn hiện có', 1], ['Tạm tính', 1]],
            nl
              .slice(0, 200)
              .map(
                ([k, sl]) =>
                  '<tr><td>' +
                  ten(k) +
                  '</td><td>' +
                  E(vt(k).unit || '') +
                  '</td>' +
                  r(q(sl)) +
                  '<td class="r"' +
                  (ton(k) < sl ? ' style="color:var(--bad)"' : '') +
                  '>' +
                  q(ton(k)) +
                  '</td>' +
                  r(f(sl * DM.giaBQ(k)) || '–') +
                  '</tr>',
              )
              .join(''),
          )
        : '<p>Chưa có gì để xuất.</p>') +
      '<div class="row" style="gap:8px;margin-top:12px;align-items:end;flex-wrap:wrap">' +
      nut('ban92', 'Đưa bảng món đã bán vào', nl.length ? '' : 'pri') +
      (nl.length
        ? '<label class="f" style="margin:0">Lập phiếu<select data-c="kieu92"><option value="thang">Mỗi tháng, mỗi cửa hàng một phiếu</option><option value="ngay"' +
          (o().kieu === 'ngay' ? ' selected' : '') +
          '>Mỗi ngày, mỗi cửa hàng một phiếu</option></select></label>' +
          nut('xuat92', 'Lập ' + gs.filter(g => g.nl.size).length + ' phiếu xuất kho', 'pri')
        : '') +
      (ban ? nut('bo92', 'Bỏ bảng vừa đưa') : '') +
      '</div><p class="small muted">Lập lại cho cùng tháng, cùng cửa hàng thì phiếu mới thay phiếu cũ. Đã ghi phiếu xuất thực tế rồi thì không lập thêm ở đây, xem tab So với thực xuất.</p></div>'
    );
  };
  UI.chg.kieu92 = el => {
    o().kieu = el.value;
    UI.render();
  };
  UI.act.bo92 = () => {
    ban = null;
    UI.render();
  };
  UI.act.xuat92 = () => {
    const k = DM.xuat(nguonXuat(), o().kieu);
    ban = null;
    UI.render();
    UI.toast(
      'Đã lập ' +
        k.phieu +
        ' phiếu xuất kho, ' +
        k.dong +
        ' dòng' +
        (k.thay ? ', thay phiếu cũ' : '') +
        (k.khoa ? '. ' + k.khoa + ' phiếu thuộc kỳ đã khóa sổ, không lập' : ''),
    );
  };

  /* ================= 3. GIÁ THÀNH ================= */
  const tabGT = () => {
    const ym = thang(),
      g = DM.giaThanh(ym),
      thieu = g.rows.filter(x => !x.co).length;
    return (
      '<div class="card"><h2>Giá thành thành phẩm nhập kho tháng ' +
      ym.slice(5) +
      '/' +
      ym.slice(0, 4) +
      '</h2>' +
      (g.rows.length
        ? bang(
            [['Thành phẩm'], ['ĐVT'], ['Số lượng', 1], ['Giá thành', 1], ['Một đơn vị', 1], ['Riêng nguyên liệu định mức', 1]],
            g.rows
              .map(
                x =>
                  '<tr><td>' +
                  ten(x.vt) +
                  (x.dh ? ' <span class="pill">' + E(x.dh) + '</span>' : '') +
                  '</td><td>' +
                  E(x.dvt) +
                  '</td>' +
                  r(q(x.sl)) +
                  r(f(x.tien) || '–') +
                  r(f(KT.rnd(x.gia)) || '–') +
                  r(f(KT.rnd(x.dm)) || '–') +
                  '</tr>',
              )
              .join(''),
            '<tr class="tot"><td colspan="3"><b>Cộng</b></td>' + r(f(g.rows.reduce((s, x) => s + x.tien, 0))) + '<td></td><td></td></tr>',
          )
        : '<p>Tháng này chưa có dòng nhập kho thành phẩm (Nợ 155 / Có 154). Khi nhập kho chỉ cần số lượng, để trống số tiền.</p>') +
      (thieu
        ? '<div class="notice warn small">' +
          thieu +
          ' thành phẩm chưa có định mức: tháng này chia chi phí theo giá bán, không có giá bán thì theo số lượng.</div>'
        : '') +
      '</div><div class="card"><h2>Chi phí đưa vào giá thành</h2>' +
      bang(
        [['Khoản'], ['Số tiền', 1]],
        [
          ['Dở dang đầu tháng (154)', g.dau],
          ['Nguyên vật liệu (621)', g.ps['621']],
          ['Nhân công (622)', g.ps['622']],
          ['Sản xuất chung (627)', g.ps['627']],
          ['Đã kết chuyển vào 154', g.nhap154],
          ['Còn dở dang cuối tháng (154)', g.cuoi],
        ]
          .map(x => '<tr><td>' + x[0] + '</td>' + r(f(x[1]) || '–') + '</tr>')
          .join(''),
      ) +
      '<label class="f" style="margin-top:10px">Chi phí của hàng làm chưa xong cuối tháng<input class="num" size="16" data-c="dd92" value="' +
      (f(DM.doDang(ym)) || '') +
      '" placeholder="0"></label><p class="small muted">Theo biên bản kiểm kê sản phẩm dở dang. Phần này ở lại 154, chuyển sang tháng sau.</p>' +
      '<div class="row" style="gap:8px">' +
      nut('go', 'Kết chuyển chi phí tháng này', '', ' data-id="tudong"') +
      (g.rows.length ? nut('in92', 'In, tải Excel') : '') +
      '</div></div>'
    );
  };
  UI.chg.dd92 = el => luu(() => DM.datDoDang(thang(), '', el.value));
  UI.act.in92 = () => {
    UI.cur = KT.rep.giaThanhTP(thang());
    UI.act.printrep();
  };

  /* ================= 4. SO VỚI THỰC XUẤT ================= */
  const tabSS = () => {
    const p = UI.P(),
      k = DM.soSanh(p.from, p.to),
      vuot = k.rows.filter(x => x.lech > 0).reduce((s, x) => s + x.tien, 0);
    return (
      '<div class="card"><h2>Nguyên liệu thực xuất so với định mức, ' +
      E(p.label) +
      '</h2>' +
      (k.rows.length
        ? bang(
            [['Nguyên liệu'], ['ĐVT'], ['Theo định mức', 1], ['Thực xuất', 1], ['Lệch', 1], ['Tỷ lệ', 1], ['Giá trị lệch', 1]],
            k.rows
              .slice(0, 300)
              .map(
                x =>
                  '<tr><td>' +
                  ten(x.vt) +
                  '</td><td>' +
                  E(x.dvt) +
                  '</td>' +
                  r(q(x.dm)) +
                  r(q(x.tt)) +
                  r((x.lech > 0 ? '+' : x.lech < 0 ? '−' : '') + q(Math.abs(x.lech))) +
                  '<td class="r"' +
                  (x.tyLe > 0.05 ? ' style="color:var(--bad)"' : '') +
                  '>' +
                  (x.tyLe == null ? 'không có định mức' : KT.tyLe(x.tyLe, 1)) +
                  '</td>' +
                  r(f(KT.rnd(x.tien)) || '–') +
                  '</tr>',
              )
              .join(''),
          ) +
          '<p class="small">Dùng vượt định mức: <b>' +
          (f(KT.rnd(vuot)) || '0') +
          '</b>. Phần vượt mức bình thường không tính vào giá thành, chuyển thẳng 632.</p>'
        : '<p>Kỳ này chưa có thành phẩm nhập kho hoặc nguyên liệu xuất dùng.</p>') +
      '<p class="small muted">Quán ăn xuất kho theo định mức nên hai cột luôn bằng nhau. Muốn biết hao hụt thật thì kiểm kê cuối tháng: tồn đếm được ít hơn sổ là phần mất, hỏng, dùng quá tay.</p>' +
      nut('go', 'Kiểm kê kho', '', ' data-id="kiemke26"') +
      '</div>'
    );
  };

  UI.route('dinhmuc', 'Định mức, giá thành', 'Sổ sách & báo cáo', true, () => {
    const s = o();
    return (
      '<div class="ph"><div><h1>Định mức, giá thành</h1><div class="sub">Làm ra, mua về hay cung cấp một đơn vị tốn bao nhiêu, bán vậy lãi mấy phần trăm. Dùng cho sản xuất, thương mại và dịch vụ.</div></div></div><div class="tabs">' +
      [
        ['dm', 'Định mức'],
        ['xuat', 'Xuất nguyên liệu'],
        ['gt', 'Giá thành'],
        ['ss', 'So với thực xuất'],
      ]
        .map(x => '<button data-a="tab92" data-k="' + x[0] + '" class="' + (s.tab === x[0] ? 'on' : '') + '">' + x[1] + '</button>')
        .join('') +
      '</div>' +
      { dm: tabDM, xuat: tabXuat, gt: tabGT, ss: tabSS }[s.tab]()
    );
  });
  UI.act.tab92 = el => {
    o().tab = el.dataset.k;
    UI.render();
  };
})(typeof window !== 'undefined' ? window : globalThis);
