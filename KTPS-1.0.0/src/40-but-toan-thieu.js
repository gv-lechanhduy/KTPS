// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== BỔ SUNG TỰ ĐỘNG: gợi ý số dư đầu kỳ và bút toán thiếu =====
   KT.fill.opening()  quét sổ PS: tiền, tồn kho, công nợ bị âm/ngược chiều → đề xuất số dư đầu kỳ + dòng cân đối vốn 411
   KT.fill.missing()  kết chuyển 911 thiếu/sai (so với số phát sinh thật), thuế GTGT thiếu, bút toán tự động chưa sinh
   Không tự ghi: người dùng xem trước, tick chọn, sửa số rồi mới áp dụng (hoàn tác được). */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    E = KT.esc,
    $ = UI.$,
    S = () => KT.S,
    f = KT.f,
    num = KT.num;
  const fill = (KT.fill = {});
  const ymOf = l => l.date.slice(0, 7);
  const walk = (arr, start, key) => {
    let run = start,
      min = start,
      at = '',
      i = 0;
    while (i < arr.length) {
      const d = arr[i].d;
      while (i < arr.length && arr[i].d === d) {
        run += arr[i][key];
        i++;
      }
      if (run < min) {
        min = run;
        at = d;
      }
    }
    return { min, at, end: run };
  };

  /* ---------- 1. SỐ DƯ ĐẦU KỲ ---------- */
  fill.opening = () => {
    const L = KT.compute(),
      op = S().opening,
      out = [];
    const opNet = (tk, dt, vt) =>
      op
        .filter(o => o.tk === tk && (dt == null || (o.dt || '') === dt) && (vt == null || (o.vt || '') === vt))
        .reduce((s, o) => s + num(o.no) - num(o.co), 0);
    const opQty = (tk, vt) => op.filter(o => o.tk === tk && (o.vt || '') === vt).reduce((s, o) => s + num(o.sl), 0);
    const ev = new Map();
    const push = (key, meta, d, q, v) => {
      let e = ev.get(key);
      if (!e) {
        e = { meta, a: [] };
        ev.set(key, e);
      }
      e.a.push({ d, q, v });
    };
    const isCash = a => /^11[12]/.test(a),
      isStock = a => /^15[2356]/.test(a),
      isDebt = a => /^(131|331|334|141)/.test(a),
      isOth = a => /^(154|133[12]?|242|3382|3383|3384|3386|3335|3331|33311|335)$/.test(a);
    for (const l of L.lines) {
      if (l.close) continue;
      for (const [sg, a, p] of [
        [1, l.no, l.dn || l.pt],
        [-1, l.co, l.dc || l.pt],
      ]) {
        if (isCash(a)) push('T|' + a, { tk: a }, l.date, 0, sg * l.st);
        else if (isStock(a) && l.vt) push('K|' + a + '|' + l.vt, { tk: a, vt: l.vt }, l.date, sg * l.sl, sg * (l.amt || l.st));
        else if (isDebt(a)) push('C|' + a + '|' + (p || ''), { tk: a, dt: p || '' }, l.date, 0, sg * l.st);
        else if (isOth(a)) push('G|' + a, { tk: a }, l.date, 0, sg * l.st);
      }
    }
    for (const [key, e] of ev) {
      const m = e.meta,
        kind = key[0];
      if (kind === 'T') {
        const w = walk(e.a, opNet(m.tk, null, null), 'v');
        if (w.min < -0.5)
          out.push({
            tk: m.tk,
            dt: '',
            vt: '',
            sl: '',
            side: 'N',
            amt: KT.rnd(-w.min),
            use: false,
            kind: 'Tiền',
            why: 'Số dư ' + m.tk + ' âm ' + f(KT.rnd(-w.min)) + ' vào ngày ' + D.fmt(w.at) + ': trước đó phải có tiền sẵn.',
          });
      } else if (kind === 'K') {
        const w = walk(e.a, opQty(m.tk, m.vt), 'q');
        if (w.min < -1e-6) {
          const needQ = Math.round(-w.min * 1000) / 1000;
          let q = 0,
            v = 0;
          e.a.forEach(x => {
            if (x.q > 0 && x.v > 0) {
              q += x.q;
              v += x.v;
            }
          });
          const it = S().items.find(i => i.code === m.vt);
          const unit = q > 0 ? v / q : it ? num(it.giaMua) : 0;
          out.push({
            tk: m.tk,
            dt: '',
            vt: m.vt,
            sl: needQ,
            side: 'N',
            amt: KT.rnd(needQ * unit),
            use: false,
            kind: 'Tồn kho',
            why:
              'Mã ' +
              m.vt +
              ' xuất nhiều hơn nhập ' +
              needQ +
              ' (thấp nhất ngày ' +
              D.fmt(w.at) +
              ').' +
              (unit ? ' Giá trị ước theo đơn giá nhập bình quân.' : ' Chưa có đơn giá để ước giá trị, hãy nhập tay.'),
          });
        }
      } else if (kind === 'G') {
        // 154, thuế, BH, chi phí trả trước…: số dư ngược chiều bình thường nghĩa là còn thiếu số dư đầu kỳ
        const end = opNet(m.tk, null, null) + e.a.reduce((x, y) => x + y.v, 0),
          dn = /^(154|133|242)/.test(m.tk);
        if (dn && end < -0.5)
          out.push({
            tk: m.tk,
            dt: '',
            vt: '',
            sl: '',
            side: 'N',
            amt: KT.rnd(-end),
            use: false,
            kind: 'Khác',
            why:
              'TK ' +
              m.tk +
              ' bị ghi Có nhiều hơn Nợ ' +
              f(KT.rnd(-end)) +
              (m.tk === '154'
                ? ': chi phí dở dang cuối kỳ trước (ví dụ chi phí lương tháng 12 chưa kết chuyển) được kết chuyển ở kỳ này nhưng chưa có số dư đầu kỳ.'
                : ': thường do thiếu số dư đầu kỳ.'),
          });
        if (!dn && end > 0.5)
          out.push({
            tk: m.tk,
            dt: '',
            vt: '',
            sl: '',
            side: 'C',
            amt: KT.rnd(end),
            use: false,
            kind: 'Khác',
            why:
              'TK ' +
              m.tk +
              ' bị ghi Nợ nhiều hơn Có ' +
              f(KT.rnd(end)) +
              ': thường do đã nộp hoặc đã trả khoản còn nợ từ kỳ trước mà chưa có số dư đầu kỳ.',
          });
      } else {
        const end = opNet(m.tk, m.dt, null) + e.a.reduce((s, x) => s + x.v, 0),
          debitNormal = /^(131|141)/.test(m.tk);
        if (debitNormal && end < -0.5)
          out.push({
            tk: m.tk,
            dt: m.dt,
            vt: '',
            sl: '',
            side: 'N',
            amt: KT.rnd(-end),
            use: false,
            kind: 'Công nợ',
            why:
              (m.tk === '131' ? 'Khách trả/ghi giảm nhiều hơn đã ghi bán' : 'Hoàn ứng nhiều hơn đã tạm ứng') +
              ' ' +
              f(KT.rnd(-end)) +
              '. Nếu đó là khoản còn nợ từ trước kỳ thì tick chọn; nếu là khách ứng trước thì bỏ qua.',
          });
        if (!debitNormal && end > 0.5)
          out.push({
            tk: m.tk,
            dt: m.dt,
            vt: '',
            sl: '',
            side: 'C',
            amt: KT.rnd(end),
            use: false,
            kind: 'Công nợ',
            why:
              (m.tk === '331' ? 'Đã trả nhà cung cấp nhiều hơn đã ghi mua' : 'Đã trả lương nhiều hơn đã tính') +
              ' ' +
              f(KT.rnd(end)) +
              '. Nếu đó là khoản còn nợ từ trước kỳ thì tick chọn; nếu là ứng trước thì bỏ qua.',
          });
      }
    }
    const order = { Tiền: 0, 'Tồn kho': 1, 'Công nợ': 2, Khác: 3 };
    out.sort((a, b) => order[a.kind] - order[b.kind] || (a.tk + a.dt + a.vt < b.tk + b.dt + b.vt ? -1 : 1));
    return out;
  };
  const vonAcc = () => (dk.acc && KT.acc.has(dk.acc) ? dk.acc : ['411', '4111'].find(a => KT.acc.has(a)) || '');

  const dk = { list: [], bal: false, acc: '411' };
  const dkDiff = () => {
    let d = S().opening.reduce((s, o) => s + num(o.no) - num(o.co), 0);
    dk.list.forEach(e => {
      if (e.use) d += (e.side === 'N' ? 1 : -1) * num(e.amt);
    });
    return KT.rnd(d);
  };
  const dkBody = () => {
    if (!dk.list.length && Math.abs(dkDiff()) < 1)
      return '<div class="notice ok">Không phát hiện chỗ nào thiếu số dư đầu kỳ: tiền, tồn kho không bị âm, công nợ không bị ngược chiều, và số dư đầu kỳ đang cân.</div>';
    const diff = dkDiff(),
      acc = vonAcc();
    const rows = dk.list
      .map(
        (e, i) =>
          '<tr data-i="' +
          i +
          '" class="' +
          (e.use ? '' : 'faint') +
          '"><td class="c"><input type="checkbox" data-c="fdkuse"' +
          (e.use ? ' checked' : '') +
          '></td><td><span class="pill ' +
          (e.kind === 'Công nợ' ? 'soon' : 'info') +
          '">' +
          e.kind +
          '</span></td><td class="nw"><b>' +
          E(e.tk) +
          '</b> ' +
          E(e.dt || e.vt || '') +
          '</td><td class="r">' +
          (e.vt ? '<input data-c="fdkf" data-k="sl" class="num" size="7" value="' + E(String(e.sl).replace('.', ',')) + '">' : '') +
          '</td><td class="r">' +
          (e.side === 'N' ? '<input data-c="fdkf" data-k="amt" class="num" size="12" value="' + f(e.amt) + '">' : '') +
          '</td><td class="r">' +
          (e.side === 'C' ? '<input data-c="fdkf" data-k="amt" class="num" size="12" value="' + f(e.amt) + '">' : '') +
          '</td><td class="small muted">' +
          E(e.why) +
          '</td></tr>',
      )
      .join('');
    const vonLines = KT.compute().lines.filter(l => /^411/.test(l.co) && !l.close),
      vonSum = vonLines.reduce((x, l) => x + l.st, 0);
    const accSel =
      '<select data-c="fdkacc">' +
      [
        ['411', '411 Vốn góp'],
        ['421', '421 LNST chưa phân phối'],
        ['341', '341 Vay, nợ thuê tài chính'],
        ['3388', '3388 Phải trả khác'],
      ]
        .filter(a => KT.acc.has(a[0]))
        .map(a => '<option value="' + a[0] + '"' + (a[0] === acc ? ' selected' : '') + '>' + a[1] + '</option>')
        .join('') +
      '</select>';
    const balRow =
      acc && Math.abs(diff) >= 1
        ? '<tr class="' +
          (dk.bal ? '' : 'faint') +
          '"><td class="c"><input type="checkbox" data-c="fdkbal"' +
          (dk.bal ? ' checked' : '') +
          '></td><td><span class="pill ok">Cân đối</span></td><td class="nw">' +
          accSel +
          '</td><td></td><td class="r">' +
          (diff < 0 ? f(-diff) : '') +
          '</td><td class="r">' +
          (diff > 0 ? f(diff) : '') +
          '</td><td class="small muted">Tổng dư Nợ lệch dư Có ' +
          f(Math.abs(diff)) +
          '. Dòng này chỉ để số dư đầu kỳ cân, <b>không tick sẵn</b>; chọn đúng nguồn hình thành tài sản (vốn, lợi nhuận chưa phân phối, vay…).</td></tr>'
        : '';
    const warn411 = vonLines.length
      ? '<div class="notice warn small" style="margin-bottom:8px">Sổ PS đã có <b>' +
        vonLines.length +
        '</b> dòng ghi tăng vốn (Có 411) tổng ' +
        f(vonSum) +
        '. Nếu doanh nghiệp mới thành lập và vốn được nhập bằng chứng từ như vậy thì <b>không cần</b> số dư đầu kỳ cho phần đó; tick dòng cân đối 411 sẽ làm vốn bị ghi hai lần.</div>'
      : '';
    return (
      warn411 +
      '<div class="row" style="margin-bottom:6px"><div class="muted small" style="flex:1">Chưa tick sẵn dòng nào: bạn xem từng dòng rồi mới chọn. Tiền hoặc tồn kho bị âm thường là thiếu số dư đầu kỳ; công nợ chỉ là nghi vấn (có thể là khách ứng trước). Sửa số tiền, số lượng nếu cần; số nhập vào dòng đã có sẽ được cộng dồn.</div><button class="btn sm" data-a="fdkall" data-v="1">Chọn tất cả</button><button class="btn sm" data-a="fdkall" data-v="">Bỏ chọn</button></div><div class="tw" style="max-height:46vh"><table class="t"><thead><tr><th></th><th>Loại</th><th>TK / đối tượng / mã hàng</th><th class="r">SL</th><th class="r">Dư Nợ</th><th class="r">Dư Có</th><th>Lý do</th></tr></thead><tbody>' +
      rows +
      balRow +
      '</tbody></table></div>'
    );
  };
  const dkPaint = () => {
    const b = $('#fdkbody');
    if (b) b.innerHTML = dkBody();
    const g = $('#fdkgo');
    if (g) {
      const n = dk.list.filter(e => e.use).length + (dk.bal && Math.abs(dkDiff()) >= 1 && vonAcc() ? 1 : 0);
      g.textContent = n ? 'Ghi ' + n + ' dòng vào số dư đầu kỳ' : 'Ghi vào số dư đầu kỳ';
      g.disabled = !n;
    }
  };
  UI.act.filldk = () => {
    dk.list = fill.opening();
    dk.bal = false;
    dk.acc = '411';
    UI.modal(
      'Gợi ý số dư đầu kỳ từ sổ PS',
      '<div id="fdkbody">' + dkBody() + '</div>',
      '<button class="btn" data-a="close">Hủy</button><button class="btn pri" id="fdkgo" data-a="fdkgo" disabled>Ghi vào số dư đầu kỳ</button>',
      true,
    );
    dkPaint();
  };
  UI.chg.fdkuse = el => {
    dk.list[+el.closest('tr').dataset.i].use = el.checked;
    dkPaint();
  };
  UI.chg.fdkbal = el => {
    dk.bal = el.checked;
    dkPaint();
  };
  UI.chg.fdkacc = el => {
    dk.acc = el.value;
    dkPaint();
  };
  UI.act.fdkall = el => {
    dk.list.forEach(e => {
      e.use = !!el.dataset.v;
    });
    dkPaint();
  };
  UI.chg.fdkf = el => {
    const e = dk.list[+el.closest('tr').dataset.i];
    if (!e) return;
    e[el.dataset.k] = el.dataset.k === 'sl' ? num(el.value) : KT.rnd(num(el.value));
    dkPaint();
  };
  UI.act.fdkgo = () => {
    const op = S().opening;
    const items = dk.list
      .filter(e => e.use)
      .map(e => ({ tk: e.tk, dt: e.dt || '', vt: e.vt || '', sl: e.sl, no: e.side === 'N' ? e.amt : 0, co: e.side === 'C' ? e.amt : 0 }));
    const diff = dkDiff(),
      acc = vonAcc();
    if (dk.bal && acc && Math.abs(diff) >= 1)
      items.push({ tk: acc, dt: '', vt: '', sl: '', no: diff < 0 ? -diff : 0, co: diff > 0 ? diff : 0 });
    if (!items.length) return;
    KT.snapshot();
    items.forEach(it => {
      const o = op.find(x => x.tk === it.tk && (x.dt || '') === it.dt && (x.vt || '') === it.vt);
      if (o) {
        o.no = num(o.no) + it.no;
        o.co = num(o.co) + it.co;
        if (it.sl !== '') o.sl = num(o.sl) + num(it.sl);
      } else op.push({ tk: it.tk, dt: it.dt, vt: it.vt, sl: it.sl, no: it.no, co: it.co });
    });
    KT.touch(true);
    UI.closeModal();
    UI.sub.dm = 'dk';
    if (UI.at !== 'dm') UI.go('dm');
    else UI.render();
    UI.toast('Đã ghi ' + items.length + ' dòng số dư đầu kỳ. Có thể hoàn tác.');
  };

  /* ---------- 2. BÚT TOÁN THIẾU ---------- */
  fill.missing = () => {
    const L = KT.compute(),
      A = KT.auto,
      J = S().journal,
      out = [],
      todo = [];
    const mons = [...new Set(L.lines.map(ymOf))].sort();
    const isPnl = (no, co) => (no === '911' && co === '421') || (no === '421' && co === '911');
    const key = (no, co) => (isPnl(no, co) ? 'PNL' : no + '>' + co);
    const nextCt = pre => {
      let mx = 0;
      J.forEach(l => {
        const m = String(l.ct || '').match(new RegExp('^' + pre.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '/(\\d+)$'));
        if (m) mx = Math.max(mx, +m[1]);
      });
      return mx;
    };
    // (a) kết chuyển 911 làm tay đang thiếu hoặc sai
    new Map(
      mons.map(m => {
        const k = A.kyKC(m);
        return [k.key, k];
      }),
    ).forEach(ky => {
      const m = ky.cuoi,
        nh = 'Kết chuyển 911 ' + ky.ten,
        Ky = ky.ten[0].toUpperCase() + ky.ten.slice(1),
        nay = ky.dau === ky.cuoi ? 'tháng' : 'kỳ';
      const exLines = L.lines.filter(l => ymOf(l) >= ky.dau && ymOf(l) <= m && (l.close || (l.no === '511' && l.co === '521')));
      if (!exLines.length) return; // chưa kết chuyển: xem mục T06
      if (exLines.some(l => l.tag && l.tag.startsWith('auto-kc:'))) return; // đã có bút toán tự động: dùng mục Bút toán tự động
      const cl = A.closing(ky.from, ky.to, ky.ten, { gross: true });
      const used = new Set();
      let nxt = null;
      cl.lines.forEach(e => {
        const k = key(e.no, e.co),
          ex = exLines.filter(l => key(l.no, l.co) === k);
        used.add(k);
        const sum = ex.reduce((s, l) => s + l.st, 0);
        if (ex.length && ex.every(l => l.no === e.no && l.co === e.co) && Math.abs(sum - e.st) < 1) return;
        if (ex.length === 1) {
          const j = J.find(x => x.id === ex[0].id);
          if (j) {
            out.push({
              type: 'edit',
              grp: nh,
              id: j.id,
              ct: j.ct,
              was: { no: j.no, co: j.co, st: num(j.st) },
              now: { no: e.no, co: e.co, st: e.st },
              dg: j.dg,
              m,
              why: 'Số kết chuyển ' + (num(j.st) ? f(num(j.st)) : 'đang trống') + ' không khớp phát sinh thực tế của ' + nay + '.',
              use: false,
            });
            return;
          }
        }
        if (!ex.length) {
          const pre = (exLines.find(l => l.ct) || {}).ct;
          const vk = pre ? KT.vkey(pre) : '';
          let ct = e.ct;
          if (vk) {
            if (nxt == null) nxt = nextCt(vk);
            nxt++;
            ct = vk + '/' + String(nxt).padStart(3, '0');
          }
          out.push({
            type: 'add',
            grp: nh,
            line: { ct, ng: e.ng, no: e.no, co: e.co, st: e.st, dg: e.dg },
            m,
            why: 'Chưa có dòng kết chuyển này nhưng ' + nay + ' có phát sinh.',
            use: false,
          });
          return;
        }
        if (e.st - sum >= 1 && !isPnl(e.no, e.co))
          out.push({
            type: 'add',
            grp: nh,
            line: { ct: ex[0].ct, ng: e.ng, no: e.no, co: e.co, st: KT.rnd(e.st - sum), dg: e.dg + ' (bổ sung phần thiếu)' },
            m,
            why: 'Đã kết chuyển ' + f(sum) + ', phát sinh thực tế ' + f(e.st) + '.',
            use: false,
          });
        else
          todo.push({
            msg:
              Ky +
              ': kết chuyển ' +
              e.no +
              '/' +
              e.co +
              ' đang ' +
              f(sum) +
              ' nhưng phát sinh thực tế ' +
              f(e.st) +
              ' (nhiều dòng, cần xem tay).',
            go: 'ps',
          });
      });
      if (out.some(e => e.m === m))
        out.push({
          type: 'replace',
          grp: nh,
          m,
          tag: cl.tag,
          lines: cl.lines,
          ids: exLines.map(l => l.id),
          why:
            'Cách khác, không xung đột với Bút toán tự động: xóa ' +
            exLines.length +
            ' dòng kết chuyển làm tay của ' +
            nay +
            ' này và sinh lại bằng bút toán tự động (số liệu luôn khớp phát sinh). Chọn cách này thì bỏ chọn các dòng sửa/thêm của ' +
            nay +
            '.',
          use: false,
        });
      exLines.forEach(l => {
        const k = key(l.no, l.co);
        if (!used.has(k) && l.st > 0)
          todo.push({
            msg: Ky + ': dòng kết chuyển ' + l.no + '/' + l.co + ' (' + f(l.st) + ') không có phát sinh tương ứng trong tháng.',
            go: 'ps',
            ct: l.ct,
          });
      });
    });
    // (b) hóa đơn có thuế suất nhưng thiếu dòng thuế GTGT
    const byCt = {};
    L.lines.forEach(l => {
      if (l.ct) (byCt[l.ct] = byCt[l.ct] || []).push(l);
    });
    const in133 = KT.acc.has('1331') ? '1331' : '133';
    Object.keys(byCt).forEach(ct => {
      const g = byCt[ct];
      if (g.some(l => l.tag)) return;
      const rated = g.find(
        l => /^\d+(\.\d+)?$/.test(String(l.thue || '').trim()) && num(l.thue) > 0 && !l.no.startsWith('133') && !l.co.startsWith('3331'),
      );
      if (!rated || g.some(l => l.no.startsWith('133') || l.co.startsWith('3331'))) return;
      const amt = KT.rnd((rated.st * num(rated.thue)) / 100);
      if (!amt) return;
      let no, co, side;
      if (/^(111|112|331|141)/.test(rated.co) && !/^(111|112|131)/.test(rated.no)) {
        no = in133;
        co = rated.co;
        side = 'mua';
      } else if (/^(511|515|711)/.test(rated.co) && /^(111|112|131)/.test(rated.no)) {
        no = rated.no;
        co = '33311';
        side = 'bán';
      } else {
        todo.push({
          msg:
            'Chứng từ ' +
            ct +
            ' khai thuế suất ' +
            rated.thue +
            '% nhưng thiếu dòng thuế GTGT (định khoản ' +
            rated.no +
            '/' +
            rated.co +
            ' chưa tự đoán được).',
          go: 'ps',
          ct,
        });
        return;
      }
      const j = rated.src || {};
      out.push({
        type: 'add',
        grp: 'Thuế GTGT còn thiếu',
        line: {
          ct,
          ng: j.ng || rated.date,
          no,
          co,
          st: amt,
          dg: 'Thuế GTGT ' + side + ' ' + (rated.dg || ''),
          hd: j.hd,
          kh: j.kh,
          nhd: j.nhd,
          dt: j.dt,
          thue: rated.thue,
          gt: rated.st,
        },
        why:
          'Chứng từ ' +
          ct +
          ' có thuế suất ' +
          rated.thue +
          '% trên ' +
          f(rated.st) +
          ' nhưng chưa có dòng thuế (coi số tiền là chưa gồm thuế).',
        use: false,
      });
    });
    // (c) việc còn lại: bút toán tự động, giá vốn
    L.issues
      .filter(i => /^T0[1-6]$/.test(i.code))
      .forEach(i => todo.push({ msg: i.msg, go: i.code === 'T01' ? 'ps' : 'tudong', ct: i.ct, code: i.code }));
    return { out, todo };
  };

  const ms = { out: [], todo: [] };
  const msLine = e =>
    e.type === 'replace'
      ? '<b>Thay toàn bộ bằng tự động</b>'
      : e.type === 'edit'
        ? '<span class="muted">' +
          E(e.was.no + '/' + e.was.co) +
          ' ' +
          (e.was.st ? f(e.was.st) : '–') +
          '</span> → <b>' +
          E(e.now.no + '/' + e.now.co) +
          ' ' +
          f(e.now.st) +
          '</b>'
        : '<b>' + E(e.line.no + '/' + e.line.co) + ' ' + f(e.line.st) + '</b>';
  const msBody = () => {
    if (!ms.out.length && !ms.todo.length) return '<div class="notice ok">Không phát hiện bút toán nào còn thiếu hoặc sai.</div>';
    let h =
      '<div class="notice warn small" style="margin-bottom:8px"><b>Chưa tick sẵn dòng nào.</b> Tránh xung đột với bút toán tự động: nếu bạn dùng mục Bút toán tự động cho kết chuyển thì chọn phương án “Thay bằng tự động”; chỉ chọn “Sửa/Thêm dòng” khi bạn kết chuyển bằng tay. Sau khi áp dụng, phần mềm báo nếu phát sinh thêm cảnh báo xung đột (X01–X07).</div><div class="row" style="margin-bottom:6px"><span class="sp"></span><button class="btn sm" data-a="fmsall" data-v="1">Chọn các dòng sửa/thêm</button><button class="btn sm" data-a="fmsall" data-v="">Bỏ chọn</button></div>';
    const grps = [...new Set(ms.out.map(e => e.grp))];
    grps.forEach(g => {
      h +=
        '<h3 style="margin:10px 0 4px">' +
        E(g) +
        '</h3><div class="tw"><table class="t"><thead><tr><th></th><th>Việc</th><th>Số chứng từ</th><th>Diễn giải</th><th>Định khoản</th><th>Lý do</th></tr></thead><tbody>' +
        ms.out
          .map((e, i) =>
            e.grp !== g
              ? ''
              : '<tr data-i="' +
                i +
                '" class="' +
                (e.use ? '' : 'faint') +
                '"><td class="c"><input type="checkbox" data-c="fmsuse"' +
                (e.use ? ' checked' : '') +
                '></td><td><span class="pill ' +
                (e.type === 'edit' ? 'soon' : e.type === 'replace' ? 'ok' : 'info') +
                '">' +
                (e.type === 'edit' ? 'Sửa dòng' : e.type === 'replace' ? 'Thay bằng tự động' : 'Thêm dòng') +
                '</span></td><td class="nw">' +
                E(e.type === 'replace' ? '' : e.type === 'edit' ? e.ct : e.line.ct) +
                '</td><td class="small" style="max-width:260px">' +
                E(
                  e.type === 'replace'
                    ? 'Xóa ' + e.ids.length + ' dòng, sinh ' + e.lines.length + ' dòng tự động'
                    : e.type === 'edit'
                      ? e.dg
                      : e.line.dg,
                ) +
                '</td><td class="nw">' +
                msLine(e) +
                '</td><td class="small muted">' +
                E(e.why) +
                '</td></tr>',
          )
          .join('') +
        '</tbody></table></div>';
    });
    if (ms.todo.length)
      h +=
        '<h3 style="margin:12px 0 4px">Cần làm ở mục khác (không tự ghi được ở đây)</h3><div class="card flat">' +
        ms.todo
          .slice(0, 40)
          .map(
            t =>
              '<div class="sev"><span class="pill warn">' +
              E(t.code || '!') +
              '</span><div class="m small">' +
              E(t.msg) +
              '</div><button class="btn sm" data-a="fillgo" data-r="' +
              t.go +
              '" data-ct="' +
              E(t.ct || '') +
              '">' +
              (t.go === 'tudong' ? 'Mở Bút toán tự động' : 'Mở sổ PS') +
              '</button></div>',
          )
          .join('') +
        (ms.todo.length > 40 ? '<div class="muted small" style="padding:8px">…và ' + (ms.todo.length - 40) + ' mục khác</div>' : '') +
        '</div>';
    return h;
  };
  const msPaint = () => {
    const b = $('#fmsbody');
    if (b) b.innerHTML = msBody();
    const g = $('#fmsgo');
    if (g) {
      const n = ms.out.filter(e => e.use).length;
      g.textContent = n ? 'Áp dụng ' + n + ' thay đổi' : 'Áp dụng';
      g.disabled = !n;
    }
  };
  UI.act.fillmiss = () => {
    const r = fill.missing();
    ms.out = r.out;
    ms.todo = r.todo;
    UI.modal(
      'Gợi ý bổ sung bút toán thiếu',
      '<div id="fmsbody">' + msBody() + '</div>',
      '<button class="btn" data-a="close">Đóng</button><button class="btn pri" id="fmsgo" data-a="fmsgo" disabled>Áp dụng</button>',
      true,
    );
    msPaint();
  };
  UI.chg.fmsuse = el => {
    const e = ms.out[+el.closest('tr').dataset.i];
    e.use = el.checked;
    if (el.checked && e.m && e.grp.startsWith('Kết chuyển'))
      ms.out.forEach(x => {
        if (x !== e && x.m === e.m && (e.type === 'replace') !== (x.type === 'replace')) x.use = false;
      });
    msPaint();
  };
  UI.act.fmsall = el => {
    ms.out.forEach(e => {
      e.use = !!el.dataset.v && e.type !== 'replace';
    });
    msPaint();
  };
  UI.act.fillgo = el => {
    const ct = el.dataset.ct;
    UI.closeModal();
    if (el.dataset.r === 'ps') UI.locPs(ct || '');
    UI.go(el.dataset.r);
  };
  UI.act.fmsgo = () => {
    const sel = ms.out.filter(e => e.use);
    if (!sel.length) return;
    const xc = () => KT.compute().issues.filter(i => /^X/.test(i.code)).length,
      before = xc();
    KT.snapshot();
    let ed = 0,
      ad = 0,
      rp = 0;
    sel
      .filter(e => e.type === 'replace')
      .forEach(e => {
        const ids = new Set(e.ids);
        S().journal = S().journal.filter(j => !ids.has(j.id) && j.tag !== e.tag);
        e.lines.forEach(l0 => {
          const l = Object.assign({}, l0, { tag: e.tag, id: KT.newId(), mod: D.today() });
          S().journal.push(l);
        });
        rp++;
      });
    sel
      .filter(e => e.type !== 'replace')
      .forEach(e => {
        if (e.type === 'edit') {
          const j = S().journal.find(x => x.id === e.id);
          if (j) {
            j.no = e.now.no;
            j.co = e.now.co;
            j.st = e.now.st;
            j.mod = D.today();
            ed++;
          }
        } else {
          const l = Object.assign({}, e.line, { id: KT.newId(), nth: 'Bổ sung tự động', mod: D.today() });
          Object.keys(l).forEach(k => {
            if (l[k] === undefined || l[k] === '') delete l[k];
          });
          S().journal.push(l);
          ad++;
        }
      });
    KT.touch(true);
    const after = xc();
    UI.closeModal();
    UI.render();
    UI.toast(
      'Đã sửa ' +
        ed +
        ' dòng, thêm ' +
        ad +
        ' dòng' +
        (rp ? ', thay ' + rp + ' tháng bằng bút toán tự động' : '') +
        '.' +
        (after > before
          ? ' Có ' + (after - before) + ' cảnh báo xung đột mới (X0x), xem ở Kiểm tra dữ liệu, hoặc hoàn tác.'
          : ' Không phát sinh xung đột. Có thể hoàn tác.'),
    );
  };
})(window);
