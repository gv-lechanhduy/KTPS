// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== GIAO DIỆN: danh mục, số dư đầu kỳ, hệ thống ===== */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    E = KT.esc,
    $ = UI.$,
    S = () => KT.S,
    F = KT.f;

  const ENT = {
    tk: {
      t: 'Tài khoản',
      arr: () => S().accounts,
      key: 'code',
      blank: () => ({ code: '', name: '', type: 'X', p: false, i: false }),
      cols: [
        { k: 'code', t: 'Số hiệu', w: 80 },
        { k: 'name', t: 'Tên tài khoản', w: 340 },
        { k: 'type', t: 'Loại', w: 50 },
        { k: 'p', t: 'Theo dõi đối tượng', ty: 'chk' },
        { k: 'i', t: 'Theo dõi mã hàng', ty: 'chk' },
      ],
      hint: 'Hệ thống tài khoản theo Thông tư 99/2025/TT-BTC, có tài khoản cấp 4–5. Thêm tài khoản chi tiết ở đây; cờ “theo dõi” kế thừa từ tài khoản cha.',
    },
    dt: {
      t: 'Đối tượng (khách hàng, nhà cung cấp)',
      arr: () => S().partners,
      key: 'code',
      blank: () => ({
        code: '',
        name: '',
        type: 'KH',
        mst: '',
        address: '',
        phone: '',
        lienHe: '',
        email: '',
        stk: '',
        nganHang: '',
        dieuKhoan: 0,
        hanMuc: 0,
        nhom: '',
      }),
      cols: [
        { k: 'code', t: 'Mã', w: 80 },
        { k: 'name', t: 'Tên', w: 300 },
        {
          k: 'type',
          t: 'Loại',
          ty: 'sel',
          opts: [
            ['KH', 'Khách hàng'],
            ['NCC', 'Nhà cung cấp'],
            ['CSH', 'Chủ sở hữu / cổ đông'],
            ['KHAC', 'Khác'],
          ],
        },
        { k: 'mst', t: 'Mã số thuế', w: 110 },
        { k: 'cccd', t: 'Số CCCD (cá nhân)', w: 120 },
        { k: 'address', t: 'Địa chỉ', w: 220 },
        { k: 'phone', t: 'Điện thoại', w: 110 },
        { k: 'lienHe', t: 'Người liên hệ', w: 130 },
        { k: 'email', t: 'Email', w: 150 },
        { k: 'stk', t: 'Số tài khoản NH', w: 120 },
        { k: 'nganHang', t: 'Ngân hàng', w: 130 },
        { k: 'dieuKhoan', t: 'Hạn thanh toán (ngày)', ty: 'n', w: 70 },
        { k: 'hanMuc', t: 'Hạn mức nợ', ty: 'n' },
        { k: 'nhom', t: 'Nhóm', w: 90 },
      ],
      hint: 'Mã số thuế dùng cho bảng kê hóa đơn của tờ khai GTGT. Thiếu MST sẽ có cảnh báo.',
      facet: {
        k: 'type',
        def: 'KH',
        opts: [
          ['KH', 'Khách hàng'],
          ['NCC', 'Nhà cung cấp'],
          ['CSH', 'Chủ sở hữu, cổ đông'],
          ['KHAC', 'Khác'],
        ],
        pre: { KH: 'KH', NCC: 'NCC', CSH: 'CSH', KHAC: 'DT' },
      },
    },
    vt: {
      t: 'Vật tư, hàng hóa, thành phẩm',
      arr: () => S().items,
      key: 'code',
      blank: () => ({
        code: '',
        name: '',
        unit: '',
        tk: '156',
        loai: 'HH',
        nhom: '',
        tkDT: '5111',
        thue: '10',
        giaMua: 0,
        giaBan: 0,
        tonMin: 0,
      }),
      cols: [
        { k: 'code', t: 'Mã', w: 80 },
        { k: 'name', t: 'Tên', w: 300 },
        { k: 'unit', t: 'ĐVT', w: 60 },
        {
          k: 'tk',
          t: 'TK kho',
          ty: 'sel',
          opts: [
            ['152', '152 Nguyên vật liệu'],
            ['153', '153 Công cụ dụng cụ'],
            ['155', '155 Thành phẩm'],
            ['156', '156 Hàng hóa'],
            ['157', '157 Hàng gửi bán'],
            ['158', '158 Hàng hóa kho bảo thuế'],
          ],
        },
        {
          k: 'loai',
          t: 'Loại',
          ty: 'sel',
          opts: [
            ['HH', 'Hàng hóa'],
            ['NVL', 'Nguyên vật liệu'],
            ['CCDC', 'Công cụ dụng cụ'],
            ['TP', 'Thành phẩm'],
            ['DV', 'Dịch vụ'],
          ],
        },
        { k: 'nhom', t: 'Nhóm', w: 90 },
        {
          k: 'tkDT',
          t: 'TK doanh thu',
          ty: 'sel',
          opts: [
            ['5111', '5111 Bán hàng hóa'],
            ['5112', '5112 Bán thành phẩm'],
            ['5113', '5113 Dịch vụ'],
          ],
        },
        {
          k: 'thue',
          t: 'Thuế suất',
          ty: 'sel',
          opts: [
            ['10', '10%'],
            ['8', '8%'],
            ['5', '5%'],
            ['0', '0%'],
            ['KCT', 'Không chịu thuế'],
          ],
        },
        { k: 'giaMua', t: 'Giá mua chuẩn', ty: 'n' },
        { k: 'giaBan', t: 'Giá bán chuẩn', ty: 'n' },
        { k: 'tonMin', t: 'Tồn tối thiểu', ty: 'q' },
      ],
      hint: 'Giá xuất kho tự động từ sổ PS theo phương pháp đã chọn ở Công ty và hệ thống. Chọn loại hàng thì tài khoản kho, tài khoản doanh thu được gợi ý sẵn.',
      facet: {
        k: 'loai',
        def: 'HH',
        opts: [
          ['HH', 'Hàng hóa'],
          ['NVL', 'Nguyên vật liệu'],
          ['CCDC', 'Công cụ dụng cụ'],
          ['TP', 'Thành phẩm'],
          ['DV', 'Dịch vụ'],
        ],
        pre: { HH: 'HH', NVL: 'NVL', CCDC: 'CC', TP: 'TP', DV: 'DV' },
        set: {
          HH: { tk: '156', tkDT: '5111' },
          NVL: { tk: '152', tkDT: '5111' },
          CCDC: { tk: '153', tkDT: '5111' },
          TP: { tk: '155', tkDT: '5112' },
          DV: { tk: '156', tkDT: '5113' },
        },
      },
    },
    dh: {
      t: 'Đơn hàng, công trình, lệnh sản xuất',
      arr: () => S().orders,
      key: 'code',
      blank: () => ({ code: '', name: '', loai: 'SX' }),
      cols: [
        { k: 'code', t: 'Mã', w: 64 },
        { k: 'name', t: 'Tên', w: 250 },
        {
          k: 'loai',
          t: 'Loại',
          ty: 'sel',
          w: 104,
          opts: [
            ['SX', 'Sản xuất'],
            ['BH', 'Bán hàng'],
            ['DV', 'Dịch vụ'],
            ['XD', 'Công trình'],
            ['CH', 'Cửa hàng'],
          ],
        },
        { k: 'bd', t: 'Ngày bắt đầu', ty: 'd', w: 100 },
        { k: 'dk', t: 'Dự kiến hoàn thành', ty: 'd', w: 100 },
        { k: 'ht', t: 'Hoàn thành / nghiệm thu / nhập kho', ty: 'd', w: 100 },
        { k: 'gtHD', t: 'Giá trị hợp đồng', ty: 'n', w: 110 },
        { k: 'dd', t: 'Làm tại (mã địa điểm)', w: 72, l: 'dl-dh' },
        { k: 'kh', t: 'Khách hàng', w: 72 },
        { k: 'hd', t: 'Số hợp đồng', w: 120 },
        { k: 'tp', t: 'Thành phẩm (SX)', w: 80 },
        { k: 'slKH', t: 'SL kế hoạch (SX)', ty: 'n', w: 70 },
      ],
      hint: 'Chi phí gắn mã đơn hàng được tập hợp vào 154 theo từng mã. Sản xuất: giữ ở 154 đến khi nhập kho thành phẩm. Dịch vụ, Công trình: giữ dở dang đến ngày hoàn thành / nghiệm thu (hoặc khi ghi doanh thu có gắn mã), lúc đó tự chuyển giá vốn 632.',
      facet: {
        k: 'loai',
        def: 'SX',
        opts: [
          ['SX', 'Sản xuất'],
          ['BH', 'Bán hàng'],
          ['DV', 'Dịch vụ'],
          ['XD', 'Công trình'],
        ],
        pre: { SX: 'DH', BH: 'BH', DV: 'DV', XD: 'CT' },
      },
    },
    nv: {
      t: 'Nhân viên',
      arr: () => S().employees,
      key: 'code',
      blank: () => ({
        code: '',
        name: '',
        chucDanh: '',
        cccd: '',
        mst: '',
        soBHXH: '',
        vao: D.today(),
        luongCB: 0,
        phuCap: 0,
        anTrua: 0,
        luongDongBH: 0,
        tkChiPhi: '642',
        thueKieu: 'luytien',
        npt: [],
      }),
      cols: [
        { k: 'code', t: 'Mã', w: 64 },
        { k: 'name', t: 'Họ tên', w: 160 },
        { k: 'chucDanh', t: 'Chức danh', w: 110 },
        { k: 'boPhan', t: 'Bộ phận', w: 90 },
        { k: 'dd', t: 'Nơi làm việc (mã địa điểm)', w: 72, l: 'dl-dh' },
        { k: 'cccd', t: 'CCCD', w: 110 },
        { k: 'mst', t: 'MST cá nhân', w: 100 },
        { k: 'soBHXH', t: 'Số sổ BHXH', w: 100 },
        { k: 'vao', t: 'Vào làm', ty: 'd' },
        { k: 'nghi', t: 'Nghỉ việc', ty: 'd' },
        { k: 'ngach', t: 'Ngạch', w: 64, l: 'dl-ng' },
        { k: 'bac', t: 'Bậc', ty: 'n', w: 44 },
        { k: 'luongCB', t: 'Lương cơ bản (tự lấy theo ngạch bậc nếu có)', ty: 'n' },
        { k: 'phuCap', t: 'Phụ cấp tính BH', ty: 'n' },
        { k: 'anTrua', t: 'Ăn trưa', ty: 'n' },
        { k: 'luongDongBH', t: 'Lương đóng BH', ty: 'n' },
        { k: 'tkChiPhi', t: 'TK chi phí', w: 64 },
        { k: 'dh', t: 'Đơn hàng', w: 64 },
        {
          k: 'loaiHD',
          t: 'Loại hợp đồng',
          ty: 'sel',
          opts: [
            ['', 'Chưa chọn (coi như có đóng BH)'],
            ['kxd', 'Không xác định thời hạn'],
            ['xd', 'Xác định thời hạn'],
            ['thuviec', 'Thử việc (không đóng BH)'],
            ['thoivu', 'Dưới 1 tháng (không đóng BH)'],
          ],
        },
        { k: 'banTG', t: 'Làm bán thời gian (đóng BH khi lương từ mức tham chiếu)', ty: 'chk' },
        { k: 'quaDaoTao', t: 'Đã qua đào tạo (sàn +7%)', ty: 'chk' },
        { k: 'doanVien', t: 'Đoàn viên công đoàn (trừ đoàn phí)', ty: 'chk' },
        {
          k: 'thueKieu',
          t: 'Cách tính thuế',
          ty: 'sel',
          opts: [
            ['luytien', 'Biểu lũy tiến (HĐLĐ)'],
            ['vanglai', 'Khấu trừ 10% (vãng lai)'],
            ['khongkhautru', 'Không khấu trừ'],
          ],
        },
      ],
      extra: [['npt', 'Người phụ thuộc']],
      hint: 'Lương đóng BH để trống sẽ lấy lương cơ bản + phụ cấp tính BH + các khoản trong mục Phụ cấp, hỗ trợ đã đánh dấu tính BH; hệ thống tự kẹp giữa lương tối thiểu vùng và 20 lần lương cơ sở.',
    },
    tl: {
      t: 'Thang lương',
      arr: () => S().payScale,
      key: 'code',
      blank: () => ({ code: '', name: '', min: 0, h: [1, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7] }),
      cols: [
        { k: 'code', t: 'Mã ngạch', w: 70 },
        { k: 'name', t: 'Ngạch, nhóm chức danh', w: 220 },
        { k: 'min', t: 'Mức lương bậc 1', ty: 'n', w: 110 },
      ].concat([2, 3, 4, 5, 6, 7, 8].map(n => ({ k: 'h' + n, t: 'Hệ số bậc ' + n, ty: 'h', w: 70 }))),
      hint: 'Thang lương: mỗi ngạch có mức lương bậc 1 và hệ số các bậc sau (bậc 1 có hệ số 1). Mức lương một bậc = mức bậc 1 × hệ số. Ở mục Nhân viên chọn Ngạch và Bậc thì Lương cơ bản tự lấy; sửa thang thì lương nhân viên cập nhật theo (Điều 93 Bộ luật Lao động 2019).',
    },
    ts: {
      t: 'Tài sản cố định',
      arr: () => S().assets,
      key: 'code',
      blank: () => ({ code: '', name: '', nhom: '211', nguyenGia: 0, thang: 36, batDau: D.today(), tkChiPhi: '642' }),
      cols: [
        { k: 'code', t: 'Mã', w: 70 },
        { k: 'name', t: 'Tên', w: 240 },
        {
          k: 'nhom',
          t: 'Nhóm',
          ty: 'sel',
          opts: [
            ['211', 'Hữu hình (211)'],
            ['213', 'Vô hình (213)'],
          ],
        },
        { k: 'nguyenGia', t: 'Nguyên giá', ty: 'n' },
        { k: 'thang', t: 'Số tháng khấu hao', ty: 'n', w: 70 },
        { k: 'batDau', t: 'Ngày đưa vào dùng', ty: 'd' },
        { k: 'thanhLy', t: 'Ngày thanh lý', ty: 'd' },
        { k: 'tkChiPhi', t: 'TK chi phí', w: 64 },
        { k: 'dh', t: 'Đơn hàng', w: 64 },
      ],
      hint: 'Khấu hao đường thẳng, bắt đầu từ tháng kế tiếp tháng đưa vào sử dụng. Sinh bút toán ở mục Bút toán tự động.',
    },
    cp: {
      t: 'Chi phí chờ phân bổ (242)',
      arr: () => S().prepaids,
      key: 'code',
      blank: () => ({ code: '', name: '', gia: 0, thang: 12, tu: D.today(), tkChiPhi: '642' }),
      cols: [
        { k: 'code', t: 'Mã', w: 70 },
        { k: 'name', t: 'Tên', w: 260 },
        { k: 'gia', t: 'Giá trị', ty: 'n' },
        { k: 'thang', t: 'Số tháng phân bổ', ty: 'n', w: 70 },
        { k: 'tu', t: 'Bắt đầu phân bổ', ty: 'd' },
        { k: 'tkChiPhi', t: 'TK chi phí', w: 64 },
        { k: 'dh', t: 'Đơn hàng', w: 64 },
      ],
      hint: 'Dùng để tách chi phí trả trước ngắn hạn / dài hạn trên B01 và sinh bút toán phân bổ hằng tháng.',
    },
    dk: {
      t: 'Số dư đầu kỳ',
      arr: () => S().opening,
      key: null,
      blank: () => ({ tk: '', dt: '', vt: '', sl: '', no: 0, co: 0 }),
      cols: [
        { k: 'tk', t: 'Tài khoản', w: 80, l: 'dl-acc' },
        { k: 'dt', t: 'Đối tượng', w: 90, l: 'dl-pt' },
        { k: 'vt', t: 'Mã hàng', w: 80, l: 'dl-it' },
        {
          k: '_n',
          t: 'Tên (tự hiện)',
          ty: 'ro',
          fn: r => {
            const p = S()
                .partners.concat(S().employees)
                .find(x => x.code === r.dt),
              i = S().items.find(x => x.code === r.vt),
              a = S().accounts.find(x => x.code === r.tk);
            return [a && a.name, p && p.name, i && i.name].filter(Boolean).join(' · ');
          },
        },
        { k: 'sl', t: 'Số lượng', ty: 'q' },
        { k: 'no', t: 'Dư Nợ', ty: 'n' },
        { k: 'co', t: 'Dư Có', ty: 'n' },
      ],
      hint: 'Chỉ nhập số dư đầu kỳ (đầu kỳ ghi sổ). Tổng dư Nợ phải bằng tổng dư Có. Tài khoản theo dõi đối tượng/mã hàng thì nhập từng đối tượng.',
    },
  };
  const isH = k => /^h[2-8]$/.test(k);
  const vals = (c, r) => {
    const v = isH(c.k) ? (r.h || [])[+c.k[1] - 1] : r[c.k];
    if (c.ty === 'h') return v === '' || v == null ? '' : String(Math.round(KT.num(v) * 100) / 100).replace('.', ',');
    if (c.ty === 'd') return D.fmt(D.parse(v)) || v || '';
    if (c.ty === 'n') return v === '' || v == null ? '' : KT.f(KT.num(v));
    if (c.ty === 'q') return KT.fq(KT.num(v));
    return v == null ? '' : v;
  };
  const DMG = { dk: ['dk'], dt: ['dt'], vt: ['vt'], nv: ['nv'], dh: ['dh'], tk: ['tk'], ts: ['ts', 'cp'], tl: ['tl'] };
  const ENTPRE = { nv: 'NV', ts: 'TS', cp: 'CP' };
  UI.route('dm', 'Tất cả danh mục', 'Danh mục', false, () => {
    const grp = DMG[UI.sub.dmg] || ['dt'];
    if (!grp.includes(UI.sub.dm)) UI.sub.dm = grp[0];
    const id = UI.sub.dm;
    const e = ENT[id];
    const arr = e.arr();
    const q = (UI.sub.dmq || '').toLowerCase();
    const fct = e.facet;
    const fsel = (UI.sub.dmfa = UI.sub.dmfa || {})[id] || 'all';
    const dls =
      '<datalist id="dl-ng">' +
      S()
        .payScale.map(a => '<option value="' + E(a.code) + '">' + E(a.name) + '</option>')
        .join('') +
      '</datalist><datalist id="dl-acc">' +
      S()
        .accounts.map(a => '<option value="' + E(a.code) + '">' + E(a.name) + '</option>')
        .join('') +
      '</datalist><datalist id="dl-pt">' +
      S()
        .partners.concat(S().employees)
        .map(p => '<option value="' + E(p.code) + '">' + E(p.name) + '</option>')
        .join('') +
      '</datalist><datalist id="dl-it">' +
      S()
        .items.map(p => '<option value="' + E(p.code) + '">' + E(p.name) + '</option>')
        .join('') +
      '</datalist>';
    const tabs =
      grp.length < 2
        ? ''
        : grp
            .map(
              k =>
                '<button class="' +
                (k === id ? 'on' : '') +
                '" data-a="dmtab" data-k="' +
                k +
                '">' +
                E(ENT[k].t.replace(/ \(.*/, '')) +
                '</button>',
            )
            .join('');
    const dmTot = arr.filter(
        r => !(fct && fsel !== 'all' && (r[fct.k] || fct.def) !== fsel) && !(q && !JSON.stringify(r).toLowerCase().includes(q)),
      ).length,
      dmPg = UI.pager('dm-' + id + fsel + q, dmTot, 200);
    let rows = '';
    let n = 0;
    arr.forEach((r, i) => {
      if (fct && fsel !== 'all' && (r[fct.k] || fct.def) !== fsel) return;
      if (q && !JSON.stringify(r).toLowerCase().includes(q)) return;
      n++;
      if (n <= dmPg.a || n > dmPg.b) return;
      rows +=
        '<tr data-i="' +
        i +
        '">' +
        e.cols
          .map(c => {
            if (c.ty === 'ro') return '<td class="small muted" style="min-width:180px">' + E(c.fn(r)) + '</td>';
            if (c.ty === 'chk')
              return '<td class="c"><input type="checkbox" data-c="dmf" data-k="' + c.k + '"' + (r[c.k] ? ' checked' : '') + '></td>';
            if (c.ty === 'sel')
              return (
                '<td><select data-c="dmf" data-k="' +
                c.k +
                '">' +
                c.opts
                  .map(o => '<option value="' + E(o[0]) + '"' + (r[c.k] === o[0] ? ' selected' : '') + '>' + E(o[1]) + '</option>')
                  .join('') +
                '</select></td>'
              );
            return (
              '<td><input data-c="dmf" data-k="' +
              c.k +
              '" class="' +
              (c.ty === 'n' || c.ty === 'q' || c.ty === 'h' ? 'num' : '') +
              '" value="' +
              E(vals(c, r)) +
              '" style="width:' +
              (c.w || 110) +
              'px"' +
              (c.l ? ' list="' + c.l + '"' : '') +
              ' autocomplete="off"></td>'
            );
          })
          .join('') +
        (e.extra
          ? '<td><button class="btn sm" data-a="npt" data-i="' +
            i +
            '">' +
            (r.npt || []).length +
            ' người</button></td><td><button class="btn sm" data-a="khoan" data-i="' +
            i +
            '">' +
            (r.khoan || []).length +
            ' khoản' +
            (KT.hr.khoanSum(r, (KT.compute().last || D.today()).slice(0, 7)).tong
              ? ' · ' + KT.f(KT.hr.khoanSum(r, (KT.compute().last || D.today()).slice(0, 7)).tong)
              : '') +
            '</button></td>'
          : '') +
        '<td><button class="btn sm dng" data-a="dmdel" data-i="' +
        i +
        '" title="Xóa">✕</button></td></tr>';
    });
    let sug = '';
    if (id === 'dk')
      sug =
        '<div class="notice small"><b>Cách nhập:</b> mỗi dòng một tài khoản; tài khoản có theo dõi khách hàng, nhà cung cấp, hàng hóa (131, 331, 152, 155, 156…) thì nhập từng đối tượng, từng mã hàng. Bấm <b>Đề xuất dòng nhập</b> để hệ thống liệt kê sẵn các tài khoản thường dùng, từng khách hàng, nhà cung cấp, từng mặt hàng đã có ở danh mục; bạn chỉ điền số tiền. Dòng để trống số tiền không ảnh hưởng báo cáo. <b>Vốn:</b> vốn góp (4111) nhập ở đây hoặc ở mục Vốn điều lệ, góp vốn đều tính một lần; vốn điều lệ tự điền từ số dư vốn góp, và phần khai vốn chưa góp có nút ghi vào Sổ PS.</div><div class="row" style="margin:8px 0"><button class="btn pri" data-a="filldk">Gợi ý số dư từ sổ PS</button><button class="btn" data-a="dksug">Đề xuất dòng nhập</button><button class="btn" data-a="dksort">Sắp xếp theo tài khoản</button><button class="btn" data-a="dkclean">Xóa dòng chưa có số</button></div>';
    if (id === 'dk') sug = dkGuide() + sug.replace(/<div class="notice small">[^]*?<\/div>/, '');
    let chk = '';
    if (id === 'dk') {
      let sn = 0,
        sc = 0;
      S().opening.forEach(o => {
        sn += KT.num(o.no);
        sc += KT.num(o.co);
      });
      chk =
        '<div class="notice ' +
        (Math.abs(sn - sc) < 1 ? 'ok' : 'bad') +
        '">Tổng dư Nợ ' +
        KT.f(sn) +
        ' · Tổng dư Có ' +
        KT.f(sc) +
        (Math.abs(sn - sc) < 1 ? ' · Cân.' : ' · Lệch ' + KT.f(sn - sc) + '. Báo cáo sẽ lệch cho đến khi cân.') +
        '</div>';
    }
    return (
      dls +
      '<div class="ph"><div><h1>' +
      E(e.t.replace(/ \(.*/, '')) +
      '</h1><div class="sub">' +
      E(e.hint) +
      '</div></div><span class="sp"></span><input type="search" id="dmq" placeholder="Lọc…" value="' +
      E(UI.sub.dmq || '') +
      '" data-c="dmq">' +
      UI.dmBtns(id) +
      '<button class="btn pri" data-a="dmadd">+ Thêm</button></div>' +
      (tabs ? '<div class="tabs">' + tabs + '</div>' : '') +
      (fct
        ? '<div class="tabs">' +
          [['all', 'Tất cả']]
            .concat(fct.opts)
            .map(
              o =>
                '<button class="' +
                (fsel === o[0] ? 'on' : '') +
                '" data-a="dmfa" data-k="' +
                o[0] +
                '">' +
                E(o[1]) +
                ' <span class="faint">' +
                (o[0] === 'all' ? arr.length : arr.filter(r => (r[fct.k] || fct.def) === o[0]).length) +
                '</span></button>',
            )
            .join('') +
          '</div>'
        : '') +
      sug +
      chk +
      '<div class="card flat"><div class="tw" style="max-height:calc(100vh - 280px)"><table class="t ps" style="width:auto"><thead><tr>' +
      e.cols.map(c => '<th class="' + (c.ty === 'n' || c.ty === 'q' ? 'r' : '') + '">' + E(c.t) + '</th>').join('') +
      (e.extra ? '<th>' + E(e.extra[0][1]) + '</th><th>Phụ cấp, hỗ trợ</th>' : '') +
      '<th></th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="9" style="padding:18px" class="muted">Chưa có mục nào.</td></tr>') +
      '</tbody></table></div></div>' +
      dmPg.html +
      (n > 400 ? '<div class="muted small">Chỉ hiển thị 400 mục đầu; dùng ô lọc để tìm.</div>' : '')
    );
  });
  UI.act.dmtab = el => {
    UI.sub.dm = el.dataset.k;
    UI.sub.dmq = '';
    UI.render();
  };
  UI.chg.dmq = el => {
    UI.sub.dmq = el.value;
    UI.render();
    const q = $('#dmq');
    if (q) {
      q.focus();
      q.setSelectionRange(q.value.length, q.value.length);
    }
  };
  UI.chg.dmf = el => {
    const e = ENT[UI.sub.dm || 'dt'];
    const i = +el.closest('tr').dataset.i;
    const r = e.arr()[i];
    const k = el.dataset.k;
    const c = e.cols.find(x => x.k === k);
    let v = el.type === 'checkbox' ? el.checked : el.value.trim();
    if (c.ty === 'n' || c.ty === 'h') v = KT.num(v);
    else if (c.ty === 'q') v = v === '' ? '' : KT.num(v);
    else if (c.ty === 'd') {
      const p = D.parse(v);
      if (v && !p) {
        UI.toast('Ngày không hợp lệ');
        el.value = vals(c, r);
        return;
      }
      v = p;
    }
    if (e.key === k && v && e.arr().some((x, j) => j !== i && x[k] === v)) {
      UI.toast('Mã “' + v + '” đã tồn tại');
      el.value = r[k];
      return;
    }
    if (UI.sub.dm === 'tl' && isH(k)) {
      r.h = r.h || [];
      r.h[+k[1] - 1] = v;
    } else r[k] = v;
    if (c.ty) el.value = vals(c, r);
    if (UI.sub.dm === 'tl' || (UI.sub.dm === 'nv' && (k === 'ngach' || k === 'bac'))) KT.applyScale();
    KT.touch(true);
  };
  const nextCode = (arr, pre) => {
    let m = 0;
    arr.forEach(x => {
      const r = String(x.code || '').match(new RegExp('^' + pre + '-?(\\d+)$'));
      if (r) m = Math.max(m, +r[1]);
    });
    return pre + String(m + 1).padStart(3, '0');
  };
  UI.act.dmfa = el => {
    (UI.sub.dmfa = UI.sub.dmfa || {})[UI.sub.dm] = el.dataset.k;
    UI.render();
  };
  UI.act.dmadd = () => {
    const id = UI.sub.dm || 'dt';
    const e = ENT[id];
    const row = e.blank();
    const fct = e.facet;
    const fsel = (UI.sub.dmfa || {})[id] || 'all';
    if (fct) {
      const t = fsel !== 'all' ? fsel : fct.def;
      row[fct.k] = t;
      Object.assign(row, (fct.set || {})[t] || {});
      row.code = nextCode(e.arr(), fct.pre[t]);
    } else if (e.key === 'code' && ENTPRE[id]) row.code = nextCode(e.arr(), ENTPRE[id]);
    e.arr().push(row);
    KT.touch(true);
    UI.sub.dmq = '';
    UI.render();
    const l = document.querySelector('.ps tbody tr:last-child input');
    if (l) {
      l.focus();
      l.scrollIntoView({ block: 'nearest' });
    }
  };
  /* Nhóm số dư đầu kỳ: nhập gì, lấy ở đâu, theo dõi chi tiết theo đối tượng nào */
  const DKG = [
    {
      k: 'tien',
      t: 'Tiền',
      tks: ['111', '112', '1121', '113', '1281'],
      what: 'Số dư quỹ tiền mặt, từng tài khoản ngân hàng, tiền đang chuyển, tiền gửi có kỳ hạn ngày chốt sổ.',
      src: 'Biên bản kiểm quỹ; sao kê ngân hàng ngày chốt.',
    },
    {
      k: 'thu',
      t: 'Phải thu khách hàng',
      tks: ['131'],
      per: 'KH',
      what: 'Từng khách hàng còn nợ: nhập theo từng khách (dư Nợ). Khách đã ứng trước thì ghi dư Có.',
      src: 'Biên bản đối chiếu công nợ.',
    },
    {
      k: 'ung',
      t: 'Tạm ứng, phải thu khác',
      tks: ['141', '136', '138', '1381', '1388'],
      what: 'Các khoản tạm ứng chưa thanh toán, phải thu nội bộ, phải thu khác, tài sản thiếu chờ xử lý.',
      src: 'Sổ tạm ứng.',
    },
    {
      k: 'kho',
      t: 'Hàng tồn kho',
      tks: ['151', '152', '153', '155', '156', '157', '2294'],
      per: 'ITEM',
      what: 'Từng mã hàng: số lượng và giá trị tồn. Chỉ nhập mã hàng đã có ở Danh mục hàng hóa, vật tư.',
      src: 'Biên bản kiểm kê kho, thẻ kho.',
    },
    {
      k: 'dd',
      t: 'Chi phí sản xuất, kinh doanh dở dang',
      tks: ['154'],
      what: 'Chi phí đã tập hợp ở cuối kỳ trước nhưng chưa kết chuyển sang giá vốn hoặc thành phẩm (ví dụ chi phí lương, chi phí dịch vụ tháng cuối chưa kết chuyển). Nếu kỳ này có kết chuyển 154 sang 632 hoặc 155 thì phải có số dư đầu kỳ này, nếu không 154 sẽ bị âm.',
      src: 'Bảng tính giá thành, bảng kê chi phí dở dang kỳ trước; Bảng cân đối kế toán kỳ trước (mục hàng tồn kho, chi phí SXKD dở dang).',
    },
    {
      k: 'tscd',
      t: 'Tài sản cố định',
      tks: ['211', '212', '213', '214', '217', '241'],
      what: 'TK 211, 213 nguyên giá (dư Nợ) và TK 214 hao mòn lũy kế (dư Có); 217 bất động sản đầu tư; 241 xây dựng cơ bản dở dang. Chi tiết từng tài sản khai ở Danh mục TSCĐ.',
      src: 'Sổ TSCĐ.',
    },
    {
      k: 'tra',
      t: 'Chi phí trả trước',
      tks: ['242'],
      what: 'Phần chi phí đã trả còn phải phân bổ.',
      src: 'Bảng phân bổ chi phí trả trước.',
    },
    {
      k: 'ncc',
      t: 'Phải trả nhà cung cấp',
      tks: ['331'],
      per: 'NCC',
      what: 'Từng nhà cung cấp mình còn nợ (dư Có). Ứng trước cho nhà cung cấp thì ghi dư Nợ.',
      src: 'Biên bản đối chiếu công nợ.',
    },
    {
      k: 'luong',
      t: 'Lương, BH, thuế phải nộp',
      tks: ['334', '3383', '3384', '3386', '3382', '3331', '33311', '3334', '3335', '3336', '3337', '3338', '3339'],
      what: 'Lương chưa trả, BHXH/BHYT/BHTN, kinh phí công đoàn, thuế GTGT, TNDN, TNCN, môn bài còn phải nộp.',
      src: 'Tờ khai thuế kỳ trước, bảng lương, thông báo BHXH.',
    },
    {
      k: 'vat',
      t: 'Thuế GTGT được khấu trừ kỳ trước',
      tks: ['133', '1331', '1332'],
      what: 'Thuế GTGT đầu vào còn được khấu trừ chuyển sang (dư Nợ 1331, 1332). Lấy ở tờ khai 01/GTGT kỳ trước, chỉ tiêu [43] “Thuế GTGT còn được khấu trừ chuyển kỳ sau”; phần mềm đưa vào chỉ tiêu [22] của tờ khai kỳ đầu tiên. Thuế GTGT còn phải nộp kỳ trước thì ghi dư Có 3331 ở nhóm Lương, BH, thuế phải nộp.',
      src: 'Tờ khai 01/GTGT kỳ cuối cùng đã nộp.',
    },
    {
      k: 'dtu',
      t: 'Đầu tư, ký quỹ, tiền cọc',
      tks: ['121', '128', '221', '222', '228', '244', '2293'],
      what: 'Chứng khoán, tiền gửi có kỳ hạn, góp vốn vào đơn vị khác; tiền cọc, ký quỹ đã nộp (244). Dự phòng phải thu khó đòi ghi dư Có 2293.',
      src: 'Sao kê tiền gửi có kỳ hạn, hợp đồng thuê, biên bản ký quỹ.',
    },
    {
      k: 'vay',
      t: 'Vay, chi phí phải trả, doanh thu nhận trước',
      tks: ['341', '344', '335', '3387', '3388', '352', '353', '3381'],
      what: 'Vay và nợ thuê tài chính còn phải trả (341); chi phí đã tính nhưng chưa trả (335); doanh thu nhận trước (3387); quỹ khen thưởng phúc lợi (353).',
      src: 'Hợp đồng vay, bảng tính chi phí phải trả.',
    },
    {
      k: 'von',
      t: 'Vốn và lợi nhuận',
      tks: ['411', '4111', '4112', '412', '413', '414', '418', '419', '421', '4211', '4212'],
      what: 'Vốn góp chủ sở hữu (411), thặng dư vốn, các quỹ thuộc vốn chủ (414, 418), cổ phiếu mua lại (419, dư Nợ) và lợi nhuận sau thuế chưa phân phối (421; lỗ ghi dư Nợ).',
      src: 'Bảng cân đối kế toán kỳ trước.',
    },
  ];
  /** tài khoản chi tiết (1111, 3341, 2112…) thuộc nhóm có mã khớp dài nhất */
  const dkIn = (g, o) => {
    const tk = String(o.tk || '');
    let n = 0,
      nh = null;
    DKG.forEach(x =>
      x.tks.forEach(t => {
        if (t.length > n && tk.startsWith(t)) {
          n = t.length;
          nh = x;
        }
      }),
    );
    return nh === g;
  };
  const dkRows = g => S().opening.filter(o => dkIn(g, o));
  const dkAdd = g => {
    const op = S().opening,
      has = (tk, dt, vt) => op.some(o => o.tk === tk && (o.dt || '') === (dt || '') && (o.vt || '') === (vt || ''));
    let n = 0;
    const push = (tk, dt, vt) => {
      if (!S().accounts.some(a => a.code === tk) || has(tk, dt, vt)) return;
      op.push({ tk, dt: dt || '', vt: vt || '', sl: '', no: 0, co: 0 });
      n++;
    };
    if (g.per === 'KH')
      S().partners.forEach(p => {
        if (p.type === 'KH') push('131', p.code);
      });
    else if (g.per === 'NCC')
      S().partners.forEach(p => {
        if (p.type === 'NCC') push('331', p.code);
      });
    else if (g.per === 'ITEM') S().items.forEach(i => push(i.tk || '156', '', i.code));
    else g.tks.forEach(tk => push(tk));
    return n;
  };
  UI.act.dkgrp = el => {
    const g = DKG.find(x => x.k === el.dataset.k);
    const n = g ? dkAdd(g) : 0;
    UI.sub.dmq = '';
    KT.touch(true);
    UI.render();
    UI.toast(
      n
        ? 'Đã thêm ' + n + ' dòng; điền số tiền vào cột dư Nợ hoặc dư Có.'
        : 'Nhóm này đã có đủ dòng đề xuất. Nhập số tiền ở bảng bên dưới.',
    );
  };
  UI.act.dksug = () => {
    let n = 0;
    DKG.forEach(g => {
      n += dkAdd(g);
    });
    UI.sub.dmq = '';
    KT.touch(true);
    UI.render();
    UI.toast(n ? 'Đã thêm ' + n + ' dòng đề xuất; điền số tiền vào cột dư Nợ hoặc dư Có.' : 'Không còn dòng nào cần đề xuất thêm.');
  };
  const dkGuide = () => {
    const rows = DKG.map(g => {
      const r = dkRows(g),
        filled = r.filter(o => KT.num(o.no) || KT.num(o.co) || KT.num(o.sl)).length,
        sn = r.reduce((s, o) => s + KT.num(o.no), 0),
        sc = r.reduce((s, o) => s + KT.num(o.co), 0);
      const exp =
        g.per === 'KH'
          ? S().partners.filter(p => p.type === 'KH').length
          : g.per === 'NCC'
            ? S().partners.filter(p => p.type === 'NCC').length
            : g.per === 'ITEM'
              ? S().items.length
              : null;
      const st = filled
        ? '<span class="pill done">Đã nhập ' + filled + (exp != null ? '/' + exp : '') + ' dòng</span>'
        : r.length
          ? '<span class="pill soon">Có ' + r.length + ' dòng, chưa có số</span>'
          : '<span class="pill open">Chưa nhập</span>';
      return (
        '<tr><td><b>' +
        g.t +
        '</b><div class="muted small">TK ' +
        g.tks.join(', ') +
        '</div></td><td>' +
        E(g.what) +
        '<div class="muted small">Lấy từ: ' +
        E(g.src) +
        '</div></td><td>' +
        st +
        '</td><td class="r">' +
        KT.f(sn) +
        '</td><td class="r">' +
        KT.f(sc) +
        '</td><td><button class="btn sm" data-a="dkgrp" data-k="' +
        g.k +
        '">Thêm dòng</button></td></tr>'
      );
    }).join('');
    return (
      '<div class="card flat" style="margin:8px 0"><div style="padding:12px 14px"><h2>Cần nhập những gì?</h2><div class="muted small">Chốt số dư tại ngày cuối kỳ trước ngày bắt đầu ghi sổ trong phần mềm (thường là 31/12 năm trước). Nhập theo từng nhóm dưới đây, mỗi nhóm bấm “Thêm dòng” để hệ thống liệt kê sẵn khách hàng, nhà cung cấp, mã hàng đã có ở danh mục; bạn chỉ điền số tiền. Tổng dư Nợ phải bằng tổng dư Có (kiểm tra ở dải màu bên dưới). Nếu doanh nghiệp mới thành lập, chỉ cần nhóm Tiền và Vốn.</div></div><div class="tw"><table class="t"><thead><tr><th>Nhóm</th><th>Nhập gì</th><th>Tình trạng</th><th class="r">Dư Nợ</th><th class="r">Dư Có</th><th></th></tr></thead><tbody>' +
      rows +
      '</tbody></table></div></div>'
    );
  };
  UI.act.dksort = () => {
    S().opening.sort((a, b) =>
      (a.tk + '|' + (a.dt || '') + '|' + (a.vt || '')).localeCompare(b.tk + '|' + (b.dt || '') + '|' + (b.vt || '')),
    );
    KT.touch(true);
    UI.render();
  };
  UI.act.dkclean = () =>
    UI.ask(
      'Xóa các dòng số dư đầu kỳ chưa có số tiền hoặc số lượng?',
      'Xóa',
      () => {
        S().opening = S().opening.filter(o => KT.num(o.no) || KT.num(o.co) || KT.num(o.sl));
        KT.touch(true);
        UI.render();
      },
      true,
    );
  UI.act.dmdel = el => {
    const e = ENT[UI.sub.dm || 'dt'];
    const i = +el.dataset.i;
    const r = e.arr()[i];
    UI.ask(
      'Xóa mục “' + E(r.code || r.tk || '') + ' ' + E(r.name || '') + '”? Các dòng PS đang dùng mã này sẽ báo lỗi cho đến khi sửa.',
      'Xóa',
      () => {
        KT.snapshot();
        e.arr().splice(i, 1);
        KT.touch(true);
        UI.render();
      },
      true,
    );
  };
  UI.act.npt = el => {
    const i = +el.dataset.i;
    const emp = S().employees[i];
    UI.npt = i;
    const rows = (emp.npt || [])
      .map(
        (n, j) =>
          '<tr data-j="' +
          j +
          '"><td><input data-c="nptf" data-k="ten" value="' +
          E(n.ten) +
          '"></td><td><input data-c="nptf" data-k="quanHe" value="' +
          E(n.quanHe) +
          '" size="8"></td><td><input data-c="nptf" data-k="mst" value="' +
          E(n.mst) +
          '" size="12"></td><td><input data-c="nptf" data-k="tu" value="' +
          E(D.fmt(n.tu)) +
          '" size="10"></td><td><input data-c="nptf" data-k="den" value="' +
          E(D.fmt(n.den)) +
          '" size="10"></td><td><button class="btn sm dng" data-a="nptdel" data-j="' +
          j +
          '">✕</button></td></tr>',
      )
      .join('');
    UI.modal(
      'Người phụ thuộc – ' + emp.name,
      '<p class="muted small">Giảm trừ gia cảnh tính từ tháng “Từ” đến tháng “Đến” (để trống Đến = còn hiệu lực).</p><table class="t ps"><thead><tr><th>Họ tên</th><th>Quan hệ</th><th>MST</th><th>Từ ngày</th><th>Đến ngày</th><th></th></tr></thead><tbody>' +
        (rows || '<tr><td colspan="6" class="muted" style="padding:10px">Chưa có.</td></tr>') +
        '</tbody></table>',
      '<button class="btn" data-a="nptadd">+ Thêm người</button><button class="btn pri" data-a="close">Xong</button>',
    );
  };
  UI.chg.nptf = el => {
    const emp = S().employees[UI.npt];
    const j = +el.closest('tr').dataset.j;
    const k = el.dataset.k;
    let v = el.value.trim();
    if (k === 'tu' || k === 'den') {
      v = D.parse(v) || '';
      el.value = D.fmt(v);
    }
    emp.npt[j][k] = v;
    KT.touch(true);
  };
  UI.act.nptadd = () => {
    const emp = S().employees[UI.npt];
    (emp.npt = emp.npt || []).push({ ten: '', quanHe: '', tu: D.today(), mst: '' });
    KT.touch(true);
    UI.act.npt({ dataset: { i: UI.npt } });
  };

  /* ---------- phụ cấp, hỗ trợ theo nhân viên ---------- */
  const KPRE = () => KT.hr.pcCat().map(x => [x.loai, x.ten, x.bh, x.thue, x.tran || 0]); // danh mục phân loại: xem hr.js, H.PC
  const KTH = [
    ['ct', 'Chịu thuế'],
    ['tran', 'Miễn thuế đến mức'],
    ['mien', 'Miễn thuế toàn bộ'],
  ];
  UI.act.khoan = el => {
    const i = +el.dataset.i;
    const emp = S().employees[i];
    UI.khi = i;
    emp.khoan = emp.khoan || [];
    emp.khoan.forEach(x => {
      if (x.ow === false) {
        const q = KT.hr.khoanEff(x);
        x.bh = q.bh;
        x.thue = q.thue;
        x.tran = q.tran;
      }
    });
    const rows = emp.khoan
      .map(
        (x, j) =>
          '<tr data-j="' +
          j +
          '"><td><input data-c="khf" data-k="ten" value="' +
          E(x.ten) +
          '" size="26"></td><td><input class="num" data-c="khf" data-k="so" data-ty="n" size="11" value="' +
          F(KT.num(x.so)) +
          '"></td><td class="c"><input type="checkbox" data-c="khf" data-k="bh"' +
          (x.bh ? ' checked' : '') +
          '></td><td><select data-c="khf" data-k="thue">' +
          KTH.map(o => '<option value="' + o[0] + '"' + (x.thue === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') +
          '</select></td><td><input class="num" data-c="khf" data-k="tran" data-ty="n" size="10" value="' +
          (x.thue === 'tran' ? F(KT.num(x.tran)) : '') +
          '"></td><td><select data-c="khf" data-k="cach" aria-label="Cách tính">' +
          [
            ['', 'Theo ngày công'],
            ['ngay', 'Mỗi ngày đi làm'],
            ['thang', 'Mỗi tháng, cố định'],
          ]
            .map(
              q =>
                '<option value="' +
                q[0] +
                '"' +
                ((x.cach === 'ngay' ? 'ngay' : x.codinh ? 'thang' : '') === q[0] ? ' selected' : '') +
                '>' +
                q[1] +
                '</option>',
            )
            .join('') +
          '</select></td><td><button class="btn sm dng" data-a="khdel" data-j="' +
          j +
          '">✕</button></td></tr>',
      )
      .join('');
    UI.modal(
      'Phụ cấp, hỗ trợ – ' + emp.name,
      (KT.num(emp.luongDongBH)
        ? '<div class="notice warn small" style="margin-bottom:8px">Nhân viên này đã nhập cố định Lương đóng BH ' +
          F(KT.num(emp.luongDongBH)) +
          '. Khi đó các khoản đánh dấu Tính BH bên dưới không được cộng thêm vào lương đóng BH; xóa ô Lương đóng BH ở Danh mục nếu muốn hệ thống tự cộng.</div>'
        : '') +
        '<div class="notice small">Mỗi khoản chọn hai điều: có <b>tính vào lương đóng BH</b> không, và <b>chịu thuế TNCN</b> hay được miễn. Theo Luật BHXH 2024 và Nghị định 158/2025, lương đóng BH gồm mức lương, phụ cấp lương và các khoản bổ sung có số tiền xác định, trả thường xuyên, ghi trong hợp đồng; không gồm thưởng, ăn giữa ca, xăng xe, điện thoại, đi lại, nhà ở, giữ trẻ, hiếu hỷ. Về thuế TNCN, các khoản này chịu thuế trừ khi thuộc diện miễn (ăn giữa ca có trần riêng, làm thêm giờ tính ở bảng lương). Gợi ý trong danh sách chỉ là mặc định; hãy đối chiếu quy chế công ty và hợp đồng. Ăn trưa nhập ở cột Ăn trưa của nhân viên.</div>' +
        '<div class="row" style="margin:8px 0"><label class="f">Thêm khoản<select id="khpre"><option value="">Chọn khoản…</option>' +
        KPRE()
          .map(x => '<option value="' + x[0] + '">' + E(x[1]) + '</option>')
          .join('') +
        '</select></label><button class="btn" data-a="khadd">Thêm</button></div>' +
        '<div class="tw"><table class="t ps"><thead><tr><th>Tên khoản</th><th class="r">Mức</th><th class="c">Tính BH</th><th>Thuế TNCN</th><th class="r">Mức miễn</th><th title="Theo ngày công: mức tháng chia theo ngày hưởng lương. Mỗi ngày đi làm: mức một ngày nhân số ngày có mặt, không tính ngày phép, lễ">Cách tính</th><th></th></tr></thead><tbody>' +
        (rows || '<tr><td colspan="7" class="muted">Chưa có khoản nào</td></tr>') +
        '</tbody></table></div>',
      '<button class="btn pri" data-a="close">Xong</button>',
      true,
    );
  };
  UI.act.khadd = () => {
    const emp = S().employees[UI.khi];
    const v = ($('#khpre') || {}).value;
    const x = KPRE().find(q => q[0] === v) || ['', '', 0, 'ct'];
    emp.khoan.push({ ten: x[1], loai: x[0], so: 0, bh: !!x[2], thue: x[3], tran: x[4] || 0, codinh: false, ow: x[0] ? false : true });
    KT.touch(true);
    UI.act.khoan({ dataset: { i: UI.khi } });
  };
  UI.act.khdel = el => {
    S().employees[UI.khi].khoan.splice(+el.dataset.j, 1);
    KT.touch(true);
    UI.act.khoan({ dataset: { i: UI.khi } });
  };
  UI.chg.khf = el => {
    const x = S().employees[UI.khi].khoan[+el.closest('tr').dataset.j];
    const k = el.dataset.k;
    if (el.type === 'checkbox') x[k] = el.checked;
    else if (k === 'cach') {
      x.cach = el.value === 'ngay' ? 'ngay' : '';
      x.codinh = el.value === 'thang';
    } else if (el.dataset.ty === 'n') {
      x[k] = KT.num(el.value);
      el.value = F(x[k]);
    } else x[k] = el.value;
    if (['bh', 'thue', 'tran'].includes(k) && x.ow === false) x.ow = true;
    KT.touch(true);
    if (k === 'thue') UI.act.khoan({ dataset: { i: UI.khi } });
  };
  UI.act.nptdel = el => {
    const emp = S().employees[UI.npt];
    emp.npt.splice(+el.dataset.j, 1);
    KT.touch(true);
    UI.act.npt({ dataset: { i: UI.npt } });
  };

  /* ====================== HỆ THỐNG ====================== */
  UI.route('ht', 'Công ty & hệ thống', 'Hệ thống', false, () => {
    const c = S().company,
      lg = S().legal;
    const si = KT.saveInfo();
    const tab = (UI.sub.ht = Object.assign({ t: 'hoso' }, UI.sub.ht)).t;
    const sel = (k, opts) =>
      '<select data-c="co" data-k="' +
      k +
      '">' +
      opts
        .map(o => '<option value="' + o[0] + '"' + (String(c[k]) === String(o[0]) ? ' selected' : '') + '>' + E(o[1]) + '</option>')
        .join('') +
      '</select>';
    const fld = (k, t, hint, w, ty) =>
      '<label class="f' +
      (w === 2 ? ' w2' : '') +
      '"><span>' +
      E(t) +
      '</span><input data-c="co" data-k="' +
      k +
      '" value="' +
      E(ty === 'd' ? D.fmt(c[k]) : ty === 'n' ? KT.f(KT.num(c[k])) : c[k] == null ? '' : c[k]) +
      '" data-ty="' +
      (ty || '') +
      '"><small class="muted">' +
      E(hint) +
      '</small></label>';
    const lgRows = (title, hint, arr, cols, path) =>
      '<div><b>' +
      E(title) +
      '</b><div class="muted small">' +
      E(hint) +
      '</div><table class="t" style="width:auto;margin-top:4px"><thead><tr><th>Áp dụng từ ngày</th>' +
      cols.map(x => '<th>' + E(x[1]) + '</th>').join('') +
      '</tr></thead><tbody>' +
      arr
        .map(
          (r, i) =>
            '<tr><td><input size="10" data-c="lg" data-p="' +
            path +
            '" data-i2="' +
            i +
            '" data-k="from" value="' +
            D.fmt(r.from) +
            '"></td>' +
            cols
              .map(
                x =>
                  '<td><input class="num" size="12" data-c="lg" data-p="' +
                  path +
                  '" data-i2="' +
                  i +
                  '" data-k="' +
                  x[0] +
                  '" value="' +
                  KT.f(KT.num(r[x[0]])) +
                  '"></td>',
              )
              .join('') +
            '</tr>',
        )
        .join('') +
      '</tbody></table></div>';
    const prm = rows =>
      '<div class="tw"><table class="t"><thead><tr><th>Tham số</th><th style="width:140px">Giá trị</th><th>Ý nghĩa, nơi dùng</th></tr></thead><tbody>' +
      rows
        .map(x => {
          const v = getp(lg, x[1]);
          return (
            '<tr><td><b>' +
            E(x[0]) +
            '</b></td><td><input class="num" style="width:130px" data-c="lgs" data-p="' +
            x[1] +
            '" data-raw="' +
            (x[2] ? 1 : 0) +
            '" value="' +
            (x[2]
              ? KT.f(v)
              : (v * 100)
                  .toFixed(2)
                  .replace(/\.?0+$/, '')
                  .replace('.', ',')) +
            '"></td><td class="muted small">' +
            E(x[3]) +
            '</td></tr>'
          );
        })
        .join('') +
      '</tbody></table></div>';
    // mức độ hoàn thiện hồ sơ
    const need = [
      ['name', 'tên công ty'],
      ['mst', 'mã số thuế'],
      ['address', 'địa chỉ'],
      ['coQuanThue', 'cơ quan thuế'],
      ['giamDoc', 'giám đốc'],
      ['ktt', 'kế toán trưởng'],
      ['nguoiLap', 'người lập biểu'],
      ['ngayDangKy', 'ngày thành lập'],
      ['vonDieuLe', 'vốn điều lệ'],
    ];
    const miss = need.filter(x => !c[x[0]]);
    const done = need.length - miss.length;
    const tabs = [
      ['hoso', '1. Hồ sơ doanh nghiệp'],
      ['hachtoan', '2. Cách hạch toán và kỳ khai'],
      ['luong', '3. Tham số lương, bảo hiểm, thuế TNCN'],
      ['thue', '4. Tham số thuế khác'],
      ['dulieu', '5. Khóa sổ, sao lưu'],
      ['phaply', '6. Cập nhật pháp lý'],
      ['gioihan', '7. Về phần mềm'],
    ]
      .map(t => '<button class="' + (tab === t[0] ? 'on' : '') + '" data-a="httab" data-k="' + t[0] + '">' + t[1] + '</button>')
      .join('');
    let body = '';
    if (tab === 'hoso') {
      body =
        '<div class="card"><div class="row"><div style="flex:1;min-width:240px"><h2>Mức độ hoàn thiện hồ sơ: ' +
        done +
        '/' +
        need.length +
        '</h2><div style="height:8px;border-radius:5px;background:var(--surface2);margin-top:6px;overflow:hidden"><div style="height:100%;width:' +
        Math.round((done * 100) / need.length) +
        '%;background:var(--accent)"></div></div></div></div>' +
        (miss.length
          ? '<div class="notice warn small" style="margin-top:8px">Còn thiếu: ' +
            miss.map(x => E(x[1])).join(', ') +
            '. Thông tin này in trên sổ, báo cáo, tờ khai và chứng từ; thiếu sẽ làm bản in không đủ nội dung.</div>'
          : '<div class="notice small" style="margin-top:8px">Hồ sơ đã đủ thông tin cơ bản.</div>') +
        '</div>' +
        '<div class="card"><h2>Pháp nhân</h2><p class="muted small" style="margin:2px 0 10px">Nhập đúng như giấy chứng nhận đăng ký doanh nghiệp.</p><div class="form">' +
        fld('name', 'Tên công ty', 'Tên đầy đủ, in ở đầu mọi sổ, báo cáo, tờ khai', 2) +
        fld('mst', 'Mã số thuế', '10 hoặc 13 chữ số; dùng cho tờ khai và file HTKK') +
        fld('address', 'Địa chỉ trụ sở', 'In trên chứng từ, báo cáo tài chính', 2) +
        fld('nganh', 'Ngành nghề chính', 'Ví dụ: thương mại, sản xuất, dịch vụ') +
        fld('coQuanThue', 'Cơ quan thuế quản lý', 'Ghi trên tờ khai; ví dụ Thuế cơ sở 3 TP.HCM') +
        fld(
          'ngayDangKy',
          'Ngày thành lập',
          'Dùng tính môn bài, khai trình lao động, kỳ đầu tiên, thuế suất TNDN năm đầu và năm thứ hai',
          0,
          'd',
        ) +
        fld('vonDieuLe', 'Vốn điều lệ (đồng)', 'Căn cứ mức lệ phí môn bài theo bậc vốn', 0, 'n') +
        fld('dienThoai', 'Điện thoại', 'In trên tờ khai, hồ sơ') +
        fld('email', 'Email', 'Nhận thông báo thuế, hóa đơn') +
        fld('nganHang', 'Ngân hàng chính', 'In trên chứng từ thu chi, hợp đồng') +
        fld('tknh', 'Số tài khoản', 'Tài khoản ngân hàng chính') +
        '</div></div>' +
        '<div class="card"><h2>Người ký trên chứng từ, sổ sách</h2><p class="muted small" style="margin:2px 0 10px">Tên in ở phần chữ ký của phiếu thu, phiếu chi, bảng lương, báo cáo tài chính.</p><div class="form">' +
        fld('giamDoc', 'Giám đốc, người đại diện', 'Ký báo cáo tài chính, duyệt chi') +
        fld('ktt', 'Kế toán trưởng', 'Ký sổ, báo cáo tài chính; nếu đơn vị chưa có thì ghi người phụ trách kế toán') +
        fld('nguoiLap', 'Người lập biểu', 'Ký ở mục người lập') +
        fld('thuQuy', 'Thủ quỹ', 'Ký phiếu thu, phiếu chi tiền mặt') +
        '</div></div>';
    } else if (tab === 'hachtoan') {
      const card = (k, title, opts) =>
        '<div class="card"><h2>' +
        title +
        '</h2><div style="display:grid;gap:8px;margin-top:8px">' +
        opts
          .map(
            o =>
              '<label style="display:flex;gap:10px;align-items:flex-start;padding:9px 11px;border:1px solid ' +
              (String(c[k]) === String(o[0]) ? 'var(--accent)' : 'var(--line)') +
              ';border-radius:8px;cursor:pointer;background:' +
              (String(c[k]) === String(o[0]) ? 'var(--accent-soft)' : 'transparent') +
              '"><input type="radio" name="r_' +
              k +
              '" data-c="co" data-k="' +
              k +
              '" value="' +
              o[0] +
              '"' +
              (String(c[k]) === String(o[0]) ? ' checked' : '') +
              ' style="margin-top:3px"><span><b>' +
              E(o[1]) +
              '</b><br><span class="muted small">' +
              E(o[2]) +
              '</span></span></label>',
          )
          .join('') +
        '</div></div>';
      body =
        '<div class="notice small">Dữ liệu vẫn nhập duy nhất ở sổ PS. Các lựa chọn dưới đây chỉ quyết định cách tính giá và bộ sổ hiển thị. Chọn một lần và dùng nhất quán suốt năm tài chính.</div>' +
        card('loaiHinh', 'Loại hình kinh doanh (quyết định gợi ý định khoản và cách tính giá thành)', [
          ['TM', 'Thương mại', 'Mua bán hàng hóa: mua vào 156, bán ra giá vốn 632 / Có 156. Không dùng 621, 622, 627, 154.'],
          [
            'SX',
            'Sản xuất',
            'Chi phí 621, 622, 627 tập hợp vào 154 theo đơn hàng, lệnh sản xuất; hoàn thành nhập kho 155; chi phí chưa gắn đơn hàng giữ dở dang ở 154.',
          ],
          [
            'DV',
            'Dịch vụ',
            'Khách sạn, nhà hàng, tư vấn, phần mềm…: 621, 622, 627 → 154 → 632. Dịch vụ, dự án nhiều kỳ theo dõi dở dang theo đơn hàng, chuyển giá vốn khi hoàn thành hoặc khi ghi doanh thu.',
          ],
          [
            'XL',
            'Xây lắp, dự án',
            'Chi phí theo từng công trình (đơn hàng loại Công trình), giữ ở 154 đến khi nghiệm thu (nhập ngày hoàn thành ở danh mục đơn hàng).',
          ],
          [
            'TH',
            'Tổng hợp',
            'Nhiều loại hình cùng lúc: xử lý theo loại của từng đơn hàng; chi phí không gắn đơn hàng coi là dịch vụ hoàn thành trong tháng.',
          ],
        ]) +
        UI.chonTT() +
        card('autoDkTien', 'Khi chứng từ chi tiền mặt vượt số tồn quỹ', [
          [
            '0',
            'Cảnh báo và đề xuất xử lý',
            'Báo lỗi E06 (quỹ âm) kèm đề xuất: rút tiền gửi, thêm số dư đầu kỳ, phiếu thu góp vốn… Bạn chọn cách xử lý.',
          ],
          [
            '1',
            'Tự động bổ sung tiền mặt đầu kỳ',
            'Phần mềm tự thêm và tự điều chỉnh một dòng số dư đầu kỳ TK 111 đúng bằng số thiếu lớn nhất (đối ứng Có 4111 vốn góp), quỹ không bao giờ âm. Hợp khi mới bắt đầu nhập liệu, chưa chốt được số dư đầu kỳ. Mỗi lần điều chỉnh ghi vào lịch sử sửa, hoàn tác được. Không chạy khi đã khóa sổ.',
          ],
        ]) +
        card('autoSync', 'Khi sửa sổ PS sau khi đã sinh bút toán tự động', [
          [
            '1',
            'Tự động điều chỉnh theo (khuyên dùng)',
            'Sửa, thêm, xóa dòng PS (hoặc bảng lương, TSCĐ, chi phí trả trước, đơn hàng) thì các bút toán tự động đã sinh của kỳ liên quan được tính lại và thay ngay: lương, khấu hao, phân bổ, giá thành 154, khấu trừ GTGT, thuế TNDN, kết chuyển 911. Mỗi lần ghi vào lịch sử sửa, hoàn tác được. Đã chạy bút toán tự động đến tháng nào thì các tháng đó luôn được giữ đủ: thêm số dư đầu kỳ, góp vốn, hóa đơn bỏ sót xong là tự ghi tiếp phần còn thiếu, không cần chạy lại. Nhóm bút toán bạn đã xóa thì không ghi lại. Không đụng kỳ đã khóa sổ.',
          ],
          [
            '0',
            'Giữ nguyên, chỉ cảnh báo',
            'Bút toán tự động giữ như lúc sinh; khi lệch với dữ liệu gốc thì báo ở Kiểm tra dữ liệu để bạn sinh lại bằng tay.',
          ],
        ]) +
        card('kyKC', 'Kết chuyển xác định kết quả kinh doanh (511, 632, 64x → 911 → 421)', [
          ['thang', 'Từng tháng', 'Ghi vào ngày cuối mỗi tháng. Hợp khi cần xem lãi lỗ và chốt sổ hằng tháng, nộp báo cáo cho ngân hàng.'],
          ['quy', 'Từng quý', 'Ghi một lần vào ngày cuối quý. Hợp với công ty khai thuế theo quý, ít nghiệp vụ.'],
          ['nam', 'Cả năm', 'Ghi một lần vào ngày 31/12. Hợp với công ty siêu nhỏ chỉ lập báo cáo tài chính năm.'],
        ]) +
        (UI.co62()
          ? card('kySX', 'Tính giá thành (621, 622, 623, 627 → 154 → 155, 632)', UI.KY_SX) +
            '<div class="notice small">Hết kỳ đã chọn thì 621, 622, 623, 627 phải hết số dư. Phần làm chưa xong nằm ở 154, được để qua tháng sau, năm sau.</div>'
          : '') +
        card('hinhThuc', 'Hình thức kế toán (bộ sổ sẽ có)', [
          [
            'nkc',
            'Nhật ký chung',
            'Phổ biến nhất. Bộ sổ: Nhật ký chung S03a, Sổ Cái S03b, các sổ nhật ký đặc biệt (thu tiền, chi tiền, mua hàng, bán hàng) và sổ chi tiết.',
          ],
          [
            'nksc',
            'Nhật ký – Sổ Cái',
            'Dành cho đơn vị ít tài khoản, ít nghiệp vụ. Một sổ S01-DN gộp cả nhật ký và sổ cái, kèm sổ chi tiết.',
          ],
          [
            'ctgs',
            'Chứng từ ghi sổ',
            'Mỗi chứng từ gốc lập một chứng từ ghi sổ. Bộ sổ: Chứng từ ghi sổ S02a, Sổ đăng ký chứng từ ghi sổ S02b, Sổ Cái và sổ chi tiết.',
          ],
          [
            'may',
            'Kế toán trên máy vi tính',
            'Không phải một bộ sổ riêng: phần mềm in các sổ theo một trong ba hình thức trên. Chọn mục này nếu đơn vị đăng ký hình thức kế toán trên máy vi tính; bộ sổ hiển thị đầy đủ nhất.',
          ],
        ]) +
        card('phuongPhapGia', 'Phương pháp tính giá xuất kho', [
          [
            'bqgq',
            'Bình quân gia quyền cả kỳ',
            'Giá xuất = (tồn đầu + nhập trong tháng) / số lượng tương ứng. Đơn giản, phổ biến nhất; giá xuất chỉ biết sau khi hết tháng.',
          ],
          ['bqdd', 'Bình quân sau mỗi lần nhập', 'Tính lại giá bình quân sau mỗi lần nhập kho. Giá xuất biết ngay trong tháng.'],
          [
            'fifo',
            'Nhập trước, xuất trước (FIFO)',
            'Hàng nhập trước xuất trước; tồn cuối kỳ theo giá lần nhập gần nhất. Phù hợp hàng có hạn dùng.',
          ],
          [
            'dd',
            'Thực tế đích danh',
            'Mỗi lần xuất chỉ rõ lô hàng; phải nhập đơn giá ở dòng xuất, thiếu sẽ báo lỗi E03. Phù hợp hàng có giá trị lớn, nhận dạng được từng lô.',
          ],
        ]) +
        '<div class="notice warn small">Đổi phương pháp tính giá sẽ tính lại toàn bộ giá vốn và tồn kho từ đầu kỳ, và phải thuyết minh trên báo cáo tài chính (B09). Không đổi giữa năm khi chưa có lý do chính đáng.</div>' +
        '<div class="card"><h2>Năm tài chính, vùng lương, kỳ khai thuế</h2><div class="form" style="margin-top:8px">' +
        fld('fyStart', 'Ngày đầu năm tài chính', 'Thường là 01/01. Báo cáo năm, kết chuyển và hạn nộp dùng mốc này', 0, 'd') +
        fld(
          'doanhThuNamTruoc',
          'Doanh thu năm trước (đồng)',
          'Số thực tế, đã trừ giảm trừ, gồm cả doanh thu tài chính và thu nhập khác. Cần khi sổ chưa có số năm trước; để trống thì tạm tính thuế TNDN 20%',
          0,
          'n',
        ) +
        '<label class="f"><span>Công ty con, có quan hệ liên kết</span>' +
        sel('lienKet', [
          ['', 'Không'],
          ['1', 'Có, không áp thuế suất 15%, 17%'],
        ]) +
        '<small class="muted">Chỉ chọn Có khi công ty liên kết không đủ điều kiện hưởng thuế suất thấp (khoản 4 Điều 11 NĐ 320/2025)</small></label>' +
        '<label class="f"><span>Vùng lương tối thiểu</span>' +
        sel('vung', [
          [1, 'Vùng I'],
          [2, 'Vùng II'],
          [3, 'Vùng III'],
          [4, 'Vùng IV'],
        ]) +
        '<small class="muted">Theo địa bàn đặt trụ sở, danh mục kèm Nghị định về lương tối thiểu vùng hiện hành. Quyết định mức sàn đóng bảo hiểm và trần BHTN</small></label>' +
        '<label class="f"><span>Kỳ kê khai GTGT</span>' +
        sel('kyGTGT', [
          ['thang', 'Theo tháng'],
          ['quy', 'Theo quý'],
        ]) +
        '<small class="muted">Thường được khai theo quý khi doanh thu năm trước không quá 50 tỷ đồng; cần đối chiếu quy định hiện hành</small></label>' +
        '<label class="f"><span>Kỳ kê khai TNCN</span>' +
        sel('kyTNCN', [
          ['thang', 'Theo tháng'],
          ['quy', 'Theo quý'],
        ]) +
        '<small class="muted">Tờ khai 05/KK-TNCN của người khấu trừ; điều kiện chọn quý tương tự GTGT</small></label></div></div>';
    } else if (tab === 'luong') {
      body =
        '<div class="notice warn small">Các mức mặc định theo quy định tại thời điểm xây dựng. Khi luật đổi, sửa tại đây (kèm ngày áp dụng); mọi bảng lương, bảo hiểm, tờ khai sẽ tính lại ngay. Cần đối chiếu văn bản hiện hành.</div>' +
        '<div class="card"><h2>Mức theo thời gian</h2><div class="grid g2" style="margin-top:8px">' +
        lgRows(
          'Lương cơ sở (mức tham chiếu)',
          'Căn cứ mức trần đóng BHXH, BHYT (20 lần)',
          lg.luongCoSo,
          [['v', 'Mức (đồng)']],
          'luongCoSo',
        ) +
        lgRows(
          'Lương tối thiểu vùng ' + (c.vung || 2),
          'Mức sàn đóng bảo hiểm và căn cứ trần BHTN; đổi vùng ở mục 2',
          lg.luongTT[c.vung || 2],
          [['v', 'Mức (đồng)']],
          'luongTT.' + (c.vung || 2),
        ) +
        lgRows(
          'Giảm trừ gia cảnh',
          'Trừ vào thu nhập chịu thuế TNCN mỗi tháng',
          lg.giamTru,
          [
            ['ban', 'Bản thân'],
            ['pt', 'Mỗi người phụ thuộc'],
          ],
          'giamTru',
        ) +
        '</div></div>' +
        '<div class="card"><h2>Tỷ lệ đóng bảo hiểm và công đoàn</h2>' +
        prm([
          ['BHXH người lao động (%)', 'bh.nld.bhxh', 0, 'Trích từ lương người lao động (hưu trí, tử tuất, ốm đau, thai sản)'],
          ['BHYT người lao động (%)', 'bh.nld.bhyt', 0, 'Bảo hiểm y tế phần người lao động'],
          ['BHTN người lao động (%)', 'bh.nld.bhtn', 0, 'Bảo hiểm thất nghiệp phần người lao động'],
          ['BHXH người sử dụng lao động (%)', 'bh.nsd.bhxh', 0, 'Gồm 17% và 0,5% tai nạn lao động, bệnh nghề nghiệp; ghi tổng 17,5'],
          ['BHYT người sử dụng lao động (%)', 'bh.nsd.bhyt', 0, 'Chi phí của doanh nghiệp'],
          ['BHTN người sử dụng lao động (%)', 'bh.nsd.bhtn', 0, 'Chi phí của doanh nghiệp'],
          [
            'Kinh phí công đoàn (%)',
            'bh.kpcd',
            0,
            'Doanh nghiệp đóng 2% quỹ lương đóng BHXH, bắt buộc kể cả khi chưa có công đoàn cơ sở (Luật Công đoàn 2024, Nghị định 105/2026/NĐ-CP); chi phí doanh nghiệp, Có 3382',
          ],
          [
            'Đoàn phí công đoàn (%)',
            'bh.doanPhi',
            0,
            'Chỉ trừ lương nhân viên được đánh dấu “Đoàn viên công đoàn” ở danh mục nhân viên: 0,5% lương đóng BHXH (doanh nghiệp ngoài nhà nước, từ 01/7/2025), tối đa 10% lương cơ sở; ghi Nợ 334 / Có 3388 rồi nộp cho công đoàn cơ sở',
          ],
          [
            'Trần đóng BH (lần mức tham chiếu)',
            'bh.capMul',
            1,
            'Mức đóng tối đa BHXH, BHYT là 20 lần lương cơ sở; trần BHTN là 20 lần lương tối thiểu vùng',
          ],
          [
            'Cộng thêm cho lao động qua đào tạo (tỷ lệ)',
            'congQuaDaoTao',
            0,
            'Chỉ dùng khi đánh dấu nhân viên đã qua đào tạo: sàn = lương tối thiểu vùng nhân (1 + tỷ lệ); cần đối chiếu cơ quan BHXH',
          ],
        ]) +
        '</div>' +
        '<div class="card"><h2>Thuế thu nhập cá nhân: khoản miễn, trần</h2>' +
        prm([
          ['Ăn giữa ca miễn thuế đến 30/06/2026 (đồng/tháng)', 'anTruaMienThue', 1, 'Phần phụ cấp ăn trưa vượt mức này chịu thuế'],
          ['Ăn giữa ca miễn thuế từ 01/07/2026 (đồng/tháng)', 'anTruaMienThue2', 1, 'Mức mới theo Nghị định hướng dẫn Luật Thuế TNCN 2025'],
          [
            'Ngưỡng khấu trừ 10% đến 30/06/2026 (đồng/lần)',
            'nguongKhauTruVangLai',
            1,
            'Chi trả cho cá nhân không ký hợp đồng lao động từ mức này phải khấu trừ 10%',
          ],
          ['Ngưỡng khấu trừ 10% từ 01/07/2026 (đồng/lần)', 'nguongKhauTruVangLai2', 1, 'Mức ngưỡng mới'],
          [
            'Trần trừ BH hưu trí bổ sung, nhân thọ đến 30/06/2026 (đồng/tháng)',
            'bhTuNguyenTran',
            1,
            'Phần vượt trần không được trừ khi tính thuế',
          ],
          ['Trần trừ BH hưu trí bổ sung, nhân thọ từ 01/07/2026 (đồng/tháng)', 'bhTuNguyenTran2', 1, 'Mức trần mới'],
        ]) +
        '</div>';
    } else if (tab === 'thue') {
      body =
        '<div class="notice warn small">Đối chiếu văn bản hiện hành trước khi dùng cho tờ khai thật.</div><div class="card"><h2>Thuế TNDN, tiền mặt, GTGT, môn bài (chỉ các năm đến 2025)</h2>' +
        prm([
          ['Thuế suất TNDN chung (%)', 'tndn.thueSuatChung', 0, 'Áp dụng cho doanh nghiệp không thuộc diện thuế suất thấp'],
          [
            'Thuế suất TNDN, doanh thu năm trước đến 3 tỷ (%)',
            'tndn.ts15.v',
            0,
            'Mức thuế suất thấp dành cho doanh nghiệp nhỏ theo ngưỡng doanh thu',
          ],
          [
            'Thuế suất TNDN, doanh thu năm trước đến 50 tỷ (%)',
            'tndn.ts17.v',
            0,
            'Mức thuế suất thấp dành cho doanh nghiệp nhỏ và vừa theo ngưỡng doanh thu',
          ],
          [
            'Tạm nộp TNDN tối thiểu so với quyết toán (%)',
            'tndn.tamNopTyLeToiThieu',
            0,
            'Số tạm nộp các quý phải đạt tối thiểu tỷ lệ này so với số quyết toán, nếu không bị tính tiền chậm nộp phần thiếu',
          ],
          [
            'Ngưỡng thanh toán tiền mặt (đồng/lần)',
            'tndn.nguongTienMat',
            1,
            'Hàng hóa, dịch vụ mua từ mức này phải thanh toán không dùng tiền mặt mới được khấu trừ GTGT, tính chi phí',
          ],
          ['Lệ phí môn bài, vốn trên 10 tỷ (đồng/năm)', 'monBai.von10ty', 1, 'Nộp trước ngày 30/01 hằng năm'],
          ['Lệ phí môn bài, vốn từ 10 tỷ trở xuống (đồng/năm)', 'monBai.duoi10ty', 1, 'Nộp trước ngày 30/01 hằng năm'],
        ]) +
        '<div class="form" style="margin-top:12px"><label class="f"><span>Giảm thuế GTGT 8%: từ ngày</span><input data-c="lgd" data-p="gtgt.giam2.from" value="' +
        D.fmt(lg.gtgt.giam2.from) +
        '"></label><label class="f"><span>đến ngày</span><input data-c="lgd" data-p="gtgt.giam2.to" value="' +
        D.fmt(lg.gtgt.giam2.to) +
        '"></label></div><div class="row" style="margin-top:10px"><button class="btn" data-a="lgreset">Khôi phục toàn bộ tham số về mặc định</button></div></div>';
    } else if (tab === 'phaply') {
      const today = D.today();
      const log = S().legalPatches || [];
      let auto = 0;
      try {
        auto = KT.fillLegal(S().legal, KT.defaultLegal());
        if (auto) {
          lgNote('Tự bổ sung ' + auto + ' tham số mới của bản ' + KT.LEGAL_VER);
          KT.touch(true);
        }
      } catch (e) {}
      const P = KT.legalParams();
      const sel = P.find(x => x.code === UI.lgSel) || null;
      const grp = {};
      P.forEach(x => (grp[x.grp] = grp[x.grp] || []).push(x));
      const cur = x => {
        const h = x.hist.filter(e => !e.from || e.from <= today);
        return h.length ? h[h.length - 1] : x.hist[0];
      };
      const show = (x, v) =>
        v === '' || v == null
          ? ''
          : x.kind === 'pct'
            ? String(Math.round(v * 10000) / 100).replace('.', ',') + '%'
            : x.kind === 'date'
              ? D.fmt(v)
              : x.kind === 'num'
                ? KT.f(v)
                : String(v);
      const steps =
        '<div class="grid g3" style="gap:10px;margin-top:6px">' +
        '<label class="f"><span><b>Bước 1.</b> Chọn khoản cần thay đổi</span><select data-c="lgsel"><option value="">— Chọn trong danh sách —</option>' +
        Object.keys(grp)
          .map(
            g =>
              '<optgroup label="' +
              E(g) +
              '">' +
              grp[g]
                .map(x => '<option value="' + x.code + '"' + (sel && sel.code === x.code ? ' selected' : '') + '>' + E(x.ten) + '</option>')
                .join('') +
              '</optgroup>',
          )
          .join('') +
        '</select></label>' +
        (sel
          ? '<label class="f"><span><b>Bước 2.</b> Giá trị mới' +
            (sel.kind === 'pct' ? ' (gõ số %, ví dụ 8)' : sel.kind === 'date' ? ' (ngày, dạng 31/12/2027)' : ' (đồng hoặc số)') +
            '</span><input id="lgval" placeholder="' +
            (sel.kind === 'pct' ? 'ví dụ 8' : sel.kind === 'date' ? 'dd/mm/yyyy' : 'ví dụ 2.700.000') +
            '"></label>' +
            (sel.dated
              ? '<label class="f"><span><b>Bước 3.</b> Áp dụng từ ngày</span><input id="lgfrom" placeholder="dd/mm/yyyy, ví dụ 01/07/2027"></label>'
              : '<div class="muted small" style="align-self:end">Khoản này không theo ngày hiệu lực: giá trị mới áp dụng cho TẤT CẢ các kỳ, kể cả kỳ đã tính. Nên sao lưu hoặc khóa sổ kỳ cũ trước.</div>')
          : '<div class="muted small" style="align-self:center">Chọn khoản ở Bước 1 để nhập tiếp.</div>') +
        '</div>' +
        (sel
          ? '<div class="notice small" style="margin-top:8px">Hiện đang áp dụng: <b>' +
            E(show(sel, cur(sel).val)) +
            '</b>' +
            (cur(sel).from ? ' (từ ' + D.fmt(cur(sel).from) + ')' : '') +
            (sel.hist.filter(e => e.from > today).length
              ? '. Đã đặt trước: ' +
                sel.hist
                  .filter(e => e.from > today)
                  .map(e => E(show(sel, e.val)) + ' từ ' + D.fmt(e.from))
                  .join('; ')
              : '') +
            '</div><label class="f" style="margin-top:8px;max-width:520px"><span>Văn bản căn cứ (không bắt buộc, được ghi kèm trong lịch sử)</span><input id="lgvb" placeholder="ví dụ Nghị định 999/2027/NĐ-CP"></label><div class="row" style="margin-top:10px;gap:8px"><button class="btn pri" data-a="lgapply">Cập nhật</button></div>'
          : '');
      const bt = KT.at(lg.bieuThue, today);
      const btFrom = bt.from;
      const btCard =
        '<div class="card"><h2>Biểu thuế thu nhập cá nhân</h2><p class="small muted" style="margin:2px 0 8px">Biểu đang áp dụng từ ' +
        D.fmt(btFrom) +
        '. Khi luật đổi biểu, bấm “Nhập biểu mới” rồi điền bảng, các kỳ cũ vẫn tính theo biểu cũ.</p><table class="t small" style="width:auto"><thead><tr><th>Bậc</th><th>Thu nhập tính thuế/tháng đến</th><th>Thuế suất</th></tr></thead><tbody>' +
        bt.b
          .map(
            (x, i) =>
              '<tr><td>' +
              (i + 1) +
              '</td><td class="r">' +
              (x[0] == null ? 'Trên bậc trước' : KT.f(x[0])) +
              '</td><td class="r">' +
              String(Math.round(x[1] * 10000) / 100).replace('.', ',') +
              '%</td></tr>',
          )
          .join('') +
        '</tbody></table>' +
        (UI.lgBieu
          ? '<div style="margin-top:12px"><label class="f" style="max-width:260px"><span>Áp dụng từ ngày</span><input id="btfrom" placeholder="dd/mm/yyyy"></label><table class="t small" style="width:auto;margin-top:8px"><thead><tr><th>Bậc</th><th>Đến (đồng/tháng)</th><th>Thuế suất (%)</th></tr></thead><tbody>' +
            Array.from({ length: 7 }, (_, i) => {
              const x = bt.b[i];
              return (
                '<tr><td>' +
                (i + 1) +
                '</td><td><input class="num bt-t" size="14" ' +
                (x && x[0] != null ? 'value="' + KT.f(x[0]) + '"' : '') +
                (x && x[0] == null ? ' placeholder="(bậc cuối: để trống)"' : '') +
                '></td><td><input class="num bt-s" size="6" ' +
                (x ? 'value="' + String(Math.round(x[1] * 10000) / 100).replace('.', ',') + '"' : '') +
                '></td></tr>'
              );
            }).join('') +
            '</tbody></table><p class="small muted">Chỉ điền các bậc có; để trống cả dòng nếu không dùng. Bậc cuối cùng để trống ô “Đến”.</p><div class="row" style="gap:8px"><button class="btn pri" data-a="btsave">Lưu biểu mới</button><button class="btn" data-a="btcancel">Hủy</button></div></div>'
          : '<div style="margin-top:10px"><button class="btn" data-a="btopen">Nhập biểu mới</button></div>') +
        '</div>';
      const now =
        '<div class="card"><h2>Các mức đang áp dụng hôm nay</h2><div style="overflow:auto"><table class="t small"><thead><tr><th>Khoản</th><th class="r">Đang áp dụng</th><th>Từ ngày</th><th></th></tr></thead><tbody>' +
        Object.keys(grp)
          .map(
            g =>
              '<tr class="sub"><td colspan="4"><b>' +
              E(g) +
              '</b></td></tr>' +
              grp[g]
                .map(x => {
                  const c = cur(x);
                  return (
                    '<tr><td>' +
                    E(x.ten) +
                    '</td><td class="r">' +
                    E(show(x, c.val)) +
                    '</td><td>' +
                    (c.from ? D.fmt(c.from) : '') +
                    '</td><td><button class="btn sm" data-a="lgpick" data-code="' +
                    x.code +
                    '">Đổi</button></td></tr>'
                  );
                })
                .join(''),
          )
          .join('') +
        '</tbody></table></div></div>';
      const snaps = S().legalSnaps || [];
      body =
        (auto
          ? '<div class="notice ok small">Đã tự bổ sung ' +
            auto +
            ' tham số mới của bản ' +
            D.fmt(KT.LEGAL_VER) +
            ' vào dữ liệu của bạn. Giá trị bạn đã sửa được giữ nguyên.</div>'
          : '') +
        '<div class="notice warn small">Bản đối chiếu pháp luật ngày <b>' +
        D.fmt(KT.LEGAL_VER) +
        '</b> lấy từ báo chí, hãng kiểm toán, cổng thông tin thuế. Kế toán trưởng cần đối chiếu văn bản gốc trước khi nộp tờ khai thật.</div>' +
        '<div class="card"><h2>Khi có văn bản mới thay đổi mức thuế, lương, bảo hiểm</h2><p class="small muted" style="margin:2px 0 8px">Làm theo 3 bước. Phần mềm giữ cả mức cũ lẫn mức mới nên kỳ cũ vẫn tính đúng, kỳ từ ngày hiệu lực tự dùng mức mới.</p>' +
        steps +
        (snaps.length
          ? '<div style="margin-top:10px"><button class="btn" data-a="lgundo">↶ Hoàn tác lần cập nhật gần nhất (' +
            E(snaps[snaps.length - 1].note) +
            ')</button></div>'
          : '') +
        '</div>' +
        btCard +
        now +
        '<div class="card"><h2>Việc phần mềm chưa tự làm được</h2><p class="small muted" style="margin:2px 0 8px">Các thay đổi pháp luật dưới đây không sửa được bằng 3 bước ở trên, vì cần thêm cách tính mới trong phần mềm. Cho đến khi có bản mới, kế toán xử lý tay.</p><ul class="small" style="margin:0;padding-left:18px;display:grid;gap:6px">' +
        KT.luatCanTay()
          .map(r => '<li><b>' + E(r.nd) + '</b> (' + E(r.vb) + (r.hl && r.hl !== '—' ? ', từ ' + E(r.hl) : '') + '): ' + E(r.ah) + '</li>')
          .join('') +
        '</ul></div>' +
        (log.length
          ? '<div class="card"><h2>Lịch sử thay đổi tham số</h2><ul class="small muted" style="margin:0;padding-left:18px">' +
            log
              .slice(-15)
              .reverse()
              .map(x => '<li>' + E(x.at.slice(0, 10).split('-').reverse().join('/')) + ': ' + E(x.note) + '</li>')
              .join('') +
            '</ul></div>'
          : '') +
        '<details class="card"><summary style="cursor:pointer"><b>Nâng cao</b> <span class="muted small">(sửa hàng loạt bằng Excel, chuyển tham số giữa các máy, khôi phục mặc định)</span></summary><div class="grid g2" style="gap:12px;margin-top:10px">' +
        '<div><b>Sửa hàng loạt bằng Excel</b><p class="small muted" style="margin:4px 0 6px">Tải bảng, mở bằng Excel, sửa cột Giá trị hoặc thêm dòng mới kèm ngày hiệu lực, lưu dạng CSV UTF-8 rồi nhập lại.</p><div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn" data-a="lgcsv">Tải bảng tham số</button><button class="btn" data-a="lgcsvi">Nhập bảng tham số</button></div></div>' +
        '<div><b>Chuyển sang máy khác</b><p class="small muted" style="margin:4px 0 6px">Xuất toàn bộ tham số ra một tệp rồi nhập vào máy khác. Nhập sẽ thay hết tham số hiện có.</p><div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn" data-a="lgexp">Xuất tệp tham số</button><button class="btn" data-a="lgimp">Nhập tệp tham số</button></div></div>' +
        '<div><b>Khôi phục mặc định</b><p class="small muted" style="margin:4px 0 6px">Đưa toàn bộ tham số về mặc định của bản phần mềm (mất mọi chỉnh sửa).</p><button class="btn" data-a="lgreset">Khôi phục mặc định</button></div></div></details>';
    } else if (tab === 'dulieu') {
      body =
        (si.mode === 'db' ? '' : UI.fsCard()) +
        '<div class="card"><h2>Khóa sổ</h2><div class="row"><label class="f"><span>Khóa đến ngày</span><input data-c="lock" id="lockd" value="' +
        D.fmt(S().lockedUntil) +
        '" placeholder="dd/mm/yyyy" size="12"></label><span class="muted small" style="flex:1;min-width:240px">Dòng PS có ngày không sau ngày khóa thì không sửa, không xóa được. Khóa sau khi đã nộp tờ khai và chốt báo cáo. Mở khóa bằng cách xóa ô này.</span></div></div>' +
        '<div class="card"><h2>Sao lưu và dữ liệu</h2><div class="notice ' +
        (si.mode === 'memory' ? 'warn ' : '') +
        'small">' +
        (si.mode === 'db'
          ? 'Dữ liệu lưu trên cơ sở dữ liệu chung, mọi người được cấp quyền cùng thấy và cùng nhập. Vai trò của bạn: <b>' +
            E(KT.roleName()) +
            '</b>. Vẫn nên sao lưu file định kỳ.'
          : 'Dữ liệu lưu trong trình duyệt này (' +
            (si.mode === 'indexeddb'
              ? 'IndexedDB'
              : si.mode === 'localstorage'
                ? 'localStorage'
                : 'chỉ bộ nhớ tạm, sẽ mất khi đóng trang') +
            '). Xóa dữ liệu trình duyệt hoặc đổi máy mà chưa sao lưu sẽ mất dữ liệu.') +
        '</div><div class="row" style="margin-top:10px"><button class="btn pri" data-a="backup" title="Chỉ dữ liệu, nhỏ gọn">Xuất dữ liệu (.json)</button><button class="btn pri" data-a="dlbundle" title="Một file HTML duy nhất gồm cả chương trình và dữ liệu: chép sang máy khác, mở là có ngay">Xuất file HTML kèm dữ liệu</button><button class="btn" data-a="dlapp" title="Chỉ phần mềm, không có dữ liệu, dùng để gửi cho người khác">Tải phần mềm không kèm dữ liệu</button><button class="btn" data-a="restore" title="Nhận file .json hoặc file HTML kèm dữ liệu">Nhập dữ liệu từ file</button><button class="btn" data-a="demo">Nạp dữ liệu mẫu</button><button class="btn dng" data-a="clrdata">Xóa dữ liệu…</button></div><p class="muted small" style="margin-top:8px">Hiện có ' +
        S().journal.length +
        ' dòng PS, ' +
        S().partners.length +
        ' đối tượng, ' +
        S().items.length +
        ' mã hàng, ' +
        S().employees.length +
        ' nhân viên.</p><div id="snaps"></div></div>';
    } else {
      body =
        '<div class="card"><h2>Kế toán PS ' +
        KT.PHIEN_BAN +
        '</h2><p class="small" style="margin:4px 0">Tác giả: ciro4c, <a href="mailto:ciro4c@gmail.com">ciro4c@gmail.com</a></p><p class="small" style="margin:4px 0">Giấy phép PolyForm Noncommercial 1.0.0: được dùng, sửa, chia sẻ cho mục đích phi thương mại. Dùng cho mục đích thương mại thì liên hệ tác giả.</p><p class="muted small" style="margin:4px 0">Phông chữ khi in: Tinos, Copyright 2026 The Tinos Project Authors, SIL Open Font License 1.1 (openfontlicense.org).</p></div><div class="card"><h2>Giới hạn cần biết</h2><ul class="muted small" style="margin:0;padding-left:18px;display:grid;gap:5px"><li>Chỉ hạch toán đồng Việt Nam, chưa có ngoại tệ và chênh lệch tỷ giá.</li><li>Tờ khai: phần mềm tính số liệu từng chỉ tiêu và điền vào file XML xuất từ HTKK; chưa tạo XML từ đầu theo lược đồ chính thức, chưa có 01/KHBS. Cần đối chiếu mã chỉ tiêu với mẫu hiện hành (Thông tư 89/2026/TT-BTC) trước khi nộp.</li><li>Mã số các dòng B01, B02, B03 theo Phụ lục IV Thông tư 99/2025/TT-BTC; kế toán trưởng đối chiếu văn bản gốc trước khi nộp.</li><li>Thuyết minh B09 chỉ tạo các bảng số liệu, phần diễn giải do kế toán bổ sung.</li><li>Một máy, một người dùng; chưa có đăng nhập và phân quyền.</li><li>Chưa có: giá bán lẻ, chi phí chuẩn, doanh thu xây dựng theo tiến độ, thuế hoãn lại, hợp nhất.</li></ul></div>';
    }
    return (
      '<div class="ph"><div><h1>Công ty và hệ thống</h1><div class="sub">Thiết lập một lần: hồ sơ doanh nghiệp, cách hạch toán, tham số pháp lý, khóa sổ, sao lưu.</div></div></div><div class="tabs" style="margin-bottom:12px">' +
      tabs +
      '</div>' +
      body
    );
  });
  UI.act.httab = el => {
    UI.sub.ht.t = el.dataset.k;
    UI.render();
  };
  const getp = (o, p) => p.split('.').reduce((a, k) => a && a[k], o);
  const setp = (o, p, v) => {
    const ks = p.split('.');
    const l = ks.pop();
    const t = ks.reduce((a, k) => a[k], o);
    t[l] = v;
  };
  UI.chg.co = KT.lop(el => {
    const k = el.dataset.k,
      ty = el.dataset.ty;
    if (k === 'kyKC') return UI.chg.kykc(el);
    if (k === 'kySX') return UI.chg.kysx(el);
    let v = el.value.trim();
    if (ty === 'd') {
      v = D.parse(v) || '';
      el.value = D.fmt(v);
    } else if (ty === 'n') {
      v = KT.num(v);
      el.value = KT.f(v);
    }
    S().company[k] = v;
    if (el.tagName === 'SELECT' && ['vung', 'kyGTGT', 'kyTNCN'].includes(k)) S().company[k] = k === 'vung' ? +v : v;
    KT.touch(true);
  });
  UI.chg.lock = el => {
    const v = D.parse(el.value);
    S().lockedUntil = v || '';
    S().lockedAt = v ? new Date().toISOString() : '';
    el.value = D.fmt(v);
    KT.touch(true);
    UI.toast(v ? 'Đã khóa sổ đến ' + D.fmt(v) : 'Đã mở khóa sổ');
  };
  UI.chg.lg = el => {
    const arr = getp(S().legal, el.dataset.p);
    const r = arr[+el.dataset.i2];
    const k = el.dataset.k;
    r[k] = k === 'from' ? D.parse(el.value) || r.from : KT.num(el.value);
    el.value = k === 'from' ? D.fmt(r.from) : KT.f(r[k]);
    arr.sort((a, b) => (a.from < b.from ? -1 : 1));
    KT.touch(true);
  };
  UI.chg.lgs = el => {
    const raw = el.dataset.raw === '1';
    const n = KT.num(el.value);
    setp(S().legal, el.dataset.p, raw ? n : n / 100);
    KT.touch(true);
  };
  UI.chg.lgd = el => {
    const v = D.parse(el.value);
    if (!v) {
      UI.toast('Ngày không hợp lệ');
      return;
    }
    setp(S().legal, el.dataset.p, v);
    el.value = D.fmt(v);
    KT.touch(true);
  };
  UI.act.lgreset = () =>
    UI.ask('Khôi phục toàn bộ tham số pháp lý về mặc định?', 'Khôi phục', () => {
      S().legal = KT.defaultLegal();
      KT.touch(true);
      UI.render();
    });
  const lgNote = note => {
    (S().legalPatches = S().legalPatches || []).push({ at: new Date().toISOString(), note });
  };
  const lgSnap = note => {
    const sn = (S().legalSnaps = S().legalSnaps || []);
    sn.push({ at: new Date().toISOString(), note, legal: JSON.stringify(S().legal) });
    while (sn.length > 8) sn.shift();
  };
  UI.chg.lgsel = el => {
    UI.lgSel = el.value;
    UI.lgBieu = false;
    UI.render();
  };
  UI.act.lgpick = el => {
    UI.lgSel = el.dataset.code;
    UI.render();
    setTimeout(() => {
      const e = document.getElementById('lgval');
      if (e) {
        e.scrollIntoView({ block: 'center' });
        e.focus();
      }
    }, 50);
  };
  UI.act.lgapply = () => {
    const x = KT.legalParams().find(q => q.code === UI.lgSel);
    if (!x) return UI.toast('Chọn khoản cần thay đổi');
    const raw = (document.getElementById('lgval') || {}).value || '',
      fr = (document.getElementById('lgfrom') || {}).value || '';
    const vb0 = ((document.getElementById('lgvb') || {}).value || '').trim();
    if (!raw.trim()) return UI.toast('Nhập giá trị mới');
    let from = '';
    if (x.dated) {
      from = D.parse(fr);
      if (!from) return UI.toast('Nhập ngày áp dụng, dạng 01/07/2027');
    }
    let val = raw.trim();
    if (x.kind === 'pct') {
      const n = KT.numStrict(val.replace('%', ''));
      if (n == null || n < 0 || n > 100) return UI.toast('Tỷ lệ phải là số từ 0 đến 100');
      val = String(n / 100).replace('.', ',');
    } else if (x.kind === 'num') {
      const n = KT.numStrict(val);
      if (n == null || n < 0) return UI.toast('Giá trị phải là số không âm');
      val = String(n);
    } else {
      const d = D.parse(val);
      if (!d) return UI.toast('Ngày không hợp lệ, dạng 31/12/2027');
      val = D.fmt(d);
    }
    const msg =
      x.ten + ' = ' + (x.kind === 'pct' ? raw.replace('%', '') + '%' : raw) + (from ? ', áp dụng từ ' + D.fmt(from) : ', áp dụng ngay');
    UI.ask('Cập nhật: ' + E(msg) + '?', 'Cập nhật', () => {
      lgSnap(msg);
      const r = KT.applyLegalRows([{ code: x.code, from: from ? D.fmt(from) : '', val }]);
      if (r.err.length) {
        S().legal = JSON.parse(S().legalSnaps.pop().legal);
        return UI.toast(r.err[0]);
      }
      lgNote(msg + (vb0 ? ' (căn cứ ' + vb0 + ')' : ''));
      UI.lgSel = '';
      KT.touch(true);
      UI.render();
      UI.toast('Đã cập nhật. Có thể hoàn tác ở ngay bên dưới.');
    });
  };
  UI.act.lgundo = () => {
    const sn = S().legalSnaps || [];
    const l = sn[sn.length - 1];
    if (!l) return;
    UI.ask('Hoàn tác: ' + E(l.note) + '?', 'Hoàn tác', () => {
      S().legal = JSON.parse(l.legal);
      sn.pop();
      lgNote('Hoàn tác: ' + l.note);
      KT.touch(true);
      UI.render();
      UI.toast('Đã hoàn tác');
    });
  };
  UI.act.btopen = () => {
    UI.lgBieu = true;
    UI.render();
  };
  UI.act.btcancel = () => {
    UI.lgBieu = false;
    UI.render();
  };
  UI.act.btsave = () => {
    const from = D.parse((document.getElementById('btfrom') || {}).value || '');
    if (!from) return UI.toast('Nhập ngày áp dụng, dạng 01/01/2027');
    const ts = [...document.querySelectorAll('.bt-t')],
      ss = [...document.querySelectorAll('.bt-s')];
    const rows = [];
    let bad = '';
    const used = ts.map((t, i) => ({ t: t.value.trim(), s: ss[i].value.trim() })).filter(x => x.t || x.s);
    if (used.length < 2) return UI.toast('Biểu thuế cần ít nhất 2 bậc');
    used.forEach((x, i) => {
      const last = i === used.length - 1;
      if (x.s === '') bad = 'Bậc ' + (i + 1) + ' thiếu thuế suất';
      if (!last && x.t === '') bad = 'Bậc ' + (i + 1) + ' thiếu mức thu nhập';
      if (last && x.t !== '') bad = 'Bậc cuối cùng để trống ô “Đến”';
      const ts2 = KT.numStrict(x.s.replace('%', ''));
      if (x.s !== '' && ts2 == null) bad = 'Thuế suất bậc ' + (i + 1) + ' không phải số';
      rows.push({ code: 'bieuThue.b' + (i + 1) + '.tran', from: D.fmt(from), val: x.t });
      rows.push({ code: 'bieuThue.b' + (i + 1) + '.ts', from: D.fmt(from), val: String((ts2 || 0) / 100).replace('.', ',') });
    });
    if (bad) return UI.toast(bad);
    const msg = 'Biểu thuế TNCN mới từ ' + D.fmt(from) + ' (' + used.length + ' bậc)';
    lgSnap(msg);
    const r = KT.applyLegalRows(rows);
    if (r.err.length) {
      S().legal = JSON.parse(S().legalSnaps.pop().legal);
      return UI.toast(r.err[0]);
    }
    lgNote(msg);
    UI.lgBieu = false;
    KT.touch(true);
    UI.render();
    UI.toast('Đã lưu biểu thuế mới');
  };
  UI.act.lgfill = () => {
    const n = KT.fillLegal(S().legal, KT.defaultLegal());
    lgNote('Bổ sung ' + n + ' tham số mới còn thiếu (bản ' + KT.LEGAL_VER + ')');
    KT.touch(true);
    UI.toast(n ? 'Đã bổ sung ' + n + ' tham số mới' : 'Tham số đã đầy đủ');
    UI.render();
  };
  UI.act.lgexp = () =>
    UI.download(
      'tham-so-phap-ly-' + D.today() + '.json',
      'application/json',
      JSON.stringify({ ver: KT.LEGAL_VER, legal: S().legal }, null, 1),
    );
  UI.act.lgimp = () => {
    const i = document.createElement('input');
    i.type = 'file';
    i.accept = '.json,application/json';
    i.onchange = () => {
      const f = i.files[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        let o;
        try {
          o = JSON.parse(r.result);
        } catch (e) {
          return UI.toast('Tệp không đọc được');
        }
        if (!o || typeof o.legal !== 'object' || !o.legal.luongCoSo || !o.legal.bieuThue || !o.legal.tndn)
          return UI.toast('Không phải gói tham số pháp lý');
        UI.ask(
          'Nhập gói cập nhật pháp lý' +
            (o.ver ? ' bản ' + o.ver : '') +
            '? Tham số hiện tại sẽ được thay bằng gói này (sổ sách không đổi). Nên sao lưu trước.',
          'Nhập',
          () => {
            S().legal = Object.assign(KT.defaultLegal(), o.legal);
            lgNote('Nhập gói cập nhật' + (o.ver ? ' bản ' + o.ver : '') + ' từ tệp ' + f.name);
            KT.touch(true);
            UI.render();
            UI.toast('Đã nhập gói cập nhật');
          },
        );
      };
      r.readAsText(f);
    };
    i.click();
  };
  const csvCell = v => {
    const t = String(v == null ? '' : v);
    return /[;"\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
  };
  UI.act.lgcsv = () => {
    const rows = KT.legalRows();
    const txt =
      'Nhóm;Tham số;Mã;Hiệu lực từ;Giá trị\n' +
      rows
        .map(r =>
          [r.nhom, r.ten, r.code, r.from ? D.fmt(r.from) : '', typeof r.val === 'number' ? String(r.val).replace('.', ',') : r.val]
            .map(csvCell)
            .join(';'),
        )
        .join('\n') +
      '\n';
    UI.download('bang-tham-so-phap-ly-' + D.today() + '.csv', 'text/csv;charset=utf-8', txt);
  };
  const parseCsv = t => {
    t = t.replace(/^\ufeff/, '');
    const first = t.split(/\r?\n/)[0] || '';
    const dl = [';', '\t', ','].map(c => [c, first.split(c).length]).sort((a, b) => b[1] - a[1])[0][0];
    const out = [];
    let row = [],
      cur = '',
      q = false;
    for (let i = 0; i < t.length; i++) {
      const ch = t[i];
      if (q) {
        if (ch === '"') {
          if (t[i + 1] === '"') {
            cur += '"';
            i++;
          } else q = false;
        } else cur += ch;
      } else if (ch === '"') q = true;
      else if (ch === dl) {
        row.push(cur);
        cur = '';
      } else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && t[i + 1] === '\n') i++;
        row.push(cur);
        cur = '';
        if (row.some(x => x.trim() !== '')) out.push(row);
        row = [];
      } else cur += ch;
    }
    row.push(cur);
    if (row.some(x => x.trim() !== '')) out.push(row);
    return out;
  };
  UI.act.lgcsvi = () => {
    const i = document.createElement('input');
    i.type = 'file';
    i.accept = '.csv,.txt,text/csv';
    i.onchange = () => {
      const f = i.files[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        const tb = parseCsv(String(r.result));
        const h = (tb[0] || []).map(x => x.trim().toLowerCase());
        const ic = h.indexOf('mã'),
          ifr = h.findIndex(x => x.startsWith('hiệu lực')),
          iv = h.findIndex(x => x.startsWith('giá trị'));
        if (ic < 0 || iv < 0) return UI.toast('Thiếu cột Mã hoặc Giá trị: hãy dùng bảng tải từ phần mềm');
        const rows = tb.slice(1).map(x => ({ code: x[ic], from: ifr >= 0 ? (x[ifr] || '').trim() : '', val: x[iv] == null ? '' : x[iv] }));
        const bak = JSON.stringify(S().legal);
        const res = KT.applyLegalRows(rows);
        const chg = JSON.stringify(S().legal) !== bak;
        const msg =
          (chg ? 'Đã cập nhật tham số (' + res.n + ' dòng hợp lệ)' : 'Không có giá trị nào thay đổi (' + res.n + ' dòng hợp lệ)') +
          (res.err.length ? '; ' + res.err.length + ' dòng lỗi: ' + res.err.slice(0, 4).join(' | ') : '');
        if (!chg) return UI.toast(msg);
        lgNote('Nhập bảng tham số từ ' + f.name + ': ' + msg);
        KT.touch(true);
        UI.render();
        UI.toast(msg);
      };
      r.readAsText(f, 'utf-8');
    };
    i.click();
  };
  UI.act.backup = KT.lop(() => UI.download('ketoan-ps-' + D.today() + '.json', 'application/json', KT.exportJSON()));
  UI.act.wipe = () =>
    UI.ask(
      'Xóa toàn bộ dữ liệu hiện có (PS, danh mục, nhân sự)? Hãy xuất sao lưu trước. Thao tác này không hoàn tác được.',
      'Xóa hết',
      () => {
        const s = KT.newState();
        KT.setState(s);
        KT.scheduleSave();
        UI.initPer();
        UI.go('ht');
        UI.toast('Đã tạo sổ trống');
      },
      true,
    );
})(window);
