// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== GIAO DIỆN: LƯU TỰ ĐỘNG VÀO THƯ MỤC ===== */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    E = KT.esc,
    fs = KT.fs;
  const fmtAt = iso => {
    if (!iso) return '';
    const d = new Date(iso);
    return isNaN(d) ? '' : d.toLocaleString('vi-VN');
  };
  const ST = {
    off: ['Chưa bật', ''],
    choose: ['Cần chọn', 'warn'],
    'need-permission': ['Cần cho phép', 'warn'],
    'need-pass': ['Cần mật khẩu', 'warn'],
    locked: ['Đang bị máy khác dùng', 'warn'],
    newer: ['Có bản mới hơn', 'warn'],
    ok: ['Đang tự động lưu', 'ok'],
    error: ['Lỗi', 'bad'],
  };
  const run = async (fn, okMsg) => {
    try {
      await fn();
      if (okMsg) UI.toast(okMsg);
    } catch (e) {
      if (e && e.name === 'AbortError') return;
      UI.toast((e && e.message) || String(e));
    }
    UI.render();
  };

  /** nội dung các nút theo trạng thái (dùng cho cả thanh cảnh báo và thẻ trong Công ty và hệ thống) */
  const actions = () => {
    const s = fs.status;
    if (s === 'choose')
      return '<button class="btn pri" data-a="fsuse">Dùng dữ liệu trong thư mục</button><button class="btn" data-a="fsover">Ghi đè bằng dữ liệu đang mở</button><button class="btn" data-a="fsstop">Hủy</button>';
    if (s === 'newer')
      return '<button class="btn pri" data-a="fsuse">Tải bản trong thư mục</button><button class="btn" data-a="fsover">Giữ bản đang mở, ghi đè thư mục</button>';
    if (s === 'need-permission')
      return '<button class="btn pri" data-a="fsgrant">Cho phép</button><button class="btn" data-a="fsstop">Ngừng dùng thư mục</button>';
    if (s === 'need-pass')
      return '<button class="btn pri" data-a="fspwask">Nhập mật khẩu</button><button class="btn" data-a="fsstop">Ngừng dùng thư mục</button>';
    if (s === 'locked')
      return '<button class="btn pri" data-a="fstake">Vẫn mở và dùng</button><button class="btn" data-a="fsstop">Ngừng dùng thư mục</button>';
    if (s === 'error')
      return '<button class="btn pri" data-a="fsretry">Thử lại</button><button class="btn" data-a="fsstop">Ngừng dùng thư mục</button>';
    return '';
  };
  const info = () => {
    const p = fs.pending || {};
    const when = p.savedAt ? ' (lưu lúc ' + E(fmtAt(p.savedAt)) + (p.n ? ', ' + p.n + ' dòng nhập liệu' : '') + ')' : '';
    return E(fs.msg || '') + (fs.status === 'choose' || fs.status === 'newer' ? when : '');
  };

  /** thanh cảnh báo nổi: chỉ hiện khi cần người dùng làm gì đó */
  const bar = () => {
    let el = document.getElementById('fsbar');
    if (!el) {
      el = document.createElement('div');
      el.id = 'fsbar';
      el.setAttribute('role', 'status');
      el.style.cssText =
        'position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:60;max-width:min(760px,94vw);background:var(--card,#fff);border:1px solid var(--line,#ccc);border-radius:10px;padding:10px 14px;box-shadow:0 6px 24px rgba(0,0,0,.18);display:none;font-size:13px';
      document.body.appendChild(el);
    }
    const need = ['choose', 'newer', 'need-permission', 'need-pass', 'locked', 'error'].includes(fs.status);
    if (!need) {
      el.style.display = 'none';
      return;
    }
    el.style.display = 'block';
    el.innerHTML =
      '<div style="margin-bottom:8px"><b>Lưu vào thư mục “' +
      E(fs.name) +
      '”:</b> ' +
      info() +
      '</div><div class="row" style="gap:8px;flex-wrap:wrap">' +
      actions() +
      '</div>';
  };
  const label0 = KT.saveLabel;
  KT.saveLabel = si => label0(si) + (fs.status === 'ok' ? ' · tự lưu vào thư mục “' + fs.name + '”' : '');
  KT.fs.on(() => {
    bar();
    if (UI.at === 'ht' || document.querySelector('[data-fscard]')) UI.render();
  });

  /** thẻ cài đặt trong Công ty và hệ thống > Dữ liệu */
  UI.fsCard = () => {
    if (fs.supported() && fs.framed())
      return '<div class="card"><h2>Lưu tự động vào thư mục trên máy</h2><div class="notice warn small">Bạn đang xem trong khung xem trước, nơi trình duyệt chặn chọn thư mục. Hãy <b>tải file KeToanPS.html về máy</b> rồi mở trực tiếp bằng Chrome hoặc Edge (nhấp đúp file), sau đó chọn thư mục tại đây.</div></div>';
    if (!fs.supported())
      return '<div class="card"><h2>Lưu tự động vào thư mục trên máy</h2><div class="notice warn small">Trình duyệt này chưa hỗ trợ tính năng lưu vào thư mục. Hãy mở bằng Chrome hoặc Edge (máy tính) bản mới.</div></div>';
    const s = ST[fs.status] || ST.off;
    let body;
    if (fs.status === 'off') {
      body =
        '<p class="small muted" style="margin:2px 0 10px">Chọn một thư mục trên máy. Từ đó, mỗi thay đổi bạn làm trên giao diện sẽ tự được ghi vào tệp <b>KeToanPS.json</b> trong thư mục đó, kèm bản dự phòng mỗi ngày (giữ 14 ngày). Nếu thư mục nằm trong Google Drive for desktop, OneDrive hoặc Dropbox thì dữ liệu tự đồng bộ lên mạng. Không chọn thì dữ liệu chỉ lưu trong trình duyệt.</p><button class="btn pri" data-a="fschoose">Chọn thư mục lưu</button>';
    } else {
      body =
        '<div class="grid g2 small" style="gap:6px 18px;margin:4px 0 10px"><div><span class="muted">Thư mục:</span> <b>' +
        E(fs.name) +
        '</b></div><div><span class="muted">Trạng thái:</span> <span class="pill ' +
        s[1] +
        '">' +
        s[0] +
        '</span></div><div><span class="muted">Lần ghi cuối:</span> ' +
        E(fs.last || 'chưa ghi trong phiên này') +
        '</div><div><span class="muted">Mã hóa bằng mật khẩu:</span> ' +
        (fs.enc ? 'Có' : 'Không') +
        '</div></div>' +
        (fs.msg && fs.status !== 'ok' ? '<div class="notice warn small" style="margin-bottom:8px">' + info() + '</div>' : '') +
        '<div class="row" style="gap:8px;flex-wrap:wrap">' +
        (actions() ||
          '<button class="btn pri" data-a="fsnow">Ghi ngay</button><button class="btn" data-a="fspwask">' +
            (fs.enc ? 'Đổi hoặc bỏ mật khẩu' : 'Đặt mật khẩu mã hóa') +
            '</button><button class="btn" data-a="fschoose">Đổi thư mục</button><button class="btn" data-a="fsstop">Ngừng lưu vào thư mục</button>') +
        '</div>' +
        '<p class="small muted" style="margin:10px 0 0">Mở cùng một thư mục ở hai máy cùng lúc dễ ghi đè nhầm. Phần mềm sẽ báo khi phát hiện, và chỉ một nơi nên nhập liệu tại một thời điểm. Mật khẩu chỉ nằm trong bộ nhớ khi đang mở, quên mật khẩu thì không khôi phục được tệp mã hóa: hãy giữ thêm một bản xuất .json.</p>';
    }
    return '<div class="card" data-fscard="1"><h2>Lưu tự động vào thư mục trên máy</h2>' + body + '</div>';
  };

  UI.act.fschoose = () => run(() => fs.choose());
  UI.act.fsuse = () =>
    UI.ask(
      'Thay dữ liệu đang mở bằng dữ liệu trong thư mục? Dữ liệu đang mở sẽ bị thay (vẫn còn trong bản sao lưu trình duyệt hằng ngày).',
      'Dùng dữ liệu thư mục',
      () => run(() => fs.useFolder(), 'Đã tải dữ liệu từ thư mục'),
      true,
    );
  UI.act.fsover = () =>
    UI.ask(
      'Ghi đè dữ liệu trong thư mục bằng dữ liệu đang mở? Bản cũ trong thư mục sẽ mất (chỉ còn trong thư mục SaoLuu nếu có).',
      'Ghi đè',
      () => run(() => fs.overwrite(), 'Đã ghi vào thư mục'),
      true,
    );
  UI.act.fsgrant = () => run(() => fs.grant());
  UI.act.fstake = () => run(() => fs.takeOver());
  UI.act.fsretry = () => run(() => fs.retry());
  UI.act.fsnow = () => run(() => fs.save(true), 'Đã ghi vào thư mục');
  UI.act.fsstop = () =>
    UI.ask('Ngừng lưu vào thư mục? Tệp trong thư mục được giữ nguyên, dữ liệu vẫn còn trong trình duyệt.', 'Ngừng', () =>
      run(() => fs.stop(), 'Đã ngừng lưu vào thư mục'),
    );
  UI.act.fspwask = () =>
    UI.modal(
      fs.status === 'need-pass' ? 'Nhập mật khẩu' : 'Mật khẩu mã hóa',
      '<p class="small muted">' +
        (fs.status === 'need-pass'
          ? 'Mật khẩu của tệp trong thư mục.'
          : 'Tệp trong thư mục sẽ được mã hóa. Để trống rồi bấm Lưu để bỏ mã hóa. Quên mật khẩu thì không mở lại được tệp.') +
        '</p><label class="f"><span>Mật khẩu</span><input id="fspw" type="password" autocomplete="new-password"></label>',
      '<button class="btn" data-a="close">Hủy</button><button class="btn pri" data-a="fspwok">Lưu</button>',
    );
  UI.act.fspwok = () => {
    const v = (document.getElementById('fspw') || {}).value || '';
    UI.act.close();
    if (fs.status === 'need-pass') {
      if (!v) return UI.toast('Nhập mật khẩu');
      return run(async () => {
        if (!(await fs.enterPassword(v))) throw new Error('Sai mật khẩu');
      }, 'Đã mở khóa');
    }
    return run(() => fs.setPassword(v), v ? 'Đã bật mã hóa' : 'Đã bỏ mã hóa');
  };
  bar();
})(window);
