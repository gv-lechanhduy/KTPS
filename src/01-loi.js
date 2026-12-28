// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== KẾ TOÁN PS — core: tiện ích, trạng thái, lưu trữ ===== */
(function (G) {
  'use strict';
  const KT = (G.KT = G.KT || {});
  KT.PHIEN_BAN = '{{PHIEN_BAN}}'; // khai ở package.json, điền khi ghép file
  /* khi trang được mở trên nơi lưu trữ có sẵn cơ sở dữ liệu chung và nút tải file thì dùng các dịch vụ đó; mở từ máy thì là undefined */
  KT.noiChay = () => G[['cla', 'ude'].join('')];
  /* chép nguyên mã trang để nút “Tải bản ngoại tuyến” tạo lại đúng file HTML này (chụp trước khi dựng giao diện) */
  try {
    KT.pageSource = '<!doctype html>\n' + G.document.documentElement.outerHTML;
  } catch (e) {
    KT.pageSource = '';
  }

  /* ---------- số ---------- */
  KT.rnd = x => {
    x = +x || 0;
    return x < 0 ? -Math.round(-x) : Math.round(x);
  };
  KT.num = v => {
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    if (v == null || v === '') return 0;
    let s = String(v).trim().replace(/\s/g, '').replace(/[đ₫]/gi, '');
    let neg = false;
    if (/^\(.+\)$/.test(s)) {
      neg = true;
      s = s.slice(1, -1);
    } // (1.234) = số âm kiểu kế toán
    if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, '');
    else s = s.replace(',', '.');
    const n = parseFloat(s);
    return isFinite(n) ? (neg ? -n : n) : 0;
  };
  const grp = s => s.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  /** số tiền: 1.234.567 ; âm: -1.234 ; 0 → '' (dash=true → '-') */
  KT.f = (n, dash) => {
    n = KT.rnd(n);
    if (!n) return dash ? '-' : '';
    return (n < 0 ? '-' : '') + grp(String(Math.abs(n)));
  };
  /** số tiền BCTC: âm trong ngoặc */
  KT.fp = (n, dash) => {
    n = KT.rnd(n);
    if (!n) return dash === false ? '' : '-';
    return n < 0 ? '(' + grp(String(-n)) + ')' : grp(String(n));
  };
  /** số lượng: tối đa 3 lẻ */
  KT.fq = n => {
    n = +n || 0;
    if (!n) return '';
    const r = Math.round(n * 1000) / 1000;
    const [a, b] = String(Math.abs(r)).split('.');
    return (r < 0 ? '-' : '') + grp(a) + (b ? ',' + b : '');
  };
  KT.pct = (n, d = 1) => (n * 100).toFixed(d).replace('.', ',') + '%';
  /** tỷ lệ a trên b để đọc: 34,6%; từ 10 lần trở lên thì ghi “gấp 47 lần” */
  KT.tyLe = (a, b) => {
    const x = b ? a / b : NaN;
    return !isFinite(x)
      ? '–'
      : Math.abs(x) >= 10
        ? (x < 0 ? 'âm ' : 'gấp ') + KT.fq(Math.round(Math.abs(x))) + ' lần'
        : (KT.fq(Math.round(x * 1000) / 10) || '0') + '%';
  };
  KT.esc = s =>
    String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  /* ---------- ngày (ISO yyyy-mm-dd) ---------- */
  const D = (KT.d = {});
  const p2 = n => String(n).padStart(2, '0');
  D.iso = (y, m, d) => y + '-' + p2(m) + '-' + p2(d);
  D.parse = v => {
    if (v == null || v === '') return '';
    if (v instanceof Date) return isNaN(v) ? '' : D.iso(v.getFullYear(), v.getMonth() + 1, v.getDate());
    if (typeof v === 'number') {
      if (v > 20000 && v < 90000) {
        const dt = new Date(Date.UTC(1899, 11, 30) + Math.round(v) * 864e5);
        return D.iso(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
      }
      return '';
    }
    const nho = daDoc.get(v);
    if (nho !== undefined) return nho;
    const kq = docNgay(String(v).trim());
    if (daDoc.size > 20000) daDoc.clear();
    daDoc.set(v, kq);
    return kq;
  };
  const daDoc = new Map(),
    docNgay = s => {
      let m;
      if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return D.valid(D.iso(+m[1], +m[2], +m[3]));
      if ((m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/))) {
        let y = +m[3];
        if (y < 100) y += 2000;
        return D.valid(D.iso(y, +m[2], +m[1]));
      }
      if (/^\d{5}$/.test(s)) return D.parse(+s);
      return '';
    };
  D.valid = s => {
    const [y, m, d] = s.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d ? s : '';
  };
  D.fmt = s => (s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : '');
  D.ym = s => s.slice(0, 7);
  /** đọc tháng người dùng gõ: 8/2026, 08-2026, T8/2026, 2026-08 → '2026-08'; không đọc được thì '' */
  D.docThang = v => {
    const s = String(v || '').trim(),
      a = /^(?:t|tháng)?\s*(\d{1,2})\s*[/.-]\s*(\d{4})$/i.exec(s),
      b = /^(\d{4})\s*[/.-]\s*(\d{1,2})$/.exec(s),
      [y, m] = a ? [a[2], +a[1]] : b ? [b[1], +b[2]] : ['', 0];
    return m >= 1 && m <= 12 ? y + '-' + String(m).padStart(2, '0') : '';
  };
  D.chuThang = ym => (ym ? ym.slice(5, 7) + '/' + ym.slice(0, 4) : '');
  D.year = s => +s.slice(0, 4);
  D.eom = ym => {
    const [y, m] = ym.split('-').map(Number);
    return D.iso(y, m, new Date(Date.UTC(y, m, 0)).getUTCDate());
  };
  D.bom = ym => ym + '-01';
  D.addDays = (s, n) => {
    const [y, m, d] = s.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d + n));
    return D.iso(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
  };
  D.diff = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);
  D.addMonths = (ym, n) => {
    let [y, m] = ym.split('-').map(Number);
    m += n;
    y += Math.floor((m - 1) / 12);
    m = ((((m - 1) % 12) + 12) % 12) + 1;
    return y + '-' + p2(m);
  };
  D.monthsBetween = (a, b) => (+b.slice(0, 4) - +a.slice(0, 4)) * 12 + (+b.slice(5, 7) - +a.slice(5, 7));
  D.quarter = ym => Math.ceil(+ym.slice(5, 7) / 3);
  D.qRange = (y, q) => [D.iso(y, (q - 1) * 3 + 1, 1), D.eom(y + '-' + p2(q * 3))];
  D.yRange = y => [D.iso(y, 1, 1), D.iso(y, 12, 31)];
  D.today = () => D.parse(new Date());
  /** ngày làm việc kế tiếp nếu rơi T7/CN */
  D.nextWorkday = s => {
    let x = s;
    for (let i = 0; i < 9; i++) {
      const dt = new Date(x + 'T00:00:00Z');
      const w = dt.getUTCDay();
      if (w === 0 || w === 6 || /-(01-01|04-30|05-01|09-02)$/.test(x)) x = D.addDays(x, 1);
      else break;
    }
    return x;
  };

  /* ---------- tham số pháp lý (có hiệu lực theo ngày) ---------- */
  KT.defaultLegal = () => ({
    luongCoSo: [
      { from: '2024-07-01', v: 2340000 },
      { from: '2026-07-01', v: 2530000 },
    ],
    luongTT: {
      // lương tối thiểu tháng theo vùng
      1: [
        { from: '2024-07-01', v: 4960000 },
        { from: '2026-01-01', v: 5310000 },
        { from: '2027-01-01', v: 5700000 },
      ],
      2: [
        { from: '2024-07-01', v: 4410000 },
        { from: '2026-01-01', v: 4730000 },
        { from: '2027-01-01', v: 5080000 },
      ],
      3: [
        { from: '2024-07-01', v: 3860000 },
        { from: '2026-01-01', v: 4140000 },
        { from: '2027-01-01', v: 4450000 },
      ],
      4: [
        { from: '2024-07-01', v: 3450000 },
        { from: '2026-01-01', v: 3700000 },
        { from: '2027-01-01', v: 4040000 },
      ],
    },
    giamTru: [
      { from: '2020-07-01', ban: 11000000, pt: 4400000 },
      { from: '2026-01-01', ban: 15500000, pt: 6200000 },
    ],
    bieuThue: [
      {
        from: '2009-01-01',
        b: [
          [5e6, 0.05],
          [10e6, 0.1],
          [18e6, 0.15],
          [32e6, 0.2],
          [52e6, 0.25],
          [80e6, 0.3],
          [null, 0.35],
        ],
      },
      {
        from: '2026-01-01',
        b: [
          [10e6, 0.05],
          [30e6, 0.1],
          [60e6, 0.2],
          [100e6, 0.3],
          [null, 0.35],
        ],
      },
    ],
    thueKhauTruVangLai: 0.1, // khấu trừ 10% HĐ < 3 tháng / không HĐ
    nguongKhauTruVangLai: 2000000, // thu nhập từ 2 triệu/lần
    bh: {
      nld: { bhxh: 0.08, bhyt: 0.015, bhtn: 0.01 },
      nsd: { bhxh: 0.175, bhyt: 0.03, bhtn: 0.01 }, // 17,5% = 14% hưu trí + 3% ốm đau thai sản + 0,5% TNLĐ-BNN
      kpcd: 0.02,
      capMul: 20,
      tnldBnn: 0.005,
      tnldGiam: { from: '2027-02-01', to: '2027-12-31', v: 0.003 },
      doanPhi: 0.005,
      doanPhiCap: 0.1,
    },
    anTruaMienThue: 730000,
    anTruaMienThue2: 1200000, // ăn giữa ca miễn thuế: trước và từ 01/07/2026
    tscdTu: 30000000,
    nguongKhauTruVangLai2: 5000000,
    otMienToanBoTu: '2026-01-01',
    congQuaDaoTao: 0.07,
    bhTuNguyenTran: 1000000,
    bhTuNguyenTran2: 3000000, // mức ăn giữa ca miễn thuế TNCN tối đa/tháng
    tndn: {
      thueSuatChung: 0.2,
      ts15: { tran: 3e9, v: 0.15 },
      ts17: { tran: 50e9, v: 0.17 },
      tamNopTyLeToiThieu: 0.8,
      nguongTienMat: 5000000,
      mien1ty: { from: '2026-01-01', tran: 1e9 },
      giam30: { from: '2026-01-01', to: '2027-12-31', tran: 10e9, v: 0.3 }, // NQ 43/2026/QH16, NĐ 398/2026/NĐ-CP
    },
    gtgt: {
      nguongTienMat: 5000000,
      giam2: { from: '2025-07-01', to: '2026-12-31' }, // NQ 204/2025/QH15: giảm 2% (10% → 8%)
      mauTK: [
        { from: '2021-01-01', ten: 'Thông tư 80/2021/TT-BTC' },
        { from: '2026-07-01', ten: 'Thông tư 89/2026/TT-BTC' },
      ],
    },
    monBai: { von10ty: 3000000, duoi10ty: 2000000, chiNhanh: 1000000, baiBoTu: '2026-01-01' }, // NQ 198/2025/QH15, NĐ 362/2025/NĐ-CP: bãi bỏ môn bài từ 01/01/2026
    tncn: { quyTu: '2026-07-01', giamTruYTe: 23000000, giamTruGiaoDuc: 24000000 }, // khai TNCN của người khấu trừ theo quý từ 01/07/2026 (cần xác nhận)
    ghiChu:
      'Các tham số được tổng hợp từ văn bản hiện hành tại thời điểm xây dựng; kế toán cần đối chiếu và chỉnh tại đây khi quy định thay đổi.',
  });
  /** quy định phần mềm chưa tự tính hoặc cần kế toán xác nhận, hiện ở Cập nhật pháp lý. LEGAL_VER: ngày đối chiếu mức luật gần nhất, từ nguồn thứ cấp */
  KT.LEGAL_VER = '2026-12-22';
  KT.luatCanTay = () => [
    {
      nd: 'Giảm 30% thuế TNDN khi doanh thu năm không quá 10 tỷ',
      vb: 'NQ 43/2026/QH16; NĐ 398/2026/NĐ-CP',
      hl: 'kỳ 2026, 2027',
      ah: 'Tự tính vào C9 và tạm nộp quý khi doanh thu trong hạn mức; tắt được ở màn Thuế TNDN. Doanh nghiệp chia, tách có tổng doanh thu trên 10 tỷ không được giảm: tự tắt',
    },
    {
      nd: 'Mức đóng TNLĐ, BNN giảm từ 0,5% còn 0,3%',
      vb: 'NĐ 424/2026/NĐ-CP',
      hl: '01/02/2027 đến 31/12/2027',
      ah: 'BHXH phần doanh nghiệp tự giảm 0,2 điểm phần trăm trong thời gian này',
    },
    {
      nd: 'Khai TNCN của người khấu trừ theo quý',
      vb: 'Luật QLT 108/2025/QH15; NĐ 252/2026/NĐ-CP; TT 89/2026/TT-BTC',
      hl: '01/07/2026',
      ah: 'Từ T7/2026 kỳ TNCN tự chuyển sang quý (hạn cuối tháng đầu quý sau)',
    },
    {
      nd: 'Ăn giữa ca miễn thuế 1,2 tr; làm thêm giờ miễn toàn bộ',
      vb: 'NĐ 253/2026/NĐ-CP',
      hl: '01/07/2026; 01/01/2026',
      ah: 'Đã có trong tham số',
    },
    {
      nd: 'Giảm trừ mới cho y tế (23 tr), giáo dục (24 tr)',
      vb: 'Luật 09/2026/QH16; NĐ 253/2026/NĐ-CP',
      hl: '2026',
      ah: 'Lưu tham số, CHƯA tự tính vào bảng lương: nhập tay nếu có hồ sơ',
    },
    {
      nd: 'Doanh nghiệp doanh thu không quá 1 tỷ được miễn thuế TNDN',
      vb: 'Luật 09/2026/QH16; NĐ 141/2026/NĐ-CP',
      hl: 'kỳ 2026',
      ah: 'Tự áp theo doanh thu năm trước (quy đổi 12 tháng) hoặc năm nay nếu mới thành lập; tắt được ở màn Thuế TNDN',
    },
    {
      nd: 'Tiền làm thêm giờ miễn thuế TNCN chỉ trong số giờ pháp luật lao động cho phép',
      vb: 'Luật 109/2025/QH15',
      hl: 'kỳ 2026',
      ah: 'Phần mềm miễn toàn bộ tiền làm thêm giờ. Nếu có giờ vượt mức, nhập số được miễn vào ô miễn thuế ở bảng lương',
    },
    {
      nd: 'Miễn thuế TNDN 3 năm đầu cho doanh nghiệp nhỏ và vừa đăng ký lần đầu',
      vb: 'NQ 198/2025/QH15; Điều 7 NĐ 20/2026/NĐ-CP; Luật 33/2026/QH16',
      hl: 'từ kỳ 2025',
      ah: 'Màn Thuế TNDN hỏi điều kiện, xác nhận thì tự miễn (tính vào C9). Tiêu chí nhỏ và vừa từ kỳ 2027 theo Luật 28/2026/QH16',
    },
    {
      nd: 'Doanh thu đến 10 tỷ được chọn tính TNDN theo tỷ lệ trên doanh thu',
      vb: 'Luật 33/2026/QH16',
      hl: 'kỳ 2027',
      ah: 'CHƯA có: chờ nghị định hướng dẫn',
    },
    {
      nd: 'Thuế nhà thầu với dịch vụ qua nền tảng số',
      vb: 'NĐ 252/2026/NĐ-CP',
      hl: '01/07/2026',
      ah: 'Màn Thuế nhà thầu: tự nhận khoản trả, tính, ghi sổ, in 01/NTNN; tỷ lệ sửa được từng khoản',
    },
    {
      nd: 'Doanh thu tính thuế TNDN nhà thầu không còn trừ thuế GTGT',
      vb: 'Điều 7 TT 20/2026/TT-BTC',
      hl: '12/03/2026',
      ah: 'Khoản trả từ ngày này tính hai thuế trên cùng doanh thu; còn nơi hiểu theo cách cũ nên chọn lại được ở màn Thuế nhà thầu',
    },
    {
      nd: 'Khai bổ sung trong 5 năm; chậm nộp 0,03% một ngày; sai thuế mua vào không làm tăng số phải nộp thì đưa vào [37], [38] kỳ phát hiện',
      vb: 'Điều 12, 16 Luật 108/2025/QH15; NĐ 252/2026/NĐ-CP; TT 89/2026/TT-BTC',
      hl: '01/07/2026',
      ah: 'Màn Khai bổ sung: giữ số lúc nộp, báo lệch, in 01/KHBS và 01-1/KHBS',
    },
    {
      nd: 'Hoàn thuế GTGT: xuất khẩu từ 300 triệu, tối đa 10% doanh thu xuất khẩu; dự án đầu tư; chỉ bán hàng 5%',
      vb: 'Điều 15 Luật 48/2024/QH15 sửa đổi bởi Luật 149/2025/QH15; TT 89/2026/TT-BTC',
      hl: '01/01/2026; hồ sơ từ 01/07/2026',
      ah: 'Màn Hoàn thuế GTGT: tính số được hoàn, chỉ dòng còn vướng, ghi chỉ tiêu [42], in Phụ lục 01-8/GTGT',
    },
    {
      nd: 'Giao dịch liên kết: lãi vay tối đa 30%, vay mượn chủ từ 10% vốn góp là liên kết, miễn hồ sơ khi doanh thu dưới 50 tỷ và giao dịch dưới 30 tỷ',
      vb: 'NĐ 255/2026/NĐ-CP',
      hl: 'kỳ 2026',
      ah: 'Màn Giao dịch liên kết: tự tính và đưa vào 03/TNDN, in Phụ lục I. Phụ lục II, III (hồ sơ quốc gia, toàn cầu) CHƯA có',
    },
    {
      nd: 'Mẫu 01/GTGT, 05/KK-TNCN mới thêm chỉ tiêu',
      vb: 'TT 89/2026/TT-BTC',
      hl: '01/07/2026',
      ah: '01/GTGT kỳ từ 7/2026: đã có ô nhập [32b], [34a], [39a] và công thức [27], [34], [40a] mới (hai nguồn MISA, AGS Vina cùng cho công thức này; chưa đối chiếu văn bản gốc). Chưa có [40b] (thuế mua vào dự án đầu tư bù trừ từ 02/GTGT). Chưa đổi tên chỉ tiêu, chưa có phụ lục 01-8/GTGT. 05/KK: bỏ kỳ tháng (đã khớp); 7 ô nhập chỉ tiêu miễn thuế mới (thu nhập, thuế miễn) cho kỳ từ 7/2026, mã và đánh số lại theo mẫu chính thức chưa đối chiếu được',
    },
    {
      nd: 'Tạm nộp TNDN tối thiểu 80%; ngưỡng tiền mặt 5 tr',
      vb: 'Luật TNDN, Luật GTGT; Luật 09/2026/QH16',
      hl: '—',
      ah: 'Không tìm được nguồn xác nhận thay đổi: giữ nguyên',
    },
  ];
  /** Gộp tham số mặc định vào dữ liệu cũ, giữ giá trị người dùng nhập */
  KT.fillLegal = (dst, src) => {
    let n = 0;
    for (const k of Object.keys(src)) {
      if (Array.isArray(src[k]) && Array.isArray(dst[k]) && dst[k].length && src[k][0] && src[k][0].from) {
        const mx = dst[k]
          .map(x => x.from || '')
          .sort()
          .pop();
        src[k].forEach(x => {
          if (x.from > mx) {
            dst[k].push(JSON.parse(JSON.stringify(x)));
            n++;
          }
        });
      } else if (dst[k] === undefined) {
        dst[k] = JSON.parse(JSON.stringify(src[k]));
        n++;
      } else if (src[k] && typeof src[k] === 'object' && !Array.isArray(src[k]) && dst[k] && typeof dst[k] === 'object')
        n += KT.fillLegal(dst[k], src[k]);
    }
    return n;
  };
  /* ---- bảng tham số phẳng để xuất/nhập bằng Excel (CSV): mỗi dòng = một tham số (kèm ngày hiệu lực nếu có) ---- */
  KT.LEGAL_LABEL = {
    luongCoSo: 'Lương cơ sở (đồng/tháng)',
    'luongTT.1': 'Lương tối thiểu vùng I',
    'luongTT.2': 'Lương tối thiểu vùng II',
    'luongTT.3': 'Lương tối thiểu vùng III',
    'luongTT.4': 'Lương tối thiểu vùng IV',
    'giamTru.ban': 'Giảm trừ gia cảnh bản thân (đồng/tháng)',
    'giamTru.pt': 'Giảm trừ mỗi người phụ thuộc (đồng/tháng)',
    thueKhauTruVangLai: 'Thuế khấu trừ cá nhân vãng lai (tỷ lệ, 0,1 = 10%)',
    nguongKhauTruVangLai: 'Ngưỡng khấu trừ vãng lai trước 2026 (đồng/lần)',
    nguongKhauTruVangLai2: 'Ngưỡng khấu trừ vãng lai từ 2026 (đồng/lần)',
    'bh.nld.bhxh': 'BHXH người lao động (tỷ lệ)',
    'bh.nld.bhyt': 'BHYT người lao động (tỷ lệ)',
    'bh.nld.bhtn': 'BHTN người lao động (tỷ lệ)',
    'bh.nsd.bhxh': 'BHXH người sử dụng lao động (tỷ lệ)',
    'bh.nsd.bhyt': 'BHYT người sử dụng lao động (tỷ lệ)',
    'bh.nsd.bhtn': 'BHTN người sử dụng lao động (tỷ lệ)',
    'bh.kpcd': 'Kinh phí công đoàn (tỷ lệ)',
    'bh.capMul': 'Trần đóng BHXH, BHYT (số lần lương cơ sở)',
    anTruaMienThue: 'Ăn giữa ca miễn thuế đến 30/06/2026 (đồng/tháng)',
    anTruaMienThue2: 'Ăn giữa ca miễn thuế từ 01/07/2026 (đồng/tháng)',
    otMienToanBoTu: 'Làm thêm giờ miễn toàn bộ từ ngày',
    tscdTu: 'Giá trị tối thiểu của tài sản cố định (đồng)',
    'tndn.thueSuatChung': 'Thuế suất TNDN chung (tỷ lệ)',
    'tndn.ts15.tran': 'Doanh thu tối đa hưởng thuế suất thấp 1 (đồng)',
    'tndn.ts15.v': 'Thuế suất TNDN thấp 1 (tỷ lệ)',
    'tndn.ts17.tran': 'Doanh thu tối đa hưởng thuế suất thấp 2 (đồng)',
    'tndn.ts17.v': 'Thuế suất TNDN thấp 2 (tỷ lệ)',
    'tndn.tamNopTyLeToiThieu': 'Tạm nộp TNDN tối thiểu so với quyết toán (tỷ lệ)',
    'tndn.mien1ty.from': 'Miễn thuế TNDN doanh thu nhỏ: từ ngày',
    'tndn.mien1ty.tran': 'Miễn thuế TNDN: doanh thu năm trước tối đa (đồng)',
    'tndn.giam30.from': 'Giảm 30% thuế TNDN: từ ngày',
    'tndn.giam30.to': 'Giảm 30% thuế TNDN: đến ngày',
    'tndn.giam30.tran': 'Giảm 30% thuế TNDN: doanh thu tối đa (đồng/năm)',
    'tndn.giam30.v': 'Mức giảm thuế TNDN (tỷ lệ)',
    'bh.tnldGiam.from': 'Giảm mức đóng TNLĐ, BNN: từ ngày',
    'bh.tnldGiam.to': 'Giảm mức đóng TNLĐ, BNN: đến ngày',
    'bh.tnldGiam.v': 'Mức đóng TNLĐ, BNN trong thời gian giảm (tỷ lệ)',
    'tndn.nguongTienMat': 'Ngưỡng thanh toán không dùng tiền mặt TNDN (đồng/lần)',
    'gtgt.nguongTienMat': 'Ngưỡng thanh toán không dùng tiền mặt GTGT (đồng/lần)',
    'gtgt.giam2.from': 'Giảm thuế GTGT 2%: từ ngày',
    'gtgt.giam2.to': 'Giảm thuế GTGT 2%: đến ngày',
    'monBai.baiBoTu': 'Lệ phí môn bài bãi bỏ từ ngày',
    'tncn.quyTu': 'TNCN khai theo quý từ ngày',
    'tncn.giamTruYTe': 'Giảm trừ chi y tế (đồng/năm)',
    'tncn.giamTruGiaoDuc': 'Giảm trừ chi giáo dục (đồng/năm)',
  };
  KT.legalRows = () => {
    const L = KT.S.legal,
      rows = [],
      iso = v => (/^\d{4}-\d\d-\d\d$/.test(v) ? KT.d.fmt(v) : v);
    const add = (nhom, code, from, val) =>
      rows.push({ nhom, ten: KT.LEGAL_LABEL[code.replace(/\[\d+\]/, '')] || code, code, from: from || '', val });
    for (const e of L.luongCoSo) add('Lương', 'luongCoSo', e.from, e.v);
    for (const r of [1, 2, 3, 4]) for (const e of L.luongTT[r]) add('Lương', 'luongTT.' + r, e.from, e.v);
    for (const e of L.giamTru) {
      add('TNCN', 'giamTru.ban', e.from, e.ban);
      add('TNCN', 'giamTru.pt', e.from, e.pt);
    }
    for (const e of L.bieuThue)
      e.b.forEach((b, i) => {
        add('Biểu thuế TNCN', 'bieuThue.b' + (i + 1) + '.tran', e.from, b[0] == null ? '' : b[0]);
        add('Biểu thuế TNCN', 'bieuThue.b' + (i + 1) + '.ts', e.from, b[1]);
      });
    const walk = (o, pre, nhom) => {
      for (const k of Object.keys(o)) {
        const v = o[k],
          path = pre ? pre + '.' + k : k;
        if (Array.isArray(v) || k === 'ghiChu') continue;
        if (v && typeof v === 'object') walk(v, path, nhom);
        else if (typeof v === 'number' || /^\d{4}-\d\d-\d\d$/.test(v)) add(nhom, path, '', iso(v));
      }
    };
    const sc = {};
    for (const k of Object.keys(L)) if (!['luongCoSo', 'luongTT', 'giamTru', 'bieuThue'].includes(k)) sc[k] = L[k];
    walk(sc, '', 'Tham số chung');
    return rows;
  };
  /** danh sách tham số cho người dùng chọn: {code, ten, grp, kind: pct|num|date, dated, hist:[{from,val}]} */
  KT.numStrict = v => {
    let t = String(v).trim().replace(/\s/g, '');
    if (t === '') return null;
    if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replace(/\./g, '').replace(',', '.');
    else t = t.replace(',', '.');
    const x = Number(t);
    return isFinite(x) ? x : null;
  };
  KT.legalParams = () => {
    const out = [],
      by = {},
      grpOf = c =>
        /^(bh)/.test(c)
          ? 'Bảo hiểm, công đoàn'
          : /^tndn/.test(c)
            ? 'Thuế thu nhập doanh nghiệp'
            : /^gtgt/.test(c)
              ? 'Thuế giá trị gia tăng'
              : 'Lương, thuế thu nhập cá nhân';
    KT.legalRows().forEach(r => {
      if (/^bieuThue|^monBai/.test(r.code) || !KT.LEGAL_LABEL[r.code.replace(/\[\d+\]/, '')]) return;
      let x = by[r.code];
      if (!x) {
        const lab = (r.ten || r.code).replace(/ \(tỷ lệ[^)]*\)/, '');
        const isDate = typeof r.val === 'string' && /^\d\d\/\d\d\/\d{4}$/.test(r.val);
        x = by[r.code] = {
          code: r.code,
          ten: lab,
          grp: grpOf(r.code),
          kind: isDate ? 'date' : /\(tỷ lệ/.test(r.ten || '') ? 'pct' : 'num',
          dated: !!r.from,
          hist: [],
        };
        out.push(x);
      }
      x.hist.push({ from: r.from, val: x.kind === 'date' ? KT.d.parse(r.val) : r.val });
    });
    out.forEach(x => x.hist.sort((a, b) => ((a.from || '') < (b.from || '') ? -1 : 1)));
    return out;
  };
  /** áp dụng danh sách dòng (từ CSV/Excel) vào tham số; trả {n, err[]} */
  KT.applyLegalRows = rows => {
    const L = KT.S.legal,
      err = [],
      D = KT.d;
    let n = 0;
    const num = v => (typeof v === 'number' ? v : KT.numStrict(v));
    const dated = (arr, from, field, val) => {
      let e = arr.find(x => x.from === from);
      if (!e) {
        const prev = KT.at(arr, from);
        e = Object.assign({}, prev, { from });
        arr.push(e);
        arr.sort((a, b) => (a.from < b.from ? -1 : 1));
      }
      e[field] = val;
      n++;
    };
    const biou = {};
    rows.forEach((r, i) => {
      const code = String(r.code || '').trim();
      if (!code) return;
      const from = r.from ? D.parse(r.from) : '';
      if (r.from && !from) return err.push('Dòng ' + (i + 2) + ': ngày hiệu lực "' + r.from + '" không hợp lệ');
      let m;
      if (code === 'luongCoSo' || (m = code.match(/^luongTT\.([1-4])$/))) {
        const v = num(r.val);
        if (v == null || !from) return err.push('Dòng ' + (i + 2) + ': ' + code + ' cần ngày hiệu lực và số');
        dated(code === 'luongCoSo' ? L.luongCoSo : L.luongTT[m[1]], from, 'v', v);
      } else if (code === 'giamTru.ban' || code === 'giamTru.pt') {
        const v = num(r.val);
        if (v == null || !from) return err.push('Dòng ' + (i + 2) + ': ' + code + ' cần ngày hiệu lực và số');
        dated(L.giamTru, from, code.split('.')[1], v);
      } else if ((m = code.match(/^bieuThue\.b(\d+)\.(tran|ts)$/))) {
        if (!from) return err.push('Dòng ' + (i + 2) + ': biểu thuế cần ngày hiệu lực');
        const o = (biou[from] = biou[from] || {});
        (o[m[1]] = o[m[1]] || {})[m[2]] = m[2] === 'tran' ? (String(r.val).trim() === '' ? null : num(r.val)) : num(r.val);
      } else {
        const ks = code.split('.');
        let o = L;
        for (let j = 0; j < ks.length - 1; j++) {
          o = o && o[ks[j]];
        }
        const k = ks[ks.length - 1];
        if (!o || typeof o !== 'object' || Array.isArray(o) || !(k in o))
          return err.push('Dòng ' + (i + 2) + ': không có tham số "' + code + '"');
        if (typeof o[k] === 'string') {
          const d = D.parse(r.val);
          if (!d) return err.push('Dòng ' + (i + 2) + ': "' + r.val + '" không phải ngày');
          o[k] = d;
        } else {
          const v = num(r.val);
          if (v == null) return err.push('Dòng ' + (i + 2) + ': "' + r.val + '" không phải số');
          o[k] = v;
        }
        n++;
      }
    });
    for (const from of Object.keys(biou)) {
      const ks = Object.keys(biou[from])
        .map(Number)
        .sort((a, b) => a - b);
      const b = ks.map(k => [biou[from][k].tran == null ? null : biou[from][k].tran, biou[from][k].ts]);
      if (
        b.some(x => x[1] == null || x[1] > 1 || x[1] < 0) ||
        b[b.length - 1][0] !== null ||
        b.slice(0, -1).some((x, i) => x[0] == null || (i && x[0] <= b[i - 1][0]))
      ) {
        err.push('Biểu thuế hiệu lực ' + from + ': bậc phải tăng dần, bậc cuối để trống trần, thuế suất từ 0 đến 1');
        continue;
      }
      const e = L.bieuThue.find(x => x.from === from);
      if (e) e.b = b;
      else L.bieuThue.push({ from, b });
      L.bieuThue.sort((a, c) => (a.from < c.from ? -1 : 1));
      n++;
    }
    return { n, err };
  };
  KT.at = (arr, date) => {
    let r = arr[0];
    for (const x of arr) if (x.from <= date) r = x;
    return r;
  };

  /* ---------- trạng thái ---------- */
  /** hàm cho các phần khác bổ sung: KT.lop(goc) trả về hàm f; f.boc((tiep, ...a) => ...) thêm một lớp ngoài cùng,
    gọi tiep() để chạy tiếp với đúng tham số cũ, hoặc tiep(b) để đổi tham số. Thay cho cách mỗi phần tự ghi đè hàm của nhau */
  KT.lop = goc => {
    const L = [],
      f = (...a) => {
        const chay = (n, b) => (n < L.length ? L[n]((...c) => chay(n + 1, c.length ? c : b), ...b) : goc(...b));
        return L.length ? chay(0, a) : goc(...a);
      };
    f.goc = goc;
    f.boc = g => {
      L.unshift(g);
    };
    return f;
  };
  /** nhớ kết quả của fn cho tới khi dữ liệu đổi */
  KT.nho = fn => {
    let v, s, r;
    return () => {
      if (v !== KT.version || s !== KT.S) {
        r = fn();
        v = KT.version;
        s = KT.S;
      }
      return r;
    };
  };
  /** như KT.nho nhưng nhớ riêng theo từng tham số (tham số là chuỗi hoặc số); đổi tờ khai, thông tin công ty cũng tính lại */
  KT.nhoTheo = fn => {
    let k0,
      m = new Map();
    return x => {
      const k = KT.version + JSON.stringify([KT.S.company, KT.S.filings]);
      if (k !== k0 || m.S !== KT.S) {
        k0 = k;
        m = new Map();
        m.S = KT.S;
      }
      if (!m.has(x)) m.set(x, fn(x));
      return m.get(x);
    };
  };
  /** mục lục sổ PS, dựng một lần cho mỗi phiên bản dữ liệu: tìm theo id, số chứng từ, đối tượng, ngày mà không quét cả sổ.
    Chỉ dùng để đọc khi đề xuất, không dùng trong lúc đang sửa sổ */
  KT.mucLuc = KT.nho(() => {
    const m = { id: new Map(), ct: new Map(), dt: new Map(), ngay: new Map() },
      them = (k, v, l) => {
        if (!v) return;
        const a = m[k].get(v);
        if (a) a.push(l);
        else m[k].set(v, [l]);
      };
    KT.S.journal.forEach(l => {
      m.id.set(l.id, l);
      them('ct', l.ct, l);
      them('dt', l.dt, l);
      them('ngay', KT.d.parse(l.ng), l);
    });
    m.cung = l => m.ct.get(l.ct) || [];
    return m;
  });
  KT.newState = () => ({
    v: 1,
    company: {
      name: 'CÔNG TY TNHH ABC',
      address: '',
      mst: '',
      nganh: '',
      dienThoai: '',
      email: '',
      coQuanThue: '',
      nganHang: '',
      tknh: '',
      giamDoc: '',
      ktt: '',
      nguoiLap: '',
      thuQuy: '',
      webSite: '',
      fyStart: '2026-01-01',
      vonDieuLe: 0,
      vung: 2,
      ngayDangKy: '',
      kyGTGT: 'thang',
      kyTNCN: 'thang',
      ppGTGT: 'khautru',
      phuongPhapGia: 'bqgq',
      hinhThuc: 'nkc',
      doanhThuNamTruoc: 0,
      nopThueTNDN: 'quy',
      loaiHinh: 'TH',
      autoDkTien: '0',
      autoDkDoi: '4111',
      autoSync: '1',
      kyKC: 'thang',
      kySX: 'thang',
    },
    legal: KT.defaultLegal(),
    accounts: KT.defaultAccounts ? KT.defaultAccounts() : [],
    partners: [],
    items: [],
    orders: [],
    employees: [],
    assets: [],
    prepaids: [],
    payScale: [],
    hkd: null, // phân hệ hộ kinh doanh (hkd.js): hồ sơ, hàng hóa, sổ ghi đơn, tham số thuế
    opening: [],
    journal: [],
    vdoc: {}, // 'số CT|ngày' → { goc, luu, to, ghi } hồ sơ chứng từ gốc
    payroll: {}, // 'YYYY-MM' → { rows:{empCode:{...}}, std }
    lockedUntil: '',
    lockedAt: '', // thời điểm khóa sổ
    filings: {}, // lưu trạng thái đã nộp / ghi chú tờ khai
    reviewed: {}, // mục soát định khoản đã đánh dấu “đã kiểm tra”
    fixlog: [], // lịch sử sửa, xóa: { t, what, n, snap? }
    impTpl: [], // mẫu đọc bảng dán (sổ phụ, sổ quỹ) do người dùng lưu
    invoices: {}, // khóa hóa đơn → { st, ref, hist } tình trạng và lịch sử xử lý
    closes: {}, // 'M:YYYY-MM' | 'Q:YYYY-Qn' | 'Y:YYYY' → { from, to, t, snap, note } số dư đã chốt
    pos: {}, // bán lẻ, máy tính tiền: cách khách trả, cửa hàng, số hóa đơn đã ghi gộp từng ngày (KT.bl)
    dinhMuc: {}, // mã món, thành phẩm → [{ vt, sl }] cho một đơn vị (KT.dm)
    ls: {}, // làm sổ từ sổ phụ, hóa đơn: danh sách chờ ghi, lựa chọn đã trả lời (KT.ls)
    archive: {}, // năm → { journal, opening } sổ năm cũ đã chuyển vào lưu trữ
    seq: 1,
    meta: { created: new Date().toISOString(), demo: false },
  });

  KT.S = KT.newState();
  KT.version = 0;
  const listeners = [];
  KT.on = fn => listeners.push(fn);
  /* việc các phần khác góp vào lúc dữ liệu đổi. truocDoi trả về false thì không đổi nữa */
  KT.truocDoi = [];
  KT.sauDoi = [];
  KT.touch = silent => {
    for (const f of KT.truocDoi) if (f() === false) return;
    KT.version++;
    KT._cache = null;
    if (!silent)
      listeners.forEach(f => {
        try {
          f();
        } catch (e) {
          console.error(e);
        }
      });
    KT.scheduleSave();
    KT.sauDoi.forEach(f => f());
  };
  KT.setState = s => {
    KT.S = s;
    KT.migrate();
    KT.version++;
    KT._cache = null;
    listeners.forEach(f => f());
  };
  KT.migrate = () => {
    const S = KT.S,
      def = KT.newState();
    for (const k of Object.keys(def)) if (S[k] === undefined) S[k] = def[k];
    S.company = Object.assign({}, def.company, S.company);
    S.legal = Object.assign({}, def.legal, S.legal);
    KT.fillLegal(S.legal, def.legal); // mức mới theo ngày hiệu lực; mức người dùng đã sửa giữ nguyên
    if (!S.accounts.length && KT.defaultAccounts) S.accounts = KT.defaultAccounts();
    else if (KT.defaultAccounts && S.meta && S.meta.tkVer !== 'tt99-3') {
      // bổ sung tài khoản TT 99 còn thiếu, đổi tên theo TT 99 nếu người dùng chưa sửa tên
      const have = new Map(S.accounts.map(a => [a.code, a])),
        old = { 2413: 'Sửa chữa lớn TSCĐ', 3387: 'Doanh thu chưa thực hiện', 4112: 'Thặng dư vốn cổ phần' };
      KT.defaultAccounts().forEach(a => {
        const h = have.get(a.code);
        if (h) {
          if (old[a.code] === h.name) h.name = a.name;
        } else if (/^(136[1-8]|1383|171|215[1-3]|228[18]|2295|2414|343[12]|4113|6415)$/.test(a.code)) S.accounts.push(a);
      });
      S.accounts.sort((a, b) => (a.code < b.code ? -1 : 1));
    }
    if (S.meta) S.meta.tkVer = 'tt99-3';
    /* ước tính doanh thu, giá vốn đã ghi từ trước: coi như người dùng đã đồng ý */
    {
      const c = S.company;
      S.journal.forEach(l => {
        const m = /^auto-dc:(\d{4}-\d\d)$/.exec(l.tag || '');
        if (m && (/^331/.test(l.co) || (/^131/.test(l.no) && /^(511|3331)/.test(l.co)) || (/^632/.test(l.no) && /^156/.test(l.co))))
          (c.uocOk = c.uocOk || {})[m[1]] = 1;
      });
    }
    S.journal.forEach(l => {
      if (!l.id) l.id = KT.newId();
    });
    if (S.vdoc && KT.vdk)
      Object.keys(S.vdoc).forEach(k => {
        const i = k.lastIndexOf('|'),
          n = i < 0 ? k : KT.vdk(k.slice(0, i), k.slice(i + 1));
        if (n !== k) {
          S.vdoc[n] = Object.assign({}, S.vdoc[k], S.vdoc[n]);
          delete S.vdoc[k];
        }
      });
    (S.payScale || []).forEach(g => {
      if (g.b && g.min == null) {
        g.min = KT.num(g.b[0]);
        g.h = g.b.map(x => (g.min ? Math.round((KT.num(x) / g.min) * 100) / 100 : ''));
      }
      delete g.b;
      if (!g.h) g.h = [1, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7];
    });
  };
  /** mức lương một bậc của ngạch: mức bậc 1 × hệ số bậc */
  KT.scaleAmt = (g, bac) => {
    const i = Math.round(+bac) - 1;
    if (!g || i < 0 || i > 7) return 0;
    const h = (g.h || [])[i];
    return KT.rnd(KT.num(g.min) * (h === '' || h == null ? (i ? 0 : 1) : KT.num(h)));
  };
  KT.applyScale = () => {
    const S = KT.S;
    (S.employees || []).forEach(e => {
      if (!e.ngach || !e.bac) return;
      const g = (S.payScale || []).find(x => x.code === e.ngach);
      const v = KT.scaleAmt(g, e.bac);
      if (v) e.luongCB = v;
    });
  };
  KT.newId = () => 'L' + (KT.S.seq++).toString(36) + Math.random().toString(36).slice(2, 5);

  /* ---------- lưu trữ: IndexedDB → localStorage → bộ nhớ ---------- */
  const KEY = 'ketoan-ps-v1';
  let idb = null,
    saveTimer = null,
    saveState = { mode: 'memory', last: '' };
  KT.saveInfo = () => saveState;
  const openDB = () =>
    new Promise((res, rej) => {
      try {
        const rq = indexedDB.open('ketoan-ps', 1);
        rq.onupgradeneeded = () => rq.result.createObjectStore('kv');
        rq.onsuccess = () => res(rq.result);
        rq.onerror = () => rej(rq.error);
      } catch (e) {
        rej(e);
      }
    });
  KT.initStore = async () => {
    try {
      idb = await openDB();
      saveState.mode = 'indexeddb';
    } catch (e) {
      idb = null;
    }
    let raw = null;
    if (idb)
      raw = await new Promise(r => {
        try {
          const rq = idb.transaction('kv').objectStore('kv').get(KEY);
          rq.onsuccess = () => r(rq.result);
          rq.onerror = () => r(null);
        } catch (e) {
          r(null);
        }
      });
    if (!raw) {
      try {
        raw = localStorage.getItem(KEY);
        if (raw) saveState.mode = saveState.mode === 'indexeddb' ? 'indexeddb' : 'localstorage';
      } catch (e) {}
    }
    if (raw) {
      try {
        KT.S = JSON.parse(raw);
        KT.migrate();
        return true;
      } catch (e) {
        console.error('Lỗi đọc dữ liệu', e);
      }
    }
    return false;
  };
  KT.saveNow = async () => {
    const raw = JSON.stringify(KT.S);
    if (idb) {
      try {
        await new Promise((res, rej) => {
          const tx = idb.transaction('kv', 'readwrite');
          tx.objectStore('kv').put(raw, KEY);
          tx.oncomplete = res;
          tx.onerror = () => rej(tx.error);
        });
        await KT.snapDaily(raw);
        saveState.last = new Date().toLocaleTimeString('vi-VN');
        return;
      } catch (e) {}
    }
    try {
      localStorage.setItem(KEY, raw);
      saveState.mode = 'localstorage';
      saveState.last = new Date().toLocaleTimeString('vi-VN');
    } catch (e) {
      saveState.mode = 'memory';
    }
  };
  /* bản chụp tự động mỗi ngày (giữ 7 ngày gần nhất) để cứu dữ liệu khi lỡ xóa/sửa nhầm */
  KT.snapDaily = async raw => {
    if (!idb || KT.noSave) return;
    const day = new Date().toISOString().slice(0, 10);
    const key = 'snap:' + day;
    try {
      const keys = await new Promise(r => {
        const q = idb.transaction('kv').objectStore('kv').getAllKeys();
        q.onsuccess = () => r(q.result);
        q.onerror = () => r([]);
      });
      const had = keys.includes(key);
      KT._snapN = (KT._snapN || 0) + 1;
      if (had && KT._snapN % 20) return;
      await new Promise(res => {
        const tx = idb.transaction('kv', 'readwrite');
        const os = tx.objectStore('kv');
        os.put(raw, key);
        const sn = [...new Set(keys.filter(k => String(k).startsWith('snap:')).concat(key))].sort();
        sn.slice(0, -7).forEach(k => os.delete(k));
        tx.oncomplete = res;
        tx.onerror = res;
      });
    } catch (e) {}
  };
  KT.snapList = async () => {
    if (!idb) return [];
    try {
      return await new Promise(r => {
        const q = idb.transaction('kv').objectStore('kv').getAllKeys();
        q.onsuccess = () =>
          r(
            q.result
              .filter(k => String(k).startsWith('snap:'))
              .sort()
              .reverse(),
          );
        q.onerror = () => r([]);
      });
    } catch (e) {
      return [];
    }
  };
  KT.snapRestore = async key => {
    const raw = await new Promise(r => {
      const q = idb.transaction('kv').objectStore('kv').get(key);
      q.onsuccess = () => r(q.result);
      q.onerror = () => r(null);
    });
    if (!raw) throw new Error('Không đọc được bản chụp');
    KT.importJSON(raw);
  };
  KT.scheduleSave = () => {
    if (KT.noSave) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(
      () =>
        KT.saveNow().then(() => {
          KT.onSaved && KT.onSaved();
          KT.fsAfterSave && KT.fsAfterSave();
        }),
      600,
    );
  };
  KT.exportJSON = () => JSON.stringify(Object.assign({}, KT.S, { meta: Object.assign({}, KT.S.meta, { phienBan: KT.PHIEN_BAN }) }));
  KT.importJSON = txt => {
    const s = JSON.parse(txt);
    if (!s || !s.journal) throw new Error('File không đúng định dạng sao lưu');
    KT.setState(s);
    KT.scheduleSave();
  };

  /* ---------- hoàn tác (journal) ---------- */
  const undoStack = [];
  const SNAPK = [
    'company',
    'pos',
    'dinhMuc',
    'vdoc',
    'ls',
    'journal',
    'payroll',
    'opening',
    'partners',
    'items',
    'orders',
    'employees',
    'assets',
    'prepaids',
    'hkd',
    'soql',
    'ck08',
    'accounts',
    'legal',
    'filings',
    'closes',
    'archive',
    'lockedUntil',
    'lockedAt',
  ];
  KT.snapState = () => JSON.stringify(SNAPK.reduce((o, k) => ((o[k] = KT.S[k]), o), { _k: SNAPK }));
  /** chạy một thao tác sửa: chụp trước, bỏ bản chụp nếu không đổi gì hoặc thao tác đã tự chụp; gop: nhiều bước con thành một bước hoàn tác */
  let trong = 0;
  KT.motBuoc = (fn, gop) => {
    trong++;
    const v = KT.version,
      s = KT.snapState(),
      n = undoStack.length,
      dau = undoStack[n - 1];
    try {
      return fn();
    } finally {
      trong--;
      if (KT.version !== v && (gop || (undoStack.length === n && undoStack[n - 1] === dau))) {
        if (gop) undoStack.splice(dau === undefined ? 0 : undoStack.lastIndexOf(dau) + 1);
        undoStack.push(s);
        if (undoStack.length > 40) undoStack.shift();
      }
    }
  };
  /** việc đang làm hoặc vừa làm đã có điểm hoàn tác chưa: moc là điểm trên cùng ở lần xét trước */
  KT.mocBuoc = () => undoStack[undoStack.length - 1];
  KT.daChup = moc => trong > 0 || KT.mocBuoc() !== moc;
  KT.snapshot = () => {
    undoStack.push(KT.snapState());
    // giữ tối đa 40 bước; sổ lớn thì ít bước hơn để khỏi đầy bộ nhớ, luôn còn ít nhất 5 bước
    let nang = undoStack.reduce((s, x) => s + x.length, 0);
    while (undoStack.length > 40 || (undoStack.length > 5 && nang > 12e7)) nang -= undoStack.shift().length;
  };
  /** ghi lịch sử thao tác sửa/xóa. keep = true: lưu kèm điểm khôi phục (trạng thái TRƯỚC thao tác), chỉ giữ 5 điểm gần nhất */
  KT.logAct = (what, n, keep) => {
    const L = (KT.S.fixlog = KT.S.fixlog || []);
    const e = { t: new Date().toISOString(), what, n: n || 0 };
    if (keep && undoStack.length) {
      const s = undoStack[undoStack.length - 1];
      if (s.length < 3e6) e.snap = s;
    }
    L.unshift(e);
    let k = 0;
    L.forEach(x => {
      if (x.snap && ++k > 10) delete x.snap;
    });
    if (L.length > 300) L.length = 300;
  };
  KT.canUndo = () => undoStack.length > 0;
  KT.undoCount = () => undoStack.length;
  KT.undo = () => {
    const t = undoStack.pop();
    if (!t) return false;
    const o = JSON.parse(t);
    SNAPK.forEach(k => {
      if (o[k] !== undefined) KT.S[k] = o[k];
      else if (o._k && o._k.includes(k)) delete KT.S[k];
    });
    KT.logAct && KT.logAct('Hoàn tác thao tác trước', 0);
    KT.touch();
    return true;
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
