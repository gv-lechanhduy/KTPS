// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== GIAO DIỆN: PHÂN HỆ, QUY TRÌNH, CÁCH LÀM TỪNG MÀN HÌNH · tên dùng riêng có đuôi 24 =====
   Chỉ sắp xếp lại lối vào và cách trình bày, không thay chức năng nào.
   Mục trong phân hệ: 'r:' màn hình, 't:' mẫu chứng từ, 's:' sổ quản lý. Mọi mục đều có ở "Tất cả chức năng". */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    E = KT.esc,
    $ = UI.$,
    S = () => KT.S,
    f = KT.f,
    nz = KT.imp.norm;
  const ls = (k, v) => {
    try {
      if (v === undefined) return localStorage.getItem(k);
      localStorage.setItem(k, v);
    } catch (e) {}
    return null;
  };
  const svg = p =>
    '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
    p +
    '"/></svg>';

  /* ---------- phân hệ: [mã, tên, biểu tượng, quy trình, các nhóm mục] ---------- */
  const PH = [
    [
      'dash',
      'Hằng ngày',
      'M3 11l9-7 9 7v9H3zM10 20v-5h4v5',
      null,
      [
        ['Nhập', ['r:dash', 'r:lap', 'r:nhap', 'r:nn', 'r:ps']],
        ['Kiểm tra', ['r:ctu', 'r:chk', 'r:lich']],
        ['Cuối kỳ', ['r:chot34', 'r:tudong', 'r:in', 'r:khoaso']],
      ],
    ],
    [
      'tien',
      'Tiền',
      'M3 7h18v11H3zM3 10h18M7 15h3',
      [
        ['Thu tiền', 't:thu_kh'],
        ['Chi tiền', 't:chi_ncc'],
        ['Nhập sổ phụ', 'r:nhap'],
        ['Đối chiếu ngân hàng', 'r:xcheck'],
        ['Xem sổ quỹ', 's:quy'],
      ],
      [
        ['Thu, chi', ['t:thu_kh', 't:chi_ncc', 't:chi_phi', 't:rut_nop', 't:tam_ung', 't:kh_ung', 't:lai_nh', 't:thu_chi_ho']],
        ['Vay, góp vốn, đầu tư', ['t:vay', 't:gop_von', 't:dau_tu', 't:thu_nhap_tc']],
        ['Nhập và đối chiếu', ['r:nhap', 'r:xcheck', 's:kiemke']],
        ['Sổ', ['s:quy', 's:nh', 's:tamung', 's:coc', 's:khac', 's:vay']],
      ],
    ],
    [
      'mua',
      'Mua hàng',
      'M3 4h2l2.5 11h11L21 7H6M9 20h.01M17 20h.01',
      [
        ['Khai nhà cung cấp', 'r:dm_dt'],
        ['Ghi hóa đơn mua', 't:mua_hang'],
        ['Trả tiền', 't:chi_ncc'],
        ['Đối chiếu công nợ', 'r:kh'],
        ['Xem sổ công nợ', 's:ptra'],
      ],
      [
        [
          'Ghi mua',
          [
            't:mua_hang',
            't:mua_cp',
            'r:nn',
            't:mua_dung',
            't:mua_tscd',
            't:thue_nha',
            't:nha_thau',
            't:nhap_khau',
            't:hang_ve',
            't:tra_hang_mua',
          ],
        ],
        ['Trả tiền', ['t:chi_ncc', 't:chi_phi']],
        ['Hóa đơn, công nợ', ['r:hoadon', 'r:kh', 's:ptra', 's:hopdong']],
        ['Danh mục', ['r:dm_dt', 'r:dm_vt']],
      ],
    ],
    [
      'ban',
      'Bán hàng',
      'M4 10l1-6h14l1 6M4 10v10h16V10M4 10h16M9 20v-6h6v6',
      [
        ['Khai khách hàng', 'r:dm_dt'],
        ['Ghi hóa đơn bán', 't:ban_hang'],
        ['Thu tiền', 't:thu_kh'],
        ['Đối chiếu công nợ', 'r:kh'],
        ['Xem sổ bán hàng', 's:banhang'],
      ],
      [
        ['Ghi bán', ['t:ban_hang', 'r:nn', 'r:maytt', 't:giam_tru_dt', 't:bieu_tang', 't:nhan_truoc']],
        ['Thu tiền', ['t:thu_kh', 't:kh_ung', 't:ck_tt']],
        ['Hóa đơn, công nợ', ['r:hoadon', 'r:kh', 's:pthu', 's:banhang', 'r:don', 's:donhang', 's:baohanh']],
        ['Danh mục', ['r:dm_dt', 'r:dm_dh']],
      ],
    ],
    [
      'kho',
      'Kho',
      'M3 9l9-5 9 5v11H3zM8 20v-7h8v7M8 16h8',
      [
        ['Khai mặt hàng', 'r:dm_vt'],
        ['Nhập kho', 't:mua_hang'],
        ['Xuất kho', 't:xuat_sx'],
        ['Kiểm kê', 't:kiem_ke'],
        ['Xem nhập xuất tồn', 's:kho'],
      ],
      [
        ['Nhập, xuất', ['t:mua_hang', 't:nhap_tp', 't:hang_ve', 't:xuat_sx', 't:xuat_ccdc', 't:bieu_tang', 't:kiem_ke']],
        ['Sổ', ['s:kho', 's:thekho', 'r:dinhmuc', 'r:don', 's:donhang']],
        ['Danh mục', ['r:dm_vt', 'r:dm_dh']],
      ],
    ],
    [
      'ts',
      'Tài sản',
      'M4 20V8l8-4 8 4v12M9 20v-5h6v5M8 10h.01M12 10h.01M16 10h.01',
      [
        ['Ghi mua tài sản', 't:mua_tscd'],
        ['Khai thời gian dùng', 'r:dm_ts'],
        ['Khấu hao, phân bổ', 'r:tudong'],
        ['Bàn giao', 's:bangiao'],
        ['Xem sổ tài sản', 's:tscd'],
      ],
      [
        ['Tăng, giảm', ['t:mua_tscd', 't:mua_dung', 't:xuat_ccdc', 't:thanh_ly']],
        ['Khai báo, tính', ['r:dm_ts', 'r:tudong']],
        ['Sổ', ['s:tscd', 's:ccdc', 's:bangiao', 's:xe']],
      ],
    ],
    [
      'luong',
      'Lương',
      'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.5-4 3-6 6.5-6s6 2 6.5 6M17 11a3 3 0 0 0 0-6M18 14c2 .6 3.2 2.600 3.500 6',
      [
        ['Khai nhân viên', 'r:dm_nv'],
        ['Lập bảng lương', 'r:luong'],
        ['Trả lương', 't:tra_luong'],
        ['Nộp bảo hiểm', 't:nop_bh'],
        ['Khai thuế TNCN', 'r:tncn'],
      ],
      [
        ['Hằng tháng', ['r:luong', 'r:bhxh', 'r:chungtuluong', 't:luong_ht', 't:tra_luong', 't:nop_bh', 'r:tncn']],
        ['Khoán, chế độ', ['t:luong_khoan', 't:che_do_bh']],
        ['Khai báo', ['r:dm_nv', 'r:bangmuc', 'r:thangluong', 'r:phanloai']],
        ['Sổ', ['r:solaodong', 's:luong', 's:thulao', 's:tainan', 's:pccc']],
      ],
    ],
    [
      'thue',
      'Thuế',
      'M6 3h9l4 4v14H6zM9.500 17l5-6M10 11.500h.01M14.500 16.500h.01',
      [
        ['Kiểm hóa đơn', 'r:hoadon'],
        ['So bảng kê thuế', 'r:xcheck'],
        ['Lập tờ khai', 'r:gtgt'],
        ['Nộp thuế', 't:nop_thue'],
        ['Theo dõi hạn nộp', 'r:lich'],
      ],
      [
        ['Tờ khai', ['r:gtgt', 'r:hoanthue', 'r:tndn', 'r:gdlk', 'r:tncn', 'r:nhathau', 'r:khbs', 'r:diadiem', 'r:thuehk', 'r:monbai']],
        ['Hóa đơn', ['r:hoadon', 'r:xcheck']],
        ['Hạn và nộp', ['r:lich', 'r:nghiavu', 't:nop_thue', 't:nha_thau']],
        ['Sổ', ['s:thue', 's:nophs']],
      ],
    ],
    [
      'th',
      'Tổng hợp',
      'M4 7h11M4 12h8M4 17h6M15 15l2.500 2.500L22 12',
      [
        ['Bút toán cuối kỳ', 'r:tudong'],
        ['Kiểm tra dữ liệu', 'r:chk'],
        ['Đối chiếu số liệu', 'r:doichieu'],
        ['Xem báo cáo', 'r:bctc'],
        ['Khóa sổ', 'r:khoaso'],
      ],
      [
        ['Bút toán', ['r:ps', 'r:tudong', 'r:don', 't:but_toan', 'r:sodo']],
        ['Kiểm tra, khóa sổ', ['r:chot34', 'r:chk', 'r:doichieu', 'r:khoaso']],
        ['Nghiệp vụ khác', ['t:khac', 't:du_phong', 't:phan_phoi', 't:thu_nhap_tc', 't:dau_tu', 't:dau_ky']],
        ['Số dư đầu, sổ chung', ['r:dm_dk', 's:nkc', 's:sc']],
      ],
    ],
    [
      'bc',
      'Báo cáo',
      'M4 20V10M10 20V4M16 20v-8M21 20H3',
      [
        ['Chọn kỳ, xem sổ', 'r:sach'],
        ['Báo cáo tài chính', 'r:bctc'],
        ['So sánh các kỳ', 'r:bcky'],
        ['Soát hồ sơ', 'r:luat'],
        ['In, tải Excel', 'r:in'],
      ],
      [
        ['Sổ, báo cáo', ['r:sach', 'r:bctc', 'r:bcky', 's:chiphi']],
        ['Sổ theo dõi', ['r:soql', 'r:ctu']],
        ['In và lưu trữ', ['r:in', 'r:mauct', 'r:luat']],
      ],
    ],
    [
      'dm',
      'Danh mục',
      'M4 6h.01M4 12h.01M4 18h.01M8 6h12M8 12h12M8 18h12',
      [
        ['Khách, nhà cung cấp', 'r:dm_dt'],
        ['Hàng hóa', 'r:dm_vt'],
        ['Nhân viên', 'r:dm_nv'],
        ['Tài sản', 'r:dm_ts'],
        ['Số dư đầu kỳ', 'r:dm_dk'],
      ],
      [
        ['Đối tượng, hàng hóa', ['r:dm_dt', 'r:kh', 'r:dm_vt', 'r:dm_dh']],
        ['Người, tài sản', ['r:dm_nv', 'r:dm_ts', 'r:dm_tl']],
        ['Tài khoản, số dư', ['r:dm_tk', 'r:dm_dk']],
        ['Khác', ['r:quyuoc', 'r:dm']],
      ],
    ],
    [
      'tl',
      'Thiết lập',
      'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
      [
        ['Khai ban đầu', 'r:khai'],
        ['Khai công ty', 'r:ht'],
        ['Góp vốn', 'r:vongop'],
        ['Khai danh mục', 'r:dm'],
        ['Nhập số dư đầu', 'r:dm_dk'],
        ['Đọc hướng dẫn', 'r:huongdan'],
      ],
      [
        ['Công ty', ['r:khai', 'r:ht', 'r:vongop', 't:gop_von', 's:thanhvien']],
        ['Hồ sơ công ty', ['s:giayto', 's:congvan', 's:muonhs']],
        ['Trợ giúp', ['r:huongdan', 'r:viettat', 'r:thietke']],
      ],
    ],
  ];
  KT.PH = PH;
  /* ---------- mỗi màn hình: dùng để làm gì, làm theo mấy bước ---------- */
  const HD = {
    dash: [
      'Việc cần làm, hạn nộp và tình hình công ty',
      ['Xem ô màu đỏ, vàng trước', 'Bấm loại chứng từ cần ghi', 'Cuối ngày bấm ô sao lưu ở thanh trên'],
    ],
    lap: [
      'Ghi từng chứng từ, phần mềm tự định khoản',
      ['Chọn loại chứng từ bên trái', 'Điền ô có dấu *, xem bút toán bên phải', 'Bấm Ghi sổ hoặc Ctrl+S'],
    ],
    nhap: ['Đưa cả bảng sổ phụ, sao kê, Excel vào một lần', ['Dán bảng hoặc mở file', 'Soát tài khoản từng dòng', 'Bấm Ghi vào sổ']],
    maytt: [
      'Quán ăn, cửa hàng: ghi gộp theo ngày từ bảng kê máy tính tiền',
      ['Đưa file bảng kê hóa đơn vào', 'Xác nhận cách khách trả, cửa hàng', 'Xem điều cần xem rồi bấm Ghi sổ'],
    ],
    nn: [
      'Hóa đơn nhiều dòng hàng, có kho và thuế GTGT',
      ['Chọn Bán, Mua, Thu hay Trả', 'Chọn khách, nhập từng mặt hàng', 'Xem bút toán rồi ghi'],
    ],
    ps: [
      'Bảng toàn bộ bút toán, sửa thẳng từng ô',
      ['Lọc tháng hoặc gõ từ cần tìm', 'Bấm vào ô để sửa, Tab sang ô kế', 'Bấm cột Chứng từ để xem cần giấy gì, đánh dấu đã có'],
    ],
    dm_dk: ['Số dư ngày trước khi bắt đầu ghi sổ', ['Lấy bảng cân đối kỳ trước', 'Bấm Thêm dòng ở từng nhóm', 'Tổng Nợ phải bằng tổng Có']],
    xcheck: [
      'So hóa đơn cơ quan thuế và sao kê với sổ',
      ['Tải bảng kê từ trang thuế hoặc ngân hàng', 'Chọn file để so', 'Sửa dòng thiếu, lệch'],
    ],
    tudong: [
      'Khấu hao, lương, thuế, kết chuyển cuối kỳ',
      ['Chọn tháng ở thanh trên', 'Bấm chạy tuần tự hoặc xem trước từng bút toán', 'Sang Kiểm tra dữ liệu'],
    ],
    sodo: [
      'Tra định khoản mẫu của từng nghiệp vụ',
      ['Gõ tên nghiệp vụ hoặc số tài khoản', 'Mở sơ đồ xem Nợ, Có, chứng từ', 'Bấm Nhập theo sơ đồ này'],
    ],
    dinhmuc: [
      'Định mức nguyên liệu, giá thành từng thành phẩm, chỗ dùng vượt',
      ['Đưa bảng định mức vào một lần', 'Lập phiếu xuất theo món bán hoặc thành phẩm nhập', 'Xem giá thành, chỗ vượt định mức'],
    ],
    don: [
      'Chi phí 621, 622, 627, 154, 632 của từng đơn hàng, công trình',
      ['Gắn đơn cho các dòng chưa rõ', 'Bấm số tiền để xem từng dòng sổ', 'Xong đơn thì ghi ngày hoàn thành'],
    ],
    chk: [
      'Phần mềm chỉ ra lỗi và đề xuất cách sửa',
      ['Xem tab Lỗi trước, rồi Cảnh báo', 'Đọc đề xuất, bấm Chấp nhận hoặc sửa', 'Làm sai thì bấm Hoàn tác'],
    ],
    doichieu: ['Kiểm các sổ và báo cáo có khớp nhau', ['Chọn kỳ', 'Tìm dòng Lệch', 'Làm theo cách xử lý ghi ở dòng đó']],
    chot34: [
      'Soát thiếu, sai, trích thuế phí, giấy tờ rồi khóa sổ tháng',
      [
        'Chọn tháng, làm lần lượt sáu bước, bước nào xong có dấu tích',
        'Khoản thuế, phí có dấu hiệu phát sinh thì xác nhận có hay không',
        'Xong hết thì bấm Chốt tháng',
      ],
    ],
    khoaso: [
      'Chốt số liệu, chuyển số dư sang kỳ sau',
      ['Sửa hết lỗi, chạy bút toán cuối kỳ', 'Bấm Chốt ở tháng cần khóa', 'Cuối năm bấm Đóng sổ năm'],
    ],
    ctu: ['Mọi chứng từ, giấy tờ đã có, còn thiếu', ['Chọn loại chứng từ hoặc bộ lọc', 'Bấm số chứng từ để xem', 'Tích giấy tờ đã có']],
    soql: ['Các sổ theo dõi công nợ, tài sản, hồ sơ', ['Chọn sổ bên trái', 'Sổ có số liệu tự cập nhật', 'Sổ ghi tay thì bấm thêm dòng']],
    hoadon: [
      'Tình trạng hóa đơn mua vào, bán ra',
      ['Chọn Bán ra hay Mua vào', 'Xem hóa đơn thiếu số, sai sót', 'Bấm Xử lý ở dòng cần sửa'],
    ],
    mauct: ['In phiếu thu, chi, nhập, xuất theo mẫu', ['Chọn kỳ và loại phiếu', 'Tích tờ cần in, không tích thì in cả kỳ', 'Bấm In']],
    luat: ['Soát hồ sơ, sổ sách còn thiếu theo quy định', ['Chọn kỳ', 'Xem mục chưa đạt', 'Bấm vào mục để bổ sung']],
    sach: ['Sổ cái, nhật ký, sổ quỹ, công nợ, kho', ['Chọn kỳ ở thanh trên', 'Chọn loại sổ, tài khoản', 'In hoặc xuất Excel']],
    bctc: ['Báo cáo tình hình tài chính, kết quả, lưu chuyển tiền', ['Chọn năm', 'Xem dòng báo cân hay lệch', 'In hoặc xuất Excel']],
    bcky: ['So số liệu các tháng, quý, năm với nhau', ['Chọn loại kỳ', 'Xem cột tăng, giảm', 'Xuất Excel nếu cần gửi']],
    in: [
      'In, tải Excel nhiều sổ và báo cáo một lần',
      ['Chọn kỳ ở thanh trên', 'Sổ có số liệu đã chọn sẵn, bỏ mục không cần', 'Bấm In hoặc tải Excel'],
    ],
    diadiem: [
      'Chi nhánh, văn phòng, cửa hàng, nhà xưởng và thuế của từng nơi',
      [
        'Chọn tỉnh của trụ sở, thêm từng địa điểm',
        'Gắn mã địa điểm cho chứng từ, đơn hàng, nhân viên',
        'Xem phần chia thuế, in tờ khai từng nơi',
      ],
    ],
    gdlk: [
      'Bên liên kết, miễn trừ, lãi vay được trừ, Phụ lục I',
      ['Đánh dấu bên liên kết', 'Soát giao dịch đọc từ sổ, sửa giá độc lập nếu cần', 'In Phụ lục I nộp cùng quyết toán'],
    ],
    hoanthue: [
      'Số thuế GTGT được hoàn, điều kiện, Phụ lục 01-8/GTGT',
      ['Chọn trường hợp và kỳ hoàn', 'Sửa các hóa đơn chưa đủ điều kiện', 'Ghi vào chỉ tiêu [42] rồi in phụ lục'],
    ],
    nhathau: [
      'Khấu trừ, nộp thay thuế khi trả tiền ra nước ngoài',
      ['Chọn tháng', 'Bấm “Xem và ghi thuế” ở từng khoản trả', 'In tờ khai 01/NTNN, nộp trước hạn'],
    ],
    khbs: [
      'Tờ khai đã nộp mà sai: tính chênh lệch, tiền chậm nộp, in 01/KHBS',
      ['Chọn tờ khai báo lệch', 'Xem số đã nộp, số đúng và ghi lý do', 'In 01/KHBS, 01-1/KHBS và tờ khai đã sửa'],
    ],
    gtgt: ['Tờ khai thuế GTGT', ['Chọn kỳ', 'Xem các dòng kiểm tra trước khi nộp', 'In, hoặc điền số vào XML của HTKK']],
    tndn: ['Quyết toán 03/TNDN', ['Chọn năm', 'Soát chi phí không được trừ', 'In tờ khai, nộp qua HTKK']],
    tncn: ['Tờ khai 05/KK, quyết toán 05/QTT', ['Chọn kỳ', 'Đối chiếu số thuế với bảng lương', 'In, nộp trước hạn']],
    thuehk: ['Thuế GTGT, TNCN của hộ kinh doanh', ['Ghi đủ doanh thu trong năm', 'Xem số thuế theo nhóm ngành', 'In bảng tính để khai']],
    monbai: ['Tra lại lệ phí môn bài các năm trước', ['Chọn năm', 'Xem mức nộp', 'In nếu cần']],
    lich: ['Hạn khai, nộp thuế và bảo hiểm', ['Xem dòng quá hạn trước', 'Bấm Mở để lập tờ khai', 'Tích xong khi đã nộp']],
    nghiavu: ['Việc phải làm với thuế, bảo hiểm, lao động', ['Chọn kỳ', 'Xem mục chưa làm', 'In mẫu và nộp']],
    luong: ['Tính lương, bảo hiểm, thuế TNCN từng người', ['Chọn tháng', 'Nhập ngày công, thưởng, tạm ứng', 'Bấm Sinh bút toán lương']],
    bhxh: ['Số tiền đóng bảo hiểm từng người', ['Chọn tháng', 'Soát mức đóng', 'In D02-LT, nộp tiền đúng hạn']],
    chungtuluong: ['Bảng thanh toán, phiếu lương, quyết định', ['Chọn tháng', 'Chọn loại chứng từ', 'In, ký, lưu']],
    solaodong: [
      'Hồ sơ và quá trình làm việc của từng người',
      ['Chọn nhân viên', 'Bổ sung hợp đồng, nâng lương, nghỉ phép', 'In khi có kiểm tra'],
    ],
    bangmuc: ['Mức lương theo chức danh', ['Thêm chức danh', 'Nhập mức lương', 'In ban hành']],
    thangluong: ['Thang lương của công ty', ['Nhập bậc, hệ số', 'So với lương tối thiểu vùng', 'In ban hành']],
    dm_tl: ['Danh mục thang, bậc lương', ['Bấm Thêm', 'Nhập bậc và mức', 'Gán cho nhân viên']],
    phanloai: [
      'Khoản nào đóng bảo hiểm, khoản nào chịu thuế',
      ['Tìm khoản thu nhập', 'Xem hai cột BH, thuế', 'Đổi nếu công ty có quy chế riêng'],
    ],
    dm_dt: ['Khách hàng, nhà cung cấp, chủ sở hữu', ['Bấm Thêm', 'Nhập tên, mã số thuế', 'Dùng mã này khi ghi chứng từ']],
    kh: ['Ai còn nợ, nợ bao nhiêu', ['Chọn Phải thu hay Phải trả', 'Bấm tên để xem chi tiết', 'In biên bản đối chiếu']],
    dm_vt: ['Hàng hóa, nguyên liệu, công cụ', ['Bấm Thêm', 'Nhập tên, đơn vị tính, tài khoản kho', 'Dùng mã này khi nhập, xuất']],
    dm_dh: ['Đơn hàng, công trình để tính lãi lỗ riêng', ['Bấm Thêm', 'Nhập tên, giá trị', 'Chọn mã này khi ghi chi phí']],
    dm_nv: ['Nhân viên và mức lương', ['Bấm Thêm', 'Nhập hợp đồng, lương, người phụ thuộc', 'Sang Bảng lương']],
    dm_ts: ['Tài sản cố định, chi phí phân bổ dần', ['Bấm Thêm', 'Nhập nguyên giá, số tháng', 'Phần mềm tự khấu hao, phân bổ']],
    dm_tk: ['Các tài khoản đang dùng', ['Tìm số tài khoản', 'Thêm tài khoản chi tiết nếu cần', 'Không xóa tài khoản đã có số liệu']],
    dm: ['Mọi danh mục trong một chỗ', ['Chọn danh mục', 'Thêm hoặc sửa dòng', 'Xuất Excel nếu cần']],
    quyuoc: ['Cách đặt mã thống nhất', ['Xem mẫu mã', 'Đặt theo cùng một kiểu', 'Không đổi mã đã dùng']],
    ht: [
      'Thông tin công ty, chế độ kế toán, khóa sổ, sao lưu',
      ['Điền hồ sơ doanh nghiệp', 'Chọn chế độ kế toán, cách tính giá', 'Sao lưu định kỳ'],
    ],
    khai: [
      'Công ty, nhân sự, công nợ, tài sản, số dư đầu kỳ',
      ['Khai theo từng bước, gõ tới đâu lưu tới đó', 'Đã có Sổ PS thì bấm lấy vào, không gõ lại', 'Bước cuối soát chỗ khai hai lần'],
    ],
    vongop: ['Vốn cam kết và vốn đã góp', ['Nhập vốn điều lệ, thành viên', 'Ghi chứng từ khi góp', 'Theo dõi hạn 90 ngày']],
    huongdan: [
      'Cách dùng phần mềm từ đầu',
      ['Đọc phần trả lời ngắn', 'Làm theo quy trình hằng ngày', 'Cuối tháng làm theo quy trình tháng'],
    ],
    viettat: ['Nghĩa các chữ viết tắt', ['Tìm chữ viết tắt', 'Đọc nghĩa ở cột bên', 'Quay lại màn hình đang làm']],
    thietke: ['Số liệu chạy từ đâu đến đâu', ['Xem sơ đồ từ trái sang phải', 'Tìm sổ cần hiểu', 'Mở màn hình tương ứng']],
  };
  KT.HD24 = HD;
  const TT = {
    mua_hang: 'Mua hàng nhập kho',
    mua_cp: 'Mua dịch vụ, chi phí có hóa đơn',
    mua_tscd: 'Mua tài sản cố định',
    tra_hang_mua: 'Trả lại, giảm giá hàng mua',
    nhap_khau: 'Nhập khẩu hàng hóa',
    mua_dung: 'Mua đồ dùng, con dấu, thiết bị',
    thue_nha: 'Thuê nhà, xe của cá nhân',
    nha_thau: 'Dịch vụ nước ngoài, thuế nhà thầu',
    ban_hang: 'Bán hàng, dịch vụ',
    giam_tru_dt: 'Chiết khấu, hàng bán trả lại',
    bieu_tang: 'Xuất hàng biếu tặng',
    chi_phi: 'Chi phí trả ngay',
    kh_ung: 'Khách ứng trước, đặt cọc',
    rut_nop: 'Rút, nộp tiền ngân hàng',
    tam_ung: 'Tạm ứng, hoàn ứng',
    thu_nhap_tc: 'Cổ tức, lãi cho vay',
    khac: 'Thu nhập khác, chi phí khác',
    ck_tt: 'Chiết khấu thanh toán',
    thu_chi_ho: 'Thu hộ, chi hộ',
    vay: 'Vay, trả gốc, trả lãi',
    dau_ky: 'Ghi số dư đầu kỳ',
    nop_thue: 'Nộp thuế vào ngân sách',
    nop_bh: 'Nộp bảo hiểm, công đoàn',
    tra_luong: 'Trả lương',
    luong_ht: 'Hạch toán lương từng người',
    luong_khoan: 'Thù lao, khoán cá nhân ngoài',
    che_do_bh: 'Ốm đau, thai sản',
    xuat_sx: 'Xuất nguyên liệu sản xuất',
    nhap_tp: 'Nhập kho thành phẩm',
    hang_ve: 'Hàng đi đường về kho',
    xuat_ccdc: 'Xuất công cụ, dùng nội bộ',
    kiem_ke: 'Kiểm kê thừa, thiếu',
    thanh_ly: 'Thanh lý tài sản',
    dau_tu: 'Đầu tư, tiền gửi có kỳ hạn',
    du_phong: 'Dự phòng, xử lý nợ khó đòi',
    phan_phoi: 'Chia lợi nhuận, trích quỹ',
    nhan_truoc: 'Doanh thu nhận trước, ký quỹ',
    but_toan: 'Bút toán tự chọn Nợ, Có',
  };
  /** một mục: { k, t: tên, d: mô tả, full: tên đầy đủ } hoặc null khi đang ẩn theo chế độ */
  const muc = m => {
    const l = m[0],
      id = m.slice(2);
    if (l === 'r') {
      const r = UI.routes[id];
      if (!r || (r.show && !r.show()) || (KT.anMenu && KT.anMenu(id))) return null;
      return { m, t: r.t, full: r.t, d: (HD[id] || [''])[0], l: 'Màn hình' };
    }
    if (l === 't') {
      const t = KT.tpl(id);
      return t ? { m, t: TT[id] || t.name, full: t.name, d: t.hint || t.name, l: 'Lập chứng từ' } : null;
    }
    const s = KT.SOQL.find(x => (x.id || x.k) === id);
    return s ? { m, t: s.t || s.name, full: s.t || s.name, d: 'Sổ, ' + String(s.g || '').toLowerCase(), l: 'Sổ' } : null;
  };
  KT.muc24 = muc;
  const dang = m => {
    const id = m.slice(2);
    if (m[0] === 'r') return UI.at === id && !UI.mucDang;
    if (m[0] === 't') return UI.at === 'lap' && UI.sub.lap && UI.sub.lap.id === id && UI.mucDang === m;
    return (
      UI.mucDang === m &&
      !(UI.at === 'soql' && UI.sub.soql && UI.sub.soql.id !== id) &&
      /^(soql|sach|ctu|solaodong|hoadon|vongop|kh|nghiavu)$/.test(UI.at)
    );
  };
  const coTrong = (p, at) => (p[3] || []).some(x => x[1] === 'r:' + at) || p[4].some(g => g[1].includes('r:' + at));
  const phCua = at =>
    PH.find(
      p =>
        p[0] === UI.ph &&
        (at === 'pb' ||
          at === 'lap' ||
          at === 'soql' ||
          at === 'sach' ||
          coTrong(p, at) ||
          (UI.mucDang && p[4].some(g => g[1].includes(UI.mucDang)))),
    ) ||
    PH.find(p => p[0] !== 'dash' && p[4].some(g => g[1].includes('r:' + at))) ||
    PH[0];
  const nhaRieng = {
    dash: 'dash',
    lap: 'dash',
    nhap: 'dash',
    nn: 'dash',
    ps: 'dash',
    ctu: 'dash',
    chk: 'dash',
    lich: 'dash',
    tudong: 'th',
    in: 'bc',
    khoaso: 'th',
    don: 'th',
    dm_dt: 'dm',
    dm_vt: 'dm',
    dm_dh: 'dm',
    dm_nv: 'dm',
    dm_ts: 'dm',
    tncn: 'thue',
    xcheck: 'thue',
    hoadon: 'thue',
    kh: 'dm',
  };
  const go0 = UI.go.goc; // mở màn mà không đổi phân hệ đang chọn
  const mo = m => {
    UI.mucDang = m[0] === 'r' ? '' : m;
    const id = m.slice(2);
    if (m[0] === 'r') return go0(id);
    if (m[0] === 't') {
      UI.sub.lap = Object.assign({}, UI.sub.lap, { id, last: null });
      UI.wz = null;
      return go0('lap');
    }
    return UI.act.qlgo({ dataset: { k: id } });
  };
  UI._trong = 0;
  UI.go.boc((tiep, id) => {
    if (!UI._trong) {
      UI.mucDang = '';
      const p = PH.find(x => x[0] === UI.ph);
      if (id !== 'pb' && id !== 'tatca' && !(p && coTrong(p, id)))
        UI.ph = nhaRieng[id] || (PH.find(x => x[4].some(g => g[1].includes('r:' + id))) || PH[0])[0];
    }
    return tiep();
  });
  UI.act.mo24 = el => {
    UI._trong = 1;
    if (el.dataset.p) UI.ph = el.dataset.p;
    try {
      mo(el.dataset.m);
    } finally {
      UI._trong = 0;
    }
    const a = $('#app');
    if (a) a.classList.remove('menu');
  };
  UI.act.ph24 = el => {
    UI.ph = el.dataset.p;
    UI.mucDang = '';
    UI._trong = 1;
    try {
      go0(el.dataset.p === 'dash' ? 'dash' : 'pb');
    } finally {
      UI._trong = 0;
    }
    if (innerWidth <= 860) {
      const a = $('#app');
      if (a) a.classList.add('menu');
    }
  };
  UI.act.nav24 = el => {
    ls('ketoan-menu', el.dataset.k);
    UI.render();
  };
  UI.act.hd24 = () => {
    const k = 'ketoan-hd';
    let o = {};
    try {
      o = JSON.parse(ls(k)) || {};
    } catch (e) {}
    const id = UI.at,
      an = anHD(id);
    if (an) {
      delete o['*'];
      o[id] = 0;
    } else o[id] = 1;
    ls(k, JSON.stringify(o));
    UI.render();
  };
  UI.act.hdall = () => {
    ls('ketoan-hd', '{"*":1}');
    UI.render();
  };
  const anHD = id => {
    let o = {};
    try {
      o = JSON.parse(ls('ketoan-hd')) || {};
    } catch (e) {}
    return o[id] === undefined ? true : !!o[id];
  };

  /* ---------- trang phân hệ: quy trình, số liệu, mọi chức năng ---------- */
  const nut = (x, p, cls, ten, them) =>
    '<button class="' +
    cls +
    '" data-a="mo24" data-m="' +
    x.m +
    '" data-p="' +
    p +
    '" title="' +
    E(x.full) +
    '">' +
    (them || '') +
    '<b>' +
    E(ten || x.t) +
    '</b>' +
    (x.d ? '<span>' + E(x.d) + '</span>' : '') +
    '</button>';
  const so = p => {
    const L = KT.compute(),
      P = UI.P(),
      t = P.to,
      b = k => L.bal(k, t),
      m = (k, s) => L.mov(k, P.from, t, { noClose: true })[s],
      dm = S();
    const c = {
      tien: () => [
        ['Tiền mặt', b('111')],
        ['Tiền gửi ngân hàng', b('112')],
        ['Dư nợ vay', -b('341')],
      ],
      mua: () => [
        ['Còn phải trả người bán', KT.rep.b01(t).cur[311]],
        ['Đã trả trước', KT.rep.b01(t).cur[132]],
        ['Nhà cung cấp', dm.partners.filter(x => x.type === 'NCC').length],
      ],
      ban: () => [
        ['Doanh thu trong kỳ', m('511', 'c') - m('511', 'n')],
        ['Khách còn nợ', KT.rep.b01(t).cur[131]],
        ['Khách hàng', dm.partners.filter(x => x.type === 'KH').length],
      ],
      kho: () => [
        ['Giá trị tồn kho', KT.rep.b01(t).cur[140]],
        ['Mặt hàng', dm.items.length],
      ],
      ts: () => [
        ['Nguyên giá tài sản', b('211') + b('213')],
        ['Đã khấu hao', -b('214')],
        ['Chi phí chờ phân bổ', b('242')],
      ],
      luong: () => [
        ['Còn phải trả người lao động', -b('334')],
        ['Bảo hiểm còn phải nộp', -(b('3383') + b('3384') + b('3386'))],
        ['Nhân viên', dm.employees.length],
      ],
      thue: () => [
        ['GTGT còn được khấu trừ', b('133')],
        ['GTGT còn phải nộp', -b('3331')],
        ['TNDN còn phải nộp', -b('3334')],
      ],
      th: () => {
        const i = L.issues;
        return [
          ['Lỗi cần sửa', i.filter(x => x.sev === 'err').length],
          ['Cảnh báo', i.filter(x => x.sev === 'warn').length],
          ['Đã khóa sổ đến', dm.lockedUntil ? D.fmt(dm.lockedUntil) : 'Chưa khóa'],
        ];
      },
      bc: () => {
        const v = KT.rep.b02(P.from, t).cur;
        return [
          ['Doanh thu thuần', v[10]],
          ['Lợi nhuận sau thuế', v[60]],
          ['Tổng tài sản', KT.rep.b01(t).cur[280]],
        ];
      },
      dm: () => [
        ['Khách, nhà cung cấp', dm.partners.length],
        ['Hàng hóa', dm.items.length],
        ['Tài khoản', dm.accounts.length],
      ],
      tl: () => [
        ['Chế độ kế toán', KT.CHEDO[KT.cheDo(+t.slice(0, 4))].n],
        ['Vốn điều lệ', KT.num(S().company.vonDieuLe) || 0],
      ],
    }[p];
    try {
      return c ? c() : [];
    } catch (e) {
      console.error(e);
      return [];
    }
  };
  UI.route('pb', 'Phân hệ', 'Tổng quan', true, () => {
    const p = PH.find(x => x[0] === UI.ph && x[3]) || PH[1];
    UI.ph = p[0];
    const q = p[3].map(x => [x[0], muc(x[1])]).filter(x => x[1]);
    return (
      '<div class="ph"><div><h1>' +
      E(p[1]) +
      '</h1><div class="sub">Làm từ trái sang phải. Chưa rõ bắt đầu từ đâu thì bấm bước 1.</div></div></div><ol class="qt24">' +
      q.map((x, i) => '<li>' + nut(x[1], p[0], 'qt', x[0], '<i>' + (i + 1) + '</i>') + '</li>').join('') +
      '</ol>' +
      '<div class="sl24">' +
      so(p[0])
        .map(x => '<div><span>' + E(x[0]) + '</span><b>' + (typeof x[1] === 'number' ? f(x[1], 1) : E(x[1])) + '</b></div>')
        .join('') +
      '</div>' +
      p[4]
        .map(g => {
          const a = g[1].map(muc).filter(Boolean);
          return a.length
            ? '<section class="nh24"><h2>' +
                E(g[0]) +
                '</h2><div class="cn24">' +
                a.map(x => nut(x, p[0], 'cn')).join('') +
                '</div></section>'
            : '';
        })
        .join('')
    );
  });
  UI.routes.pb.show = () => false;
  UI.route('tatca', 'Tất cả chức năng', 'Tổng quan', false, () => {
    const q = nz(UI.sub.tcq || '');
    const h = PH.map(p => {
      const seen = new Set(),
        a = [];
      p[4].forEach(g =>
        g[1].forEach(m => {
          if (seen.has(m)) return;
          seen.add(m);
          const x = muc(m);
          if (x && (!q || nz(x.t + ' ' + x.full + ' ' + x.d + ' ' + p[1]).includes(q))) a.push(x);
        }),
      );
      return a.length
        ? '<section class="nh24"><h2>' + E(p[1]) + '</h2><div class="cn24">' + a.map(x => nut(x, p[0], 'cn')).join('') + '</div></section>'
        : '';
    }).join('');
    return (
      '<div class="ph"><div><h1>Tất cả chức năng</h1><div class="sub">Mọi màn hình, mẫu chứng từ và sổ của phần mềm. Gõ tên việc cần làm để lọc.</div></div><span class="sp"></span><input id="tcq" type="search" data-i="tcq" value="' +
      E(UI.sub.tcq || '') +
      '" placeholder="Ví dụ: phiếu chi, khấu hao, sổ quỹ" aria-label="Lọc chức năng" style="width:300px"></div>' +
      (h || '<p class="muted">Không có chức năng nào khớp. Thử từ ngắn hơn, ví dụ “lương”.</p>')
    );
  });
  UI.chg.tcq = el => {
    UI.sub.tcq = el.value;
    const p = el.selectionStart;
    UI.render();
    const x = $('#tcq');
    if (x) {
      x.focus();
      x.setSelectionRange(p, p);
    }
  };

  /* ---------- khung: dải phân hệ, danh sách mục, thanh trên ---------- */
  const khung = () => {
    const side = $('.side'),
      nav = side && side.querySelector('.nav');
    if (!nav) return;
    const kieu = KT.navViec ? ls('ketoan-menu') || 'viec' : 'ph',
      full = kieu === 'full',
      viec = kieu === 'viec',
      p = UI.at === 'tatca' ? PH[0] : phCua(UI.at),
      L = KT.compute().issues,
      ne = L.filter(i => i.sev === 'err').length,
      nw = L.filter(i => i.sev === 'warn').length,
      ad = side.querySelector('[data-a=hienhet]');
    if (UI.at !== 'tatca') UI.ph = p[0];
    const rail = document.createElement('div');
    rail.className = 'rail';
    rail.setAttribute('role', 'navigation');
    rail.setAttribute('aria-label', 'Phân hệ');
    rail.innerHTML =
      PH.map(
        x =>
          '<button data-a="ph24" data-p="' +
          x[0] +
          '" class="' +
          (x === p && UI.at !== 'tatca' ? 'on' : '') +
          '">' +
          svg(x[2]) +
          '<span>' +
          E(x[1]) +
          '</span></button>',
      ).join('') +
      '<button data-a="go" data-id="tatca" class="' +
      (UI.at === 'tatca' ? 'on' : '') +
      '">' +
      svg('M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z') +
      '<span>Tất cả</span></button>';
    const pan = document.createElement('div');
    pan.className = 'pan';
    const br = side.querySelector('.brand'),
      ft = side.querySelector('.side-foot'),
      c = S().company;
    br.innerHTML = '<b title="' + E(c.name) + '">' + E(c.name || 'Kế toán PS') + '</b>';
    const cs = document.querySelector('.cdsel');
    if (cs) br.append(cs);
    const sw = document.createElement('label');
    sw.className = 'kieu25';
    sw.innerHTML =
      'Menu <select data-c="nav24" aria-label="Kiểu menu">' +
      [
        ['viec', 'Theo việc'],
        ['ph', 'Theo phân hệ'],
        ['full', 'Đầy đủ'],
      ]
        .map(x => '<option value="' + x[0] + '"' + (x[0] === kieu ? ' selected' : '') + '>' + x[1] + '</option>')
        .join('') +
      '</select>';
    if (viec) nav.innerHTML = KT.navViec() + (ad ? ad.outerHTML : '');
    else if (!full) {
      const an = ad ? ad.outerHTML : '';
      nav.innerHTML =
        p[4]
          .map(g => {
            const a = g[1].map(muc).filter(Boolean);
            return a.length
              ? '<div class="nhom">' +
                  E(g[0]) +
                  '</div>' +
                  a
                    .map(
                      x =>
                        '<a data-a="mo24" data-m="' +
                        x.m +
                        '" data-p="' +
                        p[0] +
                        '" class="' +
                        (dang(x.m) ? 'on' : '') +
                        '" tabindex="0" role="link" title="' +
                        E(x.full + (x.d && x.d !== x.full ? '. ' + x.d : '')) +
                        '">' +
                        E(x.t) +
                        (x.m === 'r:chk' && (ne || nw) ? '<span class="bd' + (ne ? '' : ' w') + '">' + (ne || nw) + '</span>' : '') +
                        '</a>',
                    )
                    .join('')
              : '';
          })
          .join('') + an;
    }
    const dl =
      '<div class="luu24"><button class="btn sm" data-a="dlbundle" title="Một file HTML gồm cả phần mềm và dữ liệu, dùng để sao lưu hoặc chuyển máy">Tải về máy</button><button class="btn sm" data-a="restore" title="Nhập lại dữ liệu từ file đã tải">Nhập lại</button></div>';
    ft.insertAdjacentHTML('beforeend', dl);
    const tp = $('.top');
    if (tp) [...tp.querySelectorAll(':scope>.pill')].reverse().forEach(x => ft.prepend(x));
    ft.append(sw);
    ft.insertAdjacentHTML('beforeend', '<button class="lk pban" data-a="vepm">Phiên bản ' + KT.PHIEN_BAN + '</button>');
    pan.append(br, nav, ft);
    side.classList.toggle('mot', viec);
    if (viec) {
      side.append(pan);
      const mb = document.querySelector('.mbar [data-id=dash]');
      if (mb) {
        mb.dataset.id = 'viec';
        mb.classList.toggle('on', UI.at === 'viec');
        [...mb.childNodes].reverse().find(n => n.textContent.trim()).textContent = 'Việc';
      }
    } else side.append(rail, pan);
    const on = nav.querySelector('a.on');
    if (UI._navAt === UI.at + UI.ph && UI._navY) nav.scrollTop = UI._navY;
    else if (on) {
      const r = on.offsetTop - nav.offsetTop;
      if (r > nav.clientHeight - 60) nav.scrollTop = r - nav.clientHeight / 2;
    }
    UI._navAt = UI.at + UI.ph;
    nav.onscroll = () => {
      UI._navY = nav.scrollTop;
    };
    UI._navY = nav.scrollTop;
    const top = $('.top');
    if (!top) return;
    const un = top.querySelector('[data-a=undo]'),
      th = top.querySelector('[data-a=theme]');
    if (th) {
      th.innerHTML = svg('M20 14.500A8 8 0 1 1 9.500 4a6.500 6.500 0 0 0 10.500 10.500z');
      th.setAttribute('aria-label', 'Đổi nền sáng, tối');
      th.classList.add('ic24');
    }
    const v = document.createElement('button');
    v.className = 'btn sm viec24';
    v.dataset.a = 'asopen';
    v.innerHTML = 'Việc cần xem <i></i>';
    v.title = 'Trợ lý nhắc việc: khoản thiếu, hạn sắp tới, đề xuất sửa';
    if (un) top.insertBefore(v, un);
    dem();
    const lap = top.querySelector('[data-id=lap]');
    if (lap) top.append(lap);
  };
  UI.act.vepm = () => UI.go('ht', { ht: { t: 'gioihan' } });
  const dem = () => {
    const b = document.querySelector('.viec24 i'),
      a = document.querySelector('.as-badge');
    if (b) {
      b.textContent = a ? a.textContent : '0';
      b.className = a ? '' : 'ok';
    }
  };
  {
    const r = document.getElementById('assist');
    if (r) new MutationObserver(dem).observe(r, { childList: true, subtree: true });
  }

  /* ---------- trang: hàng nút in về dưới tiêu đề, dải cách làm ---------- */
  const trang = () => {
    const pg = $('#page');
    if (!pg) return;
    const ph = pg.querySelector(':scope>.ph');
    if (!ph) return;
    let x = pg.firstElementChild;
    while (x && x !== ph) {
      const y = x.nextElementSibling;
      if (x.id !== 'yrbn' && x.querySelector && x.querySelector('.btn') && !x.querySelector('h1,h2')) {
        x.classList.add('hang24');
        ph.after(x);
      }
      x = y;
    }
    const h = HD[UI.at],
      h1 = ph.querySelector('h1');
    if (!h || !h1) return;
    const an = anHD(UI.at),
      sub = ph.querySelector('.sub'),
      dai = sub && sub.textContent.length > 105 && !sub.querySelector('input,select,button');
    const b = document.createElement('button');
    b.className = 'cl24';
    b.dataset.a = 'hd24';
    b.setAttribute('aria-expanded', !an);
    b.textContent = an ? 'Cách làm' : 'Ẩn cách làm';
    h1.append(b);
    b.title = 'Các bước làm ở màn hình này';
    const d = document.createElement('div');
    d.className = 'hd24 noprint';
    d.hidden = an;
    if (UI.at === 'dash') d.classList.add('rong24');
    d.innerHTML =
      '<ol>' +
      h[1].map((s, i) => '<li><i>' + (i + 1) + '</i>' + E(s) + '</li>').join('') +
      '</ol>' +
      (UI.at === 'dash' ? '<button class="lk" data-a="hdall">Ẩn ở mọi màn hình</button>' : '');
    if (dai) {
      const t = document.createElement('div');
      t.className = 'sub';
      t.textContent = h[0] + '.';
      sub.before(t);
      sub.className = 'ct24';
      const dt = document.createElement('details');
      dt.innerHTML = '<summary>Đọc thêm</summary>';
      dt.append(sub);
      d.append(dt);
    }
    let sau = ph;
    while (sau.nextElementSibling && sau.nextElementSibling.classList.contains('hang24')) sau = sau.nextElementSibling;
    if (UI.at === 'dash') ph.firstElementChild.after(d);
    else sau.after(d);
    if (UI.at === 'ps') {
      const pa = pg.querySelector('.psact'),
        pq = pa && pa.querySelectorAll(':scope>.pag');
      if (pq && pq.length > 1) {
        const dt = document.createElement('details');
        dt.className = 'congcu25';
        dt.innerHTML = '<summary>Công cụ khác</summary><div></div>';
        dt.open = !!UI.sub.psCC;
        dt.ontoggle = () => {
          UI.sub.psCC = dt.open;
        };
        pa.append(dt);
        [...pq].slice(1).forEach(x => dt.lastElementChild.append(x));
      }
    }
    if (UI.at === 'ps') {
      const m = [...pg.querySelectorAll(':scope>.card')].find(x => /Chứng từ và hồ sơ kèm/.test(x.textContent)),
        n = m && [...m.querySelectorAll('.muted')].find(x => /^Mỗi dòng có nút/.test(x.textContent.trim())),
        c = d.querySelector('details');
      if (n && c) {
        m.classList.add('gon24');
        c.append(n);
      }
    }
    [...pg.querySelectorAll('table.t:not(.ps) td')].slice(0, 4000).forEach(x => {
      if (!x.children.length && /^[A-ZĐ]{1,5}[\d\/.-]{3,}$/.test(x.textContent)) x.classList.add('nw');
    });
    pg.querySelectorAll('label.f>b.neg').forEach(b => {
      const t = b.previousSibling;
      if (t && t.nodeType === 3) {
        const s = document.createElement('span');
        b.before(s);
        s.append(t, b);
      }
    });
  };
  /* Tổng quan: ghi nhanh và hạn sắp tới ở ngay đầu trang */
  const NHANH = ['t:thu_kh', 't:chi_ncc', 't:chi_phi', 't:mua_hang', 't:ban_hang', 't:tra_luong', 't:nop_thue', 'r:nhap'];
  {
    const r = UI.routes.dash,
      a = r.after;
    r.after = function () {
      if (a) a.apply(this, arguments);
      const ph = $('#page .ph'),
        two = ph && ph.querySelector('.two');
      if (!two) return;
      const q = document.createElement('div');
      q.className = 'nhanh24';
      q.innerHTML =
        '<span>Ghi nhanh</span>' +
        NHANH.map(muc)
          .filter(Boolean)
          .map(
            x => '<button class="btn" data-a="mo24" data-m="' + x.m + '" data-p="dash" title="' + E(x.full) + '">' + E(x.t) + '</button>',
          )
          .join('') +
        '<button class="btn" data-a="go" data-id="tatca">Tất cả…</button>';
      two.after(q);
      let h = [],
        qua = 0;
      try {
        const t = D.today(),
          y = +t.slice(0, 4),
          a = KT.tax
            .calendar((KT.compute().first || t).slice(0, 4) < y ? y - 1 : y, y)
            .filter(i => i.state !== 'done' && !i.done)
            .sort((x, z) => (x.deadline < z.deadline ? -1 : 1));
        qua = a.filter(i => i.deadline < t && i.state === 'late').length;
        h = a.filter(i => i.deadline >= t).slice(0, 3);
      } catch (e) {
        console.error(e);
      }
      if (h.length || qua) {
        const d = document.createElement('div');
        d.className = 'han24';
        d.innerHTML =
          '<b>Hạn khai, nộp</b>' +
          (qua ? '<span class="qua">' + qua + ' việc quá hạn</span>' : '') +
          h.map(i => '<span><i>' + D.fmt(i.deadline).slice(0, 5) + '</i> ' + E(i.name) + '</span>').join('') +
          '<button class="lk" data-a="go" data-id="lich">Xem lịch</button>';
        q.after(d);
      }
    };
  }

  /* ---------- ngày luôn là ngày/tháng/năm, không theo ngôn ngữ trình duyệt ---------- */
  const ngay = g =>
    g.querySelectorAll('input[type=date]:not(.lich24)').forEach(x => {
      const v = x.value;
      x.type = 'text';
      x.classList.add('ng24');
      x.placeholder = 'ngày/tháng/năm';
      x.inputMode = 'numeric';
      x.value = v ? D.fmt(v) : '';
      const s = document.createElement('span');
      s.className = 'ngb';
      x.before(s);
      s.append(x);
      s.insertAdjacentHTML(
        'beforeend',
        '<button type="button" class="lb24" tabindex="-1" aria-label="Chọn ngày trên lịch">' +
          svg('M4 6h16v14H4zM4 10h16M8 3v4M16 3v4') +
          '</button><input type="date" class="lich24" tabindex="-1" aria-hidden="true" value="' +
          v +
          '">',
      );
    });
  let gN = null;
  const tr = e => {
    const el = e.target;
    if (!el.classList || !el.classList.contains('ng24')) return;
    gN = [el, el.value];
    const v = el.value.trim();
    el.value = v ? D.parse(v) || '' : '';
    if (v && !el.value && e.type === 'change') UI.toast('Ngày chưa đúng. Gõ theo mẫu 22/12/2026.');
  };
  ['input', 'change'].forEach(t => {
    document.addEventListener(t, tr, true);
    G.addEventListener(t, () => {
      if (gN) {
        const [el, v] = gN;
        gN = null;
        if (el.isConnected) {
          const i = D.parse(v);
          el.value = t === 'change' && i ? D.fmt(i) : v;
        }
      }
    });
  });
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('.lb24');
    if (!b) return;
    e.preventDefault();
    const l = b.nextElementSibling;
    try {
      l.showPicker();
    } catch (x) {
      l.focus();
    }
  });
  document.addEventListener('change', e => {
    const l = e.target;
    if (!l.classList || !l.classList.contains('lich24')) return;
    const x = l.parentElement.querySelector('.ng24');
    x.value = D.fmt(l.value);
    x.dispatchEvent(new Event('change', { bubbles: true }));
  });

  /* ---------- bàn phím: Enter sang ô kế, Ctrl+S ghi, F2 lập chứng từ ---------- */
  document.addEventListener('keydown', e => {
    const t = e.target;
    if (e.key === 'F2') {
      e.preventDefault();
      UI.go('lap');
      return;
    }
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 's') {
      const b =
        document.querySelector('#modal .btn.pri:not([disabled])') ||
        { lap: $('[data-a=lapsave]'), nn: document.querySelector('#page [data-a=nnsave]') }[UI.at];
      e.preventDefault();
      if (b) {
        if (t && t.blur) t.blur();
        b.click();
      } else {
        try {
          KT.saveNow();
          UI.toast('Đã lưu dữ liệu');
        } catch (x) {}
      }
      return;
    }
    if (e.key !== 'Enter' || e.shiftKey || !t || !/^(INPUT|SELECT)$/.test(t.tagName) || /^(checkbox|radio|search|button)$/.test(t.type))
      return;
    const g = t.closest('#laphost,.form');
    if (!g || t.closest('table')) return;
    const a = [...g.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not(.lich24),select')].filter(
        x => x.offsetParent && !x.disabled,
      ),
      n = a[a.indexOf(t) + 1];
    e.preventDefault();
    if (n) {
      n.focus();
      if (n.select) n.select();
    } else {
      t.blur();
      const s = g.querySelector('.btn.pri') || (UI.at === 'lap' && $('[data-a=lapsave]'));
      if (s) s.focus();
    }
  });

  UI.sauVe.push(() => {
    khung();
    trang();
    ngay(document);
  });
  UI.modal.boc((tiep, ...a) => {
    const r = tiep();
    try {
      ngay(document.getElementById('modal') || document);
    } catch (e) {}
    return r;
  });
})(window);
