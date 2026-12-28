// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== GIAO DIỆN: sổ theo quy định, đăng ký chứng từ, xuất tờ khai, sao lưu ===== */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    E = KT.esc,
    $ = UI.$,
    S = () => KT.S,
    R = KT.rep;

  /* ---------- bảng xuất Excel từ báo cáo ---------- */
  const expTable = r => {
    if (r.tables)
      return r.tables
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
            '</table>',
        )
        .join('<br>');
    return (
      '<table><tr><th colspan="' +
      r.cols.length +
      '">' +
      E((r.form ? r.form + ' – ' : '') + r.title + ' ' + (r.sub || '')) +
      '</th></tr><tr>' +
      r.cols.map(c => '<th>' + E(c.t) + '</th>').join('') +
      '</tr>' +
      r.rows
        .map(
          row =>
            '<tr>' +
            r.cols
              .map(c => {
                const v = row[c.k];
                const num = UI.isNumCol(c);
                return (
                  '<td>' +
                  (num && typeof v === 'number'
                    ? c.f === 'q' || c.f === '%'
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
      '</table>'
    );
  };
  /* ---------- xuất toàn bộ bảng trên màn hình hiện tại (tờ khai, bảng lương…) ---------- */
  UI.act.xlspage = () => {
    const page = $('#page');
    let h = '';
    page.querySelectorAll('.card').forEach(c => {
      const tb = c.querySelectorAll('table.t');
      if (!tb.length) return;
      const t = c.querySelector('h2');
      if (t) h += '<h3>' + E(t.textContent) + '</h3>';
      tb.forEach(x => {
        const k = x.cloneNode(true);
        k.querySelectorAll('input').forEach(i => {
          if (i.type === 'checkbox') i.replaceWith(i.checked ? 'x' : '');
          else i.replaceWith(i.value);
        });
        k.querySelectorAll('select').forEach(i => i.replaceWith(i.options[i.selectedIndex] ? i.options[i.selectedIndex].text : ''));
        k.querySelectorAll('button').forEach(b => b.remove());
        h += k.outerHTML + '<br>';
      });
    });
    const r = UI.routes[UI.at];
    UI.xls('ho-so-' + UI.at + '-' + D.today(), r.t, h);
  };
  const injectXls = () => {
    const ph = $('#page .ph');
    if (!ph || $('[data-a=xlspage]')) return;
    const b = document.createElement('button');
    b.className = 'btn noprint';
    b.dataset.a = 'xlspage';
    b.textContent = 'Xuất số liệu ra Excel';
    b.title = 'Tải toàn bộ bảng trên màn hình để đối chiếu hoặc nhập vào HTKK, VssID';
    ph.appendChild(b);
  };
  ['gtgt', 'tndn', 'tncn', 'bhxh', 'luong', 'lich', 'monbai'].forEach(id => {
    const r = UI.routes[id];
    if (r) r.after = injectXls;
  });

  /* ---------- điền số vào file XML do chính HTKK kết xuất ---------- */
  const dictGTGT = () => {
    const ser = KT.tax.vatSeries(KT.compute().last || D.today());
    const r = ser.find(x => x.per.key === UI.sub.gtgt) || ser[ser.length - 1];
    const fl = S().filings['gtgt:' + r.per.key] || {};
    const d = {};
    if (r.truc) return { name: '04/GTGT ' + r.per.label, d: Object.assign({}, r.c), pre: 'ct' };
    Object.keys(r.v).forEach(k => {
      if (typeof r.v[k] === 'number') d[k] = Math.round(r.v[k]);
    });
    ['23a', '24a', '32b', '34a', '39a'].forEach(k => {
      if (fl[k] !== '' && fl[k] != null) d[k] = Math.round(KT.num(fl[k]));
    });
    return { name: '01/GTGT ' + r.per.label, d, pre: 'ct' };
  };
  const dictTNDN = () => {
    const y = UI.sub.tndn || +(KT.compute().last || D.today()).slice(0, 4);
    const c = KT.tax.cit(y);
    const d = {};
    Object.keys(c.v).forEach(k => {
      if (typeof c.v[k] === 'number') d[k] = Math.round(c.v[k]);
    });
    return { name: '03/TNDN năm ' + y, d, pre: 'ct' };
  };
  UI.act.htkk = () => {
    if (UI.at === 'gtgt' && !KT.compute().first) {
      UI.toast('Chưa có số liệu để điền');
      return;
    }
    const g = UI.at === 'gtgt' ? dictGTGT() : dictTNDN();
    UI.hk = g;
    UI.modal(
      'Điền số vào file XML của HTKK – ' + g.name,
      '<p>Mình không có bản mô tả cấu trúc (XSD) chính thức của cơ quan thuế nên không tự dựng file XML từ đầu, vì file sai cấu trúc sẽ bị HTKK hoặc eTax từ chối. Cách an toàn là để chính HTKK tạo khung file, app chỉ điền số.</p><ol class="muted" style="margin:6px 0 10px;padding-left:20px"><li>Trong HTKK, tạo tờ khai đúng kỳ, ghi lại, rồi chọn <b>Kết xuất XML</b>.</li><li>Chọn file XML đó ở bên dưới. App điền các ô chỉ tiêu có thẻ tên <span class="mono">ct…</span> và tải file đã điền về.</li><li>Mở lại file trong HTKK (Tải tờ khai từ XML), kiểm tra từng chỉ tiêu, bấm Ghi rồi nộp như bình thường.</li></ol><input type="file" id="hkfile" accept=".xml,text/xml"><div id="hkres" style="margin-top:10px"></div>',
      '<button class="btn" data-a="close">Đóng</button>',
    );
  };
  document.addEventListener('change', e => {
    if (e.target.id !== 'hkfile' || !e.target.files[0]) return;
    const g = UI.hk;
    const rd = new FileReader();
    rd.onload = () => {
      const doc = new DOMParser().parseFromString(rd.result, 'application/xml');
      const out = $('#hkres');
      if (doc.querySelector('parsererror')) {
        out.innerHTML = '<div class="notice bad">File không phải XML hợp lệ.</div>';
        return;
      }
      const filled = [];
      const used = new Set();
      doc.querySelectorAll('*').forEach(el => {
        if (el.children.length) return;
        const m = el.localName.match(/^ct_?(\w+)$/i);
        if (!m) return;
        const k = Object.keys(g.d).find(x => x.toLowerCase() === m[1].toLowerCase());
        if (k == null) return;
        el.textContent = String(g.d[k]);
        filled.push(m[1]);
        used.add(k);
      });
      const missing = Object.keys(g.d).filter(k => !used.has(k));
      const xml = new XMLSerializer().serializeToString(doc);
      UI.hkxml = (xml.startsWith('<?xml') ? '' : '<?xml version="1.0" encoding="UTF-8"?>\n') + xml;
      UI.hkname = e.target.files[0].name.replace(/\.xml$/i, '') + '-dien-so.xml';
      out.innerHTML =
        '<div class="notice ' +
        (filled.length ? 'ok' : 'bad') +
        '">Đã điền ' +
        filled.length +
        ' chỉ tiêu' +
        (filled.length
          ? ': ' + filled.map(x => '[' + x + ']').join(' ')
          : '. Không thấy thẻ chỉ tiêu nào khớp, file này có thể không phải tờ khai ' + E(g.name.split(' ')[0]) + '.') +
        '</div>' +
        (missing.length
          ? '<div class="notice warn small" style="margin-top:6px">Không có thẻ tương ứng trong file nên chưa điền: ' +
            missing.map(x => '[' + x + ']').join(' ') +
            '. Nhập tay trong HTKK nếu cần.</div>'
          : '') +
        (filled.length ? '<p><button class="btn pri" data-a="hkdl">Tải file XML đã điền</button></p>' : '');
    };
    rd.readAsText(e.target.files[0], 'utf-8');
  });
  UI.act.hkdl = () => UI.saveBlob(UI.hkname, new Blob([UI.hkxml], { type: 'application/xml;charset=utf-8' }));
  const injectHtkk = () => {
    injectXls();
    const ph = $('#page .ph');
    if (!ph || $('[data-a=htkk]')) return;
    if (UI.at !== 'gtgt' && UI.at !== 'tndn') return;
    const b = document.createElement('button');
    b.className = 'btn pri noprint';
    b.dataset.a = 'htkk';
    b.textContent = 'Điền số vào XML của HTKK';
    ph.appendChild(b);
  };
  ['gtgt', 'tndn'].forEach(id => {
    if (UI.routes[id]) UI.routes[id].after = injectHtkk;
  });

  /* ---------- nhắc sao lưu ---------- */
  UI.backupPill = () => {
    if (!S().journal.length) return '';
    const lb = S().meta.lastBackup;
    const d = lb ? D.diff(lb, D.today()) : 999;
    return d > 7
      ? '<span class="pill warn" data-a="go" data-id="ht" style="cursor:pointer" title="Mở mục Công ty và hệ thống để xuất file sao lưu">' +
          (lb ? 'Sao lưu cách ' + d + ' ngày' : 'Chưa sao lưu file') +
          '</span>'
      : '';
  };
  UI.act.backup.boc(tiep => {
    S().meta.lastBackup = D.today();
    KT.touch(true);
    tiep();
    setTimeout(() => UI.render(), 50);
  });
  UI.act.snaprest = el =>
    UI.ask(
      'Khôi phục dữ liệu về bản chụp ngày ' + E(el.dataset.k.slice(5)) + '? Dữ liệu hiện tại sẽ bị thay thế (nên xuất sao lưu trước).',
      'Khôi phục',
      async () => {
        try {
          await KT.snapRestore(el.dataset.k);
          UI.initPer();
          UI.go('dash');
          UI.toast('Đã khôi phục');
        } catch (e) {
          UI.toast(e.message);
        }
      },
      true,
    );
  if (UI.routes.ht)
    UI.routes.ht.after = async () => {
      const box = $('#snaps');
      if (!box) return;
      const l = await KT.snapList();
      box.innerHTML = l.length
        ? '<h3 style="margin:12px 0 6px">Bản chụp tự động (7 ngày gần nhất)</h3><div class="row">' +
          l.map(k => '<button class="btn sm" data-a="snaprest" data-k="' + E(k) + '">' + D.fmt(k.slice(5)) + '</button>').join('') +
          '</div><div class="muted small" style="margin-top:4px">Lưu cùng trình duyệt này, chỉ cứu được lỗi sửa nhầm. Không thay thế file sao lưu cất ở nơi khác.</div>'
        : '';
    };

  /* ---------- Sổ đăng ký và lưu trữ chứng từ ---------- */
  UI.route('ctu', 'Sổ theo dõi chứng từ', 'Sổ sách & báo cáo', true, () => {
    const p = UI.P();
    const o = (UI.sub.ctu = Object.assign({ f: '' }, UI.sub.ctu));
    const { rows: all, gaps, sum } = R.dangKy(p.from, p.to);
    let rows = all;
    const kemMiss = r => (r.kem && !r.auto ? r.kem.filter(x => x.r && !x.ok).length : 0),
      bad = r => r.fl.some(x => x[0] === 'bad' || x[0] === 'warn');
    if (o.f === 'goc') rows = all.filter(r => !r.goc && !r.auto);
    else if (o.f === 'auto') rows = all.filter(r => r.auto);
    else if (o.f === 'tay') rows = all.filter(r => !r.auto);
    else if (o.f === 'kem') rows = all.filter(r => kemMiss(r) > 0);
    else if (o.f === 'du') rows = all.filter(r => !r.auto && r.kem && !kemMiss(r));
    else if (o.f === 'luu') rows = all.filter(r => !r.auto && !r.luu);
    else if (o.f === 'van') rows = all.filter(bad);
    const TY = [
        ['', 'Tất cả'],
        ['PT', 'Phiếu thu'],
        ['PC', 'Phiếu chi'],
        ['BC', 'Báo Có'],
        ['BN', 'Báo Nợ'],
        ['MH', 'Mua vào'],
        ['HD', 'Bán ra'],
        ['PN', 'Nhập kho'],
        ['PX', 'Xuất kho'],
        ['*', 'Loại khác'],
      ],
      known = TY.map(x => x[0]).filter(x => x && x !== '*'),
      isTy = (r, k) => !k || (k === '*' ? !known.includes(r.vt) : r.vt === k);
    const tyBar =
      '<div class="tabs" role="tablist">' +
      TY.map(x => [x, all.filter(r => isTy(r, x[0])).length])
        .filter(x => x[1] || !x[0][0])
        .map(
          ([x, n]) =>
            '<button class="' +
            ((o.vt || '') === x[0] ? 'on' : '') +
            '" data-a="cttype" data-k="' +
            x[0] +
            '">' +
            x[1] +
            ' <span class="faint">' +
            n +
            '</span></button>',
        )
        .join('') +
      '</div>';
    rows = rows.filter(r => isTy(r, o.vt));
    if (o.q) {
      const nq = KT.imp.norm(o.q);
      rows = rows.filter(r => KT.imp.norm(r.key + ' ' + r.dg + ' ' + r.pt + ' ' + r.hd).includes(nq));
    }
    const manual = all.filter(r => !r.auto);
    const miss = manual.filter(r => !r.goc).length,
      nbad = all.filter(bad).length;
    const yEnd = D.iso(+p.to.slice(0, 4), 12, 31);
    const must = D.addDays(yEnd, 365);
    const inp = (r, k, w) =>
      '<input data-c="vdoc" data-id="' +
      E(r.id) +
      '" data-k="' +
      k +
      '" value="' +
      E(r[k]) +
      '" style="width:' +
      w +
      'px"' +
      (r.auto ? ' disabled' : '') +
      '>';
    const sel = (v, t) => '<option value="' + v + '"' + (o.f === v ? ' selected' : '') + '>' + t + '</option>';
    const kpi = (cls, l, v, s) =>
      '<div class="kpi ' + cls + '"><div class="l">' + l + '</div><div class="v">' + v + '</div><div class="s">' + s + '</div></div>';
    const row = r => {
      const fl = r.fl
        .map(
          x =>
            '<div class="small" style="color:var(--' +
            (x[0] === 'bad' ? 'bad' : x[0] === 'warn' ? 'warn' : 'ink2') +
            ')">' +
            (x[0] === 'info' ? 'Lưu ý: ' : x[0] === 'warn' ? 'Kiểm tra: ' : 'Lỗi: ') +
            E(x[1]) +
            '</div>',
        )
        .join('');
      return (
        '<tr class="' +
        (r.auto ? 'auto' : '') +
        (o.sel === r.id ? ' sel' : '') +
        '"><td class="nw"><button class="lk" data-a="ctsel" data-id="' +
        E(r.id) +
        '" title="Xem bút toán và hồ sơ của chứng từ này">' +
        E(r.key || '(chưa có số)') +
        '</button>' +
        (r.key
          ? '<div><button class="btn sm" data-a="ctups" data-k="' +
            E(r.key) +
            '" title="Mở các dòng của chứng từ này trong Sổ PS">Sổ PS (' +
            r.n +
            ')</button></div>'
          : '') +
        '</td><td class="nw">' +
        D.fmt(r.date) +
        '</td><td class="nw">' +
        E(r.loai) +
        '</td><td style="min-width:260px">' +
        E(r.dg) +
        fl +
        '</td><td class="nw">' +
        E(r.hd) +
        '</td><td class="nw">' +
        E(r.pt) +
        '</td><td class="r nw">' +
        KT.f(r.tot) +
        '</td><td class="c"><input type="checkbox" data-c="vdoc" data-id="' +
        E(r.id) +
        '" data-k="goc"' +
        (r.goc ? ' checked' : '') +
        (r.auto ? ' disabled' : '') +
        '></td><td class="c nw">' +
        (r.kem
          ? '<button class="btn sm' +
            (kemMiss(r) ? ' dng' : '') +
            '" data-a="kemopen" data-id="' +
            E(r.id) +
            '">' +
            r.kem.filter(x => x.ok).length +
            '/' +
            r.kem.length +
            (kemMiss(r) ? ' · thiếu ' + kemMiss(r) : '') +
            '</button>'
          : '<span class="faint">—</span>') +
        '</td><td>' +
        inp(r, 'luu', 130) +
        '</td><td>' +
        inp(r, 'to', 50) +
        '</td><td>' +
        inp(r, 'ghi', 150) +
        '</td><td class="nw">' +
        D.fmt(r.han) +
        '</td></tr>'
      );
    };
    const kb = (t, b) => '<details class="help"><summary>' + t + '</summary>' + b + '</details>';
    const help = kb(
      'Hiểu đúng: chứng từ gốc, chứng từ kế toán, hóa đơn và Sổ PS khác nhau thế nào',
      '<ul class="muted small" style="margin:6px 0;padding-left:18px;line-height:1.55">' +
        '<li><b>Chứng từ gốc</b>: bằng chứng giao dịch đã xảy ra, thường đến từ bên ngoài hoặc do hai bên cùng lập: hóa đơn, hợp đồng, biên bản giao nhận, biên bản nghiệm thu, giấy báo Nợ/Có của ngân hàng, bảng kê thu mua, giấy đề nghị, quyết định.</li>' +
        '<li><b>Chứng từ kế toán</b>: do đơn vị lập để ghi sổ, dựa trên chứng từ gốc: phiếu thu, phiếu chi, phiếu nhập, phiếu xuất kho, bảng lương, bảng phân bổ, bảng trích khấu hao. Mỗi chứng từ có số, ngày, nội dung, số tiền, người lập, người ký.</li>' +
        '<li><b>Hóa đơn</b>: chứng từ thuế do người bán lập khi bán hàng, cung cấp dịch vụ. Hóa đơn mua vào là chứng từ gốc của khoản mua, đồng thời là căn cứ khấu trừ GTGT và tính chi phí. Hóa đơn bán ra do đơn vị lập, quản lý ở mục Quản lý hóa đơn.</li>' +
        '<li><b>Sổ PS</b>: sổ ghi các bút toán Nợ/Có. Mỗi dòng ở Sổ PS phải truy được về một số chứng từ, và mỗi số chứng từ phải truy được về hồ sơ gốc. Màn này nối hai đầu đó: <b>Sổ PS ⇄ chứng từ kế toán ⇄ hồ sơ gốc và hóa đơn</b>.</li></ul>' +
        '<div class="small" style="margin:6px 0"><b>Quản lý đúng quy định (nguyên tắc chung):</b></div><ul class="muted small" style="margin:6px 0;padding-left:18px;line-height:1.55">' +
        '<li>Mọi nghiệp vụ phát sinh phải có chứng từ; chứng từ phải có đủ nội dung bắt buộc (tên, số, ngày, bên liên quan, nội dung, số tiền, chữ ký) và được ghi sổ đúng ngày thực tế phát sinh (Luật Kế toán 2015, phần chứng từ kế toán).</li>' +
        '<li>Đánh số liên tục theo từng loại; không xé, không tẩy xóa; sai thì lập chứng từ điều chỉnh, thay thế. Cột cảnh báo đứt số, trùng số ở bảng bên dưới giúp việc này.</li>' +
        '<li>Hóa đơn mua vào: giữ bản hóa đơn (điện tử hoặc giấy), đối chiếu tên, MST, địa chỉ người mua, số tiền. Hóa đơn từ ' +
        KT.f((S().legal.gtgt || {}).nguongTienMat || 5000000) +
        ' trở lên cần thanh toán không dùng tiền mặt mới được khấu trừ GTGT.</li>' +
        '<li>Không có hóa đơn: không khấu trừ GTGT; việc tính vào chi phí được trừ phụ thuộc hồ sơ hợp lệ (xem Quản lý hóa đơn &gt; Mua không hóa đơn).</li>' +
        '<li>Lưu trữ: chứng từ dùng ghi sổ, sổ kế toán, báo cáo tài chính năm lưu ít nhất 10 năm; tài liệu quản lý, điều hành ít nhất 5 năm (Luật Kế toán 2015, Điều 41); đưa vào lưu trữ trong 12 tháng sau khi kết thúc năm kế toán. Ghi rõ nơi lưu (tủ, quyển) để tra cứu.</li></ul>' +
        '<div class="muted small">Đây là hướng dẫn chung, mình chưa đối chiếu từng điều khoản với văn bản gốc. Hãy đối chiếu quy định hiện hành (Luật Kế toán, Nghị định về hóa đơn, chứng từ) hoặc hỏi cơ quan thuế khi có việc cụ thể.</div>',
    );
    const cur = o.sel ? all.find(r => r.id === o.sel) : null;
    const det = r =>
      '<aside class="card dt"><div class="row"><h2 style="flex:1">' +
      E(r.key || '(chưa có số)') +
      '</h2><button class="btn sm" data-a="ctsel" data-id="' +
      E(r.id) +
      '">Đóng</button></div><div class="muted small">' +
      E(r.loai || 'Chứng từ') +
      ', ngày ' +
      D.fmt(r.date) +
      (r.auto ? ', bút toán tự sinh' : '') +
      '</div>' +
      '<div class="tw" style="max-height:34vh"><table class="t"><thead><tr><th>Diễn giải</th><th>Nợ</th><th>Có</th><th class="r">Số tiền</th></tr></thead><tbody>' +
      r.lines
        .map(
          l =>
            '<tr><td>' +
            E(l.dg) +
            '</td><td title="' +
            E(KT.acc.name(l.no)) +
            '">' +
            E(l.no) +
            '</td><td title="' +
            E(KT.acc.name(l.co)) +
            '">' +
            E(l.co) +
            '</td><td class="r nw">' +
            KT.f(l.amt) +
            '</td></tr>',
        )
        .join('') +
      '</tbody></table></div>' +
      (KT.soBox ? KT.soBox(r.lines) : '') +
      (r.kem
        ? '<h3 style="margin:12px 0 4px">Hồ sơ đi kèm</h3>' +
          r.kem.map((d, i) => UI.giay30(d, { d: r.id, ok: d.ok, chk: 'data-c="ctkem" data-n="' + i + '"' })).join('') +
          UI.chan30()
        : '') +
      (r.fl.length ? '<div class="notice small">' + r.fl.map(x => E(x[1])).join('<br>') + '</div>' : '') +
      (r.auto
        ? ''
        : '<label class="f">Nơi lưu (tủ, quyển)<input data-c="vdoc" data-id="' +
          E(r.id) +
          '" data-k="luu" value="' +
          E(r.luu) +
          '" placeholder="Ví dụ: Tủ 2, quyển 12"></label>') +
      '<div class="row" style="margin-top:10px"><button class="btn" data-a="vprint" data-k="' +
      E(r.key) +
      '" data-d="' +
      r.date +
      '">Xem và in phiếu</button><button class="btn" data-a="ctups" data-k="' +
      E(r.key) +
      '">Sửa ở Sổ PS</button></div></aside>';
    const how =
      '<div class="notice small"><b>Cách đối chiếu với Sổ PS:</b> (1) Bấm “Sổ PS (n)” ở mỗi dòng để mở đúng các dòng bút toán của chứng từ đó. (2) Chứng từ tô lỗi/kiểm tra cần sửa ở Sổ PS (thiếu số CT, thiếu số hóa đơn…). (3) Đã có bản gốc thì tích “Đã có gốc”, ghi nơi lưu. (4) Cuối kỳ lọc “Có vấn đề” và “Chưa có chứng từ gốc” cho tới khi hết.</div>';
    return (
      '<div class="ph"><div><h1>Sổ theo dõi chứng từ</h1><div class="sub">Mọi chứng từ, lập tay hay nhập từ sổ phụ, Excel, đều có một dòng: bút toán, hồ sơ đã có, hồ sơ còn thiếu, nơi lưu. Kỳ: ' +
      E(p.label) +
      '.</div></div></div>' +
      '<div class="grid g4">' +
      kpi(
        '',
        'Sổ PS trong kỳ',
        sum.lines,
        'dòng bút toán, gom thành ' +
          all.length +
          ' chứng từ (' +
          manual.length +
          ' nhập tay, ' +
          (all.length - manual.length) +
          ' tự sinh), tổng ' +
          KT.f(sum.tot),
      ) +
      kpi(
        sum.noCt ? 'bad' : 'ok',
        'Dòng Sổ PS chưa có số CT',
        sum.noCt,
        sum.noCt ? 'Phải bổ sung số chứng từ ở Sổ PS' : 'Mọi dòng đều có số chứng từ',
      ) +
      kpi(nbad ? 'bad' : 'ok', 'Chứng từ có vấn đề', nbad, 'Thiếu số hóa đơn, số trùng, thanh toán tiền mặt…') +
      kpi(miss ? 'bad' : 'ok', 'Chưa xác nhận có chứng từ gốc', miss, 'Tích “Đã có gốc” khi đã đối chiếu bản giấy/bản điện tử') +
      kpi(
        gaps.length ? 'bad' : 'ok',
        'Số chứng từ bị đứt',
        gaps.reduce((s, g) => s + g.miss.length, 0),
        gaps.length ? gaps.map(g => E(g.k) + ': ' + g.miss.slice(0, 6).join(', ')).join(' · ') : 'Dãy số liên tục',
      ) +
      kpi(
        '',
        'Phải đưa vào lưu trữ trước',
        '<span style="font-size:17px">' + D.fmt(must) + '</span>',
        'Trong 12 tháng sau khi kết thúc năm kế toán',
      ) +
      '</div>' +
      tyBar +
      '<div class="card"><div class="row"><label class="f">Lọc<select data-c="subo" data-o="ctu" data-k="f">' +
      sel('', 'Tất cả') +
      sel('van', 'Có vấn đề cần xử lý') +
      sel('tay', 'Chỉ chứng từ nhập tay') +
      sel('goc', 'Chưa có chứng từ gốc') +
      sel('kem', 'Còn thiếu hồ sơ bắt buộc') +
      sel('du', 'Đã đủ hồ sơ') +
      sel('luu', 'Chưa ghi nơi lưu') +
      sel('auto', 'Chỉ bút toán tự sinh') +
      '</select></label><label class="f">Tìm<input data-c="ctq" value="' +
      E(o.q || '') +
      '" placeholder="Số CT, diễn giải, đối tượng, số HĐ" size="30"></label><span class="muted small">Đang hiện ' +
      rows.length +
      '/' +
      all.length +
      ' chứng từ, ' +
      KT.f(
        rows.reduce((q, r) => q + r.tot, 0),
        1,
      ) +
      '</span><span class="sp" style="flex:1"></span><button class="btn" data-a="ctuall">Đánh dấu đã có gốc (đang lọc)</button><button class="btn" data-a="ctuxls">Xuất sổ đăng ký (Excel)</button></div></div>' +
      '<div class="' +
      (cur ? 'split' : '') +
      '"><div class="card flat"><div class="tw" style="max-height:calc(100vh - 230px)"><table class="t" style="min-width:1250px"><thead><tr><th>Số CT</th><th>Ngày</th><th>Loại</th><th>Nội dung và đối chiếu</th><th>Số HĐ</th><th>Đối tượng</th><th class="r">Số tiền</th><th class="c">Đã có gốc</th><th class="c">Hồ sơ kèm</th><th>Nơi lưu (tủ/quyển)</th><th>Số tờ</th><th>Ghi chú</th><th>Lưu đến</th></tr></thead><tbody>' +
      (rows.slice(0, 500).map(row).join('') ||
        '<tr><td colspan="13" class="muted" style="padding:14px">Không có chứng từ nào theo bộ lọc này.</td></tr>') +
      '</tbody></table></div>' +
      (rows.length > 500
        ? '<div class="muted small" style="padding:6px 10px">Hiện 500 chứng từ đầu; lọc hoặc đổi kỳ để xem tiếp.</div>'
        : '') +
      '</div>' +
      (cur ? det(cur) : '') +
      '</div>' +
      how +
      help +
      '<div class="notice small"><b>Thời hạn lưu trữ (Luật Kế toán 2015, Điều 41):</b> chứng từ dùng trực tiếp để ghi sổ và lập báo cáo tài chính, sổ kế toán và báo cáo tài chính năm lưu ít nhất 10 năm; tài liệu dùng cho quản lý, điều hành lưu ít nhất 5 năm; tài liệu có tính sử liệu lưu vĩnh viễn. Cột “Lưu đến” tính mặc định 10 năm; chỉnh theo thực tế nếu loại tài liệu khác.</div>'
    );
  });
  UI.act.ctups = el => {
    UI.locPs(el.dataset.k || '');
    UI.go('ps');
  };
  UI.act.ctsel = el => {
    const o = (UI.sub.ctu = UI.sub.ctu || {});
    o.sel = o.sel === el.dataset.id ? '' : el.dataset.id;
    UI.render();
  };
  UI.act.cttype = el => {
    (UI.sub.ctu = UI.sub.ctu || {}).vt = el.dataset.k;
    UI.sub.ctu.sel = '';
    UI.render();
  };
  UI.chg.ctq = el => {
    UI.sub.ctu.q = el.value;
    UI.render();
  };
  UI.chg.ctkem = el => {
    const id = UI.sub.ctu.sel;
    UI.tichGiay(id, KT.giayCT(id)[+el.dataset.n].t, el.checked);
  };
  UI.act.kemopen = el => {
    const kem = KT.giayCT(el.dataset.id);
    if (!kem) return UI.toast('Chưa nhận ra nghiệp vụ. Ghi rõ diễn giải ở Sổ PS thì phần mềm gợi ý được giấy tờ');
    UI.modal(
      'Hồ sơ, chứng từ đi kèm · ' + el.dataset.id.split('|')[0],
      '<p class="muted small">Tích khi đã có. Mục “cần” nên có đủ để chứng từ hợp lệ.</p>' +
        kem
          .map((d, i) =>
            UI.giay30(d, { d: el.dataset.id, ok: d.ok, chk: 'data-i="kemchk" data-n="' + i + '" data-id="' + E(el.dataset.id) + '"' }),
          )
          .join('') +
        UI.chan30(),
      '<button class="btn pri" data-a="close">Xong</button>',
    );
  };
  UI.chg.kemchk = el => {
    const id = el.dataset.id;
    UI.tichGiay(id, KT.giayCT(id)[+el.dataset.n].t, el.checked);
    UI.act.kemopen({ dataset: { id } });
  };
  UI.chg.vdoc = el => {
    if (el.dataset.k === 'goc') return UI.tichGiay(el.dataset.id, '', el.checked);
    const d = (S().vdoc = S().vdoc || {});
    const o = (d[el.dataset.id] = d[el.dataset.id] || {});
    o[el.dataset.k] = el.type === 'checkbox' ? el.checked : el.value.trim();
    KT.touch(true);
    if (el.type === 'checkbox') UI.render();
  };
  UI.act.ctuall = () => {
    const p = UI.P();
    const f = UI.sub.ctu.f;
    const { rows } = R.dangKy(p.from, p.to);
    rows.filter(r => !r.auto && !r.noCt && !r.goc && (f !== 'goc' || !r.goc)).forEach(r => KT.datGiay(r.id, '', true));
    KT.touch(true);
    UI.render();
    UI.toast('Đã đánh dấu');
  };
  UI.act.ctuxls = () => {
    const p = UI.P();
    const { rows } = R.dangKy(p.from, p.to);
    UI.xls(
      'so-dang-ky-chung-tu',
      'SỔ ĐĂNG KÝ CHỨNG TỪ – ' + p.label,
      '<table><tr><th>Số CT</th><th>Ngày</th><th>Loại</th><th>Nội dung</th><th>Số HĐ</th><th>Đối tượng</th><th>Số tiền</th><th>Đã có gốc</th><th>Nơi lưu</th><th>Số tờ</th><th>Ghi chú</th><th>Lưu đến</th><th>Đối chiếu Sổ PS</th></tr>' +
        rows
          .map(
            r =>
              '<tr><td>' +
              E(r.key) +
              '</td><td>' +
              D.fmt(r.date) +
              '</td><td>' +
              E(r.loai) +
              '</td><td>' +
              E(r.dg) +
              '</td><td>' +
              E(r.hd) +
              '</td><td>' +
              E(r.pt) +
              '</td><td>' +
              Math.round(r.tot) +
              '</td><td>' +
              (r.goc ? 'x' : '') +
              '</td><td>' +
              E(r.luu) +
              '</td><td>' +
              E(r.to) +
              '</td><td>' +
              E(r.ghi) +
              '</td><td>' +
              D.fmt(r.han) +
              '</td><td>' +
              E(r.n + ' dòng' + (r.fl.length ? '; ' + r.fl.map(x => x[1]).join('; ') : '')) +
              '</td></tr>',
          )
          .join('') +
        '</table>',
    );
  };

  /* ---------- Hồ sơ sổ sách theo quy định ---------- */
  UI.route('luat', 'Hồ sơ sổ sách theo luật', 'Sổ sách & báo cáo', true, () => {
    const p = UI.P();
    const L = KT.compute();
    const y = +p.to.slice(0, 4);
    const go = (id, sub) =>
      '<button class="btn sm" data-a="go" data-id="' +
      id +
      '"' +
      (sub ? " data-sub='" + E(JSON.stringify(sub)) + "'" : '') +
      '>Mở</button>';
    const bk = r =>
      ({
        socai: { r: 'socai', tk: '112' },
        nhatky: { r: 'nhatky' },
        cdps: { r: 'cdps' },
        q111: { r: 'soquy', qk: '111' },
        q112: { r: 'soquy', qk: '112' },
        cn: { r: 'congno', cn: '131' },
        nxt: { r: 'nxt' },
        tk: { r: 'thekho' },
        tscd: { r: 'tscd' },
        cp: { r: 'chiphi' },
        bh: { r: 'banhang' },
      })[r];
    const rows = [
      ['Sổ Nhật ký chung', 'Sổ tổng hợp, ghi theo thứ tự thời gian', 'sach', { bk: bk('nhatky') }],
      ['Sổ Cái từng tài khoản', 'Sổ tổng hợp', 'sach', { bk: bk('socai') }],
      ['Bảng cân đối số phát sinh', 'Đối chiếu số liệu tổng hợp', 'sach', { bk: bk('cdps') }],
      ['Sổ quỹ tiền mặt', 'Chi tiết, kiêm nhật ký thu chi tiền mặt', 'sach', { bk: bk('q111') }],
      ['Sổ tiền gửi ngân hàng', 'Chi tiết, kiêm nhật ký thu chi tiền gửi', 'sach', { bk: bk('q112') }],
      ['Sổ chi tiết công nợ phải thu, phải trả', 'Theo từng đối tượng (chọn Sổ cái + đối tượng)', 'sach', { bk: bk('cn') }],
      ['Sổ chi tiết vật liệu, hàng hóa; thẻ kho; nhập xuất tồn', 'Chi tiết hàng tồn kho', 'sach', { bk: bk('nxt') }],
      ['Sổ tài sản cố định', 'Chi tiết TSCĐ, hao mòn', 'sach', { bk: bk('tscd') }],
      ['Sổ chi phí sản xuất, kinh doanh', 'Chi tiết chi phí theo tài khoản', 'sach', { bk: bk('cp') }],
      ['Sổ chi tiết bán hàng', 'Chi tiết doanh thu', 'sach', { bk: bk('bh') }],
      ['Sổ theo dõi thuế GTGT (bảng kê hóa đơn)', 'Phục vụ tờ khai 01/GTGT', 'gtgt', {}],
      [
        'Sổ theo dõi hóa đơn bán ra, mua vào',
        'Số, ký hiệu, tình trạng: hợp lệ, điều chỉnh, thay thế, bị từ chối cấp mã, rủi ro; nhảy số, trùng số',
        'hoadon',
        {},
      ],
      ['Sổ đăng ký và lưu trữ chứng từ', 'Quản lý chứng từ gốc, đứt số, thời hạn lưu', 'ctu', {}],
      ['Báo cáo tài chính năm B01, B02, B03, B09', 'Lập cuối năm tài chính', 'bctc', {}],
    ];
    const ne = L.issues.filter(i => i.sev === 'err').length;
    const lock = S().lockedUntil;
    const yEnd = D.iso(y, 12, 31);
    const check = [
      ['Dữ liệu PS không còn lỗi', ne === 0, ne ? ne + ' lỗi cần sửa' : 'Đạt'],
      ['Bảng cân đối số phát sinh cân', R.cdps(D.iso(y, 1, 1), yEnd).ok, ''],
      ['Bảng cân đối kế toán cân', Math.abs(R.b01(yEnd).diff) < 1, ''],
      ['Đã khóa sổ đến cuối năm', !!lock && lock >= yEnd, lock ? 'Đang khóa đến ' + D.fmt(lock) : 'Chưa khóa sổ'],
      [
        'Chứng từ nhập tay đã xác nhận có bản gốc',
        R.dangKy(D.iso(y, 1, 1), yEnd).rows.filter(r => !r.auto && !r.goc).length === 0,
        'Xem mục Đăng ký chứng từ',
      ],
      ['Đã xuất sao lưu trong 7 ngày', !!S().meta.lastBackup && D.diff(S().meta.lastBackup, D.today()) <= 7, ''],
    ];
    return (
      '<div class="ph"><div><h1>Hồ sơ sổ sách theo quy định</h1><div class="sub">Bộ sổ kế toán tối thiểu một doanh nghiệp cần có, kèm danh sách kiểm tra trước khi chốt năm ' +
      y +
      '.</div></div><span class="sp"></span><button class="btn pri" data-a="bundle">Xuất bộ sổ cả năm ' +
      y +
      ' (Excel)</button></div>' +
      '<div class="notice small">Theo Luật Kế toán 2015, sổ kế toán gồm sổ tổng hợp (Nhật ký, Sổ cái) và sổ chi tiết. Thông tư 99/2025/TT-BTC cho phép doanh nghiệp tự thiết kế và bổ sung biểu mẫu sổ, miễn đủ nội dung và đúng Điều 24 Luật Kế toán; mẫu tại phụ lục chỉ để tham khảo. Mỗi đơn vị chỉ dùng một hệ thống sổ cho một kỳ kế toán. Sổ khóa tại thời điểm kết thúc kỳ để lập báo cáo tài chính. Việc in, ký, đóng dấu sổ điện tử và hình thức lưu trữ điện tử cần đối chiếu Nghị định 174/2016/NĐ-CP và quy định hiện hành, mình chưa kiểm chứng được phần này.</div>' +
      '<div class="card flat"><div class="tw"><table class="t"><thead><tr><th>Sổ</th><th>Loại, công dụng</th><th></th></tr></thead><tbody>' +
      rows
        .map(
          r =>
            '<tr><td>' +
            E(r[0]) +
            '</td><td class="muted">' +
            E(r[1]) +
            '</td><td>' +
            (r[3].bk ? '<button class="btn sm" data-a="openbook" data-b=\'' + E(JSON.stringify(r[3].bk)) + "'>Mở</button>" : go(r[2])) +
            '</td></tr>',
        )
        .join('') +
      '</tbody></table></div></div>' +
      '<div class="card"><h2>Danh sách kiểm tra chốt năm ' +
      y +
      '</h2>' +
      check
        .map(
          c =>
            '<div class="row" style="padding:5px 0;border-bottom:1px solid var(--line2)"><span class="pill ' +
            (c[1] ? 'ok' : 'bad') +
            '">' +
            (c[1] ? 'Đạt' : 'Chưa') +
            '</span><span style="flex:1">' +
            E(c[0]) +
            '</span><span class="muted small">' +
            E(c[2]) +
            '</span></div>',
        )
        .join('') +
      '</div>' +
      '<div class="card"><h2>Lưu trữ và in sổ</h2><ul class="muted" style="margin:0;padding-left:18px"><li>Cuối năm: xuất bộ sổ cả năm và báo cáo tài chính, in ra giấy hoặc lưu bản điện tử có ký số, ký tên người lập, kế toán trưởng, giám đốc theo quy định hiện hành.</li><li>Chứng từ gốc, sổ, báo cáo tài chính năm: lưu ít nhất 10 năm. Tài liệu quản lý, điều hành: ít nhất 5 năm. Đưa vào lưu trữ trong vòng 12 tháng sau khi kết thúc năm kế toán.</li><li>Khóa sổ ở mục Công ty và hệ thống sau khi đã nộp tờ khai và chốt báo cáo, để không ai sửa nhầm số liệu đã kê khai.</li></ul></div>'
    );
  });
  UI.act.openbook = el => {
    UI.sub.bk = Object.assign({ r: 'socai', tk: '112', dt: '', vt: '', cn: '131', qk: '111' }, JSON.parse(el.dataset.b));
    UI.go('sach');
  };
  UI.act.bundle = () => {
    const p = UI.P();
    const y = +p.to.slice(0, 4);
    const a = D.iso(y, 1, 1),
      b = D.iso(y, 12, 31);
    const L = KT.compute();
    let h = '';
    const them = r => {
        h += expTable(r) + '<br>';
      },
      add = r => {
        if (KT.coPhatSinh(r)) them(r);
      };
    add(R.nhatKy(a, b));
    add(R.cdps(a, b));
    add(R.soQuy('111', a, b));
    add(R.soQuy('112', a, b));
    add(R.congNo('131', a, b));
    add(R.congNo('331', a, b));
    add(R.nxt(a, b));
    add(R.tscd(a, b));
    add(R.chiPhi(a, b));
    add(R.banHang(a, b));
    S()
      .accounts.filter(x => x.code.length === 3)
      .forEach(x => {
        const m = L.mov(x.code, a, b, {});
        if (m.n || m.c) add(R.soCai(x.code, a, b));
      });
    if (KT.soqlAll) KT.soqlAll(a, b).forEach(add);
    {
      const c = KT.cheDo(y),
        B = KT.SOCD[c];
      if (B) Object.keys(B).forEach(k => add(B[k][1](a, b)));
      const bc =
        c === '99'
          ? [R.b01(b, D.addDays(a, -1)), R.b02(a, b), R.b03(a, b)]
          : c === '152'
            ? []
            : KT.bcTC({ from: a, to: b }).map(x => x[2]());
      bc.forEach(them);
    }
    UI.xls('bo-so-ke-toan-' + y, 'BỘ SỔ KẾ TOÁN NĂM ' + y, h);
  };
})(window);
