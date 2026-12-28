// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== GIAO DIỆN: xem đúng trang giấy, chọn khổ, tải PDF · tên dùng riêng có đuôi 40 =====
   Bản xem trước hiện từng trang như khi in. Phiếu nhỏ chọn A4, A5 hoặc hai phiếu một tờ A4, phần mềm nhớ lựa chọn; sổ, báo cáo chọn được chiều giấy. */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    $ = UI.$,
    S = () => KT.S,
    DAN = KT.dan;
  const tenTep = t =>
      String(t || 'Bản in')
        .replace(/[\\/:*?"<>|]+/g, '-')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 110),
    HIEN = 60;
  const PHIEU = [
      ['a4', 'A4'],
      ['a5n', 'A5 ngang'],
      ['a5', 'A5 đứng'],
      ['a5x2', 'Hai phiếu trên một tờ A4 (một phiếu thì in 2 liên)'],
    ],
    SO = [
      ['', 'Tự chọn chiều giấy'],
      ['a4', 'A4 đứng'],
      ['a4n', 'A4 ngang'],
    ];
  /** ô chọn khổ giấy cho phiếu nhỏ, dùng chung ở mọi nơi in phiếu */
  UI.chonKho40 = () =>
    '<label class="kho40">Khổ giấy <select data-c="kho40">' +
    PHIEU.map(
      o => '<option value="' + o[0] + '"' + ((S().company.khoPhieu || 'a4') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>',
    ).join('') +
    '</select></label>';
  UI.chg.kho40 = el => {
    S().company.khoPhieu = el.value;
    KT.scheduleSave();
    veLai();
    if (document.querySelector('#page [data-c=kho40]')) UI.render();
  };
  UI.chg.chieu40 = el => {
    UI.vp.kho = el.value;
    veLai();
  };
  /* sổ quá dài (hàng nghìn dòng): xem trước các trang đầu, khi in hoặc tải mới dàn đủ */
  const DAI = 5e6,
    cat = h => {
      const d = document.createElement('div');
      d.innerHTML = h;
      d.querySelectorAll('table').forEach(t => {
        [...t.rows].slice(900).forEach(r => r.remove());
      });
      return d.innerHTML;
    };
  const dan = () => {
    const v = UI.vp,
      dai = v.h.length > DAI,
      T = DAN.trang(dai ? cat(v.h) : v.h, { kho: v.kho });
    v.T = dai ? null : T;
    v.dai = dai;
    return T;
  };
  const thanh = T => {
    const v = UI.vp,
      so = T.some(t => t.dataset.loai === 'so'),
      a5 = DAN.coPhieu(v.h),
      kho = (S().company || {}).khoPhieu || 'a4',
      doi =
        kho === 'a5n' && T.some(t => t.classList.contains('k-a5'))
          ? 'phiếu dài nên xoay sang A5 đứng'
          : kho === 'a5x2' && T.some(t => t.dataset.loai === 'phieu' && !t.querySelector('.k-a5n'))
            ? 'phiếu dài hơn nửa tờ nên in trọn một trang A4'
            : '';
    return (
      '<div class="bar40">' +
      (a5 ? UI.chonKho40() : '') +
      (so
        ? '<label class="kho40">Chiều giấy <select data-c="chieu40">' +
          SO.map(o => '<option value="' + o[0] + '"' + ((v.kho || '') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') +
          '</select></label>'
        : '') +
      '<span class="muted">' +
      (v.dai ? 'Sổ rất dài, đang xem các trang đầu. In hoặc tải về sẽ đủ, phần mềm cần ít phút để dàn trang.' : T.length + ' trang') +
      (v.dai ? '' : T.length > HIEN ? ', đang hiện ' + HIEN + ' trang đầu, in và tải về đủ cả' : '') +
      (doi ? ', ' + doi : '') +
      '</span></div>'
    );
  };
  /** nội dung cửa sổ xem trước của UI.vp */
  UI.khungXem = () => {
    let T;
    try {
      T = dan();
    } catch (e) {
      console.error(e);
      UI.vp.T = null;
      return '<div class="tho40">' + UI.vp.h + '</div>';
    }
    return (
      thanh(T) +
      '<div class="xem40" id="xem40" tabindex="0" role="region" aria-label="Bản xem trước">' +
      T.slice(0, HIEN)
        .map(t => t.outerHTML)
        .join('') +
      '</div>'
    );
  };
  /** thu trang cho vừa bề ngang cửa sổ */
  UI.vuaXem = () => {
    const k = $('#xem40');
    if (!k) return;
    const w = k.clientWidth - 24;
    [...k.children].forEach(p => {
      p.style.zoom = '';
      const r = p.offsetWidth;
      if (r > w) p.style.zoom = w / r;
    });
  };
  const veLai = () => {
    const k = $('#xem40');
    if (!k || !UI.vp) return;
    const b = k.previousElementSibling,
      T = dan();
    b.outerHTML = thanh(T);
    k.innerHTML = T.slice(0, HIEN)
      .map(t => t.outerHTML)
      .join('');
    UI.vuaXem();
  };
  addEventListener('resize', () => UI.vuaXem());

  /** các trang của một bản in; bản đang xem trước thì dùng lại trang đã dàn */
  const trangCua = html =>
    UI.vp && UI.vp.T && html === UI.vp.h ? UI.vp.T : DAN.trang(UI.loc(html), { kho: UI.vp && html === UI.vp.h ? UI.vp.kho : '' });
  /** in bằng hộp thoại của trình duyệt, mỗi trang đúng một tờ */
  UI.printHtml = html => {
    try {
      const cu = $('#prfr');
      if (cu) cu.remove();
      const T = trangCua(html),
        i = document.createElement('iframe');
      i.id = 'prfr';
      i.setAttribute('aria-hidden', 'true');
      i.style.cssText = 'position:fixed;width:0;height:0;border:0;left:-9999px';
      document.body.append(i);
      const w = i.contentWindow,
        d = w.document;
      d.open();
      d.write(DAN.tai(T, tenTep((UI.vp || {}).ten)));
      d.close();
      DAN.ganPhong(w).then(() =>
        setTimeout(() => {
          try {
            w.focus();
            w.print();
          } catch (e) {
            console.error(e);
          }
        }, 200),
      );
    } catch (e) {
      console.error(e);
    }
  };
  UI.act.vdoprint = () => {
    if (!UI.vp) return;
    UI.printHtml(UI.vp.h);
    UI.toast('Nếu hộp thoại in không hiện, bấm Tải PDF rồi in từ file đó.');
  };
  UI.act.vsave = () => {
    if (UI.vp) UI.download(tenTep(UI.vp.ten || UI.vp.name) + '.html', 'text/html', DAN.tai(trangCua(UI.vp.h), tenTep(UI.vp.ten), true));
  };
  /** tạo và tải file PDF từ nội dung bản in */
  UI.taiPdf = async (html, ten) => {
    const t = tenTep(ten);
    UI.toast('Đang tạo PDF…');
    await new Promise(z => setTimeout(z, 30));
    try {
      const b = await DAN.pdf(trangCua(html), t, (i, n) => UI.toast('Đang tạo PDF, trang ' + i + '/' + n));
      UI.downloadBlob(t + '.pdf', b);
      UI.toast('Đã tạo ' + t + '.pdf');
      return b;
    } catch (e) {
      console.error(e);
      UI.toast('Trình duyệt này chưa tạo được PDF. Bấm In rồi chọn Lưu dưới dạng PDF.');
    }
  };
  UI.act.vpdf = () => {
    if (UI.vp) return UI.taiPdf(UI.vp.h, UI.vp.ten || UI.vp.name);
  };
  /** bản in của nhiều mục, trả về file HTML hoặc PDF: dùng cho Trung tâm in, ZIP */
  UI.printDoc = (ten, html) => DAN.tai(DAN.trang(UI.loc(html)), ten, true);
  UI.pdfDoc = async (ten, html) => new Uint8Array(await (await DAN.pdf(DAN.trang(UI.loc(html)), ten)).arrayBuffer());
  /* tải một mục, nhiều mục ở Trung tâm in */
  UI.act.pcpdf = el => {
    const x = UI.printCat().find(i => i.id === el.dataset.k);
    if (x) return UI.taiPdf(x.fn(), (x.mau && !/tự thiết kế|danh sách/i.test(x.mau) ? x.mau + ' ' : '') + x.name + ' ' + UI.P().label);
  };
  UI.act.pcpdfall = () => {
    const L = UI.printPick();
    if (L.length)
      return UI.taiPdf(L.map(x => '<div style="page-break-after:always">' + x.fn() + '</div>').join(''), 'So sach bao cao ' + UI.P().label);
  };
})(window);
