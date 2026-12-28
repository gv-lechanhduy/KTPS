// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== VĂN BẢN TỪ DANH MỤC (chỉ dựng HTML, không có giao diện) =====
   KT.dmdoc.list(id, opt)            danh sách có đầu mẫu và chữ ký: dt (khách hàng, nhà cung cấp), vt, nv, dh, ts, cp, tl, tk, dk
   KT.dmdoc.doichieu(code, from, to) biên bản đối chiếu công nợ với một đối tượng (hai bên ký xác nhận)
   KT.dmdoc.doichieuAll(tk, from, to) biên bản của mọi đối tượng còn số dư hoặc có phát sinh, mỗi biên bản một trang
   KT.dmdoc.IDS                      các văn bản có thể in, dùng cho Trung tâm in và nút In ở từng danh mục
   Đây là văn bản nội bộ, thương mại: không có mẫu bắt buộc của nhà nước, bố cục theo thông lệ kế toán. */
(function (G) {
  'use strict';
  const KT = G.KT,
    D = KT.d,
    E = KT.esc,
    f = n => KT.f(n, 1),
    S = () => KT.S;
  const M = (KT.dmdoc = {});
  const FONT = "font:13px/1.45 'Times New Roman',serif;color:#000;background:#fff";
  const B = 'border:1px solid #000;padding:3px 6px',
    BC = B + ';text-align:center',
    BR = B + ';text-align:right',
    BB = B + ';font-weight:700;text-align:center;background:#f0f0f0';
  const co = () => S().company;
  const dmy = d => (d ? D.fmt(d) : '');
  const letter = () => {
    const c = co();
    return (
      '<div style="display:flex;justify-content:space-between;gap:16px"><div><b>Đơn vị: ' +
      E(c.name || '.......') +
      '</b><br>Địa chỉ: ' +
      E(c.address || '.......') +
      '<br>MST: ' +
      E(c.mst || '.......') +
      '</div></div>'
    );
  };
  const sign = (...cols) =>
    '<table style="width:100%;margin-top:18px;border-collapse:collapse;text-align:center"><tr>' +
    cols
      .map(
        x =>
          '<td style="vertical-align:top;padding:4px"><b>' +
          x[0] +
          '</b><br><i>' +
          (x[1] || '(Ký, họ tên)') +
          '</i><br><br><br><br>' +
          (x[2] ? E(x[2]) : '') +
          '</td>',
      )
      .join('') +
    '</tr></table>';
  const page = (h, last) => '<div style="' + FONT + ';padding:18px;' + (last ? '' : 'page-break-after:always') + '">' + h + '</div>';
  const title = (t, sub) =>
    '<div style="text-align:center;margin:12px 0 8px"><div style="font-size:16px;font-weight:700">' +
    E(t) +
    '</div>' +
    (sub ? '<div><i>' + sub + '</i></div>' : '') +
    '</div>';
  const today = () => {
    const d = D.today(),
      p = d.split('-');
    return 'Ngày ' + p[2] + ' tháng ' + p[1] + ' năm ' + p[0];
  };
  /** bảng từ cột và dòng: cols = [{t, k|fn, a:'r'|'c'|'', w}] */
  const table = (cols, rows, foot) =>
    '<table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr>' +
    cols.map(c => '<th style="' + BB + (c.w ? ';width:' + c.w + 'px' : '') + '">' + E(c.t) + '</th>').join('') +
    '</tr></thead><tbody>' +
    rows
      .map(
        (r, i) =>
          '<tr>' +
          cols
            .map(c => {
              const v = c.fn ? c.fn(r, i) : r[c.k];
              return '<td style="' + (c.a === 'r' ? BR : c.a === 'c' ? BC : B) + '">' + (c.raw ? v : E(v == null ? '' : v)) + '</td>';
            })
            .join('') +
          '</tr>',
      )
      .join('') +
    (foot || '') +
    '</tbody></table>';
  const num = KT.num;

  /* ---------- danh sách ---------- */
  const TYPE_NAME = {
    KH: 'khách hàng',
    NCC: 'nhà cung cấp',
    KHNCC: 'khách hàng kiêm nhà cung cấp',
    NLD: 'người lao động',
    CSH: 'chủ sở hữu, thành viên góp vốn',
    KHAC: 'đối tượng khác',
  };
  const LISTS = {
    dt: {
      name: 'Danh sách khách hàng, nhà cung cấp',
      mau: 'Danh sách',
      fn: o => {
        const ty = o && o.type && o.type !== 'all' ? o.type : '';
        const rows = S()
          .partners.filter(p => !ty || (p.type || 'KH') === ty)
          .sort((a, b) => (a.type || '').localeCompare(b.type || '') || a.code.localeCompare(b.code));
        const L = KT.compute(),
          asof = (o && o.to) || L.last || D.today();
        const bal = p => {
          let s = 0;
          ['131', '331'].forEach(tk => {
            const m = L.partnerBal(tk, asof);
            s += (tk === '131' ? 1 : -1) * (m.get(p.code) || 0);
          });
          return s;
        };
        return {
          t: 'DANH SÁCH ' + (ty ? (TYPE_NAME[ty] || ty).toUpperCase() : 'KHÁCH HÀNG, NHÀ CUNG CẤP'),
          sub: 'Tại ngày ' + dmy(asof),
          body: table(
            [
              { t: 'STT', fn: (r, i) => i + 1, a: 'c', w: 34 },
              { t: 'Mã', k: 'code', w: 70 },
              { t: 'Tên đối tượng', k: 'name' },
              { t: 'Loại', fn: r => TYPE_NAME[r.type || 'KH'] || r.type },
              { t: 'Mã số thuế', k: 'mst' },
              { t: 'Địa chỉ', k: 'address' },
              { t: 'Người liên hệ', k: 'lienHe' },
              { t: 'Điện thoại', k: 'phone' },
              { t: 'Email', k: 'email' },
              { t: 'Hạn TT (ngày)', k: 'dieuKhoan', a: 'r' },
              { t: 'Số dư phải thu (+) / phải trả (−)', fn: r => f(bal(r)), a: 'r' },
            ],
            rows,
            '<tr><td colspan="10" style="' +
              BB +
              ';text-align:left">CỘNG</td><td style="' +
              BR +
              ';font-weight:700">' +
              f(rows.reduce((s, r) => s + bal(r), 0)) +
              '</td></tr>',
          ),
          n: rows.length,
        };
      },
    },
    vt: {
      name: 'Danh mục vật tư, hàng hóa, thành phẩm',
      mau: 'Danh sách',
      fn: () => {
        KT.compute();
        const items = S().items;
        return {
          t: 'DANH MỤC VẬT TƯ, HÀNG HÓA, THÀNH PHẨM',
          sub: 'Tại ngày ' + dmy(D.today()),
          body: table(
            [
              { t: 'STT', fn: (r, i) => i + 1, a: 'c', w: 34 },
              { t: 'Mã', k: 'code' },
              { t: 'Tên', k: 'name' },
              { t: 'ĐVT', k: 'unit', a: 'c' },
              { t: 'Loại', k: 'loai', a: 'c' },
              { t: 'TK kho', k: 'tk', a: 'c' },
              { t: 'TK doanh thu', k: 'tkDT', a: 'c' },
              { t: 'Thuế GTGT (%)', k: 'thue', a: 'c' },
              { t: 'Giá mua', fn: r => f(r.giaMua), a: 'r' },
              { t: 'Giá bán', fn: r => f(r.giaBan), a: 'r' },
              { t: 'Tồn tối thiểu', fn: r => r.tonMin || '', a: 'r' },
            ],
            items,
          ),
          n: items.length,
        };
      },
    },
    nv: {
      name: 'Danh sách nhân viên',
      mau: 'Danh sách',
      fn: () => {
        const e = S().employees;
        return {
          t: 'DANH SÁCH NHÂN VIÊN',
          sub: 'Tại ngày ' + dmy(D.today()),
          body: table(
            [
              { t: 'STT', fn: (r, i) => i + 1, a: 'c', w: 34 },
              { t: 'Mã', k: 'code' },
              { t: 'Họ và tên', k: 'name' },
              { t: 'Chức danh', k: 'chucDanh' },
              { t: 'CCCD', k: 'cccd' },
              { t: 'MST cá nhân', k: 'mst' },
              { t: 'Số sổ BHXH', k: 'soBHXH' },
              { t: 'Ngày vào', fn: r => dmy(r.vao), a: 'c' },
              { t: 'Ngạch / bậc', fn: r => (r.ngach || '') + (r.bac ? ' / ' + r.bac : ''), a: 'c' },
              { t: 'Lương cơ bản', fn: r => f(r.luongCB), a: 'r' },
              { t: 'Phụ cấp tính BH', fn: r => (r.phuCap ? f(r.phuCap) : ''), a: 'r' },
              { t: 'Ăn trưa', fn: r => (r.anTrua ? f(r.anTrua) : ''), a: 'r' },
              {
                t: 'Phụ cấp, hỗ trợ khác',
                fn: r => {
                  const k = KT.hr.khoanSum(r, (KT.compute().last || D.today()).slice(0, 7));
                  return k.tong ? f(k.tong) + (k.bh ? ' (tính BH ' + f(k.bh) + ')' : '') : '';
                },
                a: 'r',
              },
              { t: 'Người phụ thuộc', fn: r => (r.npt || []).length, a: 'c' },
            ],
            e,
          ),
          n: e.length,
        };
      },
    },
    dh: {
      name: 'Danh mục đơn hàng, công trình, lệnh sản xuất',
      mau: 'Danh sách',
      fn: opt => {
        const all = M.orderStat();
        const pick = (opt && opt.loai) || ((KT.ui && KT.ui.sub && KT.ui.sub.dmfa) || {}).dh || 'all';
        const a = pick === 'all' ? all : all.filter(r => r.t === pick);
        const pn = c => {
          const x = S().partners.find(p => p.code === c);
          return x ? x.name : c || '';
        };
        const T = (rs, k) => rs.reduce((s, r) => s + (r[k] || 0), 0);
        const dm = x => (x ? dmy(x) : '');
        const pct = (x, y) => (y ? (Math.round((x / y) * 1000) / 10).toString().replace('.', ',') + '%' : '');
        const sum = (rs, ks, lead) =>
          '<tr><td colspan="' +
          lead +
          '" style="' +
          BB +
          ';text-align:left">CỘNG (' +
          rs.length +
          ')</td>' +
          ks
            .map(
              k =>
                '<td style="' +
                BR +
                ';font-weight:700">' +
                (k === null ? '' : k === '' ? '' : f(typeof k === 'function' ? k(rs) : T(rs, k))) +
                '</td>',
            )
            .join('') +
          '</tr>';
        const stt = { t: 'STT', fn: (r, i) => i + 1, a: 'c', w: 30 },
          mk = [
            { t: 'Mã', fn: r => r.o.code },
            { t: 'Tên', fn: r => r.o.name },
          ];
        const sec = (t, rs, cols, foot) =>
          rs.length ? '<div style="margin:10px 0 4px;font-weight:700">' + t + ' (' + rs.length + ')</div>' + table(cols, rs, foot) : '';
        const tx = { t: 'Trạng thái', fn: r => r.tt };
        const SX = rs =>
          sec(
            'I. LỆNH SẢN XUẤT (giá thành thành phẩm)',
            rs,
            [
              stt,
              ...mk,
              { t: 'Thành phẩm', fn: r => r.o.tp || '' },
              { t: 'SL kế hoạch', fn: r => (r.o.slKH ? f(r.o.slKH) : ''), a: 'r' },
              { t: 'Ngày bắt đầu', fn: r => dm(r.o.bd), a: 'c' },
              { t: 'Dự kiến hoàn thành', fn: r => dm(r.o.dk), a: 'c' },
              { t: 'Ngày nhập kho', fn: r => dm(r.ngNhap), a: 'c' },
              { t: 'SL nhập kho', fn: r => (r.slNhap ? f(r.slNhap) : ''), a: 'r' },
              { t: 'NVL trực tiếp (621)', fn: r => f(r.c621), a: 'r' },
              { t: 'Nhân công TT (622)', fn: r => f(r.c622), a: 'r' },
              { t: 'SX chung (627)', fn: r => f(r.c627), a: 'r' },
              { t: 'Tổng chi phí tập hợp', fn: r => f(r.cost), a: 'r' },
              { t: 'Giá thành nhập kho', fn: r => f(r.tp), a: 'r' },
              { t: 'Giá thành đơn vị', fn: r => (r.slNhap ? f(r.tp / r.slNhap) : ''), a: 'r' },
              { t: 'Dở dang cuối kỳ', fn: r => f(r.wip), a: 'r' },
              tx,
            ],
            sum(rs, ['', '', '', '', '', 'slNhap', 'c621', 'c622', 'c627', 'cost', 'tp', '', 'wip', ''], 3),
          );
        const BHs = rs =>
          sec(
            'II. ĐƠN HÀNG BÁN HÀNG',
            rs,
            [
              stt,
              ...mk,
              { t: 'Khách hàng', fn: r => pn(r.o.kh) || 'Nhiều khách hàng' },
              { t: 'Ngày bán đầu', fn: r => dm(r.ngDau), a: 'c' },
              { t: 'Ngày bán gần nhất', fn: r => dm(r.ngCuoi), a: 'c' },
              { t: 'Số hóa đơn', fn: r => (r.nHD ? f(r.nHD) : ''), a: 'r' },
              { t: 'SL bán', fn: r => (r.slBan ? f(r.slBan) : ''), a: 'r' },
              { t: 'Doanh thu', fn: r => f(r.rev), a: 'r' },
              { t: 'Giá vốn', fn: r => f(r.gv), a: 'r' },
              { t: 'Lãi gộp', fn: r => f(r.lai), a: 'r' },
              { t: 'Tỷ suất', fn: r => pct(r.lai, r.rev), a: 'r' },
              tx,
            ],
            sum(rs, ['', '', '', 'nHD', 'slBan', 'rev', 'gv', 'lai', '', ''], 3),
          );
        const DVs = (rs, xd) =>
          sec(
            xd ? 'IV. CÔNG TRÌNH, HỢP ĐỒNG THI CÔNG' : 'III. DỊCH VỤ THEO HỢP ĐỒNG',
            rs,
            [
              stt,
              ...mk,
              { t: 'Khách hàng', fn: r => pn(r.o.kh) },
              { t: 'Số hợp đồng', fn: r => r.o.hd || '' },
              { t: 'Ngày bắt đầu', fn: r => dm(r.o.bd), a: 'c' },
              { t: 'Dự kiến hoàn thành', fn: r => dm(r.o.dk), a: 'c' },
              { t: xd ? 'Ngày nghiệm thu' : 'Ngày hoàn thành', fn: r => dm(r.o.ht), a: 'c' },
              { t: 'Giá trị hợp đồng', fn: r => f(r.o.gtHD), a: 'r' },
              { t: 'Doanh thu đã ghi nhận', fn: r => f(r.rev), a: 'r' },
              { t: 'Tỷ lệ ghi nhận', fn: r => pct(r.rev, num(r.o.gtHD)), a: 'r' },
              { t: 'Chi phí tập hợp (154)', fn: r => f(r.cost), a: 'r' },
              { t: 'Giá vốn kết chuyển', fn: r => f(r.gv), a: 'r' },
              { t: 'Dở dang cuối kỳ', fn: r => f(r.wip), a: 'r' },
              { t: 'Lãi gộp', fn: r => f(r.lai), a: 'r' },
              tx,
            ],
            sum(rs, ['', '', '', '', '', rs => rs.reduce((s, r) => s + num(r.o.gtHD), 0), 'rev', '', 'cost', 'gv', 'wip', 'lai', ''], 3),
          );
        const R = r => r.t,
          g = k => a.filter(r => R(r) === k);
        const body =
          pick === 'all'
            ? SX(g('SX')) +
              BHs(g('BH')) +
              DVs(g('DV'), false) +
              DVs(g('XD'), true) +
              '<div style="margin:10px 0 0;font-size:12px"><b>Tổng hợp:</b> doanh thu ' +
              f(T(a, 'rev')) +
              ' · giá vốn đã kết chuyển ' +
              f(T(a, 'gv')) +
              ' · lãi gộp ' +
              f(T(a, 'lai')) +
              ' · chi phí dở dang ' +
              f(T(a, 'wip')) +
              '</div>'
            : pick === 'SX'
              ? SX(a)
              : pick === 'BH'
                ? BHs(a)
                : DVs(a, pick === 'XD');
        return {
          t: 'DANH MỤC ĐƠN HÀNG, CÔNG TRÌNH, LỆNH SẢN XUẤT' + (pick === 'all' ? '' : ' – ' + LOAI_DH[pick].toUpperCase()),
          sub: 'Tình hình thực hiện đến ngày ' + dmy(KT.compute().last || D.today()),
          body,
          n: a.length,
        };
      },
    },
    ts: {
      name: 'Danh mục tài sản cố định và bảng tính khấu hao',
      mau: 'Danh sách',
      fn: () => {
        const a = S().assets;
        return {
          t: 'DANH MỤC TÀI SẢN CỐ ĐỊNH',
          sub: 'Tại ngày ' + dmy(D.today()),
          body: table(
            [
              { t: 'STT', fn: (r, i) => i + 1, a: 'c', w: 34 },
              { t: 'Mã', k: 'code' },
              { t: 'Tên tài sản', k: 'name' },
              { t: 'Nhóm (TK)', k: 'nhom', a: 'c' },
              { t: 'Ngày bắt đầu', fn: r => dmy(r.batDau), a: 'c' },
              { t: 'Nguyên giá', fn: r => f(r.nguyenGia), a: 'r' },
              { t: 'Số tháng KH', k: 'thang', a: 'r' },
              { t: 'KH mỗi tháng', fn: r => f(num(r.thang) ? num(r.nguyenGia) / num(r.thang) : 0), a: 'r' },
              { t: 'TK chi phí', k: 'tkChiPhi', a: 'c' },
            ],
            a,
          ),
          n: a.length,
        };
      },
    },
    cp: {
      name: 'Bảng phân bổ chi phí trả trước (TK 242)',
      mau: 'Danh sách',
      fn: () => {
        const a = S().prepaids;
        return {
          t: 'BẢNG PHÂN BỔ CHI PHÍ TRẢ TRƯỚC (TK 242)',
          sub: 'Tại ngày ' + dmy(D.today()),
          body: table(
            [
              { t: 'STT', fn: (r, i) => i + 1, a: 'c', w: 34 },
              { t: 'Mã', k: 'code' },
              { t: 'Nội dung', k: 'name' },
              { t: 'Bắt đầu phân bổ', fn: r => dmy(r.tu), a: 'c' },
              { t: 'Giá trị', fn: r => f(r.gia), a: 'r' },
              { t: 'Số tháng', k: 'thang', a: 'r' },
              { t: 'Mỗi tháng', fn: r => f(num(r.thang) ? num(r.gia) / num(r.thang) : 0), a: 'r' },
              { t: 'TK chi phí', k: 'tkChiPhi', a: 'c' },
            ],
            a,
          ),
          n: a.length,
        };
      },
    },
    tl: {
      name: 'Thang lương',
      mau: 'Điều 93 BLLĐ',
      fn: () => {
        const a = S().payScale,
          lv = Math.max(8, ...a.map(g => (g.h || []).length));
        const hd = [
          { t: 'Mã', k: 'code' },
          { t: 'Ngạch, chức danh', k: 'name' },
          { t: 'Mức lương bậc 1', fn: g => f(g.min), a: 'r' },
        ];
        for (let i = 0; i < lv; i++)
          hd.push({
            t: 'Bậc ' + (i + 1) + ' (hệ số / mức)',
            fn: g => {
              const h = (g.h || [])[i];
              return h === '' || h == null ? '' : h + ' / ' + f(KT.scaleAmt(g, i + 1));
            },
            a: 'r',
          });
        return {
          t: 'THANG LƯƠNG',
          sub: 'Xây dựng theo Điều 93 Bộ luật Lao động 2019 và Nghị định 145/2020/NĐ-CP',
          body: table(hd, a),
          n: a.length,
        };
      },
    },
    tk: {
      name: 'Hệ thống tài khoản kế toán',
      mau: 'Danh sách',
      fn: () => {
        const a = S().accounts;
        return {
          t: 'HỆ THỐNG TÀI KHOẢN KẾ TOÁN ĐANG SỬ DỤNG',
          sub: 'Theo Thông tư 99/2025/TT-BTC',
          body: table(
            [
              { t: 'Số hiệu', k: 'code', w: 70 },
              { t: 'Tên tài khoản', k: 'name' },
              { t: 'Loại', k: 'type', a: 'c' },
            ],
            a,
          ),
          n: a.length,
        };
      },
    },
    dk: {
      name: 'Bảng số dư đầu kỳ',
      mau: 'Biên bản',
      fn: () => {
        const a = S().opening.filter(o => num(o.no) || num(o.co));
        let n = 0,
          c = 0;
        a.forEach(o => {
          n += num(o.no);
          c += num(o.co);
        });
        const foot =
          '<tr><td colspan="4" style="' +
          BB +
          '">CỘNG</td><td style="' +
          BR +
          ';font-weight:700">' +
          f(n) +
          '</td><td style="' +
          BR +
          ';font-weight:700">' +
          f(c) +
          '</td></tr>';
        return {
          t: 'BẢNG SỐ DƯ ĐẦU KỲ CÁC TÀI KHOẢN',
          sub:
            'Số liệu chuyển sang kỳ đầu tiên của phần mềm' +
            (Math.abs(n - c) > 1 ? ' – <b style="color:#b00">chưa cân: lệch ' + f(Math.abs(n - c)) + '</b>' : ''),
          body: table(
            [
              { t: 'STT', fn: (r, i) => i + 1, a: 'c', w: 34 },
              { t: 'Tài khoản', k: 'tk', a: 'c' },
              { t: 'Tên tài khoản', fn: r => (KT.acc.name && KT.acc.name(r.tk)) || '' },
              { t: 'Đối tượng / hàng hóa', fn: r => [r.dt, r.vt].filter(Boolean).join(' ') },
              { t: 'Dư Nợ', fn: r => (num(r.no) ? f(r.no) : ''), a: 'r' },
              { t: 'Dư Có', fn: r => (num(r.co) ? f(r.co) : ''), a: 'r' },
            ],
            a,
            foot,
          ),
          n: a.length,
        };
      },
    },
  };

  /** tình hình thực hiện từng đơn hàng, công trình, lệnh sản xuất đến ngày `to`: doanh thu, chi phí tập hợp, nhập kho, giá vốn, dở dang, trạng thái */
  const LOAI_DH = { SX: 'Sản xuất', BH: 'Bán hàng', DV: 'Dịch vụ', XD: 'Công trình' };
  M.LOAI_DH = LOAI_DH;
  M.orderStat = to => {
    const L = KT.compute();
    to = to || L.last || D.today();
    const st = new Map(
      S().orders.map(o => [
        o.code,
        {
          o,
          rev: 0,
          cost: 0,
          gv: 0,
          tp: 0,
          out: 0,
          c621: 0,
          c622: 0,
          c627: 0,
          ck: 0,
          slNhap: 0,
          slBan: 0,
          ngNhap: '',
          ngDau: '',
          ngCuoi: '',
          hds: new Set(),
          nHD: 0,
        },
      ]),
    );
    L.lines.forEach(l => {
      if (!l.dh || l.date > to) return;
      const x = st.get(l.dh);
      if (!x) return;
      const no = String(l.no),
        co = String(l.co);
      if (/^511/.test(co) && !l.close) {
        x.rev += l.amt;
        x.slBan += l.sl || 0;
        if (l.hd) x.hds.add(l.hd);
        if (!x.ngDau || l.date < x.ngDau) x.ngDau = l.date;
        if (l.date > x.ngCuoi) x.ngCuoi = l.date;
      }
      if (/^521/.test(no)) x.rev -= l.amt;
      if (no.startsWith('154')) {
        x.cost += l.amt;
        if (co.startsWith('621')) x.c621 += l.amt;
        else if (co.startsWith('622')) x.c622 += l.amt;
        else if (co.startsWith('627')) x.c627 += l.amt;
        else x.ck += l.amt;
      }
      if (co.startsWith('154')) {
        x.out += l.amt;
        if (/^155/.test(no)) {
          x.tp += l.amt;
          x.slNhap += l.sl || 0;
          if (l.date > x.ngNhap) x.ngNhap = l.date;
        }
      }
      if (/^632/.test(no) && !l.close) x.gv += l.amt;
    });
    return [...st.values()].map(x => {
      const o = x.o,
        t = o.loai || 'SX',
        wip = x.cost - x.out,
        ht = o.ht ? D.parse(o.ht) : '';
      x.nHD = x.hds.size;
      const tt =
        t === 'SX'
          ? x.cost === 0
            ? 'Chưa phát sinh chi phí'
            : x.tp > 0 && wip < 1
              ? 'Đã nhập kho thành phẩm'
              : x.tp > 0 && ht && ht <= to
                ? 'Đã nhập kho thành phẩm (còn ' + f(wip) + ' chi phí kết chuyển sau ngày nhập kho, chưa vào giá thành)'
                : x.tp > 0
                  ? 'Hoàn thành một phần'
                  : 'Đang sản xuất (dở dang)'
          : t === 'BH'
            ? x.rev
              ? 'Đã bán hàng'
              : 'Chưa phát sinh'
            : ht && ht <= to
              ? t === 'XD'
                ? 'Đã nghiệm thu'
                : 'Đã hoàn thành'
              : x.rev && x.gv && wip < 1
                ? 'Đã ghi doanh thu, giá vốn'
                : x.cost || x.rev
                  ? 'Đang thực hiện (dở dang)'
                  : 'Chưa phát sinh';
      return Object.assign(x, { wip, tt, lai: x.rev - x.gv, t });
    });
  };
  /** bảng tổng hợp công nợ phải thu, phải trả theo kỳ: bản in và Excel */
  M.congNo = (p, type) => {
    const L = KT.compute(),
      d0 = D.addDays(p.from, -1),
      pr = S().partners.filter(x => !type || type === 'all' || x.type === type);
    const R = pr
      .map(x => {
        const m1 = L.mov('131', p.from, p.to, { dt: x.code, noClose: true }),
          m2 = L.mov('331', p.from, p.to, { dt: x.code, noClose: true });
        return {
          x,
          a0: L.bal('131', d0, { dt: x.code }),
          an: m1.n,
          ac: m1.c,
          a1: L.bal('131', p.to, { dt: x.code }),
          b0: -L.bal('331', d0, { dt: x.code }),
          bn: m2.n,
          bc: m2.c,
          b1: -L.bal('331', p.to, { dt: x.code }),
        };
      })
      .filter(r => ['a0', 'an', 'ac', 'a1', 'b0', 'bn', 'bc', 'b1'].some(k => Math.round(r[k])));
    const T = k => R.reduce((s, r) => s + r[k], 0);
    const ks = ['a0', 'an', 'ac', 'a1', 'b0', 'bn', 'bc', 'b1'];
    const foot =
      '<tr><td colspan="4" style="' +
      BB +
      ';text-align:left">CỘNG (' +
      R.length +
      ' đối tượng)</td>' +
      ks.map(k => '<td style="' + BR + ';font-weight:700">' + f(T(k)) + '</td>').join('') +
      '</tr>';
    const head =
      '<thead><tr>' +
      ['STT', 'Mã', 'Tên đối tượng', 'Mã số thuế'].map(t => '<th rowspan="2" style="' + BB + '">' + t + '</th>').join('') +
      '<th colspan="4" style="' +
      BB +
      '">Phải thu khách hàng (TK 131)</th><th colspan="4" style="' +
      BB +
      '">Phải trả người bán (TK 331)</th></tr><tr>' +
      ['Đầu kỳ', 'Phát sinh Nợ', 'Phát sinh Có', 'Cuối kỳ', 'Đầu kỳ', 'Phát sinh Nợ', 'Phát sinh Có', 'Cuối kỳ']
        .map(t => '<th style="' + BB + '">' + t + '</th>')
        .join('') +
      '</tr></thead>';
    const body = R.map(
      (r, i) =>
        '<tr><td style="' +
        BC +
        '">' +
        (i + 1) +
        '</td><td style="' +
        B +
        '">' +
        E(r.x.code) +
        '</td><td style="' +
        B +
        '">' +
        E(r.x.name) +
        '</td><td style="' +
        B +
        '">' +
        E(r.x.mst || '') +
        '</td>' +
        ks.map(k => '<td style="' + BR + '">' + f(r[k]) + '</td>').join('') +
        '</tr>',
    ).join('');
    return page(
      letter() +
        title('BẢNG TỔNG HỢP CÔNG NỢ PHẢI THU, PHẢI TRẢ', 'Từ ngày ' + dmy(p.from) + ' đến ngày ' + dmy(p.to)) +
        (R.length
          ? '<table style="width:100%;border-collapse:collapse;font-size:12px">' + head + '<tbody>' + body + foot + '</tbody></table>'
          : '<p style="text-align:center"><i>Không có số dư và phát sinh công nợ trong kỳ.</i></p>') +
        '<p style="margin:6px 0 0;font-size:12px"><i>Số dư phải thu: dư Nợ TK 131 (số âm là khách trả trước). Số dư phải trả: dư Có TK 331 (số âm là đã trả trước nhà cung cấp). Số liệu lấy từ sổ chi tiết công nợ.</i></p><div style="text-align:right;margin-top:8px"><i>' +
        today() +
        '</i></div>' +
        sign(['Người lập biểu'], ['Kế toán trưởng', '', co().ktt], ['Người đại diện theo pháp luật', '(Ký, đóng dấu)', co().giamDoc]),
      true,
    );
  };
  M.IDS = Object.keys(LISTS).map(k => ({ id: k, name: LISTS[k].name, mau: LISTS[k].mau }));
  M.list = (id, opt) => {
    const d = LISTS[id];
    if (!d) return '';
    const r = d.fn(opt || {});
    return page(
      letter() +
        title(r.t, r.sub) +
        (r.n ? r.body : '<p style="text-align:center"><i>Chưa có dữ liệu.</i></p>') +
        '<p style="margin:6px 0 0">Tổng số: <b>' +
        r.n +
        '</b> mục.</p>' +
        '<div style="text-align:right;margin-top:8px"><i>' +
        today() +
        '</i></div>' +
        sign(['Người lập biểu'], ['Kế toán trưởng', '', co().ktt], ['Người đại diện theo pháp luật', '(Ký, đóng dấu)', co().giamDoc]),
      true,
    );
  };
  M.rowCount = id => {
    try {
      return LISTS[id].fn({}).n;
    } catch (e) {
      return 0;
    }
  };

  /* ---------- đối chiếu công nợ ---------- */
  const one = (code, tk, from, to) => {
    const L = KT.compute(),
      pt = L.pm.get(code) || S().partners.find(p => p.code === code) || { code, name: code };
    const c = co(),
      ar = tk === '131';
    const op = L.partnerBal(tk, D.addDays(from, -1)).get(code) || 0,
      cl = L.partnerBal(tk, to).get(code) || 0;
    const ev = (L.byAcc.get(tk) || [])
      .filter(e => (e.p || '') === code && e.l.date >= from && e.l.date <= to)
      .sort((a, b) => (a.l.date < b.l.date ? -1 : a.l.date > b.l.date ? 1 : 0));
    let run = op,
      tn = 0,
      tc = 0; // dư dương: bên Nợ (131: khách còn nợ; 331: ta trả thừa)
    const rows = ev.map(e => {
      const nn = e.s === 'N' ? e.l.amt : 0,
        cc = e.s === 'C' ? e.l.amt : 0;
      tn += nn;
      tc += cc;
      run += nn - cc;
      return { d: e.l.date, ct: e.l.ct, hd: [e.l.hd, e.l.kh].filter(Boolean).join(' / '), dg: e.l.dg, n: nn, c: cc, r: run };
    });
    const sd = v => (v === 0 ? '0' : f(Math.abs(v)) + (v > 0 ? ' (Nợ)' : ' (Có)'));
    const kq =
      Math.abs(cl) < 1
        ? 'Hai bên không còn công nợ.'
        : ar
          ? cl > 0
            ? 'Tại ngày ' + dmy(to) + ', Bên B còn phải trả Bên A: <b>' + f(cl) + ' đồng</b>.'
            : 'Tại ngày ' + dmy(to) + ', Bên A còn phải trả Bên B (khách trả trước): <b>' + f(-cl) + ' đồng</b>.'
          : cl < 0
            ? 'Tại ngày ' + dmy(to) + ', Bên A còn phải trả Bên B: <b>' + f(-cl) + ' đồng</b>.'
            : 'Tại ngày ' + dmy(to) + ', Bên B còn phải trả Bên A (đã trả trước, chưa nhận hàng): <b>' + f(cl) + ' đồng</b>.';
    const head =
      '<table style="width:100%;border-collapse:collapse;margin:4px 0"><tr><td style="width:50%;vertical-align:top"><b>BÊN A: ' +
      E(c.name || '') +
      '</b><br>Địa chỉ: ' +
      E(c.address || '') +
      '<br>Mã số thuế: ' +
      E(c.mst || '') +
      '<br>Đại diện: ' +
      E(c.giamDoc || '') +
      '</td><td style="vertical-align:top"><b>BÊN B: ' +
      E(pt.name || code) +
      '</b> (' +
      E(code) +
      ')<br>Địa chỉ: ' +
      E(pt.address || '') +
      '<br>Mã số thuế: ' +
      E(pt.mst || '') +
      '<br>Đại diện: ' +
      E(pt.lienHe || '') +
      '</td></tr></table>';
    const tbl = table(
      [
        { t: 'STT', fn: (r, i) => i + 1, a: 'c', w: 34 },
        { t: 'Ngày', fn: r => dmy(r.d), a: 'c' },
        { t: 'Chứng từ', k: 'ct' },
        { t: 'Hóa đơn (số / ký hiệu)', k: 'hd' },
        { t: 'Nội dung', k: 'dg' },
        { t: ar ? 'Tăng phải thu' : 'Giảm phải trả', fn: r => (r.n ? f(r.n) : ''), a: 'r' },
        { t: ar ? 'Giảm phải thu' : 'Tăng phải trả', fn: r => (r.c ? f(r.c) : ''), a: 'r' },
        { t: 'Số dư', fn: r => sd(r.r), a: 'r' },
      ],
      rows,
      '<tr><td colspan="5" style="' +
        BB +
        '">CỘNG PHÁT SINH</td><td style="' +
        BR +
        ';font-weight:700">' +
        f(tn) +
        '</td><td style="' +
        BR +
        ';font-weight:700">' +
        f(tc) +
        '</td><td style="' +
        BR +
        '"></td></tr>',
    );
    return {
      name: pt.name || code,
      tk,
      op,
      cl,
      n: rows.length,
      html:
        letter() +
        '<div style="text-align:right"><i>Cộng hòa xã hội chủ nghĩa Việt Nam – Độc lập – Tự do – Hạnh phúc</i></div>' +
        title(
          'BIÊN BẢN ĐỐI CHIẾU CÔNG NỢ',
          'Từ ngày ' +
            dmy(from) +
            ' đến ngày ' +
            dmy(to) +
            ' · Tài khoản ' +
            tk +
            ' (' +
            (ar ? 'phải thu khách hàng' : 'phải trả người bán') +
            ')',
        ) +
        head +
        '<p style="margin:8px 0 4px">Căn cứ hợp đồng, hóa đơn và chứng từ thanh toán giữa hai bên, hai bên cùng đối chiếu công nợ như sau (đơn vị tính: đồng):</p>' +
        '<p style="margin:2px 0"><b>1. Số dư đầu kỳ ngày ' +
        dmy(D.addDays(from, -1)) +
        ':</b> ' +
        sd(op) +
        '</p><p style="margin:2px 0"><b>2. Phát sinh trong kỳ:</b></p>' +
        (rows.length ? tbl : '<p style="margin:2px 0"><i>Không có phát sinh trong kỳ.</i></p>') +
        '<p style="margin:6px 0 2px"><b>3. Số dư cuối kỳ ngày ' +
        dmy(to) +
        ':</b> ' +
        sd(cl) +
        ' – ' +
        kq +
        (Math.abs(cl) >= 1 ? '<br>Bằng chữ: <i>' + KT.docTien(Math.abs(cl)) + '</i>' : '') +
        '</p>' +
        '<p style="margin:6px 0">Hai bên thống nhất số liệu trên. Nếu có chênh lệch, Bên B ghi rõ số liệu và nguyên nhân vào phần ý kiến dưới đây và gửi lại Bên A trong vòng 05 ngày làm việc kể từ ngày nhận biên bản; quá thời hạn trên, số liệu của Bên A được xem là đã được Bên B xác nhận.</p>' +
        '<p style="margin:2px 0">Ý kiến của Bên B: ...........................................................................................................................................</p>' +
        '<div style="text-align:right;margin-top:6px"><i>' +
        today() +
        '</i></div><table style="width:100%;margin-top:10px;border-collapse:collapse;text-align:center"><tr><td style="width:50%;vertical-align:top"><b>ĐẠI DIỆN BÊN A</b><br><i>(Ký, đóng dấu)</i><br><br><br><br>' +
        E(c.giamDoc || '') +
        '</td><td style="vertical-align:top"><b>ĐẠI DIỆN BÊN B</b><br><i>(Ký, đóng dấu)</i><br><br><br><br></td></tr></table>',
    };
  };
  /** các tài khoản công nợ mà đối tượng có số dư hoặc phát sinh trong kỳ */
  const tkOf = (code, from, to) => {
    const L = KT.compute();
    return ['131', '331'].filter(
      tk =>
        L.partnerBal(tk, D.addDays(from, -1)).get(code) ||
        L.partnerBal(tk, to).get(code) ||
        (L.byAcc.get(tk) || []).some(e => (e.p || '') === code && e.l.date >= from && e.l.date <= to),
    );
  };

  /** sổ chi tiết công nợ một đối tượng để xem ngay trên màn hình: dòng thiếu ngày / số chứng từ được đánh dấu */
  M.ledger = (code, tk, from, to) => {
    const L = KT.compute();
    const op = L.partnerBal(tk, D.addDays(from, -1)).get(code) || 0,
      cl = L.partnerBal(tk, to).get(code) || 0;
    const ev = (L.byAcc.get(tk) || [])
      .filter(e => (e.p || '') === code && e.l.date >= from && e.l.date <= to)
      .sort((a, b) => (a.l.date < b.l.date ? -1 : a.l.date > b.l.date ? 1 : 0));
    let run = op,
      tn = 0,
      tc = 0;
    const rows = ev.map(e => {
      const nn = e.s === 'N' ? e.l.amt : 0,
        cc = e.s === 'C' ? e.l.amt : 0;
      tn += nn;
      tc += cc;
      run += nn - cc;
      return {
        id: e.l.id,
        d: e.l.date,
        ct: e.l.ct || '',
        hd: [e.l.hd, e.l.kh].filter(Boolean).join(' / '),
        dg: e.l.dg || '',
        n: nn,
        c: cc,
        r: run,
        miss: [!e.l.date ? 'ngày' : '', !e.l.ct ? 'số CT' : ''].filter(Boolean),
      };
    });
    return { code, tk, op, cl, tn, tc, rows, bad: rows.filter(r => r.miss.length).length };
  };
  M.tkOf = tkOf;
  M.doichieu = (code, from, to, tkOnly) => {
    const tks = tkOnly ? [tkOnly] : tkOf(code, from, to);
    if (!tks.length)
      return page(
        letter() +
          title('BIÊN BẢN ĐỐI CHIẾU CÔNG NỢ') +
          '<p style="text-align:center"><i>Đối tượng ' +
          E(code) +
          ' không có số dư và không có phát sinh công nợ (TK 131, 331) trong kỳ.</i></p>',
        true,
      );
    return tks.map((tk, i) => page(one(code, tk, from, to).html, i === tks.length - 1)).join('');
  };
  M.doichieuAll = (tk, from, to) => {
    const L = KT.compute();
    const codes = new Set();
    L.partnerBal(tk, D.addDays(from, -1)).forEach((v, k) => v && k && codes.add(k));
    L.partnerBal(tk, to).forEach((v, k) => v && k && codes.add(k));
    (L.byAcc.get(tk) || []).forEach(e => {
      if (e.p && e.l.date >= from && e.l.date <= to) codes.add(e.p);
    });
    const a = [...codes].sort();
    return a.length ? a.map((k, i) => page(one(k, tk, from, to).html, i === a.length - 1)).join('') : '';
  };
  M.doichieuCodes = (tk, from, to) => {
    const L = KT.compute(),
      s = new Set();
    L.partnerBal(tk, D.addDays(from, -1)).forEach((v, k) => v && k && s.add(k));
    L.partnerBal(tk, to).forEach((v, k) => v && k && s.add(k));
    (L.byAcc.get(tk) || []).forEach(e => {
      if (e.p && e.l.date >= from && e.l.date <= to) s.add(e.p);
    });
    return [...s].sort();
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
