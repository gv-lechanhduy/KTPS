// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== TỰ TRÍCH THUẾ GTGT =====
   Dòng mua/bán có thuế suất → tự thêm (và giữ khớp) dòng thuế: mua Nợ 1331 (1332 nếu TSCĐ) / Có TK thanh toán; bán Nợ TK thu / Có 33311.
   Không thêm khi chứng từ đã có dòng thuế nhập tay. Dòng thuế tự thêm mang vatOf = id dòng gốc; sửa tay số thuế thì thôi tự cập nhật (vatManual). */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    E = KT.esc,
    S = () => KT.S,
    f = KT.f;
  const ok = a => {
    if (KT.acc.has(a)) return a;
    for (let n = a.length - 1; n >= 3; n--) if (KT.acc.has(a.slice(0, n))) return a.slice(0, n);
    return a;
  };
  KT.VAT_RATES = ['10', '8', '5', '0', 'KCT', 'KKKNT', 'KHD'];
  const RATE = t =>
    ({ 0: 0, 5: 0.05, 8: 0.08, 10: 0.1 })[
      String(t == null ? '' : t)
        .replace('%', '')
        .trim()
    ];
  KT.vatRate = RATE;
  const kindOf = j => {
    const no = String(j.no || ''),
      co = String(j.co || '');
    if (/^(133|3331)/.test(no) || /^(133|3331)/.test(co)) return '';
    if (/^(511|711)/.test(co) && /^(11|13|33|14)/.test(no)) return 'out'; // 515 (lãi tiền gửi, cổ tức, chênh lệch tỷ giá) không chịu thuế GTGT: không đề xuất tách thuế
    if (/^(15|21|24|6|8)/.test(no) && !/^(632|635|811|821|214)/.test(no) && /^(11|331|141|338|336)/.test(co)) return 'in';
    return '';
  };
  const NOVAT =
    /(luong|bhxh|bhyt|bhtn|bao hiem|kpcd|cong doan|thue|le phi|mon bai|khau hao|lai vay|tra lai|phan bo|ket chuyen|tam ung|hoan ung|chiet khau|hoa hong|phat|boi thuong|tien coc|dat coc|ky quy|gop von|von gop|vay|hoc phi|tu thien|ung ho)/;
  KT.vatCand = j =>
    !j.tag &&
    KT.tax.khauTru(D.parse(j.ng) || D.today()) &&
    !j.vatOf &&
    !!kindOf(j) &&
    KT.num(j.st) > 0 &&
    !NOVAT.test(KT.imp.norm(j.dg || '')) &&
    String(j.thue || '').toUpperCase() !== 'KCT' &&
    String(j.thue || '').toUpperCase() !== 'KHD';
  KT.vatKind = kindOf;
  const findVat = (j, kind, amt) =>
    S().journal.find(
      x =>
        x !== j &&
        !x.vatOf &&
        (D.parse(x.ng) || '') === (D.parse(j.ng) || '') &&
        (kind === 'in' ? /^133/.test(x.no) : /^(3331|333$)/.test(x.co)) &&
        ((j.ct && x.ct === j.ct) || (j.hd && x.hd === j.hd) || Math.abs(KT.num(x.st) - amt) <= 1),
    );
  /** đồng bộ dòng thuế của dòng gốc j. Trả về 'add' | 'upd' | 'del' | '' */
  KT.vatSync = (j, opt) => {
    if (!j || j.tag || j.vatOf || !KT.tax.khauTru(D.parse(j.ng) || D.today())) return '';
    const J = S().journal,
      r = RATE(j.thue),
      kind = kindOf(j),
      base = KT.num(j.st);
    let v = J.find(x => x.vatOf === j.id);
    if (!r || !kind || !(base > 0)) {
      if (v && !v.vatManual) {
        J.splice(J.indexOf(v), 1);
        return 'del';
      }
      return '';
    }
    const amt = opt && opt.amt != null ? KT.rnd(opt.amt) : KT.rnd(base * r);
    if (!v) {
      if (findVat(j, kind, amt)) return '';
      v = { id: KT.newId(), vatOf: j.id, mod: D.today() };
      J.splice(J.indexOf(j) + 1, 0, v);
      var added = 1;
    }
    const keepAmt = v.vatManual && !(opt && opt.force) && !added; // số thuế sửa tay: chỉ đồng bộ thông tin, giữ số tiền
    Object.assign(v, {
      ct: j.ct || '',
      ng: j.ng,
      dg: 'Thuế GTGT ' + j.thue + '% – ' + String(j.dg || '').slice(0, 80),
      hd: j.hd || '',
      kh: j.kh || '',
      nhd: j.nhd || '',
      dt: j.dt || '',
      dn: j.dn || '',
      dc: j.dc || '',
      thue: j.thue,
      gt: base,
      lc: j.lc || '',
    });
    if (!keepAmt) v.st = amt;
    if (kind === 'in') {
      v.no = ok(/^21/.test(j.no) ? '1332' : '1331');
      v.co = j.co;
    } else {
      v.no = j.no;
      v.co = ok('33311');
    }
    if (opt && opt.amt != null && Math.abs(opt.amt - KT.rnd(base * r)) >= 1) v.vatManual = 1;
    return added ? 'add' : 'upd';
  };
  /* Sổ PS: khi sửa dòng có thuế suất → tự thêm / cập nhật dòng thuế; tùy chọn “số tiền đã gồm thuế” tách ngược */
  UI.chg.psf.boc((tiep, el) => {
    const tr = el.closest('tr'),
      j = tr ? S().journal[+tr.dataset.i] : null,
      k = el.dataset.k;
    if (j && j.vatOf && k === 'st') {
      tiep(el);
      j.vatManual = 1;
      return;
    }
    tiep(el);
    if (!j || j.tag) return;
    if (k === 'st' && UI.ps && UI.ps.gross && RATE(j.thue) && kindOf(j)) {
      const r = RATE(j.thue);
      j.st = KT.rnd(KT.num(j.st) / (1 + r));
    }
    if (!['thue', 'st', 'no', 'co', 'ct', 'ng', 'hd', 'kh', 'nhd', 'dt', 'dn', 'dc', 'dg'].includes(k)) return;
    const x = KT.vatSync(j);
    if (x) {
      KT.touch(true);
      UI.render();
      if (x === 'add')
        UI.toast('Đã tự thêm dòng thuế GTGT ' + j.thue + '% (' + f(KT.rnd(KT.num(j.st) * RATE(j.thue))) + '). Bấm Hoàn tác nếu không cần.');
      else if (x === 'del') UI.toast('Đã bỏ dòng thuế tự thêm vì dòng gốc không còn thuế suất');
    }
  });

  /* ---- công cụ “Trích thuế GTGT” cho các dòng mua/bán chưa có dòng thuế ---- */
  let TL = [];
  UI.act.vatext = () => {
    const J = S().journal,
      lk = S().lockedUntil;
    TL = J.filter(
      j =>
        KT.vatCand(j) &&
        !(lk && (D.parse(j.ng) || '') <= lk) &&
        !(RATE(j.thue) === 0) &&
        !J.some(x => x.vatOf === j.id) &&
        !findVat(j, kindOf(j), KT.rnd(KT.num(j.st) * (RATE(j.thue) || 0.1))) &&
        !findVat(j, kindOf(j), KT.rnd(KT.num(j.st) - KT.num(j.st) / 1.1)),
    );
    if (!TL.length) {
      UI.toast('Không có dòng mua/bán nào thiếu dòng thuế GTGT');
      return;
    }
    const opt = v =>
      KT.VAT_RATES.map(
        r =>
          '<option value="' +
          r +
          '"' +
          (String(v) === r ? ' selected' : '') +
          '>' +
          (RATE(r) != null ? r + '%' : r === 'KHD' ? 'Không có hóa đơn GTGT' : r) +
          '</option>',
      ).join('');
    UI.modal(
      'Trích thuế GTGT cho ' + TL.length + ' dòng mua/bán chưa có dòng thuế',
      '<p class="small muted">Chọn thuế suất và cho biết số tiền đang ghi là <b>giá chưa thuế</b> hay <b>đã gồm thuế</b> (phần mềm tách ngược). 8% chỉ áp dụng trong thời gian giảm thuế và cho hàng hóa, dịch vụ thuộc diện giảm; 0%, KCT, KKKNT không tạo dòng thuế.</p>' +
        '<div class="tw" style="max-height:55vh"><table class="t" id="vxt"><thead><tr><th><input type="checkbox" checked data-c="vxall"></th><th>Ngày</th><th>Diễn giải</th><th>Loại</th><th>TK</th><th class="r">Số tiền</th><th>Thuế suất</th><th>Số tiền là</th><th class="r">Thuế</th></tr></thead><tbody>' +
        TL.map((j, k) => {
          const r = j.thue != null && j.thue !== '' ? j.thue : '10',
            gr = !!(UI.ps && UI.ps.gross),
            st0 = KT.num(j.st),
            a0 = gr ? st0 - KT.rnd(st0 / (1 + (RATE(r) || 0))) : KT.rnd(st0 * (RATE(r) || 0));
          return (
            '<tr data-k="' +
            k +
            '"><td><input type="checkbox" class="vxck" checked></td><td class="nw">' +
            D.fmt(D.parse(j.ng) || '') +
            '</td><td>' +
            E(String(j.dg || '').slice(0, 60)) +
            (j.hd ? '<div class="muted small">HĐ ' + E(j.hd) + '</div>' : '') +
            '</td><td>' +
            (kindOf(j) === 'in' ? 'Mua vào' : 'Bán ra') +
            '</td><td class="nw">' +
            E(j.no + '/' + j.co) +
            '</td><td class="r">' +
            f(KT.num(j.st)) +
            '</td><td><select class="vxr" data-c="vxcalc">' +
            opt(r) +
            '</select></td><td><select class="vxm" data-c="vxcalc"><option value="net">Chưa thuế</option><option value="gross"' +
            (gr ? ' selected' : '') +
            '>Đã gồm thuế</option></select></td><td class="r"><input class="vxa" size="10" value="' +
            f(a0) +
            '"></td></tr>'
          );
        }).join('') +
        '</tbody></table></div>',
      '<button class="btn" data-a="close">Hủy</button><button class="btn pri" data-a="vxok">Ghi dòng thuế cho các dòng đã chọn</button>',
      true,
    );
  };
  UI.chg.vxall = el =>
    document.querySelectorAll('.vxck').forEach(x => {
      x.checked = el.checked;
    });
  UI.chg.vxcalc = el => {
    const tr = el.closest('tr'),
      j = TL[+tr.dataset.k],
      r = RATE(tr.querySelector('.vxr').value) || 0,
      g = tr.querySelector('.vxm').value === 'gross',
      st = KT.num(j.st);
    tr.querySelector('.vxa').value = f(g ? st - KT.rnd(st / (1 + r)) : KT.rnd(st * r));
  };
  UI.act.vxok = () => {
    KT.snapshot();
    let n = 0;
    document.querySelectorAll('#vxt tr[data-k]').forEach(tr => {
      if (!tr.querySelector('.vxck').checked) return;
      const j = TL[+tr.dataset.k],
        rv = tr.querySelector('.vxr').value,
        r = RATE(rv),
        g = tr.querySelector('.vxm').value === 'gross',
        a = KT.num(tr.querySelector('.vxa').value);
      j.thue = rv;
      if (!r) {
        j.mod = D.today();
        return;
      }
      if (g) j.st = KT.rnd(KT.num(j.st) - a);
      j.mod = D.today();
      if (KT.vatSync(j, { amt: a, force: 1 })) n++;
    });
    KT.logAct && KT.logAct('Trích thuế GTGT cho ' + n + ' dòng', n, true);
    KT.touch(true);
    UI.closeModal();
    UI.render();
    UI.toast('Đã thêm ' + n + ' dòng thuế GTGT');
  };
  /* dán bảng PS: tự trích dòng thuế cho dòng có thuế suất mà chứng từ chưa có dòng thuế */
  KT.vatAfterImport = rows => {
    let n = 0;
    rows.forEach(j => {
      if (KT.vatSync(j) === 'add') n++;
    });
    return n;
  };
})(window);
