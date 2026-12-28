// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== Nghiệp vụ gợi ý: mẫu số dư đầu kỳ, hạch toán lương (kể cả lương khoán), định khoản thường gặp, chứng từ và hồ sơ đi kèm =====
   Mẫu nhập chứng từ (templates.js) có thêm: hint (định khoản thường gặp) và docs (chứng từ, hồ sơ đi kèm: r = nên có đủ trước khi ghi sổ).
   Người dùng tích “đã có” khi nhập; kết quả lưu ở S.vdoc[số CT|ngày].kem và xem lại ở Sổ theo dõi chứng từ. */
(function (G) {
  'use strict';
  const KT = G.KT;
  const HD = { t: 'Hóa đơn GTGT / hóa đơn bán hàng hợp lệ', r: 1 },
    TT = { t: 'Chứng từ thanh toán (UNC, giấy báo nợ, sao kê; từ 5 triệu phải không dùng tiền mặt để khấu trừ GTGT)', r: 1 };
  const HDG = { t: 'Hợp đồng, đơn đặt hàng hoặc báo giá được duyệt' },
    NT = { t: 'Biên bản nghiệm thu, bàn giao, xác nhận khối lượng' };
  KT.NV = {
    mua_hang: {
      hint: 'Nợ 156/152/153 và Nợ 1331 / Có 331 hoặc tiền (111, 112)',
      docs: [HD, { t: 'Phiếu nhập kho', r: 1 }, HDG, { t: 'Biên bản giao nhận hàng' }, TT],
    },
    mua_cp: { hint: 'Nợ chi phí (642, 641, 627…) và Nợ 1331 / Có 331 hoặc tiền', docs: [HD, HDG, NT, TT] },
    mua_tscd: {
      hint: 'Nợ 211x và Nợ 1332 / Có 331 hoặc tiền',
      docs: [HD, HDG, { t: 'Biên bản bàn giao, nghiệm thu TSCĐ', r: 1 }, { t: 'Thẻ TSCĐ, hồ sơ kỹ thuật, bảo hành' }, TT],
    },
    ban_hang: {
      hint: 'Nợ 131 hoặc tiền / Có 511x và Có 33311; kèm giá vốn Nợ 632 / Có 156 (155)',
      docs: [
        { t: 'Hóa đơn bán ra đã phát hành', r: 1 },
        HDG,
        { t: 'Phiếu xuất kho', r: 1 },
        { t: 'Biên bản giao hàng, nghiệm thu', r: 0 },
        { t: 'Biên bản đối chiếu công nợ' },
      ],
    },
    thu_kh: {
      hint: 'Nợ 111/112 / Có 131',
      docs: [{ t: 'Giấy báo có hoặc sao kê ngân hàng; phiếu thu nếu tiền mặt', r: 1 }, { t: 'Hóa đơn bán ra tương ứng' }],
    },
    chi_ncc: {
      hint: 'Nợ 331 / Có 111/112',
      docs: [
        { t: 'Ủy nhiệm chi, giấy báo nợ hoặc phiếu chi', r: 1 },
        { t: 'Đề nghị thanh toán được duyệt' },
        { t: 'Hóa đơn của khoản đang thanh toán' },
      ],
    },
    chi_phi: {
      hint: 'Nợ chi phí (và Nợ 1331 nếu có hóa đơn) / Có 111/112',
      docs: [
        HD,
        { t: 'Chuyển khoản: ủy nhiệm chi, giấy báo Nợ hoặc sao kê. Tiền mặt (dưới 5 triệu): phiếu chi có chữ ký người nhận', r: 1 },
        { t: 'Đề nghị chi được duyệt' },
        HDG,
        NT,
      ],
    },
    kh_ung: {
      hint: 'Nợ 111/112 / Có 131 (khách ứng trước, dư Có 131)',
      docs: [
        { t: 'Hợp đồng hoặc đơn đặt hàng', r: 1 },
        { t: 'Giấy báo có hoặc phiếu thu', r: 1 },
      ],
    },
    rut_nop: {
      hint: 'Rút tiền: Nợ 111 / Có 112; nộp tiền: Nợ 112 / Có 111',
      docs: [
        { t: 'Giấy rút tiền, giấy nộp tiền, giấy báo nợ hoặc có', r: 1 },
        { t: 'Phiếu chi khi nộp vào ngân hàng, phiếu thu khi rút về quỹ', r: 1 },
      ],
    },
    gop_von: {
      hint: 'Nợ 111/112 / Có 4111 (vốn đã góp); chưa góp đủ thì theo dõi vốn cam kết ở mục Vốn điều lệ',
      docs: [
        { t: 'Biên bản họp hoặc nghị quyết về góp vốn', r: 1 },
        { t: 'Giấy xác nhận, cam kết góp vốn của chủ sở hữu', r: 1 },
        { t: 'Giấy báo có hoặc phiếu thu', r: 1 },
        { t: 'Sổ thành viên hoặc sổ cổ đông (cập nhật phần vốn góp)' },
        { t: 'Điều lệ công ty và giấy đăng ký kinh doanh (vốn điều lệ)' },
      ],
    },
    vay: {
      hint: 'Nhận vay: Nợ 112 / Có 341 hoặc 3411; trả gốc: Nợ 341 / Có 112; trả lãi: Nợ 635 / Có 112',
      docs: [{ t: 'Hợp đồng vay, khế ước nhận nợ', r: 1 }, { t: 'Giấy báo có, giấy báo nợ', r: 1 }, { t: 'Lịch trả nợ, thông báo lãi' }],
    },
    nop_thue: {
      hint: 'Nợ 3331/3334/3335… / Có 112 (hoặc 111)',
      docs: [
        { t: 'Giấy nộp tiền vào ngân sách nhà nước, chứng từ nộp thuế điện tử', r: 1 },
        { t: 'Tờ khai thuế hoặc thông báo của cơ quan thuế' },
      ],
    },
    nop_bh: {
      hint: 'Nợ 3383, 3384, 3386, 3382 / Có 112',
      docs: [
        { t: 'Thông báo hoặc giấy báo nộp tiền của cơ quan BHXH', r: 1 },
        { t: 'Ủy nhiệm chi, giấy báo nợ', r: 1 },
        { t: 'Bảng đối chiếu BHXH (C12) hoặc danh sách tham gia' },
      ],
    },
    tra_luong: {
      hint: 'Nợ 334 / Có 111/112 theo thực lĩnh từng người',
      docs: [
        { t: 'Bảng lương tháng đã duyệt', r: 1 },
        { t: 'Danh sách chuyển khoản hoặc ủy nhiệm chi', r: 1 },
        { t: 'Phiếu lương từng người, gửi cho người lao động', r: 1 },
        { t: 'Bảng chấm công' },
        { t: 'Chữ ký nhận tiền (nếu trả tiền mặt)' },
      ],
    },
    tam_ung: {
      hint: 'Tạm ứng: Nợ 141 / Có 111/112; hoàn ứng: Nợ chi phí (1331) / Có 141',
      docs: [
        { t: 'Giấy đề nghị tạm ứng được duyệt', r: 1 },
        { t: 'Bảng thanh toán tạm ứng kèm hóa đơn, chứng từ chi', r: 1 },
      ],
    },
  };
  KT.NV.dau_ky = {
    hint: '',
    docs: [
      { t: 'Biên bản kiểm kê quỹ tiền mặt tại ngày chốt', r: 1 },
      { t: 'Sao kê hoặc xác nhận số dư của ngân hàng tại ngày chốt', r: 1 },
      { t: 'Biên bản đối chiếu công nợ phải thu, phải trả' },
      { t: 'Bảng kê hàng tồn kho, biên bản kiểm kê' },
      { t: 'Báo cáo tài chính hoặc bảng cân đối của năm trước' },
    ],
  };
  KT.NV.luong_ht = {
    hint: '',
    docs: [
      { t: 'Bảng chấm công hoặc bảng tính lương được duyệt', r: 1 },
      { t: 'Hợp đồng lao động, quyết định mức lương', r: 1 },
      { t: 'Đăng ký mức đóng BHXH (danh sách tham gia BH)' },
      { t: 'Chứng từ khấu trừ thuế TNCN hoặc bảng tính thuế' },
    ],
  };
  KT.NV.luong_khoan = {
    hint: '',
    docs: [
      { t: 'Hợp đồng khoán việc, hợp đồng dịch vụ hoặc giấy giao việc', r: 1 },
      { t: 'Biên bản nghiệm thu khối lượng, bảng kê thanh toán', r: 1 },
      { t: 'Bản sao CCCD, mã số thuế của người nhận' },
      { t: 'Chứng từ khấu trừ thuế TNCN, hoặc cam kết 08/CK-TNCN nếu không khấu trừ', r: 1 },
      { t: 'Chứng từ chi (phiếu chi, giấy báo nợ)', r: 1 },
    ],
  };
  const GEN = [{ t: 'Chứng từ gốc phát sinh nghiệp vụ (hóa đơn, hợp đồng, biên bản, giấy báo ngân hàng)', r: 1 }];
  const kid = (id, f) =>
    f && (id === 'mua_hang' || id === 'mua_cp') && f.thue === '' ? (id === 'mua_hang' ? 'mua_khd' : 'mua_dvkhd') : id;
  KT.nvDocs = KT.lop((id, f) => ((KT.NV[kid(id, f)] || {}).docs || GEN).map(x => ({ t: x.t, r: !!x.r })));
  KT.nvHint = KT.lop((id, f) => (KT.NV[kid(id, f)] || {}).hint || '');

  const rnd = KT.rnd;
  const luongBuild = f => {
    const o = [],
      dtl = f.dt,
      c = extra => Object.assign({ ng: f.ng, dt: dtl }, extra),
      tk = f.tk || '642',
      tong = f.luong;
    const kieu = { thoigian: 'Tiền lương', khoan: 'Lương khoán', thuong: 'Thưởng, phụ cấp' }[f.kieu] || 'Tiền lương';
    o.push(c({ dg: kieu + ' – ' + f.dg, no: tk, co: '334', st: tong }));
    if (f.bh === '1') {
      const m = f.mdbh || tong,
        B = KT.hr.bhAt(KT.d.parse(f.ng) || KT.d.today()),
        n = (k, r) => rnd(m * r);
      [
        ['3383', B.nsd.bhxh, 'BHXH công ty'],
        ['3384', B.nsd.bhyt, 'BHYT công ty'],
        ['3386', B.nsd.bhtn, 'BHTN công ty'],
      ]
        .concat(f.cd === '0' ? [] : [['3382', B.kpcd, 'Kinh phí công đoàn']])
        .forEach(a => {
          const v = n(a[0], a[1]);
          if (v) o.push(c({ dg: a[2] + ' – ' + f.dg, no: tk, co: a[0], st: v, dt: '' }));
        });
      [
        ['3383', B.nld.bhxh, 'BHXH trừ lương'],
        ['3384', B.nld.bhyt, 'BHYT trừ lương'],
        ['3386', B.nld.bhtn, 'BHTN trừ lương'],
      ].forEach(a => {
        const v = n(a[0], a[1]);
        if (v) o.push(c({ dg: a[2] + ' – ' + f.dg, no: '334', co: a[0], st: v }));
      });
    }
    if (f.tncn) o.push(c({ dg: 'Khấu trừ thuế TNCN – ' + f.dg, no: '334', co: '3335', st: rnd(f.tncn) }));
    return o;
  };
  const T = [
    {
      id: 'luong_ht',
      grp: 'Nghĩa vụ',
      name: 'Hạch toán lương, thưởng, phụ cấp từng người (kèm BHXH, BHYT, BHTN, KPCĐ, TNCN)',
      pre: 'BL',
      icon: '🧮',
      hint: 'Nợ chi phí / Có 334 (lương); Nợ chi phí / Có 3383, 3384, 3386, 3382 (phần công ty); Nợ 334 / Có 3383, 3384, 3386 (trừ lương người lao động); Nợ 334 / Có 3335 (TNCN)',
      fields: [
        { k: 'ng', t: 'Ngày chứng từ', type: 'date', req: 1 },
        { k: 'dt', t: 'Nhân viên', type: 'partner', req: 1 },
        {
          k: 'kieu',
          t: 'Loại khoản',
          type: 'select',
          opts: [
            ['thoigian', 'Lương thời gian (lương tháng)'],
            ['khoan', 'Lương khoán (khoán công việc, có hợp đồng lao động)'],
            ['thuong', 'Thưởng, phụ cấp, trợ cấp'],
          ],
          def: 'thoigian',
        },
        { k: 'tk', t: 'Hạch toán chi phí vào', type: 'acc', def: '642', req: 1 },
        { k: 'luong', t: 'Tổng thu nhập phải trả', type: 'num', req: 1 },
        {
          k: 'bh',
          t: 'Bảo hiểm bắt buộc',
          type: 'select',
          opts: [
            ['1', 'Có tính BHXH, BHYT, BHTN, KPCĐ'],
            ['0', 'Không tính (thử việc, thời vụ, thưởng, phụ cấp ngoài mức đóng)'],
          ],
          def: '1',
        },
        {
          k: 'cd',
          t: 'Kinh phí công đoàn 2% (đề xuất, tùy đơn vị)',
          type: 'select',
          opts: [
            ['1', 'Có trích KPCĐ 2%'],
            ['0', 'Không trích (chưa có tổ chức công đoàn)'],
          ],
          def: () => (KT.S.company.kpcd === '0' ? '0' : '1'),
        },
        { k: 'mdbh', t: 'Mức lương đóng BH (để trống = bằng tổng thu nhập; nhập mức đã giới hạn trần)', type: 'num' },
        { k: 'tncn', t: 'Thuế TNCN khấu trừ (nếu có)', type: 'num' },
        { k: 'dg', t: 'Diễn giải', type: 'text', req: 1, def: 'tháng ' },
      ],
      build: luongBuild,
    },
    {
      id: 'luong_khoan',
      grp: 'Nghĩa vụ',
      name: 'Chi phí khoán, thù lao, tiền công trả cá nhân (không phải nhân viên, khấu trừ TNCN vãng lai)',
      pre: 'BL',
      icon: '🤝',
      hint: 'Nợ chi phí / Có 334 (hoặc 331); khấu trừ 10% khi đạt ngưỡng: Nợ 334 / Có 3335',
      fields: [
        { k: 'ng', t: 'Ngày chứng từ', type: 'date', req: 1 },
        { k: 'dt', t: 'Cá nhân nhận tiền', type: 'partner', req: 1 },
        { k: 'tk', t: 'Hạch toán chi phí vào', type: 'acc', def: '642', req: 1 },
        { k: 'tien', t: 'Số tiền khoán (trước khấu trừ)', type: 'num', req: 1 },
        {
          k: 'pt',
          t: 'Ghi nợ phải trả vào',
          type: 'select',
          opts: [
            ['334', '334 Phải trả người lao động'],
            ['331', '331 Phải trả người bán (cá nhân ngoài)'],
          ],
          def: '334',
        },
        {
          k: 'ktr',
          t: 'Thuế TNCN',
          type: 'select',
          opts: [
            ['auto', 'Tự tính khấu trừ 10% nếu đạt ngưỡng của kỳ này'],
            ['0', 'Không khấu trừ (dưới ngưỡng, hoặc có cam kết 08/CK-TNCN)'],
          ],
          def: 'auto',
        },
        { k: 'dg', t: 'Diễn giải', type: 'text', req: 1 },
      ],
      build: f => {
        const ym = f.ng.slice(0, 7),
          ngv = KT.hr.vlNguong(ym),
          tx = f.ktr === 'auto' && f.tien >= ngv ? rnd(f.tien * KT.hr.legalVal('thueKhauTruVangLai')) : 0;
        const o = [{ ng: f.ng, dg: f.dg, no: f.tk, co: f.pt, st: f.tien, dt: f.dt }];
        if (tx) o.push({ ng: f.ng, dg: 'Khấu trừ thuế TNCN 10% – ' + f.dg, no: f.pt, co: '3335', st: tx, dt: f.dt });
        return o;
      },
    },
    {
      id: 'dau_ky',
      grp: 'Vốn – Vay',
      name: 'Số dư đầu kỳ (năm mới hoặc bắt đầu dùng phần mềm): tiền, công nợ, lương phải trả, vốn…',
      pre: 'DK',
      icon: '🏁',
      open: true,
      hint: 'Ghi vào Số dư đầu kỳ, không phải bút toán phát sinh. Tiền 111, 112 và tài sản dư Nợ; vốn 4111, 421, nợ phải trả 331, 334 dư Có. Tổng Nợ phải bằng tổng Có',
      fields: [
        { k: 'ng', t: 'Ngày chốt số dư', type: 'date', req: 1 },
        {
          k: 'loai',
          t: 'Khoản',
          type: 'select',
          opts: [
            ['111', 'Tiền mặt (111), dư Nợ'],
            ['112', 'Tiền gửi ngân hàng (112), dư Nợ'],
            ['131', 'Phải thu khách hàng (131), dư Nợ'],
            ['331', 'Phải trả nhà cung cấp (331), dư Có'],
            ['334', 'Lương phải trả người lao động (334), dư Có'],
            ['4111', 'Vốn góp của chủ sở hữu (4111), dư Có'],
            ['421', 'Lợi nhuận sau thuế chưa phân phối (421)'],
            ['154', 'Chi phí sản xuất kinh doanh dở dang (154), dư Nợ'],
            ['1331', 'Thuế GTGT được khấu trừ chuyển kỳ sau (1331), dư Nợ'],
            ['141', 'Tạm ứng (141), dư Nợ'],
            ['156', 'Hàng hóa tồn kho (156), dư Nợ'],
            ['211', 'Tài sản cố định nguyên giá (211), dư Nợ'],
            ['214', 'Hao mòn lũy kế TSCĐ (214), dư Có'],
            ['242', 'Chi phí trả trước (242), dư Nợ'],
            ['3331', 'Thuế GTGT phải nộp (3331), dư Có'],
            ['3335', 'Thuế TNCN phải nộp (3335), dư Có'],
            ['3383', 'BHXH phải nộp (3383), dư Có'],
            ['341', 'Vay phải trả (341), dư Có'],
            ['xx', 'Tài khoản khác (nhập bên dưới)'],
          ],
          def: '111',
        },
        { k: 'tk', t: 'Tài khoản (chỉ khi chọn “Tài khoản khác”)', type: 'acc' },
        {
          k: 'side',
          t: 'Bên dư',
          type: 'select',
          opts: [
            ['auto', 'Theo gợi ý của khoản đã chọn'],
            ['no', 'Dư Nợ'],
            ['co', 'Dư Có'],
          ],
          def: 'auto',
        },
        { k: 'tien', t: 'Số dư', type: 'num', req: 1 },
        { k: 'dt', t: 'Đối tượng (khách hàng, nhà cung cấp, nhân viên nếu có)', type: 'partner' },
        { k: 'dg', t: 'Diễn giải', type: 'text', def: 'Số dư đầu kỳ' },
      ],
      build: f => {
        const tk = f.loai === 'xx' ? f.tk : f.loai;
        if (!tk) throw new Error('Chọn khoản hoặc nhập tài khoản');
        const CO = [
          '331',
          '334',
          '4111',
          '411',
          '421',
          '3331',
          '3383',
          '3384',
          '3386',
          '3382',
          '341',
          '3411',
          '3335',
          '33311',
          '214',
          '2141',
          '2143',
          '4112',
          '412',
          '414',
          '418',
          '3338',
          '3334',
          '3336',
          '3337',
          '335',
          '352',
          '353',
          '344',
          '3387',
        ];
        const side =
          f.side === 'no' || f.side === 'co' ? f.side : CO.includes(String(tk)) || /^(33|34|41|42)/.test(String(tk)) ? 'co' : 'no';
        return [
          {
            ng: f.ng,
            dg: f.dg || 'Số dư đầu kỳ',
            no: side === 'no' ? tk : '',
            co: side === 'co' ? tk : '',
            st: f.tien,
            dt: f.dt,
            _open: 1,
          },
        ];
      },
    },
  ];
  T.forEach(t => {
    let at = -1;
    KT.TPL.forEach((x, i) => {
      if (x.grp === t.grp) at = i;
    });
    KT.TPL.splice(at + 1, 0, t);
  });
  KT.TPL.forEach(t => {
    if (!t.hint) t.hint = KT.nvHint(t.id);
  });
  /** ghi các dòng số dư đầu kỳ (thay dòng cùng TK và đối tượng, không cộng dồn) */
  KT.nvOpenSave = ls => {
    const S = KT.S;
    S.opening = S.opening || [];
    ls.forEach(l => {
      const tk = String(l.no || l.co),
        side = l.no ? 'no' : 'co',
        v = KT.rnd(l.st),
        dt = l.dt || '';
      const row = S.opening.find(x => String(x.tk) === tk && (x.dt || '') === dt && !x.vt && !x.auto);
      const o = { tk, dt, vt: '', sl: '', no: side === 'no' ? v : 0, co: side === 'co' ? v : 0 };
      if (row) Object.assign(row, o);
      else S.opening.push(o);
    });
    KT.nvSyncVon();
  };
  KT.nvOpenSum = () => {
    let no = 0,
      co = 0;
    (KT.S.opening || []).forEach(x => {
      no += KT.num(x.no);
      co += KT.num(x.co);
    });
    return { no, co };
  };

  /* ---- mua hàng, dịch vụ không có hóa đơn: đề xuất hồ sơ, tự vào danh sách “Mua không hóa đơn” (Quản lý hóa đơn) ---- */
  const KHDW =
    'Không có hóa đơn: Nợ tài khoản hàng hoặc chi phí / Có 111, 112, 331 đúng số tiền thực trả, không có Nợ 1331 (không khấu trừ GTGT). Chi phí có được tính vào chi phí được trừ khi quyết toán TNDN hay không phụ thuộc hồ sơ hợp pháp, hãy đối chiếu quy định hiện hành hoặc hỏi cơ quan thuế';
  const KHDD = [
    {
      t: 'Bảng kê thu mua hàng hóa, dịch vụ không có hóa đơn, mẫu 02/TNDN (người bán ký, ghi họ tên, địa chỉ, số CCCD) khi mua của cá nhân không kinh doanh hoặc hàng nông, lâm, thủy sản của người sản xuất trực tiếp, của hộ, cá nhân dưới ngưỡng chịu thuế GTGT',
      r: 1,
    },
    { t: 'Chứng từ thanh toán: phiếu chi hoặc chuyển khoản', r: 1 },
    { t: 'Giấy tờ chứng minh giao dịch có thật: hợp đồng, biên bản giao nhận, đơn đặt hàng, ảnh chụp' },
    { t: 'Lý do không có hóa đơn và người duyệt chi' },
  ];
  KT.NV.mua_khd = { hint: KHDW, docs: [].concat(KHDD, [{ t: 'Phiếu nhập kho', r: 1 }]) };
  KT.NV.mua_dvkhd = { hint: KHDW, docs: [].concat(KHDD, [{ t: 'Biên bản nghiệm thu hoặc xác nhận đã nhận dịch vụ' }]) };
  KT.NVNAME = { mua_khd: 'Mua hàng hóa không có hóa đơn', mua_dvkhd: 'Mua dịch vụ, chi phí không có hóa đơn' };
  KT.nvName = id => KT.NVNAME[id] || (KT.TPL.find(t => t.id === id) || {}).name || id;
  /** phân loại nghiệp vụ của một dòng Sổ PS theo cặp tài khoản (gợi ý, người dùng tự xác nhận) */
  KT.NV.phi_nh = {
    hint: 'Nợ 6428 / Có 112',
    docs: [{ t: 'Giấy báo Nợ hoặc sao kê ngân hàng', r: 1 }, { t: 'Hóa đơn phí dịch vụ do ngân hàng phát hành (để khấu trừ GTGT)' }],
  };
  KT.NV.lai_tg = {
    hint: 'Nợ 112 / Có 515',
    docs: [{ t: 'Giấy báo Có hoặc sao kê ngân hàng', r: 1 }, { t: 'Hợp đồng tiền gửi (nếu gửi có kỳ hạn)' }],
  };
  const C12 = { t: 'Thông báo kết quả đóng bảo hiểm của cơ quan BHXH (C12-TS)', r: 1 },
    PKT = { t: 'Phiếu kế toán có chữ ký người lập, người duyệt', r: 1 };
  KT.NV.chia_bh = {
    hint: 'Nợ 3384, 3386 / Có 3383. Gọn hơn: chia ngay trên chứng từ nộp tiền, Nợ 3383, 3384, 3386 / Có 112',
    docs: [C12, PKT],
  };
  KT.NV.trich_bh = {
    hint: 'Nợ 622, 627, 641, 642 / Có 3383, 3384, 3386, 3382. Ghi chung chứng từ với bảng lương thì không cần giấy riêng',
    docs: [{ t: 'Bảng kê trích nộp các khoản theo lương', r: 1 }, { t: C12.t }],
  };
  KT.NV.cham_bh = {
    hint: 'Nợ 811 / Có 3388 (hoặc Có 112 nếu nộp ngay). Không được trừ khi tính thuế TNDN: gắn nhãn PHAT',
    docs: [C12, PKT],
  };
  Object.assign(KT.NVNAME, {
    chia_bh: 'Chia tiền đã nộp cho từng quỹ bảo hiểm',
    cham_bh: 'Tiền chậm đóng bảo hiểm',
    trich_bh: 'Trích bảo hiểm, kinh phí công đoàn vào chi phí',
    phi_nh: 'Phí ngân hàng',
    lai_tg: 'Lãi tiền gửi ngân hàng',
  });
  KT.nvClassify = KT.lop(l => {
    if (!l || l.tag) return '';
    const no = String(l.no || ''),
      co = String(l.co || ''),
      cash = /^11[12]/,
      pay = /^(11[12]|331|141)/;
    const noHd = !l.hd && (l.thue === undefined || l.thue === null || l.thue === '' || l.thue === 'KHD');
    if (/^133/.test(no) || /^3331/.test(co)) return '';
    if (
      /^112/.test(co) &&
      /^64/.test(no) &&
      /(^| )(phi|fee|charge)( |$)/.test(KT.imp ? KT.imp.norm(l.dg || '') : '') &&
      /(phi (dich vu|ngan hang|chuyen|ck|duy tri|sms|quan ly)|fee|charge)/.test(KT.imp.norm(l.dg || ''))
    )
      return 'phi_nh';
    if (/^112/.test(no) && /^515/.test(co)) return 'lai_tg';
    if (/^635/.test(no) && cash.test(co)) return 'vay';
    if (/^21[13]/.test(no) && pay.test(co)) return noHd ? 'mua_khd' : 'mua_tscd';
    if (/^15[1-3568]/.test(no) && pay.test(co)) return noHd ? 'mua_khd' : 'mua_hang';
    if (/^(6[1-4]|242|154|241)/.test(no) && pay.test(co)) return noHd ? 'mua_dvkhd' : /^331/.test(co) ? 'mua_cp' : 'chi_phi';
    if (/^(6|154|241)/.test(no) && /^334/.test(co)) return 'luong_ht';
    if (/^(6[2-4]|154|241)/.test(no) && /^338[2-6]/.test(co)) return 'trich_bh';
    if (/^334/.test(no) && cash.test(co)) return 'tra_luong';
    if (/^(3382|3383|3384|3386)/.test(no) && cash.test(co)) return 'nop_bh';
    if (/^338[2-6]/.test(no) && /^338[2-6]/.test(co)) return 'chia_bh';
    if (
      /^811/.test(no) &&
      /^(338|11)/.test(co) &&
      /cham dong|cham nop.*(bhxh|bao hiem)|(bhxh|bao hiem).*cham nop/.test(KT.imp.norm(l.dg || ''))
    )
      return 'cham_bh';
    if (/^333/.test(no) && cash.test(co)) return 'nop_thue';
    if (/^(131|11[1-3])/.test(no) && /^511/.test(co)) return 'ban_hang';
    if (cash.test(no) && /^131/.test(co)) return 'thu_kh';
    if (/^331/.test(no) && cash.test(co)) return 'chi_ncc';
    if (/^11[1-3]/.test(no) && /^11[1-3]/.test(co)) return 'rut_nop';
    if (/^411/.test(co) && cash.test(no)) return 'gop_von';
    if (/^341/.test(co) || (/^341/.test(no) && cash.test(co))) return 'vay';
    if (/^141/.test(no) || /^141/.test(co)) return 'tam_ung';
    return '';
  });
  KT.nvWarnBox = l => {
    const w = l && KT.nvWarn ? KT.nvWarn([l]) : [];
    return w.length ? '<div class="notice warn small" style="margin:6px 0">' + w.map(KT.esc).join('<br>') + '</div>' : '';
  };
  /* ---- giấy tờ của một chứng từ: MỘT chỗ tính cho Sổ PS, Sổ đăng ký chứng từ, Giấy tờ chứng minh, Chốt tháng ----
     S.vdoc[id] = { kem: [{ t, r, ok }], mau, goc, luu, to, ghi }. mau: danh sách do mẫu nhập đặt, không suy lại từ định khoản */
  const theoCT = KT.nho(() => {
    const m = new Map();
    KT.S.journal.forEach(l => {
      if (!String(l.ct || '').trim()) return;
      const k = KT.vdk(l.ct, l.ng);
      (m.get(k) || m.set(k, []).get(k)).push(l);
    });
    return m;
  });
  /** các dòng Sổ PS của chứng từ id (KT.vdk) */
  KT.dongCT = id => theoCT().get(id) || [];
  /** dòng trích bảo hiểm, trừ lương đi cùng bảng lương; dòng không rõ việc đi cùng việc đã rõ: không đòi giấy riêng */
  const diKem = (l, id) => id === 't_chung' || id === 'trich_bh' || (id === 't_luong_tru' && /^(338[2-6]|3335)/.test(l.co || ''));
  /** các dòng quyết định giấy tờ của chứng từ: [[dòng, nghiệp vụ]] */
  KT.viecCT = lines => {
    const K = lines.map(l => [l.src || l, KT.nvClassify(l.src || l)]).filter(x => x[1]),
      chinh = K.filter(x => !diKem(...x)),
      ro = K.filter(x => x[1] !== 't_chung');
    return chinh.length ? chinh : ro.length ? ro : K;
  };
  /** giấy tờ một chứng từ cần có, suy từ định khoản và diễn giải: [{ t, r, l: dòng cần giấy này }] hoặc null */
  KT.giayCan = lines => {
    const m = new Map();
    KT.viecCT(lines).forEach(([l, id]) =>
      KT.nvDocs(id).forEach(d => {
        const c = m.get(d.t);
        if (c) c.r = c.r || d.r;
        else m.set(d.t, { t: d.t, r: d.r, l });
      }),
    );
    return m.size ? [...m.values()] : null;
  };
  let nhoTo = null,
    nhoL = null;
  /** gọi khi đổi tình trạng tờ giấy mà chưa qua KT.touch, để lần hỏi kế tiếp trong cùng thao tác không đọc số cũ */
  KT.quenGiay = () => (nhoTo = nhoL = null);
  const nhoLai = (o, fn) => (o && o.v === KT.version && o.S === KT.S ? o : { v: KT.version, S: KT.S, r: fn() });
  /** các tờ đã ký, đã nhận trong sổ quản lý: 'chứng từ|tên giấy' → tờ */
  const xong = () => {
    nhoTo = nhoLai(nhoTo, () => {
      const m = new Map();
      if (KT.hs) KT.hs.ds().forEach(h => h.tt === 'xong' && h.gt && h.ct && m.set(h.ct + '|' + h.gt, h));
      return m;
    });
    return nhoTo.r;
  };
  /** giấy tờ của chứng từ id và tình trạng: [{ t, r, ok, l }] hoặc null khi chưa rõ nghiệp vụ */
  const tinh = (id, lines) => {
    if (!lines.length) return null;
    const o = (KT.S.vdoc || {})[id] || {},
      cu = o.kem || [],
      l0 = lines[0].src || lines[0],
      tuDong = lines.every(l => l.tag),
      mau = cu.length > 0 && (o.mau || lines.some(l => (l.src || l).tp)),
      can = tuDong ? KT.kemTuDong(lines) : mau ? cu : KT.giayCan(lines),
      coCu = cu.some(x => x.ok);
    if (!can) return null;
    const L = can.map(d => {
      const c = cu.find(x => x.t === d.t);
      return { t: d.t, r: !!d.r, l: d.l || l0, ok: !!(c && c.ok) || xong().has(id + '|' + d.t) || (!!o.goc && !coCu && !!d.r) };
    });
    /* giấy đã có của định khoản cũ, giấy ghi thêm khi chốt tháng: vẫn giữ */
    cu.forEach(x => {
      if ((x.ok || x.them) && !L.some(d => d.t === x.t)) L.push({ t: x.t, r: !!x.them && !!x.r, l: l0, ok: !!x.ok });
    });
    return L;
  };
  KT.giayCT = (id, lines) => {
    nhoL = nhoLai(nhoL, () => new Map());
    const m = nhoL.r;
    if (!m.has(id)) m.set(id, tinh(id, lines || KT.dongCT(id)));
    return m.get(id);
  };
  /** đủ giấy bắt buộc. Chứng từ chưa rõ nghiệp vụ thì theo dấu “đã có chứng từ gốc” người dùng tích */
  KT.duGiay = (id, lines) => {
    const L = KT.giayCT(id, lines),
      o = (KT.S.vdoc || {})[id] || {};
    return L && L.some(d => d.r) ? L.every(d => !d.r || d.ok) : !!o.goc;
  };
  /** đánh dấu đã có hoặc chưa có. t: tên giấy; bỏ trống là mọi giấy bắt buộc; '*' là mọi giấy.
      Trả tờ đã vào sổ quản lý nếu vì tờ đó mà không bỏ dấu được */
  KT.datGiay = (id, t, ok) => {
    const vd = (KT.S.vdoc = KT.S.vdoc || {}),
      L = KT.giayCT(id),
      to = xong(),
      o = (vd[id] = vd[id] || {}),
      trung = d => (t === '*' ? true : t ? d.t === t : d.r);
    KT.quenGiay();
    if (!L) {
      o.goc = ok;
      return null;
    }
    const cu = o.kem || [],
      vuong = ok
        ? null
        : L.filter(trung)
            .map(d => to.get(id + '|' + d.t))
            .find(Boolean) || null;
    o.kem = L.map(d => {
      const c = cu.find(x => x.t === d.t) || {},
        x = { t: d.t, r: d.r, ok: trung(d) ? ok : d.ok };
      if (c.them) x.them = 1;
      return x;
    });
    o.goc = o.kem.some(d => d.r) ? o.kem.every(d => !d.r || d.ok) : trung({}) ? ok : !!o.goc;
    return vuong;
  };
  /** chuyển giấy tờ đã đánh dấu, đã vào sổ quản lý từ chứng từ này sang chứng từ khác */
  KT.gopGiay = (cu, moi) => {
    const V = (KT.S.vdoc = KT.S.vdoc || {}),
      a = V[cu],
      b = V[moi];
    if (a && !b) V[moi] = a;
    else if (a) {
      b.kem = b.kem || [];
      (a.kem || [])
        .filter(x => x.ok)
        .forEach(x => {
          const y = b.kem.find(q => q.t === x.t);
          if (y) y.ok = true;
          else b.kem.push(x);
        });
      ['luu', 'to', 'ghi'].forEach(k => (b[k] = b[k] || a[k] || ''));
    }
    delete V[cu];
    if (KT.hs)
      KT.hs.ds().forEach(h => {
        if (h.ct === cu) h.ct = moi;
      });
  };
  /* đổi số hoặc ngày của cả chứng từ, từ bất kỳ nút nào: dấu “đã có” đi theo số mới */
  let vet = {};
  KT.theoVetCT = () => {
    const s = KT.S,
      cu = vet.S === s ? vet.m : null,
      m = new Map(),
      con = new Set(),
      doi = new Map();
    s.journal.forEach(l => {
      let k = cu && cu.get(l.id);
      if (!k || k.ct !== l.ct || k.ng !== l.ng) {
        const n = { ct: l.ct, ng: l.ng, k: String(l.ct || '').trim() ? KT.vdk(l.ct, l.ng) : '' };
        if (k && k.k && n.k && k.k !== n.k) doi.set(k.k, n.k);
        k = n;
      }
      m.set(l.id, k);
      con.add(k.k);
    });
    vet = { S: s, m };
    doi.forEach((moi, k) => con.has(k) || KT.gopGiay(k, moi));
  };
  KT.truocDoi.push(() => KT.theoVetCT());
  /** ghi kết quả tích lúc nhập vào hồ sơ của từng chứng từ. l._kem: { id, a }; kem: { nghiệp vụ: [đã có] } */
  KT.nvKemApply = (ls, kem) => {
    const co = new Map();
    (ls || []).forEach(l => {
      const r = l._kem;
      delete l._kem;
      const id = KT.nvClassify(l);
      if (!id || !l.ct) return;
      const k = r && r.id === id ? r.a : (kem && kem[id]) || [],
        key = KT.vdk(l.ct, l.ng),
        c = co.get(key) || co.set(key, new Set()).get(key);
      KT.nvDocs(id).forEach((d, i) => k[i] && c.add(d.t));
    });
    KT.version++; // các dòng vừa thêm chưa qua KT.touch
    co.forEach((c, key) => {
      const o = (KT.S.vdoc = KT.S.vdoc || {})[key] || (KT.S.vdoc[key] = {}),
        L = KT.giayCT(key);
      if (!L) return;
      o.kem = L.map(d => ({ t: d.t, r: d.r, ok: d.ok || c.has(d.t) }));
      o.goc = o.kem.some(d => d.r) && o.kem.every(d => !d.r || d.ok);
    });
  };
  /** vốn điều lệ tự lên từ số dư đầu kỳ vốn góp (chỉ khi chưa nhập vốn điều lệ) */
  KT.nvSyncVon = () => {
    const S = KT.S,
      c = S.company || {},
      is = a => /^411(1)?$/.test(String(a));
    let v = (S.opening || []).filter(o => is(o.tk)).reduce((a, o) => a + KT.num(o.co) - KT.num(o.no), 0);
    (S.journal || []).forEach(l => {
      if (l.tag) return;
      if (is(l.co) && !is(l.no)) v += KT.num(l.st);
      else if (is(l.no) && !is(l.co)) v -= KT.num(l.st);
    });
    if (v > 0 && !KT.num(c.vonDieuLe)) {
      c.vonDieuLe = KT.rnd(v);
      return KT.rnd(v);
    }
    return 0;
  };
  /** ghi vốn góp từ phần khai vốn vào Sổ PS (Nợ tiền / Có 4111, gắn thành viên); chặn ghi trùng */
  KT.vonGhiPS = o => {
    const S = KT.S,
      tot = KT.num(o.st),
      pt = o.pt || '',
      ng = KT.d.parse(o.ng);
    if (!(tot > 0) || !ng) return { err: 'Nhập ngày và số tiền' };
    const A = KT.acc.has('4111') ? '4111' : '411',
      tk = o.tk || '112';
    if (
      S.journal.some(
        l =>
          !l.tag &&
          String(l.co).startsWith('411') &&
          String(l.no) === tk &&
          KT.d.parse(l.ng) === ng &&
          Math.abs(KT.num(l.st) - tot) < 1 &&
          (l.dc || '') === pt,
      )
    )
      return { err: 'Đã có chứng từ góp vốn cùng ngày, cùng số tiền, cùng thành viên ở Sổ PS' };
    const used = S.journal
        .map(l => String(l.ct || ''))
        .filter(x => /^GV\d\d-\d+$/.test(x))
        .map(x => +x.split('-')[1]),
      n = (used.length ? Math.max(...used) : 0) + 1;
    const ct = 'GV' + ng.slice(2, 4) + '-' + String(n).padStart(4, '0');
    S.journal.push({ id: KT.newId(), ct, ng, no: tk, co: A, st: KT.rnd(tot), dg: o.dg || 'Góp vốn', dc: pt });
    const c = (S.vdoc = S.vdoc || {});
    c[KT.vdk(ct, ng)] = { goc: false, kem: KT.nvDocs('gop_von').map(d => ({ t: d.t, r: d.r, ok: false })) };
    KT.nvSyncVon();
    return { ct };
  };
  /** danh sách mua hàng, dịch vụ không có hóa đơn (tự lấy từ Sổ PS) */
  KT.khdList = () => {
    const out = [];
    KT.S.journal.forEach((l, i) => {
      const id = KT.nvClassify.goc(l);
      if (id !== 'mua_khd' && id !== 'mua_dvkhd' && !(id === 'phi_nh' && !l.hd && !l.thue)) return;
      if (
        /luong|bao hiem|bhxh|nop thue|thue (gtgt|tndn|tncn|mon bai)|lai vay|khau hao/.test(
          KT.imp && KT.imp.norm ? KT.imp.norm(l.dg || '') : String(l.dg || '').toLowerCase(),
        )
      )
        return;
      out.push({
        id: l.id,
        i,
        ng: l.ng,
        ct: l.ct,
        dg: l.dg,
        no: l.no,
        co: l.co,
        st: KT.num(l.st),
        pt: l.dt || l.dc || l.dn || '',
        loai: id === 'mua_khd' ? 'Hàng hóa' : /^21/.test(l.no) ? 'TSCĐ' : 'Dịch vụ, chi phí',
      });
    });
    return out;
  };

  KT.nvExplain = () =>
    '<details class="help" style="margin:6px 0"><summary>Chứng từ là gì? Các loại giấy tờ đi kèm một nghiệp vụ</summary><ul class="muted small" style="margin:6px 0;padding-left:18px;line-height:1.55">' +
    '<li><span class="pill ok">Chứng từ gốc</span> bằng chứng nghiệp vụ đã xảy ra: biên bản giao nhận, nghiệm thu, bảng kê, giấy đề nghị, tin nhắn đặt hàng, ảnh chụp…</li>' +
    '<li><span class="pill ok">Chứng từ bên ngoài</span> do ngân hàng, cơ quan nhà nước, đối tác lập: giấy báo Nợ/Có, sao kê, biên lai, thông báo, tờ khai.</li>' +
    '<li><span class="pill warn">Hóa đơn</span> do người bán lập; mua vào là chứng từ gốc của khoản mua và căn cứ khấu trừ GTGT, tính chi phí.</li>' +
    '<li><span class="pill ok">Chứng từ kế toán</span> do đơn vị lập để ghi sổ: phiếu thu, phiếu chi, phiếu nhập, xuất kho, bảng lương, bảng phân bổ.</li>' +
    '<li><span class="pill info">Hồ sơ pháp lý</span> hợp đồng, quyết định, nghị quyết, điều lệ, báo giá: là căn cứ, <b>không phải chứng từ kế toán</b> và không thay được chứng từ ghi sổ. Hợp đồng cho biết hai bên đã thỏa thuận gì; chứng từ cho biết việc đó đã xảy ra thật chưa.</li></ul>' +
    '<div class="muted small">Một nghiệp vụ thường cần nhiều giấy tờ cùng lúc (ví dụ mua hàng: hóa đơn + phiếu nhập kho + chứng từ thanh toán + hợp đồng nếu có). Tích từng mục đã có.</div></details>';
})(typeof globalThis !== 'undefined' ? globalThis : window);
