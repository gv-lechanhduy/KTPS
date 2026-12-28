// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== NGHIỆP VỤ: nhận ra thứ đã khai ở chỗ này mà chỗ khác cũng có =====
   Khai tay rồi mới dán Sổ PS, hay dán Sổ PS rồi mới khai, đều qua cùng một bộ so này.
   KT.trung.khop(a, b)   hai hồ sơ có phải một người, một công ty không: 2 chắc, 1 có thể, 0 không
   KT.trung.tim(x, kho)  hồ sơ đã có khớp với x
   KT.trung.ds()         mọi chỗ trùng còn lại: { key, ma, chac, t, vi, chon: [[mã, nhãn]], def, lam(mã), l: [id dòng], dk: [vị trí] }
   KT.trung.tuLoc()      xử lý hết các chỗ chắc chắn trùng, trả về lời kể từng chỗ
   Chỗ chắc: gộp ngay, hoàn tác được. Chỗ chưa chắc: chỉ đề xuất, người dùng chọn; chọn “giữ nguyên” thì không hỏi lại. */
(function (G) {
  'use strict';
  const KT = G.KT,
    D = KT.d,
    S = () => KT.S,
    f = KT.f,
    num = KT.num,
    rnd = KT.rnd,
    nz = KT.imp.norm,
    DK = KT.dk,
    TR = (KT.trung = {});
  const ngay = l => D.parse(l.ng) || '',
    khoa = l => !!S().lockedUntil && ngay(l) && ngay(l) <= S().lockedUntil,
    trong = v => v == null || v === '' || v === 0 || v === false || (Array.isArray(v) && !v.length),
    so = v => String(v || '').replace(/\D/g, ''),
    dauNam = () => S().company.fyStart || '2026-01-01';
  /** điều đã trả lời ở luồng khai báo: { kieu, khong: {}, giu: {}, loc: [] } */
  TR.nho = () => (S().company.khai = S().company.khai || {});
  const giu = () => TR.nho().giu || {};

  /* ================= 1. SO TÊN, SO HỒ SƠ ================= */
  const TAT = [
    [/ (cty|cong ti) /g, ' cong ty '],
    [/ (ctcp|ctycp) /g, ' cong ty co phan '],
    [/ tnhh /g, ' trach nhiem huu han '],
    [/ mtv /g, ' mot thanh vien '],
    [/ cp /g, ' co phan '],
    [/ dntn /g, ' doanh nghiep tu nhan '],
    [/ hkd /g, ' ho kinh doanh '],
    [/ tm /g, ' thuong mai '],
    [/ dv /g, ' dich vu '],
    [/ sx /g, ' san xuat '],
    [/ xd /g, ' xay dung '],
    [/ xnk /g, ' xuat nhap khau '],
    [/ vn /g, ' viet nam '],
  ];
  const LOAI = [
      ['cp', / co phan /],
      ['tnhh', / trach nhiem huu han /],
      ['dntn', / doanh nghiep tu nhan /],
      ['hkd', / ho kinh doanh /],
    ],
    BO = / (cong ty|trach nhiem huu han|mot thanh vien|hai thanh vien tro len|co phan|doanh nghiep tu nhan|ho kinh doanh|va) /g;
  /** tên đã bỏ dấu, viết đủ chữ tắt: { goc: phần tên riêng, loai: loại hình công ty nếu có ghi } */
  TR.ten = t => {
    let s = ' ' + nz(t).replace(/[^a-z0-9]+/g, ' ') + ' ';
    TAT.forEach(([a, b]) => (s = s.replace(a, b)));
    const l = LOAI.find(x => x[1].test(s));
    for (let i = 0; i < 4; i++) s = s.replace(BO, ' ');
    return { goc: s.replace(/ +/g, ' ').trim(), loai: l ? l[0] : '' };
  };
  const DINH_DANH = ['mst', 'cccd', 'soBHXH'];
  TR.khop = (a, b) => {
    const co = DINH_DANH.filter(k => so(a[k]).length >= 9 && so(b[k]).length >= 9);
    if (co.some(k => so(a[k]) === so(b[k]))) return 2;
    if (co.length) return 0;
    const x = TR.ten(a.name),
      y = TR.ten(b.name);
    if (!x.goc || x.goc !== y.goc || (x.goc.length < 3 && nz(a.name) !== nz(b.name))) return 0;
    if (x.loai && y.loai) return x.loai === y.loai ? 2 : 0;
    if (x.loai || y.loai) return 1;
    /* tên người: chỉ chắc khi một bên chưa có gì ngoài cái tên */
    const rong = p => DINH_DANH.concat('ngaySinh', 'luongCB', 'phone', 'address').every(k => trong(p[k]));
    return rong(a) || rong(b) ? 2 : 1;
  };
  TR.tim = (x, kho) => {
    let r = null;
    for (const p of kho) {
      const k = p === x || p.tapThe ? 0 : TR.khop(x, p);
      if (k === 2) return p;
      if (k === 1 && !r) r = p;
    }
    return r;
  };

  /* ================= 2. GỘP HAI HỒ SƠ ================= */
  const KHO = { nv: 'employees', dt: 'partners', vt: 'items', ts: 'assets' };
  /** đổi mã cũ thành mã mới ở mọi giá trị, mọi khóa có mã đó */
  const thay = (o, cu, moi) => {
    if (Array.isArray(o)) {
      o.forEach((x, i) => {
        if (x === cu) o[i] = moi;
        else if (x && typeof x === 'object') thay(x, cu, moi);
      });
      return;
    }
    Object.keys(o).forEach(k => {
      let v = o[k];
      if (v === cu) v = o[k] = moi;
      else if (v && typeof v === 'object') thay(v, cu, moi);
      if (!k.split('|').includes(cu)) return;
      const m = k
        .split('|')
        .map(x => (x === cu ? moi : x))
        .join('|');
      if (o[m] === undefined) o[m] = v;
      delete o[k];
    });
  };
  const NOI_KHAC = ['orders', 'payroll', 'dinhMuc', 'soql', 'ls', 'pos'];
  TR.doiMa = (cu, moi, loai) => {
    const o = { vt: ['vt'], ts: ['ts'] }[loai] || ['dt', 'dn', 'dc'];
    let n = 0;
    S()
      .journal.concat(S().opening)
      .forEach(l =>
        o.forEach(k => {
          if (l[k] === cu) {
            l[k] = moi;
            n++;
          }
        }),
      );
    NOI_KHAC.forEach(k => S()[k] && thay(S()[k], cu, moi));
    if (S().company.ungTruoc) thay(S().company.ungTruoc, cu, moi);
    return n;
  };
  /** gộp hồ sơ bo vào hồ sơ g: ô nào của g còn trống thì lấy của bo, mọi chỗ dùng mã bo chuyển sang mã g */
  TR.gop = (loai, g, bo, loaiBo) => {
    Object.keys(bo).forEach(k => {
      if (k !== 'code' && k !== 'type' && trong(g[k]) && !trong(bo[k])) g[k] = bo[k];
    });
    const k = KHO[loaiBo || loai];
    S()[k] = S()[k].filter(x => x !== bo);
    return bo.code ? TR.doiMa(bo.code, g.code, loai) : 0;
  };
  /** hồ sơ nên giữ: đủ thông tin hơn; bằng nhau thì hồ sơ có trước */
  const nhieu = p => Object.keys(p).filter(k => !trong(p[k])).length,
    chonGiu = (a, b) => (nhieu(b) > nhieu(a) ? [b, a] : [a, b]);

  /* ================= 3. TÌM CHỖ TRÙNG ================= */
  const GIU_NGUYEN = ['giu', 'Giữ nguyên cả hai'];
  const tenLoai = { nv: 'Nhân viên', dt: 'Đối tượng', vt: 'Mặt hàng', ts: 'Tài sản' };
  /** các cặp trùng trong một danh mục, dò theo khóa nên danh mục lớn vẫn nhanh */
  const capTrung = kho => {
    const m = new Map(),
      ra = [],
      da = new Set();
    kho.forEach(p => {
      if (p.tapThe) return;
      const ks = DINH_DANH.map(k => so(p[k]).length >= 9 && k + so(p[k])).concat('t' + TR.ten(p.name).goc);
      ks.filter(k => k && k.length > 1).forEach(k => (m.get(k) || m.set(k, []).get(k)).push(p));
    });
    m.forEach(L => {
      for (let i = 1; i < L.length && i < 20; i++) {
        const a = L[0],
          b = L[i],
          k = [a.code, b.code].sort().join('~');
        if (a === b || da.has(k)) continue;
        const d = TR.khop(a, b);
        if (!d) continue;
        da.add(k);
        ra.push([a, b, d]);
      }
    });
    return ra;
  };
  const chungThangLuong = (a, b) => Object.values(S().payroll || {}).some(p => p.rows && p.rows[a.code] && p.rows[b.code]);
  const danhMuc = add => {
    const cap = (loai, a, b, d, vi) => {
      const [g, bo] = chonGiu(a, b);
      add({
        key: loai + '|' + [a.code, b.code].sort().join('~'),
        ma: 'N01',
        chac: d === 2,
        t: tenLoai[loai] + ' ' + bo.code + ' ' + (bo.name || '') + ' trùng với ' + g.code + ' ' + (g.name || '') + '.',
        vi: vi || 'Gộp lại thì công nợ, lương của một người không bị chia hai nơi. Ô nào còn trống lấy từ hồ sơ kia.',
        chon: [['gop', 'Gộp vào ' + g.code], ['nguoc', 'Gộp vào ' + bo.code], GIU_NGUYEN],
        def: 'gop',
        lam: k => (k === 'nguoc' ? TR.gop(loai, bo, g) : TR.gop(loai, g, bo)),
        ho: [
          [loai, a],
          [loai, b],
        ],
      });
    };
    capTrung(S().employees).forEach(([a, b, d]) => cap('nv', a, b, d === 2 && !chungThangLuong(a, b) ? 2 : 1));
    capTrung(S().partners).forEach(([a, b, d]) => {
      const khac = a.type !== b.type && a.type !== 'KHAC' && b.type !== 'KHAC';
      if (!khac) cap('dt', a, b, d); // vừa mua vừa bán với một công ty thì hai mã là đúng
    });
    /* đối tượng tạo lúc nhập Sổ PS, sau đó người này được khai là nhân viên */
    S()
      .partners.filter(p => p.type === 'KHAC' && p.name)
      .forEach(p => {
        const e = TR.tim(p, S().employees);
        if (!e || TR.khop(p, e) !== 2) return;
        add({
          key: 'nvdt|' + p.code + '~' + e.code,
          ma: 'N01',
          chac: true,
          t: 'Đối tượng ' + p.code + ' ' + p.name + ' chính là nhân viên ' + e.code + '.',
          vi: 'Chuyển mọi dòng của ' + p.code + ' sang ' + e.code + '.',
          chon: [['gop', 'Gộp vào ' + e.code], GIU_NGUYEN],
          def: 'gop',
          lam: () => TR.gop('nv', e, p, 'dt'),
          ho: [
            ['nv', e],
            ['dt', p],
          ],
        });
      });
    const hang = new Map(),
      dung = new Set(
        S()
          .journal.concat(S().opening)
          .map(l => l.vt),
      );
    S().items.forEach(x => {
      const k = nz(x.name) + '|' + nz(x.unit);
      if (!nz(x.name)) return;
      const a = hang.get(k);
      if (!a) return hang.set(k, x);
      cap(
        'vt',
        a,
        x,
        !dung.has(a.code) || !dung.has(x.code) ? 2 : 1,
        'Cùng tên, cùng đơn vị tính. Để hai mã thì tồn kho và giá vốn bị chia đôi.',
      );
    });
    /* Sổ PS ghi thẳng tên hoặc mã số thuế ở cột đối tượng, danh mục thì đã có người đó */
    const biet = new Set(
        S()
          .partners.concat(S().employees)
          .map(p => p.code),
      ),
      la = new Map();
    S().journal.forEach(l => {
      if (l.tag || khoa(l)) return;
      ['dt', 'dn', 'dc'].forEach(k => {
        if (l[k] && !biet.has(l[k])) (la.get(l[k]) || la.set(l[k], []).get(l[k])).push(l);
      });
    });
    la.forEach((L, chu) => {
      const x = so(chu).length >= 9 && !/[a-z]/i.test(chu) ? { mst: chu, cccd: chu } : { name: chu },
        p = TR.tim(x, S().partners.concat(S().employees));
      if (!p) return;
      add({
        key: 'ma|' + chu,
        ma: 'N01',
        chac: TR.khop(x, p) === 2,
        t: L.length + ' dòng Sổ PS ghi đối tượng “' + chu + '”, danh mục đã có ' + p.code + ' ' + p.name + '.',
        vi: 'Đổi thành mã ' + p.code + ' để vào đúng sổ chi tiết.',
        chon: [['gop', 'Đổi thành ' + p.code], GIU_NGUYEN],
        def: 'gop',
        lam: () => TR.doiMa(chu, p.code, 'dt'),
        l: L.map(l => l.id),
      });
    });
  };

  /* ---- số dư đầu kỳ ---- */
  const net = o => num(o.no) - num(o.co),
    ten = tk => tk + ' ' + KT.acc.name(tk),
    cuaAi = o => {
      const p =
        o.dt &&
        S()
          .partners.concat(S().employees)
          .find(q => q.code === o.dt);
      return o.vt ? ' mặt hàng ' + o.vt : o.dt ? ' của ' + (p ? p.name : o.dt) : '';
    },
    ben = v => (v < 0 ? 'Có ' : 'Nợ ') + f(Math.abs(v)),
    bo = o => (S().opening = S().opening.filter(x => x !== o));
  const datDu = (o, v) => {
    o.no = v > 0 ? rnd(v) : 0;
    o.co = v < 0 ? rnd(-v) : 0;
    delete o.auto;
  };
  /** cộng v (Nợ dương, Có âm) vào số dư đầu kỳ của tài khoản tk, đối tượng dt */
  TR.congDau = (tk, dt, v) => {
    let o = S().opening.find(x => String(x.tk) === tk && (x.dt || '') === (dt || '') && !x.vt && !x.auto);
    if (!o) S().opening.push((o = { tk, dt: dt || '', vt: '', sl: '', no: 0, co: 0 }));
    datDu(o, net(o) + v);
  };
  const dauKy = add => {
    const O = S().opening.filter(o => Math.abs(net(o)) > 0.5),
      vt = o => S().opening.indexOf(o),
      m = new Map();
    O.forEach(o => {
      const k = [o.tk, o.dt || '', o.vt || ''].join('|'),
        a = m.get(k);
      if (!a) return m.set(k, o);
      const bang = Math.abs(net(a) - net(o)) < 1;
      add({
        key: 'dk2|' + k + '|' + net(a) + '|' + net(o),
        ma: 'N02',
        chac: bang,
        t: 'Số dư đầu kỳ ' + ten(o.tk) + cuaAi(o) + ' khai hai lần: ' + ben(net(a)) + ' và ' + ben(net(o)) + '.',
        vi: bang ? 'Hai dòng giống hệt nhau, chỉ giữ một.' : 'Chọn số đúng theo sổ năm trước.',
        chon: [
          ['truoc', 'Giữ ' + ben(net(a))],
          ['sau', 'Giữ ' + ben(net(o))],
          ['cong', 'Cộng lại, là hai khoản khác nhau'],
        ],
        def: bang ? 'truoc' : 'sau',
        lam: k => {
          if (k === 'cong') datDu(a, net(a) + net(o));
          if (k === 'sau') datDu(a, net(o));
          bo(o);
        },
        dk: [vt(a), vt(o)],
      });
    });
    /* dòng tổng nằm cạnh các dòng chi tiết của chính nó */
    O.filter(o => !o.dt && !o.vt).forEach(o => {
      const C = O.filter(x => x !== o && String(x.tk).startsWith(o.tk) && (x.tk !== o.tk || x.dt || x.vt));
      if (!C.length) return;
      const tong = rnd(C.reduce((s, x) => s + net(x), 0)),
        con = rnd(net(o) - tong),
        bang = Math.abs(con) < 1;
      if (Math.abs(net(o)) < Math.abs(tong) - 1 || net(o) * tong < 0) return; // nhỏ hơn phần chi tiết thì là phần chưa rõ của ai, không phải dòng tổng
      if (!bang && !KT.acc.flag(o.tk, 'p') && !KT.acc.flag(o.tk, 'i') && !C.some(x => x.tk !== o.tk)) return;
      add({
        key: 'dkt|' + o.tk + '|' + net(o) + '|' + tong,
        ma: 'N02',
        chac: bang,
        t: 'Số dư đầu kỳ ' + ten(o.tk) + ' có dòng tổng ' + ben(net(o)) + ' và ' + C.length + ' dòng chi tiết cộng lại ' + ben(tong) + '.',
        vi: bang
          ? 'Dòng tổng đúng bằng các dòng chi tiết, để cả hai là tính hai lần.'
          : 'Nếu dòng tổng đã gồm các dòng chi tiết thì đang tính hai lần.',
        chon: [
          ['bo', 'Bỏ dòng tổng, theo chi tiết ' + ben(tong)],
          ['con', 'Tổng ' + ben(net(o)) + ' là đúng, phần chưa rõ của ai là ' + ben(con)],
          ['giu', 'Là khoản riêng, giữ cả hai'],
        ],
        def: 'bo',
        lam: k => {
          if (k !== 'con') return bo(o);
          datDu(o, con);
          TR.nho().giu = Object.assign({}, giu(), { ['dkt|' + o.tk + '|' + con + '|' + tong]: 1 });
        },
        dk: [vt(o)].concat(C.map(vt)),
      });
    });
    /* bút toán đủ hai vế trong Sổ PS nhưng thật ra là số dư đầu kỳ */
    const fy = dauNam(),
      bang14 = a => /^[1-4]/.test(a || ''),
      du = (tk, dt) => rnd(O.filter(o => String(o.tk).startsWith(tk) && (!dt || (o.dt || '') === dt)).reduce((s, o) => s + net(o), 0));
    S().journal.forEach(l => {
      if (l.tag || l.phatSinh || !(num(l.st) > 0) || khoa(l) || !DK.laDauKy(l.dg)) return;
      if (!ngay(l) || ngay(l) > fy || !bang14(l.no) || !bang14(l.co) || (/^421/.test(l.no) && /^421/.test(l.co))) return;
      const v = num(l.st),
        a = du(l.no, l.dn || ''),
        b = du(l.co, l.dc || ''),
        co = Math.abs(a - v) < 1 && Math.abs(b + v) < 1;
      add({
        key: 'mo|' + l.id,
        ma: 'N03',
        chac: co,
        t: 'Dòng ' + (l.ct || '') + ' “' + String(l.dg).slice(0, 60) + '” ' + f(v) + ' là số dư đầu kỳ nhưng đang nằm trong Sổ PS.',
        vi: co
          ? 'Số dư đầu kỳ đã khai đúng số này, bỏ dòng trong Sổ PS để không tính hai lần.'
          : a || b
            ? 'Số dư đầu kỳ đang khai: ' + l.no + ' ' + ben(a) + ', ' + l.co + ' ' + ben(b) + '.'
            : 'Chuyển sang số dư đầu kỳ thì phát sinh trong năm và bảng lưu chuyển tiền mới đúng.',
        chon: [
          ['chuyen', 'Chuyển thành số dư đầu kỳ'],
          ['bo', 'Đã khai rồi, bỏ dòng này'],
          ['giu', 'Là phát sinh thật trong năm'],
        ],
        def: co || a || b ? 'bo' : 'chuyen',
        lam: k => {
          S().journal = S().journal.filter(x => x !== l);
          if (k !== 'chuyen') return;
          TR.congDau(DK.tk(l.no), l.dn || (KT.acc.flag(l.no, 'p') ? l.dt : ''), v);
          TR.congDau(DK.tk(l.co), l.dc || (KT.acc.flag(l.co, 'p') ? l.dt : ''), -v);
        },
        l: [l.id],
      });
    });
    vonVaTaiSan(add, O, vt, fy);
  };
  /** so từng số dư đầu kỳ của bảng dán với số đã khai: [{ key, tk, dt, v, cu, tt: 'trung'|'khac'|'moi'|'tong' }] */
  TR.soDK = (op, r) => {
    const M = DK.gom(op, r),
      O = S().opening.filter(o => !o.vt && Math.abs(net(o)) > 0.5),
      cua = (tk, dt) => rnd(O.filter(o => o.tk === tk && (o.dt || '') === dt).reduce((s, o) => s + net(o), 0));
    return [...M].map(([key, x]) => {
      const cu = cua(x.tk, x.dt),
        chung = x.dt ? cua(x.tk, '') : 0,
        nhom = x.dt ? rnd([...M.values()].filter(y => y.tk === x.tk && y.dt).reduce((s, y) => s + y.v, 0)) : 0;
      return Object.assign({ key, cu: cu || chung }, x, {
        v: rnd(x.v),
        tt: cu ? (Math.abs(cu - x.v) < 1 ? 'trung' : 'khac') : chung && Math.abs(chung - nhom) < 1 ? 'tong' : 'moi',
      });
    });
  };
  /* ---- vốn góp, tài sản: đã khai có từ đầu kỳ mà Sổ PS cũng ghi trong năm ---- */
  const vonVaTaiSan = (add, O, vt, fy) => {
    const dung = new Set(),
      hanGop = D.addDays(fy, 120);
    O.filter(o => /^411/.test(o.tk) && net(o) < 0).forEach(o => {
      const l = S().journal.find(
        x =>
          !x.tag &&
          !dung.has(x.id) &&
          !x.phatSinh &&
          /^411/.test(x.co || '') &&
          /^11/.test(x.no || '') &&
          ngay(x) >= fy &&
          ngay(x) <= hanGop &&
          Math.abs(num(x.st) + net(o)) < 1 &&
          (!o.dt || !(x.dc || x.dt) || [x.dc, x.dt].includes(o.dt)),
      );
      if (!l) return;
      dung.add(l.id);
      const v = -net(o),
        moi = (D.parse(S().company.ngayDangKy) || '') >= fy;
      add({
        key: 'von|' + l.id + '|' + v,
        ma: 'N04',
        t: 'Vốn góp ' + f(v) + ' vừa có ở số dư đầu kỳ, vừa có ở Sổ PS ngày ' + D.fmt(ngay(l)) + ' (' + (l.ct || 'chưa có số') + ').',
        vi: 'Cùng một lần góp thì chỉ ghi một nơi: góp trước ' + D.fmt(fy) + ' là số dư đầu kỳ, góp từ ngày đó là phát sinh.',
        chon: [
          ['nam', 'Góp trong năm, bỏ khỏi số dư đầu kỳ'],
          ['truoc', 'Góp từ năm trước, bỏ dòng trong Sổ PS'],
          ['giu', 'Là hai lần góp khác nhau'],
        ],
        def: moi ? 'nam' : 'truoc',
        lam: k => {
          if (k === 'truoc') {
            S().journal = S().journal.filter(x => x !== l);
            return;
          }
          bo(o);
          const t = S().opening.find(x => /^11/.test(x.tk) && net(x) >= v - 0.5 && x.tk.slice(0, 3) === l.no.slice(0, 3));
          if (t) datDu(t, net(t) - v);
        },
        l: [l.id],
        dk: [vt(o)],
      });
    });
    S()
      .assets.filter(a => a.batDau && a.batDau < fy && !a.ct && num(a.nguyenGia))
      .forEach(a => {
        const l = S().journal.find(
          x =>
            !x.tag &&
            !x.phatSinh &&
            /^21[123]/.test(x.no || '') &&
            !/^21|^24/.test(x.co || '') &&
            Math.abs(num(x.st) - num(a.nguyenGia)) < 1 &&
            ngay(x) >= fy &&
            (!x.ts || x.ts === a.code),
        );
        if (!l) return;
        add({
          key: 'ts|' + a.code + '|' + l.id,
          ma: 'N04',
          t:
            'Tài sản ' +
            a.code +
            ' ' +
            a.name +
            ' khai đưa vào dùng ' +
            D.fmt(a.batDau) +
            ', nhưng Sổ PS ghi mua ngày ' +
            D.fmt(ngay(l)) +
            ' đúng ' +
            f(num(l.st)) +
            '.',
          vi: 'Mua trong năm thì không có ở số dư đầu kỳ và khấu hao tính từ tháng sau ngày mua.',
          chon: [
            ['nam', 'Mua trong năm, sửa ngày dùng theo Sổ PS'],
            ['giu', 'Là hai tài sản khác nhau'],
          ],
          def: 'nam',
          lam: () => {
            a.batDau = ngay(l);
            a.ct = l.ct;
            l.ts = a.code;
          },
          l: [l.id],
          ho: [['ts', a]],
        });
      });
  };

  /* ---- tài khoản ngân hàng ---- */
  /** các tài khoản tiền gửi chi tiết đã khai */
  TR.nganHang = () => S().accounts.filter(a => /^112\d/.test(a.code) && a.nh && !KT.acc.hasChildren(a.code));
  const nganHang = add => {
    const m = new Map();
    TR.nganHang().forEach(a => {
      const k = so(a.stk);
      if (k.length < 6) return;
      const b = m.get(k);
      if (!b) return m.set(k, a);
      add({
        key: 'nh|' + b.code + '~' + a.code,
        ma: 'N05',
        chac: true,
        t: 'Tài khoản ngân hàng ' + a.stk + ' khai hai lần, ở TK ' + b.code + ' và ' + a.code + '.',
        vi: 'Gộp về ' + b.code + '.',
        chon: [['gop', 'Gộp về ' + b.code], GIU_NGUYEN],
        def: 'gop',
        lam: () => {
          TR.doiTK(a.code, b.code);
          S().accounts = S().accounts.filter(x => x !== a);
        },
      });
    });
    const con = TR.nganHang().filter(a => a.code.length > 4),
      me = con.length ? con[0].code.slice(0, 4) : '';
    if (me && !S().accounts.some(a => a.code === me && a.nh)) {
      const L = S().journal.filter(l => !l.tag && (l.no === me || l.co === me) && !khoa(l)),
        coDau = S().opening.some(o => o.tk === me && Math.abs(net(o)) > 0.5);
      if (L.length || coDau)
        add({
          key: 'nhm|' + me + '|' + con.map(a => a.code).join('~'),
          ma: 'N05',
          chac: con.length === 1,
          t:
            [L.length && L.length + ' dòng Sổ PS', coDau && 'số dư đầu kỳ'].filter(Boolean).join(' và ') +
            ' ghi chung ' +
            me +
            ', trong khi đã khai ' +
            con.length +
            ' tài khoản ngân hàng.',
          vi: 'Chọn ngân hàng của các dòng này thì số dư từng ngân hàng mới khớp sao kê.',
          chon: con.map(a => [a.code, a.code + ' ' + a.nh]).concat([GIU_NGUYEN]),
          def: con[0].code,
          lam: k => TR.doiTK(me, k),
          l: L.slice(0, 40).map(l => l.id),
        });
    }
    const da = new Set();
    KT.ls
      .dl()
      .sp.slice()
      .sort((a, b) => (a.from < b.from ? -1 : 1))
      .forEach(s => {
        if (s.open == null || da.has(s.tk) || String(s.from).slice(0, 7) !== dauNam().slice(0, 7)) return;
        da.add(s.tk);
        const o = S().opening.filter(x => String(x.tk).startsWith(s.tk)),
          v = rnd(o.reduce((t, x) => t + net(x), 0));
        if (!o.length || Math.abs(v - num(s.open)) < 1) return;
        add({
          key: 'sp|' + s.tk + '|' + v + '|' + s.open,
          ma: 'N05',
          t: 'Tiền gửi ' + s.tk + ' đầu kỳ đang khai ' + f(v) + ', sao kê ' + (s.ten || '') + ' bắt đầu với ' + f(num(s.open)) + '.',
          vi: 'Sao kê do ngân hàng cấp nên thường là số đúng.',
          chon: [
            ['sp', 'Lấy theo sao kê ' + f(num(s.open))],
            ['giu', 'Giữ số đã khai ' + f(v)],
          ],
          def: 'sp',
          lam: () => {
            const g = o[0];
            o.slice(1).forEach(bo);
            datDu(g, num(s.open));
          },
          dk: o.map(x => S().opening.indexOf(x)),
        });
      });
  };
  TR.doiTK = (cu, moi) => {
    S().journal.forEach(l => {
      if (khoa(l)) return;
      if (l.no === cu) l.no = moi;
      if (l.co === cu) l.co = moi;
    });
    S().opening.forEach(o => {
      if (o.tk === cu) o.tk = moi;
    });
    KT.ls.dl().sp.forEach(s => {
      if (s.tk === cu) s.tk = moi;
    });
  };

  /* ================= 4. KẾT QUẢ, XỬ LÝ ================= */
  TR.ds = KT.nho(() => {
    const ra = [],
      add = x => {
        if (!giu()[x.key]) ra.push(Object.assign({ chac: false, l: [], dk: [], ho: [] }, x));
      };
    [danhMuc, dauKy, nganHang].forEach(g => {
      try {
        g(add);
      } catch (e) {
        console.error('trung', e);
      }
    });
    return ra;
  });
  /** xử lý một chỗ theo lựa chọn k; 'giu' thì chỉ nhớ để không hỏi lại */
  TR.lam = (key, k) => {
    const x = TR.ds().find(q => q.key === key);
    if (!x) return '';
    k = k || x.def;
    if (k === 'giu') {
      const n = TR.nho();
      n.giu = Object.assign({}, n.giu, { [key]: 1 });
    } else x.lam(k);
    KT.touch(true);
    return x.t;
  };
  /** gộp hết các chỗ chắc chắn trùng. Gọi trong KT.motBuoc để hoàn tác một lần */
  TR.tuLoc = () => {
    const ke = [];
    for (let i = 0; i < 200; i++) {
      const x = TR.ds().find(q => q.chac);
      if (!x) break;
      x.lam(x.def);
      KT.touch(true);
      ke.push(x.t);
    }
    if (ke.length) {
      const n = TR.nho();
      n.loc = ke
        .map(t => ({ t, ng: D.today() }))
        .concat(n.loc || [])
        .slice(0, 40);
      KT.logAct('Tự lọc ' + ke.length + ' chỗ trùng: ' + ke.slice(0, 3).join(' '), ke.length, true);
    }
    return ke;
  };

  /* ================= 5. BÁO Ở KIỂM TRA DỮ LIỆU ================= */
  KT.soat.push(out =>
    TR.ds().forEach(x => {
      const l = x.l.length ? KT.mucLuc().id.get(x.l[0]) : null;
      out.push({
        sev: 'warn',
        code: x.ma,
        group: 'Khai trùng',
        msg: x.t,
        fix: x.vi,
        id: l ? l.id : '',
        ct: l ? l.ct || '' : '',
        date: l ? ngay(l) : '',
        go: 'khai',
        trung: x.key,
      });
    }),
  );
  KT.fix.propose.boc((tiep, i) => {
    const x = i.trung && TR.ds().find(q => q.key === i.trung);
    if (!x) return tiep(i);
    return {
      key: 'N|' + x.key,
      desc: x.vi,
      tay: x.chac ? 0 : 1,
      fields: [{ k: 'cach', label: 'Cách xử lý', ty: 'sel', opts: x.chon, value: x.def }],
      apply: v => {
        TR.lam(x.key, v.cach);
        return '';
      },
    };
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
