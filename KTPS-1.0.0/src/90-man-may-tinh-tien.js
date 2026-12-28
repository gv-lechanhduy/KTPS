// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== MÀN BÁN LẺ, MÁY TÍNH TIỀN: nhận bảng kê, xác nhận cách ghi, ghi gộp theo ngày; các ngày đã ghi; lãi lỗ từng cửa hàng · đuôi 90 =====
   Phần tính ở phần 89 (KT.bl). Màn này không tự tính số nào. */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    E = KT.esc,
    BL = KT.bl,
    LS = KT.ls,
    f = v => KT.f(v, 1),
    $ = s => document.querySelector(s);
  const o = () => (UI.sub.maytt = Object.assign({ tab: 'nhan' }, UI.sub.maytt)),
    nut = (a, t, c, d) => '<button class="btn' + (c ? ' ' + c : '') + '" data-a="' + a + '"' + (d || '') + '>' + t + '</button>',
    chon = (ds, v, them) =>
      '<select ' +
      them +
      '>' +
      ds
        .map(x => '<option value="' + E(x[0]) + '"' + (String(x[0]) === String(v) ? ' selected' : '') + '>' + E(x[1]) + '</option>')
        .join('') +
      '</select>',
    the = (t, v, c) => '<div class="kpi' + (c ? ' ' + c : '') + '"><div class="l">' + t + '</div><div class="v">' + v + '</div></div>',
    so = x => '<td class="r">' + (f(x) || '–') + '</td>',
    bang = (dau, than, chan) =>
      '<div class="tw"><table class="t"><thead><tr>' +
      dau.map(h => '<th' + (h[1] ? ' class="r"' : '') + '>' + h[0] + '</th>').join('') +
      '</tr></thead><tbody>' +
      than +
      '</tbody>' +
      (chan ? '<tfoot>' + chan + '</tfoot>' : '') +
      '</table></div>';

  /* ================= 1. NHẬN BẢNG KÊ ================= */
  const DAU = [
      'Ký hiệu hóa đơn',
      'Số hóa đơn',
      'Ngày lập',
      'MST người mua',
      'Tên người mua',
      'Tổng tiền chưa thuế',
      'Thuế suất',
      'Tổng tiền thuế',
      'Tổng tiền thanh toán',
      'Hình thức thanh toán',
      'Cửa hàng',
      'Trạng thái hóa đơn',
    ],
    VD = [
      ['1K26MAA', '1', '01/08/2026', '', 'Bán cho người tiêu dùng', 100000, '8%', 8000, 108000, 'Tiền mặt', 'Quán Lê Lợi', 'Hóa đơn mới'],
      [
        '1K26MAA',
        '2',
        '01/08/2026',
        '',
        'Bán cho người tiêu dùng',
        250000,
        '8%',
        20000,
        270000,
        'Chuyển khoản',
        'Quán Lê Lợi',
        'Hóa đơn mới',
      ],
      [
        '1K26MAB',
        '1',
        '01/08/2026',
        '',
        'Bán cho người tiêu dùng',
        180000,
        '8%',
        14400,
        194400,
        'GrabFood',
        'Quán Hai Bà Trưng',
        'Hóa đơn mới',
      ],
    ];
  UI.act.mau90 = () =>
    UI.xlsDirect(
      'mau-bang-ke-may-tinh-tien',
      'Bảng kê',
      '<table><tr>' +
        DAU.map(h => '<th>' + h + '</th>').join('') +
        '</tr>' +
        VD.map(r => '<tr>' + r.map(c => '<td>' + (typeof c === 'number' ? f(c) : E(c)) + '</td>').join('') + '</tr>').join('') +
        '</table>',
    );
  /** tách hóa đơn máy tính tiền ra khỏi danh sách vừa đọc; tờ thường đi tiếp cách ghi từng hóa đơn. Trả số tờ đã nhận */
  UI.nhanMTT = (r, ten) => {
    const may = r.out.filter(x => x.dir !== 'in' && BL.laMay(x));
    if (!may.length) return 0;
    r.out = r.out.filter(x => !may.includes(x));
    return BL.nhan(may, ten).n;
  };
  const doc = (r, ten) => {
    const n = UI.nhanMTT(r, ten),
      con = r.out.length;
    if (n || BL.cho.list.length) {
      o().tab = 'nhan';
      UI.toast(
        'Đã nhận ' + f(n) + ' hóa đơn máy tính tiền' + (con ? '. ' + con + ' hóa đơn thường: đưa vào ở Làm sổ từ sổ phụ, hóa đơn' : ''),
      );
    } else
      UI.toast(
        con
          ? 'Bảng có ' +
              con +
              ' hóa đơn nhưng không có tờ nào từ máy tính tiền (ký hiệu có chữ M, ví dụ K26MAA). Hóa đơn thường đưa vào ở Làm sổ từ sổ phụ, hóa đơn.'
          : 'Không đọc được hóa đơn nào. Bảng cần có cột ký hiệu, số hóa đơn, ngày lập, tiền chưa thuế hoặc tổng thanh toán.',
      );
    UI.at === 'maytt' ? UI.render() : UI.go('maytt');
  };
  UI.act.file90 = () => UI.chonTep(true, fs => UI.nhanTep(fs, 'maytt'));
  UI.nhanTep90 = async fs => {
    for (const x of fs)
      try {
        doc(await LS.docFile(x.name, await x.arrayBuffer(), 'out'), x.name);
      } catch (e) {
        console.warn(e);
        UI.toast('Không đọc được ' + x.name + ': ' + e.message);
      }
  };
  UI.act.dan90 = () =>
    UI.modal(
      'Dán bảng kê hóa đơn máy tính tiền',
      '<p>Chép cả bảng trong Excel, gồm dòng tiêu đề, rồi dán vào đây.</p><textarea id="dan90" rows="12" style="width:100%" aria-label="Bảng cần dán"></textarea>',
      nut('close', 'Hủy') + nut('dan90ok', 'Nhận bảng này', 'pri'),
      true,
    );
  UI.act.dan90ok = () => {
    const t = $('#dan90').value;
    if (!t.trim()) return;
    UI.closeModal();
    doc(LS.docDan(t, 'out'), 'Bảng dán');
  };
  UI.act.bo90 = () => {
    BL.bo();
    UI.render();
  };
  const tabNhan = () => {
    if (!BL.cho.list.length)
      return (
        '<div class="card"><h2>Đưa bảng kê hóa đơn của máy tính tiền vào</h2>' +
        '<p>Xuất danh sách hóa đơn từ phần mềm bán hàng, hoặc tải từ cổng hóa đơn điện tử. Một file nhiều ngày, nhiều cửa hàng đều được.</p>' +
        '<div class="row" style="gap:8px;flex-wrap:wrap">' +
        nut('file90', 'Chọn file Excel', 'pri') +
        nut('dan90', 'Dán bảng') +
        nut('mau90', 'Tải file mẫu') +
        '</div></div><div class="card"><h2>Phần mềm sẽ ghi thế nào</h2><ul class="small" style="margin:0;padding-left:18px;line-height:1.7">' +
        '<li>Mỗi ngày, mỗi cửa hàng, mỗi ký hiệu là một chứng từ, ghi dải số hóa đơn “từ – đến”. Vài trăm nghìn hóa đơn một năm thì sổ vẫn nhẹ.</li>' +
        '<li>Có mã (ký hiệu bắt đầu bằng C) hay không có mã (bắt đầu bằng K) đều ghi doanh thu và thuế như nhau.</li>' +
        (KT.cheDo(+D.today().slice(0, 4)) === '152'
          ? '<li>Tiền mặt vào sổ quỹ. Chuyển khoản, QR, thẻ, ứng dụng giao đồ ăn ghi là tiền chưa về, đến khi có trong sổ phụ ngân hàng, nên không ghi trùng doanh thu.</li>'
          : '<li>Tiền mặt vào 111. Chuyển khoản, QR, thẻ, ứng dụng giao đồ ăn treo ở 131 đến khi tiền về theo sổ phụ, nên không ghi trùng doanh thu.</li>') +
        '<li>Tờ hủy, tờ bị thay thế không tính tiền nhưng vẫn giữ số. Số bị bỏ quãng được chỉ ra.</li></ul></div>'
      );
    const r = BL.gom(),
      h = BL.hoi(),
      co = r.soat.some(x => x.sev === 'err'),
      ch = [['', 'Không chia cửa hàng']].concat(
        BL.dsCH().map(c => [c.code, c.name]),
        [['+', '+ Tạo cửa hàng này']],
      ),
      pg = UI.pager('maytt', r.nhom.length, 60),
      m0 = r.nhom.find(g => g.n);
    return (
      '<div class="grid g4">' +
      the('Hóa đơn', f(r.tong.n)) +
      the('Tiền chưa thuế', f(r.tong.ck)) +
      the('Thuế GTGT', f(r.tong.th)) +
      the('Chứng từ sẽ ghi', f(r.nhom.length)) +
      '</div>' +
      '<div class="g90"><div class="card"><h2>1. Cách khách trả</h2>' +
      bang(
        [['Ghi trong bảng kê'], ['Hóa đơn', 1], ['Số tiền', 1], ['Đưa vào']],
        h.tra
          .map(
            x =>
              '<tr><td>' +
              (E(x.t) || '<span class="muted">(để trống)</span>') +
              '</td>' +
              so(x.n) +
              so(x.tt) +
              '<td>' +
              chon(
                (x.ma ? [] : [['', 'Chọn…']]).concat(BL.TRA),
                x.ma,
                'data-c="tra90" data-t="' + E(x.t) + '" aria-label="Cách ghi ' + E(x.t || 'để trống') + '"',
              ) +
              '</td></tr>',
          )
          .join(''),
      ) +
      '</div><div class="card"><h2>2. Cửa hàng</h2>' +
      bang(
        [[h.ch.some(x => /^ch/.test(x.k)) ? 'Cửa hàng trong bảng kê' : 'Ký hiệu'], ['Hóa đơn', 1], ['Ghi cho']],
        h.ch
          .map(
            x =>
              '<tr><td>' +
              E(x.t) +
              '</td>' +
              so(x.n) +
              '<td>' +
              chon(
                ch,
                x.ma == null ? '' : x.ma,
                'data-c="ch90" data-k="' + E(x.k) + '" data-t="' + E(x.t) + '" aria-label="Cửa hàng của ' + E(x.t) + '"',
              ) +
              '</td></tr>',
          )
          .join(''),
      ) +
      (h.ch.some(x => x.ma == null) ? '<div style="margin-top:8px">' + nut('chtat90', 'Tạo tất cả cửa hàng trên', 'sm') + '</div>' : '') +
      '<label class="f" style="margin-top:10px">Doanh thu ghi vào' +
      chon(
        [
          ['5113', '5113 – Dịch vụ ăn uống, dịch vụ khác'],
          ['5111', '5111 – Bán hàng hóa'],
          ['5112', '5112 – Bán thành phẩm tự làm'],
        ].filter(x => KT.acc.has(x[0])),
        BL.tkBan(),
        'data-c="tk90"',
      ) +
      '</label></div></div>' +
      (r.soat.length
        ? '<div class="card"><h2>3. Điều cần xem</h2>' +
          r.soat
            .map(
              x =>
                '<div class="notice ' +
                { err: 'bad', warn: 'warn', info: 'info' }[x.sev] +
                ' small" style="margin:6px 0">' +
                E(x.msg) +
                '</div>',
            )
            .join('') +
          '</div>'
        : '') +
      '<div class="card"><h2>Chứng từ sẽ ghi</h2>' +
      bang(
        [
          ['Ngày'],
          ['Cửa hàng'],
          ['Ký hiệu'],
          ['Từ số – đến số'],
          ['Hóa đơn', 1],
          ['Hủy, thay thế', 1],
          ['Chưa thuế', 1],
          ['Thuế', 1],
          ['Tổng cộng', 1],
        ],
        r.nhom
          .slice(pg.a, pg.b)
          .map(
            g =>
              '<tr><td class="nw">' +
              D.fmt(g.ng) +
              '</td><td>' +
              E(BL.tenCH(g.ch)) +
              '</td><td>' +
              E(g.kh) +
              '</td><td class="nw">' +
              g.tu +
              ' – ' +
              g.den +
              '</td>' +
              so(g.n) +
              so(g.bo.length) +
              so(g.ck) +
              so(g.th) +
              so(g.tt) +
              '</tr>',
          )
          .join(''),
        '<tr class="tot"><td colspan="4"><b>Cộng</b></td>' +
          so(r.tong.n) +
          so(r.tong.bo) +
          so(r.tong.ck) +
          so(r.tong.th) +
          so(r.tong.tt) +
          '</tr>',
      ) +
      pg.html +
      (m0
        ? '<details style="margin-top:8px"><summary>Xem bút toán của ngày ' +
          D.fmt(m0.ng) +
          '</summary>' +
          bang(
            [['Diễn giải'], ['Nợ'], ['Có'], ['Đối tượng'], ['Số tiền', 1]],
            BL.dong(m0, '')
              .map(
                l => '<tr><td>' + E(l.dg) + '</td><td>' + l.no + '</td><td>' + l.co + '</td><td>' + E(l.dt) + '</td>' + so(l.st) + '</tr>',
              )
              .join(''),
          ) +
          '</details>'
        : '') +
      '<div class="row" style="gap:8px;margin-top:12px;flex-wrap:wrap">' +
      nut('ghi90', 'Ghi sổ ' + f(r.nhom.length) + ' chứng từ', 'pri', co || !r.nhom.length ? ' disabled' : '') +
      nut('file90', 'Thêm file') +
      nut('bo90', 'Bỏ, làm lại') +
      (co ? '<span class="muted small" style="align-self:center">Chọn xong cách khách trả thì ghi được.</span>' : '') +
      '</div>' +
      (r.rieng.length
        ? '<p class="small muted">' +
          f(r.rieng.length) +
          ' hóa đơn khách nợ sẽ chuyển sang Làm sổ từ sổ phụ, hóa đơn để ghi riêng từng khách.</p>'
        : '') +
      '</div>'
    );
  };
  const doiCho = (fn, veLai) => {
    KT.snapshot();
    fn();
    KT.touch(true);
    if (veLai !== false) UI.render();
  };
  UI.chg.tra90 = el => doiCho(() => BL.datTra(el.dataset.t, el.value));
  UI.chg.tk90 = el => doiCho(() => (BL.luu().tk = el.value));
  UI.chg.ch90 = el => doiCho(() => BL.datCH(el.dataset.k, el.value === '+' ? BL.themCH(el.dataset.t) : el.value));
  UI.act.chtat90 = () =>
    doiCho(() =>
      BL.hoi()
        .ch.filter(x => x.ma == null)
        .forEach(x => BL.datCH(x.k, BL.themCH(x.t))),
    );
  UI.act.ghi90 = () => {
    const ng = BL.gom().nhom.map(g => g.ng),
      r = BL.ghi();
    if (ng.length) UI.per = { k: 'month', y: +ng[0].slice(0, 4), m: +ng[0].slice(5, 7), q: Math.ceil(+ng[0].slice(5, 7) / 3) };
    o().tab = 'ngay';
    UI.render();
    $('#page').scrollTop = 0;
    UI.toast('Đã ghi ' + r.nhom + ' chứng từ, ' + r.dong + ' dòng sổ' + (r.thay ? ', thay ' + r.thay + ' chứng từ cũ' : ''));
  };

  /* ================= 2. CÁC NGÀY ĐÃ GHI ================= */
  const tabNgay = () => {
    const p = UI.P(),
      gs = [...BL.daGhi().values()].filter(g => g.ng >= p.from && g.ng <= p.to).sort((a, b) => (a.k < b.k ? 1 : -1)),
      pg = UI.pager('maytt-ngay', gs.length, 100),
      t = k => gs.reduce((s, g) => s + (k in g.pt ? g.pt[k] : typeof g[k] === 'number' ? g[k] : 0), 0);
    if (!gs.length) return '<div class="card muted">Kỳ ' + E(p.label) + ' chưa ghi bán lẻ từ máy tính tiền.</div>';
    return (
      '<div class="card">' +
      bang(
        [
          ['Ngày'],
          ['Chứng từ'],
          ['Cửa hàng'],
          ['Ký hiệu, số'],
          ['Hóa đơn', 1],
          ['Hủy', 1],
          ['Chưa thuế', 1],
          ['Thuế', 1],
          ['Tiền mặt', 1],
          ['Ngân hàng', 1],
          ['Ứng dụng', 1],
          [''],
        ],
        gs
          .slice(pg.a, pg.b)
          .map(
            g =>
              '<tr><td class="nw">' +
              D.fmt(g.ng) +
              '</td><td class="nw"><button class="lk" data-a="ps90" data-k="' +
              E(g.ct) +
              '">' +
              E(g.ct) +
              '</button></td><td>' +
              E(BL.tenCH(g.ch)) +
              '</td><td>' +
              E(g.kh) +
              '<br><span class="muted small nw">' +
              g.tu +
              ' – ' +
              g.den +
              '</span></td>' +
              so(g.n) +
              '<td class="r"' +
              (g.bo.length ? ' title="Số ' + E(g.bo.slice(0, 20).join(', ')) + '"' : '') +
              '>' +
              (g.bo.length || '–') +
              '</td>' +
              so(g.ck) +
              so(g.th) +
              so(g.pt.tm) +
              so(g.pt.nh) +
              so(g.pt.app) +
              '<td>' +
              nut('xoa90', 'Xóa', 'sm', ' data-k="' + E(g.k) + '"') +
              '</td></tr>',
          )
          .join(''),
        '<tr class="tot"><td colspan="4"><b>Cộng ' +
          gs.length +
          ' chứng từ</b></td>' +
          ['n'].map(k => so(t(k))).join('') +
          so(gs.reduce((s, g) => s + g.bo.length, 0)) +
          ['ck', 'th', 'tm', 'nh', 'app'].map(k => so(t(k))).join('') +
          '<td></td></tr>',
      ) +
      pg.html +
      '</div>'
    );
  };
  UI.act.ps90 = el => {
    UI.locPs(el.dataset.k);
    UI.go('ps');
  };
  UI.act.xoa90 = el => {
    const l = BL.xoa(el.dataset.k);
    UI.toast(l || 'Đã xóa. Bấm Hoàn tác nếu xóa nhầm.');
    UI.render();
  };
  const inBang = r => {
    UI.cur = r;
    UI.act.printrep();
  };
  UI.act.in90 = () => inBang(KT.rep[o().tab === 'ch' ? 'cuaHang' : 'banLe'](UI.P().from, UI.P().to));

  /* ================= 3. LÃI LỖ TỪNG CỬA HÀNG ================= */
  const tabCH = () => {
    const p = UI.P(),
      r = BL.cuaHang(p.from, p.to),
      K = ['hd', 'dt', 'giam', 'gv', 'cho', 'bh', 'ql', 'khac', 'lai'];
    return (
      '<div class="card">' +
      (r.length > 1
        ? bang(
            [
              ['Cửa hàng'],
              ['Hóa đơn', 1],
              ['Doanh thu', 1],
              ['Giảm trừ', 1],
              ['Giá vốn', 1],
              ['621, 622, 627 chưa chuyển', 1],
              ['Bán hàng', 1],
              ['Quản lý', 1],
              ['Khác', 1],
              ['Lãi, lỗ', 1],
            ],
            r
              .map(
                x =>
                  '<tr' +
                  (x.ma ? '' : ' class="muted"') +
                  '><td>' +
                  (x.ma ? '<b>' + E(x.ten) + '</b> <span class="muted small">' + E(x.ma) + '</span>' : E(x.ten)) +
                  '</td>' +
                  K.map(k => so(x[k])).join('') +
                  '</tr>',
              )
              .join(''),
            '<tr class="tot"><td><b>Cộng</b></td>' + K.map(k => so(r.reduce((s, x) => s + x[k], 0))).join('') + '</tr>',
          )
        : '<p>Chưa khai cửa hàng nào.</p>') +
      '<div class="row" style="gap:8px;margin-top:12px;align-items:end;flex-wrap:wrap"><label class="f" style="margin:0">Thêm cửa hàng<input id="ten90" placeholder="Tên cửa hàng"></label>' +
      nut('themch90', 'Thêm') +
      '</div><p class="small muted">Chi phí của quán nào thì chọn mã quán đó ở ô Đơn hàng khi ghi chứng từ: tiền thuê, điện nước, lương, nguyên liệu xuất dùng. Phần không chọn nằm ở dòng Chung.</p></div>'
    );
  };
  UI.act.themch90 = () => {
    const v = $('#ten90').value;
    if (!v.trim()) return UI.toast('Nhập tên cửa hàng');
    doiCho(() => BL.themCH(v));
  };

  /* ================= 4. QUY ĐỊNH ================= */
  const tabLuat = () =>
    '<div class="card"><h2>Hóa đơn điện tử từ máy tính tiền, từ 01/07/2026</h2><ul class="small" style="margin:0;padding-left:18px;line-height:1.7">' +
    '<li><b>Có mã hoặc không có mã đều được</b> (khoản 3 Điều 3 Nghị định 254/2026/NĐ-CP). Ký hiệu cho biết loại: K26MAA là không có mã, C26MAA là có mã, 26 là năm 2026, M là từ máy tính tiền (Phụ lục I Thông tư 91/2026/TT-BTC).</li>' +
    '<li><b>Nội dung phải có</b>: tên, địa chỉ, mã số thuế người bán; tên hàng, đơn giá, số lượng, tiền thanh toán; công ty khấu trừ thuế ghi thêm giá chưa thuế, thuế suất, tiền thuế; thời điểm lập; mã của cơ quan thuế hoặc dữ liệu để người mua tra cứu (khoản 4 Điều 10).</li>' +
    '<li><b>Không bắt buộc chữ ký số</b>. Khách không cho thông tin thì vẫn lập hóa đơn, ghi “Bán cho người tiêu dùng”.</li>' +
    '<li><b>Gửi dữ liệu cho cơ quan thuế trong ngày</b>. Phần mềm này không gửi thay, việc gửi do máy tính tiền hoặc nhà cung cấp hóa đơn làm.</li>' +
    '<li><b>Lập sai thì lập hóa đơn thay thế</b>, không lập hóa đơn điều chỉnh (Điều 10 Thông tư 91/2026/TT-BTC).</li>' +
    '<li><b>Chuỗi cửa hàng hạch toán tập trung ở trụ sở</b>, máy tính tiền chưa đủ điều kiện kết nối, có in phiếu tính tiền và khách không lấy hóa đơn: cuối ngày lập một hóa đơn tổng hợp. Máy đã kết nối thì lập từng hóa đơn khi bán.</li>' +
    '</ul><p class="muted small">Tóm tắt từ nguồn tổng hợp, đối chiếu văn bản gốc trước khi áp dụng.</p></div>';

  UI.route('maytt', 'Bán lẻ, máy tính tiền', 'Nhập liệu', true, () => {
    const q = o(),
      n = BL.cho.list.length,
      T = [
        ['nhan', 'Nhận bảng kê', n],
        ['ngay', 'Đã ghi theo ngày'],
        ['ch', 'Lãi lỗ cửa hàng'],
        ['luat', 'Quy định'],
      ];
    return (
      '<div class="ph"><div><h1>Bán lẻ, máy tính tiền</h1><div class="sub">Quán ăn, cửa hàng, chuỗi: ghi sổ gộp theo ngày từ bảng kê hóa đơn của máy tính tiền.</div></div><span class="sp"></span>' +
      (/^(ngay|ch)$/.test(q.tab) ? nut('in90', 'In, tải Excel') : '') +
      '</div><div class="tabs">' +
      T.map(
        x =>
          '<button data-a="tab90" data-k="' +
          x[0] +
          '" class="' +
          (q.tab === x[0] ? 'on' : '') +
          '">' +
          x[1] +
          (x[2] ? ' <span class="pill">' + f(x[2]) + '</span>' : '') +
          '</button>',
      ).join('') +
      '</div>' +
      { nhan: tabNhan, ngay: tabNgay, ch: tabCH, luat: tabLuat }[q.tab]()
    );
  });
  UI.act.tab90 = el => {
    o().tab = el.dataset.k;
    UI.render();
  };
})(typeof window !== 'undefined' ? window : globalThis);
