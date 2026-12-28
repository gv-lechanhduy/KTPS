// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== VỐN ĐIỀU LỆ, GÓP VỐN – TỰ BỔ SUNG TIỀN MẶT ĐẦU KỲ – ĐƠN HÀNG DỞ DANG =====
   Vốn góp theo dõi trên TK 4111 chi tiết từng thành viên (đối tượng loại “Chủ sở hữu / cổ đông”).
   Luật Doanh nghiệp 2020: góp đủ trong 90 ngày kể từ ngày được cấp Giấy chứng nhận đăng ký doanh nghiệp; không góp đủ thì đăng ký điều chỉnh vốn điều lệ,
   tỷ lệ góp vốn trong 30 ngày kể từ ngày cuối cùng phải góp đủ. */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    E = KT.esc,
    S = () => KT.S,
    f = KT.f,
    num = KT.num;
  const A411 = () => (KT.acc.has('4111') ? '4111' : '411');
  const CSH = () => S().partners.filter(p => p.type === 'CSH');
  /** tình hình góp vốn: theo thành viên, chưa gắn thành viên, hạn góp */
  KT.capital = () => {
    const c = S().company || {},
      L = KT.compute(),
      by = new Map(),
      hist = [];
    let tot = 0,
      un = 0;
    const addTo = (pt, v) => {
      if (pt && CSH().some(p => p.code === pt)) by.set(pt, (by.get(pt) || 0) + v);
      else un += v;
      tot += v;
    };
    S().opening.forEach((o, oi) => {
      if (!String(o.tk).startsWith('411')) return;
      const v = num(o.co) - num(o.no);
      if (v) {
        addTo(o.dt, v);
        hist.push({ date: '', dg: 'Số dư đầu kỳ', pt: o.dt || '', v, oi });
      }
    });
    L.lines.forEach(l => {
      const cr = String(l.co).startsWith('4111'),
        dr = String(l.no).startsWith('4111');
      if (!cr && !dr) return;
      const pt = cr ? l.dc || l.pt : l.dn || l.pt,
        v = cr ? l.amt : -l.amt;
      addTo(pt, v);
      hist.push({ date: l.date, dg: l.dg, pt, v, id: l.id, ct: l.ct, cash: /^11/.test(cr ? l.no : l.co) });
    });
    const vdl = num(c.vonDieuLe),
      ngay = D.parse(c.ngayDangKy) || '',
      han = ngay ? D.addDays(ngay, 90) : '',
      dkHan = han ? D.addDays(han, 30) : '';
    const members = CSH().map(p => ({ code: p.code, name: p.name, ck: num(p.vonCK), gop: by.get(p.code) || 0 }));
    const nzs = x => (KT.imp && KT.imp.norm ? KT.imp.norm(String(x || '')) : String(x || '').toLowerCase());
    const miss = S()
      .journal.filter(
        l =>
          !l.tag &&
          /\b(gop von|von gop|gop them von)\b/.test(nzs(l.dg)) &&
          !String(l.co).startsWith('411') &&
          !String(l.no).startsWith('411') &&
          /^11/.test(String(l.no)),
      )
      .map(l => ({ id: l.id, ng: l.ng, dg: l.dg, st: num(l.st), no: l.no, co: l.co }));
    return {
      miss,
      vdl,
      ngay,
      han,
      dkHan,
      tot,
      un,
      members,
      hist,
      unLines: hist.filter(h => h.id && h.v > 0 && !CSH().some(p => p.code === h.pt)),
    };
  };
  const today = () => (KT.compute().last && KT.compute().last > D.today() ? KT.compute().last : D.today());

  /* ---- trang ---- */
  UI.route('vongop', 'Vốn điều lệ, góp vốn', 'Hệ thống', false, () => {
    const K = KT.capital(),
      thieu = K.vdl - K.tot,
      qh = K.han && today() > K.han && thieu > 0;
    const kp = (t, v, sub, cls) =>
      '<div class="kpi' +
      (cls ? ' ' + cls : '') +
      '"><div class="l">' +
      t +
      '</div><div class="v">' +
      v +
      '</div>' +
      (sub ? '<div class="muted small">' + sub + '</div>' : '') +
      '</div>';
    const st = m =>
      !m.ck
        ? '<span class="pill">chưa nhập cam kết</span>'
        : m.gop >= m.ck
          ? '<span class="pill ok">đã góp đủ</span>'
          : K.han && today() > K.han
            ? '<span class="pill bad">quá hạn, thiếu ' + f(m.ck - m.gop) + '</span>'
            : '<span class="pill warn">còn thiếu ' + f(m.ck - m.gop) + '</span>';
    const sumCK = K.members.reduce((s, m) => s + m.ck, 0);
    return (
      '<div class="ph"><div><h1>Vốn điều lệ, góp vốn</h1><div class="sub">Theo dõi vốn cam kết góp và vốn thực góp (TK 4111) của từng thành viên, cổ đông; nhắc hạn góp vốn 90 ngày và hạn đăng ký điều chỉnh.</div></div><span class="sp"></span><button class="btn" data-a="vgadd">+ Thành viên góp vốn</button>' +
      (KT.tpl('gop_von') ? '<button class="btn pri" data-a="tplpick" data-id="gop_von">Ghi phiếu góp vốn</button>' : '') +
      '</div>' +
      '<div class="card"><div class="form"><label class="f"><span>Vốn điều lệ (đồng)</span><input data-c="co" data-k="vonDieuLe" data-ty="n" value="' +
      f(K.vdl) +
      '"><small class="muted">Theo Giấy chứng nhận đăng ký doanh nghiệp</small></label><label class="f"><span>Ngày cấp Giấy chứng nhận</span><input data-c="co" data-k="ngayDangKy" data-ty="d" value="' +
      D.fmt(K.ngay) +
      '" placeholder="dd/mm/yyyy"><small class="muted">Hạn góp đủ vốn = ngày cấp + 90 ngày</small></label></div></div>' +
      '<div class="grid g4" style="margin:10px 0">' +
      kp('Vốn điều lệ', f(K.vdl)) +
      kp('Đã góp (TK ' + A411() + ')', f(K.tot), K.vdl ? Math.round((K.tot * 100) / K.vdl) + '% vốn điều lệ' : '') +
      kp(thieu >= 0 ? 'Còn phải góp' : 'Góp vượt vốn điều lệ', f(Math.abs(thieu)), '', qh ? 'bad' : thieu < 0 ? 'warn' : '') +
      kp(
        'Hạn góp đủ',
        K.han ? D.fmt(K.han) : '–',
        K.han ? 'Đăng ký điều chỉnh chậm nhất ' + D.fmt(K.dkHan) : 'Nhập ngày cấp Giấy chứng nhận',
      ) +
      '</div>' +
      (qh
        ? '<div class="notice bad small">Đã quá hạn góp vốn (' +
          D.fmt(K.han) +
          ') mà còn thiếu ' +
          f(thieu) +
          ' đ. Doanh nghiệp phải đăng ký điều chỉnh vốn điều lệ, tỷ lệ phần vốn góp bằng số vốn đã góp trong 30 ngày kể từ ngày hết hạn (chậm nhất ' +
          D.fmt(K.dkHan) +
          '); thành viên chưa góp đủ chịu trách nhiệm tương ứng phần đã cam kết với các nghĩa vụ phát sinh trước khi đăng ký thay đổi. Chậm đăng ký có thể bị xử phạt vi phạm hành chính.</div>'
        : thieu < 0 && K.vdl
          ? '<div class="notice warn small">Vốn đã góp lớn hơn vốn điều lệ ' +
            f(-thieu) +
            ' đ: nếu là tăng vốn thì phải đăng ký thay đổi vốn điều lệ với Phòng Đăng ký kinh doanh; nếu ghi nhầm thì sửa chứng từ.</div>'
          : '') +
      (K.miss.length
        ? '<div class="card" style="border-color:var(--warn)"><h2>Khoản “góp vốn” chưa ghi vào ' +
          A411() +
          '</h2><p class="muted small">Các dòng dưới đây có diễn giải góp vốn nhưng tiền chỉ chuyển từ quỹ sang tài khoản (Có 111…), nên vốn đã góp chưa được tính. Chọn thành viên rồi sửa: Có ' +
          A411() +
          ', gắn thành viên.</p><table class="t small"><tbody>' +
          K.miss
            .map(
              m =>
                '<tr><td class="nw">' +
                D.fmt(D.parse(m.ng) || '') +
                '</td><td>' +
                E(m.dg || '') +
                '</td><td>' +
                E(m.no) +
                ' / ' +
                E(m.co) +
                '</td><td class="r">' +
                f(m.st) +
                '</td><td><select data-c="vgmiss" data-id="' +
                E(m.id) +
                '"><option value="">Sửa thành góp vốn của…</option>' +
                K.members.map(x => '<option value="' + E(x.code) + '">' + E(x.code) + ' ' + E(x.name) + '</option>').join('') +
                '<option value="+">+ Thành viên mới (theo diễn giải)</option></select></td></tr>',
            )
            .join('') +
          '</tbody></table></div>'
        : '') +
      (() => {
        const over = K.vdl > 0 && K.tot > K.vdl + 0.5,
          rem = K.members.filter(m => m.ck > m.gop + 0.5),
          unl = K.vdl > 0 && !K.members.length ? K.vdl - K.tot : 0;
        const dupOpen =
          S().opening.some(o => /^411/.test(String(o.tk)) && num(o.co) - num(o.no) > 0) &&
          S().journal.some(l => !l.tag && /^411/.test(String(l.co)) && D.parse(l.ng) && D.parse(l.ng) > (S().company.fyStart || ''));
        const rows =
          rem
            .map(
              m =>
                '<tr><td>' +
                E(m.code) +
                ' ' +
                E(m.name) +
                '</td><td class="r">' +
                f(m.ck - m.gop) +
                '</td><td><input id="vgd_' +
                E(m.code) +
                '" value="' +
                E(D.fmt(S().company.ngayDangKy || D.today())) +
                '" style="width:100px"></td><td><select id="vgt_' +
                E(m.code) +
                '"><option value="112">Tiền gửi 112</option><option value="111">Tiền mặt 111</option></select></td><td><button class="btn sm pri" data-a="vonghi" data-k="' +
                E(m.code) +
                '" data-v="' +
                Math.round(m.ck - m.gop) +
                '">Ghi vào Sổ PS</button></td></tr>',
            )
            .join('') +
          (unl > 0.5
            ? '<tr><td><i>Chưa gắn thành viên</i></td><td class="r">' +
              f(unl) +
              '</td><td><input id="vgd_" value="' +
              E(D.fmt(S().company.ngayDangKy || D.today())) +
              '" style="width:100px"></td><td><select id="vgt_"><option value="112">Tiền gửi 112</option><option value="111">Tiền mặt 111</option></select></td><td><button class="btn sm pri" data-a="vonghi" data-k="" data-v="' +
              Math.round(unl) +
              '">Ghi vào Sổ PS</button></td></tr>'
            : '');
        return (
          (over
            ? '<div class="notice bad small">Vốn đã ghi (' +
              f(K.tot) +
              ') lớn hơn vốn điều lệ (' +
              f(K.vdl) +
              '). Kiểm tra có bị ghi trùng không: cùng một khoản vừa nhập ở Số dư đầu kỳ vừa nhập chứng từ góp vốn.</div>'
            : '') +
          (dupOpen && !over
            ? '<div class="notice warn small">Vốn góp có cả số dư đầu kỳ và chứng từ góp vốn sau ngày đầu kỳ. Đầu kỳ là vốn đã có từ trước, chứng từ là phần góp thêm; nếu cùng một khoản thì chỉ giữ một nơi.</div>'
            : '') +
          (!K.vdl && K.tot > 0
            ? '<div class="notice small">Sổ PS đã có vốn góp ' +
              f(K.tot) +
              ' nhưng chưa khai vốn điều lệ. <button class="btn sm" data-a="vonset" data-v="' +
              Math.round(K.tot) +
              '">Đặt vốn điều lệ = ' +
              f(K.tot) +
              '</button></div>'
            : '') +
          (rows
            ? '<div class="card"><h2>Vốn còn phải góp: ghi vào Sổ PS</h2><p class="muted small">Khai vốn ở trên, phần chưa có trong Sổ PS (kể cả số dư đầu kỳ) hiện ở đây. Bấm ghi để tạo chứng từ góp vốn (Nợ tiền / Có ' +
              A411() +
              ', gắn thành viên). Số tiền đã góp rồi không hiện lại nên không bị ghi trùng.</p><table class="t small"><thead><tr><th>Thành viên</th><th class="r">Còn phải góp</th><th>Ngày góp</th><th>Vào tài khoản</th><th></th></tr></thead><tbody>' +
              rows +
              '</tbody></table></div>'
            : '')
        );
      })() +
      '<div class="card"><h2>Thành viên, cổ đông</h2><table class="t"><thead><tr><th>Mã</th><th>Tên</th><th class="r">Vốn cam kết</th><th class="r">Tỷ lệ</th><th class="r">Đã góp</th><th>Tình trạng</th></tr></thead><tbody>' +
      K.members
        .map(
          m =>
            '<tr><td>' +
            E(m.code) +
            '</td><td><input data-c="vgname" data-k="' +
            E(m.code) +
            '" value="' +
            E(m.name) +
            '" style="width:min(260px,100%)">' +
            (K.members.length > 1
              ? ' <select data-c="vgmerge" data-k="' +
                E(m.code) +
                '" title="Gộp thành viên trùng: chuyển toàn bộ vốn góp sang thành viên chọn rồi xóa mã này"><option value="">Gộp vào…</option>' +
                K.members
                  .filter(x => x.code !== m.code)
                  .map(x => '<option value="' + E(x.code) + '">' + E(x.code) + ' ' + E(x.name) + '</option>')
                  .join('') +
                '</select>'
              : '') +
            '</td><td class="r"><input class="num" data-c="vgck" data-k="' +
            E(m.code) +
            '" value="' +
            f(m.ck) +
            '" style="width:130px"></td><td class="r">' +
            (sumCK ? Math.round((m.ck * 10000) / (K.vdl || sumCK)) / 100 + '%' : '') +
            '</td><td class="r">' +
            f(m.gop) +
            '</td><td>' +
            st(m) +
            '</td></tr>',
        )
        .join('') +
      (Math.round(K.un)
        ? '<tr><td>–</td><td><i>Chưa gắn thành viên</i><div class="muted small">Dòng Có ' +
          A411() +
          ' không có đối tượng; gắn mã thành viên ở cột Đối tượng của dòng PS hoặc nhận đề xuất ở Kiểm tra dữ liệu</div></td><td></td><td></td><td class="r">' +
          f(K.un) +
          '</td><td>' +
          (K.members.length
            ? '<select data-c="vgall" title="Gắn toàn bộ số chưa gắn vào một thành viên"><option value="">Gắn tất cả cho…</option>' +
              K.members.map(x => '<option value="' + E(x.code) + '">' + E(x.code) + ' ' + E(x.name) + '</option>').join('') +
              '</select>'
            : '') +
          '</td></tr>'
        : '') +
      (!K.members.length && !K.un
        ? '<tr><td colspan="6" class="muted">Chưa có thành viên. Bấm “+ Thành viên góp vốn” hoặc thêm đối tượng loại Chủ sở hữu ở Danh mục.</td></tr>'
        : '') +
      '</tbody><tfoot><tr class="sub"><td colspan="2">Cộng</td><td class="r">' +
      f(sumCK) +
      '</td><td></td><td class="r">' +
      f(K.tot) +
      '</td><td>' +
      (sumCK && K.vdl && Math.abs(sumCK - K.vdl) >= 1
        ? '<span class="pill warn">cam kết lệch vốn điều lệ ' + f(sumCK - K.vdl) + '</span>'
        : '') +
      '</td></tr></tfoot></table></div>' +
      '<div class="card"><h2>Lịch sử góp vốn, rút vốn</h2><table class="t small"><thead><tr><th>Ngày</th><th>Số CT</th><th>Diễn giải</th><th>Thành viên</th><th class="r">Số tiền</th><th></th></tr></thead><tbody>' +
      (K.hist
        .map(
          h =>
            '<tr><td class="nw">' +
            (h.date ? D.fmt(h.date) : 'Đầu kỳ') +
            '</td><td>' +
            E(h.ct || '') +
            '</td><td>' +
            E(h.dg || '') +
            (h.id && !h.cash && h.v > 0 ? ' <span class="pill info">góp bằng tài sản</span>' : '') +
            '</td><td>' +
            (K.members.length && (h.id || h.oi != null)
              ? '<select data-c="vgmem" ' +
                (h.id ? 'data-id="' + E(h.id) + '"' : 'data-oi="' + h.oi + '"') +
                '><option value="">–</option>' +
                K.members
                  .map(
                    x =>
                      '<option value="' +
                      E(x.code) +
                      '"' +
                      (x.code === h.pt ? ' selected' : '') +
                      '>' +
                      E(x.code) +
                      ' ' +
                      E(x.name) +
                      '</option>',
                  )
                  .join('') +
                '</select>'
              : E(h.pt || '–')) +
            '</td><td class="r">' +
            f(h.v) +
            '</td><td>' +
            (h.id
              ? '<button class="btn sm" data-a="chkgo" data-id="' + E(h.id) + '" data-ct="' + E(h.ct || '') + '">Mở dòng</button>'
              : '') +
            '</td></tr>',
        )
        .join('') || '<tr><td colspan="6" class="muted">Chưa có nghiệp vụ góp vốn.</td></tr>') +
      '</tbody></table>' +
      '<p class="muted small">Góp bằng tiền: Nợ 111/112 / Có ' +
      A411() +
      ' (chọn thành viên ở cột Đối tượng). Góp bằng tài sản: Nợ 211/152/156 / Có ' +
      A411() +
      ' theo giá các thành viên định giá. Thành viên công ty TNHH chỉ được góp bằng loại tài sản đã cam kết, trừ khi được đa số thành viên còn lại đồng ý.</p></div>'
    );
  });
  UI.act.vonghi = el => {
    const k = el.dataset.k || '',
      ng = (document.getElementById('vgd_' + k) || {}).value,
      tk = (document.getElementById('vgt_' + k) || {}).value || '112';
    const m = S().partners.find(p => p.code === k);
    KT.snapshot();
    const r = KT.vonGhiPS({ ng, st: el.dataset.v, pt: k, tk, dg: 'Góp vốn' + (m ? ' ' + m.name : '') });
    if (r.err) {
      UI.toast(r.err);
      return;
    }
    KT.logAct('Ghi góp vốn ' + r.ct + ' từ phần khai vốn', 1, true);
    KT.touch(true);
    UI.render();
    UI.toast('Đã ghi chứng từ ' + r.ct + ' vào Sổ PS. Nhớ bổ sung hồ sơ góp vốn ở Sổ theo dõi chứng từ.');
  };
  UI.act.vonset = el => {
    KT.snapshot();
    S().company.vonDieuLe = KT.rnd(+el.dataset.v);
    KT.touch(true);
    UI.render();
  };
  UI.chg.vgck = el => {
    const p = S().partners.find(x => x.code === el.dataset.k);
    if (!p) return;
    p.vonCK = KT.rnd(num(el.value));
    KT.touch(true);
    UI.render();
  };
  const nmOf = dg => {
    const m = /^\s*(.+?)\s+(?:gop|chuyen)\s*(?:von|tien)/i.exec(KT.imp && KT.imp.norm ? KT.imp.norm(dg || '') : String(dg || ''));
    return m ? m[1].replace(/\b\w/g, c => c.toUpperCase()) : '';
  };
  const newCsh = n => {
    let k = 1,
      code;
    do {
      code = 'CSH' + String(k++).padStart(2, '0');
    } while (S().partners.some(p => p.code === code));
    S().partners.push({
      code,
      name: n,
      type: 'CSH',
      mst: '',
      address: '',
      phone: '',
      lienHe: '',
      email: '',
      stk: '',
      nganHang: '',
      dieuKhoan: 0,
      hanMuc: 0,
      nhom: '',
      vonCK: 0,
    });
    return code;
  };
  UI.chg.vgname = el => {
    const p = S().partners.find(x => x.code === el.dataset.k);
    if (!p) return;
    p.name = el.value.trim() || p.name;
    KT.touch(true);
    UI.render();
  };
  UI.chg.vgmem = el => {
    KT.snapshot();
    const c = el.value;
    if (el.dataset.oi != null && el.dataset.oi !== '') {
      const o = S().opening[+el.dataset.oi];
      if (o) o.dt = c;
    } else {
      const l = S().journal.find(x => x.id === el.dataset.id);
      if (l) {
        if (String(l.co).startsWith('4111') || String(l.co).startsWith('411')) l.dc = c;
        else l.dn = c;
      }
    }
    KT.logAct('Gắn thành viên góp vốn ' + (c || '(bỏ gắn)'), 1, true);
    KT.touch(true);
    UI.render();
  };
  UI.chg.vgall = el => {
    const c = el.value;
    if (!c) return;
    KT.snapshot();
    let n = 0;
    const ok = x => CSH().some(p => p.code === x);
    S().opening.forEach(o => {
      if (String(o.tk).startsWith('411') && num(o.co) - num(o.no) > 0 && !ok(o.dt)) {
        o.dt = c;
        n++;
      }
    });
    S().journal.forEach(l => {
      if (String(l.co).startsWith('411') && !ok(l.dc)) {
        l.dc = c;
        n++;
      }
    });
    KT.logAct('Gắn ' + n + ' khoản vốn góp chưa có thành viên cho ' + c, n, true);
    KT.touch(true);
    UI.render();
    UI.toast('Đã gắn ' + n + ' khoản vốn cho ' + c + '. Bấm Hoàn tác nếu nhầm.');
  };
  UI.chg.vgmerge = el => {
    const from = el.dataset.k,
      to = el.value;
    if (!to || to === from) return;
    const a = S().partners.find(x => x.code === from),
      b = S().partners.find(x => x.code === to);
    if (!a || !b) return;
    UI.ask(
      'Gộp ' +
        from +
        ' (' +
        a.name +
        ') vào ' +
        to +
        ' (' +
        b.name +
        ')? Toàn bộ dòng PS, số dư đầu kỳ của ' +
        from +
        ' chuyển sang ' +
        to +
        '; vốn cam kết cộng dồn; mã ' +
        from +
        ' bị xóa.',
      'Gộp',
      () => {
        KT.snapshot();
        let n = 0;
        S().journal.forEach(l => {
          ['dt', 'dn', 'dc'].forEach(k => {
            if (l[k] === from) {
              l[k] = to;
              n++;
            }
          });
        });
        S().opening.forEach(o => {
          if (o.dt === from) {
            o.dt = to;
            n++;
          }
        });
        b.vonCK = KT.rnd(num(b.vonCK) + num(a.vonCK));
        S().partners = S().partners.filter(x => x !== a);
        KT.logAct('Gộp thành viên ' + from + ' vào ' + to + ' (' + n + ' dòng)', n, true);
        KT.touch(true);
        UI.render();
        UI.toast('Đã gộp ' + from + ' vào ' + to + ' (' + n + ' dòng).');
      },
    );
  };
  UI.chg.vgmiss = el => {
    const l = S().journal.find(x => x.id === el.dataset.id);
    let c = el.value;
    if (!l || !c) return;
    KT.snapshot();
    if (c === '+') {
      const n = nmOf(l.dg) || 'Thành viên mới';
      c = (CSH().find(p => KT.imp.norm(p.name) === KT.imp.norm(n)) || {}).code || newCsh(n);
    }
    l.co = A411();
    l.dc = c;
    KT.logAct('Sửa dòng góp vốn: Có ' + A411() + ', thành viên ' + c, 1, true);
    KT.touch(true);
    UI.render();
    UI.toast('Đã ghi góp vốn cho ' + c + ' vào ' + A411() + '.');
  };
  UI.act.vgadd = () =>
    UI.modal(
      'Thêm thành viên góp vốn',
      '<div class="form"><label class="f"><span>Tên thành viên, cổ đông</span><input id="vgn"></label><label class="f"><span>Vốn cam kết góp (đồng)</span><input id="vgv" class="num"></label><label class="f"><span>Mã số thuế / CCCD</span><input id="vgm"></label></div>',
      '<button class="btn" data-a="close">Hủy</button><button class="btn pri" data-a="vgok">Thêm</button>',
    );
  UI.act.vgok = () => {
    const n = (document.getElementById('vgn').value || '').trim();
    if (!n) {
      UI.toast('Chưa nhập tên');
      return;
    }
    let k = 1,
      code;
    do {
      code = 'CSH' + String(k++).padStart(2, '0');
    } while (S().partners.some(p => p.code === code));
    KT.snapshot();
    S().partners.push({
      code,
      name: n,
      type: 'CSH',
      mst: (document.getElementById('vgm').value || '').trim(),
      address: '',
      phone: '',
      lienHe: '',
      email: '',
      stk: '',
      nganHang: '',
      dieuKhoan: 0,
      hanMuc: 0,
      nhom: '',
      vonCK: KT.rnd(num(document.getElementById('vgv').value)),
    });
    KT.touch(true);
    UI.closeModal();
    UI.render();
    UI.toast('Đã thêm ' + code + ' – ' + n);
  };

  /* ---- tự bổ sung tiền mặt đầu kỳ khi chi vượt quỹ ---- */
  const tk111 = () => (KT.acc.has('1111') ? '1111' : '111');
  /** điều chỉnh dòng số dư đầu kỳ tự động của TK 111 = số thiếu lớn nhất; trả về chênh lệch so với trước */
  KT.autoCash = force => {
    const c = S().company || {};
    if (c.autoDkTien !== '1' && !force) return 0;
    if (S().lockedUntil) return 0;
    const op = S().opening,
      cur = op.filter(o => o.auto === 'dktien' && String(o.tk).startsWith('111')).reduce((s, o) => s + num(o.no), 0);
    const L = KT.compute(),
      arr = L.byAcc.get('111') || [];
    let bal = L.openTbl('111').n - L.openTbl('111').c,
      min = Infinity;
    for (let i = 0; i < arr.length;) {
      const d = arr[i].l.date;
      for (; i < arr.length && arr[i].l.date === d; i++) bal += arr[i].s === 'N' ? arr[i].l.amt : -arr[i].l.amt;
      if (bal < min) min = bal;
    }
    if (min === Infinity) min = bal;
    const want = Math.max(0, Math.ceil(cur - min));
    if (Math.abs(want - cur) < 1) return 0;
    const doi = KT.acc.has(c.autoDkDoi) ? c.autoDkDoi : A411();
    S().opening = op.filter(o => o.auto !== 'dktien');
    if (want > 0)
      S().opening.push(
        { tk: tk111(), dt: '', vt: '', sl: '', no: want, co: 0, auto: 'dktien' },
        { tk: doi, dt: '', vt: '', sl: '', no: 0, co: want, auto: 'dktien' },
      );
    return want - cur;
  };
  let acV = -1,
    acBusy = false;
  const runAuto = () => {
    if (acBusy || KT.readOnly || (S().company || {}).autoDkTien !== '1' || acV === KT.version) return;
    acV = KT.version;
    acBusy = true;
    try {
      KT.snapshot();
      const d = KT.autoCash();
      if (d) {
        KT.logAct(
          'Tự ' +
            (d > 0 ? 'tăng' : 'giảm') +
            ' tiền mặt đầu kỳ ' +
            f(Math.abs(d)) +
            ' đ cho đủ chi (dư đầu kỳ TK 111 tự động: ' +
            f(
              S()
                .opening.filter(o => o.auto === 'dktien' && String(o.tk).startsWith('111'))
                .reduce((s, o) => s + num(o.no), 0),
            ) +
            ' đ)',
          1,
          true,
        );
        KT.touch(true);
        acV = KT.version;
        UI.toast(
          'Đã tự ' +
            (d > 0 ? 'bổ sung' : 'giảm') +
            ' tiền mặt đầu kỳ ' +
            f(Math.abs(d)) +
            ' đ (đối ứng Có ' +
            (KT.acc.has((S().company || {}).autoDkDoi) ? S().company.autoDkDoi : A411()) +
            ')',
        );
        UI.render();
      }
    } catch (e) {
      console.error(e);
    } finally {
      acBusy = false;
    }
  };
  UI.truocVe.unshift(runAuto);

  /* ---- soát: vốn góp, đơn hàng dở dang, loại hình ---- */
  KT.soat.push(out => {
    const add = (sev, code, group, msg, fix, go, x) =>
      out.push(Object.assign({ sev, code, group, msg, fix, id: '', ct: '', date: '', go: go || '' }, x || {}));
    try {
      const K = KT.capital(),
        thieu = K.vdl - K.tot,
        last = today();
      if (K.vdl && K.han && last > K.han && thieu >= 1)
        add(
          last > K.dkHan ? 'err' : 'warn',
          'V01',
          'Vốn',
          'Quá hạn góp vốn ' +
            D.fmt(K.han) +
            ' (90 ngày từ ngày cấp GCN ' +
            D.fmt(K.ngay) +
            ') mà mới góp ' +
            f(K.tot) +
            '/' +
            f(K.vdl) +
            ', thiếu ' +
            f(thieu) +
            ' đ.',
          'Ghi chứng từ góp vốn nếu đã góp nhưng chưa nhập; nếu thực tế chưa góp đủ phải đăng ký điều chỉnh giảm vốn điều lệ trong 30 ngày (chậm nhất ' +
            D.fmt(K.dkHan) +
            ').',
          'vongop',
          { thieu },
        );
      else if (K.vdl && K.han && thieu >= 1 && D.addDays(last, 30) >= K.han)
        add(
          'info',
          'V01',
          'Vốn',
          'Sắp đến hạn góp đủ vốn ' + D.fmt(K.han) + ': còn thiếu ' + f(thieu) + ' đ.',
          'Đôn đốc thành viên góp vốn đúng hạn.',
          'vongop',
          { thieu, soon: 1 },
        );
      if (K.vdl && thieu <= -1)
        add(
          'warn',
          'V02',
          'Vốn',
          'Vốn đã góp (' + f(K.tot) + ') lớn hơn vốn điều lệ đăng ký (' + f(K.vdl) + ').',
          'Nếu tăng vốn: đăng ký thay đổi vốn điều lệ rồi cập nhật số mới; nếu ghi nhầm: sửa chứng từ.',
          'vongop',
          { tot: K.tot },
        );
      if (!K.vdl && K.tot >= 1)
        add(
          'warn',
          'V04',
          'Vốn',
          'Có vốn góp ' + f(K.tot) + ' đ trên TK ' + A411() + ' nhưng chưa nhập vốn điều lệ.',
          'Nhập vốn điều lệ theo Giấy chứng nhận đăng ký doanh nghiệp (dùng cho kiểm tra hạn góp vốn và mức lệ phí môn bài).',
          'vongop',
          { tot: K.tot },
        );
      K.unLines.forEach(h =>
        add(
          'info',
          'V03',
          'Vốn',
          'Góp vốn “' + String(h.dg || '').slice(0, 50) + '” ' + f(h.v) + ' đ chưa gắn thành viên góp vốn.',
          'Chọn thành viên ở cột Đối tượng để theo dõi tỷ lệ vốn góp, cổ tức, lợi nhuận được chia.',
          '',
          { id: h.id, ct: h.ct, date: h.date },
        ),
      );
      K.members.forEach(m => {
        if (m.ck && m.gop - m.ck >= 1)
          add(
            'info',
            'V05',
            'Vốn',
            'Thành viên ' + m.name + ' đã góp ' + f(m.gop) + ', vượt số cam kết ' + f(m.ck) + '.',
            'Kiểm tra lại cam kết góp vốn hoặc gắn đúng thành viên.',
            'vongop',
          );
      });
    } catch (e) {
      console.error(e);
    }
    try {
      const L = KT.compute(),
        last = L.last || D.today(),
        lh = (S().company || {}).loaiHinh || 'TH';
      S().orders.forEach(o => {
        if (!/^(DV|XD)$/.test(o.loai) || !o.ht) return;
        const ht = D.parse(o.ht) || o.ht;
        let b = 0;
        L.lines.forEach(l => {
          if (l.dh !== o.code || l.date > last) return;
          if (String(l.no).startsWith('154')) b += l.amt;
          if (String(l.co).startsWith('154')) b -= l.amt;
        });
        if (b >= 1 && ht <= last)
          add(
            'warn',
            'T09',
            'Thiếu bút toán',
            (o.loai === 'XD' ? 'Công trình ' : 'Dịch vụ ') +
              o.code +
              ' đã hoàn thành ' +
              D.fmt(ht) +
              ' nhưng còn ' +
              f(b) +
              ' đ chi phí dở dang ở 154 chưa chuyển giá vốn 632.',
            'Sinh lại bút toán kết chuyển giá thành tháng hoàn thành (Nợ 632 / Có 154 theo mã đơn hàng).',
            'tudong',
            { dh: o.code, ym: String(ht).slice(0, 7), bal: b },
          );
      });
      if (lh === 'TM') {
        const n = L.lines.filter(l => !l.tag && /^(621|622|627|154)/.test(l.no)).length;
        if (n)
          add(
            'info',
            'T10',
            'Thiếu bút toán',
            'Công ty chọn loại hình Thương mại nhưng có ' + n + ' dòng ghi Nợ 621/622/627/154 (tài khoản của sản xuất, dịch vụ).',
            'Nếu có cả sản xuất / dịch vụ: đổi loại hình sang Tổng hợp ở Công ty và hệ thống → Cách hạch toán. Nếu nhầm: chi phí bán hàng ghi 641, quản lý 642.',
            'ht',
          );
      }
    } catch (e) {
      console.error(e);
    }
    return out;
  });

  /* ---- đề xuất sửa cho các mục mới ---- */
  KT.fix.propose.boc((tiep, i) => {
    const c = S().company;
    if (i.code === 'V01' && i.thieu && !i.soon) {
      const ms = CSH(),
        K = KT.capital();
      return {
        key: 'V01',
        desc: 'Xử lý vốn còn thiếu ' + f(i.thieu) + ' đ',
        fields: [
          {
            k: 'act',
            label: 'Cách xử lý',
            ty: 'sel',
            opts: [
              ['giam', 'Đã/đang đăng ký giảm vốn điều lệ về số đã góp ' + f(K.tot)],
              ['gop', 'Ghi phiếu thu góp vốn bổ sung (Nợ 112 / Có ' + A411() + ')'],
            ],
            value: 'giam',
          },
          {
            k: 'pt',
            label: 'Thành viên',
            ty: 'sel',
            opts: [['', '–']].concat(ms.map(m => [m.code, m.code + ' ' + m.name])),
            value: (ms[0] || {}).code || '',
          },
          { k: 'ng', label: 'Ngày góp', value: D.fmt(K.han || D.today()), w: 96 },
        ],
        apply: v => {
          if (v.act === 'giam') {
            c.vonDieuLe = KT.rnd(K.tot);
            c.vdlGhiChu = 'Điều chỉnh giảm theo vốn thực góp ' + D.fmt(D.today());
            return '';
          }
          const ng = D.parse(v.ng);
          if (!ng) return 'Ngày không hợp lệ';
          S().journal.push({
            ct: '',
            ng,
            no: '112',
            co: A411(),
            st: KT.rnd(i.thieu),
            dg: 'Thu tiền góp vốn bổ sung',
            dt: v.pt || '',
            id: KT.newId(),
            mod: D.today(),
          });
          return '';
        },
      };
    }
    if (i.code === 'V02' || i.code === 'V04')
      return {
        key: i.code,
        desc: 'Cập nhật vốn điều lệ theo số vốn đã góp (sau khi đã đăng ký thay đổi với Phòng Đăng ký kinh doanh)',
        fields: [{ k: 'v', label: 'Vốn điều lệ', value: f(i.tot), w: 130 }],
        apply: v => {
          const a = KT.rnd(num(v.v));
          if (!(a > 0)) return 'Chưa có số tiền';
          c.vonDieuLe = a;
          return '';
        },
      };
    if (i.code === 'V03' && i.id) {
      const ms = CSH();
      return {
        key: 'V03|' + i.id,
        desc: 'Gắn thành viên góp vốn cho dòng này (chưa có thì tạo mới)',
        fields: [
          {
            k: 'pt',
            label: 'Thành viên',
            ty: 'sel',
            opts: ms.map(m => [m.code, m.code + ' ' + m.name]).concat([['+', 'Tạo thành viên mới…']]),
            value: ms.length ? ms[0].code : '+',
          },
          {
            k: 'name',
            label: 'Tên (nếu tạo mới)',
            value: (KT.fix.guessName && KT.fix.guessName((S().journal.find(x => x.id === i.id) || {}).dg || '')) || 'Chủ sở hữu',
            w: 150,
          },
        ],
        apply: v => {
          const j = S().journal.find(x => x.id === i.id);
          if (!j) return 'Không thấy dòng';
          let pt = v.pt;
          if (pt === '+') {
            let k = 1;
            do {
              pt = 'CSH' + String(k++).padStart(2, '0');
            } while (S().partners.some(p => p.code === pt));
            S().partners.push({
              code: pt,
              name: v.name || 'Chủ sở hữu',
              type: 'CSH',
              mst: '',
              address: '',
              phone: '',
              lienHe: '',
              email: '',
              stk: '',
              nganHang: '',
              dieuKhoan: 0,
              hanMuc: 0,
              nhom: '',
              vonCK: 0,
            });
          }
          j.dt = pt;
          if (j.dn || j.dc) j.dc = pt;
          j.mod = D.today();
          return '';
        },
      };
    }
    if (i.code === 'T09' && i.ym)
      return {
        key: 'T09|' + i.dh,
        desc:
          'Sinh lại bút toán kết chuyển giá thành tháng ' +
          i.ym.slice(5) +
          '/' +
          i.ym.slice(0, 4) +
          ' (chuyển ' +
          f(i.bal) +
          ' đ của ' +
          i.dh +
          ' sang giá vốn 632)',
        fields: [],
        apply: () => {
          const A = KT.auto,
            r = A.production(A.kySX(i.ym).key);
          if (!r.lines.length) return 'Không có số liệu';
          A.apply(r.tag, r.lines);
          return '';
        },
      };
    const p = tiep(i);
    if (p && p.key && /^CASH\|111/.test(p.key) && p.fields && p.fields[0]) {
      p.fields[0].opts.push(['auto', 'Bật tự động: bổ sung tiền mặt đầu kỳ đủ chi (tự cập nhật theo chứng từ)']);
      const ap = p.apply;
      p.apply = v => {
        if (v.act !== 'auto') return ap(v);
        c.autoDkTien = '1';
        KT.autoCash(true);
        acV = -1;
        return '';
      };
    }
    return p;
  });
})(window);
