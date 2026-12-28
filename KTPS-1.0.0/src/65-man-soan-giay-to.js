// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== GIAO DIỆN: soạn giấy tờ, ghi giấy tờ bên ngoài đã nhận, sổ quản lý từng tờ · tên dùng riêng có đuôi 27 ===== */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    HS = KT.hs,
    MAU = KT.mau,
    D = KT.d,
    E = KT.esc,
    $ = UI.$,
    S = () => KT.S,
    f = KT.f,
    nz = KT.imp.norm;
  const sua = g => {
    KT.snapshot();
    g();
    KT.touch(true);
    UI.render();
  };
  const pill = r => '<span class="pill ' + HS.TT[r.tt][1] + '">' + HS.TT[r.tt][0] + '</span>';

  /* ================= SOẠN MẪU ================= */
  let soan = null; // tờ đang soạn: { id (đã có trong sổ), mau, d, gt, x, so, lap }
  const giay = () =>
    soan.r
      ? HS.html(Object.assign({}, soan.r, { so: soan.so, lap: soan.lap }))
      : MAU.html(soan.mau, Object.assign({}, soan.x, { so: soan.so, lap: soan.lap }));
  const moSoan = () => {
    const khoa = soan.r && soan.r.tt !== 'nhap',
      m = MAU.M[soan.mau],
      nut = { dataset: { k: soan.mau, d: soan.d, gt: soan.gt } };
    UI.modal(
      m.t + (m.so ? ' (mẫu ' + m.so + ')' : ''),
      (soan.r
        ? ''
        : UI.lech36(KT.du.xet(Object.assign({}, soan.x, { mau: soan.mau, lap: soan.lap, gt: soan.gt })), () => UI.act.mauin(nut))) +
        '<div class="row soan27"><label class="f">Số<input id="s27so" value="' +
        E(soan.so) +
        '" size="14"' +
        (khoa ? ' disabled' : '') +
        '></label><label class="f">Ngày lập<input id="s27ngay" data-c="s27ngay" value="' +
        D.fmt(soan.lap) +
        '" size="11"' +
        (khoa ? ' disabled' : '') +
        '></label><span class="muted" style="flex:1">' +
        (khoa
          ? 'Tờ này đã phát hành nên không sửa. Sai thì hủy rồi lập tờ mới.'
          : 'Bấm vào giấy để gõ thẳng vào chỗ chấm. Chỗ còn trống có thể điền tay sau khi in.') +
        '</span>' +
        (KT.dan.coPhieu(giay()) ? UI.chonKho40() : '') +
        '</div><div class="giay27" id="s27giay"' +
        (khoa ? '' : ' contenteditable="true" spellcheck="false" role="textbox" aria-multiline="true" aria-label="Nội dung giấy tờ"') +
        '>' +
        HS.sach(giay()) +
        '</div>',
      '<button class="btn" data-a="close">Đóng</button><button class="btn" data-a="s27pdf">Tải PDF</button>' +
        (khoa
          ? '<button class="btn pri" data-a="s27in">In lại</button>'
          : '<button class="btn" data-a="s27in" data-thu="1">In thử, không lưu</button><button class="btn" data-a="s27luu">Lưu nháp</button><button class="btn pri" data-a="s27luu" data-in="1">Lưu vào sổ và in</button>'),
      true,
    );
  };
  UI.act.mauin = el => {
    const k = el.dataset.k,
      d = el.dataset.d || '',
      lap = D.today();
    soan = { mau: k, d, gt: el.dataset.gt || '', x: UI.duMau(k, d), lap, so: HS.soMoi(k, lap.slice(0, 4)) };
    moSoan();
  };
  UI.act.hsmo = el => {
    const r = HS.tim(el.dataset.id);
    if (!r) return;
    if (!r.mau) {
      UI.act.hsnhan({ dataset: { id: r.id } });
      return;
    }
    soan = { r, mau: r.mau, so: r.so, lap: r.lap, gt: r.gt, d: r.ct };
    moSoan();
  };
  /* đổi ngày lập: cập nhật mọi chỗ ghi ngày lập trên giấy, giữ nguyên phần đã gõ */
  UI.chg.s27ngay = el => {
    const d = D.parse(el.value);
    if (!d) {
      el.value = D.fmt(soan.lap);
      return;
    }
    const g = $('#s27giay'),
      moi = 'gày ' + d.slice(8) + ' tháng ' + d.slice(5, 7) + ' năm ' + d.slice(0, 4);
    g.querySelectorAll('i').forEach(i => {
      if (/^[Nn]gày \S+ tháng \S+ năm \S+$/.test(i.textContent)) i.textContent = i.textContent.charAt(0) + moi;
    });
    soan.lap = d;
  };
  const inGiay = h => UI.printHtml(HS.sach(h));
  UI.act.s27pdf = () => UI.taiPdf(HS.sach($('#s27giay').innerHTML), MAU.M[soan.mau].t + ' ' + ($('#s27so').value.trim() || ''));
  UI.act.s27in = () => inGiay($('#s27giay').innerHTML);
  UI.act.s27luu = el => {
    const h = $('#s27giay').innerHTML,
      so = $('#s27so').value.trim(),
      d = D.parse($('#s27ngay').value);
    if (!so || !d) {
      UI.toast('Cần có số và ngày lập');
      return;
    }
    if (HS.ds().some(r => r.so === so && r !== soan.r)) {
      UI.toast('Số ' + so + ' đã dùng cho tờ khác');
      return;
    }
    let moi;
    const nhap = UI.laCho30(soan.d);
    KT.snapshot();
    const giayMoi = h.replace(/(Số: )<b>[^<]*<\/b>/, '$1<b>' + E(so) + '</b>');
    if (soan.r) {
      moi = soan.r;
      Object.assign(moi, { so, lap: d, h: HS.sach(giayMoi) });
    } else moi = HS.them({ mau: soan.mau, x: soan.x, so, lap: d, gt: soan.gt, ct: /\|/.test(soan.d) ? soan.d : '', h: giayMoi });
    if (el.dataset.in) HS.doi(moi, 'choky');
    if (nhap) UI.them30(soan.d, moi.id);
    KT.touch(true);
    UI.closeModal();
    UI.ve30(soan.d);
    if (el.dataset.in) inGiay(moi.h);
    UI.toast(so + (el.dataset.in ? ' đã vào sổ, đang chờ ký' : ' đã lưu nháp'));
  };
  /* giấy tờ soạn lúc đang nhập: ghi sổ xong thì gắn vào đúng chứng từ vừa ghi */
  ['wzsave', 'lapsave'].forEach(a => {
    const g = UI.act[a];
    if (!g) return;
    UI.act[a] = function () {
      const ids = UI.wz && UI.wz.hs27,
        n = S().journal.length,
        r = g.apply(this, arguments),
        l = S().journal[n];
      if (ids && l) {
        ids
          .map(HS.tim)
          .filter(q => q && !q.ct)
          .forEach(q => {
            q.ct = KT.vdk(l.ct, l.ng);
            HS.doi(q, q.tt);
          });
        KT.touch(true);
      }
      return r;
    };
  });

  /* ================= GIẤY TỜ BÊN NGOÀI ĐÃ NHẬN ================= */
  UI.act.hsnhan = el => {
    const r = el.dataset.id ? HS.tim(el.dataset.id) : null,
      t = r ? r.gt || r.ten : el.dataset.t || '';
    UI.modal(
      'Giấy tờ nhận từ bên ngoài',
      '<div class="form"><label class="f w2">Tên giấy tờ<input id="n27ten" value="' +
        E(r ? r.ten : t) +
        '"></label><label class="f">Số, ký hiệu<input id="n27so" value="' +
        E(r ? r.so : '') +
        '"></label><label class="f">Ngày trên giấy<input id="n27ngay" placeholder="dd/mm/yyyy" value="' +
        (r ? D.fmt(r.lap) : '') +
        '"></label><label class="f">Bên cấp<input id="n27dt" value="' +
        E(r ? r.dt : '') +
        '"></label><label class="f">Bản<select id="n27ban">' +
        ['Bản gốc', 'Bản điện tử', 'Bản chụp có xác nhận', 'Bản chụp']
          .map(q => '<option' + (r && r.ban === q ? ' selected' : '') + '>' + q + '</option>')
          .join('') +
        '</select></label><label class="f">Nơi lưu<input id="n27luu" value="' +
        E(r ? r.luu : '') +
        '" placeholder="Tủ 1, quyển 3"></label><label class="f">Tên file, đường dẫn<input id="n27file" value="' +
        E(r ? r.file : '') +
        '"></label></div>' +
        (t ? '<p class="muted">Lấy ở đâu: ' + E(KT.nguon(t).noi) + '</p>' : ''),
      '<button class="btn" data-a="close">Hủy</button><button class="btn" data-a="n27ok" data-tt="cho" data-id="' +
        (r ? r.id : '') +
        '" data-d="' +
        E(el.dataset.d || '') +
        '" data-t="' +
        E(t) +
        '">Chưa nhận, nhắc sau</button><button class="btn pri" data-a="n27ok" data-tt="xong" data-id="' +
        (r ? r.id : '') +
        '" data-d="' +
        E(el.dataset.d || '') +
        '" data-t="' +
        E(t) +
        '">Đã nhận, vào sổ</button>',
    );
  };
  const ghi30 = (g, d) => {
    KT.snapshot();
    g();
    KT.touch(true);
    UI.ve30(d);
  };
  UI.act.n27ok = el => {
    const g = k => $('#n27' + k).value.trim(),
      d = D.parse(g('ngay')),
      tt = el.dataset.tt;
    if (!g('ten')) {
      UI.toast('Chưa ghi tên giấy tờ');
      return;
    }
    if (tt === 'xong' && !d) {
      UI.toast('Ghi ngày trên giấy tờ');
      return;
    }
    const o = { ten: g('ten'), so: g('so'), lap: d || D.today(), dt: g('dt'), luu: g('luu'), file: g('file') },
      ban = g('ban'),
      cho = UI.laCho30(el.dataset.d);
    UI.closeModal();
    ghi30(() => {
      let r = el.dataset.id && HS.tim(el.dataset.id);
      if (r) Object.assign(r, o);
      else r = HS.them(Object.assign(o, { ct: cho ? '' : el.dataset.d, gt: el.dataset.t, tt: 'cho' }));
      r.ban = ban;
      HS.doi(r, tt);
      if (cho) UI.them30(el.dataset.d, r.id);
    }, el.dataset.d);
  };

  /* ================= SỔ QUẢN LÝ ================= */
  const so = () => (UI.sub.s27 = UI.sub.s27 || { n: '', tt: '', q: '', l: '' });
  UI.chg.s27loc = el => {
    so()[el.dataset.k] = el.value;
    UI.render();
  };
  UI.chg.s27tim = el => {
    so().q = el.value;
    const p = el.selectionStart;
    UI.render();
    const i = $('#s27tim');
    if (i) {
      i.focus();
      i.setSelectionRange(p, p);
    }
  };
  UI.chg.s27luu = el => {
    const r = HS.tim(el.dataset.id);
    KT.snapshot();
    r.luu = el.value.trim();
    KT.touch(true);
  };
  UI.act.s27xong = el => {
    const r = HS.tim(el.dataset.id),
      t = HS.thieu(r).filter(q => !/chỗ chấm/.test(q)),
      cham = HS.thieu(r).find(q => /chỗ chấm/.test(q));
    if (t.length) {
      UI.toast('Chưa đủ nội dung bắt buộc: ' + t.join(', '));
      return;
    }
    UI.modal(
      'Đã ký đủ ' + r.so,
      '<p>' +
        E(r.ten) +
        '</p>' +
        (cham ? '<div class="notice warn">Trên bản trong máy còn ' + E(cham) + '. Chỉ xác nhận khi bản giấy đã điền đủ.</div>' : '') +
        '<label class="f">Nơi lưu<input id="x27luu" value="' +
        E(r.luu) +
        '" placeholder="Tủ 1, quyển 3"></label><p class="muted">Xác nhận rồi thì tờ này khóa lại, không sửa được nữa.</p>',
      '<button class="btn" data-a="close">Để sau</button><button class="btn pri" data-a="s27xongok" data-id="' +
        r.id +
        '">Đã ký đủ, đã lưu</button>',
    );
  };
  UI.act.s27xongok = el => {
    const l = $('#x27luu').value.trim();
    UI.closeModal();
    sua(() => {
      const r = HS.tim(el.dataset.id);
      r.luu = l;
      HS.doi(r, 'xong');
    });
  };
  UI.act.s27huy = el => {
    const r = HS.tim(el.dataset.id);
    UI.modal(
      'Hủy ' + (r.so || r.ten),
      '<p>Số này vẫn nằm trong sổ với tình trạng đã hủy, không dùng lại cho tờ khác. Bản giấy gạch chéo và lưu lại.</p><label class="f">Lý do hủy<input id="h27"></label>',
      '<button class="btn" data-a="close">Không hủy</button><button class="btn dng" data-a="s27huyok" data-id="' +
        r.id +
        '">Hủy tờ này</button>',
    );
  };
  UI.act.s27huyok = el => {
    const l = $('#h27').value.trim();
    if (!l) {
      UI.toast('Ghi lý do hủy');
      return;
    }
    UI.closeModal();
    sua(() => {
      const r = HS.tim(el.dataset.id);
      r.lydo = l;
      HS.doi(r, 'huy');
    });
  };
  const loc = () => {
    const o = so(),
      q = nz(o.q);
    return HS.ds()
      .filter(
        r =>
          UI.trongGiay31(r.lap) &&
          (!o.n || r.n === o.n) &&
          (!o.tt || r.tt === o.tt) &&
          (!o.l || KT.ct.lop(r.gt || r.ten) === o.l) &&
          (!q || nz([r.so, r.ten, r.nd, r.dt, r.ct, r.luu].join(' ')).includes(q)),
      )
      .sort((a, b) => (a.lap < b.lap ? 1 : a.lap > b.lap ? -1 : a.so < b.so ? 1 : -1));
  };
  UI.tabSo27 = () => {
    const A = HS.ds(),
      o = so(),
      R = loc(),
      treo = HS.treo(),
      nhay = HS.nhay(),
      dem = t => A.filter(r => r.tt === t).length,
      chon = (k, L) =>
        '<select data-c="s27loc" data-k="' +
        k +
        '" aria-label="Lọc">' +
        L.map(x => '<option value="' + x[0] + '"' + (o[k] === x[0] ? ' selected' : '') + '>' + x[1] + '</option>').join('') +
        '</select>';
    if (!A.length)
      return '<div class="notice">Chưa có tờ nào trong sổ. Soạn một mẫu, hoặc bấm “Ghi đã nhận” ở giấy tờ bên ngoài, thì tờ đó vào sổ với số, ngày, tình trạng, nơi lưu. Phiếu thu, chi, nhập, xuất có số riêng, theo dõi ở Sổ theo dõi chứng từ.</div>';
    return (
      '<div class="grid g4"><div class="kpi"><span>Đủ, đã lưu</span><b>' +
      dem('xong') +
      '</b></div><div class="kpi"><span>Chờ ký</span><b>' +
      dem('choky') +
      '</b></div><div class="kpi"><span>Chờ bên ngoài gửi</span><b>' +
      dem('cho') +
      '</b></div><div class="kpi"><span>Đang soạn</span><b>' +
      dem('nhap') +
      '</b></div></div>' +
      (treo.length || nhay.length
        ? '<div class="notice warn">' +
          [
            treo.length
              ? treo.length +
                ' tờ chưa xong quá 7 ngày: ' +
                treo
                  .slice(0, 5)
                  .map(r => E(r.so || r.ten))
                  .join(', ')
              : '',
            nhay.length ? 'Số bị nhảy, cần giải thích: ' + nhay.slice(0, 8).map(E).join(', ') : '',
          ]
            .filter(Boolean)
            .join('. ') +
          '.</div>'
        : '') +
      '<div class="row"><input id="s27tim" type="search" data-i="s27tim" value="' +
      E(o.q) +
      '" placeholder="Số, nội dung, đối tượng, nơi lưu" aria-label="Tìm giấy tờ" style="width:260px">' +
      chon('l', [
        ['', 'Chứng từ và hồ sơ'],
        ['ct', 'Chứng từ'],
        ['hs', 'Hồ sơ'],
      ]) +
      chon('n', [
        ['', 'Mọi nguồn'],
        ['nb', 'Nội bộ lập'],
        ['hb', 'Hai bên ký'],
        ['bn', 'Bên ngoài cấp'],
        ['ca', 'Tùy cách trả'],
      ]) +
      chon('tt', [['', 'Mọi tình trạng']].concat(Object.keys(HS.TT).map(k => [k, HS.TT[k][0]]))) +
      '<span class="sp"></span><button class="btn" data-a="hsnhan">Ghi giấy tờ bên ngoài</button><button class="btn" data-a="s27so" data-k="in">In sổ</button><button class="btn" data-a="s27so" data-k="xls">Tải Excel</button></div>' +
      '<div class="card flat"><div class="tw"><table class="t doc26"><thead><tr><th>Số</th><th>Ngày</th><th>Giấy tờ</th><th>Chứng từ</th><th>Tình trạng</th><th>Nơi lưu</th><th>Lưu đến</th><th></th></tr></thead><tbody>' +
      R.slice(0, 300)
        .map(r => {
          const thieu = /^(nhap|choky)$/.test(r.tt) ? HS.thieu(r) : [];
          return (
            '<tr class="' +
            (r.tt === 'huy' ? 'faint' : '') +
            '"><td class="nw"><button class="lk" data-a="hsmo" data-id="' +
            r.id +
            '">' +
            E(r.so || 'Mở') +
            '</button></td><td class="nw">' +
            D.fmt(r.lap) +
            '</td><td><b>' +
            E(r.ten) +
            '</b>' +
            (r.nd || r.dt
              ? '<div class="muted small">' + E([r.nd, r.dt].filter(Boolean).join(', ')) + (r.st ? ', ' + f(r.st) : '') + '</div>'
              : '') +
            (r.tt === 'huy' && r.lydo ? '<div class="small">Lý do hủy: ' + E(r.lydo) + '</div>' : '') +
            '<div class="muted small">' +
            E([KT.NGUON[r.n][0], r.ban, r.file].filter(Boolean).join(' · ')) +
            '</div></td><td class="nw">' +
            E((r.ct || '').split('|')[0]) +
            '</td><td>' +
            pill(r) +
            (thieu.length ? '<div class="muted small">Còn: ' + E(thieu.join(', ')) + '</div>' : '') +
            '</td><td>' +
            (r.tt === 'huy'
              ? E(r.luu)
              : '<input data-c="s27luu" data-id="' +
                r.id +
                '" value="' +
                E(r.luu) +
                '" size="10" style="width:110px" aria-label="Nơi lưu">') +
            '</td><td>' +
            HS.hanChu(r) +
            '</td><td class="nw">' +
            (/^(nhap|choky)$/.test(r.tt)
              ? '<button class="btn sm pri" data-a="s27xong" data-id="' + r.id + '">Đã ký đủ</button> '
              : r.tt === 'cho'
                ? '<button class="btn sm pri" data-a="hsnhan" data-id="' + r.id + '">Đã nhận</button> '
                : '') +
            (r.tt !== 'huy' ? '<button class="btn sm" data-a="s27huy" data-id="' + r.id + '">Hủy</button>' : '') +
            '</td></tr>'
          );
        })
        .join('') +
      '</tbody></table></div></div>' +
      (R.length > 300 ? '<p class="muted">Đang hiện 300 trong ' + R.length + ' tờ. Lọc để xem tiếp.</p>' : '') +
      (R.length ? '' : '<div class="notice">Không có tờ nào khớp bộ lọc.</div>')
    );
  };
  UI.act.s27so = el => {
    const td = 'border:1px solid #000;padding:4px 6px',
      R = loc().slice().reverse(),
      h =
        '<div style="font:13px/1.5 \'Times New Roman\',serif;color:#000;background:#fff;padding:14px"><b>' +
        E(S().company.name || '') +
        '</b><h2 style="text-align:center;font-size:18px;margin:10px 0">SỔ QUẢN LÝ GIẤY TỜ</h2><table style="width:100%;border-collapse:collapse"><tr>' +
        [
          'STT',
          'Số',
          'Ngày',
          'Tên giấy tờ',
          'Nguồn',
          'Nội dung, đối tượng',
          'Số tiền',
          'Chứng từ ghi sổ',
          'Tình trạng',
          'Nơi lưu',
          'Lưu đến',
        ]
          .map(t => '<th style="' + td + '">' + t + '</th>')
          .join('') +
        '</tr>' +
        R.map(
          (r, i) =>
            '<tr>' +
            [
              i + 1,
              r.so,
              D.fmt(r.lap),
              r.ten,
              KT.NGUON[r.n][0],
              [r.nd, r.dt].filter(Boolean).join(', '),
              r.st ? f(r.st) : '',
              (r.ct || '').split('|')[0],
              HS.TT[r.tt][0] + (r.lydo ? ': ' + r.lydo : ''),
              r.luu,
              HS.hanChu(r),
            ]
              .map(c => '<td style="' + td + '">' + E(c) + '</td>')
              .join('') +
            '</tr>',
        ).join('') +
        '</table></div>';
    if (el.dataset.k === 'in') UI.preview('Sổ quản lý giấy tờ', h, { name: 'so-quan-ly-giay-to', land: 1 });
    else UI.xlsDirect('so-quan-ly-giay-to', 'Sổ quản lý giấy tờ', h);
  };
  /* chốt kiểm soát: giấy tờ treo, số nhảy */
  KT.ks.chot.boc((tiep, y) => {
    const R = tiep(y),
      t = HS.treo().length,
      n = HS.nhay().length,
      i = R.findIndex(x => x.go === 'giayto26');
    R.splice(i + 1, 0, {
      nhom: 'Chứng từ',
      t: 'Giấy tờ đã soạn được ký, lưu đủ',
      kq: t || n ? 'can' : 'ok',
      ct:
        [t ? t + ' tờ treo quá 7 ngày' : '', n ? n + ' số bị nhảy' : ''].filter(Boolean).join('; ') ||
        (HS.ds().length ? 'Đủ' : 'Chưa có tờ nào'),
      go: 'giayto26',
      vi: 'Mỗi tờ có số, ngày, tình trạng, nơi lưu, hạn lưu.',
    });
    return R;
  });
})(window);
