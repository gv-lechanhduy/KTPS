// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== GIẤY TỜ: nguồn của từng giấy tờ, mẫu nội bộ còn thiếu, sổ quản lý từng tờ · tên dùng riêng có đuôi 27 =====
   KT.nguon(t)  giấy tờ này do ai lập, lấy ở đâu, dùng mẫu nào
   KT.mau.M     bổ sung mẫu cho đủ danh mục Phụ lục I Thông tư 99 và các giấy tờ nội bộ khác
   KT.hs        sổ quản lý giấy tờ: cấp số, soạn, chờ ký, đã ký, hủy, nơi lưu, hạn lưu */
(function (G) {
  'use strict';
  const KT = G.KT,
    D = KT.d,
    E = KT.esc,
    H = KT.hr,
    S = () => KT.S,
    f = KT.f,
    num = KT.num,
    rnd = KT.rnd,
    nz = KT.imp.norm,
    MAU = KT.mau,
    co = () => S().company;
  const { v, cham, tien, ng, BEN, GD, KTT, NL, quyetDinh, dieu, phat, TRANH_CHAP, HAI_BAN, CU_LD, CU_DS } = MAU.d;

  /* ================= 1. MẪU BỔ SUNG ================= */
  const ngay = x => x.ng || KT.compute().last || D.today(),
    thang = x => ngay(x).slice(0, 7),
    tenThang = x => 'Tháng ' + thang(x).slice(5) + ' năm ' + thang(x).slice(0, 4);
  const rong = (n, c) => Array.from({ length: n }, () => Array(c).fill('')),
    bang = (cot, dong, n) => ({ cot, dong: dong && dong.length ? dong : rong(n || 4, cot.length) });
  const cong = (dong, i) => dong.reduce((s, r) => s + num(r[i]), 0),
    DU = ['Người duyệt', 'gd'];
  const HAI = [
      ['Đại diện Bên B', ''],
      ['Đại diện Bên A', 'gd'],
    ],
    AB = 'Hợp đồng lập thành 02 bản có giá trị như nhau, mỗi bên giữ 01 bản.';
  /** mẫu quyết định: ds(x) trả các điều, cu là căn cứ riêng ngoài Luật Doanh nghiệp và Điều lệ */
  const QD = (ds, cu) => x => quyetDinh(x, { dieu: ds(x), cu });
  const KQD = [['', ''], GD],
    NHOM = {
      tien: 'Thu, chi',
      kho: 'Kho, hàng hóa',
      ban: 'Mua, bán',
      ts: 'Tài sản',
      ld: 'Người lao động',
      von: 'Vốn',
      no: 'Công nợ',
      tinh: 'Bảng tính',
      qc: 'Quy chế',
      khac: 'Khác',
    };
  const m = (nhom, t, than, ky, them) => Object.assign({ t, nhom: NHOM[nhom], than, ky }, them || {});
  /** bảng tính làm căn cứ ghi sổ */
  const tinh = (t, cot, lay, note) =>
    m(
      'tinh',
      t,
      x => {
        const d = lay ? lay(x) : [];
        return [
          ['Kỳ tính', v(tenThang(x))],
          ['Nội dung', v(x.dg)],
          bang(cot, d, 5),
          ['Cộng', x.st ? tien(x.st) : cham(40)],
          note || 'Căn cứ tính: ' + cham(60),
        ];
      },
      [NL, KTT, GD],
    );
  const nv = x => S().employees.find(e => e.name === x.ten || e.code === x.ma) || {};
  const NLD = x => {
    const e = nv(x);
    return [
      ['Người lao động', v(e.name || x.ten)],
      ['Ngày sinh, giới tính', (e.ngaySinh ? '<b>' + D.fmt(e.ngaySinh) + '</b>' : cham(16)) + ', ' + v(e.gioiTinh, 8)],
      ['Nơi cư trú', v(e.cuTru)],
      ['Số CCCD hoặc hộ chiếu', v(e.cccd, 20)],
    ];
  };
  const SDLD = () => [
    ['Người sử dụng lao động', v(co().name)],
    ['Địa chỉ', v(co().address)],
    ['Đại diện', v(co().giamDoc) + ', chức vụ Giám đốc'],
  ];
  Object.assign(MAU.M, {
    /* ---- tiền ---- */
    bien_lai: m(
      'tien',
      'Biên lai thu tiền',
      x => [
        ['Họ tên người nộp', v(x.ten)],
        ['Địa chỉ', v(x.dc)],
        ['Nội dung thu', v(x.dg)],
        ['Số tiền thu', tien(x.st)],
        ['Hình thức', x.ht ? '<b>' + x.ht + '</b>' : 'Tiền mặt / séc số ' + cham(12)],
        ['Thu theo', 'hợp đồng, hóa đơn số ' + v(x.hd, 14)],
        'Biên lai lập thành 02 liên, giao người nộp 01 liên. Thủ quỹ ghi phiếu thu và nhập quỹ trong ngày.',
      ],
      [
        ['Người nộp tiền', ''],
        ['Người thu tiền', 'tq'],
      ],
      { so: '06-TT' },
    ),
    bk_vang: m(
      'tien',
      'Bảng kê vàng, ngoại tệ, giấy tờ có giá',
      () => [bang(['STT', 'Tên, loại, quy cách', 'ĐVT', 'Số lượng', 'Đơn giá', 'Thành tiền', 'Ghi chú'])],
      [['Người nộp hoặc nhận', ''], ['Thủ quỹ', 'tq'], KTT],
      { so: '07-TT' },
    ),
    kk_ngoai_te: m(
      'tien',
      'Bảng kiểm kê quỹ ngoại tệ, vàng',
      x => [
        ['Thời điểm kiểm kê', x.ng ? ng(x.ng) : cham(16)],
        bang(['STT', 'Loại tiền, vàng', 'ĐVT', 'Theo sổ', 'Thực tế', 'Tỷ giá, đơn giá', 'Thành tiền', 'Chênh lệch']),
        ['Lý do chênh lệch', cham(50)],
      ],
      [['Thủ quỹ', 'tq'], ['Người chứng kiến', ''], KTT, GD],
      { so: '08b-TT' },
    ),
    bk_chi_tien: m(
      'tien',
      'Bảng kê chi tiền',
      x => [
        ['Người chi', cham(40)],
        ['Nội dung chi', v(x.dg)],
        bang(
          ['STT', 'Số chứng từ', 'Ngày', 'Nội dung chi', 'Số tiền'],
          (x.kc || [])
            .map((k, i) => [String(i + 1), k[1], x.ng ? D.fmt(x.ng) : '', k[0], k[2]])
            .concat(x.thueTien && (x.kc || []).length ? [['', x.hd || '', '', 'Thuế GTGT', x.thueTien]] : []),
        ),
        ['Tổng cộng', tien(x.st)],
      ],
      [['Người lập bảng kê', ''], KTT, DU],
      { so: '09-TT' },
    ),
    /* ---- kho ---- */
    kiem_nghiem: m(
      'kho',
      'Biên bản kiểm nghiệm vật tư, hàng hóa',
      x => [
        ['Căn cứ hóa đơn, phiếu giao hàng', 'Số ' + v(x.hd, 12) + ' của ' + v(x.ten)],
        ['Ban kiểm nghiệm', cham(50)],
        bang(
          ['STT', 'Tên, quy cách', 'Mã số', 'Cách kiểm', 'ĐVT', 'Theo chứng từ', 'Đúng quy cách', 'Không đúng', 'Ghi chú'],
          (x.hang || []).map((h, i) => [String(i + 1), h.ten, h.vt, '', h.dvt, h.sl, '', '', '']),
        ),
        ['Ý kiến ban kiểm nghiệm', cham(60)],
      ],
      [
        ['Đại diện kỹ thuật', ''],
        ['Thủ kho', ''],
        ['Trưởng ban', ''],
      ],
      { so: '03-VT' },
    ),
    vt_con_lai: m(
      'kho',
      'Bảng kê chi tiết vật tư còn lại cuối kỳ',
      x => [
        ['Kỳ', v(tenThang(x))],
        ['Bộ phận sử dụng', cham(30)],
        bang(
          ['STT', 'Tên, quy cách', 'Mã số', 'ĐVT', 'Số lượng', 'Lý do: còn dùng, trả lại'],
          KT.rep
            .nxt(thang(x) + '-01', D.eom(thang(x)))
            .rows.filter(r => r.vt && r.cq)
            .map((r, i) => [String(i + 1), r.name, r.vt, r.unit || '', r.cq, '']),
        ),
        ['Đề nghị của bộ phận sử dụng', cham(40)],
        'Vật tư còn dùng thì để lại bộ phận và chuyển sang chi phí tháng sau; không dùng nữa thì trả kho, lập phiếu nhập.',
      ],
      [
        ['Phụ trách bộ phận sử dụng', ''],
        ['Thủ kho', ''],
      ],
      { so: '04-VT' },
    ),
    bk_mua: m(
      'kho',
      'Bảng kê mua hàng',
      x => [
        ['Họ tên người mua', v(x.nguoi)],
        ['Bộ phận', cham(30)],
        bang(
          ['STT', 'Tên, quy cách hàng', 'Địa chỉ mua, người bán', 'ĐVT', 'Số lượng', 'Đơn giá', 'Thành tiền'],
          (x.hang || []).map((h, i) => [String(i + 1), h.ten, x.ten || '', h.dvt, h.sl, '', '']),
        ),
        ['Tổng cộng', tien(x.st)],
        'Dùng cho hàng mua lẻ không bắt buộc có hóa đơn. Mua nông sản, phế liệu của cá nhân thì lập bảng kê thu mua theo mẫu thuế.',
      ],
      [['Người mua', ''], KTT, DU],
      { so: '06-VT' },
    ),
    bk_thu_mua: m(
      'kho',
      'Bảng kê thu mua hàng hóa, dịch vụ mua vào không có hóa đơn',
      x => [
        ['Người phụ trách thu mua', v(x.nguoi)],
        ['Địa chỉ nơi thu mua', cham(40)],
        bang(
          ['Ngày mua', 'Tên người bán', 'Địa chỉ', 'Số CCCD', 'Tên mặt hàng', 'Số lượng', 'Đơn giá', 'Thành tiền', 'Người bán ký'],
          (x.hang || []).map(h => [x.ng ? D.fmt(x.ng) : '', x.ten, x.dc, x.cccd, h.ten, h.sl, '', '', '']),
        ),
        ['Tổng giá trị', tien(x.st)],
        '~Chỉ dùng khi mua của người trực tiếp sản xuất, đánh bắt; của cá nhân không kinh doanh; phế liệu của người trực tiếp thu nhặt; hoặc hộ, cá nhân dưới mức chịu thuế. Từ 5 triệu đồng thì chuyển khoản. Nội dung theo mẫu 02/TNDN, đối chiếu mẫu đang áp dụng trước khi nộp.',
      ],
      [['Người lập bảng kê', ''], KTT, DU],
    ),
    pb_vat_tu: m(
      'kho',
      'Bảng phân bổ nguyên liệu, vật liệu, công cụ',
      x => {
        const a = thang(x) + '-01',
          b = D.eom(thang(x)),
          g = new Map();
        KT.compute().lines.forEach(l => {
          if (l.date >= a && l.date <= b && /^(152|153)/.test(l.co) && !/^(15[123]|11|33)/.test(l.no)) {
            const q = g.get(l.no + '|' + (l.dh || '')) || [0, 0];
            q[/^152/.test(l.co) ? 0 : 1] += l.amt;
            g.set(l.no + '|' + (l.dh || ''), q);
          }
        });
        return [
          ['Kỳ', v(tenThang(x))],
          bang(
            ['Đối tượng sử dụng (ghi Nợ)', 'Đơn hàng', 'Có TK 152', 'Có TK 153', 'Cộng'],
            [...g].map(([k, q]) => [
              k.split('|')[0] + ' ' + KT.acc.name(k.split('|')[0]),
              k.split('|')[1],
              rnd(q[0]),
              rnd(q[1]),
              rnd(q[0] + q[1]),
            ]),
          ),
          ['Tổng xuất dùng', g.size ? tien(rnd([...g.values()].reduce((t, q) => t + q[0] + q[1], 0))) : cham(24)],
          'Căn cứ phiếu xuất kho trong tháng.',
        ];
      },
      [NL, KTT],
      { so: '07-VT' },
    ),
    de_nghi_xuat: m(
      'kho',
      'Giấy đề nghị sử dụng, xuất vật tư hàng hóa',
      x => [
        'Kính gửi: Giám đốc ' + v(co().name),
        ['Người đề nghị', v(x.nguoi)],
        ['Bộ phận', cham(30)],
        ['Dùng cho đơn hàng, công trình', v(x.dh, 24)],
        ['Mục đích', v(x.dg)],
        ['Ngày cần', x.ng ? ng(x.ng) : cham(14)],
        bang(
          ['STT', 'Tên hàng', 'Mã', 'ĐVT', 'Số lượng đề nghị', 'Số lượng duyệt', 'Ghi chú'],
          (x.hang || []).map((h, i) => [String(i + 1), h.ten, h.vt || '', h.dvt, h.sl, '', '']),
        ),
        'Vật tư dùng không hết thì trả lại kho trong ngày.',
      ],
      [['Người đề nghị', ''], ['Phụ trách bộ phận', ''], DU],
    ),
    tuong_trinh: m(
      'kho',
      'Bản tường trình',
      x => [
        'Kính gửi: Giám đốc ' + v(co().name),
        ['Tên tôi là', v(x.nguoi || '')],
        ['Công việc được giao', cham(40)],
        ['Sự việc', v(x.dg)],
        ['Thời gian, địa điểm', cham(50)],
        ['Diễn biến, nguyên nhân', cham(120)],
        ['Thiệt hại', x.st ? tien(x.st) : cham(40)],
        ['Người chứng kiến', cham(40)],
        'Tôi cam đoan nội dung trên là đúng sự thật.',
      ],
      [
        ['Người chứng kiến', ''],
        ['Người tường trình', ''],
      ],
      { qh: 1 },
    ),
    /* ---- mua bán ---- */
    dai_ly: m(
      'ban',
      'Bảng thanh toán hàng đại lý, ký gửi',
      x => [
        ['Bên giao đại lý', v(co().name)],
        ['Bên nhận đại lý', v(x.ten)],
        ['Theo hợp đồng số', cham(20)],
        bang(['STT', 'Tên hàng', 'ĐVT', 'Tồn đầu kỳ', 'Nhận trong kỳ', 'Đã bán', 'Đơn giá', 'Thành tiền', 'Tồn cuối kỳ']),
        ['Số tiền còn nợ kỳ trước', cham(24)],
        ['Phải thanh toán kỳ này', cham(24)],
        ['Hoa hồng, thuế được trừ', cham(24)],
        ['Đã thanh toán', cham(24)],
        ['Còn nợ', cham(24)],
      ],
      [['Đại diện bên nhận', ''], KTT, ['Đại diện bên giao', 'gd']],
      { so: '01-BH' },
    ),
    the_quay: m(
      'ban',
      'Thẻ quầy hàng',
      () => [
        ['Tên hàng, quy cách', cham(40)],
        ['Đơn vị tính, đơn giá', cham(30)],
        bang(
          ['Ngày', 'Người bán (ca)', 'Tồn đầu', 'Nhập từ kho', 'Nhập khác', 'Cộng', 'Bán: số lượng', 'Bán: tiền', 'Xuất khác', 'Tồn cuối'],
          null,
          8,
        ),
      ],
      [['Người bán hàng', ''], KTT],
      { so: '02-BH' },
    ),
    bk_ban_le: m(
      'ban',
      'Bảng kê bán lẻ hằng ngày',
      x => [
        ['Ngày bán', x.ng ? ng(x.ng) : cham(16)],
        ['Điểm bán, người bán', cham(30)],
        bang(
          ['STT', 'Tên hàng, dịch vụ', 'ĐVT', 'Số lượng', 'Đơn giá', 'Thành tiền', 'Tiền mặt, chuyển khoản', 'Số hóa đơn'],
          (x.hang || []).map((h, i) => [String(i + 1), h.ten, h.dvt, h.sl, '', '', '', x.hd || '']),
          8,
        ),
        ['Tổng cộng', tien(x.st)],
        ['Trong đó tiền mặt nộp quỹ', cham(20)],
        ['Chuyển khoản, quẹt thẻ', cham(20)],
      ],
      [['Người bán hàng', ''], ['Thủ quỹ', 'tq'], KTT],
    ),
    bk_chiet_khau: m(
      'ban',
      'Bảng kê hóa đơn được chiết khấu, điều chỉnh',
      x => [
        ['Khách hàng', v(x.ten)],
        ['Chính sách áp dụng', cham(50)],
        bang(['STT', 'Số hóa đơn', 'Ngày', 'Giá trị chưa thuế', 'Tỷ lệ chiết khấu', 'Tiền chiết khấu', 'Thuế GTGT giảm']),
        ['Tổng tiền chiết khấu', tien(x.st)],
      ],
      [NL, KTT, GD],
    ),
    cs_ban: m(
      'ban',
      'Quyết định chính sách bán hàng, chiết khấu, khuyến mại',
      QD(
        x => [
          ['Nội dung', 'Áp dụng chương trình: ' + v(x.dg) + '.'],
          ['Thời gian, địa bàn', 'Từ ' + cham(12) + ' đến ' + cham(12) + ', tại ' + cham(20) + '.'],
          [
            'Đối tượng, điều kiện, mức hưởng',
            '',
            bang(['STT', 'Nhóm khách, điều kiện mua', 'Mức chiết khấu, hàng tặng', 'Cách trả'], null, 3),
            'Giá trị hàng khuyến mại không quá 50% giá bán, trừ trường hợp luật cho phép.',
          ],
          [
            'Hóa đơn, thủ tục',
            'Chiết khấu thể hiện trên hóa đơn; hàng tặng phải xuất hóa đơn, ghi rõ hàng khuyến mại. Chương trình thuộc diện thông báo hoặc đăng ký thì làm trước với Sở Công Thương.',
          ],
        ],
        ['Luật Thương mại số 36/2005/QH11 và các luật sửa đổi, bổ sung', 'kế hoạch bán hàng của công ty'],
      ),
      KQD,
      { qh: 1, so2: 'QĐ' },
    ),
    ds_khach: m(
      'ban',
      'Danh sách khách nhận hàng tặng',
      x => [
        ['Chương trình', v(x.dg)],
        ['Theo quyết định số', cham(20)],
        ['Thời gian, địa điểm phát', (x.ng ? ng(x.ng) : cham(12)) + ', ' + cham(24)],
        bang(['STT', 'Họ tên khách', 'Điện thoại', 'Hóa đơn mua hàng', 'Hàng tặng', 'Số lượng', 'Ký nhận'], null, 8),
        ['Tổng số hàng đã phát, giá trị', cham(12) + ', ' + (x.st ? tien(x.st) : cham(16))],
      ],
      [['Người phát', ''], NL, GD],
    ),
    doi_soat: m(
      'ban',
      'Bảng đối soát thu hộ, chi hộ, sàn thương mại',
      x => [
        ['Đối tác', v(x.ten)],
        ['Theo hợp đồng số', cham(20)],
        ['Kỳ đối soát', v(tenThang(x))],
        bang(['STT', 'Ngày', 'Mã đơn, số chứng từ', 'Tiền khách trả', 'Phí', 'Tiền chuyển về', 'Chênh lệch'], null, 6),
        ['Tổng phải nhận', cham(20)],
        ['Đã nhận', cham(20)],
        ['Còn phải thu hoặc trả lại', cham(20)],
        'Hai bên xác nhận số liệu trên là đúng.',
      ],
      [NL, ['Đại diện đối tác', '']],
    ),
    hd_mua_ban: m(
      'ban',
      'Hợp đồng mua bán hàng hóa',
      x =>
        BEN(x).concat(
          dieu([
            [
              'Hàng hóa, giá',
              '',
              bang(
                ['STT', 'Tên hàng, quy cách', 'ĐVT', 'Số lượng', 'Đơn giá', 'Thành tiền'],
                (x.hang || []).map((h, i) => [String(i + 1), h.ten, h.dvt, h.sl, '', '']),
              ),
              'Tổng giá trị: ' + tien(x.st) + ', thuế GTGT ' + cham(6) + '%. Giá đã hoặc chưa gồm vận chuyển: ' + cham(10) + '.',
            ],
            [
              'Giao hàng',
              'Thời gian ' +
                cham(12) +
                ', địa điểm ' +
                cham(24) +
                ', bên chịu phí vận chuyển ' +
                cham(10) +
                '. Rủi ro chuyển cho bên mua khi hai bên ký biên bản giao nhận.',
            ],
            [
              'Thanh toán',
              'Đặt cọc ' +
                cham(6) +
                '%, phần còn lại chuyển khoản trong ' +
                cham(4) +
                ' ngày kể từ khi nhận hàng và hóa đơn. Chậm trả thì chịu lãi ' +
                cham(6) +
                '% một năm.',
            ],
            [
              'Chất lượng, bảo hành, đổi trả',
              'Hàng mới, đúng quy cách trên, bảo hành ' +
                cham(6) +
                ' tháng. Hàng thiếu, lỗi thấy được thì báo trong ' +
                cham(4) +
                ' ngày, bên bán đổi hoặc bù.',
            ],
            ['Vi phạm', phat(x)],
            TRANH_CHAP,
            HAI_BAN,
          ]),
        ),
      HAI,
      { qh: 1, so2: 'HĐMB' },
    ),
    hd_thue: m(
      'ban',
      'Hợp đồng thuê, mượn nhà, xe, tài sản',
      x =>
        BEN(x).concat([
          '<b>Điều 1. Tài sản.</b> ' + v(x.dg) + '. Giấy tờ chứng minh quyền sở hữu: ' + cham(40) + '.',
          '<b>Điều 2. Mục đích và thời hạn.</b> Dùng làm ' + cham(24) + ', từ ' + cham(14) + ' đến ' + cham(14) + '.',
          '<b>Điều 3. Giá thuê.</b> ' +
            tien(x.st) +
            ' một kỳ (ghi 0 đồng nếu cho mượn). Đặt cọc ' +
            cham(16) +
            '. Trả bằng chuyển khoản, chậm nhất ngày ' +
            cham(4) +
            ' hằng tháng.',
          '<b>Điều 4. Thuế.</b> Thuế phát sinh từ việc cho thuê do ' + cham(16) + ' chịu. Bên thuê ' + cham(12) + ' khai, nộp thay.',
          '<b>Điều 5. Chi phí.</b> Điện, nước, xăng dầu, sửa chữa do ' +
            cham(16) +
            ' trả; hóa đơn đứng tên chủ nhà thì kèm bảng kê số thực dùng.',
          '<b>Điều 6. Trả lại.</b> Hai bên lập biên bản bàn giao khi nhận và khi trả. Báo trước ' +
            cham(4) +
            ' ngày nếu chấm dứt sớm. ' +
            AB,
        ]),
      [
        ['Bên cho thuê', ''],
        ['Bên thuê', 'gd'],
      ],
      { qh: 1, so2: 'HĐT' },
    ),
    hd_dai_ly: m(
      'ban',
      'Hợp đồng đại lý, ký gửi',
      x =>
        BEN(x).concat(
          dieu([
            [
              'Hàng giao đại lý',
              'Bên A giao, Bên B nhận bán ' + v(x.dg) + ' theo đúng giá Bên A ấn định. Địa bàn: ' + cham(20) + '.',
              bang(['STT', 'Tên hàng', 'ĐVT', 'Giá bán đã ấn định', 'Hoa hồng'], null, 3),
            ],
            [
              'Quyền sở hữu, giao hàng',
              'Hàng thuộc Bên A cho tới khi bán được. Giao hàng bằng phiếu xuất kho hàng gửi đại lý, hai bên ký nhận.',
            ],
            ['Hoa hồng', cham(6) + '% trên giá bán chưa thuế. Bên B xuất hóa đơn hoa hồng theo quy định.'],
            [
              'Quyết toán',
              'Ngày ' +
                cham(4) +
                ' hằng tháng, theo bảng thanh toán hàng đại lý, trả bằng chuyển khoản. Chậm trả thì chịu lãi ' +
                cham(6) +
                '% một năm.',
            ],
            [
              'Hàng tồn, hàng hư',
              'Hàng không bán được trả lại trong ' + cham(6) + ' ngày. Hàng hư, mất do lỗi Bên B thì Bên B bồi thường theo giá giao.',
            ],
            ['Vi phạm', phat(x)],
            TRANH_CHAP,
            HAI_BAN,
          ]),
        ),
      HAI,
      { qh: 1, so2: 'HĐĐL' },
    ),
    hd_dat_coc: m(
      'ban',
      'Thỏa thuận đặt cọc, ký quỹ',
      x =>
        BEN(x).concat(
          dieu([
            [
              'Khoản đặt cọc',
              'Bên đặt cọc: ' +
                cham(20) +
                '. Bên nhận cọc: ' +
                cham(20) +
                '. Số tiền ' +
                tien(x.st) +
                ', giao bằng chuyển khoản, để bảo đảm: ' +
                v(x.dg) +
                '.',
            ],
            ['Thời hạn', 'Ký hợp đồng chính hoặc thực hiện xong trước ngày ' + cham(12) + '.'],
            ['Khi thực hiện đúng', 'Tiền cọc được trả lại hoặc trừ vào tiền thanh toán.'],
            [
              'Khi vi phạm',
              'Bên đặt cọc từ chối thì mất cọc. Bên nhận cọc từ chối thì trả lại cọc và một khoản tương đương, trừ khi hai bên thỏa thuận khác: ' +
                cham(20) +
                '.',
            ],
            TRANH_CHAP,
            HAI_BAN,
          ]),
        ),
      HAI,
      { qh: 1, so2: 'TTĐC', cu: CU_DS },
    ),
    bao_gia: m(
      'ban',
      'Đơn đặt hàng, phiếu so sánh báo giá',
      x => [
        ['Người đề nghị mua', cham(30)],
        ['Nhu cầu', v(x.dg)],
        bang(
          ['STT', 'Nhà cung cấp', 'Mặt hàng', 'Số lượng', 'Giá chào', 'Điều kiện giao, trả tiền'],
          x.ten ? [['1', x.ten, x.dg, '', x.st || '', '']].concat(rong(2, 6)) : null,
          3,
        ),
        ['Chọn nhà cung cấp', v(x.ten)],
        ['Lý do chọn', cham(50)],
      ],
      [['Người đề nghị', ''], KTT, DU],
    ),
    thanh_ly_hd: m(
      'ban',
      'Biên bản thanh lý hợp đồng',
      x =>
        BEN(x).concat([
          ['Hợp đồng số', cham(20)],
          ['Nội dung đã thực hiện', v(x.dg)],
          ['Giá trị hợp đồng', cham(24)],
          ['Giá trị thực hiện', tien(x.st)],
          ['Đã thanh toán', cham(24)],
          ['Tiền cọc, phạt, bồi thường', cham(30)],
          ['Còn phải trả', cham(24)],
          'Hai bên đã hoàn thành nghĩa vụ, hợp đồng chấm dứt từ ngày ký biên bản này.',
        ]),
      HAI,
      { qh: 1 },
    ),
    khong_hd: m(
      'ban',
      'Giải trình mua hàng không có hóa đơn',
      x => [
        ['Người mua', v(x.nguoi)],
        ['Mua của', v(x.ten)],
        ['Mặt hàng, dịch vụ', v(x.dg)],
        ['Số tiền', tien(x.st)],
        ['Lý do không có hóa đơn', cham(60)],
        ['Bằng chứng kèm theo', 'Ảnh chụp, tin nhắn, giấy giao nhận: ' + cham(40)],
        'Khoản này không được khấu trừ thuế GTGT. Chỉ được trừ khi tính thuế TNDN nếu thuộc diện lập bảng kê thu mua.',
      ],
      [['Người mua', ''], KTT, DU],
    ),
    tang_cho: m(
      'khac',
      'Biên bản tặng cho, tài trợ, xác nhận tài trợ',
      x =>
        BEN(x).concat([
          ['Khoản tài trợ, tặng cho', v(x.dg)],
          ['Giá trị', tien(x.st)],
          ['Hình thức', 'Tiền, chuyển khoản / hiện vật: ' + cham(30)],
          ['Mục đích sử dụng', cham(50)],
          'Bên nhận cam kết dùng đúng mục đích. Tài trợ y tế, giáo dục, thiên tai, nhà cho người nghèo phải có xác nhận đúng đối tượng thì mới được tính vào chi phí được trừ.',
        ]),
      [
        ['Đại diện bên nhận', ''],
        ['Đại diện bên cho', ''],
      ],
      { qh: 1 },
    ),
    /* ---- tài sản ---- */
    thanh_ly_ts: m(
      'ts',
      'Biên bản thanh lý tài sản cố định',
      x => {
        const a = S().assets.find(q => nz(x.dg || '').includes(nz(q.name))) || {};
        return [
          ['Căn cứ quyết định số', cham(14) + ' của Giám đốc'],
          ['Ban thanh lý', cham(60)],
          bang(
            ['Tên, ký hiệu', 'Mã', 'Năm dùng', 'Nguyên giá', 'Hao mòn lũy kế', 'Giá trị còn lại'],
            a.code ? [[a.name, a.code, (a.batDau || '').slice(0, 4), num(a.nguyenGia), '', '']] : null,
            2,
          ),
          ['Tình trạng, kết luận', cham(60)],
          ['Chi phí thanh lý', cham(24)],
          ['Giá trị thu hồi', cham(24)],
          ['Đã ghi giảm thẻ TSCĐ ngày', cham(14)],
        ];
      },
      [['Trưởng ban', ''], KTT, GD],
      { so: '02-TSCĐ' },
    ),
    sua_chua_ts: m(
      'ts',
      'Biên bản bàn giao tài sản sửa chữa, nâng cấp hoàn thành',
      x => [
        ['Tài sản', v(x.dg)],
        ['Tình trạng trước khi sửa', cham(50)],
        ['Bên sửa chữa', v(x.ten)],
        ['Thời gian sửa', cham(14) + ' đến ' + cham(14)],
        bang(['Bộ phận sửa', 'Nội dung', 'Giá dự toán, hợp đồng', 'Chi phí thực tế', 'Kết quả kiểm tra']),
        ['Tổng chi phí', tien(x.st)],
        ['Kết luận', cham(50)],
      ],
      [['Bên sửa chữa', ''], ['Bên nhận', ''], GD],
      { so: '03-TSCĐ' },
    ),
    danh_gia_ts: m(
      'ts',
      'Biên bản đánh giá lại tài sản cố định',
      () => [
        ['Hội đồng đánh giá', cham(60)],
        ['Căn cứ', cham(40)],
        bang(['STT', 'Tên, mã', 'Nguyên giá trên sổ', 'Hao mòn', 'Còn lại', 'Giá đánh giá lại', 'Chênh lệch']),
        ['Kết luận', cham(50)],
      ],
      [['Ủy viên', ''], KTT, ['Chủ tịch hội đồng', 'gd']],
      { so: '04-TSCĐ' },
    ),
    khau_hao: m(
      'ts',
      'Bảng tính và phân bổ khấu hao',
      x => {
        const r = KT.auto.depreciation(thang(x)).lines,
          d = r.map((l, i) => {
            const a = S().assets.find(q => q.code === l.ts) || {};
            return [String(i + 1), a.name || l.dg, num(a.nguyenGia), +a.thang || '', l.no, l.st];
          });
        return [
          ['Kỳ', v(tenThang(x))],
          bang(['STT', 'Tài sản', 'Nguyên giá', 'Số tháng dùng', 'Ghi Nợ TK', 'Khấu hao tháng này'], d),
          ['Cộng khấu hao', d.length ? tien(cong(d, 5)) : cham(24)],
        ];
      },
      [NL, KTT],
      { so: '06-TSCĐ' },
    ),
    the_ts: m(
      'ts',
      'Thẻ tài sản cố định',
      x => {
        const a = S().assets.find(q => nz(x.dg || '').includes(nz(q.name))) || S().assets[0] || {};
        return [
          ['Tên, ký mã hiệu', v(a.name)],
          ['Mã tài sản', v(a.code, 12)],
          ['Nước, năm sản xuất', cham(20)],
          ['Bộ phận sử dụng', cham(20)],
          ['Ngày đưa vào dùng', a.batDau ? ng(a.batDau) : cham(14)],
          ['Nguyên giá', a.nguyenGia ? tien(num(a.nguyenGia)) : cham(24)],
          ['Thời gian trích khấu hao', v(a.thang ? a.thang + ' tháng' : '', 12)],
          bang(['Năm', 'Khấu hao trong năm', 'Lũy kế', 'Còn lại', 'Sửa chữa, nâng cấp']),
          ['Bảo hành đến', cham(14)],
        ];
      },
      [NL, KTT],
    ),
    bao_hong: m(
      'ts',
      'Giấy báo hỏng, mất tài sản, công cụ',
      x => [
        ['Người báo', v(x.nguoi)],
        ['Bộ phận', cham(20)],
        ['Tài sản, công cụ', v(x.dg)],
        ['Ngày đưa vào dùng', cham(14)],
        ['Giá trị còn lại chưa phân bổ', x.st ? tien(x.st) : cham(24)],
        ['Tình trạng, nguyên nhân', cham(60)],
        ['Kết quả kiểm tra', cham(50)],
        ['Đề nghị', 'Sửa / thay / bồi thường / ghi giảm: ' + cham(20)],
      ],
      [['Người báo', ''], ['Người kiểm tra', ''], KTT, DU],
    ),
    dinh_muc_xe: m(
      'ts',
      'Định mức nhiên liệu và lịch trình xe',
      x => [
        ['Biển số, loại xe', cham(30)],
        ['Định mức duyệt', cham(6) + ' lít một 100 km'],
        ['Tháng', v(tenThang(x))],
        bang(
          ['Ngày', 'Người lái', 'Tuyến đường', 'Mục đích', 'Số km', 'Lít xăng', 'Số hóa đơn'],
          ((S().soql || {}).xe || [])
            .filter(r => (r.ngay || '').startsWith(thang(x)))
            .map(r => [D.fmt(r.ngay), r.lx || '', r.tuyen || '', r.md || '', num(r.km), num(r.lit), r.ct || '']),
          8,
        ),
      ],
      [['Người lái xe', ''], KTT, DU],
    ),
    dien_nuoc: m(
      'ts',
      'Bảng kê tiền điện, nước theo số thực dùng',
      x => [
        ['Địa điểm', cham(40)],
        ['Chủ nhà đứng tên hóa đơn', v(x.ten)],
        bang(['Tháng', 'Loại', 'Chỉ số đầu', 'Chỉ số cuối', 'Số dùng', 'Đơn giá', 'Thành tiền', 'Chủ nhà ký nhận'], null, 4),
        ['Tổng cộng', tien(x.st)],
      ],
      [NL, ['Chủ nhà', ''], GD],
    ),
    /* ---- người lao động ---- */
    thue_ngoai: m(
      'ld',
      'Bảng thanh toán tiền thuê ngoài',
      x => {
        const a = thang(x) + '-01',
          r = KT.vl.rows(a, D.eom(thang(x))),
          d = r.map((q, i) => [
            String(i + 1),
            q.name,
            q.cccd || q.mst || '',
            q.ls
              .map(l => l.dg)
              .join('; ')
              .slice(0, 80),
            q.tong,
            q.thue,
            q.tong - q.thue,
            '',
          ]);
        return [
          ['Kỳ', v(tenThang(x))],
          bang(
            ['STT', 'Họ tên người được thuê', 'CCCD, mã số thuế', 'Công việc', 'Số tiền', 'Thuế TNCN giữ lại', 'Còn được nhận', 'Ký nhận'],
            d,
          ),
          ['Tổng thanh toán', d.length ? tien(cong(d, 6)) : cham(24)],
        ];
      },
      [['Người đề nghị', ''], KTT, DU],
      { so: '04-LĐTL' },
    ),
    thanh_ly_khoan: m(
      'ld',
      'Biên bản thanh lý, nghiệm thu hợp đồng giao khoán',
      x =>
        BEN(x, 1).concat([
          ['Hợp đồng giao khoán số', cham(16)],
          ['Công việc đã thực hiện', v(x.dg)],
          ['Giá trị đã thực hiện', tien(x.st)],
          ['Đã thanh toán', cham(24)],
          ['Vi phạm, tiền phạt', cham(24)],
          ['Thuế TNCN giữ lại', cham(20)],
          ['Còn phải trả hoặc trả thừa', cham(24)],
          ['Kết luận', 'Đạt / chưa đạt: ' + cham(30)],
        ]),
      [
        ['Bên nhận khoán', ''],
        ['Bên giao khoán', 'gd'],
      ],
      { so: '06-LĐTL', qh: 1 },
    ),
    hdld: m(
      'ld',
      'Hợp đồng lao động',
      x => {
        const e = nv(x),
          kh = (e.khoan || []).map(k => k.ten + ' ' + KT.hr.khoanChu(k)).join('; ');
        return SDLD().concat(NLD(x), [
          '<b>Điều 1. Công việc, địa điểm.</b> Chức danh ' +
            v(e.chucDanh, 20) +
            '. Công việc: ' +
            cham(40) +
            '. Địa điểm: ' +
            v(co().address) +
            '.',
          '<b>Điều 2. Thời hạn.</b> ' +
            ({ koxd: 'Không xác định thời hạn' }[e.loaiHD] || 'Loại hợp đồng: ' + cham(24)) +
            ', từ ' +
            (e.vao ? ng(e.vao) : cham(14)) +
            ' đến ' +
            cham(14) +
            '. Thời hạn xác định không quá 36 tháng.',
          '<b>Điều 3. Lương.</b> Mức lương ' +
            (e.luongCB ? '<b>' + f(e.luongCB) + ' đồng</b> một tháng' : cham(24)) +
            '. Phụ cấp, khoản bổ sung: ' +
            (E(kh) || cham(30)) +
            '. Trả bằng chuyển khoản ngày ' +
            cham(4) +
            ' hằng tháng, kèm phiếu lương.',
          '<b>Điều 4. Nâng bậc, nâng lương.</b> Theo thang lương, bảng lương và quy chế công ty.',
          '<b>Điều 5. Thời giờ làm việc, nghỉ ngơi.</b> 8 giờ một ngày, ' +
            (co().nghiTuan === 'T7CN' ? 'thứ hai đến thứ sáu' : 'thứ hai đến thứ bảy') +
            '. Phép năm 12 ngày, nghỉ lễ tết theo luật. Làm thêm trả ít nhất 150%, 200%, 300%.',
          '<b>Điều 6. Bảo hộ lao động.</b> ' + cham(40) + '.',
          '<b>Điều 7. Bảo hiểm.</b> Đóng BHXH, BHYT, BHTN theo quy định trên mức lương và phụ cấp ở Điều 3.',
          '<b>Điều 8. Đào tạo, bồi dưỡng.</b> ' + cham(40) + '.',
          '<b>Điều 9. Chấm dứt.</b> Báo trước 45 ngày với hợp đồng không xác định thời hạn, 30 ngày với hợp đồng từ 12 đến 36 tháng, 3 ngày làm việc với hợp đồng dưới 12 tháng.',
          AB,
        ]);
      },
      [
        ['Người lao động', ''],
        ['Người sử dụng lao động', 'gd'],
      ],
      { qh: 1, so2: 'HĐLĐ', cu: CU_LD },
    ),
    hd_thu_viec: m(
      'ld',
      'Hợp đồng thử việc',
      x =>
        SDLD().concat(NLD(x), [
          '<b>Điều 1.</b> Vị trí thử việc: ' + cham(24) + '. Công việc: ' + cham(40) + '.',
          '<b>Điều 2.</b> Thời gian thử việc từ ' +
            cham(14) +
            ' đến ' +
            cham(14) +
            '. Tối đa 180 ngày với người quản lý doanh nghiệp, 60 ngày với việc cần trình độ cao đẳng trở lên, 30 ngày với việc cần trung cấp, 6 ngày làm việc với việc khác.',
          '<b>Điều 3.</b> Lương thử việc ' + cham(20) + ', ít nhất bằng 85% lương của công việc.',
          '<b>Điều 4.</b> Mỗi bên có quyền hủy thử việc, không cần báo trước, không phải bồi thường.',
          '<b>Điều 5.</b> Đạt yêu cầu thì ký hợp đồng lao động ngay khi hết thử việc. ' + AB,
        ]),
      [
        ['Người lao động', ''],
        ['Người sử dụng lao động', 'gd'],
      ],
      { qh: 1, so2: 'HĐTV', cu: CU_LD },
    ),
    qd_bo_nhiem: m(
      'ld',
      'Quyết định bổ nhiệm, mức lương',
      QD(
        x => {
          const e = nv(x);
          return [
            [
              'Bổ nhiệm',
              'Ông, bà ' +
                v(e.name || x.ten) +
                ', ngày sinh ' +
                (e.ngaySinh ? ng(e.ngaySinh) : cham(12)) +
                ', số CCCD ' +
                v(e.cccd, 16) +
                ', giữ chức vụ ' +
                v(e.chucDanh, 24) +
                ', từ ngày ' +
                (e.vao ? ng(e.vao) : cham(12)) +
                '.',
            ],
            [
              'Lương, phụ cấp',
              'Mức lương ' +
                (num(e.luongCB) || x.st ? tien(num(e.luongCB) || x.st) : cham(24)) +
                ' một tháng, phụ cấp ' +
                cham(20) +
                '. Không hưởng lương thì ghi rõ: ' +
                cham(16) +
                '.',
            ],
            [
              'Quyền hạn, nhiệm vụ',
              'Phụ trách ' +
                cham(40) +
                '; được ký ' +
                cham(24) +
                '; báo cáo trực tiếp cho Giám đốc. Các quyền, nhiệm vụ khác theo Điều lệ và quy chế công ty.',
            ],
          ];
        },
        ['Bộ luật Lao động số 45/2019/QH14', 'năng lực của người được bổ nhiệm và yêu cầu công việc'],
      ),
      KQD,
      { qh: 1, so2: 'QĐ' },
    ),
    qd_thoi_viec: m(
      'ld',
      'Quyết định, thỏa thuận chấm dứt hợp đồng lao động',
      QD(
        x => {
          const e = nv(x);
          return [
            [
              'Chấm dứt hợp đồng',
              'Hợp đồng lao động số ' +
                cham(12) +
                ' với ông, bà ' +
                v(e.name || x.ten) +
                ', chức vụ ' +
                v(e.chucDanh, 20) +
                ', chấm dứt từ ngày ' +
                (e.nghi ? ng(e.nghi) : cham(12)) +
                '. Lý do: ' +
                cham(40) +
                '.',
            ],
            [
              'Thanh toán',
              'Trong 14 ngày làm việc, công ty trả đủ tiền lương, tiền phép chưa nghỉ, trợ cấp nếu có.',
              {
                cot: ['STT', 'Khoản', 'Cách tính', 'Số tiền'],
                dong: [
                  ['1', 'Lương đến ngày nghỉ', '', ''],
                  ['2', 'Phép năm chưa nghỉ', '', ''],
                  ['3', 'Trợ cấp thôi việc', '', ''],
                  ['4', 'Trừ: tạm ứng, bồi thường', '', ''],
                ],
              },
            ],
            ['Bàn giao', 'Người lao động bàn giao công việc, tài sản, hoàn tạm ứng trước ngày ' + cham(12) + ', có biên bản kèm theo.'],
            ['Bảo hiểm, giấy tờ', 'Công ty báo giảm, xác nhận thời gian đóng bảo hiểm xã hội và trả lại giấy tờ gốc cho người lao động.'],
          ];
        },
        ['Bộ luật Lao động số 45/2019/QH14, Điều 34 và Điều 48', 'đơn xin nghỉ hoặc thỏa thuận của hai bên'],
      ),
      [['Người lao động', ''], GD],
      { qh: 1, so2: 'QĐ', vv: 'chấm dứt hợp đồng lao động' },
    ),
    tinh_tro_cap: tinh(
      'Bảng tính trợ cấp thôi việc, mất việc, tiền phép',
      [
        'Họ tên',
        'Thời gian làm việc',
        'Thời gian đã đóng BHTN',
        'Số năm tính trợ cấp',
        'Lương bình quân 6 tháng',
        'Mức một năm',
        'Số tiền',
      ],
      x => (x.ten ? [[x.ten, '', '', '', '', 'nửa tháng lương', x.st || '']] : []),
      'Trợ cấp thôi việc: mỗi năm làm việc nửa tháng lương, trừ thời gian đã đóng BHTN và đã trả trợ cấp.',
    ),
    qd_dao_tao: m(
      'ld',
      'Quyết định cử đi đào tạo, danh sách học viên',
      QD(
        x => [
          [
            'Khóa học',
            'Cử những người có tên dưới đây học khóa: ' +
              v(x.dg) +
              ', do ' +
              v(x.ten) +
              ' tổ chức, từ ' +
              cham(12) +
              ' đến ' +
              cham(12) +
              ', tại ' +
              cham(20) +
              '.',
            bang(['STT', 'Họ tên', 'Bộ phận, chức vụ', 'Ký nhận']),
          ],
          ['Chi phí', (x.st ? tien(x.st) : cham(24)) + ' do công ty trả. Thời gian học hưởng nguyên lương.'],
          [
            'Trách nhiệm của học viên',
            'Học đủ thời gian, nộp chứng chỉ hoặc kết quả học. Thời gian cam kết làm việc sau đào tạo: ' +
              cham(16) +
              '; nghỉ trước thời hạn thì hoàn lại chi phí theo hợp đồng đào tạo.',
          ],
        ],
        ['Bộ luật Lao động số 45/2019/QH14, Điều 61 và Điều 62', 'nhu cầu nâng cao tay nghề'],
      ),
      KQD,
      { qh: 1, so2: 'QĐ', vv: 'cử người lao động đi đào tạo' },
    ),
    dong_y_tru: m(
      'ld',
      'Văn bản đồng ý khấu trừ lương',
      x => [
        'Kính gửi: Giám đốc ' + v(co().name),
        ['Tên tôi là', v(x.ten)],
        ['Đồng ý trừ lương để', v(x.dg)],
        ['Tổng số tiền', x.st ? tien(x.st) : cham(24)],
        ['Cách trừ', cham(16) + ' đồng mỗi tháng, từ tháng ' + cham(8)],
        'Bồi thường thiệt hại tài sản: mỗi tháng trừ không quá 30% lương thực trả sau khi trừ bảo hiểm, thuế TNCN.',
      ],
      [['Người lao động', ''], GD],
      { qh: 1 },
    ),
    uq_quyet_toan: m(
      'ld',
      'Giấy ủy quyền quyết toán thuế TNCN',
      x => [
        ['Tên tôi là', v(x.ten)],
        ['Mã số thuế', v(x.mst, 20)],
        ['Năm quyết toán', cham(8)],
        '~Đối chiếu mẫu ủy quyền của cơ quan thuế đang áp dụng trước khi nộp.',
        'Trong năm tôi chỉ có thu nhập từ tiền lương tại ' +
          v(co().name) +
          ' và đang làm việc tại thời điểm quyết toán; hoặc có thêm thu nhập nơi khác bình quân không quá mức quy định, đã khấu trừ thuế và không quyết toán phần này.',
        'Tôi ủy quyền cho công ty quyết toán thuế thu nhập cá nhân năm nêu trên.',
      ],
      [['Người ủy quyền', '']],
      { qh: 1 },
    ),
    /* ---- vốn ---- */
    bb_hop: m(
      'von',
      'Biên bản họp hội đồng thành viên',
      x => [
        ['Thời gian, địa điểm', cham(50)],
        ['Mục đích, chương trình họp', v(x.dg)],
        ['Chủ tọa, người ghi biên bản', cham(50)],
        ['Thành viên dự họp', cham(40) + ', đại diện ' + cham(6) + '% vốn điều lệ, số giấy chứng nhận phần vốn góp ' + cham(16)],
        ['Thành viên vắng mặt', cham(30)],
        ['Vấn đề thảo luận, ý kiến', cham(100)],
        [
          'Kết quả biểu quyết',
          'Hợp lệ ' + cham(6) + ', tán thành ' + cham(6) + ', không tán thành ' + cham(6) + ', không ý kiến ' + cham(6),
        ],
        ['Quyết định được thông qua', v(x.dg) + (x.st ? ', giá trị ' + tien(x.st) : '')],
      ],
      [
        ['Người ghi biên bản', ''],
        ['Chủ tọa', ''],
      ],
      { qh: 1, so2: 'BBH', kieu: '' },
    ),
    cam_ket_gop: m(
      'von',
      'Bản cam kết góp vốn',
      x => [
        ['Tên tôi là', v(x.ten)],
        ['CCCD hoặc mã số doanh nghiệp', v(x.cccd || x.mst, 20)],
        ['Địa chỉ', v(x.dc)],
        ['Cam kết góp vào', v(co().name)],
        ['Số vốn cam kết', (p => (num(p.vonCK) ? tien(num(p.vonCK)) : cham(30)))(S().partners.find(p => p.code === x.ma) || {})],
        ['Đã góp đến nay', tien(x.st)],
        ['Hình thức, tài sản góp', cham(40)],
        'Góp đủ trong 90 ngày kể từ ngày công ty được cấp giấy chứng nhận đăng ký doanh nghiệp.',
      ],
      [['Người cam kết', ''], GD],
      { qh: 1 },
    ),
    cn_phan_von: m(
      'von',
      'Giấy chứng nhận phần vốn góp',
      x => [
        ['Tên công ty', v(co().name)],
        ['Mã số doanh nghiệp', v(co().mst, 16)],
        ['Trụ sở', v(co().address)],
        ['Vốn điều lệ', num(co().vonDieuLe) ? tien(num(co().vonDieuLe)) : cham(30)],
        ['Thành viên', v(x.ten)],
        ['Quốc tịch, số giấy tờ', cham(10) + ', ' + v(x.cccd, 20)],
        ['Địa chỉ', v(x.dc)],
        ['Phần vốn góp', tien(x.st)],
        ['Tỷ lệ phần vốn góp', x.st && num(co().vonDieuLe) ? '<b>' + KT.pct(x.st / num(co().vonDieuLe), 2) + '</b>' : cham(8)],
      ],
      [
        ['', ''],
        ['Người đại diện theo pháp luật', 'gd'],
      ],
      { qh: 1, so2: 'CNPVG' },
    ),
    hd_chuyen_nhuong: m(
      'von',
      'Hợp đồng chuyển nhượng phần vốn góp',
      x =>
        [
          ['<b>Bên chuyển nhượng</b>', cham(30) + ', số CCCD ' + cham(16)],
          ['Địa chỉ', cham(40)],
          ['<b>Bên nhận chuyển nhượng</b>', v(x.ten) + ', số CCCD hoặc mã số doanh nghiệp ' + v(x.cccd || x.mst, 16)],
          ['Địa chỉ', v(x.dc)],
        ].concat(
          dieu([
            [
              'Phần vốn chuyển nhượng',
              'Vốn góp tại ' + v(co().name) + ', mã số ' + v(co().mst, 14) + ': ' + cham(24) + ', bằng ' + cham(6) + '% vốn điều lệ.',
            ],
            ['Giá, thanh toán', tien(x.st) + ', chuyển khoản chậm nhất ngày ' + cham(12) + '.'],
            [
              'Cam kết',
              'Bên chuyển nhượng đã góp đủ, phần vốn không bị cầm cố, tranh chấp, và đã chào bán cho các thành viên còn lại theo luật.',
            ],
            [
              'Thuế, thủ tục',
              'Mỗi bên chịu thuế, phí thuộc phần mình. Bên chuyển nhượng khai thuế chuyển nhượng vốn. Công ty đăng ký thay đổi thành viên.',
            ],
            ['Chuyển giao quyền', 'Quyền và nghĩa vụ chuyển sang bên nhận khi ghi vào sổ đăng ký thành viên.'],
            TRANH_CHAP,
            HAI_BAN,
          ]),
        ),
      [
        ['Bên nhận', ''],
        ['Bên chuyển nhượng', ''],
        ['Xác nhận của công ty', 'gd'],
      ],
      { qh: 1, so2: 'HĐCN', cu: ['Luật Doanh nghiệp số 59/2020/QH14 và các luật sửa đổi, bổ sung', ...CU_DS] },
    ),
    no_thanh_von: m(
      'von',
      'Thỏa thuận chuyển khoản chi hộ, khoản vay thành vốn góp',
      x =>
        BEN(x).concat([
          ['Khoản công ty đang nợ Bên B', tien(x.st)],
          ['Phát sinh từ', v(x.dg)],
          ['Chuyển thành vốn góp', tien(x.st)],
          'Từ ngày ký, công ty không còn nợ Bên B số tiền đã chuyển. Tổng vốn góp vượt vốn điều lệ thì đăng ký tăng vốn trước khi ghi sổ.',
        ]),
      HAI,
      { qh: 1 },
    ),
    qd_giai_the: m(
      'von',
      'Quyết định giải thể, tạm ngừng kinh doanh',
      QD(
        x => [
          ['Nội dung, lý do', '☐ Tạm ngừng từ ' + cham(12) + ' đến ' + cham(12) + ' &nbsp; ☐ Giải thể. Lý do: ' + v(x.dg) + '.'],
          [
            'Xử lý hợp đồng, công nợ',
            'Thanh lý hợp đồng và trả các khoản nợ trước ngày ' +
              cham(12) +
              '. Giải thể thì không quá 06 tháng kể từ ngày thông qua quyết định.',
          ],
          ['Người lao động', 'Phương án trả lương, trợ cấp, bảo hiểm: ' + cham(40) + '.'],
          [
            'Thuế, bảo hiểm, đăng ký',
            'Người đại diện theo pháp luật tổ chức thanh lý tài sản, nộp hồ sơ thuế, bảo hiểm xã hội và gửi thông báo cho cơ quan đăng ký kinh doanh.',
          ],
        ],
        ['biên bản họp hội đồng thành viên hoặc ý kiến của chủ sở hữu'],
      ),
      [
        ['', ''],
        ['Chủ sở hữu (Chủ tịch hội đồng thành viên)', ''],
      ],
      { qh: 1, so2: 'QĐ' },
    ),
    /* ---- công nợ ---- */
    doi_chieu: m(
      'no',
      'Biên bản đối chiếu công nợ',
      x =>
        BEN(x).concat([
          ['Đến ngày', x.ng ? ng(x.ng) : cham(14)],
          bang(['STT', 'Nội dung', 'Số chứng từ', 'Phát sinh Nợ', 'Phát sinh Có', 'Số dư']),
          ['Số còn phải trả', cham(40)],
          'Hai bên xác nhận số liệu trên là đúng. Quá ' + cham(4) + ' ngày không phản hồi thì xem như đồng ý.',
        ]),
      HAI,
      {
        qh: 1,
        html: x => {
          if (!x.ma || !S().partners.some(p => p.code === x.ma)) return '';
          const y = ngay(x).slice(0, 4);
          return KT.dmdoc.doichieu(x.ma, y + '-01-01', ngay(x));
        },
      },
    ),
    bu_tru: m(
      'no',
      'Biên bản bù trừ công nợ',
      x =>
        BEN(x).concat([
          ['Bên A nợ Bên B', (n => (n ? tien(n) : cham(30)))(KT.du.no('331', x))],
          ['Bên B nợ Bên A', (n => (n ? tien(n) : cham(30)))(KT.du.no('131', x))],
          ['Số tiền bù trừ', tien(x.st)],
          ['Sau bù trừ còn lại', cham(40)],
          'Căn cứ hợp đồng số ' + cham(14) + ' cho phép thanh toán bù trừ. Bù trừ ba bên thì bên thứ ba cùng ký.',
        ]),
      HAI,
      { qh: 1 },
    ),
    xoa_no: m(
      'no',
      'Biên bản xử lý công nợ không đòi được, không phải trả',
      x => [
        ['Đối tượng', v(x.ten)],
        ['Số tiền', tien(x.st)],
        ['Nguồn gốc khoản nợ', v(x.dg)],
        ['Thời hạn nợ, số lần đòi', cham(50)],
        ['Căn cứ không thu được, không phải trả', 'Phá sản, giải thể, bỏ trốn, mất tích, chủ nợ xóa nợ: ' + cham(40)],
        ['Quyết định', cham(40)],
        'Khoản đã xóa vẫn theo dõi trên sổ quản lý và tiếp tục thu hồi nếu có thể.',
      ],
      [NL, KTT, GD],
    ),
    xn_nhan_du: m(
      'no',
      'Giấy xác nhận đã nhận đủ tiền',
      x => [
        ['Tên tôi, đơn vị', v(x.ten)],
        ['Số CCCD, mã số thuế', v(x.cccd || x.mst, 20)],
        ['Địa chỉ', v(x.dc)],
        ['Đã nhận của', v(co().name)],
        ['Số tiền', tien(x.st)],
        ['Nội dung', v(x.dg)],
        ['Theo hợp đồng, hóa đơn số', v(x.hd, 20)],
        ['Hình thức, ngày nhận', (x.ht ? '<b>' + x.ht + '</b>' : cham(16)) + ', ngày ' + (x.ng ? ng(x.ng) : cham(12))],
        'Tôi đã nhận đủ, không còn yêu cầu nào khác về khoản tiền này và chịu trách nhiệm về nội dung xác nhận.',
      ],
      [['Người nhận tiền', '']],
      { qh: 1 },
    ),
    cam_ket_tra: m(
      'no',
      'Cam kết hoàn trả tiền',
      x => [
        'Kính gửi: ' + v(co().name),
        ['Tên tôi là', v(x.ten)],
        ['Số CCCD, mã số thuế', v(x.cccd || x.mst, 20)],
        ['Địa chỉ, điện thoại', v(x.dc) + ', ' + v(x.sdt, 14)],
        ['Đang giữ, mượn số tiền', tien(x.st)],
        ['Lý do', v(x.dg)],
        bang(['Lần trả', 'Ngày trả', 'Số tiền', 'Còn lại'], null, 3),
        ['Hoàn trả chậm nhất ngày', cham(14)],
        ['Cách trả', 'Chuyển khoản vào tài khoản công ty ' + v(co().tknh, 20) + ', ' + v(co().nganHang, 20)],
        'Quá hạn mà chưa trả đủ, tôi chịu lãi chậm trả ' + cham(6) + '% một năm trên số còn thiếu và chịu trách nhiệm theo pháp luật.',
      ],
      [['Người cam kết', ''], GD],
      { qh: 1 },
    ),
    chuyen_nham: m(
      'no',
      'Công văn đề nghị xác nhận, hoàn tiền chuyển nhầm',
      x => [
        'Kính gửi: ' + v(x.ten),
        v(co().name) + ' thông báo việc sau:',
        ['Ngày chuyển', ng(x.ng)],
        ['Số tiền', tien(x.st)],
        ['Nội dung ghi trên lệnh chuyển', v(x.dg)],
        ['Số giao dịch ngân hàng', cham(20)],
        ['Lý do nhầm', 'sai tài khoản / sai số tiền / chuyển hai lần: ' + cham(20)],
        'Khoản này không phát sinh từ hợp đồng, mua bán nào giữa hai bên. Đề nghị quý đơn vị xác nhận bằng văn bản và ' +
          cham(20) +
          ' trước ngày ' +
          cham(12) +
          '.',
        ['Tài khoản nhận', v(co().tknh, 20) + ', ' + v(co().nganHang, 24)],
        'Kèm theo: sao kê ngân hàng có khoản tiền trên.',
      ],
      [['', ''], GD],
      { qh: 1, so2: 'CV' },
    ),
    giai_trinh: m(
      'khac',
      'Văn bản giải trình',
      x => [
        'Kính gửi: ' + cham(40),
        v(co().name) + ' giải trình về: ' + v(x.dg) + '.',
        ['Căn cứ', 'Thông báo số ' + cham(14) + ', ngày ' + cham(14)],
        ['Nội dung thực tế', cham(120)],
        ['Hồ sơ kèm theo', cham(80)],
        'Công ty chịu trách nhiệm về tính chính xác của nội dung và hồ sơ gửi kèm.',
      ],
      [['', ''], GD],
      { qh: 1, so2: 'CV' },
    ),
    bao_hanh: m(
      'ban',
      'Phiếu bảo hành, tiếp nhận sửa chữa',
      x => [
        ['Khách hàng', v(x.ten)],
        ['Sản phẩm, số sê-ri', v(x.dg)],
        ['Ngày bán, hết bảo hành', cham(14) + ', ' + cham(14)],
        ['Lỗi khách báo', cham(50)],
        ['Cách xử lý, linh kiện thay', cham(50)],
        ['Chi phí công ty chịu', x.st ? tien(x.st) : cham(20)],
      ],
      [['Khách hàng', ''], ['Người sửa', ''], GD],
    ),
    bb_su_viec: m(
      'khac',
      'Biên bản sự việc, thỏa thuận xử lý',
      x =>
        BEN(x).concat([
          ['Thời gian, địa điểm', cham(50)],
          ['Sự việc', v(x.dg)],
          ['Nguyên nhân, trách nhiệm', cham(60)],
          ['Giá trị liên quan', x.st ? tien(x.st) : cham(24)],
          ['Hai bên thống nhất', cham(80)],
        ]),
      HAI,
      { qh: 1 },
    ),
    /* ---- bảng tính ---- */
    bt_phan_bo: tinh('Bảng phân bổ chi phí chờ phân bổ', ['Mã', 'Tên', 'Giá trị', 'Số tháng', 'Ghi Nợ TK', 'Phân bổ kỳ này'], x =>
      KT.auto.prepaid(thang(x)).lines.map(l => {
        const p = S().prepaids.find(q => l.dg.includes(q.name)) || {};
        return [p.code || '', p.name || l.dg, num(p.gia), +p.thang || '', l.no, l.st];
      }),
    ),
    bt_du_phong: tinh(
      'Bảng tính dự phòng',
      ['Đối tượng, mặt hàng', 'Số dư, giá gốc', 'Quá hạn, tình trạng', 'Tỷ lệ', 'Phải lập', 'Đã lập', 'Trích thêm (+), hoàn (−)'],
      null,
      'Nợ phải thu quá hạn từ 6 tháng đến dưới 1 năm 30%, từ 1 đến dưới 2 năm 50%, từ 2 đến dưới 3 năm 70%, từ 3 năm 100%.',
    ),
    bt_ty_gia: tinh('Bảng tính chênh lệch tỷ giá', [
      'Khoản mục',
      'Số nguyên tệ',
      'Tỷ giá ghi sổ',
      'Giá trị ghi sổ',
      'Tỷ giá cuối kỳ',
      'Giá trị cuối kỳ',
      'Chênh lệch',
    ]),
    bt_lai: tinh('Bảng tính lãi vay, lãi tiền gửi', [
      'Hợp đồng',
      'Số tiền gốc',
      'Từ ngày',
      'Đến ngày',
      'Số ngày',
      'Lãi suất năm',
      'Tiền lãi',
    ]),
    bt_trich_truoc: tinh(
      'Bảng tính chi phí trích trước',
      ['Nội dung', 'Hợp đồng, nghiệm thu', 'Phần thuộc kỳ này', 'Ghi Nợ TK', 'Số tiền trích', 'Dự kiến có hóa đơn'],
      x => (x.dg ? [[x.dg, '', '', '', x.st || '', '']] : []),
    ),
    bt_gia_thanh: tinh(
      'Bảng tính giá vốn, giá thành theo đơn hàng',
      ['Đơn hàng', 'Dở dang đầu kỳ', 'Vật liệu', 'Nhân công', 'Chi phí chung', 'Dở dang cuối kỳ', 'Giá thành'],
      x => {
        const a = thang(x) + '-01',
          b = D.eom(thang(x)),
          g = new Map();
        KT.compute().lines.forEach(l => {
          if (l.date < a || l.date > b || !l.dh || !/^154/.test(l.no)) return;
          const q = g.get(l.dh) || [0, 0, 0];
          q[/^(621|152)/.test(l.co) ? 0 : /^(622|334)/.test(l.co) ? 1 : 2] += l.amt;
          g.set(l.dh, q);
        });
        return [...g].map(([k, q]) => [k, '', rnd(q[0]), rnd(q[1]), rnd(q[2]), '', rnd(q[0] + q[1] + q[2])]);
      },
    ),
    bt_doanh_thu: tinh('Bảng phân bổ doanh thu nhận trước', [
      'Khách hàng, hợp đồng',
      'Tổng tiền đã thu',
      'Số kỳ',
      'Từ tháng',
      'Đã phân bổ',
      'Kỳ này',
      'Còn lại',
    ]),
    bt_tap_hop: tinh('Bảng tập hợp chi phí theo hợp đồng, đơn hàng', ['Ngày', 'Số chứng từ', 'Nội dung', 'TK', 'Số tiền'], x =>
      x.dh
        ? KT.compute()
            .lines.filter(l => l.dh === x.dh && /^(62|154)/.test(l.no) && !l.tag)
            .map(l => [D.fmt(l.date), l.vk || l.ct || '', l.dg, l.no, l.amt])
        : [],
    ),
    bt_thue_tncn: tinh(
      'Bảng tính thuế thu nhập cá nhân',
      ['Họ tên', 'Thu nhập chịu thuế', 'Bảo hiểm', 'Giảm trừ gia cảnh', 'Thu nhập tính thuế', 'Thuế phải khấu trừ'],
      x => H.bang(thang(x)).rows.map(r => [r.e.name, r.c.tnct, r.c.bhNLD, r.c.giamTruGC, r.c.tntt, r.c.tncn]),
      'Theo biểu lũy tiến và mức giảm trừ có hiệu lực trong tháng.',
    ),
    bt_nghia_vu: tinh(
      'Bảng tổng hợp thuế, phí phải nộp trong tháng',
      ['Khoản', 'Kỳ tính', 'Phải tính', 'Sổ đã ghi', 'Còn phải nộp', 'Hạn nộp'],
      x => KT.nghiaVu(thang(x)).rows.map(r => [r.t, r.ky, r.tinh == null ? '' : r.tinh, r.so, r.con, D.fmt(r.han)]),
      'Đối chiếu tờ khai, bảng lương và sổ cái đến cuối tháng.',
    ),
    bt_tndn_quy: tinh(
      'Bảng tính thuế TNDN tạm nộp quý',
      ['Quý', 'Lãi lũy kế trước thuế', 'Điều chỉnh tăng', 'Thu nhập tính thuế', 'Thuế lũy kế', 'Tạm nộp quý này'],
      x => {
        const d = ngay(x),
          q = Math.ceil(+d.slice(5, 7) / 3);
        return KT.tax
          .cit(+d.slice(0, 4))
          .q.slice(0, q)
          .map(r => ['Quý ' + r.q, r.lnt, r.adjUp, r.taxable, r.cum, r.due]);
      },
      'Bốn quý tạm nộp không thấp hơn 80% số thuế phải nộp cả năm. Hạn nộp là ngày cuối tháng đầu quý sau.',
    ),
    bt_kpcd: tinh(
      'Bảng tính kinh phí công đoàn',
      ['Họ tên', 'Lương đóng bảo hiểm', 'Tỷ lệ', 'Số tiền'],
      x =>
        H.bang(thang(x))
          .rows.filter(r => r.c.kpcd)
          .map(r => [r.e.name, r.c.baseBH, '2%', r.c.kpcd]),
      'Doanh nghiệp đóng 2% quỹ lương làm căn cứ đóng bảo hiểm.',
    ),
    bt_nha_thau: tinh(
      'Bảng tính thuế nhà thầu',
      ['Ngày trả', 'Nhà cung cấp, nội dung', 'Số đã trả', 'Doanh thu tính thuế GTGT', 'Thuế GTGT', 'Doanh thu tính thuế TNDN', 'Thuế TNDN'],
      x => KT.nt.ky(thang(x)).rows.map(r => [D.fmt(r.ng), (r.ten ? r.ten + ': ' : '') + r.l.dg, r.tien, r.G, r.v, r.dt, r.c]),
      'Giá chưa gồm thuế, trả từ 12/3/2026: doanh thu tính thuế = số trả : (1 − tỷ lệ GTGT − tỷ lệ TNDN), hai thuế tính trên cùng doanh thu này.',
    ),
    bt_cham_nop: tinh(
      'Bảng tính tiền chậm nộp',
      ['Khoản', 'Hạn nộp', 'Số còn nợ', 'Số ngày chậm', 'Tiền chậm nộp'],
      () => KT.chamNop34().map(r => [r.t, D.fmt(r.han), r.no, r.ngay, r.tien]),
      'Mức 0,03% một ngày trên số tiền chậm nộp.',
    ),
    bt_truy_dong: tinh('Bảng tính truy đóng, bù trừ thuế, bảo hiểm', [
      'Họ tên',
      'Kỳ',
      'Mức đã đóng',
      'Mức phải đóng',
      'Chênh lệch người lao động',
      'Chênh lệch công ty',
      'Lãi chậm đóng',
    ]),
    /* ---- quy chế ---- */
    qc_tai_chinh: m(
      'qc',
      'Quy chế tài chính, chi tiêu nội bộ',
      () => [
        '<b>Điều 1. Phạm vi.</b> Áp dụng cho mọi khoản thu, chi của công ty.',
        '<b>Điều 2. Thẩm quyền duyệt chi.</b> Giám đốc duyệt mọi khoản; trưởng bộ phận duyệt đến ' + cham(12) + ' đồng.',
        '<b>Điều 3. Hình thức trả.</b> Từ ' + f(num(S().legal.tndn.nguongTienMat) || 5e6) + ' đồng phải chuyển khoản.',
        '<b>Điều 4. Công tác phí.</b> Phụ cấp ' +
          cham(12) +
          ' đồng một ngày; khách sạn tối đa ' +
          cham(12) +
          ' đồng một đêm; vé theo hạng ' +
          cham(12) +
          '.',
        '<b>Điều 5. Tiếp khách.</b> Có đề nghị, ghi rõ khách, mục đích; tối đa ' + cham(12) + ' đồng một người.',
        '<b>Điều 6. Nhân viên trả hộ.</b> Nhân viên được dùng thẻ, tài khoản cá nhân trả hộ khi có ủy quyền; hóa đơn mang tên công ty; công ty chuyển khoản hoàn lại trong ' +
          cham(4) +
          ' ngày.',
        '<b>Điều 7. Điện thoại, xăng xe.</b> Mức khoán theo chức danh: ' + cham(40) + '.',
        '<b>Điều 8. Phúc lợi.</b> Hiếu, hỷ, sinh nhật, nghỉ mát, trang phục: ' +
          cham(40) +
          '. Tổng chi phúc lợi trong năm không quá một tháng lương bình quân thực tế.',
        '<b>Điều 9. Tạm ứng.</b> Hoàn trong ' + cham(4) + ' ngày sau khi xong việc.',
        '<b>Điều 10. Hiệu lực.</b> Từ ngày ký.',
      ],
      KQD,
      { qh: 1, so2: 'QC' },
    ),
    qc_luong: m(
      'qc',
      'Quy chế trả lương, thưởng, phụ cấp',
      () => [
        '<b>Điều 1. Nguyên tắc.</b> Trả đủ, đúng hạn, không thấp hơn lương tối thiểu vùng.',
        '<b>Điều 2. Thang lương, bảng lương.</b> Theo bảng kèm quy chế, đã tham khảo ý kiến và công khai tại nơi làm việc.',
        '<b>Điều 3. Phụ cấp.</b> Trách nhiệm, ăn ca, xăng xe, điện thoại, nhà ở: ' + cham(50) + '.',
        '<b>Điều 4. Làm thêm, làm đêm.</b> Ngày thường 150%, ngày nghỉ tuần 200%, lễ tết 300%; làm đêm thêm 30%; làm thêm ban đêm thêm 20%.',
        '<b>Điều 5. Thưởng.</b> Tháng 13, lễ tết, doanh số, sáng kiến. Điều kiện, mức: ' + cham(50) + '.',
        '<b>Điều 6. Thời hạn trả.</b> Ngày ' + cham(4) + ' tháng sau, bằng chuyển khoản, kèm phiếu lương.',
        '<b>Điều 7. Khấu trừ.</b> Bảo hiểm, thuế TNCN, bồi thường không quá 30% lương thực trả mỗi tháng.',
        '<b>Điều 8. Hiệu lực.</b> Từ ngày ký.',
      ],
      KQD,
      { qh: 1, so2: 'QC' },
    ),
    qc_hach_toan: m(
      'qc',
      'Quy chế hạch toán kế toán, danh mục mẫu chứng từ',
      () => {
        const tu = Object.keys(MAU.M).filter(k => !MAU.M[k].so && !/^qc_/.test(k));
        return [
          '<b>Điều 1. Căn cứ.</b> Luật Kế toán; Thông tư 99/2025/TT-BTC Điều 3, Điều 9.',
          '<b>Điều 2. Chế độ áp dụng.</b> ' + v(KT.CHEDO[KT.cheDo(+D.today().slice(0, 4))].t) + '.',
          '<b>Điều 3. Mẫu chứng từ.</b> Dùng mẫu tại Phụ lục I cho các chứng từ có mẫu số. Công ty thiết kế thêm các mẫu ở Điều 4 vì Phụ lục I chưa có mẫu cho nghiệp vụ đó. Mọi mẫu có đủ nội dung theo Điều 16 Luật Kế toán: tên, số hiệu; ngày lập; tên, địa chỉ bên lập, bên nhận; nội dung; số lượng, đơn giá, số tiền bằng số, tổng thu chi bằng chữ; chữ ký, họ tên.',
          '<b>Điều 4. Mẫu công ty tự thiết kế:</b> ' + tu.map((k, i) => i + 1 + '. ' + E(MAU.M[k].t)).join('; ') + '.',
          '<b>Điều 5. Đánh số.</b> Theo loại giấy tờ, năm và số thứ tự liên tục. Tờ hủy vẫn giữ số.',
          '<b>Điều 6. Ký, duyệt.</b> Theo bảng phân công ký chứng từ của công ty.',
          '<b>Điều 7. Trách nhiệm.</b> Giám đốc và phụ trách kế toán chịu trách nhiệm trước pháp luật về các mẫu đã thiết kế.',
          '<b>Điều 8. Lưu trữ.</b> Chứng từ ghi sổ ít nhất 10 năm, giấy tờ quản lý ít nhất 5 năm.',
        ];
      },
      [KTT, GD],
      { qh: 1, so2: 'QC' },
    ),
  });

  /* ================= 2. NGUỒN CỦA TỪNG GIẤY TỜ ================= */
  /** nguồn: nb nội bộ lập, hb hai bên cùng ký (công ty soạn), bn bên ngoài cấp, ca tùy trường hợp */
  const NG = (KT.NGUON = { nb: ['Nội bộ lập', 'ok'], hb: ['Hai bên ký', 'info'], bn: ['Bên ngoài cấp', 'warn'], ca: ['Tùy cách trả', ''] });
  const NH = 'Tải ở ngân hàng',
    HDT = 'Tải ở trang hóa đơn điện tử, hoặc đòi bên bán',
    THUE = 'Lấy ở cổng của cơ quan thuế',
    BH = 'Lấy ở cổng của cơ quan BHXH',
    DKKD = 'Lấy ở cơ quan đăng ký kinh doanh',
    NGUOI = 'Xin người liên quan, giữ bản chụp';
  /* [mẫu chữ, nguồn, mẫu dùng, lấy ở đâu]. Đọc từ trên xuống, dòng khớp đầu tiên được dùng.
   Mẫu: tên trong KT.mau.M; P phiếu thu, chi, nhập, xuất; L:… bảng lương; R:… màn hình có sẵn */
  const LUAT = [
    [/hao phi vuot muc|^dinh muc vat tu/, 'nb', ['hao_phi_vuot']],
    [/san xuat chung khong phan bo|^cong suat binh thuong/, 'nb', ['sxc_khong_pb']],
    [/giao thang cho khach/, 'hb', ['giao_nhan']],
    [/^hop dong thau phu/, 'hb', ['hd_dich_vu']],
    [/^to khai (thue )?nha thau/, 'nb', ['bt_nha_thau'], 'Công ty khai ở cổng của cơ quan thuế, giữ thông báo chấp nhận'],
    [/^to khai (?!.*(giay nop|thong bao|quyet dinh)).*tncn/, 'nb', ['R:tncn'], 'Công ty lập, nộp điện tử, giữ thông báo chấp nhận'],
    [/^to khai (?!.*(giay nop|thong bao|quyet dinh)).*tndn/, 'nb', ['R:tndn'], 'Công ty lập, nộp điện tử, giữ thông báo chấp nhận'],
    [/^to khai hai quan$/, 'bn', [], 'Tải ở cổng của hải quan'],
    [/^phieu luong/, 'nb', ['L:phieu']],
    [/^bang thanh toan (tien )?luong/, 'nb', ['L:tl', 'L:pb']],
    [/^bang tinh thue tndn tam nop/, 'nb', ['bt_tndn_quy']],
    [/^bang tinh thue nha thau/, 'nb', ['bt_nha_thau']],
    [/^bang tinh kinh phi cong doan/, 'nb', ['bt_kpcd']],
    [/^bang tinh tien cham nop/, 'nb', ['bt_cham_nop']],
    [/^bang tong hop thue/, 'nb', ['bt_nghia_vu']],
    [/^thong bao dong quy phong chong/, 'bn', [], 'Ủy ban nhân dân hoặc quỹ của tỉnh gửi'],
    [/^so phu/, 'bn', [], NH],
    [/^giay bao co hoac bien ban/, 'ca', ['giao_nhan'], 'Tiền về thì lấy giấy báo Có, nhận hiện vật thì lập biên bản'],
    [/05 qtt|to khai (thue )?tncn|to khai khau tru/, 'nb', ['R:tncn'], 'Công ty lập, nộp điện tử, giữ thông báo chấp nhận'],
    [
      /to khai.*(thong bao|quyet dinh)|to khai.*giay nop/,
      'ca',
      ['R:gtgt'],
      'Công ty nộp tờ khai, cơ quan thuế và ngân hàng trả thông báo, giấy nộp tiền',
    ],
    [/^ly do khong co hoa don/, 'nb', ['khong_hd']],
    [/hang da ban/, 'hb', ['dai_ly']],
    [/bang ke thu mua/, 'nb', ['bk_thu_mua']],
    [/bang ke doanh so/, 'nb', ['bk_chiet_khau']],
    [/bang ke mon/, 'bn', [], 'Xin nhà hàng in kèm hóa đơn'],
    [/bang thanh toan tam ung/, 'nb', ['thanh_toan_tu', 'bk_chi_tien']],
    [/bang thanh toan cong tac phi/, 'nb', ['bang_ctp']],
    [/^bien lai|bien lai thu le phi/, 'bn', [], 'Cơ quan thu lệ phí cấp, hoặc hóa đơn của bên bán'],
    [/nha cung cap nuoc ngoai|bien nhan cua/, 'bn', [], 'Tải ở tài khoản của nhà cung cấp nước ngoài'],
    [/hoa don dien tu thue cong ty/, 'bn', [], 'Thuê công ty: hóa đơn. Thuê cá nhân: bản chụp CCCD'],
    [
      /^hoa don (gtgt xuat|ban (ra|hang|phe lieu|hoa don)|theo ky thu|dien tu tu may|dien tu den)/,
      'nb',
      ['R:hoadon'],
      'Công ty lập trên phần mềm hóa đơn điện tử',
    ],
    [
      /^hoa don (dieu chinh hoac thay the|cua lan mua cuoi)/,
      'nb',
      ['R:hoadon', 'bk_chiet_khau'],
      'Công ty lập trên phần mềm hóa đơn điện tử',
    ],
    [/^hoa don dieu chinh giam do/, 'ca', ['R:hoadon', 'tra_hang'], 'Bên bán lập. Mình là bên mua thì đòi người bán'],
    [/^hoa don cua ca hai/, 'ca', ['R:hoadon'], HDT],
    [/^(hoa don|hoa don chung tu chi|hoa don phi)/, 'bn', [], HDT],
    [
      /^(?=.*phieu (thu|chi|nhap|xuat))(?=.*(sao ke|giay bao|uy nhiem|chuyen khoan|nop tien|chung tu chi))/,
      'ca',
      ['P'],
      'Tiền mặt: in phiếu. Chuyển khoản: tải chứng từ ở ngân hàng',
    ],
    [/phieu (thu|chi|nhap|xuat)/, 'nb', ['P']],
    [/bien ban kiem ke quy/, 'nb', ['kk_quy']],
    [/kiem ke tai san|kiem ke thanh ly tai san/, 'nb', ['kk_ts', 'thanh_ly_ts']],
    [/bang ke hang ton kho|kiem ke/, 'nb', ['kk_hang']],
    [/huy hang|xac dinh hang hu/, 'nb', ['huy_hang']],
    [/quyet dinh xu ly lo/, 'nb', ['qd_chu']],
    [/quyet dinh xu ly/, 'nb', ['xu_ly']],
    [/bao hong|bien ban kiem tra/, 'nb', ['bao_hong']],
    [/tuong trinh/, 'nb', ['tuong_trinh']],
    [/uy quyen quyet toan/, 'nb', ['uq_quyet_toan'], 'Nhân viên ký'],
    [/uy quyen/, 'nb', ['uy_quyen', 'qc_tai_chinh']],
    [/de nghi tam ung/, 'nb', ['de_nghi_tu']],
    [/tiep ai/, 'nb', ['tiep_khach']],
    [/de nghi hop dong muon/, 'hb', ['muon_tien']],
    [/de nghi su dung/, 'nb', ['de_nghi_xuat']],
    [/de nghi (thanh toan|chi)/, 'nb', ['de_nghi_tt']],
    [/^to khai|quyet toan thue den|ho so de nghi hoan/, 'nb', ['R:gtgt'], 'Công ty lập, nộp điện tử, giữ thông báo chấp nhận'],
    [/^thiep|giay ra vien/, 'bn', [], NGUOI],
    [/so cong thuong/, 'bn', ['cs_ban'], 'Nộp và nhận xác nhận ở Sở Công Thương'],
    [/ubnd/, 'bn', [], 'UBND cấp xã gửi'],
    [/thong bao lai|lich tra no/, 'bn', [], NH],
    [/giam lao dong|^thong bao.*bhxh/, 'bn', [], BH],
    [/cho phep bu tru/, 'hb', ['hd_mua_ban', 'bu_tru']],
    [/chung minh khoan thu/, 'ca', ['bb_su_viec', 'phieu_kt'], 'Hợp đồng, thông báo của bên trả tiền'],
    [/cu di cong tac/, 'nb', ['cu_cong_tac', 'giay_di_duong', 'xn_cong_tac', 'bc_cong_tac']],
    [/cu di hoc/, 'nb', ['qd_dao_tao']],
    [/quyet dinh thuong/, 'nb', ['qd_thuong']],
    [/quyet dinh thoi viec/, 'hb', ['qd_thoi_viec']],
    [/quyet dinh giai the/, 'nb', ['qd_giai_the']],
    [/^thong bao tam ngung/, 'ca', ['qd_giai_the'], DKKD],
    [/chuong trinh khuyen mai|chinh sach chiet khau/, 'nb', ['cs_ban']],
    [/^quyet dinh boi thuong/, 'nb', ['xu_ly']],
    [/^quyet dinh (xu phat|hoan thue)/, 'bn', [], THUE],
    [/thong bao giai quyet che do/, 'bn', [], BH],
    [/chi quy|trich quy|chia loi nhuan|chu so huu hoi dong|^quyet dinh cua/, 'nb', ['qd_chu', 'bb_hop']],
    [/bien ban hop/, 'nb', ['bb_hop', 'qd_chu']],
    [/quy che (tai chinh ghi|su dung quy)/, 'nb', ['qc_tai_chinh']],
    [/^quy che tai chinh quy che luong/, 'nb', ['qc_luong', 'qc_tai_chinh']],
    [/hop dong thu viec/, 'hb', ['hd_thu_viec', 'hdld']],
    [/hop dong lao dong hoac quyet dinh|hop dong lao dong quyet dinh/, 'hb', ['hdld', 'qd_bo_nhiem']],
    [/cham dut hop dong lao dong/, 'hb', ['qd_thoi_viec', 'doi_chieu']],
    [/so bhxh/, 'ca', ['hdld'], BH],
    [/khoan viec|giao viec/, 'hb', ['hd_khoan']],
    [/nghiem thu bang cham cong/, 'hb', ['thanh_ly_khoan', 'nghiem_thu']],
    [/bang cham cong hoac|bang luong bang cham/, 'nb', ['L:cc', 'L:tl']],
    [/bang cham cong/, 'nb', ['L:cc']],
    [/^bang ke trich nop/, 'nb', ['L:bk']],
    [/^bang tinh chenh lech ty gia|^quyet toan chi phi/, 'nb', ['phieu_kt']],
    [/^bien ban thoa thuan hoac thanh ly/, 'hb', ['bb_su_viec', 'thanh_ly_khoan']],
    [/^bien ban doi chieu noi bo/, 'hb', ['bb_su_viec']],
    [/bang luong/, 'nb', ['L:tl', 'L:pb']],
    [/danh sach chuyen khoan hoac/, 'bn', ['L:tl'], NH],
    [/chu ky nhan tien|danh sach (nguoi nhan|nhan|ky nhan)/, 'nb', ['ds_nhan']],
    [/danh sach nguoi lao dong dong/, 'nb', ['ds_nhan']],
    [/dang ky muc dong|bang doi chieu bhxh/, 'bn', ['L:bk'], BH],
    [/bang tinh thue tncn|chung tu khau tru thue tncn hoac bang tinh/, 'nb', ['bt_thue_tncn']],
    [/can cu tru/, 'nb', ['bt_thue_tncn', 'xu_ly']],
    [/cam ket 08/, 'ca', ['R:tncn'], 'Chứng từ khấu trừ: công ty lập điện tử. Bản cam kết: in ở màn Thuế TNCN, người nhận ký'],
    [/chung tu khau tru|chung tu chi chung tu khau/, 'ca', ['R:tncn', 'P'], 'Lập chứng từ khấu trừ thuế điện tử'],
    [/dong y cua nguoi lao dong/, 'nb', ['dong_y_tru'], 'Người lao động ký'],
    [/bang tinh tro cap/, 'nb', ['tinh_tro_cap']],
    [/truy dong|bu tru$/, 'nb', ['bt_truy_dong']],
    [/bang phan bo doanh thu/, 'nb', ['bt_doanh_thu']],
    [/bang tinh khau hao/, 'nb', ['khau_hao', 'bt_phan_bo', 'thanh_ly_ts']],
    [/bang phan bo/, 'nb', ['bt_phan_bo']],
    [/ty gia cuoi ky/, 'nb', ['bt_ty_gia']],
    [/bang tinh du phong/, 'nb', ['bt_du_phong']],
    [/gia von gia thanh/, 'nb', ['bt_gia_thanh', 'pb_vat_tu']],
    [/bang tinh lai/, 'nb', ['bt_lai']],
    [/trich truoc/, 'nb', ['bt_trich_truoc']],
    [/tap hop chi phi/, 'nb', ['bt_tap_hop']],
    [/bang ke ban le/, 'nb', ['bk_ban_le', 'the_quay']],
    [/bang ke tien dien/, 'nb', ['dien_nuoc'], 'Chủ nhà ký nhận'],
    [/dinh muc (nhien|xang)|lich trinh xe/, 'nb', ['dinh_muc_xe']],
    [/the tscd/, 'nb', ['the_ts']],
    [/danh sach khach nhan/, 'nb', ['ds_khach']],
    [/doi soat cua san/, 'bn', ['doi_soat'], 'Tải ở trang bán hàng của sàn, đơn vị thanh toán'],
    [/doi soat/, 'hb', ['doi_soat']],
    [/bu tru/, 'hb', ['bu_tru']],
    [/xoa no/, 'hb', ['xoa_no']],
    [/doi chieu cong no/, 'hb', ['doi_chieu']],
    [/tra hang/, 'hb', ['tra_hang']],
    [/hang loi|giam gia/, 'hb', ['giam_gia', 'giao_nhan']],
    [/thoa thuan chuyen thanh von/, 'hb', ['no_thanh_von']],
    [/thoa thuan voi khach/, 'hb', ['bb_su_viec']],
    [/xac nhan tai tro|tang cho/, 'hb', ['tang_cho', 'boi_thuong']],
    [/thoa thuan boi thuong/, 'hb', ['boi_thuong']],
    [/ho so boi thuong|xac nhan cua cong an/, 'bn', ['boi_thuong', 'bb_su_viec'], 'Cơ quan chức năng, bảo hiểm, bên vận chuyển xác nhận'],
    [/thanh ly huy hop dong|^bien ban thanh ly/, 'hb', ['thanh_ly_hd']],
    [/truoc sua/, 'hb', ['sua_chua_ts']],
    [/ban giao so sach/, 'nb', ['ban_giao']],
    [/nghiem thu tscd/, 'hb', ['ban_giao', 'nghiem_thu']],
    [/nghiem thu/, 'hb', ['nghiem_thu']],
    [/giao nhan con dau/, 'ca', ['ban_giao'], 'Bên cung cấp giao kèm'],
    [/giay to chung minh giao dich|chung minh mua that/, 'hb', ['giao_nhan', 'hd_mua_ban', 'kiem_nghiem']],
    [/giao nhan/, 'hb', ['giao_nhan', 'kiem_nghiem']],
    [/ban giao/, 'nb', ['ban_giao']],
    [/giay to xe/, 'ca', ['hd_thue'], NGUOI],
    [/dang ky xe|cccd/, 'bn', [], NGUOI],
    [/hop dong thue tai chinh/, 'bn', [], 'Công ty cho thuê tài chính cấp'],
    [/thue nha|thue ghi|cho thue|thue hoac muon/, 'hb', ['hd_thue']],
    [/dai ly/, 'hb', ['hd_dai_ly', 'dai_ly']],
    [/tin dung|the chap|tien gui|dau tu gui/, 'bn', [], NH],
    [/hop dong vay khe uoc|vay muon/, 'hb', ['muon_tien']],
    [/dat coc|giay muon tien|dieu khoan coc/, 'hb', ['hd_dat_coc', 'muon_tien']],
    [/chuyen nhuong$/, 'hb', ['hd_chuyen_nhuong']],
    [/bao hiem$/, 'bn', [], 'Công ty bảo hiểm cấp'],
    [/dao tao/, 'hb', ['hd_dich_vu']],
    [/cam ket bao hanh/, 'nb', ['hd_mua_ban', 'bao_hanh']],
    [/phieu bao hanh/, 'nb', ['bao_hanh']],
    [/dieu khoan dich vu/, 'bn', [], 'Tải ở trang của nhà cung cấp'],
    [/dich vu|gia cong/, 'hb', ['hd_dich_vu']],
    [/bao gia|don dat hang/, 'hb', ['hd_mua_ban', 'hd_dich_vu', 'bao_gia']],
    [/van don/, 'bn', ['hd_mua_ban'], 'Đơn vị vận chuyển cấp'],
    [/^hop dong/, 'hb', ['hd_mua_ban', 'hd_dich_vu']],
    [/gop von cua chu|cam ket gop/, 'nb', ['cam_ket_gop'], 'Người góp vốn ký'],
    [/giay chung nhan phan von/, 'nb', ['cn_phan_von']],
    [/so (thanh vien|dang ky thanh vien)|danh sach thanh vien/, 'nb', ['R:vongop']],
    [/dang ky (doanh nghiep|thay doi|kinh doanh)|dieu le/, 'bn', [], DKKD],
    [/xac nhan da nhan du/, 'hb', ['xn_nhan_du']],
    [/^cam ket ngay/, 'nb', ['cam_ket_tra'], 'Người giữ tiền ký'],
    [/chuyen nham/, 'hb', ['chuyen_nham']],
    [/giai trinh/, 'nb', ['giai_trinh']],
    [/bao cao tai chinh|bang can doi/, 'nb', ['R:bctc']],
    [/c12|bhxh/, 'bn', [], BH],
    [/thong bao|ngan sach|co quan thue/, 'bn', [], THUE],
    [
      /tu 5 trieu phai chuyen khoan|chung tu (thanh toan$|thanh toan giua|tien|nop|hoan|gop|tra|cong ty|thu tien)/,
      'ca',
      ['P'],
      NH + '. Tiền mặt thì in phiếu',
    ],
    [/sao ke|giay bao|uy nhiem|chuyen khoan|nop tien|rut tien|chuyen tien|so du/, 'bn', [], NH],
    [/chung tu chi|chung tu thu/, 'ca', ['P'], NH + '. Tiền mặt thì in phiếu'],
    [/ve dien tu/, 'bn', [], NGUOI],
    [/phieu ke toan/, 'nb', ['phieu_kt']],
    [
      /ho so cua khoan|ho so cho muon|chung minh khoan thu|chung tu goc/,
      'ca',
      ['phieu_kt', 'bb_su_viec'],
      'Lấy lại hồ sơ của nghiệp vụ gốc',
    ],
  ];
  const nho = new Map();
  KT.nguon = t => {
    if (nho.has(t)) return nho.get(t);
    const n = nz(t),
      r = LUAT.find(x => x[0].test(n)),
      o = r
        ? { n: r[1], mau: r[2], noi: r[3] || (r[1] === 'nb' ? 'In mẫu, ký, lưu' : 'Công ty soạn mẫu, hai bên ký'), co: 1 }
        : { n: 'ca', mau: ['phieu_kt', 'bb_su_viec'], noi: 'Lấy từ bên liên quan hoặc tự lập' };
    nho.set(t, o);
    return o;
  };
  KT.nvPill = t => {
    const x = NG[KT.nguon(t).n];
    return '<span class="pill ' + x[1] + '" style="margin-right:4px">' + x[0] + '</span>';
  };
  KT.nvSummary = ds => {
    const c = {};
    ds.forEach(d => {
      const k = NG[KT.nguon(d.t).n][0];
      c[k] = (c[k] || 0) + 1;
    });
    return Object.keys(c)
      .map(k => c[k] + ' ' + k.toLowerCase())
      .join(', ');
  };
  MAU.cho = t => KT.nguon(t).mau.find(k => MAU.M[k]) || '';
  MAU.phieu = t => KT.nguon(t).mau.includes('P');
  KT.gt.noi = t => {
    const x = KT.nguon(t);
    return [x.n === 'bn' ? 'xin' : 'lap', x.noi];
  };

  /* ================= 3. SỔ QUẢN LÝ GIẤY TỜ ================= */
  const HS = (KT.hs = {});
  /** tình trạng: nb, hb: nhap → choky → xong; bn: cho → xong; huy giữ lại số */
  HS.TT = {
    nhap: ['Đang soạn', ''],
    choky: ['Chờ ký', 'warn'],
    cho: ['Chờ bên ngoài gửi', 'warn'],
    xong: ['Đủ, đã lưu', 'ok'],
    huy: ['Đã hủy', 'bad'],
  };
  HS.ds = () => {
    const q = (S().soql = S().soql || {});
    return (q.giayto27 = q.giayto27 || []);
  };
  HS.tim = id => HS.ds().find(r => r.id === id);
  /** ký hiệu loại giấy tờ: chữ đầu các từ trong tên mẫu */
  HS.kyHieu = k =>
    (
      MAU.M[k].so2 ||
      nz(MAU.M[k].t)
        .split(/[^a-z0-9]+/)
        .filter(w => w && !/^(va|cua|cho|tai|voi|theo|tien)$/.test(w))
        .map(w => w[0])
        .join('')
        .slice(0, 5)
    ).toUpperCase();
  /** số kế tiếp của loại đó trong năm; tờ đã hủy vẫn chiếm số */
  HS.soMoi = (k, y) => {
    const p = HS.kyHieu(k) + String(y).slice(2) + '-',
      mx = HS.ds().reduce((a, r) => (String(r.so || '').startsWith(p) ? Math.max(a, +r.so.slice(p.length) || 0) : a), 0);
    return p + String(mx + 1).padStart(3, '0');
  };
  const giu = x => {
    const o = {};
    [
      'ng',
      'dg',
      'st',
      'ten',
      'mst',
      'dc',
      'cccd',
      'hd',
      'nhd',
      'dh',
      'ma',
      'nguoi',
      'noi',
      'di',
      've',
      'phu',
      'hang',
      'kc',
      'kk',
      'ts',
      'lt',
      'dk',
      'ct',
      'bp',
      'cd',
      'ht',
      'stk',
      'daiDien',
      'hdong',
      'nhdong',
      'qd',
      'nqd',
      'thueTien',
      'viec',
      'ban',
      'tamUng',
      'thuong',
      'nhan',
    ].forEach(q => {
      if (x[q] != null && x[q] !== '') o[q] = x[q];
    });
    if (x.bt) o.bt = x.bt.map(l => ({ dg: l.dg, no: l.no, co: l.co, amt: l.amt }));
    return o;
  };
  /** thêm một tờ vào sổ. o: { mau, x, lap, ct, gt (tên giấy tờ trong hồ sơ chứng từ), h (nội dung đã sửa) } */
  /** mẫu soạn thẳng, không từ một loại giấy: lấy nguồn theo dòng luật có mẫu đó */
  const nguonMau = k => (LUAT.some(x => x[1] === 'hb' && x[2].includes(k)) ? 'hb' : 'nb');
  HS.them = o => {
    const n = o.mau ? nguonMau(o.mau) : 'bn',
      y = (o.lap || D.today()).slice(0, 4),
      r = {
        id: KT.newId(),
        n: o.gt ? KT.nguon(o.gt).n : n,
        mau: o.mau || '',
        ten: o.ten || (o.mau ? MAU.M[o.mau].t : o.gt),
        so: o.so || (o.mau ? HS.soMoi(o.mau, y) : ''),
        lap: o.lap || D.today(),
        nd: o.nd || (o.x || {}).dg || '',
        dt: (o.x || {}).ten || o.dt || '',
        st: num((o.x || {}).st || o.st),
        ct: o.ct || '',
        gt: o.gt || '',
        tt: o.tt || (o.mau ? 'nhap' : 'cho'),
        luu: o.luu || '',
        file: o.file || '',
        tao: D.today(),
      };
    if (o.x) r.x = giu(o.x);
    if (o.h) r.h = HS.sach(o.h);
    HS.ds().push(r);
    return r;
  };
  /** nội dung người dùng sửa trên giấy: chỉ giữ chữ và định dạng */
  HS.sach = h => {
    const d = new DOMParser().parseFromString(String(h), 'text/html');
    d.querySelectorAll('script,style,iframe,object,embed,link,meta,img,svg,form,input,button').forEach(e => e.remove());
    d.querySelectorAll('*').forEach(e =>
      [...e.attributes].forEach(a => {
        if (!/^(style|colspan|rowspan|class)$/i.test(a.name) || /url\s*\(|expression|javascript:/i.test(a.value)) e.removeAttribute(a.name);
      }),
    );
    return d.body.innerHTML;
  };
  HS.html = r => r.h || MAU.html(r.mau, Object.assign({}, r.x, { so: r.so, lap: r.lap }));
  /** nội dung bắt buộc của chứng từ, Luật Kế toán Điều 16: còn thiếu gì */
  HS.thieu = r => {
    const m = [],
      h = r.mau ? HS.html(r) : '';
    if (!r.so) m.push('số hiệu');
    if (!r.lap) m.push('ngày lập');
    if (r.mau) {
      if (!co().name || !co().address) m.push('tên, địa chỉ công ty');
      if (!co().giamDoc) m.push('người ký phía công ty');
      const c = (h.match(/\.{4,}/g) || []).length;
      if (c) m.push(c + ' chỗ chấm phải điền tay');
    }
    return m;
  };
  /** đổi tình trạng; đủ thì đánh dấu vào hồ sơ của chứng từ, hủy thì bỏ dấu nếu không còn tờ nào khác */
  HS.doi = (r, tt) => {
    const cu = r.tt;
    r.tt = tt;
    KT.quenGiay();
    if (tt === 'xong') r.xong = D.today();
    /* chỉ đụng dấu trong hồ sơ khi tờ này vừa đủ hoặc vừa mất hiệu lực, dấu người dùng tự đánh giữ nguyên */ if (
      r.ct &&
      r.gt &&
      (tt === 'xong' || cu === 'xong')
    ) {
      const con = HS.ds().some(q => q.ct === r.ct && q.gt === r.gt && q.tt === 'xong');
      KT.gt.co(r.ct, r.gt, con);
    }
  };
  /** hạn lưu: chứng từ ghi sổ 10 năm, giấy tờ quản lý 5 năm, tính từ hết năm kế toán */
  HS.han = r => D.iso(+(r.lap || D.today()).slice(0, 4) + (r.ct || (r.mau && MAU.M[r.mau].so) ? 10 : 5), 12, 31);
  /** giấy có thời hạn (hợp đồng, quy chế...) đếm hạn lưu từ lúc hết hiệu lực, không đếm từ ngày ký */
  HS.hanChu = r =>
    /^(hop dong|phu luc|quy che|noi quy|thang luong|dieu le|van ban uy quyen|thoa thuan)/.test(nz(r.ten))
      ? '10 năm sau khi hết hiệu lực'
      : D.fmt(HS.han(r));
  HS.treo = () => HS.ds().filter(r => /^(nhap|choky|cho)$/.test(r.tt) && D.diff(r.tao || r.lap, D.today()) > 7);
  /** số bị nhảy trong từng loại */
  HS.nhay = () => {
    const g = {};
    HS.ds().forEach(r => {
      const a = /^(.+-)(\d+)$/.exec(r.so || '');
      if (a && r.mau) (g[a[1]] = g[a[1]] || new Set()).add(+a[2]);
    });
    return Object.keys(g).flatMap(p => {
      const mx = Math.max(...g[p]),
        t = [];
      for (let i = 1; i < mx; i++) if (!g[p].has(i)) t.push(p + String(i).padStart(3, '0'));
      return t;
    });
  };
})(window);
