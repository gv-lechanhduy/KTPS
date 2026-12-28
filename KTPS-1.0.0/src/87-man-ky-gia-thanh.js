// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== KỲ TÍNH GIÁ THÀNH: chọn tháng, quý, năm; nhận ra dòng chuyển 621, 622, 623, 627 vào 154 bị trễ sang kỳ sau =====
   Cách tính nằm ở phần 11: A.kySX(ym), A.ketTre(), A.du62, A.giaThanh(ym), A.doiKySX(k). Phần này là ô chọn, cảnh báo K06 và cách sửa.
   Thông tư 133, 58 ghi chi phí thẳng vào 154 nên không có việc kết chuyển trễ. */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    A = KT.auto,
    S = () => KT.S,
    f = KT.f,
    DAI = { thang: 1, quy: 2, nam: 3 },
    chon = k => (S().company || {})[k] || 'thang';
  const TEN = { thang: 'từng tháng', quy: 'từng quý', nam: 'cả năm' },
    thg = m => m.slice(5) + '/' + m.slice(0, 4);

  /* ================= Ô CHỌN ================= */
  UI.KY_SX = [
    [
      'thang',
      'Từng tháng',
      'Chi phí tháng nào chuyển vào 154 ngay cuối tháng đó. Giá vốn nằm cùng tháng với doanh thu, xem lãi lỗ từng tháng được. Hợp với đa số công ty.',
    ],
    [
      'quy',
      'Từng quý',
      'Chi phí tháng 1, tháng 2 để ở 621, 622, 627, đến ngày cuối quý chuyển một lần. Lãi từng tháng trong quý chưa có giá vốn, xem lãi lỗ thì xem cả quý. Tháng nào nhập kho thành phẩm thì tính giá thành luôn tháng đó.',
    ],
    ['nam', 'Cả năm', 'Chuyển một lần vào ngày 31/12. Chỉ hợp khi một năm mới tính giá thành một lần, ví dụ theo mùa vụ.'],
  ];
  UI.co62 = () => !KT.cheDo || KT.cheDo(+UI.P().to.slice(0, 4)) === '99';
  UI.chonSX = () => {
    if (!UI.co62() || !(/^(SX|DV|XL)$/.test((S().company || {}).loaiHinh) || S().journal.some(l => /^62/.test(l.no)))) return '';
    const k = chon('kySX'),
      lech = DAI[k] > DAI[chon('kyKC')];
    return (
      '<div class="kc39"><label>Giá thành 154 tính theo <select data-c="kysx">' +
      Object.keys(TEN)
        .map(o => '<option value="' + o + '"' + (k === o ? ' selected' : '') + '>' + TEN[o] + '</option>')
        .join('') +
      '</select></label><span class="muted small">Hết kỳ này thì 621, 622, 627 phải hết số dư. Phần làm chưa xong để ở 154, qua tháng sau được.</span></div>' +
      (lech
        ? '<div class="notice warn small" style="margin:0 14px 10px">Giá thành tính ' +
          TEN[k] +
          ' mà 911 kết chuyển ' +
          TEN[chon('kyKC')] +
          ': lãi các tháng giữa kỳ chưa trừ giá vốn, đến cuối kỳ mới đúng. <button class="btn sm" data-a="kc41">Kết chuyển 911 ' +
          TEN[k] +
          ' luôn</button></div>'
        : '')
    );
  };
  UI.chg.kysx = el => {
    if (KT.readOnly) return UI.render();
    const k = el.value;
    let r;
    KT.motBuoc(() => {
      r = A.doiKySX(k);
    }, true);
    KT.logAct('Tính giá thành ' + TEN[k], r.moi.length, true);
    UI.render();
    UI.toast(
      'Giá thành tính ' +
        TEN[k] +
        '. ' +
        (r.moi.length
          ? 'Đã ghi lại ' + r.moi.length + ' kỳ.'
          : r.bo
            ? 'Đã bỏ ' + r.bo + ' lần kết chuyển cũ, sẽ ghi một lần khi hết kỳ.'
            : 'Áp dụng từ lần chạy bút toán tới.') +
        (S().lockedUntil && r.bo ? ' Kỳ đã khóa sổ giữ nguyên.' : ''),
    );
  };
  UI.act.kc41 = () => UI.chg.kykc({ value: chon('kySX') });

  /* ================= CẢNH BÁO K06 ================= */
  KT.soat.push(out => {
    if (KT.cheDo && !/^99$/.test(KT.cheDo(+String(KT.compute().last || D.today()).slice(0, 4)))) return;
    const tre = A.ketTre();
    if (!tre.size) return;
    S().journal.forEach(j => {
      const ps = tre.get(j.id);
      if (!ps) return;
      const ng = D.parse(j.ng),
        nay = ng.slice(0, 7),
        sai = ps.filter(p => A.kySX(p.m).key !== A.kySX(nay).key);
      if (!sai.length) return;
      const p = sai[0],
        cung = p.m.slice(0, 4) === nay.slice(0, 4),
        quy = cung && D.quarter(p.m) === D.quarter(nay);
      out.push({
        sev: 'warn',
        code: 'K06',
        group: 'Kết chuyển',
        msg:
          'Chi phí ' +
          p.a +
          ' của ' +
          sai.map(x => 'tháng ' + thg(x.m) + ' (' + f(x.st) + ')').join(', ') +
          ' đến ' +
          D.fmt(ng) +
          ' mới chuyển vào ' +
          String(j.no).slice(0, 3) +
          ', nên cuối tháng ' +
          p.m.slice(5) +
          ' tài khoản ' +
          p.a +
          ' vẫn còn số dư.',
        fix:
          'Hết kỳ tính giá thành thì ' +
          p.a +
          ' phải hết số dư. Dòng kết chuyển ghi ngày cuối tháng có chi phí; việc chưa xong thì để dở dang ở 154 rồi tháng sau mới chuyển sang 632.' +
          (quy
            ? ' Công ty tính giá thành theo quý thì chọn lại kỳ, dòng này giữ nguyên được.'
            : cung
              ? ''
              : ' Hai tháng này khác năm nên bắt buộc phải sửa.'),
        id: j.id,
        ct: j.ct,
        date: ng,
        go: 'ps',
      });
    });
  });
  KT.fix.propose.boc((tiep, i) => {
    if (i.code !== 'K06') return tiep(i);
    const j = S().journal.find(l => l.id === i.id),
      ps = j && A.ketTre().get(j.id);
    if (!ps) return null;
    const nay = D.parse(j.ng).slice(0, 7),
      m = ps[0].m,
      lk = S().lockedUntil || '',
      O = [];
    if (!ps.some(p => lk && D.eom(p.m) <= lk)) O.push(['ngay', 'Đổi ngày kết chuyển về ' + ps.map(p => D.fmt(D.eom(p.m))).join(', ')]);
    if (D.quarter(m) === D.quarter(nay) && m.slice(0, 4) === nay.slice(0, 4)) O.push(['quy', 'Giữ nguyên, tính giá thành theo quý']);
    else if (m.slice(0, 4) === nay.slice(0, 4)) O.push(['nam', 'Giữ nguyên, tính giá thành cả năm']);
    if (!O.length)
      return {
        key: 'K06|' + i.id,
        desc: 'Tháng ' + thg(m) + ' đã khóa sổ. Mở khóa sổ ở Công ty và hệ thống, rồi đổi ngày dòng này về ' + D.fmt(D.eom(m)) + '.',
        fields: [],
      };
    return {
      key: 'K06|' + i.id,
      desc:
        O[0][0] === 'ngay'
          ? 'Kết chuyển là bút toán nội bộ cuối tháng, ghi ngày cuối tháng dù lập sau vài hôm.'
          : 'Tháng ' + thg(m) + ' đã khóa sổ nên không đổi ngày được.',
      fields: [{ k: 'act', label: 'Cách', ty: 'sel', opts: O, value: O[0][0] }],
      apply: v => {
        if (v.act === 'quy' || v.act === 'nam') {
          A.doiKySX(v.act);
          return '';
        }
        let con = KT.rnd(KT.num(j.st));
        const them = [],
          J = S().journal;
        ps.forEach((p, n) => {
          const st = n === ps.length - 1 && con - p.st < 1 ? con : KT.rnd(p.st);
          con -= st;
          them.push(Object.assign({}, j, { id: KT.newId(), ng: D.eom(p.m), st, mod: D.today() }));
        });
        if (con < 1) {
          Object.assign(j, { ng: them[0].ng, st: them[0].st, mod: them[0].mod });
          them.shift();
          J.splice(J.indexOf(j) + 1, 0, ...them);
        } else {
          j.st = con;
          J.splice(J.indexOf(j), 0, ...them);
        }
        KT.touch(true);
        KT.autoResync();
        return '';
      },
    };
  });
})(window);
