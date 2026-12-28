// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== TẢI HÀNG LOẠT (ZIP) THEO LOẠI, THÁNG, QUÝ, NĂM – TẢI RIÊNG SỔ PS =====
   Tạo file ZIP ngay trong trình duyệt (không gửi dữ liệu ra ngoài): mỗi kỳ một thư mục, mỗi loại một thư mục con,
   mỗi sổ / báo cáo / tờ khai / chứng từ là một file HTML in được (mở bằng trình duyệt, Ctrl+P). Sổ PS kèm theo dạng Excel. */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    E = KT.esc,
    S = () => KT.S;
  /* ---- ZIP (lưu không nén, tên file UTF-8) ---- */
  const CRC = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();
  const crc32 = u => {
    let c = 0xffffffff;
    for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  KT.zip = files => {
    const enc = new TextEncoder(),
      parts = [],
      cen = [];
    let off = 0;
    const dt = new Date();
    const tm = (dt.getHours() << 11) | (dt.getMinutes() << 5) | (dt.getSeconds() >> 1),
      dd = ((dt.getFullYear() - 1980) << 9) | ((dt.getMonth() + 1) << 5) | dt.getDate();
    files.forEach(x => {
      const nm = enc.encode(x.name),
        d = typeof x.data === 'string' ? enc.encode(x.data) : x.data,
        c = crc32(d);
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true);
      h.setUint16(4, 20, true);
      h.setUint16(6, 0x0800, true);
      h.setUint16(10, tm, true);
      h.setUint16(12, dd, true);
      h.setUint32(14, c, true);
      h.setUint32(18, d.length, true);
      h.setUint32(22, d.length, true);
      h.setUint16(26, nm.length, true);
      parts.push(new Uint8Array(h.buffer), nm, d);
      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true);
      ch.setUint16(4, 20, true);
      ch.setUint16(6, 20, true);
      ch.setUint16(8, 0x0800, true);
      ch.setUint16(12, tm, true);
      ch.setUint16(14, dd, true);
      ch.setUint32(16, c, true);
      ch.setUint32(20, d.length, true);
      ch.setUint32(24, d.length, true);
      ch.setUint16(28, nm.length, true);
      ch.setUint32(42, off, true);
      cen.push(new Uint8Array(ch.buffer), nm);
      off += 30 + nm.length + d.length;
    });
    const cs = cen.reduce((s, a) => s + a.length, 0),
      e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true);
    e.setUint16(8, files.length, true);
    e.setUint16(10, files.length, true);
    e.setUint32(12, cs, true);
    e.setUint32(16, off, true);
    return new Blob(parts.concat(cen, [new Uint8Array(e.buffer)]), { type: 'application/zip' });
  };
  const safe = s =>
    String(s || '')
      .replace(/[\\/:*?"<>|]+/g, '-')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 90);
  const BOM = '\ufeff';

  /* ---- Sổ PS ra bảng Excel (cột giống khi dán vào, nên dán ngược lại được) ---- */
  const PSK = [
    'ct',
    'ng',
    'dg',
    'no',
    'co',
    'st',
    'dt',
    'vt',
    'sl',
    'gia',
    'dh',
    'hd',
    'kh',
    'nhd',
    'thue',
    'gt',
    'lc',
    'tn',
    'nth',
    'dvth',
  ];
  const PST = [
    'Số CT',
    'Ngày',
    'Diễn giải',
    'TK Nợ',
    'TK Có',
    'Số tiền',
    'Đối tượng',
    'Mã hàng',
    'SL',
    'Đơn giá',
    'Đơn hàng',
    'Số HĐ',
    'Ký hiệu',
    'Ngày HĐ',
    'Thuế suất',
    'Giá trị chưa thuế',
    'Mã LCTT',
    'Điều chỉnh TNDN',
    'Người nhận/nộp',
    'Đơn vị',
  ];
  const psRows = (from, to, auto) =>
    S()
      .journal.filter(j => {
        const d = D.parse(j.ng) || '';
        return (!from || (d >= from && d <= to)) && (auto || !j.tag);
      })
      .slice()
      .sort((a, b) => {
        const x = D.parse(a.ng) || '',
          y = D.parse(b.ng) || '';
        return x < y ? -1 : x > y ? 1 : 0;
      });
  const cell = (j, k) => {
    let v = j[k];
    if (k === 'ng' || k === 'nhd') v = D.fmt(D.parse(v));
    return v == null ? '' : v;
  };
  KT.psXls = (rows, title) =>
    BOM +
    '<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"><style>td,th{border:.5pt solid #bbb;font-family:Arial}.n{mso-number-format:"\\#\\,\\#\\#0"}.t{mso-number-format:"\\@"}</style></head><body><h3>' +
    E(S().company.name) +
    '</h3><h3>' +
    E(title) +
    '</h3><table><tr>' +
    PST.map(t => '<th>' + t + '</th>').join('') +
    '<th>Loại dòng</th></tr>' +
    rows
      .map(
        j =>
          '<tr>' +
          PSK.map(k => {
            const v = cell(j, k);
            const n = (k === 'st' || k === 'gia' || k === 'gt' || k === 'sl') && v !== '' && !isNaN(KT.num(v));
            return '<td class="' + (n ? 'n' : 't') + '">' + E(n ? KT.num(v) : v) + '</td>';
          }).join('') +
          '<td class="t">' +
          (j.tag ? 'Tự động' : 'Nhập tay') +
          '</td></tr>',
      )
      .join('') +
    '</table></body></html>';
  const csvQ = v => {
    v = String(v == null ? '' : v);
    return /[",;\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  };
  KT.psCsv = rows =>
    BOM +
    [PST.concat(['Loại dòng'])]
      .concat(rows.map(j => PSK.map(k => cell(j, k)).concat([j.tag ? 'Tự động' : 'Nhập tay'])))
      .map(r => r.map(csvQ).join(','))
      .join('\r\n');

  /* ---- kỳ ---- */
  const years = () => {
    const s = new Set();
    S().journal.forEach(j => {
      const d = D.parse(j.ng);
      if (d) s.add(+d.slice(0, 4));
    });
    if (!s.size) s.add(+D.today().slice(0, 4));
    return [...s].sort((a, b) => b - a);
  };
  const perList = (y, gs) => {
    const out = [];
    if (gs.thang)
      for (let m = 1; m <= 12; m++)
        out.push(
          Object.assign(KT.period({ k: 'month', y, m }), {
            kind: 'thang',
            dir: 'Thang-' + String(m).padStart(2, '0'),
            ym: y + '-' + String(m).padStart(2, '0'),
          }),
        );
    if (gs.quy) for (let q = 1; q <= 4; q++) out.push(Object.assign(KT.period({ k: 'quarter', y, q }), { kind: 'quy', dir: 'Quy-' + q }));
    if (gs.nam) out.push(Object.assign(KT.period({ k: 'year', y }), { kind: 'nam', dir: 'Nam' }));
    if (gs.ky) {
      const p = UI.P();
      out.push(Object.assign({}, p, { kind: 'ky', dir: 'Ky-dang-chon ' + safe(p.label) }));
    }
    return out;
  };
  const GNAME = {
    so: '1 So ke toan',
    bc: '2 Bao cao tai chinh',
    th: '3 To khai thue',
    ld: '4 Lao dong - bao hiem',
    ct: '5 Chung tu',
    ps: '6 So PS',
    dm: '7 Danh muc va cong no',
  };
  /** mục thuộc kỳ nào: chọn để không trùng lặp và không tạo file rỗng */
  const want = (it, p) => {
    const c = S().company || {};
    if (it.g === 'so') return true;
    if (it.g === 'bc') return p.kind !== 'thang';
    if (it.g === 'th') {
      if (/^(gt|g1|g2)$/.test(it.id)) return !!it.ser;
      if (it.id === 'tc')
        return (
          (p.kind === 'quy'
            ? c.kyTNCN === 'quy' || p.from >= ((KT.S.legal.tncn || {}).quyTu || '2026-07-01')
            : c.kyTNCN !== 'quy' && p.from < ((KT.S.legal.tncn || {}).quyTu || '2026-07-01')) || p.kind === 'ky'
        );
      return p.kind === 'nam';
    }
    if (it.g === 'ld') {
      if (/^(tl|bl|sl)$/.test(it.id)) return p.kind === 'nam';
      return (p.kind === 'thang' || p.kind === 'ky') && !!p.hasPay;
    }
    if (it.g === 'dm') return p.kind === 'nam';
    if (it.g === 'ct') return p.kind === p.fine || p.kind === 'ky';
    return false;
  };
  const BG = st =>
    (UI.sub.zip = Object.assign(
      {
        y: years()[0],
        thang: true,
        quy: false,
        nam: true,
        ky: false,
        so: true,
        bc: true,
        th: true,
        ld: true,
        ct: true,
        dm: true,
        ps: true,
        tach: false,
        auto: true,
        dd: 'pdf',
        busy: false,
      },
      st || UI.sub.zip,
    ));

  /** dựng danh sách file */
  const buildFiles = async (o, prog) => {
    let nghi = performance.now();
    const files = [],
      y = +o.y,
      root =
        safe('KeToan ' + (S().company.mst || S().company.name || '') + ' ' + (o.ky && !o.thang && !o.quy && !o.nam ? UI.P().label : y)) +
        '/',
      toc = [];
    const duoi = { xl: '.xlsx', html: '.html' }[o.dd] || '.pdf',
      lap = (ten, html) =>
        o.dd === 'xl' ? KT.xlsxBuf([{ name: ten.split(' – ')[0], html }]) : o.dd === 'html' ? UI.printDoc(ten, html) : UI.pdfDoc(ten, html);
    const ps = perList(y, o),
      fine = o.thang ? 'thang' : o.quy ? 'quy' : 'nam';
    ps.forEach(p => {
      p.fine = fine;
    });
    const ser = KT.tax.vatSeries(KT.compute().last || D.today());
    let k = 0;
    for (const p of ps) {
      k++;
      prog('Đang lập ' + p.label + ' (' + k + '/' + ps.length + ')…');
      await new Promise(r => setTimeout(r, 0));
      const has = S().journal.some(j => {
        const d = D.parse(j.ng) || '';
        return d >= p.from && d <= p.to;
      });
      if (!has && p.kind !== 'nam') continue;
      const ym = p.ym || p.to.slice(0, 7);
      p.hasPay =
        KT.hr &&
        KT.hr.bang(ym).rows.length > 0 &&
        ((S().payroll || {})[ym] ||
          S().journal.some(j => String(j.co).startsWith('334') && String(D.parse(j.ng) || '').slice(0, 7) === ym));
      const s = ser.find(x => x.per.from === p.from && x.per.to === p.to);
      const cat = UI.printCat(p, { ky: s ? s.per.key : '__none', ym, tk: '', vt: '', dt: '' }).map(it => Object.assign(it, { ser: s }));
      const dir = root + p.dir + '/';
      for (const it of cat) {
        if (!o[it.g] || !want(it, p) || (UI.printEmpty && UI.printEmpty(it))) continue;
        if (it.g === 'ct' && o.tach) {
          const vs = UI.printVouchers(p, it.id.slice(1));
          for (const v of vs) {
            const nm =
              dir +
              GNAME.ct +
              '/' +
              safe(it.name.replace(/ \(.*$/, '')) +
              '/' +
              safe(D.fmt(v.date).replace(/\//g, '-') + ' ' + (v.ct || v.key)) +
              duoi;
            const vh = KT.dichHtml(UI.voucherHtml(v, it.id.slice(1)), KT.cheDo(+p.to.slice(0, 4)));
            files.push({ name: nm, data: await lap(it.name, vh) });
            toc.push(nm);
          }
          continue;
        }
        if (it.g === 'ct' && !UI.printVouchers(p, it.id.slice(1)).length) continue;
        if (performance.now() - nghi > 150) {
          prog('Đang lập ' + p.label + ' (' + k + '/' + ps.length + '): ' + it.name + '. Đã xong ' + files.length + ' file');
          await new Promise(r => setTimeout(r, 0));
          nghi = performance.now();
        } // nhường cho trình duyệt vẽ, trang không bị đứng
        let h;
        try {
          h = it.fn();
        } catch (e) {
          h = '<p style="color:#900">Không lập được: ' + E(e.message || e) + '</p>';
        }
        const nn = safe(it.name.replace(/ \(\d+ chứng từ trong kỳ\)| \(kỳ đang chọn\)/, '')),
          nm =
            dir +
            GNAME[it.g] +
            '/' +
            (it.mau && it.mau !== 'Danh sách' && !nn.startsWith(safe(it.mau)) ? safe(it.mau) + ' ' : '') +
            nn +
            duoi;
        files.push({ name: nm, data: await lap(it.name + ' – ' + p.label, h) });
        toc.push(nm);
      }
      if (o.ps) {
        const rows = psRows(p.from, p.to, o.auto);
        if (rows.length) {
          const nm = dir + GNAME.ps + '/So PS ' + safe(p.label) + '.xls';
          files.push({ name: nm, data: KT.psXls(rows, 'SỔ PS – ' + p.label) });
          toc.push(nm);
        }
      }
    }
    for (const x of files) x.data = await x.data;
    files.push({
      name: root + '00 Muc luc.html',
      data:
        '<!doctype html><meta charset="utf-8"><title>Mục lục</title><body style="font:14px Arial;padding:20px"><h2>' +
        E(S().company.name) +
        '</h2><p>Lập ngày ' +
        D.fmt(D.today()) +
        '. ' +
        toc.length +
        ' file. Mở file HTML bằng trình duyệt và bấm Ctrl+P để in hoặc lưu PDF.</p><ol>' +
        toc.map(n => '<li><a href="' + encodeURI(n.slice(root.length)) + '">' + E(n.slice(root.length)) + '</a></li>').join('') +
        '</ol></body>',
    });
    return { files, root };
  };

  UI.act.zipgo = async () => {
    const o = BG();
    if (o.busy) return;
    if (!o.thang && !o.quy && !o.nam && !o.ky) {
      UI.toast('Chọn ít nhất một kỳ: tháng, quý, năm hoặc kỳ đang chọn');
      return;
    }
    if (!['so', 'bc', 'th', 'ld', 'ct', 'dm', 'ps'].some(k => o[k])) {
      UI.toast('Chọn ít nhất một loại');
      return;
    }
    o.busy = true;
    const el = () => document.getElementById('zipst');
    const prog = t => {
      const x = el();
      if (x) x.textContent = t;
    };
    try {
      const r = await buildFiles(o, prog);
      prog('Đang nén ' + r.files.length + ' file…');
      await new Promise(z => setTimeout(z, 0));
      const blob = KT.zip(r.files);
      UI.downloadBlob(r.root.slice(0, -1) + '.zip', blob);
      prog('Đã tạo ' + (r.files.length - 1) + ' file, ' + Math.round(blob.size / 1024) + ' KB.');
    } catch (e) {
      console.error(e);
      prog('Lỗi: ' + (e.message || e));
    } finally {
      o.busy = false;
    }
  };
  UI.chg.zipo = el => {
    const o = BG();
    o[el.dataset.k] = el.type === 'checkbox' ? el.checked : el.value;
  };
  UI.zipCard = () => {
    const o = BG();
    const ck = (k, t) =>
      '<label class="small" style="display:inline-flex;gap:4px;align-items:center;margin-right:10px"><input type="checkbox" data-c="zipo" data-k="' +
      k +
      '"' +
      (o[k] ? ' checked' : '') +
      '> ' +
      t +
      '</label>';
    return (
      '<div class="card"><h2>Tải hàng loạt (file ZIP)</h2><p class="muted small" style="margin:2px 0 8px">Mỗi kỳ một thư mục, trong đó chia theo loại: sổ kế toán, báo cáo tài chính, tờ khai thuế, lao động – bảo hiểm, chứng từ, sổ PS. Kỳ không có phát sinh thì bỏ qua. Tạo ngay trên máy, không gửi dữ liệu đi đâu.</p>' +
      '<div class="row" style="gap:6px;align-items:center;flex-wrap:wrap"><label class="f">Năm<select data-c="zipo" data-k="y">' +
      years()
        .map(y => '<option' + (+o.y === y ? ' selected' : '') + '>' + y + '</option>')
        .join('') +
      '</select></label><span><b class="small">Theo kỳ:</b> ' +
      ck('thang', 'Từng tháng') +
      ck('quy', 'Từng quý') +
      ck('nam', 'Cả năm') +
      ck('ky', 'Kỳ đang chọn ở thanh trên') +
      '</span></div>' +
      '<div style="margin-top:6px"><b class="small">Loại:</b> ' +
      ck('so', 'Sổ kế toán') +
      ck('bc', 'Báo cáo tài chính (quý, năm)') +
      ck('th', 'Tờ khai thuế') +
      ck('ld', 'Lao động – bảo hiểm (tháng có lương)') +
      ck('ct', 'Chứng từ') +
      ck('dm', 'Danh mục, công nợ (theo năm)') +
      ck('ps', 'Sổ PS (Excel)') +
      '</div>' +
      '<div style="margin-top:6px">' +
      ck('tach', 'Tách mỗi chứng từ một file') +
      ck('auto', 'Sổ PS gồm cả bút toán tự động') +
      '<label class="small">Định dạng <select data-c="zipo" data-k="dd">' +
      [
        ['pdf', 'PDF'],
        ['xl', 'Excel'],
        ['html', 'HTML'],
      ]
        .map(x => '<option value="' + x[0] + '"' + (o.dd === x[0] ? ' selected' : '') + '>' + x[1] + '</option>')
        .join('') +
      '</select></label>' +
      '</div>' +
      '<div class="row" style="margin-top:8px;align-items:center"><button class="btn pri" data-a="zipgo">Tải file ZIP</button><span class="muted small" id="zipst"></span></div></div>'
    );
  };

  /* ---- tải riêng sổ PS ---- */
  UI.act.psdl = () => {
    const p = UI.P(),
      ys = years();
    UI.modal(
      'Tải sổ PS',
      '<div class="form"><label class="f"><span>Phạm vi</span><select id="psdr"><option value="all">Toàn bộ sổ PS</option><option value="per">Kỳ đang chọn: ' +
        E(p.label) +
        '</option>' +
        ys.map(y => '<option value="y' + y + '">Năm ' + y + '</option>').join('') +
        '<option value="view">Đúng các dòng đang lọc trên màn hình</option></select></label>' +
        '<label class="f"><span>Định dạng</span><select id="psdf"><option value="xls">Excel (.xls)</option><option value="csv">CSV (.csv, mở được bằng Excel, Google Sheets)</option><option value="zipm">ZIP: mỗi tháng một file Excel</option><option value="zipq">ZIP: mỗi quý một file Excel</option></select></label>' +
        '<label class="f"><span>Dòng</span><select id="psda"><option value="1">Gồm cả bút toán tự động</option><option value="0">Chỉ dòng nhập tay</option></select></label></div><p class="muted small">Cột giống khi dán vào sổ PS, nên có thể dán ngược lại (khôi phục, chuyển sang máy khác) hoặc gửi cho kiểm toán, cơ quan thuế.</p>',
      '<button class="btn" data-a="close">Hủy</button><button class="btn pri" data-a="psdlok">Tải</button>',
    );
  };
  UI.act.psdlok = () => {
    const r = document.getElementById('psdr').value,
      fm = document.getElementById('psdf').value,
      au = document.getElementById('psda').value === '1',
      p = UI.P();
    UI.closeModal();
    let from = '',
      to = '',
      lab = 'toan-bo',
      rows;
    if (r === 'per') {
      from = p.from;
      to = p.to;
      lab = p.label;
    } else if (r[0] === 'y') {
      from = r.slice(1) + '-01-01';
      to = r.slice(1) + '-12-31';
      lab = 'Nam ' + r.slice(1);
    }
    if (r === 'view' && UI.psFiltered) {
      const J = S().journal;
      rows = UI.psFiltered()
        .map(i => J[i])
        .filter(j => au || !j.tag);
      lab = 'dang-loc';
    } else rows = psRows(from, to, au);
    if (!rows.length) {
      UI.toast('Không có dòng nào trong phạm vi đã chọn');
      return;
    }
    const base = 'So-PS ' + safe(lab);
    if (fm === 'xls')
      UI.downloadBlob(base + '.xls', new Blob([KT.psXls(rows, 'SỔ PS – ' + lab)], { type: 'application/vnd.ms-excel;charset=utf-8' }));
    else if (fm === 'csv') UI.downloadBlob(base + '.csv', new Blob([KT.psCsv(rows)], { type: 'text/csv;charset=utf-8' }));
    else {
      const g = new Map();
      rows.forEach(j => {
        const d = D.parse(j.ng) || '';
        const k = !d ? 'Khong-ngay' : fm === 'zipm' ? d.slice(0, 7) : d.slice(0, 4) + '-Q' + Math.ceil(+d.slice(5, 7) / 3);
        if (!g.has(k)) g.set(k, []);
        g.get(k).push(j);
      });
      UI.downloadBlob(
        base + '.zip',
        KT.zip([...g.entries()].map(([k, ls]) => ({ name: 'So PS ' + k + '.xls', data: KT.psXls(ls, 'SỔ PS ' + k) }))),
      );
    }
    UI.closeModal();
  };
})(window);
