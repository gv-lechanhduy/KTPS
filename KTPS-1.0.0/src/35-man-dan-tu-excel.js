// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== GIAO DIỆN: DÁN TỪ EXCEL, SAO KÊ NGÂN HÀNG, SỔ QUỸ =====
   Dán bất kỳ bảng nào. Phần mềm tự tìm dòng tiêu đề, đoán vai trò từng cột (có thể chỉnh), gợi ý tài khoản đối ứng
   và đối tượng, đánh dấu dòng có thể đã nhập, cho soát rồi mới ghi vào Sổ PS. Bảng PS chuẩn (cột C → W) vẫn dán thẳng được. */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    E = KT.esc,
    $ = UI.$,
    S = () => KT.S,
    f = KT.f;
  const st = (UI.imp = {
    text: '',
    tk: '',
    tkSet: false,
    flip: false,
    roles: null,
    tbl: null,
    list: [],
    ps: [],
    mode: '',
    bulk: '',
    rowFlip: new Set(),
    step: 1,
    kcur: 0,
    done: null,
  });
  const ROLE_OPTS = KT.imp.ROLES;

  const reparse = keepRoles => {
    const t = st.text;
    st.rowFlip = new Set();
    st.ps = [];
    st.list = [];
    st.tbl = null;
    st.mode = '';
    st.kcur = 0;
    if (!t.trim()) return;
    if (KT.imp.looksPS(t)) {
      st.mode = 'ps';
      st.ps = KT.imp.markDupPS(UI.parsePaste(t));
      return;
    }
    st.mode = 'tbl';
    st.tbl = KT.imp.table(t);
    if (!keepRoles || !st.roles || st.roles.length !== st.tbl.roles.length) st.roles = st.tbl.roles.slice();
    st.tpl = '';
    if (!keepRoles) {
      const tp = (S().impTpl || []).find(x => x.sig === st.tbl.sig && x.roles.length === st.tbl.roles.length);
      if (tp) {
        st.roles = tp.roles.slice();
        st.tpl = tp.name;
        if (tp.tk) {
          st.tk = tp.tk;
          st.tkSet = true;
        }
        st.flip = !!tp.flip;
        st.tbl.autoFlip = !!tp.flip;
      }
    }
    if (!st.tkSet) st.tk = st.tbl.kind === 'cash' ? '111' : '112';
    if (!keepRoles) st.flip = !!st.tbl.autoFlip;
    rebuild();
  };
  const rebuild = () => {
    const o = { tk: st.tk, flip: st.flip, rowFlip: st.rowFlip };
    st.list = KT.imp.build(st.tbl, st.roles, o);
    st.list.forEach(e => {
      const g = KT.imp.suggest(e, o);
      e.du = e.du || g.du;
      e.dt = g.dt || e.dt;
      e.why = (e.du && !g.du ? 'Từ cột TK đối ứng' : g.why) + (e.dirWhy ? (g.why || (e.du && !g.du) ? ' · ' : '') + e.dirWhy : '');
    });
    KT.imp.markDup(st.list, st.tk);
  };
  const sum = () => {
    const u = st.list.filter(e => e.use);
    const ok = u.filter(e => e.du && KT.acc.has(e.du));
    return {
      n: ok.length,
      skip: u.length - ok.length,
      thu: ok.filter(e => e.dir === 'in').reduce((s, e) => s + e.st, 0),
      chi: ok.filter(e => e.dir === 'out').reduce((s, e) => s + e.st, 0),
      dup: st.list.filter(e => e.dup).length,
    };
  };

  /* nhật ký: danh sách dòng để soát trước khi ghi */
  const psTable = PS => {
    const nd = PS.filter(x => x._dup).length;
    return (
      (nd
        ? '<div class="notice warn small" style="margin-bottom:6px"><b>' +
          nd +
          ' dòng đã có trong sổ</b> (cùng ngày, tài khoản, số tiền) nên đang bỏ chọn. Tích lại nếu đúng là giao dịch khác.</div>'
        : '') +
      '<div class="tw" style="max-height:38vh"><table class="t"><thead><tr><th></th><th>Số CT</th><th>Ngày</th><th>Diễn giải</th><th>TK Nợ</th><th>TK Có</th><th class="r">Số tiền</th><th>Ghi chú</th></tr></thead><tbody>' +
      PS.slice(0, 500)
        .map((x, i) => {
          const a = c =>
            '<td' +
            (KT.acc.has(c) ? ' title="' + E(KT.acc.name(c)) + '"' : ' style="color:var(--bad)" title="Chưa có trong hệ thống tài khoản"') +
            '>' +
            E(c || '—') +
            '</td>';
          return (
            '<tr class="' +
            (x._use ? '' : 'faint') +
            '"><td class="c"><input type="checkbox" data-c="imppsuse" data-i="' +
            i +
            '" aria-label="Ghi dòng này"' +
            (x._use ? ' checked' : '') +
            '></td><td class="nw">' +
            E(x.ct || '') +
            '</td><td class="nw"' +
            (x.ng ? '' : ' style="color:var(--bad)"') +
            '>' +
            (x.ng ? D.fmt(x.ng) : 'thiếu ngày') +
            '</td><td>' +
            E(x.dg || '') +
            '</td>' +
            a(x.no) +
            a(x.co) +
            '<td class="r">' +
            f(x.st) +
            '</td><td class="small">' +
            (x._dup ? '<span class="pill soon">Đã có trong sổ</span> ' : '') +
            E(x._sug || '') +
            '</td></tr>'
          );
        })
        .join('') +
      '</tbody></table></div>' +
      (PS.length > 500 ? '<div class="muted small">Hiện 500 dòng đầu; các dòng sau vẫn được ghi.</div>' : '')
    );
  };
  /* bước 3: hồ sơ của từng dòng sắp ghi */
  const kemRows = () => {
    if (st.mode === 'ps') return st.ps.filter(x => !x._open && x._use !== false).map(x => ({ ref: x, l: x }));
    const out = [];
    st.list.forEach(e => {
      if (!e.use || !e.du || !KT.acc.has(e.du)) return;
      const a = KT.imp.toLines([e], { tk: st.tk });
      if (a[0]) {
        if (!e.ct) a[0].ct = '';
        out.push({ ref: e, l: a[0] });
      }
    });
    return out;
  };
  UI.impKem = () => kemRows();
  const kemA = (r, id) => {
    if (!r.ref._kem || r.ref._kem.id !== id) r.ref._kem = { id, a: [] };
    return r.ref._kem.a;
  };
  const kemInfo = r => {
    const id = KT.nvClassify(r.l),
      docs = id ? KT.nvDocs(id) : [],
      a = r.ref._kem && r.ref._kem.id === id ? r.ref._kem.a : [];
    return { id, docs, a, miss: docs.filter((d, i) => d.r && !a[i]).length };
  };
  const kemBox = () => {
    const rs = kemRows();
    if (!rs.length) return '<div class="notice small">Chưa có dòng nào đủ thông tin để soát hồ sơ.</div>';
    if (st.kcur >= rs.length) st.kcur = 0;
    const c = rs[st.kcur],
      ci = kemInfo(c),
      same = rs.filter(r => KT.nvClassify(r.l) === ci.id).length,
      thieu = rs.filter(r => kemInfo(r).miss).length;
    return (
      '<div class="muted small" style="margin:6px 0">' +
      (thieu
        ? '<b>' +
          thieu +
          ' dòng còn thiếu hồ sơ bắt buộc.</b> Vẫn ghi được, các dòng này nằm trong danh sách còn thiếu ở Sổ theo dõi chứng từ.'
        : 'Mọi dòng đã đủ hồ sơ bắt buộc.') +
      '</div><div class="split"><div class="card flat"><div class="tw" style="max-height:56vh"><table class="t"><thead><tr><th>Số CT</th><th>Ngày</th><th>Diễn giải</th><th class="r">Số tiền</th><th>Hồ sơ</th></tr></thead><tbody>' +
      rs
        .slice(0, 500)
        .map((r, i) => {
          const k = kemInfo(r);
          return (
            '<tr class="ck' +
            (i === st.kcur ? ' sel' : '') +
            '" data-a="kemcur" data-n="' +
            i +
            '"><td class="nw">' +
            E(r.l.ct || 'tự đánh số') +
            '</td><td class="nw">' +
            D.fmt(r.l.ng) +
            '</td><td>' +
            E(r.l.dg) +
            '</td><td class="r nw">' +
            f(r.l.st) +
            '</td><td class="nw">' +
            (!k.id
              ? '<span class="muted small">Chưa nhận ra nghiệp vụ</span>'
              : k.miss
                ? '<span class="pill bad">Thiếu ' + k.miss + '</span>'
                : '<span class="pill ok">Đủ</span>') +
            '</td></tr>'
          );
        })
        .join('') +
      '</tbody></table></div></div>' +
      '<aside class="card dt"><h2>' +
      E(ci.id ? KT.nvName(ci.id) : 'Chưa nhận ra nghiệp vụ') +
      '</h2><div class="muted small">' +
      E(c.l.dg) +
      '</div><div class="small" style="margin:4px 0">Nợ ' +
      E(c.l.no) +
      ' / Có ' +
      E(c.l.co) +
      ', <b>' +
      f(c.l.st) +
      '</b></div>' +
      KT.nvWarnBox(c.l) +
      (ci.id
        ? ci.docs.map((d, i) => UI.giay30(d, { d: 'imp:' + st.kcur, ok: ci.a[i], chk: 'data-c="kemr" data-n="' + i + '"' })).join('') +
          UI.chan30(1) +
          (same > 1
            ? '<button class="btn sm" style="margin-top:8px" data-a="kemsame">Áp dụng cho ' + same + ' dòng cùng loại</button>'
            : '') +
          (KT.nvHint(ci.id)
            ? '<div class="muted small" style="margin-top:10px"><b>Định khoản thường gặp:</b> ' + E(KT.nvHint(ci.id)) + '</div>'
            : '')
        : '<p class="muted small">Cặp tài khoản này chưa có danh sách hồ sơ mẫu. Hãy giữ chứng từ gốc của giao dịch.</p>') +
      KT.nvExplain() +
      '</aside></div>'
    );
  };
  UI.act.kemcur = el => {
    st.kcur = +el.dataset.n;
    paint();
  };
  UI.chg.kemr = el => {
    const r = kemRows()[st.kcur];
    if (!r) return;
    kemA(r, KT.nvClassify(r.l))[+el.dataset.n] = el.checked;
    paint();
  };
  UI.act.kemsame = () => {
    const rs = kemRows(),
      c = rs[st.kcur],
      id = KT.nvClassify(c.l),
      a = kemA(c, id).slice();
    let n = 0;
    rs.forEach(r => {
      if (KT.nvClassify(r.l) === id) {
        r.ref._kem = { id, a: a.slice() };
        n++;
      }
    });
    paint();
    UI.toast('Đã áp dụng cho ' + n + ' dòng');
  };
  const body = () => {
    if (st.step === 3 && st.text.trim()) return kemBox();
    if (!st.text.trim())
      return (
        GUIDE() +
        '<div class="notice small">Bấm vào ô trên và dán (Ctrl+V). Dán được: <b>sao kê ngân hàng</b> (Ghi nợ, Ghi có), <b>sổ quỹ tiền mặt</b> (Thu, Chi), danh sách thu chi bất kỳ có cột ngày, diễn giải, số tiền, hoặc <b>bảng PS chuẩn</b> của file kế toán cũ. Có dòng tiêu đề thì phần mềm tự nhận cột, không có thì tự đoán theo nội dung.</div>'
      );
    if (st.mode === 'ps') {
      const op = st.ps.filter(x => x._open),
        PS = st.ps.filter(x => !x._open);
      const opBox = op.length
        ? '<div class="notice ok small" style="margin-top:8px"><b>' +
          op.length +
          ' dòng số dư đầu kỳ</b> (chỉ có một tài khoản) sẽ ghi vào <b>Số dư đầu kỳ</b>, không vào sổ PS: ' +
          op.map(x => E(x.tk) + (x.side === 'no' ? ' Nợ ' : ' Có ') + f(x.st)).join(' · ') +
          '. Nhập lại thì ghi đè, không cộng dồn.</div>'
        : '';
      const bad = PS.filter(x => !x.ng || !x.st || !KT.acc.has(x.no) || !KT.acc.has(x.co)).length,
        miss = PS.filter(x => !KT.acc.has(x.no) || !KT.acc.has(x.co)),
        sg = PS.filter(x => x._sug);
      const sgBox =
        miss.length || sg.length
          ? '<div class="card" style="margin-top:8px;padding:10px"><div class="row" style="align-items:center"><b style="flex:1">' +
            (miss.length ? miss.length + ' dòng thiếu hoặc sai TK Nợ/TK Có' : 'Đã điền gợi ý định khoản') +
            '</b>' +
            (miss.length ? '<button class="btn sm pri" data-a="impsug">Điền gợi ý định khoản</button>' : '') +
            '</div>' +
            (sg.length
              ? '<div class="tw" style="max-height:30vh;margin-top:6px"><table class="t"><thead><tr><th>Ngày</th><th>Diễn giải</th><th>Nợ</th><th>Có</th><th class="r">Số tiền</th><th>Căn cứ</th></tr></thead><tbody>' +
                sg
                  .slice(0, 80)
                  .map(
                    x =>
                      '<tr><td class="nw">' +
                      D.fmt(x.ng) +
                      '</td><td>' +
                      E(String(x.dg || '').slice(0, 60)) +
                      '</td><td>' +
                      E(x.no) +
                      '</td><td>' +
                      E(x.co) +
                      '</td><td class="r">' +
                      f(x.st) +
                      '</td><td class="small muted">' +
                      E(x._sug) +
                      '</td></tr>',
                  )
                  .join('') +
                '</tbody></table></div><p class="small muted">Gợi ý được điền vào bảng dán; sau khi ghi vẫn sửa được ở Sổ PS.</p>'
              : '') +
            '</div>'
          : '';
      const vonNote =
        (op.some(x => /^411/.test(x.tk) && x.side === 'co' && !(KT.num(x.st) % 1e6)) || PS.some(x => /^411/.test(x.co || ''))) &&
        !KT.num((S().company || {}).vonDieuLe)
          ? '<div class="notice ok small" style="margin-top:6px">Vốn điều lệ trong Công ty & hệ thống sẽ tự lấy từ số dư vốn góp này (chỉ khi chưa nhập vốn điều lệ).</div>'
          : '';
      const opDoc = op.length
        ? '<div class="muted small" style="margin-top:6px">Hồ sơ nên có cho số dư đầu kỳ: ' +
          KT.nvDocs('dau_ky')
            .map(d => E(d.t))
            .join('; ') +
          '.</div>'
        : '';
      return (
        UI.nhamBox(st.ps) +
        '<div class="notice ok small" style="margin-bottom:6px">Nhận dạng: <b>bảng đã định khoản</b> (TK Nợ, TK Có). ' +
        (PS.length ? 'Có ' + PS.length + ' dòng phát sinh hợp lệ' : 'Chỉ có số dư đầu kỳ') +
        (bad
          ? ' · <span style="color:var(--warn)">' +
            bad +
            ' dòng có ngày, số tiền hoặc tài khoản chưa đúng, vẫn ghi, kiểm tra sau ở màn Kiểm tra dữ liệu</span>'
          : '') +
        '.</div>' +
        (PS.length ? psTable(PS) : '') +
        opBox +
        (op.length ? UI.dkDan(op, PS) + UI.soDK106(op, PS) : '') +
        vonNote +
        opDoc +
        sgBox
      );
    }
    const t = st.tbl,
      w = t.roles.length,
      first = t.rows[Math.min(t.rows.length - 1, t.head + 1)] || [];
    const maps = Array.from(
      { length: w },
      (_, c) =>
        '<label class="f" style="min-width:130px"><span class="small muted" title="' +
        E(first[c] || '') +
        '">Cột ' +
        (c + 1) +
        (first[c] ? ': ' + E(String(first[c]).slice(0, 14)) : '') +
        '</span><select data-c="improle" data-i="' +
        c +
        '">' +
        ROLE_OPTS.map(r => '<option value="' + r[0] + '"' + (st.roles[c] === r[0] ? ' selected' : '') + '>' + r[1] + '</option>').join('') +
        '</select></label>',
    ).join('');
    const dl =
      '<datalist id="impdl">' +
      S()
        .accounts.map(a => '<option value="' + E(a.code) + '">' + E(a.name) + '</option>')
        .join('') +
      '</datalist><datalist id="impdt">' +
      S()
        .partners.concat(S().employees)
        .map(p => '<option value="' + E(p.code) + '">' + E(p.name) + '</option>')
        .join('') +
      '</datalist>';
    const hasMoney = st.roles.some(r => r === 'in' || r === 'out' || r === 'amt'),
      hasDate = st.roles.includes('ng');
    const warn =
      !hasDate || !hasMoney
        ? '<div class="notice bad small">Chưa có cột <b>Ngày</b> hoặc cột <b>tiền</b>. Chọn lại vai trò cột ở phần “Cột trong bảng dán”.</div>'
        : '';
    const rows = st.list
      .slice(0, 300)
      .map((e, i) => {
        const okAcc = e.du && KT.acc.has(e.du);
        return (
          '<tr data-i="' +
          i +
          '" class="' +
          (e.use ? '' : 'faint') +
          '"><td class="c"><input type="checkbox" data-c="impuse"' +
          (e.use ? ' checked' : '') +
          '></td><td class="nw">' +
          D.fmt(e.ng) +
          '</td><td title="' +
          E(e.dg) +
          '" style="max-width:300px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' +
          E(e.dg) +
          '</td><td class="r">' +
          (e.dir === 'in' ? f(e.st) : '') +
          '</td><td class="r">' +
          (e.dir === 'out' ? f(e.st) : '') +
          '</td><td class="c"><button class="btn sm" data-a="improwflip" title="Đảo chiều thu/chi của dòng này">⇄</button></td><td><input data-c="impf" data-k="du" list="impdl" size="7" value="' +
          E(e.du) +
          '" style="' +
          (okAcc ? '' : 'border-color:var(--bad)') +
          '"></td><td><input data-c="impf" data-k="dt" list="impdt" size="9" value="' +
          E(e.dt || '') +
          '"></td><td class="small muted">' +
          (e.dup ? '<span class="pill soon">Có thể đã nhập</span> ' : '') +
          E(e.why || (okAcc ? '' : 'Chọn TK đối ứng')) +
          '</td></tr>'
        );
      })
      .join('');
    const jr =
      KT.imp.psShift(st.text, true) !== null
        ? '<div class="notice warn small" style="margin:6px 0">Bảng này có hai cột <b>TK Nợ – TK Có</b> liền nhau: có thể là <b>nhật ký đã định khoản</b>, không phải sao kê. <button class="btn sm pri" data-a="imppsmode">Đọc như nhật ký (bảng PS)</button></div>'
        : '';
    const na =
      t.noAcc && !t.hasBal && st.roles.includes('amt')
        ? '<div class="notice small" style="margin:6px 0">Bảng <b>chưa định khoản</b> (chỉ có ngày, diễn giải, một cột số tiền): không phải sao kê. Phần mềm đoán chiều <b>thu/chi</b> theo mã chứng từ (đuôi -T là thu, -C là chi; PT, PC…) rồi theo diễn giải, sau đó đề xuất TK đối ứng. Dòng đoán sai thì bấm ⇄ để đảo; dòng chưa có TK đối ứng thì chọn tay hoặc gán hàng loạt.</div>'
        : '';
    const bo =
      t.skip && t.skip.length
        ? '<details class="small muted"><summary>Đã bỏ qua ' +
          t.skip.length +
          ' dòng cộng, số dư</summary>' +
          t.skip.slice(0, 30).map(E).join('<br>') +
          '</details>'
        : '';
    return (
      jr +
      na +
      dl +
      bo +
      '<div class="muted small" style="margin:6px 0">' +
      (st.tpl ? '<b style="color:var(--ok)">Đã áp dụng mẫu đã lưu “' + E(st.tpl) + '”.</b> ' : '') +
      (st.sp || t.head < 0 ? '' : E(t.hint)) +
      '</div>' +
      (!st.sp && t.head < 0 ? '<div class="notice small' + (t.hasBal ? '' : ' warn') + '">' + E(t.hint) + '</div>' : '') +
      (st.sp ? UI.bangSP(st.sp) : '') +
      warn +
      '<div class="row" style="gap:6px;margin:4px 0"><button class="btn sm" data-a="tplsave">Lưu cách đọc cột này thành mẫu</button>' +
      ((S().impTpl || []).length
        ? '<select data-c="tpluse"><option value="">Áp dụng mẫu đã lưu…</option>' +
          S()
            .impTpl.map((x, k) => (x.sk ? '' : '<option value="' + k + '">' + E(x.name) + ' (' + x.roles.length + ' cột)</option>'))
            .join('') +
          '</select>'
        : '') +
      '</div>' +
      '<div class="row" style="margin:6px 0;align-items:flex-end"><label class="f">TK tiền<input data-c="impopt" data-k="tk" list="impdl" size="6" value="' +
      E(st.tk) +
      '"></label><label class="f" style="flex-direction:row;align-items:center;gap:6px"><input type="checkbox" data-c="impopt" data-k="flip"' +
      (st.flip ? ' checked' : '') +
      '> Đảo thu/chi</label><span class="sp"></span><label class="f">Gán TK đối ứng cho các dòng còn trống<input id="impbulk" list="impdl" size="7" placeholder="vd 642" value="' +
      E(st.bulk) +
      '"></label><button class="btn sm" data-a="impbulk">Áp dụng</button></div>' +
      '<details style="margin:6px 0"' +
      (!st.sp && t.head < 0 && !t.hasBal ? ' open' : '') +
      '><summary class="small">Cột trong bảng dán (chỉnh nếu phần mềm nhận sai)</summary><div class="row" style="gap:8px;margin-top:6px">' +
      maps +
      '</div></details>' +
      '<div class="tw" style="max-height:42vh"><table class="t"><thead><tr><th></th><th>Ngày</th><th>Diễn giải</th><th class="r">Thu</th><th class="r">Chi</th><th title="Đảo thu/chi của từng dòng"></th><th>TK đối ứng</th><th>Đối tượng</th><th>Gợi ý</th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="9" class="muted" style="padding:14px">Không có dòng nào có ngày và số tiền hợp lệ.</td></tr>') +
      '</tbody></table></div>' +
      '<div id="impsum" class="small" style="margin-top:6px">' +
      sumTxt() +
      '</div>'
    );
  };
  const GUIDE = () => {
    const ps = [
      'Số CT',
      '(trống)',
      'Ngày ghi sổ',
      'Số HĐ',
      'Ngày HĐ',
      'Mã LCTT',
      'Đối tượng Nợ',
      'Đối tượng Có',
      'Diễn giải',
      'TK Nợ',
      'TK Có',
      'Số tiền',
      'Mã hàng',
      'Mã đơn hàng',
      'Đối tượng',
      'Thuế suất',
      '(trống)',
      'Số lượng',
      'Đơn giá',
      'Người thực hiện',
      'Đơn vị thực hiện',
    ];
    const std = ['Ngày', 'Số CT', 'Diễn giải', 'Thu (tiền vào)', 'Chi (tiền ra)', 'Số dư', 'Đối tượng', 'TK đối ứng'];
    const ex = [
      ['01/02/2025', 'PT001', 'Khách Bình Minh trả tiền phòng', '300000', '', '300000', 'K02', '131'],
      ['02/02/2025', 'PC001', 'Trả lương nhân viên', '', '100000', '200000', '', '334'],
    ];
    const bk = KT.sk.MAU.map(m => [m.ten, m.cot.join(' · ')]);
    return (
      '<details style="margin:8px 0"><summary class="small"><b>Hướng dẫn cấu trúc chuẩn và các loại sổ phụ nhận dạng được</b></summary><div class="small" style="margin-top:6px;line-height:1.55">' +
      '<p><b>1. Bảng thu chi chuẩn</b> (sổ quỹ, sổ phụ, danh sách thu chi). Dòng đầu là tiêu đề, mỗi dòng một giao dịch, tiền ghi số (không chữ), ngày dạng dd/mm/yyyy. Cột Số dư, Đối tượng, TK đối ứng không bắt buộc, có Số dư thì phần mềm tự kiểm tra chiều thu/chi.</p>' +
      '<div class="tw"><table class="t"><thead><tr>' +
      std.map(x => '<th>' + x + '</th>').join('') +
      '</tr></thead><tbody>' +
      ex.map(r => '<tr>' + r.map(x => '<td>' + E(x) + '</td>').join('') + '</tr>').join('') +
      '</tbody></table></div>' +
      '<div class="row" style="margin:6px 0"><button class="btn sm" data-a="impcopy" data-k="std">Sao chép tiêu đề mẫu (dán vào Excel)</button><button class="btn sm" data-a="impcopy" data-k="ps">Sao chép tiêu đề bảng PS</button><button class="btn sm" data-a="viettat">Chú giải viết tắt</button></div>' +
      '<p><b>2. Bảng PS chuẩn</b> (cột C → W của file kế toán). Copy từ cột nào cũng được, miễn có ba cột liền nhau <i>TK Nợ – TK Có – Số tiền</i>; thiếu cột đầu phần mềm tự căn lại. Thứ tự cột: ' +
      ps.map((x, k) => '<span class="pill" style="margin:1px">' + String.fromCharCode(67 + k) + ' ' + x + '</span>').join(' ') +
      '</p>' +
      '<p><b>3. Sổ phụ / sao kê ngân hàng</b>: kéo file ngân hàng thả vào màn hình (.xlsx, .xls, PDF có chữ, CSV), hoặc dán cả bảng kể cả mấy dòng thông tin phía trên. Phần mềm nhận ngân hàng, tìm dòng tiêu đề, rồi tự cộng trừ theo cột Số dư để biết đọc đúng hay sai. Đọc sai thì chọn lại ở ô <b>Cấu trúc sổ phụ</b>, hoặc chỉ từng cột trong bảng gốc; lần sau gặp cùng bố cục sẽ tự dùng. Tên cột thường gặp:</p>' +
      '<table class="t"><tbody>' +
      bk.map(r => '<tr><td class="nw"><b>' + r[0] + '</b></td><td>' + r[1] + '</td></tr>').join('') +
      '</tbody></table>' +
      '<p><b>4. Sao kê dạng chữ</b> (copy từ file PDF hoặc trang web, không có cột Excel): mỗi giao dịch bắt đầu bằng ngày, các số tiền cách nhau bằng khoảng trắng. Phần mềm gom các dòng bị xuống hàng về một giao dịch và dùng cột số dư để biết số nào là thu, chi.</p>' +
      '<p><b>5. Mẫu riêng</b>: ngân hàng hoặc file nào đọc chưa đúng, chỉnh vai trò cột ở “Cột trong bảng dán” rồi bấm <i>Lưu cách đọc cột này thành mẫu</i>. Lưu được nhiều mẫu; lần sau dán bảng cùng cấu trúc sẽ tự áp dụng.</p>' +
      ((S().impTpl || []).length
        ? '<table class="t"><thead><tr><th>Mẫu đã lưu</th><th>Số cột</th><th>TK tiền</th><th></th></tr></thead><tbody>' +
          S()
            .impTpl.map(
              (x, k) =>
                '<tr><td>' +
                E(x.name) +
                '</td><td class="c">' +
                x.roles.length +
                '</td><td>' +
                E(x.tk || '') +
                '</td><td><button class="btn sm dng" data-a="tpldel" data-k="' +
                k +
                '">Xóa</button></td></tr>',
            )
            .join('') +
          '</tbody></table>'
        : '') +
      '<p class="muted">Tiêu đề song ngữ (Ghi nợ/Debit), có đơn vị (VND), số dạng 1.500.000 hoặc 1,500,000.00, số âm trong ngoặc, ngày kèm giờ đều đọc được. Mở được file .xlsx, .xls, .csv, PDF có chữ; kéo file thả vào màn hình cũng được.</p></div></details>'
    );
  };
  UI.act.impsug = () => {
    const n = KT.sugFill(st.ps);
    UI.toast(n ? 'Đã điền gợi ý cho ' + n + ' dòng' : 'Chưa đoán được dòng nào, hãy nhập TK tay');
    paint();
  };
  UI.act.tplsave = () => {
    if (!st.tbl) return;
    const def = st.tbl.bank || (st.tk === '111' ? 'Sổ quỹ' : 'Sổ phụ ngân hàng');
    UI.modal(
      'Lưu mẫu đọc bảng',
      '<p class="small">Lần sau dán bảng có cùng cấu trúc (cùng dòng tiêu đề, hoặc cùng số cột và kiểu cột), phần mềm tự áp dụng vai trò cột, TK tiền và chiều thu/chi như hiện tại.</p><label class="f">Tên mẫu<input id="tplname" value="' +
        E(def + ' – ' + st.tbl.roles.length + ' cột') +
        '"></label><div class="small muted" style="margin-top:6px">Cột: ' +
        st.roles.map((r, c) => c + 1 + '=' + (KT.imp.ROLES.find(x => x[0] === r) || [, 'Bỏ qua'])[1]).join(' · ') +
        '</div>',
      '<button class="btn" data-a="tplback">Quay lại</button><button class="btn pri" data-a="tplok">Lưu mẫu</button>',
    );
    st._keep = { text: st.text, roles: st.roles.slice(), tk: st.tk, tkSet: st.tkSet, flip: st.flip };
  };
  UI.act.tplok = () => {
    const nm = (($('#tplname') || {}).value || '').trim() || 'Mẫu ' + ((S().impTpl || []).length + 1),
      k = st._keep;
    S().impTpl = (S().impTpl || []).filter(x => x.sig !== st.tbl.sig);
    S().impTpl.push({ name: nm, sig: st.tbl.sig, roles: k.roles, tk: k.tk, flip: k.flip, t: new Date().toISOString() });
    KT.logAct('Lưu mẫu đọc bảng “' + nm + '”', 1);
    KT.touch(true);
    UI.toast('Đã lưu mẫu “' + nm + '”');
    reopen(k);
  };
  UI.act.tplback = () => reopen(st._keep);
  const reopen = k => {
    UI.act.paste();
    st.step = 2;
    Object.assign(st, { text: k.text });
    const x = $('#impx');
    if (x) x.value = k.text;
    reparse(false);
    st.roles = k.roles.slice();
    st.tk = k.tk;
    st.tkSet = k.tkSet;
    st.flip = k.flip;
    rebuild();
    UI.render();
  };
  UI.chg.tpluse = el => {
    const tp = (S().impTpl || [])[+el.value];
    if (!tp) return;
    if (tp.roles.length !== st.roles.length) {
      UI.toast('Mẫu “' + tp.name + '” có ' + tp.roles.length + ' cột, bảng đang dán có ' + st.roles.length + ' cột');
      return;
    }
    st.roles = tp.roles.slice();
    st.tpl = tp.name;
    if (tp.tk) {
      st.tk = tp.tk;
      st.tkSet = true;
    }
    st.flip = !!tp.flip;
    rebuild();
    paint();
  };
  UI.act.tpldel = el => {
    const tp = (S().impTpl || [])[+el.dataset.k];
    if (!tp) return;
    S().impTpl.splice(+el.dataset.k, 1);
    KT.logAct('Xóa mẫu đọc bảng “' + tp.name + '”', 1);
    KT.touch(true);
    paint();
  };
  UI.act.impfile = () => UI.chonTep(true, fs => UI.nhanTep(fs, 'nhap'));
  /** nhận kết quả từ cửa sổ Đọc sổ phụ; sp: { q, goc } để mở lại mà đổi cấu trúc */
  UI.nhapSoPhu = (sp, tk) => {
    UI.moPS(KT.sk.bangChuan(sp.q));
    st.sp = sp;
    if (tk) {
      st.tk = tk;
      st.tkSet = true;
      rebuild();
    }
    UI.render();
  };
  UI.act.impguide = () =>
    UI.modal(
      'Hướng dẫn cấu trúc dán',
      GUIDE().replace('<details style="margin:8px 0">', '<details open style="margin:0">'),
      '<button class="btn" data-a="close">Đóng</button><button class="btn pri" data-a="paste">Mở cửa sổ dán</button>',
      true,
    );
  UI.act.impcopy = el => {
    const t =
      el.dataset.k === 'ps'
        ? [
            'Số CT',
            '',
            'Ngày ghi sổ',
            'Số HĐ',
            'Ngày HĐ',
            'Mã LCTT',
            'Đối tượng Nợ',
            'Đối tượng Có',
            'Diễn giải',
            'TK Nợ',
            'TK Có',
            'Số tiền',
            'Mã hàng',
            'Mã đơn hàng',
            'Đối tượng',
            'Thuế suất',
            '',
            'Số lượng',
            'Đơn giá',
            'Người thực hiện',
            'Đơn vị thực hiện',
          ].join('\t')
        : ['Ngày', 'Số CT', 'Diễn giải', 'Thu (tiền vào)', 'Chi (tiền ra)', 'Số dư', 'Đối tượng', 'TK đối ứng'].join('\t');
    try {
      navigator.clipboard.writeText(t).then(
        () => UI.toast('Đã sao chép tiêu đề, dán vào dòng 1 của Excel'),
        () => UI.toast('Trình duyệt chặn sao chép'),
      );
    } catch (e) {
      UI.toast('Trình duyệt chặn sao chép');
    }
  };
  const sumTxt = () => {
    const s = sum();
    return (
      'Sẽ ghi <b>' +
      s.n +
      '</b> chứng từ · thu ' +
      f(s.thu) +
      ' · chi ' +
      f(s.chi) +
      (s.skip ? ' · <span style="color:var(--bad)">' + s.skip + ' dòng chưa có TK đối ứng hợp lệ, sẽ bỏ qua</span>' : '') +
      (s.dup ? ' · ' + s.dup + ' dòng có thể đã nhập (đang bỏ chọn)' : '') +
      '. Thuế GTGT không tự tách: hóa đơn có thuế hãy nhập ở Nhập nhanh.'
    );
  };
  const cntGo = () => (st.mode === 'ps' ? st.ps.filter(x => x._open || x._use).length : st.mode ? sum().n : 0);
  const paint = () => {
    const b = $('#impbody');
    if (b) {
      const w = b.querySelector('.tw'),
        y = w ? w.scrollTop : 0;
      b.innerHTML = body();
      const w2 = b.querySelector('.tw');
      if (w2) w2.scrollTop = y;
    }
    const n = cntGo();
    ['#impgo', '#impnext'].forEach(q => {
      const g = $(q);
      if (!g) return;
      if (q === '#impgo') g.textContent = n ? 'Ghi ' + n + ' dòng vào sổ' : 'Ghi vào sổ';
      g.disabled = !n;
    });
  };
  const STEPS = ['Đưa bảng vào', 'Soát dòng', 'Soát hồ sơ', 'Đã ghi'];
  UI.route('nhap', 'Nhập từ sổ phụ, Excel', 'Nhập liệu', false, () => {
    const n = cntGo(),
      k = st.step;
    return (
      '<div class="ph"><div><h1>Nhập từ sổ phụ, Excel</h1><div class="sub">Nhận sổ phụ và sao kê ngân hàng, sổ quỹ, danh sách thu chi, hoặc bảng đã có tài khoản Nợ, Có.</div></div><span class="sp"></span><button class="btn" data-a="impfile">Mở file Excel, PDF</button><button class="btn" data-a="impguide">Hướng dẫn cấu trúc</button></div>' +
      '<div class="wsteps">' +
      STEPS.map(
        (t, i) =>
          '<button data-a="impstep" data-n="' +
          (i + 1) +
          '" class="' +
          (k === i + 1 ? 'on' : k > i + 1 ? 'dn' : '') +
          '"' +
          (i + 1 === k || (k < 4 && (i === 0 || (i < 3 && st.mode))) ? '' : ' disabled') +
          '>' +
          (i + 1) +
          '. ' +
          t +
          '</button>',
      ).join('') +
      '</div>' +
      (k === 4 && st.done
        ? '<div class="card"><h2>' +
          E(st.done.msg) +
          '</h2><p class="muted">Mỗi dòng đã có số chứng từ và nằm trong sổ theo dõi.' +
          (st.done.sk ? ' Bỏ qua ' + st.done.sk + ' dòng chưa có tài khoản đối ứng.' : '') +
          ' Bấm Hoàn tác ở thanh trên nếu muốn bỏ lần ghi này.</p>' +
          UI.xong30() +
          UI.sauDan106() +
          '<div class="row"><button class="btn pri" data-a="impso">Mở sổ theo dõi chứng từ</button><button class="btn" data-a="go" data-id="ps">Xem ở Sổ PS</button><button class="btn" data-a="paste">Nhập bảng khác</button>' +
          UI.spCho() +
          '</div></div>'
        : (k === 1
            ? '<textarea id="impx" rows="8" aria-label="Bảng cần nhập" placeholder="Kéo file thả vào đây (Excel, PDF, CSV), hoặc bấm vào đây rồi nhấn Ctrl+V. Dán cả dòng tiêu đề nếu có.">' +
              E(st.text) +
              '</textarea>'
            : '') +
          '<div id="impbody">' +
          (k === 2 && st.mode ? UI.tomGiay30() : '') +
          body() +
          '</div>' +
          '<div class="wbar noprint">' +
          (k > 1 ? '<button class="btn" data-a="impstep" data-n="' + (k - 1) + '">Quay lại</button>' : '') +
          '<span class="sp"></span>' +
          (k > 1
            ? '<button class="btn' +
              (k === 3 ? ' pri' : '') +
              '" id="impgo" data-a="impgo"' +
              (n ? '' : ' disabled') +
              '>' +
              (n ? 'Ghi ' + n + ' dòng vào sổ' : 'Ghi vào sổ') +
              '</button>'
            : '') +
          (k < 3
            ? '<button class="btn pri" id="impnext" data-a="impstep" data-n="' +
              (k + 1) +
              '"' +
              (n || (k === 1 && st.mode) ? '' : ' disabled') +
              '>' +
              (k === 1 ? 'Tiếp: soát dòng' : 'Tiếp: soát hồ sơ') +
              '</button>'
            : '') +
          '</div>')
    );
  });
  UI.act.impstep = el => {
    st.step = +el.dataset.n;
    UI.render();
    const p = $('#page');
    if (p) p.scrollTop = 0;
  };
  UI.act.impso = () => {
    const d = st.done || {};
    if (d.ym) UI.per = { k: 'month', y: +d.ym.slice(0, 4), m: +d.ym.slice(5, 7), q: Math.ceil(+d.ym.slice(5, 7) / 3) };
    UI.sub.ctu = { f: '' };
    UI.go('ctu');
  };
  const doneAt = (ls, msg, sk) => {
    const ds = ls
      .map(l => l.ng)
      .filter(Boolean)
      .sort();
    Object.assign(st, {
      step: 4,
      text: '',
      mode: '',
      ps: [],
      list: [],
      tbl: null,
      done: { msg, sk, ym: (ds[ds.length - 1] || '').slice(0, 7) },
    });
  };
  UI.act.paste = KT.lop(el => {
    if (UI.at === 'nhap' && el && el.closest && el.closest('#modal') && st.text) {
      UI.closeModal();
      return;
    }
    UI.closeModal();
    Object.assign(st, {
      text: '',
      tk: '112',
      tkSet: false,
      flip: false,
      roles: null,
      tbl: null,
      list: [],
      ps: [],
      mode: '',
      bulk: '',
      rowFlip: new Set(),
      kem: {},
      step: 1,
      kcur: 0,
      done: null,
      sp: null,
      dkGiu: null,
    });
    UI.go('nhap');
    const x = $('#impx');
    if (x) x.focus();
  });
  let tm = 0;
  document.addEventListener('input', e => {
    if (e.target.id !== 'impx') return;
    clearTimeout(tm);
    tm = setTimeout(() => {
      const sp = KT.imp.looksPS(e.target.value) ? null : UI.thuSP(e.target.value, e.inputType === 'insertFromPaste');
      if (sp && sp.mo) return;
      st.sp = sp;
      st.text = sp ? KT.sk.bangChuan(sp.q) : e.target.value;
      st.tkSet = false;
      reparse(false);
      if (e.inputType === 'insertFromPaste' && cntGo()) {
        st.step = 2;
        UI.render();
      } else {
        paint();
        const nx = $('#impnext');
        if (nx) nx.disabled = !st.mode;
      }
    }, 200);
  });
  UI.chg.improle = el => {
    st.roles[+el.dataset.i] = el.value;
    rebuild();
    paint();
  };
  UI.chg.impopt = el => {
    if (el.dataset.k === 'tk') {
      st.tk = el.value.trim();
      st.tkSet = true;
    } else st.flip = el.checked;
    rebuild();
    paint();
  };
  UI.chg.impuse = el => {
    const e = st.list[+el.closest('tr').dataset.i];
    if (e) e.use = el.checked;
    $('#impsum').innerHTML = sumTxt();
    el.closest('tr').classList.toggle('faint', !el.checked);
    paint2();
  };
  UI.chg.impf = el => {
    const e = st.list[+el.closest('tr').dataset.i];
    if (!e) return;
    e[el.dataset.k] = el.value.trim();
    if (el.dataset.k === 'du') {
      el.style.borderColor = e.du && KT.acc.has(e.du) ? '' : 'var(--bad)';
    }
    $('#impsum').innerHTML = sumTxt();
    paint2();
  };
  const paint2 = () => {
    const g = $('#impgo');
    if (g) {
      const n = sum().n;
      g.textContent = n ? 'Ghi ' + n + ' dòng vào sổ' : 'Ghi vào sổ';
      g.disabled = !n;
    }
  };
  UI.chg.imppsuse = el => {
    const x = st.ps.filter(o => !o._open)[+el.dataset.i];
    if (!x) return;
    x._use = el.checked;
    el.closest('tr').classList.toggle('faint', !el.checked);
    const n = st.ps.filter(o => o._open || o._use).length,
      g = $('#impgo');
    if (g) {
      g.textContent = n ? 'Ghi ' + n + ' dòng vào sổ' : 'Ghi vào sổ';
      g.disabled = !n;
    }
  };
  UI.act.impbulk = () => {
    const v = ($('#impbulk') || {}).value.trim();
    st.bulk = v;
    if (!v || !KT.acc.has(v)) {
      UI.toast('Tài khoản “' + v + '” không có trong hệ thống tài khoản');
      return;
    }
    st.list.forEach(e => {
      if (!e.du) {
        e.du = v;
        e.why = 'Gán hàng loạt';
      }
    });
    paint();
  };
  UI.act.improwflip = el => {
    const i = +el.closest('tr').dataset.i,
      e = st.list[i];
    if (!e) return;
    if (!st.rowFlip) st.rowFlip = new Set();
    if (st.rowFlip.has(e.i)) st.rowFlip.delete(e.i);
    else st.rowFlip.add(e.i);
    const keep = st.list.map(x => ({ du: x.du, dt: x.dt, use: x.use }));
    rebuild();
    st.list.forEach((x, k) => {
      if (keep[k] && st.list[k].i !== e.i) {
        x.du = keep[k].du;
        x.dt = keep[k].dt;
        x.use = keep[k].use;
      }
    });
    paint();
  };
  UI.moPS = t => {
    UI.act.paste();
    Object.assign(st, { step: 2, text: t });
    const x = $('#impx');
    if (x) x.value = t;
    reparse(false);
    UI.render();
  };
  UI.act.imppsmode = () => {
    st.mode = 'ps';
    st.ps = KT.imp.markDupPS(UI.parsePaste(st.text, true));
    paint();
  };
  UI.act.impgo = KT.lop(() => {
    if (st.mode === 'ps') {
      const all = st.ps,
        op = all.filter(x => x._open),
        r = all.filter(x => !x._open && x._use !== false);
      if (!r.length && !op.length) return;
      KT.snapshot();
      if (st.boNham !== false) KT.dk.goNham(st.ps, op);
      KT.dk.ghi(op, r, st.dkGiu);
      st.dkGiu = null;
      r.forEach(o => {
        o.id = KT.newId();
        delete o._sug;
        delete o._dup;
        delete o._use;
        S().journal.push(o);
      });
      const vl = KT.nvSyncVon && !op.some(o => /^411/.test(o.tk) && KT.num(o.st) % 1e6) ? KT.nvSyncVon() : 0;
      if (KT.nvKemApply) KT.nvKemApply(r, st.kem);
      const nv = KT.vatAfterImport ? KT.vatAfterImport(r) : 0;
      KT.touch(true);
      const loc = KT.trung.tuLoc();
      UI.locPs();
      doneAt(r, 'Đã ghi ' + r.length + ' dòng vào sổ' + (op.length ? ' và ' + op.length + ' số dư đầu kỳ' : ''));
      UI.render();
      UI.toast(
        'Đã ghi ' +
          [r.length ? r.length + ' dòng vào sổ PS' : '', op.length ? op.length + ' dòng số dư đầu kỳ' : ''].filter(Boolean).join(' và ') +
          (vl ? ', vốn điều lệ tự đặt ' + f(vl) : '') +
          (nv ? ', tự trích thêm ' + nv + ' dòng thuế GTGT' : '') +
          (loc.length ? ', tự lọc ' + loc.length + ' chỗ trùng với phần đã khai' : ''),
      );
      if (op.length && !r.length) UI.go('dksoat');
      return;
    }
    const lines = KT.imp.toLines(st.list, { tk: st.tk });
    if (!lines.length) {
      UI.toast('Chưa có dòng nào đủ thông tin để ghi');
      return;
    }
    KT.snapshot();
    lines.forEach(l => {
      l.id = KT.newId();
      S().journal.push(l);
    });
    if (KT.nvKemApply) KT.nvKemApply(lines, st.kem);
    KT.touch(true);
    const sk = sum().skip;
    UI.locPs();
    doneAt(lines, 'Đã ghi ' + lines.length + ' chứng từ vào sổ', sk);
    UI.render();
    UI.toast(
      'Đã ghi ' +
        lines.length +
        ' chứng từ' +
        (sk ? ', bỏ qua ' + sk + ' dòng chưa có TK đối ứng' : '') +
        '. Soát lại ở màn Kiểm tra dữ liệu.',
    );
  });
})(window);
