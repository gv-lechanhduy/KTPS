// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== ĐỐI CHIẾU SỐ LIỆU GIỮA CÁC SỔ VÀ BÁO CÁO: CĐPS · B01 · B02 · B03 · sổ chi tiết · thuế GTGT lãi tiền gửi =====
   KT.recon(to, from) → { from, to, checks[], bad } ; mỗi kiểm tra: { code, group, name, a:{l,v}, b:{l,v}, diff, ok, skip, causes[], fixes[] }
   fixes[] = { t, go, sub?, op?, k? }  (go: mở màn hình; op: điều chỉnh có thể áp dụng, xem KT.recon.apply)
   Chỉ đọc dữ liệu. Kết quả cũng được đưa vào KT.audit() (mã R01…R16, F01) để Tổng quan, Trợ lý và màn hình Kiểm tra cùng thấy. */
(function (G) {
  'use strict';
  const KT = G.KT,
    D = KT.d,
    f = KT.f,
    num = KT.num;
  const TOL = 1; // sai lệch tối đa 1 đồng (làm tròn)
  const ms = (rep, k) => {
    const r = rep.rows.find(x => x.ms === k);
    return r ? num(r.cur) : 0;
  };
  const lab = a => {
    const x = KT.acc && KT.acc.get ? KT.acc.get(a) : null;
    return x ? x.name : '';
  };

  /** tìm nguyên nhân chênh lệch: dòng có số tiền đúng bằng chênh lệch (thiếu / thừa một dòng) hoặc bằng một nửa (nhập nhầm bên Nợ/Có) */
  const explain = (items, diff) => {
    const out = [];
    const d = Math.abs(Math.round(diff));
    if (!d) return out;
    const eq = items.filter(x => Math.abs(Math.abs(x.v) - d) <= TOL),
      half = items.filter(x => d % 2 === 0 && Math.abs(Math.abs(x.v) * 2 - d) <= TOL);
    eq.slice(0, 3).forEach(x =>
      out.push({
        txt: x.l + ' có số tiền ' + f(x.v) + ' đúng bằng chênh lệch: có thể thiếu bút toán đối ứng, hoặc dòng này nhập thừa.',
        item: x,
      }),
    );
    half
      .slice(0, 3)
      .forEach(x => out.push({ txt: x.l + ' (' + f(x.v) + ') bằng một nửa chênh lệch: có thể nhập nhầm bên Nợ/Có.', item: x, swap: true }));
    return out;
  };

  KT.recon = (to, from) => {
    const L = KT.compute(),
      S = KT.S;
    to = to || L.last || D.today();
    from = from || to.slice(0, 4) + '-01-01';
    const P = KT.rep.cdps(from, to),
      acc = {};
    P.rows.forEach(r => {
      if (String(r.tk).length === 3) acc[r.tk] = r;
    });
    const bal = tk => (acc[tk] ? num(acc[tk].cn) - num(acc[tk].cc) : 0); // dư Nợ dương, dư Có âm
    const sumBal = re =>
      Object.keys(acc)
        .filter(k => re.test(k))
        .reduce((s, k) => s + bal(k), 0);
    const inP = l => l.date >= from && l.date <= to;
    const checks = [];
    const add = c => {
      c.diff = c.skip ? 0 : Math.round(num(c.a.v) - num(c.b.v));
      c.ok = c.skip || Math.abs(c.diff) <= (c.cnt ? 0 : TOL);
      c.causes = c.causes || [];
      c.fixes = c.fixes || [];
      checks.push(c);
      return c;
    };
    const G1 = 'Bảng cân đối số phát sinh',
      G2 = 'Bảng cân đối kế toán',
      G3 = 'Báo cáo kết quả kinh doanh',
      G4 = 'Sổ chi tiết và sổ cái';

    /* ---- 1. CĐPS ---- */
    {
      const T = P.T,
        c = add({
          code: 'R01',
          group: G1,
          name: 'Số dư đầu kỳ: tổng Nợ = tổng Có',
          a: { l: 'Dư đầu kỳ Nợ', v: T.on },
          b: { l: 'Dư đầu kỳ Có', v: T.oc },
        });
      if (!c.ok) {
        const items = S.opening
          .filter(o => num(o.no) || num(o.co))
          .map(o => ({ l: 'TK ' + o.tk + (o.dt ? ' – ' + o.dt : '') + (o.vt ? ' – ' + o.vt : ''), v: num(o.no) - num(o.co), o }));
        const ex = explain(items, c.diff);
        c.causes = ex.map(e => e.txt);
        if (!c.causes.length)
          c.causes.push(
            'Chênh lệch ' +
              f(Math.abs(c.diff)) +
              ' không khớp với riêng dòng nào: thường do thiếu một vài tài khoản (tiền, công nợ, hàng tồn, vốn) hoặc nhập số sai.',
          );
        c.causes.push(
          'Với số dư đầu kỳ, tài sản ghi bên Nợ (tiền, phải thu, hàng, TSCĐ); nợ phải trả và vốn ghi bên Có (phải trả, vốn góp, lợi nhuận chưa phân phối).',
        );
        const sw = ex.find(e => e.swap && e.item.o);
        if (sw) c.fixes.push({ t: 'Đảo bên Nợ/Có của ' + sw.item.l, op: 'swapOpen', k: S.opening.indexOf(sw.item.o), go: 'dm_dk' });
        c.fixes.push({ t: 'Mở Số dư đầu kỳ để soát', go: 'dm_dk' });
      }
      add({
        code: 'R02',
        group: G1,
        name: 'Phát sinh trong kỳ: tổng Nợ = tổng Có',
        a: { l: 'Phát sinh Nợ', v: T.pn },
        b: { l: 'Phát sinh Có', v: T.pc },
        fixes: [{ t: 'Mở Kiểm tra dữ liệu', go: 'chk' }],
        causes: ['Mỗi dòng PS đều có cả Nợ và Có nên không lệch; nếu lệch thì có dòng thiếu một bên TK (xem mã E01).'],
      });
      add({
        code: 'R03',
        group: G1,
        name: 'Số dư cuối kỳ: tổng Nợ = tổng Có',
        a: { l: 'Dư cuối kỳ Nợ', v: T.cn },
        b: { l: 'Dư cuối kỳ Có', v: T.cc },
        causes: ['Thường là hệ quả của lệch ở dư đầu kỳ (R01) hoặc dòng thiếu bên (R02): sửa hai mục đó trước.'],
      });
    }

    /* ---- 2. B01 ---- */
    const b01 = KT.rep.b01(to);
    {
      const wrong = [];
      Object.keys(acc).forEach(k => {
        const v = bal(k);
        if (!v) return;
        const d = DEBIT[k.slice(0, 3)];
        if ((d === 'N' && v < 0) || (d === 'C' && v > 0)) wrong.push('TK ' + k + ' dư bên ' + (v > 0 ? 'Nợ' : 'Có') + ' ' + f(Math.abs(v)));
      });
      add({
        code: 'R04',
        group: G2,
        name: 'B01: Tổng tài sản = Tổng nguồn vốn',
        a: { l: 'Tổng tài sản (280)', v: ms(b01, 280) },
        b: { l: 'Tổng nguồn vốn (440)', v: ms(b01, 440) },
        causes: ['Kiểm tra R01–R03 trước: B01 chỉ cân khi bảng cân đối phát sinh cân.'].concat(
          wrong.length ? ['Tài khoản dư sai bên (xem mục R15): ' + wrong.slice(0, 4).join('; ') + '.'] : [],
        ),
        fixes: [
          { t: 'Mở Số dư đầu kỳ', go: 'dm_dk' },
          { t: 'Mở Kiểm tra dữ liệu', go: 'chk' },
        ],
      });
      if (!acc['229'])
        add({
          code: 'R05',
          group: G2,
          name: 'B01: Tiền (110) khớp CĐPS (TK 111, 112, 113)',
          a: { l: 'B01 mã 110', v: ms(b01, 110) },
          b: { l: 'CĐPS dư Nợ 111+112+113', v: sumBal(/^11[123]$/) },
          fixes: [{ t: 'Mở Sổ cái tiền', go: 'sach' }],
        });
      if (!acc['229'])
        add({
          code: 'R05b',
          group: G2,
          name: 'B01: Hàng tồn kho (140) khớp CĐPS (TK 151–158, chi phí 62x chưa kết chuyển)',
          a: { l: 'B01 mã 140', v: ms(b01, 140) },
          b: { l: 'CĐPS dư Nợ 151–158, 62x', v: sumBal(/^(15[1-8]|62[1237])$/) },
        });
    }

    /* ---- 3. B02, B03 ---- */
    const b02 = KT.rep.b02(from, to),
      v2 = k => ms(b02, k);
    {
      const chain = [
        [10, v2(1) - v2(2), 'Doanh thu thuần (10) = 01 − 02'],
        [20, v2(10) - v2(11), 'Lợi nhuận gộp (20) = 10 − 11'],
        [30, v2(20) + v2(21) + v2(22) - v2(23) - v2(25) - v2(26), 'LN thuần từ HĐKD (30) = 20 + 21 + 22 − (23 + 25 + 26)'],
        [50, v2(30) + v2(40), 'LNTT (50) = 30 + 40'],
        [60, v2(50) - v2(51) - v2(52), 'LNST (60) = 50 − 51 − 52'],
      ];
      chain.forEach(([m, calc, name]) =>
        add({
          code: 'R06',
          group: G3,
          name: 'B02 cộng đúng: ' + name,
          a: { l: 'Mã ' + m + ' trên báo cáo', v: v2(m) },
          b: { l: 'Tính lại từ các mã thành phần', v: calc },
          causes: ['Công thức của báo cáo bị sửa hoặc có mã số thành phần không được tính: báo lỗi phần mềm.'],
        }),
      );
    }
    {
      const J = L.all.filter(l => inP(l) && !/^911/.test(l.no) && !/^911/.test(l.co));
      const side = (re, dr) => J.reduce((s, l) => s + ((dr ? re.test(l.no) : re.test(l.co)) ? num(l.amt) : 0), 0);
      add({
        code: 'R07',
        group: G3,
        name: 'B02: Doanh thu (01) khớp ghi Có TK 511',
        a: { l: 'B02 mã 01', v: v2(1) },
        b: {
          l: 'Có 511 − Nợ 511 (không tính kết chuyển, giảm trừ)',
          v: side(/^511/, false) - J.reduce((s, l) => s + (/^511/.test(l.no) && !/^521/.test(l.co) ? num(l.amt) : 0), 0),
        },
        causes: [
          'Lệch thường do dòng doanh thu có TK 511 ghi tay với ngày ngoài kỳ, hoặc Nợ 511 điều chỉnh chưa phân loại là giảm trừ (TK 521).',
        ],
        fixes: [{ t: 'Xem sổ cái TK 511', go: 'sach' }],
      });
      add({
        code: 'R07b',
        group: G3,
        name: 'B02: Giá vốn (11) khớp ghi Nợ TK 632',
        a: { l: 'B02 mã 11', v: v2(11) },
        b: { l: 'Nợ 632 − Có 632 (không tính kết chuyển)', v: side(/^632/, true) - side(/^632/, false) },
        causes: ['Giá vốn có thể thiếu (chưa ghi dòng xuất kho) hoặc dòng kết chuyển ghi Có 632 sang tài khoản không phải 911.'],
        fixes: [{ t: 'Mở Bút toán tự động', go: 'tudong' }],
      });
    }
    {
      /* kết chuyển lãi lỗ sang 421 phải bằng LNST của kỳ đã kết chuyển */
      const tr = L.all.filter(
        l => l.date >= from && l.date <= to && ((/^911/.test(l.no) && /^421/.test(l.co)) || (/^421/.test(l.no) && /^911/.test(l.co))),
      );
      if (tr.length) {
        const last = tr.reduce((m, l) => (l.date > m ? l.date : m), ''),
          eom = D.eom(last.slice(0, 7)),
          dau = tr.reduce((m, l) => {
            const x = KT.auto.kyKC(l.date.slice(0, 7)).from;
            return x < m ? x : m;
          }, from);
        const cut = KT.rep.b02(dau, eom);
        const moved = tr.filter(l => l.date <= eom).reduce((s, l) => s + (/^911/.test(l.no) ? num(l.amt) : -num(l.amt)), 0);
        add({
          code: 'R08',
          group: G3,
          name: 'Lãi lỗ kết chuyển sang 421 (đến ' + last.slice(5, 7) + '/' + last.slice(0, 4) + ') = LNST trên B02',
          a: { l: 'Kết chuyển 911 → 421', v: moved },
          b: { l: 'LNST (60) đến cuối tháng đó', v: Math.abs(moved - ms(cut, 50)) <= TOL ? ms(cut, 50) : ms(cut, 60) },
          causes: [
            'Số kết chuyển khác LNST thường do: chưa kết chuyển hết các tháng trước; thuế TNDN (8211) chưa hạch toán trước khi kết chuyển; hoặc kết chuyển một phần.',
          ],
          fixes: [{ t: 'Mở Bút toán tự động (kết chuyển, thuế TNDN)', go: 'tudong' }],
        });
        /* sau kết chuyển, TK loại 5–8 và 911 phải hết số dư */
        const giua = KT.auto.kySX(last.slice(0, 7)).to > eom,
          Pc = KT.rep.cdps(from, eom),
          left = Pc.rows.filter(
            r => String(r.tk).length === 3 && (giua ? /^([5789]|6[^2])/ : /^[5-9]/).test(r.tk) && Math.abs(num(r.cn) - num(r.cc)) > TOL,
          );
        add({
          code: 'R09',
          group: G3,
          cnt: 1,
          name: 'Sau kết chuyển cuối ' + last.slice(5, 7) + '/' + last.slice(0, 4) + ', TK loại 5–9 phải hết số dư',
          a: { l: 'Số TK còn dư', v: left.length },
          b: { l: 'Kỳ vọng', v: 0 },
          causes: left
            .slice(0, 6)
            .map(
              r =>
                'TK ' +
                r.tk +
                ' (' +
                (r.name || lab(r.tk)) +
                ') còn dư ' +
                (num(r.cn) > num(r.cc) ? 'Nợ ' : 'Có ') +
                f(Math.abs(num(r.cn) - num(r.cc))) +
                '.',
            )
            .concat(
              left.length
                ? [
                    'Nguyên nhân thường gặp: phát sinh ghi sau ngày kết chuyển, kết chuyển thiếu một tài khoản (ví dụ 711, 811, 821), hoặc kết chuyển sai số.',
                  ]
                : [],
            ),
          fixes: [
            { t: 'Chạy Bút toán tự động → Kết chuyển', go: 'tudong' },
            { t: 'Xem Sổ PS', go: 'ps' },
          ],
        });
      }
    }
    {
      const b03 = KT.rep.b03(from, to);
      add({
        code: 'R10',
        group: G3,
        name: 'B03: Tiền cuối kỳ khớp B01',
        a: { l: 'B03 tiền cuối kỳ', v: ms(b03, 70) },
        b: { l: 'B01 mã 110', v: ms(b01, 110) },
        causes: [
          'B03 tính theo mã luồng tiền (LCTT) của từng dòng thu/chi. Dòng thu chi tiền chưa có mã LCTT, hoặc chuyển tiền nội bộ giữa 111 và 112 chưa mã 0, làm lệch.',
        ],
        fixes: [
          { t: 'Mở Báo cáo tài chính', go: 'bctc' },
          { t: 'Xem Kiểm tra dữ liệu', go: 'chk' },
        ],
      });
    }

    /* ---- 4. Sổ chi tiết với sổ cái ---- */
    ['131', '331'].forEach(tk => {
      const cn = KT.rep.congNo(tk, from, to);
      const detail = cn.rows.filter(r => r.pt).reduce((s, r) => s + num(r.cn) - num(r.cc), 0);
      const miss = L.all.filter(
        l => inP(l) && ((l.no || '').startsWith(tk) || (l.co || '').startsWith(tk)) && !(l.pt || l.dn || l.dc) && !l.auto,
      );
      add({
        code: tk === '131' ? 'R11' : 'R12',
        group: G4,
        name: 'Sổ chi tiết công nợ TK ' + tk + ' khớp sổ cái',
        a: { l: 'Tổng các đối tượng', v: detail },
        b: { l: 'Sổ cái TK ' + tk, v: bal(tk) },
        causes: miss.length
          ? [
              miss.length +
                ' dòng ghi TK ' +
                tk +
                ' chưa có mã đối tượng (ví dụ ' +
                miss
                  .slice(0, 3)
                  .map(l => l.ct)
                  .join(', ') +
                '): các dòng này không vào sổ chi tiết của ai.',
            ]
          : ['Số dư đầu kỳ của TK ' + tk + ' có thể chưa gắn mã đối tượng.'],
        fixes: [
          { t: 'Mở Kiểm tra dữ liệu', go: 'chk' },
          { t: 'Mở Số dư đầu kỳ', go: 'dm_dk' },
        ],
      });
    });
    {
      const nx = KT.rep.nxt(from, to);
      add({
        code: 'R13',
        group: G4,
        name: 'Bảng nhập – xuất – tồn khớp sổ cái kho (TK 152, 153, 155, 156, 157, 158)',
        a: { l: 'Giá trị tồn trên bảng NXT', v: nx.T.cv },
        b: { l: 'Sổ cái dư Nợ', v: sumBal(/^15[235-8]$/) },
        causes: [
          'Dòng ghi TK kho nhưng thiếu mã hàng (VT) không vào thẻ kho.',
          'Dòng giá vốn nhập cố định khi dùng phương pháp FIFO/đích danh (xem cảnh báo W22).',
        ],
        fixes: [{ t: 'Mở Kiểm tra dữ liệu', go: 'chk' }],
      });
    }
    {
      const ts = KT.rep.tscd(from, to);
      const rows = (ts.rows || []).filter(r => r.code);
      const ng = rows.reduce((s, r) => s + num(r.ng), 0),
        hm = rows.reduce((s, r) => s + num(r.ng) - num(r.cl), 0);
      if (rows.length || bal('211') || bal('213')) {
        add({
          code: 'R14',
          group: G4,
          name: 'Sổ TSCĐ: nguyên giá khớp TK 211, 212, 213',
          a: { l: 'Tổng nguyên giá sổ TSCĐ', v: ng },
          b: { l: 'Sổ cái 211+212+213', v: sumBal(/^21[123]$/) },
          causes: ['Số dư đầu kỳ TK 211 chưa khai chi tiết từng tài sản ở Danh mục TSCĐ, hoặc mua TSCĐ ghi tay mà chưa thêm vào danh mục.'],
          fixes: [{ t: 'Mở Danh mục TSCĐ', go: 'dm_ts' }],
        });
        add({
          code: 'R14b',
          group: G4,
          name: 'Sổ TSCĐ: hao mòn lũy kế khớp TK 214',
          a: { l: 'Hao mòn theo sổ TSCĐ', v: hm },
          b: { l: 'Sổ cái 214 (dư Có)', v: -bal('214') },
          causes: ['Khấu hao chưa trích đủ các tháng (xem Bút toán tự động), hoặc hao mòn đầu kỳ chưa nhập đủ.'],
          fixes: [{ t: 'Mở Bút toán tự động', go: 'tudong' }],
        });
      }
    }

    /* ---- 5. Dư sai bên ---- */
    {
      const wrong = [];
      Object.keys(acc).forEach(k => {
        const v = bal(k);
        if (Math.abs(v) <= TOL) return;
        const d = DEBIT[k];
        if (d === 'N' && v < 0) wrong.push('TK ' + k + ' (' + lab(k) + ') dư Có ' + f(-v));
        else if (d === 'C' && v > 0) wrong.push('TK ' + k + ' (' + lab(k) + ') dư Nợ ' + f(v));
      });
      add({
        code: 'R15',
        group: G4,
        cnt: 1,
        name: 'Tài khoản dư sai bên bình thường',
        a: { l: 'Số TK dư bất thường', v: wrong.length },
        b: { l: 'Kỳ vọng', v: 0 },
        causes: wrong
          .slice(0, 8)
          .concat(
            wrong.length
              ? [
                  'Tiền, hàng tồn, TSCĐ không thể dư Có (âm): thường là chi vượt số có hoặc xuất kho trước khi nhập. Vốn, phải trả không thể dư Nợ trừ khi trả trước, nộp thừa.',
                ]
              : [],
          ),
        fixes: [{ t: 'Mở Kiểm tra dữ liệu', go: 'chk' }],
      });
    }
    return { from, to, checks, bad: checks.filter(c => !c.ok) };
  };
  /* bên dư bình thường: N = Nợ (tài sản), C = Có (nguồn vốn); TK có thể dư cả hai bên (131, 331, 138, 338, 421, 333x, 141…) bỏ qua */
  const DEBIT = {
    111: 'N',
    112: 'N',
    113: 'N',
    121: 'N',
    128: 'N',
    133: 'N',
    151: 'N',
    152: 'N',
    153: 'N',
    154: 'N',
    155: 'N',
    156: 'N',
    157: 'N',
    158: 'N',
    211: 'N',
    212: 'N',
    213: 'N',
    214: 'C',
    221: 'N',
    222: 'N',
    228: 'N',
    242: 'N',
    244: 'N',
    334: 'C',
    335: 'C',
    341: 'C',
    411: 'C',
    3331: 'C',
  };

  /** năm cũ chưa đóng sổ mà đã có chứng từ của năm sau: trả về năm đầu tiên chưa đóng (hoặc 0) và danh sách năm */
  KT.yearGap = () => {
    const S = KT.S,
      ys = [...new Set(S.journal.filter(l => !l.tag && D.parse(l.ng)).map(l => +String(D.parse(l.ng)).slice(0, 4)))].sort();
    if (ys.length < 2) return { y: 0, years: [], next: 0 };
    const mx = ys[ys.length - 1],
      un = ys.filter(y => y < mx && !(S.closes || {})['Y:' + y] && !(S.archive || {})[y]);
    return { y: un[0] || 0, years: un, next: mx };
  };

  /** áp dụng một điều chỉnh đề xuất; trả về mô tả hoặc '' */
  KT.recon.apply = fx => {
    const S = KT.S;
    if (fx.op === 'swapOpen') {
      const o = S.opening[fx.k];
      if (!o) return '';
      KT.snapshot();
      const a = o.no;
      o.no = o.co;
      o.co = a;
      KT.logAct && KT.logAct('Đảo bên Nợ/Có số dư đầu kỳ TK ' + o.tk, 1, true);
      KT.touch(true);
      return 'Đã đảo bên Nợ/Có của số dư đầu kỳ TK ' + o.tk + '. Bấm Hoàn tác nếu không đúng.';
    }
    return '';
  };

  /* ---- đưa kết quả vào KT.audit ---- */
  KT.soat.push(out => {
    const L = KT.S.journal.length ? KT.compute() : null;
    if (!L || !L.last) return out;
    try {
      KT.recon().bad.forEach(c =>
        out.push({
          sev: /^R0[1-4]$|^R10$/.test(c.code) ? 'err' : 'warn',
          code: c.code,
          group: 'Đối chiếu số liệu',
          msg:
            c.name +
            ': lệch ' +
            f(Math.abs(c.diff)) +
            (c.a.l ? ' (' + c.a.l + ' ' + (f(c.a.v) || '0') + ' ≠ ' + c.b.l + ' ' + (f(c.b.v) || '0') + ')' : '') +
            '.',
          fix: (c.causes[0] || '') + (c.fixes[0] ? ' → ' + c.fixes[0].t : ''),
          id: '',
          ct: '',
          date: '',
          go: (c.fixes[0] && c.fixes[0].go) || '',
        }),
      );
    } catch (e) {
      out.push({
        sev: 'info',
        code: 'R00',
        group: 'Đối chiếu số liệu',
        msg: 'Không đối chiếu được: ' + e.message,
        fix: '',
        id: '',
        ct: '',
        date: '',
        go: '',
      });
    }
    /* Y01: đã sang năm mới mà năm cũ chưa đóng sổ */
    try {
      const g = KT.yearGap();
      g.years.forEach(y =>
        out.push({
          sev: 'warn',
          code: 'Y01',
          group: 'Kết sổ cuối năm',
          msg: 'Đã có chứng từ năm ' + (y + 1) + ' nhưng năm ' + y + ' chưa đóng sổ.',
          fix:
            'Đóng sổ năm ' +
            y +
            ': chốt số dư 31/12/' +
            y +
            ' làm số dư đầu kỳ năm ' +
            (y + 1) +
            ', chuyển lợi nhuận 4212 sang 4211 ngày 01/01/' +
            (y + 1) +
            ', khóa sổ. Trước khi đóng, dò và bổ sung bút toán thiếu (kết chuyển 911, khấu hao, thuế TNDN quyết toán).',
          id: '',
          ct: '',
          date: y + '-12-31',
          go: 'khoaso',
        }),
      );
    } catch (e) {}
    /* F01: lãi tiền gửi, lãi cho vay, cổ tức (TK 515) không chịu thuế GTGT: không được có dòng thuế đầu ra */
    const J = L.all,
      byCt = {};
    J.forEach(l => {
      if (l.ct) (byCt[l.date + '|' + l.ct] = byCt[l.date + '|' + l.ct] || []).push(l);
    });
    const seen = new Set();
    J.forEach(l => {
      if (!/^515/.test(l.co || '') || !/^11/.test(l.no || '')) return;
      const g = byCt[l.date + '|' + l.ct] || [l];
      const v = g.find(x => /^3331/.test(x.co || ''));
      if (v && !seen.has(l.ct)) {
        seen.add(l.ct);
        out.push({
          sev: 'warn',
          code: 'F01',
          group: 'Thuế GTGT',
          msg:
            'Chứng từ ' +
            l.ct +
            ': thu nhập tài chính (TK 515: lãi tiền gửi, lãi cho vay, cổ tức, chiết khấu thanh toán) có dòng thuế GTGT đầu ra (' +
            f(v.st) +
            ').',
          fix: 'Lãi tiền gửi ngân hàng không thuộc đối tượng chịu thuế GTGT (không xuất hóa đơn, không kê khai đầu ra): xóa dòng thuế, chỉ ghi Nợ 112 / Có 515. Phí dịch vụ ngân hàng mới có thuế GTGT (hóa đơn của ngân hàng, ghi Nợ 6428 và Nợ 1331).',
          id: v.id,
          ct: l.ct,
          date: l.date,
          go: 'ps',
        });
      }
    });
    /* ---- D20–D22, T11: lỗi định khoản thường gặp khi nhập từ bảng tính (mỗi lỗi có đề xuất sửa ở KT.fix) ---- */
    const S = () => KT.S;
    const man = J.filter(l => !l.tag && l.id && l.no && l.co),
      nzv = t => KT.imp.norm(t || '');
    const nopQuy = new Map(); // “nộp tiền mặt của công ty” do một người chuyển khoản hộ: hỏi một lần cho mọi dòng giống nhau
    man.forEach(l => {
      const t = nzv(l.dg),
        gv = /\b(gop von|von gop|gop tien)\b/.test(t),
        ft = /\bft\d{8,}/.test(t);
      if (/^112/.test(l.no) && /^111/.test(l.co) && /^nop tien mat/.test(t) && (gv || ft || /tai khoan ca nhan/.test(t))) {
        if ((l.src || {}).giu !== 'D30') {
          const k = t.replace(/\d+/g, '').slice(0, 90);
          (nopQuy.get(k) || nopQuy.set(k, []).get(k)).push(l);
        }
        return;
      }
      if ((gv && /^11[12]/.test(l.no) && /^11[12]/.test(l.co)) || (ft && /^112/.test(l.no) && /^111/.test(l.co))) {
        const vay = /\b(vay|muon)\b/.test(t),
          sg = vay ? (KT.acc.has('3411') ? '3411' : '341') : KT.acc.has('4111') ? '4111' : '411';
        out.push({
          sev: 'warn',
          code: 'D30',
          group: 'Định khoản',
          msg:
            'Ghi Nợ ' +
            l.no +
            ' / Có ' +
            l.co +
            ' ' +
            f(l.amt) +
            ': ' +
            (gv ? 'diễn giải là góp vốn' : 'tiền vào tài khoản ngân hàng kèm mã giao dịch ngân hàng, không phải chuyển từ quỹ tiền mặt') +
            ', đối ứng quỹ tiền mặt làm tiền mặt giảm sai.',
          fix: 'Góp vốn: Nợ 112 / Có 4111. Chủ sở hữu cho vay: Nợ 112 / Có 3411 (hoặc 3388). Khách trả nợ: Có 131. Chỉ ghi Có 111 khi thật sự rút tiền mặt gửi vào ngân hàng.',
          id: l.id,
          ct: l.ct,
          date: l.date,
          go: 'ps',
          sg,
        });
      }
    });
    nopQuy.forEach(L =>
      out.push({
        sev: 'info',
        code: 'D30',
        group: 'Định khoản',
        msg:
          (L.length > 1 ? L.length + ' lần nộp' : 'Nộp') +
          ' tiền mặt vào ngân hàng, cộng ' +
          f(L.reduce((s, l) => s + num(l.amt), 0)) +
          ', do cá nhân chuyển khoản: đúng nếu người đó đang cầm tiền quỹ của công ty.',
        fix: 'Tiền quỹ thì giữ Nợ 112 / Có 111, có phiếu chi giao tiền cho người đi nộp. Tiền riêng của chủ thì ghi Có 4111 (góp vốn) hoặc Có 3411 (cho công ty mượn), nếu không quỹ tiền mặt sẽ âm dần.',
        id: L[0].id,
        ct: L[0].ct,
        date: L[0].date,
        go: 'ps',
        quy: L.map(l => l.id),
      }),
    );
    // ngày chứng từ quá xa trong tương lai (thường gõ nhầm năm) và dòng nhập tay trùng hoàn toàn
    {
      const lim = D.addDays ? D.addDays(D.today(), 60) : D.today().slice(0, 4) + '-12-31';
      man.forEach(l => {
        if (l.date && l.date > lim)
          out.push({
            sev: 'warn',
            code: 'D36',
            group: 'Định khoản',
            msg: 'Ngày ' + D.fmt(l.date) + ' sau hôm nay hơn 60 ngày (' + f(l.amt) + '): thường là gõ nhầm năm.',
            fix: 'Sửa lại ngày chứng từ.',
            id: l.id,
            ct: l.ct,
            date: l.date,
            go: 'ps',
            fld: 'ng',
          });
      });
      const seenD = new Map();
      man.forEach(l => {
        const k = [l.date, l.ct || '', l.no, l.co, l.amt, l.dt || '', l.dn || '', l.dc || '', l.dg || '', l.hd || ''].join('|');
        if (seenD.has(k))
          out.push({
            sev: 'warn',
            code: 'D37',
            group: 'Định khoản',
            msg:
              'Dòng ' +
              l.no +
              ' / ' +
              l.co +
              ' ' +
              f(l.amt) +
              ' ngày ' +
              D.fmt(l.date) +
              (l.ct ? ' số ' + l.ct : '') +
              ' giống hệt một dòng khác: có thể nhập hai lần.',
            fix: 'Nếu là một giao dịch thì xóa một dòng; nếu thật sự có hai lần thì ghi số chứng từ khác nhau.',
            id: l.id,
            ct: l.ct,
            date: l.date,
            go: 'ps',
          });
        else seenD.set(k, 1);
      });
    }
    man.forEach(l => {
      if (l.no === '333' || l.co === '333')
        out.push({
          sev: 'warn',
          code: 'D31',
          group: 'Định khoản',
          msg:
            'Dùng TK 333 (tài khoản tổng hợp) với số tiền ' +
            f(l.amt) +
            ': tờ khai GTGT, TNDN, TNCN lấy số liệu theo tài khoản chi tiết nên số này sẽ không lên tờ khai.',
          fix: 'Thuế GTGT đầu ra ghi Có 33311, thuế TNDN Có 3334, TNCN Có 3335, môn bài và các khoản phí, lệ phí Có 3338.',
          id: l.id,
          ct: l.ct,
          date: l.date,
          go: 'ps',
          fld: l.no === '333' ? 'no' : 'co',
        });
    });
    man.forEach(l => {
      if (/^632/.test(l.no) && /^62[127]/.test(l.co) && num(l.amt) && !(l.src || {}).ld632)
        out.push({
          sev: 'warn',
          code: 'D32',
          group: 'Kết chuyển',
          msg: 'Kết chuyển ' + l.co + ' thẳng vào giá vốn 632 (' + f(l.amt) + '), bỏ qua TK 154.',
          fix: 'Chi phí NVL trực tiếp, nhân công trực tiếp, sản xuất chung (621, 622, 627) kết chuyển sang 154 để tính giá thành, rồi từ 154 sang 632 khi hoàn thành bán hàng/cung cấp dịch vụ. Chỉ phần hao phí vượt mức bình thường, hoặc chi phí chung cố định khi làm dưới công suất, mới ghi thẳng vào 632 và cần ghi rõ lý do.',
          id: l.id,
          ct: l.ct,
          date: l.date,
          go: 'ps',
        });
    });
    man.forEach(l => {
      const no = String(l.no),
        co = String(l.co);
      if (/^911/.test(no) && /^(154|621|622|627)/.test(co) && num(l.amt))
        out.push({
          sev: 'warn',
          code: 'D33',
          group: 'Kết chuyển',
          msg:
            'Kết chuyển ' +
            co +
            ' thẳng sang 911 (' +
            f(l.amt) +
            '): chi phí sản xuất 621, 622, 627 và 154 không kết chuyển trực tiếp vào xác định kết quả.',
          fix: 'Sơ đồ chuẩn: 621, 622, 627 → 154 (Nợ 154 / Có 62x); 154 → 155 khi nhập kho thành phẩm hoặc → 632 khi bán, hoàn thành dịch vụ; 632 → 911.',
          id: l.id,
          ct: l.ct,
          date: l.date,
          go: 'ps',
        });
      if (/^(155|632)/.test(no) && /^62[127]/.test(co) && !/^632/.test(no) && num(l.amt))
        out.push({
          sev: 'warn',
          code: 'D34',
          group: 'Kết chuyển',
          msg: 'Nhập kho thành phẩm Nợ ' + no + ' / Có ' + co + ' (' + f(l.amt) + ') bỏ qua TK 154.',
          fix: 'Tập hợp chi phí vào 154 (Nợ 154 / Có ' + co + ') rồi nhập kho Nợ 155 / Có 154 theo giá thành.',
          id: l.id,
          ct: l.ct,
          date: l.date,
          go: 'ps',
        });
    });
    {
      const ym = new Map();
      J.forEach(l => {
        const m = String(l.date || '').slice(0, 7);
        if (!m) return;
        const o = ym.get(m) || { r: 0, c: 0 };
        if (/^511[12]$/.test(String(l.co)) && /^(131|11[12])/.test(String(l.no))) o.r += num(l.amt);
        if (/^632/.test(String(l.no)) && !/^911/.test(String(l.co))) o.c += num(l.amt);
        if (/^632/.test(String(l.co)) && /^911/.test(String(l.no))) o.c += 0;
        ym.set(m, o);
      });
      const lh = (S().company || {}).loaiHinh || 'TH';
      if (lh !== 'DV')
        ym.forEach((o, m) => {
          if (o.r > 0 && o.c === 0)
            out.push({
              sev: 'warn',
              code: 'D35',
              group: 'Thiếu bút toán',
              msg:
                'Tháng ' +
                m.slice(5) +
                '/' +
                m.slice(0, 4) +
                ' có doanh thu bán hàng hóa, thành phẩm ' +
                f(o.r) +
                ' nhưng chưa có giá vốn 632.',
              fix: 'Ghi giá vốn: Nợ 632 / Có 156 (hàng hóa) hoặc Có 155 (thành phẩm); sản xuất thì kết chuyển 154 → 155 trước. Nếu chỉ bán dịch vụ thì bỏ qua.',
              date: D.eom(m),
              go: 'ps',
            });
        });
    }
    /* W29: hóa đơn đang dùng số tạm (TAM…) chưa thay bằng số thật: không được khấu trừ / kê khai khi số không đúng */
    man.forEach(l => {
      if (/^TAM/i.test(String(l.hd || '')) && /^133/.test(l.no || ''))
        out.push({
          sev: 'warn',
          code: 'W29',
          group: 'Thuế GTGT',
          msg: 'Dòng thuế đầu vào ' + f(l.amt) + ' đang dùng số hóa đơn tạm “' + l.hd + '”.',
          fix: 'Thay bằng số hóa đơn thật in trên hóa đơn của nhà cung cấp trước khi kê khai; số tạm không được khấu trừ.',
          id: l.id,
          ct: l.ct,
          date: l.date,
          go: 'ps',
        });
    });
    /* W30: đối tượng đang dùng MST mẫu tạm (00000000xx) chưa thay bằng MST thật */
    S().partners.forEach(pt => {
      if (!/^00000000\d\d$/.test(String(pt.mst || ''))) return;
      const l = J.find(x => [x.dt, x.dn, x.dc].includes(pt.code));
      out.push({
        sev: 'warn',
        code: 'W30',
        group: 'Thuế GTGT',
        msg: 'Đối tượng ' + pt.code + ' ' + (pt.name || '') + ' đang dùng MST mẫu tạm “' + pt.mst + '”.',
        fix: 'Thay bằng mã số thuế thật của đối tượng (in trên hóa đơn) trước khi kê khai; bảng kê 01-1/01-2 và hóa đơn đầu vào cần MST đúng.',
        id: l ? l.id : undefined,
        pt: pt.code,
        date: l ? l.date : '',
        go: 'ps',
      });
    });
    /* W31: giá vốn hàng bán ước tính tự động (chưa có mã hàng, số lượng) */
    S().journal.forEach(l => {
      if (l.tag && /^auto-dc:/.test(l.tag) && /^Giá vốn hàng bán ước tính/.test(l.dg || ''))
        out.push({
          sev: 'warn',
          code: 'W31',
          group: 'Giá vốn',
          msg:
            'Giá vốn ' +
            String(l.ng || '')
              .slice(0, 7)
              .split('-')
              .reverse()
              .join('/') +
            ' là số ước tính ' +
            KT.f(l.st) +
            ' (giả định bán hết hàng mua trong tháng).',
          fix: 'Nhập mã hàng, số lượng ở dòng bán để tính giá vốn bình quân/FIFO, hoặc nhập giá vốn thực tế theo kiểm kê tồn kho.',
          id: l.id,
          date: l.ng,
          ym: String(l.ng || '').slice(0, 7),
          go: 'ps',
        });
    });
    /* T11: lương đã trả cho tháng X nhiều hơn lương đã trích của tháng X */
    {
      const pay = {},
        acc = {},
        cp = {},
        first = {};
      const ym = l => (l.date || '').slice(0, 7);
      J.forEach(l => {
        if (/^334/.test(l.co || '') && /^(154|241|62|64)/.test(l.no || '') && num(l.amt) > 0) {
          const k = ym(l);
          acc[k] = (acc[k] || 0) + num(l.amt);
          (cp[k] = cp[k] || {})[l.no] = ((cp[k] || {})[l.no] || 0) + 1;
        }
      });
      man.forEach(l => {
        if (!(/^334/.test(l.no) && /^11[12]/.test(l.co)) || !(num(l.amt) > 0)) return;
        const t = nzv(l.dg);
        if (!/\bluong\b/.test(t)) return;
        const m = /(?:\bthang|\bt)\s*0?(\d{1,2})(?:\s*[\/\- ]\s*(20\d{2}))?/.exec(t);
        if (!m || +m[1] < 1 || +m[1] > 12) return;
        const y0 = +(l.date || '').slice(0, 4),
          m0 = +(l.date || '').slice(5, 7),
          mm = +m[1],
          yy = m[2] ? +m[2] : mm > m0 ? y0 - 1 : y0,
          k = yy + '-' + String(mm).padStart(2, '0');
        pay[k] = (pay[k] || 0) + num(l.amt);
        if (!first[k]) first[k] = l;
      });
      Object.keys(pay)
        .sort()
        .forEach(k => {
          if (!acc[k]) return;
          const d = KT.rnd(pay[k] - acc[k]);
          if (d < 1) return;
          const c = Object.entries(cp[k] || {}).sort((a, b) => b[1] - a[1])[0],
            l = first[k];
          out.push({
            sev: 'warn',
            code: 'T11',
            group: 'Thiếu bút toán',
            msg:
              'Lương tháng ' +
              k.slice(5) +
              '/' +
              k.slice(0, 4) +
              ': đã trả ' +
              f(pay[k]) +
              ' nhưng chỉ trích vào chi phí ' +
              f(acc[k]) +
              ' (thiếu ' +
              f(d) +
              '), TK 334 sẽ bị dư Nợ.',
            fix:
              'Trích bổ sung Nợ ' +
              (c ? c[0] : '642') +
              ' / Có 334 ' +
              f(d) +
              ' ngày cuối tháng ' +
              k.slice(5) +
              '/' +
              k.slice(0, 4) +
              ', hoặc sửa lại số đã trích nếu bảng lương tháng đó khác.',
            id: l.id,
            ct: l.ct,
            date: l.date,
            go: 'ps',
            ym: k,
            exp: d,
            cpAcc: c ? c[0] : '642',
            paid: pay[k],
            accd: acc[k],
          });
        });
    }
    return out;
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
/* ===== ĐỐI CHIẾU VỚI BẢNG KÊ HÓA ĐƠN CỦA CƠ QUAN THUẾ VÀ SỔ PHỤ NGÂN HÀNG =====
   Chỉ đọc dữ liệu sổ, không tự sửa. Các hàm thuần: đưa dữ liệu vào, nhận kết quả.
   KT.xc.readXlsx(buf, opt)       → Promise<[{ name, rows, gop }]>   đọc file .xlsx (cần DecompressionStream); opt.ngay: ô định dạng ngày
                                    trả về chữ dd/mm/yyyy; gop: các vùng ô gộp [dòng 1, cột 1, dòng 2, cột 2]
   KT.xc.parseTaxList(sheets)     → { out[], inn[], bad[] }     bảng kê hóa đơn đầu ra, đầu vào của cơ quan thuế
   KT.xc.invCheck(ext, sys, opt)  → { rows[], sum }             so với KT.invList(): thiếu, thừa, lệch tiền, lệch thuế, lệch kỳ, lệch MST, trùng, trạng thái
   KT.xc.vatCompare(ext, series)  → [{ key, ... }]              so thuế theo kỳ với tờ khai 01/GTGT (T.vatSeries)
   KT.xc.bankCheck(list, tk, opt) → { pairs, thieu, thua, trung, bal }  so sổ phụ với sổ TK tiền; nhóm các dòng cùng số chứng từ
   KT.xc.dupMark(list, tk)        → đánh dấu dòng sao kê đã có trong sổ (dùng khi dán sao kê) */
(function (G) {
  'use strict';
  const KT = G.KT,
    num = KT.num;
  const xc = (KT.xc = {});
  const DAY = 86400000;
  const dnum = iso => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / DAY;
  const iso2 = d => new Date(d * DAY).toISOString().slice(0, 10);
  const nz = s =>
    String(s == null ? '' : s)
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/đ/gi, 'd')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();

  /* ---------- đọc .xlsx ---------- */
  const inflate = async u8 => {
    const ds = new DecompressionStream('deflate-raw');
    const w = ds.writable.getWriter();
    w.write(u8);
    w.close();
    return new Uint8Array(await new Response(ds.readable).arrayBuffer());
  };
  xc.unzip = async buf => {
    const u = buf instanceof Uint8Array ? buf : new Uint8Array(buf),
      dv = new DataView(u.buffer, u.byteOffset, u.byteLength);
    let e = u.length - 22;
    while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('Không phải file .xlsx hợp lệ');
    const n = dv.getUint16(e + 10, true);
    let p = dv.getUint32(e + 16, true);
    const out = new Map(),
      dec = new TextDecoder();
    for (let i = 0; i < n; i++) {
      if (dv.getUint32(p, true) !== 0x02014b50) break;
      const meth = dv.getUint16(p + 10, true),
        cs = dv.getUint32(p + 20, true),
        nl = dv.getUint16(p + 28, true),
        el = dv.getUint16(p + 30, true),
        cl = dv.getUint16(p + 32, true),
        lo = dv.getUint32(p + 42, true);
      const name = dec.decode(u.subarray(p + 46, p + 46 + nl));
      const lh = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true);
      const raw = u.subarray(lh, lh + cs);
      out.set(name, meth === 0 ? raw : await inflate(raw));
      p += 46 + nl + el + cl;
    }
    return out;
  };
  xc.inflate = inflate;
  const unx = s =>
    String(s)
      .replace(/_x([0-9A-F]{4})_/g, (m, c) => (parseInt(c, 16) < 32 ? ' ' : String.fromCharCode(parseInt(c, 16))))
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
      .replace(/&#(\d+);/g, (m, c) => String.fromCharCode(+c))
      .replace(/&#x([0-9a-f]+);/gi, (m, c) => String.fromCharCode(parseInt(c, 16)))
      .replace(/&amp;/g, '&');
  const colIdx = ref => {
    let n = 0;
    for (const ch of /^[A-Z]+/.exec(ref)[0]) n = n * 26 + ch.charCodeAt(0) - 64;
    return n - 1;
  };
  /** mã định dạng số của Excel có phải ngày không */
  xc.laDangNgay = (id, ma) => {
    if (id < 164 && !ma) return (id >= 14 && id <= 22) || (id >= 27 && id <= 36) || (id >= 50 && id <= 58);
    const s = String(ma || '')
      .replace(/"[^"]*"|\\.|\[[^\]]*\]|_./g, '')
      .split(';')[0];
    return /[dy]/i.test(s) && !/[#?0]/.test(s.replace(/\.0+/g, ''));
  };
  /** số ngày của Excel → dd/mm/yyyy, có giờ thì kèm giờ */
  xc.chuNgay = (v, tu1904) => {
    const n = v + (tu1904 ? 1462 : 0),
      d = Math.floor(n + 1e-9),
      g = Math.round((n - d) * 86400),
      h = x => String(x).padStart(2, '0');
    if (d < 1 || d > 2958465) return String(v);
    const [y, m, dd] = iso2(d - 25569).split('-');
    return dd + '/' + m + '/' + y + (g > 0 ? ' ' + h(Math.floor(g / 3600)) + ':' + h(Math.floor(g / 60) % 60) + ':' + h(g % 60) : '');
  };
  xc.readXlsx = async (buf, opt) => {
    const z = await xc.unzip(buf),
      dec = new TextDecoder(),
      ten = new Map([...z.keys()].map(k => [k.replace(/\\/g, '/').toLowerCase(), k])),
      // có phần mềm ghi thẻ kèm tiền tố (x:row, x:c); bỏ tiền tố để đọc như nhau
      get = n => {
        const k = ten.get(n.toLowerCase()),
          s = k ? dec.decode(z.get(k)) : '';
        return /<[a-z]\w*:(worksheet|workbook|sst|styleSheet)\b/.test(s) ? s.replace(/<(\/?)[a-z]\w*:(?=[a-z])/gi, '<$1') : s;
      };
    if (!ten.has('xl/workbook.xml'))
      throw new Error(ten.has('xl/workbook.bin') ? 'file .xlsb, hãy mở bằng Excel rồi lưu thành .xlsx' : 'không phải file Excel');
    const ss = [];
    const sx = get('xl/sharedStrings.xml');
    for (const m of sx.matchAll(/<si\b[^>]*?(?:\/>|>([\s\S]*?)<\/si>)/g))
      ss.push(unx([...(m[1] || '').replace(/<rPh\b[\s\S]*?<\/rPh>/g, '').matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map(x => x[1]).join('')));
    const kieuNgay = [],
      tu1904 = /date1904="(1|true)"/.test(get('xl/workbook.xml'));
    if (opt && opt.ngay) {
      const st = get('xl/styles.xml'),
        ma = {};
      for (const m of st.matchAll(/<numFmt\b[^>]*>/g)) {
        const id = /numFmtId="(\d+)"/.exec(m[0]),
          c = /formatCode="([^"]*)"/.exec(m[0]);
        if (id && c) ma[id[1]] = unx(c[1]);
      }
      for (const m of (/<cellXfs\b[\s\S]*?<\/cellXfs>/.exec(st) || [''])[0].matchAll(/<xf\b[^>]*>/g)) {
        const id = +(/numFmtId="(\d+)"/.exec(m[0]) || [0, 0])[1];
        kieuNgay.push(xc.laDangNgay(id, ma[id]));
      }
    }
    const rels = {};
    for (const m of get('xl/_rels/workbook.xml.rels').matchAll(/<Relationship\b[^>]*>/g)) {
      const id = /Id="([^"]+)"/.exec(m[0]),
        tg = /Target="([^"]+)"/.exec(m[0]);
      if (id && tg) rels[id[1]] = tg[1].replace(/^\//, '').replace(/^(?!xl\/)/, 'xl/');
    }
    const res = [];
    for (const m of get('xl/workbook.xml').matchAll(/<sheet\b[^>]*>/g)) {
      const nm = /name="([^"]*)"/.exec(m[0]),
        rid = /r:id="([^"]+)"/.exec(m[0]);
      if (!nm || !rid || !rels[rid[1]]) continue;
      const xml = get(rels[rid[1]]),
        rows = [];
      for (const r of xml.matchAll(/<row\b[^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g)) {
        const ri = /\br="(\d+)"/.exec(r[0]),
          row = [];
        if (r[1])
          for (const c of r[1].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
            const ref = /\br="([A-Z]+\d+)"/.exec(c[1]),
              ci = ref ? colIdx(ref[1]) : row.length;
            const t = (/\bt="([^"]+)"/.exec(c[1]) || [])[1],
              body = c[2] || '';
            let v = null;
            const vv = /<v>([\s\S]*?)<\/v>/.exec(body);
            if (t === 's' && vv) v = ss[+vv[1]];
            else if (t === 'inlineStr') v = unx([...body.matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map(x => x[1]).join(''));
            else if (vv) v = t === 'str' || t === 'e' ? unx(vv[1]) : t === 'b' ? vv[1] === '1' : +vv[1];
            if (typeof v === 'number' && kieuNgay[+(/\bs="(\d+)"/.exec(c[1]) || [0, 0])[1]]) v = xc.chuNgay(v, tu1904);
            row[ci] = v;
          }
        const k = ri ? +ri[1] - 1 : rows.length;
        while (rows.length < k) rows.push([]);
        rows[k] = Array.from(row, x => (x === undefined ? null : x));
      }
      const gop = [...xml.matchAll(/<mergeCell\b[^>]*ref="([A-Z]+)(\d+):([A-Z]+)(\d+)"/g)].map(m => [
        m[2] - 1,
        colIdx(m[1]),
        m[4] - 1,
        colIdx(m[3]),
      ]);
      res.push({ name: unx(nm[1]), rows: Array.from(rows, r => r || []), gop });
    }
    return res;
  };

  /* ---------- bảng kê hóa đơn của cơ quan thuế ---------- */
  /** ngày dạng ISO có múi giờ UTC (…T17:00:00Z) → ngày theo giờ Việt Nam (UTC+7); số Excel và dd/mm/yyyy cũng nhận */
  xc.vnDate = v => {
    if (v == null || v === '') return '';
    if (typeof v === 'number') return v > 20000 ? iso2(Math.floor(v) - 25569) : '';
    const s = String(v).trim();
    let m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?(Z|[+-]\d{2}:?\d{2})?$/.exec(s);
    if (m) {
      if (m[7] === 'Z') return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4] + 7, +m[5])).toISOString().slice(0, 10);
      return m[1] + '-' + m[2] + '-' + m[3];
    }
    m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
    if (m) return s;
    m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(s);
    if (m) return m[3] + '-' + String(m[2]).padStart(2, '0') + '-' + String(m[1]).padStart(2, '0');
    return '';
  };
  /** số hóa đơn: bỏ số 0 đầu; ký hiệu: viết hoa, bỏ ký tự mẫu số đứng đầu (1C26TKA → C26TKA) */
  xc.normSo = s => {
    const t = String(s == null ? '' : s).trim(),
      d = t.replace(/\D/g, '');
    return /^\d+$/.test(t) && d ? d.replace(/^0+(?=\d)/, '') : t.toUpperCase();
  };
  xc.normKh = s =>
    String(s || '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .replace(/^\d(?=[A-Z])/, '');
  const HDR = {
    ng: /^ngay lap$/,
    mau: /^ky hieu mau/,
    kh: /^ky hieu hd|^ky hieu hoa don/,
    so: /^so hd|^so hoa don/,
    mstB: /^mst nguoi ban/,
    tenB: /^ten nguoi ban/,
    mstM: /^mst nguoi mua/,
    tenM: /^ten nguoi mua/,
    ck: /^tien chua thue/,
    th: /^tien thue/,
    tt: /^tong thanh toan/,
    tthai: /^trang thai$/,
    xl: /^trang thai xu ly/,
  };
  xc.parseTaxList = (sheets, opt = {}) => {
    const res = { out: [], inn: [], bad: [], mst: '' };
    for (const sh of sheets) {
      const hi = sh.rows.findIndex(
        r => r && r.filter(c => c != null && HDR.so.test(nz(c))).length && r.filter(c => c != null && HDR.mstB.test(nz(c))).length,
      );
      if (hi < 0) continue;
      const col = {};
      sh.rows[hi].forEach((c, i) => {
        const k = nz(c);
        for (const f in HDR) if (col[f] == null && HDR[f].test(k)) col[f] = i;
      });
      const sn = nz(sh.name),
        dirSheet = /(^| )ra$|dau ra|ban ra|output/.test(sn) ? 'out' : /vao$|dau vao|mua vao|input/.test(sn) ? 'inn' : '';
      sh.rows.slice(hi + 1).forEach((r, i) => {
        if (!r || r[col.so] == null || r[col.so] === '') return;
        const g = f => r[col[f]],
          ng = xc.vnDate(g('ng'));
        const x = {
          row: hi + 2 + i,
          sheet: sh.name,
          ng,
          mau: String(g('mau') == null ? '' : g('mau')),
          kh: xc.normKh(g('kh')),
          so: xc.normSo(g('so')),
          soGoc: String(g('so')),
          mstB: String(g('mstB') == null ? '' : g('mstB')).trim(),
          tenB: g('tenB') || '',
          mstM: String(g('mstM') == null ? '' : g('mstM')).trim(),
          tenM: g('tenM') || '',
          ck: num(g('ck')),
          th: num(g('th')),
          tt: num(g('tt')),
          tthai: String(g('tthai') == null ? '' : g('tthai')).trim(),
          xl: String(g('xl') == null ? '' : g('xl')).trim(),
        };
        if (!ng) {
          res.bad.push({ row: x.row, sheet: sh.name, why: 'Ngày lập không đọc được' });
          return;
        }
        const dir = dirSheet || (opt.mst && x.mstB === opt.mst ? 'out' : 'inn');
        x.dir = dir;
        (dir === 'out' ? res.out : res.inn).push(x);
      });
    }
    res.mst = (res.out[0] && res.out[0].mstB) || (res.inn[0] && res.inn[0].mstM) || '';
    return res;
  };

  /* ---------- đối chiếu hóa đơn với sổ ---------- */
  const rnd0 = v => Math.round(v);
  xc.invCheck = KT.lop((ext, sys, opt = {}) => {
    const tol = opt.tol == null ? 2 : opt.tol,
      mstOf = opt.mstOf || (() => '');
    const rows = [];
    const all = [].concat(ext.out || [], ext.inn || []);
    const dirOf = x => (x.dir === 'out' ? 'out' : 'in');
    const key = (d, kh, so) => d + '|' + xc.normKh(kh) + '|' + xc.normSo(so);
    const sysBy = new Map();
    (sys || []).forEach(s => {
      const k = key(s.dir, s.kh, s.hd);
      if (!sysBy.has(k)) sysBy.set(k, []);
      sysBy.get(k).push(s);
    });
    const seen = new Set();
    const extKeys = new Set();
    const dupExt = new Set();
    all.forEach(x => {
      const k = key(dirOf(x), x.kh, x.so);
      if (extKeys.has(k)) dupExt.add(k);
      extKeys.add(k);
    });
    all.forEach(x => {
      const d = dirOf(x),
        k = key(d, x.kh, x.so),
        list = sysBy.get(k),
        base = { dir: d, kh: x.kh, so: x.so, ng: x.ng, ext: x };
      const mk = (kind, sev, msg, more) => rows.push(Object.assign({ kind, sev, msg }, base, more || {}));
      if (dupExt.has(k) && seen.has(k)) {
        mk('trung_kk', 'warn', 'Hóa đơn xuất hiện hai lần trong bảng kê');
        return;
      }
      seen.add(k);
      if (/^(hoa don )?(huy|bi huy)|huy/.test(nz(x.tthai)))
        mk('trangthai', 'warn', 'Hóa đơn ở trạng thái "' + x.tthai + '": kiểm tra xem sổ đã xử lý chưa');
      else if (x.tthai && !/^hoa don moi$/.test(nz(x.tthai)))
        mk('trangthai', 'warn', 'Trạng thái hóa đơn là "' + x.tthai + '", không phải hóa đơn mới: kiểm tra trên cổng thuế');
      if (x.xl && !/cap ma|tiep nhan/.test(nz(x.xl)))
        mk('trangthai', 'warn', 'Trạng thái xử lý "' + x.xl + '" chưa phải "Đã cấp mã/tiếp nhận": kiểm tra lại trên cổng thuế');
      if (!list) {
        mk(
          'thieu',
          'bad',
          d === 'out'
            ? 'Bảng kê có hóa đơn bán ra này nhưng sổ chưa ghi doanh thu và thuế'
            : 'Bảng kê có hóa đơn mua vào này nhưng sổ chưa ghi: chưa được kê khai khấu trừ',
          { dBase: x.ck, dVat: x.th },
        );
        return;
      }
      const s = list[0],
        dB = rnd0(s.base - x.ck),
        dV = rnd0(s.vat - x.th);
      if (list.length > 1)
        mk('trung', 'bad', 'Sổ ghi ' + list.length + ' hóa đơn cùng ký hiệu và số (khác đối tượng hoặc ghi hai lần)', { sys: s });
      if (Math.abs(dB) > tol || Math.abs(dV) > tol)
        mk(
          'lech',
          'bad',
          (Math.abs(dB) > tol ? 'Tiền hàng sổ ' + (dB > 0 ? 'lớn hơn' : 'nhỏ hơn') + ' bảng kê ' + KT.f(Math.abs(dB)) : '') +
            (Math.abs(dB) > tol && Math.abs(dV) > tol ? '; ' : '') +
            (Math.abs(dV) > tol ? 'tiền thuế sổ ' + (dV > 0 ? 'lớn hơn' : 'nhỏ hơn') + ' bảng kê ' + KT.f(Math.abs(dV)) : ''),
          { sys: s, dBase: dB, dVat: dV },
        );
      if (s.ng && x.ng && s.ng.slice(0, 7) !== x.ng.slice(0, 7))
        mk(
          'ky',
          'warn',
          'Ngày hóa đơn ở sổ ' +
            s.ng.split('-').reverse().join('/') +
            ', bảng kê ghi ' +
            x.ng.split('-').reverse().join('/') +
            ': có thể kê khai sai kỳ',
          { sys: s },
        );
      const ms = mstOf(s.pt),
        me = d === 'out' ? x.mstM : x.mstB;
      if (ms && me && String(ms).replace(/\D/g, '') !== String(me).replace(/\D/g, ''))
        mk('mst', 'bad', 'MST đối tượng ở sổ (' + ms + ') khác bảng kê (' + me + ')', { sys: s });
      if (!rows.some(r => r.ext === x && r.sev !== 'ok')) mk('khop', 'ok', 'Khớp', { sys: s });
    });
    // hóa đơn có trong sổ, không có trong bảng kê, trong phạm vi ngày của bảng kê
    const dts = all
        .map(x => x.ng)
        .filter(Boolean)
        .sort(),
      lo = dts[0],
      hi = dts[dts.length - 1];
    if (lo)
      (sys || []).forEach(s => {
        if (!s.ng || s.ng < lo || s.ng > hi) return;
        if (!extKeys.has(key(s.dir, s.kh, s.hd)))
          rows.push({
            kind: 'thua',
            sev: 'bad',
            dir: s.dir,
            kh: xc.normKh(s.kh),
            so: xc.normSo(s.hd),
            ng: s.ng,
            sys: s,
            msg:
              s.dir === 'out'
                ? 'Sổ có hóa đơn bán ra này nhưng bảng kê không có: kiểm tra hóa đơn đã lập chưa'
                : 'Sổ có hóa đơn mua vào này nhưng bảng kê không có: nguy cơ không được khấu trừ',
            dBase: s.base,
            dVat: s.vat,
          });
      });
    const sum = { from: lo || '', to: hi || '', total: rows.filter(r => r.kind !== 'trangthai').length };
    ['out', 'in'].forEach(d => {
      const xs = all.filter(x => dirOf(x) === d),
        ss = (sys || []).filter(s => s.dir === d && s.ng >= (lo || '') && s.ng <= (hi || ''));
      sum[d] = {
        n: xs.length,
        ck: rnd0(xs.reduce((a, x) => a + x.ck, 0)),
        th: rnd0(xs.reduce((a, x) => a + x.th, 0)),
        sysN: ss.length,
        sysCk: rnd0(ss.reduce((a, x) => a + x.base, 0)),
        sysTh: rnd0(ss.reduce((a, x) => a + x.vat, 0)),
      };
    });
    sum.bad = rows.filter(r => r.sev === 'bad').length;
    sum.warn = rows.filter(r => r.sev === 'warn').length;
    sum.ok = rows.filter(r => r.sev === 'ok').length;
    return { rows, sum };
  });

  /** so thuế theo kỳ khai: series = T.vatSeries(...) → [{ per:{key,from,to}, v }] */
  xc.vatCompare = (ext, series) => {
    const out = [];
    (series || []).forEach(s => {
      const a = s.per.from,
        b = s.per.to;
      const inP = x => x.ng >= a && x.ng <= b;
      const eo = (ext.out || []).filter(inP),
        ei = (ext.inn || []).filter(inP);
      if (!eo.length && !ei.length) return;
      const r = {
        key: s.per.key,
        from: a,
        to: b,
        extOut: rnd0(eo.reduce((t, x) => t + x.th, 0)),
        extIn: rnd0(ei.reduce((t, x) => t + x.th, 0)),
        kkOut: rnd0(num(s.v[28])),
        kkIn: rnd0(num(s.v[25])),
      };
      r.dOut = r.kkOut - r.extOut;
      r.dIn = r.kkIn - r.extIn;
      r.ok = Math.abs(r.dOut) <= 2 && Math.abs(r.dIn) <= 2;
      out.push(r);
    });
    return out;
  };

  /* ---------- đối chiếu sổ phụ với sổ TK tiền ---------- */
  const touch = (l, tk) => {
    const n = String(l.no || '').startsWith(tk),
      c = String(l.co || '').startsWith(tk);
    return n && !c ? 'in' : c && !n ? 'out' : '';
  };
  /** nhóm các dòng sổ chạm TK tk theo số chứng từ và chiều; dòng không có số chứng từ đứng riêng */
  xc.groups = (tk, from, to) => {
    const m = new Map();
    KT.S.journal.forEach((l, i) => {
      const d = touch(l, tk);
      if (!d || !l.ng || l.ng < from || l.ng > to) return;
      const k = (l.ct ? 'c|' + l.ct : 'i|' + (l.id || i)) + '|' + d + '|' + l.ng;
      let g = m.get(k);
      if (!g) m.set(k, (g = { ct: l.ct || '', ng: l.ng, dir: d, st: 0, dg: l.dg || '', lines: [] }));
      g.st += num(l.st);
      g.lines.push(l);
    });
    return [...m.values()].map(g => Object.assign(g, { st: rnd0(g.st), n: dnum(g.ng) }));
  };
  xc.bankCheck = (list, tk, opt = {}) => {
    const tol = opt.tol == null ? 3 : opt.tol,
      far = opt.far == null ? 31 : opt.far;
    const es = list.filter(e => e.ng && e.st).map(e => ({ e, n: dnum(e.ng), st: rnd0(num(e.st)), dir: e.dir }));
    const res = { pairs: [], thieu: [], thua: [], trung: [], bal: null, tk };
    if (!es.length) return res;
    const lo = Math.min(...es.map(x => x.n)),
      hi = Math.max(...es.map(x => x.n));
    const gs = xc.groups(tk, iso2(lo - far), iso2(hi + far));
    const useG = new Set(),
      useE = new Set();
    const pass = (okf, kind, maxd) => {
      const cand = [];
      es.forEach((x, i) => {
        if (useE.has(i)) return;
        gs.forEach((g, j) => {
          if (useG.has(j)) return;
          if (!okf(x, g)) return;
          const d = Math.abs(x.n - g.n);
          if (d <= maxd) cand.push([d, i, j]);
        });
      });
      cand.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      cand.forEach(([d, i, j]) => {
        if (useE.has(i) || useG.has(j)) return;
        useE.add(i);
        useG.add(j);
        res.pairs.push({ e: es[i].e, g: gs[j], kind, days: d });
      });
    };
    pass((x, g) => g.dir === x.dir && Math.abs(g.st - x.st) <= 1, 'khop', tol);
    pass((x, g) => g.dir === x.dir && Math.abs(g.st - x.st) <= 1, 'ngay', far);
    pass((x, g) => g.dir !== x.dir && Math.abs(g.st - x.st) <= 1, 'chieu', tol);
    // cùng ngày, cùng chiều, khác số tiền: chỉ ghép khi duy nhất
    {
      const fe = es.map((x, i) => i).filter(i => !useE.has(i)),
        fg = gs.map((g, j) => j).filter(j => !useG.has(j));
      fe.forEach(i => {
        const x = es[i];
        const c = fg.filter(j => !useG.has(j) && gs[j].dir === x.dir && gs[j].n === x.n);
        const ce = fe.filter(k => !useE.has(k) && es[k].dir === x.dir && es[k].n === x.n);
        if (c.length === 1 && ce.length === 1) {
          useE.add(i);
          useG.add(c[0]);
          res.pairs.push({ e: x.e, g: gs[c[0]], kind: 'tien', days: 0, diff: gs[c[0]].st - x.st });
        }
      });
    }
    es.forEach((x, i) => {
      if (!useE.has(i)) res.thieu.push(x.e);
    });
    const inRange = g => g.n >= lo - tol && g.n <= hi + tol;
    const kx = g => g.dir + '|' + g.ng + '|' + g.st,
      matchedKeys = new Set(res.pairs.map(p => kx(p.g)));
    gs.forEach((g, j) => {
      if (useG.has(j) || !inRange(g)) return;
      (matchedKeys.has(kx(g)) ? res.trung : res.thua).push(g);
    });
    if (opt.closing != null && opt.closing !== '' && KT.compute) {
      const L = KT.compute(),
        d = opt.closeDate || iso2(hi),
        so = rnd0(L.bal(tk, d)),
        bank = rnd0(num(opt.closing));
      res.bal = { date: d, so, bank, diff: so - bank };
      if (opt.opening != null && opt.opening !== '') {
        const d0 = iso2(lo - 1),
          so0 = rnd0(L.bal(tk, d0)),
          b0 = rnd0(num(opt.opening));
        res.bal.open = { date: d0, so: so0, bank: b0, diff: so0 - b0 };
      }
    }
    res.sum = {
      sp: es.length,
      khop: res.pairs.filter(p => p.kind === 'khop').length,
      canhbao: res.pairs.filter(p => p.kind !== 'khop').length,
      thieu: res.thieu.length,
      thua: res.thua.length,
      trung: res.trung.length,
    };
    return res;
  };

  /** đánh dấu dòng sao kê đã có trong sổ (ghép từng dòng một, cùng chiều, lệch ngày không quá 3, gộp theo số chứng từ) */
  xc.dupMark = (list, tk) => {
    const r = xc.bankCheck(list, tk, { far: 3 });
    r.pairs.forEach(p => {
      if (p.kind === 'khop') {
        p.e.dup = true;
        p.e.use = false;
      }
    });
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
