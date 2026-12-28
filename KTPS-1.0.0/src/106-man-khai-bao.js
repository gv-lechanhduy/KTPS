// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== GIAO DIỆN: khai báo ban đầu theo chín bước, soát trùng với Sổ PS · tên dùng riêng có đuôi 106 ===== */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    E = KT.esc,
    S = () => KT.S,
    f = KT.f,
    num = KT.num,
    F = n => f(n) || '0',
    $ = UI.$,
    KH = KT.khai,
    TR = KT.trung,
    KY = KT.ky,
    DK = KT.dk,
    LS = KT.ls;
  const co = () => S().company,
    fy = () => co().fyStart || '2026-01-01',
    ngayDau = () => D.fmt(D.addDays(fy(), -1)),
    st = () => (UI.sub.khai = UI.sub.khai || {}),
    buocNay = () => (KH.buoc().some(b => b.k === st().b) ? st().b : 'cty');
  const sua = g => {
    KT.motBuoc(() => {
      KT.snapshot();
      g();
    }, true);
    KT.touch(true);
    UI.render();
  };

  /* ================= Ô NHẬP ================= */
  const chon = (a, O, v) =>
    '<select ' +
    a +
    '>' +
    O.map(
      o =>
        '<option value="' + E(o[0]) + '"' + (String(v == null ? '' : v) === String(o[0]) ? ' selected' : '') + '>' + E(o[1]) + '</option>',
    ).join('') +
    '</select>';
  /** ô thông tin công ty. x: { ty: 'd' ngày, 'n' tiền, sel: lựa chọn, c: bộ xử lý, w2, list, loi } */
  const o = (k, nhan, goi, x) => {
    x = x || {};
    const v = k === 'name' && KH.TEN_MAU.test(co().name || '') ? '' : co()[k],
      a = 'data-c="' + (x.c || 'co') + '" data-k="' + k + '"';
    return (
      '<label class="f' +
      (x.w2 ? ' w2' : '') +
      (x.can && !v ? ' thieu' : '') +
      '"><span>' +
      E(nhan) +
      '</span>' +
      (x.sel
        ? chon(a, x.sel, v)
        : '<input ' +
          a +
          ' data-ty="' +
          (x.ty || '') +
          '" value="' +
          E(x.ty === 'd' ? D.fmt(D.parse(v)) || '' : x.ty === 'n' ? (num(v) ? f(num(v)) : '') : v == null ? '' : v) +
          '"' +
          (x.list ? ' list="' + x.list + '"' : '') +
          (x.ty === 'd' ? ' placeholder="dd/mm/yyyy"' : '') +
          (x.ty === 'n' ? ' inputmode="numeric"' : '') +
          ' autocomplete="off">') +
      (x.loi ? '<small class="neg">' + E(x.loi) + '</small>' : goi ? '<small class="muted">' + E(goi) + '</small>' : '') +
      '</label>'
    );
  };
  /** ô trong bảng danh mục: loai nv, dt, vt, ts, cp */
  const oBang = (loai, x, k, c) => {
    const v = x[k],
      a =
        'data-c="kh106f" data-l="' +
        loai +
        '" data-m="' +
        E(x.code) +
        '" data-k="' +
        k +
        '" aria-label="' +
        E(c.t + ' ' + (x.name || x.code)) +
        '"';
    return (
      '<td class="' +
      (c.can && !v ? 'thieu' : '') +
      '">' +
      (c.sel
        ? chon(a + (c.w === 0 ? '' : ' style="min-width:' + (c.w || 118) + 'px"'), c.sel, v)
        : '<input ' +
          a +
          ' data-ty="' +
          (c.ty || '') +
          '" class="' +
          (c.ty === 'n' ? 'num' : '') +
          '" value="' +
          E(c.ty === 'd' ? D.fmt(D.parse(v)) || '' : c.ty === 'n' ? (num(v) ? f(num(v)) : '') : v == null ? '' : v) +
          '"' +
          (c.w === 0 ? '' : ' style="width:' + (c.w || 110) + 'px"') +
          (c.ph ? ' placeholder="' + E(typeof c.ph === 'function' ? c.ph(x) : c.ph) + '"' : '') +
          ' autocomplete="off">') +
      '</td>'
    );
  };
  const TOI_DA = 60;
  const bang = (loai, ds, C, trong, them) =>
    '<div class="card flat"><div class="tw"><table class="t ps kh106"><thead><tr><th>Mã</th>' +
    C.map(c => '<th class="' + (c.ty === 'n' ? 'r' : '') + '">' + E(c.t) + '</th>').join('') +
    '<th></th></tr></thead><tbody>' +
    (ds.length
      ? ds
          .slice(0, TOI_DA)
          .map(
            x =>
              '<tr data-m="' +
              E(x.code) +
              '"><td class="nw muted">' +
              E(x.code) +
              '</td>' +
              C.map(c => (c.fn ? '<td class="' + (c.r ? 'r nw' : '') + '">' + c.fn(x) + '</td>' : oBang(loai, x, c.k, c))).join('') +
              '<td><button class="btn sm dng" data-a="kh106xoa" data-l="' +
              loai +
              '" data-m="' +
              E(x.code) +
              '" title="Xóa" aria-label="Xóa ' +
              E(x.name || x.code) +
              '">✕</button></td></tr>',
          )
          .join('')
      : '<tr><td colspan="' + (C.length + 2) + '" class="muted" style="padding:14px">' + trong + '</td></tr>') +
    '</tbody></table></div>' +
    (ds.length > TOI_DA ? '<p class="muted" style="padding:0 14px">Còn ' + (ds.length - TOI_DA) + ' dòng nữa, xem ở danh mục.</p>' : '') +
    '<div class="row" style="padding:10px 14px">' +
    them +
    '</div></div>';
  /** nhiều ô cho một người thì mỗi người một khung, xếp ô thành hai hàng */
  const MOI_LAN = 20;
  const hoSo = (loai, ds, C, trong, them) => {
    const thieu = x => C.some(c => c.can && !x[c.k]),
      L = ds.length > MOI_LAN ? ds.filter(thieu).concat(ds.filter(x => !thieu(x))) : ds;
    return (
      '<div class="card flat">' +
      (L.length
        ? L.slice(0, MOI_LAN)
            .map(
              x =>
                '<div class="ng106" data-m="' +
                E(x.code) +
                '"><span class="muted">' +
                E(x.code) +
                '</span><div>' +
                C.map(
                  c =>
                    '<label class="f"><span>' +
                    E(c.t) +
                    '</span>' +
                    (c.fn
                      ? c.fn(x)
                      : oBang(loai, x, c.k, Object.assign({ w: 0 }, c))
                          .replace(/^<td class="(.*?)">/, '<b class="$1">')
                          .replace(/<\/td>$/, '</b>')) +
                    '</label>',
                ).join('') +
                '</div><button class="btn sm dng" data-a="kh106xoa" data-l="' +
                loai +
                '" data-m="' +
                E(x.code) +
                '" title="Xóa" aria-label="Xóa ' +
                E(x.name || x.code) +
                '">✕</button></div>',
            )
            .join('')
        : '<p class="muted" style="padding:14px;margin:0">' + trong + '</p>') +
      (L.length > MOI_LAN
        ? '<p class="muted" style="padding:0 14px">Đang hiện ' +
          MOI_LAN +
          ' người còn thiếu nhiều nhất trong ' +
          L.length +
          ' người. Xem đủ ở danh mục nhân viên.</p>'
        : '') +
      '<div class="row" style="padding:10px 14px">' +
      them +
      '</div></div>'
    );
  };
  const khongCo = (k, t) =>
    '<label class="chk25"><input type="checkbox" data-c="kh106khong" data-k="' +
    k +
    '"' +
    ((TR.nho().khong || {})[k] ? ' checked' : '') +
    '> ' +
    E(t) +
    '</label>';
  const layPS = (n, chu, a) =>
    n
      ? '<div class="notice"><b>Sổ PS đang có ' +
        n +
        ' ' +
        E(chu) +
        ' chưa khai.</b> <button class="btn sm pri" data-a="' +
        a +
        '">Lấy vào đây</button></div>'
      : '';

  /* ================= TỪNG BƯỚC ================= */
  const B = {};
  const NGANH = [
    ['TM', 'Thương mại'],
    ['SX', 'Sản xuất'],
    ['DV', 'Dịch vụ'],
    ['XL', 'Xây lắp, dự án'],
    ['TH', 'Tổng hợp, nhiều loại'],
  ];
  B.cty = () =>
    '<section class="card"><h2>Có giấy đăng ký doanh nghiệp bản chữ?</h2><p class="muted">Chép cả nội dung giấy chứng nhận hoặc trang tra cứu doanh nghiệp rồi dán vào, phần mềm điền các ô bên dưới. Ô nào bạn đã khai mà khác thì hỏi lại, không ghi đè.</p><textarea id="kh106dk" rows="3" style="width:100%" aria-label="Nội dung giấy đăng ký"></textarea><div class="row"><button class="btn" data-a="kh106doc">Đọc và điền</button></div></section>' +
    '<section class="card"><h2>Thông tin công ty</h2><div class="form">' +
    o('name', KH.hkd() ? 'Tên hộ kinh doanh' : 'Tên công ty', 'Ghi đủ như giấy đăng ký, in ở đầu mọi sổ', { w2: 1, can: 1 }) +
    o('mst', 'Mã số thuế', '10 hoặc 13 số', { can: 1, loi: KH.mstSai(co().mst) }) +
    o('address', 'Địa chỉ trụ sở', '', { w2: 1, can: 1 }) +
    (KH.hkd()
      ? ''
      : o('loaiDN', 'Loại hình doanh nghiệp', 'Quyết định ai được ký, ai được kiêm nhiệm', { sel: KY.LOAI, c: 'kyten', can: 1 })) +
    o('ngayDangKy', 'Ngày cấp giấy đăng ký lần đầu', 'Tính hạn góp vốn, miễn thuế ba năm đầu', { ty: 'd', can: 1 }) +
    o('loaiHinh', 'Kinh doanh gì', 'Để gợi ý định khoản, cách tính giá thành', { sel: NGANH }) +
    o('nganh', 'Ngành nghề chính', 'Ví dụ: bán lẻ hàng điện máy') +
    o('coQuanThue', 'Cơ quan thuế quản lý', 'In trên tờ khai', { can: 1 }) +
    o('dienThoai', 'Điện thoại', '') +
    o('email', 'Email', '') +
    '</div></section>';
  B.thue = () => {
    const y = +fy().slice(0, 4);
    return (
      '<section class="card"><h2>Chế độ kế toán, kỳ ghi sổ</h2><div class="form">' +
      '<label class="f w2"><span>Chế độ kế toán từ năm ' +
      y +
      '</span>' +
      chon(
        'data-c="kh106cd"',
        Object.keys(KT.CHEDO).map(k => [k, KT.CHEDO[k].t]),
        KT.cheDo(y),
      ) +
      (KT.cdChuaHL(KT.cheDo(y), y)
        ? '<small class="neg">' + E(KT.cdChuaHL(KT.cheDo(y), y)) + '</small>'
        : '<small class="muted">Dùng thống nhất cả năm, muốn đổi thì đổi từ đầu năm sau</small>') +
      '</label>' +
      o('fyStart', 'Ngày bắt đầu ghi sổ trong phần mềm', 'Số dư đầu kỳ là số có trước ngày này', { ty: 'd' }) +
      '</div></section>' +
      UI.chonTT() +
      '<section class="card"><h2>Kỳ khai thuế, mức tính</h2><div class="form">' +
      o('kyGTGT', 'Khai thuế GTGT', 'Năm trước bán không quá 50 tỷ, hoặc công ty mới, thì được khai theo quý', {
        sel: [
          ['quy', 'Theo quý'],
          ['thang', 'Theo tháng'],
        ],
      }) +
      o('kyTNCN', 'Khai thuế TNCN', 'Thường theo cùng kỳ với GTGT', {
        sel: [
          ['quy', 'Theo quý'],
          ['thang', 'Theo tháng'],
        ],
      }) +
      o('vung', 'Vùng lương tối thiểu', 'Theo nơi đặt trụ sở, quyết định mức đóng bảo hiểm thấp nhất', {
        sel: [
          [1, 'Vùng I'],
          [2, 'Vùng II'],
          [3, 'Vùng III'],
          [4, 'Vùng IV'],
        ],
      }) +
      (KH.moi()
        ? ''
        : o('doanhThuNamTruoc', 'Doanh thu năm ' + (y - 1), 'Để chọn thuế suất TNDN, chưa khai thì tạm tính 20%', { ty: 'n', can: 1 })) +
      (KH.hkd()
        ? ''
        : o('lienKet', 'Có quan hệ liên kết', 'Công ty mẹ con, cùng chủ, cho vay lớn lẫn nhau', {
            sel: [
              ['', 'Không'],
              ['1', 'Có'],
            ],
          })) +
      '</div></section><section class="card"><h2>Cách tính giá, kết chuyển, bộ sổ</h2><div class="form">' +
      o('phuongPhapGia', 'Giá xuất kho', 'Dùng thống nhất cả năm', {
        sel: [
          ['bqgq', 'Bình quân cả tháng'],
          ['bqdd', 'Bình quân sau mỗi lần nhập'],
          ['fifo', 'Nhập trước xuất trước'],
          ['dd', 'Đích danh từng lô'],
        ],
      }) +
      o('kyKC', 'Kết chuyển lãi lỗ', '', {
        sel: [
          ['thang', 'Từng tháng'],
          ['quy', 'Từng quý'],
          ['nam', 'Cuối năm'],
        ],
      }) +
      o('hinhThuc', 'Hình thức sổ', 'Nhật ký chung là phổ biến nhất', {
        sel: [
          ['nkc', 'Nhật ký chung'],
          ['nksc', 'Nhật ký, Sổ cái'],
          ['ctgs', 'Chứng từ ghi sổ'],
          ['may', 'Trên máy vi tính'],
        ],
      }) +
      '</div></section>'
    );
  };
  B.von = () => {
    const K = KT.capital(),
      v = num(co().vonDieuLe),
      CSH = S().partners.filter(p => p.type === 'CSH'),
      gop = c => (K.members.find(m => m.code === c) || { gop: 0 }).gop,
      ck = CSH.reduce((s, p) => s + num(p.vonCK), 0),
      x = KY.xet();
    const ky =
      '<section class="card"><h2>Ai ký</h2>' +
      (KH.hkd()
        ? ''
        : '<label class="chk25"><input type="checkbox" data-c="kykiem"' +
          (KY.kiem() ? ' checked' : '') +
          '> Giám đốc kiêm phụ trách kế toán và giữ quỹ</label><div class="notice ' +
          ({ duoc: 'ok', khong: 'bad', hoi: 'warn' }[x.kq] || '') +
          '">' +
          E(x.vi) +
          '</div>') +
      '<div class="form">' +
      o('giamDoc', KH.hkd() ? 'Chủ hộ' : 'Giám đốc, người đại diện', '', { c: 'kyten', can: 1, list: 'dl106' }) +
      (KY.kiem() || KH.hkd()
        ? ''
        : o('ktt', 'Kế toán trưởng, phụ trách kế toán', '', { c: 'kyten', can: 1, list: 'dl106' }) +
          o('nguoiLap', 'Người lập', '', { c: 'kyten', list: 'dl106' }) +
          o('thuQuy', 'Thủ quỹ', '', { c: 'kyten', list: 'dl106' })) +
      '</div><datalist id="dl106">' +
      [
        ...new Set(
          CSH.concat(S().employees)
            .map(p => p.name)
            .filter(Boolean),
        ),
      ]
        .map(t => '<option value="' + E(t) + '">')
        .join('') +
      '</datalist></section>';
    if (KH.hkd()) return ky;
    return (
      '<section class="card"><h2>Vốn điều lệ</h2><div class="form">' +
      o('vonDieuLe', 'Vốn điều lệ đã đăng ký', 'Theo giấy đăng ký, không phải số đã góp', { ty: 'n', can: 1 }) +
      '</div></section>' +
      bang(
        'dt',
        CSH,
        [
          { k: 'name', t: 'Người góp vốn', w: 150, can: 1 },
          { k: 'cccd', t: 'Số căn cước', w: 104 },
          { k: 'mst', t: 'Mã số thuế', w: 92 },
          { k: 'vonCK', t: 'Vốn cam kết', ty: 'n', w: 108, can: 1 },
          {
            t: 'Tỷ lệ',
            r: 1,
            fn: p =>
              v && num(p.vonCK)
                ? ((num(p.vonCK) * 100) / v)
                    .toFixed(2)
                    .replace(/\.?0+$/, '')
                    .replace('.', ',') + '%'
                : '',
          },
          { t: 'Đã góp', r: 1, fn: p => F(gop(p.code)) },
          { t: '', fn: p => '<button class="btn sm" data-a="kh106gop" data-m="' + E(p.code) + '">Ghi lần góp</button>' },
        ],
        'Chưa có ai. Công ty một chủ thì khai một người.',
        '<button class="btn" data-a="kh106them" data-l="dt" data-t="CSH">+ Người góp vốn</button>' +
          (v && CSH.length === 1 && num(CSH[0].vonCK) !== v
            ? '<button class="btn" data-a="kh106mot">Một người góp đủ ' + F(v) + '</button>'
            : '') +
          '<span class="sp"></span><span class="' +
          (v && CSH.length && Math.abs(ck - v) > 1 ? 'neg' : 'muted') +
          '">Cộng phần vốn ' +
          F(ck) +
          (v ? ' trên ' + F(v) : '') +
          (K.un ? ', trong sổ còn ' + F(K.un) + ' chưa ghi của ai góp' : '') +
          '</span>',
      ) +
      ky
    );
  };
  B.nh = () => {
    const L = TR.nganHang(),
      sp = [
        ...new Set(
          LS.dl()
            .sp.map(s => s.ten)
            .filter(Boolean),
        ),
      ].filter(t => !L.some(a => KT.imp.norm(a.nh) === KT.imp.norm(t)));
    const dong = (a, moi) => {
      const i = (k, t, w, v, so) =>
        '<td><input data-c="kh106nh" data-m="' +
        E(a.code || '') +
        '" data-k="' +
        k +
        '"' +
        (so ? ' class="num" inputmode="numeric"' : '') +
        ' value="' +
        E(v) +
        '" style="width:' +
        w +
        'px" aria-label="' +
        t +
        '" placeholder="' +
        (moi ? t : '') +
        '" autocomplete="off"></td>';
      return (
        '<tr' +
        (moi ? ' id="kh106nhm"' : '') +
        '><td class="muted">' +
        E(KH.hkd() ? '' : a.code || 'Mới') +
        '</td>' +
        i('nh', 'Tên ngân hàng', 150, a.nh || '') +
        i('stk', 'Số tài khoản', 150, a.stk || '') +
        i('cn', 'Chi nhánh', 150, a.cn || '') +
        (KH.moi() ? '' : i('du', 'Số dư', 130, moi ? '' : F(KH.dau(a.code)), 1)) +
        '<td>' +
        (moi ? '<button class="btn sm pri" data-a="kh106nhthem">Thêm</button>' : '') +
        '</td></tr>'
      );
    };
    return (
      khongCo('nh', 'Chưa mở tài khoản ngân hàng') +
      (sp.length
        ? '<div class="notice">Sổ phụ đã đưa vào là của ' +
          E(sp.join(', ')) +
          '. <button class="btn sm pri" data-a="kh106nhsp">Khai các ngân hàng này</button></div>'
        : '') +
      '<div class="card flat"><div class="tw"><table class="t ps kh106"><thead><tr><th>' +
      (KH.hkd() ? '' : 'TK') +
      '</th><th>Ngân hàng</th><th>Số tài khoản</th><th>Chi nhánh</th>' +
      (KH.moi() ? '' : '<th class="r">Số dư ngày ' + ngayDau() + '</th>') +
      '<th></th></tr></thead><tbody>' +
      L.map(a => dong(a)).join('') +
      dong({}, 1) +
      '</tbody></table></div></div>' +
      (KH.moi()
        ? ''
        : '<section class="card"><h2>Tiền mặt trong két ngày ' +
          ngayDau() +
          '</h2><div class="form"><label class="f"><span>Số tiền đếm được</span><input data-c="kh106nh" data-m="111" data-k="du" class="num" inputmode="numeric" value="' +
          F(KH.dau('111')) +
          '"><small class="muted">Theo biên bản kiểm quỹ</small></label></div></section>') +
      '<p class="muted">' +
      (KH.hkd() ? '' : 'Có từ hai ngân hàng trở lên thì mỗi ngân hàng một tài khoản chi tiết 11211, 11212. ') +
      (KH.moi() ? '' : 'Số dư nhập ở đây chính là số dư đầu kỳ, bước sau không phải nhập lại.') +
      '</p>'
    );
  };
  const LHD = [
    ['', 'Chưa chọn'],
    ['kxd', 'Không xác định thời hạn'],
    ['xd', 'Xác định thời hạn'],
    ['thuviec', 'Thử việc'],
    ['thoivu', 'Dưới 1 tháng'],
  ];
  B.nv = () => {
    const P = KH.tuPS().nv;
    return (
      khongCo('nv', 'Công ty chưa có nhân viên, chỉ có chủ') +
      layPS(P.length, 'người nhận lương', 'kh106nvps') +
      hoSo(
        'nv',
        S().employees.filter(e => !e.tapThe),
        [
          { k: 'name', t: 'Họ và tên', can: 1 },
          { k: 'chucDanh', t: 'Chức danh' },
          { k: 'cccd', t: 'Số căn cước', can: 1 },
          { k: 'ngaySinh', t: 'Ngày sinh', ty: 'd', ph: 'dd/mm/yyyy' },
          { k: 'mst', t: 'Mã số thuế' },
          { k: 'soBHXH', t: 'Số sổ BHXH' },
          { k: 'vao', t: 'Vào làm', ty: 'd', ph: 'dd/mm/yyyy' },
          { k: 'loaiHD', t: 'Hợp đồng', sel: LHD, can: 1 },
          { k: 'luongCB', t: 'Lương', ty: 'n', can: 1 },
          { k: 'luongDongBH', t: 'Lương đóng BH', ty: 'n', ph: 'như lương' },
          {
            t: 'Phụ thuộc',
            fn: x =>
              '<button class="btn sm" data-a="npt" data-i="' + S().employees.indexOf(x) + '">' + (x.npt || []).length + ' người</button>',
          },
          {
            t: 'Phụ cấp',
            fn: x =>
              '<button class="btn sm" data-a="khoan" data-i="' +
              S().employees.indexOf(x) +
              '">' +
              (x.khoan || []).length +
              ' khoản</button>',
          },
        ],
        'Chưa có ai.',
        '<button class="btn" data-a="kh106them" data-l="nv">+ Nhân viên</button><button class="btn" data-a="kh106dan" data-l="nv">Dán danh sách từ Excel</button><button class="btn" data-a="go" data-id="solaodong">Đủ hồ sơ lao động</button><button class="btn" data-a="go" data-id="dm_tl">Thang lương</button>',
      )
    );
  };
  const LOAI_DT = [
    ['KH', 'Khách hàng'],
    ['NCC', 'Nhà cung cấp'],
    ['KHAC', 'Khác'],
  ];
  B.dt = () => {
    const P = KH.tuPS().dt;
    return (
      khongCo('dt', 'Chưa có khách hàng, nhà cung cấp cố định') +
      layPS(P.length, 'khách hàng, nhà cung cấp, đối tượng', 'kh106dtps') +
      bang(
        'dt',
        S().partners.filter(p => p.type !== 'CSH'),
        [
          { k: 'name', t: 'Tên', w: 180, can: 1 },
          { k: 'type', t: 'Là', sel: LOAI_DT },
          { k: 'mst', t: 'Mã số thuế', w: 96 },
          { k: 'address', t: 'Địa chỉ', w: 130 },
          { k: 'phone', t: 'Điện thoại', w: 88 },
        ].concat(
          KH.moi()
            ? []
            : [
                {
                  t: 'Còn nợ ngày ' + ngayDau(),
                  r: 1,
                  fn: p => {
                    const tk = p.type === 'NCC' ? '331' : '131',
                      v = KH.dau(tk, p.code);
                    return (
                      '<input class="num" inputmode="numeric" style="width:120px" data-c="kh106no" data-m="' +
                      E(p.code) +
                      '" value="' +
                      (v ? f(tk === '331' ? -v : v) : '') +
                      '" aria-label="Còn nợ của ' +
                      E(p.name) +
                      '" title="' +
                      (tk === '331'
                        ? 'Công ty còn nợ nhà cung cấp; trả trước thì ghi số âm'
                        : 'Khách còn nợ công ty; ứng trước thì ghi số âm') +
                      '">'
                    );
                  },
                },
              ],
        ),
        'Chưa có ai.',
        '<button class="btn" data-a="kh106them" data-l="dt" data-t="KH">+ Khách hàng</button><button class="btn" data-a="kh106them" data-l="dt" data-t="NCC">+ Nhà cung cấp</button><button class="btn" data-a="kh106dan" data-l="dt" data-t="KH">Dán danh sách khách</button><button class="btn" data-a="kh106dan" data-l="dt" data-t="NCC">Dán danh sách nhà cung cấp</button>',
      )
    );
  };
  /** hộ kinh doanh không dùng tài khoản: bỏ cột tài khoản chi phí, tên kho không kèm số hiệu */
  const COT_CP = () => (KH.hkd() ? [] : [{ k: 'tkChiPhi', t: 'Tính vào TK', w: 64 }]),
    boSo = L => (KH.hkd() ? L.map(x => [x[0], x[1].replace(/ \d+$/, '')]) : L);
  const TK_KHO = [
    ['156', 'Hàng hóa 156'],
    ['152', 'Nguyên liệu 152'],
    ['153', 'Công cụ 153'],
    ['155', 'Thành phẩm 155'],
  ];
  const dauVT = x => S().opening.find(q => q.vt === x.code && /^15/.test(q.tk));
  B.hang = () => {
    const P = KH.tuPS().ts,
      suy = KH.dkSuy(),
      moi = KH.moi(),
      oTon = (x, k, w) => {
        const q = dauVT(x),
          v = q ? num(k === 'sl' ? q.sl : num(q.no) - num(q.co)) : 0;
        return (
          '<input class="num" inputmode="numeric" style="width:' +
          w +
          'px" data-c="kh106ton" data-m="' +
          E(x.code) +
          '" data-k="' +
          k +
          '" value="' +
          (v ? (k === 'sl' ? KT.fq(v) : f(v)) : '') +
          '" aria-label="' +
          (k === 'sl' ? 'Số lượng tồn ' : 'Giá trị tồn ') +
          E(x.name) +
          '">'
        );
      };
    return (
      '<h2 class="t25">Hàng hóa, nguyên liệu</h2>' +
      khongCo('vt', 'Không theo dõi hàng trong kho') +
      bang(
        'vt',
        S().items,
        [
          { k: 'name', t: 'Tên hàng', w: 170, can: 1 },
          { k: 'unit', t: 'ĐVT', w: 60 },
          { k: 'tk', t: 'Là', sel: boSo(TK_KHO) },
          { k: 'giaMua', t: 'Giá mua', ty: 'n', w: 82 },
          { k: 'giaBan', t: 'Giá bán', ty: 'n', w: 82 },
        ].concat(
          moi
            ? []
            : [
                { t: 'Tồn ngày ' + ngayDau(), r: 1, fn: x => oTon(x, 'sl', 80) },
                { t: 'Giá trị tồn', r: 1, fn: x => oTon(x, 'v', 110) },
              ],
        ),
        'Chưa có mặt hàng nào.',
        '<button class="btn" data-a="kh106them" data-l="vt">+ Mặt hàng</button><button class="btn" data-a="kh106dan" data-l="vt">Dán danh sách hàng, tồn kho</button>',
      ) +
      '<h2 class="t25">Tài sản, đồ dùng còn tính dần vào chi phí</h2>' +
      khongCo('ts', 'Không có tài sản, đồ dùng cần khấu hao, phân bổ') +
      layPS(P.length, 'khoản mua tài sản, đồ dùng', 'kh106tsps') +
      bang(
        'ts',
        S().assets,
        [
          { k: 'name', t: 'Tài sản cố định', w: 190, can: 1 },
          { k: 'nguyenGia', t: 'Nguyên giá', ty: 'n', w: 115, can: 1 },
          { k: 'batDau', t: 'Đưa vào dùng', ty: 'd', w: 90, can: 1 },
          { k: 'thang', t: 'Số tháng', ty: 'n', w: 60 },
        ].concat(
          COT_CP(),
          moi
            ? []
            : [
                {
                  k: 'hm',
                  t: 'Đã khấu hao đến ' + ngayDau(),
                  ty: 'n',
                  w: 120,
                  ph: x => (KT.auto.hmDau(x) ? 'tự tính ' + f(KT.auto.hmDau(x)) : ''),
                },
              ],
        ),
        'Từ 30 triệu đồng và dùng trên một năm thì là tài sản cố định.',
        '<button class="btn" data-a="kh106them" data-l="ts">+ Tài sản</button><button class="btn" data-a="kh106dan" data-l="ts">Dán bảng tài sản</button>',
      ) +
      bang(
        'cp',
        S().prepaids,
        [
          { k: 'name', t: 'Đồ dùng, tiền trả trước', w: 230, can: 1 },
          { k: 'gia', t: 'Giá trị', ty: 'n', w: 115, can: 1 },
          { k: 'tu', t: 'Tính từ ngày', ty: 'd', w: 90 },
          { k: 'thang', t: 'Số tháng', ty: 'n', w: 60 },
        ].concat(COT_CP()),
        'Bàn ghế, máy móc nhỏ, tiền thuê nhà trả trước nhiều tháng.',
        '<button class="btn" data-a="kh106them" data-l="cp">+ Khoản phân bổ</button>',
      ) +
      (suy.length
        ? '<section class="card"><h2>Đưa vào số dư đầu kỳ</h2><table class="t"><thead><tr><th></th><th class="r">Theo danh mục</th><th class="r">Đang khai ở đầu kỳ</th><th></th></tr></thead><tbody>' +
          suy
            .map(x => {
              const ok = Math.abs(x.v - x.cu) < 1;
              return (
                '<tr><td>' +
                E((KH.hkd() ? '' : x.tk + ' ') + x.vi) +
                '</td><td class="r">' +
                F(Math.abs(x.v)) +
                '</td><td class="r">' +
                (x.cu ? F(Math.abs(x.cu)) : 'chưa khai') +
                '</td><td>' +
                (ok ? '<span class="pill ok">khớp</span>' : '<span class="pill warn">' + (x.cu ? 'khác nhau' : 'chưa có') + '</span>') +
                '</td></tr>'
              );
            })
            .join('') +
          '</tbody></table>' +
          (suy.some(x => Math.abs(x.v - x.cu) >= 1)
            ? '<div class="row"><button class="btn" data-a="kh106suy">Ghi số theo danh mục vào đầu kỳ</button><span class="muted">Số cũ khác thì bị thay.</span></div>'
            : '') +
          '</section>'
        : '')
    );
  };
  B.dk = () => {
    const hk = KH.hkd(),
      L = S()
        .opening.map((x, k) => [x, k])
        .filter(([x]) => x.tk || num(x.no) || num(x.co)),
      N = L.reduce((s, [x]) => s + num(x.no), 0),
      C = L.reduce((s, [x]) => s + num(x.co), 0),
      lech = N - C,
      R = DK.soat(S().opening.filter(x => num(x.no) || num(x.co))),
      bo = LS.dl().bo;
    const nhap = (k, t, w, v, x) =>
      '<input data-c="kh106dk" data-n="' +
      k +
      '" data-k="' +
      t +
      '" value="' +
      E(v) +
      '" style="width:' +
      w +
      'px"' +
      (x || '') +
      ' autocomplete="off" aria-label="' +
      { tk: 'Tài khoản', dt: 'Đối tượng', no: 'Dư Nợ', co: 'Dư Có' }[t] +
      '">';
    return (
      '<label class="chk25"><input type="checkbox" data-c="kh106moi"' +
      (bo.moi ? ' checked' : '') +
      '> Công ty mới thành lập, chưa có gì từ trước ngày ' +
      D.fmt(fy()) +
      '</label>' +
      '<p class="muted">Số có vào cuối ngày ' +
      ngayDau() +
      ', lấy ở bảng cân đối kế toán năm trước. Các số đã nhập ở bước ngân hàng, khách hàng, hàng hóa, tài sản và số đầu kỳ nằm trong bảng Sổ PS đều đã có ở đây, không nhập lại.</p>' +
      '<div class="card flat"><div class="tw"><table class="t ps kh106"><thead><tr><th>' +
      (hk ? '' : 'TK') +
      '</th><th>Tên</th><th>Của ai, mặt hàng</th><th class="r">' +
      (hk ? 'Hộ có' : 'Công ty có (Nợ)') +
      '</th><th class="r">' +
      (hk ? 'Hộ nợ, vốn' : 'Công ty nợ, vốn (Có)') +
      '</th><th>Giấy tờ chứng minh</th><th></th></tr></thead><tbody>' +
      (L.length
        ? L.slice(0, 300)
            .map(
              ([x, k]) =>
                '<tr><td>' +
                (hk ? '' : nhap(k, 'tk', 66, x.tk || '', ' list="dl-acc"')) +
                '</td><td>' +
                E(x.tk ? KT.acc.name(x.tk) : '') +
                '</td><td>' +
                (x.vt
                  ? E(x.vt + (num(x.sl) ? ', ' + KT.fq(num(x.sl)) : ''))
                  : nhap(k, 'dt', 90, x.dt || '', ' list="dl-pt"') + ' ' + E(tenDT(x.dt))) +
                '</td><td>' +
                nhap(k, 'no', 120, num(x.no) ? f(num(x.no)) : '', ' class="num" inputmode="numeric"') +
                '</td><td>' +
                nhap(k, 'co', 120, num(x.co) ? f(num(x.co)) : '', ' class="num" inputmode="numeric"') +
                '</td><td class="muted small">' +
                E(DK.giay(x.tk || '')[1]) +
                '</td><td><button class="btn sm dng" data-a="kh106dkxoa" data-n="' +
                k +
                '" title="Xóa" aria-label="Xóa dòng ' +
                E(x.tk) +
                '">✕</button></td></tr>',
            )
            .join('')
        : '<tr><td colspan="7" class="muted" style="padding:14px">Chưa có số nào.</td></tr>') +
      '<tr class="tot"><td></td><td>Cộng</td><td></td><td class="r">' +
      F(N) +
      '</td><td class="r">' +
      F(C) +
      '</td><td colspan="2" class="' +
      (Math.abs(lech) > 0.5 ? 'neg' : '') +
      '">' +
      (Math.abs(lech) > 0.5 ? 'Lệch ' + F(Math.abs(lech)) : 'Hai bên bằng nhau') +
      '</td></tr></tbody></table></div><div class="row" style="padding:10px 14px">' +
      (hk ? '' : '<button class="btn" data-a="kh106dkthem">+ Dòng</button>') +
      (Math.abs(lech) > 0.5
        ? '<button class="btn" data-a="kh106can" title="Chỉ dùng khi chắc đã nhập đủ">Đã đủ, phần lệch ' +
          F(Math.abs(lech)) +
          ' là ' +
          (lech > 0 ? 'lãi' : 'lỗ') +
          ' các năm trước</button>'
        : '') +
      '</div></div>' +
      (R.length
        ? '<div class="soat26">' +
          R.map(
            x =>
              '<div class="s26 ' +
              { loi: 'bad', can: 'warn', hoi: 'info' }[x.muc] +
              '"><span class="pill ' +
              { loi: 'bad', can: 'warn', hoi: 'info' }[x.muc] +
              '">' +
              { loi: 'Phải sửa', can: 'Còn thiếu', hoi: 'Cần xác nhận' }[x.muc] +
              '</span><div><b>' +
              E(x.t) +
              '</b><div class="muted">' +
              E(x.vi) +
              '</div></div>' +
              (x.sua
                ? '<button class="btn sm" data-a="dksua" data-k="' +
                  x.sua[0] +
                  '" data-t="' +
                  E(x.sua[2] || '') +
                  '">' +
                  E(x.sua[1]) +
                  '</button>'
                : '') +
              '</div>',
          ).join('') +
          '</div>'
        : '') +
      hoiThem() +
      UI.ps35.dls()
    );
  };
  const tenDT = c =>
    c
      ? (
          S()
            .partners.concat(S().employees)
            .find(p => p.code === c) || { name: '' }
        ).name
      : '';
  const hoiThem = () => {
    if (KH.moi()) return '';
    const L = DK.HOI.filter(h => !S().opening.some(x => h[3].test(x.tk || '') && (num(x.no) || num(x.co)))),
      bo = LS.dl().bo.dkKhong || {};
    return L.length
      ? '<h2 class="t25">Lúc đó công ty có thêm khoản nào không?</h2><div class="card flat"><div class="tw"><table class="t"><tbody>' +
          L.map(
            h =>
              '<tr class="' +
              (bo[h[0]] ? 'faint' : '') +
              '"><td><b>' +
              E(h[1]) +
              '</b><div class="muted small">' +
              E(h[4]) +
              '</div></td><td class="r"><input class="num" inputmode="numeric" size="14" data-c="kh106hoi" data-k="' +
              h[0] +
              '" aria-label="' +
              E(h[1]) +
              '" placeholder="Số tiền"></td><td class="nw"><label class="chk25"><input type="checkbox" data-c="dkkhong" data-k="' +
              h[0] +
              '"' +
              (bo[h[0]] ? ' checked' : '') +
              '> Không có</label></td></tr>',
          ).join('') +
          '</tbody></table></div></div>'
      : '';
  };
  B.soat = () => {
    const T = TR.ds(),
      loc = TR.nho().loc || [],
      con = KH.buoc().filter(b => !b.xong && b.k !== 'soat');
    return (
      (T.length
        ? '<section class="card"><h2>Chỗ khai ở hai nơi, cần bạn chọn</h2>' +
          T.map(
            x =>
              '<div class="tr106"><p><b>' +
              E(x.t) +
              '</b><br><span class="muted">' +
              E(x.vi) +
              '</span></p><div class="row">' +
              x.chon
                .map(
                  c =>
                    '<button class="btn sm' +
                    (c[0] === x.def ? ' pri' : '') +
                    '" data-a="kh106chon" data-k="' +
                    E(x.key) +
                    '" data-v="' +
                    E(c[0]) +
                    '">' +
                    E(c[1]) +
                    '</button>',
                )
                .join('') +
              '</div>' +
              (x.l.length || x.dk.length
                ? UI.vetDong('N|' + x.key, x.l.map(id => S().journal.find(l => l.id === id)).filter(Boolean), { dk: x.dk, ten: x.ma })
                : '') +
              '</div>',
          ).join('') +
          '</section>'
        : '<div class="notice ok">Không còn chỗ nào khai trùng giữa danh mục, số dư đầu kỳ và Sổ PS.</div>') +
      (loc.length
        ? '<details class="card"><summary>Đã tự lọc ' +
          loc.length +
          ' chỗ trùng</summary><ul>' +
          loc.map(x => '<li>' + E(x.t) + ' <span class="muted">' + D.fmt(x.ng) + '</span></li>').join('') +
          '</ul><p class="muted">Muốn trả lại thì dùng Hoàn tác, hoặc Khôi phục ở Kiểm tra dữ liệu, mục Lịch sử.</p></details>'
        : '') +
      (con.length
        ? '<section class="card"><h2>Còn thiếu</h2><div class="ds25">' +
          con
            .map(
              b =>
                '<button class="h25" data-a="kh106b" data-k="' +
                b.k +
                '"><span class="m"><b>' +
                E(b.t) +
                '</b><span>' +
                E(b.thieu.join(', ')) +
                '</span></span><span class="di" aria-hidden="true">›</span></button>',
            )
            .join('') +
          '</div><p class="muted">Thiếu vẫn ghi sổ được, bổ sung lúc nào cũng được.</p></section>'
        : '<div class="notice ok"><b>Đã khai đủ.</b></div>') +
      '<section class="card"><h2>Làm tiếp</h2><div class="row">' +
      (S().journal.some(l => !l.tag)
        ? '<button class="btn pri" data-a="go" data-id="chk">Kiểm tra dữ liệu</button><button class="btn" data-a="go" data-id="viec">Về Việc cần làm</button>'
        : '<button class="btn pri" data-a="paste">Dán bảng Sổ PS</button><button class="btn" data-a="vc" data-v="lamso">Làm sổ từ sổ phụ, hóa đơn</button><button class="btn" data-a="vc" data-v="ghi">Ghi một việc mới</button>') +
      '</div></section>'
    );
  };

  /* ================= MÀN HÌNH ================= */
  const HOI = {
    cty: 'Công ty của bạn là ai?',
    thue: 'Khai thuế và ghi sổ theo cách nào?',
    von: 'Ai góp vốn, ai ký?',
    nh: 'Tiền để ở đâu?',
    nv: 'Ai làm việc ở công ty?',
    dt: 'Mua của ai, bán cho ai?',
    hang: 'Có hàng, máy móc, đồ dùng gì?',
    dk: 'Trước ngày bắt đầu ghi sổ, công ty có gì và nợ gì?',
    soat: 'Có chỗ nào khai hai lần không?',
  };
  UI.route('khai', 'Khai báo ban đầu', 'Thiết lập', false, () => {
    const L = KH.buoc(),
      k = buocNay(),
      i = L.findIndex(b => b.k === k),
      b = L[i];
    st().b = k;
    return (
      '<div class="ph"><div><h1>' +
      E(HOI[k]) +
      '</h1><div class="sub">Bước ' +
      (i + 1) +
      ' trên ' +
      L.length +
      '. Gõ tới đâu lưu tới đó.' +
      (b.thieu.length ? ' <b>Còn thiếu:</b> ' + E(b.thieu.join(', ')) + '.' : '') +
      '</div></div></div><div class="kb106"><nav class="bc106" aria-label="Các bước khai báo">' +
      L.map(
        (x, n) =>
          '<button data-a="kh106b" data-k="' +
          x.k +
          '" class="' +
          (x.k === k ? 'on' : '') +
          (x.xong ? ' x' : '') +
          '"' +
          (x.k === k ? ' aria-current="step"' : '') +
          '><i>' +
          (x.xong ? '✓' : n + 1) +
          '</i><span>' +
          E(x.t) +
          '</span></button>',
      ).join('') +
      '</nav><div class="nd106">' +
      B[k]() +
      '<div class="chan25">' +
      (i ? '<button class="btn" data-a="kh106b" data-k="' + L[i - 1].k + '">Quay lại</button>' : '') +
      '<span class="sp"></span>' +
      (i < L.length - 1
        ? '<button class="btn pri" data-a="kh106toi" data-k="' + L[i + 1].k + '">Tiếp: ' + E(L[i + 1].t.toLowerCase()) + '</button>'
        : '') +
      '</div></div></div>'
    );
  });
  const den = k => {
    st().b = k;
    if (UI.at !== 'khai') return UI.go('khai', { khai: st() });
    UI.render();
    $('#page').scrollTop = 0;
  };
  UI.act.kh106b = el => den(el.dataset.k);
  /** qua bước sau: ghi số suy từ danh mục, lọc các chỗ chắc chắn trùng */
  UI.act.kh106toi = el => {
    const k = buocNay();
    let ke = [],
      n = 0;
    KT.motBuoc(() => {
      TR.nho().xem = Object.assign({}, TR.nho().xem, { [k]: 1 });
      if (k === 'hang' && !KH.moi()) n = KH.ghiSuy();
      if (n) KT.touch(true);
      ke = TR.tuLoc();
    }, true);
    KT.touch(true);
    den(el.dataset.k);
    keLoc(ke, n ? 'Đã đưa ' + n + ' tài khoản tài sản vào số dư đầu kỳ. ' : '');
  };
  const keLoc = (ke, truoc) => {
    if (ke.length || truoc)
      UI.toast((truoc || '') + (ke.length ? 'Đã tự lọc ' + ke.length + ' chỗ trùng: ' + ke[0] + (ke.length > 1 ? ' …' : '') : ''));
  };
  UI.keLoc106 = keLoc;

  /* ---- xử lý ô nhập ---- */
  UI.act.kh106doc = () => {
    const t = ($('#kh106dk') || {}).value || '';
    if (t.trim().length < 20) return UI.toast('Dán nội dung giấy đăng ký vào ô trước');
    const r = KH.docDK(t);
    if (!Object.keys(r).length) return UI.toast('Không đọc được tên, mã số thuế hay địa chỉ trong đoạn này');
    let q;
    sua(() => {
      q = KH.nhanDK(r);
      KT.logAct('Điền thông tin công ty từ giấy đăng ký', q.n, true);
    });
    UI.toast('Đã điền ' + q.n + ' ô' + (q.khac.length ? ', ' + q.khac.length + ' ô khác với số đã khai' : ''));
    if (q.khac.length) hoiKhac(q.khac);
  };
  const doiKieu = (el, v) => {
    if (el.dataset.ty === 'n') return num(v);
    if (el.dataset.ty !== 'd' || !v) return v;
    return D.parse(v) || null;
  };
  UI.chg.kh106f = el => {
    const { l, m, k } = el.dataset,
      x = S()[KH.KHO[l]].find(q => q.code === m),
      v = doiKieu(el, el.value.trim());
    if (!x) return;
    if (v === null) return UI.toast('Ngày không hợp lệ, ghi dạng 05/03/2026');
    const loi = k === 'cccd' ? KH.cccdSai(v) : k === 'mst' ? KH.mstSai(v) : '';
    let ke = [];
    sua(() => {
      x[k] = v;
      if (l === 'ts' && k === 'hm' && !el.value.trim()) delete x.hm;
      if (l === 'vt' && k === 'tk') {
        const q = dauVT(x);
        if (q) q.tk = v;
      }
      if (/^(name|cccd|mst|soBHXH)$/.test(k) && v) {
        KT.touch(true);
        ke = TR.tuLoc();
      }
    });
    if (loi) UI.toast(loi);
    else keLoc(ke);
  };
  UI.act.kh106them = el => {
    const l = el.dataset.l;
    let x;
    sua(() => {
      x = KH.them(l, el.dataset.t ? { type: el.dataset.t } : {});
      const n = TR.nho();
      const kk = { nv: 'nv', dt: el.dataset.t === 'CSH' ? '' : 'dt', vt: 'vt', ts: 'ts', cp: 'ts' }[l];
      if (kk && n.khong) delete n.khong[kk];
    });
    const i = document.querySelector('#page [data-m="' + CSS.escape(x.code) + '"] input');
    if (i) i.focus();
  };
  UI.act.kh106xoa = el => {
    const { l, m } = el.dataset,
      x = S()[KH.KHO[l]].find(q => q.code === m),
      dung = S().journal.filter(j => [j.dt, j.dn, j.dc, j.vt, j.ts].includes(m)).length;
    UI.ask(
      'Xóa ' + E((x && x.name) || m) + '?' + (dung ? ' Đang có ' + dung + ' dòng Sổ PS dùng mã này.' : ''),
      'Xóa',
      () => {
        UI.closeModal();
        sua(() => {
          S()[KH.KHO[l]] = S()[KH.KHO[l]].filter(q => q !== x);
          S().opening = S().opening.filter(q => q.dt !== m && q.vt !== m);
        });
      },
      true,
    );
  };
  UI.chg.kh106khong = el =>
    sua(() => {
      const n = TR.nho();
      n.khong = Object.assign({}, n.khong);
      if (el.checked) n.khong[el.dataset.k] = 1;
      else delete n.khong[el.dataset.k];
    });
  UI.chg.kh106cd = el => {
    const y = +fy().slice(0, 4);
    sua(() => {
      KT.datCheDo(y, el.value);
      KT.logAct('Đổi chế độ kế toán năm ' + y + ' sang ' + KT.CHEDO[el.value].n, 1, true);
    });
  };
  UI.act.kh106mot = () =>
    sua(() => {
      S().partners.find(p => p.type === 'CSH').vonCK = num(co().vonDieuLe);
    });
  UI.act.kh106gop = el => {
    const p = S().partners.find(x => x.code === el.dataset.m),
      K = KT.capital().members.find(x => x.code === p.code) || { ck: 0, gop: 0 };
    UI.modal(
      E(p.name || p.code) + ' góp vốn',
      '<p class="muted">Ghi một lần góp vào Sổ PS. Sổ đã có lần góp này rồi thì phần mềm chỉ gắn tên, không ghi thêm.</p><div class="form"><label class="f"><span>Số tiền</span><input id="kh106gt" class="num" inputmode="numeric" value="' +
        (K.ck > K.gop ? f(K.ck - K.gop) : '') +
        '"></label><label class="f"><span>Ngày góp</span><input id="kh106gn" value="' +
        E(D.fmt(D.parse(co().ngayDangKy)) || '') +
        '" placeholder="dd/mm/yyyy"></label><label class="f"><span>Góp bằng</span><select id="kh106gk"><option value="112">Chuyển khoản</option><option value="111">Tiền mặt</option></select></label></div>',
      '<button class="btn" data-a="close">Hủy</button><button class="btn pri" data-a="kh106gopok" data-m="' + E(p.code) + '">Ghi</button>',
    );
  };
  UI.act.kh106gopok = el => {
    const v = [$('#kh106gt').value, $('#kh106gn').value, $('#kh106gk').value];
    if (D.parse(v[1]) && D.parse(v[1]) < fy())
      return UI.toast('Góp trước ngày ' + D.fmt(fy()) + ' thì khai ở bước Số dư đầu kỳ, dòng 4111');
    if (!(num(v[0]) > 0) || !D.parse(v[1])) return UI.toast('Cần số tiền và ngày góp');
    let r;
    UI.closeModal();
    sua(() => {
      const L = TR.nganHang();
      r = KH.gopVon(el.dataset.m, v[1], v[0], v[2] === '112' ? (L[0] || { code: KT.acc.has('1121') ? '1121' : '112' }).code : '111');
    });
    UI.toast(
      r.trung ? 'Sổ PS đã có lần góp này (' + (r.trung.ct || D.fmt(D.parse(r.trung.ng))) + '), không ghi thêm' : 'Đã ghi góp vốn vào Sổ PS',
    );
  };
  UI.chg.kh106nh = el => {
    const { m, k } = el.dataset;
    if (!m) return;
    sua(() => {
      if (k === 'du') {
        if (m === '111') {
          const t = S().opening.find(q => /^111/.test(q.tk));
          KH.datDau(t ? t.tk : KT.acc.has('1111') ? '1111' : '111', '', num(el.value));
        } else KH.datDau(m, '', num(el.value));
        return;
      }
      const a = S().accounts.find(q => q.code === m);
      a[k] = el.value.trim();
      if (k === 'nh' && a[k]) a.name = 'Tiền gửi ' + a[k];
      const d = TR.nganHang()[0];
      if (d) Object.assign(co(), { nganHang: d.nh + (d.cn ? ', ' + d.cn : ''), tknh: d.stk });
    });
  };
  UI.act.kh106nhthem = () => {
    const v = {};
    document.querySelectorAll('#kh106nhm input').forEach(i => (v[i.dataset.k] = i.value.trim()));
    if (!v.nh) return UI.toast('Cần tên ngân hàng');
    const cu = v.stk && TR.nganHang().find(a => String(a.stk).replace(/\D/g, '') === v.stk.replace(/\D/g, ''));
    if (cu) return UI.toast('Số tài khoản này đã khai ở TK ' + cu.code);
    sua(() => {
      const a = KH.themNH(v),
        n = TR.nho();
      if (num(v.du)) KH.datDau(a.code, '', num(v.du));
      if (n.khong) delete n.khong.nh;
      if (!co().tknh) Object.assign(co(), { nganHang: a.nh + (a.cn ? ', ' + a.cn : ''), tknh: a.stk });
    });
  };
  UI.act.kh106nhsp = () =>
    sua(() => {
      const L = TR.nganHang();
      LS.dl().sp.forEach(s => {
        if (s.ten && !L.some(a => KT.imp.norm(a.nh) === KT.imp.norm(s.ten))) L.push(KH.themNH({ nh: s.ten }));
      });
    });
  const layXong = (g, chu) => {
    let n, ke;
    sua(() => {
      n = g();
      KT.touch(true);
      ke = TR.tuLoc();
      KT.logAct('Lấy ' + n + ' ' + chu + ' từ Sổ PS vào danh mục', n, true);
    });
    UI.toast('Đã lấy ' + n + ' ' + chu + ' từ Sổ PS' + (ke.length ? ', lọc ' + ke.length + ' chỗ trùng' : ''));
  };
  UI.act.kh106nvps = () => layXong(KH.layNV, 'nhân viên');
  UI.act.kh106dtps = () => layXong(KH.layDT, 'đối tượng');
  UI.act.kh106tsps = () =>
    layXong(() => {
      const L = KH.tuPS().ts;
      LS.ghiTaiSan(L);
      return L.length;
    }, 'tài sản, đồ dùng');
  UI.chg.kh106no = el => {
    const p = S().partners.find(x => x.code === el.dataset.m),
      v = num(el.value);
    if (!p) return;
    sua(() => KH.datDau(p.type === 'NCC' ? '331' : '131', p.code, p.type === 'NCC' ? -v : v));
  };
  UI.chg.kh106ton = el => {
    const x = S().items.find(q => q.code === el.dataset.m),
      v = num(el.value);
    if (!x) return;
    sua(() => {
      let q = dauVT(x);
      if (!q) S().opening.push((q = { tk: x.tk || '156', dt: '', vt: x.code, sl: '', no: 0, co: 0 }));
      if (el.dataset.k === 'v') q.no = v;
      else {
        q.sl = v;
        if (!num(q.no) && num(x.giaMua)) q.no = KT.rnd(v * num(x.giaMua));
      }
      S().opening = S().opening.filter(y => y !== q || num(q.no) || num(q.sl));
    });
  };
  UI.act.kh106suy = () => sua(() => KH.ghiSuy(true));
  UI.chg.kh106moi = el =>
    sua(() => {
      LS.dl().bo.moi = el.checked ? 1 : 0;
    });
  UI.chg.kh106dk = el => {
    const x = S().opening[+el.dataset.n],
      k = el.dataset.k,
      v = el.value.trim();
    if (!x) return;
    if (k === 'tk' && v && !KT.acc.has(v)) {
      el.value = x.tk || '';
      return UI.toast('Tài khoản “' + v + '” không có trong hệ thống tài khoản');
    }
    sua(() => {
      x[k] = /^(no|co)$/.test(k) ? num(v) : v;
      delete x.auto;
    });
  };
  UI.act.kh106dkthem = () => {
    sua(() => S().opening.push({ tk: '', dt: '', vt: '', sl: '', no: 0, co: 0 }));
    const L = document.querySelectorAll('[data-c=kh106dk][data-k=tk]');
    if (L.length) L[L.length - 1].focus();
  };
  UI.act.kh106dkxoa = el => sua(() => S().opening.splice(+el.dataset.n, 1));
  UI.act.kh106can = () => sua(() => KH.can());
  UI.chg.kh106hoi = el => {
    const h = DK.HOI.find(x => x[0] === el.dataset.k),
      v = num(el.value);
    if (!h || !v) return;
    sua(() => TR.congDau(KT.acc.has(h[0]) ? h[0] : h[0].slice(0, 3), '', h[2] === 'no' ? v : -v));
  };
  UI.act.kh106chon = el => {
    sua(() => {
      const t = TR.lam(el.dataset.k, el.dataset.v);
      if (t) KT.logAct('Xử lý chỗ trùng: ' + t, 1, true);
    });
  };

  /* ================= DÁN DANH SÁCH TỪ EXCEL ================= */
  const TEN = { nv: 'nhân viên', dt: 'đối tượng', vt: 'hàng hóa, tồn kho', ts: 'tài sản' };
  UI.act.kh106dan = el => {
    const { l, t } = el.dataset;
    UI.modal(
      'Dán danh sách ' + (t === 'KH' ? 'khách hàng' : t === 'NCC' ? 'nhà cung cấp' : TEN[l]),
      '<p>Chép cả bảng trong Excel, gồm dòng tiêu đề, rồi dán vào ô dưới; hoặc mở file. Cột nào không có thì bỏ qua. Người đã khai rồi thì chỉ điền ô còn trống.</p><p class="muted">Tên cột nhận được: ' +
        E(KH.TIEU_DE[l].join(', ')) +
        '. <button class="lk" data-a="kh106mau" data-l="' +
        l +
        '">Chép dòng tiêu đề mẫu</button></p><textarea id="kh106bang" rows="10" style="width:100%" aria-label="Bảng cần dán"></textarea>',
      '<button class="btn" data-a="kh106tep" data-l="' +
        l +
        '" data-t="' +
        (t || '') +
        '">Mở file Excel</button><span class="sp"></span><button class="btn" data-a="close">Hủy</button><button class="btn pri" data-a="kh106nhan" data-l="' +
        l +
        '" data-t="' +
        (t || '') +
        '">Nhận danh sách</button>',
      true,
    );
    const x = $('#kh106bang');
    if (x) x.focus();
  };
  UI.act.kh106mau = el => {
    const t = KH.TIEU_DE[el.dataset.l].join('\t');
    navigator.clipboard.writeText(t).then(
      () => UI.toast('Đã chép dòng tiêu đề, dán vào dòng 1 của Excel'),
      () => UI.toast('Trình duyệt chặn chép'),
    );
  };
  const nhanBang = (l, t, rows) => {
    const B0 = KH.docBang(l, rows);
    if (B0.loi) return UI.toast(B0.loi);
    let r, ke;
    UI.closeModal();
    sua(() => {
      r = KH.nhan(l, B0.ds, l === 'dt' && t ? { type: t } : {});
      const n = TR.nho();
      if (n.khong) delete n.khong[l];
      KT.touch(true);
      ke = TR.tuLoc();
      KT.logAct('Nhận danh sách ' + TEN[l] + ': ' + r.moi + ' mới, ' + r.dien + ' điền thêm', r.moi + r.dien, true);
    });
    UI.toast(
      'Nhận ' +
        B0.ds.length +
        ' dòng: ' +
        [
          r.moi && r.moi + ' mới',
          r.dien && r.dien + ' đã có, điền thêm ô trống',
          r.giong && r.giong + ' đã có đủ',
          ke.length && 'lọc ' + ke.length + ' chỗ trùng',
        ]
          .filter(Boolean)
          .join(', ') +
        (r.khac.length ? '. ' + r.khac.length + ' ô khác số, cần chọn' : ''),
    );
    if (r.khac.length) hoiKhac(r.khac);
  };
  UI.act.kh106nhan = el => {
    const t = $('#kh106bang').value;
    if (t.trim()) nhanBang(el.dataset.l, el.dataset.t, KT.tep.tach(t));
  };
  UI.act.kh106tep = el => {
    const { l, t } = el.dataset;
    UI.chonTep(false, async fs => {
      try {
        const sh = await KT.tep.doc(fs[0].name, await fs[0].arrayBuffer());
        const s = sh.find(x => !KH.docBang(l, x.rows).loi) || sh[0];
        nhanBang(l, t, s.rows);
      } catch (e) {
        UI.toast('Không đọc được file: ' + e.message);
      }
    });
  };
  /* ---- chỗ khác nhau giữa số đã khai và số mới ---- */
  let KHAC = [];
  const NHAN = {
    name: 'Tên',
    cccd: 'Số căn cước',
    mst: 'Mã số thuế',
    soBHXH: 'Số sổ BHXH',
    chucDanh: 'Chức danh',
    boPhan: 'Bộ phận',
    ngaySinh: 'Ngày sinh',
    gioiTinh: 'Giới tính',
    cuTru: 'Địa chỉ',
    vao: 'Vào làm',
    loaiHD: 'Loại hợp đồng',
    soHD: 'Số hợp đồng',
    ngayHD: 'Ngày ký',
    hanHD: 'Hết hạn',
    luongCB: 'Lương',
    luongDongBH: 'Lương đóng BH',
    phuCap: 'Phụ cấp',
    address: 'Địa chỉ',
    phone: 'Điện thoại',
    email: 'Email',
    unit: 'Đơn vị tính',
    giaMua: 'Giá mua',
    giaBan: 'Giá bán',
    nguyenGia: 'Nguyên giá',
    thang: 'Số tháng',
    batDau: 'Đưa vào dùng',
    hm: 'Đã khấu hao',
  };
  const hienO = (k, v) => (/^\d{4}-\d\d-\d\d$/.test(v) ? D.fmt(v) : typeof v === 'number' ? F(v) : String(v));
  const hoiKhac = ds => {
    KHAC = ds;
    UI.modal(
      ds.length + ' chỗ đã khai khác với bảng mới',
      '<p>Chọn số đúng cho từng chỗ. Không chọn thì giữ số đang có.</p><div class="tw" style="max-height:52vh"><table class="t"><thead><tr><th>Hồ sơ</th><th>Ô</th><th>Đang có</th><th>Bảng mới</th></tr></thead><tbody>' +
        ds
          .map((x, i) => {
            const t = v => E(x.loai ? hienO(x.k, v) : KH.hienCty(x.k, v));
            return (
              '<tr><td>' +
              E(x.name || 'Công ty') +
              '</td><td>' +
              E(x.loai === 'dk' ? 'Số dư đầu kỳ ' + x.k : x.loai ? NHAN[x.k] || x.k : KH.NHAN_CTY[x.k]) +
              '</td><td><label class="chk25"><input type="radio" name="k106_' +
              i +
              '" value="cu" checked> ' +
              t(x.cu) +
              '</label></td><td><label class="chk25"><input type="radio" name="k106_' +
              i +
              '" value="moi"> ' +
              t(x.moi) +
              '</label></td></tr>'
            );
          })
          .join('') +
        '</tbody></table></div>',
      '<button class="btn" data-a="kh106het">Chọn hết theo bảng mới</button><span class="sp"></span><button class="btn" data-a="close">Giữ hết số đang có</button><button class="btn pri" data-a="kh106khac">Ghi lựa chọn</button>',
      true,
    );
  };
  UI.act.kh106het = () => document.querySelectorAll('#modal input[value=moi]').forEach(x => (x.checked = true));
  UI.act.kh106khac = () => {
    const L = KHAC.filter((x, i) => (document.querySelector('input[name=k106_' + i + ']:checked') || {}).value === 'moi');
    UI.closeModal();
    if (!L.length) return;
    sua(() => {
      L.forEach(KH.lay);
      KT.logAct('Lấy ' + L.length + ' số mới thay số đã khai', L.length, true);
    });
    UI.toast('Đã thay ' + L.length + ' ô theo bảng mới');
  };

  /* ================= NHẬP SỔ PS KHI ĐÃ KHAI ================= */
  const NHAN_DK = {
    trung: ['ok', 'Đã khai đúng số này, giữ một'],
    khac: ['warn', 'Khác số đã khai'],
    moi: ['info', 'Chưa khai, ghi thêm'],
    tong: ['ok', 'Đã khai theo số tổng, thay bằng chi tiết'],
  };
  /** bảng so số dư đầu kỳ của bảng dán với số đã khai, hiện ở bước soát trước khi ghi */
  UI.soDK106 = (op, r) => {
    if (!S().opening.some(x => num(x.no) || num(x.co))) return '';
    const L = TR.soDK(op, r),
      g = (UI.imp.dkGiu = UI.imp.dkGiu || {});
    return (
      '<div class="card" style="margin-top:8px"><h2>So với số dư đầu kỳ đã khai</h2><table class="t"><thead><tr><th>TK</th><th>Của ai</th><th class="r">Đã khai</th><th class="r">Bảng này</th><th></th></tr></thead><tbody>' +
      L.map(
        x =>
          '<tr><td>' +
          E(x.tk + ' ' + KT.acc.name(x.tk)) +
          '</td><td>' +
          E(tenDT(x.dt) || x.dt) +
          '</td><td class="r nw">' +
          (x.cu ? (x.cu < 0 ? 'Có ' : 'Nợ ') + F(Math.abs(x.cu)) : '') +
          '</td><td class="r nw">' +
          (x.v < 0 ? 'Có ' : 'Nợ ') +
          F(Math.abs(x.v)) +
          '</td><td>' +
          (x.tt === 'khac'
            ? chon(
                'data-c="kh106giu" data-k="' + E(x.key) + '" aria-label="Chọn số dư ' + E(x.tk) + '"',
                [
                  ['', 'Lấy số của bảng này'],
                  ['1', 'Giữ số đã khai'],
                ],
                g[x.key] || '',
              )
            : '<span class="pill ' + NHAN_DK[x.tt][0] + '">' + NHAN_DK[x.tt][1] + '</span>') +
          '</td></tr>',
      ).join('') +
      '</tbody></table></div>'
    );
  };
  UI.chg.kh106giu = el => {
    UI.imp.dkGiu = Object.assign({}, UI.imp.dkGiu, { [el.dataset.k]: el.value });
  };

  /* ================= LỜI MỜI Ở TRANG CHỦ VÀ SAU KHI NHẬP ================= */
  /** thẻ khai báo: sổ mới tinh thì hỏi đang ở trường hợp nào, khai dở thì cho làm tiếp, đủ rồi thì không hiện */
  UI.the106 = () => {
    if (KT.readOnly) return '';
    if (KH.moiTinh())
      return (
        '<section class="card md106"><h2>Bắt đầu: công ty của bạn đang ở trường hợp nào?</h2><div class="ba25">' +
        [
          ['moi', 'Mới thành lập', 'Khai công ty, người góp vốn, nhân sự. Không có số dư đầu kỳ.'],
          ['cu', 'Đang hoạt động, chuyển sổ sang đây', 'Khai đủ công ty, nhân sự, công nợ, tài sản, số dư cuối năm trước.'],
          [
            'ps',
            'Đã có bảng Sổ PS trong Excel',
            'Dán bảng trước. Phần mềm lấy ra số dư đầu kỳ, nhân sự, đối tượng, rồi hỏi phần còn thiếu.',
          ],
        ]
          .map(
            x =>
              '<button class="hop25 lua106" data-a="kh106kieu" data-k="' + x[0] + '"><b>' + x[1] + '</b><span>' + x[2] + '</span></button>',
          )
          .join('') +
        '</div><p class="muted">Muốn xem thử trước? <button class="lk" data-a="demo">Nạp dữ liệu mẫu</button> hoặc <button class="lk" data-a="restore">mở file sao lưu</button></p></section>'
      );
    const L = KH.buoc(),
      n = L.filter(b => b.xong).length,
      c = L.filter(b => !b.xong);
    if (!c.length || (S().meta || {}).demo) return '';
    return (
      '<section class="card md106 row"><div style="flex:1"><h2>Khai báo ban đầu: xong ' +
      n +
      '/' +
      L.length +
      '</h2><p class="muted">Còn thiếu: ' +
      E(
        c
          .slice(0, 3)
          .map(b => b.thieu.join(', '))
          .join(', '),
      ) +
      (c.length > 3 ? '…' : '') +
      '</p></div><button class="btn" data-a="kh106b" data-k="' +
      c[0].k +
      '">Khai tiếp</button></section>'
    );
  };
  UI.act.kh106kieu = el => {
    const k = el.dataset.k;
    sua(() => {
      TR.nho().kieu = k;
      LS.dl().bo.moi = k === 'moi' ? 1 : 0;
    });
    if (k === 'ps') UI.act.paste();
    else den('cty');
  };
  /** sau khi ghi bảng Sổ PS: kể phần lấy được, phần còn thiếu */
  UI.sauDan106 = () => {
    const P = KH.tuPS(),
      c = KH.buoc().filter(b => !b.xong),
      co1 = [
        P.nv.length && P.nv.length + ' nhân viên',
        P.dt.length && P.dt.length + ' đối tượng',
        P.ts.length && P.ts.length + ' tài sản, đồ dùng',
      ].filter(Boolean);
    if (!c.length) return '';
    return (
      '<div class="notice"><b>Khai báo ban đầu còn ' +
      c.length +
      ' mục.</b> ' +
      (co1.length ? 'Đọc được từ bảng này: ' + co1.join(', ') + '. ' : '') +
      'Cần hỏi thêm: ' +
      E(
        c
          .slice(0, 4)
          .map(b => b.thieu.join(', '))
          .join(', '),
      ) +
      '. <button class="btn sm pri" data-a="kh106b" data-k="' +
      (co1.length && P.nv.length ? 'nv' : c[0].k) +
      '">Khai tiếp</button></div>'
    );
  };
})(window);
