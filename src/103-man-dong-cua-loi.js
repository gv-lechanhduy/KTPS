// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== GIAO DIỆN: dòng bút toán hiện ngay dưới từng lỗi, sửa tại chỗ, mở đúng dòng ở Sổ PS · tên dùng riêng có đuôi 102 ===== */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    E = KT.esc,
    S = () => KT.S,
    num = KT.num,
    F = n => KT.f(n) || '0',
    $ = UI.$,
    ngay = l => D.parse(l.ng) || '';
  const COT = k => UI.ps35.COLS.find(c => c.k === k),
    CHUNG = ['ct', 'ng', 'dg', 'no', 'co', 'st', 'dt'],
    GON = 12;
  const mo = () => (UI.sub.vet102 = UI.sub.vet102 || {}),
    giu = new Map(); // khóa → mục lỗi đang hiện trên màn, để vẽ và sửa
  const chuDT = l => {
    const m = [l.dt, l.dn, l.dc].filter(Boolean)[0],
      p =
        m &&
        S()
          .partners.concat(S().employees)
          .find(x => x.code === m);
    return m ? m + (p ? ' ' + p.name : '') : '';
  };
  const xem = (l, k) => {
    const c = COT(k),
      v = l[k];
    if (k === 'dt') return chuDT(l);
    if (c && c.ty === 'd') return D.fmt(D.parse(v)) || v || '';
    if (c && c.ty === 'n') return num(v) ? KT.f(num(v)) : k === 'st' && l.vt ? 'tự tính' : '';
    if (c && c.ty === 'q') return num(v) ? KT.fq(num(v)) : '';
    return v == null ? '' : String(v);
  };
  const soCot = k => /^(st|sl|gia)$/.test(k),
    tieuDe = k => (k === 'dt' ? 'Đối tượng' : k === 'dg' ? 'Diễn giải' : k === 'st' ? 'Số tiền' : (COT(k) || { t: k }).t),
    /* hộ kinh doanh ghi sổ không có tài khoản Nợ, Có */
    hkd = () => KT.cheDo(+UI.P().to.slice(0, 4)) === '152',
    cotCua = r => CHUNG.concat(r.sai.filter(k => !CHUNG.includes(k) && COT(k))).filter(k => !(hkd() && /^(no|co)$/.test(k)));
  const khoa = l => !!S().lockedUntil && ngay(l) && ngay(l) <= S().lockedUntil;

  /* ================= BẢNG DÒNG ================= */
  const dauBang = (r, C) =>
    '<thead><tr>' +
    C.map(k => '<th class="' + (soCot(k) ? 'r' : '') + '">' + E(tieuDe(k)) + '</th>').join('') +
    (r.so ? '<th class="r">' + (r.so.vt ? 'Tồn ' + E(r.so.vt) : hkd() ? 'Số dư' : 'Dư TK ' + E(r.so.tk)) + '</th>' : '') +
    '<th></th></tr></thead>';
  const oDu = (r, l) => {
    if (!r.so) return '';
    const v = r.du.get(l),
      am = r.so.vt ? v < 0 : v < -0.5;
    return '<td class="r nw' + (am ? ' neg' : '') + '">' + (v == null ? '' : r.so.vt ? KT.fq(v) : F(v)) + '</td>';
  };
  const dongXem = (r, C, l) =>
    '<tr class="' +
    (r.chinh.includes(l) ? 'chinh' : '') +
    '">' +
    C.map(k => {
      const v = xem(l, k),
        sai = r.chinh.includes(l) && r.sai.includes(k);
      return (
        '<td class="' +
        (soCot(k) ? 'r nw' : k === 'dg' ? '' : 'nw') +
        (sai ? ' sai' : '') +
        '">' +
        (v
          ? E(k === 'dg' ? v.slice(0, 140) : v)
          : sai
            ? '<i>thiếu ' + E(tieuDe(k).replace(/^.(?=[^A-ZĐ])/, c => c.toLowerCase())) + '</i>'
            : '') +
        '</td>'
      );
    }).join('') +
    oDu(r, l) +
    '<td class="nw"><button class="lk" data-a="chkgo" data-id="' +
    E(l.id) +
    '" data-ct="' +
    E(l.ct || '') +
    '" title="Mở đúng dòng này ở Sổ PS">Sổ PS</button></td></tr>';
  const dongSua = (r, C, l) => {
    const ro = !!l.tag || khoa(l) || KT.readOnly;
    return (
      '<tr data-id="' +
      E(l.id) +
      '" class="' +
      (r.chinh.includes(l) ? 'chinh' : '') +
      '">' +
      C.map(k => {
        const h = UI.ps35.cellHtml(COT(k), l, ro).replace('data-c="psf"', 'data-c="vet102f"');
        return r.chinh.includes(l) && r.sai.includes(k) ? h.replace('<td class="', '<td class="sai ') : h;
      }).join('') +
      oDu(r, l) +
      '<td class="nw">' +
      (l.tag
        ? '<span class="muted" title="Phần mềm tự ghi, sửa ở Bút toán tự động">tự ghi</span> '
        : khoa(l)
          ? '<span class="muted" title="Kỳ đã khóa sổ">đã khóa</span> '
          : '') +
      '<button class="lk" data-a="chkgo" data-id="' +
      E(l.id) +
      '" data-ct="' +
      E(l.ct || '') +
      '">Sổ PS</button>' +
      (ro ? '' : ' <button class="lk neg" data-a="fxdel1" data-id="' + E(l.id) + '">Xóa</button>') +
      '</td></tr>'
    );
  };

  /* ---- số dư đầu kỳ và hồ sơ liên quan, sửa được ngay ---- */
  const bangDK = r =>
    r.dk.length
      ? '<div class="tw"><table class="t v102"><thead><tr><th>TK</th><th>Tên</th><th>Của ai, mặt hàng</th><th class="r">Dư Nợ</th><th class="r">Dư Có</th><th></th></tr></thead><tbody>' +
        r.dk
          .slice(0, 60)
          .map(k => {
            const o = S().opening[k],
              sai = (r.dkSai || []).includes(k),
              nhap = (t, w, so) =>
                '<input data-c="vet102dk" data-n="' +
                k +
                '" data-k="' +
                t +
                '"' +
                (so ? ' class="num" inputmode="numeric"' : '') +
                (t === 'dt' ? ' list="dl-pt"' : t === 'tk' ? ' list="dl-acc"' : '') +
                ' value="' +
                E(so ? (num(o[t]) ? KT.f(num(o[t])) : '') : o[t] || '') +
                '" style="width:' +
                w +
                'px" aria-label="' +
                ({ tk: 'Tài khoản', dt: 'Đối tượng', no: 'Dư Nợ', co: 'Dư Có' }[t] || t) +
                '"' +
                (KT.readOnly ? ' disabled' : '') +
                '>';
            return (
              '<tr class="' +
              (sai ? 'chinh' : '') +
              '"><td>' +
              nhap('tk', 70) +
              '</td><td>' +
              E(KT.acc.name(o.tk)) +
              '</td><td>' +
              nhap('dt', 90) +
              (o.vt ? ' ' + E(o.vt) : '') +
              '</td><td class="r">' +
              nhap('no', 120, 1) +
              '</td><td class="r">' +
              nhap('co', 120, 1) +
              '</td><td><button class="lk" data-a="vet102doi" data-n="' +
              k +
              '" title="Chuyển số tiền sang bên kia">Đổi bên</button></td></tr>'
            );
          })
          .join('') +
        '</tbody></table></div>'
      : '';
  const NHAN = {
    name: 'Tên',
    mst: 'Mã số thuế',
    cccd: 'Số CCCD',
    soBHXH: 'Số sổ BHXH',
    luongCB: 'Lương cơ bản',
    luongDongBH: 'Lương đóng BH',
    ngach: 'Ngạch',
    bac: 'Bậc',
    soHD: 'Số hợp đồng',
    hanHD: 'Hạn hợp đồng',
    loaiHD: 'Loại hợp đồng',
    vao: 'Vào làm',
    nghi: 'Nghỉ việc',
    tkChiPhi: 'TK chi phí',
    gioiTinh: 'Giới tính',
    ngaySinh: 'Ngày sinh',
    cuTru: 'Nơi cư trú',
    nguyenGia: 'Nguyên giá',
  };
  const O_NGAY = /^(hanHD|vao|nghi|ngaySinh)$/,
    O_TIEN = /^(luongCB|luongDongBH|nguyenGia)$/,
    CHON = {
      gioiTinh: [
        ['', ''],
        ['Nam', 'Nam'],
        ['Nữ', 'Nữ'],
      ],
      loaiHD: [
        ['', 'Chưa chọn'],
        ['kxd', 'Không xác định thời hạn'],
        ['xd', 'Xác định thời hạn'],
        ['thuviec', 'Thử việc'],
        ['thoivu', 'Dưới 1 tháng'],
      ],
    },
    KHO = { nv: 'employees', dt: 'partners', vt: 'items', ts: 'assets', cp: 'prepaids' },
    MAN = { nv: 'dm_nv', dt: 'dm_dt', vt: 'dm_vt', ts: 'dm_ts', cp: 'dm_ts' };
  const oHo = (h, k) => {
    const v = h.x[k],
      a = 'data-c="vet102ho" data-l="' + h.loai + '" data-m="' + E(h.x.code) + '" data-k="' + k + '" aria-label="' + E(NHAN[k] || k) + '"';
    return (
      '<label class="f' +
      (v ? '' : ' thieu') +
      '"><span>' +
      E(NHAN[k] || k) +
      '</span>' +
      (CHON[k]
        ? '<select ' +
          a +
          '>' +
          CHON[k].map(o => '<option value="' + o[0] + '"' + ((v || '') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') +
          '</select>'
        : '<input ' +
          a +
          ' value="' +
          E(O_NGAY.test(k) ? D.fmt(D.parse(v)) || v || '' : O_TIEN.test(k) ? KT.f(num(v)) : v == null ? '' : v) +
          '">') +
      '</label>'
    );
  };
  const bangHo = r =>
    r.ho.length
      ? '<div class="ho102">' +
        r.ho
          .slice(0, 20)
          .map(
            h =>
              '<div><b>' +
              E(h.x.code + ' ' + (h.x.name || '')) +
              '</b>' +
              h.o.map(k => oHo(h, k)).join('') +
              '<button class="lk" data-a="go" data-id="' +
              MAN[h.loai] +
              '">Mở hồ sơ</button></div>',
          )
          .join('') +
        (r.ho.length > 20 ? '<p class="muted">Còn ' + (r.ho.length - 20) + ' hồ sơ nữa, xem ở danh mục.</p>' : '') +
        '</div>'
      : '';

  /* ================= KHUNG DƯỚI MỘT LỖI ================= */
  const khung = (key, r) => {
    const n = r.ds.length,
      m = mo()[key];
    if (!n && !r.dk.length && !r.ho.length) return '';
    const C = cotCua(r);
    if (!m) {
      const xemL = r.chinh.length ? r.chinh.slice(0, 2) : [],
        con = n - xemL.length,
        chu = con > 0 ? 'Xem ' + (xemL.length ? 'thêm ' : '') + con + ' dòng liên quan, sửa ngay tại đây' : 'Sửa ngay tại đây';
      return (
        '<div class="vet102">' +
        (xemL.length
          ? '<div class="tw"><table class="t v102"><tbody>' +
            xemL.map(l => dongXem(Object.assign({}, r, { so: null }), C, l)).join('') +
            '</tbody></table></div>'
          : '') +
        '<button class="lk" data-a="vet102mo" data-k="' +
        E(key) +
        '" aria-expanded="false">' +
        (n ? chu : r.dk.length ? 'Xem số dư đầu kỳ liên quan, sửa ngay tại đây' : 'Xem hồ sơ liên quan, sửa ngay tại đây') +
        '</button></div>'
      );
    }
    /* mở rộng: giữ các dòng chính luôn có mặt dù danh sách dài */
    let ds = r.ds;
    if (n > GON && m !== 2) {
      const v = r.chinh.length ? r.ds.indexOf(r.chinh[0]) : n - 1,
        a = Math.max(0, Math.min(v - 4, n - GON));
      ds = r.ds.filter((l, i) => (i >= a && i < a + GON) || r.chinh.slice(0, GON).includes(l));
    }
    return (
      '<div class="vet102 mo">' +
      (r.vi ? '<p class="muted">' + E(r.vi) + '</p>' : '') +
      (n
        ? '<div class="tw"><table class="t ps v102">' +
          dauBang(r, C) +
          '<tbody>' +
          ds
            .slice(0, 300)
            .map(l => dongSua(r, C, l))
            .join('') +
          '</tbody></table></div>'
        : '') +
      bangDK(r) +
      bangHo(r) +
      '<div class="row">' +
      (n > ds.length ? '<button class="btn sm" data-a="vet102het" data-k="' + E(key) + '">Hiện cả ' + n + ' dòng</button>' : '') +
      (n
        ? '<button class="btn sm" data-a="vet102ps" data-k="' +
          E(key) +
          '">' +
          (n > 1 ? 'Mở ' + n + ' dòng này ở Sổ PS' : 'Mở ở Sổ PS') +
          '</button>'
        : '') +
      (r.dk.length ? '<button class="btn sm" data-a="go" data-id="dm_dk">Mở Số dư đầu kỳ</button>' : '') +
      '<button class="lk" data-a="vet102mo" data-k="' +
      E(key) +
      '" aria-expanded="true">Thu gọn</button></div></div>'
    );
  };
  UI.vet = i => {
    const k = UI.rvKey(i);
    giu.set(k, { i, r: () => KT.vet(i), ten: i.code + ' ' + String(i.msg).slice(0, 60) });
    return khung(k, KT.vet(i));
  };
  UI.vetDC = (c, n) => {
    const k = 'DC|' + c.code + '|' + n;
    giu.set(k, { c, r: () => KT.vetDC(c), ten: c.code + ' ' + c.name.slice(0, 60) });
    return khung(k, KT.vetDC(c));
  };
  /** khung như trên cho một nhóm dòng bất kỳ. x: { sai: [ô cần xem], vi, ten, so } */
  UI.vetDong = (k, ds, x) => {
    const id = ds.map(l => l.id),
      r = () => {
        const L = id.map(q => S().journal.find(l => l.id === q)).filter(Boolean);
        return Object.assign({ chinh: L, sai: [], kem: [], dk: [], ho: [], ds: L, so: null, vi: '' }, x, {
          sai: x.sai || [],
          vi: x.vi || '',
        });
      };
    giu.set(k, { r, ten: x.ten || '' });
    return khung(k, r());
  };
  UI.act.vet102mo = el => {
    const k = el.dataset.k;
    if (mo()[k]) delete mo()[k];
    else mo()[k] = 1;
    UI.render();
  };
  UI.act.vet102het = el => {
    mo()[el.dataset.k] = 2;
    UI.render();
  };

  /* ================= SỬA TẠI CHỖ ================= */
  const conLoi = () => new Set(KT.compute().issues.concat(KT.audit()).map(UI.rvKey));
  /** sửa xong thì vẽ lại; lỗi hết thì báo, lỗi còn mà lời báo đổi (đổi số tiền) thì giữ khung đang mở */
  const suaXong = (el, lam) => {
    const id = (el.closest('tr') || { dataset: {} }).dataset.id,
      truoc = conLoi();
    lam();
    const sau = conLoi(),
      M = mo();
    Object.keys(M).forEach(k => {
      if (sau.has(k) || !truoc.has(k)) return;
      const [ma, dong] = k.split('|'),
        moi = [...sau].find(x => !truoc.has(x) && x.startsWith(ma + '|' + dong + '|'));
      if (moi) M[moi] = M[k];
      delete M[k];
    });
    UI.render();
    const het = [...truoc].filter(k => !sau.has(k)),
      them = [...sau].filter(k => !truoc.has(k)),
      ma = L => [...new Set(L.map(k => k.split('|')[0]))].join(', ');
    if (het.length > them.length) UI.toast('Đã hết ' + (het.length - them.length) + ' mục báo lỗi (' + ma(het) + '). Hoàn tác được.');
    else if (them.length && them.some(k => k.split('|')[1] === id)) UI.toast('Dòng này còn lỗi ' + ma(them) + '.');
  };
  UI.chg.vet102f = el => {
    const tr = el.closest('tr'),
      k = S().journal.findIndex(l => l.id === tr.dataset.id);
    if (k < 0) return;
    tr.dataset.i = k;
    suaXong(el, () => UI.chg.psf(el));
  };
  UI.chg.vet102dk = el => {
    const o = S().opening[+el.dataset.n],
      k = el.dataset.k;
    if (!o) return;
    const v = el.value.trim();
    if (k === 'tk' && v && !KT.acc.has(v)) {
      UI.toast('Tài khoản “' + v + '” không có trong hệ thống tài khoản');
      el.value = o.tk;
      return;
    }
    suaXong(el, () => {
      KT.snapshot();
      o[k] = k === 'no' || k === 'co' ? num(v) : v;
      delete o.auto;
      KT.logAct('Sửa số dư đầu kỳ TK ' + o.tk + ' từ màn kiểm tra', 1, true);
      KT.touch(true);
    });
  };
  UI.act.vet102doi = el => {
    const o = S().opening[+el.dataset.n];
    if (!o || KT.readOnly) return;
    suaXong(el, () => {
      KT.snapshot();
      [o.no, o.co] = [num(o.co), num(o.no)];
      delete o.auto;
      KT.logAct('Đổi bên Nợ, Có số dư đầu kỳ TK ' + o.tk, 1, true);
      KT.touch(true);
    });
  };
  UI.chg.vet102ho = el => {
    const x = S()[KHO[el.dataset.l]].find(q => q.code === el.dataset.m),
      k = el.dataset.k;
    if (!x) return;
    let v = el.value.trim();
    if (O_NGAY.test(k) && v) {
      v = D.parse(v);
      if (!v) {
        UI.toast('Ngày không hợp lệ, ghi dạng 05/03/1990');
        return;
      }
    } else if (O_TIEN.test(k) || k === 'bac') v = num(v);
    suaXong(el, () => {
      KT.snapshot();
      x[k] = v;
      if (k === 'ngach' || k === 'bac') KT.applyScale();
      KT.logAct('Sửa hồ sơ ' + x.code + ' từ màn kiểm tra: ' + (NHAN[k] || k), 1, true);
      KT.touch(true);
    });
  };

  /* ================= MỞ ĐÚNG DÒNG Ở SỔ PS ================= */
  /** mở Sổ PS tại dòng id. ds: chỉ hiện các dòng này, ten: tên bộ lọc */
  UI.psToi = (id, ds, ten) => {
    if (ds) {
      UI.locPs();
      UI.ps.ds = { ids: ds, t: ten || '' };
    }
    const k = S().journal.findIndex(l => l.id === id),
      vt = UI.psFiltered().indexOf(k);
    UI.ps.page = vt < 0 ? null : Math.floor(vt / UI.ps35.PAGE);
    UI.ps.toi = id;
    UI.go('ps');
  };
  UI.act.vet102ps = el => {
    const g = giu.get(el.dataset.k);
    if (!g) return;
    const r = g.r();
    UI.psToi(
      (r.chinh[0] || r.ds[0]).id,
      r.ds.map(l => l.id),
      g.ten,
    );
  };
  UI.act.chkgo = el => {
    const id = el.dataset.id,
      j = S().journal.find(x => x.id === id);
    UI.locPs(el.dataset.ct || '');
    if (!el.dataset.ct && j) UI.ps.q = j.dg || '';
    UI.psToi(id);
  };
  UI.sauVe.push(() => {
    const id = UI.ps.toi;
    if (UI.at !== 'ps' || !id) return;
    const tr = document.querySelector('#psb tr[data-id="' + CSS.escape(id) + '"]');
    UI.ps.toi = null;
    UI.ps.danh = id;
    if (tr) tr.scrollIntoView({ block: 'center' });
  });
  /* giữ dấu ở dòng vừa mở cho tới khi rời Sổ PS */
  UI.sauVe.push(() => {
    if (UI.at !== 'ps') UI.ps.danh = null;
    const tr = UI.ps.danh && document.querySelector('#psb tr[data-id="' + CSS.escape(UI.ps.danh) + '"]');
    if (tr) tr.classList.add('danh102');
  });

  /* ================= TỪ DÒNG VỀ LỖI ================= */
  /** mọi lỗi của dòng j, hiện đầu ngăn bên phải của Sổ PS */
  UI.loiDong102 = j => {
    if (!j) return ''; // dòng vừa bị xóa khi ngăn còn mở
    const L = KT.compute()
      .issues.concat(KT.audit())
      .filter(i => i.id === j.id && !(S().reviewed || {})[UI.rvKey(i)]);
    if (!L.length) return '';
    return (
      '<div class="loi102"><h4>Dòng này có ' +
      L.length +
      ' chỗ cần xem</h4>' +
      L.slice(0, 6)
        .map(
          i =>
            '<div class="' +
            i.sev +
            '"><p><b>' +
            i.code +
            '</b> ' +
            E(i.msg) +
            '</p>' +
            (i.fix ? '<p class="muted">' + E(i.fix) + '</p>' : '') +
            KT.fix.html(i) +
            '</div>',
        )
        .join('') +
      '</div>'
    );
  };
  /* gợi ý tài khoản, đối tượng, mã hàng cho các ô sửa tại chỗ: chỉ thêm khi có khung đang mở */
  UI.sauVe.push(() => {
    const pg = $('#page');
    if (pg && pg.querySelector('.vet102.mo') && !document.getElementById('dl-acc')) pg.insertAdjacentHTML('beforeend', UI.ps35.dls());
  });
})(window);
