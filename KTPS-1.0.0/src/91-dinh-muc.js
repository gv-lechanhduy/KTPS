// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== ĐỊNH MỨC NGUYÊN LIỆU, GIÁ THÀNH NHIỀU SẢN PHẨM (phần tính, không có giao diện) =====
   Định mức: một phần món ăn, một đơn vị thành phẩm dùng bao nhiêu nguyên liệu nào. S.dinhMuc = { mã: [{ vt, sl }] }, sl đã gồm hao hụt.
   Dùng cho ba việc: xuất nguyên liệu theo món đã bán hoặc thành phẩm đã nhập; so nguyên liệu thực xuất với định mức;
   chia chi phí 154 trong tháng cho nhiều thành phẩm theo chi phí nguyên liệu định mức (KT.chia154, gọi từ phần 05).
   KT.dm.doc(bảng)   đọc bảng định mức        KT.dm.docBan(bảng)  đọc bảng món đã bán
   KT.dm.tieuHao(ds) nguyên liệu cần dùng     KT.dm.xuat(ds, gom) lập phiếu xuất      KT.dm.soSanh(a, b)      KT.dm.giaThanh(ym) */
(function (G) {
  'use strict';
  const KT = G.KT,
    D = KT.d,
    nz = KT.imp.norm,
    num = KT.num,
    xc = KT.xc,
    S = () => KT.S;
  const DM = (KT.dm = {});
  const kho = () => (S().dinhMuc = S().dinhMuc || {});
  DM.cua = ma => kho()[ma] || [];
  DM.ds = () => Object.keys(kho());
  const chu = s =>
    nz(s)
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  /** mặt hàng theo mã, không có thì theo tên */
  const timVT = KT.nho(() => {
    const m = new Map();
    S().items.forEach(x => m.set('t|' + chu(x.name), x));
    S().items.forEach(x => m.set('m|' + nz(x.code), x));
    return m;
  });
  const vtCua = (ma, ten) =>
    (ma && timVT().get('m|' + nz(ma))) || (ten && timVT().get('t|' + chu(ten))) || (ma && timVT().get('t|' + chu(ma))) || null;

  /* ================= 1. ĐỌC BẢNG ================= */
  const COT = {
    tp: /^ma (mon|thanh pham|san pham|sp|tp|hang ban)/,
    tenTp: /^(ten )?(mon( an)?|thanh pham|san pham)$|^ten (mon|thanh pham|san pham|sp|hang)/,
    nl: /^ma (nguyen|nvl|nl|vat tu|vat lieu)/,
    tenNl: /^(ten )?(nguyen (vat )?lieu|vat tu|nvl)$|^ten (nguyen|nvl|nl|vat tu|vat lieu)/,
    dvt: /^(dvt|don vi( tinh)?)$/,
    hh: /hao hut/,
    ng: /^ngay/,
    ch: /^(ma |ten )?(cua hang|chi nhanh|diem ban|quan)$/,
    sl: /^(so luong|sl|dinh muc|dinh luong)/,
  };
  const docCot = (rows, can) => {
    for (let i = 0; i < Math.min(rows.length, 30); i++) {
      const c = {};
      (rows[i] || []).forEach((v, k) => {
        const n = chu(v);
        for (const q in COT)
          if (n && c[q] == null && COT[q].test(n)) {
            c[q] = k;
            break;
          }
      });
      if (can(c)) return { i, c };
    }
    return null;
  };
  /** số kiểu Việt hoặc kiểu máy: “0,25”, “0.25”, “1.250” */
  const so = v =>
    typeof v === 'number' ? v : /^\d+\.\d+$/.test(String(v).trim()) && !/^\d{1,3}(\.\d{3})+$/.test(String(v).trim()) ? +v : num(v);
  const oCot = (r, k) => (k == null || r[k] == null ? '' : String(r[k]).trim());
  const maMoi = (goc, dau) => {
    let i = 1,
      c = goc;
    if (!c)
      do c = dau + String(i++).padStart(3, '0');
      while (S().items.some(x => x.code === c));
    return c;
  };
  const themVT = (ma, ten, dvt, tk) => {
    const x = vtCua(ma, ten);
    if (x) return x.code;
    const code = maMoi(ma, tk === '152' ? 'NVL' : 'MON');
    S().items.push({
      code,
      name: ten || ma,
      unit: dvt || '',
      tk,
      loai: tk === '152' ? 'NVL' : 'TP',
      nhom: '',
      tkDT: tk === '152' ? '5111' : '5112',
      thue: '8',
      giaMua: 0,
      giaBan: 0,
      tonMin: 0,
    });
    KT.version++; // mục lục tên hàng dựng lại
    return code;
  };
  /** đọc bảng định mức (mảng dòng). Mã hoặc tên món để trống thì lấy của dòng trên. Trả { mon, dong, moi, bad } */
  DM.doc = rows => {
    const h = docCot(rows, c => (c.tp != null || c.tenTp != null) && (c.nl != null || c.tenNl != null) && c.sl != null);
    if (!h) return null;
    const { i, c } = h,
      n0 = S().items.length,
      m = {},
      bad = [];
    let tp = '',
      ten = '';
    rows.slice(i + 1).forEach((r, k) => {
      if (!r) return;
      if (oCot(r, c.tp) || oCot(r, c.tenTp)) [tp, ten] = [oCot(r, c.tp), oCot(r, c.tenTp)];
      const nl = oCot(r, c.nl),
        tenNl = oCot(r, c.tenNl);
      if (!nl && !tenNl) return;
      const sl = so(oCot(r, c.sl)),
        hh = so(oCot(r, c.hh).replace('%', ''));
      if (!(tp || ten) || !(sl > 0))
        return bad.push('Dòng ' + (i + 2 + k) + ': ' + (sl > 0 ? 'thiếu tên món, thành phẩm' : 'số lượng không đọc được'));
      const a = themVT(tp, ten, '', '155'),
        b = themVT(nl, tenNl, oCot(r, c.dvt), '152');
      (m[a] = m[a] || []).push({ vt: b, sl: +(sl * (1 + (hh > 0 ? hh : 0) / 100)).toFixed(6) });
    });
    Object.assign(kho(), m);
    return { mon: Object.keys(m).length, dong: Object.values(m).reduce((s, x) => s + x.length, 0), moi: S().items.length - n0, bad };
  };
  /** đọc bảng món đã bán: ngày (không có thì dùng ngày), cửa hàng, món, số lượng. Trả { ds: [{ ng, ch, vt, sl }], la: [tên không nhận ra] } */
  DM.docBan = (rows, ngay) => {
    const h = docCot(rows, c => (c.tp != null || c.tenTp != null) && c.sl != null);
    if (!h) return null;
    const { i, c } = h,
      ds = [],
      la = new Map();
    rows.slice(i + 1).forEach(r => {
      if (!r) return;
      const ma = oCot(r, c.tp),
        ten = oCot(r, c.tenTp),
        sl = so(oCot(r, c.sl));
      if ((!ma && !ten) || !sl) return;
      const x = vtCua(ma, ten);
      if (!x) return la.set(ten || ma, (la.get(ten || ma) || 0) + sl);
      const q = oCot(r, c.ch),
        o = q && KT.bl.dsCH().find(z => nz(z.code) === nz(q) || nz(z.name) === nz(q));
      ds.push({ ng: (c.ng != null && (xc.vnDate(r[c.ng]) || D.parse(r[c.ng]))) || ngay, ch: o ? o.code : '', vt: x.code, sl });
    });
    return { ds, la: [...la] };
  };

  /* ================= 2. NGUYÊN LIỆU CẦN DÙNG ================= */
  /** bán thành phẩm có nhập kho thì xuất như nguyên liệu; không nhập kho (nước dùng, sốt làm sẵn) thì tính tiếp xuống nguyên liệu của nó */
  const coKho = vt => (KT.compute().stockEv.get(vt) || []).some(e => e.dq > 0);
  const rai = (vt, sl, ra, sau, co) => {
    DM.cua(vt).forEach(d => {
      if (sau < 5 && DM.cua(d.vt).length && !co(d.vt)) rai(d.vt, sl * d.sl, ra, sau + 1, co);
      else ra.set(d.vt, (ra.get(d.vt) || 0) + sl * d.sl);
    });
  };
  /** ds: [{ vt, sl }] → { nl: Map(mã → số lượng), thieu: [mã chưa có định mức] } */
  DM.tieuHao = ds => {
    const nl = new Map(),
      thieu = new Set();
    ds.forEach(x => (DM.cua(x.vt).length ? rai(x.vt, x.sl, nl, 0, coKho) : thieu.add(x.vt)));
    return { nl, thieu: [...thieu] };
  };
  /** thành phẩm nhập kho trong khoảng ngày: [{ ng, ch, vt, sl, l }] */
  DM.nhapTP = (a, b) =>
    KT.compute()
      .lines.filter(l => l.date >= a && l.date <= b && l.vt && l.sl > 0 && /^155/.test(l.no) && /^154/.test(l.co))
      .map(l => ({ ng: l.date, ch: l.dh || '', vt: l.vt, sl: l.sl, l }));
  /** gom theo 'thang' | 'ngay' và cửa hàng, đơn: [{ k, ng, ch, nl: Map }] */
  DM.gom = (ds, kieu) => {
    const m = new Map();
    ds.forEach(x => {
      const k = (kieu === 'ngay' ? x.ng : x.ng.slice(0, 7)) + '|' + x.ch,
        g = m.get(k) || m.set(k, { k, ng: x.ng, ch: x.ch, ds: [] }).get(k);
      if (x.ng > g.ng) g.ng = x.ng;
      g.ds.push(x);
    });
    return [...m.values()].sort((a, b) => (a.k < b.k ? -1 : 1)).map(g => Object.assign(g, DM.tieuHao(g.ds)));
  };
  /** lập phiếu xuất nguyên liệu; làm lại cho cùng tháng, cửa hàng thì thay phiếu cũ. Trả { phieu, dong, thay, khoa } */
  DM.xuat = (ds, kieu) => {
    const gs = DM.gom(ds, kieu),
      lk = S().lockedUntil || '',
      mk = KT.imp.ctMaker(),
      r = { phieu: 0, dong: 0, thay: 0, khoa: 0 };
    KT.snapshot();
    gs.forEach(g => {
      if (lk && g.ng <= lk) return r.khoa++;
      if (!g.nl.size) return;
      const ym = g.ng.slice(0, 7),
        thang = ym + '|' + g.ch,
        cu = l =>
          l.dm && (l.dm === g.k || l.dm === thang || (kieu !== 'ngay' && l.dm.slice(0, 7) + l.dm.slice(l.dm.indexOf('|')) === thang)),
        n = S().journal.length,
        ct = (S().journal.find(l => l.dm === g.k) || {}).ct || mk('PX', +g.ng.slice(0, 4));
      S().journal = S().journal.filter(l => !cu(l));
      if (S().journal.length < n) r.thay++;
      const no = KT.cheDo(+g.ng.slice(0, 4)) === '133' ? '154' : '621',
        dg =
          'Xuất nguyên liệu theo định mức ' +
          (kieu === 'ngay' ? 'ngày ' + D.fmt(g.ng) : 'tháng ' + ym.slice(5) + '/' + ym.slice(0, 4)) +
          (g.ch ? ' – ' + KT.bl.tenCH(g.ch) : '');
      g.nl.forEach((sl, vt) => {
        S().journal.push({
          id: KT.newId(),
          ct,
          ng: g.ng,
          dg,
          no,
          co: '152',
          st: 0,
          vt,
          sl: +sl.toFixed(4),
          dh: g.ch,
          dm: g.k,
          nth: 'Theo định mức',
          mod: D.today(),
        });
        r.dong++;
      });
      r.phieu++;
    });
    KT.logAct('Xuất nguyên liệu theo định mức: ' + r.phieu + ' phiếu', r.dong, true);
    KT.touch(true);
    return r;
  };

  /* ================= 3. SO VỚI THỰC XUẤT ================= */
  /** nguyên liệu theo định mức của thành phẩm nhập kho, so với nguyên liệu đã xuất: [{ vt, ten, dvt, dm, tt, lech, tyLe, tien }] */
  DM.soSanh = (a, b) => {
    const { nl, thieu } = DM.tieuHao(DM.nhapTP(a, b)),
      tt = new Map(),
      gia = new Map();
    KT.compute().lines.forEach(l => {
      if (l.date < a || l.date > b || !l.vt || !(l.sl > 0)) return;
      const d =
        /^(621|154)/.test(l.no) && /^15[2356]/.test(l.co)
          ? 1
          : /^15[2356]/.test(l.no) && /^(621|154)/.test(l.co) && !/^155/.test(l.no)
            ? -1
            : 0;
      if (!d) return;
      tt.set(l.vt, (tt.get(l.vt) || 0) + d * l.sl);
      if (l.amt) gia.set(l.vt, l.amt / l.sl);
    });
    const rows = [...new Set([...nl.keys(), ...tt.keys()])].map(vt => {
      const x = S().items.find(q => q.code === vt) || {},
        dm = nl.get(vt) || 0,
        t = tt.get(vt) || 0;
      return {
        vt,
        ten: x.name || vt,
        dvt: x.unit || '',
        dm,
        tt: t,
        lech: t - dm,
        tyLe: dm ? (t - dm) / dm : null,
        tien: (t - dm) * (gia.get(vt) || DM.giaBQ(vt)),
      };
    });
    return { rows: rows.sort((x, y) => Math.abs(y.tien) - Math.abs(x.tien)), thieu };
  };
  DM.giaBQ = vt => {
    const p = KT.compute().pool.get(vt),
      ev = KT.compute().stockEv.get(vt) || [],
      n = ev.filter(e => e.dq > 0 && e.dv).pop();
    return p && p.q > 1e-9 ? p.v / p.q : n ? n.dv / n.dq : num((S().items.find(x => x.code === vt) || {}).giaMua);
  };
  /** chi phí nguyên liệu định mức của một đơn vị, theo giá bình quân đang có */
  DM.giaDM = vt => {
    const m = new Map();
    rai(vt, 1, m, 0, coKho);
    return [...m].reduce((s, [k, sl]) => s + sl * DM.giaBQ(k), 0);
  };

  /* ---- giá thành định mức đủ các khoản, dùng cho sản xuất, thương mại, dịch vụ ----
     Lưu ở S.soql.giaDM = { mã: { loai: 'SX'|'TM'|'DV', cp: [{ n, ten, dvt, sl, gia }] } }. Để tính giá, báo giá; sổ vẫn chia chi phí thật đã phát sinh */
  DM.LOAI = {
    SX: ['Sản xuất, món ăn', 'thành phẩm, món', '155'],
    TM: ['Mua về bán', 'hàng hóa', '156'],
    DV: ['Dịch vụ', 'dịch vụ, gói việc', ''],
  };
  DM.NHOM = { nl: 'Nguyên vật liệu', mua: 'Giá mua, chi phí mua', nc: 'Nhân công', ngoai: 'Thuê ngoài', chung: 'Chi phí chung' };
  /** dòng chi phí có sẵn khi lập mới: [nhóm, tên, đơn vị, số lượng] */
  DM.MAUCP = {
    SX: [
      ['nc', 'Nhân công trực tiếp', 'giờ', 1],
      ['chung', 'Điện, nước, khấu hao máy', 'sản phẩm', 1],
      ['ngoai', 'Gia công thuê ngoài', 'sản phẩm', 1],
      ['chung', 'Bao bì, đóng gói', 'sản phẩm', 1],
    ],
    TM: [
      ['mua', 'Vận chuyển, bốc xếp khi mua', 'đơn vị', 1],
      ['mua', 'Thuế nhập khẩu, phí hải quan', 'đơn vị', 1],
      ['mua', 'Hao hụt, hư hỏng thường gặp', 'đơn vị', 1],
      ['chung', 'Bao bì, giao hàng cho khách', 'đơn vị', 1],
    ],
    DV: [
      ['nc', 'Nhân sự thực hiện', 'giờ', 1],
      ['ngoai', 'Cộng tác viên, thuê ngoài', 'lần', 1],
      ['chung', 'Đi lại, thuê thiết bị', 'lần', 1],
      ['chung', 'Phần mềm, bản quyền', 'lần', 1],
    ],
  };
  const khoGia = () => {
    const q = (S().soql = S().soql || {});
    return (q.giaDM = q.giaDM || {});
  };
  DM.hoSo = ma => {
    const x = khoGia()[ma],
      v = S().items.find(q => q.code === ma) || {};
    return x || { loai: v.loai === 'DV' ? 'DV' : /^156/.test(v.tk || '') ? 'TM' : 'SX', cp: [] };
  };
  DM.datHoSo = (ma, h) => {
    if (h) khoGia()[ma] = h;
    else delete khoGia()[ma];
  };
  DM.dsGia = () => [...new Set([...DM.ds(), ...Object.keys(khoGia())])];
  /** đơn giá một giờ công theo bảng lương tháng: tổng chi phí công ty chia số giờ chuẩn */
  DM.giaGio = ym => {
    const r = KT.hr.bang(ym).rows.filter(x => x.c.tong > 0);
    return r.length ? KT.rnd(r.reduce((s, x) => s + x.c.chiPhiDN, 0) / r.length / KT.cc.chuan(ym) / 8) : 0;
  };
  /** cơ cấu giá thành một đơn vị: { nl, mua, nc, ngoai, chung, tong, ban, lai, tyLe } */
  DM.coCau = (ma, h = DM.hoSo(ma), nl = DM.cua(ma)) => {
    const o = { nl: 0, mua: 0, nc: 0, ngoai: 0, chung: 0 };
    nl.forEach(d => {
      const m = new Map();
      if (DM.cua(d.vt).length && !coKho(d.vt)) rai(d.vt, d.sl, m, 1, coKho);
      else m.set(d.vt, d.sl);
      m.forEach((sl, k) => (o.nl += sl * DM.giaBQ(k)));
    });
    if (h.loai === 'TM' && !nl.length) o.mua += DM.giaBQ(ma);
    h.cp.forEach(c => (o[c.n] += num(c.sl) * num(c.gia)));
    Object.keys(o).forEach(k => (o[k] = KT.rnd(o[k])));
    const tong = Object.values(o).reduce((s, v) => s + v, 0),
      ban = num((S().items.find(x => x.code === ma) || {}).giaBan);
    return Object.assign(o, { tong, ban, lai: ban - tong, tyLe: ban && tong ? (ban - tong) / ban : null });
  };
  /** giá thực tế một đơn vị trong kỳ: thành phẩm lấy lúc nhập kho, hàng hóa và dịch vụ lấy giá vốn đã ghi; chưa có thì null */
  DM.thucTe = (ma, loai, a, b) => {
    const t = [0, 0];
    KT.compute().lines.forEach(l => {
      if (l.vt !== ma || l.date < a || l.date > b || !(l.sl > 0) || !l.amt) return;
      if (loai === 'SX' ? /^155/.test(l.no) && /^154/.test(l.co) : /^632/.test(l.no) && !/^911/.test(l.co)) {
        t[0] += l.amt;
        t[1] += l.sl;
      }
    });
    return t[1] ? KT.rnd(t[0] / t[1]) : null;
  };
  /** mã mặt hàng theo mã hoặc tên; chưa có thì thêm vào danh mục */
  DM.maHang = (chuoi, loai) => {
    const x = vtCua(chuoi, chuoi);
    if (x) return x.code;
    if (!loai) return '';
    const code = maMoi('', { SX: 'TP', TM: 'HH', DV: 'DV' }[loai]);
    S().items.push({
      code,
      name: chuoi,
      unit: '',
      tk: DM.LOAI[loai][2],
      loai: { SX: 'TP', TM: 'HH', DV: 'DV' }[loai],
      nhom: '',
      tkDT: { SX: '5112', TM: '5111', DV: '5113' }[loai],
      thue: '8',
      giaMua: 0,
      giaBan: 0,
      tonMin: 0,
    });
    return code;
  };
  KT.rep.giaDinhMuc = () => {
    const n = (k, t) => ({ k, t, f: 'n', a: 'r' });
    return {
      form: '',
      title: 'BẢNG ĐỊNH MỨC GIÁ THÀNH',
      sub: 'Chi phí cho một đơn vị',
      period: { from: D.today(), to: D.today() },
      cols: [
        { k: 'vt', t: 'Mã' },
        { k: 'ten', t: 'Tên', w: 200 },
        { k: 'loai', t: 'Loại' },
        ...Object.keys(DM.NHOM).map(k => n(k, DM.NHOM[k])),
        n('tong', 'Giá thành'),
        n('ban', 'Giá bán chưa thuế'),
        n('lai', 'Lãi gộp'),
      ],
      rows: DM.dsGia().map(ma => {
        const c = DM.coCau(ma);
        return Object.assign(
          { vt: ma, ten: (S().items.find(x => x.code === ma) || {}).name || ma, loai: DM.LOAI[DM.hoSo(ma).loai][0] },
          c,
          { lai: c.ban ? c.lai : 0 },
        );
      }),
    };
  };

  /* ================= 4. CHIA 154 CHO NHIỀU THÀNH PHẨM ================= */
  /** hệ số để chia chi phí cho các dòng nhập kho cùng tháng: chi phí nguyên liệu định mức; thiếu định mức thì theo giá bán; thiếu nữa thì theo số lượng.
      gia(mã) giá nguyên liệu trong tháng, daNhap(mã) mặt hàng có nhập kho. Trả mảng trọng số cùng thứ tự với ls */
  KT.chia154 = (ls, gia, hang, daNhap) => {
    const theo = h => {
      const a = ls.map(l => (l.sl > 0 ? l.sl : 1) * h(l.vt));
      return a.every(x => x > 0) ? a : null;
    };
    return (
      theo(vt => {
        const m = new Map();
        rai(vt, 1, m, 0, daNhap);
        return [...m].reduce((s, [k, sl]) => s + sl * gia(k), 0);
      }) ||
      theo(vt => num((hang.get(vt) || {}).giaBan)) ||
      ls.map(l => (l.sl > 0 ? l.sl : 1))
    );
  };
  /** chi phí dở dang cuối tháng của phần không theo đơn, người dùng nhập: giữ lại ở 154, không vào giá thành */
  DM.doDang = (ym, dh) => num((S().company.ddck || {})[ym + '|' + (dh || '')]);
  DM.datDoDang = (ym, dh, v) => {
    const c = S().company;
    c.ddck = c.ddck || {};
    if (num(v) > 0) c.ddck[ym + '|' + (dh || '')] = num(v);
    else delete c.ddck[ym + '|' + (dh || '')];
  };
  /** bảng giá thành của tháng: { rows: [{ vt, ten, dvt, sl, tien, gia, dm, dh }], dau, ps, dd, cuoi, thieu } */
  DM.giaThanh = ym => {
    const a = ym + '-01',
      b = D.eom(ym),
      L = KT.compute(),
      m = new Map();
    DM.nhapTP(a, b).forEach(x => {
      const k = x.vt + '|' + x.ch,
        q = m.get(k) || m.set(k, { vt: x.vt, dh: x.ch, sl: 0, tien: 0 }).get(k);
      q.sl += x.sl;
      q.tien += x.l.amt;
    });
    const rows = [...m.values()].map(q => {
        const i = S().items.find(x => x.code === q.vt) || {};
        return Object.assign(q, {
          ten: i.name || q.vt,
          dvt: i.unit || '',
          gia: q.sl ? q.tien / q.sl : 0,
          dm: DM.giaDM(q.vt),
          co: DM.cua(q.vt).length > 0,
        });
      }),
      ps = {};
    ['621', '622', '623', '627'].forEach(k => (ps[k] = L.mov(k, a, b, { noClose: true }).n));
    return {
      rows: rows.sort((x, y) => y.tien - x.tien),
      dau: L.balBefore('154', a),
      cuoi: L.bal('154', b),
      ps,
      nhap154: L.mov('154', a, b).n,
    };
  };
  KT.rep.giaThanhTP = ym => {
    const r = DM.giaThanh(ym),
      n = (k, t) => ({ k, t, f: 'n', a: 'r' }),
      rows = r.rows.map(x => ({
        vt: x.vt,
        ten: x.ten,
        dvt: x.dvt,
        dh: x.dh,
        sl: x.sl,
        tien: x.tien,
        gia: KT.rnd(x.gia),
        dm: KT.rnd(x.dm),
      }));
    if (rows.length) rows.push({ vt: '', ten: 'TỔNG CỘNG', tien: rows.reduce((s, x) => s + x.tien, 0), _cls: 'tot' });
    return {
      form: '',
      title: 'BẢNG TÍNH GIÁ THÀNH THÀNH PHẨM NHẬP KHO',
      sub: 'Chi phí ở 154 chia theo chi phí nguyên liệu định mức của số lượng nhập kho',
      period: { from: ym + '-01', to: D.eom(ym) },
      cols: [
        { k: 'vt', t: 'Mã' },
        { k: 'ten', t: 'Thành phẩm', w: 200 },
        { k: 'dvt', t: 'ĐVT' },
        { k: 'dh', t: 'Đơn' },
        n('sl', 'Số lượng'),
        n('tien', 'Giá thành'),
        n('gia', 'Giá thành đơn vị'),
        n('dm', 'Nguyên liệu định mức'),
      ],
      rows,
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
