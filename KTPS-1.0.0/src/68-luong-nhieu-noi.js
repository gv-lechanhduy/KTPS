// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== NGHIỆP VỤ · tên dùng riêng có đuôi 29 =====
   KT.gdl  lương của chủ, giám đốc: tháng có lãi mới trả; thuế TNCN và bảo hiểm khi làm nhiều nơi
   KT.ct   phân biệt chứng từ với hồ sơ, danh mục các loại chứng từ, đánh dấu sao kê cho cả kỳ */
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
    nz = KT.imp.norm,
    LG = KT.lg,
    MAU = KT.mau,
    HS = KT.hs,
    co = () => S().company,
    so = () => (S().soql = S().soql || {});

  /* ================= 1. LƯƠNG CỦA CHỦ, GIÁM ĐỐC ================= */
  const GD = (KT.gdl = {});
  GD.kho = () => {
    const q = so(),
      k = (q.gd29 = q.gd29 || {});
    k.thang = k.thang || {};
    k.noi = k.noi || {};
    return k;
  };
  /** vai trò quyết định thuế, bảo hiểm và có được trả lương theo lãi hay không */
  GD.VAI = [
    ['chu1', 'Chủ công ty TNHH một thành viên hoặc doanh nghiệp tư nhân'],
    ['gopvon', 'Thành viên góp vốn, cổ đông đang quản lý công ty'],
    ['thue', 'Giám đốc làm thuê, có hợp đồng lao động'],
  ];
  GD.vai = () => GD.kho().vai || (/^(mtv_cn|dntn)$/.test(co().loaiDN || '') ? 'chu1' : co().loaiDN ? 'gopvon' : '');
  GD.LUAT = {
    chu1: {
      theoLai: 1,
      tndn: 'Không được trừ khi tính thuế TNDN, cả lương lẫn bảo hiểm đi kèm. Phần mềm tự gắn nhãn loại ra.',
      tncn: 'Không tính thuế TNCN từ tiền lương ở công ty này. Lương nhận ở công ty khác vẫn chịu thuế bình thường.',
      bh: 'Tháng có lương đóng như người lao động. Tháng không lương vẫn thuộc diện bắt buộc: tự đóng 25% và bảo hiểm y tế 4,5%, trừ khi đóng ở nơi khác hoặc đã đủ tuổi hưu.',
    },
    gopvon: {
      theoLai: 1,
      tndn: 'Được trừ khi trực tiếp điều hành, mức lương ghi trong quyết định hoặc quy chế ký trước, có trả thật.',
      tncn: 'Chịu thuế theo biểu lũy tiến như người lao động.',
      bh: 'Tháng có lương đóng như người lao động. Tháng không lương vẫn thuộc diện bắt buộc, tự đóng, trừ khi đóng ở nơi khác.',
    },
    thue: {
      theoLai: 0,
      tndn: 'Được trừ như lương người lao động.',
      tncn: 'Chịu thuế theo biểu lũy tiến.',
      bh: 'Đóng hằng tháng theo mức lương hợp đồng.',
    },
  };
  GD.nguoi = () => S().employees.find(e => e.code === GD.kho().code) || null;
  GD.bat = () => !!(GD.kho().theoLai && GD.nguoi() && (GD.LUAT[GD.vai()] || {}).theoLai);
  /** lãi của tháng trước khi trả lương cho chủ: doanh thu trừ chi phí, không tính bút toán kết chuyển và lương của chính người này */
  GD.lai = ym => {
    const e = GD.nguoi(),
      ten = e ? nz(e.name) : '',
      a = D.bom(ym),
      b = D.eom(ym);
    let dt = 0,
      cp = 0,
      chu = 0;
    KT.compute().lines.forEach(l => {
      if (l.date < a || l.date > b || l.close || /^911/.test(l.no) || /^911/.test(l.co)) return;
      const v = (/^[57]/.test(l.co) ? l.amt : 0) - (/^[57]/.test(l.no) ? l.amt : 0),
        c = (/^[68]/.test(l.no) ? l.amt : 0) - (/^[68]/.test(l.co) ? l.amt : 0);
      dt += v;
      if (c && /^(334|338[2346])/.test(l.co) && e && ((l.dc || l.pt) === e.code || nz(l.dg).includes(ten))) chu += c;
      else cp += c;
    });
    return { dt: rnd(dt), cp: rnd(cp), chu: rnd(chu), lai: rnd(dt - cp) };
  };
  /** đề xuất cho một tháng. Chỉ đề xuất, người dùng quyết định rồi mới vào bảng lương */
  GD.xet = ym => {
    const k = GD.kho(),
      e = GD.nguoi(),
      l = GD.lai(ym),
      q = k.thang[ym] || null,
      m = num(k.muc),
      t = e ? H.legalAt(ym).bh.nsd : {},
      tong = rnd(m * (1 + (e && e.thamGiaBH === false ? 0 : (t.bhxh || 0) + (t.bhyt || 0) + (t.bhtn || 0)))),
      de = l.lai <= 0 ? 'khong' : l.lai >= tong ? 'tra' : 'giam';
    return Object.assign(l, { ym, q, muc: m, tong, de, giam: de === 'giam' ? Math.floor(l.lai / (tong / m) / 1e4) * 1e4 : 0 });
  };
  GD.thang = y => {
    const L = KT.compute(),
      a = [L.first || '', co().fyStart || y + '-01-01', y + '-01-01'].sort().reverse()[0].slice(0, 7),
      c = (L.last || D.today()).slice(0, 7),
      R = [];
    for (let m = a; m <= c && m.slice(0, 4) === String(y); m = D.addMonths(m, 1)) R.push(m);
    return R;
  };
  GD.dat = o => {
    const k = GD.kho();
    let e = S().employees.find(x => nz(x.name) === nz(o.ten));
    if (!e) {
      const c = LG.taoNguoi({ ten: o.ten, tu: (co().fyStart || D.today()).slice(0, 7), muc: [] });
      e = S().employees.find(x => x.code === c);
    }
    e.chucDanh = e.chucDanh || 'Giám đốc';
    e.tkChiPhi = e.tkChiPhi || (KT.acc.has('6421') ? '6421' : '642');
    k.code = e.code;
    k.vai = o.vai;
    k.theoLai = !!(o.theoLai && GD.LUAT[o.vai].theoLai);
    k.muc = num(o.muc);
    if (!(e.muc || []).length) e.luongCB = k.muc;
    e.thueKieu = o.vai === 'chu1' ? 'khongkhautru' : e.thueKieu === 'khongkhautru' ? 'luytien' : e.thueKieu || 'luytien';
    co().gdLuong = k.theoLai ? 'loi' : num(o.muc) ? 'co' : 'khong';
    return e;
  };
  GD.quyet = (ym, k, st) => {
    const o = GD.kho(),
      e = GD.nguoi();
    if (k === 'bo') {
      delete o.thang[ym];
      return;
    }
    o.thang[ym] = { k, st: k === 'tra' ? num(st) : 0, ng: D.today() };
    if (k === 'tra' && num(st)) {
      const sau = D.addMonths(ym, 1);
      LG.datMuc(e, ym, num(st), 0);
      if (!o.thang[sau] || o.thang[sau].k !== 'tra') LG.datMuc(e, sau, num(o.muc), 0);
    }
  };
  KT.ky.GD.splice(2, 0, ['loi', 'Tháng có lãi mới nhận lương']);
  KT.ky.bhGiamDoc.boc(tiep =>
    co().gdLuong !== 'loi'
      ? tiep()
      : {
          kq: 'can',
          ct: 'Có tháng có lương, có tháng không',
          vi: 'Tháng có lương đóng cùng bảng lương; tháng không lương vẫn thuộc diện tự đóng. Đổi nhóm liên tục phải báo điều chỉnh từng tháng, nên hỏi trước cơ quan bảo hiểm đang quản lý.',
        },
  );

  /* ---- bảng lương: tháng chưa quyết định trả thì không có lương; giảm trừ, bảo hiểm ở nơi khác ---- */
  H.calcEmp.boc((tiep, e, ym, rec, std) => {
    const k = so().gd29,
      q = k && k.theoLai && k.code === e.code ? (k.thang || {})[ym] : 1;
    if (!q || q.k === 'khong') rec = Object.assign({}, rec, { ngayCong: 0, khongDongBH: true, thuong: 0, ot: 0 });
    const r = tiep(e, ym, rec, std),
      lg = H.legalAt(ym);
    /* đóng bảo hiểm ở nơi khác: nơi này chỉ đóng quỹ tai nạn lao động, bệnh nghề nghiệp */
    if (e.bhNoiKhac && r.tong > 0) {
      const b = Math.min(Math.max(r.base0, r.san), r.capBH),
        t = rnd(b * (lg.bh.tnldBnn || 0.005)),
        cu = r.bhNLD;
      r.thucLinh += cu;
      r.chiPhiDN += t - r.bhNSD - r.kpcd;
      r.nld = { bhxh: 0, bhyt: 0, bhtn: 0 };
      r.nsd = { bhxh: t, bhyt: 0, bhtn: 0 };
      r.bhNLD = 0;
      r.bhNSD = t;
      r.kpcd = 0;
      r.baseBH = 0;
      r.baseTN = 0;
      r.tnld = b;
    }
    /* giảm trừ gia cảnh đã đăng ký ở nơi khác: nơi này tính thuế lũy tiến không trừ */
    if ((e.gtNoiKhac || e.bhNoiKhac) && e.thueKieu !== 'vanglai' && e.thueKieu !== 'khongkhautru') {
      if (e.gtNoiKhac) r.giamTruGC = 0;
      const cu = r.tncn;
      r.tntt = Math.max(0, r.tnct - r.bhNLD - r.bhTN - r.giamTruGC);
      r.tncn = H.bieu(r.tntt, lg.bieu);
      r.thucLinh += cu - r.tncn;
    }
    return r;
  });
  /** lương chủ công ty một thành viên không được trừ; nhãn đúng cho phần chỉ đóng tai nạn lao động */
  {
    const g = A.payroll;
    A.payroll = ym => {
      const r = g(ym),
        e = GD.nguoi(),
        cua = (l, x) => l.dt === x.code || (l.dg || '').includes(' – ' + x.name + ' T');
      if (e && GD.vai() === 'chu1')
        r.lines.forEach(l => {
          if (cua(l, e) && /^6/.test(l.no)) l.tn = 'LUONG';
        });
      S()
        .employees.filter(x => x.bhNoiKhac)
        .forEach(x =>
          r.lines.forEach(l => {
            if (cua(l, x) && /^3383/.test(l.co))
              l.dg = l.dg.replace(/^BHXH [\d,.]+% NSDLĐ/, 'Bảo hiểm tai nạn lao động ' + KT.pct(H.legalAt(ym).bh.tnldBnn || 0.005, 1));
          }),
        );
      return r;
    };
  }

  /* ---- thu nhập nhiều nơi trong năm ---- */
  GD.NOI = [
    ['hd', 'Có hợp đồng từ 3 tháng, hoặc làm quản lý có lương'],
    ['ngan', 'Không hợp đồng hoặc dưới 3 tháng, bị trừ 10%'],
    ['chu', 'Chủ công ty một thành viên ở nơi đó'],
    ['khong', 'Quản lý không nhận lương'],
  ];
  GD.dsNoi = (code, y) => {
    const k = GD.kho().noi,
      key = code + '|' + y;
    return (k[key] = k[key] || []);
  };
  /** o.gt: nơi tính giảm trừ gia cảnh, 'day' hoặc id nơi khác; o.bhDau: nơi đóng bảo hiểm đầu tiên */
  GD.nam = (code, y) => {
    const e = S().employees.find(x => x.code === code),
      q = H.qtt(y).find(x => x.e.code === code || (x.e || {}).code === code) || { tong: 0, mien: 0, tnct: 0, bh: 0, daKT: 0, months: 0 },
      N = GD.dsNoi(code, y),
      chuDay = e && e.code === GD.kho().code && GD.vai() === 'chu1',
      lg = H.legalAt(y + '-12');
    const day = {
        ten: co().name || 'Công ty này',
        loai: chuDay ? 'chu' : e && e.thueKieu === 'vanglai' ? 'ngan' : q.tong > 0 ? 'hd' : 'khong',
        tn: q.tnct,
        bh: q.bh,
        thue: q.daKT,
        day: 1,
      },
      R = [day].concat(N.map(x => ({ id: x.id, ten: x.ten, mst: x.mst, loai: x.loai, tn: num(x.tn), bh: num(x.bh), thue: num(x.thue) })));
    let gc = 0;
    for (let m = 1; m <= 12; m++) {
      const ym = y + '-' + String(m).padStart(2, '0'),
        l = H.legalAt(ym);
      gc += l.gt.ban + l.gt.pt * (e ? H.nptCount(e, ym) : 0);
    }
    const chiu = R.filter(x => /^(hd|ngan)$/.test(x.loai)),
      hd = R.filter(x => x.loai === 'hd' && x.tn > 0),
      ngan = R.filter(x => x.loai === 'ngan' && x.tn > 0),
      nganTB = ngan.reduce((s, x) => s + x.tn, 0) / 12,
      nganDu = ngan.every(x => x.tn < H.vlNguong(y + '-12') || x.thue + 1 >= rnd(x.tn * 0.1));
    const tinh = L => {
      const tn = L.reduce((s, x) => s + x.tn, 0),
        bh = L.reduce((s, x) => s + x.bh, 0),
        tt = Math.max(0, tn - bh - gc),
        thue = H.bieu(tt, lg.bieu, 12),
        da = L.reduce((s, x) => s + x.thue, 0);
      return { tn, bh, tt, thue, da, them: thue - da };
    };
    const het = tinh(chiu),
      boNgan = tinh(hd),
      duocBo = ngan.length > 0 && nganTB <= 15e6 && nganDu,
      uq = hd.length === 1 && !!hd[0].day && (!ngan.length || duocBo);
    const vi = [];
    if (hd.length > 1)
      vi.push('Có lương ở ' + hd.length + ' nơi nên không ủy quyền được cho công ty nào. Người này tự nộp tờ khai quyết toán.');
    else if (uq)
      vi.push(
        'Chỉ có một nơi trả lương theo hợp đồng' +
          (ngan.length ? ', phần trừ 10% bình quân không quá 15 triệu một tháng' : '') +
          ' nên được ủy quyền cho công ty này quyết toán.',
      );
    else if (hd.length === 1 && !hd[0].day) vi.push('Nơi trả lương chính là ' + hd[0].ten + ', việc quyết toán làm ở đó hoặc tự làm.');
    if (R.some(x => x.loai === 'chu')) vi.push('Tiền lương chủ công ty một thành viên tự trả cho mình không đưa vào phần tính thuế này.');
    if (hd.length > 1)
      vi.push('Giảm trừ gia cảnh chỉ đăng ký ở một nơi. Các nơi còn lại vẫn trừ thuế theo biểu lũy tiến nhưng không được giảm trừ.');
    if (duocBo)
      vi.push(
        'Phần đã trừ 10% được chọn không quyết toán. ' +
          (het.them - boNgan.them < -1
            ? 'Gộp vào thì có lợi hơn ' + f(boNgan.them - het.them) + '.'
            : het.them - boNgan.them > 1
              ? 'Không gộp thì có lợi hơn ' + f(het.them - boNgan.them) + '.'
              : ''),
      );
    const BH = [];
    const luong = R.filter(x => /^(hd|chu)$/.test(x.loai) && (x.tn > 0 || x.loai === 'hd')),
      kl = R.filter(x => x.loai === 'khong');
    if (luong.length === 1)
      BH.push('Đóng bảo hiểm ở nơi có lương: ' + luong[0].ten + '.' + (kl.length ? ' Nơi không nhận lương không phải đóng.' : ''));
    else if (luong.length > 1)
      BH.push(
        'Có lương nhiều nơi: đóng bảo hiểm xã hội ở nơi làm đầu tiên. Nơi thứ hai trở đi chỉ đóng quỹ tai nạn lao động 0,5%, công ty trả.',
      );
    else if (R.length > 1) BH.push('Không nhận lương ở đâu cả: tự đóng ở công ty đầu tiên mình quản lý, các nơi khác không đóng nữa.');
    if (luong.length + kl.length > 1) BH.push('Mỗi nơi không đóng phải giữ xác nhận đang đóng ở nơi kia.');
    return {
      e,
      y,
      R,
      gc,
      het,
      boNgan,
      duocBo,
      uq,
      vi,
      BH,
      hd,
      ngan,
      han: uq ? D.nextWorkday(D.iso(y + 1, 3, 31)) : D.nextWorkday(D.iso(y + 1, 4, 30)),
    };
  };

  /* ================= 2. CHỨNG TỪ, HỒ SƠ ================= */
  const CT = (KT.ct = {});
  /** chứng từ: giấy chứng minh khoản tiền, hàng đã phát sinh, dùng để ghi sổ. Hồ sơ: giấy giải thích vì sao có khoản đó, ai cho phép */
  const HOSO =
      /^(hop dong|phu luc|quyet dinh|quy che|noi quy|dieu le|giay chung nhan|dang ky|giay dang ky|uy quyen|giay uy quyen|van ban|to khai|ho so|thong bao|cam ket|ban cam ket|bien ban (hop|thoa thuan)|thoa thuan|de nghi|giay de nghi|don|ly do|thang luong|danh sach|chinh sach|chuong trinh|cccd|so (thanh vien|dang ky)|bao gia|quy trinh|cong van)/,
    CHUNGTU =
      /(hoa don|phieu (thu|chi|nhap|xuat|ke toan)|giay bao (co|no)|uy nhiem|sao ke|so phu|bang luong|bang cham cong|bien lai|giay nop tien|chung tu|bang ke|kiem ke|giao nhan|nghiem thu|bang (thanh toan|phan bo|tinh)|to khai hai quan)/;
  CT.lop = t => {
    const n = nz(t);
    return HOSO.test(n) && !/^to khai hai quan/.test(n) && !/^hop dong.*(hoa don)/.test(n) ? 'hs' : CHUNGTU.test(n) ? 'ct' : 'hs';
  };
  CT.TEN = { ct: 'Chứng từ', hs: 'Hồ sơ' };
  /** [tên, lớp, nguồn, ai lập, dùng khi nào, lưu ý, mẫu, điều kiện đếm trong sổ, biểu thức tìm trong hồ sơ chứng từ] */
  const B = re => l => re.test(l.no) || re.test(l.co),
    NOc = re => l => re.test(l.no),
    COc = re => l => re.test(l.co);
  CT.LOAI = [
    [
      'Hóa đơn mua vào',
      'ct',
      'bn',
      'Người bán',
      'Mua hàng, dịch vụ',
      'Phải đúng tên, mã số thuế công ty',
      '',
      l => (/^331/.test(l.co) && /^(6|15|21|24)/.test(l.no)) || /^133/.test(l.no),
      /hoa don/,
    ],
    [
      'Hóa đơn bán ra',
      'ct',
      'nb',
      'Công ty, trên phần mềm hóa đơn điện tử',
      'Bán hàng, dịch vụ',
      'Lập ngay khi giao hàng hoặc làm xong dịch vụ',
      'R:hoadon',
      l => /^511/.test(l.co),
      /hoa don/,
    ],
    [
      'Giấy báo Nợ',
      'ct',
      'bn',
      'Ngân hàng',
      'Tiền ra khỏi tài khoản: Có 112',
      'Chứng minh đã trả tiền, không chứng minh mua gì',
      '',
      COc(/^112/),
      /giay bao|sao ke|uy nhiem/,
    ],
    [
      'Giấy báo Có',
      'ct',
      'bn',
      'Ngân hàng',
      'Tiền vào tài khoản: Nợ 112',
      'Số chứng từ BC trong sổ là số của công ty, số giao dịch ghi theo ngân hàng',
      '',
      NOc(/^112/),
      /giay bao|sao ke|uy nhiem/,
    ],
    [
      'Sao kê, sổ phụ',
      'ct',
      'bn',
      'Ngân hàng',
      'Mọi khoản qua ngân hàng trong tháng',
      'Sao kê có xác nhận của ngân hàng dùng thay cho từng giấy báo Nợ, báo Có',
      '',
      B(/^112/),
      /giay bao|sao ke|uy nhiem/,
    ],
    [
      'Ủy nhiệm chi',
      'ct',
      'hb',
      'Công ty lập, ngân hàng xác nhận',
      'Ra lệnh cho ngân hàng trả tiền',
      'Lập trước khi trả. Chuyển qua ngân hàng điện tử thì tải bản ngân hàng đã xác nhận, không tự soạn lại sau',
      'unc',
      COc(/^112/),
      /giay bao|sao ke|uy nhiem/,
    ],
    [
      'Ủy nhiệm thu',
      'ct',
      'hb',
      'Người bán lập, gửi ngân hàng',
      'Người bán nhờ ngân hàng thu hộ: điện, nước, viễn thông',
      'Hai bên và ngân hàng phải có thỏa thuận trước. Mình là bên mua thì nhận liên từ ngân hàng',
      'unt',
      null,
      null,
    ],
    [
      'Giấy nộp tiền mặt vào tài khoản',
      'ct',
      'bn',
      'Ngân hàng',
      'Nộp quỹ vào ngân hàng: Nợ 112 / Có 111',
      'Kèm phiếu chi giao tiền đi nộp',
      'P',
      l => /^112/.test(l.no) && /^111/.test(l.co),
      /nop tien|giay bao|sao ke/,
    ],
    [
      'Giấy lĩnh tiền, séc',
      'ct',
      'hb',
      'Công ty lập, ngân hàng xác nhận',
      'Rút tiền về quỹ: Nợ 111 / Có 112',
      'Kèm phiếu thu nhập quỹ',
      'P',
      l => /^111/.test(l.no) && /^112/.test(l.co),
      /rut tien|giay bao|sao ke|sec/,
    ],
    ['Phiếu thu', 'ct', 'nb', 'Công ty', 'Tiền mặt vào quỹ: Nợ 111', 'Mẫu 01-TT. Người nộp, thủ quỹ ký', 'P', NOc(/^111/), /phieu thu/],
    [
      'Phiếu chi',
      'ct',
      'nb',
      'Công ty',
      'Tiền mặt ra khỏi quỹ: Có 111',
      'Mẫu 02-TT. Phiếu chi không thay được hóa đơn',
      'P',
      COc(/^111/),
      /phieu chi/,
    ],
    ['Phiếu nhập kho, xuất kho', 'ct', 'nb', 'Công ty', 'Hàng vào, ra kho', 'Mẫu 01-VT, 02-VT', 'P', B(/^15[2356]/), /phieu (nhap|xuat)/],
    [
      'Phiếu kế toán',
      'ct',
      'nb',
      'Công ty',
      'Kết chuyển, phân bổ, điều chỉnh, không có tiền hay hàng',
      'Phải kèm bảng tính',
      'phieu_kt',
      l => /^911/.test(l.no) || /^911/.test(l.co) || /^(214|242)/.test(l.co),
      /phieu ke toan|bang (tinh|phan bo)/,
    ],
    [
      'Bảng chấm công, bảng lương',
      'ct',
      'nb',
      'Công ty, người lao động ký',
      'Tính lương: Có 334',
      '01-LĐTL đến 08-LĐTL',
      'L:tl',
      l => /^334/.test(l.co) && /^6/.test(l.no),
      /bang luong|bang cham cong/,
    ],
    [
      'Giấy nộp tiền thuế',
      'ct',
      'hb',
      'Công ty lập trên trang thuế điện tử, ngân hàng xác nhận',
      'Nộp thuế: Nợ 333 / Có 112',
      'Tải bản có xác nhận của Kho bạc',
      '',
      l => /^333/.test(l.no) && /^11/.test(l.co),
      /giay nop tien|giay bao|sao ke/,
    ],
    [
      'Thông báo đóng bảo hiểm C12',
      'ct',
      'bn',
      'Cơ quan bảo hiểm',
      'Nộp bảo hiểm: Nợ 338 / Có 112',
      'Tải ở trang dịch vụ công bảo hiểm hằng tháng',
      '',
      l => /^338[346]/.test(l.no) && /^11/.test(l.co),
      /c12|bhxh|bao hiem/,
    ],
    ['Biên lai phí, lệ phí', 'ct', 'bn', 'Cơ quan thu', 'Lệ phí, công chứng, cầu đường', 'Thay cho hóa đơn', '', null, null],
    [
      'Bảng kê mua của cá nhân không có hóa đơn',
      'ct',
      'nb',
      'Công ty lập, người bán ký',
      'Mua của cá nhân không kinh doanh',
      'Ghi họ tên, địa chỉ, số định danh người bán',
      'bk_thu_mua',
      null,
      null,
    ],
    [
      'Biên bản giao nhận, nghiệm thu',
      'ct',
      'hb',
      'Hai bên',
      'Nhận hàng, nhận dịch vụ',
      'Chứng minh việc mua là có thật',
      'nghiem_thu',
      null,
      null,
    ],
    ['Giấy đề nghị thanh toán, tạm ứng', 'hs', 'nb', 'Người đề nghị', 'Trước khi chi', 'Mẫu 05-TT, 03-TT', 'de_nghi_tt', null, null],
    [
      'Hợp đồng, phụ lục, báo giá',
      'hs',
      'hb',
      'Hai bên',
      'Trước khi mua bán, thuê người',
      'Cho biết vì sao có khoản tiền',
      'hd_dich_vu',
      null,
      null,
    ],
    [
      'Quyết định, quy chế, biên bản họp',
      'hs',
      'nb',
      'Công ty',
      'Lương, thưởng, chi tiêu, chia lợi nhuận',
      'Ký trước ngày chi',
      'qc_tai_chinh',
      null,
      null,
    ],
    [
      'Tờ khai, quyết toán thuế',
      'hs',
      'nb',
      'Công ty',
      'Theo tháng, quý, năm',
      'Giữ kèm thông báo chấp nhận của cơ quan thuế',
      'R:gtgt',
      null,
      null,
    ],
    [
      'Giấy đăng ký doanh nghiệp, giấy phép',
      'hs',
      'bn',
      'Cơ quan nhà nước',
      'Hồ sơ gốc của công ty',
      'Lưu suốt thời gian hoạt động',
      '',
      null,
      null,
    ],
  ];
  /** đếm trong sổ: mỗi loại có bao nhiêu chứng từ cần, bao nhiêu đã đánh dấu có */
  CT.dem = (a, b) => {
    const R = KT.rep.dangKy(a, b).rows;
    return CT.LOAI.map(x => {
      if (!x[7]) return null;
      const L = R.filter(r => r.lines.some(x[7]));
      return { n: L.length, co: L.filter(r => (r.kem || []).some(k => k.ok && x[8].test(nz(k.t)))).length };
    });
  };
  const BANK = /(sao ke|giay bao|uy nhiem chi)/;
  /** có sao kê cả kỳ: đánh dấu giấy ngân hàng của mọi khoản qua ngân hàng trong kỳ, vào sổ quản lý một tờ sao kê */
  CT.saoKe = (a, b, o) => {
    let n = 0;
    KT.rep
      .dangKy(a, b)
      .rows.filter(r => r.lines.some(l => /^112/.test(l.no) || /^112/.test(l.co)))
      .forEach(r => {
        const k = (r.kem || []).filter(q => BANK.test(nz(q.t)) && !q.ok);
        if (k.length) {
          k.forEach(q => KT.gt.co(r.id, q.t, true));
          n++;
        }
      });
    const h = HS.them({
      ten: 'Sao kê ngân hàng ' + D.fmt(a) + ' đến ' + D.fmt(b),
      gt: 'Sao kê ngân hàng',
      so: o.so || '',
      lap: b,
      dt: o.nh || '',
      luu: o.luu || '',
      file: o.file || '',
      tt: 'cho',
    });
    h.ban = o.ban || 'Bản điện tử';
    HS.doi(h, 'xong');
    return n;
  };

  /* ================= 3. MẪU ================= */
  const { v, cham, tien, KTT, NL, quyetDinh } = MAU.d;
  Object.assign(MAU.M, {
    unc: {
      t: 'Ủy nhiệm chi',
      nhom: 'Thu, chi',
      so2: 'UNC',
      than: x => [
        '~Dùng khi ngân hàng nhận mẫu của khách. Ngân hàng có mẫu riêng thì chép sang mẫu của ngân hàng.',
        ['<b>Bên trả tiền</b>', v(co().name)],
        ['Số tài khoản', v(co().tknh, 24) + ', tại ngân hàng ' + v(co().nganHang, 30)],
        ['<b>Bên nhận tiền</b>', v(x.ten)],
        ['Số tài khoản, ngân hàng', v(x.stk, 40)],
        ['Số tiền', tien(x.st)],
        ['Nội dung', v(x.dg)],
        ['Phí chuyển tiền', '☐ Bên trả chịu &nbsp; ☐ Bên nhận chịu'],
        '<b>Phần của ngân hàng:</b> Ngày nhận ' + cham(14) + ', ngày ghi Nợ ' + cham(14) + ', số giao dịch ' + cham(18),
      ],
      ky: [KTT, ['Chủ tài khoản', 'gd'], ['Giao dịch viên', ''], ['Kiểm soát ngân hàng', '']],
    },
    unt: {
      t: 'Ủy nhiệm thu',
      nhom: 'Thu, chi',
      so2: 'UNT',
      than: x => [
        '~Người bán lập, gửi ngân hàng phục vụ mình. Chỉ dùng khi đã có thỏa thuận bằng văn bản giữa bên trả, bên nhận và ngân hàng.',
        ['<b>Bên nhận tiền</b>', v(co().name) + ', tài khoản ' + v(co().tknh, 20) + ' tại ' + v(co().nganHang, 24)],
        ['<b>Bên trả tiền</b>', v(x.ten) + ', tài khoản, ngân hàng ' + v(x.stk, 40)],
        ['Theo hợp đồng số', cham(20)],
        ['Chứng từ kèm theo', 'hóa đơn số ' + v(x.hd, 14)],
        ['Số tiền', tien(x.st)],
        ['Nội dung', v(x.dg)],
      ],
      ky: [NL, KTT, ['Chủ tài khoản', 'gd'], ['Ngân hàng', '']],
    },
    qd_luong_gd: {
      t: 'Quyết định chế độ lương của chủ sở hữu, giám đốc',
      nhom: 'Người lao động',
      qh: 1,
      so2: 'QĐ',
      than: x => {
        const k = GD.kho(),
          e = GD.nguoi() || {},
          vai = GD.vai();
        return quyetDinh(x, {
          ai: 'CHỦ SỞ HỮU, HỘI ĐỒNG THÀNH VIÊN',
          dieu: [
            [
              'Mức lương',
              'Ông, bà ' +
                v(e.name || co().giamDoc) +
                ', chức danh ' +
                v(e.chucDanh || 'Giám đốc') +
                ', hưởng lương quản lý ' +
                tien(num(k.muc)) +
                ' một tháng.',
            ],
            [
              'Điều kiện trả',
              k.theoLai
                ? 'Chỉ trả lương cho tháng có lãi. Lãi của tháng là doanh thu trừ chi phí trong sổ kế toán, chưa kể khoản lương này. Tháng không có lãi thì không trả và không ghi nợ sang tháng sau. Tháng lãi không đủ thì trả mức thấp hơn theo quyết định của tháng đó.'
                : 'Trả hằng tháng, không phụ thuộc lãi, lỗ.',
            ],
            [
              'Bản chất khoản chi',
              'Khoản này là tiền lương cho công việc quản lý, tính vào chi phí của công ty; không phải lợi nhuận được chia. Việc chia lợi nhuận thực hiện theo quyết định riêng sau khi quyết toán năm.',
            ],
            [
              'Thuế, bảo hiểm',
              vai === 'chu1'
                ? 'Khoản lương này không tính vào chi phí được trừ khi xác định thuế thu nhập doanh nghiệp.'
                : 'Công ty khấu trừ thuế thu nhập cá nhân, bảo hiểm theo quy định.',
            ],
            ['Thời gian áp dụng', 'Từ ngày ' + cham(14) + ', không áp dụng cho thời gian trước ngày ký.'],
          ],
        });
      },
      ky: [
        ['', ''],
        ['Chủ sở hữu, Chủ tịch hội đồng thành viên', 'gd'],
      ],
    },
    bk_tncn: {
      t: 'Bảng tổng hợp thu nhập nhiều nơi để quyết toán thuế TNCN',
      nhom: 'Người lao động',
      so2: 'THTN',
      than: x => {
        const n = x.nam29;
        if (!n)
          return [
            { cot: ['Nơi trả thu nhập', 'Mã số thuế', 'Thu nhập chịu thuế', 'Bảo hiểm đã đóng', 'Thuế đã trừ'], dong: MAU.d.trong(5, 5) },
          ];
        return [
          ['Họ tên', v(n.e.name) + ', mã số thuế ' + v(n.e.mst, 16)],
          ['Năm', v(String(n.y))],
          {
            cot: ['Nơi trả thu nhập', 'Mã số thuế', 'Loại', 'Thu nhập chịu thuế', 'Bảo hiểm đã đóng', 'Thuế đã trừ'],
            dong: n.R.map(r => [r.ten, r.day ? co().mst || '' : r.mst || '', GD.NOI.find(q => q[0] === r.loai)[1], r.tn, r.bh, r.thue]),
          },
          ['Giảm trừ gia cảnh cả năm', f(n.gc)],
          ['Thu nhập tính thuế', f(n.het.tt) || '0'],
          ['Thuế cả năm', f(n.het.thue) || '0'],
          ['Đã trừ', f(n.het.da) || '0'],
          [n.het.them > 0 ? 'Còn phải nộp' : 'Nộp thừa', '<b>' + (f(Math.abs(n.het.them)) || '0') + '</b>'],
          'Dùng làm số liệu để điền tờ khai quyết toán. Kèm chứng từ khấu trừ thuế của từng nơi.',
        ];
      },
      ky: [['Người khai', '']],
    },
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
