// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== GIAO DIỆN: chứng từ lương, thưởng, bảo hiểm (in và xuất Excel) + rà soát hồ sơ nhân sự ===== */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    E = KT.esc,
    S = () => KT.S,
    H = KT.hr,
    F = KT.f;
  const ym0 = () => UI.P().to.slice(0, 7);
  const TH = 'border:1px solid #000;padding:3px 5px',
    TD = 'border:1px solid #000;padding:3px 5px',
    TR = TD + ';text-align:right';
  const co = () => S().company;
  const head = (code, name) =>
    '<div style="display:flex;justify-content:space-between;gap:16px"><div><b>' +
    E(co().name || 'Tên đơn vị') +
    '</b><br>' +
    E(co().address || '') +
    (co().mst ? '<br>MST: ' + E(co().mst) : '') +
    '</div><div style="text-align:center">' +
    (code ? '<b>Mẫu số ' + code + '</b><br>' : '') +
    '<i>(Mẫu tham khảo, đơn vị được tự thiết kế theo Luật Kế toán)</i></div></div>';
  const ttl = (t, ym, extra) =>
    '<div style="text-align:center;margin:12px 0"><h2 style="font-size:19px;margin:0">' +
    t +
    '</h2><i>Tháng ' +
    ym.slice(5) +
    ' năm ' +
    ym.slice(0, 4) +
    '</i>' +
    (extra ? '<br>' + extra : '') +
    '</div>';
  const sig = a =>
    '<div style="display:flex;justify-content:space-around;text-align:center;margin-top:16px">' +
    a.map(x => '<div><b>' + x[0] + '</b><br><i>(Ký, họ tên)</i><br><br><br>' + E(x[1] || '') + '</div>').join('') +
    '</div>';
  const wrap = h => '<div style="font:13px/1.45 \'Times New Roman\',serif;color:#000;background:#fff;padding:14px">' + h + '</div>';
  const tbl = (cols, rows, foot, o) => {
    o = o || {};
    const fs = o.fs ? 'font-size:' + o.fs + ';' : '',
      cell = (v, b) =>
        '<td style="' +
        (typeof v === 'number' ? TR : TD) +
        (b ? ';font-weight:700' : '') +
        '">' +
        (typeof v === 'number' ? F(v) : E(v)) +
        '</td>';
    return (
      '<table style="width:100%;border-collapse:collapse;margin-top:6px;' +
      fs +
      '">' +
      (o.head || '<tr>' + cols.map(c => '<th style="' + TH + '">' + c + '</th>').join('') + '</tr>') +
      rows
        .map(r =>
          r._g
            ? '<tr><td colspan="' + cols.length + '" style="' + TD + ';background:#eee;font-weight:700">' + E(r._g) + '</td></tr>'
            : r._s
              ? '<tr>' + r._s.map(v => cell(v, 1)).join('') + '</tr>'
              : '<tr>' + r.map(v => cell(v)).join('') + '</tr>',
        )
        .join('') +
      (foot ? '<tr>' + foot.map(v => cell(v, 1)).join('') + '</tr>' : '') +
      '</table>'
    );
  };
  const sum = (rows, i) => rows.reduce((s, r) => s + (Array.isArray(r) ? r[i] || 0 : 0), 0);

  /** bảng lương để in: người có hồ sơ lấy từ bảng lương, người chưa có hồ sơ dựng từ bút toán trong sổ */
  const luong = ym => KT.lg.bang(ym);
  /** số chưa biết thì để trống cho người lập điền, không in số 0 */
  const biet = (x, v) => (x.nguon === 'tra' ? '' : v),
    pt = x => (x * 100).toFixed(1).replace('.', ',').replace(/,0$/, '') + '%';
  /** cột của bảng lương: [nhóm, tiêu đề, giá trị, 1 = luôn hiện, 1 = cộng được]. Cột không có số nào thì tự ẩn để bảng vừa khổ giấy ngang */
  const COT_LUONG = (std, lg) => {
    const B = lg.bh.nld,
      kh = (c, bh) => c.khoan.filter(q => !!q.bh === bh).reduce((t, q) => t + q.amt, 0),
      n = KT.num;
    return [
      ['', 'STT', (x, i) => i, 1],
      ['', 'Họ và tên', x => x.e.name, 1],
      ['', 'Chức danh', x => x.e.chucDanh || '', 1],
      ['', 'Bộ phận', x => x.e.boPhan || ''],
      ['', 'Lương hợp đồng', x => biet(x, n(x.e.luongCB)), 1, 1],
      ['', 'Ngày công', x => (x.c.cong == null ? '' : x.c.cong + '/' + std), 1],
      ['THU NHẬP', 'Lương theo ngày công', x => biet(x, x.c.luongCB), 1, 1],
      ['THU NHẬP', 'Phụ cấp tính BH', x => x.c.phuCapLuong + kh(x.c, true), 0, 1],
      ['THU NHẬP', 'Phụ cấp, hỗ trợ khác', x => x.c.anTrua + x.c.phuCapKhac + kh(x.c, false), 0, 1],
      ['THU NHẬP', 'Thưởng', x => x.c.thuong, 0, 1],
      ['THU NHẬP', 'Làm thêm giờ', x => x.c.ot, 0, 1],
      ['THU NHẬP', 'Thu nhập khác', x => n(x.rec.thuNhapKhac) + x.c.mienKhac + n(x.c.chenh), 0, 1],
      ['THU NHẬP', 'Tổng thu nhập', x => biet(x, x.c.tong), 1, 1],
      ['BẢO HIỂM TRỪ LƯƠNG', 'Lương đóng BH', x => x.c.baseBH, 0, 1],
      ['BẢO HIỂM TRỪ LƯƠNG', 'BHXH ' + pt(B.bhxh), x => x.c.nld.bhxh, 0, 1],
      ['BẢO HIỂM TRỪ LƯƠNG', 'BHYT ' + pt(B.bhyt), x => x.c.nld.bhyt, 0, 1],
      ['BẢO HIỂM TRỪ LƯƠNG', 'BHTN ' + pt(B.bhtn), x => x.c.nld.bhtn, 0, 1],
      ['BẢO HIỂM TRỪ LƯƠNG', 'Cộng BH', x => biet(x, x.c.bhNLD), 1, 1],
      ['THUẾ THU NHẬP CÁ NHÂN', 'Thu nhập miễn thuế', x => x.c.mienThue, 0, 1],
      ['THUẾ THU NHẬP CÁ NHÂN', 'Thu nhập chịu thuế', x => biet(x, x.c.tnct), 1, 1],
      ['THUẾ THU NHẬP CÁ NHÂN', 'Giảm trừ bản thân', x => biet(x, x.c.giamTruGC ? lg.gt.ban : 0), 1, 1],
      ['THUẾ THU NHẬP CÁ NHÂN', 'Giảm trừ người phụ thuộc', x => x.c.giamTruGC - lg.gt.ban, 0, 1],
      ['THUẾ THU NHẬP CÁ NHÂN', 'BH tự nguyện được trừ', x => x.c.bhTN, 0, 1],
      ['THUẾ THU NHẬP CÁ NHÂN', 'Thu nhập tính thuế', x => x.c.tntt, 0, 1],
      ['THUẾ THU NHẬP CÁ NHÂN', 'Thuế TNCN', x => biet(x, x.c.tncn), 1, 1],
      ['KHẤU TRỪ KHÁC', 'Tạm ứng', x => x.c.ung, 0, 1],
      ['KHẤU TRỪ KHÁC', 'Khấu trừ khác', x => x.c.khauTruKhac + (x.c.doanPhi || 0), 0, 1],
      ['', 'Thực lĩnh', x => x.c.thucLinh, 1, 1],
      ['', 'Ký nhận', () => '', 1],
    ];
  };
  const DOC = {
    tl: {
      code: '01-LĐTL',
      name: 'Bảng thanh toán tiền lương',
      land: true,
      build: ym => {
        const m = luong(ym),
          lg = H.legalAt(ym),
          C = COT_LUONG(m.std, lg).filter(c => c[3] || m.rows.some(x => c[2](x, 0))),
          NC = C.length,
          iT = C.findIndex(c => c[1] === 'Tổng thu nhập'),
          iN = C.findIndex(c => c[1] === 'Thực lĩnh');
        const tot = (rs, ten) =>
          C.map((c, i) => (i === 1 ? ten : c[4] ? (rs.some(r => r[i] !== '') ? rs.reduce((a, r) => a + (r[i] || 0), 0) : '') : ''));
        const groups = new Map();
        m.rows.forEach(x => {
          const g = x.e.boPhan || '';
          if (!groups.has(g)) groups.set(g, []);
          groups.get(g).push(x);
        });
        const rows = [],
          all = [];
        let n = 0;
        const nhieu = groups.size > 1;
        for (const [g, xs] of groups) {
          const ten = g || 'Chưa phân bộ phận';
          if (nhieu) rows.push({ _g: 'Bộ phận: ' + ten + ' (' + xs.length + ' người)' });
          const rr = xs.map(x => {
            ++n;
            return C.map(c => c[2](x, n));
          });
          rr.forEach(r => {
            rows.push(r);
            all.push(r);
          });
          if (nhieu) rows.push({ _s: tot(rr, 'Cộng ' + ten) });
        }
        const foot = tot(all, 'TỔNG CỘNG'),
          nhom = C.reduce((a, c) => {
            const z = a[a.length - 1];
            if (c[0] && z && z[0] === c[0]) z[1]++;
            else a.push([c[0], 1, c[1]]);
            return a;
          }, []);
        const head =
          '<tr>' +
          nhom
            .map(q =>
              q[0]
                ? '<th colspan="' + q[1] + '" style="' + TH + '">' + q[0] + '</th>'
                : '<th rowspan="2" style="' + TH + '">' + q[2] + '</th>',
            )
            .join('') +
          '</tr><tr>' +
          C.filter(c => c[0])
            .map(c => '<th style="' + TH + '">' + c[1] + '</th>')
            .join('') +
          '</tr>';
        const nsd = m.rows.reduce((a, x) => a + x.c.bhNSD, 0),
          kp = m.rows.reduce((a, x) => a + x.c.kpcd, 0),
          T = foot[iT] || 0;
        return {
          rows,
          cols: Array(NC).fill(''),
          head,
          foot,
          fs: NC > 22 ? '9px' : NC > 17 ? '10px' : '11px',
          sig: [
            ['Người lập biểu', co().nguoiLap],
            ['Kế toán trưởng', co().ktt],
            ['Giám đốc', co().giamDoc],
          ],
          n: m.rows.length,
          note:
            (T
              ? 'Quỹ lương và chi phí nhân công: tổng thu nhập ' +
                F(T) +
                (nsd ? '; bảo hiểm người sử dụng lao động đóng thêm ' + F(nsd) : '') +
                (kp ? '; kinh phí công đoàn ' + F(kp) : '') +
                '; tổng chi phí nhân công ' +
                F(T + nsd + kp) +
                ' đồng. '
              : '') +
            'Số tiền thực lĩnh bằng chữ: ' +
            KT.docTien(foot[iN] || 0) +
            '.',
        };
      },
    },
    th: {
      code: '02-LĐTL',
      name: 'Bảng thanh toán tiền thưởng',
      build: ym => {
        const m = luong(ym);
        const rows = m.rows
          .filter(x => x.c.thuong > 0)
          .map((x, i) => [i + 1, x.e.name, x.c.thuong, x.rec.thuongNguon === 'quy' ? 'Quỹ khen thưởng (3531)' : 'Chi phí', x.c.thuong, '']);
        return {
          rows,
          cols: ['STT', 'Họ và tên', 'Mức thưởng', 'Nguồn chi', 'Số tiền được lĩnh (trước thuế)', 'Ký nhận'],
          foot: ['', 'Cộng', sum(rows, 2), '', sum(rows, 4), ''],
          sig: [
            ['Người lập biểu', co().nguoiLap],
            ['Kế toán trưởng', co().ktt],
            ['Giám đốc', co().giamDoc],
          ],
          n: rows.length,
          note: 'Thưởng là khoản thu nhập chịu thuế TNCN, không tính vào mức đóng bảo hiểm. Nếu chi từ quỹ khen thưởng phải có quyết định thưởng của người có thẩm quyền.',
        };
      },
    },
    ot: {
      code: '03-LĐTL',
      name: 'Bảng thanh toán tiền làm thêm giờ',
      build: ym => {
        const m = luong(ym);
        const rows = m.rows.filter(x => x.c.ot > 0).map((x, i) => [i + 1, x.e.name, x.c.ot, x.c.otMien, x.c.ot - x.c.otMien, '']);
        return {
          rows,
          cols: ['STT', 'Họ và tên', 'Tiền làm thêm giờ', 'Phần miễn thuế (chênh lệch so với ngày thường)', 'Phần chịu thuế', 'Ký nhận'],
          foot: ['', 'Cộng', sum(rows, 2), sum(rows, 3), sum(rows, 4), ''],
          sig: [
            ['Người lập biểu', co().nguoiLap],
            ['Kế toán trưởng', co().ktt],
            ['Giám đốc', co().giamDoc],
          ],
          n: rows.length,
          note: 'Phải có bảng chấm công làm thêm giờ và văn bản thỏa thuận hoặc quyết định huy động làm thêm giờ để chứng minh phần miễn thuế.',
        };
      },
    },
    bk: {
      code: '07-LĐTL',
      name: 'Bảng kê trích nộp các khoản theo lương',
      build: ym => {
        const m = luong(ym);
        const rows = m.rows
          .filter(x => x.c.baseBH > 0)
          .map((x, i) => [
            i + 1,
            x.e.name,
            x.c.baseBH,
            x.c.nld.bhxh,
            x.c.nld.bhyt,
            x.c.nld.bhtn,
            x.c.nsd.bhxh,
            x.c.nsd.bhyt,
            x.c.nsd.bhtn,
            x.c.kpcd,
          ]);
        return {
          rows,
          cols: [
            'STT',
            'Họ và tên',
            'Lương đóng BH',
            'NLĐ: BHXH 8%',
            'NLĐ: BHYT 1,5%',
            'NLĐ: BHTN 1%',
            'NSDLĐ: BHXH 17,5%',
            'NSDLĐ: BHYT 3%',
            'NSDLĐ: BHTN 1%',
            'Kinh phí công đoàn 2%',
          ],
          foot: ['', 'Cộng', ...[2, 3, 4, 5, 6, 7, 8, 9].map(i => sum(rows, i))],
          sig: [
            ['Người lập biểu', co().nguoiLap],
            ['Kế toán trưởng', co().ktt],
            ['Giám đốc', co().giamDoc],
          ],
          n: rows.length,
          note: 'BHXH của NSDLĐ gồm 14% hưu trí, tử tuất, 3% ốm đau, thai sản và 0,5% tai nạn lao động, bệnh nghề nghiệp.',
        };
      },
    },
    pb: {
      code: '08-LĐTL',
      name: 'Bảng phân bổ tiền lương và các khoản trích theo lương',
      build: ym => {
        const m = luong(ym);
        const g = new Map();
        for (const x of m.rows) {
          const dhx = H.dhAt(x.e.dh, ym);
          const k = (x.e.tkChiPhi || '642') + '|' + dhx;
          const o = g.get(k) || { tk: x.e.tkChiPhi || '642', dh: dhx, luong: 0, bh: 0, kp: 0 };
          o.luong += x.c.tong;
          o.bh += x.c.bhNSD;
          o.kp += x.c.kpcd;
          g.set(k, o);
        }
        const rows = [...g.values()].map(o => [o.tk, o.dh, o.luong, o.bh, o.kp, o.luong + o.bh + o.kp]);
        return {
          rows,
          cols: [
            'TK chi phí (Nợ)',
            'Đơn hàng',
            'Lương (Có 334)',
            'BHXH, BHYT, BHTN NSDLĐ (Có 3383, 3384, 3386)',
            'KPCĐ (Có 3382)',
            'Cộng chi phí',
          ],
          foot: ['Cộng', '', ...[2, 3, 4, 5].map(i => sum(rows, i))],
          sig: [
            ['Người lập biểu', co().nguoiLap],
            ['Kế toán trưởng', co().ktt],
          ],
          n: rows.length,
        };
      },
    },
    pc: {
      code: '',
      name: 'Bảng chi tiết phụ cấp, hỗ trợ và phân loại bảo hiểm, thuế TNCN',
      land: true,
      build: ym => {
        const B = H.breakdown(ym, luong(ym)),
          cols = B.cols.filter(c => B.rows.some(r => r.v[c.k]) || c.loai);
        const bad = c =>
          (c.bh ? 'BH' : 'không BH') + ' / ' + (c.thue === 'ct' ? 'chịu thuế' : c.thue === 'tran' ? 'miễn đến mức' : 'miễn thuế');
        const rows = B.rows.map((r, i) => [i + 1, r.e.name, ...cols.map(c => r.v[c.k] || 0), r.c.baseBH, r.c.mienThue, r.c.tnct]);
        const foot = [
          '',
          'TỔNG CỘNG',
          ...cols.map((c, j) => rows.reduce((t, r) => t + r[j + 2], 0)),
          ...[0, 1, 2].map(j => rows.reduce((t, r) => t + r[cols.length + 2 + j], 0)),
        ];
        const head =
          '<tr><th style="' +
          TH +
          '">STT</th><th style="' +
          TH +
          '">Họ và tên</th>' +
          cols.map(c => '<th style="' + TH + '">' + E(c.ten) + '<br><i style="font-weight:400">' + bad(c) + '</i></th>').join('') +
          '<th style="' +
          TH +
          '">Lương đóng BH (đã kẹp sàn, trần)</th><th style="' +
          TH +
          '">Thu nhập miễn thuế</th><th style="' +
          TH +
          '">Thu nhập chịu thuế</th></tr>';
        return {
          rows,
          cols: Array(cols.length + 5).fill(''),
          head,
          foot,
          fs: '10px',
          sig: [
            ['Người lập biểu', co().nguoiLap],
            ['Kế toán trưởng', co().ktt],
          ],
          n: rows.length,
          note: 'Dòng nhỏ dưới tên khoản cho biết khoản đó có tính vào lương đóng bảo hiểm không và có chịu thuế TNCN không. Phân loại mặc định theo danh mục ở màn hình Phân loại thu nhập, cần đối chiếu quy chế công ty và văn bản hiện hành.',
        };
      },
    },
    cc: {
      code: '',
      name: 'Bảng chấm công',
      build: ym => {
        const m = luong(ym);
        const rows = m.rows.map((x, i) => [
          i + 1,
          x.e.name,
          x.e.chucDanh || '',
          m.std,
          x.c.cong == null ? '' : x.c.cong,
          x.c.cong == null ? '' : Math.max(0, m.std - x.c.cong),
          '',
        ]);
        return {
          rows,
          cols: ['STT', 'Họ và tên', 'Chức danh', 'Ngày công chuẩn', 'Ngày công thực tế', 'Ngày nghỉ', 'Ghi chú'],
          foot: null,
          sig: [
            ['Người chấm công', ''],
            ['Phụ trách bộ phận', ''],
            ['Giám đốc', co().giamDoc],
          ],
          n: rows.length,
          note: 'Bảng này chỉ tổng hợp số ngày công đã nhập; chấm công chi tiết theo ngày cần lưu bản gốc có chữ ký.',
        };
      },
    },
  };
  const docHtml = (k, ym) => {
    const d = DOC[k],
      b = d.build(ym);
    return wrap(
      head(d.code) +
        ttl(d.name.toUpperCase(), ym, 'Số lao động: ' + b.n + (b.n ? '' : ' (chưa có dữ liệu)')) +
        tbl(b.cols, b.rows, b.foot, { fs: b.fs, head: b.head }) +
        (b.note ? '<p style="margin:8px 0 0"><i>Ghi chú: ' + E(b.note) + '</i></p>' : '') +
        sig(b.sig),
    );
  };
  UI.html6 = {
    get DOC() {
      return DOC;
    },
    doc: (k, ym) => docHtml(k, ym),
    slip: (x, ym) => KT.lg.phieuDu(x, ym),
    slips: ym => slipsAll(ym),
  };
  const slipsAll = ym =>
    luong(ym)
      .rows.map(x => '<div style="page-break-after:always;break-after:page">' + KT.lg.phieuDu(x, ym) + '</div>')
      .join('');

  UI.route('chungtuluong', 'Chứng từ lương, thưởng, BH', 'Nhân sự – bảo hiểm', true, () => {
    const ym = ym0();
    const o = (UI.sub.cl = Object.assign({ emp: '' }, UI.sub.cl));
    const m = luong(ym);
    const cards = Object.keys(DOC)
      .map(k => {
        const d = DOC[k],
          b = d.build(ym);
        return (
          '<tr><td><span class="pill">' +
          E(d.code || 'Tham khảo') +
          '</span></td><td>' +
          E(d.name) +
          '</td><td class="r">' +
          b.n +
          '</td><td><button class="btn sm" data-a="clview" data-k="' +
          k +
          '">Xem và in</button> <button class="btn sm" data-a="clxls" data-k="' +
          k +
          '">Excel</button></td></tr>'
        );
      })
      .join('');
    return (
      '<div class="ph"><div><h1>Chứng từ lương, thưởng và bảo hiểm</h1><div class="sub">Tháng ' +
      ym.slice(5) +
      '/' +
      ym.slice(0, 4) +
      '. Lấy từ bảng lương; người chưa có hồ sơ thì lấy từ bút toán lương trong Sổ PS.</div></div></div>' +
      '<div class="notice small">Danh mục mã mẫu 01 đến 08-LĐTL theo bảng liệt kê trong Phụ lục I Thông tư 99/2025/TT-BTC lấy từ nguồn tổng hợp bên thứ ba; cần đối chiếu văn bản gốc khi nộp hồ sơ. Thông tư cho phép doanh nghiệp tự thiết kế chứng từ miễn đủ nội dung bắt buộc, nên các bản in này là bản đủ nội dung, không bắt buộc đúng khuôn mẫu. Chứng từ phát sinh thật (bảng chấm công gốc, quyết định thưởng, hợp đồng lao động) vẫn phải ký và lưu.</div>' +
      '<div class="card flat"><div class="tw"><table class="t"><thead><tr><th>Mã mẫu</th><th>Chứng từ</th><th class="r">Số dòng</th><th></th></tr></thead><tbody>' +
      cards +
      '</tbody></table></div></div>' +
      '<div class="card"><h2>Phiếu lương</h2><div class="row"><label class="f">Nhân viên<select data-c="clemp"><option value="">Tất cả (mỗi người một trang)</option>' +
      m.rows
        .map(
          x =>
            '<option value="' +
            E(x.e.code) +
            '"' +
            (o.emp === x.e.code ? ' selected' : '') +
            '>' +
            E(x.e.code + ' – ' + x.e.name) +
            '</option>',
        )
        .join('') +
      '</select></label><button class="btn pri" data-a="clslip">Xem và in phiếu lương</button></div><div class="muted small" style="margin-top:6px">Mỗi lần trả lương phải gửi người lao động bảng kê trả lương ghi rõ lương, làm thêm giờ và các khoản trừ (khoản 3 Điều 95 Bộ luật Lao động 2019). Luật không bắt buộc mẫu; gửi email hoặc ký nhận đều được, nên giữ lại bằng chứng đã gửi.</div></div>' +
      '<div class="card"><h2>Hồ sơ bảo hiểm xã hội và thuế liên quan</h2><ul class="muted" style="margin:6px 0 0;padding-left:20px;display:grid;gap:5px"><li>Danh sách lao động tham gia, tăng giảm, mức đóng (D02-LT): xem màn hình Bảo hiểm xã hội; mẫu và cách nộp trên hệ thống BHXH điện tử thay đổi theo quy định hiện hành, cần đối chiếu mẫu đang dùng.</li><li>Tờ khai và quyết toán thuế TNCN: màn hình Thuế TNCN. Chứng từ khấu trừ thuế TNCN cấp cho người lao động nếu họ yêu cầu hoặc ủy quyền quyết toán, theo quy định hiện hành.</li><li>Nộp tiền bảo hiểm và kinh phí công đoàn: nhập ở sổ PS bằng mẫu nghiệp vụ; số dư 3382, 3383, 3384, 3386 sau khi nộp phải về 0.</li></ul></div>'
    );
  });
  UI.chg.clemp = el => {
    UI.sub.cl.emp = el.value;
  };
  UI.act.clview = el => UI.act.luongin({ dataset: { k: el.dataset.k, ym: ym0() } });
  UI.act.clslip = () => {
    const ym = ym0();
    const code = (UI.sub.cl || {}).emp;
    const m = luong(ym);
    if (!m.rows.length) {
      UI.toast('Tháng này chưa có nhân viên và chưa có lương trong sổ');
      return;
    }
    const x = code && m.rows.find(r => r.e.code === code);
    UI.preview('Phiếu lương', x ? KT.lg.phieuDu(x, ym) : slipsAll(ym), {
      name: 'PhieuLuong_' + ym,
      tren: UI.nhacPhieu(x ? [x] : m.rows, ym, x ? 'mot' : 'het') + UI.lech36(KT.du.luong(ym), UI.act.clslip),
    });
  };
  UI.act.clxls = el => {
    const ym = ym0(),
      d = DOC[el.dataset.k],
      b = d.build(ym);
    const cell = (v, bd) =>
      '<td' +
      (typeof v === 'string' ? ' style="mso-number-format:\'@\'"' : '') +
      '>' +
      (bd ? '<b>' : '') +
      (typeof v === 'number' ? Math.round(v) : E(v)) +
      (bd ? '</b>' : '') +
      '</td>';
    let h =
      '<table><tr><th colspan="' +
      b.cols.length +
      '">' +
      E((d.code ? d.code + ' – ' : '') + d.name + ' tháng ' + ym.slice(5) + '/' + ym.slice(0, 4)) +
      '</th></tr>' +
      (b.head || '<tr>' + b.cols.map(c => '<th>' + E(c) + '</th>').join('') + '</tr>') +
      b.rows
        .map(r =>
          r._g
            ? '<tr><td colspan="' + b.cols.length + '"><b>' + E(r._g) + '</b></td></tr>'
            : r._s
              ? '<tr>' + r._s.map(v => cell(v, 1)).join('') + '</tr>'
              : '<tr>' + r.map(v => cell(v)).join('') + '</tr>',
        )
        .join('') +
      (b.foot ? '<tr>' + b.foot.map(v => cell(v, 1)).join('') + '</tr>' : '') +
      '</table>';
    UI.xls(d.name.replace(/\s+/g, '') + '_' + ym, d.name, h);
  };

  /* ---------- rà soát hồ sơ nhân sự, lương, bảo hiểm ---------- */
  KT.extraChecks.push((L, add) => {
    const S_ = KT.S;
    const last = L.last || D.today();
    const ym = last.slice(0, 7);
    for (const e of S_.employees) {
      if (!H.activeIn(e, ym)) continue;
      if (!e.cccd) add('warn', 'W23', 'Nhân viên ' + e.code + ' ' + e.name + ' thiếu số CCCD', null);
      if (e.thueKieu !== 'vanglai' && e.thamGiaBH !== false && !e.soBHXH)
        add('warn', 'W24', 'Nhân viên ' + e.code + ' ' + e.name + ' đang đóng BH nhưng chưa có số sổ BHXH', null);
      if (e.thueKieu !== 'khongkhautru' && !e.mst && H.calcEmp(e, ym, (S_.payroll[ym] || { rows: {} }).rows[e.code]).tncn > 0)
        add('warn', 'W25', 'Nhân viên ' + e.code + ' ' + e.name + ' bị khấu trừ thuế TNCN nhưng chưa có MST cá nhân', null);
      {
        const c = H.calcEmp(e, ym, (S_.payroll[ym] || { rows: {} }).rows[e.code]);
        if (c.baseBH > 0 && c.base0 < c.san - 0.5)
          add(
            'info',
            'I29',
            e.code + ' ' + e.name + ': lương đóng BH ' + F(c.base0) + ' thấp hơn mức sàn ' + F(c.san) + ', hệ thống đã nâng lên mức sàn',
            null,
          );
        if (c.baseBH > 0 && c.base0 > c.capBH + 0.5)
          add(
            'info',
            'I30',
            e.code + ' ' + e.name + ': lương đóng BH ' + F(c.base0) + ' vượt trần ' + F(c.capBH) + ', hệ thống đã kẹp theo trần',
            null,
          );
      }
      if (!KT.num(e.luongCB) && !KT.num(e.luongDongBH))
        add('warn', 'W26', 'Nhân viên ' + e.code + ' ' + e.name + ' chưa khai lương cơ bản', null);
    }
    const m = H.month(ym);
    if (m.rows.length && !KT.S.journal.some(l => l.tag === 'auto-bl:' + ym))
      add(
        'info',
        'I27',
        'Tháng ' + ym.slice(5) + '/' + ym.slice(0, 4) + ' có nhân viên nhưng chưa sinh bút toán lương (Bút toán tự động)',
        null,
      );
    const b334 = L.bal('334', last);
    if (b334 > 0.5) add('warn', 'W28', 'TK 334 có số dư Nợ ' + F(b334) + ' – trả lương hoặc tạm ứng vượt số phải trả', null);
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
