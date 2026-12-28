// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== TRỢ LÝ NHẮC VIỆC (góc dưới bên phải) =====
   Nhắc còn thiếu nghiệp vụ gì theo: lần nhập (chứng từ vừa ghi), ngày, tháng, quý, năm.
   Chỉ đọc sổ và nhắc; không tự ghi gì. Bấm “Xem” để nhảy tới màn hình xử lý. */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    E = KT.esc,
    S = () => KT.S,
    f = KT.f;
  const as = (KT.assist = { open: false, tab: 'lan', bubble: '', _lan: null });
  const TABS = [
    ['lan', 'Lần nhập'],
    ['ngay', 'Ngày'],
    ['thang', 'Tháng'],
    ['quy', 'Quý'],
    ['nam', 'Năm'],
  ];
  const HINT = {
    lan: 'Soát 3 chứng từ ghi gần nhất xem còn thiếu bút toán đi kèm (giá vốn, thuế, đối tượng, mã hàng…).',
    ngay: 'Hôm nay và ngày ghi sổ gần nhất: có nhập đủ chưa, quỹ và ngân hàng có khớp không.',
    thang:
      'Từng tháng có dữ liệu: thiếu (lương, khấu hao, phân bổ, kết chuyển), sai (lỗi, cảnh báo, quỹ âm), trùng (tự động chồng nhập tay), kết chuyển 911 còn dư.',
    quy: 'Từng quý: thuế GTGT, tháng còn việc chưa xong, tờ khai theo quý.',
    nam: 'Từng năm có dữ liệu: tháng chưa kết chuyển, thuế TNDN, quyết toán, khóa sổ.',
  };
  const ml = m => m.slice(5) + '/' + m.slice(0, 4);
  const ST = { late: 'quá hạn', soon: 'sắp đến hạn', unpaid: 'đã khai, chưa nộp tiền', open: 'chưa đến hạn' };

  as.compute = () => {
    const today = D.today();
    if (as._c && as._c.ver === KT.version && as._c.today === today) return as._c.r;
    const r = { lan: [], ngay: [], thang: [], quy: [], nam: [] };
    const push = (k, sev, msg, go, ct, m, fx) => r[k].push({ sev, msg, go: go || '', ct: ct || '', m: m || '', fx: fx || [] });
    const L = KT.compute(),
      A = KT.auto,
      J = S().journal,
      manD = J.filter(l => !l.tag)
        .map(l => D.parse(l.ng))
        .filter(Boolean)
        .sort(),
      lastD = manD[manD.length - 1] || L.last || '',
      first = manD[0] || L.first || '',
      sec = fn => {
        try {
          fn();
        } catch (e) {
          console.error('assist', e);
        }
      };
    const cur = today.slice(0, 7),
      ymL = l => l.date.slice(0, 7);

    /* ---- Lần nhập ---- */
    sec(() => {
      const cts = [];
      for (let i = J.length - 1; i >= 0 && cts.length < 3; i--) {
        const c = J[i].ct;
        if (c && !cts.includes(c)) cts.push(c);
      }
      if (!cts.length) {
        push('lan', 'info', 'Chưa có chứng từ nào. Nhập chứng từ đầu tiên hoặc số dư đầu kỳ.', 'ps');
        return;
      }
      const seen = new Set();
      const add = (sev, msg, ct, i) => {
        if (seen.has(msg)) return;
        seen.add(msg);
        push('lan', sev, msg, 'ps', ct, '', i ? [i] : []);
      };
      KT.audit()
        .filter(a => cts.includes(a.ct))
        .forEach(a => add(a.sev === 'err' ? 'err' : 'warn', '[' + a.ct + '] ' + a.msg, a.ct, a));
      L.issues
        .filter(i => cts.includes(i.ct) && i.sev !== 'info')
        .forEach(i => add(i.sev === 'err' ? 'err' : 'warn', '[' + i.ct + '] ' + i.msg, i.ct, i));
      if (!r.lan.length) push('lan', 'ok', 'Chứng từ vừa ghi (' + cts.join(', ') + ') chưa thấy thiếu bút toán đi kèm.', 'ps', cts[0]);
    });

    /* ---- Ngày ---- */
    sec(() => {
      if (!lastD) {
        push('ngay', 'info', 'Sổ chưa có bút toán nào.', 'ps');
        return;
      }
      const gap = D.diff(lastD, today);
      if (gap > 0)
        push(
          'ngay',
          gap >= 3 && gap <= 45 ? 'warn' : 'info',
          'Sổ mới ghi đến ngày ' +
            D.fmt(lastD) +
            '; đến hôm nay (' +
            D.fmt(today) +
            ') chưa có nghiệp vụ nào (' +
            gap +
            ' ngày). Có thu chi, bán hàng, mua hàng phát sinh thì nhập bổ sung (Nhập nhanh, hoặc dán sao kê ngân hàng).',
          'nn',
        );
      else push('ngay', 'ok', 'Hôm nay đã có nghiệp vụ được ghi.', 'ps');
      const day = L.lines.filter(l => l.date === lastD),
        cashN = day.filter(l => /^111/.test(l.no) || /^111/.test(l.co)).length,
        bankN = day.filter(l => /^112/.test(l.no) || /^112/.test(l.co)).length;
      if (cashN)
        push(
          'ngay',
          'info',
          'Ngày ' +
            D.fmt(lastD) +
            ' có ' +
            cashN +
            ' dòng thu chi tiền mặt: đối chiếu quỹ thực tế với số dư sổ ' +
            f(L.bal('111', lastD)) +
            '.',
          'sach',
        );
      if (bankN)
        push(
          'ngay',
          'info',
          'Ngày ' + D.fmt(lastD) + ' có ' + bankN + ' dòng ngân hàng: đối chiếu sao kê, số dư sổ ' + f(L.bal('112', lastD)) + '.',
          'sach',
        );
      L.issues
        .filter(i => (i.code === 'E06' || (i.code === 'W07' && i.tk)) && i.date >= D.addDays(lastD, -31))
        .forEach(i =>
          push(
            'ngay',
            'err',
            (i.tk === '111' ? 'Quỹ tiền mặt' : 'Tiền gửi ngân hàng') +
              ' âm từ ngày ' +
              D.fmt(i.date) +
              ': chưa có tiền mà đã chi, thiếu nhiều nhất ' +
              f(i.need) +
              ' đ (thiếu số dư đầu kỳ hoặc phiếu thu).',
            'chk',
            '',
            '',
            [i],
          ),
        );
      if (L.bal('112', lastD) < -0.5)
        push(
          'ngay',
          'err',
          'Tiền gửi ngân hàng âm ' + f(-L.bal('112', lastD)) + ' tại ' + D.fmt(lastD) + ': thiếu bút toán thu hoặc số dư đầu kỳ.',
          'chk',
        );
      L.issues
        .filter(i => i.date === lastD && /^W(17|18|19|20|21)$/.test(i.code))
        .slice(0, 3)
        .forEach(i => push('ngay', 'warn', i.msg, 'ps', i.ct, '', [i]));
    });

    /* ---- Tháng: soát từng tháng có dữ liệu (thiếu / đủ / sai / trùng) ---- */
    const allI = (() => {
      try {
        return L.issues.concat(KT.audit());
      } catch (e) {
        return L.issues;
      }
    })();
    const mOf = i =>
      String(D.parse(i.date) || '').slice(0, 7) || (/[Tt]háng (\d{2})\/(\d{4})/.exec(i.msg || '') || []).slice(1).reverse().join('-');
    const lastM = lastD ? lastD.slice(0, 7) : cur,
      firstM = first ? first.slice(0, 7) : '';
    const MS = [];
    if (firstM) {
      let m = firstM;
      while (m <= lastM && MS.length < 240) {
        MS.push(m);
        m = D.addMonths(m, 1);
      }
    }
    const manIn = m => J.some(l => !l.tag && String(D.parse(l.ng) || '').slice(0, 7) === m),
      coMan = (m, tk) => L.lines.some(l => !l.tag && ymL(l) === m && l.co.startsWith(tk));
    sec(() => {
      const okM = [],
        nhac = new Set();
      MS.forEach(m => {
        const n0 = r.thang.length,
          inM = L.lines.filter(l => ymL(l) === m),
          due = m < lastM || (m === cur && +today.slice(8) >= 25) || m < cur;
        if (!manIn(m)) {
          const pv = r.thang[r.thang.length - 1];
          if (pv && pv.empty && pv.m2 === D.addMonths(m, -1)) {
            pv.m2 = m;
            pv.ms.push(m);
            pv.msg =
              'Tháng ' + ml(pv.m) + ' – ' + ml(m) + ': chưa có nghiệp vụ nhập tay nào. Nếu doanh nghiệp có hoạt động thì nhập bổ sung.';
          } else {
            push(
              'thang',
              'warn',
              'Tháng ' +
                ml(m) +
                ': chưa có nghiệp vụ nhập tay nào' +
                (inM.length ? ' (chỉ có bút toán tự động)' : '') +
                '. Nếu doanh nghiệp có hoạt động thì nhập bổ sung.',
              'ps',
              '',
              m,
            );
            Object.assign(r.thang[r.thang.length - 1], { empty: 1, m2: m, ms: [m] });
          }
          return;
        }
        const iM = allI.filter(i => mOf(i) === m),
          dup = iM.filter(i => /^X0[5789]$/.test(i.code)),
          er = iM.filter(i => i.sev === 'err' && !/^K0/.test(i.code)).length,
          wr = iM.filter(i => i.sev === 'warn' && !/^(X0[5789]|K0\d)$/.test(i.code)).length;
        if (dup.length)
          push(
            'thang',
            'err',
            'Tháng ' +
              ml(m) +
              ': ' +
              dup.length +
              ' chỗ bút toán tự động trùng với nhập tay (ghi hai lần). Bấm Xử lý để chọn giữ nhập tay hoặc thay thế.',
            'chk',
            '',
            m,
            dup,
          );
        if (er || wr)
          push(
            'thang',
            er ? 'err' : 'warn',
            'Tháng ' +
              ml(m) +
              ': ' +
              (er ? er + ' lỗi' : '') +
              (er && wr ? ', ' : '') +
              (wr ? wr + ' cảnh báo' : '') +
              ' (sai hoặc thiếu thông tin).',
            'chk',
            '',
            m,
            iM.filter(i => !/^(X0[5789]|K0\d)$/.test(i.code)),
          );
        if (due) {
          if (
            (S().payroll || {})[m] &&
            Object.keys((S().payroll[m] || {}).rows || {}).length &&
            !A.exists(A.tagOf('bl', m)) &&
            !coMan(m, '334')
          )
            push(
              'thang',
              'warn',
              'Tháng ' + ml(m) + ': có bảng lương nhưng chưa ghi bút toán lương, bảo hiểm, thuế TNCN.',
              'tudong',
              '',
              m,
              [{ code: 'T03', msg: 'Tháng ' + ml(m) }],
            );
          try {
            if (!coMan(m, '214') && A.depreciation(m).lines.length && !A.exists(A.tagOf('kh', m)))
              push('thang', 'warn', 'Tháng ' + ml(m) + ': thiếu bút toán khấu hao TSCĐ.', 'tudong', '', m, [
                { code: 'T04', msg: 'Tháng ' + ml(m) },
              ]);
          } catch (e) {}
          try {
            if (!coMan(m, '242') && A.prepaid(m).lines.length && !A.exists(A.tagOf('pb', m)))
              push('thang', 'warn', 'Tháng ' + ml(m) + ': thiếu phân bổ chi phí trả trước (242).', 'tudong', '', m, [
                { code: 'T05', msg: 'Tháng ' + ml(m) },
              ]);
          } catch (e) {}
          const act = inM.some(l => !l.close && (/^[5-8]/.test(l.no) || /^[5-8]/.test(l.co))),
            ky = A.kyKC(m),
            closed = L.lines.some(l => l.close && l.date >= ky.from && l.date <= ky.to);
          if (act && !closed && A.hetKyKC(ky, lastM) && !nhac.has(ky.key) && nhac.add(ky.key))
            push(
              'thang',
              'warn',
              'Tháng ' + ml(m) + ': có doanh thu, chi phí nhưng chưa kết chuyển 911' + (ky.dau === ky.cuoi ? '' : ' của ' + ky.ten) + '.',
              'tudong',
              '',
              m,
              [{ code: 'T06', msg: 'Tháng ' + ml(m) }],
            );
          allI
            .filter(i => /^K0[1235]$/.test(i.code) && mOf(i) === m)
            .forEach(i => push('thang', i.sev, (/^Tháng/.test(i.msg) ? '' : 'Tháng ' + ml(m) + ': ') + i.msg, 'chk', '', m, [i]));
        }
        L.issues
          .filter(i => (i.code === 'E06' || (i.code === 'W07' && i.tk)) && String(i.date).slice(0, 7) === m)
          .forEach(i =>
            push(
              'thang',
              'err',
              'Tháng ' +
                ml(m) +
                ': ' +
                (i.tk === '111' ? 'quỹ tiền mặt' : 'tiền gửi ngân hàng') +
                ' âm từ ngày ' +
                D.fmt(i.date) +
                ', chưa có tiền mà đã chi (thiếu nhiều nhất ' +
                f(i.need) +
                ' đ).',
              'chk',
              '',
              m,
              [i],
            ),
          );
        if (m === lastM) {
          const pay = [
            ['3383', 'BHXH'],
            ['3384', 'BHYT'],
            ['3386', 'BHTN'],
            ['3335', 'thuế TNCN'],
          ]
            .map(([tk, n]) => [n, -L.bal(tk, D.eom(m))])
            .filter(x => x[1] > 1);
          if (pay.length)
            push(
              'thang',
              'info',
              'Cuối tháng ' + ml(m) + ' còn phải nộp: ' + pay.map(x => x[0] + ' ' + f(x[1])).join('; ') + '.',
              'nghiavu',
            );
        }
        if (r.thang.length === n0) okM.push(ml(m));
      });
      allI.filter(i => i.code === 'X09' && !MS.includes(mOf(i))).forEach(i => push('thang', 'err', i.msg, 'chk', '', mOf(i), [i]));
      allI.filter(i => i.code === 'X10').forEach(i => push('thang', 'err', i.msg, 'nv', '', '', [i]));
      r.thang.forEach(x => {
        if (!x.m) {
          const k = /Tháng (\d{2})\/(\d{4})/.exec(x.msg);
          if (k) x.m = k[2] + '-' + k[1];
        }
      });
      if (okM.length)
        push(
          'thang',
          'ok',
          'Đủ và chưa thấy sai: ' +
            (okM.length > 6 ? okM.length + ' tháng (' + okM[0] + ' … ' + okM[okM.length - 1] + ')' : 'tháng ' + okM.join(', ')) +
            '.',
          'chk',
        );
      if (!MS.length) push('thang', 'info', 'Sổ chưa có bút toán nào.', 'ps');
    });

    /* ---- Quý và Năm (thuế, kết chuyển, quyết toán) ---- */
    const calItems = (() => {
      try {
        const y = +today.slice(0, 4),
          seen = new Set(),
          out = [];
        [y - 1, y].forEach(yy =>
          KT.tax.calendar(yy, yy).forEach(x => {
            const k = x.name + '|' + x.deadline;
            if (!seen.has(k)) {
              seen.add(k);
              out.push(x);
            }
          }),
        );
        return out;
      } catch (e) {
        return [];
      }
    })();
    sec(() => {
      const lo = D.addDays(today, -150),
        hi = D.addDays(today, 45);
      calItems
        .filter(
          x =>
            x.state !== 'done' &&
            x.deadline >= lo &&
            x.deadline <= hi &&
            (!lastD || x.deadline <= D.addDays(lastD, 60)) &&
            (x.state !== 'open' || x.deadline <= D.addDays(today, 30)),
        )
        .sort((a, b) => (a.deadline < b.deadline ? -1 : 1))
        .forEach(x => {
          const k = /năm|quyết toán|môn bài|báo cáo tài chính|bctc/i.test(x.name) ? 'nam' : /quý/i.test(x.name) ? 'quy' : 'thang';
          push(
            k,
            x.state === 'open' ? 'info' : 'warn',
            x.name + ' – hạn ' + D.fmt(x.deadline) + ' (' + (ST[x.state] || x.state) + ')',
            'lich',
          );
        });
    });
    sec(() => {
      const vs = lastD ? KT.tax.vatSeries(lastD) : [];
      vs.forEach(v => {
        if (v.per.to > lastD) return;
        const manO = L.lines.some(
          l => !l.tag && l.date >= v.per.from && l.date <= v.per.to && l.no.startsWith('3331') && l.co.startsWith('133'),
        );
        if (!manO && !A.exists(A.tagOf('gtgt', v.per.key)) && A.vatOffset(v.per.key).lines.length)
          push(
            'quy',
            'warn',
            'Kỳ GTGT ' +
              v.per.label +
              (v.truc ? ' chưa ghi thuế phải nộp (Nợ 511 / Có 3331).' : ' chưa ghi bút toán khấu trừ thuế (Nợ 3331 / Có 133).'),
            'tudong',
            '',
            '',
            [{ code: 'T07', per: v.per.key, label: v.per.label }],
          );
      });
      const QS = [...new Set(MS.map(m => m.slice(0, 4) + '-Q' + Math.ceil(+m.slice(5) / 3)))];
      QS.forEach(q => {
        const ms3 = MS.filter(m => m.slice(0, 4) + '-Q' + Math.ceil(+m.slice(5) / 3) === q),
          bad = r.thang.filter(x => (x.sev === 'warn' || x.sev === 'err') && !x.empty && ms3.includes(x.m)).length,
          emp = ms3.filter(m => r.thang.some(x => x.empty && x.ms.includes(m))).length;
        push(
          'quy',
          bad ? 'warn' : emp === ms3.length ? 'info' : 'ok',
          'Quý ' +
            q.slice(6) +
            '/' +
            q.slice(0, 4) +
            (bad
              ? ': còn ' + bad + ' việc chưa xong ở các tháng trong quý.'
              : emp === ms3.length
                ? ': chưa có nghiệp vụ.'
                : ': các tháng có nghiệp vụ trong quý đã đủ, chưa thấy sai.'),
          bad ? 'chk' : '',
          '',
          '',
          [].concat(...r.thang.filter(x => !x.empty && ms3.includes(x.m)).map(x => x.fx || [])),
        );
      });
      if (lastD) {
        const lm = lastD.slice(0, 7),
          qEnd = D.eom(lm.slice(0, 4) + '-' + String(Math.ceil(+lm.slice(5) / 3) * 3).padStart(2, '0')),
          ar = L.bal('131', qEnd),
          ap = -L.bal('331', qEnd),
          parts = [];
        if (Math.abs(ar) > 1) parts.push('phải thu khách hàng ' + f(ar));
        if (Math.abs(ap) > 1) parts.push('phải trả nhà cung cấp ' + f(ap));
        if (parts.length)
          push(
            'quy',
            'info',
            'Cuối quý ' +
              Math.ceil(+lm.slice(5) / 3) +
              '/' +
              lm.slice(0, 4) +
              ' (' +
              D.fmt(qEnd) +
              '): ' +
              parts.join(', ') +
              '. Đối chiếu công nợ, tồn quỹ, tồn kho.',
            'kh',
          );
      }
    });
    sec(() => {
      const y = +today.slice(0, 4),
        mi = +today.slice(5, 7),
        years = [...new Set(MS.map(m => +m.slice(0, 4)))];
      years.forEach(yr => {
        const done = yr < y || mi >= 11;
        if (done) {
          try {
            const c = A.citExpense(yr);
            if (
              c.lines.length &&
              !A.exists(c.tag) &&
              !L.lines.some(l => !l.tag && l.date.slice(0, 4) === String(yr) && l.no.startsWith('821'))
            )
              push('nam', 'warn', 'Năm ' + yr + ' chưa ghi chi phí thuế TNDN hiện hành (' + f(c.lines[0].st) + ').', 'tudong', '', '', [
                { code: 'T08', yr },
              ]);
          } catch (e) {}
        }
        const miss = [];
        for (let m = 1; m <= 12; m++) {
          const ym = yr + '-' + String(m).padStart(2, '0');
          if (ym >= (lastD || today).slice(0, 7)) break;
          const inM = L.lines.filter(l => ymL(l) === ym);
          if (
            inM.some(l => !l.close && (/^[5-8]/.test(l.no) || /^[5-8]/.test(l.co))) &&
            A.hetKyKC(A.kyKC(ym), (lastD || today).slice(0, 7)) &&
            !L.lines.some(l => l.close && l.date >= A.kyKC(ym).from && l.date <= A.kyKC(ym).to)
          )
            miss.push(String(m).padStart(2, '0'));
        }
        if (miss.length)
          push(
            'nam',
            'warn',
            'Năm ' + yr + ' còn ' + miss.length + ' tháng chưa kết chuyển 911: tháng ' + miss.join(', ') + '.',
            'tudong',
            '',
            '',
            miss.map(mm => ({ code: 'T06', msg: 'Tháng ' + mm + '/' + yr })),
          );
        if (yr < y && (S().lockedUntil || '') < yr + '-12-31')
          push('nam', 'info', 'Năm ' + yr + ' chưa khóa sổ. Sau khi quyết toán và nộp báo cáo, khóa sổ để tránh sửa nhầm.', 'ht');
      });
      if (mi >= 11 || mi <= 1)
        push(
          'nam',
          'info',
          'Cuối năm: kiểm kê quỹ, tồn kho, TSCĐ; đối chiếu công nợ và ngân hàng; lập báo cáo tài chính; kiểm tra số dư đầu kỳ năm sau.',
          'bctc',
        );
    });
    as._c = { ver: KT.version, today, r };
    return r;
  };

  const css = document.createElement('style');
  css.textContent =
    '.as-fx{margin-top:4px}.as-fx .notice{padding:6px 8px}.as-fx input,.as-fx select{max-width:150px}.as-bt{display:flex;flex-direction:column;gap:4px;align-items:flex-end}#assist .as-panel{width:min(520px,calc(100vw - 36px))}#assist{position:fixed;right:18px;bottom:18px;z-index:60}.as-fab{width:52px;height:52px;border-radius:50%;border:0;background:var(--accent);color:var(--accent-ink);box-shadow:0 4px 14px rgba(0,0,0,.28);cursor:pointer;display:grid;place-items:center;position:relative}.as-fab svg{width:24px;height:24px}.as-badge{position:absolute;top:-3px;right:-3px;background:var(--bad);color:#fff;border-radius:10px;font-size:11px;font-weight:700;min-width:19px;padding:1px 5px;line-height:16px}.as-ok{background:var(--ok)!important}.as-panel{position:absolute;right:0;bottom:62px;width:min(400px,calc(100vw - 36px));max-height:min(72vh,620px);display:flex;flex-direction:column;background:var(--surface);color:var(--ink);border:1px solid var(--line);border-radius:14px;box-shadow:0 10px 34px rgba(0,0,0,.3);overflow:hidden}.as-h{padding:11px 14px;border-bottom:1px solid var(--line);display:flex;gap:8px;align-items:center}.as-h b{flex:1}.as-t{display:flex;border-bottom:1px solid var(--line);background:var(--surface2)}.as-t button{flex:1;border:0;background:transparent;padding:8px 2px;cursor:pointer;font-size:12.5px;color:var(--ink2);border-bottom:2px solid transparent}.as-t button.on{color:var(--accent);border-bottom-color:var(--accent);font-weight:600}.as-t i{font-style:normal;background:var(--warn-soft);color:var(--warn);border-radius:8px;padding:0 5px;margin-left:3px;font-size:11px}.as-b{overflow:auto;padding:4px 0}.as-i{display:flex;gap:9px;padding:9px 14px;border-bottom:1px solid var(--line2);align-items:flex-start}.as-i:last-child{border-bottom:0}.as-d{flex:none;width:9px;height:9px;border-radius:50%;margin-top:5px;background:var(--info)}.as-d.warn{background:var(--warn)}.as-d.err{background:var(--bad)}.as-d.ok{background:var(--ok)}.as-i .m{flex:1;font-size:12.5px}.as-hint{padding:8px 14px;font-size:12px;color:var(--ink3)}.as-bub{position:absolute;right:0;bottom:62px;width:260px;background:var(--surface);color:var(--ink);border:1px solid var(--warn);border-radius:12px;padding:9px 12px;font-size:12.5px;box-shadow:0 6px 20px rgba(0,0,0,.25);cursor:pointer}@media print{#assist{display:none}}';
  document.head.appendChild(css);
  const root = document.createElement('div');
  root.id = 'assist';
  root.setAttribute('aria-live', 'polite');
  document.body.appendChild(root);
  const ICON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/></svg>';
  const propsOf = x => {
    if (!KT.fix || !x.fx || !x.fx.length) return [];
    const seen = new Set(),
      out = [];
    x.fx.forEach(i => {
      let p = null;
      try {
        p = KT.fix.propose(i);
      } catch (e) {}
      if (!p || (UI.fx && UI.fx.skip[p.key]) || seen.has(p.key)) return;
      seen.add(p.key);
      out.push({ i, p });
    });
    return out.slice(0, 12);
  };
  UI.act.asfx = el => {
    const k = as.tab + '|' + el.dataset.x;
    as.exp = as.exp === k ? '' : k;
    as.paint();
  };
  UI.act.asfxall = el => {
    const x = as.compute()[as.tab][+el.dataset.x];
    if (!x) return;
    const qs = propsOf(x).filter(q => q.p.apply);
    qs.forEach(q => KT.fix._reg.set(q.p.key, q.p));
    const ks = qs.map(q => q.p.key);
    if (ks.length) KT.fix.run(ks);
  };
  const cnt = (r, k) => r[k].filter(x => x.sev === 'warn' || x.sev === 'err').length;
  as.paint = () => {
    let r;
    try {
      r = as.compute();
    } catch (e) {
      console.error(e);
      return;
    }
    const total = TABS.reduce((n, t) => n + cnt(r, t[0]), 0);
    let h = '';
    if (as.open) {
      const list = r[as.tab];
      h +=
        '<div class="as-panel" role="dialog" aria-label="Trợ lý nhắc việc"><div class="as-h"><b>Trợ lý nhắc việc</b><span class="muted small">Hôm nay ' +
        D.fmt(D.today()) +
        '</span><button class="btn sm" data-a="asopen" aria-label="Đóng">✕</button></div>' +
        '<div class="as-t">' +
        TABS.map(
          t =>
            '<button class="' +
            (as.tab === t[0] ? 'on' : '') +
            '" data-a="astab" data-k="' +
            t[0] +
            '">' +
            t[1] +
            (cnt(r, t[0]) ? '<i>' + cnt(r, t[0]) + '</i>' : '') +
            '</button>',
        ).join('') +
        '</div>' +
        '<div class="as-hint">' +
        E(HINT[as.tab]) +
        '</div><div class="as-b">' +
        (list.length
          ? list
              .map((x, xi) => {
                const ps = propsOf(x),
                  op = as.exp === as.tab + '|' + xi;
                return (
                  '<div class="as-i"><span class="as-d ' +
                  (x.sev === 'err' ? 'err' : x.sev === 'warn' ? 'warn' : x.sev === 'ok' ? 'ok' : '') +
                  '"></span><div class="m">' +
                  E(x.msg) +
                  (op
                    ? '<div class="as-fx">' +
                      ps.map(q => KT.fix.html(q.i)).join('') +
                      (ps.filter(q => q.p.apply).length > 1
                        ? '<div class="row" style="margin-top:6px"><button class="btn sm pri" data-a="asfxall" data-x="' +
                          xi +
                          '">Chấp nhận cả ' +
                          ps.filter(q => q.p.apply).length +
                          ' đề xuất</button></div>'
                        : '') +
                      '</div>'
                    : '') +
                  '</div><div class="as-bt">' +
                  (ps.length
                    ? '<button class="btn sm ' +
                      (op ? '' : 'pri') +
                      '" data-a="asfx" data-x="' +
                      xi +
                      '">' +
                      (op ? 'Thu gọn' : 'Xử lý (' + ps.length + ')') +
                      '</button>'
                    : '') +
                  (x.go ? '<button class="btn sm" data-a="asgo" data-r="' + x.go + '" data-ct="' + E(x.ct) + '">Xem</button>' : '') +
                  '</div></div>'
                );
              })
              .join('')
          : '<div class="as-i"><span class="as-d ok"></span><div class="m">Chưa thấy thiếu nghiệp vụ nào ở mục này.</div></div>') +
        '</div></div>';
    } else if (as.bubble) h += '<div class="as-bub" data-a="asopen" role="status">' + E(as.bubble) + '</div>';
    h +=
      '<button class="as-fab' +
      (total ? '' : ' as-ok') +
      '" data-a="asopen" aria-label="Trợ lý nhắc việc: ' +
      total +
      ' việc cần xem" title="Trợ lý nhắc việc">' +
      ICON +
      (total ? '<span class="as-badge">' + total + '</span>' : '') +
      '</button>';
    root.innerHTML = h;
  };
  let tm = 0;
  as.sched = () => {
    clearTimeout(tm);
    tm = setTimeout(() => {
      try {
        const r = as.compute(),
          sig = r.lan
            .filter(x => x.sev !== 'ok' && x.sev !== 'info')
            .map(x => x.msg)
            .join('|');
        if (as._lan !== null && sig && sig !== as._lan && !as.open) {
          as.bubble = r.lan.find(x => x.sev === 'warn' || x.sev === 'err').msg;
          setTimeout(() => {
            as.bubble = '';
            as.paint();
          }, 8000);
        }
        as._lan = sig;
      } catch (e) {}
      as.paint();
    }, 200);
  };
  UI.act.asopen = () => {
    as.open = !as.open;
    as.bubble = '';
    if (as.open && !cnt(as.compute(), as.tab)) {
      const t = TABS.find(x => cnt(as.compute(), x[0]));
      if (t) as.tab = t[0];
    }
    as.paint();
  };
  UI.act.astab = el => {
    as.tab = el.dataset.k;
    as.paint();
  };
  UI.act.asgo = el => {
    as.open = false;
    const rt = el.dataset.r,
      ct = el.dataset.ct;
    if (rt === 'ps') UI.locPs(ct || '');
    UI.go(rt);
    as.paint();
  };
  let cashSeen = null;
  const cashWatch = () => {
    try {
      const now = KT.compute().issues.filter(i => i.code === 'E06' || (i.code === 'W07' && i.tk));
      const keys = new Set(now.map(i => i.tk + '|' + i.date + '|' + Math.round(i.need)));
      if (cashSeen) {
        const nw = now.find(i => !cashSeen.has(i.tk + '|' + i.date + '|' + Math.round(i.need)));
        if (nw)
          UI.toast(
            'Cảnh báo: ' +
              (nw.tk === '111' ? 'quỹ tiền mặt' : 'tiền gửi ngân hàng') +
              ' âm từ ngày ' +
              D.fmt(nw.date) +
              ' (chưa có tiền mà đã chi ' +
              KT.f(nw.need) +
              ' đ). Mở trợ lý góc phải để bổ sung.',
          );
      }
      cashSeen = keys;
    } catch (e) {}
  };
  UI.sauVe.push(() => {
    as.sched();
    cashWatch();
  });
  KT.on(() => as.sched());
  as.sched();
})(window);
