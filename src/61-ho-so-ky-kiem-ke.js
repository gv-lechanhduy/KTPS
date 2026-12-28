// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== NGHIỆP VỤ: số dư đầu kỳ, người ký, giấy tờ chứng minh, chấm công, kiểm kê, kiểm soát · tên dùng riêng có đuôi 26 =====
   Chỉ tính toán và dựng dữ liệu, không có giao diện.
   KT.dk  số dư đầu kỳ: nhận ra trong bảng dán, soát, đề xuất phần còn thiếu
   KT.ky  ai ký chứng từ, một người được kiêm những gì
   KT.gt  giấy tờ chứng minh từng dòng, phần chi phí và thuế có thể bị loại
   KT.cc  chấm công, làm thêm giờ, phép, ngày lễ, tháng không đóng bảo hiểm
   KT.kk  kiểm kê định kỳ và bút toán chênh lệch
   KT.ks  kiểm soát nội bộ, hồ sơ cần có khi cơ quan thuế, bảo hiểm, kiểm toán làm việc */
(function (G) {
  'use strict';
  const KT = G.KT,
    D = KT.d,
    H = KT.hr,
    A = KT.auto,
    S = () => KT.S,
    f = KT.f,
    num = KT.num,
    rnd = KT.rnd,
    nz = KT.imp.norm;
  const co = () => S().company,
    kho = () => KT.ls.dl();
  const coTk = (a, b) => (KT.acc.has(a) ? a : b);
  const daySo = s => D.fmt(s);

  /* ================= 1. SỐ DƯ ĐẦU KỲ ================= */
  const DK = (KT.dk = {});
  const CHU_DAU_KY = /(^| )((dau|day) (ky|ki|nam)|so du (dau|mang sang|nam truoc)|mang sang|ton dau)( |$)/;
  DK.laDauKy = dg => CHU_DAU_KY.test(nz(dg));
  const benCua = o => {
    const no = /^[1-4]\d/.test(o.no || ''),
      c = /^[1-4]\d/.test(o.co || '');
    return no && !o.co ? 'no' : c && !o.no ? 'co' : '';
  };
  /** Chép từ tin nhắn, từ web: dòng đầu hay mất các ô trống phía trước, cả bảng có thể nằm trong ngoặc kép.
    Bỏ ngoặc bao ngoài, rồi thêm lại ô trống cho dòng đầu thẳng cột với các dòng dưới (số tiền luôn ở cột cuối) */
  DK.lanh = t => {
    t = String(t || '');
    const q = /^\s*["“]([\s\S]*?)["”]?\s*$/.exec(t);
    if (q && t.includes('\n') && !/^[^\t\n]*["”][\t\n]/.test(q[1])) t = q[1];
    const L = t.replace(/\r/g, '').replace(/^\n+/, '').split('\n'),
      c = L[0].split('\t'),
      n = Math.max(
        0,
        ...L.slice(1, 40)
          .filter(x => x.trim())
          .map(x => x.split('\t').length),
      ),
      la = /^\d{3,5}$/;
    if (
      c.length > 1 &&
      c.length < n &&
      num(c[c.length - 1]) > 0 &&
      c.slice(0, -1).filter(x => la.test(x.trim())).length === 1 &&
      !D.parse(c[0].trim())
    )
      L[0] = '\t'.repeat(n - c.length) + L[0];
    return L.join('\n');
  };
  /** Bảng đã định khoản mà trước đó bị đọc như sao kê: tìm các dòng “Từ sổ phụ” trùng ngày, số tiền, diễn giải với bảng này.
    Chỉ coi là ghi nhầm khi đa số dòng sổ phụ trong sổ đều nằm trong bảng; sao kê thật thì để nguyên */
  const khoaDong = l => [D.parse(l.ng) || '', rnd(num(l.st)), nz(l.dg)].join('|');
  DK.nham = ps => {
    const dem = new Map(),
      rs = { so: [], cho: [] };
    ps.forEach(o => {
      if (!o._open) {
        const k = khoaDong(o);
        dem.set(k, (dem.get(k) || 0) + 1);
      }
    });
    const lay = L =>
        L.filter(l => {
          const k = khoaDong(l),
            n = dem.get(k) || 0;
          if (n) dem.set(k, n - 1);
          return n > 0;
        }),
      sp = S().journal.filter(l => l.nth === 'Từ sổ phụ'),
      bank = kho().bank;
    if (!sp.length && !bank.length) return rs;
    const a = lay(sp),
      b = lay(bank);
    return a.length + b.length >= Math.max(3, (sp.length + bank.length) * 0.6) ? { so: a, cho: b } : rs;
  };
  /** gỡ các dòng ghi nhầm; đầu kỳ nhập lần đó cũng thay bằng đầu kỳ của bảng nếu bảng có đủ và cân */
  DK.goNham = (ps, op) => {
    const x = DK.nham(ps),
      n = x.so.length + x.cho.length;
    if (!n) return 0;
    const bo = new Set(x.so),
      o = kho(),
      ng = x.so.concat(x.cho).map(l => D.parse(l.ng)),
      tu = ng.reduce((p, q) => (p < q ? p : q)),
      den = ng.reduce((p, q) => (p > q ? p : q));
    S().journal = S().journal.filter(l => !bo.has(l));
    x.cho.forEach(l => o.bank.splice(o.bank.indexOf(l), 1));
    o.sp = o.sp.filter(s => !(s.from === tu && s.to === den));
    if (op.length > 1 && Math.abs(DK.lech(DK.tuDan(op))) < 0.5) S().opening = [];
    KT.logAct('Gỡ dòng ghi nhầm do đọc bảng định khoản như sổ phụ', n, true);
    return n;
  };
  {
    const g = KT.imp.markDupPS;
    KT.imp.markDupPS = list => {
      const x = new Set(DK.nham(list).so);
      if (!x.size) return g(list);
      const J = S().journal;
      S().journal = J.filter(l => !x.has(l));
      try {
        return g(list);
      } finally {
        S().journal = J;
      }
    };
  }
  /** Chuyển các dòng chỉ có một tài khoản và là số dư đầu kỳ thành dòng _open, kể cả khi có ghi ngày.
    Nhận khi diễn giải nói là đầu kỳ, hoặc khi mọi dòng của ngày đầu năm đều chỉ có một tài khoản. */
  DK.tach = ls => DK.chinh(DK.nhan(ls));
  /** Diễn giải nói “phải trả”, “còn nợ” mà số nằm bên Nợ thì chuyển sang bên Có; lợi nhuận đổi bên theo cho cân.
    Dòng đã chuyển giữ bản gốc ở _goc để người dùng trả lại được */
  const NOI_NO = /(^| )(phai tra|con no (luong|tien|ncc|nha cung cap)|no luong|luong con no|chua tra|vay|von (chu|gop|dau tu))/,
    NOI_THU = /(^| )(phai thu|khach (con )?no|ton (quy|kho|dau)|tien (mat|gui))/;
  DK.chinh = ls => {
    const op = ls.filter(o => o._open),
      doi = o => Object.assign({}, o, { side: o.side === 'no' ? 'co' : 'no', _goc: o.side }),
      lech = L => rnd(L.reduce((s, o) => s + (o.side === 'no' ? 1 : -1) * num(o.st), 0));
    const sai = op.filter(o => {
      const t = nz(o.dg);
      return o.side === 'no'
        ? /^(33|34|41)/.test(o.tk) && NOI_NO.test(t) && !/tra (thua|du|truoc)|ung truoc/.test(t)
        : /^(11|131|15)/.test(o.tk) && NOI_THU.test(t);
    });
    if (!sai.length) return ls;
    let ra = ls.map(o => (sai.includes(o) ? doi(o) : o));
    const d = lech(ra.filter(o => o._open)),
      ln = ra.find(o => o._open && /^421/.test(o.tk) && Math.abs(num(o.st) * 2 - Math.abs(d)) < 1 && (o.side === 'no') === d > 0);
    if (ln) ra = ra.map(o => (o === ln ? doi(o) : o));
    return ra;
  };
  DK.traLai = ls =>
    ls.map(o => {
      if (!o._goc) return o;
      const x = Object.assign({}, o, { side: o._goc });
      delete x._goc;
      return x;
    });
  DK.nhan = ls => {
    const dau = co().fyStart || '',
      ngayDau = ls.filter(o => (!o._open && o.ng && /-01-01$/.test(o.ng)) || (dau && o.ng === dau));
    const caNgay = ngayDau.length > 1 && ngayDau.every(benCua);
    return ls.map(o => {
      const ben = o._open ? '' : benCua(o);
      if (!ben || !num(o.st) || !(CHU_DAU_KY.test(nz(o.dg)) || (caNgay && ngayDau.includes(o)))) return o;
      const am = num(o.st) < 0;
      return {
        _open: true,
        tk: o[ben],
        side: am ? (ben === 'no' ? 'co' : 'no') : ben,
        st: Math.abs(num(o.st)),
        dg: o.dg || '',
        dt: o.dt || o.dn || o.dc || '',
        ng: o.ng || '',
      };
    });
  };
  /** đầu năm thì mọi lãi lỗ đều là của năm trước */
  DK.tk = t => (/^(421|4212)$/.test(t) ? coTk('4211', t) : t);
  /** ghi các dòng đầu kỳ vừa dán: cùng tài khoản, cùng đối tượng thì cộng lại; số cũ của khóa đó bị thay */
  /** số dư ghi ở tài khoản mẹ (334) mà sổ chỉ dùng một tài khoản con (3341) thì đưa về đúng tài khoản con đó */
  DK.con = (t, r) => {
    if (!/^(111|112|133|334|411)$/.test(t)) return t;
    const d = new Set();
    S()
      .journal.concat(r || [])
      .forEach(l =>
        [l.no, l.co].forEach(x => {
          if (String(x || '').startsWith(t)) d.add(String(x));
        }),
      );
    const [c] = d;
    return d.size === 1 && c !== t && KT.acc.has(c) ? c : t;
  };
  /** đã có số dư đầu kỳ và hai bên bằng nhau */
  DK.du = () => {
    const L = S().opening.filter(o => net(o));
    return L.length > 0 && Math.abs(DK.lech(L)) < 0.5;
  };
  /** nợ lương đầu kỳ được trả trước, nên các lần trả lương đầu năm trừ vào khoản này trước. Trả về lần trả làm hết nợ */
  DK.traLuong = (L, r) => {
    let con = -tong(L, /^334/);
    if (con < 0.5) return null;
    const ds = S()
      .journal.concat(r || [])
      .filter(l => /^334/.test(l.no || '') && /^11/.test(l.co || '') && l.ng)
      .map(l => [D.parse(l.ng), l])
      .sort((a, b) => (a[0] < b[0] ? -1 : 1));
    for (const [ng, l] of ds) {
      con -= num(l.st);
      if (con < 0.5) return { ng, ct: l.ct || '' };
    }
    return null;
  };
  /** các dòng đầu kỳ của bảng dán, cộng theo tài khoản và đối tượng: Map 'tk|đối tượng' → { tk, dt, v } */
  DK.gom = (op, r) => {
    const m = new Map();
    op.forEach(o => {
      const tk = DK.con(DK.tk(o.tk), r),
        k = tk + '|' + (o.dt || ''),
        x = m.get(k) || { tk, dt: o.dt || '', v: 0 };
      x.v += (o.side === 'no' ? 1 : -1) * num(o.st);
      m.set(k, x);
    });
    return m;
  };
  /** giu: { khóa: 1 } các khoản người dùng chọn giữ số đã khai */
  DK.ghi = (op, r, giu) => {
    const O = S().opening;
    DK.gom(op, r).forEach((x, k) => {
      if (giu && giu[k]) return;
      const v = rnd(x.v);
      let r = O.find(y => String(y.tk) === x.tk && (y.dt || '') === x.dt && !y.vt && !y.auto);
      if (!r) O.push((r = { tk: x.tk, dt: x.dt, vt: '', sl: '' }));
      r.no = v > 0 ? v : 0;
      r.co = v < 0 ? -v : 0;
    });
  };
  DK.tuDan = op =>
    op.map(o => ({
      tk: o.tk,
      dt: o.dt || '',
      vt: '',
      sl: '',
      dg: o.dg || '',
      no: o.side === 'no' ? num(o.st) : 0,
      co: o.side === 'co' ? num(o.st) : 0,
    }));
  const net = o => num(o.no) - num(o.co);
  const tong = (L, re) => rnd(L.filter(o => re.test(o.tk)).reduce((s, o) => s + net(o), 0));
  DK.lech = L => rnd(L.reduce((s, o) => s + net(o), 0));
  const datCan = L => {
    const R = L.filter(o => !/^421/.test(o.tk)),
      d = DK.lech(R);
    if (d) R.push({ tk: DK.tk('421'), dt: '', vt: '', sl: '', dg: 'Lợi nhuận các năm trước', no: d < 0 ? -d : 0, co: d > 0 ? d : 0 });
    return R;
  };
  /** cách sửa: nhận danh sách số dư, trả danh sách mới */
  DK.sua = {
    luong: L => datCan(L.map(o => (/^334/.test(o.tk) && net(o) > 0 ? Object.assign({}, o, { no: 0, co: net(o) }) : o))),
    can: datCan,
    dao: (L, tk) => L.map(o => (o.tk === tk ? Object.assign({}, o, { no: num(o.co), co: num(o.no) }) : o)),
    t421: L => L.map(o => (/^(421|4212)$/.test(o.tk) ? Object.assign({}, o, { tk: DK.tk(o.tk) }) : o)),
  };
  const BEN_NO = /^(11|12|133|136|15|161|171|21[1237]|22[128]|24[1-4])/,
    BEN_CO = /^(214|229|335|336|34|35|411|414|418)/;
  /** soát bộ số dư. Trả về [{ muc: 'loi'|'can'|'hoi', t, vi, sua: [khóa, nhãn, tham số] }] */
  DK.soat = (L, r) => {
    const R = [],
      add = (muc, t, vi, sua) => R.push({ muc, t, vi, sua });
    if (!L.length) return R;
    const lech = DK.lech(L),
      tien = tong(L, /^11/),
      von = -tong(L, /^411/),
      luong = tong(L, /^334/);
    if (luong > 0.5) {
      const L2 = DK.sua.luong(L),
        ln2 = -tong(L2, /^421/);
      add(
        'loi',
        'Phải trả người lao động ' + f(luong) + ' đang nằm bên Nợ',
        'Bên Nợ của 334 nghĩa là công ty đã trả dư lương, người lao động đang nợ lại. Nếu thật ra công ty còn nợ lương thì phải ghi bên Có. Khi đó lợi nhuận năm trước là ' +
          (ln2 < 0 ? 'lỗ ' : 'lãi ') +
          f(Math.abs(ln2)) +
          (Math.abs(tien - von) < 1 && ln2 < 0
            ? ', hợp lý vì tiền đang có đúng bằng vốn đã góp, còn tiền lương nợ là chi phí đã phát sinh'
            : '') +
          '.',
        ['luong', 'Công ty còn nợ lương: đổi 334 sang Có, 4211 ' + (ln2 < 0 ? 'sang Nợ' : 'tính lại')],
      );
    }
    L.forEach(o => {
      const v = net(o);
      if (Math.abs(v) < 0.5) return;
      if (BEN_NO.test(o.tk) && v < 0)
        add(
          'loi',
          KT.acc.name(o.tk) + ' (' + o.tk + ') nằm bên Có ' + f(-v),
          'Tiền, hàng, tài sản không thể âm. Kiểm tra lại cột Nợ, Có.',
          ['dao', 'Đổi sang bên Nợ', o.tk],
        );
      if (BEN_CO.test(o.tk) && v > 0)
        add(
          'loi',
          KT.acc.name(o.tk) + ' (' + o.tk + ') nằm bên Nợ ' + f(v),
          'Vốn, khoản vay, hao mòn phải ở bên Có. Kiểm tra lại cột Nợ, Có.',
          ['dao', 'Đổi sang bên Có', o.tk],
        );
      if (/^334/.test(o.tk) && v < 0 && !o.dt && !DK.traLuong(L, r))
        add(
          'can',
          'Còn nợ lương ' + f(-v) + ': nợ những ai?',
          'Chia cho từng người thì sổ lương, phiếu chi mới khớp tên. Phải trả hết trước hạn quyết toán thuế TNDN (31/3), nếu không khoản này không được trừ khi tính thuế năm trước.',
        );
      if (/^[5-9]/.test(o.tk))
        add(
          'loi',
          o.tk + ' ' + KT.acc.name(o.tk) + ' không có số dư đầu kỳ',
          'Doanh thu, chi phí đã kết chuyển hết vào lợi nhuận năm trước. Bỏ dòng này, đưa số vào 4211.',
        );
      if (/^(131|331|141|1388|3388|341|344|244)/.test(o.tk) && !o.dt)
        add(
          'can',
          o.tk + ' ' + KT.acc.name(o.tk) + ' ' + f(Math.abs(v)) + ' chưa ghi của ai',
          'Thiếu tên thì không in được sổ công nợ chi tiết và không đối chiếu được.',
        );
      if (/^(152|153|155|156)/.test(o.tk) && !o.vt)
        add(
          'can',
          'Hàng tồn ' + o.tk + ' ' + f(v) + ' chưa chia theo mặt hàng',
          'Cần số lượng từng mặt hàng thì xuất kho mới tính được giá vốn.',
        );
      if (/^333/.test(o.tk) && v > 0)
        add('hoi', KT.acc.name(o.tk) + ' dư Nợ ' + f(v), 'Đúng nếu công ty đã nộp thừa thuế. Đối chiếu với thông báo của cơ quan thuế.');
    });
    if (L.some(o => /^(421|4212)$/.test(o.tk)) && KT.acc.has('4211'))
      add(
        'can',
        'Lợi nhuận đầu kỳ ghi vào ' + L.find(o => /^(421|4212)$/.test(o.tk)).tk,
        'Số có từ đầu năm là lãi lỗ năm trước, thuộc 4211. Tài khoản 4212 chỉ dùng cho năm nay.',
        ['t421', 'Chuyển sang 4211'],
      );
    if (Math.abs(lech) > 0.5)
      add(
        'loi',
        'Hai bên lệch ' + f(Math.abs(lech)),
        'Tổng Nợ phải bằng tổng Có. Tìm khoản còn thiếu trước; chỉ khi chắc đã đủ mới đưa phần lệch vào lợi nhuận năm trước.',
        ['can', 'Đã đủ, đưa phần lệch vào 4211'],
      );
    if (!von) add('loi', 'Chưa có vốn góp', 'Công ty nào cũng có số vốn chủ sở hữu đã góp (4111).');
    else {
      const dl = num(co().vonDieuLe);
      if (!dl && von % 1e6)
        add(
          'hoi',
          'Vốn góp ' + f(von) + ': vốn điều lệ đăng ký là bao nhiêu?',
          'Sổ kế toán ghi số thực góp. Khai vốn điều lệ ở màn Vốn điều lệ, góp vốn để biết còn thiếu bao nhiêu' +
            (von % 1000000 ? '. Số góp lẻ đến từng đồng thường là số được cân ngược, nên so lại với giấy nộp tiền góp vốn' : '') +
            '.',
        );
      else if (dl - von > 1)
        add(
          'hoi',
          'Vốn góp ' + f(von) + ', còn thiếu ' + f(dl - von) + ' so với vốn điều lệ',
          'Hạn góp đủ là 90 ngày từ ngày cấp giấy đăng ký. Quá hạn phải đăng ký giảm vốn.',
        );
    }
    if (tong(L, /^21[13]/) > 0.5 && !S().assets.length)
      add(
        'can',
        'Có tài sản cố định nhưng danh mục tài sản còn trống',
        'Khai từng tài sản, thời gian còn lại để phần mềm trích khấu hao tiếp.',
      );
    if (tong(L, /^21[13]/) > 0.5 && !tong(L, /^214/))
      add('hoi', 'Tài sản cố định chưa có hao mòn (214)', 'Đúng nếu mới mua cuối năm trước. Nếu đã dùng thì phải có số hao mòn lũy kế.');
    if (tong(L, /^242/) > 0.5 && !S().prepaids.length)
      add('can', 'Có chi phí chờ phân bổ (242) nhưng chưa khai danh mục', 'Khai số tháng còn lại để phần mềm phân bổ tiếp.');
    if (tong(L, /^111/) > 50e6)
      add('hoi', 'Tiền mặt đầu kỳ ' + f(tong(L, /^111/)), 'Quỹ lớn dễ bị hỏi. Cần biên bản kiểm quỹ ngày 31/12 đúng số này.');
    return R.sort((a, b) => 'loi can hoi'.indexOf(a.muc) - 'loi can hoi'.indexOf(b.muc));
  };
  /** các khoản đầu kỳ hay bị quên: [mã, câu hỏi, bên, tài khoản, giấy tờ để lấy số] */
  DK.HOI = [
    ['131', 'Khách hàng còn nợ công ty?', 'no', /^131/, 'Hóa đơn chưa thu, biên bản đối chiếu công nợ', 1],
    ['331', 'Công ty còn nợ nhà cung cấp?', 'co', /^331/, 'Hóa đơn chưa trả, biên bản đối chiếu công nợ', 1],
    ['1331', 'Thuế GTGT còn được khấu trừ?', 'no', /^133/, 'Chỉ tiêu [43] tờ khai kỳ cuối năm trước'],
    ['156', 'Hàng còn trong kho?', 'no', /^15/, 'Biên bản kiểm kê ngày 31/12'],
    ['211', 'Máy móc, xe từ 30 triệu trở lên?', 'no', /^21[13]/, 'Hóa đơn mua, bảng khấu hao năm trước'],
    ['242', 'Đồ dùng, tiền thuê trả trước chưa phân bổ hết?', 'no', /^242/, 'Bảng phân bổ năm trước'],
    ['244', 'Tiền đặt cọc thuê nhà, ký quỹ?', 'no', /^244/, 'Hợp đồng thuê, phiếu thu tiền cọc'],
    ['141', 'Tạm ứng nhân viên chưa hoàn?', 'no', /^141/, 'Giấy đề nghị tạm ứng', 1],
    ['3331', 'Thuế GTGT quý cuối năm chưa nộp?', 'co', /^3331/, 'Tờ khai GTGT, giấy nộp tiền tháng 1'],
    ['3334', 'Thuế TNDN năm trước còn phải nộp?', 'co', /^3334/, 'Quyết toán thuế TNDN năm trước'],
    ['3383', 'Bảo hiểm tháng 12 chưa nộp?', 'co', /^338[346]/, 'Thông báo đóng bảo hiểm (C12)'],
    ['3388', 'Chủ công ty, thành viên đã bỏ tiền túi chi hộ?', 'co', /^3388/, 'Hóa đơn, giấy chi hộ chưa được hoàn', 1],
    ['3411', 'Còn nợ vay ngân hàng, cá nhân?', 'co', /^341/, 'Hợp đồng vay, xác nhận dư nợ', 1],
  ];
  DK.thieu = L => DK.HOI.filter(h => !L.some(o => h[3].test(o.tk) && Math.abs(net(o)) > 0.5) && !(kho().bo.dkKhong || {})[h[0]]);
  /** giấy tờ chứng minh từng số dư đầu kỳ */
  const GIAY_DK = [
    [/^111/, 'Biên bản kiểm kê quỹ ngày 31/12', 'kk_quy'],
    [/^112/, 'Sao kê ngân hàng có số dư ngày 31/12'],
    [/^(131|331)/, 'Biên bản đối chiếu công nợ ngày 31/12'],
    [/^133/, 'Tờ khai GTGT kỳ cuối năm trước, chỉ tiêu [43]'],
    [/^15/, 'Biên bản kiểm kê hàng tồn kho ngày 31/12', 'kk_hang'],
    [/^21/, 'Hóa đơn mua, biên bản bàn giao, bảng khấu hao', 'kk_ts'],
    [/^242/, 'Hóa đơn, bảng phân bổ'],
    [/^333/, 'Tờ khai, quyết toán thuế năm trước'],
    [/^334/, 'Bảng lương tháng 12, danh sách chưa trả'],
    [/^338/, 'Thông báo đóng bảo hiểm, giấy đề nghị'],
    [/^341/, 'Hợp đồng vay, xác nhận dư nợ'],
    [/^411/, 'Giấy nộp tiền góp vốn, giấy chứng nhận phần vốn góp'],
    [/^421/, 'Báo cáo tài chính, quyết toán TNDN năm trước'],
  ];
  DK.giay = tk => GIAY_DK.find(x => x[0].test(tk)) || [null, 'Sổ chi tiết, chứng từ gốc năm trước'];

  /* ================= 2. AI KÝ CHỨNG TỪ ================= */
  const KY = (KT.ky = {});
  KY.LOAI = [
    ['', 'Chưa chọn'],
    ['mtv_cn', 'TNHH một thành viên, chủ là cá nhân'],
    ['dntn', 'Doanh nghiệp tư nhân'],
    ['mtv_tc', 'TNHH một thành viên, chủ là công ty'],
    ['htv', 'TNHH hai thành viên trở lên'],
    ['cp', 'Công ty cổ phần'],
  ];
  /** siêu nhỏ: đến 10 người đóng BHXH và (doanh thu đến 10 tỷ với thương mại, dịch vụ, 3 tỷ với ngành khác, hoặc nguồn vốn đến 3 tỷ) */
  KY.sieuNho = () => {
    const L = KT.compute(),
      nld = S().employees.filter(e => !e.nghi && e.thamGiaBH !== false).length,
      tran = /^(SX|XL)$/.test(co().loaiHinh) ? 3e9 : 10e9;
    let dt = num(co().doanhThuNamTruoc),
      nv = 0;
    try {
      const y = +(L.last || D.today()).slice(0, 4);
      dt = dt || KT.tax.dtThuan(...D.yRange(y));
      nv = KT.rep.b01(L.last || D.today()).cur[440] || 0;
    } catch (e) {
      dt = dt || 0;
    }
    dt = num(dt);
    return { ok: nld <= 10 && (dt <= tran || nv <= 3e9), nld, dt, nv, tran };
  };
  /** người quản lý có được làm kế toán, kế toán trưởng, thủ quỹ không: { kq: 'duoc' | 'khong' | 'hoi', vi, nhac }.
    Luật Kế toán Điều 52 khoản 4, Nghị định 174/2016 Điều 19 khoản 3: doanh nghiệp tư nhân và công ty TNHH do một cá nhân làm chủ
    được miễn theo loại hình, quy mô nào cũng được. Loại hình khác chỉ được khi siêu nhỏ và không có vốn nhà nước. */
  KY.xet = l => {
    l = l === undefined ? co().loaiDN || '' : l;
    const n = KY.sieuNho();
    if (!l) return { kq: 'hoi', vi: 'Chọn loại hình doanh nghiệp để biết có được kiêm hay không.', nhac: '' };
    if (l === 'mtv_cn' || l === 'dntn')
      return {
        kq: 'duoc',
        vi: 'Được kiêm mọi vị trí, kể cả kế toán trưởng. Luật miễn cho loại hình này, công ty lớn hay nhỏ đều được.',
        nhac: n.ok
          ? ''
          : 'Công ty đã vượt mức siêu nhỏ nên phải có kế toán trưởng. Giám đốc giữ chức danh này thì cần chuyên môn kế toán từ trung cấp, chứng chỉ kế toán trưởng và 2 năm làm kế toán (3 năm nếu bằng trung cấp, cao đẳng).',
      };
    if (n.ok)
      return {
        kq: 'duoc',
        vi: 'Được kiêm vì đang là doanh nghiệp siêu nhỏ, với điều kiện không có vốn nhà nước. Vượt mức siêu nhỏ thì phải thuê hoặc bố trí kế toán riêng.',
        nhac: '',
      };
    return {
      kq: 'khong',
      vi: 'Không được kiêm. Loại hình này đã vượt mức siêu nhỏ, phải có người làm kế toán riêng hoặc thuê dịch vụ kế toán.',
      nhac: '',
    };
  };
  KY.VT = [
    ['giamDoc', 'Giám đốc'],
    ['ktt', 'Kế toán trưởng, phụ trách kế toán'],
    ['nguoiLap', 'Người lập'],
    ['thuQuy', 'Thủ quỹ'],
  ];
  /** xét bộ tên đang khai, hoặc bộ tên định lưu: { n: số vị trí của giám đốc, kiem: tên các vị trí kiêm, muc: '' | 'nhac' | 'canh' | 'cam' | 'hoi', vi, tc: còn phải chứng minh đủ tiêu chuẩn } */
  KY.trung = c => {
    c = c || co();
    const gd = nz(c.giamDoc),
      cung = gd ? KY.VT.slice(1).filter(v => nz(c[v[0]]) === gd) : [],
      n = cung.length ? cung.length + 1 : gd ? 1 : 0,
      kiem = cung.map(v => v[1].toLowerCase()),
      x = KY.xet(c.loaiDN || ''),
      tq = nz(c.thuQuy),
      o = (muc, vi, tc) => ({ n, kiem, muc, vi, tc: !!tc });
    if (x.kq === 'khong' && cung.length)
      return o(
        'cam',
        'Giám đốc không được ký ở vị trí ' +
          kiem.join(', ') +
          ': loại hình này đã vượt mức siêu nhỏ, người quản lý không được làm kế toán, thủ quỹ.',
      );
    if (x.kq === 'khong' && tq && [c.ktt, c.nguoiLap].some(t => nz(t) === tq))
      return o('cam', 'Thủ quỹ không được làm kế toán trong cùng công ty. Hai vị trí này phải là hai người.');
    if (x.kq === 'hoi' && cung.length)
      return o('hoi', 'Giám đốc đang giữ ' + n + '/4 vị trí ký. Chọn loại hình doanh nghiệp để biết luật có cho phép không.');
    const tc = x.nhac && !String(c.ccKtt || '').trim() && cung.some(v => v[0] === 'ktt') ? ' ' + x.nhac : '';
    if (n >= 3)
      return o(
        'canh',
        'Giám đốc ký ' +
          n +
          '/4 vị trí. Luật cho phép với công ty này, nhưng không có ai kiểm tra chéo. Cần quyết định phân công kiêm nhiệm, chi qua ngân hàng, và có người chứng kiến khi kiểm quỹ.' +
          tc,
        tc,
      );
    return n === 2 ? o('nhac', 'Giám đốc kiêm thêm một vị trí ký, công ty này được phép.' + tc, tc) : o('', '');
  };
  /** dòng ghi chú in dưới phần chữ ký khi một người giữ từ ba vị trí */
  KY.ghiChu = () => {
    const t = KY.trung(),
      q = String(co().qdKiem || '').trim();
    return t.muc === 'canh'
      ? '<div style="margin-top:14px;font-size:12px"><i>' +
          KT.esc(co().giamDoc) +
          ' ký ở ' +
          t.n +
          ' vị trí do được phân công kiêm nhiệm' +
          (q ? ' theo Quyết định số ' + KT.esc(q) : '') +
          '.</i></div>'
      : '';
  };
  /** quốc hiệu, tiêu ngữ: [mức độ, giấy tờ, cách trình bày] */
  KY.QH = [
    [
      'Không ghi',
      'Phiếu thu, phiếu chi, phiếu nhập, phiếu xuất, bảng lương, bảng kê, bảng tính, sổ kế toán, báo cáo tài chính',
      'Góc trái ghi tên, địa chỉ công ty; góc phải ghi mẫu số. Đây là chứng từ, sổ kế toán, không phải văn bản hành chính.',
    ],
    [
      'Phải có, vì nằm trong mẫu của Nhà nước',
      'Tờ khai thuế, cam kết 08, ủy quyền quyết toán thuế, văn bản gửi cơ quan thuế, bảo hiểm',
      'Giữ nguyên bố cục mẫu.',
    ],
    [
      'Nên ghi, không bắt buộc',
      'Hợp đồng, quyết định, biên bản, thỏa thuận, quy chế, công văn của công ty',
      'Thiếu quốc hiệu không làm hợp đồng mất hiệu lực. Phần mềm in sẵn, có thể tắt ở đây. Hợp đồng với bên nước ngoài thường bỏ.',
    ],
  ];
  /** [chứng từ, các chỗ ký, khi một người kiêm hết] */
  KY.BANG = [
    [
      'Phiếu thu',
      'Người lập, phụ trách kế toán, thủ quỹ, người nộp tiền, giám đốc',
      'Bạn ký các ô của công ty. Ô người nộp tiền phải do khách hoặc nhân viên nộp ký.',
    ],
    [
      'Phiếu chi',
      'Người lập, phụ trách kế toán, thủ quỹ, người nhận tiền, giám đốc',
      'Bạn duyệt chi và ký các ô của công ty. Ô người nhận phải do người nhận ký thật. Không lấy được chữ ký thì chuyển khoản.',
    ],
    [
      'Phiếu chi cho chính bạn',
      'Như trên, người nhận là bạn',
      'Nên chuyển khoản để có chứng từ của ngân hàng. Kèm bảng kê hóa đơn đã chi hộ, hoặc quyết định của chủ sở hữu, hội đồng thành viên.',
    ],
    [
      'Phiếu nhập, phiếu xuất kho',
      'Người lập, thủ kho, người giao hoặc người nhận, phụ trách kế toán',
      'Bạn ký lập phiếu và thủ kho. Người giao, người nhận là bên kia ký, hoặc kèm biên bản giao nhận.',
    ],
    [
      'Bảng chấm công, bảng lương',
      'Người chấm công, phụ trách kế toán, giám đốc, từng người lao động',
      'Bạn ký ba ô đầu. Người lao động ký nhận, hoặc kèm danh sách chuyển khoản lương.',
    ],
    [
      'Đề nghị thanh toán, tạm ứng',
      'Người đề nghị, phụ trách kế toán, giám đốc duyệt',
      'Nhân viên đề nghị thì nhân viên ký. Bạn tự đề nghị thì ghi rõ lý do, kèm hóa đơn và chuyển khoản.',
    ],
    [
      'Biên bản kiểm kê',
      'Người kiểm, người giữ tiền hoặc hàng, giám đốc',
      'Nên có thêm một người chứng kiến: nhân viên, thành viên góp vốn hoặc người làm dịch vụ kế toán.',
    ],
    ['Hợp đồng, nghiệm thu, đối chiếu công nợ', 'Đại diện hai bên', 'Bạn ký bên công ty, bên kia ký và đóng dấu (nếu có).'],
    [
      'Sổ kế toán, báo cáo tài chính',
      'Người lập, phụ trách kế toán, người đại diện theo pháp luật',
      'Ký đủ từng ô, ghi rõ họ tên. Doanh nghiệp siêu nhỏ không bắt buộc có kế toán trưởng nên ô đó là phụ trách kế toán.',
    ],
  ];
  KY.LUAT = [
    'Ký từng ô theo từng vai trò, không ký một ô rồi gạch ngang các ô còn lại.',
    'Mực không phai, không dùng mực đỏ, không đóng dấu chữ ký khắc sẵn. Chữ ký của một người phải giống nhau trên mọi chứng từ.',
    'Không ký khi chứng từ chưa ghi đủ nội dung. Phiếu chi phải được duyệt trước khi chi, ký từng liên.',
    'Không ký thay người nhận tiền, người giao hàng. Không có chữ ký của họ thì dùng chuyển khoản, biên bản, tin nhắn hoặc thư xác nhận.',
    'Giao dịch giữa công ty và chính chủ công ty phải ghi chép, lưu thành hồ sơ riêng. Công ty nhiều thành viên thì hội đồng thành viên phải chấp thuận.',
  ];
  /** bảo hiểm của giám đốc, chủ công ty: company.gdLuong = 'co' | 'khong' | 'mien' */
  KY.GD = [
    ['', 'Chưa chọn'],
    ['co', 'Có nhận lương từ công ty'],
    ['khong', 'Không nhận lương'],
    ['mien', 'Không nhận lương, đã đủ tuổi hưu hoặc đóng ở nơi khác'],
  ];
  KY.bhGiamDoc = KT.lop(() => {
    const k = co().gdLuong || '',
      cs = H.legalAt((KT.compute().last || D.today()).slice(0, 7)).luongCoSo,
      e = S().employees.find(x => co().giamDoc && nz(x.name) === nz(co().giamDoc));
    if (k === 'mien') return { kq: 'ok', ct: 'Không thuộc diện', vi: 'Giữ quyết định hưởng lương hưu hoặc xác nhận đang đóng ở nơi khác.' };
    if (k === 'khong')
      return {
        kq: 'tay',
        ct: 'Tự đóng từ ' + f(rnd(cs * 0.295)) + ' một tháng',
        vi: 'BHXH 25% và BHYT 4,5% trên mức tự chọn, từ ' + f(cs) + ' đến ' + f(cs * 20) + '. Giám đốc tự trả, không phải chi phí công ty.',
      };
    if (k === 'co' || e)
      return e
        ? {
            kq: e.thamGiaBH === false ? 'can' : 'ok',
            ct: e.thamGiaBH === false ? 'Có lương nhưng chưa đóng bảo hiểm' : 'Đóng cùng bảng lương',
            vi: 'Đóng như người lao động.',
          }
        : {
            kq: 'can',
            ct: 'Có nhận lương nhưng chưa có trong danh sách nhân viên',
            vi: 'Khai giám đốc ở Nhân viên để tính lương, bảo hiểm.',
          };
    return { kq: 'can', ct: 'Chưa chọn có nhận lương hay không', vi: 'Không nhận lương vẫn thuộc diện đóng bắt buộc từ 01/7/2025.' };
  });
  KY.kiem = () => co().kiemNhiem === '1';
  /** chứng từ in ra: không có kế toán trưởng thì ghi đúng chức danh phụ trách kế toán */
  KY.chucDanh = h =>
    KY.kiem()
      ? String(h)
          .replace(/Kế toán trưởng(?=\s*<)/g, 'Phụ trách kế toán')
          .replace(/KẾ TOÁN TRƯỞNG(?=\s*<)/g, 'PHỤ TRÁCH KẾ TOÁN')
      : h;

  /* ================= 3. CẨM NANG BỔ SUNG VÀ GIẤY TỜ CHO MỌI TÀI KHOẢN ================= */
  /* [mã, nhóm, tên, từ khóa (không dấu), bút toán, mẫu nhập, giấy tờ (* = cần), lưu ý] */
  const HD = '*Hóa đơn điện tử ghi đúng tên, mã số thuế công ty',
    CK = '*Ủy nhiệm chi, giấy báo Nợ hoặc sao kê (từ 5 triệu); phiếu chi có chữ ký người nhận (dưới 5 triệu)',
    HDDC = '*Hóa đơn điều chỉnh giảm do người bán lập, hoặc hóa đơn trả hàng do người mua lập nếu hai bên thỏa thuận';
  const THEM = [
    [
      'ban_dich_vu',
      'Bán ra',
      'Bán dịch vụ',
      'cung cap dich vu|ban dich vu',
      [
        ['131 / $', '5113', 'Khi nghiệm thu, xuất hóa đơn'],
        ['131 / $', '33311', 'Thuế GTGT'],
        ['632', '154', 'Chi phí đã làm dịch vụ'],
      ],
      'ban_hang',
      [
        '*Hóa đơn bán ra đã phát hành',
        '*Hợp đồng, đơn đặt dịch vụ',
        '*Biên bản nghiệm thu, bàn giao kết quả',
        'Biên bản đối chiếu công nợ',
      ],
      'Không có phiếu xuất kho. Thu tiền trước hoặc trong khi làm thì lập hóa đơn lúc thu tiền, trừ tiền cọc bảo đảm hợp đồng.',
    ],
    [
      'dv_van_phong',
      'Mua vào',
      'Dịch vụ thuê ngoài cho văn phòng: kế toán, tư vấn, pháp lý, bảo vệ, vệ sinh',
      'dich vu (ke toan|thue|tu van|phap ly|bao ve|ve sinh|kiem toan)|phi (tu van|ke toan|kiem toan|luat su)|thue (ke toan|bao ve|luat su)',
      [
        ['6427', '331 / $', 'Theo hóa đơn từng tháng'],
        ['1331', '331 / $', 'Nếu có hóa đơn GTGT'],
        ['242', '331 / $', 'Trả trước nhiều tháng'],
      ],
      'mua_cp',
      [HD, '*Hợp đồng dịch vụ', CK, 'Biên bản nghiệm thu hoặc bảng kê công việc từng kỳ'],
      'Thuê cá nhân thì làm theo mẫu khoán việc, khấu trừ 10% khi mỗi lần trả từ 5 triệu.',
    ],
    [
      'dv_don_hang',
      'Mua vào',
      'Thuê ngoài một dịch vụ hoặc một người để làm đơn hàng đang chạy',
      'thue ngoai|(dich vu|nhan cong|thiet ke|lap dat|van chuyen) (cho|phuc vu) (don hang|cong trinh|hop dong|du an)',
      [
        ['6277 (TT 133: 154)', '331 / $', 'Thuê công ty, có hóa đơn. Gắn mã đơn hàng'],
        ['1331', '331 / $', 'Thuế GTGT'],
        ['622 (TT 133: 154)', '334', 'Thuê cá nhân. Gắn mã đơn hàng'],
        ['334', '3335', 'Khấu trừ 10% nếu mỗi lần trả từ 5 triệu'],
        ['154', '622, 6277', 'Cuối tháng gom vào đơn hàng'],
        ['632', '154', 'Khi giao xong, xuất hóa đơn cho khách'],
      ],
      'dv_dh',
      [
        '*Hợp đồng hoặc đơn đặt dịch vụ, ghi rõ phục vụ đơn hàng nào',
        '*Biên bản nghiệm thu dịch vụ',
        '*Hóa đơn điện tử (thuê công ty) hoặc CCCD, mã số thuế người nhận (thuê cá nhân)',
        '*Chứng từ khấu trừ thuế TNCN hoặc bản cam kết 08/CK-TNCN (thuê cá nhân từ 5 triệu)',
        CK,
        'Hợp đồng, đơn đặt hàng của khách',
      ],
      'Không ghi vào 642. Chi phí của đơn nào nằm ở đơn đó, và chỉ thành giá vốn khi đơn đó có doanh thu. Đơn chưa xong thì còn ở 154.',
    ],
    [
      'giam_gia',
      'Bán ra',
      'Giảm giá hàng bán: hàng kém, sai quy cách, khách vẫn nhận',
      'giam gia (hang|cho|don)|giam tru gia',
      [
        ['5213', '131 / $', 'Phần giảm chưa thuế. TT 133 ghi Nợ 511'],
        ['33311', '131 / $', 'Thuế GTGT giảm theo. Bên mua ghi giảm 156 và 1331'],
      ],
      'giam_tru_dt',
      [HDDC, '*Biên bản xác nhận hàng lỗi, thỏa thuận giảm giá', 'Chứng từ hoàn tiền (nếu đã thu)'],
      'Giảm ngay lúc bán, hóa đơn đã ghi giá sau giảm thì ghi doanh thu theo giá đó, không dùng 5213.',
    ],
    [
      'ck_thuong_mai',
      'Bán ra',
      'Chiết khấu thương mại: mua nhiều được giảm',
      'chiet khau (thuong mai|doanh so|so luong)|thuong doanh so',
      [
        ['5211', '131 / $', 'Chiết khấu tính sau khi đã xuất hóa đơn. TT 133 ghi Nợ 511'],
        ['33311', '131 / $', 'Thuế GTGT giảm theo'],
      ],
      'giam_tru_dt',
      [
        '*Chính sách chiết khấu hoặc điều khoản hợp đồng',
        '*Bảng kê doanh số, hóa đơn được chiết khấu',
        '*Hóa đơn của lần mua cuối đã trừ chiết khấu, hoặc hóa đơn điều chỉnh kèm bảng kê',
      ],
      'Khác chiết khấu thanh toán: khách trả tiền sớm thì ghi 635, chỉ cần phiếu chi, không điều chỉnh hóa đơn.',
    ],
    [
      'hang_tra_lai',
      'Bán ra',
      'Khách trả lại hàng lỗi',
      'tra (lai )?hang( loi)?|hang (ban )?bi tra lai',
      [
        ['5212', '131 / $', 'Doanh thu hàng bị trả. TT 133 ghi Nợ 511'],
        ['33311', '131 / $', ''],
        ['156', '632', 'Nhập lại kho theo giá vốn lúc bán'],
      ],
      'giam_tru_dt',
      [HDDC, '*Biên bản trả hàng ghi lý do, số lượng', '*Phiếu nhập kho hàng trả lại', 'Chứng từ hoàn tiền (nếu đã thu)'],
      'Hàng nhập lại mà hỏng thì xử lý tiếp như hàng hỏng. Trả lại hàng đã mua thì làm ngược lại: Nợ 331 / Có 156, 1331.',
    ],
    [
      'bu_hang',
      'Bán ra',
      'Giao bù hàng thiếu, đổi hàng lỗi cho khách',
      '(giao|gui|xuat) bu|bu hang|doi hang( loi)?',
      [
        ['156', '632', 'Nhận lại hàng lỗi (nếu có)'],
        ['632', '156', 'Xuất hàng khác thay thế, hoặc giao nốt phần thiếu'],
        ['352', '156', 'Nếu đã trích dự phòng bảo hành'],
      ],
      'su_co',
      [
        '*Biên bản xác nhận hàng thiếu, hàng lỗi',
        '*Phiếu xuất kho hàng bù',
        '*Biên bản giao nhận có khách ký',
        'Phiếu nhập kho hàng lỗi thu về',
      ],
      'Đổi đúng loại, đúng giá thì không điều chỉnh hóa đơn. Đổi làm thay đổi giá trị thì lập hóa đơn điều chỉnh. Tặng thêm hàng ngoài hóa đơn là hàng tặng, phải xuất hóa đơn.',
    ],
    [
      'den_hang',
      'Khác',
      'Đền bù cho khách, bị phạt hợp đồng',
      'den bu|den tien|den hang|boi thuong (cho )?(khach|hop dong|hang)|phat (cham giao|vi pham hop dong)',
      [
        ['811', '$ / 3388', 'Đền bằng tiền'],
        ['811', '156', 'Đền bằng hàng, theo giá vốn'],
        ['811', '33311', 'Đền bằng hàng phải xuất hóa đơn, có thuế GTGT'],
      ],
      'su_co',
      ['*Hợp đồng có điều khoản phạt, bồi thường', '*Biên bản thỏa thuận bồi thường', CK, 'Hóa đơn điện tử (đền bằng hàng)'],
      'Đền bằng tiền thì không xuất hóa đơn. Phạt vi phạm hợp đồng kinh tế có đủ hồ sơ được xét là chi phí được trừ, khác với phạt hành chính.',
    ],
    [
      'mat_hang',
      'Kho – Sản xuất',
      'Hàng bị mất, thiếu khi kiểm kê, hao hụt',
      'mat (hang|cap|trom)|thieu hang|hao hut|hang thieu',
      [
        ['1381', '156', 'Khi phát hiện, chưa rõ lý do'],
        ['334 / 1388', '1381', 'Người làm mất phải đền'],
        ['1388', '1381', 'Bảo hiểm, đơn vị vận chuyển đền'],
        ['632', '1381', 'Phần công ty chịu'],
      ],
      'su_co',
      [
        '*Biên bản kiểm kê, xác định nguyên nhân',
        '*Quyết định xử lý của giám đốc',
        'Bản tường trình của người giữ hàng',
        'Xác nhận của công an (mất trộm), biên bản với bên vận chuyển',
      ],
      'Mất do quản lý, không có người đền thì phần công ty chịu thường không được trừ khi tính thuế TNDN: gắn nhãn KHAC. Trừ lương người làm mất tối đa 30% lương thực trả mỗi tháng.',
    ],
    [
      'hu_hang',
      'Kho – Sản xuất',
      'Hàng hư, hết hạn phải bỏ',
      'hang (hu|hong|het han|be vo|am moc)|tieu huy|huy hang|(hu|hong) hang',
      [
        ['1381', '156', 'Tách hàng hư khỏi kho'],
        ['632', '1381', 'Tính vào giá vốn khi có quyết định'],
        ['111', '711', 'Bán được phế liệu'],
      ],
      'su_co',
      [
        '*Biên bản xác định hàng hư, có số lượng, giá trị, nguyên nhân',
        '*Biên bản hủy hàng, có hình ảnh',
        '*Quyết định xử lý của giám đốc',
        'Hóa đơn bán phế liệu',
      ],
      'Hư do hết hạn, thay đổi tự nhiên hoặc thiên tai, có đủ hồ sơ và không được bồi thường thì được trừ. Thuế GTGT đầu vào của hàng tổn thất không được bồi thường vẫn được khấu trừ.',
    ],
    [
      'ncc_bu',
      'Mua vào',
      'Nhà cung cấp giao thiếu, giao bù, đền hàng',
      'ncc (bu|den|giao thieu)|nha cung cap (bu|den|giao thieu)|nhan hang bu',
      [
        ['1381', '331', 'Phần thiếu so với hóa đơn'],
        ['156', '1381', 'Khi nhận hàng bù'],
        ['331', '1381', 'Không giao bù mà trừ tiền'],
        ['111 / 112', '711', 'Được đền thêm tiền'],
      ],
      'su_co',
      [
        '*Biên bản giao nhận ghi rõ phần thiếu',
        '*Phiếu nhập kho theo số thực nhận',
        'Hóa đơn điều chỉnh giảm (nếu trừ tiền)',
        'Thỏa thuận bồi thường',
      ],
      'Nhập kho theo số thực nhận, không theo số trên hóa đơn.',
    ],
    [
      'quy_khen',
      'Lương – Bảo hiểm',
      'Lập và chi quỹ khen thưởng, phúc lợi',
      '(trich|lap|chi) quy|quy (khen thuong|phuc loi)',
      [
        ['4211', '3531 / 3532', 'Trích từ lợi nhuận sau thuế'],
        ['3531', '334', 'Thưởng từ quỹ'],
        ['334', '$', 'Khi trả, đã giữ thuế TNCN'],
        ['3532', '$', 'Chi phúc lợi từ quỹ'],
      ],
      'phan_phoi',
      [
        '*Nghị quyết, quyết định trích quỹ của chủ sở hữu',
        '*Quyết định chi quỹ, danh sách người nhận',
        '*Danh sách ký nhận hoặc chuyển khoản',
        'Quy chế sử dụng quỹ',
      ],
      'Chi từ quỹ không tính vào chi phí, vì tiền đã lấy từ lợi nhuận sau thuế. Chưa có lãi thì không trích.',
    ],
    [
      'quy_thien_tai',
      'Khác',
      'Nộp quỹ phòng, chống thiên tai',
      '(quy )?(phong chong )?thien tai|pctt',
      [
        ['6425', '3388', 'Phần công ty: 0,02% tổng tài sản cuối năm trước, từ 500 nghìn đến 100 triệu'],
        ['334', '3388', 'Phần người lao động: nửa ngày lương tối thiểu vùng'],
        ['3388', '$', 'Khi nộp'],
      ],
      'quy_pctt',
      [
        '*Thông báo, kế hoạch thu của UBND',
        '*Giấy nộp tiền, phiếu thu của quỹ',
        'Danh sách người lao động đóng',
        'Báo cáo tài chính năm trước (căn cứ tính)',
      ],
      'Nộp chậm nhất 31/7 cho 50% và 30/11 cho phần còn lại, địa phương có thể thông báo khác.',
    ],
    [
      'tien_gui_ky_han',
      'Tiền',
      'Tiền gửi không kỳ hạn, có kỳ hạn',
      '(gui|tat toan|so) tiet kiem|(tien gui )?co ky han|khong ky han',
      [
        ['112', '515', 'Không kỳ hạn: tiền vẫn ở 112, chỉ ghi lãi'],
        ['1281', '112', 'Gửi có kỳ hạn'],
        ['112', '1281', 'Tất toán gốc'],
        ['112', '515', 'Lãi có kỳ hạn'],
        ['1388', '515', 'Cuối năm, lãi đã tính tới ngày mà chưa nhận'],
      ],
      'dau_tu',
      ['*Hợp đồng tiền gửi hoặc xác nhận gửi tiền', '*Giấy báo Nợ, giấy báo Có', 'Bảng tính lãi', 'Xác nhận số dư ngày 31/12'],
      'Có kỳ hạn gốc đến 3 tháng vẫn xem là tương đương tiền trên báo cáo tài chính.',
    ],
  ];
  /* Giấy tờ theo cặp tài khoản, dùng khi diễn giải không nói rõ. [mã, tên, Nợ, Có, giấy tờ, gợi ý] */
  const THEO_TK = [
    ['ck', 'x_ck_thuong_mai', /^5211/, /./],
    ['tl', 'x_hang_tra_lai', /^5212/, /./],
    ['gg', 'x_giam_gia', /^5213/, /./],
    ['gg2', 'x_giam_gia', /^511/, /^(131|11)/],
    ['den', 'x_den_hang', /^811/, /^(15|11|3388|33311)/],
    ['nccthieu', 'x_ncc_bu', /^1381/, /^331/],
    ['mat', 'x_mat_hang', /^1381/, /^(15|11)/],
    ['xl', 'x_mat_hang', /./, /^1381/],
    ['bu', 'x_bu_hang', /^632/, /^15[56]$/, l => /(^| )bu |doi hang/.test(nz(l.dg))],
    ['kh', 'x_tien_gui_ky_han', /^128[12]/, /^11/],
    ['kh2', 'x_tien_gui_ky_han', /^11/, /^128[12]/],
    ['bhtra', 'x_om_dau', /^11/, /^338[2-6]/],
    ['bhtra2', 'x_om_dau', /^338[2-6]/, /^334/],
    ['quy', 'x_quy_khen', /^(353|4211|421)/, /^(353|11|334|33[18])/],
  ];
  const NHOM_TK = [
    [
      't_ty_gia',
      'Chênh lệch tỷ giá, đánh giá lại ngoại tệ',
      /./,
      /./,
      ['*Bảng tính chênh lệch tỷ giá', 'Thông báo tỷ giá của ngân hàng'],
      (n, c) => /^413/.test(n) || /^413/.test(c),
    ],
    [
      't_gia_thanh',
      'Kết chuyển chi phí tính giá thành',
      /^(154|631)/,
      /^(62|154|631)/,
      ['*Bảng tính giá thành sản phẩm, dịch vụ', 'Bảng tập hợp chi phí theo đơn hàng'],
    ],
    ['t_khau_tru', 'Khấu trừ, bù trừ thuế', /^333/, /^(133|333)/, ['*Tờ khai thuế GTGT hoặc thông báo bù trừ của cơ quan thuế']],
    ['t_kc', 'Kết chuyển giảm trừ doanh thu', /^51/, /^521/, ['*Phiếu kế toán có chữ ký người lập, người duyệt']],
    [
      't_bu_tru',
      'Bù trừ công nợ',
      /^(131|331)/,
      /^(131|331)/,
      ['*Biên bản đối chiếu, bù trừ công nợ', 'Hợp đồng hoặc văn bản thỏa thuận bù trừ'],
    ],
    [
      't_du_phong',
      'Lập, hoàn nhập dự phòng',
      /./,
      /./,
      ['*Bảng tính dự phòng', '*Quyết định của giám đốc', 'Biên bản đối chiếu công nợ, kiểm kê hàng tồn'],
      (n, c) => (/^(6|15|24)/.test(n) && /^(229|352)/.test(c)) || (/^(229|352)/.test(n) && /^(6|7|13|12|15|22)/.test(c)),
    ],
    [
      't_trich_truoc',
      'Trích trước chi phí',
      /^(6|154|241|242)/,
      /^335/,
      ['*Bảng tính chi phí trích trước', '*Hợp đồng, dự toán hoặc thông báo làm căn cứ'],
    ],
    [
      't_dt_chua',
      'Phân bổ doanh thu nhận trước',
      /^3387/,
      /^(51|711)/,
      ['*Bảng phân bổ doanh thu chưa thực hiện', '*Hợp đồng dịch vụ nhiều kỳ'],
    ],
    [
      't_nhap_khau',
      'Thuế nhập khẩu, tiêu thụ đặc biệt tính vào giá mua',
      /^(15|21|24)/,
      /^333/,
      ['*Tờ khai hải quan', 'Giấy nộp tiền vào ngân sách'],
    ],
    [
      't_hoan_thue',
      'Cơ quan thuế hoàn tiền',
      /^11/,
      /^(133|333)/,
      ['*Quyết định hoàn thuế hoặc thông báo của cơ quan thuế', '*Giấy báo Có của ngân hàng'],
    ],
    [
      't_ncc_hoan',
      'Nhà cung cấp trả lại tiền',
      /^11/,
      /^331/,
      ['*Giấy báo Có hoặc phiếu thu', '*Biên bản thỏa thuận hoặc thanh lý hợp đồng'],
    ],
    [
      't_hoan_khach',
      'Trả lại tiền cho khách hàng',
      /^131/,
      /^11/,
      ['*Biên bản thỏa thuận hoặc thanh lý hợp đồng', '*Ủy nhiệm chi, giấy báo Nợ hoặc phiếu chi có chữ ký người nhận'],
    ],
    [
      't_thu_lai',
      'Thu lại khoản đã chi',
      /^11/,
      /^(334|6|154|241|242|811)/,
      ['*Giấy báo Có hoặc phiếu thu', '*Biên bản hoặc văn bản giải trình lý do thu lại'],
    ],
    [
      't_dau_tu',
      'Đầu tư chứng khoán, góp vốn vào nơi khác',
      /./,
      /./,
      ['*Hợp đồng góp vốn, chuyển nhượng hoặc lệnh mua bán', '*Chứng từ chuyển tiền', 'Quyết định của chủ sở hữu, hội đồng thành viên'],
      (n, c) => /^(121|22[128])/.test(n) || /^(121|22[128])/.test(c),
    ],
    [
      't_ts_dung',
      'Đưa tài sản cố định vào sử dụng',
      /^21/,
      /^(15|24)/,
      ['*Biên bản nghiệm thu, bàn giao tài sản', 'Quyết toán chi phí xây dựng, lắp đặt'],
    ],
    [
      't_noi_bo',
      'Thanh toán nội bộ với đơn vị phụ thuộc',
      /./,
      /./,
      ['*Chứng từ chuyển tiền, giao hàng giữa hai đơn vị', '*Biên bản đối chiếu nội bộ'],
      (n, c) => /^336/.test(n) || /^336/.test(c),
    ],
    [
      't_von_giam',
      'Giảm vốn, chia lợi nhuận, dùng quỹ',
      /^(41|42)/,
      /./,
      ['*Nghị quyết, quyết định của chủ sở hữu, hội đồng thành viên', '*Chứng từ chuyển tiền'],
    ],
    [
      't_khac_no',
      'Khoản phải trả khác, thu hộ, giữ hộ',
      /./,
      /^(3388|344|3387)/,
      ['*Hợp đồng, giấy đề nghị hoặc văn bản thỏa thuận', '*Chứng từ thu tiền, chuyển tiền', 'Bảng đối soát'],
    ],
    [
      't_khac_tra',
      'Trả khoản phải trả khác',
      /^(3388|344|335|3387|352)/,
      /./,
      [
        '*Hồ sơ của khoản đã ghi nhận trước đó',
        '*Ủy nhiệm chi, giấy báo Nợ hoặc phiếu chi có chữ ký người nhận',
        'Giấy xác nhận đã nhận đủ',
      ],
    ],
    [
      't_phai_thu',
      'Cho mượn, chi hộ, đặt cọc',
      /^(1388|244|1283|136)/,
      /./,
      ['*Hợp đồng, giấy mượn tiền hoặc thỏa thuận đặt cọc', '*Chứng từ chuyển tiền', 'Quyết định của chủ sở hữu, hội đồng thành viên'],
    ],
    [
      't_thu_khac',
      'Thu lại tiền cho mượn, đặt cọc',
      /^11/,
      /^(1388|244|1283|136)/,
      ['*Giấy báo Có hoặc phiếu thu', '*Hồ sơ cho mượn, đặt cọc ban đầu', 'Biên bản thanh lý'],
    ],
    [
      't_thu_nhap',
      'Thu nhập khác, doanh thu tài chính',
      /^(11|13|15|21|33)/,
      /^(711|515)/,
      [
        '*Chứng từ chứng minh khoản thu (hợp đồng, thông báo, biên bản)',
        '*Giấy báo Có hoặc phiếu thu',
        'Hóa đơn (nếu thuộc diện phải lập)',
      ],
    ],
    [
      't_nhap_kho',
      'Nhập kho, xuất kho, giá vốn',
      /^(15|632|621|627|641|642|154)/,
      /^(15|154|632|62)/,
      ['*Phiếu nhập kho hoặc phiếu xuất kho', 'Bảng tính giá vốn, giá thành'],
    ],
    [
      't_luong_tru',
      'Các khoản trừ vào lương',
      /^334/,
      /^(333|338|141|138)/,
      [
        '*Bảng lương có dòng khấu trừ',
        '*Căn cứ trừ (bảng tính thuế, bảo hiểm, quyết định bồi thường)',
        'Văn bản đồng ý của người lao động (trừ khoản khác)',
      ],
    ],
    [
      't_ts',
      'Ghi giảm tài sản, khấu hao, phân bổ',
      /./,
      /^(21|214|242|229)/,
      ['*Bảng tính khấu hao, phân bổ hoặc biên bản thanh lý', 'Quyết định của giám đốc'],
    ],
    [
      't_thue_phi',
      'Thuế, phí ghi vào chi phí',
      /^(6|8)/,
      /^333/,
      ['*Tờ khai, thông báo hoặc quyết định của cơ quan thuế', 'Giấy nộp tiền vào ngân sách'],
    ],
    [
      't_von',
      'Thay đổi vốn, lợi nhuận',
      /./,
      /^(41|42)/,
      [
        '*Nghị quyết, quyết định của chủ sở hữu, hội đồng thành viên',
        'Giấy chứng nhận đăng ký doanh nghiệp sau thay đổi',
        '*Chứng từ góp, chuyển vốn',
      ],
    ],
    [
      't_chung',
      'Bút toán khác',
      /./,
      /./,
      ['*Chứng từ gốc chứng minh nghiệp vụ (hợp đồng, biên bản, quyết định, bảng tính)', '*Phiếu kế toán có chữ ký người lập, người duyệt'],
    ],
  ];
  const giay = a => a.map(t => ({ t: t.replace(/^\*+/, ''), r: t[0] === '*' ? 1 : 0 }));
  THEM.forEach(k => {
    const id = 'x_' + k[0];
    KT.NV[id] = {
      hint:
        k[4]
          .slice(0, 3)
          .map(s => 'Nợ ' + s[0].replace(/\$/g, 'tiền') + ' / Có ' + s[1].replace(/\$/g, 'tiền'))
          .join('; ') + (k[7] ? '. ' + k[7] : ''),
      docs: giay(k[6]),
    };
    KT.NVNAME[id] = k[2];
  });
  NHOM_TK.forEach(k => {
    KT.NV[k[0]] = { hint: '', docs: giay(k[4]) };
    KT.NVNAME[k[0]] = k[1];
  });
  KT.SODO = THEM.map(k => ({
    grp: k[1],
    name: k[2],
    mdl: '*',
    kw: new RegExp('(^| )(' + k[3] + ')'),
    steps: k[4],
    tpl: k[5],
    note: k[7],
    kind: 'x_' + k[0],
  })).concat(KT.SODO);
  const TU_KHOA = THEM.filter(k => /^(dv_don_hang|quy_thien_tai|dv_van_phong)$/.test(k[0])).map(k => [
    new RegExp('(^| )(' + k[3] + ')'),
    'x_' + k[0],
  ]);
  /* phân loại: giữ kết quả cũ, chỉ điền khi trước đây bỏ trống hoặc khi diễn giải nói rõ là nghiệp vụ mới */
  KT.nvClassify.boc((tiep, l) => {
    const id = tiep();
    if (!l || l.tag) return id;
    const no = String(l.no || ''),
      c = String(l.co || ''),
      t = nz(l.dg);
    if (/^(chi_phi|mua_cp|mua_dvkhd|x_thanh_lap)$/.test(id)) {
      const h = TU_KHOA.find(x => x[0].test(t));
      if (h) return h[1];
      if (l.dh && /^(622|627|154)/.test(no)) return 'x_dv_don_hang';
    }
    if (/^(ban_hang|thu_kh)?$/.test(id) && /^5113/.test(c) && !/^3387/.test(no) && !l.vt) return 'x_ban_dich_vu';
    if (id || /^133/.test(no) || /^3331/.test(c) || !no || !c || /^911/.test(no) || /^911/.test(c)) return id;
    const h = THEO_TK.find(x => x[2].test(no) && x[3].test(c) && (!x[4] || x[4](l)));
    if (h) return h[1] === 'x_mat_hang' && /hu |hong|het han|huy/.test(t + ' ') ? 'x_hu_hang' : h[1];
    if ((/^632/.test(no) && /^15/.test(c)) || (/^15/.test(no) && /^632/.test(c))) return id; // giá vốn đi cùng hóa đơn bán, đã có phiếu xuất kho trong hồ sơ bán hàng
    return NHOM_TK.find(x => x[2].test(no) && x[3].test(c) && (!x[5] || x[5](no, c)))[0];
  });
  KT.nvDocs.boc((tiep, id, f0) => {
    if (id === 'ban_hang' && /^5113/.test((f0 || {}).dtk || '') && !(f0 || {}).vt) return tiep('x_ban_dich_vu');
    if (id === 'giam_tru_dt')
      return tiep({ 5211: 'x_ck_thuong_mai', 5212: 'x_hang_tra_lai', 5213: 'x_giam_gia' }[(f0 || {}).tk] || 'x_hang_tra_lai');
    return tiep(
      { kiem_ke: 'x_mat_hang', dv_dh: 'x_dv_don_hang', cong_tac: 'x_cong_tac', quy_pctt: 'x_quy_thien_tai' }[id] ||
        (id === 'su_co' ? 'x_' + (SU_CO_LOAI[(f0 || {}).loai] || 'mat_hang') : id),
      f0,
    );
  });

  /* ================= 4. MẪU NHẬP MỚI ================= */
  const F = {
    ng: { k: 'ng', t: 'Ngày chứng từ', type: 'date', req: 1 },
    dg: { k: 'dg', t: 'Diễn giải', type: 'text', req: 1 },
    hd: { k: 'hd', t: 'Số hóa đơn', type: 'text' },
    kh: { k: 'kh', t: 'Ký hiệu HĐ', type: 'text', ph: '1C26TAA' },
    nhd: { k: 'nhd', t: 'Ngày hóa đơn', type: 'date' },
    dt: (t, r) => ({ k: 'dt', t, type: 'partner', req: r }),
    so: (k, t, x) => Object.assign({ k, t, type: 'num' }, x),
    chon: (k, t, opts, def) => ({ k, t, type: 'select', opts, def }),
    thue: {
      k: 'thue',
      t: 'Thuế suất GTGT',
      type: 'select',
      opts: [
        ['10', '10%'],
        ['8', '8% (giảm 2%)'],
        ['5', '5%'],
        ['0', '0%'],
        ['KCT', 'Không chịu thuế'],
        ['', 'Không có hóa đơn GTGT'],
      ],
      def: '10',
    },
    tra: {
      k: 'tt',
      t: 'Trả bằng',
      type: 'select',
      opts: [
        ['331', 'Chưa trả'],
        ['112', 'Chuyển khoản'],
        ['111', 'Tiền mặt'],
      ],
      def: '331',
    },
  };
  const vat = (f0, b) => {
    const r = KT.rateOf(f0.thue);
    return r ? rnd(b * r) : 0;
  };
  const kho156 = f0 => (S().items.find(x => x.code === f0.vt) || {}).tk || '156';
  const SU_CO = [
    ['bu', 'Giao bù, giao hàng khác thay hàng lỗi cho khách', 'bu_hang', f0 => [{ no: '632', co: kho156(f0), vt: f0.vt, sl: f0.sl }]],
    ['nhanloi', 'Nhận lại hàng lỗi khách đổi', 'bu_hang', f0 => [{ no: kho156(f0), co: '632', vt: f0.vt, sl: f0.sl, st: f0.tien }]],
    ['dentien', 'Đền tiền cho khách', 'den_hang', f0 => [{ no: '811', co: f0.tt === '331' ? '3388' : f0.tt, st: f0.tien }]],
    [
      'denhang',
      'Đền hàng cho khách (có xuất hóa đơn)',
      'den_hang',
      f0 => {
        const t = vat(f0, f0.tien);
        return [{ no: '811', co: kho156(f0), vt: f0.vt, sl: f0.sl }].concat(
          t ? [{ no: '811', co: '33311', st: t, thue: f0.thue, gt: f0.tien, hd: f0.hd }] : [],
        );
      },
    ],
    ['mat', 'Hàng bị mất, thiếu, chờ xử lý', 'mat_hang', f0 => [{ no: '1381', co: kho156(f0), vt: f0.vt, sl: f0.sl }]],
    ['hu', 'Hàng hư, hết hạn, chờ xử lý', 'hu_hang', f0 => [{ no: '1381', co: kho156(f0), vt: f0.vt, sl: f0.sl }]],
    [
      'nguoiden',
      'Người làm mất, làm hư phải đền',
      'mat_hang',
      f0 => [{ no: S().employees.some(e => e.code === f0.dt) ? '334' : '1388', co: '1381', st: f0.tien }],
    ],
    ['chiu', 'Công ty chịu phần mất, hư', 'mat_hang', f0 => [{ no: '632', co: '1381', st: f0.tien }]],
    ['nccthieu', 'Nhà cung cấp giao thiếu so với hóa đơn', 'ncc_bu', f0 => [{ no: '1381', co: '331', st: f0.tien }]],
    ['nccbu', 'Nhà cung cấp giao bù hàng thiếu', 'ncc_bu', f0 => [{ no: kho156(f0), co: '1381', vt: f0.vt, sl: f0.sl, st: f0.tien }]],
  ];
  const SU_CO_LOAI = Object.fromEntries(SU_CO.map(x => [x[0], x[2]])),
    CAN_HANG = /^(bu|nhanloi|denhang|mat|hu|nccbu)$/,
    CAN_TIEN = /^(nhanloi|dentien|denhang|nguoiden|chiu|nccthieu|nccbu)$/;
  /** đi công tác: số ngày kể cả ngày đi, ngày về */
  const soNgay = (a, b) => (a && b && b >= a ? D.diff(a, b) + 1 : 1);
  KT.TPL.push(
    {
      id: 'dv_dh',
      grp: 'Mua vào',
      name: 'Thuê ngoài dịch vụ, nhân công cho một đơn hàng',
      pre: 'MH',
      hint: KT.NV.x_dv_don_hang.hint,
      fields: [
        F.ng,
        { k: 'dh', t: 'Mã đơn hàng, công trình', type: 'order', req: 1 },
        F.chon(
          'ai',
          'Thuê ai',
          [
            ['cty', 'Công ty, hộ kinh doanh có hóa đơn'],
            ['cn', 'Cá nhân, không có hóa đơn'],
          ],
          'cty',
        ),
        F.dt('Bên nhận việc', 1),
        F.so('tien', 'Số tiền (chưa thuế GTGT, trước thuế TNCN)', { req: 1 }),
        F.thue,
        F.hd,
        F.kh,
        F.nhd,
        F.chon(
          'ck',
          'Cá nhân có bản cam kết 08',
          [
            ['0', 'Không'],
            ['1', 'Có, chưa khấu trừ thuế'],
          ],
          '0',
        ),
        F.tra,
        F.dg,
      ],
      build: f0 => {
        const t133 = KT.cheDo(+f0.ng.slice(0, 4)) === '133',
          b = { ng: f0.ng, dg: f0.dg, dt: f0.dt, dh: f0.dh };
        if (f0.ai === 'cn') {
          const o = [Object.assign({ no: t133 ? '154' : '622', co: '334', st: f0.tien, vl: f0.ck === '1' ? 'ck' : 'auto' }, b)],
            th = f0.ck !== '1' && f0.tien >= H.vlNguong(f0.ng.slice(0, 7)) ? rnd(f0.tien * H.legalVal('thueKhauTruVangLai')) : 0;
          if (th)
            o.push(Object.assign({ vl: 'auto' }, b, { dg: 'Khấu trừ thuế TNCN 10% – ' + f0.dg, no: '334', co: '3335', st: th, dh: '' }));
          if (f0.tt !== '331')
            o.push(Object.assign({ vl: 'auto' }, b, { dg: 'Trả ' + f0.dg, no: '334', co: f0.tt, st: f0.tien - th, dh: '' }));
          return o;
        }
        const v = vat(f0, f0.tien),
          hd = { hd: f0.hd, kh: f0.kh, nhd: f0.nhd, thue: f0.thue, gt: f0.tien },
          o = [Object.assign({ no: t133 ? '154' : coTk('6277', '627'), co: f0.tt, st: f0.tien }, b, hd)];
        if (v) o.push(Object.assign({}, b, hd, { no: '1331', co: f0.tt, st: v, dh: '' }));
        return o;
      },
      info: () => 'Cuối tháng phần mềm gom vào 154 theo đơn hàng. Đơn có doanh thu hoặc có ngày hoàn thành thì tự chuyển sang giá vốn 632.',
    },
    {
      id: 'su_co',
      grp: 'Kho – Sản xuất',
      name: 'Hàng mất, hư, giao bù, đền bù',
      pre: 'PK',
      fields: [
        F.ng,
        F.chon(
          'loai',
          'Chuyện gì xảy ra',
          SU_CO.map(x => [x[0], x[1]]),
          'mat',
        ),
        F.dt('Khách, nhà cung cấp hoặc người phải đền'),
        { k: 'vt', t: 'Mã hàng', type: 'item' },
        F.so('sl', 'Số lượng'),
        F.so('tien', 'Số tiền (tiền đền, giá vốn hoặc giá tính thuế)'),
        Object.assign({}, F.thue, { def: '' }),
        F.hd,
        Object.assign({}, F.tra, { def: '112' }),
        F.dg,
      ],
      build: f0 => {
        if (CAN_HANG.test(f0.loai) && !(f0.vt && num(f0.sl))) throw new Error('Trường hợp này cần mã hàng và số lượng');
        if (CAN_TIEN.test(f0.loai) && !num(f0.tien)) throw new Error('Trường hợp này cần số tiền');
        return SU_CO.find(x => x[0] === f0.loai)[3](f0).map(l => Object.assign({ ng: f0.ng, dg: f0.dg, dt: f0.dt }, l));
      },
      info: f0 => (KT.NV['x_' + SU_CO_LOAI[f0.loai]] || {}).hint || '',
    },
    {
      id: 'cong_tac',
      grp: 'Thu – Chi',
      name: 'Thanh toán công tác phí',
      pre: 'PK',
      fields: [
        F.ng,
        F.dt('Người đi công tác', 1),
        { k: 'noi', t: 'Nơi đến', type: 'text', req: 1 },
        { k: 'di', t: 'Ngày đi', type: 'date', req: 1 },
        { k: 've', t: 'Ngày về', type: 'date', req: 1 },
        F.so('phu', 'Phụ cấp công tác một ngày, theo quy chế'),
        F.so('xe', 'Vé xe, máy bay, đi lại (chưa thuế)'),
        F.so('ks', 'Khách sạn (chưa thuế)'),
        F.so('vat', 'Thuế GTGT trên hóa đơn'),
        F.so('ung', 'Đã tạm ứng'),
        F.chon(
          'bp',
          'Bộ phận',
          [
            ['642', 'Quản lý'],
            ['641', 'Bán hàng'],
            ['627', 'Sản xuất, công trình'],
          ],
          '642',
        ),
        F.hd,
        F.dg,
      ],
      build: f0 => {
        const n = soNgay(f0.di, f0.ve),
          phu = rnd(num(f0.phu) * n),
          dv = rnd(num(f0.xe) + num(f0.ks)),
          v = rnd(f0.vat),
          tk8 = coTk(f0.bp + '8', f0.bp),
          tk7 = coTk(f0.bp + '7', f0.bp);
        let con = Math.min(num(f0.ung), phu + dv + v);
        if (!(phu + dv)) throw new Error('Chưa có khoản nào để thanh toán');
        const o = [],
          b = { ng: f0.ng, dt: f0.dt },
          chia = (no, st, dg, x) => {
            const u = Math.min(con, st);
            con -= u;
            if (u) o.push(Object.assign({}, b, x, { no, co: '141', st: u, dg }));
            if (st - u) o.push(Object.assign({}, b, x, { no, co: '3388', st: st - u, dg }));
          };
        if (dv) chia(tk7, dv, 'Vé, khách sạn công tác ' + f0.noi + ' – ' + f0.dg, { hd: f0.hd, gt: v ? dv : '' });
        if (v) chia('1331', v, 'Thuế GTGT công tác ' + f0.noi, { hd: f0.hd, gt: dv });
        if (phu) chia(tk8, phu, 'Phụ cấp công tác ' + n + ' ngày ' + f0.noi + ' – ' + f0.dg);
        return o;
      },
      info: f0 => {
        const n = soNgay(f0.di, f0.ve),
          t = rnd(num(f0.phu) * n + num(f0.xe) + num(f0.ks) + num(f0.vat)),
          u = num(f0.ung);
        return (
          n +
          ' ngày, tổng ' +
          f(t) +
          (u
            ? '. ' + (t > u ? 'Còn phải trả thêm ' + f(t - u) : t < u ? 'Người đi hoàn lại ' + f(u - t) : 'Vừa đủ tạm ứng')
            : '. Công ty trả lại người đi: Nợ 3388 / Có 112') +
          '. Bảng chấm công tự ghi “Công tác” cho các ngày này.'
        );
      },
      after: f0 => {
        if (!S().employees.some(e => e.code === f0.dt)) return;
        for (let d = f0.di; d <= f0.ve; d = D.addDays(d, 1)) CC.dat(f0.dt, d, 'CT');
      },
    },
    {
      id: 'quy_pctt',
      grp: 'Nghĩa vụ',
      name: 'Quỹ phòng, chống thiên tai',
      pre: 'PK',
      fields: [
        F.ng,
        F.so('ts', 'Tổng tài sản trên báo cáo tài chính năm trước'),
        F.so('nld', 'Số người lao động đóng'),
        F.so('nc', 'Số ngày làm việc trong tháng theo hợp đồng', { def: 26 }),
        F.chon(
          'tt',
          'Nộp tiền',
          [
            ['', 'Chưa nộp'],
            ['112', 'Nộp luôn bằng chuyển khoản'],
            ['111', 'Nộp luôn bằng tiền mặt'],
          ],
          '',
        ),
        F.dg,
      ],
      build: f0 => {
        const q = KT.quyThienTai(f0),
          o = [{ no: coTk('6425', '642'), co: '3388', st: q.cty, dg: 'Quỹ phòng, chống thiên tai phần công ty – ' + f0.dg }];
        if (q.nld) o.push({ no: '334', co: '3388', st: q.nld, dg: 'Quỹ phòng, chống thiên tai trừ lương ' + f0.nld + ' người – ' + f0.dg });
        if (f0.tt) o.push({ no: '3388', co: f0.tt, st: q.cty + q.nld, dg: 'Nộp quỹ phòng, chống thiên tai – ' + f0.dg });
        return o.map(l => Object.assign({ ng: f0.ng }, l));
      },
      info: f0 => {
        const q = KT.quyThienTai(f0);
        return 'Công ty đóng ' + f(q.cty) + ', mỗi người lao động ' + f(q.mot) + '. Mức theo Nghị định 78/2021, sửa đổi 2025, 2026.';
      },
    },
  );
  /** 0,02% tổng tài sản, tối thiểu 500 nghìn, tối đa 100 triệu; người lao động nửa ngày lương tối thiểu vùng */
  KT.quyThienTai = f0 => {
    const mot = rnd(H.legalAt((f0.ng || D.today()).slice(0, 7)).luongTT / 2 / (num(f0.nc) || 26));
    return { cty: Math.min(1e8, Math.max(5e5, rnd(num(f0.ts) * 0.0002))), mot, nld: mot * num(f0.nld) };
  };
  {
    const g = [];
    KT.TPL.forEach(t => {
      if (!g.includes(t.grp)) g.push(t.grp);
    });
    KT.TPL.sort((a, b) => g.indexOf(a.grp) - g.indexOf(b.grp));
    KT.TPL.forEach(t => {
      if (!t.hint) t.hint = KT.nvHint(t.id);
    });
  }

  /* ================= 5. GIẤY TỜ: DÒNG NÀO CÒN THIẾU, MẤT GÌ NẾU THIẾU ================= */
  const GT = (KT.gt = {});
  /** lấy giấy này ở đâu */
  GT.ds = (a, b) =>
    KT.rep
      .dangKy(a, b)
      .rows.filter(x => !x.auto && x.kem)
      .map(x => {
        const thieu = x.kem.filter(k => k.r && !k.ok);
        let cp = 0,
          vatV = 0;
        x.lines.forEach(l => {
          if (/^(6|811|154|241|242|21[13]|15[236])/.test(l.no) && !/^(6|15|242|154)/.test(l.co) && !(l.src || l).tn) cp += l.amt;
          if (/^133/.test(l.no)) vatV += l.amt;
        });
        return Object.assign({}, x, {
          thieu,
          cp: thieu.length ? cp : 0,
          vatV: thieu.some(k => /hóa đơn|ủy nhiệm|thanh toán/i.test(k.t)) ? vatV : 0,
        });
      });
  GT.tom = (a, b) => {
    const R = GT.ds(a, b),
      T = R.filter(x => x.thieu.length),
      cp = T.reduce((s, x) => s + x.cp, 0),
      v = T.reduce((s, x) => s + x.vatV, 0);
    let r = 0.2;
    try {
      r = KT.tax.rateTNDN(+b.slice(0, 4)).r || 0.2;
    } catch (e) {
      r = 0.2;
    }
    return { ds: T, n: T.length, tongSo: R.length, cp, vat: v, rate: r, tndn: rnd(cp * r) };
  };
  GT.co = (id, t, ok) => {
    KT.datGiay(id, t || '*', ok);
  };
  /** không xin được giấy tờ: loại khỏi chi phí được trừ, tờ khai TNDN tự cộng lại */
  GT.loai = id => {
    const i = id.lastIndexOf('|'),
      k = id.slice(0, i),
      d = id.slice(i + 1);
    let n = 0;
    S().journal.forEach(l => {
      if (l.ct === k && D.parse(l.ng) === d && /^(6|811)/.test(l.no || '') && !l.tag) {
        l.tn = 'KHL';
        n++;
      }
    });
    return n;
  };

  /* ================= 6. CHẤM CÔNG, LÀM THÊM, NGHỈ ================= */
  const CC = (KT.cc = {});
  /** ký hiệu: [mã, tên, hưởng lương công ty (công), ai trả khi nghỉ, giấy tờ] */
  CC.MA = [
    ['X', 'Đi làm', 1, ''],
    ['X2', 'Làm nửa ngày, nghỉ không lương nửa ngày', 0.5, 'Đơn xin nghỉ'],
    ['CT', 'Đi công tác', 1, 'Quyết định cử đi công tác, giấy đi đường'],
    ['H', 'Đi học, tập huấn', 1, 'Quyết định cử đi học'],
    ['XD', 'Làm ca đêm 8 giờ', 1, 'Bảng phân ca'],
    ['P', 'Nghỉ phép năm', 1, 'Đơn xin nghỉ phép được duyệt'],
    ['P2', 'Nghỉ phép nửa ngày', 1, 'Đơn xin nghỉ phép được duyệt'],
    ['L', 'Nghỉ lễ, tết', 1, 'Thông báo nghỉ lễ'],
    ['R', 'Việc riêng có lương (cưới, tang)', 1, 'Đơn, thiệp mời hoặc giấy báo tử'],
    ['NB', 'Nghỉ bù', 1, 'Thỏa thuận nghỉ bù'],
    ['NV', 'Ngừng việc do công ty', 1, 'Quyết định ngừng việc, thỏa thuận mức lương'],
    ['TN', 'Điều trị tai nạn lao động', 1, 'Biên bản điều tra tai nạn, giấy ra viện'],
    ['O', 'Nghỉ ốm, BHXH trả', 0, 'Giấy chứng nhận nghỉ việc hưởng BHXH hoặc giấy ra viện'],
    ['CO', 'Con ốm, BHXH trả', 0, 'Giấy ra viện hoặc giấy chứng nhận nghỉ việc chăm con'],
    ['TS', 'Thai sản, BHXH trả', 0, 'Giấy khai sinh hoặc giấy chứng sinh'],
    ['KT', 'Khám thai, BHXH trả', 0, 'Giấy chứng nhận nghỉ việc hưởng BHXH'],
    ['DS', 'Dưỡng sức, BHXH trả', 0, 'Danh sách đề nghị dưỡng sức'],
    ['K', 'Nghỉ không lương', 0, 'Đơn xin nghỉ không lương được duyệt'],
    ['KP', 'Nghỉ không phép', 0, 'Biên bản ghi nhận'],
  ];
  const MA = new Map(CC.MA.map(x => [x[0], x])),
    BHXH = /^(O|CO|TS|KT|DS)$/;
  /* lịch âm: ngày Sóc theo thuật toán thiên văn, múi giờ 7 */
  const PI = Math.PI,
    jd = (d, m, y) => {
      const a = Math.floor((14 - m) / 12),
        Y = y + 4800 - a,
        M = m + 12 * a - 3;
      return d + Math.floor((153 * M + 2) / 5) + 365 * Y + Math.floor(Y / 4) - Math.floor(Y / 100) + Math.floor(Y / 400) - 32045;
    };
  const tuJd = j => {
    const a = j + 32044,
      b = Math.floor((4 * a + 3) / 146097),
      c = a - Math.floor((b * 146097) / 4),
      d = Math.floor((4 * c + 3) / 1461),
      e = c - Math.floor((1461 * d) / 4),
      m = Math.floor((5 * e + 2) / 153);
    return D.iso(b * 100 + d - 4800 + Math.floor(m / 10), m + 3 - 12 * Math.floor(m / 10), e - Math.floor((153 * m + 2) / 5) + 1);
  };
  const soc = k => {
    const T = k / 1236.85,
      T2 = T * T,
      T3 = T2 * T,
      r = PI / 180;
    let J =
      2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3 + 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * r);
    const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3,
      N = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3,
      B = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
    let C =
      (0.1734 - 0.000393 * T) * Math.sin(M * r) +
      0.0021 * Math.sin(2 * r * M) -
      0.4068 * Math.sin(N * r) +
      0.0161 * Math.sin(r * 2 * N) -
      0.0004 * Math.sin(r * 3 * N) +
      0.0104 * Math.sin(r * 2 * B) -
      0.0051 * Math.sin(r * (M + N)) -
      0.0074 * Math.sin(r * (M - N)) +
      0.0004 * Math.sin(r * (2 * B + M)) -
      0.0004 * Math.sin(r * (2 * B - M)) -
      0.0006 * Math.sin(r * (2 * B + N)) +
      0.001 * Math.sin(r * (2 * B - N)) +
      0.0005 * Math.sin(r * (2 * N + M));
    const dt = -0.000278 + 0.000265 * T + 0.000262 * T2;
    return Math.floor(J + C - dt + 0.5 + 7 / 24);
  };
  const kinhDo = j => {
    const T = (j - 0.5 - 7 / 24 - 2451545) / 36525,
      r = PI / 180,
      M = 357.5291 + 35999.0503 * T - 0.0001559 * T * T,
      L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T * T,
      dl = (1.9146 - 0.004817 * T) * Math.sin(r * M) + 0.019993 * Math.sin(r * 2 * M) + 0.00029 * Math.sin(r * 3 * M);
    let L = (L0 + dl) * r;
    L -= 2 * PI * Math.floor(L / (2 * PI));
    return Math.floor((L / PI) * 6);
  };
  const thang11 = y => {
    const k = Math.floor((jd(31, 12, y) - 2415021) / 29.530588853),
      n = soc(k);
    return kinhDo(n) >= 9 ? soc(k - 1) : n;
  };
  /** ngày dương của một ngày âm (tháng thường) */
  CC.am = (d, m, y) => {
    let a, b;
    if (m < 11) {
      a = thang11(y - 1);
      b = thang11(y);
    } else {
      a = thang11(y);
      b = thang11(y + 1);
    }
    const k = Math.floor(0.5 + (a - 2415021.076998695) / 29.530588853);
    let off = m - 11;
    if (off < 0) off += 12;
    if (b - a > 365) {
      let i = 1,
        last,
        arc = kinhDo(soc(k + 1));
      do {
        last = arc;
        i++;
        arc = kinhDo(soc(k + i));
      } while (arc !== last && i < 14);
      if (off >= i - 1) off++;
    }
    return tuJd(soc(k + off) + d - 1);
  };
  /** ngày lễ hưởng nguyên lương trong năm: Bộ luật Lao động Điều 112; 24/11 từ 2026 theo Nghị quyết 28/2026/QH16. Người dùng đổi được từng ngày */
  const leCache = { k: '', v: {} };
  CC.le = y => {
    const sua = co().le || {},
      khoa = JSON.stringify(sua);
    if (leCache.k !== khoa) {
      leCache.k = khoa;
      leCache.v = {};
    }
    if (leCache.v[y]) return leCache.v[y];
    const m = {},
      t = CC.am(1, 1, y);
    m[y + '-01-01'] = 'Tết Dương lịch';
    for (let i = -1; i < 4; i++) m[D.addDays(t, i)] = 'Tết Nguyên đán';
    m[CC.am(10, 3, y)] = 'Giỗ Tổ Hùng Vương';
    m[y + '-04-30'] = 'Ngày Chiến thắng';
    m[y + '-05-01'] = 'Quốc tế Lao động';
    m[y + '-09-01'] = 'Quốc khánh';
    m[y + '-09-02'] = 'Quốc khánh';
    if (y >= 2026) m[y + '-11-24'] = 'Ngày Văn hóa Việt Nam';
    Object.keys(sua)
      .filter(d => d.startsWith(y + '-'))
      .forEach(d => {
        if (sua[d]) m[d] = m[d] || 'Ngày nghỉ lễ';
        else delete m[d];
      });
    return (leCache.v[y] = m);
  };
  const thu = d => new Date(d + 'T00:00:00Z').getUTCDay(),
    nghiTuan = d => thu(d) === 0 || (co().nghiTuan === 'T7CN' && thu(d) === 6);
  /** ngày nghỉ bù: lễ trùng ngày nghỉ tuần thì nghỉ vào ngày làm việc liền sau */
  const nghiBu = y => {
    const L = Object.assign({}, CC.le(y - 1), CC.le(y)),
      bu = new Set();
    Object.keys(L)
      .sort()
      .filter(nghiTuan)
      .forEach(d => {
        let n = D.addDays(d, 1);
        while (L[n] || nghiTuan(n) || bu.has(n)) n = D.addDays(n, 1);
        bu.add(n);
      });
    return bu;
  };
  const buCache = {};
  /** loại ngày: le, bu (nghỉ bù lễ trùng ngày nghỉ tuần), tuan, thuong */
  CC.loaiNgay = d => {
    const y = +d.slice(0, 4),
      L = CC.le(y),
      k = y + leCache.k + co().nghiTuan;
    if (L[d]) return 'le';
    if (nghiTuan(d)) return 'tuan';
    if (buCache.k !== k) {
      buCache.k = k;
      buCache.v = nghiBu(y);
    }
    return buCache.v.has(d) ? 'bu' : 'thuong';
  };
  CC.ngay = ym => Array.from({ length: +D.eom(ym).slice(8) }, (_, i) => ym + '-' + String(i + 1).padStart(2, '0'));
  CC.chuan = ym => CC.ngay(ym).filter(d => !nghiTuan(d)).length;
  const rec = (code, ym, tao) => {
    const p = S().payroll[ym] || (tao ? (S().payroll[ym] = { rows: {}, std: CC.chuan(ym) }) : null);
    if (!p) return {};
    return p.rows[code] || (tao ? (p.rows[code] = {}) : {});
  };
  CC.dung = (code, ym) => {
    const r = rec(code, ym);
    return !!(r.cc || r.lt);
  };
  const demNgay = (e, ym) => CC.ngay(ym).filter(d => !nghiTuan(d) && conLam(e, d)).length;
  const leThang = {};
  /** các ngày lễ, nghỉ bù rơi vào ngày làm việc của tháng, nhớ lại vì bảng lương hỏi cho từng người */
  const ngayLe = ym => {
    CC.le(+ym.slice(0, 4));
    const k = leCache.k + co().nghiTuan;
    if (leThang.k !== k) Object.assign(leThang, { k, v: {} });
    return (leThang.v[ym] = leThang.v[ym] || CC.ngay(ym).filter(d => !nghiTuan(d) && /^(le|bu)$/.test(CC.loaiNgay(d))));
  };
  H.congDu.boc((tiep, e, ym, std) =>
    (e.vao || '') > D.bom(ym) || (e.nghi && e.nghi < D.eom(ym))
      ? Math.round((demNgay(e, ym) / CC.chuan(ym)) * std * 100) / 100
      : tiep(e, ym, std),
  );
  H.ngayDi.boc((tiep, e, ym, r, cong) => {
    if (!e.code || !(r.cc || r.lt)) return Math.max(0, tiep(e, ym, r, cong) - ngayLe(ym).filter(d => conLam(e, d)).length);
    return CC.ngay(ym).reduce((n, d) => {
      const m = CC.ma(e, d, r);
      return n + (/^(X|CT|H|XD)$/.test(m) ? 1 : /^(X2|P2)$/.test(m) ? 0.5 : 0);
    }, 0);
  });
  const conLam = (e, d) => (!e.vao || d >= e.vao) && (!e.nghi || d <= e.nghi);
  /** ký hiệu của một ngày: đã chấm, hoặc mặc định theo lịch */
  CC.ma = (e, d, r) => {
    if (!conLam(e, d)) return '-';
    const c = (r || rec(e.code, d.slice(0, 7))).cc;
    if (c && c[d.slice(8)]) return c[d.slice(8)];
    const k = CC.loaiNgay(d);
    return k === 'tuan' ? '' : k === 'le' || k === 'bu' ? 'L' : 'X';
  };
  CC.dat = (code, d, ma) => {
    const e = S().employees.find(x => x.code === code);
    if (!e || !conLam(e, d)) return;
    const r = rec(code, d.slice(0, 7), true),
      k = d.slice(8);
    r.cc = r.cc || {};
    delete r.cc[k];
    if (ma && CC.ma(e, d, r) !== ma) r.cc[k] = ma;
    CC.ap(code, d.slice(0, 7));
  };
  const gio = s => {
    const m = /^(\d{1,2})[:h.]?(\d{0,2})$/.exec(String(s || '').trim());
    return m && +m[1] <= 24 ? +m[1] + (+m[2] || 0) / 60 : null;
  };
  /** tách giờ làm thêm thành giờ ngày và giờ đêm (22h đến 6h) */
  CC.tachGio = (tu, den) => {
    let a = gio(tu),
      b = gio(den);
    if (a == null || b == null) return null;
    if (b <= a) b += 24;
    const giao = (x, y) => Math.max(0, Math.min(b, y) - Math.max(a, x)),
      dem = giao(0, 6) + giao(22, 30) + giao(46, 54);
    return { ngay: Math.round((b - a - dem) * 100) / 100, dem: Math.round(dem * 100) / 100 };
  };
  /** hệ số tối thiểu: Bộ luật Lao động Điều 98, NĐ 145/2020 Điều 55, 57 */
  CC.HS = {
    thuong: { ngay: 1.5, dem: 2, dem2: 2.1 },
    tuan: { ngay: 2, dem: 2.7, dem2: 2.7 },
    bu: { ngay: 2, dem: 2.7, dem2: 2.7 },
    le: { ngay: 3, dem: 3.9, dem2: 3.9 },
  };
  /** trả thêm khi làm ban đêm trong giờ bình thường */
  CC.PHU_DEM = 0.3;
  CC.TEN = { thuong: 'Ngày thường', tuan: 'Ngày nghỉ tuần', bu: 'Ngày nghỉ bù lễ', le: 'Ngày lễ, tết' };
  CC.luongGio = (e, ym) => {
    return (num(e.luongCB) + num(e.phuCap) + H.khoanSum(e, ym).bh) / H.std(ym) / 8;
  };
  /** tính một người trong tháng */
  CC.tinh = (e, ym) => {
    const r = rec(e.code, ym),
      g = CC.luongGio(e, ym),
      o = { cong: 0, dem: {}, kl: 0, bh: 0, phep: 0, ot: [], gioOT: 0, tienOT: 0, canh: [], gio: g };
    let khongTra = 0;
    const otNgay = {};
    const them = (d, ngay, dem, vi) => {
      const k = CC.loaiNgay(d),
        h = CC.HS[k],
        tien = rnd(g * (ngay * h.ngay + dem * (ngay ? h.dem2 : h.dem)));
      o.ot.push({ d, k, ngay, dem, hs: [ngay ? h.ngay : 0, dem ? (ngay ? h.dem2 : h.dem) : 0], tien, vi });
      o.gioOT += ngay + dem;
      o.tienOT += tien;
      otNgay[d] = (otNgay[d] || 0) + ngay + dem;
    };
    /* ca đêm bình thường: công đã tính, chỉ trả thêm 30%, không tính vào giờ làm thêm */
    const caDem = d => {
      const tien = rnd(g * 8 * CC.PHU_DEM);
      o.ot.push({ d, k: 'thuong', ngay: 0, dem: 8, hs: [0, CC.PHU_DEM], tien, vi: 'Phụ cấp ca đêm' });
      o.tienOT += tien;
    };
    CC.ngay(ym).forEach(d => {
      const m = CC.ma(e, d, r),
        k = CC.loaiNgay(d);
      if (m === '-') {
        if (k !== 'tuan') khongTra++;
        return;
      }
      if (!m) return;
      o.dem[m] = (o.dem[m] || 0) + 1;
      const x = MA.get(m);
      if (!x) return;
      if (k === 'tuan') {
        if (m === 'X') them(d, 8, 0, 'Đi làm ngày nghỉ tuần');
        if (m === 'XD') them(d, 0, 8, 'Ca đêm ngày nghỉ tuần');
        return;
      }
      if (m === 'XD') {
        if (k === 'thuong') caDem(d);
        else them(d, 0, 8, 'Ca đêm ' + CC.TEN[k].toLowerCase());
      }
      const trongTuan = !nghiTuan(d); // lễ trùng ngày nghỉ tuần không cộng công, ngày nghỉ bù đã được cộng
      if ((k === 'le' || k === 'bu') && m === 'X') {
        o.cong += trongTuan ? 1 : 0;
        them(d, 8, 0, 'Đi làm ' + CC.TEN[k].toLowerCase());
        return;
      }
      if (!trongTuan) return;
      o.cong += x[2];
      if (m === 'P') o.phep += 1;
      if (m === 'P2') o.phep += 0.5;
      if (x[2] < 1) {
        khongTra += x[2] ? 0 : 1;
        if (BHXH.test(m)) o.bh++;
        else o.kl += 1 - x[2];
      }
    });
    (r.lt || []).forEach(x => {
      const q = CC.tachGio(x.tu, x.den);
      if (q) them(x.d, q.ngay, q.dem, x.vi || 'Làm thêm ' + x.tu + ' đến ' + x.den);
    });
    o.khongTra = khongTra;
    const dauLam = e.vao && e.vao.slice(0, 7) === ym;
    o.khongBH = khongTra >= 14 && !(dauLam && (o.dem.O || 0) >= 14);
    Object.keys(otNgay).forEach(d => {
      const k = CC.loaiNgay(d),
        h = otNgay[d];
      if (k === 'thuong' && h > 4) o.canh.push('Ngày ' + daySo(d).slice(0, 5) + ' làm thêm ' + h + ' giờ, luật cho tối đa 4 giờ');
      if (k !== 'thuong' && h > 12) o.canh.push('Ngày ' + daySo(d).slice(0, 5) + ' làm ' + h + ' giờ, tối đa 12 giờ');
    });
    if (o.gioOT > 40) o.canh.push('Làm thêm ' + f(o.gioOT) + ' giờ trong tháng, tối đa 40 giờ');
    if (o.dem.KP >= 5) o.canh.push('Nghỉ không phép ' + o.dem.KP + ' ngày: từ 5 ngày cộng dồn trong 30 ngày có thể xử lý kỷ luật sa thải');
    return o;
  };
  /** đưa kết quả chấm công sang bảng lương; bút toán lương tự cập nhật theo */
  CC.ap = (code, ym) => {
    const e = S().employees.find(x => x.code === code);
    if (!e || !CC.dung(code, ym)) return;
    const p = S().payroll[ym];
    if (!num(p.std)) p.std = CC.chuan(ym);
    const r = p.rows[code],
      o = CC.tinh(e, ym);
    r.ngayCong = Math.round((o.cong / CC.chuan(ym)) * num(p.std) * 100) / 100;
    r.ot = o.tienOT;
    r.gioOT = Math.round(o.gioOT * 100) / 100;
    if (o.khongBH) {
      if (!r.khongDongBH) r.ccBH = 1;
      r.khongDongBH = true;
    } else if (r.ccBH) {
      r.khongDongBH = false;
      delete r.ccBH;
    }
  };
  CC.apThang = ym => S().employees.forEach(e => CC.ap(e.code, ym));
  /** phép năm: 12 ngày, thêm 1 ngày mỗi 5 năm làm việc, năm đầu tính theo số tháng */
  CC.phep = (e, y) => {
    const vao = e.vao || y + '-01-01',
      nam = Math.max(0, y - +vao.slice(0, 4)),
      thang = vao.slice(0, 4) === String(y) ? 13 - +vao.slice(5, 7) : 12,
      duoc = Math.round(((12 + Math.floor(nam / 5)) * Math.max(0, thang)) / 12);
    let dung = 0;
    for (let m = 1; m <= 12; m++) {
      const c = rec(e.code, y + '-' + String(m).padStart(2, '0')).cc || {};
      Object.values(c).forEach(k => {
        dung += k === 'P' ? 1 : k === 'P2' ? 0.5 : 0;
      });
    }
    return { duoc, dung, con: duoc - dung };
  };
  CC.otNam = (code, y) => {
    let g = 0;
    for (let m = 1; m <= 12; m++) g += num(rec(code, y + '-' + String(m).padStart(2, '0')).gioOT);
    return g;
  };
  /** tiền BHXH chi trả, ước tính để báo trước cho người lao động */
  CC.bhTra = (e, ym) => {
    const c = H.calcEmp(e, D.addMonths(ym, -1), { khongDongBH: false }),
      b = c.baseBH,
      m = CC.tinh(e, ym).dem,
      R = [];
    if (!b) return R;
    const n = (m.O || 0) + (m.CO || 0);
    if (n) R.push(['Ốm, con ốm ' + n + ' ngày', rnd((b / 24) * 0.75 * n), '75% lương đóng bảo hiểm tháng trước, chia 24, nhân số ngày']);
    if (m.TS) {
      const chuan = CC.chuan(ym);
      R.push([
        'Thai sản ' + m.TS + ' ngày',
        rnd(m.TS >= chuan - 2 ? b : (b / 24) * m.TS),
        '100% bình quân lương đóng bảo hiểm 6 tháng gần nhất',
      ]);
    }
    if (m.KT) R.push(['Khám thai ' + m.KT + ' ngày', rnd((b / 24) * m.KT), '100% bình quân 6 tháng, chia 24']);
    if (m.DS) R.push(['Dưỡng sức ' + m.DS + ' ngày', rnd(H.legalAt(ym).luongCoSo * 0.3 * m.DS), '30% mức tham chiếu mỗi ngày']);
    return R;
  };

  /** tình huống lao động: [nhóm, tình huống, công ty trả lương, bảo hiểm tháng đó, thuế TNCN, giấy tờ, bút toán, ký hiệu chấm công] */
  CC.TH = [
    [
      'Làm thêm, làm đêm',
      'Tăng ca ngày thường',
      '150% lương giờ, ban đêm 200%, đêm sau khi đã tăng ca ban ngày 210%',
      'Không tính vào lương đóng',
      'Miễn thuế',
      'Văn bản đồng ý làm thêm, bảng chấm công làm thêm',
      'Nợ 622, 641, 642 / Có 334',
      '',
    ],
    [
      'Làm thêm, làm đêm',
      'Làm ngày nghỉ hằng tuần',
      '200%, ban đêm 270%',
      'Không tính',
      'Miễn thuế',
      'Văn bản đồng ý làm thêm, bảng chấm công',
      'Nợ chi phí / Có 334',
      'X',
    ],
    [
      'Làm thêm, làm đêm',
      'Làm ngày lễ, tết',
      '300% chưa kể tiền lương của ngày lễ, ban đêm 390%',
      'Không tính',
      'Miễn thuế',
      'Quyết định phân công trực lễ, bảng chấm công',
      'Nợ chi phí / Có 334',
      'X',
    ],
    [
      'Làm thêm, làm đêm',
      'Ca đêm bình thường, không phải làm thêm',
      'Thêm ít nhất 30% lương giờ',
      'Không tính phần thêm',
      'Miễn phần trả thêm',
      'Bảng phân ca, bảng chấm công',
      'Nợ chi phí / Có 334',
      'XD',
    ],
    [
      'Nghỉ có lương',
      'Phép năm',
      '100%. 12 ngày một năm, thêm 1 ngày mỗi 5 năm',
      'Đóng bình thường',
      'Chịu thuế như lương',
      'Đơn nghỉ phép được duyệt',
      'Nằm trong lương',
      'P',
    ],
    [
      'Nghỉ có lương',
      'Lễ, tết',
      '100%. Từ 2026 là 12 ngày, có thêm 24/11',
      'Đóng bình thường',
      'Như lương',
      'Thông báo nghỉ lễ',
      'Nằm trong lương',
      'L',
    ],
    [
      'Nghỉ có lương',
      'Kết hôn 3 ngày; con kết hôn 1 ngày; cha mẹ, vợ chồng, con mất 3 ngày',
      '100%',
      'Đóng bình thường',
      'Như lương',
      'Đơn, thiệp cưới hoặc giấy báo tử',
      'Nằm trong lương',
      'R',
    ],
    [
      'Nghỉ có lương',
      'Ngừng việc do lỗi công ty',
      '100% nếu do công ty. Do điện, thiên tai thì thỏa thuận, 14 ngày đầu không thấp hơn lương tối thiểu',
      'Đóng bình thường',
      'Như lương',
      'Quyết định ngừng việc, thỏa thuận',
      'Nợ chi phí / Có 334',
      'NV',
    ],
    [
      'Nghỉ có lương',
      'Phép chưa nghỉ hết khi thôi việc',
      'Trả tiền cho ngày chưa nghỉ',
      'Không tính',
      'Xem Phân loại thu nhập',
      'Bảng tính phép, quyết định thôi việc',
      'Nợ chi phí / Có 334',
      '',
    ],
    [
      'Nghỉ không lương',
      'Dưới 14 ngày làm việc trong tháng',
      'Trừ theo ngày',
      'Vẫn đóng cả tháng',
      'Theo số thực nhận',
      'Đơn xin nghỉ được duyệt',
      'Lương giảm theo công',
      'K',
    ],
    [
      'Nghỉ không lương',
      'Từ 14 ngày làm việc trở lên trong tháng',
      'Trừ theo ngày',
      'Không đóng tháng đó, trừ khi hai bên thỏa thuận đóng. Báo giảm',
      'Theo số thực nhận',
      'Đơn, quyết định cho nghỉ, hồ sơ báo giảm',
      'Không trích 338',
      'K',
    ],
    [
      'BHXH trả',
      'Ốm đau, tai nạn không phải do lao động',
      'Không phải trả',
      'Nghỉ từ 14 ngày thì không đóng, vẫn dùng được thẻ BHYT',
      'Miễn thuế',
      'Giấy nghỉ việc hưởng BHXH hoặc giấy ra viện. Người lao động nộp trong 45 ngày, công ty nộp BHXH trong 7 ngày làm việc',
      'Nợ 112 / Có 3383; Nợ 3383 / Có 334',
      'O',
    ],
    [
      'BHXH trả',
      'Con dưới 7 tuổi ốm',
      'Không phải trả',
      'Như ốm đau. Con dưới 3 tuổi tối đa 20 ngày một năm, từ 3 đến dưới 7 tuổi 15 ngày',
      'Miễn thuế',
      'Giấy ra viện, giấy chứng nhận nghỉ chăm con',
      'Như ốm đau',
      'CO',
    ],
    [
      'BHXH trả',
      'Sinh con',
      'Không phải trả. Nghỉ 6 tháng, sinh con thứ hai từ 01/7/2026 là 7 tháng',
      'Không đóng, thời gian nghỉ vẫn tính là có đóng',
      'Miễn thuế',
      'Giấy khai sinh hoặc giấy chứng sinh, danh sách đề nghị',
      'Như ốm đau',
      'TS',
    ],
    [
      'BHXH trả',
      'Vợ sinh con, người lao động nam',
      'Không phải trả. 5 ngày, sinh mổ 7 ngày, sinh đôi hoặc con thứ hai 10 ngày',
      'Đóng nếu nghỉ dưới 14 ngày',
      'Miễn thuế',
      'Giấy khai sinh hoặc giấy chứng sinh',
      'Như ốm đau',
      'TS',
    ],
    [
      'BHXH trả',
      'Dưỡng sức sau ốm, sau sinh',
      'Không phải trả',
      'Đóng nếu nghỉ dưới 14 ngày',
      'Miễn thuế',
      'Danh sách đề nghị, trong thời hạn 30 ngày đầu trở lại làm',
      'Như ốm đau',
      'DS',
    ],
    [
      'Tai nạn lao động',
      'Tai nạn khi đang làm việc',
      'Trả đủ lương khi điều trị và chi phí y tế ngoài BHYT',
      'Đóng bình thường',
      'Trợ cấp miễn thuế',
      'Biên bản điều tra tai nạn, hồ sơ bệnh án, giám định',
      'Nợ chi phí / Có 334',
      'TN',
    ],
    [
      'Hợp đồng',
      'Thử việc bằng hợp đồng riêng',
      'Ít nhất 85% lương',
      'Chưa đóng',
      'Từ 5 triệu một lần khấu trừ 10%, hoặc cam kết 08',
      'Hợp đồng thử việc, đánh giá kết quả',
      'Nợ chi phí / Có 334',
      '',
    ],
    [
      'Hợp đồng',
      'Làm bán thời gian',
      'Theo giờ',
      'Đóng nếu lương tháng từ mức tham chiếu (2.530.000 từ 01/7/2026)',
      'Như lương',
      'Hợp đồng lao động không trọn thời gian',
      'Nợ chi phí / Có 334',
      '',
    ],
    [
      'Hợp đồng',
      'Khoán việc, thời vụ không phải lao động',
      'Theo hợp đồng',
      'Không đóng. Nếu có trả công và chịu sự quản lý thì bị coi là hợp đồng lao động',
      'Từ 5 triệu một lần khấu trừ 10%, hoặc cam kết 08',
      'Hợp đồng khoán, nghiệm thu, CCCD',
      'Nợ 622, 642 / Có 334',
      '',
    ],
    [
      'Hợp đồng',
      'Giám đốc, chủ công ty có nhận lương',
      'Theo quyết định',
      'Đóng như người lao động, kể cả BHYT',
      'Khấu trừ như lương. Chủ công ty một thành viên thì không tính',
      'Quyết định bổ nhiệm, mức lương',
      'Nợ 6421 / Có 334. Chủ TNHH một thành viên: gắn nhãn LUONG vì không được trừ',
      '',
    ],
    [
      'Hợp đồng',
      'Giám đốc, chủ công ty không nhận lương',
      'Không trả',
      'Từ 01/7/2025 vẫn thuộc diện bắt buộc: BHXH 25% và BHYT 4,5% trên mức tự chọn, từ mức tham chiếu đến 20 lần, tự trả toàn bộ. Miễn nếu đã đủ tuổi hưu hoặc đóng ở nơi khác',
      'Không',
      'Đăng ký tham gia, quyết định không hưởng lương',
      'Công ty nộp hộ: Nợ 1388 / Có 112',
      '',
    ],
    [
      'Nghỉ việc',
      'Thôi việc, chấm dứt hợp đồng',
      'Trả hết trong 14 ngày làm việc. Trợ cấp thôi việc cho thời gian chưa đóng BHTN',
      'Báo giảm, chốt sổ BHXH',
      'Phần vượt mức luật từ 5 triệu khấu trừ 10%',
      'Đơn hoặc quyết định thôi việc, biên bản bàn giao, thanh lý',
      'Nợ 6421 / Có 334',
      '',
    ],
  ];

  /* ================= 7. KIỂM KÊ ĐỊNH KỲ ================= */
  const KK = (KT.kk = {});
  KK.dl = d => {
    const o = kho();
    o.kk = o.kk || {};
    return (o.kk[d] = o.kk[d] || { quy: {}, hang: {}, ts: {}, nh: {} });
  };
  KK.MENH = [500000, 200000, 100000, 50000, 20000, 10000, 5000, 2000, 1000, 500];
  KK.quy = d => {
    const o = KK.dl(d),
      so = rnd(KT.compute().bal('111', d)),
      dem = Object.keys(o.quy).length ? KK.MENH.reduce((s, m) => s + m * num(o.quy[m]), 0) : null;
    return { so, dem, lech: dem == null ? null : dem - so };
  };
  KK.hang = d => {
    const o = KK.dl(d);
    return KT.rep
      .nxt(d.slice(0, 4) + '-01-01', d)
      .rows.filter(r => r.vt && (Math.abs(r.cq) > 1e-6 || o.hang[r.vt] != null))
      .map(r => {
        const x = o.hang[r.vt],
          dem = x == null || x === '' ? null : num(x),
          dg = r.cq ? r.cv / r.cq : r.dg || 0;
        return {
          vt: r.vt,
          ten: r.name,
          dvt: r.unit,
          so: r.cq,
          gt: r.cv,
          dem,
          lech: dem == null ? null : Math.round((dem - r.cq) * 1000) / 1000,
          dg,
        };
      });
  };
  KK.ts = d =>
    S()
      .assets.filter(a => (!a.batDau || a.batDau <= d) && (!a.thanhLy || a.thanhLy > d))
      .map(a => ({ ma: a.code, ten: a.name, ng: num(a.nguyenGia), loai: 'Tài sản cố định' }))
      .concat(
        S()
          .prepaids.filter(p => !p.tu || p.tu <= d)
          .map(p => ({ ma: p.code, ten: p.name, ng: num(p.gia), loai: 'Đồ dùng, chờ phân bổ' })),
      );
  KK.nh = d => {
    const L = KT.compute(),
      o = KK.dl(d);
    return S()
      .accounts.map(a => a.code)
      .filter(
        c =>
          /^112/.test(c) &&
          !S().accounts.some(a => a.code !== c && a.code.startsWith(c) && Math.abs(L.bal(a.code, d)) > 0.5) &&
          Math.abs(L.bal(c, d)) > 0.5,
      )
      .map(tk => {
        const so = rnd(L.bal(tk, d)),
          x = o.nh[tk];
        return { tk, so, dem: x == null || x === '' ? null : num(x), lech: x == null || x === '' ? null : num(x) - so };
      });
  };
  const quaKho = vt => (S().items.find(i => i.code === vt) || {}).tk || '156';
  /** bút toán chênh lệch: thiếu Nợ 1381, thừa Có 3381. Chỉ ghi khi người dùng bấm */
  KK.butToan = (d, loai) => {
    const o = [],
      ln = (no, c, x) => o.push(Object.assign({ ng: d, no, co: c, dg: 'Kiểm kê ngày ' + daySo(d) }, x));
    if (loai === 'quy') {
      const q = KK.quy(d);
      if (q.lech < 0) ln('1381', '111', { st: -q.lech, dg: 'Quỹ thiếu khi kiểm kê ngày ' + daySo(d) });
      if (q.lech > 0) ln('111', '3381', { st: q.lech, dg: 'Quỹ thừa khi kiểm kê ngày ' + daySo(d) });
    }
    if (loai === 'hang')
      KK.hang(d).forEach(h => {
        if (h.lech < 0) ln('1381', quaKho(h.vt), { vt: h.vt, sl: -h.lech, dg: 'Thiếu ' + h.ten + ' khi kiểm kê ngày ' + daySo(d) });
        if (h.lech > 0)
          ln(quaKho(h.vt), '3381', { vt: h.vt, sl: h.lech, st: rnd(h.lech * h.dg), dg: 'Thừa ' + h.ten + ' khi kiểm kê ngày ' + daySo(d) });
      });
    return o;
  };
  KK.ghi = (d, loai) => {
    const o = KK.butToan(d, loai);
    if (o.length) {
      const ct = A.nextCt('KK', +d.slice(0, 4));
      o.forEach(l => {
        l.ct = ct;
        l.id = KT.newId();
        S().journal.push(l);
      });
    }
    return o.length;
  };
  /** lưu vào sổ kiểm kê */
  KK.vaoSo = (d, loai, so, tt, xl) => {
    const q = (S().soql = S().soql || {}),
      R = (q.kiemke = q.kiemke || []);
    let r = R.find(x => x.ngay === d && x.loai === loai);
    if (!r) R.push((r = { ngay: d, loai }));
    Object.assign(r, { so, tt, nguoi: r.nguoi || co().thuQuy || co().giamDoc || '', xl: xl || r.xl || '' });
  };
  KK.daKiem = (d, loai) => ((S().soql || {}).kiemke || []).some(r => r.ngay === d && r.loai === loai && r.tt !== '' && r.tt != null);

  /* ================= 8. KIỂM SOÁT NỘI BỘ, HỒ SƠ KHI BỊ KIỂM TRA ================= */
  const KS = (KT.ks = {});
  const an = (g, k) => {
    try {
      return g();
    } catch (e) {
      console.error(e);
      return k;
    }
  };
  /** các chốt kiểm soát tính thẳng từ sổ: { t, vi, kq: ok|can|loi|tay, ct, go } */
  KS.chot = KT.lop(y => {
    const [a, b0] = D.yRange(y),
      L = KT.compute(),
      b = [b0, L.last || b0].sort()[0],
      R = [],
      add = (nhom, t, kq, ct, go, vi) => R.push({ nhom, t, kq, ct, go, vi }),
      dk = KT.rep.dangKy(a, b0),
      is = L.issues,
      q = KT.ls.quy(),
      g = GT.tom(a, b0),
      th = num(S().legal.tndn.nguongTienMat) || 5e6;
    const tm = L.lines.filter(
        l =>
          l.date >= a && l.date <= b0 && /^111/.test(l.co) && /^(6|15|21|24|331|334|811)/.test(l.no) && l.amt >= th && l.tn !== 'TIENMAT',
      ),
      trung = is.filter(i => i.code === 'W15' && !/^(SX|KC|BL|KH|PB|TH)/.test(i.ct || '')).length,
      thang = [];
    for (let m = [a.slice(0, 7), (L.first || a).slice(0, 7)].sort()[1]; m <= b.slice(0, 7); m = D.addMonths(m, 1))
      if (L.first) thang.push(m);
    const chuaKiem = thang.filter(
        m => D.eom(m) <= D.today() && Math.abs(L.bal('111', D.eom(m))) > 0.5 && !KK.daKiem(D.eom(m), 'Quỹ tiền mặt'),
      ),
      ung = an(() => KT.rep.qlTamUng(a, b0).rows.filter(r => num(r.ck) > 0 && r._cls !== 'tot'), []),
      khoa = S().lockedUntil,
      rec0 = S().journal.length ? an(() => KT.recon().bad.length, 0) : 0;
    add(
      'Tiền',
      'Quỹ tiền mặt không âm',
      q.min < -0.5 ? 'loi' : 'ok',
      q.min < -0.5 ? 'Âm ' + f(-q.min) + ' ngày ' + daySo(q.at) : 'Thấp nhất ' + (f(q.min) || '0'),
      'lamso',
      'Quỹ âm là dấu hiệu chi khống hoặc bỏ sót khoản thu.',
    );
    add(
      'Tiền',
      'Kiểm quỹ cuối mỗi tháng',
      chuaKiem.length ? 'can' : 'ok',
      chuaKiem.length ? chuaKiem.length + ' tháng chưa kiểm' : 'Đã kiểm đủ',
      'kiemke26',
      'Đếm tiền thật, so với sổ, lập biên bản.',
    );
    add(
      'Tiền',
      'Chi từ ' + f(th) + ' phải chuyển khoản',
      tm.length ? 'loi' : 'ok',
      tm.length ? tm.length + ' lần chi tiền mặt' : 'Không vi phạm',
      'chk',
      'Chi tiền mặt vượt mức thì mất khấu trừ GTGT và không được trừ chi phí.',
    );
    add(
      'Tiền',
      'Tạm ứng được hoàn đúng hạn',
      ung.length ? 'can' : 'ok',
      ung.length ? ung.length + ' người còn nợ tạm ứng' : 'Không còn tồn',
      's:tamung',
      'Không cho tạm ứng tiếp khi chưa hoàn lần trước.',
    );
    add(
      'Chứng từ',
      'Chứng từ đánh số liên tục, không trùng',
      dk.gaps.length || trung ? 'can' : 'ok',
      [dk.gaps.length ? 'Thiếu số ở ' + dk.gaps.map(x => x.k).join(', ') : '', trung ? trung + ' số bị trùng' : '']
        .filter(Boolean)
        .join('; ') || 'Liên tục',
      'ctu',
      'Số bị nhảy phải giải thích được.',
    );
    add(
      'Chứng từ',
      'Mỗi khoản đều có giấy tờ',
      g.n ? 'can' : 'ok',
      g.n ? g.n + ' chứng từ còn thiếu' : 'Đủ',
      'giayto26',
      'Không có giấy tờ thì chưa chi, chưa ghi nhận chi phí được trừ.',
    );
    add(
      'Người',
      'Người duyệt khác người giữ tiền, ghi sổ',
      KY.kiem() || (co().giamDoc && [co().ktt, co().nguoiLap, co().thuQuy].includes(co().giamDoc))
        ? 'can'
        : co().giamDoc && (co().ktt || co().nguoiLap) && co().thuQuy
          ? 'ok'
          : 'can',
      KY.kiem()
        ? 'Một người kiêm, cần bước bù'
        : !co().giamDoc
          ? 'Chưa khai người ký'
          : !(co().ktt || co().nguoiLap) || !co().thuQuy
            ? 'Chưa khai người ghi sổ, giữ quỹ'
            : '',
      'aiky',
      'Kiêm nhiệm thì bù bằng: mọi khoản qua ngân hàng, đối chiếu sao kê hằng tháng, mời người ngoài chứng kiến kiểm kê.',
    );
    const no0 = -tong(S().opening, /^334/),
      daTra = L.lines.filter(l => /^334/.test(l.no) && /^11/.test(l.co) && l.date <= y + '-03-31').reduce((s, l) => s + l.amt, 0);
    if (no0 > 0.5 && (co().fyStart || a).slice(0, 4) === String(y))
      add(
        'Người lao động',
        'Lương năm trước còn nợ ' + f(no0) + ' phải trả trước 31/3',
        daTra >= no0 - 1 ? 'ok' : D.today() <= y + '-03-31' ? 'tay' : 'loi',
        daTra >= no0 - 1 ? 'Đã trả đủ' : 'Mới trả ' + (f(daTra) || '0'),
        't:tra_luong',
        'Quá hạn quyết toán mà chưa trả thì phải loại khỏi chi phí được trừ của năm trước, trừ phần đã lập quỹ dự phòng tiền lương.',
      );
    const gd = KY.bhGiamDoc();
    add('Người lao động', 'Bảo hiểm bắt buộc của giám đốc', gd.kq, gd.ct, 'thld', gd.vi);
    add(
      'Hàng, tài sản',
      'Kiểm kê hàng, tài sản cuối năm',
      !L.lines.some(l => /^(15[2-6]|21)/.test(l.no))
        ? 'ok'
        : KK.daKiem(b0, 'Hàng tồn kho') || KK.daKiem(b0, 'Tài sản, công cụ')
          ? 'ok'
          : D.today() < b0
            ? 'tay'
            : 'can',
      D.today() < b0 ? 'Làm vào ' + daySo(b0) : '',
      'kiemke26',
      'Bắt buộc trước khi khóa sổ, lập báo cáo tài chính năm.',
    );
    add(
      'Công nợ',
      'Đối chiếu công nợ có xác nhận hai bên',
      Math.abs(L.bal('131', b0)) + Math.abs(L.bal('331', b0)) > 0.5 ? 'tay' : 'ok',
      'In biên bản, gửi đối tác ký',
      'kh',
      'Ít nhất cuối năm, với mọi khách và nhà cung cấp còn số dư.',
    );
    add(
      'Sổ sách',
      'Các sổ khớp nhau',
      rec0 ? 'loi' : 'ok',
      rec0 ? rec0 + ' chỗ lệch' : 'Khớp',
      'doichieu',
      'Sổ cái, sổ chi tiết, tờ khai, báo cáo phải cùng một số.',
    );
    add(
      'Sổ sách',
      'Khóa sổ sau khi đã nộp tờ khai',
      khoa ? 'ok' : 'can',
      khoa ? 'Đã khóa đến ' + daySo(khoa) : 'Chưa khóa kỳ nào',
      'khoaso',
      'Khóa để không ai sửa số đã báo cáo. Lịch sử sửa vẫn được lưu.',
    );
    return R;
  });
  /** hồ sơ theo từng cơ quan: [tên, tình trạng, việc cần làm, màn hình] */
  const coLuong = () => S().employees.length > 0;
  KS.hoSo = y => {
    const [a, b] = D.yRange(y),
      L = KT.compute(),
      g = GT.tom(a, b),
      nop = k => Object.keys(S().filings).filter(x => x.startsWith('done:' + k) && x.includes(String(y)) && S().filings[x]).length,
      daNop = k => (nop(k) ? 'Đã đánh dấu nộp ' + nop(k) + ' kỳ' : 'Chưa đánh dấu kỳ nào đã nộp'),
      T = (t, kq, ct, go, vi) => ({ t, kq, ct, go, vi }),
      e = S().employees.filter(x => !x.nghi),
      thieuHD = e.filter(x => !x.soHD).length,
      thieuCC = [];
    for (let m = 1; m <= 12; m++) {
      const ym = y + '-' + String(m).padStart(2, '0');
      if (
        L.last &&
        ym <= L.last.slice(0, 7) &&
        ym >= (L.first || '').slice(0, 7) &&
        S().employees.some(x => H.activeIn(x, ym) && !CC.dung(x.code, ym))
      )
        thieuCC.push(m);
    }
    const inv = KT.invList().filter(i => (i.date || i.ng || '').startsWith(String(y))).length,
      von = -L.bal('411', b),
      kn = v => (v ? 'ok' : 'can');
    return {
      thue: [
        T(
          'Đăng ký doanh nghiệp, mã số thuế, đăng ký phương pháp tính thuế',
          co().mst ? 'ok' : 'can',
          co().mst ? 'MST ' + co().mst : 'Chưa khai mã số thuế',
          'ht',
        ),
        T('Tờ khai GTGT các kỳ', 'tay', daNop('gtgt'), 'gtgt'),
        T('Tờ khai, quyết toán TNCN', coLuong() ? 'tay' : 'ok', coLuong() ? daNop('tncn') : 'Không có người lao động', 'tncn'),
        T('Quyết toán TNDN và báo cáo tài chính', nop('tndnqt') ? 'ok' : 'tay', 'Hạn 31/3 năm sau', 'tndn'),
        T(
          'Hóa đơn mua vào, bán ra khớp dữ liệu cơ quan thuế',
          'tay',
          inv + ' hóa đơn trong sổ',
          'xcheck',
          'So từng hóa đơn với bảng kê tải từ trang của thuế.',
        ),
        T('Hồ sơ từng khoản chi', kn(!g.n), g.n ? g.n + ' chứng từ thiếu giấy, chi phí ' + f(g.cp) : 'Đủ', 'giayto26'),
        T('Sổ kế toán in, ký, đóng quyển', 'tay', '', 'in'),
        T('Hợp đồng kinh tế, nghiệm thu, giao nhận', 'tay', '', 's:hopdong'),
        T(
          'Kiểm kê quỹ, hàng, tài sản ngày 31/12',
          KK.daKiem(b, 'Hàng tồn kho') || KK.daKiem(b, 'Quỹ tiền mặt') ? 'ok' : 'can',
          '',
          'kiemke26',
        ),
        T('Quy chế tài chính, chi tiêu, lương thưởng', 'tay', 'Có mẫu để in, sửa cho đúng công ty', 'kiemsoat'),
      ],
      bh: !coLuong()
        ? [
            T(
              'Chưa khai người lao động',
              'can',
              'Giám đốc không nhận lương vẫn có nghĩa vụ BHXH từ 01/7/2025',
              'dm_nv',
              'Xem mục Giám đốc, chủ công ty không nhận lương ở Tình huống nghỉ, bảo hiểm.',
            ),
          ]
        : [
            T(
              'Hợp đồng lao động, phụ lục từng người',
              kn(!thieuHD),
              thieuHD ? thieuHD + ' người chưa ghi số hợp đồng' : 'Đủ ' + e.length + ' người',
              'solaodong',
            ),
            T('Sổ quản lý lao động, khai trình lao động', 'tay', '', 'solaodong'),
            T(
              'Thang lương, bảng lương đã công bố',
              S().payScale.length ? 'ok' : 'can',
              S().payScale.length ? S().payScale.length + ' ngạch' : 'Chưa lập',
              'thangluong',
            ),
            T('Quyết định, quy chế trả lương, thưởng', 'tay', '', 'kiemsoat'),
            T(
              'Bảng chấm công từng tháng',
              kn(!thieuCC.length),
              thieuCC.length ? 'Tháng ' + thieuCC.join(', ') + ' chưa chấm chi tiết' : 'Đủ',
              'chamcong',
            ),
            T('Bảng lương, chứng từ trả lương', 'tay', 'Ký nhận hoặc danh sách chuyển khoản', 'chungtuluong'),
            T('Danh sách tham gia bảo hiểm khớp bảng lương', 'tay', 'So với thông báo C12 hằng tháng', 'bhxh'),
            T('Hồ sơ tăng, giảm, nghỉ ốm, thai sản', 'tay', '', 'thld'),
            T(
              'Chứng từ nộp BHXH, BHYT, BHTN',
              -(L.bal('3383', b) + L.bal('3384', b) + L.bal('3386', b)) > 1 ? 'can' : 'ok',
              -(L.bal('3383', b) + L.bal('3384', b) + L.bal('3386', b)) > 1
                ? 'Còn phải nộp ' + f(-(L.bal('3383', b) + L.bal('3384', b) + L.bal('3386', b)))
                : 'Không còn nợ',
              't:nop_bh',
            ),
            T('Văn bản đồng ý làm thêm, sổ giờ làm thêm', S().employees.some(x => CC.otNam(x.code, y) > 0) ? 'tay' : 'ok', '', 'chamcong'),
            T('Sổ an toàn lao động, tai nạn lao động', 'tay', '', 's:tainan'),
          ],
      kt: [
        T('Báo cáo tài chính cân, khớp sổ cái', kn(Math.abs(an(() => KT.rep.b01(b).diff, 0)) < 1), '', 'bctc'),
        T('Xác nhận số dư ngân hàng, tiền vay ngày 31/12', 'tay', 'Xin ngân hàng', 'kiemke26'),
        T('Biên bản đối chiếu công nợ 131, 331', 'tay', '', 'kh'),
        T(
          'Biên bản kiểm kê quỹ, hàng, tài sản',
          KK.daKiem(b, 'Hàng tồn kho') ? 'ok' : 'tay',
          'Kiểm toán viên thường chứng kiến',
          'kiemke26',
        ),
        T('Bảng tính giá vốn, khấu hao, phân bổ, dự phòng', 'ok', 'Phần mềm tính sẵn', 'tudong'),
        T('Hồ sơ vốn góp', kn(von >= num(co().vonDieuLe) - 1), von ? 'Đã góp ' + f(von) : 'Chưa ghi vốn góp', 'vongop'),
        T('Hợp đồng, cam kết, kiện tụng, giao dịch với bên liên quan', 'tay', 'Kể cả giao dịch với chủ công ty', 's:hopdong'),
        T('Biên bản họp, quyết định của chủ sở hữu', 'tay', '', 's:congvan'),
        T('Kiểm soát nội bộ', kn(!KS.chot(y).some(c => c.kq === 'loi')), '', 'kiemsoat'),
      ],
    };
  };
  /** kiểm toán bắt buộc: từ 2/3 tiêu chí quy mô lớn (NĐ 90/2025), hoặc thuộc loại hình bắt buộc */
  KS.kiemToan = y => {
    const b = D.yRange(y)[1],
      B1 = KT.rep.b01(b).cur,
      B2 = KT.rep.b02(...D.yRange(y)).cur,
      nld = S().employees.filter(e => !e.nghi && e.thamGiaBH !== false).length,
      m = [
        ['Lao động đóng BHXH bình quân từ 200 người', nld, nld >= 200],
        ['Doanh thu năm từ 300 tỷ', B2[10] || 0, (B2[10] || 0) >= 300e9],
        ['Tổng tài sản từ 100 tỷ', B1[440] || 0, (B1[440] || 0) >= 100e9],
      ];
    return { m, bat: m.filter(x => x[2]).length >= 2 };
  };
})(window);
