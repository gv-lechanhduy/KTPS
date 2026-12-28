// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== GIAO DIỆN: ĐỌC SỔ PHỤ, CHỌN CẤU TRÚC, KÉO THẢ FILE · đuôi tên dùng riêng: 98 =====
   UI.chonTep(nhiều, cb)            mở hộp chọn file
   UI.nhanTep(files, nơi)           nhận file chọn hoặc kéo thả; nơi: sp | in | out | ps | nhap | xc | maytt | '' (tự xếp)
   UI.docSP({ files | text, noi })  cửa sổ xem trước: chọn cấu trúc, chọn cột, kiểm số dư, rồi mới nhận
   UI.thuSP(text, dán)              thử đọc chữ dán như sổ phụ; UI.bangSP(sp) khung báo đã đọc theo mẫu nào */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    E = KT.esc,
    $ = UI.$,
    S = () => KT.S,
    SK = KT.sk,
    LS = KT.ls,
    F = v => KT.f(v, true);
  let X = null; // { muc: [{ ten, ds, i, cfg, q, loi, khoa, tk, tg }], k, tab, chiLech, noi }

  /* ================= 1. NHẬN FILE ================= */
  UI.chonTep = (nhieu, cb) => {
    const i = document.createElement('input');
    i.type = 'file';
    i.multiple = nhieu;
    i.accept = KT.tep.DUOI + ',.zip';
    i.style.display = 'none';
    document.body.append(i);
    i.onchange = () => {
      const fs = [...i.files];
      i.remove();
      if (fs.length) cb(fs);
    };
    i.click();
  };
  const loiDoc = (x, e) => UI.toast('Không đọc được ' + x.name + ': ' + ((e && e.message) || e));
  /** một file → { loai: 'hd' | 'ps' | 'sp' | 'bang' | 'khoa', ds, i, t } */
  const xetTep = async (x, noi) => {
    if (/\.(zip|json)$/i.test(x.name) || (/\.xml$/i.test(x.name) && !/<Workbook/.test(await x.slice(0, 2000).text())))
      return { loai: /json$/i.test(x.name) ? 'luu' : 'hd' };
    const u = new Uint8Array(await x.arrayBuffer());
    if (/\.html?$/i.test(x.name) && u.length > 1e6 && /KTPS/.test(new TextDecoder().decode(u.subarray(0, 4000)))) return { loai: 'luu' };
    let ds;
    try {
      ds = await KT.tep.doc(x.name, u);
    } catch (e) {
      if (e.matKhau) return { loai: 'khoa', u };
      throw e;
    }
    const t = ds.map(KT.tep.tsv),
      ps = t.filter(UI.laPS).sort((p, q) => q.length - p.length)[0];
    if (ps) return { loai: 'ps', t: ps };
    ds.forEach(s => (s.ten = x.name));
    const i = SK.chonTrang(ds),
      q = SK.tuDoc(ds[i]).q;
    if (noi === 'sp' || noi === 'xc' || SK.laSoPhu(q)) return { loai: 'sp', ds, i };
    if (!noi) {
      const h = LS.docBang(ds, 'in', x.name);
      if (h.out.length) return { loai: 'hd' };
    }
    // bảng không có tên cột: mở cửa sổ cho người dùng chỉ cột, không tự đoán
    if (q.cach === 'doan' || (!q.gd.length && q.dau < 0)) return { loai: 'sp', ds, i };
    return { loai: 'bang', ds, i, t: t[ds.map(KT.tep.dongDu).reduce((m, n, k, a) => (n > a[m] ? k : m), 0)] };
  };
  UI.nhanTep = async (fs, noi) => {
    if (noi === 'maytt') return UI.nhanTep90(fs);
    if (noi === 'in' || noi === 'out') {
      // bảng đã định khoản đưa nhầm vào ô hóa đơn: nhận đúng loại
      for (const x of fs)
        if (/\.(xlsx|csv|txt|tsv)$/i.test(x.name))
          try {
            const r = await xetTep(x, noi);
            if (r.loai === 'ps') return UI.nhanPSLamSo(r.t);
          } catch (e) {
            console.warn(e);
          }
      return UI.nhanTepHD(fs, noi);
    }
    const sp = [],
      hd = [];
    let khac = null;
    for (const x of fs) {
      try {
        const r = await xetTep(x, noi);
        if (r.loai === 'luu') UI.toast('Đây là file sao lưu. Muốn mở lại dữ liệu thì bấm Nhập lại ở góc trái, dưới cùng');
        else if (r.loai === 'hd') hd.push(x);
        else if (r.loai === 'sp' || r.loai === 'khoa') sp.push(Object.assign({ ten: x.name }, r));
        else khac = r;
      } catch (e) {
        console.warn(e);
        loiDoc(x, e);
      }
    }
    if (hd.length) {
      if (UI.at !== 'lamso') UI.act.lsb({ dataset: { k: 'dua' } });
      await UI.nhanTepHD(hd, 'in');
    }
    if (sp.length) return UI.docSP({ muc: sp, noi: noi === 'sp' || (!noi && UI.at === 'lamso') ? 'lamso' : noi === 'xc' ? 'xc' : 'nhap' });
    if (khac) return khac.loai === 'ps' && (noi === 'sp' || UI.at === 'lamso') ? UI.nhanPSLamSo(khac.t) : UI.moPS(khac.t);
  };

  /* ================= 2. KÉO THẢ ================= */
  const coTep = e => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
  let sau = 0;
  const NOI = { xc: 'sổ phụ để đối chiếu', sp: 'sổ phụ ngân hàng', in: 'hóa đơn mua vào', out: 'hóa đơn bán ra' };
  const oTha = e => {
    const o = e.target && e.target.closest && e.target.closest('[data-tha]');
    if (o) return o.dataset.tha;
    return X && $('#sp98') ? 'them' : UI.at === 'nhap' ? 'nhap' : UI.at === 'maytt' ? 'maytt' : $('#page [data-tha=xc]') ? 'xc' : '';
  };
  const tat = () => {
    sau = 0;
    const m = $('#tha98');
    if (m) m.remove();
    document.querySelectorAll('.thaon98').forEach(x => x.classList.remove('thaon98'));
  };
  document.addEventListener('dragenter', e => {
    if (!coTep(e)) return;
    sau++;
    if (!$('#tha98')) document.body.insertAdjacentHTML('beforeend', '<div id="tha98" role="status"><span></span></div>');
  });
  document.addEventListener('dragover', e => {
    if (!coTep(e)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    const k = oTha(e),
      o = e.target.closest && e.target.closest('[data-tha]');
    document.querySelectorAll('.thaon98').forEach(x => x !== o && x.classList.remove('thaon98'));
    if (o) o.classList.add('thaon98');
    const t = $('#tha98 span');
    if (t)
      t.textContent = NOI[k]
        ? 'Thả để nhận là ' + NOI[k]
        : k === 'them'
          ? 'Thả để thêm sổ phụ'
          : 'Thả file vào đây: sổ phụ, hóa đơn, bảng Excel, PDF';
  });
  document.addEventListener('dragleave', e => {
    if (coTep(e) && --sau <= 0) tat();
  });
  document.addEventListener('drop', async e => {
    if (!coTep(e)) return;
    e.preventDefault(); // không để trình duyệt mở file đè lên phần mềm
    const k = oTha(e),
      fs = [...e.dataTransfer.files].filter(x => x.size || x.type);
    tat();
    if (!fs.length) return UI.toast('Hãy kéo từng file, không kéo cả thư mục');
    if (k !== 'them') return UI.nhanTep(fs, k);
    for (const x of fs)
      try {
        const r = await xetTep(x, 'sp');
        if (r.loai === 'sp' || r.loai === 'khoa') themMuc(Object.assign({ ten: x.name }, r));
        else UI.toast(x.name + ' không phải sổ phụ');
      } catch (er) {
        loiDoc(x, er);
      }
    X.k = X.muc.length - 1;
    ve();
  });

  /* ================= 3. CỬA SỔ ĐỌC SỔ PHỤ ================= */
  const tk112 = () => S().accounts.filter(a => /^112/.test(a.code));
  /** tài khoản kế toán ứng với sổ phụ: theo số tài khoản đã gặp, theo tên ngân hàng, hoặc tài khoản duy nhất */
  const chonTK = (q, san) => {
    const nho = (LS.dl().stk || {})[q.stk],
      ds = tk112(),
      ten = KT.imp.norm(q.nh);
    if (nho && KT.acc.has(nho)) return nho;
    const m = ten && ds.find(a => KT.imp.norm(a.name).includes(ten));
    return m ? m.code : san && KT.acc.has(san) ? san : '112';
  };
  const themMuc = m => {
    X.van = false;
    if (m.ds) {
      const { q, cfg } = SK.tuDoc(m.ds[m.i || 0]);
      Object.assign(m, { i: m.i || 0, q, cfg });
      m.tk = chonTK(q, X.tk);
    }
    X.muc.push(m);
  };
  UI.docSP = o => {
    X = { muc: [], k: 0, tab: '', chiLech: false, noi: o.noi || 'nhap', tk: o.tk || (UI.sub.lamso || {}).tk || '112', goc: o.text };
    if (o.text != null) themMuc({ ten: 'Bảng dán', ds: [SK.tuChu(o.text)], i: 0 });
    else o.muc.forEach(themMuc);
    if (o.cfg) {
      X.muc[0].cfg = o.cfg;
      tinh();
    }
    UI.modal('Đọc sổ phụ ngân hàng', '<div id="sp98"></div>', '<span></span>', true);
    ve();
  };
  const M = () => X.muc[X.k];
  const tinh = () => {
    const m = M();
    m.q = SK.hieu(m.ds[m.i], m.cfg);
  };
  const dat = doi => {
    const m = M();
    m.cfg = Object.assign({}, m.cfg, doi);
    m.sua = 1;
    m.dong = 0;
    X.van = false;
    tinh();
    ve();
  };
  const chon = (v, t, c) => '<option value="' + E(v) + '"' + (c === v ? ' selected' : '') + '>' + E(t) + '</option>';
  const chonMau = m => {
    const c = m.cfg.vai ? 'tay' : m.cfg.mau || '',
      luu = (S().impTpl || []).filter(x => x.sk);
    return (
      '<label class="f">Cấu trúc sổ phụ<select data-c="mau98">' +
      chon('', 'Tự nhận' + (m.q.mau && !m.cfg.mau && !m.cfg.vai ? ': ' + m.q.mau.ten : ''), c) +
      (c === 'tay' ? chon('tay', 'Theo cột bạn đã chọn', c) : '') +
      (luu.length ? '<optgroup label="Mẫu đã lưu">' + luu.map(x => chon('luu:' + x.name, x.name, c)).join('') + '</optgroup>' : '') +
      '<optgroup label="Theo ngân hàng">' +
      SK.MAU.map(x => chon(x.id, x.ten, c)).join('') +
      '</optgroup><optgroup label="Theo cách trình bày">' +
      SK.DANG.map(x => chon(x[0], x[1], c)).join('') +
      '</optgroup></select></label>'
    );
  };
  const bao = m => {
    const q = m.q,
      hop = (k, t) => '<div class="notice ' + k + '" id="bao98">' + t + '</div>',
      kiem = q.kiem.length
        ? '<ul>' + q.kiem.map(x => '<li>' + (x.ok ? '✓ ' : '✗ ') + E(x.t) + ': ' + E(x.ct) + '</li>').join('') + '</ul>'
        : '',
      tom = q.gd.length
        ? '<b>' +
          q.gd.length +
          ' giao dịch</b>, ' +
          D.fmt(q.tu) +
          ' đến ' +
          D.fmt(q.den) +
          '. ' +
          (q.dauKy != null
            ? 'Số dư đầu ' + F(q.dauKy) + ' + vào ' + F(q.vao) + ' − ra ' + F(q.ra) + ' = <b>' + F(q.cuoiKy) + '</b>.'
            : 'Tiền vào ' + F(q.vao) + ', tiền ra ' + F(q.ra) + '.')
        : '',
      mau =
        m.cfg.mau && q.mau && q.thieu && q.thieu.length > q.khop[1] / 2
          ? '<p>File này không giống mẫu ' +
            E(q.mau.ten) +
            ': không thấy cột ' +
            E(q.thieu.join(', ')) +
            '. Phần mềm đang đọc theo tên cột có trong file.</p>'
          : '';
    if (q.tin === 'khong')
      return hop(
        'bad',
        '<b>Chưa đọc được.</b> ' +
          E(q.loi || '') +
          ' Chọn cấu trúc khác ở trên, hoặc bấm vào ô phía trên từng cột trong bảng dưới để chỉ cột nào là gì.',
      );
    if (q.tin === 'chac') return hop('ok', tom + ' Khớp với số dư ngân hàng.' + mau);
    if (q.tin === 'xem') return hop('warn', tom + ' Đọc được, còn chỗ cần xem lại:' + kiem + mau);
    if (q.cach === 'doan')
      return hop(
        'warn',
        tom + ' <b>File không có tên cột nên các cột đang là đoán.</b> Xem bảng dưới, cột nào sai thì đổi ở ô phía trên cột đó.',
      );
    if (q.tin === 'chua')
      return hop('', tom + ' Sao kê này không in số dư nên phần mềm không tự kiểm được. Hãy so tổng vào, tổng ra với ngân hàng.' + mau);
    return hop('bad', '<b>Số không khớp.</b> ' + tom + ' Có thể sai cấu trúc, hoặc file thiếu dòng.' + kiem + mau);
  };
  const bangDoc = m => {
    const q = m.q,
      lech = q.gd.filter(t => t.sai || t.doan).length,
      ds = X.chiLech && lech ? q.gd.filter(t => t.sai || t.doan) : q.gd,
      coDu = q.gd.some(t => t.du != null);
    return (
      (lech
        ? '<label class="ro25"><input type="checkbox" data-c="lech98"' +
          (X.chiLech ? ' checked' : '') +
          '> Chỉ xem ' +
          lech +
          ' dòng lệch số dư hoặc chưa rõ thu chi</label>'
        : '') +
      '<div class="tw cao98"><table class="t"><thead><tr><th>Dòng</th><th>Ngày</th><th>Mã giao dịch</th><th>Nội dung</th><th class="r">Tiền vào</th><th class="r">Tiền ra</th>' +
      (coDu ? '<th class="r">Số dư</th>' : '') +
      '<th></th></tr></thead><tbody>' +
      ds
        .slice(0, 400)
        .map(
          t =>
            '<tr' +
            (t.sai || t.doan
              ? ' class="lech98" title="' + (t.sai ? 'Số dư dòng này không nối tiếp dòng trước' : 'Chưa chắc thu hay chi') + '"'
              : '') +
            '><td class="muted">' +
            (t.r + 1) +
            '</td><td class="nw">' +
            D.fmt(t.ng) +
            '</td><td>' +
            E(t.ref || '') +
            '</td><td>' +
            E(t.dg || '') +
            (t.dt ? '<div class="muted small">' + E(t.dt) + '</div>' : '') +
            '</td><td class="r nw">' +
            (t.vao ? F(t.vao) : '') +
            '</td><td class="r nw">' +
            (t.ra ? F(t.ra) : '') +
            '</td>' +
            (coDu ? '<td class="r nw">' + (t.du == null ? '' : F(t.du)) + '</td>' : '') +
            '<td><button class="btn sm" data-a="dao98" data-r="' +
            t.r +
            '" title="Đổi dòng này giữa tiền vào và tiền ra" aria-label="Đổi chiều dòng ' +
            (t.r + 1) +
            '">⇄</button></td></tr>',
        )
        .join('') +
      '</tbody></table></div>' +
      (ds.length > 400 ? '<p class="muted small">Đang hiện 400 dòng đầu, khi nhận vẫn đủ ' + q.gd.length + ' dòng.</p>' : '') +
      (q.bo.length
        ? '<details class="small"><summary>Không lấy ' +
          q.bo.length +
          ' dòng cộng, số dư, dòng thiếu số tiền</summary>' +
          q.bo
            .slice(0, 60)
            .map(b => '<div class="muted">Dòng ' + (b.r + 1) + ': ' + E(b.t) + '</div>')
            .join('') +
          '</details>'
        : '')
    );
  };
  /** bảng gốc của file, phía trên mỗi cột là ô chọn vai trò */
  const bangGoc = m => {
    const q = m.q,
      R = m.ds[m.i].rows,
      a = m.dong || Math.max(0, (q.dau < 0 ? 0 : q.dau) - 6),
      b = Math.min(R.length, a + 60),
      cot = Array.from({ length: q.rong }, (_, c) => c).filter(
        c => q.vai[c] || q.nhan[c] || R.slice(a, b).some(r => r && r[c] != null && String(r[c]).trim()),
      ),
      doc = new Set(q.gd.map(t => t.r));
    return (
      '<p class="muted">Dòng xanh là tiêu đề, dòng trắng là đã đọc, dòng mờ là không dùng. Cột nào sai thì đổi ở ô phía trên cột đó. Tiêu đề nằm dòng khác thì bấm vào số dòng ấy.</p><div class="tw cao98"><table class="t goc98"><thead><tr><th></th>' +
      cot
        .map(
          c =>
            '<th><select data-c="cot98" data-i="' +
            c +
            '" aria-label="Cột ' +
            (c + 1) +
            ' là gì"' +
            (q.vai[c] ? ' class="co98"' : '') +
            '>' +
            SK.VAI.map(v => chon(v[0], v[1], q.vai[c] || '')).join('') +
            '</select></th>',
        )
        .join('') +
      '</tr></thead><tbody>' +
      R.slice(a, b)
        .map((r, k) => {
          const i = a + k;
          return (
            '<tr class="' +
            (q.dau >= 0 && i >= q.dau && i < q.dau + q.soDau ? 'td98' : doc.has(i) ? '' : 'mo98') +
            '"><td><button class="lk" data-a="dau98" data-r="' +
            i +
            '" title="Lấy dòng này làm tiêu đề">' +
            (i + 1) +
            '</button></td>' +
            cot.map(c => '<td>' + E(r && r[c] != null ? String(r[c]).slice(0, 80) : '') + '</td>').join('') +
            '</tr>'
          );
        })
        .join('') +
      '</tbody></table></div><div class="row small">' +
      (a > 0 ? '<button class="btn sm" data-a="dong98" data-n="' + Math.max(0, a - 60) + '">Các dòng trước</button>' : '') +
      (b < R.length ? '<button class="btn sm" data-a="dong98" data-n="' + b + '">Các dòng sau</button>' : '') +
      '<span class="muted">Dòng ' +
      (a + 1) +
      ' đến ' +
      b +
      ' trong ' +
      R.length +
      '</span><span class="sp"></span><label class="ro25"><input type="checkbox" data-c="daoca98"' +
      (q.dao ? ' checked' : '') +
      '> Đổi chiều mọi dòng (Nợ là tiền vào)</label></div>'
    );
  };
  const nhanDuoc = () => X.muc.filter(m => m.q && m.q.gd.length);
  const ve = () => {
    const h = $('#sp98');
    if (!h || !X) return;
    const m = M(),
      q = m.q,
      w = h.querySelector('.cao98'),
      y = w ? [w.scrollTop, w.scrollLeft] : null,
      tab = X.tab || (q && (q.tin === 'khong' || q.tin === 'lech' || q.cach === 'doan') ? 'goc' : 'doc');
    const the =
      X.muc.length > 1
        ? '<div class="row the98">' +
          X.muc
            .map(
              (x, i) =>
                '<button class="btn sm' +
                (i === X.k ? ' pri' : '') +
                '" data-a="muc98" data-i="' +
                i +
                '">' +
                (!x.q ? '🔒 ' : x.q.tin === 'chac' ? '✓ ' : '! ') +
                E(x.ten.length > 34 ? x.ten.slice(0, 32) + '…' : x.ten) +
                '</button>',
            )
            .join('') +
          '</div>'
        : '';
    if (!q) {
      h.innerHTML =
        the +
        '<div class="notice' +
        (m.saiMK ? ' bad' : '') +
        '">' +
        (m.saiMK ? 'Mật khẩu chưa đúng. ' : '') +
        '<b>' +
        E(m.ten) +
        '</b> có mật khẩu. Ngân hàng thường ghi cách đặt mật khẩu trong email gửi kèm file. Mật khẩu chỉ dùng để mở file trên máy này, không lưu lại.</div><div class="row"><label class="f">Mật khẩu của file PDF<input type="password" id="mk98" autocomplete="off"></label><button class="btn pri" data-a="mo98">Mở file</button></div>';
    } else {
      const n = m.ds.length;
      h.innerHTML =
        the +
        '<div class="row dk98">' +
        chonMau(m) +
        (n > 1
          ? '<label class="f">Trang tính<select data-c="trang98">' +
            m.ds.map((s, i) => chon(String(i), s.name + ' (' + KT.tep.dongDu(s) + ' dòng)', String(m.i))).join('') +
            '</select></label>'
          : '') +
        '<label class="f">Ghi vào tài khoản<select data-c="tk98">' +
        tk112()
          .map(a => chon(a.code, a.code === '112' ? '112 Tài khoản ngân hàng chính' : a.code + ' ' + a.name, m.tk))
          .join('') +
        chon('+', 'Mở tài khoản mới' + (q.nh ? ' cho ' + q.nh : ''), m.tk) +
        '</select></label>' +
        (q.tien !== 'VND'
          ? '<label class="f">1 ' +
            E(q.tien) +
            ' = ? đồng<input data-c="gia98" inputmode="decimal" size="9" value="' +
            E(m.cfg.tyGia || '') +
            '" placeholder="Tỷ giá"></label>'
          : '') +
        '</div><p class="muted small tt98">' +
        [E(m.ten), q.nh && 'Ngân hàng: ' + E(q.nh), q.stk && 'Số tài khoản: ' + E(q.stk), q.tien !== 'VND' && 'Loại tiền: ' + E(q.tien)]
          .filter(Boolean)
          .join(' · ') +
        '</p>' +
        bao(m) +
        '<div class="tabs" role="tablist"><button data-a="tab98" data-t="doc" class="' +
        (tab === 'doc' ? 'on' : '') +
        '">Kết quả đọc (' +
        q.gd.length +
        ')</button><button data-a="tab98" data-t="goc" class="' +
        (tab === 'goc' ? 'on' : '') +
        '">Bảng gốc, chọn cột</button></div>' +
        (tab === 'doc' ? bangDoc(m) : bangGoc(m));
    }
    const c = nhanDuoc(),
      t = c.reduce((s, x) => s + x.q.gd.length, 0),
      lech = c.filter(x => x.q.tin === 'lech' || x.q.cach === 'doan'),
      thieuGia = c.some(x => x.q.tien !== 'VND' && !(x.cfg.tyGia > 0));
    $('#mfoot').innerHTML =
      (q && q.gd.length && (m.sua || m.cfg.vai) && !/^luu:/.test(m.cfg.mau || '')
        ? '<label class="ro25"><input type="checkbox" id="nho98" data-c="nho98"' +
          (m.nho === false ? '' : ' checked') +
          '> Nhớ cấu trúc này, lần sau tự dùng</label>'
        : '') +
      (lech.length && !thieuGia
        ? '<label class="ro25"><input type="checkbox" data-c="van98"' +
          (X.van ? ' checked' : '') +
          '> ' +
          (lech.some(x => x.q.tin === 'lech') ? 'Số không khớp, tôi vẫn nhận' : 'Tôi đã xem, các cột đúng rồi') +
          '</label>'
        : '') +
      '<span class="sp"></span><button class="btn" data-a="close">Hủy</button><button class="btn pri" data-a="ok98"' +
      (t && !thieuGia && (!lech.length || X.van) ? '' : ' disabled') +
      '>' +
      (thieuGia
        ? 'Nhập tỷ giá để tiếp tục'
        : t
          ? 'Nhận ' + t + ' giao dịch' + (c.length > 1 ? ' từ ' + c.length + ' file' : '')
          : 'Chưa có gì để nhận') +
      '</button>';
    if (y) {
      const w2 = h.querySelector('.cao98');
      if (w2) [w2.scrollTop, w2.scrollLeft] = y;
    }
  };

  /* ---- thao tác ---- */
  UI.act.muc98 = el => {
    Object.assign(X, { k: +el.dataset.i, tab: '', chiLech: false });
    ve();
  };
  UI.act.tab98 = el => {
    X.tab = el.dataset.t;
    ve();
  };
  UI.act.dong98 = el => {
    M().dong = +el.dataset.n;
    X.tab = 'goc';
    ve();
  };
  UI.act.dau98 = el => {
    X.tab = 'goc';
    const m = M();
    m.cfg = { mau: '', dau: +el.dataset.r, tyGia: m.cfg.tyGia };
    dat({});
  };
  UI.act.dao98 = el => {
    const r = +el.dataset.r,
      l = M().cfg.lat || [];
    dat({ lat: l.includes(r) ? l.filter(x => x !== r) : l.concat(r) });
  };
  UI.act.mo98 = async () => {
    const m = M(),
      mk = $('#mk98').value;
    if (!mk) return;
    try {
      const ds = await KT.tep.doc(m.ten, m.u, { matKhau: mk });
      ds.forEach(s => (s.ten = m.ten));
      const i = SK.chonTrang(ds),
        { q, cfg } = SK.tuDoc(ds[i]);
      Object.assign(m, { ds, i, q, cfg, u: null, tk: chonTK(q, X.tk) });
    } catch (e) {
      if (!e.matKhau) return loiDoc({ name: m.ten }, e);
      m.saiMK = 1;
    }
    ve();
  };
  UI.chg.mau98 = el => {
    if (el.value === 'tay') return;
    const m = M();
    m.cfg = { tyGia: m.cfg.tyGia };
    X.tab = '';
    dat({ mau: el.value });
  };
  UI.chg.trang98 = el => {
    const m = M();
    m.i = +el.value;
    const { q, cfg } = SK.tuDoc(m.ds[m.i]);
    Object.assign(m, { q, cfg, dong: 0 });
    X.tab = '';
    ve();
  };
  UI.chg.tk98 = el => {
    M().tk = el.value;
  };
  UI.chg.gia98 = el => dat({ tyGia: KT.num(el.value) });
  UI.chg.lech98 = el => {
    X.chiLech = el.checked;
    ve();
  };
  UI.chg.van98 = el => {
    X.van = el.checked;
    ve();
  };
  UI.chg.nho98 = el => {
    M().nho = el.checked;
  };
  UI.chg.cot98 = el => {
    const q = M().q,
      i = +el.dataset.i,
      v = el.value,
      vai = q.vai.slice();
    X.tab = 'goc';
    // mỗi vai trò một cột, trừ nội dung, mã giao dịch và phí
    if (v && !/^(dg|ref|fee)$/.test(v)) vai.forEach((x, c) => x === v && (vai[c] = ''));
    if (v === 'amt') vai.forEach((x, c) => /^(in|out)$/.test(x) && (vai[c] = ''));
    if (v === 'in' || v === 'out') vai.forEach((x, c) => /^(amt|sgn)$/.test(x) && (vai[c] = ''));
    vai[i] = v;
    dat({ mau: '', vai, dau: q.dau, dao: q.dao });
  };
  UI.chg.daoca98 = el => {
    const q = M().q;
    X.tab = 'goc';
    dat({ mau: '', vai: q.vai.slice(), dau: q.dau, dao: el.checked });
  };
  /** lưu cấu trúc người dùng đã chỉnh; cùng bố cục thì thay mẫu cũ */
  const luuMau = m => {
    const q = m.q,
      ds = (S().impTpl = (S().impTpl || []).filter(x => x.sig !== q.sig)),
      goc = 'Sổ phụ ' + (q.nh || m.ten.replace(/\.\w+$/, '')).slice(0, 40);
    let name = goc;
    for (let i = 2; ds.some(x => x.name === name); i++) name = goc + ' ' + i;
    ds.push({
      name,
      sig: q.sig,
      td: q.dau >= 0 ? SK.dongTen(m.ds[m.i].rows[q.dau]) : '',
      sk: 1,
      kieu: q.dau < 0 ? 'khong' : '',
      roles: q.vai.slice(),
      dao: q.dao,
      tk: m.tk,
      t: new Date().toISOString(),
    });
    KT.logAct('Lưu cấu trúc sổ phụ “' + name + '”', 1);
  };
  const moTK = ten => {
    let i = 1;
    while (KT.acc.has('1121' + i)) i++;
    S().accounts.push({ code: '1121' + i, name: 'Tiền gửi ' + (ten || 'ngân hàng'), type: 'A' });
    S().accounts.sort((a, b) => (a.code < b.code ? -1 : 1));
    KT.touch(true);
    return '1121' + i;
  };
  UI.act.ok98 = () => {
    const c = nhanDuoc();
    if (!c.length) return;
    KT.snapshot();
    const o = LS.dl();
    o.stk = o.stk || {};
    c.forEach(m => {
      if (m.tk === '+') m.tk = moTK(m.q.nh);
      if (m.q.stk) o.stk[m.q.stk] = m.tk;
      if ((m.sua || m.cfg.vai) && m.nho !== false && !/^luu:/.test(m.cfg.mau || '')) luuMau(m);
    });
    const noi = X.noi,
      goc = X.goc;
    UI.closeModal();
    if (noi === 'lamso') {
      let n = 0,
        tr = 0;
      c.forEach(m => {
        const r = LS.themSP(LS.tuSoPhu(m.q), m.tk, m.q.nh || m.ten.replace(/\.\w+$/, ''));
        n += r.n;
        tr += r.tr;
      });
      KT.touch(true);
      if (UI.at !== 'lamso') UI.act.lsb({ dataset: { k: 'dua' } });
      else UI.render();
      UI.toast('Đã nhận ' + n + ' dòng sổ phụ' + (tr ? ', bỏ ' + tr + ' dòng đã có' : ''));
    } else if (noi === 'xc') {
      KT.touch(true);
      UI.xcNhan(c[0].q, c[0].tk);
    } else {
      KT.touch(true);
      cho = c.slice(1);
      UI.nhapSoPhu({ q: c[0].q, goc, ten: c[0].ten, sheet: c[0].ds[c[0].i], cfg: c[0].cfg }, c[0].tk);
    }
    X = null;
  };
  /* nhập nhiều file ở màn Nhập từ sổ phụ: ghi xong file này thì mở file sau */
  let cho = [];
  UI.spCho = () => (cho.length ? '<button class="btn pri" data-a="tiep98">Tiếp: ' + E(cho[0].ten) + '</button>' : '');
  UI.act.tiep98 = () => {
    const m = cho.shift();
    if (m) UI.nhapSoPhu({ q: m.q, ten: m.ten, sheet: m.ds[m.i], cfg: m.cfg }, m.tk);
  };

  /* ================= 4. DÁN Ở MÀN NHẬP TỪ SỔ PHỤ ================= */
  UI.thuSP = (text, dan) => {
    if (!text.trim() || text.length > 8e6) return null;
    const sheet = SK.tuChu(text),
      { q, cfg } = SK.tuDoc(sheet);
    if (!SK.laSoPhu(q)) return null;
    if (dan && q.tin === 'lech') {
      UI.docSP({ text, noi: 'nhap' });
      return { mo: 1 };
    }
    return { q, goc: text, ten: 'Bảng dán', sheet, cfg };
  };
  UI.bangSP = sp => {
    const q = sp.q;
    return (
      '<div class="notice small ' +
      (q.tin === 'chac' ? 'ok' : 'warn') +
      '">' +
      (sp.ten !== 'Bảng dán' ? E(sp.ten) + '. ' : '') +
      'Đọc theo cấu trúc <b>' +
      E(sp.cfg && sp.cfg.vai ? 'bạn đã chọn' : q.mau ? q.mau.ten : 'tên cột trong bảng') +
      '</b>: ' +
      q.gd.length +
      ' giao dịch' +
      (q.dauKy != null ? ', số dư đầu ' + F(q.dauKy) + ', cuối ' + F(q.cuoiKy) : '') +
      (q.tin === 'chac' ? ', khớp số dư' : q.tin === 'chua' ? ', sao kê không in số dư nên hãy so tổng tiền' : ', cần xem lại') +
      '. <button class="btn sm" data-a="lai98">Xem lại, đổi cấu trúc</button></div>'
    );
  };
  UI.act.lai98 = () => {
    const sp = UI.imp.sp;
    if (sp) UI.docSP({ muc: [{ ten: sp.ten, ds: [sp.sheet], i: 0 }], noi: 'nhap', tk: UI.imp.tk, cfg: sp.cfg });
  };
})(window);
