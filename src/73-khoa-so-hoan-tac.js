// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== RÀO KHÓA SỔ VÀ HOÀN TÁC =====
   Khóa sổ được giữ ở một chỗ duy nhất: mọi thay đổi dữ liệu đều đi qua KT.touch, nên ở đó so phần đã khóa với bản chụp.
   Khác thì trả lại như cũ, dù thay đổi đến từ nút nào. Dữ liệu dùng chung nhiều người có cách kiểm riêng (E05) nên không áp ở đây. */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    S = () => KT.S,
    num = KT.num;
  const COT = ['ct', 'ng', 'no', 'co', 'st', 'sl', 'gia', 'dt', 'vt', 'dh', 'thue', 'gt', 'hd', 'kh', 'nhd', 'dg', 'tag'],
    COT_DK = ['tk', 'no', 'co', 'dt', 'vt', 'sl'];
  const ky = (o, C) => JSON.stringify(C.map(k => (o[k] == null ? '' : k === 'ng' ? D.parse(o[k]) || '' : String(o[k]))));
  const khoa = (l, k) => {
    const d = D.parse(l.ng);
    return !!d && d <= k;
  };
  const dauKy = () =>
    S()
      .opening.filter(o => num(o.no) || num(o.co))
      .map(o => ky(o, COT_DK))
      .sort()
      .join();
  let chot = {},
    bo = false;
  const chup = () => {
    const k = S().lockedUntil || '';
    chot = { S: S(), k };
    if (!k) return;
    const L = S().journal.filter(l => khoa(l, k));
    chot.ky = L.map(l => ky(l, COT))
      .sort()
      .join();
    chot.J = JSON.stringify(L);
    chot.dk = k >= (D.parse(S().company.fyStart) || '') ? dauKy() : null;
    chot.O = JSON.stringify(S().opening);
  };
  const lech = () => chot.S !== S() || chot.k !== (S().lockedUntil || '');
  const giu = () => {
    if (KT.dbMode || bo) return;
    if (lech()) {
      chup();
      return;
    }
    if (!chot.k) return;
    const L = S().journal,
      doiJ =
        L.filter(l => khoa(l, chot.k))
          .map(l => ky(l, COT))
          .sort()
          .join() !== chot.ky,
      doiO = chot.dk !== null && dauKy() !== chot.dk;
    if (!doiJ && !doiO) return;
    let boDi = 0;
    if (doiJ) {
      const cu = JSON.parse(chot.J),
        id = new Set(cu.map(l => l.id));
      boDi = L.filter(l => !id.has(l.id) && khoa(l, chot.k)).length;
      S().journal = cu.concat(L.filter(l => !id.has(l.id) && !khoa(l, chot.k)));
    }
    if (doiO) S().opening = JSON.parse(chot.O);
    setTimeout(
      () =>
        UI.toast(
          'Sổ đã khóa đến ' +
            D.fmt(chot.k) +
            (doiO && !doiJ ? ', gồm cả số dư đầu kỳ' : '') +
            (boDi ? '. Không ghi ' + boDi + ' dòng có ngày trong kỳ đã khóa' : '. Phần đã khóa giữ nguyên') +
            ', muốn sửa thì mở khóa trước ở Công ty và hệ thống.',
        ),
      40,
    );
  };
  /** việc được phép chạm vào phần đã khóa: đóng sổ năm, mở lại năm, xử lý chứng từ sửa sau khi khóa */
  KT.quaKhoa = fn => {
    const b = bo;
    bo = true;
    try {
      return fn();
    } finally {
      bo = b;
      if (!bo) chup();
    }
  };
  KT.truocDoi.unshift(() => {
    giu();
  });
  UI.truocVe.unshift(() => {
    if (!KT.dbMode && lech()) chup();
  });
  ['closePeriod', 'closeYear', 'reopenYear'].forEach(k => {
    const g = KT[k];
    if (g)
      KT[k] = function () {
        return KT.quaKhoa(() => g.apply(this, arguments));
      };
  });

  /* mỗi thao tác sửa dữ liệu là một bước hoàn tác; việc đã tự chụp thì KT.motBuoc bỏ bản chụp thừa */
  const SUA = {
    act: 'rvall rvclr dmadd dkgrp dksug dksort dkclean nptadd khadd khdel nptdel lossadd lossdel ctuall lsadd lsdel lgreset lgapply lgfill cpdel m3luu',
    chg: 'psf psnvk rvone dmf nptf khf co lock lg lgs lgd fil done loss tatmien tat30 paystd kemchk vdoc lao vgck vgname ck08 qlc kknhap kkts psfill pay',
  };
  Object.keys(SUA).forEach(t =>
    SUA[t].split(' ').forEach(k => {
      const g = UI[t][k];
      if (g) UI[t][k] = KT.lop((...a) => KT.motBuoc(() => g(...a), k === 'pay'));
    }),
  );
})(window);
