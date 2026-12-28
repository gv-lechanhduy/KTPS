// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== QUẢN LÝ HÓA ĐƠN (SỔ THEO DÕI HÓA ĐƠN ĐẦU RA, ĐẦU VÀO) =====
   Hóa đơn gồm các dòng Sổ PS có số hóa đơn; tình trạng và lịch sử xử lý nằm ở S.invoices[khóa].
   Xử lý theo quy định hiện hành (Luật Quản lý thuế 108/2025/QH15, Nghị định 254/2026/NĐ-CP, Thông tư 91/2026/TT-BTC, hiệu lực 01/7/2026):
   không hủy hóa đơn đã lập sai; điều chỉnh hoặc thay thế; hóa đơn bị từ chối cấp mã không có giá trị, lập hóa đơn mới. */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    E = KT.esc,
    S = () => KT.S,
    f = KT.f;
  const ST = {
    ok: ['Hợp lệ', 'ok'],
    sai_tt: ['Sai tên, địa chỉ người mua (MST đúng) – đã thông báo', 'info'],
    dieuchinh: ['Sai sót – đã có HĐ điều chỉnh', 'warn'],
    bithaythe: ['Đã bị thay thế', 'warn'],
    thaythe: ['HĐ thay thế', 'info'],
    hddc: ['HĐ điều chỉnh', 'info'],
    tuchoi_ma: ['CQT từ chối cấp mã – không có giá trị', 'bad'],
    tralai: ['Người mua trả lại / không chấp nhận', 'warn'],
    rui_ro: ['Đầu vào rủi ro (NCC bỏ trốn, ngừng hoạt động)', 'bad'],
    khong_kt: ['Đầu vào không đủ điều kiện khấu trừ', 'warn'],
    cho_xl: ['Đang chờ xử lý sai sót', 'warn'],
  };
  const keyOf = (dir, l) =>
    dir +
    '|' +
    String(l.kh || '')
      .trim()
      .toUpperCase() +
    '|' +
    String(l.hd || '').trim() +
    '|' +
    (dir === 'in' ? l.dt || l.dc || l.dn || '' : '');
  /** danh sách hóa đơn: { key, dir, kh, hd, ng, pt, base, vat, rates, lines, cts, st } */
  KT.invList = () => {
    const J = S().journal,
      m = new Map();
    J.forEach(l => {
      if (!l.hd || (l.tag && !/^auto-inv/.test(l.tag))) return;
      const no = String(l.no || ''),
        co = String(l.co || '');
      let dir =
        /^3331/.test(co) || /^(511|515|711)/.test(co)
          ? 'out'
          : /^133/.test(no) || /^(15|21|24|6|8)/.test(no)
            ? 'in'
            : /^(511|515|711|5213)/.test(no) || /^3331/.test(no)
              ? 'out'
              : /^133/.test(co)
                ? 'in'
                : '';
      if (!dir) return;
      const k = keyOf(dir, l);
      let x = m.get(k);
      if (!x)
        m.set(
          k,
          (x = {
            key: k,
            dir,
            kh: l.kh || '',
            hd: String(l.hd),
            ng: D.parse(l.nhd) || D.parse(l.ng) || '',
            pt: '',
            base: 0,
            vat: 0,
            rates: new Set(),
            lines: [],
            cts: new Set(),
          }),
        );
      x.lines.push(l);
      if (l.ct) x.cts.add(KT.vkey(l.ct));
      x.pt = x.pt || (l.bl ? 'KHLE' : dir === 'out' ? l.dt || l.dn || '' : l.dt || l.dc || '');
      const sg = (dir === 'out' ? /^(3331|511|515|711)/.test(co) : /^(133|15|21|24|6|8)/.test(no)) ? 1 : -1;
      if (/^(133|3331)/.test(no) || /^(133|3331)/.test(co)) x.vat += sg * KT.num(l.st);
      else {
        x.base += sg * KT.num(l.st);
        if (l.thue != null && l.thue !== '') x.rates.add(String(l.thue));
      }
    });
    const inv = S().invoices || {};
    return [...m.values()]
      .map(x =>
        Object.assign(x, {
          rates: [...x.rates].join(', '),
          cts: [...x.cts].join(', '),
          st: (inv[x.key] || {}).st || 'ok',
          rec: inv[x.key] || null,
        }),
      )
      .sort((a, b) => (a.ng < b.ng ? 1 : a.ng > b.ng ? -1 : 0));
  };
  const rec = k => {
    S().invoices = S().invoices || {};
    return S().invoices[k] || (S().invoices[k] = { st: 'ok', hist: [] });
  };
  const setSt = (k, st, note, ref) => {
    const r = rec(k);
    r.st = st;
    if (ref) r.ref = ref;
    r.hist = r.hist || [];
    r.hist.push({ t: new Date().toISOString(), st, note: note || '' });
  };
  const pm = () =>
    new Map(
      S()
        .partners.concat(S().employees)
        .map(p => [p.code, p]),
    );
  const invTitle = x => (x.dir === 'out' ? 'HĐ bán ra ' : 'HĐ mua vào ') + (x.kh ? x.kh + ' ' : '') + 'số ' + x.hd + ' ngày ' + D.fmt(x.ng);

  /* cờ cảnh báo từng dòng mua không hóa đơn, dùng cho màn hình và bảng kê */
  const khdFlags = ls => {
    const P = pm(),
      cash = {};
    ls.forEach(x => {
      if (/^111/.test(String(x.co))) {
        const k = x.pt + '|' + x.ng;
        cash[k] = (cash[k] || 0) + x.st;
      }
    });
    return ls.map(x => {
      const fl = [],
        p = P.get(x.pt);
      if (!x.pt) fl.push('Chưa ghi người bán');
      else if (p && /^\d{10}(-\d{3})?$/.test(String(p.mst || '').replace(/\s/g, '')) && !/^00000000\d\d$/.test(String(p.mst)))
        fl.push('Người bán có MST: thường phải xuất hóa đơn, nên xin hóa đơn thay vì lập bảng kê');
      if (x.pt && cash[x.pt + '|' + x.ng] >= 5e6) fl.push('Tiền mặt từ 5 triệu/ngày cho một người bán: cần chuyển khoản mới đủ hồ sơ');
      if (!x.ct) fl.push('Chưa có số chứng từ');
      return fl;
    });
  };
  /** bảng kê thu mua hàng hóa, dịch vụ mua vào không có hóa đơn: một bảng cho kỳ đang chọn */
  KT.khdBangKe = (from, to) => {
    const P = pm(),
      co = S().company || {},
      all = KT.khdList().filter(x => x.ng >= from && x.ng <= to && x.loai !== 'TSCĐ'),
      fl = khdFlags(all);
    const rows = all.filter((x, i) => !fl[i].some(m => /^Người bán có MST/.test(m))),
      skip = all.length - rows.length,
      tot = rows.reduce((a, x) => a + x.st, 0),
      TD = 'border:1px solid #000;padding:4px 6px;vertical-align:top',
      TR = TD + ';text-align:right';
    const body = rows
      .map((x, i) => {
        const p = P.get(x.pt) || {};
        return (
          '<tr><td style="' +
          TD +
          ';text-align:center">' +
          (i + 1) +
          '</td><td style="' +
          TD +
          '">' +
          D.fmt(x.ng) +
          '</td><td style="' +
          TD +
          '">' +
          E(p.name || x.pt || '') +
          '</td><td style="' +
          TD +
          '">' +
          E(p.address || '') +
          '</td><td style="' +
          TD +
          '">' +
          E(p.mst || p.cccd || '') +
          '</td><td style="' +
          TD +
          '">' +
          E(x.dg || '') +
          '</td><td style="' +
          TR +
          '">' +
          f(x.st) +
          '</td><td style="' +
          TD +
          ';min-width:70px"></td></tr>'
        );
      })
      .join('');
    const h =
      '<div style="font:13px/1.45 \'Times New Roman\',serif;color:#000;background:#fff;padding:14px"><div style="display:flex;justify-content:space-between;gap:16px"><div><b>' +
      E(co.name || 'Tên đơn vị') +
      '</b><br>' +
      E(co.address || '') +
      (co.mst ? '<br>MST: ' + E(co.mst) : '') +
      '</div><div style="text-align:center"><i>(Mẫu tham khảo theo Bảng kê 01/TNDN, đối chiếu mẫu hiện hành trước khi dùng)</i></div></div>' +
      '<div style="text-align:center;margin:12px 0"><h2 style="font-size:18px;margin:0">BẢNG KÊ THU MUA HÀNG HÓA, DỊCH VỤ MUA VÀO KHÔNG CÓ HÓA ĐƠN</h2><i>Từ ngày ' +
      D.fmt(from) +
      ' đến ngày ' +
      D.fmt(to) +
      '</i></div>' +
      '<table style="border-collapse:collapse;width:100%;font-size:12px"><thead><tr style="background:#eee"><th style="' +
      TD +
      '">STT</th><th style="' +
      TD +
      '">Ngày</th><th style="' +
      TD +
      '">Họ tên người bán</th><th style="' +
      TD +
      '">Địa chỉ</th><th style="' +
      TD +
      '">Số CCCD / MST</th><th style="' +
      TD +
      '">Tên hàng hóa, dịch vụ</th><th style="' +
      TD +
      '">Giá thanh toán</th><th style="' +
      TD +
      '">Người bán ký</th></tr></thead><tbody>' +
      (body || '<tr><td colspan="8" style="' + TD + '">Không có dòng nào trong kỳ.</td></tr>') +
      '</tbody><tfoot><tr><td colspan="6" style="' +
      TD +
      ';font-weight:700">Cộng</td><td style="' +
      TR +
      ';font-weight:700">' +
      f(tot) +
      '</td><td style="' +
      TD +
      '"></td></tr></tfoot></table>' +
      '<p style="margin:8px 0 0">Tổng số tiền bằng chữ: ' +
      (KT.docTien ? E(KT.docTien(tot)) : '……………') +
      '</p><p style="margin:4px 0">Tôi cam đoan bảng kê trên là đúng sự thật, nếu sai tôi chịu hoàn toàn trách nhiệm trước pháp luật.</p>' +
      '<div style="display:flex;justify-content:space-around;text-align:center;margin-top:14px"><div><b>Người lập bảng kê</b><br><i>(ký, ghi họ tên)</i><br><br><br>' +
      E(co.nguoiLap || '') +
      '</div><div><b>Thủ trưởng đơn vị</b><br><i>(ký, đóng dấu)</i><br><br><br>' +
      E(co.giamDoc || '') +
      '</div></div>' +
      (skip ? '<p class="noprint" style="font-size:11px">Đã loại ' + skip + ' dòng người bán có MST doanh nghiệp.</p>' : '') +
      '</div>';
    return { h, n: rows.length, tot, skip };
  };
  UI.act.khdbk = () => {
    const p = UI.P(),
      r = KT.khdBangKe(p.from, p.to);
    UI.preview('Bảng kê mua không hóa đơn (' + r.n + ' dòng)', r.h, { name: 'BangKe_KhongHoaDon' });
  };

  /* mua hàng, dịch vụ không có hóa đơn: tự lấy từ Sổ PS (dòng mua vào chưa có số hóa đơn), kèm hồ sơ thay thế */
  const khdPage = tabsBar => {
    const ls = KT.khdList(),
      FL = khdFlags(ls),
      tot = ls.reduce((a, x) => a + x.st, 0),
      P = pm(),
      hh = ls.filter(x => x.loai === 'Hàng hóa').reduce((a, x) => a + x.st, 0);
    const okOf = x => {
      const k = x.ct && KT.giayCT(KT.vdk(x.ct, x.ng));
      return k ? k.filter(y => y.ok).length + '/' + k.length : '—';
    };
    return (
      '<div class="ph"><div><h1>Quản lý hóa đơn</h1><div class="sub">Mua hàng hóa, dịch vụ chưa có số hóa đơn: tự lấy từ Sổ PS (Nợ hàng, tài sản hoặc chi phí / Có tiền, 331, tạm ứng mà dòng không có số hóa đơn). Nhập mua hàng hoặc dịch vụ ở “Nhập theo mẫu” rồi chọn “Không có hóa đơn GTGT” thì dòng tự vào đây.</div></div></div>' +
      '<div class="row" style="gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px">' +
      tabsBar +
      '</div>' +
      '<div class="row noprint" style="gap:8px;margin-bottom:8px"><button class="btn pri" data-a="khdbk">Lập bảng kê thu mua (kỳ đang chọn)</button><span class="muted small">Bảng kê chỉ dùng khi mua của người không phải xuất hóa đơn (nông, lâm, thủy sản do người sản xuất bán, cá nhân bán đồ dùng, hộ cá nhân dưới ngưỡng doanh thu); mua của doanh nghiệp phải có hóa đơn.</span></div><div class="notice warn small"><b>Lưu ý:</b> không có hóa đơn thì không khấu trừ được thuế GTGT đầu vào; chi phí có được trừ khi tính thuế TNDN hay không phụ thuộc hồ sơ hợp pháp (bảng kê thu mua khi mua của người không kinh doanh, chứng từ thanh toán, chứng từ chứng minh giao dịch). Hãy đối chiếu quy định hiện hành hoặc hỏi cơ quan thuế. Tích hồ sơ đã có ở cột “Hồ sơ kèm”.</div>' +
      '<div class="card flat"><div class="tw" style="max-height:calc(100vh - 300px)"><table class="t"><thead><tr><th>Ngày</th><th>Số CT</th><th>Diễn giải</th><th>Loại</th><th>Nợ</th><th>Có</th><th>Đối tượng</th><th class="r">Số tiền</th><th>Hồ sơ kèm</th><th>Cảnh báo</th></tr></thead><tbody>' +
      (ls
        .slice(0, 500)
        .map(
          (x, ix) =>
            '<tr><td class="nw">' +
            D.fmt(x.ng) +
            '</td><td>' +
            E(x.ct) +
            '</td><td>' +
            E(String(x.dg || '').slice(0, 70)) +
            '</td><td>' +
            E(x.loai) +
            '</td><td>' +
            E(x.no) +
            '</td><td>' +
            E(x.co) +
            '</td><td>' +
            E(x.pt) +
            ' <span class="muted small">' +
            E((P.get(x.pt) || {}).name || '') +
            '</span></td><td class="r">' +
            f(x.st) +
            '</td><td class="nw"><button class="btn sm" data-a="khdkem" data-i="' +
            x.i +
            '">' +
            okOf(x) +
            ' · mở</button></td><td class="small" style="min-width:220px">' +
            (FL[ix] || []).map(m => '<span class="pill warn">' + E(m) + '</span>').join(' ') +
            '</td></tr>',
        )
        .join('') || '<tr><td colspan="10" class="muted" style="padding:14px">Chưa có khoản mua nào không hóa đơn.</td></tr>') +
      '</tbody><tfoot><tr class="tot"><td colspan="7"><b>Cộng ' +
      ls.length +
      ' dòng</b> (trong đó hàng hóa ' +
      f(hh) +
      ')</td><td class="r"><b>' +
      f(tot) +
      '</b></td><td></td><td></td></tr></tfoot></table></div></div>'
    );
  };
  UI.act.khdkem = el => {
    const j = S().journal[+el.dataset.i];
    if (!j) return;
    if (!j.ct) {
      UI.toast('Dòng chưa có số chứng từ, nhập số CT ở Sổ PS trước');
      return;
    }
    UI.act.kemopen({ dataset: { id: KT.vdk(j.ct, j.ng) } });
  };
  UI.route('hoadon', 'Quản lý hóa đơn', 'Thuế', true, () => {
    const st = UI.sub.hd || (UI.sub.hd = { dir: 'out', s: '', q: '' }),
      all = KT.invList(),
      P = pm(),
      p = UI.P();
    let ls = all.filter(x => x.dir === st.dir && (!st.s || x.st === st.s) && (!st.per || (x.ng >= p.from && x.ng <= p.to)));
    if (st.q) {
      const q = KT.imp.norm(st.q);
      ls = ls.filter(x => KT.imp.norm(x.hd + ' ' + x.kh + ' ' + x.pt + ' ' + ((P.get(x.pt) || {}).name || '')).includes(q));
    }
    const cnt = s => all.filter(x => x.dir === st.dir && x.st === s).length;
    // đứt số / trùng số hóa đơn bán ra theo ký hiệu
    const gaps = [];
    if (st.dir === 'out') {
      const bk = {};
      all
        .filter(x => x.dir === 'out')
        .forEach(x => {
          const n = String(x.hd)
            .split('-')
            .map(q => parseInt(q.replace(/\D/g, ''), 10)); // “1201-1415”: cả dải số của một ngày bán lẻ ghi gộp
          if (n.every(q => !isNaN(q))) (bk[x.kh || '(không ký hiệu)'] = bk[x.kh || '(không ký hiệu)'] || []).push([n[0], n[n.length - 1]]);
        });
      Object.keys(bk).forEach(kh => {
        const miss = [];
        let den = null;
        bk[kh]
          .sort((x, y) => x[0] - y[0])
          .forEach(([a, b]) => {
            for (let n = den == null ? a : den + 1; n < a && miss.length < 30; n++) miss.push(n);
            den = Math.max(den == null ? b : den, b);
          });
        if (miss.length) gaps.push(kh + ': thiếu số ' + miss.slice(0, 15).join(', ') + (miss.length > 15 ? '…' : ''));
      });
    }
    const tot = ls.reduce((s, x) => [s[0] + x.base, s[1] + x.vat], [0, 0]);
    const tabsBar =
      '<div class="tabs" style="margin:0"><button class="' +
      (st.dir === 'out' ? 'on' : '') +
      '" data-a="hddir" data-d="out">Bán ra (' +
      all.filter(x => x.dir === 'out').length +
      ')</button><button class="' +
      (st.dir === 'in' ? 'on' : '') +
      '" data-a="hddir" data-d="in">Mua vào (' +
      all.filter(x => x.dir === 'in').length +
      ')</button><button class="' +
      (st.dir === 'khd' ? 'on' : '') +
      '" data-a="hddir" data-d="khd">Mua không hóa đơn (' +
      KT.khdList().length +
      ')</button></div>';
    if (st.dir === 'khd') return khdPage(tabsBar);
    return (
      '<div class="ph"><div><h1>Quản lý hóa đơn</h1><div class="sub">Sổ theo dõi hóa đơn bán ra và mua vào lấy từ Sổ PS (dòng có số hóa đơn): tình trạng, sai sót, điều chỉnh, thay thế, bị từ chối cấp mã, rủi ro đầu vào. Mỗi lần xử lý đều ghi bút toán và lịch sử.</div></div><span class="sp"></span><button class="btn" data-a="xlspage">Xuất Excel</button></div>' +
      '<div class="row" style="gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px">' +
      tabsBar +
      '' +
      '<select data-c="hdst"><option value="">Mọi tình trạng</option>' +
      Object.keys(ST)
        .filter(s => cnt(s))
        .map(s => '<option value="' + s + '"' + (st.s === s ? ' selected' : '') + '>' + ST[s][0] + ' (' + cnt(s) + ')</option>')
        .join('') +
      '</select>' +
      '<label class="small" style="display:flex;gap:4px;align-items:center"><input type="checkbox" data-c="hdper"' +
      (st.per ? ' checked' : '') +
      '> Chỉ kỳ ' +
      E(p.label) +
      '</label><input data-c="hdq" placeholder="Tìm số HĐ, ký hiệu, đối tượng" value="' +
      E(st.q || '') +
      '" style="min-width:220px"></div>' +
      (gaps.length
        ? '<div class="notice warn small"><b>Hóa đơn bán ra nhảy số</b> (có thể do hóa đơn chưa nhập sổ, bị từ chối cấp mã hoặc nhập sai số): ' +
          gaps.map(E).join(' · ') +
          '</div>'
        : '') +
      '<div class="card flat"><div class="tw" style="max-height:calc(100vh - 300px)"><table class="t"><thead><tr><th>Ngày HĐ</th><th>Ký hiệu</th><th>Số HĐ</th><th>' +
      (st.dir === 'out' ? 'Người mua' : 'Người bán') +
      '</th><th>MST</th><th class="r">Chưa thuế</th><th>TS</th><th class="r">Thuế GTGT</th><th>Chứng từ</th><th>Tình trạng</th><th></th></tr></thead><tbody>' +
      (((UI._hdPg = UI.pager('hd-' + st.dir + (st.s || '') + (st.q || '') + (st.per ? 1 : 0), ls.length, 200)),
      ls.slice(UI._hdPg.a, UI._hdPg.b))
        .map(x => {
          const pp = P.get(x.pt) || {},
            s = ST[x.st] || ST.ok;
          return (
            '<tr><td class="nw">' +
            D.fmt(x.ng) +
            '</td><td>' +
            E(x.kh) +
            '</td><td><b>' +
            E(x.hd) +
            '</b></td><td>' +
            E(x.pt) +
            ' <span class="muted small">' +
            E(pp.name || '') +
            '</span></td><td class="small">' +
            E(pp.mst || '') +
            '</td><td class="r">' +
            f(x.base) +
            '</td><td class="small">' +
            E(x.rates) +
            '</td><td class="r">' +
            f(x.vat) +
            '</td><td class="small">' +
            E(x.cts) +
            '</td><td><span class="pill ' +
            s[1] +
            '">' +
            E(s[0]) +
            '</span>' +
            (x.rec && x.rec.ref ? '<div class="muted small">' + E(x.rec.ref) + '</div>' : '') +
            '</td><td class="nw"><button class="btn sm" data-a="hdopen" data-k="' +
            E(x.key) +
            '">Xử lý</button></td></tr>'
          );
        })
        .join('') ||
        '<tr><td colspan="11" class="muted" style="padding:14px">Không có hóa đơn nào. Hóa đơn được lấy từ các dòng Sổ PS có điền số hóa đơn.</td></tr>') +
      '</tbody><tfoot><tr class="tot"><td colspan="5"><b>Cộng ' +
      ls.length +
      ' hóa đơn</b></td><td class="r"><b>' +
      f(tot[0]) +
      '</b></td><td></td><td class="r"><b>' +
      f(tot[1]) +
      '</b></td><td colspan="3"></td></tr></tfoot></table></div></div>' +
      UI._hdPg.html +
      '<div class="card"><h2>Quy định xử lý hóa đơn đang áp dụng (từ 01/7/2026)</h2><ul class="small" style="margin:0;padding-left:18px;line-height:1.6">' +
      '<li>Căn cứ: Luật Quản lý thuế số 108/2025/QH15, Nghị định 254/2026/NĐ-CP (thay Nghị định 123/2020 và 70/2025), Thông tư 91/2026/TT-BTC (thay Thông tư 32/2025).</li>' +
      '<li><b>Không hủy</b> hóa đơn đã lập sai; xử lý bằng <b>hóa đơn điều chỉnh</b> hoặc <b>hóa đơn thay thế</b> ghi rõ “Điều chỉnh/Thay thế cho hóa đơn Mẫu số…, ký hiệu…, số…, ngày…”. Lần xử lý sau dùng cùng hình thức lần đầu.</li>' +
      '<li>Sai tên, địa chỉ người mua nhưng đúng mã số thuế, nội dung khác đúng: thông báo cho người mua và gửi cơ quan thuế Mẫu 04/SS-HĐĐT, không phải lập lại hóa đơn.</li>' +
      '<li>Hóa đơn bị cơ quan thuế <b>từ chối cấp mã</b> không có giá trị sử dụng: lập hóa đơn mới, không phải gửi Mẫu 04/SS-HĐĐT.</li>' +
      '<li>Nhiều hóa đơn lập sai cho cùng một người mua trong tháng: được lập một hóa đơn điều chỉnh/thay thế kèm bảng kê Mẫu 01/BK-ĐCTT.</li>' +
      '<li>Không còn báo cáo tình hình sử dụng hóa đơn (BC26) từ 01/7/2026; hóa đơn điện tử có mã không phải nộp bảng tổng hợp dữ liệu.</li>' +
      '<li>Hóa đơn, chứng từ dùng ghi sổ lưu tối thiểu 10 năm (Luật Kế toán).</li></ul><p class="muted small">Đây là tóm tắt để tra cứu nhanh, hãy đối chiếu văn bản gốc hoặc hướng dẫn của cơ quan thuế khi xử lý trường hợp cụ thể.</p></div>'
    );
  });
  UI.act.hddir = el => {
    UI.sub.hd.dir = el.dataset.d;
    UI.sub.hd.s = '';
    UI.render();
  };
  UI.chg.hdst = el => {
    UI.sub.hd.s = el.value;
    UI.render();
  };
  UI.chg.hdper = el => {
    UI.sub.hd.per = el.checked;
    UI.render();
  };
  let hq = 0;
  UI.chg.hdq = el => {
    clearTimeout(hq);
    hq = setTimeout(() => {
      if (UI.at !== 'hoadon') return;
      (UI.sub.hd = UI.sub.hd || {}).q = el.value;
      UI.render();
      const q = document.querySelector('[data-c="hdq"]');
      if (q) {
        q.focus();
        q.setSelectionRange(q.value.length, q.value.length);
      }
    }, 300);
  };

  /* ---- xử lý từng hóa đơn ---- */
  let CUR = null;
  const ACT = {
    out: [
      ['dieuchinh', 'Lập hóa đơn điều chỉnh (tăng/giảm)'],
      ['thaythe', 'Lập hóa đơn thay thế'],
      ['tuchoi_ma', 'Cơ quan thuế từ chối cấp mã → lập hóa đơn mới'],
      ['sai_tt', 'Sai tên, địa chỉ người mua (MST đúng)'],
      ['tralai', 'Người mua trả lại hàng / không chấp nhận'],
      ['ok', 'Đánh dấu hợp lệ'],
    ],
    in: [
      ['dieuchinh', 'Người bán lập hóa đơn điều chỉnh'],
      ['thaythe', 'Người bán lập hóa đơn thay thế'],
      ['khong_kt', 'Không đủ điều kiện khấu trừ thuế (chuyển 133 vào chi phí)'],
      ['rui_ro', 'Hóa đơn rủi ro: người bán bỏ trốn, ngừng hoạt động'],
      ['tralai', 'Trả lại hóa đơn / hàng cho người bán'],
      ['ok', 'Đánh dấu hợp lệ'],
    ],
  };
  UI.act.hdopen = el => {
    const x = KT.invList().find(y => y.key === el.dataset.k);
    if (!x) return;
    CUR = x;
    const r = x.rec || {};
    UI.modal(
      invTitle(x),
      '<div class="small muted">Giá trị chưa thuế <b>' +
        f(x.base) +
        '</b> · thuế GTGT <b>' +
        f(x.vat) +
        '</b> · thuế suất ' +
        E(x.rates || '–') +
        ' · chứng từ ' +
        E(x.cts || '–') +
        ' · ' +
        x.lines.length +
        ' dòng PS</div>' +
        '<label class="f" style="margin-top:8px">Tình huống<select id="hdact" data-c="hdact">' +
        ACT[x.dir].map(a => '<option value="' + a[0] + '">' + a[1] + '</option>').join('') +
        '</select></label><div id="hdform"></div>' +
        '<label class="f">Ghi chú<input id="hdnote" placeholder="Lý do, số thông báo 04/SS-HĐĐT, biên bản thỏa thuận…" value=""></label>' +
        (r.hist && r.hist.length
          ? '<h3 style="margin-top:10px">Lịch sử xử lý</h3><table class="t small"><tbody>' +
            r.hist
              .slice()
              .reverse()
              .map(
                h =>
                  '<tr><td class="nw">' +
                  D.fmt(h.t.slice(0, 10)) +
                  '</td><td>' +
                  E((ST[h.st] || [h.st])[0]) +
                  '</td><td>' +
                  E(h.note) +
                  '</td></tr>',
              )
              .join('') +
            '</tbody></table>'
          : ''),
      '<button class="btn" data-a="close">Đóng</button><button class="btn pri" data-a="hdok">Thực hiện</button>',
      true,
    );
    setTimeout(() => UI.chg.hdact(document.getElementById('hdact')), 10);
  };
  UI.chg.hdact = el => {
    const a = el.value,
      x = CUR,
      F = document.getElementById('hdform');
    if (!F || !x) return;
    const inp = (id, l, v, ph) =>
      '<label class="f"><span>' +
      l +
      '</span><input id="' +
      id +
      '" value="' +
      E(v == null ? '' : v) +
      '" placeholder="' +
      E(ph || '') +
      '"></label>';
    const H = {
      dieuchinh:
        '<p class="small">' +
        (x.dir === 'out'
          ? 'Lập hóa đơn điều chỉnh ghi “Điều chỉnh cho hóa đơn ký hiệu ' + E(x.kh) + ' số ' + E(x.hd) + ' ngày ' + D.fmt(x.ng) + '”.'
          : 'Ghi nhận hóa đơn điều chỉnh người bán gửi.') +
        ' Nhập số âm nếu điều chỉnh giảm. Phần mềm ghi bút toán điều chỉnh cùng tài khoản với hóa đơn gốc.</p><div class="form" style="grid-template-columns:repeat(3,1fr)">' +
        inp('hdso', 'Số HĐ điều chỉnh', '') +
        inp('hdkh', 'Ký hiệu', x.kh) +
        inp('hdng', 'Ngày', D.fmt(D.today())) +
        inp('hdbase', 'Giá trị điều chỉnh (chưa thuế)', '', 'vd -1.000.000') +
        inp('hdvat', 'Thuế điều chỉnh', '', 'để trống = tự tính') +
        '</div>',
      thaythe:
        '<p class="small">Hóa đơn thay thế ghi “Thay thế cho hóa đơn ký hiệu ' +
        E(x.kh) +
        ' số ' +
        E(x.hd) +
        ' ngày ' +
        D.fmt(x.ng) +
        '”. Phần mềm ghi bút toán đảo hóa đơn gốc và ghi hóa đơn mới theo giá trị đúng.</p><div class="form" style="grid-template-columns:repeat(3,1fr)">' +
        inp('hdso', 'Số HĐ thay thế', '') +
        inp('hdkh', 'Ký hiệu', x.kh) +
        inp('hdng', 'Ngày HĐ thay thế', D.fmt(D.today())) +
        inp('hdbase', 'Giá trị đúng (chưa thuế)', f(x.base)) +
        inp('hdvat', 'Thuế đúng', f(x.vat)) +
        '</div>',
      tuchoi_ma:
        '<p class="small">Hóa đơn bị từ chối cấp mã không có giá trị. Lập hóa đơn mới với nội dung đúng; phần mềm đổi số hóa đơn trên các dòng PS sang số mới và lưu lại số bị từ chối trong lịch sử.</p><div class="form" style="grid-template-columns:repeat(3,1fr)">' +
        inp('hdso', 'Số HĐ mới', '') +
        inp('hdkh', 'Ký hiệu', x.kh) +
        inp('hdng', 'Ngày HĐ mới', D.fmt(x.ng)) +
        '</div>',
      sai_tt:
        '<p class="small">Không phải lập lại hóa đơn: thông báo cho người mua và gửi cơ quan thuế Mẫu 04/SS-HĐĐT. Ghi số thông báo vào ô ghi chú.</p>',
      tralai:
        x.dir === 'out'
          ? '<p class="small">Hàng bán bị trả lại: ghi giảm doanh thu qua TK 5212 (hàng bán bị trả lại) và giảm thuế đầu ra; người bán lập hóa đơn điều chỉnh giảm.</p><div class="form" style="grid-template-columns:repeat(3,1fr)">' +
            inp('hdso', 'Số HĐ điều chỉnh giảm', '') +
            inp('hdng', 'Ngày', D.fmt(D.today())) +
            inp('hdbase', 'Giá trị trả lại (chưa thuế)', f(x.base)) +
            inp('hdvat', 'Thuế', f(x.vat)) +
            '</div>'
          : '<p class="small">Trả lại hàng mua: ghi đảo giá trị hàng và thuế đầu vào theo số người bán điều chỉnh.</p><div class="form" style="grid-template-columns:repeat(3,1fr)">' +
            inp('hdso', 'Số HĐ điều chỉnh của người bán', '') +
            inp('hdng', 'Ngày', D.fmt(D.today())) +
            inp('hdbase', 'Giá trị trả lại (chưa thuế)', f(x.base)) +
            inp('hdvat', 'Thuế', f(x.vat)) +
            '</div>',
      khong_kt:
        '<p class="small">Chuyển thuế GTGT đầu vào ' +
        f(x.vat) +
        ' của hóa đơn này vào chi phí hoặc giá trị tài sản (Nợ TK của dòng hàng / Có 133).</p>',
      rui_ro:
        '<p class="small">Đánh dấu hóa đơn rủi ro. Nếu cơ quan thuế kết luận không được khấu trừ, chọn thêm bên dưới để chuyển thuế đầu vào ' +
        f(x.vat) +
        ' ra khỏi số khấu trừ.</p><label class="small" style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="hdrcl"> Không khấu trừ (Nợ chi phí / Có 133)</label>',
      ok: '<p class="small">Đánh dấu hóa đơn hợp lệ, bỏ tình trạng trước đó (giữ lịch sử).</p>',
    };
    F.innerHTML = H[a] || '';
  };
  const g = id => ((document.getElementById(id) || {}).value || '').trim();
  const base0 = x => x.lines.filter(l => !/^(133|3331)/.test(l.no) && !/^(133|3331)/.test(l.co)),
    vat0 = x => x.lines.filter(l => /^(133|3331)/.test(l.no) || /^(133|3331)/.test(l.co));
  const mk = (l, amt, o) => {
    const n = Object.assign({}, l, { id: KT.newId(), mod: D.today() }, o || {});
    delete n.vatOf;
    delete n.vatManual;
    delete n.tag;
    if (amt < 0) {
      const t = n.no;
      n.no = n.co;
      n.co = t;
      amt = -amt;
    }
    n.st = KT.rnd(amt);
    if (n.gt) n.gt = Math.abs(n.gt);
    return n;
  };
  UI.act.hdok = () => {
    const x = CUR;
    if (!x) return;
    const a = g('hdact'),
      note = g('hdnote'),
      J = S().journal,
      add = [];
    const lk = S().lockedUntil;
    const bl = base0(x),
      vl = vat0(x),
      B = x.base || 1,
      V = x.vat;
    const spread = (lines, total, sum, o) => {
      let left = KT.rnd(total);
      lines.forEach((l, i) => {
        const part = i === lines.length - 1 ? left : KT.rnd((total * KT.num(l.st)) / (sum || 1));
        left -= part;
        if (part) add.push(mk(l, part, o));
      });
    };
    if (a === 'dieuchinh' || a === 'tralai') {
      const so = g('hdso'),
        ng = D.parse(g('hdng')),
        b = KT.num(g('hdbase')) * (a === 'tralai' ? -1 : 1),
        vv = g('hdvat') ? KT.num(g('hdvat')) * (a === 'tralai' ? -1 : 1) : KT.rnd((V / B) * b);
      if (!so || !ng || !b) {
        UI.toast('Nhập số hóa đơn, ngày và giá trị điều chỉnh');
        return;
      }
      if (lk && ng <= lk) {
        UI.toast('Ngày thuộc kỳ đã khóa sổ');
        return;
      }
      const o = {
        hd: so,
        kh: g('hdkh') || x.kh,
        nhd: ng,
        ng,
        ct: 'DC-' + so,
        dg: (a === 'tralai' ? 'Trả lại hàng – ' : 'Điều chỉnh ' + (b < 0 ? 'giảm' : 'tăng') + ' – ') + 'cho HĐ ' + x.kh + ' số ' + x.hd,
      };
      if (a === 'tralai' && x.dir === 'out')
        bl.forEach(l => {
          const s = (KT.num(l.st) / B) * b;
          if (s) add.push(mk(Object.assign({}, l, /^511/.test(String(l.co)) ? { co: KT.acc.has('5212') ? '5212' : '521' } : {}), s, o));
        });
      else spread(bl, b, x.base, o);
      if (vv) spread(vl.length ? vl : [], vv, x.vat, o);
      setSt(x.key, a, note || 'HĐ ' + so + ' ngày ' + D.fmt(ng) + ': ' + f(b) + ' + thuế ' + f(vv), 'Điều chỉnh bởi HĐ ' + so);
      const k2 = keyOf(x.dir, Object.assign({}, x.lines[0], { hd: so, kh: g('hdkh') || x.kh }));
      setSt(k2, 'hddc', 'Điều chỉnh cho HĐ ' + x.kh + ' số ' + x.hd, 'Cho HĐ ' + x.hd);
    } else if (a === 'thaythe') {
      const so = g('hdso'),
        ng = D.parse(g('hdng')),
        b = KT.num(g('hdbase')),
        vv = KT.num(g('hdvat'));
      if (!so || !ng) {
        UI.toast('Nhập số và ngày hóa đơn thay thế');
        return;
      }
      if (lk && (ng <= lk || x.ng <= lk)) {
        UI.toast('Có ngày thuộc kỳ đã khóa sổ');
        return;
      }
      x.lines.forEach(l => add.push(mk(l, -KT.num(l.st), { dg: 'Đảo HĐ ' + x.kh + ' số ' + x.hd + ' (bị thay thế bởi HĐ ' + so + ')' })));
      const o = { hd: so, kh: g('hdkh') || x.kh, nhd: ng, ng, dg: 'HĐ thay thế cho HĐ ' + x.kh + ' số ' + x.hd + ' ngày ' + D.fmt(x.ng) };
      spread(bl, b, x.base, o);
      if (vv) spread(vl, vv, x.vat, o);
      setSt(x.key, 'bithaythe', note || 'Thay thế bởi HĐ ' + so + ' ngày ' + D.fmt(ng), 'Thay bởi HĐ ' + so);
      setSt(
        keyOf(x.dir, Object.assign({}, x.lines[0], { hd: so, kh: g('hdkh') || x.kh })),
        'thaythe',
        'Thay thế cho HĐ ' + x.kh + ' số ' + x.hd,
        'Thay cho HĐ ' + x.hd,
      );
    } else if (a === 'tuchoi_ma') {
      const so = g('hdso'),
        ng = D.parse(g('hdng'));
      if (!so) {
        UI.toast('Nhập số hóa đơn mới');
        return;
      }
      KT.snapshot();
      x.lines.forEach(l => {
        l.hd = so;
        l.kh = g('hdkh') || l.kh;
        if (ng) l.nhd = ng;
        l.mod = D.today();
      });
      setSt(x.key, 'tuchoi_ma', note || 'Đã lập HĐ mới số ' + so);
      setSt(keyOf(x.dir, Object.assign({}, x.lines[0], { hd: so })), 'ok', 'Lập mới thay HĐ ' + x.hd + ' bị từ chối cấp mã');
      KT.logAct && KT.logAct('Hóa đơn ' + x.hd + ' bị từ chối cấp mã → đổi sang HĐ mới ' + so, x.lines.length, true);
      KT.touch(true);
      UI.closeModal();
      UI.render();
      UI.toast('Đã chuyển các dòng sang hóa đơn mới ' + so);
      return;
    } else if (a === 'khong_kt' || (a === 'rui_ro' && (document.getElementById('hdrcl') || {}).checked)) {
      if (x.dir !== 'in' || !V) {
        UI.toast('Hóa đơn không có thuế đầu vào');
        return;
      }
      const tgt = (bl[0] || {}).no || '6428';
      vl.forEach(l =>
        add.push(Object.assign(mk(l, KT.num(l.st)), { no: tgt, co: l.no, dg: 'Thuế GTGT không được khấu trừ – HĐ ' + x.hd })),
      );
      setSt(x.key, a, note || 'Chuyển ' + f(V) + ' thuế đầu vào vào ' + tgt);
    } else setSt(x.key, a, note);
    if (add.length) {
      KT.snapshot();
      add.forEach(n => J.push(n));
    }
    KT.logAct &&
      KT.logAct(
        invTitle(x) + ': ' + (ST[a] || [a])[0] + (add.length ? ' – ghi ' + add.length + ' dòng' : '') + (note ? ' (' + note + ')' : ''),
        add.length || 1,
        !!add.length,
      );
    KT.touch(true);
    UI.closeModal();
    UI.render();
    UI.toast('Đã cập nhật hóa đơn ' + x.hd);
  };
})(window);
