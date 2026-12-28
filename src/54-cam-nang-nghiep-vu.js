// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== NGHIỆP VỤ: cẩm nang nghiệp vụ hay phát sinh (định khoản, hồ sơ, lưu ý thuế), mẫu nhập bổ sung,
   cảnh báo ngay khi nhập, thù lao cá nhân ngoài (khấu trừ 10%, cam kết 08) =====
   KIND: [mã, nhóm, tên, từ khóa trong diễn giải (không dấu), bút toán, mẫu nhập, hồ sơ (* = cần), lưu ý] */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    E = KT.esc,
    S = () => KT.S,
    f = KT.f,
    num = KT.num,
    rnd = KT.rnd;
  const norm = t => KT.imp.norm(String(t || ''));
  const HD = '*Hóa đơn điện tử ghi đúng tên, mã số thuế công ty',
    CK = '*Ủy nhiệm chi, giấy báo Nợ hoặc sao kê (từ 5 triệu); phiếu chi có chữ ký người nhận (dưới 5 triệu)',
    HDG = 'Hợp đồng, đơn đặt hàng hoặc báo giá được duyệt',
    DN = 'Đề nghị thanh toán được duyệt',
    QC = 'Quy chế tài chính, quy chế lương thưởng hoặc hợp đồng lao động có ghi khoản này';
  const K = [
    [
      'con_dau',
      'Mua vào',
      'Con dấu, chữ ký số, biển hiệu, hóa đơn điện tử, phần mềm thuê bao',
      '(khac|lam|mua) (con )?dau( |$)|con dau|chu ky so|usb token|bien hieu|bien cong ty|(mua|goi|gia han) (hoa don dien tu|phan mem)|ten mien|hosting',
      [
        ['6423 / 6427', '$ / 331', 'Giá trị nhỏ hoặc gói dưới 1 năm: ghi thẳng chi phí. Con dấu thường thuộc trường hợp này'],
        ['242', '$ / 331', 'Gói nhiều năm hoặc giá trị lớn: chờ phân bổ'],
        ['6423 / 6427', '242', 'Phân bổ hằng tháng, đồ dùng tối đa 36 tháng'],
        ['153', '$ / 331', 'Chỉ dùng khi mua về nhập kho, chưa đem dùng'],
        ['1331', '$ / 331', 'Nếu có hóa đơn GTGT'],
      ],
      'mua_dung',
      [HD, CK, 'Giấy giao nhận con dấu, chứng thư số hoặc hợp đồng thuê bao', DN],
      'Không dùng TK 211 vì chưa đủ 30 triệu.',
    ],
    [
      'do_dung',
      'Mua vào',
      'Mua đồ dùng, thiết bị đem dùng ngay (bàn ghế, máy in, điện thoại, máy tính)',
      '(mua|sam) .*(ban ghe|ghe|may in|dien thoai|laptop|may tinh|man hinh|tu ho so|tu lanh|may lanh|dieu hoa|quat|may loc|noi that|do dung|dung cu|thiet bi)',
      [
        ['2112 / 2114', '$ / 331', 'Từ 30 triệu một tài sản và dùng trên 1 năm: tài sản cố định'],
        ['242', '$ / 331', 'Dưới 30 triệu, dùng nhiều kỳ: phân bổ tối đa 36 tháng'],
        ['6423', '$ / 331', 'Giá trị nhỏ: ghi thẳng chi phí'],
        ['153', '$ / 331', 'Mua về nhập kho, chưa đem dùng'],
        ['1331 / 1332', '$ / 331', 'Thuế GTGT'],
      ],
      'mua_dung',
      [
        HD,
        CK,
        '*Biên bản bàn giao cho người, bộ phận sử dụng',
        'Phiếu nhập kho, xuất kho (nếu qua kho)',
        'Bảng phân bổ (nếu ghi 242)',
        HDG,
      ],
      'Tính theo từng tài sản: mua 5 máy mỗi máy 15 triệu vẫn là công cụ dụng cụ.',
    ],
    [
      'thanh_lap',
      'Khác',
      'Chi phí thành lập, lệ phí đăng ký, công chứng, giấy phép',
      'thanh lap (cong ty|doanh nghiep)|le phi (dang ky|cong bo|cap)|cong chung|giay phep|dang ky (kinh doanh|nhan hieu)|dich vu ke toan thue|chung thuc',
      [
        ['6425 / 6427', '$', 'Lệ phí nhà nước 6425, dịch vụ 6427'],
        ['6425 / 6427', '3388', 'Thành viên chi hộ trước khi có công ty'],
        ['3388', '112', 'Hoàn lại cho thành viên'],
      ],
      'chi_phi',
      ['*Hóa đơn hoặc biên lai thu lệ phí', CK, 'Văn bản ủy quyền thành viên chi hộ trước khi thành lập', DN],
      '',
    ],
    [
      'tiep_khach',
      'Khác',
      'Tiếp khách, hội nghị, ăn uống',
      'tiep khach|tiep doi tac|an uong|hoi nghi|hoi thao|lien hoan|dat tiec|an trua khach',
      [
        ['6428 / 6418', '$ / 331', 'Theo bộ phận chi'],
        ['1331', '$ / 331', 'Nếu có hóa đơn GTGT'],
      ],
      'mua_cp',
      [HD, '*Bảng kê món hoặc hóa đơn ghi chi tiết', CK, '*Đề nghị chi ghi rõ tiếp ai, mục đích, người duyệt'],
      'Thiếu mục đích, người tham dự thì dễ bị loại khỏi chi phí được trừ.',
    ],
    [
      'cong_tac',
      'Khác',
      'Công tác phí, vé máy bay, khách sạn, đi lại',
      'cong tac( phi)?|ve (may bay|tau|xe)|khach san|luu tru|taxi|grab',
      [
        ['6427 / 6428 / 6417', '$ / 141 / 3388', 'Hoàn tiền nhân viên trả hộ thì Có 3388 hoặc 141'],
        ['1331', '$ / 141 / 3388', 'Nếu có hóa đơn GTGT'],
      ],
      'mua_cp',
      [
        '*Quyết định cử đi công tác, kế hoạch hoặc giấy đi đường',
        HD,
        'Vé điện tử, thẻ lên máy bay',
        CK,
        'Quy chế tài chính ghi mức khoán, hình thức nhân viên trả hộ',
        'Bảng thanh toán công tác phí',
      ],
      'Nhân viên trả hộ từ 5 triệu phải bằng thẻ hoặc tài khoản, và quy chế hoặc giấy ủy quyền cho phép.',
    ],
    [
      'dien_nuoc',
      'Khác',
      'Điện, nước, internet, điện thoại',
      'tien (dien|nuoc)|internet|cap quang|cuoc (dien thoai|vien thong|di dong)|(vnpt|viettel|evn|dien luc|cap nuoc)',
      [
        ['6427 / 6277 / 6417', '$ / 331', 'Theo nơi sử dụng'],
        ['1331', '$ / 331', ''],
      ],
      'mua_cp',
      [
        HD,
        CK,
        'Hợp đồng thuê nhà có ghi bên thuê trả điện, nước (khi hóa đơn mang tên chủ nhà)',
        'Bảng kê tiền điện, nước theo số thực dùng',
      ],
      '',
    ],
    [
      'xang_xe',
      'Khác',
      'Xăng dầu, sửa xe, gửi xe, cầu đường',
      'xang|dau do|nhien lieu|rua xe|sua xe|gui xe|cau duong|phi duong bo|dang kiem|bao hiem xe',
      [
        ['6427 / 6417 / 6277', '$ / 331', ''],
        ['1331', '$ / 331', ''],
      ],
      'mua_cp',
      [HD, CK, '*Giấy tờ xe của công ty hoặc hợp đồng thuê, mượn xe', 'Định mức nhiên liệu, lịch trình xe'],
      'Xe cá nhân không có hợp đồng thuê thì tiền xăng khó được trừ. Hóa đơn xăng nhiều lần trong ngày của một cây xăng phải cộng lại.',
    ],
    [
      'thue_nha',
      'Mua vào',
      'Thuê nhà, mặt bằng, xe của cá nhân',
      'thue (nha|van phong|mat bang|kho|xuong|xe|cua hang)|tien (nha|mat bang)',
      [
        ['6427 / 6417 / 6277', '$', 'Trả từng tháng'],
        ['242', '$', 'Trả trước nhiều tháng, phân bổ theo kỳ thuê'],
        ['6427 / 242', '3338', 'Thuế nộp thay chủ nhà, nếu hợp đồng thỏa thuận'],
        ['3338', '112', 'Nộp thuế thay'],
        ['244', '$', 'Tiền đặt cọc giữ lại đến hết hợp đồng'],
      ],
      'thue_nha',
      [
        '*Hợp đồng thuê (ghi rõ ai chịu thuế)',
        '*Chứng từ trả tiền thuê, từ 5 triệu phải chuyển khoản',
        'Chứng từ nộp thuế thay (nếu công ty nộp thay)',
        'Hóa đơn (nếu bên cho thuê là doanh nghiệp)',
        'CCCD chủ nhà, giấy tờ nhà hoặc xe',
        'Biên bản bàn giao',
      ],
      'Cá nhân cho thuê có doanh thu trên 1 tỷ một năm mới phải nộp thuế GTGT và TNCN; dưới mức này vẫn phải có hợp đồng và chứng từ trả tiền.',
    ],
    [
      'qc_nn',
      'Mua vào',
      'Quảng cáo, phần mềm mua của nước ngoài (Facebook, Google, TikTok): thuế nhà thầu',
      'facebook|meta ads|google|tiktok|youtube|zoom|canva|adobe|microsoft|aws|openai|nha thau nuoc ngoai|thue nha thau',
      [
        ['6417 / 6427', '331 / $', 'Tiền dịch vụ'],
        ['6417 / 6427', '3338', 'Thuế TNDN nhà thầu do công ty chịu'],
        ['1331', '3338', 'Thuế GTGT nhà thầu, khấu trừ khi đã có giấy nộp thuế'],
        ['3338', '112', 'Nộp thuế nhà thầu'],
      ],
      'nha_thau',
      [
        '*Hóa đơn hoặc biên nhận của nhà cung cấp nước ngoài',
        '*Sao kê thẻ, chứng từ chuyển tiền quốc tế',
        '*Tờ khai và giấy nộp thuế nhà thầu',
        'Hợp đồng, điều khoản dịch vụ',
        'Quy chế hoặc giấy ủy quyền dùng thẻ cá nhân trả hộ (nếu có)',
      ],
      'Mua qua đại lý trong nước có hóa đơn GTGT thì không phải nộp thuế nhà thầu. Từ 01/7/2026 công ty khai GTGT khấu trừ phải khấu trừ, nộp thay (thường GTGT 10%, TNDN 5%), kể cả khi nhà cung cấp đã đăng ký thuế ở Việt Nam.',
    ],
    [
      'quang_cao',
      'Bán ra',
      'Quảng cáo, tiếp thị, hội chợ trong nước',
      'quang cao|marketing|tiep thi|hoi cho|to roi|in an|banner|su kien|chup anh|seo',
      [
        ['6417', '331 / $', ''],
        ['1331', '331 / $', ''],
      ],
      'mua_cp',
      [HD, '*Hợp đồng dịch vụ', '*Nghiệm thu kèm hình ảnh, mẫu in, đường dẫn bài đăng', CK],
      '',
    ],
    [
      'thu_lao',
      'Lương – Bảo hiểm',
      'Thuê cá nhân: khoán việc, thời vụ, cộng tác viên, môi giới, giảng viên',
      'khoan viec|thue khoan|thoi vu|cong tac vien|ctv|thu lao|moi gioi|giang vien|nhan cong ngoai|boc xep|hoa hong ca nhan',
      [
        ['642 / 641 / 622 / 154', '334 / 331', 'Tổng tiền trước thuế'],
        ['334 / 331', '3335', 'Khấu trừ 10%, hoặc 20% với người không cư trú'],
        ['334 / 331', '112', 'Số còn lại'],
        ['3335', '112', 'Nộp thuế theo tờ khai 05/KK-TNCN'],
      ],
      'luong_khoan',
      [
        '*Hợp đồng dịch vụ, khoán việc hoặc giao việc',
        '*Nghiệm thu, bảng chấm công hoặc bảng kê khối lượng',
        '*CCCD, mã số thuế của người nhận',
        '*Chứng từ khấu trừ thuế TNCN hoặc bản cam kết 08/CK-TNCN',
        '*Chứng từ chi, từ 5 triệu phải chuyển khoản',
      ],
      'Trả từ 5 triệu mỗi lần (trước 01/7/2026 là 2 triệu) phải khấu trừ 10%, trừ khi người nhận làm cam kết 08. Làm thường xuyên, chịu sự quản lý như nhân viên thì có thể bị coi là hợp đồng lao động và phải đóng bảo hiểm.',
    ],
    [
      'phuc_loi',
      'Lương – Bảo hiểm',
      'Phúc lợi: hiếu hỷ, nghỉ mát, khám sức khỏe, quà lễ cho nhân viên',
      'hieu hy|dam (cuoi|tang)|phung vieng|nghi mat|du lich|kham suc khoe|sinh nhat nhan vien|qua (tet|trung thu|8 3|20 10)|phuc loi|ho tro nhan vien',
      [
        ['6428 / 6421', '$ / 331 / 334', 'Tính vào chi phí'],
        ['3532', '$', 'Chi từ quỹ phúc lợi, không tính vào chi phí'],
      ],
      'chi_phi',
      [
        '*' + QC,
        '*Danh sách người nhận có ký hoặc danh sách chuyển khoản',
        HD + ' (khi mua dịch vụ, quà)',
        'Thiệp mời, giấy báo tang, kế hoạch nghỉ mát',
        CK,
      ],
      'Tổng chi phúc lợi trong năm được trừ tối đa bằng 1 tháng lương bình quân thực tế. Phần vượt gắn nhãn PLVUOT.',
    ],
    [
      'dong_phuc',
      'Lương – Bảo hiểm',
      'Trang phục, đồng phục',
      'dong phuc|trang phuc|bao ho lao dong|quan ao',
      [
        ['6423 / 6413 / 6272', '$ / 331', ''],
        ['1331', '$ / 331', 'Nếu có hóa đơn'],
      ],
      'chi_phi',
      [HD + ' (chi bằng hiện vật)', '*Danh sách nhận có ký tên', '*' + QC, CK],
      'Chi bằng tiền được trừ tối đa 5 triệu mỗi người một năm.',
    ],
    [
      'thoi_viec',
      'Lương – Bảo hiểm',
      'Trợ cấp thôi việc, mất việc',
      'tro cap (thoi viec|mat viec)|boi thuong hop dong lao dong',
      [
        ['6421 / 6411 / 622', '334', ''],
        ['334', '$', 'Khi chi'],
      ],
      'tra_luong',
      ['*Quyết định thôi việc, thỏa thuận chấm dứt hợp đồng', '*Bảng tính trợ cấp', 'Sổ BHXH, hợp đồng lao động', '*Chứng từ chi'],
      'Phần vượt mức luật định và khoản khác trả cho người đã nghỉ, từ 5 triệu, phải khấu trừ 10% thuế TNCN.',
    ],
    [
      'dao_tao',
      'Lương – Bảo hiểm',
      'Đào tạo nhân viên',
      'dao tao|khoa hoc|hoc phi|tap huan',
      [['6427 / 6417', '$ / 331', '']],
      'mua_cp',
      [HD, '*Quyết định cử đi học, danh sách học viên', 'Hợp đồng đào tạo, chứng chỉ', CK],
      '',
    ],
    [
      'om_dau',
      'Lương – Bảo hiểm',
      'Cơ quan BHXH trả chế độ ốm đau, thai sản qua công ty',
      'om dau|thai san|duong suc|che do bhxh',
      [
        ['112', '3383', 'BHXH chuyển tiền về'],
        ['3383', '334', 'Phải trả nhân viên'],
        ['334', '112', 'Chi cho nhân viên'],
      ],
      'che_do_bh',
      [
        '*Quyết định hoặc thông báo giải quyết chế độ của BHXH',
        '*Giấy báo Có',
        'Giấy ra viện, giấy khai sinh, chứng nhận nghỉ việc hưởng BHXH',
        '*Chứng từ chi cho người lao động',
      ],
      'Không phải thu nhập hay chi phí của công ty.',
    ],
    [
      'thuong',
      'Lương – Bảo hiểm',
      'Thưởng Tết, thưởng hiệu quả',
      'thuong (tet|thang|quy|cuoi nam|hieu qua|doanh so)|luong thang 13',
      [
        ['6421 / 6411 / 622', '334', 'Tính vào chi phí nếu quy chế có ghi'],
        ['3531', '334', 'Chi từ quỹ khen thưởng'],
        ['334', '3335', 'Thuế TNCN'],
      ],
      'luong_ht',
      ['*' + QC, '*Quyết định thưởng, danh sách', 'Bảng tính thuế TNCN', '*Chứng từ chi'],
      'Thưởng năm chi sau ngày hết hạn quyết toán thì không được trừ cho năm trước.',
    ],
    [
      'nhan_su_luong',
      'Lương – Bảo hiểm',
      'Trả lương bằng tiền mặt',
      'luong tien mat|tra luong bang tien mat',
      [
        ['334', '111', 'Mỗi lần dưới 5 triệu một người'],
        ['334', '112', 'Từ 5 triệu mỗi lần'],
      ],
      'tra_luong',
      ['*Bảng lương có chữ ký từng người', '*Phiếu chi', 'Bảng chấm công'],
      'Từ 15/12/2025, tiền lương từng lần từ 5 triệu trả bằng tiền mặt không được tính vào chi phí được trừ.',
    ],
    [
      'phat',
      'Khác',
      'Phạt hành chính, tiền chậm nộp, truy thu thuế',
      '(phat|cham nop|truy thu|an dinh) ?(thue|hanh chinh|bhxh|vi pham|tien)|tien cham nop|vi pham hanh chinh|nop phat',
      [
        ['811', '3339 / 3388', 'Khi có quyết định, gắn nhãn PHAT'],
        ['3339 / 3388', '112', 'Khi nộp'],
        ['8211', '3334', 'Truy thu thuế TNDN, sai sót nhỏ'],
        ['4211', '3334', 'Truy thu thuế TNDN, sai sót trọng yếu của năm trước'],
      ],
      'khac',
      ['*Quyết định xử phạt, biên bản, thông báo của cơ quan thuế', '*Giấy nộp tiền vào ngân sách'],
      'Không được trừ khi tính thuế TNDN. Phạt do vi phạm hợp đồng kinh tế thì khác, được xét theo hợp đồng.',
    ],
    [
      'hoan_thue',
      'Thuế',
      'Được hoàn thuế GTGT, thuế nộp thừa',
      'hoan thue|thue nop thua',
      [
        ['112', '1331', 'Hoàn thuế GTGT đầu vào'],
        ['112', '3334 / 3335', 'Hoàn thuế nộp thừa'],
      ],
      'but_toan',
      ['*Quyết định hoàn thuế', '*Giấy báo Có', 'Hồ sơ đề nghị hoàn'],
      'Số đề nghị hoàn phải ghi vào chỉ tiêu [42] của tờ khai GTGT.',
    ],
    [
      'qua_tang',
      'Bán ra',
      'Quà tặng, hàng cho biếu, hàng mẫu, khuyến mại',
      'qua tang|cho bieu|bieu tang|tang khach|hang mau|khuyen mai|hang tang',
      [
        ['6418 / 6428', '156 / 155 / 152', 'Giá vốn hàng đem tặng'],
        ['6418 / 6428', '33311', 'Thuế GTGT của hàng cho biếu, tặng'],
        ['632', '156', 'Tặng kèm khi bán, giá bán đã gồm hàng tặng'],
      ],
      'bieu_tang',
      [
        '*Hóa đơn GTGT xuất cho hàng tặng',
        '*Phiếu xuất kho',
        '*Quyết định, chương trình khuyến mại',
        'Hồ sơ đăng ký, thông báo khuyến mại với Sở Công Thương',
        'Danh sách khách nhận',
      ],
      'Khuyến mại có đăng ký đúng luật thương mại thì giá tính thuế GTGT bằng 0; không đăng ký thì tính như hàng bán.',
    ],
    [
      'noi_bo',
      'Kho – Sản xuất',
      'Lấy hàng dùng nội bộ',
      'dung noi bo|tieu dung noi bo|xuat dung',
      [
        ['6422 / 6412 / 6272', '156 / 155 / 152', 'Theo giá vốn'],
        ['2112', '155 / 156', 'Chuyển thành tài sản cố định'],
      ],
      'xuat_ccdc',
      ['*Phiếu xuất kho', '*Đề nghị sử dụng được duyệt'],
      'Dùng tiếp cho sản xuất kinh doanh thì không phải tính thuế GTGT đầu ra.',
    ],
    [
      'gui_ban',
      'Bán ra',
      'Gửi đại lý bán đúng giá, ký gửi',
      'gui (dai ly|ban)|ky gui|hang gui',
      [
        ['157', '156 / 155', 'Khi gửi hàng'],
        ['131', '5111', 'Đại lý báo đã bán'],
        ['131', '33311', ''],
        ['632', '157', 'Giá vốn'],
        ['6418', '131', 'Hoa hồng đại lý'],
        ['1331', '131', 'Thuế của hoa hồng'],
      ],
      'but_toan',
      [
        '*Hợp đồng đại lý',
        '*Phiếu xuất kho kiêm vận chuyển nội bộ hoặc phiếu xuất gửi bán',
        '*Bảng kê hàng đã bán',
        'Hóa đơn bán, hóa đơn hoa hồng',
      ],
      '',
    ],
    [
      'san_tmdt',
      'Bán ra',
      'Bán qua sàn thương mại điện tử, ví điện tử, máy quẹt thẻ',
      'shopee|lazada|tiktok shop|san (tmdt|thuong mai)|momo|vnpay|zalopay|vi dien tu|quet the|may pos|grabfood',
      [
        ['131', '5111', 'Doanh thu theo giá khách trả'],
        ['131', '33311', ''],
        ['6417', '131', 'Phí sàn, phí thanh toán'],
        ['1331', '131', 'Thuế của phí sàn'],
        ['112', '131', 'Tiền sàn chuyển về'],
      ],
      'ban_hang',
      ['*Hóa đơn bán hàng cho từng đơn', '*Đối soát của sàn, của đơn vị thanh toán', '*Hóa đơn phí sàn', 'Sao kê ngân hàng'],
      'Ghi đủ doanh thu rồi mới ghi phí, không ghi doanh thu bằng số tiền sàn chuyển về.',
    ],
    [
      'tra_gop',
      'Bán ra',
      'Bán trả chậm, trả góp',
      'tra gop|tra cham|ban tra gop',
      [
        ['131', '5111', 'Giá bán trả ngay'],
        ['131', '3387', 'Lãi trả chậm'],
        ['131', '33311', ''],
        ['3387', '515', 'Phân bổ lãi từng kỳ'],
      ],
      'but_toan',
      ['*Hợp đồng trả góp, lịch trả', '*Hóa đơn', 'Phiếu xuất kho'],
      '',
    ],
    [
      'thu_chi_ho',
      'Khác',
      'Thu hộ, chi hộ',
      '(thu|chi|tra|nop) ho( |$)|cod( |$)',
      [
        ['112', '3388', 'Thu hộ'],
        ['3388', '112', 'Trả lại tiền thu hộ'],
        ['1388', '112', 'Chi hộ'],
        ['112', '1388', 'Thu lại tiền chi hộ'],
      ],
      'thu_chi_ho',
      ['*Hợp đồng hoặc văn bản ủy quyền thu hộ, chi hộ', '*Hóa đơn mang tên bên được chi hộ', '*Chứng từ tiền', 'Bảng đối soát'],
      'Không phải doanh thu, chi phí của công ty. Hóa đơn chi hộ mang tên công ty mình thì phải xuất hóa đơn thu lại.',
    ],
    [
      'muon_tien',
      'Vốn – Vay',
      'Vay tiền giám đốc, cá nhân; công ty cho mượn tiền',
      '(muon|cho muon|vay) (tien )?(cua )?(giam doc|ca nhan|thanh vien|chu tich|sep)|giam doc cho|cho vay|cho muon',
      [
        ['112', '34111', 'Công ty vay'],
        ['34111', '112', 'Trả gốc'],
        ['6351', '112', 'Trả lãi'],
        ['6351', '3335', 'Lãi trả cá nhân: khấu trừ TNCN 5%'],
        ['1283', '112', 'Công ty cho vay'],
        ['112', '515', 'Lãi cho vay'],
      ],
      'vay',
      [
        '*Hợp đồng vay, mượn ghi thời hạn, lãi suất',
        '*Chứng từ chuyển khoản',
        'Nghị quyết, quyết định của chủ sở hữu, hội đồng thành viên',
        'Chứng từ khấu trừ thuế TNCN của lãi',
      ],
      'Doanh nghiệp vay, cho vay lẫn nhau không được dùng tiền mặt. Chưa góp đủ vốn điều lệ thì lãi vay ứng với phần còn thiếu không được trừ.',
    ],
    [
      'co_tuc',
      'Vốn – Vay',
      'Chia lợi nhuận, cổ tức cho cá nhân',
      'co tuc|chia (loi nhuan|lai)|loi nhuan duoc chia',
      [
        ['4211', '3388', 'Theo nghị quyết chia'],
        ['3388', '3335', 'Khấu trừ TNCN 5% của cá nhân'],
        ['3388', '112', 'Phần còn lại'],
      ],
      'phan_phoi',
      [
        '*Báo cáo tài chính năm, đã nộp đủ thuế',
        '*Nghị quyết chia lợi nhuận',
        'Danh sách thành viên, tỷ lệ góp',
        '*Chứng từ chi, chứng từ khấu trừ thuế',
      ],
      'Chủ công ty TNHH một thành viên là cá nhân và thành viên là công ty: đối chiếu quy định miễn thuế trước khi khấu trừ.',
    ],
    [
      'ngoai_te',
      'Tiền',
      'Mua bán, đánh giá lại ngoại tệ',
      'ngoai te|ty gia|usd|chenh lech ty gia',
      [
        ['112', '112', 'Mua ngoại tệ, hai tài khoản chi tiết khác nhau'],
        ['112 / 331 / 131', '515', 'Lãi tỷ giá trong kỳ'],
        ['635', '112 / 331 / 131', 'Lỗ tỷ giá trong kỳ'],
        ['112', '413', 'Đánh giá lại cuối năm, lãi'],
        ['413', '515', 'Kết chuyển lãi thuần'],
      ],
      'but_toan',
      ['*Giấy báo ngân hàng ghi tỷ giá', 'Hợp đồng ngoại', 'Bảng tính chênh lệch tỷ giá cuối kỳ'],
      '',
    ],
    [
      'noi_tk',
      'Tiền',
      'Chuyển tiền giữa hai tài khoản của công ty',
      'chuyen (tien )?(noi bo|giua (cac )?(tai khoan|tk|ngan hang))|chuyen khoan noi bo',
      [
        ['112', '112', 'Hai tài khoản chi tiết của hai ngân hàng'],
        ['113', '112', 'Đã trừ ở ngân hàng này, chưa về ngân hàng kia'],
      ],
      'but_toan',
      ['*Giấy báo Nợ, giấy báo Có của hai ngân hàng'],
      'Có trên cả hai sổ phụ: chỉ ghi một lần.',
    ],
    [
      'tra_ho_nv',
      'Mua vào',
      'Nhân viên, giám đốc quẹt thẻ cá nhân mua hàng cho công ty',
      '(nhan vien|giam doc) (tra|mua|chi|thanh toan) (ho|truoc)|the ca nhan|hoan (tien|lai) (cho )?nhan vien',
      [
        ['642 / 641 / 156', '3388', 'Theo hóa đơn'],
        ['1331', '3388', ''],
        ['3388', '112', 'Công ty chuyển trả'],
      ],
      'mua_cp',
      [HD, '*Sao kê thẻ, tài khoản của nhân viên', '*Quy chế tài chính hoặc giấy ủy quyền', '*Chứng từ công ty chuyển trả'],
      'Từ 5 triệu, nhân viên phải trả bằng thẻ hoặc tài khoản, và công ty chuyển khoản trả lại.',
    ],
    [
      'sua_chua',
      'Tài sản',
      'Sửa chữa, bảo trì, nâng cấp tài sản',
      'sua chua|bao tri|bao duong|nang cap|cai tao|thay the linh kien|son sua',
      [
        ['6427 / 6277 / 6417', '$ / 331', 'Sửa chữa thường xuyên'],
        ['2413', '$ / 331', 'Bảo dưỡng định kỳ lớn'],
        ['242', '2413', 'Hoàn thành, phân bổ dần'],
        ['2414', '$ / 331', 'Nâng cấp, cải tạo'],
        ['211', '2414', 'Ghi tăng nguyên giá'],
      ],
      'mua_cp',
      [HD, HDG, '*Biên bản tình trạng trước sửa, nghiệm thu sau sửa', CK],
      'Sửa nhà thuê: hợp đồng thuê phải ghi bên thuê được sửa; phân bổ tối đa 3 năm.',
    ],
    [
      'bao_hiem_ts',
      'Mua vào',
      'Bảo hiểm cháy nổ, tài sản, trách nhiệm',
      'bao hiem (chay|tai san|trach nhiem|cong trinh|hang hoa|vat chat)',
      [
        ['242', '$', 'Kỳ bảo hiểm nhiều tháng'],
        ['6427', '242', 'Phân bổ theo kỳ bảo hiểm'],
        ['1331', '$', ''],
      ],
      'mua_cp',
      [HD, '*Hợp đồng, giấy chứng nhận bảo hiểm', CK],
      '',
    ],
    [
      'ton_that',
      'Kho – Sản xuất',
      'Hàng hỏng, hết hạn, mất trộm, thiên tai',
      'hang (hong|het han|loi|huy)|huy hang|mat trom|thien tai|chay no|ton that',
      [
        ['1381', '156 / 152 / 155', 'Chờ xử lý'],
        ['1388', '1381', 'Người có lỗi, bảo hiểm bồi thường'],
        ['632 / 811', '1381', 'Phần công ty chịu'],
      ],
      'kiem_ke',
      [
        '*Biên bản kiểm kê, xác định nguyên nhân',
        '*Quyết định xử lý',
        'Biên bản hủy hàng có hội đồng',
        'Hồ sơ bồi thường, xác nhận của cơ quan chức năng (thiên tai, trộm)',
      ],
      '',
    ],
    [
      'boi_thuong',
      'Khác',
      'Nhận bồi thường, được tài trợ, tặng',
      '(nhan|duoc) (boi thuong|tai tro|tang|ho tro)|tien bao hiem boi thuong',
      [
        ['112 / 1388', '711', 'Nhận tiền'],
        ['211 / 156', '711', 'Nhận hiện vật'],
      ],
      'khac',
      [
        '*Văn bản bồi thường, tài trợ, biên bản tặng cho',
        '*Giấy báo Có hoặc biên bản giao nhận',
        'Hóa đơn hoặc chứng từ thu theo quy định',
      ],
      '',
    ],
    [
      'tai_tro',
      'Khác',
      'Ủng hộ, từ thiện, tài trợ',
      'ung ho|tu thien|tai tro (giao duc|y te|thien tai|cho)|quyen gop',
      [['811', '$ / 156', '']],
      'khac',
      ['*Biên bản xác nhận tài trợ có đại diện bên nhận', '*Chứng từ chi hoặc phiếu xuất kho', HD + ' (tài trợ hiện vật)'],
      'Chỉ tài trợ đúng đối tượng luật cho phép (giáo dục, y tế, thiên tai, nhà cho người nghèo…) và đủ hồ sơ mới được trừ.',
    ],
    [
      'gia_cong',
      'Kho – Sản xuất',
      'Thuê ngoài gia công, thầu phụ',
      'gia cong|thau phu',
      [
        ['154', '152', 'Xuất vật tư đi gia công'],
        ['154', '331', 'Tiền gia công'],
        ['1331', '331', ''],
        ['155 / 152', '154', 'Nhận hàng về'],
      ],
      'mua_cp',
      [HD, '*Hợp đồng gia công, thầu phụ', '*Phiếu xuất kho, biên bản giao nhận', 'Nghiệm thu khối lượng', CK],
      '',
    ],
    [
      'thue_tc',
      'Tài sản',
      'Thuê tài chính',
      'thue tai chinh',
      [
        ['212', '3412', 'Nhận tài sản'],
        ['3412', '112', 'Trả gốc'],
        ['635', '112', 'Trả lãi'],
        ['6274 / 6424', '2142', 'Khấu hao'],
      ],
      'but_toan',
      ['*Hợp đồng thuê tài chính, lịch trả', '*Hóa đơn', 'Biên bản bàn giao'],
      '',
    ],
    [
      'bh_cong_trinh',
      'Bán ra',
      'Bảo hành sản phẩm, công trình',
      'bao hanh',
      [
        ['6418 / 627', '352', 'Trích dự phòng'],
        ['352', '$ / 331 / 152', 'Chi bảo hành'],
      ],
      'but_toan',
      ['*Cam kết bảo hành trong hợp đồng', 'Bảng tính dự phòng', '*Phiếu bảo hành, chứng từ chi'],
      '',
    ],
    [
      'tncn_qt',
      'Thuế',
      'Quyết toán thuế TNCN: nộp thêm hoặc trả lại nhân viên',
      'quyet toan (thue )?tncn|hoan thue tncn',
      [
        ['334', '3335', 'Thu thêm của nhân viên'],
        ['3335', '334', 'Trả lại phần khấu trừ thừa'],
      ],
      'but_toan',
      ['*Tờ khai 05/QTT-TNCN', 'Giấy ủy quyền quyết toán của nhân viên', '*Bảng tính bù trừ'],
      '',
    ],
    [
      'hd_dien_chinh',
      'Thuế',
      'Hóa đơn lập sai, hóa đơn bỏ sót kỳ trước',
      'hoa don (sai|dieu chinh|thay the|bo sot|ky truoc)',
      [
        ['131', '5111', 'Phần điều chỉnh tăng, số âm khi giảm'],
        ['131', '33311', ''],
      ],
      'but_toan',
      ['*Hóa đơn điều chỉnh hoặc thay thế', '*Biên bản thỏa thuận với khách', 'Tờ khai bổ sung (khi làm thay đổi số thuế)'],
      'Làm ở Quản lý hóa đơn: phần mềm tự ghi dòng điều chỉnh, thay thế.',
    ],
    [
      'n_gop_chua_du',
      'Vốn – Vay',
      'Góp vốn chưa đủ, góp bằng tiền mặt rồi chi luôn',
      'gop (von )?(chua du|bang tien mat|thieu)|chua gop du',
      [
        ['112 / 111', '4111', 'Chỉ ghi số thực góp'],
        ['642 / 156', '111', 'Chi từ tiền mặt đã góp'],
      ],
      'gop_von',
      ['*Giấy nộp tiền, giấy báo Có hoặc phiếu thu có ký', '*Sổ đăng ký thành viên', '*Giấy chứng nhận phần vốn góp', 'Biên bản họp'],
      'Phần chưa góp không ghi vào 4111, theo dõi ở màn Vốn điều lệ. Hạn góp đủ là 90 ngày từ ngày được cấp giấy đăng ký.',
    ],
    [
      'n_tv_chi_ho',
      'Vốn – Vay',
      'Chủ công ty bỏ tiền túi chi trước cho công ty',
      '(chu|giam doc|thanh vien) (chi|tra|ung) (truoc|ho|tien tui)|tien tui',
      [
        ['642 / 156 / 211', '3388', 'Theo hóa đơn'],
        ['1331', '3388', ''],
        ['3388', '112', 'Công ty trả lại'],
        ['3388', '4111', 'Hoặc chuyển thành vốn góp'],
      ],
      'but_toan',
      [
        '*Hóa đơn mang tên công ty',
        '*Giấy đề nghị thanh toán có xác nhận của chủ',
        '*Sao kê của người chi hộ (từ 5 triệu)',
        'Biên bản thỏa thuận chuyển thành vốn góp',
      ],
      '',
    ],
    [
      'n_chu_rut',
      'Vốn – Vay',
      'Chủ công ty rút tiền công ty dùng riêng',
      '(chu|chu cong ty|chu so huu|giam doc) (rut|lay|dung) tien|(rut|lay) tien (cong ty )?(dung rieng|ca nhan)|chi ca nhan',
      [
        ['1388', '112 / 111', 'Phải thu lại của chủ'],
        ['112', '1388', 'Khi trả lại'],
        ['4211', '1388', 'Trừ vào lợi nhuận được chia, đã giữ thuế'],
      ],
      'thu_chi_ho',
      ['*Giấy đề nghị, hợp đồng mượn tiền', '*Chứng từ chuyển tiền', 'Cam kết ngày hoàn trả'],
      'Không ghi vào 642. Muốn lấy hẳn thì chia lợi nhuận sau thuế.',
    ],
    [
      'n_luong_chu',
      'Lương – Bảo hiểm',
      'Lương của chủ công ty, giám đốc',
      'luong (chu|giam doc|sang lap)|thu lao (hoi dong|thanh vien|sang lap)',
      [
        ['6421', '334', ''],
        ['334', '3335', 'Thuế TNCN'],
        ['334', '112', ''],
      ],
      'luong_ht',
      ['*Hợp đồng lao động hoặc quyết định bổ nhiệm, mức lương', '*Bảng lương, bảng chấm công', '*Chứng từ chuyển khoản'],
      'Lương của chủ công ty TNHH một thành viên do một cá nhân làm chủ không được trừ khi tính thuế TNDN: gắn nhãn LUONG. Khoản này không tính thuế TNCN từ tiền lương ở chính công ty đó.',
    ],
    [
      'n_chua_dt',
      'Khác',
      'Công ty mới, chưa có doanh thu',
      'chua co doanh thu|chua phat sinh|chua hoat dong',
      [
        ['642', '112 / 331', 'Chi phí vẫn ghi theo tháng'],
        ['911', '642', 'Kết chuyển cuối kỳ'],
        ['4212', '911', 'Lỗ, được chuyển 5 năm'],
      ],
      'chi_phi',
      ['*Hóa đơn, chứng từ chi', 'Tờ khai GTGT của kỳ không phát sinh', 'Báo cáo tài chính năm'],
      'Không có doanh thu vẫn phải nộp tờ khai và báo cáo tài chính.',
    ],
    [
      'n_ban_le',
      'Bán ra',
      'Bán lẻ, khách không lấy hóa đơn',
      'ban le|khach khong lay hoa don|xuat hoa don cuoi ngay|may tinh tien',
      [
        ['111 / 112 / 131', '5111', 'Tổng doanh thu trong ngày'],
        ['111 / 112 / 131', '33311', ''],
        ['632', '156', 'Giá vốn'],
      ],
      'ban_hang',
      [
        '*Hóa đơn điện tử, từ máy tính tiền nếu thuộc diện phải dùng',
        '*Bảng kê bán lẻ hằng ngày',
        '*Phiếu thu hoặc sao kê',
        'Phiếu xuất kho',
      ],
      'Khách không lấy hóa đơn vẫn phải lập hóa đơn, ghi “Khách lẻ không lấy hóa đơn”.',
    ],
    [
      'n_tk_ca_nhan',
      'Bán ra',
      'Khách chuyển tiền vào tài khoản cá nhân giám đốc',
      '(vao|qua) (tai khoan|tk) (ca nhan|giam doc|rieng)',
      [
        ['1388', '131', 'Giám đốc giữ hộ tiền của công ty'],
        ['112', '1388', 'Giám đốc nộp lại'],
      ],
      'but_toan',
      ['*Hóa đơn bán ra', '*Sao kê tài khoản cá nhân của lần nhận', '*Giấy ủy quyền thu hộ', '*Chứng từ nộp lại công ty'],
      'Vẫn là doanh thu của công ty, phải lập hóa đơn. Nên nộp lại ngay và ngừng cách thu này. Bên mua có thể không được khấu trừ thuế.',
    ],
    [
      'n_hang_truoc',
      'Mua vào',
      'Hàng về trước, hóa đơn về sau',
      'hang ve truoc|chua co hoa don|hoa don ve (sau|tre|cham)|gia tam tinh',
      [
        ['156 / 152', '331', 'Ghi theo giá tạm tính khi nhập kho'],
        ['156 / 152', '331', 'Điều chỉnh theo giá hóa đơn, số âm nếu giảm'],
        ['1331', '331', 'Khi có hóa đơn'],
      ],
      'mua_hang',
      ['*Phiếu nhập kho', '*Biên bản giao nhận, phiếu giao hàng', 'Hợp đồng, báo giá làm căn cứ giá tạm', 'Hóa đơn (bổ sung khi về)'],
      'Người bán phải lập hóa đơn khi giao hàng; hãy đòi ngay.',
    ],
    [
      'n_hd_truoc',
      'Mua vào',
      'Hóa đơn về trước, hàng chưa về',
      'hoa don ve truoc|hang (chua ve|dang di duong|di duong)',
      [
        ['151', '331', ''],
        ['1331', '331', ''],
        ['156 / 152', '151', 'Khi hàng về'],
      ],
      'hang_ve',
      ['*Hóa đơn', 'Hợp đồng, vận đơn', '*Phiếu nhập kho (khi hàng về)'],
      '',
    ],
    [
      'n_mua_dan',
      'Mua vào',
      'Mua của hộ, cá nhân không có hóa đơn',
      '(mua|nhap) .*(khong (co )?hoa don|cua dan|ho kinh doanh|ca nhan|nong san)|bang ke thu mua',
      [['156 / 152 / 642', '112 / 111', 'Không có thuế 1331']],
      'mua_hang',
      [
        '*Bảng kê thu mua mẫu 02/TNDN',
        '*Chứng từ trả tiền, từ 5 triệu phải chuyển khoản',
        '*CCCD người bán',
        'Phiếu nhập kho, biên bản giao nhận',
        'Hợp đồng (khoản lớn)',
      ],
      'Chỉ dùng bảng kê với người bán được phép không lập hóa đơn. Người bán có đăng ký kinh doanh và vượt ngưỡng doanh thu thì phải đòi hóa đơn.',
    ],
    [
      'n_hd_rui_ro',
      'Mua vào',
      'Hóa đơn của công ty bỏ trốn, hóa đơn không hợp pháp',
      'bo tron|hoa don (rui ro|bat hop phap|khong hop phap|ma)|ngung hoat dong',
      [
        ['642 / 156 / 632', '1331', 'Thuế không được khấu trừ'],
        ['811', '3331', 'Thuế phải nộp lại sau khi khai bổ sung'],
      ],
      'but_toan',
      [
        '*Thông báo của cơ quan thuế',
        '*Hồ sơ chứng minh mua thật: hợp đồng, giao nhận, vận chuyển, chuyển khoản',
        '*Tờ khai bổ sung',
        'Văn bản giải trình',
      ],
      'Xử lý ở Quản lý hóa đơn. Phần chi phí bị loại gắn nhãn KHL.',
    ],
    [
      'n_can_tru',
      'Khác',
      'Cấn trừ công nợ hai bên, ba bên',
      'can tru|bu tru cong no|doi tru cong no',
      [['331', '131', 'Bằng số thấp hơn của hai khoản']],
      'but_toan',
      ['*Biên bản đối chiếu và bù trừ công nợ có hai bên ký', '*Hợp đồng ghi cho phép bù trừ', 'Hóa đơn của cả hai chiều'],
      'Bù trừ có ghi trong hợp đồng và có biên bản được coi là thanh toán không dùng tiền mặt; phần còn lại phải chuyển khoản.',
    ],
    [
      'n_chuyen_nham',
      'Tiền',
      'Chuyển nhầm, khách trả thừa, tiền lạ vào tài khoản',
      'chuyen nham|tra thua|chuyen thua|nham tien|tien la|chua ro (noi dung|nguon)',
      [
        ['112', '3388', 'Tiền vào chưa rõ của ai'],
        ['3388', '112 / 131', 'Trả lại hoặc ghi giảm nợ khi rõ'],
        ['1388', '112', 'Mình chuyển nhầm cho người khác'],
        ['112', '1388', 'Được hoàn lại'],
      ],
      'thu_chi_ho',
      ['*Giấy báo Có, sao kê', '*Công văn, tin nhắn xác nhận chuyển nhầm', '*Ủy nhiệm chi hoàn trả'],
      '',
    ],
    [
      'n_kk_quy',
      'Tiền',
      'Kiểm quỹ thừa, thiếu tiền mặt',
      'kiem (ke )?quy|quy (thua|thieu)|(thua|thieu) quy|am quy',
      [
        ['111', '3381', 'Thừa'],
        ['1381', '111', 'Thiếu'],
        ['3381', '711', 'Không rõ của ai'],
        ['1388', '1381', 'Thủ quỹ bồi thường'],
      ],
      'but_toan',
      ['*Biên bản kiểm kê quỹ', '*Quyết định xử lý'],
      'Quỹ âm trên sổ là sai thứ tự hoặc thiếu phiếu thu. Tìm chứng từ thật, không lập hợp đồng vay cho khớp.',
    ],
    [
      'n_quy_lon',
      'Tiền',
      'Tồn quỹ tiền mặt trên sổ quá lớn',
      'ton quy (lon|nhieu|ao)|tien mat (nhieu|ao)',
      [['112', '111', 'Nộp tiền mặt thật vào ngân hàng']],
      'rut_nop',
      ['*Biên bản kiểm kê quỹ', '*Giấy nộp tiền'],
      'Tiền mặt nhiều mà vẫn vay ngân hàng thì lãi vay dễ bị hỏi. Kiểm quỹ thật để tìm khoản chi chưa ghi.',
    ],
    [
      'n_vay_nh',
      'Vốn – Vay',
      'Vay ngân hàng, thấu chi, thẻ tín dụng công ty',
      'thau chi|the tin dung|vay ngan hang|giai ngan|tra gop (xe|may)',
      [
        ['112 / 331', '34111', 'Giải ngân về tài khoản hoặc trả thẳng người bán'],
        ['642 / 156', '34111', 'Quẹt thẻ tín dụng công ty'],
        ['34111 / 34112', '112', 'Trả gốc'],
        ['6351', '112', 'Trả lãi'],
      ],
      'vay',
      ['*Hợp đồng tín dụng, khế ước nhận nợ', '*Giấy báo Nợ, giấy báo Có', '*Lịch trả nợ, sao kê thẻ', 'Hồ sơ tài sản thế chấp'],
      '',
    ],
    [
      'n_mat_coc',
      'Khác',
      'Mất tiền cọc, phạt cọc, không lấy lại cọc',
      'mat (tien )?coc|phat coc|huy (hop dong|coc)|boi thuong coc',
      [
        ['811', '244 / 331', 'Mình mất cọc'],
        ['344 / 131', '711', 'Giữ cọc của khách'],
        ['112', '244', 'Lấy lại cọc'],
      ],
      'but_toan',
      ['*Hợp đồng có điều khoản cọc', '*Biên bản thanh lý, hủy hợp đồng', '*Chứng từ tiền cọc'],
      '',
    ],
    [
      'n_ccdc_hong',
      'Tài sản',
      'Công cụ, đồ dùng hỏng, mất khi chưa phân bổ hết',
      '(cong cu|ccdc|do dung|dung cu) (hong|mat|thanh ly)|bao hong',
      [
        ['6423 / 6413 / 627', '242', 'Phần giá trị còn lại'],
        ['1388', '242', 'Người làm mất bồi thường'],
        ['112', '711', 'Bán phế liệu'],
      ],
      'but_toan',
      ['*Giấy báo hỏng, mất', '*Biên bản kiểm tra', 'Quyết định bồi thường'],
      'Sau khi ghi, sửa số tháng ở danh mục phân bổ để phần mềm không phân bổ tiếp.',
    ],
    [
      'n_muon_xe',
      'Tài sản',
      'Dùng xe, máy tính, nhà của giám đốc',
      '(muon|dung) (xe|nha|may) (cua )?(giam doc|ca nhan|nhan vien)|xe (giam doc|ca nhan)',
      [
        ['6427', '112', 'Tiền thuê (nếu thuê)'],
        ['6427', '112 / 331', 'Xăng, sửa chữa theo hợp đồng'],
      ],
      'thue_nha',
      [
        '*Hợp đồng thuê hoặc mượn tài sản',
        '*Giấy đăng ký xe, giấy tờ nhà',
        'Lịch trình xe, định mức xăng',
        '*Hóa đơn xăng, sửa chữa mang tên công ty',
      ],
      'Không ghi tài sản đứng tên cá nhân vào 211. Muốn trích khấu hao thì góp vốn hoặc bán cho công ty và sang tên.',
    ],
    [
      'n_trich_truoc',
      'Điều chỉnh cuối kỳ',
      'Chi phí của năm nay, hóa đơn sang năm mới về',
      'trich truoc|hoa don nam sau|chi phi phai tra|phan bo cuoi nam',
      [
        ['642 / 641 / 627', '335', 'Ước tính ngày 31/12'],
        ['335', '331 / 112', 'Khi có hóa đơn'],
        ['1331', '331', ''],
      ],
      'but_toan',
      ['*Hợp đồng, nghiệm thu trước 31/12', '*Bảng tính trích trước', 'Hóa đơn (bổ sung)'],
      '',
    ],
    [
      'n_luong_no',
      'Lương – Bảo hiểm',
      'Lương tháng 12 trả sang năm sau, nợ lương',
      'no luong|luong (chua tra|tra sau|thang 12)|du phong luong',
      [
        ['642 / 641 / 622', '334', 'Ghi đủ vào tháng 12'],
        ['334', '112', 'Trả năm sau'],
      ],
      'luong_ht',
      ['*Bảng lương tháng 12 đã duyệt', '*Chứng từ trả trước hạn nộp quyết toán'],
      'Đến hạn nộp quyết toán thuế mà chưa trả thì phần còn nợ không được trừ, trừ phần trích dự phòng đúng quy định.',
    ],
    [
      'n_truy_bh',
      'Lương – Bảo hiểm',
      'Truy đóng, lãi chậm đóng bảo hiểm',
      'truy (dong|thu) (bhxh|bao hiem)|lai cham dong|cham dong (bhxh|bao hiem)',
      [
        ['642 / 641', '3383 / 3384 / 3386', 'Phần công ty truy đóng'],
        ['334 / 1388', '3383 / 3384 / 3386', 'Phần người lao động'],
        ['811', '3388', 'Lãi chậm đóng'],
        ['3383 / 3388', '112', 'Nộp'],
      ],
      'but_toan',
      ['*Thông báo C12-TS', '*Bảng tính truy đóng', '*Ủy nhiệm chi'],
      'Lãi chậm đóng không được trừ: gắn nhãn PHAT.',
    ],
    [
      'n_thu_viec',
      'Lương – Bảo hiểm',
      'Thử việc, học việc, thực tập',
      'thu viec|hoc viec|thuc tap',
      [
        ['642 / 641 / 622', '334', ''],
        ['334', '3335', 'Giữ 10% khi hợp đồng thử việc riêng và trả từ 5 triệu'],
        ['334', '112', ''],
      ],
      'luong_khoan',
      ['*Hợp đồng thử việc hoặc hợp đồng lao động có ghi thử việc', '*Bảng chấm công', 'Bản cam kết 08', '*Chứng từ chi'],
      'Thử việc ghi trong hợp đồng lao động thì đóng BHXH và tính thuế như nhân viên.',
    ],
    [
      'n_no_ko_tra',
      'Khác',
      'Nợ không phải trả nữa',
      '(chu no|nha cung cap) (mat tich|giai the|xoa no|khong doi)|duoc xoa no|khong phai tra',
      [['331 / 3388', '711', '']],
      'but_toan',
      ['*Biên bản xóa nợ, giấy xác nhận chủ nợ giải thể', 'Biên bản đối chiếu công nợ cuối cùng', '*Quyết định xử lý'],
      'Là thu nhập chịu thuế TNDN.',
    ],
    [
      'n_phe_lieu',
      'Kho – Sản xuất',
      'Bán phế liệu, bao bì cũ',
      'phe lieu|ve chai|bao bi cu',
      [
        ['111 / 112 / 131', '711', 'Không phải sản phẩm chính'],
        ['111 / 112 / 131', '33311', ''],
        ['152', '154', 'Phế liệu thu hồi nhập kho'],
      ],
      'khac',
      ['*Hóa đơn bán ra', '*Biên bản cân, giao nhận', 'Phiếu thu hoặc giấy báo Có'],
      '',
    ],
    [
      'n_cho_thue_lai',
      'Bán ra',
      'Cho thuê lại mặt bằng, thu tiền nhiều tháng',
      'cho thue (lai|nha|mat bang|xe|may)|thu tien thue',
      [
        ['112', '3387', 'Thu trước nhiều tháng'],
        ['112 / 3387', '33311', 'Thuế theo hóa đơn'],
        ['3387', '5113', 'Phân bổ từng tháng'],
        ['632', '242 / 331 / 214', 'Giá vốn: tiền thuê gốc, khấu hao'],
      ],
      'nhan_truoc',
      ['*Hợp đồng cho thuê', '*Hóa đơn theo kỳ thu tiền', '*Bảng phân bổ doanh thu', 'Biên bản bàn giao'],
      '',
    ],
    [
      'n_dv_do_dang',
      'Bán ra',
      'Dịch vụ làm qua nhiều tháng, nghiệm thu một lần',
      'dich vu (do dang|nhieu thang)|chua nghiem thu|do dang',
      [
        ['154', '334 / 331 / 112', 'Gom chi phí theo hợp đồng'],
        ['131', '5113', 'Khi nghiệm thu'],
        ['131', '33311', ''],
        ['632', '154', ''],
      ],
      'ban_hang',
      ['*Hợp đồng dịch vụ', '*Biên bản nghiệm thu, thanh lý', '*Hóa đơn', 'Bảng tập hợp chi phí theo hợp đồng'],
      'Khách ứng trước để ở bên Có 131 đến khi nghiệm thu.',
    ],
    [
      'n_gtgt_tt',
      'Thuế',
      'Công ty nộp GTGT theo tỷ lệ trên doanh thu',
      'gtgt truc tiep|truc tiep tren doanh thu|ty le tren doanh thu',
      [
        ['111 / 112 / 131', '511', 'Doanh thu gồm cả thuế'],
        ['511', '3331', 'Thuế theo tỷ lệ: hàng hóa 1%, dịch vụ 5%, sản xuất và ăn uống 3%, khác 2%'],
        ['156 / 642', '112 / 331', 'Mua vào ghi cả thuế, không có 1331'],
        ['3331', '112', 'Nộp'],
      ],
      'but_toan',
      ['*Hóa đơn bán hàng', '*Tờ khai 04/GTGT', 'Hóa đơn đầu vào'],
      'Chọn cách tính trực tiếp ở Công ty và hệ thống, Cách hạch toán: phần mềm lập tờ khai 04/GTGT và tự ghi Nợ 511 / Có 3331 cuối kỳ. Thuế trên hóa đơn mua vào không được khấu trừ, tính vào giá mua.',
    ],
    [
      'n_dau_nam',
      'Kết chuyển',
      'Đầu năm: chuyển lãi lỗ năm trước, bù lỗ',
      'dau nam|chuyen lai lo|ket chuyen loi nhuan|bu lo',
      [
        ['4212', '4211', 'Năm trước lãi'],
        ['4211', '4212', 'Năm trước lỗ'],
        ['4111', '4211', 'Bù lỗ bằng vốn, khi có quyết định'],
      ],
      'but_toan',
      ['*Báo cáo tài chính năm trước', 'Quyết định xử lý lỗ, phân phối lợi nhuận'],
      '',
    ],
    [
      'n_chuyen_von',
      'Vốn – Vay',
      'Thành viên chuyển nhượng vốn cho nhau',
      'chuyen nhuong (von|phan von|co phan)|ban (phan )?von',
      [['4111', '4111', 'Đổi tên người góp, tổng vốn không đổi']],
      'but_toan',
      [
        '*Hợp đồng chuyển nhượng',
        '*Chứng từ thanh toán giữa hai bên',
        '*Sổ đăng ký thành viên đã cập nhật',
        '*Đăng ký thay đổi với cơ quan đăng ký kinh doanh',
        'Tờ khai thuế TNCN chuyển nhượng vốn',
      ],
      'Tiền mua bán do hai cá nhân trả nhau, không qua sổ công ty. Người chuyển nhượng khai thuế kể cả khi không có lãi.',
    ],
    [
      'n_tam_ngung',
      'Khác',
      'Tạm ngừng kinh doanh',
      'tam (ngung|dung) (kinh doanh|hoat dong)|ngung kinh doanh',
      [
        ['642', '112 / 331', 'Chi phí vẫn phát sinh'],
        ['811', '214', 'Khấu hao tài sản không dùng'],
      ],
      'but_toan',
      ['*Thông báo tạm ngừng, xác nhận của cơ quan đăng ký', 'Thông báo giảm lao động BHXH', '*Biên bản kiểm kê tài sản, quỹ'],
      'Gửi thông báo ít nhất 3 ngày làm việc trước. Ngừng trọn năm thì không phải nộp quyết toán năm đó; không trọn năm vẫn phải nộp.',
    ],
    [
      'n_giai_the',
      'Khác',
      'Giải thể, đóng cửa công ty',
      'giai the|dong cua (cong ty|doanh nghiep)|thanh ly cong ty',
      [
        ['112', '131', 'Thu hết nợ'],
        ['112', '711 / 511', 'Bán tài sản, hàng còn lại'],
        ['331 / 334 / 338 / 333', '112', 'Trả hết nợ, lương, thuế'],
        ['4111 / 4211', '112', 'Chia phần còn lại cho chủ'],
      ],
      'but_toan',
      [
        '*Quyết định giải thể',
        '*Biên bản kiểm kê, thanh lý tài sản',
        '*Quyết toán thuế đến ngày giải thể',
        '*Thông báo hoàn thành nghĩa vụ thuế, BHXH',
        'Đối chiếu công nợ, chấm dứt hợp đồng lao động',
        'Bàn giao sổ sách để lưu 10 năm',
      ],
      'Trả nợ theo thứ tự: lương, bảo hiểm; thuế; nợ khác; sau cùng mới chia cho chủ.',
    ],
  ];
  K.forEach(k => {
    KT.NV['x_' + k[0]] = {
      hint:
        k[4]
          .filter(s => !/^133/.test(s[0]))
          .slice(0, 3)
          .map(s => 'Nợ ' + s[0].replace(/\$/g, 'tiền') + ' / Có ' + s[1].replace(/\$/g, 'tiền'))
          .join('; ') + (k[7] ? '. ' + k[7] : ''),
      docs: k[6].map(t => ({ t: t.replace(/^\*+/, ''), r: t[0] === '*' ? 1 : 0 })),
    };
    KT.NVNAME['x_' + k[0]] = k[2];
  });
  /* vào thư viện sơ đồ: đứng trước các sơ đồ chung để gợi ý đúng hơn; mục đã có sơ đồ cũ cùng nội dung thì đứng sau */
  const mk = k => ({ grp: k[1], name: k[2], mdl: '*', kw: new RegExp(k[3]), steps: k[4], tpl: k[5], note: k[7], kind: 'x_' + k[0] });
  const LAST = /^(n_.*|do_dung|sua_chua|quang_cao|muon_tien|co_tuc|thue_nha|phat|ngoai_te|noi_bo|gui_ban|ton_that)$/;
  KT.SODO = K.filter(k => !LAST.test(k[0]))
    .map(mk)
    .concat(KT.SODO, K.filter(k => LAST.test(k[0])).map(mk));
  const RX = K.filter(
    k =>
      !/^(n_.*|phat|hoan_thue|om_dau|gui_ban|tra_gop|noi_tk|ngoai_te|co_tuc|thoi_viec|nhan_su_luong|muon_tien|thue_tc|tncn_qt|hd_dien_chinh|boi_thuong|noi_bo|thu_chi_ho|san_tmdt|ton_that|thuong|bh_cong_trinh)$/.test(
        k[0],
      ),
  ).map(k => [new RegExp('(^| )(' + k[3] + ')'), 'x_' + k[0]]);
  /* phân loại kỹ hơn cho khoản chi thẳng vào 641, 642, 627, 242, 153, 811 */
  KT.nvClassify.boc((tiep, l) => {
    const id = tiep();
    if (!l || l.tag) return id;
    const no = String(l.no || ''),
      co = String(l.co || ''),
      t = norm(l.dg);
    if (/^811/.test(no) && /^(11|333|338|331)/.test(co))
      return /ung ho|tu thien|tai tro|quyen gop/.test(t) ? 'x_tai_tro' : /phat|cham nop|truy thu/.test(t) ? 'x_phat' : id;
    if (/^3388/.test(no) && /^(11|3335)/.test(co) && /co tuc|loi nhuan|chia lai/.test(t)) return 'x_co_tuc';
    if (/^(chi_phi|mua_cp|mua_dvkhd|mua_khd)$/.test(id) && /^(64|627|242|153)/.test(no)) {
      const h = RX.find(x => x[0].test(t));
      if (h) return h[1];
    }
    if (id === 'luong_ht' && KT.vl && KT.vl.isLine(l)) return 'x_thu_lao';
    return id;
  });
  const byDg = (id, f0) => {
    if (!f0 || !f0.dg || !/^(chi_phi|mua_cp)$/.test(id)) return '';
    const t = norm(f0.dg),
      h = RX.find(x => x[0].test(t));
    return h ? h[1] : '';
  };
  KT.nvDocs.boc((tiep, id, f0) => {
    const k =
      byDg(id, f0) ||
      {
        luong_khoan: 'x_thu_lao',
        mua_dung: 'x_do_dung',
        nha_thau: 'x_qc_nn',
        thue_nha: 'x_thue_nha',
        bieu_tang: 'x_qua_tang',
        thu_chi_ho: 'x_thu_chi_ho',
        che_do_bh: 'x_om_dau',
      }[id];
    return k ? tiep(k) : tiep(id, f0);
  });
  KT.nvHint.boc((tiep, id, f0) => {
    const k = byDg(id, f0);
    return k ? KT.NV[k].hint : tiep(id, f0);
  });
  KT.NV.mua_dung = {
    hint: 'Từ 30 triệu và dùng trên 1 năm: 211. Dưới 30 triệu: giá trị nhỏ ghi 642, 641, 627; dùng nhiều kỳ ghi 242 phân bổ tối đa 36 tháng; nhập kho chưa dùng ghi 153',
    docs: [],
  };
  KT.NV.thue_nha = { hint: KT.NV.x_thue_nha.hint, docs: [] };
  KT.NV.nha_thau = { hint: KT.NV.x_qc_nn.hint, docs: [] };

  /* ---- mẫu nhập bổ sung ---- */
  const F = {
    ng: { k: 'ng', t: 'Ngày chứng từ', type: 'date', req: 1 },
    dg: { k: 'dg', t: 'Diễn giải', type: 'text', req: 1 },
    hd: { k: 'hd', t: 'Số hóa đơn', type: 'text' },
    kh: { k: 'kh', t: 'Ký hiệu HĐ', type: 'text', ph: '1C26TAA' },
    nhd: { k: 'nhd', t: 'Ngày hóa đơn', type: 'date' },
    ts: {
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
    dt: (t, r) => ({ k: 'dt', t, type: 'partner', req: r }),
    tien: t => ({ k: 'tien', t, type: 'num', req: 1 }),
    tt: {
      k: 'tt',
      t: 'Trả bằng',
      type: 'select',
      opts: [
        ['112', 'Chuyển khoản (112)'],
        ['111', 'Tiền mặt (111)'],
        ['331', 'Chưa trả (331)'],
        ['141', 'Trừ tạm ứng (141)'],
        ['3388', 'Nhân viên, giám đốc trả hộ (3388)'],
      ],
      def: '112',
    },
  };
  const BP = {
    k: 'bp',
    t: 'Bộ phận dùng',
    type: 'select',
    opts: [
      ['642', 'Quản lý (642)'],
      ['641', 'Bán hàng (641)'],
      ['627', 'Sản xuất, công trình (627)'],
    ],
    def: '642',
  };
  const has = (a, b) => (KT.acc.has(a) ? a : b);
  const nho = () => num((S().company || {}).ccdcNho) || 5e6;
  /** chọn tài khoản cho một món đồ dùng, thiết bị. Trả về {tk, why} */
  KT.chonTS = o => {
    const g = rnd(o.gia),
      n = +o.thang || 0,
      th = num(S().legal.tscdTu) || 30e6;
    if (o.kho === '1') return { k: 'kho', tk: '153', why: 'Nhập kho, chưa đem dùng. Khi xuất dùng: Nợ ' + o.bp + ' hoặc 242 / Có 153' };
    if (g >= th && n > 12)
      return {
        k: 'ts',
        tk: o.loai === 'vh' ? '2134' : o.loai === 'xe' ? '2113' : o.bp === '642' ? '2114' : '2112',
        why: 'Từ ' + f(th) + ' và dùng trên 1 năm: tài sản cố định, trích khấu hao',
      };
    if (n > 1 && g > nho())
      return { k: 'pb', tk: '242', why: 'Dưới mức tài sản cố định, dùng nhiều kỳ: chờ phân bổ ' + Math.min(36, n) + ' tháng' };
    return { k: 'cp', tk: has(o.bp + (o.loai === 'dv' ? '7' : '3'), o.bp), why: 'Giá trị nhỏ (đến ' + f(nho()) + '): ghi thẳng chi phí' };
  };
  const newCode = (arr, p) => {
    let i = arr.length + 1;
    while (arr.some(x => x.code === p + String(i).padStart(3, '0'))) i++;
    return p + String(i).padStart(3, '0');
  };
  const vat = (f0, b) => {
    const r = KT.rateOf(f0.thue);
    return r ? rnd(b * r) : 0;
  };
  const add242 = (f0, name, gia, thang, tk, ct) =>
    S().prepaids.push({ code: newCode(S().prepaids, 'CP'), name, gia, thang, tu: f0.ng, tkChiPhi: tk, ct });
  const inv = f0 => ({ ng: f0.ng, dg: f0.dg, dt: f0.dt, hd: f0.hd || '', kh: f0.kh || '', nhd: f0.nhd || '' });
  KT.TPL.push(
    {
      id: 'mua_dung',
      grp: 'Mua vào',
      name: 'Mua đồ dùng, con dấu, thiết bị (tự chọn 642, 242, 153 hay tài sản cố định)',
      pre: 'MH',
      hint: KT.NV.mua_dung.hint,
      fields: [
        F.ng,
        F.dt('Nhà cung cấp'),
        {
          k: 'loai',
          t: 'Loại',
          type: 'select',
          opts: [
            ['dd', 'Đồ dùng, con dấu, thiết bị'],
            ['dv', 'Chữ ký số, thuê bao, dịch vụ theo thời hạn'],
            ['vh', 'Phần mềm mua đứt'],
            ['xe', 'Phương tiện vận tải'],
          ],
          def: 'dd',
        },
        F.tien('Giá chưa thuế của một món'),
        { k: 'sl', t: 'Số món giống nhau', type: 'num', def: 1 },
        { k: 'thang', t: 'Dự kiến dùng (tháng)', type: 'num', req: 1, def: 12 },
        BP,
        {
          k: 'kho',
          t: 'Cách nhận',
          type: 'select',
          opts: [
            ['0', 'Đem dùng ngay'],
            ['1', 'Nhập kho, chưa dùng'],
          ],
          def: '0',
        },
        F.ts,
        F.hd,
        F.kh,
        F.nhd,
        F.tt,
        F.dg,
      ],
      build: f0 => {
        const n = Math.max(1, +f0.sl || 1),
          c = KT.chonTS(Object.assign({}, f0, { gia: f0.tien })),
          b = rnd(f0.tien) * n,
          t = vat(f0, b),
          o = [Object.assign(inv(f0), { no: c.tk, co: f0.tt, st: b, thue: f0.thue, gt: b })];
        if (t) o.push(Object.assign(inv(f0), { no: c.k === 'ts' ? '1332' : '1331', co: f0.tt, st: t, thue: f0.thue, gt: b }));
        return o;
      },
      info: f0 => {
        const c = KT.chonTS(Object.assign({}, f0, { gia: f0.tien }));
        return (
          'Chọn TK ' +
          c.tk +
          ' ' +
          KT.acc.name(c.tk) +
          '. ' +
          c.why +
          (c.k === 'pb'
            ? '. Ghi xong phần mềm tự thêm vào danh mục phân bổ'
            : c.k === 'ts'
              ? '. Ghi xong phần mềm tự thêm vào danh mục tài sản cố định'
              : '') +
          '.'
        );
      },
      after: (f0, ls) => {
        const c = KT.chonTS(Object.assign({}, f0, { gia: f0.tien })),
          n = Math.max(1, +f0.sl || 1),
          g = rnd(f0.tien),
          tk = has(f0.bp + (f0.loai === 'dv' ? '7' : '3'), f0.bp);
        if (c.k === 'pb') add242(f0, f0.dg + (n > 1 ? ' (' + n + ' món)' : ''), g * n, Math.min(36, +f0.thang), tk, ls[0].ct);
        if (c.k === 'ts')
          for (let i = 0; i < n; i++)
            S().assets.push({
              code: newCode(S().assets, 'TS'),
              name: f0.dg + (n > 1 ? ' ' + (i + 1) : ''),
              nguyenGia: g,
              thang: Math.max(1, +f0.thang),
              batDau: f0.ng,
              nhom: f0.loai === 'vh' ? '213' : c.tk,
              tkChiPhi: has(f0.bp + '4', f0.bp),
            });
      },
    },
    {
      id: 'thue_nha',
      grp: 'Mua vào',
      name: 'Thuê nhà, mặt bằng, xe của cá nhân (kèm thuế nộp thay)',
      pre: 'BN',
      fields: [
        F.ng,
        F.dt('Người cho thuê', 1),
        F.tien('Số tiền thuê theo hợp đồng, kỳ này'),
        { k: 'thang', t: 'Trả cho mấy tháng', type: 'num', def: 1, req: 1 },
        BP,
        { k: 'thue2', t: 'Thuế nộp thay chủ nhà (nếu có)', type: 'num' },
        {
          k: 'ai',
          t: 'Ai chịu thuế nộp thay',
          type: 'select',
          opts: [
            ['tru', 'Chủ nhà chịu, trừ vào tiền thuê'],
            ['cty', 'Công ty chịu thêm, theo hợp đồng'],
          ],
          def: 'tru',
        },
        Object.assign({}, F.tt, { opts: F.tt.opts.slice(0, 3) }),
        F.dg,
      ],
      build: f0 => {
        const n = +f0.thang || 1,
          t = rnd(f0.thue2 || 0),
          tk = n > 1 ? '242' : has(f0.bp + '7', f0.bp),
          tra = rnd(f0.tien) - (f0.ai === 'tru' ? t : 0);
        if (tra <= 0) throw new Error('Thuế nộp thay lớn hơn tiền thuê');
        const o = [{ ng: f0.ng, dg: f0.dg, no: tk, co: f0.tt, st: tra, dt: f0.dt }];
        if (t) o.push({ ng: f0.ng, dg: 'Thuế nộp thay người cho thuê – ' + f0.dg, no: tk, co: '3338', st: t, dt: f0.dt });
        return o;
      },
      info: f0 => (+f0.thang > 1 ? 'Trả trước ' + f0.thang + ' tháng nên ghi 242, phần mềm tự thêm vào danh mục phân bổ.' : ''),
      after: (f0, ls) => {
        if (+f0.thang > 1)
          add242(
            f0,
            f0.dg,
            ls.reduce((s, l) => s + l.st, 0),
            Math.round(+f0.thang),
            has(f0.bp + '7', f0.bp),
            ls[0].ct,
          );
      },
    },
    {
      id: 'nha_thau',
      grp: 'Mua vào',
      name: 'Mua dịch vụ nước ngoài, quảng cáo Facebook, Google (thuế nhà thầu)',
      pre: 'BN',
      fields: [
        F.ng,
        F.dt('Nhà cung cấp nước ngoài', 1),
        F.tien('Số tiền trả, quy ra đồng'),
        {
          k: 'gia',
          t: 'Giá đã gồm thuế nhà thầu chưa',
          type: 'select',
          opts: [
            ['net', 'Chưa gồm, công ty chịu thêm thuế'],
            ['gross', 'Đã gồm, giữ lại thuế khi trả'],
          ],
          def: 'net',
        },
        {
          k: 'loai',
          t: 'Mua gì',
          type: 'select',
          opts: KT.nt.LOAI.map(x => [x[0], x[1] + ': GTGT ' + x[2] + '%, TNDN ' + x[3] + '%']),
          def: 'so',
        },
        { k: 'rg', t: 'Tỷ lệ GTGT (%), để trống thì theo mục trên', type: 'text' },
        { k: 'rt', t: 'Tỷ lệ TNDN (%), để trống thì theo mục trên', type: 'text' },
        { k: 'tk', t: 'Chi phí', type: 'acc', def: '6417', req: 1 },
        Object.assign({}, F.tt, { opts: [F.tt.opts[0], F.tt.opts[2], F.tt.opts[4]] }),
        { k: 'hd', t: 'Số giấy nộp thuế GTGT nhà thầu (để khấu trừ)', type: 'text' },
        F.dg,
      ],
      build: f0 => {
        const loai = f0.loai || 'so',
          tl = KT.nt.tyLe(loai, f0.ng),
          chon = (x, m) => (x == null || x === '' ? m : KT.num(x)),
          nt = { loai, rg: chon(f0.rg, tl.rg), rt: chon(f0.rt, tl.rt), hd: f0.hdt == null ? '' : f0.hdt },
          q = KT.nt.tinh(Object.assign({ tien: rnd(f0.tien), gia: f0.gia, ngay: f0.ng }, nt)),
          v = q.v,
          cit = q.c,
          b = { ng: f0.ng, dt: f0.dt },
          o = [Object.assign({}, b, { dg: f0.dg, no: f0.tk, co: f0.tt, st: q.tra, nt })];
        if (cit) o.push(Object.assign({}, b, { dg: 'Thuế TNDN nhà thầu – ' + f0.dg, no: f0.tk, co: '3338', st: cit }));
        if (v)
          o.push(
            Object.assign({}, b, {
              dg: 'Thuế GTGT nhà thầu – ' + f0.dg,
              no: KT.tax.khauTru(f0.ng) ? '1331' : f0.tk,
              co: '3338',
              st: v,
              hd: f0.hd || '',
              gt: q.G,
            }),
          );
        return o;
      },
      info: () =>
        'Trả từ 12/3/2026, thuế TNDN tính trên doanh thu gồm cả thuế GTGT (Thông tư 20/2026); đổi cách tính ở màn Thuế nhà thầu. Từ 01/7/2026 vẫn phải nộp thay kể cả khi nhà cung cấp đã đăng ký thuế ở Việt Nam (Điều 43 Nghị định 252/2026). Trước ngày đó họ tự nộp rồi thì nhập 0. Nộp thuế: Nợ 3338 / Có 112.',
    },
    {
      id: 'bieu_tang',
      grp: 'Bán ra',
      name: 'Xuất hàng cho biếu, tặng, khuyến mại',
      pre: 'PX',
      fields: [
        F.ng,
        F.dt('Người nhận'),
        { k: 'vt', t: 'Mã hàng', type: 'item', req: 1 },
        { k: 'sl', t: 'Số lượng', type: 'num', req: 1 },
        { k: 'gtt', t: 'Giá tính thuế GTGT (0 nếu khuyến mại có đăng ký)', type: 'num' },
        F.ts,
        F.hd,
        F.kh,
        F.nhd,
        { k: 'tk', t: 'Chi phí', type: 'acc', def: '6418', req: 1 },
        F.dg,
      ],
      build: f0 => {
        const it = S().items.find(x => x.code === f0.vt),
          t = vat(f0, f0.gtt || 0),
          o = [{ ng: f0.ng, dg: f0.dg, no: f0.tk, co: (it && it.tk) || '156', vt: f0.vt, sl: f0.sl, dt: f0.dt }];
        if (t)
          o.push(
            Object.assign(inv(f0), {
              no: f0.tk,
              co: '33311',
              st: t,
              thue: f0.thue,
              gt: rnd(f0.gtt),
              dg: 'Thuế GTGT hàng biếu tặng – ' + f0.dg,
            }),
          );
        return o;
      },
    },
    {
      id: 'thu_chi_ho',
      grp: 'Thu – Chi',
      name: 'Thu hộ, chi hộ, cho mượn tiền',
      pre: 'BN',
      fields: [
        F.ng,
        F.dt('Đối tượng', 1),
        {
          k: 'loai',
          t: 'Nghiệp vụ',
          type: 'select',
          opts: [
            ['th', 'Thu hộ (Nợ tiền / Có 3388)'],
            ['tth', 'Trả tiền đã thu hộ (Nợ 3388 / Có tiền)'],
            ['ch', 'Chi hộ, cho mượn (Nợ 1388 / Có tiền)'],
            ['tch', 'Thu lại tiền chi hộ, cho mượn (Nợ tiền / Có 1388)'],
          ],
          def: 'ch',
        },
        F.tien('Số tiền'),
        Object.assign({}, F.tt, { opts: F.tt.opts.slice(0, 2) }),
        F.dg,
      ],
      build: f0 => {
        const m = { th: [f0.tt, '3388'], tth: ['3388', f0.tt], ch: ['1388', f0.tt], tch: [f0.tt, '1388'] }[f0.loai];
        return [{ ng: f0.ng, dg: f0.dg, no: m[0], co: m[1], st: f0.tien, dt: f0.dt }];
      },
    },
    {
      id: 'che_do_bh',
      grp: 'Nghĩa vụ',
      name: 'Chế độ ốm đau, thai sản do BHXH trả qua công ty',
      pre: 'BC',
      fields: [
        F.ng,
        {
          k: 'loai',
          t: 'Bước',
          type: 'select',
          opts: [
            ['nhan', '1. BHXH chuyển tiền về (Nợ 112 / Có 3383)'],
            ['pt', '2. Phải trả nhân viên (Nợ 3383 / Có 334)'],
            ['chi', '3. Chi cho nhân viên (Nợ 334 / Có 112)'],
          ],
          def: 'nhan',
        },
        F.dt('Nhân viên'),
        F.tien('Số tiền'),
        F.dg,
      ],
      build: f0 => {
        const m = { nhan: ['112', '3383'], pt: ['3383', '334'], chi: ['334', '112'] }[f0.loai];
        return [{ ng: f0.ng, dg: f0.dg, no: m[0], co: m[1], st: f0.tien, dt: f0.loai === 'nhan' ? '' : f0.dt }];
      },
    },
    {
      id: 'but_toan',
      grp: 'Khác',
      name: 'Bút toán khác (tự chọn tài khoản Nợ, Có)',
      pre: 'PK',
      hint: 'Dùng khi không có mẫu nào khớp. Xem định khoản ở Thư viện sơ đồ hạch toán',
      fields: [
        F.ng,
        { k: 'no', t: 'Tài khoản Nợ', type: 'acc', req: 1 },
        { k: 'co', t: 'Tài khoản Có', type: 'acc', req: 1 },
        F.tien('Số tiền'),
        F.dt('Đối tượng'),
        { k: 'dh', t: 'Mã đơn hàng', type: 'order' },
        F.hd,
        F.dg,
      ],
      build: f0 => {
        if (f0.no === f0.co && !/^112/.test(f0.no)) throw new Error('Tài khoản Nợ và Có giống nhau');
        return [Object.assign(inv(f0), { no: f0.no, co: f0.co, st: f0.tien, dh: f0.dh })];
      },
    },
  );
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
  /* mẫu cũ: bổ sung lựa chọn, không bỏ lựa chọn nào */
  {
    const lk = KT.tpl('luong_khoan'),
      k = lk.fields.find(x => x.k === 'ktr'),
      b0 = lk.build;
    k.opts = [
      ['auto', 'Tự khấu trừ 10% khi đạt ngưỡng'],
      ['0', 'Không khấu trừ (dưới ngưỡng)'],
      ['ck', 'Không khấu trừ: đã có cam kết 08/CK-TNCN'],
      ['yc', 'Dưới ngưỡng, người nhận yêu cầu khấu trừ 10%'],
      ['20', 'Người không cư trú: khấu trừ 20%'],
    ];
    lk.fields.splice(lk.fields.length - 1, 0, {
      k: 'chi',
      t: 'Trả tiền',
      type: 'select',
      opts: [
        ['', 'Chưa trả'],
        ['112', 'Trả luôn bằng chuyển khoản'],
        ['111', 'Trả luôn bằng tiền mặt'],
      ],
      def: '',
    });
    lk.build = f0 => {
      const v = f0.ktr,
        o = b0(Object.assign({}, f0, { ktr: v === 'auto' ? 'auto' : '0' })),
        r = v === '20' ? 0.2 : v === 'yc' ? 0.1 : 0,
        a = rnd(f0.tien);
      if (r) o.push({ ng: f0.ng, dg: 'Khấu trừ thuế TNCN ' + r * 100 + '% – ' + f0.dg, no: f0.pt, co: '3335', st: rnd(a * r), dt: f0.dt });
      o.forEach(l => {
        l.vl = v;
      });
      if (f0.chi)
        o.push({
          ng: f0.ng,
          dg: 'Trả ' + f0.dg,
          no: f0.pt,
          co: f0.chi,
          st: a - o.slice(1).reduce((s, l) => s + l.st, 0),
          dt: f0.dt,
          vl: v,
        });
      return o;
    };
    lk.after = f0 => {
      if (f0.ktr === 'ck') {
        const c = (S().ck08 = S().ck08 || {}),
          k8 = f0.dt + '|' + f0.ng.slice(0, 4);
        c[k8] = Object.assign({ ngay: f0.ng }, c[k8], { ok: 1 });
      }
    };
    const pp = KT.tpl('phan_phoi'),
      pl = pp.fields.find(x => x.k === 'loai'),
      p0 = pp.build;
    pl.opts.push(['tncn', 'Khấu trừ thuế TNCN 5% cổ tức của cá nhân (Nợ 3388 / Có 3335)']);
    pp.build = f0 => (f0.loai === 'tncn' ? [{ ng: f0.ng, dg: f0.dg, no: '3388', co: '3335', st: f0.tien, dt: f0.dt }] : p0(f0));
    const cp = KT.tpl('chi_phi');
    cp.fields.splice(1, 0, F.dt('Trả cho ai'));
    cp.fields.splice(cp.fields.length - 2, 0, Object.assign({}, F.ts, { def: '' }), F.hd, F.kh, F.nhd);
    cp.fields.find(x => x.k === 'tien').t = 'Số tiền (chưa thuế nếu có hóa đơn GTGT)';
    cp.build = f0 => {
      const t = vat(f0, f0.tien),
        o = [
          Object.assign(
            { ng: f0.ng, dg: f0.dg, no: f0.tk, co: f0.tt, st: f0.tien, dh: f0.dh },
            f0.dt ? { dt: f0.dt } : {},
            f0.hd || f0.thue ? { hd: f0.hd, kh: f0.kh, nhd: f0.nhd, thue: f0.thue, gt: f0.tien } : {},
          ),
        ];
      if (t) o.push(Object.assign(inv(f0), { no: '1331', co: f0.tt, st: t, thue: f0.thue, gt: f0.tien }));
      return o;
    };
    const nt = KT.tpl('nop_thue').fields.find(x => x.k === 'tk');
    nt.opts.push(
      ['33312', 'Thuế GTGT hàng nhập khẩu (33312)'],
      ['3333', 'Thuế nhập khẩu (3333)'],
      ['3332', 'Thuế tiêu thụ đặc biệt (3332)'],
      ['3339', 'Phí, lệ phí, tiền phạt (3339)'],
    );
  }

  /* ---- thù lao trả cá nhân ngoài ---- */
  /* người có dòng trừ bảo hiểm vào lương là người lao động, dù chưa có hồ sơ, không phải người nhận khoán */
  const coBH = KT.nho(
    () =>
      new Set(
        S()
          .journal.filter(l => l.dt && /^334/.test(l.no || '') && /^338[346]/.test(l.co || ''))
          .map(l => l.dt),
      ),
  );
  KT.vl = {
    isEmp: c => S().employees.some(e => e.code === c) || coBH().has(c),
    isLine: l => {
      if (!l || l.tag) return false;
      const no = String(l.no || ''),
        co = String(l.co || '');
      return /^(6|154|241|242)/.test(no) && (l.vl !== undefined ? /^33[14]/.test(co) : /^334/.test(co) && !!l.dt && !KT.vl.isEmp(l.dt));
    },
    /** theo người nhận trong khoảng ngày */
    rows: (from, to) => {
      const m = new Map(),
        J = S().journal,
        g = c => {
          let x = m.get(c);
          if (!x) {
            const p = S().partners.find(q => q.code === c) || {};
            m.set(
              c,
              (x = {
                code: c,
                name: p.name || c || 'Chưa ghi người nhận',
                mst: p.mst || '',
                cccd: p.cccd || '',
                tong: 0,
                thue: 0,
                n: 0,
                kt: 0,
                ls: [],
              }),
            );
          }
          return x;
        };
      J.forEach(l => {
        const d = D.parse(l.ng);
        if (!d || d < from || d > to || l.tag) return;
        if (KT.vl.isLine(l)) {
          const x = g(l.dt || '');
          x.tong += num(l.st);
          x.n++;
          x.ls.push(l);
          if (l.vl === '20') x.kct = 1;
        }
      });
      J.forEach(l => {
        const d = D.parse(l.ng);
        if (!d || d < from || d > to || l.tag || !/^3335/.test(String(l.co || '')) || !/^33[14]/.test(String(l.no || ''))) return;
        if (l.vl !== undefined || (l.dt && !KT.vl.isEmp(l.dt))) {
          const x = g(l.dt || '');
          x.thue += num(l.st);
        }
      });
      return [...m.values()];
    },
    tran: y => {
      const g = KT.hr.legalAt(y + '-12').gt;
      return g.ban * 12;
    },
    ck: (c, y) => (S().ck08 || {})[c + '|' + y] || {},
  };
  const H = KT.hr,
    pp0 = H.pitPeriod;
  H.pitPeriod = (a, b, noi, lay) => {
    const r = pp0(a, b, noi, lay),
      v = noi ? [] : KT.vl.rows(a, b); // người khoán việc tính ở trụ sở
    return {
      withheld: r.withheld + v.reduce((s, x) => s + x.thue, 0),
      income: r.income + v.reduce((s, x) => s + x.tong, 0),
      n: r.n + v.length,
    };
  };
  const q0 = H.qtt;
  H.qtt = y =>
    q0(y).concat(
      KT.vl.rows(...D.yRange(y)).map(x => ({
        vl: 1,
        e: { code: x.code, name: x.name, mst: x.mst, cccd: x.cccd, thueKieu: 'vanglai' },
        months: new Set(x.ls.map(l => D.parse(l.ng).slice(0, 7))).size,
        tong: x.tong,
        mien: 0,
        tnct: x.tong,
        bh: 0,
        gc: 0,
        tntt: x.tong,
        thue: x.thue,
        daKT: x.thue,
        chenh: 0,
      })),
    );
  const card = y => {
    const [a, b] = D.yRange(y),
      rs = KT.vl.rows(a, b),
      tr = KT.vl.tran(y);
    return (
      '<div class="card" id="vlcard"><div class="row"><h2 style="flex:1">Thù lao trả cá nhân ngoài năm ' +
      y +
      '</h2><button class="btn sm" data-a="vlnew">Ghi khoản thù lao</button></div><p class="muted small">Khoán việc, thời vụ, cộng tác viên, môi giới. Từ 01/07/2026: mỗi lần từ ' +
      f(num(S().legal.nguongKhauTruVangLai2) || 5e6) +
      ' khấu trừ 10%. Có bản cam kết 08 (chỉ có một nguồn thu nhập loại này, cả năm sau giảm trừ chưa phải nộp thuế, có mã số thuế) thì tạm chưa khấu trừ. Số ở đây đã cộng vào tờ khai 05/KK và quyết toán.</p>' +
      (rs.length
        ? '<div class="tw"><table class="t"><thead><tr><th>Người nhận</th><th>MST</th><th class="r">Số lần</th><th class="r">Tổng trả</th><th class="r">Đã khấu trừ</th><th>Cam kết 08</th><th>Lưu ý</th><th></th></tr></thead><tbody>' +
          rs
            .map(x => {
              const c = KT.vl.ck(x.code, y),
                w = [];
              if (!x.code) w.push('Dòng chưa ghi người nhận');
              if (c.ok && x.tong > tr) w.push('Vượt ' + f(tr) + ' một năm, cam kết 08 không còn phù hợp nếu không có người phụ thuộc');
              if (c.ok && !x.mst) w.push('Cam kết 08 cần có mã số thuế');
              if (!c.ok) {
                const mi = KT.vl.miss(x, y);
                if (mi.length) w.push(mi.length + ' lần đạt ngưỡng nhưng chưa khấu trừ');
              }
              return (
                '<tr><td>' +
                E(x.name) +
                '</td><td>' +
                E(x.mst) +
                '</td><td class="r">' +
                x.n +
                '</td><td class="r">' +
                f(x.tong) +
                '</td><td class="r">' +
                f(x.thue) +
                '</td><td><label class="row small" style="gap:5px;flex-wrap:nowrap"><input type="checkbox" data-c="ck08" data-k="' +
                E(x.code + '|' + y) +
                '"' +
                (c.ok ? ' checked' : '') +
                '>đã nhận</label></td><td class="small">' +
                (w.length ? '<span class="pill warn">' + w.map(E).join('</span> <span class="pill warn">') + '</span>' : '') +
                '</td><td><button class="btn sm" data-a="ck08in" data-k="' +
                E(x.code) +
                '" data-y="' +
                y +
                '">In bản cam kết</button></td></tr>'
              );
            })
            .join('') +
          '</tbody></table></div>'
        : '<div class="notice small">Chưa có khoản nào trong năm.</div>') +
      '</div>'
    );
  };
  /** các lần trả đạt ngưỡng mà không có thuế khấu trừ ở cùng chứng từ */
  KT.vl.miss = x =>
    x.ls.filter(l => {
      const d = D.parse(l.ng);
      return (
        num(l.st) >= H.vlNguong(d.slice(0, 7)) &&
        l.vl !== 'ck' &&
        !S().journal.some(
          t => /^3335/.test(String(t.co || '')) && (t.dt || '') === (l.dt || '') && ((l.ct && t.ct === l.ct) || D.parse(t.ng) === d),
        )
      );
    });
  const rt = UI.routes.tncn,
    r0 = rt.fn;
  rt.fn = function () {
    const h = r0.apply(this, arguments),
      k = UI.sub.tncn,
      y = +String(k || KT.compute().last || D.today()).slice(0, 4);
    let c = '';
    try {
      c = card(y);
    } catch (e) {
      console.error(e);
    }
    return h + c;
  };
  UI.act.vlnew = () => {
    UI.sub.lap = Object.assign({}, UI.sub.lap, { id: 'luong_khoan', last: null });
    UI.wz = null;
    UI.go('lap');
  };
  UI.chg.ck08 = el => {
    const c = (S().ck08 = S().ck08 || {});
    c[el.dataset.k] = Object.assign({}, c[el.dataset.k], { ok: el.checked ? 1 : 0, ngay: D.today() });
    KT.touch(true);
    UI.render();
  };
  KT.ck08Html = (code, y) => {
    const p = S().partners.find(x => x.code === code) || {},
      c = S().company,
      dot = n => '.'.repeat(n),
      v = (x, n) => (x ? '<b>' + E(x) + '</b>' : dot(n || 40));
    return (
      '<div style="font:14px/1.7 \'Times New Roman\',serif;color:#000;background:#fff;padding:24px"><div style="text-align:center"><b>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</b><br><b>Độc lập – Tự do – Hạnh phúc</b></div><h2 style="text-align:center;margin:18px 0 4px;font-size:19px">BẢN CAM KẾT</h2><div style="text-align:center"><i>Tạm thời chưa khấu trừ thuế thu nhập cá nhân theo tỷ lệ 10%<br>(khoản 2 Điều 50 Nghị định 253/2026/NĐ-CP; nội dung tham khảo mẫu 08/CK-TNCN)</i></div>' +
      '<p>Kính gửi: ' +
      v(c.name) +
      ', mã số thuế ' +
      v(c.mst, 20) +
      '</p><p>1. Tên tôi là: ' +
      v(p.name) +
      '<br>2. Mã số thuế, số định danh cá nhân: ' +
      v(p.mst || p.cccd) +
      '<br>3. Địa chỉ cư trú: ' +
      v(p.address, 60) +
      '<br>4. Điện thoại: ' +
      v(p.phone, 20) +
      ' &nbsp; Email: ' +
      v(p.email, 24) +
      '<br>5. Số người phụ thuộc đang được tính giảm trừ (nếu có): ' +
      dot(10) +
      '</p>' +
      '<p>Tôi cam kết trong năm ' +
      y +
      ' tôi là cá nhân cư trú, chỉ có thu nhập thuộc đối tượng khấu trừ thuế theo tỷ lệ 10%. Tôi ước tính tổng thu nhập chịu thuế trong năm không quá ' +
      dot(24) +
      ' đồng (bằng chữ: ' +
      dot(50) +
      '), sau khi trừ gia cảnh chưa đến mức phải nộp thuế thu nhập cá nhân. Giảm trừ cho bản thân cả năm là ' +
      f(KT.vl.tran(y)) +
      ' đồng.</p><p>Tôi chịu trách nhiệm trước pháp luật về nội dung đã khai./.</p><div style="text-align:right;margin-top:10px"><i>' +
      dot(16) +
      ', ngày ' +
      dot(6) +
      ' tháng ' +
      dot(6) +
      ' năm ' +
      y +
      '</i><br><b style="margin-right:50px">NGƯỜI CAM KẾT</b><br><i style="margin-right:44px">(Ký, ghi rõ họ tên)</i></div></div>'
    );
  };
  UI.act.ck08in = el => UI.preview('Bản cam kết 08', KT.ck08Html(el.dataset.k, +el.dataset.y), { name: 'cam-ket-08-' + el.dataset.k });

  /* ---- cảnh báo theo từng dòng: dùng lúc nhập và khi kiểm tra toàn bộ. Trả về [mã, mức, câu] ---- */
  const CP = /^(6(21|22|23|27|3|4)|15|21|24|811)/;
  KT.nvRule = (l, o) => {
    o = o || {};
    const r = [],
      no = String(l.no || ''),
      co = String(l.co || ''),
      v = num(l.st) || num(l.sl) * num(l.gia),
      d = D.parse(l.ng) || D.today(),
      t = norm(l.dg),
      th = num(S().legal.tndn.nguongTienMat) || 5e6,
      tm = /^111/.test(co),
      add = (c, s, m) => r.push([c, s, m]),
      ok = l.tn === 'OK',
      ts = num(S().legal.tscdTu) || 30e6;
    if (tm && !ok && v >= th && d >= '2025-07-01') {
      if (/^334/.test(no) && d >= '2025-12-15')
        add(
          'W36',
          'warn',
          'Trả lương, thù lao ' +
            f(v) +
            ' bằng tiền mặt: từng lần cho một người từ ' +
            f(th) +
            ' phải chuyển khoản mới được tính vào chi phí được trừ',
        );
      else if (o.nhap && (CP.test(no) || /^331/.test(no)))
        add(
          'W34',
          'warn',
          'Chi tiền mặt ' +
            f(v) +
            ': từ ' +
            f(th) +
            ' phải thanh toán không dùng tiền mặt mới được khấu trừ GTGT và tính chi phí được trừ. Đổi sang 112 nếu thực tế chuyển khoản',
        );
    }
    if ((/^111/.test(no) && /^34/.test(co)) || (tm && /^(34|1283)/.test(no)))
      add(
        'W39',
        'warn',
        'Vay, trả nợ vay, cho vay bằng tiền mặt: giữa các doanh nghiệp với nhau phải chuyển khoản. Vay của cá nhân cũng nên chuyển khoản để có chứng từ',
      );
    if (/^111/.test(no) && /^411/.test(co) && v >= 20e6)
      add('W39', 'info', 'Góp vốn bằng tiền mặt: thành viên là công ty phải chuyển khoản; cá nhân nên chuyển khoản để chứng minh đã góp');
    if (/^21[13]/.test(no) && /^(11|331|141|3388)/.test(co) && v > 0 && v < ts && !/dieu chinh|phi |van chuyen|lap dat/.test(t))
      add('W38', 'warn', 'Ghi tài sản cố định ' + f(v) + ' nhưng dưới ' + f(ts) + ': nên ghi 242 rồi phân bổ, hoặc 642 nếu giá trị nhỏ');
    if (
      /^(6[24]\d*3|153|242|6428|642|641)$/.test(no) &&
      /^(11|331|141|3388)/.test(co) &&
      v >= ts &&
      /(may (in|tinh|moc|phat|lanh|photo|chu|cong nghiep)|laptop|xe (o to|tai|nang|may)|o to|dieu hoa|thiet bi)/.test(t) &&
      !/thue|sua|bao (tri|duong|hiem)/.test(t)
    )
      add(
        'W38',
        'info',
        'Mua thiết bị ' + f(v) + ' ghi ' + no + ': nếu một món từ ' + f(ts) + ' và dùng trên 1 năm thì là tài sản cố định (211)',
      );
    if (/^2113/.test(no) && v > 1.6e9)
      add('W38', 'info', 'Xe trên 1,6 tỷ: phần khấu hao ứng với giá trị vượt không được trừ, trừ đơn vị kinh doanh vận tải, du lịch');
    if (o.nhap && KT.nvClassify(l) === 'x_qc_nn' && !/^133/.test(no))
      add('W40', 'info', 'Mua của nước ngoài: kiểm tra thuế nhà thầu. Dùng mẫu “Mua dịch vụ nước ngoài” để tính sẵn');
    if (
      /^3388/.test(no) &&
      /^11/.test(co) &&
      /co tuc|loi nhuan|chia lai/.test(t) &&
      !S()
        .journal.concat(o.ls || [])
        .some(x => /^3388/.test(String(x.no)) && /^3335/.test(String(x.co)) && (x.dt || '') === (l.dt || ''))
    )
      add('W41', 'info', 'Trả lợi nhuận: nếu người nhận là cá nhân thì khấu trừ TNCN 5% (Nợ 3388 / Có 3335)');
    if (/^(64|811)/.test(no) && /(^| )(phat|tien cham (nop|dong)|truy thu)( |$)/.test(t) && !/hop dong/.test(t) && !l.tn)
      add(
        'W42',
        'warn',
        'Tiền phạt, chậm nộp ' +
          f(v) +
          ' không được trừ khi tính thuế TNDN: gắn nhãn PHAT ở cột Điều chỉnh TNDN' +
          (/^64/.test(no) ? ', và nên ghi 811' : ''),
      );
    if (
      o.nhap &&
      KT.vl.isLine(l) &&
      l.vl !== 'ck' &&
      v >= H.vlNguong(d.slice(0, 7)) &&
      !KT.vl.ck(l.dt, d.slice(0, 4)).ok &&
      !(o.ls || []).some(x => /^3335/.test(String(x.co)))
    )
      add('W37', 'warn', 'Trả cá nhân ngoài ' + f(v) + ' chưa khấu trừ 10% thuế TNCN và chưa có cam kết 08');
    if (o.nhap && KT.vl.isLine(l) && l.vl === 'ck' && l.dt) {
      const y = d.slice(0, 4),
        a = KT.vl.rows(y + '-01-01', y + '-12-31').find(x => x.code === l.dt),
        s = v + (a ? a.tong : 0);
      if (s > KT.vl.tran(+y))
        add(
          'W37',
          'warn',
          'Tổng trả người này trong năm ' +
            f(s) +
            ', vượt giảm trừ bản thân ' +
            f(KT.vl.tran(+y)) +
            ': cam kết 08 có thể không còn phù hợp',
        );
    }
    return r;
  };
  /** cảnh báo lúc nhập: gồm cả tiền mặt nhiều lần trong ngày cho một người bán */
  KT.nvWarn = (ls, tpl, f0) => {
    const out = [];
    ls.forEach(l => KT.nvRule(l, { nhap: 1, ls }).forEach(x => out.push(x[2])));
    const th = num(S().legal.tndn.nguongTienMat) || 5e6,
      c = ls.filter(l => /^111/.test(String(l.co)) && (CP.test(String(l.no)) || /^(133|331)/.test(String(l.no)))),
      s = c.reduce((a, l) => a + (num(l.st) || num(l.sl) * num(l.gia)), 0),
      p = c.length && (c[0].dt || ''),
      d = c.length && D.parse(c[0].ng);
    if (s >= th && !c.some(l => num(l.st) >= th))
      out.push('Tổng chứng từ trả tiền mặt ' + f(s) + ', từ ' + f(th) + ' phải thanh toán không dùng tiền mặt');
    else if (p && s < th) {
      const had = S()
        .journal.filter(
          l => !l.tag && l.dt === p && D.parse(l.ng) === d && /^111/.test(String(l.co)) && !/^(334|141|338)/.test(String(l.no)),
        )
        .reduce((a, l) => a + num(l.st), 0);
      if (had && had + s >= th)
        out.push(
          'Cùng ngày đã trả tiền mặt cho người này ' + f(had) + ', cộng lần này ' + f(had + s) + ': vượt ngưỡng ' + f(th) + ' trong ngày',
        );
    }
    return [...new Set(out)];
  };
  KT.extraChecks.push((L, add) => {
    S().journal.forEach(l => {
      if (l.tag) return;
      KT.nvRule(l).forEach(x => add(x[1], x[0], x[2], l));
    });
    const ys = new Set(
      S()
        .journal.map(l => (D.parse(l.ng) || '').slice(0, 4))
        .filter(Boolean),
    );
    ys.forEach(y => {
      const a = y + '-01-01',
        b = y + '-12-31';
      KT.vl.rows(a, b).forEach(x => {
        if (!KT.vl.ck(x.code, y).ok)
          KT.vl
            .miss(x)
            .forEach(l =>
              add('warn', 'W37', 'Trả ' + x.name + ' ' + f(num(l.st)) + ' chưa khấu trừ 10% thuế TNCN và chưa có cam kết 08', l),
            );
      });
      const pl = S()
        .journal.filter(
          l =>
            !l.tag &&
            (D.parse(l.ng) || '').slice(0, 4) === y &&
            /^6/.test(String(l.no)) &&
            l.tn !== 'PLVUOT' &&
            KT.nvClassify(l) === 'x_phuc_loi',
        )
        .reduce((s, l) => s + num(l.st), 0);
      if (pl) {
        let q = 0;
        L.lines.forEach(l => {
          if (l.date >= a && l.date <= b && /^(6|154|241)/.test(l.no) && /^334/.test(l.co)) q += l.amt;
        });
        if (pl > q / 12)
          add(
            'info',
            'W43',
            'Chi phúc lợi năm ' +
              y +
              ' là ' +
              f(pl) +
              ', vượt 1 tháng lương bình quân ' +
              f(q / 12) +
              ' (tính theo số lương đã ghi sổ, chia 12). Cuối năm gắn nhãn PLVUOT cho phần vượt',
          );
      }
    });
  });
  /* tiền mặt trả lương, trả người bán: đưa vào điều chỉnh tăng khi quyết toán */
  KT.cashNgoai = y => {
    const [a, b] = D.yRange(y),
      th = num(S().legal.tndn.nguongTienMat) || 5e6;
    let l1 = 0,
      l2 = 0;
    S().journal.forEach(l => {
      const d = D.parse(l.ng);
      if (!d || d < a || d > b || l.tag || l.tn === 'OK' || !/^111/.test(String(l.co)) || num(l.st) < th) return;
      if (/^334/.test(String(l.no)) && d >= '2025-12-15') l1 += num(l.st);
      else if (/^331/.test(String(l.no))) l2 += num(l.st);
    });
    return { luong: l1, ncc: l2 };
  };
  const rn = UI.routes.tndn,
    n0 = rn.fn;
  rn.fn = function () {
    const h = n0.apply(this, arguments),
      y = +UI.sub.tndn || +(KT.compute().last || D.today()).slice(0, 4),
      c = KT.cashNgoai(y),
      s = c.luong + c.ncc;
    if (!s) return h;
    const cu = num((S().filings['tndn:' + y] || {}).B7);
    const b =
        '<div class="notice warn">Trong năm có trả tiền mặt từ 5 triệu mỗi lần: lương, thù lao <b>' +
        f(c.luong) +
        '</b>, người bán <b>' +
        f(c.ncc) +
        '</b>. Các khoản này chưa tự cộng vào chi phí không được trừ. Xem lại rồi nhập phần chi phí tương ứng vào chỉ tiêu B7' +
        (cu ? ' (đang ghi ' + f(cu) + ')' : '') +
        '.</div>',
      i = h.indexOf('<div class="grid');
    return i < 0 ? b + h : h.slice(0, i) + b + h.slice(i);
  };
  /** cặp tài khoản có trong một sơ đồ khớp diễn giải: định khoản hợp lệ, không nhắc */
  const hop = (x, a) =>
    x
      .split(/ [\/+] /)
      .some(y => (y === '$' ? /^11/.test(a) : y === '@' ? /^(11|131|331)/.test(a) : a.startsWith(y.replace(/x$/, '').slice(0, 3))));
  KT.sodoHop = l => {
    const no = String(l.no || ''),
      co = String(l.co || '');
    return KT.sodoFind(norm(l.dg)).some(s => s.steps.some(x => hop(x[0], no) && hop(x[1], co)));
  };
  /* ghi một dòng của sơ đồ */
  UI.act.sodoghi = el => {
    const sd = KT.SODO.find(x => x.name === el.dataset.n),
      s = sd && sd.steps[+el.dataset.i];
    if (!s) return;
    const a = x => {
      const y = x.split(' / ')[0].split(' + ')[0].trim();
      return y === '$' ? '112' : y === '@' ? '331' : y.replace(/x$/, '');
    };
    UI.sub.lap = Object.assign({}, UI.sub.lap, { id: 'but_toan', last: null });
    UI.wz = null;
    UI.go('lap');
    UI.wz.f.no = a(s[0]);
    UI.wz.f.co = a(s[1]);
    UI.wz.f.dg = sd.name;
    UI.lapMount();
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
