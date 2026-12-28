// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== THƯ VIỆN SƠ ĐỒ HẠCH TOÁN (theo hệ thống tài khoản Thông tư 99/2025) =====
   Mỗi sơ đồ: nhóm, tên, loại hình áp dụng (TM thương mại, SX sản xuất, DV dịch vụ, XL xây lắp/dự án, * mọi loại hình), từ khóa nhận diện diễn giải,
   các bút toán [Nợ, Có, ghi chú] ('$' = tiền 111/112 theo diễn giải, '@' = công nợ 131/331 khi mua/bán chịu, ngược lại tiền) và mẫu nhập liên quan.
   Dùng cho: trang tra cứu, gợi ý định khoản (nguồn “theo sơ đồ”), soát định khoản sai. */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    E = KT.esc,
    S = () => KT.S;
  const L = (grp, name, mdl, kw, steps, tpl, note) => ({
    grp,
    name,
    mdl,
    kw: kw ? new RegExp(kw) : null,
    steps,
    tpl: tpl || '',
    note: note || '',
  });
  KT.SODO = [
    // Tiền
    L(
      'Tiền',
      'Rút tiền gửi ngân hàng nhập quỹ',
      '*',
      'rut (tien )?(gui|tgnh|ngan hang|tai khoan)|rut tien .*(nhap|ve) quy',
      [['111', '112', 'Giấy lĩnh tiền mặt, phiếu thu']],
      'rut_nop',
    ),
    L('Tiền', 'Nộp tiền mặt vào ngân hàng', '*', 'nop tien (mat )?(vao|len)', [['112', '111', 'Giấy nộp tiền, phiếu chi']], 'rut_nop'),
    L('Tiền', 'Tạm ứng cho nhân viên', '*', '(chi |cho )?tam ung', [['141', '$', 'Giấy đề nghị tạm ứng']], 'tam_ung'),
    L(
      'Tiền',
      'Hoàn ứng / quyết toán tạm ứng',
      '*',
      'hoan (tra )?(tam )?ung|thanh toan tam ung|quyet toan tam ung',
      [
        ['642x / 152 / 156', '141', 'Chi phí, hàng mua bằng tiền tạm ứng'],
        ['111', '141', 'Hoàn lại số tạm ứng thừa'],
      ],
      'tam_ung',
    ),
    L(
      'Tiền',
      'Lãi tiền gửi ngân hàng',
      '*',
      'lai (tien gui|khong ky han)|tra lai tai khoan|tien lai',
      [['112', '515', 'Giấy báo có']],
      'lai_nh',
    ),
    L('Tiền', 'Phí ngân hàng', '*', 'phi (ngan hang|chuyen khoan|ck|dich vu|duy tri|sms|quan ly)|phi qltk', [
      ['6428', '112', 'Giấy báo nợ'],
      ['1331', '112', 'Nếu có hóa đơn GTGT'],
    ]),
    // Vốn, vay
    L(
      'Vốn – Vay',
      'Chủ sở hữu góp vốn bằng tiền',
      '*',
      'gop von|von gop',
      [['$', '4111', 'Theo dõi chi tiết từng thành viên / cổ đông']],
      'gop_von',
    ),
    L(
      'Vốn – Vay',
      'Góp vốn bằng tài sản (TSCĐ, hàng hóa)',
      '*',
      'gop von bang (tai san|tscd|hang|xe|may)',
      [['211 / 152 / 156', '4111', 'Theo giá trị được các thành viên thống nhất định giá']],
      'gop_von',
    ),
    L('Vốn – Vay', 'Hoàn trả vốn góp, giảm vốn', '*', '(hoan tra|rut|giam) von', [['4111', '$', 'Theo quyết định giảm vốn điều lệ']]),
    L(
      'Vốn – Vay',
      'Nhận tiền vay',
      '*',
      '(nhan|giai ngan) .*vay|vay (ngan hang|ca nhan|ngan han|dai han)',
      [['112', '3411', 'Hợp đồng vay, giấy báo có']],
      'vay',
    ),
    L('Vốn – Vay', 'Trả nợ gốc vay', '*', 'tra (no )?(goc )?vay', [['3411', '$', '']], 'vay'),
    L(
      'Vốn – Vay',
      'Trả lãi vay',
      '*',
      'lai vay',
      [
        ['635', '$', 'Lãi vay cho hoạt động SXKD'],
        ['241', '$', 'Lãi vay được vốn hóa vào tài sản dở dang'],
      ],
      'vay',
    ),
    L(
      'Vốn – Vay',
      'Chia lợi nhuận cho chủ sở hữu',
      '*',
      'chia (loi nhuan|co tuc)',
      [
        ['4211', '3388', 'Quyết định chia lợi nhuận'],
        ['3388', '$', 'Khi trả'],
        ['3388', '3335', 'Thuế TNCN khấu trừ của cá nhân nhận cổ tức'],
      ],
      'phan_phoi',
    ),
    // Mua vào
    L(
      'Mua vào',
      'Mua hàng hóa nhập kho',
      'TM',
      'mua (hang|hang hoa)|nhap (hang|kho) hang',
      [
        ['156', '@', 'Giá mua chưa thuế'],
        ['1331', '@', 'Thuế GTGT đầu vào (có hóa đơn)'],
      ],
      'mua_hang',
    ),
    L('Mua vào', 'Chi phí mua hàng (vận chuyển, bốc xếp hàng mua)', 'TM', '(van chuyen|boc xep|boc do) .*hang mua|chi phi mua hang', [
      ['1562', '$', 'Phân bổ vào giá vốn khi bán'],
      ['1331', '$', ''],
    ]),
    L(
      'Mua vào',
      'Mua nguyên vật liệu nhập kho',
      'SX DV XL',
      'mua (nvl|nguyen|vat lieu|vat tu|thuc pham|do uong|nguyen lieu)',
      [
        ['152', '@', ''],
        ['1331', '@', ''],
      ],
      'mua_hang',
    ),
    L(
      'Mua vào',
      'Mua công cụ dụng cụ',
      '*',
      'mua (ccdc|cong cu|dung cu|do dung)',
      [
        ['153', '@', 'Giá trị nhỏ, dùng ngay có thể ghi thẳng 642/627'],
        ['1331', '@', ''],
      ],
      'mua_hang',
    ),
    L(
      'Mua vào',
      'Mua dịch vụ, chi phí có hóa đơn',
      '*',
      'mua dich vu|thue dich vu|dich vu (thue ngoai|tu van|ke toan|bao tri)',
      [
        ['6427 / 6417 / 6277', '@', 'Theo bộ phận sử dụng'],
        ['1331', '@', ''],
      ],
      'mua_cp',
    ),
    L(
      'Mua vào',
      'Trả tiền người bán',
      '*',
      '(tra|thanh toan|chuyen) (tien )?(cho )?(ncc|nha cung cap|nguoi ban|cong no|tien hang)',
      [['331', '$', 'Ủy nhiệm chi, phiếu chi']],
      'chi_ncc',
    ),
    L(
      'Mua vào',
      'Ứng trước tiền cho người bán',
      '*',
      '(ung|dat) (truoc|coc) (cho )?(ncc|nha cung cap|nguoi ban)',
      [['331', '$', 'Theo dõi dư Nợ 331 của nhà cung cấp']],
      'chi_ncc',
    ),
    L(
      'Mua vào',
      'Trả lại hàng mua, giảm giá hàng mua',
      '*',
      'tra lai hang mua|giam gia hang mua|xuat tra (hang|ncc)',
      [
        ['331', '156 / 152', 'Giá trị hàng trả lại'],
        ['331', '1331', 'Giảm thuế đầu vào'],
      ],
      'tra_hang_mua',
    ),
    L(
      'Mua vào',
      'Nhập khẩu hàng hóa',
      'TM SX',
      'nhap khau',
      [
        ['156 / 152', '331', 'Giá CIF'],
        ['156 / 152', '3333', 'Thuế nhập khẩu'],
        ['1331', '33312', 'Thuế GTGT hàng nhập khẩu'],
      ],
      'nhap_khau',
    ),
    // Bán ra
    L(
      'Bán ra',
      'Bán hàng hóa',
      'TM',
      'ban (hang|hang hoa|le|si)|xuat hoa don ban hang',
      [
        ['@', '5111', 'Doanh thu chưa thuế'],
        ['@', '33311', 'Thuế GTGT đầu ra'],
        ['632', '156', 'Giá vốn hàng bán (xuất kho)'],
      ],
      'ban_hang',
    ),
    L(
      'Bán ra',
      'Bán thành phẩm',
      'SX',
      'ban (thanh pham|san pham|sp\\b)',
      [
        ['@', '5112', ''],
        ['@', '33311', ''],
        ['632', '155', 'Giá vốn theo giá thành'],
      ],
      'ban_hang',
    ),
    L(
      'Bán ra',
      'Cung cấp dịch vụ',
      'DV XL',
      'cung cap dich vu|doanh thu dich vu|tien phong|luu tru|an uong|phi dich vu',
      [
        ['@', '5113', ''],
        ['@', '33311', ''],
        ['632', '154', 'Giá vốn dịch vụ đã hoàn thành (theo hợp đồng / đơn hàng)'],
      ],
      'ban_hang',
    ),
    L(
      'Bán ra',
      'Thu tiền khách hàng',
      '*',
      '(khach|kh\\b|nguoi mua) .*(tra|thanh toan|chuyen) (tien|no)|thu (tien|no) .*(khach|kh\\b)|khach tra',
      [['$', '131', 'Phiếu thu, giấy báo có']],
      'thu_kh',
    ),
    L(
      'Bán ra',
      'Khách hàng ứng trước, đặt cọc',
      '*',
      '(khach|kh\\b).*(ung truoc|dat coc|dat truoc|coc)|dat phong|nhan coc',
      [['$', '131', 'Ghi dư Có 131 của khách; tiền cọc đảm bảo (ký quỹ) dùng 344']],
      'kh_ung',
    ),
    L(
      'Bán ra',
      'Chiết khấu thương mại, giảm giá, hàng bán bị trả lại',
      '*',
      'chiet khau thuong mai|giam gia hang ban|hang ban (bi )?tra lai|khach tra lai hang',
      [
        ['5211 / 5213 / 5212', '@', ''],
        ['33311', '@', 'Giảm thuế đầu ra'],
        ['156 / 155', '632', 'Nhập lại kho hàng bị trả lại'],
      ],
      'giam_tru_dt',
    ),
    L('Bán ra', 'Chiết khấu thanh toán cho khách', '*', 'chiet khau thanh toan', [['635', '131 / $', '']], 'ck_tt'),
    L('Bán ra', 'Hoa hồng, chi phí bán hàng', '*', 'hoa hong|quang cao|marketing|khuyen mai|van chuyen hang ban', [
      ['6418', '$', ''],
      ['1331', '$', ''],
    ]),
    // Kho, sản xuất
    L(
      'Kho – Sản xuất',
      'Xuất nguyên vật liệu cho sản xuất / dịch vụ',
      'SX DV XL',
      'xuat (kho )?.*(san xuat|nvl|nguyen|vat lieu|vat tu|che bien|cong trinh|du an|phuc vu)',
      [['621', '152', 'Gắn mã đơn hàng / công trình để tính giá thành']],
      'xuat_sx',
    ),
    L('Kho – Sản xuất', 'Lương công nhân trực tiếp', 'SX DV XL', 'luong (cong nhan|nhan cong|truc tiep|tho|ky thuat)', [
      ['622', '334', ''],
      ['622', '3383 / 3384 / 3386', 'Bảo hiểm phần doanh nghiệp'],
    ]),
    L(
      'Kho – Sản xuất',
      'Chi phí sản xuất chung',
      'SX DV XL',
      '(dien|nuoc|khau hao|sua chua|thue) .*(phan xuong|xuong|nha may|cong trinh|khach san|nha hang|bep)',
      [['6277 / 6274 / 6271', '$ / 214 / 334', 'Phân bổ cho đơn hàng theo tiêu thức']],
    ),
    L(
      'Kho – Sản xuất',
      'Kết chuyển chi phí vào giá thành',
      'SX DV XL',
      'ket chuyen (chi phi )?(621|622|627|nvl|nhan cong|san xuat chung)',
      [
        ['154', '621', ''],
        ['154', '622', ''],
        ['154', '627', 'Tự động ở mục Bút toán tự động'],
      ],
    ),
    L(
      'Kho – Sản xuất',
      'Nhập kho thành phẩm',
      'SX',
      'nhap kho (thanh pham|sp)|hoan thanh san xuat',
      [['155', '154', 'Giá thành sản phẩm hoàn thành']],
      'nhap_tp',
    ),
    L(
      'Kho – Sản xuất',
      'Dịch vụ / công trình hoàn thành, nghiệm thu',
      'DV XL',
      'hoan thanh (dich vu|du an|cong trinh|hop dong)|nghiem thu (dich vu|du an|cong trinh|hop dong)|^nghiem thu',
      [['632', '154', 'Toàn bộ chi phí dở dang của đơn hàng / công trình']],
    ),
    L('Kho – Sản xuất', 'Xuất kho giá vốn hàng bán', '*', 'xuat (kho )?(ban|gia von)|gia von', [['632', '156 / 155', '']]),
    L(
      'Kho – Sản xuất',
      'Xuất công cụ dụng cụ dùng nhiều kỳ',
      '*',
      'xuat (kho )?(ccdc|cong cu)',
      [
        ['242', '153', ''],
        ['6423 / 6273', '242', 'Phân bổ hằng tháng'],
      ],
      'xuat_ccdc',
    ),
    L(
      'Kho – Sản xuất',
      'Kiểm kê thừa, thiếu',
      '*',
      'kiem ke (thua|thieu)|hang thieu|hang thua',
      [
        ['1381', '156 / 152', 'Thiếu chưa rõ nguyên nhân'],
        ['156 / 152', '3381', 'Thừa chưa rõ nguyên nhân'],
      ],
      'kiem_ke',
    ),
    // Tài sản
    L(
      'Tài sản',
      'Mua tài sản cố định',
      '*',
      'mua (tscd|tai san co dinh|may|thiet bi|xe|o to|may tinh|dieu hoa)',
      [
        ['2112 / 2113 / 2114', '@', 'Từ 30 triệu, dùng trên 1 năm'],
        ['1332', '@', 'Thuế GTGT của TSCĐ'],
      ],
      'mua_tscd',
    ),
    L('Tài sản', 'Chi xây dựng cơ bản', '*', '(chi )?(xay dung|xdcb|thi cong|lap dat)', [['2412', '$ / 331', '']]),
    L('Tài sản', 'Hoàn thành xây dựng, đưa vào sử dụng', '*', 'hoan thanh (xay dung|xdcb|cong trinh)|dua vao su dung', [
      ['211', '2412', ''],
    ]),
    L('Tài sản', 'Phần mềm tự phát triển để sử dụng', '*', '(xay dung|phat trien|lap trinh) phan mem', [
      ['2412', '334 / 331 / $', 'Chi phí giai đoạn triển khai'],
      ['2134', '2412', 'Khi hoàn thành, ghi tăng TSCĐ vô hình'],
    ]),
    L('Tài sản', 'Trích khấu hao TSCĐ', '*', 'khau hao', [['6424 / 6414 / 6274', '214', 'Tự động ở mục Bút toán tự động']]),
    L(
      'Tài sản',
      'Thanh lý, nhượng bán TSCĐ',
      '*',
      'thanh ly|nhuong ban (tscd|tai san|xe|may)',
      [
        ['214', '211', 'Hao mòn lũy kế'],
        ['811', '211', 'Giá trị còn lại'],
        ['$ / 131', '711', 'Tiền thu'],
        ['$ / 131', '33311', 'Thuế GTGT'],
      ],
      'thanh_ly',
    ),
    L('Tài sản', 'Chi phí trả trước (thuê nhà trả trước, CCDC lớn)', '*', 'tra truoc|thue (nha|van phong|mat bang) .*(nam|thang)', [
      ['242', '$', ''],
      ['6427 / 6277', '242', 'Phân bổ dần theo tháng'],
    ]),
    // Lương
    L(
      'Lương – Bảo hiểm',
      'Tính lương bộ phận quản lý, bán hàng',
      '*',
      '(tinh|ghi nhan|hach toan|trich) .*luong|bang luong',
      [['6421 / 6411 / 622 / 6271', '334', 'Theo bộ phận']],
      '',
      'Tự động từ bảng lương ở mục Bút toán tự động',
    ),
    L('Lương – Bảo hiểm', 'Trích bảo hiểm phần doanh nghiệp', '*', '(trich|tinh) .*(bhxh|bhyt|bhtn|bao hiem|kpcd)', [
      ['6421 / 622', '3383 / 3384 / 3386 / 3382', ''],
    ]),
    L('Lương – Bảo hiểm', 'Khấu trừ bảo hiểm, thuế TNCN vào lương', '*', '(tru|khau tru) .*(luong|bhxh|tncn)', [
      ['334', '3383 / 3384 / 3386', ''],
      ['334', '3335', ''],
    ]),
    L(
      'Lương – Bảo hiểm',
      'Trả lương',
      '*',
      '(tra|chi|thanh toan|ung) (tien )?luong',
      [['334', '$', 'Lương phải ghi nhận Có 334 trước khi trả']],
      'tra_luong',
    ),
    L('Lương – Bảo hiểm', 'Nộp bảo hiểm', '*', 'nop (bhxh|bao hiem|kpcd)', [['3383 / 3384 / 3386 / 3382', '$', '']], 'nop_bh'),
    // Thuế
    L('Thuế', 'Khấu trừ thuế GTGT', '*', 'khau tru (thue )?gtgt|bu tru thue', [['33311', '1331', 'Tự động ở mục Bút toán tự động']]),
    L('Thuế', 'Nộp thuế GTGT', '*', 'nop thue (gtgt|vat)', [['33311', '$', '']], 'nop_thue'),
    L(
      'Thuế',
      'Thuế TNDN tạm tính, quyết toán',
      '*',
      'thue tndn|thu nhap doanh nghiep',
      [
        ['8211', '3334', 'Ghi nhận chi phí thuế'],
        ['3334', '$', 'Khi nộp'],
      ],
      'nop_thue',
    ),
    L(
      'Thuế',
      'Lệ phí môn bài',
      '*',
      'mon bai|le phi',
      [
        ['6425', '3338', 'Ghi nhận'],
        ['3338', '$', 'Khi nộp'],
      ],
      'nop_thue',
    ),
    L('Thuế', 'Nộp thuế TNCN', '*', 'nop thue tncn', [['3335', '$', '']], 'nop_thue'),
    // Kết chuyển
    L(
      'Kết chuyển',
      'Kết chuyển doanh thu, chi phí, xác định kết quả',
      '*',
      'ket chuyen (doanh thu|gia von|chi phi|lai|lo)|xac dinh ket qua',
      [
        ['511', '911', ''],
        ['911', '632 / 641 / 642 / 635 / 811 / 821', ''],
        ['911', '4212', 'Lãi (lỗ thì ngược lại)'],
      ],
      '',
      'Tự động ở mục Bút toán tự động',
    ),
    // Khác
    L(
      'Khác',
      'Thu nhập khác',
      '*',
      'thu nhap khac|tien phat (hop dong|vi pham) thu duoc|boi thuong duoc',
      [['$ / 131', '711', '']],
      'khac',
    ),
    L(
      'Khác',
      'Chi phí khác (phạt, bồi thường)',
      '*',
      'phat (vi pham|cham nop|hanh chinh)|tien phat|boi thuong',
      [['811', '$', 'Phạt vi phạm hành chính không được trừ khi tính thuế TNDN']],
      'khac',
    ),
    L(
      'Khác',
      'Chi phí quản lý chung',
      '*',
      'van phong pham|vpp|tiep khach|cong tac|xang|giay phep|khac dau|in an|photo|sua chua|dien|nuoc|internet|cuoc|thue van phong',
      [
        ['6427 / 6428', '$', ''],
        ['1331', '$', 'Nếu có hóa đơn GTGT'],
      ],
      'chi_phi',
    ),
  ];
  const MDL = { TM: 'Thương mại', SX: 'Sản xuất', DV: 'Dịch vụ', XL: 'Xây lắp, dự án', TH: 'Tổng hợp (nhiều loại hình)' };
  KT.MDL = MDL;
  const fits = (s, m) => s.mdl === '*' || !m || m === 'TH' || s.mdl.split(' ').includes(m);
  const nhoSD = new Map(); // diễn giải → sơ đồ khớp: sổ lớn lặp lại cùng một câu rất nhiều lần
  /** sơ đồ khớp với diễn giải (ưu tiên loại hình của công ty) */
  KT.sodoFind = t => {
    const m = (S().company || {}).loaiHinh || 'TH';
    let hit = nhoSD.get(t);
    if (!hit) {
      if (nhoSD.size > 20000) nhoSD.clear();
      nhoSD.set(t, (hit = KT.SODO.filter(s => s.kw && s.kw.test(t))));
    }
    return hit.filter(s => fits(s, m)).concat(hit.filter(s => !fits(s, m)));
  };
  /* ---- SƠ ĐỒ TỔNG THỂ theo loại hình: từ chứng từ đầu vào đến kết chuyển 911 ---- */
  const F = (t, steps, how) => ({ t, steps, how });
  const F_TIEN = F(
    '1. Vốn, tiền (sổ phụ, quỹ)',
    [
      ['112', '4111', 'Góp vốn, kèm thành viên'],
      ['111', '112', 'Rút tiền'],
      ['6428', '112', 'Phí ngân hàng'],
      ['112', '515', 'Lãi tiền gửi'],
    ],
    'Nhập từ sổ phụ ngân hàng ở Nhập nhanh / dán bảng',
  );
  const F_LUONG = cp =>
    F(
      'Lương, bảo hiểm',
      [
        [cp, '334', 'Trích lương CỦA THÁNG CỦA KỲ LƯƠNG, ghi ngày cuối tháng đó'],
        [cp, '3383 / 3384 / 3386 / 3382', 'BH, KPCĐ phần doanh nghiệp'],
        ['334', '3335 / 3383 / 3384 / 3386', 'Khoản trừ vào lương'],
        ['334', '112 / 111', 'Trả lương (có thể trả tháng sau, vẫn là chi phí tháng của kỳ lương)'],
      ],
      'Bảng lương → Bút toán tự động; chỉ có sổ phụ “trả lương tháng N” cũng tự trích đúng tháng N',
    );
  const F_THUE = F(
    'Thuế',
    [
      ['33311', '133', 'Khấu trừ GTGT cuối kỳ khai'],
      ['8211', '3334', 'Chi phí thuế TNDN (tháng 12/quý)'],
      ['3335', '112', 'Nộp thuế'],
      ['6425', '3338', 'Lệ phí môn bài'],
    ],
    'Tự động theo tờ khai',
  );
  const F_KC = F(
    'Kết chuyển cuối tháng',
    [
      ['511', '911', 'Doanh thu thuần'],
      ['515 / 711', '911', 'Doanh thu tài chính, thu nhập khác'],
      ['911', '632 / 635 / 641 / 642 / 811 / 821', 'Giá vốn và chi phí'],
      ['911', '4212', 'Lãi (hoặc 4212 / 911 nếu lỗ)'],
    ],
    'Tự động từng tháng + bảng lũy kế ở Bút toán tự động',
  );
  const F_THIEU = F(
    'Chỉ có sổ phụ và sổ hóa đơn: phần phần mềm tự bổ sung trước khi kết chuyển',
    [
      [
        '6427 / 152 / 156',
        '331',
        'Tiền đã chi cho nhà cung cấp nhưng chưa có hóa đơn: ghi nhận chi phí (không áp dụng khoản tạm ứng, đặt cọc)',
      ],
      [
        '131',
        '5111 / 5112 / 5113 + 33311',
        'Tiền khách đã trả nhưng chưa có hóa đơn: ghi nhận doanh thu, tách VAT (không áp dụng khoản trả trước, đặt cọc)',
      ],
      ['642 / 641 / 622', '334', 'Lương đã chi nhưng chưa trích'],
      ['632', '156', 'Giá vốn ước tính khi chưa có mã hàng, số lượng (cảnh báo W31 để sửa)'],
    ],
    'Nút “Tự động hạch toán” hoặc “Kết chuyển các tháng còn thiếu”; khi có hóa đơn/chứng từ thật, bút toán tự thu nhỏ',
  );
  KT.SODO_FLOW = {
    TM: [
      F_TIEN,
      F(
        '2. Mua hàng',
        [
          ['156', '331 / 112', 'Giá mua hàng hóa, kèm mã hàng, số lượng'],
          ['1331', '331 / 112', 'VAT đầu vào'],
          ['156', '331', 'Chi phí thu mua'],
        ],
        'Sổ hóa đơn mua',
      ),
      F(
        '3. Bán hàng',
        [
          ['131 / 112', '5111', 'Doanh thu chưa thuế'],
          ['131 / 112', '33311', 'VAT đầu ra'],
          ['112', '131', 'Thu tiền (sổ phụ)'],
        ],
        'Sổ hóa đơn bán',
      ),
      F(
        '4. Giá vốn',
        [['632', '156', 'Theo mã hàng × số lượng bán, giá xuất kho bình quân/FIFO']],
        'Nhập số lượng ở dòng bán; không có thì phần mềm ước tính, cảnh báo W31',
      ),
      F(
        '5. Chi phí bán hàng, quản lý',
        [
          ['641', '331 / 112 / 334', 'Nhân viên bán hàng, vận chuyển, quảng cáo'],
          ['642', '331 / 112 / 334', 'Quản lý, thuê văn phòng, điện nước'],
        ],
        'Sổ hóa đơn mua, sổ phụ',
      ),
      F_LUONG('641 / 642'),
      F_THUE,
      F_THIEU,
      F_KC,
    ],
    SX: [
      F_TIEN,
      F(
        '2. Mua nguyên vật liệu',
        [
          ['152', '331 / 112', 'Giá mua NVL'],
          ['1331', '331 / 112', 'VAT đầu vào'],
        ],
        'Sổ hóa đơn mua',
      ),
      F(
        '3. Tập hợp chi phí sản xuất',
        [
          ['621', '152', 'Xuất NVL trực tiếp'],
          ['622', '334', 'Lương công nhân trực tiếp'],
          ['627', '334 / 214 / 331', 'Chi phí chung phân xưởng'],
        ],
        'Bảng lương, khấu hao, hóa đơn',
      ),
      F(
        '4. Giá thành',
        [
          ['154', '621 / 622 / 627', 'Kết chuyển tập hợp chi phí'],
          ['155', '154', 'Nhập kho thành phẩm'],
        ],
        'Bút toán tự động: Kết chuyển 154',
      ),
      F(
        '5. Bán thành phẩm',
        [
          ['131 / 112', '5112 + 33311', 'Doanh thu, VAT'],
          ['632', '155', 'Giá vốn thành phẩm'],
        ],
        'Sổ hóa đơn bán',
      ),
      F('6. Chi phí bán hàng, quản lý', [['641 / 642', '331 / 112 / 334', '']], ''),
      F_LUONG('622 / 627 / 641 / 642'),
      F_THUE,
      F_THIEU,
      F_KC,
    ],
    DV: [
      F_TIEN,
      F(
        '2. Chi phí dịch vụ mua ngoài',
        [
          ['6427 / 154', '331 / 112', 'Thuê, điện nước, thầu phụ'],
          ['1331', '331 / 112', 'VAT đầu vào'],
        ],
        'Sổ hóa đơn mua',
      ),
      F(
        '3. Cung cấp dịch vụ',
        [
          ['131 / 112', '5113 + 33311', 'Doanh thu, VAT'],
          ['112', '131', 'Thu tiền'],
        ],
        'Sổ hóa đơn bán',
      ),
      F(
        '4. Giá vốn dịch vụ',
        [
          ['154', '622 / 627 / 621', 'Tập hợp theo đơn hàng'],
          ['632', '154', 'Khi hoàn thành hoặc ghi doanh thu'],
        ],
        'Nhập mã đơn hàng ở dòng chi phí, doanh thu',
      ),
      F_LUONG('622 / 642'),
      F_THUE,
      F_THIEU,
      F_KC,
    ],
    XL: [
      F_TIEN,
      F(
        '2. Chi phí công trình',
        [
          ['621', '152 / 331', 'Vật tư'],
          ['622', '334', 'Nhân công'],
          ['623 / 627', '331 / 334 / 214', 'Máy thi công, chung'],
        ],
        'Theo mã công trình',
      ),
      F(
        '3. Dở dang và giá vốn',
        [
          ['154', '621 / 622 / 623 / 627', 'Tập hợp chi phí công trình'],
          ['632', '154', 'Khi nghiệm thu, bàn giao'],
        ],
        'Bút toán tự động: Kết chuyển 154',
      ),
      F(
        '4. Nghiệm thu, xuất hóa đơn',
        [
          ['131', '5113 + 33311', 'Doanh thu theo khối lượng nghiệm thu'],
          ['112', '131', 'Thu tiền'],
        ],
        'Sổ hóa đơn bán',
      ),
      F_LUONG('622 / 642'),
      F_THUE,
      F_THIEU,
      F_KC,
    ],
  };
  KT.SODO_FLOW.TH = KT.SODO_FLOW.TM;
  const flowCard = m => {
    const fl = KT.SODO_FLOW[m];
    if (!fl) return '';
    return (
      '<div class="card"><h2>Sơ đồ tổng thể – ' +
      E(MDL[m] || m) +
      '</h2><div class="muted small" style="margin:4px 0 8px">Từ chứng từ đầu vào đến kết chuyển 911. Bấm từng bước để xem định khoản; dòng “Cách chạy” là chỗ nhập hoặc tự động.</div>' +
      fl
        .map(
          x =>
            '<details style="margin:4px 0"><summary style="cursor:pointer"><b>' +
            E(x.t) +
            '</b></summary><table class="t small" style="margin-top:6px"><thead><tr><th style="width:30%">Nợ</th><th style="width:30%">Có</th><th>Ghi chú</th></tr></thead><tbody>' +
            x.steps
              .map(r => '<tr><td>' + E(r[0]) + '</td><td>' + E(r[1]) + '</td><td class="muted">' + E(r[2] || '') + '</td></tr>')
              .join('') +
            '</tbody></table>' +
            (x.how ? '<div class="muted small">Cách chạy: ' + E(x.how) + '</div>' : '') +
            '</details>',
        )
        .join('') +
      '<div class="notice small" style="margin-top:8px"><b>Tiêu chuẩn kỳ lương:</b> lương trả cho tháng trước (Nợ 334 / Có 112) không là chi phí tháng trả; chi phí 622 / 641 / 642 / 627 đã trích Có 334 của tháng nào thì thuộc tháng đó. Chưa trích thì phần mềm trích vào tháng của kỳ lương (đọc “lương tháng N” trong diễn giải).</div></div>'
    );
  };
  /* ---- trang tra cứu ---- */
  const accName = a =>
    a
      .split(' / ')
      .map(x =>
        /^\d/.test(x)
          ? x + (KT.acc.name(x) ? ' ' + KT.acc.name(x) : '')
          : x === '$'
            ? 'Tiền (111/112)'
            : x === '@'
              ? 'Công nợ (131/331) hoặc tiền'
              : x,
      )
      .join(' / ');
  UI.route('sodo', 'Thư viện sơ đồ hạch toán', 'Nhập liệu', false, () => {
    const st = UI.sub.sodo || (UI.sub.sodo = { q: '', m: (S().company || {}).loaiHinh || 'TH' });
    const q = KT.imp.norm(st.q || '');
    const ls = KT.SODO.filter(
      s =>
        fits(s, st.m) &&
        (!q || KT.imp.norm(s.name + ' ' + s.grp + ' ' + s.steps.map(x => x.join(' ')).join(' ')).includes(q) || (s.kw && s.kw.test(q))),
    );
    let g = '',
      h = '';
    ls.forEach(s => {
      if (s.grp !== g) {
        g = s.grp;
        h += '<h2 style="margin:14px 0 6px">' + E(g) + '</h2>';
      }
      h +=
        '<div class="card" style="padding:10px 14px"><div class="row" style="align-items:center"><b style="flex:1">' +
        E(s.name) +
        '</b><span class="pill">' +
        (s.mdl === '*'
          ? 'Mọi loại hình'
          : s.mdl
              .split(' ')
              .map(x => MDL[x])
              .join(', ')) +
        '</span>' +
        (s.tpl && KT.tpl(s.tpl) ? '<button class="btn sm pri" data-a="tplpick" data-id="' + s.tpl + '">Nhập theo sơ đồ này</button>' : '') +
        '</div>' +
        '<table class="t small" style="margin-top:6px"><thead><tr><th style="width:36%">Nợ</th><th style="width:36%">Có</th><th>Ghi chú</th></tr></thead><tbody>' +
        (st.tt === '133'
          ? KT.steps133(s.steps).map(x => '<tr><td>' + E(x[0]) + '</td><td>' + E(x[1]) + '</td><td class="muted">' + E(x[2]) + '</td></tr>')
          : s.steps.map(
              (x, i) =>
                '<tr><td>' +
                E(accName(x[0])) +
                '</td><td>' +
                E(accName(x[1])) +
                '</td><td class="muted">' +
                E(x[2] || '') +
                ' <button class="btn sm" data-a="sodoghi" data-n="' +
                E(s.name) +
                '" data-i="' +
                i +
                '">Ghi dòng này</button></td></tr>',
            )
        ).join('') +
        '</tbody></table>' +
        (KT.soBoxSd ? KT.soBoxSd(s) : '') +
        (s.note ? '<div class="notice small" style="margin-top:6px">' + E(s.note) + '</div>' : '') +
        (() => {
          const k = s.kind || s.tpl,
            d = k ? KT.nvDocs(k) : [];
          return d.length > 1 || s.kind
            ? '<details class="help" style="margin-top:6px"' +
                (q ? ' open' : '') +
                '><summary>Hồ sơ cần có: ' +
                d.length +
                ' loại</summary><ul class="small" style="margin:4px 0 0;padding-left:18px">' +
                d.map(x => '<li>' + E(x.t) + (x.r ? ' <span class="pill bad">cần</span>' : '') + '</li>').join('') +
                '</ul></details>'
            : '';
        })() +
        '</div>';
    });
    return (
      '<div class="ph"><div><h1>Thư viện sơ đồ hạch toán</h1><div class="sub">Định khoản chuẩn cho các nghiệp vụ thường gặp theo hệ thống tài khoản Thông tư 99/2025. Phần mềm dùng thư viện này để gợi ý và soát định khoản khi nhập Sổ PS.</div></div></div>' +
      '<div class="row" style="gap:8px;align-items:center;margin-bottom:6px"><div class="tabs" style="margin:0">' +
      Object.keys(MDL)
        .map(k => '<button class="' + (st.m === k ? 'on' : '') + '" data-a="sodom" data-k="' + k + '">' + MDL[k] + '</button>')
        .join('') +
      '</div><input data-c="sodoq" placeholder="Tìm nghiệp vụ hoặc số tài khoản" value="' +
      E(st.q || '') +
      '" style="min-width:240px"><select data-c="subo" data-o="sodo" data-k="tt" aria-label="Số hiệu tài khoản"><option value="">Tài khoản Thông tư 99</option><option value="133"' +
      (st.tt === '133' ? ' selected' : '') +
      '>Tài khoản Thông tư 133 (nhỏ và vừa)</option></select></div>' +
      (q ? '' : flowCard(st.m)) +
      '<div class="muted small" style="margin-top:10px">Loại hình công ty đang chọn: <b>' +
      MDL[(S().company || {}).loaiHinh || 'TH'] +
      '</b> (đổi ở Công ty và hệ thống → Cách hạch toán). Ký hiệu “/” là các lựa chọn tùy trường hợp.</div>' +
      (h || '<p class="muted">Không có sơ đồ phù hợp.</p>')
    );
  });
  UI.act.sodom = el => {
    UI.sub.sodo.m = el.dataset.k;
    UI.render();
  };
  let sq = 0;
  UI.chg.sodoq = el => {
    clearTimeout(sq);
    sq = setTimeout(() => {
      if (UI.at !== 'sodo') return;
      (UI.sub.sodo = UI.sub.sodo || {}).q = el.value;
      UI.render();
      const x = document.querySelector('[data-c="sodoq"]');
      if (x) {
        x.focus();
        x.setSelectionRange(x.value.length, x.value.length);
      }
    }, 300);
  };
})(window);
