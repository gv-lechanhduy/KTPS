// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== TỰ CẬP NHẬT BÚT TOÁN TỰ ĐỘNG KHI SỬA SỔ PS =====
   Sau khi đã sinh bút toán tự động (lương, khấu hao, phân bổ, giá thành 154, khấu trừ GTGT, thuế TNDN, kết chuyển 911),
   mỗi lần dữ liệu gốc thay đổi (sửa, thêm, xóa dòng PS, bảng lương, TSCĐ…) phần mềm tính lại các bút toán ĐÃ SINH và thay nếu khác.
   Đã chạy đến tháng nào thì tự ghi tiếp phần còn thiếu của các tháng đó (thêm số dư đầu kỳ, góp vốn, hóa đơn bỏ sót); nhóm người dùng đã xóa thì không ghi lại; không đụng kỳ đã khóa sổ. Thứ tự: lương, khấu hao, phân bổ → giá thành → GTGT → TNDN → kết chuyển 911. */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    S = () => KT.S,
    f = KT.f,
    A = KT.auto;
  const ORD = { bl: 1, kh: 2, pb: 3, gv: 3.5, dc: 4, sx: 5, gtgt: 6, tndnq: 6.5, tndn: 7, kc: 8 };
  const NAME = {
    gv: 'giá vốn',
    bl: 'lương',
    kh: 'khấu hao',
    pb: 'phân bổ 242',
    dc: 'ghi nhận chi phí còn thiếu',
    sx: 'giá thành 154',
    gtgt: 'thuế GTGT',
    tndnq: 'thuế TNDN tạm tính',
    tndn: 'thuế TNDN',
    kc: 'kết chuyển 911',
  };
  const dedup = r => A.boTrung(r.lines);
  const lbl = (KT.tenKy = (from, to) => {
    const y = to.slice(0, 4);
    if (from === D.bom(to.slice(0, 7)) && from.slice(0, 7) === to.slice(0, 7)) return 'tháng ' + to.slice(5, 7) + '/' + y;
    if (from.slice(5) === '01-01' && to.slice(5) === '12-31' && from.slice(0, 4) === y) return 'năm ' + y;
    const mf = +from.slice(5, 7),
      mt = +to.slice(5, 7);
    if (from.slice(8) === '01' && mt - mf === 2 && mf % 3 === 1 && to === D.eom(to.slice(0, 7)))
      return 'quý ' + Math.ceil(mt / 3) + '/' + y;
    return 'từ ' + D.fmt(from) + ' đến ' + D.fmt(to);
  });
  const regen = (kind, key) => {
    if (kind === 'gv') return KT.ls.giaVon(+key).lines;
    if (kind === 'bl') return dedup(A.payroll(key));
    if (kind === 'kh') return dedup(A.depreciation(key));
    if (kind === 'pb') return dedup(A.prepaid(key));
    if (kind === 'sx') return dedup(A.production(key));
    if (kind === 'dc') return A.accrue(key).lines.filter(l => A.uocDuoc(key, l));
    if (kind === 'gtgt') return A.vatOffset(key).lines;
    if (kind === 'tndn') return A.citExpense(+key).lines;
    if (kind === 'tndnq') return A.citQuarter(key).lines;
    if (kind === 'kc') {
      const m = /^(\d{4}-\d{2}-\d{2})_(\d{4}-\d{2}-\d{2})$/.exec(key);
      return m ? A.closing(m[1], m[2], lbl(m[1], m[2])).lines : null;
    }
    return null;
  };
  const sig = (ls, ct) =>
    ls
      .map(l => [l.no, l.co, Math.round(KT.num(l.st)), l.dh || '', D.parse(l.ng) || l.ng, ct ? l.ct : ''].join('|'))
      .sort()
      .join(';');
  const cacTag = () =>
    new Set(
      S()
        .journal.filter(l => /^auto-(bl|kh|pb|gv|dc|sx|gtgt|tndnq|tndn|kc):/.test(l.tag || ''))
        .map(l => l.tag),
    );
  /* nhóm bút toán có ở lần chạy trước mà nay mất là do người dùng xóa: nhớ lại để không tự ghi nữa */
  let biet = null;
  const nhoXoa = () => {
    const nay = cacTag(),
      c = S().company;
    if (biet)
      biet.forEach(t => {
        if (!nay.has(t)) (c.autoBo = c.autoBo || {})[t] = 1;
      });
    if (c.autoBo)
      nay.forEach(t => {
        delete c.autoBo[t];
      });
    biet = nay;
  };
  /** mỗi loại bút toán đã chạy đến tháng nào: { bl, kh, kc… }. Đã kết chuyển đến tháng nào thì mọi loại khác cũng phải đủ đến tháng đó.
    Giá thành, kết chuyển theo quý, năm ghi trước hạn thì tính đến tháng cuối có số liệu */
  KT.autoDen = () => {
    const cuoi = S().journal.reduce((x, l) => {
        const m = l.tag ? '' : (D.parse(l.ng) || '').slice(0, 7);
        return m > x ? m : x;
      }, ''),
      R = {},
      ghi = (k, m) => {
        if (m > (R[k] || '')) R[k] = m;
      };
    ['kc', 'sx'].forEach(k => {
      const m = S().company[k + 'Den'];
      if (m) ghi(k, m < cuoi ? m : cuoi);
    });
    S().journal.forEach(l => {
      const t = /^auto-(\w+):(.{7})/.exec(l.tag || '');
      if (!t) return;
      const m = (D.parse(l.ng) || '').slice(0, 7);
      ghi(t[1], /^(kc|sx)$/.test(t[1]) && t[2] !== m && m > cuoi ? cuoi : m);
    });
    return R;
  };
  /** tính lại các bút toán tự động đã sinh; trả về danh sách thay đổi */
  KT.autoResync = onFirst => {
    const lk = S().lockedUntil || '',
      done = [];
    const tags = [
      ...new Set(
        S()
          .journal.filter(l => l.tag && /^auto-(bl|kh|pb|gv|dc|sx|gtgt|tndnq|tndn|kc):/.test(l.tag))
          .map(l => l.tag),
      ),
    ]
      .map(t => {
        const m = /^auto-(\w+):(.+)$/.exec(t);
        const ls = A.lines(t);
        return {
          t,
          kind: m[1],
          key: m[2],
          max: ls.reduce((x, l) => {
            const d = D.parse(l.ng) || '';
            return d > x ? d : x;
          }, ''),
        };
      })
      .filter(x => !(lk && x.max && x.max <= lk))
      .sort((a, b) => ORD[a.kind] - ORD[b.kind] || (a.max < b.max ? -1 : a.max > b.max ? 1 : a.key.length - b.key.length));
    for (const x of tags) {
      let nl;
      try {
        nl = regen(x.kind, x.key);
      } catch (e) {
        console.error(e);
        continue;
      }
      if (!nl) continue;
      const old = A.lines(x.t);
      const dc = x.kind === 'dc'; // mỗi khách một số chứng từ nên so cả số chứng từ
      if (sig(old, dc) === sig(nl, dc)) continue;
      if (!done.length && onFirst) onFirst();
      const before = old.reduce((s, l) => s + KT.num(l.st), 0),
        after = nl.reduce((s, l) => s + KT.num(l.st), 0);
      if (dc) {
        KT.S.journal = KT.S.journal.filter(l => l.tag !== x.t);
        A.chen(x.t, nl);
      } else {
        const J = KT.S.journal,
          cho = J.findIndex(l => l.tag === x.t);
        nl.forEach(l => {
          l.tag = x.t;
          l.id = KT.newId();
          l.mod = D.today();
        });
        KT.S.journal = [...J.slice(0, cho), ...nl, ...J.slice(cho).filter(l => l.tag !== x.t)];
      }
      KT.touch(true);
      done.push({ kind: x.kind, key: x.key, n: nl.length, before, after });
    }
    return done;
  };
  /** Tự động hạch toán cho MỌI tháng có nghiệp vụ nhập tay (không cần đổi tháng ở thanh kỳ): lương, khấu hao, phân bổ, ghi nhận chi phí còn thiếu,
   *  giá thành 154, khấu trừ GTGT (cuối kỳ khai), kết chuyển 911 theo tháng, quý hoặc năm, chi phí thuế TNDN (tháng 12). Chỉ thêm bút toán chưa có; bút toán đã có do autoResync cập nhật.
   *  them: chạy ngầm sau khi sửa sổ, { loại: tháng cuối đã chạy, truoc: gọi trước lần ghi đầu }; bỏ qua nhóm người dùng đã xóa. */
  KT.autoRunAll = (den, them) => {
    const lk = S().lockedUntil || '',
      J = S().journal.filter(l => !l.tag && D.parse(l.ng)),
      co = [...new Set(J.map(l => D.parse(l.ng).slice(0, 7)))].sort(),
      ms = [],
      done = [];
    let snap = false;
    /* chạy liên tục từ tháng đầu, kể cả tháng không có chứng từ: lương, khấu hao, phân bổ, thuế quý vẫn phát sinh. den: chỉ đến hết tháng này */
    if (co.length)
      for (let m = co[0], c = den && den > co[co.length - 1] ? den : co[co.length - 1]; m <= c && (!den || m <= den); m = D.addMonths(m, 1))
        ms.push(m);
    const T = KT.tax,
      coTag = cacTag();
    const put = (kind, key, lines, lab) => {
      if (!lines || !lines.length || A.lines(A.tagOf(kind, key)).length) return;
      if (S().company.autoBo) delete S().company.autoBo[A.tagOf(kind, key)];
      if (!snap) {
        them ? them.truoc() : KT.snapshot();
        snap = true;
      }
      A.chen(A.tagOf(kind, key), lines);
      KT.touch(true);
      done.push({ kind, key, n: lines.length, lab });
    };
    KT.autoHold(() => {
      for (const m of ms) {
        const e = D.eom(m);
        if (lk && e <= lk) continue;
        const run = (kind, key, lab) => {
          if (
            them &&
            (coTag.has(A.tagOf(kind, key)) ||
              (S().company.autoBo || {})[A.tagOf(kind, key)] ||
              m > [them[kind] || '', them.kc || ''].sort()[1])
          )
            return;
          try {
            put(kind, key, regen(kind, key), lab || NAME[kind] + ' ' + m.slice(5) + '/' + m.slice(0, 4));
          } catch (x) {
            console.error(x);
          }
        };
        run('bl', m);
        run('kh', m);
        run('pb', m);
        run('dc', m);
        {
          const k = A.kySX(m);
          if (k.cuoi === m || (m === ms[ms.length - 1] && !den && A.hetKyKC(k, m)))
            run('sx', k.key, 'giá thành 154 ' + (k.dau === k.cuoi ? m.slice(5) + '/' + m.slice(0, 4) : k.ten));
        }
        try {
          const vp = T && T.periods ? T.periods(S().company.kyGTGT, D.bom(m), e)[0] : null;
          if (!vp || !vp.to || vp.to === e) run('gtgt', vp ? vp.key : m);
        } catch (x) {}
        if (/-(03|06|09)$/.test(m))
          run('tndnq', m.slice(0, 4) + '-Q' + +m.slice(5) / 3, 'thuế TNDN tạm tính quý ' + +m.slice(5) / 3 + '/' + m.slice(0, 4));
        if (m.slice(5) === '12') run('tndn', m.slice(0, 4), 'chi phí thuế TNDN ' + m.slice(0, 4));
        const ky = A.kyKC(m);
        if (ky.cuoi === m || (m === ms[ms.length - 1] && !den && A.hetKyKC(ky, m))) run('kc', ky.key, 'kết chuyển 911 ' + ky.ten);
      }
    });
    return done;
  };
  /* doanh thu, giá vốn, chi phí suy ra từ tiền: tiền thu về chưa chắc đã là doanh thu, nên hỏi trước khi ghi */
  KT.uocList = () => {
    const lk = S().lockedUntil || '',
      ok = S().company.uocOk || {},
      ms = [
        ...new Set(
          S()
            .journal.filter(l => !l.tag && D.parse(l.ng))
            .map(l => D.parse(l.ng).slice(0, 7)),
        ),
      ].sort(),
      out = [],
      j0 = S().journal;
    // tính thử lần lượt từng tháng trên bản nháp để số dư tháng trước không lặp lại ở tháng sau
    S().journal = j0.slice();
    try {
      ms.forEach(m => {
        if ((ok[m] && typeof ok[m] !== 'object') || (lk && D.eom(m) <= lk)) return;
        const a = A.accrue(m).lines.filter(l => !A.uocDuoc(m, l));
        if (!a.length) return;
        out.push({ m, a });
        a.forEach(l => S().journal.push(Object.assign({}, l, { tag: A.tagOf('dc', m), id: KT.newId() })));
        KT.version++;
        KT._cache = null;
      });
    } catch (e) {
      console.error(e);
    } finally {
      S().journal = j0;
      KT.version++;
      KT._cache = null;
    }
    return out;
  };
  /** gom theo tháng và khách, nhà cung cấp: [{ m, k, ls, tong, ten }] */
  const gomUoc = () =>
    KT.uocList().flatMap(x => {
      const g = new Map();
      x.a.forEach(l => (g.get(l._k) || g.set(l._k, []).get(l._k)).push(l));
      return [...g].map(([k, ls]) => ({ m: x.m, k, ls, tong: ls.reduce((s, l) => s + KT.num(l.st), 0) }));
    });
  UI.uocAsk = () => {
    const ds = gomUoc();
    if (!ds.length) return;
    const E = KT.esc,
      chon = (x, i) =>
        '<select data-uoc="' +
        i +
        '" aria-label="Cách xử lý"><option value="ghi">' +
        (x.k === 'gv' ? 'Ghi giá vốn' : x.k.startsWith('131') ? 'Đã giao, đã xong: ghi doanh thu' : 'Đã nhận hàng, dịch vụ: ghi chi phí') +
        '</option>' +
        (x.k === 'gv' ? '' : '<option value="ung">Là tiền ứng trước, đặt cọc</option>') +
        '<option value="sau">Để sau</option></select>';
    UI.modal(
      'Khoản đã thu, đã chi nhưng chưa có hóa đơn',
      '<p>Phần mềm <b>chưa ghi</b> các khoản dưới đây vì chỉ suy ra từ dòng tiền. Chọn cách xử lý cho từng khoản. Tiền khách ứng trước để ở bên Có 131, chưa phải doanh thu. Khoản nào ghi doanh thu thì vẫn phải xuất hóa đơn; khi có hóa đơn, dòng tạm ghi tự mất.</p><div class="tw" style="max-height:46vh"><table class="t"><thead><tr><th>Tháng</th><th>Nội dung</th><th>Bút toán</th><th class="r">Số tiền</th><th>Xử lý</th></tr></thead><tbody>' +
        ds
          .map(
            (x, i) =>
              '<tr><td class="nw">' +
              x.m.slice(5) +
              '/' +
              x.m.slice(0, 4) +
              '</td><td>' +
              E(x.ls[0].dg) +
              '</td><td class="nw">' +
              x.ls.map(l => l.no + '/' + l.co).join('<br>') +
              '</td><td class="r nw">' +
              f(x.tong) +
              '</td><td>' +
              chon(x, i) +
              '</td></tr>',
          )
          .join('') +
        '</tbody></table></div>',
      '<button class="btn" data-a="close">Để sau</button><button class="btn pri" data-a="uocok">Làm theo lựa chọn</button>',
      true,
    );
  };
  UI.act.uocok = () => {
    const ds = gomUoc().map((x, i) => {
      const o = document.querySelector('[data-uoc="' + i + '"]');
      return Object.assign(x, { xl: o ? o.value : 'ghi' });
    });
    UI.closeModal();
    const ls = ds.filter(x => x.xl === 'ghi'),
      ung = ds.filter(x => x.xl === 'ung');
    if (!ls.length && !ung.length) return;
    KT.snapshot();
    KT.autoHold(() => {
      ung.forEach(x => A.ungTruoc(x.k, x.m, x.tong));
      ls.forEach(x => A.uocGhi(x.m, x.ls));
      [...new Set(ls.map(x => x.m))].forEach(m => {
        const t = A.tagOf('dc', m),
          nl = regen('dc', m);
        S().journal = S().journal.filter(l => l.tag !== t);
        A.chen(t, nl);
        KT.touch(true);
      });
      KT.touch(true);
      KT.autoResync();
    });
    KT.logAct('Xử lý khoản đã thu, đã chi chưa có hóa đơn', ls.length + ung.length, true);
    UI.render();
    UI.toast(
      (ls.length ? 'Đã ghi ' + ls.length + ' khoản. ' : '') +
        (ung.length ? 'Đã để ' + ung.length + ' khoản là tiền ứng trước. ' : '') +
        'Khi có hóa đơn thật, các dòng này tự mất.',
    );
  };
  UI.act.autorunall = () => {
    if (KT.readOnly) {
      UI.toast('Bạn chỉ có quyền xem.');
      return;
    }
    const d = KT.autoRunAll();
    UI.render();
    UI.uocAsk();
    if (!d.length) {
      UI.toast('Không có bút toán tự động nào còn thiếu ở các tháng đã có dữ liệu.');
      return;
    }
    KT.logAct('Tự động hạch toán ' + d.length + ' nhóm bút toán', d.length, true);
    UI.toast(
      'Đã tự hạch toán ' +
        d.length +
        ' nhóm bút toán (' +
        d.reduce((x, y) => x + y.n, 0) +
        ' dòng): ' +
        d
          .slice(0, 6)
          .map(x => x.lab)
          .join('; ') +
        (d.length > 6 ? '…' : '') +
        '. Bấm Hoàn tác nếu không đúng ý.',
    );
  };
  let seen = -1,
    daDu = -1,
    busy = false,
    moc;
  /* chạy theo việc vừa làm nên nằm chung một bước hoàn tác với việc đó. du: ghi tiếp cả phần còn thiếu, chỉ sau khi người dùng ngừng tay */
  const run = du => {
    if (busy || KT.readOnly || (S().company || {}).autoSync === '0' || (du === true ? daDu : seen) === KT.version) return;
    busy = true;
    let chup = KT.daChup(moc);
    const chup1 = () => {
      if (!chup) KT.snapshot();
      chup = true;
    };
    try {
      nhoXoa();
      let d = KT.autoResync(chup1),
        moi = [];
      if (du === true) {
        const den = KT.autoDen(),
          c = Object.values(den).sort().pop();
        if (c) moi = KT.autoRunAll(c, Object.assign(den, { truoc: chup1 }));
        for (let i = 0; moi.length && i < 3; i++) {
          const x = KT.autoResync();
          if (!x.length) break;
          d = d.concat(x.filter(y => !d.some(z => z.kind === y.kind && z.key === y.key)));
        }
        daDu = KT.version;
      }
      biet = cacTag();
      seen = KT.version;
      if (moi.length) KT.logAct('Tự ghi tiếp bút toán còn thiếu: ' + moi.map(x => x.lab).join('; '), moi.length, true);
      if (d.length)
        KT.logAct(
          'Tự cập nhật bút toán tự động theo sổ PS: ' +
            d
              .map(
                x =>
                  NAME[x.kind] +
                  ' ' +
                  (x.kind === 'kc' ? lbl(x.key.slice(0, 10), x.key.slice(11)) : x.kind === 'sx' ? A.kyTuKhoa(x.key).ten : x.key) +
                  (Math.round(x.before) !== Math.round(x.after) ? ' (' + f(x.before) + ' → ' + f(x.after) + ')' : ''),
              )
              .join('; '),
          d.length,
          true,
        );
      if (moi.length || d.length)
        UI.baoTu39(
          (moi.length
            ? 'Đã tự ghi ' + moi.length + ' nhóm bút toán' + (d.length ? ', cập nhật ' + d.length : '')
            : 'Đã tự cập nhật ' + d.length + ' nhóm bút toán') +
            ': ' +
            [...new Set(d.concat(moi).map(x => NAME[x.kind]))].join(', ') +
            '.',
        );
    } catch (e) {
      console.error(e);
    } finally {
      busy = false;
      if (du === true) moc = KT.mocBuoc();
    }
  };
  UI.baoTu39 = KT.lop(t => UI.toast(t));
  UI.truocVe.unshift(run);
  // sửa trực tiếp trên sổ PS (không vẽ lại trang): chạy sau khi ngừng gõ; chỉ vẽ lại khi không đang nhập ô nào
  let tm = 0;
  KT.sauDoi.push(() => {
    if (!busy) {
      clearTimeout(tm);
      tm = setTimeout(
        () => {
          const v = KT.version;
          run(true);
          if (KT.version !== v) {
            const a = document.activeElement;
            if (!(a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName) && a.closest('#page'))) UI.render();
            else {
              pend = 1;
              UI.psDanhSo();
            }
          }
        },
        S().journal.length < 3000 ? 700 : 2500,
      );
    }
  });
  let pend = 0;
  document.addEventListener(
    'focusout',
    () => {
      if (pend)
        setTimeout(() => {
          const a = document.activeElement;
          if (pend && !(a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName) && a.closest('#page'))) {
            pend = 0;
            UI.render();
          }
        }, 50);
    },
    true,
  );
  KT.autoHold = fn => {
    const b0 = busy;
    busy = true;
    try {
      return fn();
    } finally {
      busy = b0;
      clearTimeout(tm);
      seen = KT.version;
    }
  };
  // hoàn tác, khôi phục, mở dữ liệu: không tự tính lại ngay (để hoàn tác được); lần sửa kế tiếp mới cập nhật
  ['undo', 'setState'].forEach(k => {
    const o = KT[k];
    if (typeof o !== 'function') return;
    KT[k] = function () {
      const b0 = busy;
      busy = true;
      try {
        return o.apply(this, arguments);
      } finally {
        busy = b0;
        clearTimeout(tm);
        biet = k === 'undo' ? cacTag() : null;
        seen = daDu = KT.version;
        moc = KT.mocBuoc();
      }
    };
  });

  /* ================= DÒNG GHI Ở TÀI KHOẢN MẸ, SỔ THEO DÕI Ở TÀI KHOẢN CON ================= */
  const ngay = l => D.parse(l.ng) || '',
    khoa = l => !!S().lockedUntil && ngay(l) <= S().lockedUntil;
  const ghiMe = me => S().journal.filter(l => !l.tag && (l.no === me || l.co === me) && !khoa(l));
  KT.soat.push(out =>
    ['3331', '334'].forEach(me => {
      const con = KT.tkCon(me),
        L = con === me ? [] : ghiMe(me);
      if (!L.length || KT.cheDo(+(ngay(L[0]) || '2026').slice(0, 4)) === '152') return;
      out.push({
        sev: 'warn',
        code: 'D47',
        group: 'Định khoản',
        msg: L.length + ' dòng ghi TK ' + me + ' trong khi sổ theo dõi ở TK ' + con + ', nên TK ' + con + ' còn treo số dư.',
        fix: 'Chuyển các dòng này sang TK ' + con + '. Tổng số của TK ' + me + ' không đổi.',
        id: L[0].id,
        ct: L[0].ct,
        date: ngay(L[0]),
        go: 'ps',
        tkMe: me,
      });
    }),
  );
  KT.fix.propose.boc((tiep, i) => {
    if (i.code !== 'D47') return tiep(i);
    const me = i.tkMe,
      con = KT.tkCon(me),
      L = ghiMe(me);
    if (con === me || !L.length) return null;
    return {
      key: 'D47|' + me,
      desc:
        'Chuyển ' + L.length + ' dòng từ TK ' + me + ' sang TK ' + con + ', cộng ' + KT.f(L.reduce((s, l) => s + KT.num(l.st), 0)) + '.',
      fields: [],
      apply: () => {
        L.forEach(l => {
          if (l.no === me) l.no = con;
          if (l.co === me) l.co = con;
        });
        KT.touch(true);
        return '';
      },
    };
  });
})(window);
