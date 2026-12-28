// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== MẪU GIẤY TỜ: đề nghị, quyết định, biên bản, hợp đồng để in, ký · tên dùng riêng có đuôi 26 =====
   Mỗi mẫu là một mục dữ liệu: { t: tên, so: mẫu số theo Phụ lục I Thông tư 99, than: nội dung, ky: người ký }.
   Khối nội dung: chuỗi = đoạn văn, chuỗi mở đầu “- ” = gạch đầu dòng; [nhãn, giá trị] = dòng điền; { cot, dong } = bảng;
                  { giua } = dòng in giữa; { cu: [...] } = các căn cứ, in nghiêng.
   Khung theo loại, MAU.html tự ghép nên mẫu chỉ viết phần nội dung riêng:
     quyết định  dựng bằng quyetDinh(x, {...}): thẩm quyền, căn cứ, các điều, hiệu lực, nơi nhận
     biên bản    thêm “Hôm nay, ngày…, tại…”, thành phần dự, số bản, câu kết
     hợp đồng    thêm căn cứ pháp luật, “Hôm nay…”
   Chỗ chưa có dữ liệu in dấu chấm để điền tay. Ngày lập là ngày làm giấy thật, không ghi lùi. */
(function (G) {
  'use strict';
  const KT = G.KT,
    D = KT.d,
    E = KT.esc,
    S = () => KT.S,
    f = KT.f,
    num = KT.num,
    nz = KT.imp.norm,
    co = () => S().company;
  const cham = n => '.'.repeat(n || 40),
    v = (x, n) => (x || x === 0 ? '<b>' + E(x) + '</b>' : cham(n)),
    tien = x => (x ? '<b>' + f(x) + ' đồng</b> (<i>' + KT.docTien(x) + '</i>)' : cham(50)),
    ng = d => (d ? '<b>' + D.fmt(d) + '</b>' : cham(16));
  const trong = (n, c) => Array.from({ length: n }, (_, i) => [String(i + 1)].concat(Array(c - 1).fill('')));
  const GD = ['Giám đốc', 'gd'],
    KTT = ['Kế toán trưởng', 'ktt'],
    NL = ['Người lập', 'nl'],
    TQ = ['Thủ quỹ', 'tq'];

  /* ================= KHUNG DÙNG CHUNG ================= */
  const ngayChu = d => {
    const l = d ? d.split('-') : null;
    return 'gày ' + (l ? l[2] : cham(5)) + ' tháng ' + (l ? l[1] : cham(5)) + ' năm ' + (l ? l[0] : cham(6));
  };
  const homNay = (x, sau) =>
    'Hôm nay, <i>n' + ngayChu(x.lap) + '</i>, tại ' + (E(co().address) || cham(40)) + ', ' + (sau || 'chúng tôi gồm:');
  /** người của công ty theo tên: chức danh, số định danh */
  const nguoiCT = t => S().employees.find(e => t && nz(e.name) === nz(t)) || {},
    chucCua = t =>
      nguoiCT(t).chucDanh || (t && nz(t) === nz(co().giamDoc) ? 'Giám đốc' : t && nz(t) === nz(co().ktt) ? 'Phụ trách kế toán' : '');
  /** thành phần dự của biên bản nội bộ: giám đốc, kế toán, người liên quan. Trùng người thì ghi một lần */
  const thanhPhan = x => {
    const m = new Map();
    [
      [co().giamDoc, 'Giám đốc'],
      [co().ktt || co().nguoiLap, 'Phụ trách kế toán'],
      [x.nguoi, chucCua(x.nguoi)],
    ].forEach(([t, c]) => {
      const k = nz(t || '');
      if (k && !m.has(k)) m.set(k, [t, c]);
    });
    while (m.size < 2) m.set(m.size, ['', '']);
    return [...m.values()].map(([t, c], i) => i + 1 + '. Ông, bà ' + v(t) + ', chức vụ: ' + v(c, 24));
  };
  /** các điều của hợp đồng, quyết định: mỗi mục là chuỗi, hoặc [tên điều, nội dung, khối kèm theo...] */
  const dieu = ds =>
    ds.flatMap((d, i) =>
      Array.isArray(d)
        ? ['<b>Điều ' + (i + 1) + '. ' + d[0] + '.</b> ' + (d[1] || '')].concat(d.slice(2))
        : ['<b>Điều ' + (i + 1) + '.</b> ' + d],
    );
  /** quyết định. o: { ai: người có thẩm quyền, cu: [căn cứ riêng], dieu: [...], thi: ai thi hành } */
  const quyetDinh = (x, o) =>
    [
      { giua: E(o.ai || 'GIÁM ĐỐC') + ' ' + v(co().name) },
      {
        cu: ['Luật Doanh nghiệp số 59/2020/QH14 và các luật sửa đổi, bổ sung', 'Điều lệ ' + (E(co().name) || 'công ty')].concat(o.cu || []),
      },
      { giua: 'QUYẾT ĐỊNH:' },
    ].concat(
      dieu(
        o.dieu.concat(
          'Quyết định có hiệu lực từ ngày ký. ' + (o.thi || 'Bộ phận kế toán và các cá nhân có liên quan') + ' chịu trách nhiệm thi hành.',
        ),
      ),
    );
  const CU_HD = [
      'Bộ luật Dân sự số 91/2015/QH13',
      'Luật Thương mại số 36/2005/QH11 và các luật sửa đổi, bổ sung',
      'nhu cầu và khả năng của hai bên',
    ],
    CU_LD = ['Bộ luật Lao động số 45/2019/QH14', 'nhu cầu và khả năng của hai bên'],
    CU_DS = ['Bộ luật Dân sự số 91/2015/QH13', 'nhu cầu và khả năng của hai bên'];
  /** mức phạt: Luật Thương mại giới hạn 8% phần nghĩa vụ bị vi phạm với hợp đồng ký trước 01/01/2028 */
  const phat = x =>
    'Bên vi phạm chịu phạt ' +
    cham(6) +
    '% giá trị phần nghĩa vụ bị vi phạm' +
    ((x.lap || D.today()) < '2028-01-01' ? ' (luật giới hạn tối đa 8%)' : '') +
    ' và bồi thường thiệt hại thực tế.';
  const TRANH_CHAP = [
    'Bất khả kháng, tranh chấp',
    'Bên gặp sự kiện bất khả kháng báo cho bên kia trong 03 ngày và được miễn trách nhiệm trong thời gian sự kiện kéo dài. Tranh chấp thì thương lượng trước, không được thì đưa ra Tòa án có thẩm quyền.',
  ];
  const HAI_BAN = [
    'Hiệu lực',
    'Hợp đồng có hiệu lực từ ngày ký. Sửa đổi, bổ sung phải lập phụ lục có chữ ký hai bên. Hợp đồng lập thành 02 bản có giá trị như nhau, mỗi bên giữ 01 bản.',
  ];
  /** hai bên của hợp đồng, biên bản. caNhan: bên B là người, không có người đại diện */
  const BEN = (x, caNhan) =>
    [
      ['<b>Bên A</b>', v(co().name)],
      ['Mã số thuế', v(co().mst, 20)],
      ['Địa chỉ', v(co().address)],
      ['Đại diện', v(co().giamDoc) + ', chức vụ Giám đốc'],
      ['Tài khoản', co().tknh ? v(co().tknh) + (co().nganHang ? ', ' + E(co().nganHang) : '') : cham(30)],
      ['<b>Bên B</b>', v(x.ten)],
      [caNhan ? 'Số CCCD, mã số thuế' : 'Mã số thuế hoặc CCCD', v(caNhan ? x.cccd || x.mst : x.mst || x.cccd, 24)],
      ['Địa chỉ', v(x.dc)],
    ].concat(caNhan ? [['Điện thoại', v(x.sdt, 20)]] : [['Đại diện', v(x.daiDien, 30) + ', chức vụ ' + cham(20)]], [
      ['Tài khoản', v(x.stk, 30)],
    ]);
  /** bên cho vay, bên vay: đọc từ bút toán, tiền vào công ty thì công ty là bên vay */
  const VAY = x => {
    const b = (x.bt || [])[0] || {},
      vao = /^11/.test(b.no),
      ra = /^11/.test(b.co),
      A = v(co().name),
      B = v(x.ten);
    return vao ? [B, A] : ra ? [A, B] : [cham(30), cham(30)];
  };
  /** bảng hàng hóa có giá, cộng cả thuế, đủ cho hợp đồng, nghiệm thu */
  const bangHang = x => {
    const H = x.hang || [],
      th = num(x.thueTien),
      cong = num(x.st);
    return {
      cot: ['STT', 'Nội dung', 'ĐVT', 'Khối lượng', 'Đơn giá', 'Thành tiền'],
      dong: (H.length
        ? H.map((h, i) => [String(i + 1), h.ten, h.dvt, h.sl, h.dg, h.tt])
        : [
            ['1', x.dg || '', '', '', '', cong ? cong - th : ''],
            ['2', '', '', '', '', ''],
          ]
      ).concat(th ? [['', 'Thuế GTGT', '', '', '', th]] : [], cong ? [['', 'Cộng', '', '', '', cong]] : []),
    };
  };

  /* ================= CÔNG TÁC ================= */
  /** việc phải làm khi đi công tác. Diễn giải của khoản chi (tiền phòng, vé, phụ cấp) không phải là nội dung công việc nên để người lập ghi */
  const viecCT = x => (/cong tac phi|luu tru|tien phong|khach san|^ve |phu cap|tien xe|vetc|xang/.test(nz(x.dg || '')) ? '' : x.dg),
    soNgay = x => (x.di && x.ve && x.ve >= x.di ? D.diff(x.di, x.ve) + 1 : 0);
  const thoiGian = x => 'từ ngày ' + ng(x.di) + ' đến ngày ' + ng(x.ve) + (soNgay(x) ? ' (' + soNgay(x) + ' ngày)' : ''),
    quyChe = 'Quy chế tài chính của công ty',
    nguoiDi = x => v(x.nguoi) + ', chức vụ ' + v(x.cd || chucCua(x.nguoi), 24);
  /** các khoản chi của chuyến đi: tên khoản gọn, bỏ người nhận và tên người đi đã ghi ở chỗ khác */
  const chiCT = x =>
      (x.kc || [])
        .filter(k => num(k[2]))
        .map(k => {
          let t = String(k[0] || '');
          if (x.nguoi) t = t.replace(' – ' + x.nguoi, '');
          t = t
            .replace(/^công tác phí\s*[:,–-]\s*/i, '')
            .replace(/\s*\((chuyển|trả)[^)]*\)/i, '')
            .trim();
          return [t.charAt(0).toUpperCase() + t.slice(1) || 'Công tác phí', k[1], k[2]];
        }),
    nhanCT = x => (x.nhanTien ? ', trả cho ' + E(x.nhanTien) : '');
  /** tài sản trong danh mục mà diễn giải nhắc tới */
  const taiSan = x => S().assets.find(a => a.name && nz(x.dg || '').includes(nz(a.name))) || {};

  /* ================= CÁC MẪU ================= */
  const M = {
    de_nghi_tt: {
      t: 'Giấy đề nghị thanh toán',
      so: '05-TT',
      nhom: 'Thu, chi',
      ky: [['Người đề nghị', ''], KTT, GD],
      than: x => [
        'Kính gửi: Giám đốc ' + v(co().name),
        ['Người đề nghị', cham(40)],
        ['Bộ phận', cham(40)],
        ['Nội dung thanh toán', v(x.dg)],
        ['Trả cho', v(x.ten)],
        ['Phục vụ đơn hàng, công việc', v(x.dh)],
        ['Số tiền', tien(x.st)],
        [
          'Hình thức',
          (x.ht ? '<b>' + x.ht + '</b>' : 'Chuyển khoản / tiền mặt') + (x.ht === 'Tiền mặt' ? '' : '. Số tài khoản nhận: ' + v(x.stk, 30)),
        ],
        'Chứng từ kèm theo: hóa đơn số ' + v(x.hd, 14) + (x.nhd ? ' ngày ' + ng(x.nhd) : '') + '; giấy tờ khác: ' + cham(30),
        'Người đề nghị cam đoan khoản chi phục vụ công việc của công ty, hóa đơn ghi đúng tên và mã số thuế công ty.',
      ],
    },
    de_nghi_tu: {
      t: 'Giấy đề nghị tạm ứng',
      nhom: 'Thu, chi',
      so: '03-TT',
      ky: [GD, KTT, ['Người đề nghị', '']],
      than: x => [
        'Kính gửi: Giám đốc ' + v(co().name),
        ['Tên tôi là', v(x.nguoi || x.ten)],
        ['Bộ phận', v(x.bp || x.cd)],
        ['Đề nghị cho tạm ứng số tiền', tien(x.st)],
        ['Lý do tạm ứng', v(x.dg)],
        { cot: ['STT', 'Khoản dự kiến chi', 'Số tiền dự kiến'], dong: trong(3, 3) },
        ['Hình thức nhận', x.ht ? '<b>' + x.ht + '</b>' : 'Chuyển khoản / tiền mặt'],
        ['Thời hạn thanh toán', cham(16)],
        'Tôi nộp hóa đơn, chứng từ và hoàn lại tiền thừa đúng hạn trên. Quá hạn thì công ty trừ vào lương sau khi tôi đồng ý bằng văn bản.',
      ],
    },
    thanh_toan_tu: {
      t: 'Giấy thanh toán tiền tạm ứng',
      nhom: 'Thu, chi',
      so: '04-TT',
      than: x => {
        const chi = (x.kc || []).filter(k => num(k[2])),
          da = num(x.tamUng),
          tc = chi.reduce((s, k) => s + num(k[2]), 0) + num(x.thueTien),
          co0 = chi.length > 0;
        return [
          ['Người thanh toán', v(x.ten)],
          ['Bộ phận', cham(40)],
          {
            cot: ['STT', 'Diễn giải', 'Số tiền'],
            dong: [
              ['I', 'Số tiền tạm ứng', da || (co0 ? '' : x.st || '')],
              ['', '1. Tạm ứng kỳ trước chưa chi hết', ''],
              ['', '2. Tạm ứng kỳ này', da || (co0 ? '' : x.st || '')],
              ['II', 'Số tiền đã chi (kèm hóa đơn)', co0 ? tc : ''],
            ].concat(
              co0
                ? chi
                    .map((k, n) => ['', n + 1 + '. ' + k[0] + (k[1] && !String(k[0]).includes(k[1]) ? ', hóa đơn số ' + k[1] : ''), k[2]])
                    .concat(x.thueTien ? [['', 'Thuế GTGT', x.thueTien]] : [])
                : [
                    ['', '1. Chứng từ số', ''],
                    ['', '2. Chứng từ số', ''],
                  ],
              [['III', 'Chênh lệch: nộp lại hoặc chi thêm', da && co0 ? (da > tc ? 'Nộp lại ' : 'Chi thêm ') + f(Math.abs(da - tc)) : '']],
            ),
          },
        ];
      },
      ky: [GD, KTT, ['Người thanh toán', '']],
    },
    uy_quyen: {
      t: 'Giấy ủy quyền mua hàng, chi hộ công ty',
      nhom: 'Thu, chi',
      qh: 1,
      ky: [['Người được ủy quyền', ''], GD],
      than: x => {
        const t = x.nguoi || x.ten;
        return [
          { cu: ['Bộ luật Dân sự số 91/2015/QH13', quyChe] },
          ['<b>Bên ủy quyền</b>', v(co().name) + ', mã số thuế ' + v(co().mst, 14)],
          ['Đại diện', v(co().giamDoc) + ', chức vụ Giám đốc'],
          ['<b>Người được ủy quyền</b>', v(t) + ', chức vụ ' + v(chucCua(t), 20)],
          ['Số CCCD', v(nguoiCT(t).cccd || x.cccd, 16)],
        ].concat(
          dieu([
            [
              'Nội dung',
              'Người được ủy quyền thay mặt công ty mua hàng, dịch vụ và trả tiền bằng thẻ hoặc tài khoản cá nhân: ' + v(x.dg) + '.',
            ],
            [
              'Giới hạn',
              'Tổng giá trị không quá ' +
                (x.st ? tien(x.st) : cham(30)) +
                '. Thời hạn ủy quyền từ ' +
                cham(12) +
                ' đến ' +
                cham(12) +
                '. Không được ủy quyền lại.',
            ],
            [
              'Chứng từ',
              'Hóa đơn phải ghi tên, địa chỉ, mã số thuế công ty. Người được ủy quyền nộp hóa đơn và sao kê thẻ, tài khoản trong ' +
                cham(4) +
                ' ngày sau khi mua.',
            ],
            ['Hoàn tiền', 'Công ty chuyển khoản trả lại đúng số đã chi trong ' + cham(4) + ' ngày kể từ khi nhận đủ chứng từ.'],
          ]),
        );
      },
    },
    tiep_khach: {
      t: 'Đề nghị chi tiếp khách, hội nghị',
      nhom: 'Thu, chi',
      ky: [['Người đề nghị', ''], KTT, GD],
      than: x => [
        'Kính gửi: Giám đốc ' + v(co().name),
        ['Người đề nghị', cham(40)],
        ['Khách mời, đơn vị', cham(40)],
        ['Mục đích, nội dung làm việc', v(x.dg)],
        ['Thời gian, địa điểm', ng(x.ng) + ', ' + cham(40)],
        { cot: ['STT', 'Người tham dự', 'Đơn vị, chức vụ'], dong: trong(4, 3) },
        ['Số tiền', tien(x.st)],
        ['Hóa đơn', 'Số ' + v(x.hd, 14) + ' của ' + v(x.ten) + ', kèm bảng kê món'],
        ['Kết quả làm việc', cham(50)],
      ],
    },
    cu_cong_tac: {
      t: 'Quyết định cử đi công tác',
      vv: 'cử người đi công tác',
      nhom: 'Công tác',
      qh: 1,
      so2: 'QĐ',
      ky: [['', ''], GD],
      than: x =>
        quyetDinh(x, {
          cu: [quyChe, 'yêu cầu công việc'],
          thi: 'Người được cử và bộ phận kế toán',
          dieu: [
            [
              'Người đi, nơi đến',
              'Cử ông, bà ' + nguoiDi(x) + ', số CCCD ' + v(nguoiCT(x.nguoi).cccd, 16) + ', đi công tác:',
              '- Nơi đến: ' + v(x.noi),
              '- Thời gian: ' + thoiGian(x),
              '- Nội dung công việc: ' + v(viecCT(x), 60),
              '- Phương tiện đi lại: ' + v(x.phuongTien, 30),
            ],
            ['Chi phí công ty trả', '', '- Đi lại, chỗ ở: theo vé, hóa đơn thực tế, trong mức của ' + quyChe + '.'].concat(
              chiCT(x).map(
                k =>
                  '- Đã chi: ' +
                  E(k[0]) +
                  ' ' +
                  '<b>' +
                  f(num(k[2])) +
                  ' đồng</b>' +
                  nhanCT(x) +
                  (k[1] ? ', hóa đơn số ' + E(k[1]) : '') +
                  '.',
              ),
              [
                '- Phụ cấp công tác: ' +
                  (x.phu ? '<b>' + f(x.phu) + ' đồng</b>' : cham(16)) +
                  ' một ngày' +
                  (soNgay(x) && x.phu ? ', ' + soNgay(x) + ' ngày là <b>' + f(x.phu * soNgay(x)) + ' đồng</b>' : '') +
                  '.',
                '- Khoản từ ' + f(num(S().legal.tndn.nguongTienMat) || 5e6) + ' đồng thì chuyển khoản hoặc trả bằng thẻ.',
              ],
            ),
            [
              'Quyền và trách nhiệm của người được cử',
              'Hưởng nguyên lương trong những ngày đi công tác. Trong 05 ngày làm việc sau khi về, nộp giấy đi đường có xác nhận của nơi đến, vé, hóa đơn ghi tên và mã số thuế công ty, báo cáo kết quả để thanh toán.',
            ],
          ],
        }),
    },
    xn_cong_tac: {
      t: 'Giấy xác nhận đã đi công tác',
      nhom: 'Công tác',
      qh: 1,
      so2: 'GXN',
      ky: [['Người đi công tác', ''], GD],
      than: x => [
        v(co().name) + ' xác nhận:',
        ['Ông, bà', nguoiDi(x)],
        ['Đã đi công tác tại', v(x.noi)],
        ['Thời gian', thoiGian(x)],
        ['Công việc đã làm', v(viecCT(x), 60)],
        ['Người giao việc', v(co().giamDoc)],
        {
          cot: ['STT', 'Khoản chi của chuyến đi', 'Số hóa đơn, vé', 'Số tiền'],
          dong: chiCT(x).length
            ? chiCT(x).map((k, i) => [String(i + 1), k[0] + (x.nhanTien ? ' (' + x.nhanTien + ')' : ''), k[1] || '', num(k[2])])
            : trong(3, 4),
        },
        ['Bằng chứng kèm theo', 'vé, hóa đơn chỗ ở, tin nhắn giao việc, xác nhận của nơi đến: ' + cham(30)],
        ['Lý do chưa có quyết định', cham(50)],
        'Người đi công tác và giám đốc chịu trách nhiệm về nội dung xác nhận.',
      ],
    },
    giay_di_duong: {
      t: 'Giấy đi đường, phiếu công tác',
      nhom: 'Công tác',
      ky: [['Người đi công tác', ''], ['Phụ trách bộ phận', ''], GD],
      than: x => [
        ['Cấp cho', nguoiDi(x)],
        ['Được cử đi công tác tại', v(x.noi)],
        ['Theo quyết định số', cham(20)],
        ['Thời gian', thoiGian(x)],
        ['Nội dung công việc', v(viecCT(x), 50)],
        {
          cot: ['Nơi đi, nơi đến', 'Ngày giờ', 'Phương tiện', 'Độ dài (km)', 'Số ngày ở', 'Lý do lưu trú', 'Nơi đến xác nhận, đóng dấu'],
          dong: [
            ['Nơi đi', x.di ? D.fmt(x.di) : '', x.phuongTien || '', '', '', '', ''],
            ['Nơi đến' + (x.noi ? ': ' + x.noi : ''), x.di ? D.fmt(x.di) : '', '', '', soNgay(x) || '', '', ''],
            ['Nơi đi' + (x.noi ? ': ' + x.noi : ''), x.ve ? D.fmt(x.ve) : '', x.phuongTien || '', '', '', '', ''],
            ['Nơi đến', x.ve ? D.fmt(x.ve) : '', '', '', '', '', ''],
          ],
        },
        ['Vé người', cham(12) + ' vé, ' + cham(12) + ' đồng'],
        ['Vé cước', cham(12) + ' vé, ' + cham(12) + ' đồng'],
        ['Phòng nghỉ', cham(12) + ' đêm, ' + cham(12) + ' đồng'],
        'Hẹn nộp giấy này cùng hóa đơn trong 05 ngày làm việc sau khi về.',
      ],
    },
    bang_ctp: {
      t: 'Bảng thanh toán công tác phí',
      nhom: 'Công tác',
      ky: [['Người thanh toán', ''], KTT, GD],
      than: x => {
        const n = soNgay(x),
          pc = num(x.phu) * n,
          C = chiCT(x),
          tong = num(x.st) + (C.some(k => /phụ cấp/i.test(k[0])) ? 0 : pc);
        return [
          ['Người đi công tác', v(x.nguoi)],
          ['Chức vụ', v(x.cd || chucCua(x.nguoi), 24)],
          ['Theo quyết định số', cham(20)],
          ['Nơi đến', v(x.noi)],
          ['Thời gian', ng(x.di) + ' đến ' + ng(x.ve) + (n ? ' (' + n + ' ngày)' : '')],
          {
            cot: ['STT', 'Khoản chi', 'Trả cho', 'Số hóa đơn, vé', 'Số tiền'],
            dong: C.length
              ? C.map((k, i) => [String(i + 1), k[0], x.nhanTien || '', k[1] || '', num(k[2])]).concat(
                  pc && tong !== num(x.st) ? [[String(C.length + 1), 'Phụ cấp công tác ' + n + ' ngày × ' + f(x.phu), '', '', pc]] : [],
                  [['', 'Cộng', '', '', tong]],
                )
              : [
                  ['1', 'Vé xe, tàu, máy bay', '', '', ''],
                  ['2', 'Chỗ ở', '', '', ''],
                  ['3', 'Phụ cấp công tác', '', '', ''],
                  ['4', 'Khác', '', '', ''],
                  ['', 'Cộng', '', '', num(x.st) || ''],
                ],
          },
          ['Tổng cộng', tien(tong)],
          ['Đã tạm ứng', cham(24)],
          ['Công ty trả thẳng cho nơi cung cấp', x.nhanTien && x.st ? tien(num(x.st)) : cham(24)],
          ['Còn được nhận hoặc phải nộp lại', cham(24)],
          ['Kèm theo', 'giấy đi đường, vé, hóa đơn: ' + cham(6) + ' tờ'],
        ];
      },
    },
    bc_cong_tac: {
      t: 'Báo cáo kết quả công tác',
      nhom: 'Công tác',
      ky: [['Người báo cáo', ''], GD],
      than: x => [
        'Kính gửi: Giám đốc ' + v(co().name),
        ['Người báo cáo', nguoiDi(x)],
        ['Nơi đến, thời gian', v(x.noi) + ', ' + thoiGian(x)],
        ['Nhiệm vụ được giao', v(viecCT(x), 50)],
        {
          cot: ['Ngày', 'Nơi làm việc, người gặp', 'Việc đã làm', 'Kết quả'],
          dong: Array.from({ length: Math.min(Math.max(soNgay(x), 3), 7) }, (_, i) => [
            x.di && i < soNgay(x) ? D.fmt(D.addDays(x.di, i)) : '',
            '',
            '',
            '',
          ]),
        },
        ['Việc chưa xong, đề xuất', cham(50)],
        ['Tài liệu mang về', cham(40)],
      ],
    },
    hd_dich_vu: {
      t: 'Hợp đồng dịch vụ',
      nhom: 'Mua, bán',
      qh: 1,
      so2: 'HĐDV',
      ky: [
        ['Đại diện Bên B', ''],
        ['Đại diện Bên A', 'gd'],
      ],
      than: x => {
        const [giao, nhan] = x.ban ? ['Bên B', 'Bên A'] : ['Bên A', 'Bên B'];
        return BEN(x).concat(
          'Hai bên thống nhất ký hợp đồng với các điều khoản sau:',
          dieu([
            [
              'Công việc',
              nhan + ' thực hiện cho ' + giao + ': ' + v(x.dg) + (x.dh ? ', phục vụ đơn hàng ' + v(x.dh) : '') + '.',
              bangHang(x),
            ],
            ['Thời gian, địa điểm', 'Từ ' + cham(12) + ' đến ' + cham(12) + ', tại ' + cham(24) + '.'],
            [
              'Giá và thanh toán',
              'Tổng giá trị ' +
                tien(x.st) +
                (x.thueTien ? ', đã gồm thuế GTGT' : ', thuế GTGT: ' + cham(10)) +
                '. Tạm ứng ' +
                cham(6) +
                '%, phần còn lại chuyển khoản trong ' +
                cham(4) +
                ' ngày sau khi nghiệm thu và nhận hóa đơn.',
            ],
            ['Trách nhiệm của ' + giao, 'Cung cấp thông tin, mặt bằng cần thiết; nghiệm thu và trả tiền đúng hạn.'],
            [
              'Trách nhiệm của ' + nhan,
              'Làm đúng nội dung, chất lượng, thời hạn; giữ bí mật thông tin; giao hóa đơn hợp lệ khi hoàn thành.',
            ],
            [
              'Nghiệm thu',
              'Hai bên lập biên bản nghiệm thu khi xong từng phần hoặc toàn bộ. Phần chưa đạt, ' + nhan + ' sửa bằng chi phí của mình.',
            ],
            ['Vi phạm', phat(x)],
            TRANH_CHAP,
            HAI_BAN,
          ]),
        );
      },
    },
    hd_khoan: {
      t: 'Hợp đồng giao khoán',
      so: '05-LĐTL',
      nhom: 'Người lao động',
      qh: 1,
      so2: 'HĐGK',
      cu: CU_DS,
      ky: [
        ['Bên nhận khoán', ''],
        ['Đại diện bên giao khoán', 'gd'],
      ],
      than: x =>
        BEN(x, 1).concat(
          'Hai bên thống nhất giao khoán công việc như sau:',
          dieu([
            [
              'Công việc khoán',
              v(x.dg) + (x.dh ? ', đơn hàng ' + v(x.dh) : '') + '.',
              {
                cot: ['STT', 'Hạng mục', 'ĐVT', 'Khối lượng', 'Đơn giá khoán', 'Thành tiền'],
                dong: x.st
                  ? [
                      ['1', x.dg || '', '', '', '', num(x.st)],
                      ['2', '', '', '', '', ''],
                    ]
                  : trong(2, 6),
              },
            ],
            [
              'Thời hạn',
              'Từ ' + cham(12) + ' đến ' + cham(12) + '. Bên B tự sắp xếp thời gian, dụng cụ và tự chịu trách nhiệm về kết quả.',
            ],
            [
              'Tiền khoán, thuế',
              tien(x.st) +
                ', chưa trừ thuế thu nhập cá nhân. Bên A khấu trừ thuế theo quy định, chuyển khoản phần còn lại trong ' +
                cham(4) +
                ' ngày sau nghiệm thu.',
            ],
            ['Nghiệm thu', 'Hai bên lập biên bản nghiệm thu khối lượng. Phần không đạt Bên B làm lại, không tính thêm tiền.'],
            ['An toàn', 'Bên B tuân thủ quy định an toàn tại nơi làm việc của Bên A.'],
            [
              'Tính chất hợp đồng',
              'Bên B không chịu sự quản lý giờ giấc, điều hành như người lao động của Bên A. Công việc thực tế có trả lương và chịu điều hành thường xuyên thì phải ký hợp đồng lao động.',
            ],
            HAI_BAN,
          ]),
        ),
    },
    nghiem_thu: {
      t: 'Biên bản nghiệm thu',
      nhom: 'Mua, bán',
      qh: 1,
      ky: x => [
        ['Đại diện bên giao việc', x.ban ? '' : 'gd'],
        ['Đại diện bên nhận việc', x.ban ? 'gd' : ''],
      ],
      than: x =>
        BEN(x).concat([
          ['Công việc nghiệm thu', v(x.dg)],
          ['Theo hợp đồng số', cham(24)],
          ['Thời gian thực hiện', 'từ ' + cham(12) + ' đến ' + cham(12)],
          bangHang(x),
          ['Chất lượng', '☐ Đạt &nbsp; ☐ Chưa đạt, phần cần sửa và thời hạn: ' + cham(30)],
          ['Giá trị nghiệm thu', tien(x.st)],
          ['Đã tạm ứng', cham(24)],
          ['Còn phải thanh toán', cham(24)],
          ['Kết luận', '☐ Chấp nhận nghiệm thu &nbsp; ☐ Không chấp nhận'],
          'Biên bản là căn cứ để lập hóa đơn và thanh toán.',
        ]),
    },
    giao_nhan: {
      t: 'Biên bản giao nhận hàng',
      nhom: 'Mua, bán',
      qh: 1,
      ky: [
        ['Bên giao', ''],
        ['Bên nhận', ''],
      ],
      than: x =>
        BEN(x).concat([
          ['Theo hợp đồng số', cham(20)],
          ['Địa điểm giao, phương tiện', cham(40)],
          {
            cot: ['STT', 'Tên hàng', 'ĐVT', 'Theo hóa đơn', 'Thực giao', 'Thiếu, hư', 'Ghi chú'],
            dong: x.hang && x.hang.length ? x.hang.map((h, i) => [String(i + 1), h.ten, h.dvt, h.sl, '', '', '']) : trong(4, 7),
          },
          ['Tình trạng hàng, bao bì', cham(40)],
          ['Giấy tờ giao kèm', 'hóa đơn, phiếu bảo hành, chứng nhận chất lượng: ' + cham(20)],
          'Bên nhận đã kiểm đếm. Rủi ro về hàng chuyển sang bên nhận từ lúc ký biên bản. Lỗi ẩn bên trong thì báo trong thời hạn bảo hành.',
        ]),
    },
    ban_giao: {
      t: 'Biên bản giao nhận tài sản cố định, công cụ',
      nhom: 'Kho, tài sản',
      so: '01-TSCĐ',
      ky: [['Người nhận', ''], ['Người giao', ''], KTT, GD],
      than: x => {
        const a = taiSan(x);
        return [
          ['Bên giao', v(co().name)],
          ['Đại diện bên giao', cham(30)],
          ['Người, bộ phận nhận sử dụng', v(x.nguoi)],
          ['Địa điểm giao nhận', v(co().address)],
          {
            cot: [
              'STT',
              'Tên, ký mã hiệu',
              'Mã tài sản',
              'Nước, năm sản xuất',
              'Năm đưa vào dùng',
              'Số lượng',
              'Nguyên giá',
              'Tài liệu kèm theo',
            ],
            dong: [
              ['1', a.name || x.dg || '', a.code || '', '', (a.batDau || '').slice(0, 4), '', num(a.nguyenGia) || x.st || '', ''],
              ['2', '', '', '', '', '', '', ''],
            ],
          },
          '<b>Dụng cụ, phụ tùng kèm theo</b>',
          { cot: ['STT', 'Dụng cụ, phụ tùng', 'ĐVT', 'Số lượng', 'Giá trị'], dong: trong(2, 5) },
          ['Tình trạng khi giao', cham(40)],
          'Người nhận giữ gìn, dùng đúng mục đích, báo ngay khi hư hoặc mất. Làm hư, mất do lỗi của mình thì bồi thường theo quy định.',
        ];
      },
    },
    tra_hang: {
      t: 'Biên bản trả lại hàng',
      nhom: 'Mua, bán',
      qh: 1,
      ky: [
        ['Đại diện bên trả', ''],
        ['Đại diện bên nhận lại', ''],
      ],
      than: x =>
        BEN(x).concat([
          ['Theo hóa đơn', 'Số ' + v(x.hd, 14) + ', ngày ' + ng(x.nhd)],
          { cot: ['STT', 'Tên hàng', 'ĐVT', 'Số lượng trả', 'Đơn giá', 'Thành tiền', 'Lỗi'], dong: trong(3, 7) },
          ['Lý do trả', v(x.dg)],
          ['Tổng tiền hàng trả, gồm thuế', tien(x.st)],
          ['Cách xử lý', '☐ Trừ công nợ &nbsp; ☐ Hoàn tiền &nbsp; ☐ Đổi hàng, hạn giao lại: ' + cham(12)],
          ['Hóa đơn', '☐ Bên bán lập hóa đơn điều chỉnh giảm &nbsp; ☐ Bên mua lập hóa đơn trả hàng'],
          ['Chi phí vận chuyển trả hàng', cham(16) + ', do ' + cham(16) + ' chịu'],
        ]),
    },
    giam_gia: {
      t: 'Biên bản thỏa thuận giảm giá',
      nhom: 'Mua, bán',
      qh: 1,
      ky: [
        ['Đại diện bên mua', ''],
        ['Đại diện bên bán', ''],
      ],
      than: x =>
        BEN(x).concat([
          ['Theo hóa đơn', 'Số ' + v(x.hd, 14) + ', ngày ' + ng(x.nhd)],
          ['Lý do giảm', v(x.dg)],
          { cot: ['STT', 'Mặt hàng', 'Đơn giá cũ', 'Đơn giá mới', 'Số lượng', 'Tiền giảm, chưa thuế'], dong: trong(2, 6) },
          ['Số tiền giảm, chưa thuế', tien(x.st)],
          ['Thuế GTGT giảm theo', cham(20)],
          ['Cách trả phần giảm', 'Trừ công nợ / hoàn tiền: ' + cham(20)],
          'Bên bán lập hóa đơn điều chỉnh giảm. Hai bên khai thuế theo hóa đơn điều chỉnh.',
        ]),
    },
    boi_thuong: {
      t: 'Biên bản thỏa thuận bồi thường',
      nhom: 'Mua, bán',
      qh: 1,
      ky: [
        ['Đại diện Bên B', ''],
        ['Đại diện Bên A', 'gd'],
      ],
      than: x =>
        BEN(x).concat([
          ['Sự việc', v(x.dg)],
          ['Thời gian, địa điểm xảy ra', cham(40)],
          ['Căn cứ', 'Hợp đồng số ' + cham(16) + ', điều ' + cham(6)],
          ['Bên bồi thường', cham(30)],
          {
            cot: ['STT', 'Thiệt hại', 'Cách tính', 'Số tiền'],
            dong: x.st
              ? [
                  ['1', x.dg || '', '', num(x.st)],
                  ['2', '', '', ''],
                ]
              : trong(3, 4),
          },
          ['Giá trị bồi thường', tien(x.st)],
          ['Hình thức, thời hạn', 'Chuyển khoản / giao hàng thay thế / trừ công nợ: ' + cham(20) + ', trước ngày ' + cham(12)],
          'Sau khi nhận đủ, hai bên không còn khiếu nại về sự việc này.',
        ]),
    },
    kk_quy: {
      t: 'Bảng kiểm kê quỹ tiền mặt',
      nhom: 'Kiểm kê',
      so: '08a-TT',
      than: x => {
        const q = x.kk || {},
          d = q.dem || {},
          M0 = KT.kk.MENH,
          co0 = Object.keys(d).length;
        return [
          ['Thời điểm kiểm kê', (x.ng ? ng(x.ng) : cham(16)) + ', lúc ' + cham(8)],
          ['Người kiểm kê, chứng kiến', cham(50)],
          {
            cot: ['Mệnh giá', 'Số tờ', 'Thành tiền'],
            dong: M0.map(m => [f(m), co0 ? num(d[m]) : '', co0 ? m * num(d[m]) : '']).concat([['Cộng', '', co0 ? q.tong : '']]),
          },
          ['Số dư trên sổ quỹ', q.so != null ? tien(q.so) : cham(30)],
          ['Chênh lệch', q.lech == null ? cham(30) : q.lech ? (q.lech > 0 ? 'Thừa ' : 'Thiếu ') + tien(Math.abs(q.lech)) : '<b>Khớp</b>'],
          ['Lý do, cách xử lý', cham(60)],
        ];
      },
      ky: [TQ, ['Người chứng kiến', ''], KTT, GD],
    },
    kk_hang: {
      t: 'Biên bản kiểm kê hàng tồn kho',
      nhom: 'Kiểm kê',
      so: '05-VT',
      than: x => [
        ['Thời điểm kiểm kê', x.ng ? ng(x.ng) : cham(16)],
        ['Ban kiểm kê', cham(60)],
        {
          cot: ['STT', 'Mã, tên hàng', 'ĐVT', 'Theo sổ', 'Thực đếm', 'Thừa (+), thiếu (−)', 'Giá trị chênh lệch', 'Phẩm chất'],
          dong: (x.hang || []).length
            ? x.hang.map((h, i) => [
                String(i + 1),
                h.vt + ' ' + h.ten,
                h.dvt || '',
                h.so == null ? '' : h.so,
                h.dem == null ? '' : h.dem,
                h.lech == null ? '' : h.lech,
                h.lech ? KT.rnd(h.lech * h.dg) : '',
                '',
              ])
            : trong(5, 8),
        },
        ['Nguyên nhân chênh lệch', cham(60)],
        ['Đề nghị xử lý', cham(60)],
      ],
      ky: [['Thủ kho', ''], ['Người chứng kiến', ''], KTT, GD],
    },
    kk_ts: {
      t: 'Biên bản kiểm kê tài sản, công cụ',
      nhom: 'Kiểm kê',
      so: '05-TSCĐ',
      than: x => [
        ['Thời điểm kiểm kê', x.ng ? ng(x.ng) : cham(16)],
        ['Ban kiểm kê', cham(60)],
        {
          cot: ['STT', 'Mã, tên', 'Loại', 'Nguyên giá', 'Còn hay mất', 'Tình trạng', 'Người giữ'],
          dong: (x.ts || []).length
            ? x.ts.map((h, i) => [String(i + 1), h.ma + ' ' + h.ten, h.loai, h.ng, h.con === 1 ? 'Còn' : h.con === 0 ? 'Mất' : '', '', ''])
            : trong(5, 7),
        },
        ['Đề nghị xử lý', cham(60)],
      ],
      ky: [['Người giữ tài sản', ''], ['Người chứng kiến', ''], KTT, GD],
    },
    huy_hang: {
      t: 'Biên bản hủy hàng hư, hết hạn',
      nhom: 'Kiểm kê',
      ky: [['Thủ kho', ''], ['Người chứng kiến', ''], KTT, GD],
      than: x => [
        ['Căn cứ', 'Quyết định hủy hàng số ' + cham(14) + ', biên bản kiểm kê số ' + cham(14)],
        ['Lý do', v(x.dg)],
        { cot: ['STT', 'Tên hàng', 'ĐVT', 'Số lượng', 'Giá trị theo sổ', 'Số lô, hạn dùng', 'Tình trạng'], dong: trong(4, 7) },
        ['Tổng giá trị hủy', x.st ? tien(x.st) : cham(24)],
        ['Cách hủy, địa điểm', cham(50)],
        ['Bắt đầu, kết thúc', cham(10) + ' đến ' + cham(10)],
        ['Giá trị thu hồi được', cham(24)],
        'Kèm ảnh chụp trước, trong và sau khi hủy. Hàng hết hạn, hư do tự nhiên không được bồi thường thì hồ sơ này là căn cứ tính vào chi phí được trừ.',
      ],
    },
    xu_ly: {
      t: 'Quyết định xử lý hàng, tiền thiếu hoặc hư',
      nhom: 'Kiểm kê',
      qh: 1,
      so2: 'QĐ',
      ky: [['', ''], GD],
      than: x =>
        quyetDinh(x, {
          cu: ['biên bản kiểm kê ngày ' + ng(x.ng), 'bản tường trình của người có liên quan'],
          thi: 'Bộ phận kế toán, kho và cá nhân có tên tại Điều 2',
          dieu: [
            ['Nội dung xử lý', v(x.dg) + ', giá trị ' + tien(x.st) + '.'],
            [
              'Phần người có lỗi bồi thường',
              'Ông, bà ' +
                cham(30) +
                ', số tiền ' +
                cham(20) +
                '. Thu bằng cách ' +
                cham(20) +
                '. Trừ vào lương thì mỗi tháng không quá 30% lương thực trả.',
            ],
            ['Phần công ty chịu', cham(20) + ', ghi vào giá vốn hàng bán hoặc chi phí khác.'],
            ['Phòng ngừa', 'Người quản lý kho, quỹ kiểm tra lại quy trình giao nhận, bảo quản và báo cáo trước ngày ' + cham(12) + '.'],
          ],
        }),
    },
    muon_tien: {
      t: 'Hợp đồng vay, mượn tiền',
      nhom: 'Vốn',
      qh: 1,
      so2: 'HĐVT',
      cu: CU_DS,
      ky: [
        ['Bên B', ''],
        ['Bên A', 'gd'],
      ],
      than: x =>
        BEN(x).concat(
          'Hai bên thống nhất ký hợp đồng vay với các điều khoản sau:',
          dieu([
            ['Số tiền vay', 'Bên cho vay: ' + VAY(x)[0] + '. Bên vay: ' + VAY(x)[1] + '. Số tiền: ' + tien(x.st) + '.'],
            ['Mục đích', v(x.dg) + '.'],
            [
              'Thời hạn, lãi suất',
              'Trả hết trước ngày ' +
                cham(12) +
                '. Lãi suất ' +
                cham(6) +
                '% một năm, ghi 0% nếu không tính lãi. Lãi trả ' +
                cham(12) +
                '.',
            ],
            ['Giao và trả tiền', 'Bằng chuyển khoản qua tài khoản hai bên. Doanh nghiệp vay, cho vay nhau không dùng tiền mặt.'],
            [
              'Trả trước, trả chậm',
              'Bên vay được trả trước hạn. Trả chậm thì chịu thêm lãi chậm trả ' + cham(6) + '% một năm trên số chậm trả.',
            ],
            ['Bảo đảm', '☐ Không có &nbsp; ☐ Có, tài sản: ' + cham(24)],
            TRANH_CHAP,
            ['Hiệu lực', 'Hợp đồng có hiệu lực từ ngày giao tiền, lập thành 02 bản có giá trị như nhau, mỗi bên giữ 01 bản.'],
          ]),
        ),
    },
    qd_chu: {
      t: 'Quyết định của chủ sở hữu, hội đồng thành viên',
      vv: x => x.dg || cham(40),
      nhom: 'Vốn',
      qh: 1,
      so2: 'QĐ',
      ky: [
        ['', ''],
        ['Chủ sở hữu (Chủ tịch hội đồng thành viên)', ''],
      ],
      than: x =>
        quyetDinh(x, {
          ai: 'CHỦ SỞ HỮU (HỘI ĐỒNG THÀNH VIÊN)',
          cu: [
            'đề nghị của Giám đốc',
            'biên bản họp hội đồng thành viên (công ty nhiều thành viên) số ' + cham(12) + ', tỷ lệ vốn tán thành ' + cham(6) + '%',
          ],
          thi: 'Giám đốc và bộ phận kế toán',
          dieu: [
            ['Nội dung', 'Chấp thuận: ' + v(x.dg) + '.'],
            ['Giá trị, đối tượng', tien(x.st) + '. Đối tượng thực hiện: ' + v(x.ten) + '.'],
            ['Nguồn tiền, thời hạn', 'Lấy từ ' + cham(20) + ', thực hiện trước ngày ' + cham(12) + '.'],
            [
              'Tổ chức thực hiện',
              'Giám đốc ký các hợp đồng, giấy tờ cần thiết trong phạm vi quyết định này; kế toán ghi sổ, lưu hồ sơ và báo cáo kết quả.',
            ],
          ],
        }),
    },
    don_nghi: {
      t: 'Đơn xin nghỉ',
      nhom: 'Người lao động',
      qh: 1,
      ky: [['Người xin nghỉ', ''], ['Phụ trách bộ phận', ''], GD],
      than: x => [
        'Kính gửi: Giám đốc ' + v(co().name),
        ['Tên tôi là', v(x.ten)],
        ['Bộ phận, chức vụ', v(chucCua(x.ten), 30)],
        ['Loại nghỉ', '☐ Phép năm &nbsp; ☐ Việc riêng có lương &nbsp; ☐ Không lương &nbsp; ☐ Ốm đau &nbsp; ☐ Thai sản'],
        [
          'Thời gian',
          'Từ ' + (x.di ? ng(x.di) : cham(14)) + ' đến ' + (x.ve ? ng(x.ve) : cham(14)) + ', tổng ' + v(soNgay(x) || '', 6) + ' ngày',
        ],
        ['Lý do', cham(50)],
        ['Người nhận bàn giao việc', cham(30)],
        ['Liên hệ khi nghỉ', cham(20)],
        'Tôi đã bàn giao công việc và cam kết đi làm lại đúng ngày.',
      ],
    },
    dong_y_ot: {
      t: 'Văn bản thỏa thuận làm thêm giờ',
      nhom: 'Người lao động',
      qh: 1,
      cu: ['Bộ luật Lao động số 45/2019/QH14, Điều 107', 'yêu cầu công việc'],
      ky: [['Đại diện người lao động', ''], GD],
      than: x => [
        { cu: M.dong_y_ot.cu },
        ['Đơn vị', v(co().name)],
        ['Lý do làm thêm', cham(50)],
        ['Địa điểm', cham(30)],
        {
          cot: ['STT', 'Họ tên', 'Ngày làm thêm', 'Từ giờ, đến giờ', 'Công việc', 'Ký đồng ý'],
          dong: (x.lt || []).length ? x.lt.map((r, i) => [String(i + 1), r[0], r[1], r[2], r[3] || '', '']) : trong(5, 6),
        },
        'Trả ít nhất 150% ngày thường, 200% ngày nghỉ tuần, 300% ngày lễ, tết. Làm ban đêm trả thêm theo luật.',
        'Tổng giờ làm thêm không quá 4 giờ một ngày thường, 40 giờ một tháng và 200 giờ một năm.',
        'Người lao động ký tên vào bảng là tự nguyện làm thêm.',
      ],
    },
    qd_thuong: {
      t: 'Quyết định thưởng',
      vv: 'thưởng cho người lao động',
      nhom: 'Người lao động',
      qh: 1,
      so2: 'QĐ',
      ky: [['', ''], GD],
      than: x =>
        quyetDinh(x, {
          cu: [
            'Bộ luật Lao động số 45/2019/QH14, Điều 104',
            'Quy chế lương, thưởng của công ty',
            'kết quả công việc của người được thưởng',
          ],
          dieu: [
            [
              'Người được thưởng',
              'Thưởng cho các cá nhân sau, nội dung: ' + v(x.dg) + '.',
              {
                cot: ['STT', 'Họ tên', 'Thành tích', 'Mức thưởng', 'Ký nhận'],
                dong: (x.thuong || []).length
                  ? x.thuong.map((r, i) => [String(i + 1), r[0], '', r[1], ''])
                  : x.ten && x.st
                    ? [['1', x.ten, '', x.st, '']]
                    : trong(4, 5),
              },
            ],
            ['Tổng tiền, nguồn chi', (x.st ? tien(x.st) : cham(24)) + ', lấy từ ☐ chi phí &nbsp; ☐ quỹ khen thưởng.'],
            [
              'Cách trả',
              'Trả cùng kỳ lương tháng ' + cham(8) + ' bằng chuyển khoản. Công ty khấu trừ thuế thu nhập cá nhân theo quy định.',
            ],
          ],
        }),
    },
    ds_nhan: {
      t: 'Danh sách ký nhận tiền, quà',
      nhom: 'Người lao động',
      ky: [NL, KTT, GD],
      than: x => {
        const N = x.nhan || [];
        return [
          ['Nội dung', v(x.dg)],
          ['Căn cứ quyết định số', cham(16)],
          ['Ngày phát', x.ng ? ng(x.ng) : cham(14)],
          {
            cot: ['STT', 'Họ tên', 'Bộ phận', 'Số tiền, hiện vật', 'Ngày nhận', 'Ký nhận'],
            dong: N.length ? N.map((e, i) => [String(i + 1), e[0], e[1] || '', e[2] || '', '', '']) : trong(5, 6),
          },
          ['Tổng cộng', x.st ? tien(x.st) : cham(24)],
          'Nhận thay thì ghi rõ người nhận thay và kèm giấy ủy quyền.',
        ];
      },
    },
    hao_phi_vuot: {
      t: 'Biên bản xác định hao phí vượt mức bình thường',
      nhom: 'Kho, hàng hóa',
      ky: [['Phụ trách sản xuất', ''], ['Thủ kho', ''], KTT, GD],
      than: x => [
        ['Đơn hàng, công trình', v(x.dh)],
        ['Khoản vượt', v(x.dg)],
        {
          cot: ['STT', 'Vật tư, nhân công', 'ĐVT', 'Mức bình thường', 'Thực dùng', 'Phần vượt', 'Đơn giá', 'Số tiền vượt'],
          dong: [
            ['1', x.dg || '', '', '', '', '', '', num(x.st) || ''],
            ['2', '', '', '', '', '', '', ''],
          ],
        },
        ['Tổng giá trị vượt', tien(x.st)],
        ['Nguyên nhân', cham(50)],
        ['Người chịu trách nhiệm, bồi thường nếu có', cham(40)],
        [
          'Kết luận',
          'Phần vượt không tính vào giá thành, ghi vào giá vốn hàng bán trong kỳ (Nợ 632). Phần trong mức bình thường tính vào giá thành.',
        ],
      ],
    },
    sxc_khong_pb: {
      t: 'Bảng tính chi phí sản xuất chung không phân bổ',
      nhom: 'Bảng tính',
      ky: [NL, KTT, GD],
      than: x => [
        ['Tháng', x.ng ? '<b>' + x.ng.slice(5, 7) + '/' + x.ng.slice(0, 4) + '</b>' : cham(12)],
        ['Máy, xưởng', cham(30)],
        ['Công suất bình thường', cham(12) + ' sản phẩm, giờ máy một tháng'],
        ['Công suất thực tế', cham(12) + ', bằng ' + cham(6) + '% công suất bình thường'],
        {
          cot: ['STT', 'Chi phí chung cố định', 'Số tiền trong tháng', 'Tính vào giá thành', 'Ghi vào giá vốn 632'],
          dong: [
            ['1', 'Khấu hao máy, nhà xưởng', '', '', ''],
            ['2', 'Thuê xưởng, máy', '', '', ''],
            ['3', 'Lương quản lý xưởng', '', '', ''],
            ['', 'Cộng', '', '', num(x.st) || ''],
          ],
        },
        'Phần tính vào giá thành = chi phí cố định × công suất thực tế : công suất bình thường. Phần còn lại ghi vào giá vốn. Chi phí chung biến đổi như điện, vật liệu phụ thì tính hết vào giá thành.',
      ],
    },
    dau_ky: {
      t: 'Biên bản xác nhận số dư đầu kỳ',
      nhom: 'Sổ sách',
      ky: [NL, KTT, GD],
      than: x => [
        ['Ngày chốt số', ng(D.addDays(co().fyStart || D.today().slice(0, 4) + '-01-01', -1))],
        {
          cot: ['Tài khoản', 'Tên', 'Đối tượng', 'Nợ', 'Có', 'Căn cứ'],
          dong: (x.dk || S().opening)
            .filter(o => num(o.no) || num(o.co))
            .map(o => [o.tk, KT.acc.name(o.tk), o.dt || o.vt || '', num(o.no) || '', num(o.co) || '', KT.dk.giay(o.tk)[1]]),
        },
        'Số liệu lấy từ các căn cứ ghi ở cột cuối, lưu kèm biên bản này.',
      ],
    },
    qd_kiem_nhiem: {
      t: 'Quyết định phân công kiêm nhiệm',
      nhom: 'Quy chế, quyết định',
      qh: 1,
      so2: 'QĐ',
      ky: [['', ''], GD],
      than: x =>
        quyetDinh(x, {
          cu: ['Luật Kế toán số 88/2015/QH13 và Nghị định số 174/2016/NĐ-CP', 'quy mô và nhu cầu thực tế của công ty'],
          thi: 'Người được phân công',
          dieu: [
            ['Phân công', 'Giao ' + v(co().giamDoc) + ', Giám đốc, kiêm nhiệm: ' + v(KT.ky.trung().kiem.join(', ')) + '.'],
            ['Cách ký', 'Khi ký chứng từ, người được phân công ký đủ từng ô theo từng vai trò.'],
            [
              'Kiểm soát thay thế',
              'Khoản chi từ ' +
                f(S().legal.tndn.nguongTienMat) +
                ' đồng trả qua ngân hàng; cuối mỗi tháng đối chiếu sao kê; kiểm kê quỹ có thêm một người chứng kiến.',
            ],
            ['Thời hạn', 'Áp dụng đến khi công ty bố trí người khác hoặc không còn thuộc trường hợp được kiêm nhiệm.'],
          ],
        }),
    },
    phieu_kt: {
      t: 'Phiếu kế toán',
      nhom: 'Sổ sách',
      ky: [NL, KTT, GD],
      than: x => {
        const B = x.bt || [];
        return [
          ['Nội dung', v(x.dg)],
          ['Ngày hạch toán', x.ng ? ng(x.ng) : cham(14)],
          ['Chứng từ ghi sổ', v(x.ct, 16)],
          {
            cot: ['STT', 'Diễn giải', 'TK Nợ', 'TK Có', 'Đối tượng', 'Số tiền'],
            dong: B.length
              ? B.map((l, i) => [String(i + 1), l.dg, l.no, l.co, l.pt || '', l.amt]).concat([
                  ['', 'Cộng', '', '', '', B.reduce((s, l) => s + num(l.amt), 0)],
                ])
              : trong(3, 6),
          },
          ['Số tiền bằng chữ', B.length ? '<i>' + KT.docTien(B.reduce((s, l) => s + num(l.amt), 0)) + '</i>' : cham(40)],
          ['Lý do, căn cứ', cham(40)],
          ['Kèm theo', cham(6) + ' chứng từ gốc'],
        ];
      },
    },
  };

  /* ================= DỰNG GIẤY ================= */
  const ten = k => ({ gd: co().giamDoc, ktt: co().ktt, nl: co().nguoiLap, tq: co().thuQuy })[k] || '';
  const KE = 'border:1px solid #000;padding:4px 6px';
  const o = x =>
    '<td style="' +
    KE +
    (typeof x === 'number' ? ';text-align:right">' + (Number.isInteger(x) ? f(x) || '0' : KT.fq(x)) : '">' + (E(x) || '&nbsp;')) +
    '</td>';
  /* dòng bắt đầu bằng ~ là lời nhắc người lập: hiện khi soạn, không in ra giấy */
  const doan = s =>
    s[0] === '~'
      ? '<p class="nhac40">' + s.slice(1) + '</p>'
      : /^- /.test(s)
        ? '<div style="margin:2px 0 2px 18px">' + s + '</div>'
        : '<p style="margin:6px 0">' + s + '</p>';
  const khoi = b =>
    typeof b === 'string'
      ? doan(b)
      : Array.isArray(b)
        ? '<div style="margin:3px 0">' + b[0] + ': ' + b[1] + '</div>'
        : b.giua
          ? '<p style="text-align:center;margin:10px 0"><b>' + b.giua + '</b></p>'
          : b.cu
            ? b.cu.map((c, i) => '<p style="margin:3px 0"><i>Căn cứ ' + c + (i < b.cu.length - 1 ? ';' : '.') + '</i></p>').join('')
            : '<table style="width:100%;border-collapse:collapse;margin:8px 0"><tr>' +
              b.cot.map(c => '<th style="' + KE + '">' + c + '</th>').join('') +
              '</tr>' +
              b.dong.map(r => '<tr>' + r.map(o).join('') + '</tr>').join('') +
              '</table>';
  const MAU = (KT.mau = { M });
  const CQ = /^(uq_quyet_toan|giai_trinh|ds_cshhl)$/; // giấy gửi cơ quan nhà nước: luôn giữ quốc hiệu
  const VIEC = /^(hd_|nghiem_thu|giao_nhan|thanh_ly|bao_gia)/; // mẫu ghi công việc, không nhắc số hóa đơn
  /** loại giấy, quyết định khung bao ngoài */
  const kieu = m =>
    m.kieu != null
      ? m.kieu
      : /^Quyết định/.test(m.t) && m.so2 === 'QĐ'
        ? 'qd'
        : /^Biên bản/.test(m.t)
          ? 'bb'
          : /^(Hợp đồng|Thỏa thuận)/.test(m.t)
            ? 'hd'
            : '';
  const veViec = (m, x) => {
    const s = typeof m.vv === 'function' ? m.vv(x) : m.vv || m.t.replace(/^Quyết định,? (của )?/, '');
    return (/^(chế độ|chính sách)/i.test(s) ? 'Về ' : 'Về việc ') + s.charAt(0).toLowerCase() + s.slice(1);
  };
  /** ghép nội dung riêng của mẫu với phần mở đầu, câu kết của loại giấy */
  const ghep = (m, x) => {
    const B = m.than(x),
      k = kieu(m);
    if (k === 'hd') return [{ cu: m.cu || CU_HD }, homNay(x)].concat(B);
    if (k !== 'bb') return B;
    const hai = B.some(b => Array.isArray(b) && /Bên [AB]\b/.test(b[0]));
    return (hai ? [homNay(x)] : [homNay(x, 'thành phần gồm:')].concat(thanhPhan(x))).concat(
      B,
      hai
        ? 'Biên bản lập thành 02 bản có nội dung như nhau, mỗi bên giữ 01 bản.'
        : 'Biên bản đã đọc lại, mọi người thống nhất nội dung và ký tên.',
    );
  };
  const NOI_NHAN =
    '<div style="text-align:left;font-size:12px"><b><i>Nơi nhận:</i></b><br>- Người có tên trong quyết định;<br>- Lưu: văn thư, kế toán.</div>';
  const chuKy = (q, k) =>
    '<div>' +
    (q[0]
      ? '<b>' + q[0] + '</b><br><i>(Ký, họ tên' + (q[1] === 'gd' ? ', đóng dấu' : '') + ')</i><br><br><br>' + E(q[1] ? ten(q[1]) : '')
      : k === 'qd'
        ? NOI_NHAN
        : '') +
    '</div>';
  /** địa danh ghi trước ngày tháng: tỉnh, thành phố ở cuối địa chỉ công ty */
  KT.diaDanh = () => {
    const p =
      String(co().address || '')
        .split(',')
        .map(t => t.trim())
        .filter(t => t && !/^việt nam$/i.test(t))
        .pop() || '';
    return p.replace(/^(tỉnh|thành phố|tp\.?)\s*/i, '');
  };
  /* giấy nhỏ dùng nội bộ hằng ngày, in được khổ A5 */
  const NHO =
    /^(de_nghi_(tt|tu|xuat)|thanh_toan_tu|tiep_khach|giay_di_duong|xn_cong_tac|don_nghi|phieu_kt|bien_lai|the_quay|bao_hong|bao_hanh|vt_con_lai|unc|unt)$/;
  const KEDUOI = '<div style="width:35%;border-top:1px solid #000;margin:3px auto 4px;font-size:1px;line-height:1px">&nbsp;</div>';
  /** dựng một mẫu; x: dữ liệu lấy từ chứng từ, x.so và x.lap: số và ngày lập do Sổ quản lý giấy tờ cấp. Thiếu thì để chấm */
  MAU.html = (k, x) => {
    const m = M[k],
      c = co(),
      qh = m.qh && (c.quocHieu !== 'tat' || CQ.test(k)),
      loai = kieu(m);
    x = x || {};
    if (x.viec && VIEC.test(k)) x = Object.assign({}, x, { dg: x.viec });
    if (m.html) {
      const h = m.html(x);
      if (h) return KT.ky.chucDanh(h);
    }
    const so = x.so ? '<b>' + E(x.so) + '</b>' : cham(10),
      ten1 = '<b>' + E(c.name || 'TÊN CÔNG TY') + '</b>',
      ngay = '<i>N' + ngayChu(x.lap) + '</i>',
      dd = KT.diaDanh();
    /* văn bản: đầu trang theo thể thức Nghị định 30/2020/NĐ-CP, địa chỉ nằm ở chân trang đầu. Bảng biểu, phiếu: tên, địa chỉ, mã số thuế bên trái, mẫu số bên phải */
    const dv = qh
      ? '<div style="text-align:center">' + ten1 + KEDUOI + 'Số: ' + so + '</div>'
      : ten1 + '<br>' + (E(c.address) || 'Địa chỉ: ' + cham(30)) + '<br>MST: ' + (E(c.mst) || cham(14));
    const dau =
      '<table style="width:100%"><tr><td style="width:' +
      (qh ? 40 : 54) +
      '%;vertical-align:top">' +
      dv +
      '</td><td style="text-align:center;vertical-align:top">' +
      (qh
        ? '<b style="font-size:13px;white-space:nowrap">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</b><br><b>Độc lập – Tự do – Hạnh phúc</b>' +
          KEDUOI +
          '<i>' +
          (dd ? E(dd) + ', ' : '') +
          '</i>' +
          ngay.replace('<i>N', dd ? '<i>n' : '<i>N')
        : m.so
          ? '<b>Mẫu số ' + m.so + '</b><br><i>(Theo Phụ lục I Thông tư số 99/2025/TT-BTC)</i><br>'
          : '') +
      (qh ? '' : 'Số: ' + so) +
      '</td></tr></table>';
    const td =
      loai === 'qd' ? ['QUYẾT ĐỊNH', '<div style="text-align:center"><b>' + E(veViec(m, x)) + '</b></div>'] : [m.t.toUpperCase(), ''];
    return KT.ky.chucDanh(
      '<div class="' +
        (NHO.test(k) ? 'in-phieu' : qh || /^(bb|qd|hd)$/.test(loai) ? 'in-vb' : 'in-bang') +
        '" style="font:14px/1.6 \'Times New Roman\',serif;color:#000;background:#fff;padding:18px">' +
        dau +
        '<h2 style="text-align:center;font-size:19px;margin:16px 0 2px">' +
        td[0] +
        '</h2>' +
        td[1] +
        '<div style="text-align:center;margin-bottom:10px">' +
        (qh ? '' : ngay) +
        '</div>' +
        ghep(m, x)
          .map(b => khoi(KT.du.khoi(b, x)))
          .join('') +
        '<div style="display:flex;justify-content:space-around;gap:12px;text-align:center;margin-top:18px;page-break-inside:avoid">' +
        (typeof m.ky === 'function' ? m.ky(x) : m.ky).map(q => chuKy(q, loai)).join('') +
        '</div>' +
        (qh
          ? '<div class="cuoi40">' +
            E(
              [c.address && 'Địa chỉ: ' + c.address, c.mst && 'Mã số thuế: ' + c.mst, c.dienThoai && 'Điện thoại: ' + c.dienThoai]
                .filter(Boolean)
                .join(' · '),
            ) +
            '</div>'
          : '') +
        '</div>',
    );
  };
  /** đồ dùng chung để viết mẫu ở tệp khác */
  MAU.d = { v, cham, tien, ng, trong, BEN, GD, KTT, NL, TQ, KE, quyetDinh, dieu, phat, TRANH_CHAP, HAI_BAN, CU_LD, CU_DS };
  /* MAU.tu, dữ liệu điền mẫu từ một chứng từ: xem phần ĐIỀN GIẤY TỜ */
})(window);
