// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== MIỄN THUẾ TNDN 3 NĂM ĐẦU =====
   Khoản 7 Điều 10 Nghị quyết 198/2025/QH15, Điều 7 Nghị định 20/2026/NĐ-CP: doanh nghiệp nhỏ và vừa đăng ký lần đầu được miễn
   3 năm liên tục kể từ năm cấp giấy, áp dụng từ kỳ 2025. Phần mềm chỉ áp khi người dùng xác nhận đủ điều kiện. */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    E = KT.esc,
    S = () => KT.S,
    T = KT.tax;
  const TU = 2025,
    SO_NAM = 3,
    khai = () => S().company.mien3 || {};
  const namDK = () => {
    const d = D.parse(S().company.ngayDangKy) || '';
    return d ? [+d.slice(0, 4), +d.slice(5, 7)] : [0, 0];
  };
  /** ap: năm này nằm trong thời gian có thể miễn; on: đã xác nhận và đang áp; hoi: chưa trả lời */
  T.mien3 = year => {
    const [y, m] = namDK(),
      k = khai(),
      a = y + (k.sau && m > 1 ? 1 : 0),
      b = a + SO_NAM - 1,
      trong = !!y && year >= Math.max(TU, a) && year <= b;
    return { ap: trong, tu: Math.max(TU, a), den: b, on: trong && k.ok === '1', hoi: trong && k.ok == null, tuChoi: k.ok === '0' };
  };

  const DK = [
    'Công ty đăng ký lần đầu, không phải do sáp nhập, hợp nhất, chia, tách, đổi chủ sở hữu hoặc đổi loại hình',
    'Người đại diện theo pháp luật có góp vốn, thành viên hợp danh và người góp vốn nhiều nhất không giữ vai trò đó ở công ty khác đang hoạt động, hoặc đã giải thể chưa đủ 12 tháng',
    'Công ty thuộc diện nhỏ và vừa (thương mại, dịch vụ: đến 100 lao động đóng bảo hiểm và doanh thu đến 300 tỷ hoặc vốn đến 100 tỷ; ngành khác: đến 200 lao động và doanh thu đến 200 tỷ hoặc vốn đến 100 tỷ)',
  ];
  /* người trong công ty đã khai đang làm chủ công ty khác thì nhắc ngay ở điều kiện thứ hai */
  const chuNoiKhac = () => {
    const n = ((S().soql || {}).gd29 || {}).noi || {};
    return [
      ...new Set(
        Object.values(n)
          .flat()
          .filter(x => x && x.loai === 'chu')
          .map(x => x.ten)
          .filter(Boolean),
      ),
    ];
  };
  UI.the32 = (year, c) => {
    const x = T.mien3(year);
    if (!x.ap) return '';
    const sua = t => ' <button class="btn sm" data-a="m3mo">' + t + '</button>';
    if (x.on)
      return (
        '<div class="notice ok"><b>Miễn thuế TNDN 3 năm đầu</b> (Nghị quyết 198/2025, Nghị định 20/2026): từ ' +
        x.tu +
        ' đến ' +
        x.den +
        '. Năm nay miễn ' +
        KT.f(c.v.mien3, 1) +
        '. Vẫn nộp hồ sơ quyết toán.' +
        sua('Sửa') +
        '</div>'
      );
    return (
      '<div class="notice ' +
      (x.hoi ? 'warn' : '') +
      '">' +
      (x.hoi
        ? '<b>Có thể được miễn thuế TNDN đến hết năm ' +
          x.den +
          '.</b> Doanh nghiệp nhỏ và vừa đăng ký lần đầu được miễn 3 năm. Phần mềm chưa áp vì cần bạn xác nhận điều kiện.'
        : 'Không áp dụng miễn thuế TNDN 3 năm đầu, theo xác nhận của bạn.') +
      sua(x.hoi ? 'Kiểm tra điều kiện' : 'Kiểm tra lại') +
      '</div>'
    );
  };
  UI.act.m3mo = () => {
    const [, m] = namDK(),
      k = khai(),
      n = chuNoiKhac();
    UI.modal(
      'Miễn thuế TNDN 3 năm đầu',
      '<p>Tích đủ cả ba điều kiện thì được áp dụng.</p>' +
        DK.map(
          (t, i) =>
            '<label class="chk25" style="align-items:flex-start"><input type="checkbox" class="m3dk"' +
            (k.ok === '1' ? ' checked' : '') +
            '> <span>' +
            E(t) +
            (i === 1 && n.length
              ? '<br><b class="neg">Bạn đã khai có người làm chủ ở: ' + E(n.join(', ')) + '. Xem kỹ điều kiện này.</b>'
              : '') +
            '</span></label>',
        ).join('') +
        (m > 1
          ? '<label class="f" style="margin-top:10px">Bắt đầu miễn từ<select id="m3sau"><option value="">Năm được cấp giấy</option><option value="1"' +
            (k.sau ? ' selected' : '') +
            '>Năm sau (năm đầu dưới 12 tháng, đã đăng ký với cơ quan thuế)</option></select></label>'
          : '') +
        '<p class="muted small">Không miễn cho thu nhập từ chuyển nhượng vốn, bất động sản, dự án, thu nhập ở nước ngoài: nhập phần này vào dòng “Thu nhập không được ưu đãi” của tờ khai. Trùng nhiều ưu đãi thì chọn một và giữ ổn định. Nên hỏi cơ quan thuế quản lý trước khi quyết toán.</p>',
      '<button class="btn" data-a="m3luu" data-ok="0">Không đủ điều kiện</button><button class="btn pri" data-a="m3luu" data-ok="1">Đủ điều kiện, áp dụng</button>',
    );
  };
  UI.act.m3luu = el => {
    const ok = el.dataset.ok === '1',
      sau = document.getElementById('m3sau');
    if (ok && [...document.querySelectorAll('.m3dk')].some(x => !x.checked)) {
      UI.toast('Chưa tích đủ ba điều kiện');
      return;
    }
    const v = { ok: ok ? '1' : '0', sau: sau && sau.value ? 1 : 0, ngay: D.today() };
    UI.closeModal();
    KT.snapshot();
    S().company.mien3 = v;
    KT.touch(true);
    UI.render();
    UI.toast(ok ? 'Đã áp dụng miễn thuế 3 năm đầu' : 'Đã ghi nhận');
  };
})(window);
