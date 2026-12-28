// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== GIAO DIỆN: phân loại thu nhập (bảo hiểm, thuế TNCN) và bảng chi tiết các khoản trên bảng lương ===== */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    E = KT.esc,
    S = () => KT.S,
    H = KT.hr,
    F = KT.f;
  const THUE = { ct: ['Chịu thuế', 'warn'], tran: ['Miễn đến mức', ''], mien: ['Miễn thuế', 'ok'] };
  const badge = c =>
    '<span class="pill ' +
    (c.bh ? 'warn' : '') +
    '" title="' +
    (c.bh ? 'Tính vào lương đóng BH' : 'Không tính vào lương đóng BH') +
    '">' +
    (c.bh ? 'Tính BH' : 'Không BH') +
    '</span> <span class="pill ' +
    THUE[c.thue][1] +
    '">' +
    THUE[c.thue][0] +
    '</span>';

  /* ---- thẻ chi tiết trên màn hình Bảng lương ---- */
  const matrix = () => {
    const ym = UI.P().to.slice(0, 7),
      B = H.breakdown(ym);
    if (!B.rows.length)
      return H.bang(ym).rows.some(r => r.nguon && r.e.name)
        ? '<div class="card"><h2>Phụ cấp, hỗ trợ</h2><p class="muted">Bấm nút dưới đây, phần mềm tạo hồ sơ từ Sổ PS rồi gợi ý khoản ăn ca, xăng xe, điện thoại… kèm loại nào đóng bảo hiểm, loại nào chịu thuế.</p><button class="btn pri" data-a="dxpc">Đề xuất phụ cấp</button></div>'
        : '';
    const cols = B.cols.filter(c => B.rows.some(r => r.v[c.k]));
    const th = cols.map(c => '<th class="r" style="min-width:96px">' + E(c.ten) + '<div>' + badge(c) + '</div></th>').join('');
    const body = B.rows
      .map(
        r =>
          '<tr><td><b>' +
          E(r.e.name) +
          '</b><div><button class="btn sm" data-a="khoan" data-i="' +
          S().employees.indexOf(r.e) +
          '">Phụ cấp, hỗ trợ</button></div></td>' +
          cols.map(c => '<td class="r">' + (r.v[c.k] ? F(r.v[c.k]) : '<span class="muted">–</span>') + '</td>').join('') +
          '<td class="r"><b>' +
          F(r.c.baseBH) +
          '</b></td><td class="r">' +
          F(r.c.mienThue) +
          '</td><td class="r"><b>' +
          F(r.c.tnct) +
          '</b></td></tr>',
      )
      .join('');
    return (
      '<div class="card"><h2>Chi tiết các khoản thu nhập và phân loại</h2><p class="muted small" style="margin:2px 0 8px">Mỗi cột là một khoản; hai nhãn dưới tên cho biết khoản đó có tính vào lương đóng bảo hiểm không và có chịu thuế TNCN không. Ba cột cuối là kết quả: lương đóng BH (đã kẹp sàn, trần), thu nhập miễn thuế, thu nhập chịu thuế. Chỉ hiện khoản đang có số. Bấm Đề xuất phụ cấp để xem nên có khoản nào; đổi phân loại mặc định ở màn hình Phân loại thu nhập.</p><div class="tw"><table class="t"><thead><tr><th>Nhân viên</th>' +
      th +
      '<th class="r">Lương đóng BH</th><th class="r">Thu nhập miễn thuế</th><th class="r">Thu nhập chịu thuế</th></tr></thead><tbody>' +
      body +
      '</tbody></table></div><div class="row" style="margin-top:8px"><button class="btn pri" data-a="dxpc">Đề xuất phụ cấp theo chức danh</button><button class="btn" data-a="go" data-id="phanloai">Xem và sửa phân loại</button><button class="btn" data-a="clview2">Xem trước, in, xuất Excel bảng này</button></div></div>'
    );
  };
  const lr = UI.routes.luong;
  if (lr) {
    const f = lr.fn;
    lr.fn = () => f() + matrix();
  }
  /* ---- đề xuất phụ cấp ---- */
  let dx = null;
  const CACH = [
      ['ngay', 'Mỗi ngày đi làm'],
      ['', 'Mức tháng, chia ngày công'],
      ['thang', 'Mỗi tháng, cố định'],
    ],
    chonTu = (L, v) =>
      L.map(q => '<option value="' + E(q[0]) + '"' + (q[0] === v ? ' selected' : '') + '>' + E(q[1]) + '</option>').join(''),
    chonPC = () => dx.ds.filter(q => q.chon && KT.num(q.so) > 0),
    tacDong = () => {
      const k = KT.lg.thuPC(dx.e, dx.ym, chonPC()),
        d = (t, c) =>
          '<tr><td>' +
          t +
          '</td><td class="r">' +
          (F(k.truoc[c]) || '0') +
          '</td><td class="r"><b>' +
          (F(k.sau[c]) || '0') +
          '</b></td></tr>';
      return (
        '<table class="t"><thead><tr><th>Tháng ' +
        dx.ym.slice(5) +
        '/' +
        dx.ym.slice(0, 4) +
        '</th><th class="r">Hiện tại</th><th class="r">Sau khi thêm</th></tr></thead><tbody>' +
        d('Tổng thu nhập', 'tong') +
        d('Lương đóng bảo hiểm', 'baseBH') +
        d('Thu nhập miễn thuế', 'mienThue') +
        d('Thu nhập chịu thuế', 'tnct') +
        d('Thuế TNCN', 'tncn') +
        d('Thực lĩnh', 'thucLinh') +
        d('Tổng chi phí công ty', 'chiPhiDN') +
        '</tbody></table>'
      );
    },
    moDX = () => {
      const N = S().employees.filter(e => H.activeIn(e, dx.ym) && !e.tapThe),
        dong = (q, i) =>
          '<tr><td><label class="chk25"><input type="checkbox" data-c="dxsua" data-i="' +
          i +
          '" data-k="chon"' +
          (q.chon ? ' checked' : '') +
          '> ' +
          E(q.ten) +
          '</label><div class="muted small">' +
          E(q.note) +
          '</div></td><td class="r"><input class="num" size="9" data-c="dxsua" data-i="' +
          i +
          '" data-k="so" value="' +
          (q.so ? F(q.so) : '') +
          '" aria-label="Mức ' +
          E(q.ten) +
          '"></td><td><select data-c="dxsua" data-i="' +
          i +
          '" data-k="cach" aria-label="Cách tính ' +
          E(q.ten) +
          '">' +
          chonTu(CACH, q.cach) +
          '</select></td><td>' +
          badge(q) +
          '</td></tr>',
        bang = L =>
          '<table class="t"><thead><tr><th>Khoản</th><th class="r">Mức</th><th>Cách tính</th><th>Bảo hiểm, thuế</th></tr></thead><tbody>' +
          L +
          '</tbody></table>',
        hang = L => dx.ds.map((q, i) => (L(q) ? dong(q, i) : '')).join('');
      UI.modal(
        'Đề xuất phụ cấp',
        '<div class="row"><label class="f">Nhân viên<select data-c="dxng">' +
          chonTu(
            N.map(e => [e.code, e.name + (e.chucDanh ? ', ' + e.chucDanh : '')]),
            dx.e.code,
          ) +
          '</select></label><p style="flex:1">Gợi ý cho nhóm <b>' +
          E(dx.nhom) +
          '</b>' +
          (dx.e.chucDanh ? '' : ' vì chưa khai chức danh') +
          '. Mức là số gợi ý, sửa theo quy chế công ty.</p></div>' +
          bang(hang(q => q.chinh)) +
          '<details class="phu35"><summary>Các khoản khác có thể thêm</summary>' +
          bang(hang(q => !q.chinh)) +
          '</details><div class="notice small"><b>Tính theo ngày đi làm</b> thì khoản lên xuống theo số ngày có mặt, nghỉ phép và lễ không có. Cách này cho thấy đây là tiền hỗ trợ đi làm, không phải lương cố định, nên hợp với ăn ca, xăng xe. Cách tính không tự làm khoản đó được miễn thuế: ăn ca, điện thoại miễn trong mức quy định; xăng xe khoán hằng tháng vẫn chịu thuế TNCN. Muốn không tính bảo hiểm thì ghi thành mục riêng trong hợp đồng.</div><div id="dxtd">' +
          tacDong() +
          '</div><label class="chk25"><input type="checkbox" id="dxcung"> Áp dụng cho mọi người cùng chức danh</label><label class="chk25"><input type="checkbox" id="dxthat"> Công ty có trả thật các khoản này, đã hoặc sẽ ghi trong hợp đồng, quy chế</label>',
        '<button class="btn" data-a="close">Để sau</button><button class="btn pri" data-a="dxok">Đưa vào bảng lương</button>',
        true,
      );
    };
  UI.act.dxpc = el => {
    const moi = KT.lg.nguoiMoi();
    if (moi.length && !S().employees.length) {
      KT.snapshot();
      moi.forEach(KT.lg.taoNguoi);
      KT.touch(true);
      UI.render();
    }
    const ym = UI.P().to.slice(0, 7),
      N = S().employees.filter(e => H.activeIn(e, ym) && !e.tapThe),
      e = N.find(x => el && x.code === el.dataset.k) || N.find(x => !(x.khoan || []).length) || N[0];
    if (!e) return UI.toast('Chưa có nhân viên trong tháng này');
    dx = Object.assign({ e, ym }, KT.lg.deXuatPC(e, ym));
    moDX();
  };
  UI.chg.dxng = el => UI.act.dxpc({ dataset: { k: el.value } });
  UI.chg.dxsua = el => {
    const q = dx.ds[+el.dataset.i],
      k = el.dataset.k;
    q[k] = k === 'chon' ? el.checked : k === 'so' ? KT.num(el.value) : el.value;
    if (k === 'so') {
      el.value = F(q.so);
      if (q.loai === 'dt') q.tran = q.so; // mức khoán ghi trong quy chế
    }
    UI.$('#dxtd').innerHTML = tacDong();
  };
  UI.act.dxok = () => {
    const ds = chonPC();
    if (!ds.length) return UI.toast('Chọn ít nhất một khoản và nhập mức');
    if (!UI.$('#dxthat').checked) return UI.toast('Đánh dấu xác nhận công ty có trả thật');
    const cd = dx.e.chucDanh || '',
      N =
        UI.$('#dxcung').checked && cd
          ? S().employees.filter(e => H.activeIn(e, dx.ym) && e.chucDanh === cd)
          : [S().employees.find(e => e.code === dx.e.code)];
    KT.snapshot();
    let n = 0;
    N.forEach(e => {
      const co = new Set(H.khoanActive(e, dx.ym).map(k => k.loai));
      e.khoan = (e.khoan || []).concat(ds.filter(q => !co.has(q.loai)).map(q => (n++, KT.lg.khoanTu(q, dx.ym))));
    });
    KT.logAct('Thêm ' + n + ' khoản phụ cấp cho ' + N.length + ' người', n);
    KT.touch(true);
    UI.closeModal();
    UI.render();
    UI.modal(
      'Đã đưa vào bảng lương',
      '<p>Đã thêm ' +
        n +
        ' khoản cho ' +
        N.length +
        ' người, từ tháng ' +
        dx.ym.slice(5) +
        '/' +
        dx.ym.slice(0, 4) +
        '. Bảng lương, phiếu lương, bảo hiểm và thuế TNCN đã tính theo. Tháng lương ghi tay trong Sổ PS thì vào Phiếu lương để ghi lại bút toán.</p><p>Giấy tờ cần có:</p><div class="row"><button class="btn" data-a="mauin" data-k="pl_hdld" data-d="l28:' +
        E(dx.e.code + '|' + dx.ym) +
        '">Soạn phụ lục hợp đồng</button><button class="btn" data-a="mauin" data-k="qc_luong">Soạn quy chế lương</button></div>',
      '<button class="btn pri" data-a="close">Xong</button>',
    );
  };
  UI.act.clview2 = () => UI.act.clview({ dataset: { k: 'pc' } });

  /* ---- màn hình Phân loại thu nhập ---- */
  UI.route('phanloai', 'Phân loại thu nhập', 'Nhân sự – bảo hiểm', false, () => {
    const cat = H.pcCat(),
      nh = [...new Set(cat.map(x => x.nhom))];
    const th = x =>
      '<select data-c="pcdef" data-l="' +
      x.loai +
      '" data-k="thue">' +
      [
        ['ct', 'Chịu thuế'],
        ['tran', 'Miễn đến mức'],
        ['mien', 'Miễn toàn bộ'],
      ]
        .map(o => '<option value="' + o[0] + '"' + (x.thue === o[0] ? ' selected' : '') + '>' + o[1] + '</option>')
        .join('') +
      '</select>';
    const rows = nh
      .map(
        g =>
          '<tr><td colspan="5" style="background:var(--surface2)"><b>' +
          E(g) +
          '</b></td></tr>' +
          cat
            .filter(x => x.nhom === g)
            .map(
              x =>
                '<tr><td>' +
                E(x.ten) +
                '</td><td class="c"><input type="checkbox" data-c="pcdef" data-l="' +
                x.loai +
                '" data-k="bh"' +
                (x.bh ? ' checked' : '') +
                '></td><td>' +
                th(x) +
                '</td><td><input class="num" size="10" data-c="pcdef" data-l="' +
                x.loai +
                '" data-k="tran" value="' +
                (x.thue === 'tran' ? F(KT.num(x.tran)) : '') +
                '" placeholder="mức/tháng"></td><td class="muted small">' +
                E(x.note) +
                '</td></tr>',
            )
            .join(''),
      )
      .join('');
    const fixed = H.FIXED.map(
      x =>
        '<tr><td>' +
        E(x.ten) +
        '</td><td class="c">' +
        (x.bh ? '✔' : '') +
        '</td><td>' +
        THUE[x.thue][0] +
        '</td><td></td><td class="muted small">' +
        E(x.note) +
        '</td></tr>',
    ).join('');
    return (
      '<div class="ph"><div><h1>Phân loại thu nhập</h1><div class="sub">Khoản nào tính vào lương đóng bảo hiểm, khoản nào chịu thuế thu nhập cá nhân.</div></div></div>' +
      '<div class="grid g3"><div class="card"><h2>Tính vào lương đóng BH</h2><p class="muted small">Mức lương theo công việc, phụ cấp lương và các khoản bổ sung có số tiền xác định, trả thường xuyên, ghi trong hợp đồng lao động (Luật BHXH 2024, Nghị định 158/2025). Sau đó kẹp giữa sàn và trần.</p></div><div class="card"><h2>Chịu thuế TNCN</h2><p class="muted small">Mọi khoản có tính chất tiền lương, tiền công, kể cả thưởng và phụ cấp, trừ khoản được miễn (ăn giữa ca có trần, làm thêm giờ, công tác phí theo quy chế…).</p></div><div class="card"><h2>Được trừ khi tính thuế</h2><p class="muted small">Bảo hiểm bắt buộc người lao động đóng, giảm trừ gia cảnh, bảo hiểm hưu trí bổ sung và nhân thọ có trần.</p></div></div>' +
      '<div class="card"><h2>Danh mục phụ cấp, hỗ trợ (sửa được)</h2><div class="notice warn small">Đây là phân loại mặc định để khi thêm khoản cho nhân viên không phải chọn lại; từng nhân viên vẫn sửa riêng được. Hãy đối chiếu quy chế công ty, hợp đồng lao động và văn bản hiện hành, nhất là các khoản xăng xe, điện thoại, nhà ở, trang phục.</div><div class="tw" style="margin-top:8px"><table class="t"><thead><tr><th>Khoản</th><th class="c">Tính BH</th><th>Thuế TNCN</th><th>Mức miễn</th><th>Ghi chú</th></tr></thead><tbody>' +
      rows +
      '</tbody></table></div><div class="row" style="margin-top:8px"><button class="btn" data-a="pcreset">Khôi phục mặc định</button></div></div>' +
      '<div class="card"><h2>Các khoản cố định trong bảng lương</h2><div class="tw"><table class="t"><thead><tr><th>Khoản</th><th class="c">Tính BH</th><th>Thuế TNCN</th><th></th><th>Ghi chú</th></tr></thead><tbody>' +
      fixed +
      '</tbody></table></div></div>'
    );
  });
  UI.chg.pcdef = el => {
    const o = (S().company.pcDef = S().company.pcDef || {});
    const l = el.dataset.l,
      k = el.dataset.k;
    const r = (o[l] = o[l] || {});
    if (el.type === 'checkbox') r[k] = el.checked ? 1 : 0;
    else if (k === 'tran') {
      /* gõ mức tức là chọn “Miễn đến mức”; xóa mức thì về chịu thuế */
      r[k] = KT.num(el.value);
      r.thue = r[k] ? 'tran' : 'ct';
    } else r[k] = el.value;
    KT.touch(true);
  };
  UI.act.pcreset = () =>
    UI.ask(
      'Khôi phục phân loại mặc định? Các chỉnh sửa danh mục phụ cấp sẽ bị xóa; phân loại đã gán cho từng nhân viên giữ nguyên.',
      'Khôi phục',
      () => {
        delete S().company.pcDef;
        KT.touch(true);
      },
    );
})(typeof globalThis !== 'undefined' ? globalThis : window);
