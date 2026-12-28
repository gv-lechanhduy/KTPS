// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== ĐIỀN GIẤY TỜ: gom dữ liệu từ sổ, danh mục, hóa đơn, bảng lương, giấy đã soạn; tìm chỗ các nơi ghi khác nhau =====
   KT.mau.tu(r)     dữ liệu của một chứng từ để điền mọi mẫu
   KT.du.khoi(b, x) điền các dòng, các cột mà mẫu để chấm nhưng nơi khác đã có
   KT.du.xet(x)     chỗ lệch, chỗ thiếu của một chứng từ, kèm cách xử lý
   KT.du.luong(ym)  như trên cho giấy tờ lương của một tháng */
(function (G) {
  'use strict';
  const KT = G.KT,
    D = KT.d,
    E = KT.esc,
    S = () => KT.S,
    f = KT.f,
    num = KT.num,
    rnd = KT.rnd,
    nz = KT.imp.norm,
    MAU = KT.mau,
    HS = KT.hs,
    LG = KT.lg,
    co = () => S().company;
  const st = v => String(v == null ? '' : v).trim(),
    { tien, ng: ngayDam } = MAU.d,
    dam = x => (x || x === 0 ? '<b>' + E(x) + '</b>' : '');
  const DU = (KT.du = {});

  /* ================= 1. GOM DỮ LIỆU ================= */
  const danhBa = KT.nho(() => {
    const ma = new Map(),
      ten = new Map();
    S()
      .partners.concat(S().employees)
      .forEach(p => {
        ma.set(p.code, p);
        const n = nz(p.name);
        if (n.length > 3 && !ten.has(n)) ten.set(n, p);
      });
    return { ma, ten };
  });
  const chu = s =>
      ' ' +
      nz(s)
        .replace(/[^a-z0-9]+/g, ' ')
        .trim() +
      ' ',
    coTen = (cau, ten) => chu(cau).includes(chu(ten)); // so nguyên từ: “Lê Thu” không khớp “lệ thuế”
  const laNV = p => S().employees.includes(p);
  /** người của công ty: nhân viên, người có lương trong sổ, giám đốc, kế toán, thủ quỹ */
  DU.nguoi = KT.nho(() => {
    const m = new Map();
    S()
      .employees.filter(e => !e.tapThe)
      .map(e => e.name)
      .concat(
        LG.nguoiMoi().map(x => x.ten),
        co().giamDoc,
        co().ktt,
        co().nguoiLap,
        co().thuQuy,
      )
      .forEach(t => {
        const n = nz(t);
        if (n.length > 4 && !m.has(n) && !/^tap the |nguoi lao dong/.test(n) && !KT.tenLan(t)) m.set(n, t);
      });
    return m;
  });
  const CTAC = /cong tac|luu tru/;
  /** ngày đi, ngày về đọc trong diễn giải công tác */
  const ngayDi = (dg, ng) => {
    if (!CTAC.test(nz(dg))) return {};
    const y = (ng || D.today()).slice(0, 4),
      t = [...String(dg).matchAll(/(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{4}))?/g)]
        .map(m => D.parse(m[1] + '/' + m[2] + '/' + (m[3] || y)))
        .filter(Boolean);
    return t.length ? { di: t[0], ve: t[1] || t[0] } : {};
  };
  /** hóa đơn điện tử đã đưa vào phần Làm sổ */
  const hoaDon = (so, kh, mst) =>
    so
      ? ((S().ls || {}).inv || []).find(
          i =>
            nz(i.so).replace(/^0+/, '') === nz(so).replace(/^0+/, '') &&
            (!kh || !i.kh || nz(i.kh) === nz(kh)) &&
            (!mst || !i.mst || i.mst === mst),
        )
      : null;
  /** hợp đồng với đối tượng này: tờ đã soạn, sổ theo dõi hợp đồng, đơn hàng */
  const hopDong = (ma, ten, dh) => {
    const h = HS.ds()
      .filter(r => r.tt !== 'huy' && /^hd/.test(r.mau) && nz(r.dt) === nz(ten) && ten)
      .pop();
    if (h) return { so: h.so, ng: h.lap };
    const k = ((S().soql || {}).hopdong || []).find(r => r.dt && r.dt === ma && r.so);
    if (k) return { so: k.so, ng: D.parse(k.ngay) || '' };
    const o = S().orders.find(q => q.hd && (q.code === dh || (ma && q.kh === ma)));
    return o ? { so: o.hd, ng: o.bd || '' } : {};
  };
  const quyetDinh = id =>
    id
      ? HS.ds()
          .filter(r => r.ct === id && r.tt !== 'huy' && (MAU.M[r.mau] || {}).so2 === 'QĐ')
          .pop()
      : null;
  /** số dư một tài khoản công nợ của đối tượng trên giấy: trước ngày chứng từ, hoặc cuối ngày */
  const du = (tk, x, cuoi) => (x.ma && x.ng ? rnd(KT.compute()[cuoi ? 'bal' : 'balBefore'](tk, x.ng, { dt: x.ma })) : 0);
  /** còn phải trả (331) hoặc còn phải thu (131) của đối tượng trên giấy */
  DU.no = (tk, x) => Math.max(0, (tk === '331' ? -1 : 1) * du(tk, x));
  const NHAN_RO = /\((?:chuyển|trả|thanh toán|ck)(?:\s+khoản)?\s+(?:cho|tới|đến)\s+([^()]{3,60})\)/i; // “(chuyển cho X)” ghi rõ nơi nhận tiền
  /** r: { date, dg, tot, hd, pt, lines }. Mỗi mục lấy từ nơi ghi rõ nhất: ô trên chứng từ, danh mục, hóa đơn, rồi mới tới diễn giải */
  MAU.tu = r => {
    const L = r.lines,
      l = L.find(q => /^(6|811|15|21|24)/.test(q.no)) || L[0],
      g = l.src || l,
      dg = st(l.dg || r.dg),
      ng = r.date || '',
      B = danhBa(),
      hr = KT.fix.hdRef(dg) || {},
      ro = NHAN_RO.exec(dg),
      doc = ro ? { ten: ro[1].trim() } : KT.ten35(dg),
      ct = l.ct || g.ct || r.key || '';
    const ma = st(r.pt || l.pt || g.dt || g.dn || g.dc),
      p = B.ma.get(ma) || (doc && B.ten.get(nz(doc.ten))) || {},
      hd = st(r.hd || g.hd) || hr.hd || '',
      inv = hoaDon(hd, g.kh || hr.kh, p.mst) || {};
    const nv = laNV(p) ? p : S().employees.find(e => nz(e.name).length > 4 && coTen(dg, e.name)) || {},
      tenCty = nv.name || [...DU.nguoi().values()].find(q => coTen(dg, q)) || '',
      ctac = CTAC.test(nz(dg)),
      ten = p.name || inv.ten || (doc ? doc.ten : '') || (ctac ? tenCty : '') || ma,
      hdg = hopDong(p.code || ma, ten, l.dh),
      id = ct && ng ? ct + '|' + ng : '',
      qd = quyetDinh(id),
      hang = L.filter(q => q.vt && q.sl).map(q => {
        const it = S().items.find(i => i.code === q.vt) || {};
        return { vt: q.vt, ten: it.name || q.vt, dvt: it.unit || '', sl: q.sl, so: q.sl, dg: q.sl ? rnd(q.amt / q.sl) : 0, tt: q.amt };
      });
    const chi = L.filter(q => /^(6|811|15|21|24)/.test(q.no)),
      tt = L.some(q => /^112/.test(q.no + '') || /^112/.test(q.co))
        ? 'Chuyển khoản'
        : L.some(q => /^111/.test(q.no + '') || /^111/.test(q.co))
          ? 'Tiền mặt'
          : '',
      noi = /cong tac (tai )?/.test(nz(dg))
        ? dg
            .replace(/^.*công tác\s+(tại\s+)?/i, '')
            .split(/ [–-] |,|:|\(/)[0]
            .trim()
        : '';
    return Object.assign(
      {
        ct,
        id,
        ng,
        dg,
        st: r.tot,
        ten,
        nhanTien: ctac && nz(ten) !== nz(tenCty) ? ten : '',
        mst: p.mst || inv.mst || '',
        dc: p.address || p.cuTru || inv.dc || '',
        cccd: p.cccd || '',
        sdt: p.phone || '',
        stk: [p.stk, p.nganHang].filter(Boolean).join(', '),
        daiDien: p.lienHe || '',
        hd,
        kh: st(g.kh) || hr.kh || '',
        nhd: D.parse(g.nhd) || inv.ng || '',
        dh: l.dh || '',
        viec: dg.replace(/,?\s*(theo )?h(óa|oá) đơn\s.*$/i, ''),
        ban: L.some(q => /^511/.test(q.co)),
        ma: p.code || ma,
        nguoi: tenCty,
        bp: nv.boPhan || '',
        cd: nv.chucDanh || '',
        ht: tt,
        noi: /^(phí|tiền|ngày|cho)/i.test(noi) ? '' : noi,
        hdong: hdg.so || '',
        nhdong: hdg.ng || '',
        qd: qd ? qd.so : '',
        nqd: qd ? qd.lap : '',
        hang,
        bt: L,
        kc: chi.map(q => [q.dg, (q.src || q).hd || (KT.fix.hdRef(q.dg) || {}).hd || '', q.amt]),
        chi: chi.length > 0,
        thueTien: L.filter(q => /^133/.test(q.no) || /^3331/.test(q.co)).reduce((s, q) => s + q.amt, 0),
      },
      ngayDi(dg, ng),
    );
  };

  /* ================= 2. ĐIỀN CHỖ CHẤM ================= */
  const CHAM = /^\.{4,}$/,
    lap = () => co().nguoiLap || co().giamDoc || '',
    hdNgay = x => (x.hdong ? dam(x.hdong) + (x.nhdong ? ', ngày ' + ngayDam(x.nhdong) : '') : '');
  /* [nhãn trên mẫu, không dấu; giá trị]. Trả về rỗng thì giữ dòng chấm */
  const NHAN = (DU.NHAN = [
    [/^bo phan$|^cong viec duoc giao$/, x => dam(x.bp || x.cd)],
    [/^bo phan su dung$/, x => dam(x.bp)],
    [/^nguoi de nghi( mua)?$/, x => dam(x.nguoi || lap())],
    [/^nguoi chi$/, x => dam(co().thuQuy || lap())],
    [/^nguoi (mua|bao|phu trach thu mua|di cong tac)$|^ho ten nguoi mua$/, x => dam(x.nguoi)],
    [/^theo hop dong( so)?$|^hop dong( giao khoan)? so$/, hdNgay],
    [/^theo quyet dinh so$|^can cu quyet dinh so$/, x => (x.qd ? dam(x.qd) + ', ngày ' + ngayDam(x.nqd) : '')],
    [
      /^da tam ung$/,
      x => {
        const v = du('141', x);
        return v > 0 ? tien(v) : '';
      },
    ],
    [/^so du tren so quy$/, x => (x.ng ? tien(rnd(KT.compute().bal('111', x.ng))) : '')],
    [
      /^gia tri hop dong$/,
      x => {
        const o = S().orders.find(q => q.code === x.dh || (q.hd && q.hd === x.hdong)) || {};
        return num(o.gtHD) ? tien(num(o.gtHD)) : '';
      },
    ],
    [/^(phai thanh toan ky nay|gia tri thuc hien)$/, x => (x.st ? tien(x.st) : '')],
    [
      /^so tien con no ky truoc$/,
      x => {
        const v = Math.abs(du('131', x) || du('331', x));
        return v ? tien(v) : '';
      },
    ],
    [
      /^chi phi thanh ly$/,
      x => {
        const v = (x.bt || []).filter(l => /^811/.test(l.no) && /^(11|33)/.test(l.co)).reduce((s, l) => s + num(l.amt), 0);
        return v ? tien(v) : '';
      },
    ],
    [
      /^gia tri thu hoi( duoc)?$/,
      x => {
        const v = (x.bt || []).filter(l => /^711/.test(l.co)).reduce((s, l) => s + num(l.amt), 0);
        return v ? tien(v) : '';
      },
    ],
    [/^dia diem$|^diem ban$|^thoi gian dia diem$|^dia chi noi thu mua$/, x => dam(co().address)],
    [/^dai dien$/, x => dam(x.daiDien)],
    [/^dia chi$|^noi cu tru$/, x => dam(x.dc)],
    [/^so tai khoan$/, x => dam(x.stk)],
    [/^hinh thuc$/, x => dam(x.ht)],
    [
      /^thue tncn giu lai$/,
      x => {
        const v = (x.bt || []).filter(l => /^3335/.test(l.co)).reduce((s, l) => s + num(l.amt), 0);
        return v ? tien(v) : '';
      },
    ],
  ]);
  /* [tiêu đề cột, không dấu; giá trị lấy từ một dòng hàng hoặc một dòng chi]. h: { ten, dvt, sl, dg, tt, vt, hd } */
  const COT = [
    [/^(ten (hang|quy cach|mat hang|tscd|tai san)|noi dung|mat hang|dien giai|ten hang|hang hoa|khoan chi|hang tang)/, h => h.ten],
    [/^(dvt|don vi tinh)$/, h => h.dvt],
    [/^(so luong|khoi luong|theo (chung tu|hoa don|so)|so luong (tra|de nghi|duyet))$/, h => h.sl],
    [/^(don gia|gia chao)$/, h => h.dg],
    [/^(thanh tien|so tien|gia tri( theo so)?|ban tien)$/, h => h.tt],
    [/^ma (so|hang)$/, h => h.vt],
    [/^so (hoa don|chung tu|hoa don ve)/, h => h.hd],
    [/^ngay( mua| ban)?$/, h => h.ng],
  ];
  const dongHang = x =>
    (x.hang || []).length
      ? x.hang.map(h => Object.assign({ hd: x.hd, ng: x.ng ? D.fmt(x.ng) : '' }, h))
      : (x.kc || []).map(k => ({ ten: k[0], hd: k[1], tt: k[2], sl: '', dvt: '', dg: '', vt: '', ng: x.ng ? D.fmt(x.ng) : '' }));
  /** điền một khối của mẫu. Chỉ động vào dòng còn toàn dấu chấm và ô trống có đúng nguồn, không sửa phần mẫu đã có số */
  DU.khoi = (b, x) => {
    if (Array.isArray(b)) {
      if (!CHAM.test(st(b[1]))) return b;
      const k = nz(b[0])
          .replace(/[^a-z0-9 ]/g, '')
          .replace(/ +/g, ' ')
          .trim(),
        r = NHAN.find(q => q[0].test(k)),
        v = r && r[1](x);
      return v ? [b[0], v] : b;
    }
    if (!b || !b.cot || !b.dong || !b.dong.length) return b;
    const C = b.cot.map(c => {
        const n = nz(c)
          .replace(/[^a-z0-9 ]/g, '')
          .replace(/ +/g, ' ')
          .trim();
        return (COT.find(q => q[0].test(n)) || [])[1];
      }),
      khoa = C.findIndex((c, i) => c === COT[0][1]);
    if (khoa < 0) return b;
    const trongHet = b.dong.every(r => r.slice(b.cot[0] === 'STT' ? 1 : 0).every(v => v === '' || v == null)),
      H0 = dongHang(x);
    if (!H0.length) return b;
    const D0 = trongHet ? H0.map((_, i) => b.cot.map((c, j) => (j === 0 && c === 'STT' ? String(i + 1) : ''))) : b.dong;
    return {
      cot: b.cot,
      dong: D0.map((r, i) => {
        const h = trongHet ? H0[i] : H0.find(q => q.ten && st(r[khoa]) === st(q.ten));
        return h ? r.map((v, j) => ((v === '' || v == null) && C[j] ? (C[j](h) || C[j](h) === 0 ? C[j](h) : '') : v)) : r;
      }),
    };
  };

  /* ================= 3. PHIẾU THU, CHI, NHẬP, XUẤT ================= */
  DU.phieu = v => {
    const pt = v.lines.find(l => l.pt),
      x = MAU.tu({
        lines: v.lines,
        date: v.date,
        key: v.key,
        dg: v.lines[0].dg,
        tot: v.lines.reduce((s, l) => s + (l.amt || 0), 0),
        hd: (v.lines.find(l => l.hd) || {}).hd || '',
        pt: pt ? pt.pt : '',
      }),
      k = (KT.giayCT(v.key + '|' + v.date) || []).filter(q => q.ok && !/phiếu (thu|chi|nhập|xuất)/i.test(q.t)).length;
    return {
      ten: x.ten,
      dc: x.dc,
      kem: x.hd ? 'hóa đơn số ' + x.hd + (k > 1 ? ' và ' + (k - 1) + ' chứng từ khác' : '') : k ? k + ' chứng từ gốc' : '',
    };
  };

  /* ================= 4. CHỖ LỆCH, CHỖ THIẾU ================= */
  const o = (muc, vi, xu) => ({ muc, vi, xu: xu || [] }); // muc: canh cần xử lý, nhac chỉ báo; xu: [[nhãn nút, việc, 'mo' nếu chỉ mở màn khác, không sửa dữ liệu]]
  const den = (nhan, k) => [nhan, () => KT.ui.go(k), 'mo'],
    moCT = ct => ['Mở Sổ PS ở chứng từ này', () => KT.ui.moCT(ct), 'mo'];
  /** một chứng từ: đối tượng, hóa đơn, công ty, số tiền. x: dữ liệu của MAU.tu */
  DU.xet = x => {
    const R = [],
      B = danhBa(),
      p = B.ma.get(x.ma),
      L = x.bt || [],
      doc = KT.ten35(x.dg);
    if (!L.length) return R;
    if (!co().name || !co().address || !co().mst || !co().giamDoc)
      R.push(
        o(
          'canh',
          'Công ty chưa khai ' +
            [
              ['name', 'tên'],
              ['address', 'địa chỉ'],
              ['mst', 'mã số thuế'],
              ['giamDoc', 'giám đốc'],
            ]
              .filter(k => !co()[k[0]])
              .map(k => k[1])
              .join(', ') +
            ' nên giấy tờ còn để trống.',
          [den('Khai thông tin công ty', 'ht')],
        ),
      );
    const m = x.id && KT.dt35().ds.find(d => d.dong.some(l => KT.vdk(l.ct, l.ng) === x.id));
    if (m)
      R.push(
        o(
          'canh',
          'Tên “' + m.ten + '” đọc từ diễn giải, chứng từ chưa gắn đối tượng' + (m.moi ? ' và danh mục chưa có người này' : '') + '.',
          [[(m.moi ? 'Tạo ' + m.code + ' và gắn' : 'Gắn ' + m.code) + ' cho ' + m.dong.length + ' dòng', () => KT.dien35({ dt: [m] })]],
        ),
      );
    else if (
      p &&
      doc &&
      !B.ten.get(nz(doc.ten)) &&
      !doc.kd &&
      !nz(p.name).includes(nz(doc.ten)) &&
      !nz(doc.ten).includes(nz(p.name)) &&
      nz(doc.ten).length > 3 &&
      !laNV(p)
    )
      R.push(o('nhac', 'Chứng từ gắn “' + p.name + '”, diễn giải lại ghi “' + doc.ten + '”. Kiểm tra lại đối tượng.', [moCT(x.ct)]));
    if (p && !laNV(p) && (x.hd || L.some(l => /^(131|331)/.test(l.no) || /^(131|331)/.test(l.co)))) {
      const thieu = [!p.mst && p.code !== 'KHLE' && !p.cccd ? 'mã số thuế' : '', !p.address && p.code !== 'KHLE' ? 'địa chỉ' : ''].filter(
        Boolean,
      );
      const inv = hoaDon(x.hd, x.kh, '');
      if (thieu.length)
        R.push(
          inv && inv.mst && !p.mst
            ? o('canh', p.name + ' chưa có ' + thieu.join(', ') + ' trong danh mục, hóa đơn có mã số thuế ' + inv.mst + '.', [
                [
                  'Chép mã số thuế từ hóa đơn',
                  () => {
                    p.mst = inv.mst;
                    if (!p.address && inv.dc) p.address = inv.dc;
                  },
                ],
              ])
            : o('nhac', p.name + ' chưa có ' + thieu.join(', ') + ' trong danh mục.', [den('Bổ sung', 'dm_dt')]),
        );
    }
    if (CTAC.test(nz(x.dg)) && !x.nguoi) {
      const N = [...DU.nguoi().values()].slice(0, 5);
      R.push(
        o(
          'canh',
          'Chưa biết ai đi công tác nên quyết định, bảng thanh toán còn trống tên.' +
            (x.nhanTien ? ' “' + x.nhanTien + '” là nơi nhận tiền, đã ghi ở phần chi phí.' : '') +
            (N.length ? ' Chọn người đi, tên được ghi vào diễn giải:' : ''),
          N.length
            ? N.map(t => [
                t,
                () =>
                  L.map(l => l.src || l).forEach(l => {
                    l.dg = st(l.dg) + ' – ' + t;
                  }),
              ])
            : [den('Thêm nhân viên', 'dm_nv')],
        ),
      );
    }
    if (x.mau === 'cu_cong_tac' && x.di && x.lap > x.di && !x.qd)
      R.push(
        o(
          'canh',
          'Chuyến đi bắt đầu ' +
            D.fmt(x.di) +
            ', quyết định lại lập ngày ' +
            D.fmt(x.lap) +
            '. Quyết định phải ký trước ngày đi và không được ghi lùi ngày.',
          [
            ['Lập giấy xác nhận đã đi công tác', () => KT.ui.act.mauin({ dataset: { k: 'xn_cong_tac', d: x.id, gt: x.gt || '' } }), 'mo'],
            [
              'Đã có bản ký trước, ghi vào sổ',
              () => KT.ui.act.hsnhan({ dataset: { d: x.id, t: x.gt || 'Quyết định cử đi công tác' } }),
              'mo',
            ],
          ],
        ),
      );
    const gHd = L.map(l => l.src || l),
      hdGhi = st((gHd.find(l => st(l.hd)) || {}).hd),
      hdDoc = gHd.map(l => KT.fix.hdRef(l.dg)).find(q => q && q.hd),
      cung = (a, b) => nz(a).replace(/^0+/, '') === nz(b).replace(/^0+/, '');
    if (!hdGhi && hdDoc && L.some(l => /^(133|3331|15|21|24|6|511|711)/.test(l.no) || /^(3331|511|711)/.test(l.co)))
      R.push(
        o('canh', 'Diễn giải ghi hóa đơn ' + hdDoc.kh + ' số ' + hdDoc.hd + ' nhưng cột hóa đơn trong sổ để trống.', [
          [
            'Ghi vào cột hóa đơn',
            () =>
              gHd.forEach(l => {
                const q = KT.fix.hdRef(l.dg);
                if (q && q.hd && !st(l.hd)) {
                  l.hd = q.hd;
                  if (!st(l.kh)) l.kh = q.kh || '';
                }
              }),
          ],
        ]),
      );
    else if (hdGhi && hdDoc && !cung(hdGhi, hdDoc.hd) && !/^TAM/i.test(hdGhi))
      R.push(
        o('canh', 'Cột hóa đơn ghi số ' + hdGhi + ', diễn giải ghi số ' + hdDoc.hd + '.', [
          [
            'Lấy số ' + hdDoc.hd,
            () =>
              gHd.forEach(l => {
                if (cung(l.hd, hdGhi)) {
                  l.hd = hdDoc.hd;
                  l.kh = hdDoc.kh || l.kh;
                }
              }),
          ],
          [
            'Giữ số ' + hdGhi,
            () =>
              gHd.forEach(l => {
                l.dg = st(l.dg).replace(hdDoc.hd, hdGhi);
              }),
          ],
        ]),
      );
    const inv = hoaDon(hdGhi || (hdDoc || {}).hd, (hdDoc || {}).kh, p && p.mst),
      tien0 = L.filter(
        l => (/^(15|21|24|6|133|811)/.test(l.no) && /^(331|11|141)/.test(l.co)) || (/^(131|11)/.test(l.no) && /^(511|3331|711)/.test(l.co)),
      ).reduce((s, l) => s + num(l.amt), 0),
      tt = inv && (num(inv.tt) || num(inv.ck) + num(inv.th));
    if (inv && tt && tien0 && Math.abs(tt - tien0) >= 1)
      R.push(
        o(
          'canh',
          'Hóa đơn số ' + inv.so + ' tổng thanh toán ' + f(tt) + ', sổ ghi ' + f(tien0) + ', lệch ' + f(Math.abs(tt - tien0)) + '.',
          [moCT(x.ct), den('Đối chiếu bảng kê hóa đơn', 'xcheck')],
        ),
      );
    return R;
  };
  /** giấy tờ lương của một tháng. ct: chứng từ đang mở (nếu có) */
  DU.luong = (ym, ct) => {
    const R = [],
      B = LG.bang(ym),
      so = LG.so().get(ym) || [],
      ten = ym.slice(5) + '/' + ym.slice(0, 4),
      khop = LG.khop(+ym.slice(0, 4)).filter(q => q.ym === ym),
      moi = B.rows.filter(r => r.nguon === 'so' && !r.e.code),
      tra = B.rows.filter(r => r.nguon === 'tra');
    if (!B.rows.length)
      return [
        o('canh', 'Tháng ' + ten + ' chưa có nhân viên và sổ chưa có bút toán lương nên bảng để trống.', [
          den('Thêm nhân viên', 'dm_nv'),
          den('Nhập lương', 'luong'),
        ]),
      ];
    if (ct && !ct.endsWith(ym) && ct.slice(-10, -3) !== ym)
      R.push(
        o(
          'nhac',
          ct.split('|')[0] + ' ngày ' + D.fmt(ct.slice(-10)) + ' trả lương tháng ' + ten + ', nên đây là bảng lương tháng ' + ten + '.',
        ),
      );
    if (moi.length)
      R.push(
        o(
          'canh',
          moi.map(r => r.e.name || 'Người chưa rõ tên').join(', ') +
            ' chưa có hồ sơ nhân viên. Số liệu lấy từ bút toán lương ' +
            [...new Set(moi.flatMap(r => r.so.cts))].join(', ') +
            ' trong Sổ PS; chức danh, ngày công chưa có nên để trống.',
          LG.nguoiMoi().length ? [['Tạo hồ sơ từ sổ', () => LG.nguoiMoi().forEach(LG.taoNguoi)]] : [den('Thêm nhân viên', 'dm_nv')],
        ),
      );
    tra.forEach(r => {
      const no = Math.abs(
          S()
            .opening.filter(q => /^334/.test(q.tk))
            .reduce((s, q) => s + num(q.co) - num(q.no), 0),
        ),
        kh = (LG.truoc()[ym] || {})[nz(r.e.name)];
      R.push(
        Object.assign(
          o(
            'canh',
            'Sổ chỉ có số đã trả ' +
              f(r.c.thucLinh) +
              (no === r.c.thucLinh ? ', khớp nợ lương đầu kỳ' : '') +
              '. Tổng lương và bảo hiểm tháng ' +
              ten +
              ' nằm ở sổ năm trước. Điền theo bảng lương đã ký năm đó.',
          ),
          { nhap: { ym, ten: r.e.name, tra: r.c.thucLinh, kh: kh || {} } },
        ),
      );
    });
    khop
      .filter(q => q.tt === 'lech')
      .forEach(q =>
        R.push(
          o(
            'canh',
            q.ten +
              ': bảng lương tính ' +
              f(q.bang.tong) +
              ', sổ ghi ' +
              f(q.so.tong) +
              (Math.abs(q.lech.tong) < 2 ? '; bảo hiểm hoặc thuế khác nhau' : ', lệch ' + f(Math.abs(q.lech.tong))) +
              '. Bảng in theo bảng lương.',
            [['Xử lý chênh lệch', () => KT.ui.act.l28xl({ dataset: { k: q.code, m: ym } }), 'mo']],
          ),
        ),
      );
    if (khop.some(q => q.tt === 'chua' && q.bang && q.bang.tong) && !so.some(q => q.tong))
      R.push(
        o('canh', 'Bảng lương tháng ' + ten + ' chưa ghi vào Sổ PS.', [
          ['Ghi sổ lương tháng này', () => KT.ui.act.l28ghi({ dataset: { m: ym } }), 'mo'],
        ]),
      );
    B.rows
      .filter(r => r.nguon !== 'tra')
      .forEach(r => {
        const s = r.so || so.find(q => q.code === r.e.code);
        if (!s || !s.tra) return;
        const v = rnd(r.c.thucLinh - s.tra);
        if (Math.abs(v) >= 2)
          R.push(
            o(
              'nhac',
              r.e.name +
                ': phải trả ' +
                f(r.c.thucLinh) +
                ', đã trả ' +
                f(s.tra) +
                ' (' +
                s.trat.map(q => q[1]).join(', ') +
                '), ' +
                (v > 0 ? 'còn nợ ' + f(v) : 'trả dư ' + f(-v)) +
                '.',
              [den('Xem lương khớp sổ', 'luong28')],
            ),
          );
      });
    return R;
  };
})(window);
