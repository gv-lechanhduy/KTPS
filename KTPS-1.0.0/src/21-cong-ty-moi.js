// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== KHỞI TẠO CÔNG TY MỚI THÀNH LẬP (chỉ dựng dữ liệu, không có giao diện) =====
   KT.starter.scales(vung, date)  thang lương đề xuất theo lương tối thiểu vùng (NĐ 74/2024/NĐ-CP: người qua đào tạo nghề cao hơn tối thiểu vùng ít nhất 7%)
   KT.starter.addScales()         thêm các thang chưa có (không ghi đè thang đã có), trả về số thang đã thêm
   KT.starter.run(opt)            áp dụng một lần: thông tin công ty, chủ sở hữu, bút toán góp vốn, thang lương
   KT.starter.CHECKLIST           việc nên làm trong tháng đầu
   Mức đề xuất chỉ là điểm xuất phát: người dùng chỉnh theo thang bảng lương công ty đã đăng ký. */
(function (G) {
  'use strict';
  const KT = G.KT,
    D = KT.d,
    S = () => KT.S;
  const ST = (KT.starter = {});
  const r1000 = v => Math.round(v / 1000) * 1000;
  ST.minWage = (vung, date) => {
    const lt = S().legal.luongTT[vung || S().company.vung || 2];
    return lt ? KT.at(lt, date || D.today()).v : 0;
  };
  ST.scales = (vung, date) => {
    const m = ST.minWage(vung, date);
    return [
      { code: 'LDPT', name: 'Lao động giản đơn (bảo vệ, tạp vụ, phụ việc)', min: m, h: [1, 1.04, 1.08, 1.12, 1.16, 1.2] },
      {
        code: 'CN',
        name: 'Công nhân, nhân viên kỹ thuật (đã qua đào tạo nghề)',
        min: r1000(m * 1.07),
        h: [1, 1.07, 1.14, 1.21, 1.28, 1.35, 1.42, 1.5],
      },
      { code: 'NV', name: 'Nhân viên văn phòng, kế toán, kinh doanh', min: r1000(m * 1.3), h: [1, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7] },
      { code: 'QL', name: 'Quản lý, điều hành, giám đốc', min: r1000(m * 2.5), h: [1, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7] },
    ];
  };
  ST.addScales = () => {
    const have = new Set(S().payScale.map(g => g.code));
    let n = 0;
    ST.scales().forEach(g => {
      if (!have.has(g.code)) {
        S().payScale.push(g);
        n++;
      }
    });
    return n;
  };
  ST.CHECKLIST = [
    [
      'Đăng ký chữ ký số, hóa đơn điện tử',
      'Cần có trước khi xuất hóa đơn đầu tiên; thông báo phát hành, ký hiệu hóa đơn (nhập ở Nhập nhanh).',
    ],
    [
      'Mở tài khoản ngân hàng, thông báo số tài khoản cho cơ quan thuế',
      'Trong 10 ngày kể từ ngày mở hoặc thay đổi; tài khoản này dùng cho TK 112.',
    ],
    [
      'Góp đủ vốn điều lệ đúng hạn',
      'Thành viên góp vốn đủ trong 90 ngày kể từ ngày được cấp giấy đăng ký doanh nghiệp (Luật Doanh nghiệp 2020 Điều 47). Mỗi lần góp ghi một dòng PS: Nợ 112 / Có 4111.',
    ],
    [
      'Lệ phí môn bài',
      'Đã bãi bỏ từ 01/01/2026 (Nghị quyết 198/2025/QH15, Nghị định 362/2025/NĐ-CP). Chỉ còn áp dụng cho các năm đến 2025.',
    ],
    [
      'Đăng ký bảo hiểm xã hội cho người lao động',
      'Có hợp đồng lao động thì đóng từ tháng ký (TK 3383, 3384, 3386, 3382); nhập nhân viên ở Danh mục để phần mềm tính lương, bảo hiểm.',
    ],
    [
      'Xây dựng thang lương, bảng lương',
      'Gửi cơ quan lao động trong 30 ngày kể từ ngày sử dụng lao động (NĐ 145/2020 Điều 7); mức thấp nhất không dưới lương tối thiểu vùng.',
    ],
    [
      'Chọn kỳ kê khai GTGT',
      'Doanh thu năm trước dưới 50 tỷ đồng được kê khai theo quý; công ty mới chọn quý hoặc tháng và giữ ổn định theo năm.',
    ],
  ];
  /** opt: { nganh:'TM|SX|DV|XL|TH', vung, ten, ma, von, daGop, tk:'112'|'111', ng, kyGTGT, thang:true } */
  ST.run = opt => {
    const s = S(),
      c = s.company,
      out = { dong: 0, thang: 0, dt: 0 };
    KT.snapshot();
    if (opt.nganh) c.loaiHinh = opt.nganh;
    if (opt.vung) c.vung = +opt.vung;
    if (opt.kyGTGT) c.kyGTGT = opt.kyGTGT;
    if (opt.von) c.vonDieuLe = KT.num(opt.von);
    if (opt.ng && !c.ngayDangKy) c.ngayDangKy = opt.ng;
    const ma = (opt.ma || 'CSH01').trim().toUpperCase();
    if (opt.ten && !s.partners.some(p => p.code === ma)) {
      s.partners.push({ code: ma, name: opt.ten, type: 'CSH', mst: '' });
      out.dt = 1;
    }
    const tien = KT.num(opt.daGop);
    if (tien > 0 && opt.ng && opt.ten) {
      const ls = KT.tplBuild('gop_von', { ng: opt.ng, dt: ma, tien, tk: opt.tk || '112', dg: 'Góp vốn điều lệ – ' + opt.ten });
      ls.forEach(l => {
        l.id = KT.newId();
        s.journal.push(l);
        out.dong++;
      });
    }
    if (opt.thang !== false) out.thang = ST.addScales();
    KT.logAct &&
      KT.logAct(
        'Khởi tạo công ty mới: ' + out.dong + ' bút toán góp vốn, ' + out.thang + ' thang lương đề xuất',
        out.dong + out.thang,
        true,
      );
    KT.touch();
    return out;
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
