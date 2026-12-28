// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== GIAO DIỆN: đề nghị kết sổ khi sang năm, điều chỉnh môn bài, mang dữ liệu sang máy khác =====
   - Thanh đề nghị đóng sổ năm cũ (KT.yearGap) hiện ở mọi màn hình khi đã có chứng từ năm sau
   - Thẻ “Điều chỉnh theo năm” ở màn hình Lệ phí môn bài: miễn, lý do, mức riêng (tax.js: T.monBai)
   - Sao lưu, khôi phục; file HTML kèm dữ liệu (portable.js) tự hỏi nạp khi mở trên máy mới */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    E = KT.esc,
    S = () => KT.S,
    f = KT.f;

  /* ---------- đề nghị kết sổ ---------- */
  UI.sauVe.push(() => {
    const old = document.getElementById('yrbn');
    if (old) old.remove();
    const g = KT.yearGap(),
      pg = document.getElementById('page');
    if (g.y && pg && UI.at !== 'khoaso' && UI._yrx !== g.y) {
      const d = document.createElement('div');
      d.id = 'yrbn';
      d.className = 'notice warn';
      d.style.margin = '0 0 10px';
      d.innerHTML =
        '<div class="row" style="align-items:center;gap:8px"><div style="flex:1"><b>Đã có chứng từ năm ' +
        (g.y + 1) +
        ', năm ' +
        g.y +
        ' chưa đóng sổ.</b> <span class="small">Đóng sổ chốt số dư 31/12/' +
        g.y +
        ' làm số dư đầu kỳ năm ' +
        (g.y + 1) +
        ', tự chuyển lợi nhuận năm nay (4212) sang năm trước (4211) ngày 01/01/' +
        (g.y + 1) +
        ' và khóa sổ. Nên dò bổ sung bút toán thiếu (kết chuyển, khấu hao, thuế TNDN) trước.</span></div>' +
        '<button class="btn sm" data-a="fillmiss">Dò bút toán thiếu</button><button class="btn sm pri" data-a="cyopen" data-y="' +
        g.y +
        '">Đóng sổ năm ' +
        g.y +
        '</button><button class="btn sm" data-a="yrx" data-y="' +
        g.y +
        '" title="Ẩn đến khi mở lại phần mềm">Để sau</button></div>';
      pg.insertBefore(d, pg.firstChild);
    }
  });
  UI.act.yrx = el => {
    UI._yrx = +el.dataset.y;
    const d = document.getElementById('yrbn');
    if (d) d.remove();
  };

  /* ---------- điều chỉnh môn bài ---------- */
  const mb0 = UI.routes.monbai.fn;
  UI.routes.monbai.fn = () => {
    const y = UI.sub.mbY || +(KT.compute().last || D.today()).slice(0, 4),
      m = KT.tax.monBai(y),
      ov = (S().company.mbOv || {})[y] || {};
    const card =
      '<div class="card"><h2>Điều chỉnh theo năm ' +
      y +
      '</h2><div class="muted small" style="margin:2px 0 8px">Phần mềm tự miễn năm đầu thành lập theo ngày đăng ký và tính mức theo vốn điều lệ. Có trường hợp khác (hộ kinh doanh, chi nhánh, đối tượng được miễn theo quy định, mức đã được cơ quan thuế xác định khác) thì chỉnh ở đây; tờ khai 01/MBAI, lịch nghĩa vụ và nhắc việc đều đổi theo.</div>' +
      '<div class="grid g3"><label class="f">Miễn lệ phí<select data-c="mbov" data-k="mien"><option value=""' +
      (!ov.mien ? ' selected' : '') +
      '>Tự động (miễn năm đầu theo ngày đăng ký)</option><option value="yes"' +
      (ov.mien === 'yes' ? ' selected' : '') +
      '>Được miễn năm này</option><option value="no"' +
      (ov.mien === 'no' ? ' selected' : '') +
      '>Không được miễn, phải nộp</option></select></label>' +
      '<label class="f">Lý do miễn<input data-c="mbov" data-k="ly" value="' +
      E(ov.ly || '') +
      '" placeholder="vd: hộ kinh doanh doanh thu dưới ngưỡng, đơn vị sự nghiệp…"></label><label class="f">Mức nộp riêng (đồng, để trống = theo vốn)<input class="num" data-c="mbov" data-k="muc" value="' +
      E(ov.muc === undefined ? '' : ov.muc) +
      '" placeholder="' +
      f(m.mucTheoVon) +
      '"></label></div>' +
      '<div class="small" style="margin-top:8px">' +
      (m.mien
        ? '<b>Năm ' + y + ' được miễn</b>: ' + E(m.lyDo) + '. Số phải nộp 0 đồng.'
        : '<b>Phải nộp ' +
          f(m.muc) +
          ' đồng</b>' +
          (m.muc !== m.mucTheoVon ? ' (mức riêng, theo vốn là ' + f(m.mucTheoVon) + ')' : ' theo vốn điều lệ ' + f(m.von) + '.')) +
      (m.tuChinh ? ' <span class="pill warn">Đã điều chỉnh tay</span> <button class="btn sm" data-a="mbclear">Về tự động</button>' : '') +
      '</div></div>';
    return mb0().replace(/(<div class="card">)/, card + '$1');
  };
  UI.chg.mbov = el => {
    const y = UI.sub.mbY || +(KT.compute().last || D.today()).slice(0, 4),
      c = S().company;
    c.mbOv = c.mbOv || {};
    const o = (c.mbOv[y] = c.mbOv[y] || {});
    o[el.dataset.k] = el.value;
    if (el.dataset.k === 'muc' && el.value !== '') o.muc = KT.num(el.value);
    KT.snapshot();
    KT.touch(true);
    UI.render();
  };
  UI.act.mbclear = () => {
    const y = UI.sub.mbY || +(KT.compute().last || D.today()).slice(0, 4);
    KT.snapshot();
    if (S().company.mbOv) delete S().company.mbOv[y];
    KT.touch(true);
    UI.render();
  };

  /* ---------- mang dữ liệu sang máy khác ---------- */
  UI.act.dlbundle = () => {
    if (!KT.pageSource) {
      UI.toast('Không tạo được file ở chế độ này.');
      return;
    }
    let h;
    try {
      S().meta.lastBackup = D.today();
      KT.saveNow && KT.saveNow();
      h = KT.portable.make(KT.pageSource, KT.S);
    } catch (e) {
      UI.toast(e.message);
      return;
    }
    UI.download(
      'KeToanPS-' + (S().company.name || 'du-lieu').replace(/[^\wÀ-ỹ]+/g, '-').slice(0, 30) + '-' + D.today() + '.html',
      'text/html',
      h,
    );
    UI.toast('Đã tạo file HTML kèm dữ liệu. Chép sang máy khác, mở bằng Chrome, Edge hoặc Cốc Cốc, phần mềm sẽ hỏi có nạp dữ liệu không.');
    setTimeout(() => UI.render(), 50);
  };
  const apply = seed => {
    KT.setState(seed.data);
    KT.scheduleSave();
    UI.initPer();
    UI.go('dash');
  };
  UI.act.restore = () => {
    const i = document.createElement('input');
    i.type = 'file';
    i.accept = '.json,.html,.htm,application/json,text/html';
    i.onchange = () => {
      const fl = i.files[0];
      if (!fl) return;
      const r = new FileReader();
      r.onload = () => {
        try {
          const sd = KT.portable.read(r.result);
          UI.ask(
            'Khôi phục dữ liệu từ file “' +
              fl.name +
              '” (' +
              sd.n +
              ' dòng sổ' +
              (sd.name ? ', ' + sd.name : '') +
              (sd.t ? ', xuất ' + sd.t.slice(0, 10) : '') +
              ')? Dữ liệu hiện tại trên máy sẽ được thay bằng dữ liệu trong file; hoàn tác được ngay sau đó.',
            'Khôi phục',
            () => {
              KT.snapshot();
              apply(sd);
              UI.closeModal();
              UI.toast('Đã khôi phục dữ liệu');
            },
          );
        } catch (e) {
          UI.toast(e.message);
        }
      };
      r.readAsText(fl);
    };
    i.click();
  };
  /* file HTML kèm dữ liệu vừa được mở: hỏi nạp (một lần cho mỗi bản xuất) */
  setTimeout(() => {
    try {
      if (KT.dbMode) return;
      const el = document.getElementById('ktps-seed');
      if (!el) return;
      const sd = JSON.parse(el.textContent);
      if (!sd || !sd.data) return;
      let done = '';
      try {
        done = localStorage.getItem('ktps_seed') || '';
      } catch (e) {}
      if (done === sd.t) return;
      const empty = !KT.S.journal.length && !KT.S.opening.length;
      const mark = () => {
        try {
          localStorage.setItem('ktps_seed', sd.t);
        } catch (e) {}
      };
      if (empty) {
        KT.snapshot();
        apply(sd);
        mark();
        UI.toast('Đã nạp dữ liệu kèm theo file (' + sd.n + ' dòng sổ).');
        return;
      }
      UI.modal(
        'File này có kèm dữ liệu',
        '<p>File mang theo dữ liệu <b>' +
          E(sd.name || '') +
          '</b> (' +
          sd.n +
          ' dòng sổ, xuất ' +
          E((sd.t || '').slice(0, 16).replace('T', ' ')) +
          '). Máy này đang có dữ liệu riêng (' +
          KT.S.journal.length +
          ' dòng sổ).</p><p class="small muted">Nạp dữ liệu trong file sẽ thay dữ liệu hiện có trên máy này (hoàn tác được ngay sau đó bằng nút Hoàn tác). Giữ dữ liệu trên máy thì file này chỉ dùng làm chương trình.</p>',
        '<button class="btn" data-a="seedkeep">Giữ dữ liệu trên máy</button><button class="btn pri" data-a="seedload">Nạp dữ liệu trong file</button>',
      );
      UI._seed = sd;
      UI._seedMark = mark;
    } catch (e) {
      console.error(e);
    }
  }, 1200);
  UI.act.seedload = () => {
    KT.snapshot();
    apply(UI._seed);
    UI._seedMark();
    UI.closeModal();
    UI.toast('Đã nạp dữ liệu kèm theo file');
  };
  UI.act.seedkeep = () => {
    UI._seedMark();
    UI.closeModal();
  };
})(window);
