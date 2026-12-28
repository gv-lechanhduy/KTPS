// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== GIAO DIỆN: in danh mục, đối chiếu công nợ, khởi tạo công ty mới =====
   - Nút “In, xuất Excel” ở mọi danh mục (văn bản trong dmdoc.js)
   - Hộp “Đối chiếu công nợ”: biên bản một đối tượng hoặc hàng loạt
   - Hộp “Công ty mới thành lập”: thang lương đề xuất, chủ sở hữu, bút toán góp vốn, việc cần làm tháng đầu (starter.js) */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    E = KT.esc,
    S = () => KT.S;

  UI.dmBtns = id =>
    '<button class="btn' +
    (UI.sub.dmpv ? ' pri' : '') +
    '" data-a="dmpv" title="Hiện bản trình bày chuẩn của danh mục ngay bên dưới">' +
    (UI.sub.dmpv ? 'Ẩn xem trước' : 'Xem trước') +
    '</button><button class="btn" data-a="dmprint" title="Xem trước, in, tải file HTML hoặc Excel">In, xuất Excel</button>' +
    (id === 'dt' ? '<button class="btn" data-a="dmdc">Đối chiếu công nợ</button>' : '') +
    (id === 'tl'
      ? '<button class="btn" data-a="tlsug" title="Thêm các thang lương mẫu theo lương tối thiểu vùng, không ghi đè thang đã có">Thêm thang lương đề xuất</button>'
      : '') +
    (id === 'tl' || id === 'dk' || id === 'nv' ? '<button class="btn" data-a="starter">Công ty mới thành lập</button>' : '');
  UI.act.dmpv = () => {
    UI.sub.dmpv = !UI.sub.dmpv;
    UI.render();
  };
  {
    const r = UI.routes.dm;
    if (r) {
      const f = r.fn;
      r.fn = () => {
        let h = f();
        if (UI.sub.dmpv && (UI.sub.dm || 'dt') !== 'dh') {
          const id = UI.sub.dm || 'dt',
            fa = (UI.sub.dmfa || {})[id];
          try {
            h +=
              '<div class="card"><div class="row"><h2 style="margin:0">Xem trước bản in</h2><span class="sp"></span><button class="btn sm" data-a="dmprint">In, xuất Excel</button></div><div style="background:#fff;color:#000;overflow:auto;margin-top:8px;border:1px solid var(--line)">' +
              KT.dmdoc.list(id, { type: fa && fa !== 'all' ? fa : '' }) +
              '</div></div>';
          } catch (e) {}
        }
        return h;
      };
    }
  }
  /* Hàng hóa, vật tư: bảng nhập – xuất – tồn theo kỳ chọn, xem ngay dưới danh mục */
  {
    const r = UI.routes.dm;
    if (r) {
      const f = r.fn;
      r.fn = () => {
        let h = f();
        if ((UI.sub.dm || 'dt') === 'vt') {
          const o = (UI.sub.nxt = Object.assign({ pk: 'global' }, UI.sub.nxt)),
            p = UI.khP(o);
          let t = '';
          try {
            t = UI.report(KT.rep.nxt(p.from, p.to)) || '';
          } catch (e) {
            t = '';
          }
          const L = KT.compute(),
            tr = ['151', '157', '113'].map(a => [a, Math.round(L.bal(a, p.to))]).filter(x => x[1]);
          h +=
            UI.khBar(o, p, 'nxt').replace('Kỳ thống kê', 'Kỳ nhập – xuất – tồn') +
            '<div class="card"><div class="row"><h2 style="margin:0">Bảng tổng hợp nhập – xuất – tồn (S11-DN)</h2><span class="sp"></span><button class="btn sm" data-a="nxtprint">In, xuất Excel</button><button class="btn sm" data-a="openbook" data-b=\'{"r":"thekho"}\'>Thẻ kho</button></div>' +
            (tr.length
              ? '<div class="notice small" style="margin-top:8px">Cuối kỳ còn: ' +
                tr
                  .map(
                    x =>
                      (x[0] === '151'
                        ? 'hàng đang đi đường (151) '
                        : x[0] === '157'
                          ? 'hàng gửi đi bán (157) '
                          : 'tiền đang chuyển (113) ') + KT.f(x[1]),
                  )
                  .join(' · ') +
                '. Các khoản này chưa vào bảng nhập – xuất – tồn vì hàng chưa về kho hoặc chưa giao.</div>'
              : '') +
            '<div style="background:#fff;color:#000;overflow:auto;margin-top:8px;border:1px solid var(--line)">' +
            (t || '<p style="padding:16px">Chưa có phát sinh nhập, xuất kho trong kỳ.</p>') +
            '</div></div>';
        }
        return h;
      };
    }
  }
  UI.act.nxtprint = () => {
    const p = UI.khP(UI.sub.nxt || {}),
      html = UI.report(KT.rep.nxt(p.from, p.to)) || '';
    UI.preview('Nhập xuất tồn ' + p.label, html, {
      name: 'nhap-xuat-ton',
      excel: () => UI.xlsDirect('nhap-xuat-ton', 'Nhập xuất tồn ' + p.label, html),
    });
  };
  /* Đơn hàng, công trình: bảng tình hình thực hiện luôn hiện dưới danh mục (doanh thu, chi phí tập hợp, dở dang, trạng thái) */
  {
    const r = UI.routes.dm;
    if (r) {
      const f = r.fn;
      r.fn = () => {
        let h = f();
        if ((UI.sub.dm || 'dt') === 'dh') {
          let t = '';
          try {
            t = KT.dmdoc.list('dh');
          } catch (e) {}
          h +=
            '<div class="card"><div class="row"><h2 style="margin:0">Tình hình thực hiện đơn hàng, công trình</h2><span class="sp"></span><button class="btn sm" data-a="dmprint">In, xuất Excel</button></div><div class="muted small" style="margin:4px 0 8px">Số liệu tính từ sổ PS theo mã đơn hàng gắn trên từng dòng: doanh thu (511), chi phí tập hợp vào 154, giá vốn 632 đã kết chuyển, chi phí còn dở dang. Sản xuất dở dang khi chưa nhập kho thành phẩm; công trình, dịch vụ dở dang đến ngày nghiệm thu / hoàn thành.</div><div style="background:#fff;color:#000;overflow:auto;border:1px solid var(--line)">' +
            t +
            '</div></div>';
        }
        return h;
      };
    }
  }
  UI.act.dmprint = () => {
    const id = UI.sub.dm || 'dt',
      fa = (UI.sub.dmfa || {})[id],
      d = KT.dmdoc.IDS.find(x => x.id === id);
    if (!d) return;
    const html = KT.dmdoc.list(id, { type: fa && fa !== 'all' ? fa : '' });
    UI.preview(d.name, html, { name: 'danh-muc-' + id, excel: () => UI.xlsDirect('danh-muc-' + id, d.name, html) });
  };

  /* ---------- đối chiếu công nợ ---------- */
  const dc = () =>
    (UI.sub.dc = Object.assign(
      { code: '', from: (KT.compute().last || D.today()).slice(0, 4) + '-01-01', to: KT.compute().last || D.today() },
      UI.sub.dc,
    ));
  UI.act.dmdc = () => {
    const o = dc();
    KT.compute();
    const opts =
      '<option value="">Chọn đối tượng…</option><option value="*131">Tất cả khách hàng có công nợ (TK 131)</option><option value="*331">Tất cả nhà cung cấp có công nợ (TK 331)</option>' +
      S()
        .partners.filter(p => ['KH', 'NCC', 'KHNCC'].includes(p.type || 'KH'))
        .map(
          p =>
            '<option value="' + E(p.code) + '"' + (o.code === p.code ? ' selected' : '') + '>' + E(p.code + ' – ' + p.name) + '</option>',
        )
        .join('');
    UI.modal(
      'Đối chiếu công nợ',
      '<p class="muted small" style="margin:0 0 8px">Lập biên bản đối chiếu công nợ gửi khách hàng hoặc nhà cung cấp xác nhận: số dư đầu kỳ, từng chứng từ, hóa đơn, số dư cuối kỳ, hai bên ký. Số liệu lấy từ sổ chi tiết công nợ nên luôn khớp sổ.</p><div class="grid2"><label class="f" style="grid-column:1/-1">Đối tượng<select data-c="dcf" data-k="code">' +
        opts +
        '</select></label><label class="f">Từ ngày<input type="date" data-c="dcf" data-k="from" value="' +
        E(o.from) +
        '"></label><label class="f">Đến ngày<input type="date" data-c="dcf" data-k="to" value="' +
        E(o.to) +
        '"></label></div><p class="muted small">Gửi hàng loạt: chọn “Tất cả”, mỗi đối tượng một biên bản, một trang.</p>',
      '<button class="btn" data-a="close">Đóng</button><button class="btn pri" data-a="dcgo">Xem trước, in, xuất Excel</button>',
    );
  };
  UI.chg.dcf = el => {
    dc()[el.dataset.k] = el.value;
  };
  UI.act.dcgo = () => {
    const o = dc();
    if (!o.code) {
      UI.toast('Chọn đối tượng cần đối chiếu');
      return;
    }
    if (!(D.parse(o.from) && D.parse(o.to)) || o.from > o.to) {
      UI.toast('Khoảng ngày chưa hợp lệ');
      return;
    }
    const all = o.code[0] === '*';
    const html = all ? KT.dmdoc.doichieuAll(o.code.slice(1), o.from, o.to) : KT.dmdoc.doichieu(o.code, o.from, o.to);
    if (!html) {
      UI.toast('Không có đối tượng nào có công nợ trong khoảng ngày này');
      return;
    }
    UI.closeModal();
    const nm = 'Biên bản đối chiếu công nợ ' + (all ? (o.code === '*131' ? 'phải thu' : 'phải trả') : o.code);
    UI.preview(nm, html, {
      name: 'doi-chieu-cong-no-' + o.code.replace('*', 'tk'),
      excel: () => UI.xlsDirect('doi-chieu-cong-no', nm, html),
    });
  };

  /* ---------- công ty mới thành lập ---------- */
  const st = () => {
    const c = S().company;
    return (UI.sub.st = Object.assign(
      {
        nganh: c.loaiHinh || 'TM',
        vung: c.vung || 2,
        kyGTGT: 'quy',
        ten: '',
        ma: 'CSH01',
        von: '',
        daGop: '',
        tk: '112',
        ng: D.today(),
        thang: true,
      },
      UI.sub.st,
    ));
  };
  UI.act.tlsug = () => {
    KT.snapshot();
    const n = KT.starter.addScales();
    if (n) {
      KT.touch();
      UI.render();
      UI.toast('Đã thêm ' + n + ' thang lương đề xuất. Chỉnh mức lương theo thang bảng lương công ty đã đăng ký.');
    } else UI.toast('Đã có đủ các thang đề xuất (mã LDPT, CN, NV, QL).');
  };
  UI.act.starter = () => {
    const o = st(),
      sc = KT.starter.scales(o.vung);
    const sel = (k, opts) =>
      '<select data-c="stf" data-k="' +
      k +
      '">' +
      opts
        .map(a => '<option value="' + a[0] + '"' + (String(o[k]) === String(a[0]) ? ' selected' : '') + '>' + E(a[1]) + '</option>')
        .join('') +
      '</select>';
    UI.modal(
      'Công ty mới thành lập: khởi tạo nhanh',
      '<p class="muted small" style="margin:0 0 8px">Công ty mới không có số dư đầu kỳ: vốn góp ghi bằng bút toán góp vốn (Nợ 111 hoặc 112 / Có 4111) ở Sổ PS. Hộp này tạo sẵn các mục ban đầu; mọi thứ chỉnh được sau và hoàn tác được.</p>' +
        '<div class="grid2"><label class="f">Loại hình kinh doanh' +
        sel('nganh', [
          ['TM', 'Thương mại'],
          ['SX', 'Sản xuất'],
          ['DV', 'Dịch vụ'],
          ['XL', 'Xây lắp, dự án'],
          ['TH', 'Tổng hợp'],
        ]) +
        '</label><label class="f">Vùng (lương tối thiểu)' +
        sel('vung', [
          [1, 'Vùng I'],
          [2, 'Vùng II'],
          [3, 'Vùng III'],
          [4, 'Vùng IV'],
        ]) +
        '</label>' +
        '<label class="f">Kỳ kê khai thuế GTGT' +
        sel('kyGTGT', [
          ['quy', 'Theo quý (doanh thu năm trước dưới 50 tỷ)'],
          ['thang', 'Theo tháng'],
        ]) +
        '</label><label class="f">Ngày góp vốn<input type="date" data-c="stf" data-k="ng" value="' +
        E(o.ng) +
        '"></label>' +
        '<label class="f">Người góp vốn (chủ sở hữu)<input data-c="stf" data-k="ten" value="' +
        E(o.ten) +
        '" placeholder="Họ tên hoặc tên tổ chức"></label><label class="f">Mã<input data-c="stf" data-k="ma" value="' +
        E(o.ma) +
        '"></label>' +
        '<label class="f">Vốn điều lệ<input class="num" data-c="stf" data-k="von" value="' +
        E(o.von) +
        '" placeholder="0"></label><label class="f">Đã góp lần này<input class="num" data-c="stf" data-k="daGop" value="' +
        E(o.daGop) +
        '" placeholder="0"></label>' +
        '<label class="f">Góp vào' +
        sel('tk', [
          ['112', 'Tiền gửi ngân hàng (112)'],
          ['111', 'Tiền mặt (111)'],
        ]) +
        '</label><label class="f" style="flex-direction:row;align-items:center;gap:6px"><input type="checkbox" data-c="stf" data-k="thang"' +
        (o.thang ? ' checked' : '') +
        '> Thêm thang lương đề xuất</label></div>' +
        '<div class="small" style="margin-top:8px"><b>Thang lương đề xuất</b> (lương tối thiểu vùng ' +
        KT.f(KT.starter.minWage(o.vung)) +
        ' đồng/tháng): ' +
        sc.map(g => E(g.code) + ' từ ' + KT.f(g.min)).join('; ') +
        '. Chỉ là điểm xuất phát, chỉnh theo thang bảng lương công ty đăng ký.</div>' +
        '<div class="small" style="margin-top:8px"><b>Việc nên làm trong tháng đầu</b><ul style="margin:4px 0 0 18px;padding:0">' +
        KT.starter.CHECKLIST.map(x => '<li><b>' + E(x[0]) + '.</b> ' + E(x[1]) + '</li>').join('') +
        '</ul></div>',
      '<button class="btn" data-a="close">Đóng</button><button class="btn pri" data-a="stgo">Khởi tạo</button>',
    );
  };
  UI.chg.stf = el => {
    const k = el.dataset.k;
    st()[k] = el.type === 'checkbox' ? el.checked : el.value;
    if (k === 'vung') UI.act.starter();
  };
  UI.act.stgo = () => {
    const o = st();
    if (KT.num(o.daGop) > 0 && (!o.ten.trim() || !D.parse(o.ng))) {
      UI.toast('Muốn ghi bút toán góp vốn, nhập tên người góp vốn và ngày góp');
      return;
    }
    const r = KT.starter.run(o);
    UI.closeModal();
    UI.render();
    UI.toast('Đã khởi tạo: ' + r.dong + ' bút toán góp vốn, ' + r.thang + ' thang lương, ' + r.dt + ' chủ sở hữu.');
  };
})(window);
