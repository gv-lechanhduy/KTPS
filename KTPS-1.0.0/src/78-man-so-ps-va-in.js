// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== GIAO DIỆN: bảng Sổ PS cao hết màn hình, cột chứng từ, điền nhanh từ diễn giải, in hàng loạt, người ký, nút In thống nhất · tên dùng riêng có đuôi 35 ===== */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    E = KT.esc,
    S = () => KT.S,
    f = KT.f,
    num = KT.num,
    KY = KT.ky,
    HS = KT.hs,
    MAU = KT.mau,
    $ = UI.$,
    PS = UI.ps35,
    F = n => f(n) || '0';
  const ngay = l => D.parse(l.ng) || '',
    trang1 = h => '<div style="page-break-after:always;break-after:page">' + h + '</div>';
  ['nv:dm_nv', 'tndn:tndn', 'von:vongop', 'khoa:khoaso', 'dc:doichieu'].forEach(x => {
    const [k, r] = x.split(':');
    UI.act['mo35' + k] = () => UI.go(r);
  });

  /* ================= 1. CHỨNG TỪ CỦA MỘT DÒNG ================= */
  const NG = { nb: ['nội bộ', 'nb'], bn: ['bên ngoài', 'bn'], hb: ['hai bên ký', 'hb'], ca: ['tùy cách trả', 'ca'] };
  /** tên ngắn của giấy tờ; giấy trả tiền thì nói rõ theo tiền mặt hay ngân hàng */
  const nganTen = (t, l) => {
    if (/^phiếu chi khi nộp/i.test(t)) return /^111/.test(l.co) ? 'Phiếu chi' : 'Phiếu thu';
    if (/rút tiền/i.test(t) && /nộp tiền/i.test(t))
      return !/^112/.test(l.no)
        ? 'Giấy rút tiền'
        : /chuyển (từ|tiền|khoản)|chuyen (tien|khoan)/i.test(l.dg)
          ? 'Giấy báo Có'
          : 'Giấy nộp tiền';
    if (/phiếu chi/i.test(t) && /(ủy nhiệm|báo nợ|sao kê)/i.test(t))
      return /^111/.test(l.co) ? 'Phiếu chi có chữ ký người nhận' : 'Ủy nhiệm chi, giấy báo Nợ';
    if (/^chứng từ thanh toán/i.test(t))
      return /^111/.test(l.co) ? 'Phiếu chi có chữ ký người nhận' : /^112/.test(l.co) ? 'Ủy nhiệm chi, giấy báo Nợ' : 'Chứng từ thanh toán';
    if (/phiếu thu/i.test(t) && /(báo có|sao kê)/i.test(t)) return /^111/.test(l.no) ? 'Phiếu thu' : 'Giấy báo Có, sao kê';
    const n = String(t)
      .split(/[(;,\/]| hoặc | ghi đúng | ghi rõ |: /)[0]
      .trim();
    return n.charAt(0).toUpperCase() + n.slice(1);
  };
  const nguon1 = (t, n) => (/^(Phiếu chi|Phiếu thu)/.test(n) ? 'nb' : /^(Ủy nhiệm chi|Giấy báo)/.test(n) ? 'bn' : KT.nguon(t).n);
  /** giấy tờ của chứng từ chứa dòng l: { chinh: bắt buộc, phu: liên quan }, mỗi giấy { t, n: tên ngắn, ng: nguồn, ok } */
  KT.giay35 = l => {
    const ds = UI.giayDong(l);
    if (!ds) return null;
    const R = ds.map(d => {
      const n = nganTen(d.t, d.l);
      return { t: d.t, r: d.r, n, ng: nguon1(d.t, n), ok: !!d.ok };
    });
    return { chinh: R.filter(x => x.r), phu: R.filter(x => !x.r) };
  };
  /** tên gọn để đọc lướt trong bảng */
  const GON = [
    [/^hóa đơn/i, 'Hóa đơn'],
    [/ủy nhiệm chi|báo nợ|danh sách chuyển khoản/i, 'Ủy nhiệm chi'],
    [/báo có/i, 'Giấy báo Có'],
    [/phiếu chi/i, 'Phiếu chi'],
    [/phiếu thu/i, 'Phiếu thu'],
    [/chấm công/i, 'Chấm công'],
    [/bảng (thanh toán (tiền )?)?lương/i, 'Bảng lương'],
    [/nghiệm thu/i, 'Nghiệm thu'],
    [/giao nhận|bàn giao/i, 'Giao nhận'],
    [/hợp đồng lao động/i, 'HĐ lao động'],
    [/^hợp đồng/i, 'Hợp đồng'],
    [/^quyết định cử đi công tác/i, 'QĐ công tác'],
    [/^quyết định/i, 'Quyết định'],
    [/^đề nghị|^giấy đề nghị/i, 'Đề nghị'],
    [/sao kê|sổ phụ/i, 'Sao kê'],
    [/^bảng kê/i, 'Bảng kê'],
    [/^bảng tính/i, 'Bảng tính'],
    [/^bảng phân bổ/i, 'Bảng phân bổ'],
    [/^tờ khai/i, 'Tờ khai'],
    [/^biên bản/i, 'Biên bản'],
  ];
  const gon = n => (GON.find(x => x[0].test(n)) || [0, n.split(/[,(]/)[0].split(' ').slice(0, 4).join(' ')])[1];
  const oGiay = (j, i) => {
    const g = KT.giay35(j);
    if (!g)
      return (
        '<td class="cg35"><button class="ct35" data-a="ps35mo" data-i="' +
        i +
        '"><span class="muted">Chưa rõ nghiệp vụ</span></button></td>'
      );
    const co = g.chinh.filter(x => x.ok).length,
      m = new Map();
    g.chinh.forEach(x => {
      const n = gon(x.n),
        c = m.get(n);
      m.set(n, { ng: x.ng, ok: x.ok && (!c || c.ok) });
    });
    const tip = [...g.chinh, ...g.phu]
      .map(x => (x.ok ? '✓ ' : '○ ') + x.n + ' (' + NG[x.ng][0] + (g.chinh.includes(x) ? ', bắt buộc)' : ')'))
      .join('\n');
    return (
      '<td class="cg35"><button class="ct35" data-a="ps35mo" data-i="' +
      i +
      '" title="' +
      E(tip) +
      '"><b class="' +
      (co < g.chinh.length ? 'thieu' : 'du') +
      '">' +
      co +
      '/' +
      g.chinh.length +
      '</b>' +
      [...m]
        .slice(0, 2)
        .map(([n, x]) => '<span class="g35 ' + NG[x.ng][1] + (x.ok ? ' co' : '') + '">' + E(n) + '</span>')
        .join('') +
      (m.size > 2 ? '<span class="muted">+' + (m.size - 2) + '</span>' : '') +
      '</button></td>'
    );
  };

  /** vẽ lại cột chứng từ của các dòng đang hiện, số chứng từ thiếu giấy và ngăn bên phải; không vẽ cả bảng để dòng đang làm không nhảy đi */
  UI.psVeGiay = () => {
    let truoc = null;
    document.querySelectorAll('#psb tr[data-i]').forEach(tr => {
      const j = S().journal[+tr.dataset.i],
        o = tr.querySelector('td.cg35');
      if (!j || !o) return;
      const k = KT.vdk(j.ct, j.ng),
        moi = k !== truoc || !j.ct ? oGiay(j, +tr.dataset.i) : '<td class="cg35"></td>';
      truoc = k;
      if (o.outerHTML !== moi) o.outerHTML = moi;
    });
    const n = $('#psthieu');
    if (n) n.innerHTML = nutThieu(UI.psFiltered());
    UI.psVe();
  };
  UI.truocVe.push(() => KT.theoVetCT());
  const nutThieu = idx => {
    const n = PS.thieu(idx);
    return n ? '<button class="lk" data-a="psthieu">' + n + ' chứng từ thiếu giấy</button>' : '';
  };

  /* ---- dòng phần mềm tự ghi: vì sao có, sửa ở đâu ---- */
  const cungCT = j => S().journal.filter(x => x.tag === j.tag && x.ct === j.ct && x.ng === j.ng),
    khoaCua = (j, td) => (td.loai === 'ban' ? '131|' + (j.dt || j.dn || '') : '331|' + (j.dt || j.dc || ''));
  UI.viTuDong = (j, td) => {
    const khoa = S().lockedUntil && ngay(j) <= S().lockedUntil,
      den = r =>
        UI.routes[r] ? ' <button class="btn sm" data-a="go" data-id="' + r + '">Mở ' + E(UI.routes[r].t || 'nơi sửa') + '</button>' : '';
    let vi = E(td.vi),
      nut = den(td.noi);
    if (td.loai === 'ban' || td.loai === 'mua') {
      const ban = td.loai === 'ban',
        ma = khoaCua(j, td).slice(4),
        p = S().partners.find(x => x.code === ma),
        tra = KT.compute().lines.filter(
          l =>
            !l.tag &&
            l.date <= ngay(j) &&
            (ban ? l.co.startsWith('131') && (l.dc || l.pt || '') === ma : l.no.startsWith('331') && (l.dn || l.pt || '') === ma),
        );
      vi =
        'Phần mềm tự ghi vì <b>' +
        E(p ? p.name : ma || (ban ? 'khách hàng' : 'nhà cung cấp')) +
        '</b> ' +
        (ban ? 'đã chuyển tiền' : 'đã được trả tiền') +
        (tra.length
          ? ' (' +
            tra
              .slice(-3)
              .map(l => E(l.ct) + ' ngày ' + D.fmt(l.date) + ', ' + F(l.amt))
              .join('; ') +
            ')'
          : '') +
        ' mà sổ chưa có hóa đơn ' +
        (ban
          ? 'bán ra. Đã giao hàng, làm xong hoặc thu tiền dịch vụ thì phải xuất hóa đơn.'
          : 'mua vào. Chưa có hóa đơn thì khoản này chưa được trừ thuế.');
      nut = khoa
        ? ''
        : '<div class="row"><button class="btn sm pri" data-a="tdhd">' +
          (ban ? 'Đã xuất hóa đơn: nhập số' : 'Đã nhận hóa đơn: nhập số') +
          '</button><button class="btn sm" data-a="tdung">Là tiền ' +
          (ban ? 'khách đặt trước' : 'ứng trước') +
          '</button></div><p class="muted small">Ghi hóa đơn xong thì dòng xám này tự mất, không ghi trùng.</p>';
    }
    return '<div class="notice small td35">' + vi + (khoa ? ' Tháng này đã khóa sổ.' : '') + nut + '</div>';
  };
  /** mở mẫu nhập hóa đơn đã điền sẵn khách, số tiền, thuế suất */
  UI.act.tdhd = () => {
    const j = S().journal[UI.psSel],
      td = KT.viecTuDong(j);
    if (!td) return;
    const ls = cungCT(j),
      ban = td.loai === 'ban',
      chinh = ls.find(l => (ban ? /^511/.test(l.co) : /^331/.test(l.co))) || j,
      thue = ls.filter(l => /^3331/.test(l.co)).reduce((s, l) => s + num(l.st), 0),
      ts = thue ? String(Math.round((thue / num(chinh.st)) * 100)) : '',
      kho = /^15/.test(chinh.no);
    UI.act.tplpick({ dataset: { id: ban ? 'ban_hang' : kho ? 'mua_hang' : 'mua_cp' }, quiet: true });
    const f0 = {
      ng: ngay(j),
      dt: khoaCua(j, td).slice(4),
      dtk: chinh.co,
      tk: chinh.no,
      kho: chinh.no.slice(0, 3),
      tien: num(chinh.st),
      tt: ban ? '131' : '331',
      gv: '0',
      dg: (ban ? 'Doanh thu ' : 'Mua của ') + ((S().partners.find(x => x.code === khoaCua(j, td).slice(4)) || {}).name || ''),
    };
    if (ban) f0.thue = ts;
    Object.keys(f0).forEach(k => {
      if (k in UI.wz.f && f0[k] !== '') UI.wz.f[k] = f0[k];
    });
    if (ban && !ts) UI.wz.f.thue = '';
    UI.wzOpen();
  };
  UI.act.tdung = () => {
    const j = S().journal[UI.psSel],
      td = KT.viecTuDong(j);
    if (!td) return;
    const k = khoaCua(j, td);
    KT.snapshot();
    KT.autoHold(() => {
      KT.auto.ungTruoc(
        k,
        ngay(j).slice(0, 7),
        cungCT(j).reduce((s, l) => s + num(l.st), 0),
      );
      KT.touch(true);
      KT.autoResync();
    });
    mo = false;
    UI.render();
    UI.toast('Đã để là tiền ứng trước, không ghi doanh thu, chi phí. Xem lại ở Bút toán tự động');
  };
  /** danh sách khoản đã đánh dấu ứng trước, ở màn Bút toán tự động */
  UI.dsUngTruoc = () => {
    const u = Object.entries((S().company || {}).ungTruoc || {});
    return u.length
      ? '<div class="card"><h2>Khoản bạn nói là tiền ứng trước</h2><p class="muted">Không ghi doanh thu, chi phí cho các khoản này. Có hóa đơn thì phần mềm tự trừ dần.</p><table class="t"><tbody>' +
          u
            .map(([k, x]) => {
              const [a, ...r] = k.split('|'),
                p = S().partners.find(q => q.code === r.join('|'));
              return (
                '<tr><td>' +
                (a === '131' ? 'Khách trả trước' : 'Trả trước người bán') +
                '</td><td>' +
                E(p ? p.name : r.join('|') || 'Chưa gắn đối tượng') +
                '</td><td>từ tháng ' +
                x.ym.slice(5) +
                '/' +
                x.ym.slice(0, 4) +
                '</td><td class="r">' +
                F(x.st) +
                '</td><td><button class="btn sm" data-a="boung" data-k="' +
                E(k) +
                '">Bỏ dấu</button></td></tr>'
              );
            })
            .join('') +
          '</tbody></table></div>'
      : '';
  };
  UI.act.boung = el => {
    KT.snapshot();
    KT.auto.ungTruoc(el.dataset.k, '', 0);
    KT.touch(true);
    UI.render();
    UI.uocAsk();
  };

  /* ================= 2. MÀN SỔ PS ================= */
  const cotKho = () => S().journal.some(l => l.vt || num(l.sl) || l.dh);
  UI.routes.ps.fn = () => {
    const o = UI.ps,
      J = S().journal,
      idx = UI.psFiltered(),
      P = PS.PAGE,
      np = Math.max(1, Math.ceil(idx.length / P));
    if (o.page == null || o.page >= np) o.page = np - 1;
    if (o.page < 0) o.page = 0;
    const sev = PS.sev(),
      lock = S().lockedUntil,
      kho = o.kho == null ? cotKho() : o.kho,
      giay = o.giay !== false,
      KHO = /^(vt|sl|gia|dh)$/,
      cols = PS.COLS.filter(c => (c.g === 'b' && (kho || !KHO.test(c.k))) || (c.g === 't' && o.tax !== false) || (c.g === 'x' && o.more)),
      truoc = cols.filter(c => /^(ct|ng|dg|no|co|st)$/.test(c.k)),
      sau = cols.filter(c => !truoc.includes(c)).sort((a, b) => KHO.test(a.k) - KHO.test(b.k));
    let prev = null,
      h = '';
    idx.slice(o.page * P, (o.page + 1) * P).forEach(i => {
      const j = J[i],
        vk = KT.vkey(j.ct) + '|' + ngay(j),
        d = ngay(j),
        kh = lock && d && d <= lock,
        ro = !!j.tag || kh,
        s = sev.get(j.id);
      h +=
        '<tr data-i="' +
        i +
        '" data-id="' +
        E(j.id) +
        '" class="' +
        (vk !== prev ? 'vs ' : 'same ') +
        (j.tag ? 'auto ' : '') +
        (kh ? 'lock' : '') +
        '"><td class="st"><button class="keo39" data-a="psdoi" title="Kéo để chuyển vị trí, hoặc Alt + ↑ ↓" aria-label="Chuyển vị trí dòng"' +
        (kh || KT.readOnly ? ' disabled' : '') +
        '>⠿</button><span class="dot ' +
        (s ? s.sev : '') +
        '" title="' +
        E(s ? s.code + ': ' + s.msg : j.tag ? 'Dòng tự sinh (' + j.tag + '), sửa ở Bút toán tự động' : '') +
        '"' +
        (s ? ' data-a="ps35mo" data-i="' + i + '" role="button" tabindex="0"' : '') +
        '></span></td>' +
        truoc.map(c => PS.cellHtml(c, j, ro)).join('') +
        (giay ? (vk !== prev || !j.ct ? oGiay(j, i) : '<td class="cg35"></td>') : '') +
        sau.map(c => PS.cellHtml(c, j, ro)).join('') +
        '<td class="st nw">' +
        (ro
          ? ''
          : '<button class="x" data-a="psdup" title="Nhân đôi dòng" aria-label="Nhân đôi dòng">⎘</button><button class="x" data-a="psdel" title="Xóa dòng" aria-label="Xóa dòng">✕</button>') +
        '</td></tr>';
      prev = vk;
    });
    const tong = idx.reduce((s, i) => s + num(J[i].st), 0),
      thang = [...new Set(J.map(j => D.ym(ngay(j))).filter(Boolean))].sort(),
      tick = (k, t, v) =>
        '<label class="chk25"><input type="checkbox" data-c="psfil" data-k="' + k + '"' + (v ? ' checked' : '') + '> ' + t + '</label>',
      opt = (v, t) => '<option value="' + v + '"' + ((o.only || '') === v ? ' selected' : '') + '>' + t + '</option>';
    return (
      PS.dls() +
      '<div class="ph ps35"><div><h1>Sổ PS</h1><div class="sub">Bảng toàn bộ bút toán, mỗi dòng một cặp Nợ/Có; các dòng cùng số chứng từ và ngày thuộc một chứng từ. Dùng khi cần sửa từng dòng, ghi nghiệp vụ đặc biệt, hoặc dán nhiều dòng từ Excel, sao kê ngân hàng, sổ quỹ. Nhập một hóa đơn hay một phiếu thu chi thì dùng <a href="#" data-a="gonn">Nhập nhanh</a> cho gọn. Cột Chứng từ bắt buộc cho biết mỗi việc tối thiểu cần giấy gì, lấy từ bên ngoài hay công ty lập; bấm vào để đánh dấu đã có hoặc soạn mẫu. Bấm hình phễu ở đầu cột để lọc theo cột đó. Nắm dấu ⠿ ở đầu dòng để chuyển vị trí; các dòng của một chứng từ đi cùng nhau, sổ in ra vẫn xếp theo ngày.</div></div>' +
      '<div class="psact"><div class="pag"><b>Ghi chứng từ</b><div class="row"><button class="btn pri" data-a="tpl">Nhập theo mẫu</button><button class="btn" data-a="psadd">+ Dòng trống</button><button class="btn" data-a="paste">Dán từ Excel</button><button class="btn" data-a="psxls">In, xuất Excel</button></div></div><div class="pag"><b>Dòng mới</b><div class="row">' +
      UI.psFillHtml() +
      '<button class="btn" data-a="psdl" title="Tải toàn bộ, theo kỳ, theo năm; Excel, CSV hoặc ZIP">Tải sổ PS…</button><button class="btn" data-a="impguide">Hướng dẫn cấu trúc dán</button><label class="chk25" title="Gõ số tiền đã gồm thuế ở dòng có thuế suất, phần mềm tách giá chưa thuế và dòng thuế"><input type="checkbox" data-c="psgross"' +
      (o.gross ? ' checked' : '') +
      '> Số tiền gõ vào đã gồm thuế</label></div></div><div class="pag"><b>Tự động và kiểm tra</b><div class="row"><button class="btn" data-a="autorunall" title="Tự sinh lương, khấu hao, phân bổ, giá thành, khấu trừ GTGT, thuế TNDN, kết chuyển cho mọi tháng có dữ liệu. Hoàn tác được.">Tự động hạch toán</button><button class="btn" data-a="vatext" title="Thêm dòng thuế GTGT cho dòng mua, bán chưa có dòng thuế">Trích thuế GTGT</button><button class="btn" data-a="fillmiss">Dò bút toán thiếu</button><button class="btn" data-a="thuads" title="Tìm bút toán đi vòng, ghi hai lần, triệt tiêu nhau, nhập cả dòng tổng, nộp gộp chưa chia khoản">Soát bút toán thừa</button><button class="btn" data-a="psfillsug" title="Đề xuất TK Nợ, TK Có cho dòng còn thiếu, theo lịch sử sổ và nghiệp vụ">Gợi ý định khoản dòng thiếu TK</button><button class="btn" data-a="dien35">Điền từ diễn giải</button></div></div></div></div>' +
      '<div class="loc35"><select data-c="psfil" data-k="ym" aria-label="Kỳ">' +
      UI.chonPs31(thang, o.ym) +
      '</select><input id="psq" type="search" placeholder="Tìm số CT, diễn giải, TK, đối tượng" value="' +
      E(o.q) +
      '" data-i="psq" aria-label="Tìm trong sổ"><select data-c="psfil" data-k="only" aria-label="Lọc dòng">' +
      opt('', 'Tất cả dòng') +
      opt('manual', 'Chỉ dòng nhập tay') +
      opt('auto', 'Chỉ dòng tự sinh') +
      opt('issue', 'Chỉ dòng có vấn đề') +
      opt('thieu', 'Chỉ dòng còn thiếu giấy tờ') +
      opt('don', 'Chỉ dòng chi phí chưa rõ đơn') +
      opt('thua', 'Chỉ dòng thừa, đi vòng') +
      '</select><details class="cot35"><summary>Cột, sắp xếp</summary><div>' +
      tick('giay', 'Chứng từ', giay) +
      tick('tax', 'Hóa đơn, thuế', o.tax !== false) +
      tick('kho', 'Hàng hóa, đơn hàng', kho) +
      tick('more', 'LCTT, điều chỉnh TNDN', o.more) +
      '<b>Sắp xếp cả sổ</b><div class="row"><button class="btn sm" data-a="pssap" data-k="ng">Theo ngày</button><button class="btn sm" data-a="pssap" data-k="ct">Theo số chứng từ</button></div><span class="muted small">Chuyển từng dòng: nắm dấu ⠿ đầu dòng rồi kéo, hoặc bấm vào dòng rồi nhấn Alt + ↑ ↓.</span></div></details><span class="sp"></span><span id="tien39">' +
      UI.tienGon() +
      '</span><span class="muted" id="pstot">' +
      idx.length +
      ' dòng, tổng ' +
      F(tong) +
      '</span>' +
      '<span id="thua17">' +
      UI.chipThua() +
      '</span>' +
      '<span id="psthieu">' +
      nutThieu(idx) +
      '</span>' +
      '</div>' +
      UI.dangLoc39() +
      '<div class="card flat khung35"><div class="tw cao35"><table class="t ps"><thead><tr><th></th>' +
      truoc.map(thHtml).join('') +
      (giay ? '<th>Chứng từ bắt buộc</th>' : '') +
      sau.map(thHtml).join('') +
      '<th></th></tr></thead><tbody id="psb">' +
      (h ||
        '<tr><td colspan="30" class="trong35">' +
          (o.cot ? 'Không có dòng nào khớp bộ lọc.' : 'Chưa có dòng nào khớp.') +
          ' Bấm “Nhập theo mẫu” để ghi chứng từ, hoặc “Dán từ Excel” để đưa cả bảng vào.</td></tr>') +
      '</tbody></table></div>' +
      '<div class="chan35">' +
      UI.pagerHtml('ps', o.page, np, idx.length, P) +
      '<span class="cg35c"><i class="nb"></i>nội bộ lập<i class="bn"></i>bên ngoài cấp<i class="hb"></i>hai bên ký</span><span class="muted">Chữ xám: phần mềm tự ghi, bấm cột Chứng từ để xem vì sao và sửa ở đâu.</span><span id="psnvt" class="muted">Bấm cột Chứng từ để xem đủ, đánh dấu, soạn mẫu.</span></div></div><aside id="psnv" class="ngan35" hidden aria-label="Chứng từ của dòng đang chọn"></aside>'
    );
  };
  const thHtml = c => '<th class="' + (c.ty === 'n' || c.ty === 'q' ? 'r' : '') + '">' + E(c.t) + UI.nutLoc39(c) + '</th>';
  /* ngăn giấy tờ mở bên phải khi bấm cột chứng từ, không che bảng khi chỉ đang gõ */
  let mo = false;
  UI.psMo35 = () => mo;
  UI.psDau35 = '<button class="dong35" data-a="ps35dong" aria-label="Đóng">✕</button>';
  const chonDong = i => document.querySelectorAll('#psb tr').forEach(t => t.classList.toggle('chon35', +t.dataset.i === i));
  UI.act.ps35mo = el => {
    UI.psSel = +el.dataset.i;
    mo = true;
    UI.psVe();
    UI.psNgan35();
  };
  UI.act.ps35dong = () => {
    mo = false;
    UI.psNgan35();
  };
  UI.psNgan35 = () => {
    const n = $('#psnv');
    if (!n) return;
    if (!mo) {
      n.hidden = true;
      chonDong(-1);
      return;
    }
    chonDong(UI.psSel);
    if (n.hidden) {
      n.hidden = false;
      n.innerHTML =
        UI.psDau35 +
        UI.loiDong102(S().journal[UI.psSel]) +
        '<p class="muted">Chưa nhận ra nghiệp vụ của dòng này. Ghi rõ diễn giải (mua gì, trả ai, việc gì) thì phần mềm gợi ý được giấy tờ.</p>';
    }
  };
  UI.act.s30ps = () => {
    mo = true;
    UI.psVe();
    UI.psNgan35();
  };
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && mo && UI.at === 'ps') UI.act.ps35dong();
  });

  /* ================= 3. KHUNG BẢNG DÙNG HẾT CHIỀU CAO, NÚT ĐẦU TRANG, NÚT IN ================= */
  const vua = () => {
    document.querySelectorAll('.cao35, #page .tw[style*="100vh"]').forEach(t => {
      if (!t.offsetParent) return;
      t.style.maxHeight = 'none';
      const y = t.getBoundingClientRect().top + scrollY,
        c = Math.max(260, innerHeight - y - ((t.nextElementSibling && t.nextElementSibling.offsetHeight) || 0) - 14);
      t.style.maxHeight = c + 'px';
    });
  };
  addEventListener('resize', () => {
    clearTimeout(vua.t);
    vua.t = setTimeout(vua, 80);
  });
  const IN =
    /^(chk|kh|hoadon|bcky|doichieu|soql|luat|luong|bhxh|tncn|tudong|lich|chot34|dksoat|vongop|phanloai|nghiavu|kiemke26|khoaso|gtgt|tndn|xcheck|quyuoc|viettat|dm_tk|thuehk|luong28|csh28|gd29|thld|cv|kiemsoat|hosokt|ctu|aiky|sodo|dash)$/;
  UI.act.in35 = () => {
    const h = $('#page h1'),
      t = h ? h.firstChild.textContent.trim() : (UI.routes[UI.at] || {}).title;
    const p = UI.P(),
      d = new DOMParser().parseFromString(UI.routeHtml(UI.at, t), 'text/html');
    d.querySelectorAll('.ph,.the35,.loc35,.hang35,.cot35,.chan35,.ngan35,.hd24,.th34,.lk25,.ky31t,.congcu25,summary').forEach(e =>
      e.remove(),
    );
    d.querySelectorAll('table').forEach(b => {
      const n = Math.max(0, ...[...b.rows].map(r => r.cells.length));
      for (let i = n - 1; i >= 0; i--)
        if ([...b.rows].every(r => r.cells.length < n || !r.cells[i].textContent.trim()))
          [...b.rows].forEach(r => {
            if (r.cells.length === n) r.cells[i].remove();
          });
    });
    const h2 = d.querySelector('h2');
    if (h2 && UI.routes[UI.at].per) h2.insertAdjacentHTML('afterend', '<div style="margin:-6px 0 10px">Kỳ: ' + E(p.label) + '</div>');
    const html = d.body.innerHTML;
    UI.preview(t, html, { name: UI.at + '_' + p.to, land: true, excel: () => UI.xlsDirect(UI.at + '_' + p.to, t, html) });
  };
  /* Kiểm tra dữ liệu: lỗi lên trên, đối chiếu và xóa hàng loạt lùi xuống */
  const xepChk = pg => {
    const k = [...pg.children],
      dc = k.find(x => x.matches('.card') && /^Đối chiếu số liệu giữa/.test(x.textContent.trim())),
      bs = k.find(x => /^Bổ sung tự động/.test(x.textContent.trim()));
    if (dc && bs) bs.before(dc);
    const de = k.find(x => /^Đề xuất sửa lỗi/.test(x.textContent.trim())),
      xoa = de && de.children[1];
    if (xoa) {
      const d = document.createElement('details');
      d.className = 'xoa35';
      d.open = !!UI.sub.xoa35 || Object.keys(UI.fx.sel).length > 0;
      d.ontoggle = () => {
        UI.sub.xoa35 = d.open;
      };
      d.innerHTML = '<summary>Xóa nhiều dòng có lỗi</summary>';
      xoa.before(d);
      d.append(xoa);
    }
  };
  const trang = () => {
    const pg = $('#page'),
      ph = pg && pg.querySelector(':scope>.ph,:scope>.v26>.ph');
    if (!ph) return;
    pg.dataset.at = UI.at;
    if (UI.at === 'chk') xepChk(pg);
    if (UI.at === 'ctu')
      pg.querySelectorAll('.kpi .s').forEach(x => {
        x.title = x.textContent;
      });
    if (UI.at !== 'ps') {
      const k = [...ph.children].slice(1).filter(x => !x.matches('.sp,.hd24,.two,.two~*')); // khối rộng cả trang của Tổng quan không phải nút
      let g = document.createElement('div');
      g.className = 'nut35';
      k.forEach(x => g.append(x));
      ph.querySelectorAll(':scope>.sp').forEach(x => x.remove());
      if (
        IN.test(UI.at) &&
        pg.querySelector('table') &&
        ![...pg.querySelectorAll('button'), ...g.querySelectorAll('button')].some(
          b => /^(In|Xem và in|Xem và tải)(\s|,|$)/.test(b.textContent.trim()) && !b.closest('table'),
        )
      )
        g.insertAdjacentHTML('beforeend', '<button class="btn" data-a="in35">In</button>');
      if (g.children.length) {
        const s = ph.querySelector(':scope>.hd24');
        s ? s.before(g) : ph.append(g);
      }
    }
    vua();
    if (UI.at === 'ps') {
      if (mo) UI.psVe();
      UI.psNgan35();
    }
  };
  UI.sauVe.push(() => {
    if (UI.at !== 'ps') mo = false;
    trang();
  });

  /* ================= 4. GỢI Ý ĐỐI TƯỢNG, ĐIỀN NHANH TỪ DIỄN GIẢI ================= */
  {
    const g = KT.fix.html;
    KT.fix.html = i => {
      const h = g(i);
      if (!h) return h;
      const p = KT.fix.propose(i),
        L = p && p.goiY ? p.goiY() : [];
      if (!L.length) return h;
      const c =
        '<div class="cs35"><span class="muted">Có sẵn trong danh mục:</span>' +
        L.map(
          q =>
            '<button data-a="chon35" data-key="' + E(p.key) + '" data-m="' + E(q.code) + '">' + E(q.code) + ' ' + E(q.name) + '</button>',
        ).join('') +
        '</div>';
      const k = h.lastIndexOf('</div>');
      return h.slice(0, k) + c + h.slice(k);
    };
  }
  UI.act.chon35 = el => {
    const q = S()
      .partners.concat(S().employees)
      .find(x => x.code === el.dataset.m);
    if (!q) return;
    UI.fx.vals[el.dataset.key] = Object.assign(UI.fx.vals[el.dataset.key] || {}, { dt: q.code, name: q.name, type: q.type || 'NV' });
    UI.render();
  };
  const LOAI = [
    ['KH', 'Khách hàng'],
    ['NCC', 'Nhà cung cấp'],
    ['NV', 'Nhân viên'],
    ['CSH', 'Chủ sở hữu'],
    ['KHAC', 'Khác'],
  ];
  const demDien = () => {
    const kh = S().lockedUntil || '',
      mo1 = l => !kh || ngay(l) > kh;
    return { thue: KT.thue35().filter(x => mo1(x.l)), hd: KT.hd35().filter(x => mo1(x.l)), dt: KT.dt35().ds };
  };
  UI.act.dien35 = () => {
    const d = demDien();
    if (!d.thue.length && !d.hd.length && !d.dt.length) {
      UI.toast('Diễn giải không còn gì để điền thêm');
      return;
    }
    UI.modal(
      'Điền từ diễn giải và dòng thuế',
      '<p class="muted">Chỉ điền ô đang trống. Xem lại rồi bấm Điền, hoàn tác được.</p>' +
        (d.thue.length
          ? '<label class="chk25"><input type="checkbox" id="d35thue" checked> <b>Thuế suất</b> cho ' +
            d.thue.length +
            ' dòng, tính từ số tiền của dòng thuế cùng chứng từ</label>'
          : '') +
        (d.hd.length
          ? '<label class="chk25"><input type="checkbox" id="d35hd" checked> <b>Số, ký hiệu hóa đơn</b> cho ' +
            d.hd.length +
            ' dòng, ví dụ ' +
            E(d.hd[0].kh + ' số ' + d.hd[0].hd) +
            '</label><label class="chk25" style="margin-left:24px"><input type="checkbox" id="d35nhd" checked> Ngày hóa đơn lấy theo ngày chứng từ (hóa đơn ghi ngày khác thì sửa lại)</label>'
          : '') +
        (d.dt.length
          ? '<h3 style="margin:14px 0 6px">Đối tượng đọc được (' +
            d.dt.length +
            ')</h3><div class="tw" style="max-height:46vh"><table class="t" id="d35t"><thead><tr><th><input type="checkbox" data-c="d35all" checked aria-label="Chọn tất cả"></th><th>Mã</th><th>Tên</th><th>Loại</th><th class="r">Số dòng</th><th>Ví dụ</th></tr></thead><tbody>' +
            d.dt
              .map(
                (o, i) =>
                  '<tr data-i="' +
                  i +
                  '"><td><input type="checkbox" class="d35c" checked aria-label="Chọn ' +
                  E(o.ten) +
                  '"></td><td>' +
                  (o.moi
                    ? '<input class="d35m" value="' + E(o.code) + '" size="8">'
                    : '<b>' + E(o.code) + '</b><div class="muted small">đã có</div>') +
                  '</td><td>' +
                  (o.moi ? '<input class="d35n" value="' + E(o.ten) + '" size="24">' : E(o.ten)) +
                  '</td><td>' +
                  (o.moi
                    ? '<select class="d35l">' +
                      LOAI.map(x => '<option value="' + x[0] + '"' + (x[0] === o.loai ? ' selected' : '') + '>' + x[1] + '</option>').join(
                        '',
                      ) +
                      '</select>'
                    : E((LOAI.find(x => x[0] === o.loai) || ['', ''])[1])) +
                  '</td><td class="r">' +
                  o.dong.length +
                  '</td><td class="small muted">' +
                  E(String(o.dong[0].dg).slice(0, 70)) +
                  '</td></tr>',
              )
              .join('') +
            '</tbody></table></div>'
          : ''),
      '<button class="btn" data-a="close">Hủy</button><button class="btn pri" data-a="dien35ok">Điền</button>',
      true,
    );
  };
  UI.chg.d35all = el =>
    document.querySelectorAll('.d35c').forEach(x => {
      x.checked = el.checked;
    });
  UI.act.dien35ok = () => {
    const v = id => {
        const e = $('#' + id);
        return !!(e && e.checked);
      },
      ds = KT.dt35().ds,
      chon = [];
    for (const tr of document.querySelectorAll('#d35t tr[data-i]')) {
      if (!tr.querySelector('.d35c').checked) continue;
      const o = Object.assign({}, ds[+tr.dataset.i]),
        m = tr.querySelector('.d35m');
      if (m) {
        o.code = m.value.trim();
        o.ten = tr.querySelector('.d35n').value.trim();
        o.loai = tr.querySelector('.d35l').value;
        if (!o.code || !o.ten) return UI.toast('Dòng “' + (o.ten || o.code) + '” thiếu mã hoặc tên');
        if (chon.some(x => x.moi && x.code === o.code)) return UI.toast('Mã ' + o.code + ' dùng hai lần');
      }
      chon.push(o);
    }
    const k = { thue: v('d35thue'), hd: v('d35hd'), nhd: v('d35nhd'), dt: chon };
    KT.thue35();
    KT.hd35();
    let r;
    KT.motBuoc(() => {
      KT.snapshot();
      r = KT.dien35(k);
    }, true);
    KT.logAct('Điền từ diễn giải: ' + r.thue + ' thuế suất, ' + r.hd + ' hóa đơn, ' + r.dt + ' đối tượng', r.thue + r.hd + r.dt, true);
    KT.touch(true);
    UI.closeModal();
    UI.render();
    UI.toast(
      'Đã điền ' +
        [r.dt && r.dt + ' dòng đối tượng', r.hd && r.hd + ' dòng hóa đơn', r.thue && r.thue + ' dòng thuế suất'].filter(Boolean).join(', '),
    );
  };
  const theDien = () => {
    const d = demDien(),
      n = d.dt.length,
      m = d.hd.length + d.thue.length;
    if (!n && !m) return '';
    const t = [
      n &&
        n +
          ' đối tượng (' +
          d.dt
            .slice(0, 3)
            .map(o => o.ten)
            .join(', ') +
          (n > 3 ? '…' : '') +
          ')',
      d.hd.length && 'số hóa đơn cho ' + d.hd.length + ' dòng',
      d.thue.length && 'thuế suất cho ' + d.thue.length + ' dòng',
    ]
      .filter(Boolean)
      .join(', ');
    return (
      '<div class="card the35"><div><b>Điền một lần từ diễn giải</b><p>Đọc được ' +
      E(t) +
      '.</p></div><button class="btn pri" data-a="dien35">Xem và điền</button></div>'
    );
  };
  const chen = (id, tim, sau) => {
    const r = UI.routes[id],
      g = r && r.fn;
    if (!g) return;
    r.fn = function () {
      const h = g.apply(this, arguments);
      if (id === 'dm' && !/^dm(_dt)?$/.test(UI.at)) return h;
      let t = '';
      try {
        t = theDien();
      } catch (e) {
        console.error(e);
      }
      if (!t) return h;
      const i = h.indexOf(tim);
      return i < 0 ? h + t : h.slice(0, i + (sau ? tim.length : 0)) + t + h.slice(i + (sau ? tim.length : 0));
    };
  };
  chen('chk', '<div class="tabs');
  ['dm', 'kh', 'hoadon'].forEach(k => chen(k, '<div class="card'));
  {
    const r = UI.routes.chot34,
      g = r.fn;
    r.fn = function () {
      const h = g.apply(this, arguments),
        t = theDien();
      return t ? h.replace('<ol class="b34">', t + '<ol class="b34">') : h;
    };
  }

  /* ================= 5. IN SỔ: TỰ CHỌN SỔ CÓ SỐ LIỆU ================= */
  let nhoIn = {};
  const pc = () => (UI.printSel(), UI.sub.pc),
    coSL = it => {
      if (nhoIn.v !== KT.version || nhoIn.S !== S() || nhoIn.p !== UI.P().from + UI.P().to + pc().tk + pc().dt + pc().vt + !!pc().ca)
        nhoIn = { v: KT.version, S: S(), p: UI.P().from + UI.P().to + pc().tk + pc().dt + pc().vt + !!pc().ca, m: {} };
      if (nhoIn.m[it.id] === undefined)
        nhoIn.m[it.id] = !UI.printEmpty(it) && (it.g !== 'bc' || S().journal.length + S().opening.length > 0);
      return nhoIn.m[it.id];
    };
  /** sổ và báo cáo có số liệu trong kỳ thì chọn sẵn; người dùng đã tự chọn, bỏ chọn mục nào thì giữ nguyên đến khi đổi kỳ */
  const tuChon = () => {
    const o = pc(),
      k = UI.P().from + '|' + UI.P().to;
    if (o.ky35 !== k) {
      o.ky35 = k;
      o.tay35 = {};
    }
    UI.printCat()
      .filter(x => x.g === 'so' || x.g === 'bc')
      .forEach(x => {
        o.sel[x.id] = x.id in o.tay35 ? o.tay35[x.id] : coSL(x);
      });
  };
  {
    const r = UI.routes.in,
      g = r.fn;
    r.fn = function () {
      tuChon();
      const z = UI.zipCard;
      UI.zipCard = null;
      let h;
      try {
        h = g.apply(this, arguments);
      } finally {
        UI.zipCard = z;
      }
      const o = pc(),
        cat = UI.printCat(),
        d = document.createElement('div');
      d.innerHTML = h;
      d.querySelectorAll('.tabs [data-a=pcg]').forEach(b => {
        const L = cat.filter(x => x.g === b.dataset.k),
          n = L.filter(x => o.sel[x.id]).length,
          m = b.querySelector('.muted');
        if (m) m.textContent = '(' + (n ? n + '/' : '') + L.length + ')';
      });
      const tb = d.querySelector('table.t tbody');
      if (tb) {
        const R = [...tb.children],
          cua = tr => cat.find(x => x.id === (tr.querySelector('[data-c=pcsel]') || { dataset: {} }).dataset.k),
          co = R.filter(tr => {
            const x = cua(tr);
            return !x || x.g === 'th' || coSL(x);
          }),
          kh = R.filter(tr => !co.includes(tr));
        kh.forEach(tr => {
          tr.classList.add('mo35');
          const c = tr.children[3];
          if (c) c.innerHTML = '<span class="pill">Không phát sinh trong kỳ</span>';
        });
        if (kh.length && co.length) {
          const t = document.createElement('tr');
          t.className = 'nhom35';
          t.innerHTML = '<td colspan="5">Không phát sinh trong kỳ, không in (' + kh.length + ')</td>';
          tb.append(t, ...kh);
        }
      }
      const go = d.querySelector('[data-a=pcsaveall]');
      if (go) {
        const b = document.createElement('button');
        b.className = 'btn pri';
        b.dataset.a = 'in35sel';
        const n = cat.filter(x => o.sel[x.id]).length;
        b.textContent = 'In ' + n + ' mục đã chọn';
        b.disabled = !n;
        go.classList.remove('pri');
        go.after(b);
      }
      return (
        d.innerHTML +
        (z
          ? '<details class="card zip35"' +
            (UI.sub.zip35 ? ' open' : '') +
            '><summary data-a="zip35">Tải cả năm theo từng tháng, quý (file ZIP)</summary>' +
            z() +
            '</details>'
          : '')
      );
    };
  }
  UI.act.zip35 = el => {
    const d = el.parentElement;
    d.open = UI.sub.zip35 = !d.open;
  };
  {
    UI.chg.pcsel.boc((tiep, el) => {
      const o = pc();
      (o.tay35 = o.tay35 || {})[el.dataset.k] = el.checked;
      tiep(el);
    });
    UI.act.pcall.boc((tiep, el) => {
      const o = pc();
      o.tay35 = o.tay35 || {};
      UI.printCat()
        .filter(x => x.g === o.g)
        .forEach(x => {
          o.tay35[x.id] = el.dataset.k === '1';
        });
      tiep(el);
    });
    UI.act.pcmin = () => {
      const o = pc();
      o.tay35 = {};
      if (o.g === 'so' || o.g === 'bc') {
        UI.render();
        UI.toast('Đã chọn các mục có số liệu trong kỳ');
        return;
      }
      UI.printCat()
        .filter(x => x.g === o.g)
        .forEach(x => {
          o.sel[x.id] = coSL(x);
        });
      UI.render();
      UI.toast('Đã chọn các mục có số liệu trong kỳ');
    };
  }
  UI.act.in35sel = () => {
    const L = UI.printPick(),
      h = L.map(x => {
        try {
          return trang1(x.fn());
        } catch (e) {
          console.error(e);
          return '';
        }
      }).join('');
    if (!h) return;
    UI.preview(L.length + ' mục đã chọn', h, { name: 'in_' + UI.P().to, land: false });
    UI.printHtml(UI.vp.h);
  };

  /* ================= 6. IN NHIỀU CHỨNG TỪ MỘT LẦN ================= */
  const mc = () => (UI.sub.mc = Object.assign({ q: '', k: 'all', chon: {} }, UI.sub.mc)),
    KIEU = [
      ['all', 'Tất cả'],
      ['thu', 'Phiếu thu'],
      ['chi', 'Phiếu chi'],
      ['nhap', 'Nhập kho'],
      ['xuat', 'Xuất kho'],
      ['chung', 'Khác'],
    ],
    idV = v => v.key + '|' + v.date;
  const dsV = () => {
    const o = mc(),
      p = UI.P(),
      q = KT.imp.norm(o.q);
    return KT.compute()
      .vouchers.filter(
        v =>
          v.key &&
          v.date >= p.from &&
          v.date <= p.to &&
          (o.k === 'all' || UI.voucherKind(v) === o.k) &&
          (!q || KT.imp.norm(v.key + ' ' + v.lines.map(l => l.dg).join(' ')).includes(q)),
      )
      .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.key < b.key ? -1 : 1));
  };
  /** ghép nhiều phiếu thành một bản in, mỗi phiếu một trang; khổ giấy do phần dàn trang lo */
  const ghepV = vs => vs.map(v => trang1(UI.voucherHtml(v, UI.voucherKind(v)))).join('');
  UI.routes.mauct.fn = () => {
    const o = mc(),
      vs = dsV(),
      L = KT.compute(),
      p = UI.P(),
      tat = L.vouchers.filter(v => v.key && v.date >= p.from && v.date <= p.to),
      dem = k => (k === 'all' ? tat.length : tat.filter(v => UI.voucherKind(v) === k).length),
      chon = vs.filter(v => o.chon[idV(v)]),
      n = chon.length || vs.length;
    return (
      '<div class="ph"><div><h1>In mẫu chứng từ</h1><div class="sub">Phiếu thu 01-TT, phiếu chi 02-TT, phiếu nhập 01-VT, phiếu xuất 02-VT và chứng từ kế toán chung, lấy từ Sổ PS để ký và lưu. Thông tư 99/2025 cho phép tự thiết kế chứng từ miễn đủ nội dung bắt buộc theo Luật Kế toán. Hóa đơn điện tử lập trên phần mềm hóa đơn, không in từ đây.</div></div></div>' +
      '<div class="card flat"><div class="loc35 trong"><div class="tabs">' +
      KIEU.map(
        t =>
          '<button class="' +
          (o.k === t[0] ? 'on' : '') +
          '" data-a="mctab" data-k="' +
          t[0] +
          '">' +
          t[1] +
          ' <span class="muted">' +
          dem(t[0]) +
          '</span></button>',
      ).join('') +
      '</div><input data-i="mcq" type="search" id="mcq" placeholder="Tìm số chứng từ, diễn giải" value="' +
      E(o.q) +
      '"><span class="sp"></span>' +
      UI.chonKho40() +
      '<button class="btn" data-a="mc35xem"' +
      (n ? '' : ' disabled') +
      '>Xem trước</button><button class="btn pri" data-a="mc35in"' +
      (n ? '' : ' disabled') +
      '>In ' +
      (chon.length ? n + ' chứng từ đã chọn' : 'cả ' + n + ' chứng từ') +
      '</button></div>' +
      '<div class="tw cao35"><table class="t"><thead><tr><th style="width:34px"><input type="checkbox" data-c="mc35all" aria-label="Chọn tất cả"' +
      (vs.length && chon.length === vs.length ? ' checked' : '') +
      '></th><th>Ngày</th><th>Số CT</th><th>Loại mẫu</th><th>Diễn giải</th><th class="r">Số tiền</th><th></th></tr></thead><tbody>' +
      (vs
        .slice(0, 500)
        .map(v => {
          const k = UI.voucherKind(v),
            F1 = UI.VFORMS[k],
            id = idV(v);
          return (
            '<tr><td><input type="checkbox" data-c="mc35c" data-id="' +
            E(id) +
            '"' +
            (o.chon[id] ? ' checked' : '') +
            ' aria-label="Chọn ' +
            E(v.key) +
            '"></td><td class="nw">' +
            D.fmt(v.date) +
            '</td><td class="nw">' +
            E(v.key) +
            '</td><td class="nw">' +
            (F1[0] ? '<span class="pill">' + F1[0] + '</span> ' : '') +
            E(F1[1].charAt(0) + F1[1].slice(1).toLowerCase()) +
            '</td><td>' +
            E(v.lines[0].dg) +
            '</td><td class="r nw">' +
            F(v.total) +
            '</td><td class="r"><button class="btn sm" data-a="vprint" data-k="' +
            E(v.key) +
            '" data-d="' +
            v.date +
            '">Xem</button></td></tr>'
          );
        })
        .join('') || '<tr><td colspan="7" class="trong35">Không có chứng từ nào trong kỳ này. Đổi kỳ ở thanh trên.</td></tr>') +
      '</tbody></table></div>' +
      (vs.length > 500
        ? '<p class="muted small" style="padding:8px 14px">Bảng hiện 500 chứng từ đầu, bản in gồm cả ' + vs.length + '.</p>'
        : '') +
      '</div>'
    );
  };
  UI.chg.mc35c = el => {
    mc().chon[el.dataset.id] = el.checked;
    UI.render();
  };
  UI.chg.mc35all = el => {
    const o = mc();
    dsV().forEach(v => {
      o.chon[idV(v)] = el.checked;
    });
    UI.render();
  };
  const inV = in1 => {
    const o = mc(),
      vs = dsV(),
      c = vs.filter(v => o.chon[idV(v)]),
      L = c.length ? c : vs;
    if (!L.length) return;
    UI.preview(L.length + ' chứng từ', ghepV(L), { name: 'chung-tu_' + UI.P().to });
    if (in1) UI.printHtml(UI.vp.h);
  };
  UI.act.mc35xem = () => inV(false);
  UI.act.mc35in = () => inV(true);
  UI.act.mc35mo = () => {
    UI.sub.mc = null;
    UI.go('mauct');
  };

  /* ================= 7. SOẠN, IN GIẤY TỜ NỘI BỘ HÀNG LOẠT ================= */
  /** giấy nội bộ còn thiếu của chứng từ trong kỳ, gom theo loại: { mau, t, ds: [{ r, gt }] }; P là phiếu thu, chi, nhập, xuất */
  const giayThieu = () => {
    const [a, b] = UI.kyGiay31 ? UI.kyGiay31(+UI.P().to.slice(0, 4)) : [UI.P().from, UI.P().to],
      m = new Map();
    KT.gt.tom(a, b).ds.forEach(r =>
      r.thieu.forEach(k => {
        const w = KT.nguon(k.t);
        if (w.n === 'bn') return;
        const q = w.mau.find(x => MAU.M[x]) || (w.mau.includes('P') ? 'P' : '');
        if (!q || (q !== 'P' && HS.ds().some(h => h.tt !== 'huy' && h.ct === r.id && h.gt === k.t))) return;
        const o = m.get(q) || m.set(q, { mau: q, t: q === 'P' ? 'Phiếu thu, chi, nhập, xuất' : MAU.M[q].t, ds: [] }).get(q);
        if (!o.ds.some(x => x.r.id === r.id)) o.ds.push({ r, gt: k.t });
      }),
    );
    return [...m.values()].sort((x, y) => y.ds.length - x.ds.length);
  };
  let loat = [];
  UI.act.loat35 = () => {
    loat = giayThieu();
    if (!loat.length) {
      UI.toast('Không còn giấy nội bộ nào soạn được từ dữ liệu trong kỳ');
      return;
    }
    UI.modal(
      'Soạn và in giấy nội bộ còn thiếu',
      '<p class="muted">Mỗi tờ được cấp số, ghi ngày lập là hôm nay, điền sẵn từ chứng từ và vào Sổ quản lý giấy tờ với tình trạng chờ ký. Chỉ chọn việc có thật; giấy lập sau ngày phát sinh thì ghi rõ là lập bổ sung.</p>' +
        loat
          .map(
            (o, i) =>
              '<label class="chk25"><input type="checkbox" class="l35c" data-i="' +
              i +
              '"' +
              (o.mau === 'P' ? ' checked' : '') +
              '> ' +
              E(o.t) +
              ' <b>' +
              o.ds.length +
              '</b> <span class="muted small">' +
              E(
                o.ds
                  .slice(0, 3)
                  .map(x => x.r.key)
                  .join(', '),
              ) +
              (o.ds.length > 3 ? '…' : '') +
              '</span></label>',
          )
          .join(''),
      '<button class="btn" data-a="close">Hủy</button><button class="btn pri" data-a="loat35ok">Soạn và in</button>',
    );
  };
  UI.act.loat35ok = () => {
    const ch = [...document.querySelectorAll('.l35c:checked')].map(x => loat[+x.dataset.i]);
    if (!ch.length) {
      UI.toast('Chưa chọn loại nào');
      return;
    }
    const V = new Map(KT.compute().vouchers.map(v => [idV(v), v])),
      tr = [];
    let n = 0;
    UI.closeModal();
    KT.motBuoc(() => {
      KT.snapshot();
      ch.forEach(o =>
        o.ds.forEach(x => {
          if (o.mau === 'P') {
            const v = V.get(x.r.id);
            if (v) {
              tr.push(UI.voucherHtml(v, UI.voucherKind(v)));
              n++;
            }
            return;
          }
          const h = HS.them({ mau: o.mau, x: UI.duMau(o.mau, x.r.id), lap: D.today(), gt: x.gt, ct: x.r.id });
          HS.doi(h, 'choky');
          tr.push(HS.html(h));
          n++;
        }),
      );
    }, true);
    KT.touch(true);
    UI.render();
    UI.preview(n + ' tờ giấy nội bộ', tr.map(trang1).join(''), { name: 'giay-noi-bo' });
    UI.printHtml(UI.vp.h);
  };
  UI.act.trong35 = () => {
    const g = {};
    Object.keys(MAU.M).forEach(k => (g[MAU.M[k].nhom || 'Khác'] = g[MAU.M[k].nhom || 'Khác'] || []).push(k));
    UI.modal(
      'In nhiều mẫu trống',
      '<div class="ds35">' +
        Object.keys(g)
          .map(
            t =>
              '<div><h3>' +
              E(t) +
              '</h3>' +
              g[t]
                .map(
                  k =>
                    '<label class="chk25"><input type="checkbox" class="t35c" value="' +
                    k +
                    '"> ' +
                    E(MAU.M[k].t) +
                    (MAU.M[k].so ? ' <span class="muted small">' + MAU.M[k].so + '</span>' : '') +
                    '</label>',
                )
                .join('') +
              '</div>',
          )
          .join('') +
        '</div>',
      '<button class="btn" data-a="close">Hủy</button><button class="btn pri" data-a="trong35ok">In các mẫu đã chọn</button>',
      true,
    );
  };
  UI.act.trong35ok = () => {
    const L = [...document.querySelectorAll('.t35c:checked')].map(x => x.value);
    if (!L.length) {
      UI.toast('Chưa chọn mẫu nào');
      return;
    }
    UI.preview(L.length + ' mẫu trống', L.map(k => trang1(MAU.html(k, {}))).join(''), { name: 'mau-trong' });
    UI.printHtml(UI.vp.h);
  };
  {
    const r = UI.routes.giayto26,
      g = r.fn;
    r.fn = function () {
      const h = g.apply(this, arguments),
        n = b => '<div class="hang35">' + b + '</div>',
        t = /class="on"[^>]*data-k="(\w+)"/.exec(h),
        k = t && t[1];
      const nut =
        k === 'thieu'
          ? '<button class="btn pri" data-a="loat35">Soạn và in giấy nội bộ còn thiếu</button><button class="btn" data-a="mc35mo">In phiếu thu, chi, nhập, xuất</button>'
          : k === 'mau'
            ? '<button class="btn pri" data-a="trong35">In nhiều mẫu trống</button><button class="btn" data-a="loat35">Soạn và in giấy còn thiếu</button>'
            : k === 'so' && HS.ds().length
              ? '<button class="btn" data-a="so35in">In các tờ đang lọc</button>'
              : '';
      if (!nut) return h;
      const i = h.indexOf('</div>', h.indexOf('class="tabs"')) + 6;
      return h.slice(0, i) + n(nut) + h.slice(i);
    };
  }
  UI.act.so35in = () => {
    const ids = [...document.querySelectorAll('#page [data-a=hsmo]')].map(b => b.dataset.id),
      L = ids.map(HS.tim).filter(r => r && r.mau && r.tt !== 'huy');
    if (!L.length) {
      UI.toast('Các tờ đang lọc đều là giấy bên ngoài, không in từ đây');
      return;
    }
    UI.preview(L.length + ' tờ', L.map(r => trang1(HS.html(r))).join(''), { name: 'giay-to' });
    UI.printHtml(UI.vp.h);
  };
  /* chứng từ lương: in cả bộ của tháng */
  {
    const r = UI.routes.chungtuluong,
      g = r.fn;
    r.fn = function () {
      const h = g.apply(this, arguments),
        co = KT.hr.bang(UI.P().to.slice(0, 7)).rows.length;
      return co
        ? h.replace(
            /(<div class="ph">[^]*?<\/div><\/div>)/,
            '$1<div class="hang35"><button class="btn pri" data-a="luong35">In cả bộ chứng từ lương tháng này</button></div>',
          )
        : h;
    };
  }
  UI.act.luong35 = () => {
    const ym = UI.P().to.slice(0, 7),
      L = Object.keys(UI.html6.DOC)
        .map(k => {
          try {
            return UI.html6.doc(k, ym);
          } catch (e) {
            return '';
          }
        })
        .filter(h => h && !/Không có (dữ liệu|phát sinh)/.test(h));
    try {
      L.push(UI.html6.slips(ym));
    } catch (e) {
      console.error(e);
    }
    UI.preview('Bộ chứng từ lương tháng ' + ym.slice(5) + '/' + ym.slice(0, 4), L.map(trang1).join(''), {
      name: 'luong_' + ym,
      land: true,
    });
    UI.printHtml(UI.vp.h, true);
  };
  {
    const r = UI.routes.ctu,
      g = r.fn;
    r.fn = function () {
      return g
        .apply(this, arguments)
        .replace(/(<button[^>]*>Xuất sổ đăng ký \(Excel\)<\/button>)/, '$1<button class="btn" data-a="mc35mo">In phiếu hàng loạt</button>');
    };
  }

  /* ================= 8. NGƯỜI KÝ ================= */
  const bao = () => {
    const t = KY.trung();
    if (!t.muc) return '';
    const c = { cam: 'bad', hoi: 'warn', canh: 'warn', nhac: 'info' }[t.muc];
    return (
      '<div class="notice ' +
      c +
      ' ky35"><b>' +
      { cam: 'Không được phép. ', hoi: 'Chưa rõ có được phép không. ', canh: 'Được phép, cần bù bằng kiểm soát. ', nhac: '' }[t.muc] +
      '</b>' +
      E(t.vi) +
      (t.tc
        ? '<div class="row"><label class="f">Số chứng chỉ kế toán trưởng của giám đốc<input data-c="kyten" data-k="ccKtt" value=""></label></div>'
        : '') +
      (t.muc === 'canh'
        ? '<div class="row"><label class="f">Số quyết định phân công kiêm nhiệm<input data-c="kyten" data-k="qdKiem" value="' +
          E(S().company.qdKiem || '') +
          '" placeholder="01/QĐ-2026"></label><button class="btn" data-a="mauin" data-k="qd_kiem_nhiem">Soạn quyết định</button></div>'
        : t.muc === 'hoi' && UI.at !== 'aiky'
          ? ' <button class="btn sm" data-a="go" data-id="aiky">Chọn loại hình</button>'
          : '') +
      '</div>'
    );
  };
  /* luật không cho thì không lưu tên trùng, trả lại tên cũ và nói lý do */
  const kiemKy = (k, v, luu) => {
    const c = Object.assign({}, S().company, { [k]: v }),
      t = KY.trung(c);
    if (t.muc === 'cam' && /^(giamDoc|ktt|nguoiLap|thuQuy)$/.test(k) && v) {
      UI.modal(
        'Không lưu được tên này',
        '<p>' +
          E(t.vi) +
          '</p><p>Cách làm: ghi tên người khác ở vị trí đó, thuê dịch vụ kế toán, hoặc để trống để người được phân công tự ghi tên khi ký.</p><p class="muted small">Căn cứ: Luật Kế toán 2015 Điều 13 khoản 7, Điều 52 khoản 4; Nghị định 174/2016/NĐ-CP Điều 19.</p>',
        '<button class="btn pri" data-a="close">Đã hiểu</button>',
      );
      UI.render();
      return;
    }
    luu();
  };
  {
    UI.chg.kyten.boc((tiep, el) => kiemKy(el.dataset.k, el.value.trim(), () => tiep(el)));
    UI.chg.co.boc((tiep, el) => {
      if (/^(giamDoc|ktt|nguoiLap|thuQuy)$/.test(el.dataset.k || ''))
        kiemKy(el.dataset.k, el.value.trim(), () => {
          tiep();
          const t = KY.trung();
          if (/^(hoi|canh)$/.test(t.muc)) UI.render();
        });
      else tiep();
    });
    UI.chg.kykiem.boc((tiep, el) => {
      if (el.checked) {
        const gd = S().company.giamDoc || '?',
          t = KY.trung(Object.assign({}, S().company, { giamDoc: gd, ktt: gd, nguoiLap: gd, thuQuy: gd }));
        if (t.muc === 'cam') {
          el.checked = false;
          UI.modal(
            'Công ty này không được để một người kiêm hết',
            '<p>' + E(t.vi) + '</p>',
            '<button class="btn pri" data-a="close">Đã hiểu</button>',
          );
          return;
        }
      }
      tiep(el);
    });
  }
  {
    const r = UI.routes.aiky,
      g = r.fn;
    r.fn = function () {
      const h = g.apply(this, arguments),
        i = h.indexOf('<h2 class="t25">Từng chứng từ'),
        q =
          '<h2 class="t25">Quốc hiệu, tiêu ngữ</h2><div class="card flat"><div class="tw"><table class="t doc26"><thead><tr><th>Mức độ</th><th>Giấy tờ</th><th>Cách trình bày</th></tr></thead><tbody>' +
          KY.QH.map(x => '<tr><td><b>' + E(x[0]) + '</b></td><td>' + E(x[1]) + '</td><td>' + E(x[2]) + '</td></tr>').join('') +
          '</tbody></table></div></div><label class="chk25"><input type="checkbox" data-c="qh35"' +
          (S().company.quocHieu === 'tat' ? '' : ' checked') +
          '> In quốc hiệu, tiêu ngữ trên hợp đồng, quyết định, biên bản của công ty</label>';
      return h.slice(0, i) + bao() + q + h.slice(i);
    };
  }
  UI.chg.qh35 = el => {
    KT.snapshot();
    S().company.quocHieu = el.checked ? '' : 'tat';
    KT.touch(true);
    UI.render();
  };
  {
    const r = UI.routes.ht,
      g = r.fn;
    r.fn = function () {
      const h = g.apply(this, arguments),
        b = bao();
      if (!b || !h.includes('Người ký trên chứng từ, sổ sách</h2>')) return h;
      return h.replace(/(Người ký trên chứng từ, sổ sách<\/h2><p[^>]*>[^]*?<\/p>)/, '$1' + b.replace(/\$/g, '$$$$'));
    };
  }
  /* xem trước, in: nhắc ngay trên bản in khi tên giám đốc nằm ở vị trí luật không cho hoặc ở ba vị trí trở lên */
  UI.truocXem.push((t, h, o) => {
    const k = KY.trung(),
      ten = E(S().company.giamDoc || '');
    if (/^(cam|canh|hoi)$/.test(k.muc) && ten && String(h).split(ten).length > 3) o.note = (o.note || '') + ' <b>Chữ ký:</b> ' + E(k.vi);
  });

  /* ================= 9. CHỖ LỆCH CỦA GIẤY ĐANG MỞ ================= */
  const LECH = new Map();
  let soLech = 0; // mỗi khung đang hiện: các chỗ lệch và cách mở lại đúng tờ giấy đó sau khi xử lý
  const oNhap = (q, i) => {
    const n = q.nhap,
      k = n.kh,
      o1 = (id, t, v) =>
        '<label class="f">' +
        t +
        '<input class="num" inputmode="numeric" size="12" data-n36="' +
        id +
        '" value="' +
        (num(v) ? f(num(v)) : '') +
        '"></label>';
    return (
      '<div class="row n36" data-i="' +
      i +
      '">' +
      o1('tong', 'Tổng lương', k.tong) +
      o1('bh', 'Bảo hiểm trừ lương', k.bh) +
      o1('tncn', 'Thuế TNCN', k.tncn) +
      '<button class="btn sm pri" data-a="nhap36" data-i="' +
      i +
      '">Điền vào bảng</button></div>'
    );
  };
  UI.lech36 = (ds, mo) => {
    if (!ds.length) return '';
    const id = String(++soLech);
    LECH.set(id, { ds, mo });
    LECH.delete(String(soLech - 20));
    return (
      '<div class="lech36" data-l="' +
      id +
      '">' +
      ds
        .map(
          (q, i) =>
            '<div class="' +
            q.muc +
            '"><span>' +
            E(q.vi) +
            '</span>' +
            q.xu
              .map(
                (x, j) =>
                  '<button class="btn sm' +
                  (q.muc === 'canh' && !j ? ' pri' : '') +
                  '" data-a="xl36" data-i="' +
                  i +
                  '" data-j="' +
                  j +
                  '">' +
                  E(x[0]) +
                  '</button>',
              )
              .join('') +
            (q.nhap ? oNhap(q, i) : '') +
            '</div>',
        )
        .join('') +
      '</div>'
    );
  };
  const khung = el => LECH.get(el.closest('.lech36').dataset.l),
    suaLai = (k, g) => {
      UI.closeModal();
      KT.motBuoc(() => {
        KT.snapshot();
        g();
      }, true);
      KT.touch(true);
      UI.render();
      if (k.mo) k.mo();
    };
  UI.act.xl36 = el => {
    const k = khung(el),
      x = k.ds[+el.dataset.i].xu[+el.dataset.j];
    if (x[2] === 'mo') {
      UI.closeModal();
      UI.henMo(k.mo);
      x[1]();
    } else suaLai(k, x[1]);
  };
  UI.act.nhap36 = el => {
    const k = khung(el),
      n = k.ds[+el.dataset.i].nhap,
      v = Object.fromEntries([...el.closest('.n36').querySelectorAll('[data-n36]')].map(i => [i.dataset.n36, num(i.value)])),
      con = v.tong - v.bh - v.tncn;
    if (Math.abs(con - n.tra) >= 1) {
      UI.toast('Tổng lương trừ bảo hiểm, thuế còn ' + F(con) + ', chưa khớp số đã trả ' + F(n.tra));
      return;
    }
    suaLai(k, () => {
      const T = KT.lg.truoc();
      (T[n.ym] = T[n.ym] || {})[KT.imp.norm(n.ten)] = v;
    });
  };
  /** chỗ lệch của một chứng từ trong ngăn bên phải Sổ PS */
  UI.lechCT36 = id => {
    const i = id.lastIndexOf('|'),
      r = i > 0 && KT.rep.dangKy(id.slice(i + 1), id.slice(i + 1)).rows.find(x => x.id === id);
    return r && !r.auto ? UI.lech36(KT.du.xet(MAU.tu(r)).filter(x => x.muc === 'canh')) : '';
  };
  UI.moCT = ct => {
    UI.locPs(ct);
    UI.go('ps');
  };

  /* ================= 10. BÚT TOÁN THỪA, ĐI VÒNG ================= */
  const TH = KT.thua,
    NHAN = {
      U01: 'Đi vòng',
      U02: 'Có thể ghi hai lần',
      U03: 'Có thể ghi hai lần',
      U04: 'Triệt tiêu',
      U05: 'Dòng tổng',
      U06: 'Chưa chia khoản',
    },
    nhanThua = g => '<span class="pill ' + (g.sev === 'warn' ? 'warn' : '') + '">' + NHAN[g.ma] + '</span>';
  /** trong ngăn bên phải Sổ PS: dòng đang chọn có thừa, đi vòng không */
  UI.thuaCua = j => {
    const g = TH.cua(j.id);
    return g
      ? '<div class="don38n">' +
          nhanThua(g) +
          '<br>' +
          E(g.msg) +
          '<div class="row"><button class="btn sm pri" data-a="thuaxem" data-k="' +
          E(g.key) +
          '">Xem và điều chỉnh</button></div></div>'
      : '';
  };
  UI.chipThua = () => {
    const n = TH.ds().length;
    return n
      ? '<button class="lk" data-a="thuads" title="Bút toán đi vòng, ghi hai lần, triệt tiêu, dòng tổng, nộp gộp chưa chia">' +
          n +
          ' chỗ thừa</button>'
      : '';
  };
  UI.act.thuads = () => {
    const L = TH.ds(),
      gop = L.filter(g => g.ma === 'U01').length;
    UI.modal(
      'Soát bút toán thừa',
      L.length
        ? '<p class="muted">Phần mềm chỉ đề xuất. Mỗi mục xem được sổ trước và sau khi điều chỉnh, sửa xong hoàn tác được.</p>' +
            L.map(
              g =>
                '<div class="notice" style="margin-bottom:8px"><div class="row"><div style="flex:1">' +
                nhanThua(g) +
                ' ' +
                D.fmt(D.parse(g.dong[0].ng)) +
                '<br>' +
                E(g.msg) +
                '</div><button class="btn sm pri" data-a="thuaxem" data-k="' +
                E(g.key) +
                '" data-ds="1">Xem và điều chỉnh</button></div></div>',
            ).join('')
        : '<div class="notice">Không thấy bút toán đi vòng, ghi hai lần, triệt tiêu nhau, dòng tổng nhập lẫn dòng chi tiết, hay khoản nộp gộp chưa chia.</div>',
      '<button class="btn" data-a="close">Đóng</button>' +
        (gop > 1 ? '<button class="btn pri" data-a="thuagop">Gộp cả ' + gop + ' chỗ đi vòng</button>' : ''),
      true,
    );
  };
  const suaThua = (viec, n, fn) => {
    let loi = '';
    KT.motBuoc(() => {
      loi = fn();
      KT.version++;
      KT._cache = null;
    }, true);
    if (!loi) KT.logAct(viec, n, true);
    KT.touch(true);
    return loi;
  };
  UI.act.thuagop = () => {
    let n = 0,
      loi = '';
    const L = TH.ds().filter(g => g.ma === 'U01');
    suaThua('Gộp ' + L.length + ' chỗ bút toán đi vòng', L.length, () => {
      L.forEach(g => {
        const r = TH.ghi(g, { cach: 'gop' });
        r ? (loi = r) : n++;
      });
    });
    UI.closeModal();
    UI.render();
    UI.toast('Đã gộp ' + n + ' chỗ, số dư các tài khoản không đổi' + (loi ? '. ' + loi : '') + '.');
  };
  let dangXem = null;
  const bangDong = (L, moc) =>
    '<div class="tw"><table class="t doc26"><thead><tr><th>Số CT</th><th>Ngày</th><th>Diễn giải</th><th>Nợ</th><th>Có</th><th class="r">Số tiền</th></tr></thead><tbody>' +
    L.map(l => {
      const cu = moc.find(x => x.id && x.id === l.id),
        k = q => (cu && String(cu[q]) === String(l[q]) ? E(q === 'st' ? F(l[q]) : l[q]) : '<b>' + E(q === 'st' ? F(l[q]) : l[q]) + '</b>');
      return (
        '<tr><td class="nw">' +
        E(l.ct || '') +
        '</td><td class="nw">' +
        D.fmt(D.parse(l.ng)) +
        '</td><td>' +
        E(String(l.dg || '').slice(0, 160)) +
        '</td><td>' +
        k('no') +
        '</td><td>' +
        k('co') +
        '</td><td class="r nw">' +
        k('st') +
        '</td></tr>'
      );
    }).join('') +
    '</tbody></table></div>';
  const xemSau = () => {
    const { g, v } = dangXem,
      x = TH.xem(g, v);
    if (typeof x === 'string') return '<div class="notice">' + E(x) + '.</div>';
    if (v.cach === 'giu') return '<div class="notice">Giữ nguyên các dòng này và không nhắc lại.</div>';
    return (
      '<h4>Sau khi điều chỉnh</h4>' +
      (x.sau.length ? bangDong(x.sau, x.truoc) : '<p class="muted">Không còn dòng nào.</p>') +
      '<p>' +
      (x.doiDu.length
        ? 'Số dư thay đổi: ' +
          x.doiDu.map(d => 'TK ' + E(d[0]) + (d[1] > 0 ? ' tăng bên Nợ ' : ' tăng bên Có ') + F(Math.abs(d[1]))).join('; ') +
          '.'
        : '<span class="pill ok">Số dư mọi tài khoản không đổi</span>') +
      '</p>'
    );
  };
  UI.act.thuaxem = el => {
    const g = TH.ds().find(x => x.key === el.dataset.k);
    if (!g) return UI.toast('Mục này đã được xử lý');
    dangXem = { g, v: TH.macDinh(g), ds: !!el.dataset.ds };
    const o = x =>
      '<label class="f">' +
      E(x.label) +
      (x.ty === 'sel'
        ? '<select data-c="thuav" data-k="' +
          x.k +
          '">' +
          x.opts.map(q => '<option value="' + q[0] + '"' + (q[0] === x.value ? ' selected' : '') + '>' + E(q[1]) + '</option>').join('') +
          '</select>'
        : '<input class="num" inputmode="numeric" size="12" data-c="thuav" data-k="' + x.k + '" value="' + E(x.value) + '">') +
      '</label>';
    UI.modal(
      TH.TEN[g.ma],
      '<p>' +
        E(g.msg) +
        '</p><p>' +
        E(g.vi) +
        '</p><h4>Đang ghi trong sổ</h4>' +
        bangDong(g.dong, g.dong) +
        '<div class="form" style="margin:14px 0">' +
        g.truong.map(o).join('') +
        '</div><div id="thuasau">' +
        xemSau() +
        '</div>',
      (dangXem.ds
        ? '<button class="btn" data-a="thuads">Quay lại danh sách</button>'
        : '<button class="btn" data-a="close">Để sau</button>') + '<button class="btn pri" data-a="thuaok">Điều chỉnh sổ</button>',
      true,
    );
  };
  UI.chg.thuav = el => {
    dangXem.v[el.dataset.k] = el.value;
    $('#thuasau').innerHTML = xemSau();
  };
  UI.act.thuaok = () => {
    const { g, v, ds } = dangXem,
      lk = S().lockedUntil;
    if (v.cach !== 'giu' && lk && g.dong.some(l => (D.parse(l.ng) || '') <= lk)) {
      UI.toast('Kỳ đến ' + D.fmt(lk) + ' đã khóa sổ. Mở khóa rồi điều chỉnh.');
      return;
    }
    const thu = TH.xem(g, v);
    if (typeof thu === 'string') return UI.toast(thu);
    const loi = suaThua((v.cach === 'giu' ? 'Giữ nguyên: ' : 'Điều chỉnh: ') + g.msg.slice(0, 160), g.dong.length, () => TH.ghi(g, v));
    UI.closeModal();
    UI.render();
    UI.toast(loi || (v.cach === 'giu' ? 'Đã giữ nguyên, không nhắc lại.' : 'Đã điều chỉnh sổ. Hoàn tác được ở thanh trên.'));
    if (ds && TH.ds().length) UI.act.thuads();
  };
})(window);
