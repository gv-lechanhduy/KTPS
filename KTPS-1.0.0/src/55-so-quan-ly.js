// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== SỔ QUẢN LÝ: một chỗ cho mọi sổ (sổ kế toán, sổ theo dõi, sổ ghi tay), chỉ rõ mỗi nghiệp vụ vào sổ nào =====
   Sổ tính từ Sổ PS: không phải nhập lại. Sổ ghi tay: lưu ở S.soql[mã sổ], phần mềm đề xuất dòng còn thiếu. */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    E = KT.esc,
    S = () => KT.S,
    f = KT.f,
    num = KT.num,
    R = KT.rep;
  const N = (k, t, w) => ({ k, t, f: 'n', a: 'r', w }),
    T = (k, t, w) => ({ k, t, w }),
    DD = (k, t) => ({ k, t, f: 'd' });
  const nameOf = c => {
    const p = S().partners.find(x => x.code === c) || S().employees.find(x => x.code === c);
    return p ? p.name : c;
  };
  /* ---- số dư, phát sinh theo đối tượng của một nhóm tài khoản. dau = 1: dư Nợ dương; -1: dư Có dương ---- */
  const byPt = (tk, dau, from, to) => {
    const m = new Map(),
      g = (c, a) => {
        const k = (c || '') + '|' + a;
        let x = m.get(k);
        if (!x) m.set(k, (x = { code: c || '', tk: a, name: c ? nameOf(c) : 'Chưa gắn đối tượng', dk: 0, n: 0, c: 0, ev: [] }));
        return x;
      },
      is = a => tk.some(t => String(a).startsWith(t));
    S().opening.forEach(o => {
      if (is(o.tk)) {
        const x = g(o.dt, String(o.tk)),
          v = num(o.no) - num(o.co);
        x.dk += v;
        if (v) x.ev.push(['', v]);
      }
    });
    KT.compute().lines.forEach(l => {
      if (l.date > to) return;
      if (is(l.no)) {
        const x = g(l.dn || l.pt, l.no);
        if (l.date < from) x.dk += l.amt;
        else x.n += l.amt;
        x.ev.push([l.date, l.amt]);
      }
      if (is(l.co)) {
        const x = g(l.dc || l.pt, l.co);
        if (l.date < from) x.dk -= l.amt;
        else x.c += l.amt;
        x.ev.push([l.date, -l.amt]);
      }
    });
    return [...m.values()]
      .map(x => {
        x.ck = x.dk + x.n - x.c;
        return dau < 0 ? Object.assign(x, { dk: -x.dk, ck: -x.ck, tang: x.c, giam: x.n }) : Object.assign(x, { tang: x.n, giam: x.c });
      })
      .filter(x => Math.abs(x.dk) + x.n + x.c + Math.abs(x.ck) > 0.5)
      .sort((a, b) => (a.tk < b.tk ? -1 : a.tk > b.tk ? 1 : a.name.localeCompare(b.name)));
  };
  /** ngày cũ nhất còn treo: trừ dần khoản hoàn vào khoản ứng trước (vào trước, ra trước) */
  const cuNhat = ev => {
    const q = [];
    let am = 0;
    ev.slice()
      .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
      .forEach(([d, v]) => {
        if (v > 0) {
          const t = Math.min(am, v);
          am -= t;
          if (v - t > 0.5) q.push([d, v - t]);
        } else {
          let r = -v;
          while (r > 0.5 && q.length) {
            const t = Math.min(r, q[0][1]);
            q[0][1] -= t;
            r -= t;
            if (q[0][1] <= 0.5) q.shift();
          }
          am += Math.max(0, r);
        }
      });
    return q.length ? q[0][0] : null;
  };
  const sum = (rows, ks, o) => {
    if (rows.length)
      rows.push(Object.assign({ _cls: 'tot' }, o, Object.fromEntries(ks.map(k => [k, rows.reduce((s, r) => s + (r[k] || 0), 0)]))));
    return rows;
  };
  const so4 = (t, tk, dau, tg, gm, sub) => (a, b) => ({
    form: '',
    title: t,
    sub: sub || '',
    period: { from: a, to: b },
    cols: [T('tk', 'Tài khoản', 70), T('name', 'Đối tượng', 220), N('dk', 'Đầu kỳ'), N('tang', tg), N('giam', gm), N('ck', 'Cuối kỳ')],
    rows: sum(byPt(tk, dau, a, b), ['dk', 'tang', 'giam', 'ck'], { tk: '', name: 'TỔNG CỘNG' }),
  });
  R.qlTamUng = (a, b) => {
    const r = so4('SỔ THEO DÕI TẠM ỨNG', ['141'], 1, 'Tạm ứng thêm', 'Đã hoàn, quyết toán', 'TK 141, theo từng người nhận tạm ứng')(a, b);
    r.rows.forEach(x => {
      if (x.ev && x.ck > 0.5) {
        const d = cuNhat(x.ev);
        x.cu = d || a;
        const n = d ? D.diff(d, b) : 0;
        x.gc = d === '' ? 'Còn treo từ số dư đầu kỳ' : n > 30 ? 'Quá 30 ngày chưa quyết toán (' + n + ' ngày)' : '';
      }
    });
    r.cols.push(DD('cu', 'Ứng cũ nhất còn treo'), T('gc', 'Lưu ý', 180));
    return r;
  };
  R.qlVay = (a, b) => {
    const r = so4('SỔ CHI TIẾT TIỀN VAY', ['341', '343'], -1, 'Vay thêm', 'Đã trả gốc', 'TK 341, theo bên cho vay')(a, b),
      m = {};
    KT.compute().lines.forEach(l => {
      if (l.date >= a && l.date <= b && /^635/.test(l.no)) m[l.pt || ''] = (m[l.pt || ''] || 0) + l.amt;
    });
    let t = 0;
    r.rows.forEach(x => {
      if (x._cls) x.lai = t;
      else if (m[x.code]) {
        x.lai = m[x.code];
        t += m[x.code];
        delete m[x.code];
      }
    });
    const du = Object.values(m).reduce((s, v) => s + v, 0);
    if (du) r.sub += '. Chi phí tài chính trong kỳ chưa gắn bên cho vay: ' + f(du);
    r.cols.push(N('lai', 'Lãi trong kỳ'));
    return r;
  };
  R.qlCoc = (a, b) => {
    const x = so4('SỔ THEO DÕI TIỀN ĐẶT CỌC, KÝ QUỸ', ['244'], 1, 'Đặt cọc, ký quỹ thêm', 'Nhận lại, trừ cọc')(a, b),
      y = byPt(['344'], -1, a, b);
    x.sub = 'TK 244 mình đặt cọc' + (y.length ? ', TK 344 nhận cọc của người khác' : '');
    if (y.length) x.rows = x.rows.concat(sum(y, ['dk', 'tang', 'giam', 'ck'], { tk: '', name: 'CỘNG NHẬN CỌC' }));
    return x;
  };
  R.qlKhac = (a, b) => {
    const x = so4(
        'SỔ THEO DÕI THU HỘ, CHI HỘ, PHẢI THU PHẢI TRẢ KHÁC',
        ['1388', '138'].slice(1),
        1,
        'Phát sinh tăng',
        'Đã thu, đã trả',
      )(a, b),
      y = byPt(['3388', '3381'], -1, a, b);
    x.sub = 'TK 138 phải thu khác; TK 3381, 3388 phải trả khác';
    if (y.length) x.rows = x.rows.concat(sum(y, ['dk', 'tang', 'giam', 'ck'], { tk: '', name: 'CỘNG PHẢI TRẢ KHÁC' }));
    return x;
  };
  R.qlLuong = so4('SỔ THANH TOÁN VỚI NGƯỜI LAO ĐỘNG', ['334'], -1, 'Phải trả', 'Đã trả, đã khấu trừ', 'TK 334, theo từng người');
  R.qlThue = (a, b) => {
    const m = new Map(),
      g = c => {
        let x = m.get(c);
        if (!x) m.set(c, (x = { tk: c, name: KT.acc.name(c), dk: 0, pt: 0, nop: 0, kt: 0 }));
        return x;
      };
    S().opening.forEach(o => {
      if (/^333/.test(o.tk)) g(String(o.tk)).dk += num(o.co) - num(o.no);
    });
    KT.compute().lines.forEach(l => {
      if (l.date > b) return;
      if (/^333/.test(l.co)) {
        const x = g(l.co);
        if (l.date < a) x.dk += l.amt;
        else x.pt += l.amt;
      }
      if (/^333/.test(l.no)) {
        const x = g(l.no);
        if (l.date < a) x.dk -= l.amt;
        else if (/^11/.test(l.co)) x.nop += l.amt;
        else x.kt += l.amt;
      }
    });
    const rows = [...m.values()]
      .map(x => Object.assign(x, { ck: x.dk + x.pt - x.nop - x.kt }))
      .filter(x => Math.abs(x.dk) + x.pt + x.nop + x.kt > 0.5)
      .sort((x, y) => (x.tk < y.tk ? -1 : 1));
    return {
      form: '',
      title: 'SỔ THEO DÕI NGHĨA VỤ THUẾ',
      sub: 'Theo từng sắc thuế, TK 333. Số âm là nộp thừa',
      period: { from: a, to: b },
      cols: [
        T('tk', 'Tài khoản', 70),
        T('name', 'Sắc thuế', 220),
        N('dk', 'Còn phải nộp đầu kỳ'),
        N('pt', 'Phải nộp trong kỳ'),
        N('kt', 'Được khấu trừ, giảm'),
        N('nop', 'Đã nộp tiền'),
        N('ck', 'Còn phải nộp cuối kỳ'),
      ],
      rows: sum(rows, ['dk', 'pt', 'kt', 'nop', 'ck'], { tk: '', name: 'TỔNG CỘNG' }),
    };
  };
  R.qlCcdc = (a, b) => {
    const giu = {};
    reg('bangiao').forEach(x => {
      if (x.ma) giu[x.ma] = x.ngtra ? 'Đã trả ' + D.fmt(x.ngtra) : x.nhan || '';
    });
    const rows = S()
      .prepaids.filter(p => p.tu && p.tu <= b)
      .map(p => {
        const g = num(p.gia),
          n = Math.max(1, +p.thang || 1),
          m = KT.rnd(g / n),
          at = d => {
            const i = D.monthsBetween(D.ym(p.tu), D.ym(d)) + 1;
            return i <= 0 ? 0 : i >= n ? g : m * i;
          },
          dk = at(D.addDays(a, -1)),
          ck = at(b);
        return {
          code: p.code || '',
          name: p.name,
          tu: p.tu,
          gia: g,
          thang: n,
          dk,
          kk: ck - dk,
          ck,
          cl: g - ck,
          tkcp: p.tkChiPhi || '642',
          giu: giu[p.code] || '',
        };
      });
    const so = KT.compute().bal('242', b),
      cl = rows.reduce((s, r) => s + r.cl, 0);
    return {
      form: '',
      title: 'SỔ THEO DÕI CÔNG CỤ DỤNG CỤ, CHI PHÍ CHỜ PHÂN BỔ',
      sub:
        'Theo bảng phân bổ. Số dư TK 242 trên sổ cái: ' +
        f(so) +
        (Math.abs(so - cl) > 1
          ? ', lệch ' + f(Math.abs(so - cl)) + ' so với bảng này: có khoản chưa khai ở danh mục hoặc tháng chưa phân bổ'
          : ', khớp'),
      period: { from: a, to: b },
      cols: [
        T('code', 'Mã', 60),
        T('name', 'Tên', 200),
        DD('tu', 'Bắt đầu dùng'),
        N('gia', 'Giá trị'),
        { k: 'thang', t: 'Số tháng', a: 'r' },
        N('dk', 'Đã phân bổ trước kỳ'),
        N('kk', 'Phân bổ trong kỳ'),
        N('cl', 'Còn lại'),
        { k: 'tkcp', t: 'TK chi phí', a: 'c' },
        T('giu', 'Người giữ', 120),
      ],
      rows: sum(rows, ['gia', 'dk', 'kk', 'cl'], { code: '', name: 'TỔNG CỘNG' }),
    };
  };
  R.qlThanhVien = (a, b) => {
    const K0 = KT.capital(),
      t = K0.vdl || K0.members.reduce((s, m) => s + m.ck, 0);
    const rows = K0.members.map(m => {
      const p = S().partners.find(x => x.code === m.code) || {};
      return {
        name: m.name,
        gt: p.cccd || p.mst || '',
        dc: p.address || '',
        ck: m.ck,
        tl: t ? KT.pct(m.ck / t, 2) : '',
        gop: m.gop,
        con: Math.max(0, m.ck - m.gop),
      };
    });
    return {
      form: '',
      title: 'SỔ ĐĂNG KÝ THÀNH VIÊN, CỔ ĐÔNG',
      sub: 'Vốn điều lệ ' + f(K0.vdl) + (K0.han ? '. Hạn góp đủ ' + D.fmt(K0.han) : ''),
      period: { from: a, to: b },
      cols: [
        T('name', 'Thành viên, cổ đông', 200),
        T('gt', 'Số giấy tờ, mã số thuế', 120),
        T('dc', 'Địa chỉ', 200),
        N('ck', 'Vốn cam kết'),
        { k: 'tl', t: 'Tỷ lệ', a: 'r' },
        N('gop', 'Đã góp'),
        N('con', 'Còn thiếu'),
      ],
      rows: sum(rows, ['ck', 'gop', 'con'], { name: 'TỔNG CỘNG' }),
    };
  };
  R.qlThuLao = (a, b) => ({
    form: '',
    title: 'SỔ THEO DÕI THÙ LAO CÁ NHÂN NGOÀI',
    sub: 'Thuế TNCN giữ lại và bản cam kết 08',
    period: { from: a, to: b },
    cols: [
      T('name', 'Người nhận', 200),
      T('mst', 'Mã số thuế', 110),
      T('cccd', 'CCCD', 110),
      { k: 'n', t: 'Số lần', a: 'r' },
      N('tong', 'Tổng trả'),
      N('thue', 'Thuế đã giữ'),
      N('con', 'Thực nhận'),
      T('ck', 'Cam kết 08', 80),
    ],
    rows: sum(
      KT.vl.rows(a, b).map(x => ({
        name: x.name,
        mst: x.mst,
        cccd: x.cccd,
        n: x.n,
        tong: x.tong,
        thue: x.thue,
        con: x.tong - x.thue,
        ck: KT.vl.ck(x.code, b.slice(0, 4)).ok ? 'Đã nhận' : '',
      })),
      ['n', 'tong', 'thue', 'con'],
      { name: 'TỔNG CỘNG' },
    ),
  });

  /* ---- sổ ghi tay: cột [mã, tên, kiểu (d ngày, n số, p đối tượng, mảng = lựa chọn), rộng]. han = cột hạn; xong = điều kiện đã xong ---- */
  const TT = ['', 'Đang thực hiện', 'Đã thanh lý'];
  const REG = {
    hopdong: {
      name: 'Sổ theo dõi hợp đồng',
      cols: [
        ['so', 'Số hợp đồng', '', 100],
        ['ngay', 'Ngày ký', 'd', 92],
        ['loai', 'Loại', ['Mua', 'Bán', 'Thuê', 'Khoán việc', 'Vay', 'Khác'], 100],
        ['dt', 'Đối tác', 'p', 100],
        ['nd', 'Nội dung', '', 180],
        ['gt', 'Giá trị', 'n', 110],
        ['han', 'Hết hạn', 'd', 92],
        ['tt', 'Tình trạng', TT, 120],
        ['luu', 'Nơi lưu', '', 90],
      ],
      han: 'han',
      xong: r => r.tt === TT[2],
    },
    bangiao: {
      name: 'Sổ bàn giao tài sản, công cụ tại nơi sử dụng',
      c133: 'S10-DNN',
      cols: [
        ['ngay', 'Ngày giao', 'd', 92],
        ['ma', 'Mã', '', 70],
        ['ten', 'Tên tài sản, công cụ', '', 180],
        ['sl', 'Số lượng', 'n', 70],
        ['nhan', 'Người, bộ phận nhận', '', 140],
        ['tt', 'Tình trạng', '', 110],
        ['ngtra', 'Ngày trả', 'd', 92],
        ['gc', 'Ghi chú', '', 120],
      ],
    },
    kiemke: {
      name: 'Sổ kiểm kê quỹ, kho, tài sản',
      cols: [
        ['ngay', 'Ngày kiểm', 'd', 92],
        ['loai', 'Kiểm gì', ['Quỹ tiền mặt', 'Hàng tồn kho', 'Tài sản, công cụ'], 120],
        ['so', 'Số trên sổ', 'n', 110],
        ['tt', 'Số thực tế', 'n', 110],
        ['nguoi', 'Người kiểm', '', 130],
        ['xl', 'Nguyên nhân, xử lý', '', 180],
      ],
      tinh: r => (r.tt === '' || r.tt == null ? '' : num(r.tt) - num(r.so)),
    },
    giayto: {
      name: 'Sổ theo dõi con dấu, chữ ký số, giấy phép',
      cols: [
        ['ten', 'Tên giấy tờ', '', 220],
        ['so', 'Số', '', 110],
        ['cap', 'Ngày cấp', 'd', 92],
        ['han', 'Hết hạn', 'd', 92],
        ['noi', 'Nơi cấp', '', 130],
        ['giu', 'Người giữ', '', 120],
        ['tt', 'Tình trạng', ['', 'Đang dùng', 'Đã hủy, đã đổi'], 120],
      ],
      han: 'han',
      xong: r => /hủy/.test(r.tt || ''),
    },
    nophs: {
      name: 'Sổ theo dõi nộp hồ sơ thuế, bảo hiểm',
      cols: [
        ['ten', 'Hồ sơ', '', 260],
        ['han', 'Hạn nộp', 'd', 92],
        ['ngay', 'Ngày nộp', 'd', 92],
        ['ma', 'Mã giao dịch', '', 130],
        ['kq', 'Kết quả', ['', 'Đã nộp, chờ thông báo', 'Được chấp nhận', 'Không chấp nhận, nộp lại'], 160],
        ['gc', 'Ghi chú', '', 140],
      ],
      han: 'han',
      xong: r => !!r.ngay && !/nộp lại/.test(r.kq || ''),
    },
    congvan: {
      name: 'Sổ công văn đến, đi',
      cols: [
        ['ngay', 'Ngày', 'd', 92],
        ['loai', 'Chiều', ['Đến', 'Đi'], 70],
        ['so', 'Số, ký hiệu', '', 110],
        ['noi', 'Nơi gửi, nơi nhận', '', 150],
        ['nd', 'Trích yếu', '', 220],
        ['han', 'Hạn trả lời', 'd', 92],
        ['xl', 'Kết quả xử lý', '', 150],
      ],
      han: 'han',
      xong: r => !!r.xl,
    },
    muonhs: {
      name: 'Sổ mượn, trả hồ sơ chứng từ',
      cols: [
        ['ngay', 'Ngày mượn', 'd', 92],
        ['nguoi', 'Người mượn', '', 130],
        ['hs', 'Hồ sơ, số chứng từ', '', 220],
        ['ld', 'Lý do', '', 150],
        ['han', 'Hẹn trả', 'd', 92],
        ['tra', 'Ngày trả', 'd', 92],
      ],
      han: 'han',
      xong: r => !!r.tra,
    },
    xe: {
      name: 'Sổ lịch trình xe, định mức xăng',
      cols: [
        ['ngay', 'Ngày', 'd', 92],
        ['xe', 'Biển số', '', 90],
        ['lx', 'Người lái', '', 120],
        ['tuyen', 'Đi từ đâu đến đâu', '', 200],
        ['md', 'Mục đích', '', 150],
        ['km', 'Số km', 'n', 70],
        ['lit', 'Số lít xăng', 'n', 80],
        ['ct', 'Số chứng từ', '', 90],
      ],
    },
    baohanh: {
      name: 'Sổ theo dõi bảo hành, khiếu nại',
      cols: [
        ['ngay', 'Ngày', 'd', 92],
        ['dt', 'Khách hàng', 'p', 100],
        ['sp', 'Sản phẩm, công trình', '', 170],
        ['han', 'Hết bảo hành', 'd', 92],
        ['nd', 'Lỗi, yêu cầu', '', 180],
        ['cp', 'Chi phí', 'n', 100],
        ['xl', 'Kết quả', '', 140],
      ],
    },
    tainan: {
      name: 'Sổ thống kê tai nạn lao động',
      cols: [
        ['ngay', 'Ngày', 'd', 92],
        ['nguoi', 'Người bị nạn', '', 140],
        ['nd', 'Nơi, nguyên nhân', '', 220],
        ['md', 'Mức độ', '', 110],
        ['nghi', 'Số ngày nghỉ', 'n', 80],
        ['cp', 'Chi phí', 'n', 100],
        ['xl', 'Biên bản, xử lý', '', 150],
      ],
    },
    pccc: {
      name: 'Sổ theo dõi phòng cháy, an toàn lao động',
      cols: [
        ['ngay', 'Ngày', 'd', 92],
        ['loai', 'Việc', ['Kiểm tra bình, thiết bị', 'Tập huấn', 'Đoàn kiểm tra', 'Khám sức khỏe'], 150],
        ['nd', 'Nội dung, kết quả', '', 260],
        ['nguoi', 'Người phụ trách', '', 130],
        ['han', 'Lần tới', 'd', 92],
        ['xl', 'Đã làm', '', 100],
      ],
      han: 'han',
      xong: r => !!r.xl,
    },
  };
  const reg = id => (S().soql || {})[id] || [],
    regW = id => {
      const o = (S().soql = S().soql || {});
      return (o[id] = o[id] || []);
    };
  /** đề xuất dòng còn thiếu, lấy từ dữ liệu đã có */
  const GOI = {
    hopdong: p => {
      const co = new Set(reg('hopdong').map(r => r.dt)),
        m = new Map(),
        add = (c, loai, nd, v, d) => {
          if (!c || co.has(c)) return;
          const x = m.get(c);
          if (x) {
            x.gt += v;
            if (d < x.d) x.d = d;
            if (x.loai !== loai && loai !== 'Mua' && loai !== 'Bán') {
              x.loai = loai;
              x.nd = nd;
            }
          } else m.set(c, { dt: c, loai, nd, gt: v, d, tt: TT[1] });
        };
      KT.compute().lines.forEach(l => {
        if (l.date > p.to || l.tag) return;
        const s = l.src || l;
        if (KT.vl.isLine(s)) add(l.pt, 'Khoán việc', 'Khoán việc, dịch vụ cá nhân', l.amt, l.date);
        else if (/^341/.test(l.co)) add(l.pt, 'Vay', 'Vay vốn', l.amt, l.date);
        else if (/^1283/.test(l.no)) add(l.pt, 'Vay', 'Cho vay', l.amt, l.date);
        else if (/^(64|627|242)/.test(l.no) && KT.nvClassify(s) === 'x_thue_nha') add(l.pt, 'Thuê', 'Thuê nhà, xe', l.amt, l.date);
        else if (/^511/.test(l.co)) add(l.pt, 'Bán', 'Bán hàng, cung cấp dịch vụ', l.amt, l.date);
        else if (/^(15|6|2)/.test(l.no) && /^331/.test(l.co)) add(l.pt, 'Mua', 'Mua hàng, dịch vụ', l.amt, l.date);
      });
      return [...m.values()]
        .filter(x => !/^(Mua|Bán)$/.test(x.loai) || x.gt >= 50e6)
        .map(x => {
          const y = Object.assign({}, x, { ngay: '' });
          delete y.d;
          return y;
        });
    },
    bangiao: () => {
      const co = new Set(reg('bangiao').map(r => r.ma));
      return S()
        .assets.filter(a => !a.thanhLy)
        .map(a => ({ ma: a.code, ten: a.name, ngay: a.batDau || '', sl: 1 }))
        .concat(
          S()
            .prepaids.filter(x => !/thu[êe]|bảo hiểm|lãi/i.test(x.name || ''))
            .map(x => ({ ma: x.code, ten: x.name, ngay: x.tu || '', sl: 1 })),
        )
        .filter(x => x.ma && !co.has(x.ma));
    },
    kiemke: p => {
      const L = KT.compute(),
        out = [],
        co = (l, d) => reg('kiemke').some(r => r.loai === l && r.ngay === d);
      if (!L.first) return out;
      const end = [p.to, L.last].sort()[0];
      for (let ym = [p.from, L.first].sort()[1].slice(0, 7); ym <= end.slice(0, 7); ym = D.addMonths(ym, 1)) {
        const d = D.eom(ym),
          m = L.mov('111', D.bom(ym), d, {});
        if ((m.n || m.c || L.bal('111', d) > 0.5) && !co('Quỹ tiền mặt', d))
          out.push({ ngay: d, loai: 'Quỹ tiền mặt', so: KT.rnd(L.bal('111', d)), tt: '', nguoi: S().company.thuQuy || '' });
        if (ym.slice(5) === '12') {
          const k = KT.rnd(L.bal('15', d));
          if (k && !co('Hàng tồn kho', d)) out.push({ ngay: d, loai: 'Hàng tồn kho', so: k, tt: '' });
          const ts = S().assets.length + S().prepaids.length;
          if (ts && !co('Tài sản, công cụ', d)) out.push({ ngay: d, loai: 'Tài sản, công cụ', so: ts, tt: '' });
        }
      }
      return out;
    },
    giayto: () => {
      const c = S().company,
        co = reg('giayto')
          .map(r => KT.imp.norm(r.ten))
          .join('|');
      return [
        ['Giấy chứng nhận đăng ký doanh nghiệp', { so: c.mst || '', cap: c.ngayDangKy || '', noi: 'Phòng Đăng ký kinh doanh' }],
        ['Con dấu công ty', { cap: c.ngayDangKy || '' }],
        ['Chữ ký số', {}],
        ['Hóa đơn điện tử: gói, số lượng còn lại', {}],
        ['Điều lệ công ty', { cap: c.ngayDangKy || '' }],
      ]
        .filter(x => !co.includes(KT.imp.norm(x[0]).slice(0, 12)))
        .map(x => Object.assign({ ten: x[0], giu: c.giamDoc || '', tt: 'Đang dùng' }, x[1]));
    },
    nophs: p => {
      const y = +p.to.slice(0, 4),
        co = new Set(reg('nophs').map(r => r.ten)),
        L = KT.compute();
      if (!L.first) return [];
      const reg0 = D.parse(S().company.ngayDangKy) || L.first;
      let it = [];
      try {
        it = KT.tax.calendar(y - 1, y);
      } catch (e) {
        console.error(e);
      }
      return it
        .filter(
          i =>
            !i.noFile &&
            !/^bhxh|^kpcd/.test(i.key) &&
            i.deadline >= p.from &&
            i.deadline <= p.to &&
            i.deadline > reg0 &&
            i.deadline > L.first &&
            !co.has(i.name),
        )
        .map(i => ({ ten: i.name, han: i.deadline, ngay: '', kq: i.done ? 'Đã nộp, chờ thông báo' : '' }));
    },
  };
  const goi = (id, p) => {
    if (!GOI[id]) return [];
    try {
      return GOI[id](p);
    } catch (e) {
      console.error(e);
      return [];
    }
  };
  const saphan = id => {
    const g = REG[id];
    if (!g.han) return [];
    const t = D.today(),
      h = D.addDays(t, 30);
    return reg(id)
      .filter(r => r[g.han] && r[g.han] <= h && !g.xong(r))
      .map(r => ({ r, qua: r[g.han] < t }));
  };
  const regRep = id => (a, b) => {
    const g = REG[id],
      rows = reg(id).map((r, i) => Object.assign({ stt: i + 1 }, r, g.tinh ? { lech: g.tinh(r) } : {}, r.dt ? { dt: nameOf(r.dt) } : {}));
    return {
      form: '',
      title: g.name.toUpperCase(),
      sub: rows.length + ' dòng',
      period: { from: a, to: b },
      cols: [{ k: 'stt', t: 'STT', a: 'c' }].concat(
        g.cols.map(c => (c[2] === 'n' ? N(c[0], c[1]) : c[2] === 'd' ? DD(c[0], c[1]) : T(c[0], c[1], c[3]))),
        g.tinh ? [N('lech', 'Thừa (+), thiếu (−)')] : [],
      ),
      rows,
    };
  };

  /* ---- danh sách sổ. bb: 1 bắt buộc, 2 bắt buộc khi có phát sinh, 0 nên có. tk: tài khoản làm phát sinh dòng trong sổ ---- */
  const BK = o => ({ bk: o }),
    SO = [
      ['nkc', 'Sổ kế toán chung', 'Nhật ký chung', 1, 'S03a-DN', 'S03a-DNN', '', /./, BK({ r: 'nhatky' })],
      ['sc', 'Sổ kế toán chung', 'Sổ cái từng tài khoản', 1, 'S03b-DN', 'S03b-DNN', '', /./, BK({ r: 'socai', tk: '112' })],
      ['ctu', 'Sổ kế toán chung', 'Sổ theo dõi chứng từ và hồ sơ', 1, '', '', '', /./, { go: 'ctu' }],
      ['quy', 'Tiền', 'Sổ quỹ tiền mặt', 2, 'S07-DN', 'S04a-DNN', 'S2d-DNSN', /^111/, BK({ r: 'soquy', qk: '111' })],
      ['nh', 'Tiền', 'Sổ tiền gửi ngân hàng', 2, 'S08-DN', 'S05-DNN', 'S2d-DNSN', /^112/, BK({ r: 'soquy', qk: '112' })],
      ['kiemke', 'Tiền', 'Sổ kiểm kê quỹ, kho, tài sản', 3, '', '', '', null, { m: 1 }],
      ['tamung', 'Tiền', 'Sổ theo dõi tạm ứng', 2, '', 'S19-DNN', '', /^141/, { r: 'qlTamUng' }],
      ['coc', 'Tiền', 'Sổ theo dõi đặt cọc, ký quỹ', 0, '', 'S19-DNN', '', /^(244|344)/, { r: 'qlCoc' }],
      [
        'pthu',
        'Công nợ, vay',
        'Sổ chi tiết công nợ khách hàng',
        2,
        'S31-DN',
        'S12-DNN',
        'S4a-DNSN',
        /^131/,
        BK({ r: 'congno', cn: '131' }),
      ],
      ['ptra', 'Công nợ, vay', 'Sổ chi tiết công nợ người bán', 2, 'S31-DN', 'S12-DNN', 'S4a-DNSN', /^331/, BK({ r: 'congno', cn: '331' })],
      [
        'khac',
        'Công nợ, vay',
        'Sổ theo dõi thu hộ, chi hộ, phải thu phải trả khác',
        0,
        '',
        'S19-DNN',
        'S4a-DNSN',
        /^(138|3388|3381)/,
        { r: 'qlKhac' },
      ],
      ['vay', 'Công nợ, vay', 'Sổ chi tiết tiền vay', 2, '', 'S15-DNN', '', /^(341|343)/, { r: 'qlVay' }],
      ['hopdong', 'Công nợ, vay', 'Sổ theo dõi hợp đồng', 0, '', '', '', null, { m: 1 }],
      [
        'kho',
        'Hàng hóa, tài sản',
        'Sổ chi tiết hàng hóa, nhập xuất tồn',
        2,
        'S11-DN',
        'S06-DNN',
        'S2c-DNSN',
        /^15[2356]/,
        BK({ r: 'nxt' }),
      ],
      ['thekho', 'Hàng hóa, tài sản', 'Thẻ kho', 2, 'S12-DN', 'S08-DNN', '', /^15[2356]/, BK({ r: 'thekho' })],
      ['tscd', 'Hàng hóa, tài sản', 'Sổ tài sản cố định', 2, 'S21-DN', 'S09-DNN', 'S4b-DNSN', /^(21[1-7])/, BK({ r: 'tscd' })],
      ['ccdc', 'Hàng hóa, tài sản', 'Sổ theo dõi công cụ dụng cụ, chi phí chờ phân bổ', 2, '', 'S10-DNN', '', /^242/, { r: 'qlCcdc' }],
      ['bangiao', 'Hàng hóa, tài sản', 'Sổ bàn giao tài sản, công cụ', 0, '', 'S10-DNN', '', null, { m: 1 }],
      ['banhang', 'Doanh thu, chi phí', 'Sổ chi tiết bán hàng', 2, 'S35-DN', 'S16-DNN', 'S2b-DNSN', /^(511|521)/, BK({ r: 'banhang' })],
      [
        'chiphi',
        'Doanh thu, chi phí',
        'Sổ chi phí sản xuất, kinh doanh',
        2,
        'S36-DN',
        'S17-DNN',
        'S2b-DNSN',
        /^(6|154|811)/,
        BK({ r: 'chiphi' }),
      ],
      ['donhang', 'Doanh thu, chi phí', 'Kết quả theo đơn hàng, hợp đồng', 0, '', 'S18-DNN', '', /^154/, BK({ r: 'donhang' })],
      [
        'cpdon',
        'Doanh thu, chi phí',
        'Sổ theo dõi chi phí theo đơn hàng, công trình',
        0,
        '',
        '',
        '',
        /^(62[1237]|154|632)/,
        { go: 'don', r: 'cpDon' },
      ],
      ['hoadon', 'Hóa đơn, thuế', 'Sổ theo dõi hóa đơn mua vào, bán ra', 1, '', '', '', /^(133|3331|511)/, { go: 'hoadon' }],
      ['gtgt', 'Hóa đơn, thuế', 'Sổ theo dõi thuế GTGT', 2, '', 'S25-DNN', 'S3b-DNSN', /^(133|3331)/, { go: 'gtgt' }],
      ['thue', 'Hóa đơn, thuế', 'Sổ theo dõi nghĩa vụ thuế', 2, '', 'S19-DNN', 'S4c-DNSN', /^333/, { r: 'qlThue' }],
      ['nophs', 'Hóa đơn, thuế', 'Sổ theo dõi nộp hồ sơ thuế', 0, '', '', '', null, { m: 1 }],
      ['laodong', 'Lao động', 'Sổ quản lý lao động', 2, '', '', '', null, { go: 'solaodong' }],
      ['luong', 'Lao động', 'Sổ thanh toán với người lao động', 2, '', 'S19-DNN', '', /^334/, { r: 'qlLuong' }],
      ['thulao', 'Lao động', 'Sổ theo dõi thù lao cá nhân ngoài', 0, '', '', '', null, { r: 'qlThuLao' }],
      ['tainan', 'Lao động', 'Sổ thống kê tai nạn lao động', 2, '', '', '', null, { m: 1 }],
      ['pccc', 'Lao động', 'Sổ phòng cháy, an toàn lao động', 0, '', '', '', null, { m: 1 }],
      ['von', 'Vốn, hồ sơ công ty', 'Theo dõi vốn góp', 2, '', 'S23-DNN', 'S4d-DNSN', /^4/, { go: 'vongop' }],
      ['thanhvien', 'Vốn, hồ sơ công ty', 'Sổ đăng ký thành viên, cổ đông', 1, '', '', '', /^411/, { r: 'qlThanhVien' }],
      ['giayto', 'Vốn, hồ sơ công ty', 'Sổ con dấu, chữ ký số, giấy phép', 0, '', '', '', null, { m: 1 }],
      ['congvan', 'Vốn, hồ sơ công ty', 'Sổ công văn đến, đi', 0, '', '', '', null, { m: 1 }],
      ['muonhs', 'Vốn, hồ sơ công ty', 'Sổ mượn, trả hồ sơ chứng từ', 0, '', '', '', null, { m: 1 }],
      ['xe', 'Vốn, hồ sơ công ty', 'Sổ lịch trình xe', 0, '', '', '', null, { m: 1 }],
      ['baohanh', 'Vốn, hồ sơ công ty', 'Sổ bảo hành, khiếu nại', 0, '', '', '', null, { m: 1 }],
    ].map(x => ({ id: x[0], g: x[1], t: x[2], bb: x[3], c99: x[4], c133: x[5], c58: x[6], tk: x[7], o: x[8] }));
  KT.SOQL = SO;
  const so = id => SO.find(x => x.id === id);
  /** sổ ghi tay cần ghi thêm theo mẫu nhập hoặc loại nghiệp vụ */
  const TAY = [
    [
      'hopdong',
      /thue_nha|luong_khoan|^vay$|nha_thau|x_thu_lao|x_qc_nn|muon_tien|thue_tc|gui_ban|tra_gop|gia_cong|n_(vay_nh|mat_coc|cho_thue_lai|dv_do_dang|muon_xe|can_tru|thu_viec|chuyen_von)/,
    ],
    ['bangiao', /mua_dung|mua_tscd|xuat_ccdc|do_dung|n_ccdc_hong/],
    ['kiemke', /kiem_ke|n_kk_quy|n_quy_lon|ton_that|n_tam_ngung|n_giai_the/],
    ['giayto', /con_dau|thanh_lap/],
    ['xe', /xang_xe|n_muon_xe/],
    ['nophs', /nop_thue|nop_bh|hoan_thue|phat|n_gtgt_tt|n_truy_bh|n_hd_rui_ro|tncn_qt|n_tam_ngung|n_giai_the|n_chua_dt/],
    ['thanhvien', /gop_von|co_tuc|phan_phoi|n_(gop_chua_du|chuyen_von|tv_chi_ho)/],
    ['thulao', /luong_khoan|x_thu_lao|n_thu_viec/],
    ['laodong', /luong_ht|trich_bh|x_thuong|thoi_viec|dao_tao|n_(luong_chu|thu_viec|luong_no)/],
    ['baohanh', /bh_cong_trinh/],
    ['congvan', /n_chuyen_nham/],
    ['hoadon', /hd_dien_chinh|n_hd/],
  ];
  /** các sổ mà một nhóm cặp tài khoản đi vào: [mã sổ] */
  KT.soOf = (cap, kinds) => {
    const a = cap.flat().map(String),
      r = SO.filter(x => x.tk && x.tk.source !== '.' && a.some(c => x.tk.test(c))).map(x => x.id),
      k = (kinds || []).filter(Boolean);
    TAY.forEach(([id, re]) => {
      if (k.some(y => re.test(y)) && !r.includes(id)) r.push(id);
    });
    return r;
  };
  const chip = ids =>
    ids
      .map(so)
      .filter(Boolean)
      .map(x => '<button class="btn sm" data-a="qlgo" data-k="' + x.id + '">' + E(x.t) + '</button>')
      .join(' ');
  const box = ids => {
    const tay = ids.filter(i => so(i) && so(i).o.m),
      tu = ids.filter(i => !tay.includes(i));
    return (
      '<div class="small sovao" style="margin-top:8px">' +
      (tu.length ? '<div class="row" style="gap:6px;flex-wrap:wrap;align-items:center"><b>Tự vào sổ:</b> ' + chip(tu) + '</div>' : '') +
      (tay.length
        ? '<div class="row" style="gap:6px;flex-wrap:wrap;align-items:center;margin-top:6px"><b>Cần ghi thêm:</b> ' + chip(tay) + '</div>'
        : '') +
      '</div>'
    );
  };
  KT.soBox = (ls, tpl) => {
    const cl = [...new Set(ls.map(l => KT.nvClassify(l.src || l)))];
    return box(
      KT.soOf(
        ls.map(l => [l.no, l.co]),
        cl.concat(
          tpl || '',
          ls.map(l => (l.src || l).tp || ''),
        ),
      ),
    );
  };
  KT.soBoxSd = s =>
    box(
      KT.soOf(
        s.steps.map(x =>
          [x[0], x[1]].flatMap(y => y.split(/ [\/+] /).map(z => (z === '$' ? '112' : z === '@' ? '331' : z.replace(/x$/, '')))),
        ),
        [s.kind, s.tpl === 'but_toan' ? '' : s.tpl],
      ),
    );
  KT.soqlAll = (a, b) =>
    SO.filter(x => x.o.r)
      .map(x => R[x.o.r](a, b))
      .concat(
        Object.keys(REG)
          .filter(k => reg(k).length)
          .map(k => regRep(k)(a, b)),
      )
      .filter(r => KT.coPhatSinh(r));
  KT.soqlCat = p =>
    SO.filter(x => x.o.r || x.o.m).map(x => ({
      id: 'ql_' + x.id,
      name: x.t,
      mau: x.c133 || 'Tự thiết kế',
      note: x.o.m ? 'Sổ ghi tay, ' + reg(x.id).length + ' dòng' : 'Tính từ Sổ PS',
      fn: () => (x.o.r ? R[x.o.r](p.from, p.to) : regRep(x.id)(p.from, p.to)),
    }));

  /* ---- màn hình ---- */
  const kyDem = p => {
    const c = {};
    KT.compute().lines.forEach(l => {
      if (l.date < p.from || l.date > p.to) return;
      SO.forEach(x => {
        if (x.tk && (x.tk.test(l.no) || x.tk.test(l.co))) c[x.id] = (c[x.id] || 0) + 1;
      });
    });
    Object.keys(REG).forEach(k => {
      c[k] = reg(k).length;
    });
    c.laodong = S().employees.filter(e => !e.tapThe).length;
    c.thulao = KT.vl.rows(p.from, p.to).length;
    return c;
  };
  const NEED = ['Nên có', 'Bắt buộc', 'Bắt buộc khi có phát sinh', 'Bắt buộc cuối năm, nên làm hằng tháng'];
  /* Thông tư 58: sổ S2, S3 theo phương pháp nộp thuế (Điều 5 đến 8); sổ S4 tự chọn (Điều 9); không yêu cầu Nhật ký chung, Sổ cái */
  const need = (y, cd) =>
    cd !== '58'
      ? NEED[y.bb]
      : /^S[23]/.test(y.c58)
        ? 'Bắt buộc theo cách nộp thuế'
        : /^S4/.test(y.c58)
          ? 'Tự chọn'
          : /^(nkc|sc)$/.test(y.id)
            ? 'Không yêu cầu'
            : NEED[y.bb];
  const soNay = r => {
    const d = r.ngay;
    if (!d) return null;
    const L = KT.compute();
    return r.loai === 'Quỹ tiền mặt' ? KT.rnd(L.bal('111', d)) : r.loai === 'Hàng tồn kho' ? KT.rnd(L.bal('15', d)) : null;
  };
  const inp = (id, r, i, c) => {
    const v = r[c[0]] == null ? '' : r[c[0]],
      at =
        ' data-c="qlc" data-r="' +
        id +
        '" data-n="' +
        i +
        '" data-k="' +
        c[0] +
        '" aria-label="' +
        E(c[1]) +
        '" style="width:' +
        c[3] +
        'px"';
    return Array.isArray(c[2])
      ? '<select' +
          at +
          '>' +
          (c[2][0] === '' ? '' : '<option value=""></option>') +
          c[2].map(o => '<option' + (o === v ? ' selected' : '') + '>' + E(o) + '</option>').join('') +
          '</select>'
      : '<input' +
          at +
          (c[2] === 'n'
            ? ' class="num" inputmode="decimal"'
            : c[2] === 'p'
              ? ' list="dl-pt"'
              : c[2] === 'd'
                ? ' placeholder="dd/mm/yyyy"'
                : '') +
          ' value="' +
          E(c[2] === 'd' ? D.fmt(v) : c[2] === 'n' ? (v === '' ? '' : f(num(v)) || '0') : v) +
          '">';
  };
  const regView = (id, p) => {
    const g = REG[id],
      rs = reg(id),
      dx = goi(id, p),
      h = saphan(id),
      t = D.today();
    UI.cur = regRep(id)(p.from, p.to);
    return (
      '<div class="card"><div class="row"><h2 style="flex:1">' +
      E(g.name) +
      '</h2><button class="btn sm" data-a="xlsrep">Xuất Excel</button><button class="btn sm" data-a="printrep">In</button><button class="btn sm pri" data-a="qladd" data-k="' +
      id +
      '">Thêm dòng</button></div>' +
      (h.length ? '<div class="notice warn small">' + h.length + ' dòng đã quá hạn hoặc còn dưới 30 ngày.</div>' : '') +
      (dx.length
        ? '<div class="notice small">Theo số liệu đã nhập, sổ này còn thiếu ' +
          dx.length +
          ' dòng: ' +
          dx
            .slice(0, 3)
            .map(x => E(x.ten || (x.dt ? nameOf(x.dt) : '') || x.loai + ' ' + D.fmt(x.ngay)))
            .join('; ') +
          (dx.length > 3 ? '…' : '') +
          ' <button class="btn sm pri" data-a="qlfill" data-k="' +
          id +
          '">Thêm ' +
          dx.length +
          ' dòng</button></div>'
        : '') +
      (rs.length
        ? '<div class="tw"><table class="t"><thead><tr><th>STT</th>' +
          g.cols.map(c => '<th>' + E(c[1]) + '</th>').join('') +
          (g.tinh ? '<th class="r">Thừa (+), thiếu (−)</th>' : '') +
          '<th></th></tr></thead><tbody>' +
          rs
            .map((r, i) => {
              const q = g.han && r[g.han] && !g.xong(r) && r[g.han] <= D.addDays(t, 30),
                l = g.tinh ? g.tinh(r) : 0;
              return (
                '<tr><td class="c">' +
                (i + 1) +
                (q ? '<div><span class="pill ' + (r[g.han] < t ? 'bad">Quá hạn' : 'warn">Sắp đến hạn') + '</span></div>' : '') +
                (() => {
                  const n = id === 'kiemke' ? soNay(r) : null;
                  return n != null && Math.abs(n - num(r.so)) > 0.5
                    ? '<div><span class="pill warn">Sổ nay là ' + f(n) + '</span></div>'
                    : '';
                })() +
                '</td>' +
                g.cols.map(c => '<td>' + inp(id, r, i, c) + '</td>').join('') +
                (g.tinh
                  ? '<td class="r nw">' +
                    (l === ''
                      ? '<span class="muted">chưa kiểm</span>'
                      : l
                        ? '<b class="neg">' + (l > 0 ? '+' : '−') + f(Math.abs(l)) + '</b>'
                        : 'Khớp') +
                    '</td>'
                  : '') +
                '<td><button class="btn sm" data-a="qldel" data-k="' +
                id +
                '" data-n="' +
                i +
                '" aria-label="Xóa dòng ' +
                (i + 1) +
                '">Xóa</button></td></tr>'
              );
            })
            .join('') +
          '</tbody></table></div>'
        : '<p class="muted">Sổ chưa có dòng nào.</p>') +
      '</div>'
    );
  };
  UI.route('soql', 'Sổ quản lý', 'Sổ sách & báo cáo', true, () => {
    const o = (UI.sub.soql = Object.assign({ id: '', cd: '99' }, UI.sub.soql)),
      p = UI.P(),
      x = so(o.id),
      c = kyDem(p),
      gs = [...new Set(SO.map(y => y.g))];
    const ck = y => (o.cd === '99' ? y.c99 : o.cd === '133' ? y.c133 : y.c58),
      viec = y => {
        if (!y.o.m) return '';
        const d = goi(y.id, p).length,
          h = saphan(y.id).length;
        return (
          (h ? '<span class="pill bad">' + h + ' đến hạn</span> ' : '') + (d ? '<span class="pill warn">thiếu ' + d + ' dòng</span>' : '')
        );
      };
    const menu =
      '<div class="card flat lapl"><button data-a="qlgo" data-k="" class="' +
      (x ? '' : 'on') +
      '"><b>Tất cả các sổ</b></button>' +
      gs
        .map(
          g =>
            '<h3>' +
            E(g) +
            '</h3>' +
            SO.filter(y => y.g === g)
              .map(y => '<button data-a="qlgo" data-k="' + y.id + '" class="' + (x === y ? 'on' : '') + '">' + E(y.t) + '</button>')
              .join(''),
        )
        .join('') +
      '</div>';
    let main;
    if (x && x.o.m) main = regView(x.id, p);
    else if (x && x.o.r) {
      const r = (UI.cur = R[x.o.r](p.from, p.to));
      main =
        '<div class="card"><div class="row noprint"><button class="btn sm" data-a="xlsrep">Xuất Excel</button><button class="btn sm" data-a="printrep">In</button></div>' +
        UI.report(r) +
        (r.rows.length ? '' : '<p class="muted">Kỳ này không có phát sinh.</p>') +
        UI.signs() +
        '</div>';
    } else
      main =
        '<div class="card"><div class="row" style="align-items:center"><div style="flex:1" class="muted small">Sổ có số liệu tính từ Sổ PS thì tự cập nhật. Sổ ghi tay thì phần mềm chỉ ra dòng còn thiếu.</div><label class="f">Mẫu sổ theo<select data-c="subo" data-o="soql" data-k="cd"><option value="99"' +
        (o.cd === '99' ? ' selected' : '') +
        '>Thông tư 99</option><option value="133"' +
        (o.cd === '133' ? ' selected' : '') +
        '>Thông tư 133 (nhỏ và vừa)</option><option value="58"' +
        (o.cd === '58' ? ' selected' : '') +
        '>Thông tư 58 (siêu nhỏ)</option></select></label></div>' +
        '<div class="tw"><table class="t"><thead><tr><th>Sổ</th><th>Mẫu tương ứng</th><th>Yêu cầu</th><th class="r">Số dòng</th><th>Việc cần làm</th><th></th></tr></thead><tbody>' +
        gs
          .map(
            g =>
              '<tr class="sub"><td colspan="6">' +
              E(g) +
              '</td></tr>' +
              SO.filter(y => y.g === g)
                .map(
                  y =>
                    '<tr><td>' +
                    E(y.t) +
                    '</td><td class="nw">' +
                    (ck(y) || '<span class="muted">tự thiết kế</span>') +
                    '</td><td class="small">' +
                    need(y, o.cd) +
                    '</td><td class="r">' +
                    (c[y.id] || '<span class="muted">0</span>') +
                    '</td><td>' +
                    viec(y) +
                    '</td><td><button class="btn sm" data-a="qlgo" data-k="' +
                    y.id +
                    '">Mở</button></td></tr>',
                )
                .join(''),
          )
          .join('') +
        '</tbody></table></div></div>';
    const dl =
      '<datalist id="dl-pt">' +
      S()
        .partners.concat(S().employees)
        .map(y => '<option value="' + E(y.code) + '">' + E(y.name) + '</option>')
        .join('') +
      '</datalist>';
    return (
      dl +
      '<div class="ph"><div><h1>Sổ quản lý</h1><div class="sub">' +
      SO.length +
      ' sổ của công ty nhỏ: tiền, công nợ, hàng, tài sản, thuế, lao động, hồ sơ.</div></div></div><div class="lapg">' +
      menu +
      '<div style="min-width:0">' +
      main +
      '</div></div>'
    );
  });
  UI.act.qlgo = el => {
    const x = so(el.dataset.k);
    if (UI.closeModal && document.querySelector('.modal, dialog[open]')) UI.closeModal();
    if (x && x.o.go) return UI.go(x.o.go);
    if (x && x.o.bk) return UI.act.openbook({ dataset: { b: JSON.stringify(x.o.bk) } });
    UI.sub.soql = Object.assign({}, UI.sub.soql, { id: x ? x.id : '' });
    UI.go('soql');
  };
  const ghi = (id, fn) => {
    if (KT.readOnly) {
      UI.toast('Bạn chỉ có quyền xem.');
      return;
    }
    KT.snapshot();
    fn(regW(id));
    KT.touch(true);
    UI.render();
  };
  UI.act.qladd = el => {
    ghi(el.dataset.k, a => a.push({}));
    const t = document.querySelectorAll('[data-c=qlc][data-n="' + (reg(el.dataset.k).length - 1) + '"]')[0];
    if (t) t.focus();
  };
  UI.act.qldel = el => ghi(el.dataset.k, a => a.splice(+el.dataset.n, 1));
  UI.act.qlfill = el => {
    const d = goi(el.dataset.k, UI.P());
    ghi(el.dataset.k, a => d.forEach(x => a.push(x)));
    UI.toast('Đã thêm ' + d.length + ' dòng. Bổ sung các ô còn trống.');
  };
  UI.chg.qlc = el => {
    const g = REG[el.dataset.r],
      r = regW(el.dataset.r)[+el.dataset.n],
      c = g.cols.find(x => x[0] === el.dataset.k);
    if (!r || KT.readOnly) return;
    let v = el.value.trim();
    if (c[2] === 'd' && v) {
      const d = D.parse(v);
      if (!d) {
        UI.toast('Ngày không đúng, nhập dạng 31/12/2026');
        el.value = D.fmt(r[c[0]] || '');
        return;
      }
      v = d;
      el.value = D.fmt(d);
    } else if (c[2] === 'n' && v !== '') {
      v = num(v);
      el.value = f(v) || '0';
    }
    r[c[0]] = v;
    KT.touch(true);
    if (g.tinh || c[0] === g.han) UI.render();
  };
  KT.extraChecks.push((L, add) =>
    Object.keys(REG).forEach(id =>
      saphan(id).forEach(x =>
        add(
          x.qua ? 'warn' : 'info',
          'Q01',
          REG[id].name +
            ': “' +
            (x.r.ten || x.r.nd || x.r.hs || x.r.so || '') +
            '” ' +
            (x.qua ? 'đã quá hạn ' : 'đến hạn ') +
            D.fmt(x.r[REG[id].han]),
        ),
      ),
    ),
  );

  /* ---- tài khoản theo Thông tư 133 (chỉ để tra cứu; sổ của phần mềm ghi theo Thông tư 99) ---- */
  const M133 = [
    [/^641/, '6421'],
    [/^642/, '6422'],
    [/^62[1237]/, '154'],
    [/^521/, '511'],
    [/^635/, '635'],
    [/^211/, '2111'],
    [/^212/, '2112'],
    [/^213/, '2113'],
    [/^2414/, '2413'],
    [/^244/, '1386'],
    [/^344/, '3386'],
    [/^3386/, '3385'],
    [/^34[13]1/, '3411'],
    [/^821/, '821'],
    [/^128[23]/, '1288'],
    [/^113/, '112'],
    [/^15([1-7])/, m => '15' + m[1]],
    [/^352/, '352'],
    [/^411[23]?$/, m => m[0]],
  ];
  const N133 = {
    6421: 'Chi phí bán hàng',
    6422: 'Chi phí quản lý doanh nghiệp',
    154: 'Chi phí sản xuất, kinh doanh dở dang',
    511: 'Doanh thu bán hàng và cung cấp dịch vụ',
    2111: 'TSCĐ hữu hình',
    2112: 'TSCĐ thuê tài chính',
    2113: 'TSCĐ vô hình',
    2413: 'Sửa chữa lớn TSCĐ',
    1386: 'Cầm cố, thế chấp, ký quỹ, ký cược',
    3386: 'Nhận ký quỹ, ký cược',
    3385: 'Bảo hiểm thất nghiệp',
    3411: 'Các khoản đi vay',
    821: 'Chi phí thuế thu nhập doanh nghiệp',
    1288: 'Các khoản đầu tư khác nắm giữ đến ngày đáo hạn',
    112: 'Tiền gửi ngân hàng',
    242: 'Chi phí trả trước',
    3387: 'Doanh thu chưa thực hiện',
  };
  KT.tk133 = a => {
    for (const [re, to] of M133) {
      const m = re.exec(a);
      if (m) return typeof to === 'function' ? to(m) : to;
    }
    return a;
  };
  KT.steps133 = st => {
    const nm = x => [
      ...new Set(
        x.split(/( [\/+] )/).map(y => {
          const t = y.trim();
          return t === '/' || t === '+' ? t : t === '$' ? '111/112' : t === '@' ? '131/331' : KT.tk133(t.replace(/x$/, ''));
        }),
      ),
    ];
    const show = x => {
      const a = nm(x).filter(y => y !== '/'),
        p = a.includes('+');
      return a
        .filter(y => y !== '+')
        .map(c =>
          /^\d+$/.test(c)
            ? c + ' ' + (N133[c] || KT.acc.name(c) || '')
            : c === '111/112'
              ? 'Tiền (111/112)'
              : 'Công nợ (131/331) hoặc tiền',
        )
        .join(p ? ' + ' : ' / ');
    };
    return st
      .map(x => {
        const a = nm(x[0]).join(),
          b = nm(x[1]).join();
        return a === b && !/^(112|4111)$/.test(a) ? null : [show(x[0]), show(x[1]), x[2] || ''];
      })
      .filter(Boolean);
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
