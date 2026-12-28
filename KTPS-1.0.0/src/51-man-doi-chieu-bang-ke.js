// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== GIAO DIỆN: đối chiếu bảng kê hóa đơn của cơ quan thuế và sổ phụ ngân hàng với sổ =====
   Màn hình “Đối chiếu bảng kê, sổ phụ” (xcheck.js). Chỉ đọc và báo; dữ liệu nạp vào chỉ giữ trong phiên làm việc, không ghi vào sổ. */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    E = KT.esc,
    S = () => KT.S,
    f = KT.f;
  const st = {
    tab: 'inv',
    inv: { ext: null, res: null, vat: null, file: '', f: '' },
    bank: { tk: '', text: '', list: null, res: null, opening: '', closing: '', err: '', file: '' },
  };
  const KIND = {
    thieu: ['Thiếu trong sổ', 'bad'],
    thua: ['Thừa so với bảng kê', 'bad'],
    lech: ['Lệch tiền', 'bad'],
    trung: ['Trùng trong sổ', 'bad'],
    mst: ['Lệch MST', 'bad'],
    ky: ['Lệch kỳ', 'warn'],
    trangthai: ['Trạng thái', 'warn'],
    trung_kk: ['Trùng trong bảng kê', 'warn'],
    khop: ['Khớp', 'ok'],
  };
  const SAI_HD = { lech: ['st'], ky: ['ng', 'nhd'], mst: ['dt'], trung: ['hd', 'kh'], thua: ['hd', 'kh', 'nhd'] };
  const dfmt = iso => (iso ? D.fmt(iso) : '');
  const pill = (t, c) => '<span class="pill ' + c + '">' + E(t) + '</span>';
  const partnerName = code => {
    const p = S().partners.find(x => x.code === code);
    return p ? p.name : '';
  };

  /* ---------- đọc file ---------- */
  const pick = (accept, cb) => {
    const i = document.createElement('input');
    i.type = 'file';
    i.accept = accept;
    i.onchange = () => {
      const f0 = i.files[0];
      if (f0) cb(f0);
    };
    i.click();
  };
  const readBuf = f0 =>
    new Promise((ok, no) => {
      const r = new FileReader();
      r.onload = () => ok(r.result);
      r.onerror = () => no(r.error);
      r.readAsArrayBuffer(f0);
    });

  /* ---------- tab Hóa đơn ---------- */
  const runInv = () => {
    const s = st.inv;
    if (!s.ext) return;
    const mstOf = c => {
      const p = S().partners.find(x => x.code === c);
      return p ? p.mst : '';
    };
    s.res = KT.xc.invCheck(s.ext, KT.invList(), { mstOf });
    let ser = [];
    try {
      ser = KT.tax.vatSeries(KT.compute().last || D.today());
    } catch (e) {
      ser = [];
    }
    s.vat = KT.xc.vatCompare(s.ext, ser);
  };
  UI.act.xcfile = () =>
    pick('.xlsx', async f0 => {
      const s = st.inv;
      try {
        const sheets = await KT.xc.readXlsx(await readBuf(f0));
        const ext = KT.xc.parseTaxList(sheets, { mst: S().company.mst });
        if (!ext.out.length && !ext.inn.length) {
          UI.toast('Không thấy bảng hóa đơn trong file. File cần có cột “Số HĐ”, “MST người bán”, “Tiền chưa thuế”, “Tiền thuế”.');
          return;
        }
        s.ext = ext;
        s.file = f0.name;
        s.f = '';
        runInv();
        UI.render();
      } catch (e) {
        UI.toast('Không đọc được file .xlsx: ' + (e && e.message ? e.message : e));
      }
    });
  UI.act.xctab = el => {
    st.tab = el.dataset.t;
    UI.render();
  };
  UI.act.xcf = el => {
    st.inv.f = el.dataset.f;
    UI.render();
  };
  UI.act.xcclear = () => {
    st.inv.ext = null;
    st.inv.res = null;
    st.inv.vat = null;
    st.inv.file = '';
    UI.render();
  };
  UI.act.xcopen = el => {
    const r = st.inv.res.rows[+el.dataset.i];
    if (!r) return;
    if (r.sys && r.sys.key) UI.act.hdopen({ dataset: { k: r.sys.key } });
    else if (r.kind === 'thieu') {
      const x = r.ext;
      UI.toast(
        (x.dir === 'out' ? 'Bán ra' : 'Mua vào') +
          ' ' +
          x.kh +
          ' số ' +
          x.so +
          ' ngày ' +
          dfmt(x.ng) +
          ': tiền hàng ' +
          f(x.ck) +
          ', thuế ' +
          f(x.th) +
          ', ' +
          (x.dir === 'out' ? x.mstM + ' ' + x.tenM : x.mstB + ' ' + x.tenB),
      );
      UI.go('nn');
    }
  };

  const invBody = () => {
    const s = st.inv,
      r = s.res;
    const up =
      '<div class="card"><div class="row" style="gap:10px;align-items:center;flex-wrap:wrap"><div style="flex:1;min-width:240px"><b>Bảng kê hóa đơn của cơ quan thuế</b><div class="small muted">File .xlsx xuất từ cổng thuế hoặc công cụ tra cứu hóa đơn, có hai sheet đầu ra và đầu vào. Dữ liệu chỉ xử lý trên máy này, không gửi đi đâu và không ghi vào sổ.</div></div>' +
      '<button class="btn pri" data-a="xcfile">' +
      (s.ext ? 'Chọn file khác' : 'Chọn file .xlsx') +
      '</button>' +
      (s.ext ? '<button class="btn" data-a="xcclear">Bỏ</button>' : '') +
      '</div>' +
      (s.ext
        ? '<div class="small" style="margin-top:8px"><b>' +
          E(s.file) +
          '</b> · MST ' +
          E(s.ext.mst) +
          ' · ' +
          s.ext.out.length +
          ' hóa đơn bán ra, ' +
          s.ext.inn.length +
          ' hóa đơn mua vào · từ ' +
          E(dfmt(r.sum.from)) +
          ' đến ' +
          E(dfmt(r.sum.to)) +
          (s.ext.mst && S().company.mst && s.ext.mst !== S().company.mst
            ? ' · <b class="neg">MST trong file khác MST công ty (' + E(S().company.mst) + ')</b>'
            : '') +
          (s.ext.bad.length ? ' · <b class="neg">' + s.ext.bad.length + ' dòng không đọc được ngày</b>' : '') +
          '</div>'
        : '') +
      '</div>';
    if (!r)
      return (
        up +
        '<div class="notice small">Chọn file để đối chiếu từng hóa đơn với sổ: thiếu, thừa, lệch tiền hoặc thuế, lệch kỳ, lệch MST, trùng, trạng thái lạ; và so tổng thuế với tờ khai 01/GTGT theo kỳ.</div>'
      );
    const m = r.sum,
      sm = (d, t) =>
        '<tr><td>' +
        t +
        '</td><td class="r">' +
        m[d].n +
        '</td><td class="r">' +
        m[d].sysN +
        '</td><td class="r">' +
        f(m[d].th) +
        '</td><td class="r">' +
        f(m[d].sysTh) +
        '</td><td class="r ' +
        (Math.abs(m[d].th - m[d].sysTh) > 2 ? 'neg' : '') +
        '">' +
        f(m[d].sysTh - m[d].th) +
        '</td></tr>';
    const kpi =
      '<div class="notice ' +
      (m.bad ? 'warn' : 'ok') +
      '"><b>' +
      (m.bad ? m.bad + ' vấn đề cần sửa' : 'Không có vấn đề cần sửa') +
      '</b>' +
      (m.warn ? ', ' + m.warn + ' cảnh báo' : '') +
      ', ' +
      m.ok +
      ' hóa đơn khớp.</div>' +
      '<div class="card flat"><table class="t"><thead><tr><th>Chiều</th><th class="r">HĐ bảng kê</th><th class="r">HĐ trong sổ</th><th class="r">Thuế bảng kê</th><th class="r">Thuế trong sổ</th><th class="r">Chênh (sổ − bảng kê)</th></tr></thead><tbody>' +
      sm('out', 'Bán ra') +
      sm('in', 'Mua vào') +
      '</tbody></table></div>';
    const vat =
      s.vat && s.vat.length
        ? '<div class="card flat"><div style="padding:10px 14px;border-bottom:1px solid var(--line)"><h2>So với tờ khai 01/GTGT theo kỳ</h2></div><table class="t"><thead><tr><th>Kỳ</th><th class="r">Thuế bán ra bảng kê</th><th class="r">Tờ khai [35]</th><th class="r">Chênh</th><th class="r">Thuế mua vào bảng kê</th><th class="r">Tờ khai [25]</th><th class="r">Chênh</th><th></th></tr></thead><tbody>' +
          s.vat
            .map(
              v =>
                '<tr><td>' +
                E(v.key) +
                '</td><td class="r">' +
                f(v.extOut) +
                '</td><td class="r">' +
                f(v.kkOut) +
                '</td><td class="r ' +
                (Math.abs(v.dOut) > 2 ? 'neg' : '') +
                '">' +
                f(v.dOut) +
                '</td><td class="r">' +
                f(v.extIn) +
                '</td><td class="r">' +
                f(v.kkIn) +
                '</td><td class="r ' +
                (Math.abs(v.dIn) > 2 ? 'neg' : '') +
                '">' +
                f(v.dIn) +
                '</td><td>' +
                pill(v.ok ? 'Khớp' : 'Lệch', v.ok ? 'ok' : 'bad') +
                '</td></tr>',
            )
            .join('') +
          '</tbody></table><div class="small muted" style="padding:8px 14px">Tờ khai chỉ tính hóa đơn được khấu trừ nên thuế mua vào ở tờ khai có thể nhỏ hơn bảng kê khi có hóa đơn không đủ điều kiện.</div></div>'
        : '';
    const cnt = k =>
      r.rows.filter(x =>
        k === ''
          ? x.kind !== 'khop'
          : k === 'khop'
            ? x.kind === 'khop'
            : k === 'lech'
              ? ['lech', 'mst', 'trung', 'trung_kk'].includes(x.kind)
              : x.kind === k,
      ).length;
    const F = [
      ['', 'Cần xem'],
      ['thieu', 'Thiếu'],
      ['thua', 'Thừa'],
      ['lech', 'Lệch, trùng'],
      ['ky', 'Lệch kỳ'],
      ['trangthai', 'Trạng thái'],
      ['khop', 'Khớp'],
    ];
    const tabs =
      '<div class="tabs">' +
      F.map(
        ([k, t]) => '<button class="' + (s.f === k ? 'on' : '') + '" data-a="xcf" data-f="' + k + '">' + t + ' (' + cnt(k) + ')</button>',
      ).join('') +
      '</div>';
    const rows = r.rows
      .map((x, i) => [x, i])
      .filter(([x]) =>
        s.f === ''
          ? x.kind !== 'khop'
          : s.f === 'khop'
            ? x.kind === 'khop'
            : s.f === 'lech'
              ? ['lech', 'mst', 'trung', 'trung_kk'].includes(x.kind)
              : x.kind === s.f,
      );
    const tbl = rows.length
      ? '<div class="card flat" style="overflow:auto"><table class="t"><thead><tr><th>Loại</th><th>Chiều</th><th>Ký hiệu · số</th><th>Ngày</th><th>Đối tượng</th><th class="r">Tiền hàng</th><th class="r">Thuế</th><th>Ghi chú</th><th></th></tr></thead><tbody>' +
        rows
          .slice(0, 500)
          .map(([x, i]) => {
            const kd = KIND[x.kind] || [x.kind, 'warn'],
              e = x.ext,
              sy = x.sys,
              name = e ? (x.dir === 'out' ? e.tenM : e.tenB) : partnerName(sy && sy.pt);
            const ck = e ? f(e.ck) + (sy ? ' / ' + f(sy.base) : '') : f(sy ? sy.base : 0),
              th = e ? f(e.th) + (sy ? ' / ' + f(sy.vat) : '') : f(sy ? sy.vat : 0);
            return (
              '<tr><td>' +
              pill(kd[0], kd[1]) +
              '</td><td>' +
              (x.dir === 'out' ? 'Bán ra' : 'Mua vào') +
              '</td><td class="mono">' +
              E(x.kh) +
              ' · ' +
              E(x.so) +
              '</td><td>' +
              E(dfmt(x.ng)) +
              '</td><td class="small" title="' +
              E(name) +
              '">' +
              E(String(name || '').slice(0, 36)) +
              '</td><td class="r small">' +
              ck +
              '</td><td class="r small">' +
              th +
              '</td><td class="small">' +
              E(x.msg) +
              '</td><td>' +
              (x.kind === 'khop'
                ? ''
                : '<button class="btn sm" data-a="xcopen" data-i="' +
                  i +
                  '">' +
                  (sy && sy.key ? 'Mở hóa đơn' : 'Nhập vào sổ') +
                  '</button>') +
              '</td></tr>' +
              (x.kind === 'khop' || !sy ? '' : hangDong(9, x.dir + ' ' + x.kh + ' ' + x.so + ' ' + x.kind, sy.lines, SAI_HD[x.kind]))
            );
          })
          .join('') +
        '</tbody></table>' +
        (rows.length > 500 ? '<div class="small muted" style="padding:8px 14px">Hiện 500 dòng đầu trong ' + rows.length + '.</div>' : '') +
        '<div class="small muted" style="padding:6px 14px">Số bên trái là bảng kê, bên phải sau dấu “/” là số trong sổ.</div></div>'
      : '<div class="notice ok small">Không có dòng nào ở mục này.</div>';
    return up + kpi + vat + tabs + tbl;
  };

  /* ---------- tab Ngân hàng ---------- */
  const bankAccounts = () =>
    S()
      .accounts.filter(a => /^11[12]/.test(a.code) && !KT.acc.hasChildren(a.code))
      .map(a => a.code)
      .sort((x, y) => (x[2] === '2' ? 0 : 1) - (y[2] === '2' ? 0 : 1) || (x < y ? -1 : 1));
  UI.act.xcbfile = () => UI.chonTep(true, fs => UI.nhanTep(fs, 'xc'));
  /** nhận kết quả từ cửa sổ Đọc sổ phụ */
  UI.xcNhan = (q, tk) => {
    Object.assign(st.bank, {
      text: KT.sk.bangChuan(q),
      opening: q.dauKy == null ? '' : f(q.dauKy),
      closing: q.cuoiKy == null ? '' : f(q.cuoiKy),
      tk,
      err: '',
      file: '',
    });
    st.tab = 'bank';
    soVoiSo(KT.sk.danhSach(q));
  };
  UI.act.xcbrun = () => {
    const b = st.bank,
      ta = document.getElementById('xcbtext'),
      tk = document.getElementById('xcbtk'),
      op = document.getElementById('xcbop'),
      cl = document.getElementById('xcbcl');
    if (ta) b.text = ta.value;
    if (tk) b.tk = tk.value;
    if (op) b.opening = op.value;
    if (cl) b.closing = cl.value;
    b.err = '';
    b.res = null;
    b.list = null;
    if (!b.tk) b.tk = bankAccounts()[0] || '112';
    if (!String(b.text).trim()) {
      b.err = 'Chưa có dữ liệu sổ phụ. Chọn file hoặc dán các dòng sao kê vào ô.';
      UI.render();
      return;
    }
    const { q } = KT.sk.tuDoc(KT.sk.tuChu(b.text));
    if (q.gd.length && q.tin !== 'lech') {
      if (!String(b.opening).trim() && q.dauKy != null) b.opening = f(q.dauKy);
      if (!String(b.closing).trim() && q.cuoiKy != null) b.closing = f(q.cuoiKy);
      return soVoiSo(KT.sk.danhSach(q));
    }
    const tbl = KT.imp.table(b.text);
    const roles = (tbl && tbl.roles) || [];
    if (!roles.includes('ng') || !(roles.includes('in') || roles.includes('out') || roles.includes('amt'))) {
      b.err = 'Chưa nhận ra cột Ngày và cột tiền (Ghi nợ, Ghi có hoặc Số tiền). Hãy dán cả dòng tiêu đề của bảng.';
      UI.render();
      return;
    }
    soVoiSo(KT.imp.build(tbl, roles, { tk: b.tk }));
  };
  const soVoiSo = ds => {
    const b = st.bank;
    b.list = ds;
    if (!b.list.length) {
      b.err = 'Không có dòng nào đọc được ngày và số tiền.';
      UI.render();
      return;
    }
    soNganHang();
    UI.render();
  };
  const soNganHang = () => {
    const b = st.bank,
      num = x => (String(x).trim() === '' ? '' : KT.num(x));
    b.res = KT.xc.bankCheck(b.list, b.tk, { opening: num(b.opening), closing: num(b.closing) });
  };
  /** sổ vừa đổi (sửa ngay ở dòng lệch, ghi dòng thiếu, hoàn tác) thì so lại */
  const soLai = () => {
    if (st.ban === KT.version) return;
    st.ban = KT.version;
    if (st.inv.res) runInv();
    if (st.bank.res && st.bank.list) soNganHang();
  };
  /** hàng phụ dưới một dòng lệch: các dòng Sổ PS của hóa đơn hoặc chứng từ đó, sửa được ngay */
  const hangDong = (cot, khoa, lines, sai, vi) => {
    const h = lines && lines.length ? UI.vetDong('XC|' + khoa, lines, { sai, vi, ten: khoa }) : '';
    return h ? '<tr class="r102"><td colspan="' + cot + '">' + h + '</td></tr>' : '';
  };
  UI.act.xcbclear = () => {
    Object.assign(st.bank, { text: '', list: null, res: null, err: '', file: '', opening: '', closing: '' });
    UI.render();
  };
  UI.act.xcbwrite = () => {
    const b = st.bank,
      r = b.res;
    if (!r || !r.thieu.length) return;
    const rows = r.thieu.map(e => {
      const s = KT.imp.suggest(e, { tk: b.tk });
      return Object.assign({}, e, { du: s.du, dt: s.dt || e.dt, use: !!s.du });
    });
    const lines = KT.imp.toLines(rows, { tk: b.tk });
    if (!lines.length) {
      UI.toast('Chưa gợi ý được TK đối ứng cho dòng nào. Ghi tay ở Sổ PS hoặc dùng “Dán từ Excel, sao kê”.');
      return;
    }
    KT.snapshot();
    lines.forEach(l => {
      l.id = KT.newId();
      S().journal.push(l);
    });
    KT.touch(true);
    UI.act.xcbrun();
    UI.toast(
      'Đã ghi ' +
        lines.length +
        ' dòng còn thiếu' +
        (rows.length > lines.length ? ', ' + (rows.length - lines.length) + ' dòng chưa có TK đối ứng, hãy ghi tay' : '') +
        '. Soát lại ở Sổ PS.',
    );
  };
  const gdesc = g =>
    (g.ct ? g.ct + ' · ' : '') +
    (g.dg || (g.lines[0] && g.lines[0].dg) || '') +
    (g.lines.length > 1 ? ' (' + g.lines.length + ' dòng)' : '');
  const bankBody = () => {
    const b = st.bank,
      r = b.res,
      accs = bankAccounts(),
      tk = b.tk || accs[0] || '112';
    const form =
      '<div class="card" data-tha="xc"><div class="row" style="gap:10px;flex-wrap:wrap;align-items:flex-end"><label class="f"><span class="small muted">Tài khoản tiền</span><select id="xcbtk">' +
      accs.map(a => '<option' + (a === tk ? ' selected' : '') + '>' + a + '</option>').join('') +
      '</select></label>' +
      '<label class="f"><span class="small muted">Số dư đầu theo sổ phụ (tùy chọn)</span><input id="xcbop" inputmode="decimal" value="' +
      E(b.opening) +
      '" placeholder="vd 100.000.000"></label><label class="f"><span class="small muted">Số dư cuối theo sổ phụ (tùy chọn)</span><input id="xcbcl" inputmode="decimal" value="' +
      E(b.closing) +
      '" placeholder="vd 95.500.000"></label>' +
      '<button class="btn" data-a="xcbfile">Chọn file Excel, PDF</button></div><textarea id="xcbtext" rows="5" style="width:100%;margin-top:8px;font-family:var(--mono, monospace)" placeholder="Kéo file sổ phụ thả vào đây, hoặc dán các dòng sổ phụ (cả dòng tiêu đề) từ internet banking, Excel, file PDF đã sao chép chữ">' +
      E(b.text) +
      '</textarea>' +
      '<div class="row" style="gap:8px;margin-top:8px"><button class="btn pri" data-a="xcbrun">Đối chiếu với sổ ' +
      E(tk) +
      '</button>' +
      (b.text ? '<button class="btn" data-a="xcbclear">Xóa</button>' : '') +
      '</div>' +
      (b.err ? '<div class="notice warn small" style="margin-top:8px">' + E(b.err) + '</div>' : '') +
      '<div class="small muted" style="margin-top:6px">Dữ liệu chỉ xử lý trên máy này và không ghi vào sổ, trừ khi bạn bấm “Ghi các dòng còn thiếu”.</div></div>';
    if (!r) return form;
    const m = r.sum,
      bad = m.thieu + m.thua + m.trung + r.pairs.filter(p => p.kind === 'tien' || p.kind === 'chieu').length;
    const head =
      '<div class="notice ' +
      (bad || (r.bal && r.bal.diff) ? 'warn' : 'ok') +
      '"><b>' +
      m.sp +
      ' dòng sổ phụ: ' +
      m.khop +
      ' khớp</b>' +
      (m.canhbao ? ', ' + m.canhbao + ' cần xem (lệch ngày, tiền, chiều)' : '') +
      (m.thieu ? ', <b>' + m.thieu + ' thiếu trong sổ</b>' : '') +
      (m.thua ? ', <b>' + m.thua + ' thừa trong sổ</b>' : '') +
      (m.trung ? ', <b>' + m.trung + ' ghi trùng</b>' : '') +
      '.</div>';
    const sec = (t, body) =>
      '<div class="card flat" style="overflow:auto"><div style="padding:10px 14px;border-bottom:1px solid var(--line)"><h2>' +
      t +
      '</h2></div>' +
      body +
      '</div>';
    const balT = r.bal
      ? sec(
          'Số dư',
          '<table class="t"><thead><tr><th></th><th>Ngày</th><th class="r">Theo sổ cái</th><th class="r">Theo sổ phụ</th><th class="r">Chênh</th></tr></thead><tbody>' +
            [r.bal.open ? ['Đầu kỳ', r.bal.open] : null, ['Cuối kỳ', r.bal]]
              .filter(Boolean)
              .map(
                ([t, x]) =>
                  '<tr><td>' +
                  t +
                  '</td><td>' +
                  E(dfmt(x.date)) +
                  '</td><td class="r">' +
                  f(x.so) +
                  '</td><td class="r">' +
                  f(x.bank) +
                  '</td><td class="r ' +
                  (x.diff ? 'neg' : '') +
                  '">' +
                  f(x.diff) +
                  '</td></tr>',
              )
              .join('') +
            '</tbody></table>',
        )
      : '';
    const tb = r.thieu.length
      ? sec(
          'Có trong sổ phụ, chưa có trong sổ (' + r.thieu.length + ')',
          '<table class="t"><thead><tr><th>Ngày</th><th>Chiều</th><th>Nội dung</th><th class="r">Số tiền</th><th>TK đối ứng gợi ý</th></tr></thead><tbody>' +
            r.thieu
              .map(e => {
                const s = KT.imp.suggest(e, { tk });
                return (
                  '<tr><td>' +
                  E(dfmt(e.ng)) +
                  '</td><td>' +
                  (e.dir === 'in' ? 'Thu' : 'Chi') +
                  '</td><td class="small">' +
                  E(String(e.dg || '').slice(0, 70)) +
                  '</td><td class="r">' +
                  f(e.st) +
                  '</td><td class="small">' +
                  (s.du ? E(s.du) + ' · ' + E(s.why) : '<span class="muted">chưa gợi ý được</span>') +
                  '</td></tr>'
                );
              })
              .join('') +
            '</tbody></table><div style="padding:8px 14px"><button class="btn pri" data-a="xcbwrite">Ghi các dòng còn thiếu vào sổ</button> <span class="small muted">Chỉ ghi dòng đã có gợi ý TK đối ứng, hoàn tác được bằng Ctrl+Z.</span></div>',
        )
      : '';
    const tu = r.thua.length
      ? sec(
          'Có trong sổ, không có trong sổ phụ (' + r.thua.length + ')',
          '<table class="t"><thead><tr><th>Ngày</th><th>Chiều</th><th>Chứng từ</th><th class="r">Số tiền</th><th>Gợi ý</th></tr></thead><tbody>' +
            r.thua
              .map(
                g =>
                  '<tr><td>' +
                  E(dfmt(g.ng)) +
                  '</td><td>' +
                  (g.dir === 'in' ? 'Thu' : 'Chi') +
                  '</td><td class="small">' +
                  E(gdesc(g)) +
                  '</td><td class="r">' +
                  f(g.st) +
                  '</td><td class="small muted">Kiểm tra ghi nhầm, hoặc khoản chưa qua ngân hàng (séc, lệnh chi chưa trình)</td></tr>' +
                  hangDong(5, 'thừa ' + (g.ct || gdesc(g)) + ' ' + g.ng, g.lines, []),
              )
              .join('') +
            '</tbody></table>',
        )
      : '';
    const tr = r.trung.length
      ? sec(
          'Ghi trùng trong sổ (' + r.trung.length + ')',
          '<table class="t"><thead><tr><th>Ngày</th><th>Chiều</th><th>Chứng từ</th><th class="r">Số tiền</th></tr></thead><tbody>' +
            r.trung
              .map(
                g =>
                  '<tr><td>' +
                  E(dfmt(g.ng)) +
                  '</td><td>' +
                  (g.dir === 'in' ? 'Thu' : 'Chi') +
                  '</td><td class="small">' +
                  E(gdesc(g)) +
                  '</td><td class="r">' +
                  f(g.st) +
                  '</td></tr>' +
                  hangDong(
                    4,
                    'trùng ' + (g.ct || gdesc(g)) + ' ' + g.ng,
                    g.lines,
                    [],
                    'Chứng từ này trùng ngày, chiều, số tiền với một chứng từ đã khớp.',
                  ),
              )
              .join('') +
            '</tbody></table>',
        )
      : '';
    const NK = { ngay: ['Lệch ngày', 'warn'], tien: ['Lệch tiền', 'bad'], chieu: ['Ngược chiều', 'bad'] };
    const pr = r.pairs.filter(p => p.kind !== 'khop');
    const tp = pr.length
      ? sec(
          'Ghép được nhưng lệch (' + pr.length + ')',
          '<table class="t"><thead><tr><th>Loại</th><th>Ngày sổ phụ</th><th>Ngày sổ</th><th class="r">Tiền sổ phụ</th><th class="r">Tiền sổ</th><th>Chứng từ</th></tr></thead><tbody>' +
            pr
              .map(p => {
                const k = NK[p.kind];
                return (
                  '<tr><td>' +
                  pill(k[0], k[1]) +
                  '</td><td>' +
                  E(dfmt(p.e.ng)) +
                  '</td><td>' +
                  E(dfmt(p.g.ng)) +
                  '</td><td class="r">' +
                  f(p.e.st) +
                  '</td><td class="r">' +
                  f(p.g.st) +
                  '</td><td class="small">' +
                  E(gdesc(p.g)) +
                  (p.kind === 'ngay' ? ' · lệch ' + p.days + ' ngày' : '') +
                  (p.kind === 'tien' ? ' · chênh ' + f(p.diff) : '') +
                  '</td></tr>' +
                  hangDong(
                    6,
                    'lệch ' + (p.g.ct || gdesc(p.g)) + ' ' + p.g.ng,
                    p.g.lines,
                    { ngay: ['ng'], tien: ['st'], chieu: ['no', 'co'] }[p.kind],
                  )
                );
              })
              .join('') +
            '</tbody></table>',
        )
      : '';
    return form + head + balT + tb + tu + tr + tp;
  };

  UI.route(
    'xcheck',
    'Đối chiếu bảng kê, sổ phụ',
    'Nhập liệu',
    true,
    () =>
      (soLai(), '') +
      '<div class="ph"><div><h1>Đối chiếu bảng kê hóa đơn và sổ phụ</h1><div class="sub">So hóa đơn mua vào, bán ra trong bảng kê của cơ quan thuế với sổ, và so sổ phụ ngân hàng với sổ tiền gửi. Phần mềm chỉ đọc và báo chỗ thiếu, thừa, lệch, trùng, không tự sửa sổ.</div></div></div>' +
      '<div class="tabs"><button class="' +
      (st.tab === 'inv' ? 'on' : '') +
      '" data-a="xctab" data-t="inv">Hóa đơn</button><button class="' +
      (st.tab === 'bank' ? 'on' : '') +
      '" data-a="xctab" data-t="bank">Ngân hàng</button></div>' +
      (st.tab === 'inv' ? invBody() : bankBody()),
  );
})(window);
