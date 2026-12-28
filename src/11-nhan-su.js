// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== NHÂN SỰ: lương, BHXH/BHYT/BHTN/KPCĐ, thuế TNCN ===== */
(function (G) {
  'use strict';
  const KT = G.KT,
    D = KT.d;
  const H = (KT.hr = {});

  /** tỷ lệ bảo hiểm tại một ngày: trừ phần giảm mức đóng TNLĐ, BNN khi còn hiệu lực */
  H.bhAt = d => {
    const b = H.legalVal ? H.legalVal('bh') : KT.S.legal.bh,
      g = b.tnldGiam;
    if (!g || d < g.from || d > g.to) return b;
    return Object.assign({}, b, { nsd: Object.assign({}, b.nsd, { bhxh: Math.round((b.nsd.bhxh - (b.tnldBnn - g.v)) * 1e6) / 1e6 }) });
  };
  H.legalAt = ym => {
    const S = KT.S,
      lg = S.legal,
      d = D.eom(ym);
    const vung = S.company.vung || 2;
    return {
      luongCoSo: KT.at(lg.luongCoSo, d).v,
      luongTT: KT.at(lg.luongTT[vung], d).v,
      gt: KT.at(lg.giamTru, d),
      bieu: KT.at(lg.bieuThue, d).b,
      bh: H.bhAt(d),
    };
  };
  H.bieu = (income, brackets, scale) => {
    // thuế lũy tiến từng phần
    let tax = 0,
      prev = 0;
    scale = scale || 1;
    for (const [cap, r] of brackets) {
      const top = cap == null ? Infinity : cap * scale;
      if (income > prev) tax += (Math.min(income, top) - prev) * r;
      if (income <= top) break;
      prev = top;
    }
    return KT.rnd(tax);
  };
  H.nptCount = (e, ym) => (e.npt || []).filter(n => (!n.tu || n.tu <= D.eom(ym)) && (!n.den || n.den >= D.bom(ym))).length;
  H.activeIn = (e, ym) => (!e.vao || e.vao <= D.eom(ym)) && (!e.nghi || e.nghi >= D.bom(ym));

  /** Tính lương một nhân viên trong tháng. rec: {ngayCong, thuong, ot, otMienThue, khauTruKhac, ung, khongDongBH, thuNhapKhac} */
  H.legalVal = k => {
    const v = KT.S.legal[k];
    return v != null ? v : KT.defaultLegal()[k];
  };
  H.anTruaCap = ym => (ym >= '2026-07' ? H.legalVal('anTruaMienThue2') : H.legalVal('anTruaMienThue'));
  H.vlNguong = ym => (ym >= '2026-07' ? H.legalVal('nguongKhauTruVangLai2') : H.legalVal('nguongKhauTruVangLai'));
  H.otMienToanBo = ym => ym >= String(H.legalVal('otMienToanBoTu')).slice(0, 7);
  H.bhTnCap = ym => (ym >= '2026-07' ? H.legalVal('bhTuNguyenTran2') : H.legalVal('bhTuNguyenTran'));
  /* ===== DANH MỤC PHÂN LOẠI THU NHẬP: khoản nào tính bảo hiểm, khoản nào chịu thuế TNCN =====
   bh   : tính vào tiền lương đóng BHXH, BHYT, BHTN (Luật BHXH 2024, NĐ 158/2025)
   thue : 'ct' chịu thuế | 'tran' miễn đến mức trần | 'mien' miễn toàn bộ (Luật Thuế TNCN 2025, NĐ 253/2026)
   Người dùng sửa mặc định ở màn hình Phân loại thu nhập (lưu ở company.pcDef); từng nhân viên vẫn chỉnh riêng được. */
  H.PC = [
    {
      loai: 'chucvu',
      ten: 'Phụ cấp chức vụ, chức danh',
      bh: 1,
      thue: 'ct',
      nhom: 'Phụ cấp lương',
      note: 'Phụ cấp lương theo Luật BHXH 2024',
    },
    { loai: 'tn', ten: 'Phụ cấp trách nhiệm', bh: 1, thue: 'ct', nhom: 'Phụ cấp lương', note: 'Phụ cấp lương' },
    {
      loai: 'doc',
      ten: 'Phụ cấp nặng nhọc, độc hại, nguy hiểm',
      bh: 1,
      thue: 'ct',
      nhom: 'Phụ cấp lương',
      note: 'Phần chênh lệch cao hơn mức bình thường có thể được miễn thuế theo quy định; chọn Miễn đến mức nếu đủ điều kiện',
    },
    { loai: 'tnien', ten: 'Phụ cấp thâm niên', bh: 1, thue: 'ct', nhom: 'Phụ cấp lương', note: 'Phụ cấp lương' },
    { loai: 'kv', ten: 'Phụ cấp khu vực, thu hút, lưu động', bh: 1, thue: 'ct', nhom: 'Phụ cấp lương', note: 'Phụ cấp lương' },
    {
      loai: 'bs',
      ten: 'Khoản bổ sung khác ghi trong HĐLĐ',
      bh: 1,
      thue: 'ct',
      nhom: 'Khoản bổ sung',
      note: 'Chỉ tính BH khi có số tiền xác định, trả thường xuyên, ghi trong hợp đồng',
    },
    {
      loai: 'kn',
      ten: 'Phụ cấp kiêm nhiệm',
      bh: 0,
      thue: 'ct',
      nhom: 'Hỗ trợ, phụ cấp khác',
      note: 'Không tính BH nếu không phải phụ cấp lương ghi trong hợp đồng',
    },
    {
      loai: 'an',
      ten: 'Tiền ăn giữa ca',
      bh: 0,
      thue: 'tran',
      nhom: 'Hỗ trợ, phụ cấp khác',
      note: 'Miễn thuế đến mức trần ăn giữa ca của tháng, tính chung với ô Ăn trưa; nên tính theo ngày đi làm',
    },
    { loai: 'cc', ten: 'Phụ cấp chuyên cần', bh: 0, thue: 'ct', nhom: 'Hỗ trợ, phụ cấp khác', note: '' },
    { loai: 'xang', ten: 'Hỗ trợ xăng xe', bh: 0, thue: 'ct', nhom: 'Hỗ trợ, phụ cấp khác', note: 'Không tính BH; chịu thuế TNCN' },
    {
      loai: 'dt',
      ten: 'Hỗ trợ điện thoại',
      bh: 0,
      thue: 'tran',
      tran: 0,
      nhom: 'Hỗ trợ, phụ cấp khác',
      note: 'Không tính BH; miễn thuế trong mức khoán ghi ở quy chế (Nghị định 253/2026/NĐ-CP), phần vượt chịu thuế. Chưa có quy chế thì để mức miễn là 0',
    },
    { loai: 'dl', ten: 'Hỗ trợ đi lại', bh: 0, thue: 'ct', nhom: 'Hỗ trợ, phụ cấp khác', note: 'Không tính BH; chịu thuế TNCN' },
    { loai: 'nha', ten: 'Hỗ trợ tiền nhà ở', bh: 0, thue: 'ct', nhom: 'Hỗ trợ, phụ cấp khác', note: 'Không tính BH; chịu thuế TNCN' },
    { loai: 'gt', ten: 'Hỗ trợ giữ trẻ, nuôi con nhỏ', bh: 0, thue: 'ct', nhom: 'Hỗ trợ, phụ cấp khác', note: 'Không tính BH' },
    { loai: 'hh', ten: 'Hỗ trợ hiếu, hỷ, sinh nhật', bh: 0, thue: 'ct', nhom: 'Hỗ trợ, phụ cấp khác', note: 'Không tính BH' },
    {
      loai: 'tp',
      ten: 'Trang phục (tiền)',
      bh: 0,
      thue: 'tran',
      tran: 416667,
      nhom: 'Hỗ trợ, phụ cấp khác',
      note: 'Miễn thuế đến mức trần hằng năm (5 triệu đồng/năm quy ra tháng theo hướng dẫn cũ); cần đối chiếu quy định hiện hành',
    },
    {
      loai: 'ctp',
      ten: 'Công tác phí theo quy chế',
      bh: 0,
      thue: 'mien',
      nhom: 'Hỗ trợ, phụ cấp khác',
      note: 'Miễn thuế khi chi đúng quy chế, có chứng từ',
    },
  ];
  /** Phân loại cố định của các khoản có ô riêng trong bảng lương (không sửa được) */
  H.FIXED = [
    { ten: 'Lương theo hợp đồng', bh: 1, thue: 'ct', note: 'Tính BH theo mức ghi trong hợp đồng' },
    { ten: 'Phụ cấp tính BH (cột trong danh mục nhân viên)', bh: 1, thue: 'ct', note: '' },
    { ten: 'Ăn giữa ca, ăn trưa', bh: 0, thue: 'tran', note: 'Miễn thuế đến mức trần theo ngày hiệu lực (xem tham số)' },
    { ten: 'Thưởng', bh: 0, thue: 'ct', note: 'Không tính BH; chịu thuế TNCN. Thưởng sáng kiến có điều kiện riêng' },
    { ten: 'Làm thêm giờ, làm đêm', bh: 0, thue: 'mien', note: 'Từ kỳ tính thuế 2026 miễn thuế phần theo luật; phần vượt chịu thuế' },
    { ten: 'Thu nhập khác chịu thuế', bh: 0, thue: 'ct', note: '' },
    { ten: 'Thu nhập miễn thuế khác (ngày phép chưa nghỉ, trợ cấp thôi việc)', bh: 0, thue: 'mien', note: '' },
  ];
  /** Danh mục đã áp dụng thay đổi mặc định của người dùng */
  H.pcCat = () => {
    const o = KT.S.company.pcDef || {};
    return H.PC.map(x => Object.assign({}, x, o[x.loai] || {}));
  };
  /** Bảng phân tích thu nhập từng nhân viên theo từng khoản, có tổng thu nhập tính BH và thu nhập chịu thuế */
  H.breakdown = (ym, m0) => {
    const m = m0 || H.month(ym),
      cat = H.pcCat();
    const cols = [
      { k: 'luongCB', ten: 'Lương theo ngày công', bh: 1, thue: 'ct' },
      { k: 'pcbh', ten: 'Phụ cấp tính BH (cột danh mục)', bh: 1, thue: 'ct' },
      { k: 'anTrua', ten: 'Ăn trưa', bh: 0, thue: 'tran' },
      ...cat.map(x => ({ k: 'k:' + x.loai, ten: x.ten, bh: x.bh, thue: x.thue, loai: x.loai })),
      { k: 'khac', ten: 'Khoản khác (ngoài danh mục)', bh: 0, thue: 'ct' },
      { k: 'thuong', ten: 'Thưởng', bh: 0, thue: 'ct' },
      { k: 'ot', ten: 'Làm thêm giờ', bh: 0, thue: 'mien' },
      { k: 'tnk', ten: 'Thu nhập khác', bh: 0, thue: 'ct' },
    ];
    const rows = m.rows.map(x => {
      const v = {};
      const c = x.c;
      v.luongCB = c.luongCB;
      v.pcbh = c.phuCapLuong;
      v.anTrua = c.anTrua + c.phuCapKhac;
      for (const q of c.khoan) {
        const key = q.loai && cat.some(y => y.loai === q.loai) ? 'k:' + q.loai : 'khac';
        v[key] = (v[key] || 0) + q.amt;
      }
      v.thuong = c.thuong;
      v.ot = c.ot;
      v.tnk = KT.num(x.rec.thuNhapKhac) + c.mienKhac;
      return { e: x.e, c, v };
    });
    return { m, cols, rows };
  };
  /** Các khoản phụ cấp, hỗ trợ khai báo theo nhân viên: {ten, loai, so, bh(tính vào lương đóng BH), thue: ct|mien|tran, tran, codinh(không tính theo ngày công), tu, den} */
  /** khoản chưa bị chỉnh riêng (ow=false) luôn theo danh mục Phân loại thu nhập hiện hành: đổi danh mục là lương, BHXH, thuế TNCN đổi theo */
  /** đơn hàng nhận chi phí: '*' = lệnh sản xuất đang chạy trong tháng (bắt đầu ≤ cuối tháng, chưa hoàn thành trước đầu tháng; lấy lệnh mở sớm nhất) */
  H.dhAt = (dh, ym) => {
    if (dh !== '*') return dh || '';
    const l = ym + '-31';
    const c = (KT.S.orders || [])
      .filter(o => (o.loai || 'SX') === 'SX' && (o.bd || '') <= l && (!o.ht || o.ht.slice(0, 7) >= ym))
      .sort((a, b) => (a.bd || '').localeCompare(b.bd || ''));
    return c.length ? c[0].code : '';
  };
  H.khoanEff = k => {
    if (!k.loai || k.ow !== false) return k;
    const c = H.pcCat().find(x => x.loai === k.loai);
    return c ? Object.assign({}, k, { bh: !!c.bh, thue: c.thue, tran: c.tran || 0 }) : k;
  };
  H.khoanActive = (e, ym) => (e.khoan || []).filter(k => (!k.tu || k.tu <= D.eom(ym)) && (!k.den || k.den >= D.bom(ym))).map(H.khoanEff);
  /** tổng các khoản đang hiệu lực trong tháng: {tong, bh} theo số tiền khai báo đủ tháng */
  /** ngày công chuẩn của tháng: số người dùng nhập, chưa nhập thì đếm theo lịch */
  H.std = ym => KT.num((KT.S.payroll[ym] || {}).std) || (KT.cc ? KT.cc.chuan(ym) : 26);
  /** ngày công khi chưa chấm, chưa nhập: đủ công, phần 61 trừ những ngày chưa vào làm hoặc đã nghỉ việc */
  H.congDu = KT.lop((e, ym, std) => std);
  /** số ngày thật sự có mặt làm việc; phần 61 trừ ngày phép, lễ */
  H.ngayDi = KT.lop((e, ym, rec, cong) => cong);
  /** mức đủ tháng của một khoản: khoản tính theo ngày thì nhân ngày công chuẩn */
  H.khoanThang = (k, ym) => KT.num(k.so) * (k.cach === 'ngay' ? H.std(ym) : 1);
  H.khoanChu = k => KT.f(KT.num(k.so)) + (k.cach === 'ngay' ? ' đồng mỗi ngày đi làm' : ' đồng một tháng');
  H.khoanSum = (e, ym) =>
    H.khoanActive(e, ym).reduce(
      (a, k) => {
        const v = H.khoanThang(k, ym);
        a.tong += v;
        if (k.bh) a.bh += v;
        return a;
      },
      { tong: 0, bh: 0 },
    );
  /** Tính lương một nhân viên trong tháng. rec: {ngayCong, thuong, ot, otMienThue, mienKhac, bhTuNguyen, khauTruKhac, ung, khongDongBH, thuNhapKhac} */
  H.calcEmp = KT.lop((e, ym, rec, std) => {
    const lg = H.legalAt(ym);
    rec = rec || {};
    const r = {};
    std = std || H.std(ym);
    const cong = rec.ngayCong != null && rec.ngayCong !== '' ? KT.num(rec.ngayCong) : H.congDu(e, ym, std);
    const k = Math.min(1, cong / std);
    r.luongCB = KT.rnd(KT.num(e.luongCB) * k);
    r.phuCapLuong = KT.rnd(KT.num(e.phuCap) * k); // phụ cấp tính vào lương đóng BH
    r.anTrua = KT.rnd(KT.num(e.anTrua) * k);
    r.phuCapKhac = KT.rnd(KT.num(e.phuCapKhac) * k);
    r.khoan = [];
    let khTong = 0,
      khMien = 0,
      khBHfull = 0;
    for (const x of H.khoanActive(e, ym)) {
      const theoNgay = x.cach === 'ngay',
        so = KT.num(x.so),
        full = theoNgay ? so * std : so,
        nDi = theoNgay ? H.ngayDi(e, ym, rec, cong) : 0,
        amt = theoNgay ? KT.rnd(so * nDi) : x.codinh ? full : KT.rnd(full * k);
      let mien = 0;
      if (x.thue === 'mien') mien = amt;
      else if (x.thue === 'tran') mien = Math.min(amt, x.loai === 'an' ? Math.max(0, H.anTruaCap(ym) - r.anTrua) : KT.num(x.tran));
      r.khoan.push({
        ten: x.ten,
        loai: x.loai,
        k: x.k,
        amt,
        bh: !!x.bh,
        mien,
        tinh: theoNgay
          ? KT.f(so) + ' × ' + KT.fq(nDi) + ' ngày đi làm'
          : x.codinh
            ? 'Mỗi tháng, không theo ngày công'
            : KT.f(so) + ' ÷ ' + std + ' × ' + KT.fq(Math.round(Math.min(cong, std) * 100) / 100) + ' ngày',
      });
      khTong += amt;
      khMien += mien;
      if (x.bh) khBHfull += full;
    }
    r.khoanTong = khTong;
    r.thuong = KT.num(rec.thuong);
    r.ot = KT.num(rec.ot);
    const otSet = rec.otMienThue !== undefined && rec.otMienThue !== '' && rec.otMienThue != null;
    r.otMien = otSet ? Math.min(KT.num(rec.otMienThue), r.ot) : H.otMienToanBo(ym) ? r.ot : 0;
    r.mienKhac = KT.num(rec.mienKhac); // thu nhập khác được miễn thuế (ngày phép chưa nghỉ, trợ cấp thôi việc…)
    r.tong = r.luongCB + r.phuCapLuong + r.anTrua + r.phuCapKhac + khTong + r.thuong + r.ot + KT.num(rec.thuNhapKhac) + r.mienKhac;
    // đóng BH: lương + phụ cấp lương + khoản bổ sung tính BH; không gồm thưởng, ăn ca, xăng xe, điện thoại… (khai báo ở bảng khoản)
    /* không hưởng lương từ 14 ngày làm việc trong tháng thì không đóng (Luật BHXH 41/2024/QH15, Điều 33 khoản 5). Đã chấm từng ngày thì
       phần chấm công tự đánh dấu; ở đây xét khi chỉ nhập số ngày công. Người dùng bỏ dấu (false) là hai bên thỏa thuận vẫn đóng */
    r.khongLuong = Math.max(0, Math.round((std - cong) * 100) / 100);
    /* làm không trọn thời gian: ngày không xếp lịch không phải ngày nghỉ không lương; lương tháng từ mức tham chiếu mới thuộc diện bắt buộc,
       mức đóng thấp nhất cũng là mức tham chiếu (Luật BHXH 41/2024/QH15, Điều 2 và Điều 31) */
    r.nghi14 = !e.banTG && rec.khongDongBH == null && !rec.cc && !rec.lt && r.khongLuong >= 14;
    const base0 = KT.num(e.luongDongBH) || KT.num(e.luongCB) + KT.num(e.phuCap) + khBHfull;
    r.duoiMuc = !!e.banTG && base0 < lg.luongCoSo;
    const bhOn =
      !r.duoiMuc &&
      e.thamGiaBH !== false &&
      !rec.khongDongBH &&
      !r.nghi14 &&
      e.hdlLoai !== 'thoivu' &&
      e.loaiHD !== 'thoivu' &&
      e.loaiHD !== 'thuviec';
    const capBH = lg.luongCoSo * lg.bh.capMul,
      capTN = lg.luongTT * lg.bh.capMul;
    const san = e.banTG ? lg.luongCoSo : lg.luongTT * (e.quaDaoTao ? 1 + H.legalVal('congQuaDaoTao') : 1);
    r.san = san;
    r.capBH = capBH;
    r.capTN = capTN;
    r.base0 = base0;
    r.baseBH = bhOn ? Math.min(Math.max(base0, san), capBH) : 0;
    r.baseTN = bhOn && e.dongBHTN !== false ? Math.min(Math.max(base0, san), capTN) : 0;
    const n = lg.bh.nld,
      s = lg.bh.nsd;
    r.nld = { bhxh: KT.rnd(r.baseBH * n.bhxh), bhyt: KT.rnd(r.baseBH * n.bhyt), bhtn: KT.rnd(r.baseTN * n.bhtn) };
    r.nsd = { bhxh: KT.rnd(r.baseBH * s.bhxh), bhyt: KT.rnd(r.baseBH * s.bhyt), bhtn: KT.rnd(r.baseTN * s.bhtn) };
    r.kpcd = bhOn && (KT.S.company || {}).kpcd !== '0' ? KT.rnd(r.baseBH * lg.bh.kpcd) : 0; // KPCĐ do đơn vị quyết định (mặc định có trích)
    r.bhNLD = r.nld.bhxh + r.nld.bhyt + r.nld.bhtn;
    r.bhNSD = r.nsd.bhxh + r.nsd.bhyt + r.nsd.bhtn;
    // thuế TNCN
    r.anTruaMien = Math.min(r.anTrua, H.anTruaCap(ym));
    r.mienThue = r.anTruaMien + r.otMien + khMien + r.mienKhac;
    r.tnct = r.tong - r.mienThue;
    r.giamTruGC = lg.gt.ban + lg.gt.pt * H.nptCount(e, ym);
    r.bhTN = Math.min(KT.num(rec.bhTuNguyen), H.bhTnCap(ym)); // bảo hiểm hưu trí bổ sung / nhân thọ được trừ (có trần)
    const ktBieu = e.thueKieu !== 'vanglai' && e.thueKieu !== 'khongkhautru';
    r.tntt = ktBieu ? Math.max(0, r.tnct - r.bhNLD - r.bhTN - r.giamTruGC) : 0;
    if (e.thueKieu === 'vanglai') r.tncn = r.tnct >= H.vlNguong(ym) ? KT.rnd(r.tnct * H.legalVal('thueKhauTruVangLai')) : 0;
    else if (e.thueKieu === 'khongkhautru') r.tncn = 0;
    else r.tncn = H.bieu(r.tntt, lg.bieu);
    r.ung = KT.num(rec.ung);
    r.khauTruKhac = KT.num(rec.khauTruKhac);
    // đoàn phí công đoàn: chỉ đoàn viên công đoàn cơ sở; 0,5% lương đóng BHXH, tối đa 10% lương cơ sở; không đóng BHXH thì 1% lương cơ sở (Điều lệ Công đoàn, QĐ 61/QĐ-TLĐ 2025)
    {
      const dpR = lg.bh.doanPhi == null ? 0.005 : lg.bh.doanPhi,
        dpC = (lg.bh.doanPhiCap == null ? 0.1 : lg.bh.doanPhiCap) * lg.luongCoSo;
      r.doanPhi =
        e.doanVien && !rec.khongDoanPhi && dpR > 0 ? KT.rnd(Math.min(r.baseBH > 0 ? r.baseBH * dpR : lg.luongCoSo * 0.01, dpC)) : 0;
    }
    r.thucLinh = r.tong - r.bhNLD - r.tncn - r.ung - r.khauTruKhac - r.doanPhi;
    r.chiPhiDN = r.tong + r.bhNSD + r.kpcd;
    r.cong = cong;
    return r;
  });
  H.month = ym => {
    const S = KT.S,
      pr = S.payroll[ym] || { rows: {} };
    const std = H.std(ym);
    const rows = [];
    const T = { tong: 0, bhNLD: 0, bhNSD: 0, kpcd: 0, doanPhi: 0, tncn: 0, thucLinh: 0, chiPhiDN: 0, mienThue: 0, tnct: 0, tntt: 0 };
    for (const e of S.employees) {
      if (!H.activeIn(e, ym) || (H.chi && !H.chi(e))) continue; // H.chi: chỉ lấy người của một nơi khai thuế
      const rec = pr.rows[e.code] || {};
      const c = H.calcEmp(e, ym, rec, std);
      rows.push({ e, c, rec });
      for (const k of Object.keys(T)) T[k] += c[k];
    }
    return { ym, std, rows, T, posted: !!pr.posted };
  };
  /** bảng lương của tháng, thêm người chỉ có lương trong Sổ PS */
  H.tinh = KT.lop(ym => H.month(ym));
  /** bảng lương theo đúng số đã ghi sổ: phiếu lương, D02-LT, tờ khai và quyết toán thuế TNCN cùng lấy ở đây */
  H.bang = KT.lop(ym => H.tinh(ym));
  /** khóa của một người trong bảng lương; người chưa có hồ sơ thì lấy theo tên */
  H.khoa = r => r.e.code || '~' + r.e.name;
  H.bhMonth = (ym, lay = H.bang) => {
    const m = lay(ym);
    let nl = 0,
      ns = 0,
      kp = 0;
    for (const r of m.rows) {
      nl += r.c.bhNLD;
      ns += r.c.bhNSD;
      kp += r.c.kpcd;
    }
    return { nld: nl, nsd: ns, kpcd: kp, total: nl + ns };
  };
  /** Thuế TNCN khấu trừ trong kỳ (từ bảng lương) */
  /** noi: chỉ người làm ở nơi khai thuế TNCN đó, '' là trụ sở; bỏ trống là cả công ty */
  H.pitPeriod = (from, to, noi, lay = H.bang) => {
    let withheld = 0,
      income = 0,
      n = 0;
    for (const per of KT.tax.periods('thang', from, to)) {
      const rows = lay(per.key).rows.filter(r => noi === undefined || KT.dd.noiKhaiTN(r.e) === noi);
      rows.forEach(r => {
        withheld += r.c.tncn;
        income += r.c.tong;
      });
      n = Math.max(n, rows.length);
    }
    return { withheld, income, n };
  };
  /** Quyết toán TNCN năm (theo lũy tiến năm) */
  H.qtt = year => {
    const nguoi = new Map(),
      lg = H.legalAt(year + '-12');
    for (let m = 1; m <= 12; m++)
      for (const r of H.bang(year + '-' + String(m).padStart(2, '0')).rows) {
        const k = H.khoa(r),
          o = nguoi.get(k) || {
            e: KT.S.employees.find(e => e.code === r.e.code) || r.e,
            months: 0,
            tong: 0,
            mien: 0,
            bh: 0,
            gc: 0,
            daKT: 0,
          };
        nguoi.set(k, o);
        o.months++;
        o.tong += r.c.tong;
        o.mien += r.c.mienThue;
        o.bh += r.c.bhNLD + r.c.bhTN;
        o.daKT += r.c.tncn;
        o.gc += r.c.giamTruGC;
      }
    return [...nguoi.values()].map(o => {
      const tnct = o.tong - o.mien,
        tntt = Math.max(0, tnct - o.bh - o.gc),
        thue = o.e.thueKieu === 'vanglai' || o.e.thueKieu === 'khongkhautru' ? o.daKT : H.bieu(tntt, lg.bieu, 12);
      return Object.assign(o, { tnct, tntt, thue, chenh: thue - o.daKT });
    });
  };
  /** Danh sách lao động tham gia BHXH (D02-LT) + tăng/giảm so với tháng trước */
  H.d02 = ym => {
    const cur = H.bang(ym),
      prev = H.bang(D.addMonths(ym, -1));
    const pm = new Map(prev.rows.map(r => [H.khoa(r), r]));
    const rows = cur.rows
      .filter(r => r.c.baseBH > 0)
      .map((r, i) => {
        const p = pm.get(H.khoa(r));
        let ghi = '';
        if (!p || p.c.baseBH <= 0) ghi = 'Tăng lao động';
        else if (Math.abs(p.c.baseBH - r.c.baseBH) > 0.5) ghi = 'Điều chỉnh mức đóng (' + KT.f(p.c.baseBH) + ' → ' + KT.f(r.c.baseBH) + ')';
        return {
          stt: i + 1,
          ma: r.e.code,
          ten: r.e.name,
          so: r.e.soBHXH || '',
          cccd: r.e.cccd || '',
          chucDanh: r.e.chucDanh || '',
          baseBH: r.c.baseBH,
          baseTN: r.c.baseTN,
          nld: r.c.bhNLD,
          nsd: r.c.bhNSD,
          ghi,
        };
      });
    const giam = [];
    for (const r of prev.rows)
      if (r.c.baseBH > 0 && !cur.rows.find(x => H.khoa(x) === H.khoa(r) && x.c.baseBH > 0))
        giam.push({ ma: r.e.code, ten: r.e.name, so: r.e.soBHXH || '', ghi: 'Giảm lao động' });
    return { ym, rows, giam, T: cur.T };
  };

  /* ---------- bút toán tự sinh ---------- */
  const A = (KT.auto = {});
  const lastDay = ym => D.eom(ym);
  A.tagOf = (kind, key) => 'auto-' + kind + ':' + key;
  A.lines = tag => KT.S.journal.filter(l => l.tag === tag);
  /** thay thế toàn bộ dòng tự sinh của tag bằng `lines` mới (xem trước khi áp dụng) */
  A.apply = (tag, lines) => {
    KT.snapshot();
    KT.S.journal = KT.S.journal.filter(l => l.tag !== tag);
    {
      const m = /^auto-dc:(\d{4}-\d\d)$/.exec(tag);
      if (m) A.uocGhi(m[1], lines);
    }
    A.chen(tag, lines);
    KT.touch();
  };
  /** đưa các dòng tự ghi vào Sổ PS, đứng sau dòng cuối cùng có ngày không trễ hơn, để không nằm lạc ở cuối bảng */
  A.chen = (tag, lines) => {
    const J = KT.S.journal,
      ngay = lines.reduce((x, l) => (D.parse(l.ng) > x ? D.parse(l.ng) : x), '');
    let i = J.length;
    while (i && (D.parse(J[i - 1].ng) || '') > ngay) i--;
    lines.forEach(l => {
      delete l._u;
      delete l._k;
      l.tag = tag;
      l.id = KT.newId();
      l.mod = D.today();
    });
    J.splice(i || J.length, 0, ...lines);
  };
  /* Khoản suy ra từ tiền (_u) chỉ ghi khi người dùng đồng ý, theo từng khách, từng nhà cung cấp (_k).
     company.uocOk[tháng]: 1 là đồng ý cả tháng (dữ liệu cũ), hoặc { khóa: 1 } */
  A.uocDuoc = (ym, l) => {
    const o = (KT.S.company.uocOk || {})[ym];
    return !l._u || (typeof o === 'object' ? !!(o && o[l._k]) : !!o);
  };
  A.uocGhi = (ym, lines) => {
    const c = KT.S.company,
      ks = lines.filter(l => l._u).map(l => l._k);
    if (!ks.length) return;
    c.uocOk = c.uocOk || {};
    if (c.uocOk[ym] && typeof c.uocOk[ym] !== 'object') return;
    c.uocOk[ym] = Object.assign({}, c.uocOk[ym]);
    ks.forEach(k => {
      c.uocOk[ym][k] = 1;
    });
  };
  /** đánh dấu khoản đã thu, đã trả là tiền ứng trước: chưa phải doanh thu, chi phí. khoa: '131|mã' hoặc '331|mã'; so = 0 là bỏ dấu */
  A.ungTruoc = (khoa, ym, so) => {
    const c = KT.S.company,
      u = (c.ungTruoc = c.ungTruoc || {});
    if (so > 0) u[khoa] = { ym, st: so };
    else delete u[khoa];
    Object.values(c.uocOk || {}).forEach(o => typeof o === 'object' && delete o[khoa]);
  };
  A.remove = tag => {
    KT.snapshot();
    KT.S.journal = KT.S.journal.filter(l => l.tag !== tag);
    KT.touch();
  };
  A.exists = tag => KT.S.journal.some(l => l.tag === tag);
  const ln = (ct, ng, no, co, st, dg, x) => Object.assign({ ct, ng, no, co, st: KT.rnd(st), dg, nth: 'Tự động' }, x || {});
  const nextCt = (p, y) => {
    const mx = KT.S.journal.reduce((m, l) => {
      const r = String(l.ct || '').match(new RegExp('^' + p + String(y).slice(2) + '-(\\d+)'));
      return r ? Math.max(m, +r[1]) : m;
    }, 0);
    return p + String(y).slice(2) + '-' + String(mx + 1).padStart(4, '0');
  };
  A.nextCt = nextCt;

  /* ----- TÀI KHOẢN CON: bút toán tự sinh, mẫu nhập ghi đúng tài khoản con sổ đang dùng, để tài khoản con không còn treo số dư ----- */
  const conDung = KT.nho(() => {
    const dem = {},
      o = {};
    KT.S.journal
      .concat(KT.S.opening.map(q => ({ no: q.tk })))
      .forEach(l =>
        (l.tag && !/^3331/.test(l.co || '') ? [] : [l.no, l.co]).forEach(a => /^(334|3331)/.test(a || '') && (dem[a] = (dem[a] || 0) + 1)),
      );
    [
      ['334', '3341'],
      ['3331', '33311'],
    ].forEach(([me, con]) => (o[me] = KT.acc.has(con) && (dem[con] || 0) > (me === '3331' ? 0 : dem[me] || 0) ? con : me));
    return o;
  });
  KT.tkCon = a => conDung()[a] || a;
  const theoCon = (A.theoCon = l => Object.assign(l, { no: KT.tkCon(l.no), co: KT.tkCon(l.co) }));
  /** số Nợ − Có trong khoảng ngày của đúng từng tài khoản đã ghi thuộc nhóm a; tinh(l) trả về 1, 0, −1 cho mỗi dòng */
  const tungCon = (a, from, to, tinh) => {
    const m = new Map();
    KT.compute().lines.forEach(l => {
      if (l.date < from || l.date > to) return;
      const s = tinh(l);
      if (s)
        [
          [l.no, 1],
          [l.co, -1],
        ].forEach(([t, d]) => t.startsWith(a) && m.set(t, (m.get(t) || 0) + d * s * l.amt));
    });
    return [...m].filter(x => Math.abs(x[1]) > 0.5).sort((x, y) => (x[0] < y[0] ? -1 : 1));
  };
  /** tách dòng ghi Có tài khoản mẹ nhóm 62 thành các tài khoản con đang có số, ưu tiên phần cùng đơn hàng */
  const tachCo62 = (lines, from, to, bo) => {
    const con = new Map();
    KT.compute().lines.forEach(l => {
      if (l.date < from || l.date > to || l.tag === bo) return;
      if (/^62[1237]/.test(l.no)) con.set(l.no + '|' + (l.dh || ''), (con.get(l.no + '|' + (l.dh || '')) || 0) + l.amt);
      if (/^62[1237]/.test(l.co)) con.set(l.co + '|' + (l.dh || ''), (con.get(l.co + '|' + (l.dh || '')) || 0) - l.amt);
    });
    return lines.flatMap(l => {
      if (!/^62[1237]$/.test(l.co)) return [l];
      const ra = new Map();
      let c = l.st;
      [k => k.endsWith('|' + (l.dh || '')), () => true].forEach(hop =>
        [...con.keys()].sort().forEach(k => {
          const v = Math.min(c, KT.rnd(con.get(k)));
          if (!k.startsWith(l.co) || !hop(k) || v <= 0) return;
          const t = k.split('|')[0];
          ra.set(t, (ra.get(t) || 0) + v);
          con.set(k, con.get(k) - v);
          c -= v;
        }),
      );
      if (c > 0) ra.set(l.co, (ra.get(l.co) || 0) + c);
      return [...ra].map(([co, st]) => Object.assign({}, l, { co, st }));
    });
  };

  /** Lương + BH + TNCN */
  A.payroll = ym => {
    const m = H.month(ym);
    const d = lastDay(ym);
    const y = +ym.slice(0, 4);
    const ct = A.tagOf('bl', ym);
    const out = [];
    const cn = 'BL' + String(y).slice(2) + '-' + ym.slice(5); // BL26-03 : số CT theo tháng
    for (const r of m.rows) {
      const e = r.e,
        c = r.c,
        cost = e.tkChiPhi || '642';
      const lab = ' – ' + e.name + ' T' + ym.slice(5) + '/' + y;
      const dh = H.dhAt(e.dh, ym);
      const thuongQuy = r.rec && r.rec.thuongNguon === 'quy'; // thưởng chi từ quỹ khen thưởng (3531) thay vì chi phí
      out.push(
        ln(
          cn,
          d,
          cost,
          '334',
          c.tong - (thuongQuy ? c.thuong : 0),
          'Tiền lương, phụ cấp' + (c.thuong && !thuongQuy ? ' và thưởng' : '') + lab,
          { dt: e.code, dh },
        ),
      );
      if (thuongQuy && c.thuong) out.push(ln(cn, d, '3531', '334', c.thuong, 'Thưởng từ quỹ khen thưởng' + lab, { dt: e.code }));
      if (c.bhNSD) {
        out.push(ln(cn, d, cost, '3383', c.nsd.bhxh, 'BHXH ' + KT.pct(H.legalAt(ym).bh.nsd.bhxh, 1) + ' NSDLĐ' + lab, { dt: '', dh }));
        out.push(ln(cn, d, cost, '3384', c.nsd.bhyt, 'BHYT 3% NSDLĐ' + lab, { dh }));
        if (c.nsd.bhtn) out.push(ln(cn, d, cost, '3386', c.nsd.bhtn, 'BHTN 1% NSDLĐ' + lab, { dh }));
      }
      if (c.kpcd) out.push(ln(cn, d, cost, '3382', c.kpcd, 'Kinh phí công đoàn 2%' + lab, { dh }));
      if (c.bhNLD) {
        out.push(ln(cn, d, '334', '3383', c.nld.bhxh, 'BHXH 8% trừ lương' + lab, { dt: e.code }));
        out.push(ln(cn, d, '334', '3384', c.nld.bhyt, 'BHYT 1,5% trừ lương' + lab, { dt: e.code }));
        if (c.nld.bhtn) out.push(ln(cn, d, '334', '3386', c.nld.bhtn, 'BHTN 1% trừ lương' + lab, { dt: e.code }));
      }
      if (c.tncn) out.push(ln(cn, d, '334', '3335', c.tncn, 'Khấu trừ thuế TNCN' + lab, { dt: e.code }));
      if (c.doanPhi)
        out.push(
          ln(cn, d, '334', KT.acc.has('3388') ? '3388' : '338', c.doanPhi, 'Đoàn phí công đoàn trừ lương (đoàn viên)' + lab, {
            dt: e.code,
          }),
        );
    }
    return { tag: ct, lines: out.filter(x => x.st > 0).map(theoCon), count: m.rows.length };
  };
  /** Khấu hao TSCĐ */
  A.depreciation = ym => {
    const out = [];
    const cn = 'KH' + ym.slice(2, 4) + '-' + ym.slice(5);
    for (const a of KT.S.assets) {
      const ng = KT.num(a.nguyenGia),
        n = Math.max(1, +a.thang || 1),
        kh = ng / n,
        start = a.batDau ? D.ym(a.batDau) : '';
      if (!start) continue;
      const from = a.khauHaoTuThangSau === false ? start : D.addMonths(start, 1); // mặc định: từ tháng kế tiếp tháng đưa vào sử dụng
      const idx = D.monthsBetween(from, ym);
      if (idx < 0 || idx >= n) continue;
      if (a.thanhLy && D.ym(a.thanhLy) < ym) continue;
      const amt = KT.rnd(idx === n - 1 ? ng - KT.rnd(kh) * idx : kh);
      if (!amt) continue; // tháng cuối nhận phần làm tròn để tổng đúng nguyên giá
      const co = { 213: '2143', 212: '2142', 217: '2147' }[String(a.nhom || '').slice(0, 3)] || '2141';
      out.push(
        ln(cn, lastDay(ym), a.tkChiPhi || '642', co, amt, 'Khấu hao ' + a.name + ' T' + ym.slice(5) + '/' + ym.slice(0, 4), {
          ts: a.code,
          dh: H.dhAt(a.dh, ym),
        }),
      );
    }
    return { tag: A.tagOf('kh', ym), lines: out };
  };
  /** hao mòn của tài sản tính đến ngày đầu năm ghi sổ: số đã khai ở hồ sơ, không khai thì theo thời gian đã dùng */
  A.hmDau = a => {
    const dau = KT.S.company.fyStart || '2026-01-01',
      ng = KT.num(a.nguyenGia),
      n = Math.max(1, +a.thang || 1);
    if (!a.batDau || a.batDau >= dau) return 0;
    if (a.hm != null && a.hm !== '') return KT.num(a.hm);
    const k = D.monthsBetween(D.addMonths(D.ym(a.batDau), a.khauHaoTuThangSau === false ? 0 : 1), D.ym(dau));
    return k >= n ? ng : k > 0 ? KT.rnd(ng / n) * k : 0;
  };
  /** Phân bổ chi phí chờ phân bổ / CCDC */
  A.prepaid = ym => {
    const out = [];
    const cn = 'PB' + ym.slice(2, 4) + '-' + ym.slice(5);
    for (const p of KT.S.prepaids) {
      const tot = KT.num(p.gia),
        n = Math.max(1, +p.thang || 1),
        start = D.ym(p.tu || '');
      if (!p.tu) continue;
      const idx = D.monthsBetween(start, ym);
      if (idx < 0 || idx >= n) continue;
      const amt = KT.rnd(idx === n - 1 ? tot - KT.rnd(tot / n) * idx : tot / n);
      if (!amt) continue;
      out.push(
        ln(cn, lastDay(ym), p.tkChiPhi || '642', '242', amt, 'Phân bổ ' + p.name + ' T' + ym.slice(5) + '/' + ym.slice(0, 4), {
          dh: H.dhAt(p.dh, ym),
        }),
      );
    }
    return { tag: A.tagOf('pb', ym), lines: out };
  };
  /* ----- KỲ TÍNH GIÁ THÀNH -----
   621, 622, 623, 627 phải hết số dư vào cuối kỳ tính giá thành (tháng, quý hoặc năm: company.kySX). Trong kỳ thì còn số là đúng. */
  const TK62 = ['621', '622', '623', '627'],
    sauThg = l => (D.parse(l.ng) || '').slice(0, 7);
  const sxDaGhi = KT.nho(() =>
    [...new Set(KT.S.journal.map(l => l.tag || ''))].map(t => /^auto-sx:([\d-]{7})_([\d-]{7})$/.exec(t)).filter(Boolean),
  );
  const thangNhapTP = KT.nho(() => new Set(KT.S.journal.filter(l => /^155/.test(l.no) && /^154/.test(l.co)).map(sauThg)));
  /** khóa kỳ giá thành: '2026-03' hoặc '2026-01_2026-03' → { dau, cuoi, from, to, ten, key } */
  A.kyTuKhoa = key => {
    const [dau, cuoi = dau] = key.split('_'),
      from = D.bom(dau),
      to = D.eom(cuoi);
    return { dau, cuoi, from, to, ten: KT.tenKy(from, to), key };
  };
  /** kỳ tính giá thành chứa tháng ym. Đã có bút toán tự sinh cho kỳ dài hơn thì theo kỳ đó.
    Tháng nào nhập kho thành phẩm thì kỳ dừng ở tháng đó, vì giá nhập kho lấy từ giá thành */
  A.kySX = ym => {
    const co = sxDaGhi().find(m => m[1] <= ym && ym <= m[2]);
    if (co) return A.kyTuKhoa(co[1] + '_' + co[2]);
    const k = (KT.S.company || {}).kySX,
      y = +ym.slice(0, 4),
      [a, b] = (k === 'nam' ? D.yRange(y) : k === 'quy' ? D.qRange(y, D.quarter(ym)) : [ym, ym]).map(x => x.slice(0, 7));
    let dau = a,
      cuoi = b;
    if (a !== b)
      for (let m = a; m < b; m = D.addMonths(m, 1))
        if (thangNhapTP().has(m)) {
          if (m < ym) dau = D.addMonths(m, 1);
          else {
            cuoi = m;
            break;
          }
        }
    return A.kyTuKhoa(dau === cuoi ? dau : dau + '_' + cuoi);
  };
  /** Chi phí tháng trước, sang tháng sau mới có dòng nhập tay chuyển vào 154: Map(mã dòng → [{ a: tài khoản, m: tháng có chi phí, st }]).
    Nhận theo tháng nêu trong diễn giải; không nêu thì theo số đã phát sinh trong tháng tính đến ngày ghi */
  const thangNeu = l => {
    const m = /th[aáÁ]ng\s*0?(\d{1,2})(?:\s*[\/.-]\s*(\d{4}))?|\bT0?(\d{1,2})\b(?:\s*[\/.-]\s*(\d{4}))?/i.exec(
      String(l.dg || '').normalize('NFC'),
    );
    if (!m) return '';
    const t = +(m[1] || m[3]),
      n = l.date.slice(0, 7);
    if (t < 1 || t > 12) return '';
    const y = +(m[2] || m[4]) || +n.slice(0, 4) - (t > +n.slice(5) ? 1 : 0);
    return y + '-' + String(t).padStart(2, '0');
  };
  A.ketTre = KT.nho(() => {
    const L = KT.compute(),
      R = new Map();
    for (const a of TK62) {
      const es = (L.byAcc.get(a) || []).filter(e => !/^auto-sx:/.test(e.l.tag || '')),
        con = new Map(),
        them = (m, v) => con.set(m, (con.get(m) || 0) + v),
        chuyen = e => e.s === 'C' && !e.l.tag && /^(154|632)/.test(e.l.no);
      if (!es.some(chuyen)) continue;
      es.forEach(e => {
        if (!chuyen(e)) them(e.l.date.slice(0, 7), e.s === 'N' ? e.l.amt : -e.l.amt);
      });
      const coTu = m => KT.S.journal.some(l => /^auto-sx:/.test(l.tag || '') && String(l.co).startsWith(a) && sauThg(l) === m);
      es.filter(chuyen)
        .sort((x, y) => (x.l.date < y.l.date ? -1 : x.l.date > y.l.date ? 1 : 0))
        .forEach(({ l }) => {
          const n = l.date.slice(0, 7),
            neu = thangNeu(l),
            truoc = [...con].filter(x => x[0] < n && x[1] > 0.5).sort((x, y) => (x[0] < y[0] ? -1 : 1)),
            ra = [],
            lay = (m, v) => {
              ra.push({ a, m, st: v });
              them(m, -v);
            };
          let du = l.amt;
          if (neu && neu < n) {
            const v = Math.min(du, Math.max(0, con.get(neu) || 0));
            if (v > 0.5) {
              lay(neu, v);
              du -= v;
            }
          } else if (neu !== n) {
            const coNgay = es.reduce(
                (s, e) => s + (!chuyen(e) && e.l.date.slice(0, 7) === n && e.l.date <= l.date ? (e.s === 'N' ? e.l.amt : -e.l.amt) : 0),
                0,
              ),
              daRa = coNgay - ((con._dung && con._dung[n]) || 0),
              rieng = Math.max(0, +l.date.slice(8) >= 20 ? con.get(n) || 0 : Math.min(con.get(n) || 0, daRa));
            let thua = du - Math.min(du, rieng);
            for (const [m, v] of truoc) {
              if (thua <= 0.5) break;
              if (coTu(m) && Math.abs(thua - v) > 1) continue;
              const x = Math.min(thua, v);
              lay(m, x);
              thua -= x;
              du -= x;
            }
          }
          them(n, -du);
          (con._dung = con._dung || {})[n] = (con._dung[n] || 0) + du;
          if (ra.length) R.set(l.id, (R.get(l.id) || []).concat(ra));
        });
    }
    return R;
  });
  /** số dư tài khoản 62x phát sinh từ from đến to, đã trả phần kết chuyển trễ về đúng tháng của nó */
  A.du62 = (a, from, to) => {
    const x = KT.compute().mov(a, from, to),
      trong = m => m >= from.slice(0, 7) && m <= to.slice(0, 7);
    let v = x.n - x.c;
    A.ketTre().forEach((ps, id) => {
      const j = KT.S.journal.find(l => l.id === id),
        o = trong(sauThg(j));
      ps.forEach(p => {
        if (p.a !== a) return;
        if (o && !trong(p.m)) v += p.st;
        if (!o && trong(p.m)) v -= p.st;
      });
    });
    return v;
  };
  /** bỏ dòng tự sinh mà tháng đó đã nhập tay cùng cặp tài khoản, để không ghi hai lần. Nợ 154 / Có 62x thì A.production đã tự trừ phần ghi tay */
  A.boTrung = ls => {
    const cap = l => String(l.no).slice(0, 3) + '/' + String(l.co).slice(0, 3) + '|' + sauThg(l),
      co = new Set(KT.S.journal.filter(l => !l.tag).map(cap));
    return ls.filter(l => (/^154/.test(l.no) && /^62/.test(l.co)) || !co.has(cap(l)));
  };
  /** bút toán giá thành cần ghi ở tháng ym: chỉ có khi kỳ tính giá thành đã hết */
  A.giaThanh = (ym, het) => {
    const k = A.kySX(ym);
    return k.cuoi === ym || A.hetKyKC(k, het || String(KT.compute().last || '').slice(0, 7))
      ? A.production(k.key)
      : { tag: A.tagOf('sx', k.key), lines: [], note: 'Giá thành ' + k.ten + ' ghi vào ngày ' + D.fmt(k.to) + '.' };
  };
  /** đổi kỳ tính giá thành: bỏ các bút toán giá thành tự sinh chưa khóa sổ rồi ghi lại theo kỳ mới, đến đúng tháng đã làm trước đó */
  A.doiKySX = k => {
    const S = KT.S,
      c = S.company,
      lk = S.lockedUntil || '',
      cu = new Set(S.journal.filter(l => /^auto-sx:/.test(l.tag || '') && !(lk && D.parse(l.ng) <= lk)).map(l => l.tag)),
      den = KT.autoDen().sx || '',
      moi = [];
    c.kySX = k;
    c.sxDen = den;
    S.journal = S.journal.filter(l => !cu.has(l.tag));
    KT.touch(true);
    if (den)
      KT.autoHold(() => {
        const ms = [...new Set(S.journal.map(sauThg))].filter(m => m && m <= den).sort();
        new Map(
          ms.map(m => {
            const y = A.kySX(m);
            return [y.key, y];
          }),
        ).forEach(y => {
          if ((y.cuoi > den && !A.hetKyKC(y, den)) || (lk && y.to <= lk)) return;
          const r = A.production(y.key),
            ls = A.boTrung(r.lines);
          if (ls.length) {
            A.apply(r.tag, ls);
            moi.push(y);
          }
        });
      });
    if (c.autoBo)
      Object.keys(c.autoBo).forEach(t => {
        if (/^auto-sx:/.test(t)) delete c.autoBo[t];
      });
    if (c.autoSync !== '0') KT.autoResync(); // thuế, 911 tính lại theo giá vốn mới
    return { bo: cu.size, moi };
  };

  /** Kết chuyển chi phí SX vào 154 theo đơn hàng */
  /** cách chia chi phí chung cho các đơn trong tháng, chọn ở màn Chi phí theo đơn. direct: Map(mã đơn → { 621, 622, 623, 627 }) ghi trực tiếp.
    Trả { k, ten, w: Map(mã đơn → phần được chia, cộng lại bằng 1) }. Căn cứ đã chọn không có số trong tháng thì lùi về chi phí trực tiếp, rồi chia đều */
  A.CHIA = [
    ['tt', 'chi phí trực tiếp (621 + 622)'],
    ['nvl', 'nguyên vật liệu (621)'],
    ['nc', 'nhân công (622)'],
    ['dt', 'doanh thu của đơn trong tháng'],
    ['tay', 'tỷ lệ tự nhập'],
    ['deu', 'chia đều'],
  ];
  A.tyLe = (key, direct) => {
    const ky = A.kyTuKhoa(key),
      keys = [...direct.keys()],
      cach = (KT.S.company || {}).chiaChung || 'tt',
      x = k => direct.get(k),
      L = KT.compute(),
      tay = ((KT.S.soql || {}).tyLeDon || {})[ky.cuoi] || {};
    const do1 = {
      tt: k => x(k)['621'] + x(k)['622'],
      nvl: k => x(k)['621'],
      nc: k => x(k)['622'],
      deu: () => 1,
      tay: k => KT.num(tay[k]),
      dt: k => {
        const m = L.mov('511', ky.from, ky.to, { dh: k, noClose: true });
        return m.c - m.n;
      },
    };
    for (const c of [cach, 'tt', 'deu']) {
      const g = new Map(keys.map(k => [k, Math.max(0, do1[c](k))])),
        tot = [...g.values()].reduce((a, b) => a + b, 0);
      if (tot > 0) return { k: c, ten: A.CHIA.find(y => y[0] === c)[1], w: new Map([...g].map(([k, v]) => [k, v / tot])) };
    }
    return { k: 'deu', ten: 'chia đều', w: new Map() };
  };
  /** chi phí sản xuất của kỳ, không kể bút toán giá thành tự sinh: direct ghi thẳng cho từng đơn, un chưa gắn đơn (chi phí chung).
    Dòng nhập tay ghi trễ sang tháng sau được trừ vào đúng tháng có chi phí */
  A.trucTiep = key => {
    const L = KT.compute(),
      { from, to, dau, cuoi } = A.kyTuKhoa(key),
      skip = A.tagOf('sx', key),
      tre = A.ketTre(),
      phan = (l, a) => {
        const ps = (tre.get(l.id) || []).filter(p => p.a === a),
          o = l.date >= from && l.date <= to,
          tr = ps.reduce((s, p) => s + (p.m >= dau && p.m <= cuoi ? p.st : 0), 0);
        return o ? l.amt - ps.reduce((s, p) => s + p.st, 0) + tr : tr;
      },
      direct = new Map(),
      un = { 621: 0, 622: 0, 623: 0, 627: 0 };
    for (const a of ['621', '622', '623', '627'])
      for (const e of L.byAcc.get(a) || []) {
        const l = e.l;
        if (e.s !== 'N' || l.date < from || l.date > to || l.tag === skip) continue;
        if (l.dh) {
          const x = direct.get(l.dh) || { 621: 0, 622: 0, 623: 0, 627: 0 };
          x[a] += l.amt;
          direct.set(l.dh, x);
        } else un[a] += l.amt;
      }
    for (const a of ['621', '622', '623', '627'])
      for (const e of L.byAcc.get(a) || []) {
        const l = e.l;
        if (e.s !== 'C' || l.tag === skip) continue;
        const v = phan(l, a);
        if (!v) continue;
        if (l.dh && direct.has(l.dh)) direct.get(l.dh)[a] -= v;
        else un[a] -= v;
      }
    // vừa làm theo đơn vừa nhập kho thành phẩm không theo đơn: nguyên liệu, nhân công không ghi đơn là của phần không theo đơn
    if (direct.size && A.nhapTP(from, to).has('')) {
      direct.set('', { 621: un[621], 622: un[622], 623: 0, 627: 0 });
      un[621] = un[622] = 0;
    }
    return { direct, un };
  };
  /** đơn có nhập kho thành phẩm từ 154 trong kỳ ('' là không theo đơn) → true khi có dòng để trống tiền: 154 của đơn đó đi hết vào thành phẩm */
  A.nhapTP = (from, to) => {
    const m = new Map();
    for (const l of KT.compute().lines)
      if (l.date >= from && l.date <= to && l.no.startsWith('155') && l.co.startsWith('154')) {
        const k = l.dh || '';
        m.set(k, m.get(k) || !l.amt || !!l.derived);
      }
    return m;
  };
  A.production = key => {
    const L = KT.compute(),
      ky = A.kyTuKhoa(key),
      { from, to } = ky,
      ym = ky.cuoi,
      out = [],
      cn = 'SX' + ym.slice(2, 4) + '-' + ym.slice(5),
      lb = ky.dau === ky.cuoi ? ' T' + ym.slice(5) + '/' + ym.slice(0, 4) : ' ' + ky.ten;
    const lh = (KT.S.company || {}).loaiHinh || 'TH';
    const ord = new Map(KT.S.orders.map(o => [o.code, o]));
    const typ = k => {
      const o = ord.get(k);
      return o && o.loai === 'CH' && o.ld === 'SX' ? 'SX' : o ? o.loai || 'SX' : lh === 'SX' ? 'SX' : lh === 'XL' ? 'XD' : 'DV';
    };
    const skip = A.tagOf('sx', key),
      { direct, un } = A.trucTiep(key),
      nhap = A.nhapTP(from, to);
    const keys = [...direct.keys()];
    const notes = [];
    if (keys.length) {
      // chi phí chung chưa gắn đơn hàng: phân bổ cho các đơn hàng có phát sinh trong tháng theo chi phí trực tiếp (621 + 622)
      const c = A.tyLe(key, direct);
      // chia theo số lũy kế để tổng các đơn đúng bằng số đem chia, không lệch vì làm tròn
      let luy = 0;
      for (const [i, k] of keys.entries()) {
        const x = direct.get(k),
          truoc = luy;
        luy = i === keys.length - 1 ? 1 : luy + (c.w.get(k) || 0);
        for (const a of ['621', '622', '623', '627']) {
          const amt = x[a] + KT.rnd(un[a] * luy) - KT.rnd(un[a] * truoc);
          if (Math.round(amt) > 0)
            out.push(ln(cn, to, '154', a, amt, 'Kết chuyển ' + a + ' vào giá thành ' + (k || 'thành phẩm') + lb, { dh: k }));
        }
      }
      if (['621', '622', '623', '627'].some(a => Math.round(un[a]) > 0))
        notes.push('Chi phí chưa gắn đơn hàng được phân bổ cho ' + keys.length + ' đơn hàng theo ' + c.ten + '.');
    } else if (['621', '622', '623', '627'].some(a => Math.round(un[a]) > 0)) {
      let tot = 0;
      for (const a of ['621', '622', '623', '627'])
        if (Math.round(un[a]) > 0) {
          out.push(ln(cn, to, '154', a, un[a], 'Kết chuyển ' + a + ' vào chi phí dở dang' + lb));
          tot += un[a];
        }
      if (nhap.has('')) notes.push('Có nhập kho thành phẩm nên chi phí đi vào giá thành thành phẩm, phần còn lại giữ ở 154 (dở dang).');
      else if (lh === 'SX' || lh === 'XL')
        notes.push(
          'Loại hình ' +
            (lh === 'SX' ? 'sản xuất' : 'xây lắp, dự án') +
            ': chi phí chưa gắn đơn hàng được giữ ở 154 (dở dang). Khi hoàn thành: nhập kho thành phẩm Nợ 155 / Có 154, hoặc nghiệm thu Nợ 632 / Có 154. Nên tạo đơn hàng, công trình và gắn mã vào chi phí.',
        );
      else if (Math.round(tot) > 0) {
        out.push(ln(cn, to, '632', '154', tot, 'Giá vốn dịch vụ hoàn thành' + lb));
        notes.push(
          'Không gắn đơn hàng nên coi là dịch vụ hoàn thành trong tháng: 621, 622, 627 → 154 → giá vốn 632. Dịch vụ, dự án kéo dài nhiều kỳ thì tạo đơn hàng loại Dịch vụ / Công trình, gắn mã vào chi phí và nhập ngày hoàn thành.',
        );
      }
    }
    // thành phẩm (theo đơn hoặc không theo đơn) đã nhập kho trong tháng cuối kỳ: kết chuyển chi phí về trước ngày nhập kho để giá thành tính đủ chi phí cả tháng
    {
      const dt = D.bom(ym),
        nk = new Map();
      for (const l of L.lines)
        if (
          l.date >= dt &&
          l.date <= to &&
          String(l.no).startsWith('155') &&
          String(l.co).startsWith('154') &&
          (!nk.has(l.dh || '') || l.date < nk.get(l.dh || ''))
        )
          nk.set(l.dh || '', l.date);
      out.forEach(l => {
        if (l.no === '154' && nk.has(l.dh || '')) {
          const d = D.addDays(nk.get(l.dh || ''), -1);
          l.ng = d < dt ? dt : d;
        }
      });
    }
    // đơn hàng dịch vụ, công trình, bán hàng: chuyển giá vốn khi hoàn thành (ngày hoàn thành / nghiệm thu) hoặc khi ghi nhận doanh thu
    const bal = k => {
      let b = 0;
      for (const l of L.lines) {
        if (l.dh !== k || l.date > to || l.tag === skip) continue;
        if (String(l.no).startsWith('154')) b += l.amt;
        if (String(l.co).startsWith('154')) b -= l.amt;
      }
      out.forEach(l => {
        if (l.dh === k) {
          if (l.no === '154') b += l.st;
          if (l.co === '154') b -= l.st;
        }
      });
      return b;
    };
    const rev = k => L.lines.some(l => l.dh === k && l.date >= from && l.date <= to && /^511/.test(l.co));
    new Set(keys.concat(KT.S.orders.map(o => o.code))).forEach(k => {
      const t = typ(k);
      if (!k || t === 'SX' || nhap.get(k)) return;
      const o = ord.get(k) || {},
        ht = o.ht ? D.parse(o.ht) || o.ht : '';
      const done = t === 'BH' || (ht && ht <= to) || (!ht && rev(k));
      if (!done) {
        if (direct.has(k))
          notes.push(
            'Đơn hàng ' +
              k +
              ' chưa hoàn thành: chi phí giữ ở 154 dở dang, chuyển giá vốn khi nhập ngày hoàn thành hoặc ghi doanh thu có gắn mã ' +
              k +
              '.',
          );
        return;
      }
      const b = bal(k);
      if (Math.round(b) > 0)
        out.push(
          ln(
            cn,
            to,
            '632',
            '154',
            b,
            'Giá vốn ' +
              (t === 'XD' ? 'công trình' : t === 'BH' ? 'đơn hàng' : 'dịch vụ') +
              ' ' +
              k +
              (ht ? ' hoàn thành ' + D.fmt(ht) : rev(k) ? ' (ghi nhận doanh thu' + lb + ')' : ''),
            { dh: k },
          ),
        );
    });
    return { tag: skip, lines: tachCo62(out, from, to, skip), note: notes.join(' ') };
  };
  /** Kết chuyển cuối kỳ xác định kết quả (911) */
  A.closing = (from, to, label, opt) => {
    const L = KT.compute();
    const out = [];
    const cn = 'KC' + to.slice(2, 4) + '-' + to.slice(5, 7);
    const own = A.tagOf('kc', from + '_' + to);
    // phần đã kết chuyển ở nơi khác (nhập tay hoặc bút toán tự động của kỳ khác) được trừ ra, để không kết chuyển hai lần; bỏ qua dòng của chính tag này (sẽ thay thế)
    const adj =
      opt && opt.gross
        ? []
        : L.lines.filter(l => l.date >= from && l.date <= to && ((l.close && l.tag !== own) || (!l.close && l.tag === own)));
    const net = (a, side) => {
      const m = L.mov(a, from, to, { noClose: true });
      let n = m.n,
        c = m.c;
      adj.forEach(l => {
        const s = l.close ? 1 : -1;
        if (l.no.startsWith(a)) n += s * l.amt;
        if (l.co.startsWith(a)) c += s * l.amt;
      });
      return side === 'C' ? c - n : n - c;
    };
    const stage = (no, co, amt, dg) => {
      amt = KT.rnd(amt);
      if (!amt) return;
      if (amt < 0) {
        out.push(
          ln(cn, to, co, no, -amt, dg + (co.startsWith('821') ? ' (chi phí thuế được ghi giảm)' : ' (điều chỉnh phần kết chuyển thừa)')),
        );
        return;
      }
      out.push(ln(cn, to, no, co, amt, dg));
    };
    /* kết chuyển từng tài khoản con đã ghi (6421, 5113…) để không tài khoản con nào còn số dư; tru: phần đã chuyển trước ở tài khoản đó */
    const tinh = l => (opt && opt.gross ? (l.close ? 0 : 1) : l.close ? (l.tag === own ? 0 : 1) : l.tag === own ? 0 : 1);
    const nhom = (a, thu, dg, tru) => {
      const c = tungCon(a, from, to, tinh);
      if (tru && tru[1] && !c.some(q => q[0] === tru[0])) c.push([tru[0], 0]); // kỳ chỉ có hàng trả lại, không có bán hàng
      const x = c.map(([t, v]) => [t, (thu ? -v : v) - (tru && tru[0] === t ? tru[1] : 0)]);
      x.forEach(([t, v]) => {
        const d = dg + ' ' + label + (x.length > 1 ? ': ' + KT.acc.name(t).toLowerCase() : '');
        thu ? stage(t, '911', v, d) : stage('911', t, v, d);
      });
    };
    const r521 = net('521', 'D'),
      c511 = (tungCon('511', from, to, tinh).sort((x, y) => x[1] - y[1])[0] || ['511'])[0]; // giảm trừ doanh thu trừ vào tài khoản doanh thu lớn nhất
    tungCon('521', from, to, tinh).forEach(([t, v]) => stage(c511, t, v, 'Kết chuyển giảm trừ doanh thu ' + label));
    nhom('511', 1, 'Kết chuyển doanh thu thuần', [c511, r521]);
    nhom('515', 1, 'Kết chuyển doanh thu tài chính');
    nhom('711', 1, 'Kết chuyển thu nhập khác');
    for (const a of ['632', '635', '641', '642', '811', '821']) nhom(a, 0, 'Kết chuyển ' + KT.acc.name(a).toLowerCase());
    const pnl =
      net('511', 'C') -
      r521 +
      net('515', 'C') +
      net('711', 'C') -
      ['632', '635', '641', '642', '811', '821'].reduce((s, a) => s + net(a, 'D'), 0);
    const z = pnl + net('911', 'C'); // cộng phần 911 còn dư do kết chuyển ở nơi khác (vd. đã kết chuyển doanh thu, chi phí nhưng chưa chuyển lãi lỗ)
    const lnst = KT.acc.has('4212') ? '4212' : '421'; // lợi nhuận năm nay
    if (z > 0) stage('911', lnst, z, 'Kết chuyển lãi ' + label);
    else if (z < 0) stage(lnst, '911', -z, 'Kết chuyển lỗ ' + label);
    return { tag: A.tagOf('kc', from + '_' + to), lines: out, pnl };
  };
  /** kỳ kết chuyển 911 chứa tháng ym, theo lựa chọn company.kyKC (tháng, quý, năm). Đã có bút toán tự sinh cho kỳ dài hơn thì theo kỳ đó.
    { k, from, to, dau, cuoi: tháng đầu và tháng cuối kỳ, ten } */
  const kyDaGhi = KT.nho(() =>
    [...new Set(KT.S.journal.filter(l => /^auto-kc:/.test(l.tag || '')).map(l => l.tag))]
      .map(t => /^auto-kc:([\d-]{10})_([\d-]{10})$/.exec(t))
      .filter(m => m && m[1].slice(0, 7) < m[2].slice(0, 7)),
  );
  A.kyKC = ym => {
    const y = +ym.slice(0, 4),
      q = D.quarter(ym),
      co = kyDaGhi().find(m => m[1].slice(0, 7) <= ym && ym <= m[2].slice(0, 7)),
      k = (KT.S.company || {}).kyKC,
      [from, to] = co ? [co[1], co[2]] : k === 'nam' ? D.yRange(y) : k === 'quy' ? D.qRange(y, q) : [D.bom(ym), D.eom(ym)];
    return {
      k: co ? 'co' : k || 'thang',
      from,
      to,
      dau: from.slice(0, 7),
      cuoi: to.slice(0, 7),
      ten: KT.tenKy(from, to),
      key: from + '_' + to,
    };
  };
  /** kỳ kết chuyển đã hết chưa: đã có số liệu sau kỳ, hoặc kỳ quý, năm đã qua theo lịch. het: tháng cuối có số liệu */
  A.hetKyKC = (ky, het) => ky.cuoi < het || (ky.dau !== ky.cuoi && ky.to < D.today());
  A.ketChuyen = ym => {
    const k = A.kyKC(ym);
    return A.closing(k.from, k.to, k.ten);
  };
  /** đổi cách kết chuyển: bỏ các bút toán kết chuyển tự sinh chưa khóa sổ rồi ghi lại theo kỳ mới, đến đúng tháng đã làm trước đó */
  A.doiKyKC = k => {
    const lk = KT.S.lockedUntil || '',
      cu = [...new Set(KT.S.journal.filter(l => /^auto-kc:/.test(l.tag || '') && !(lk && D.parse(l.ng) <= lk)).map(l => l.tag))],
      den = KT.autoDen().kc || '';
    KT.S.company.kyKC = k;
    KT.S.company.kcDen = den;
    KT.S.journal = KT.S.journal.filter(l => !cu.includes(l.tag));
    KT.touch(true);
    const moi = [];
    if (den)
      KT.autoHold(() => {
        const ms = [...new Set(KT.S.journal.map(l => (D.parse(l.ng) || '').slice(0, 7)))].filter(m => m && m <= den).sort();
        new Map(
          ms.map(m => {
            const y = A.kyKC(m);
            return [y.key, y];
          }),
        ).forEach(y => {
          if ((y.cuoi > den && !A.hetKyKC(y, den)) || (lk && y.to <= lk)) return;
          const r = A.closing(y.from, y.to, y.ten);
          if (r.lines.length) {
            A.apply(r.tag, r.lines);
            moi.push(y);
          }
        });
      });
    const bo = KT.S.company.autoBo;
    if (bo)
      Object.keys(bo).forEach(t => {
        if (/^auto-kc:/.test(t)) delete bo[t];
      });
    return { bo: cu.length, moi };
  };
  /** Ghi nhận chi phí còn thiếu trước khi kết chuyển: khoản phải trả (334, 3382–3386, 3338) đã chi tiền nhưng chưa trích chi phí → dư Nợ.
   *  Đề xuất Nợ chi phí / Có khoản phải trả, bằng đúng số dư Nợ cuối tháng (bỏ dòng của chính tag này để chạy lại không nhân đôi). */
  A.ACCR = [
    ['334', null, 'tiền lương đã chi nhưng chưa trích chi phí lương'],
    ['3382', '642', 'kinh phí công đoàn đã nộp nhưng chưa trích'],
    ['3383', '642', 'BHXH đã nộp nhưng chưa trích'],
    ['3384', '642', 'BHYT đã nộp nhưng chưa trích'],
    ['3386', '642', 'BHTN đã nộp nhưng chưa trích'],
    ['3338', '6425', 'thuế, phí, lệ phí (môn bài…) đã nộp nhưng chưa ghi chi phí'],
  ];
  A.accrue = ym => {
    const to = D.eom(ym),
      tag = A.tagOf('dc', ym),
      L = KT.compute(),
      own = A.lines(tag),
      out = [];
    const cn = 'DC' + to.slice(2, 4) + '-' + to.slice(5, 7);
    const costOf334 = () => {
      const c = {};
      KT.S.employees.forEach(e => {
        const k = e.tkChiPhi || '642';
        c[k] = (c[k] || 0) + 1;
      });
      return Object.keys(c).sort((a, b) => c[b] - c[a])[0] || '642';
    };
    for (const [acc, exp0, why] of A.ACCR) {
      if (!KT.acc.has(acc)) continue;
      const ownNet = own.reduce((x, l) => x + (String(l.no).startsWith(acc) ? l.st : 0) - (String(l.co).startsWith(acc) ? l.st : 0), 0);
      const b0 = L.bal(acc, to) - ownNet; // dư Nợ = đã chi nhiều hơn đã trích
      /* tiêu chuẩn: chi phí lương ghi nhận vào THÁNG CỦA KỲ LƯƠNG (diễn giải “trả lương tháng N”), không phải tháng chi tiền.
       Lương tháng này trả sang tháng sau vẫn trích Nợ 642 / Có 334 ngày cuối tháng này, phần quỹ lương đã có Có 334 (số dư đầu kỳ, trích tay) thì trừ ra. */
      let fwd = 0,
        fwdD = '';
      if (acc === '334')
        KT.S.journal.forEach(l => {
          if (l.tag || !String(l.no).startsWith('334')) return;
          const d = D.parse(l.ng);
          if (!d || d <= to) return;
          const t = KT.imp.norm(String(l.dg || ''));
          if (!/\bluong\b/.test(t)) return;
          const m = /\bthang\s*(\d{1,2})(?:\s*[\/\-]?\s*(\d{4}))?/.exec(t);
          if (!m || +m[1] < 1 || +m[1] > 12) return;
          let y = m[2] ? +m[2] : +d.slice(0, 4);
          if (!m[2] && +m[1] > +d.slice(5, 7)) y--;
          if (y + '-' + String(+m[1]).padStart(2, '0') !== ym) return;
          fwd += KT.num(l.st);
          fwdD = fwdD || D.fmt(d);
        });
      const fwdNeed = Math.max(0, fwd - Math.max(0, -b0)),
        b = Math.max(0, b0) + fwdNeed;
      if (b < 1) continue;
      let exp = exp0 || costOf334();
      if (!KT.acc.has(exp)) exp = KT.acc.has(exp.slice(0, 3)) ? exp.slice(0, 3) : '642';
      out.push(
        ln(
          cn,
          to,
          exp,
          acc,
          b,
          'Ghi nhận chi phí ' +
            (fwdNeed
              ? 'lương tháng ' +
                ym.slice(5) +
                '/' +
                ym.slice(0, 4) +
                ' (trả ngày ' +
                fwdD +
                (b0 > 0 ? ', gồm ' + KT.f(b0) + ' đã chi chưa trích' : '') +
                ')'
              : why + ' (TK ' + acc + ' đang dư Nợ ' + KT.f(b) + ')'),
          {},
        ),
      );
    }
    /* ---- chỉ có sổ phụ + sổ hóa đơn: ghi nhận chi phí, doanh thu, giá vốn còn thiếu để kết chuyển 911 đầy đủ ---- */
    const n0 = out.length;
    try {
      const from = D.bom(ym),
        co = KT.S.company || {},
        lh = co.loaiHinh || 'TH',
        nzs = x => KT.imp.norm(String(x || ''));
      const Ls = L.lines.filter(l => l.date <= to && l.tag !== tag),
        ADV = /(tam ung|\btruoc\b|dat coc|ky quy|ky cuoc)/;
      const pbal = acc => {
        const m = new Map(),
          add = (k, v) => m.set(k, (m.get(k) || 0) + v);
        Ls.forEach(l => {
          if (String(l.no).startsWith(acc)) add(l.dn || l.pt || '', l.amt);
          if (String(l.co).startsWith(acc)) add(l.dc || l.pt || '', -l.amt);
        });
        (KT.S.opening || []).forEach(o => {
          if (String(o.tk).startsWith(acc)) add(o.dt || '', KT.num(o.no) - KT.num(o.co));
        });
        return m;
      };
      const txtOf = (acc, side, k) =>
        Ls.filter(l => String(side === 'N' ? l.no : l.co).startsWith(acc) && (side === 'N' ? l.dn || l.pt || '' : l.dc || l.pt || '') === k)
          .map(l => l.dg)
          .join(' ; ');
      const pn = k => {
        const x = KT.S.partners.find(q => q.code === k);
        return x ? x.name : '';
      };
      const okA = a => (KT.acc.has(a) ? a : a.slice(0, 3));
      let revAdd = 0;
      const maCT = k => (k ? cn + '-' + String(k).replace(/\s+/g, '') : cn);
      /* Phần thu trước (chiều C ở 131) hay trả trước (chiều N ở 331) thật sự chưa có hóa đơn: hóa đơn ghi ở tháng sau,
         kể cả sau khi đã ghi nhận tháng này, thì phần đó thuộc về hóa đơn, không ghi thêm lần nữa. */
      const conTreo = (acc, m) => {
        const dau = acc === '131' ? -1 : 1,
          nay = new Map([...m].map(([k, v]) => [k, dau * v])),
          it = new Map(nay),
          tong = () => {
            let t = 0;
            nay.forEach((v, k) => {
              if (k && v > 0) t += v;
            });
            return Math.max(0, t - Math.max(0, -(nay.get('') || 0)));
          };
        if (![...nay.values()].some(v => v >= 1)) return { it: new Map(), tran: 0 };
        let tran = tong();
        const sau = new Map();
        L.lines.forEach(l => {
          if (l.date <= to || /^auto-dc:/.test(l.tag || '')) return;
          const n = l.no.startsWith(acc),
            c = l.co.startsWith(acc);
          if (n === c) return;
          const t = l.date.slice(0, 7),
            k = (n ? l.dn : l.dc) || l.pt || '',
            q = sau.get(t) || sau.set(t, new Map()).get(t);
          q.set(k, (q.get(k) || 0) + dau * (n ? l.amt : -l.amt));
        });
        [...sau.keys()].sort().forEach(t => {
          sau.get(t).forEach((v, k) => {
            const x = (nay.get(k) || 0) + v;
            nay.set(k, x);
            if (it.has(k)) it.set(k, Math.min(it.get(k), x));
          });
          tran = Math.min(tran, tong());
        });
        // phần người dùng nói là tiền ứng trước, trừ dần khi số treo giảm
        Object.entries(co.ungTruoc || {}).forEach(([kh, u]) => {
          const [a, ...r] = kh.split('|'),
            k = r.join('|');
          if (a !== acc || u.ym > ym || !(it.get(k) > 0)) return;
          let du = dau * m.get(k),
            nho = KT.num(u.st);
          const theo = new Map();
          Ls.forEach(l => {
            const n = l.no.startsWith(acc),
              c = l.co.startsWith(acc);
            if (n === c || l.date <= D.eom(u.ym) || ((n ? l.dn : l.dc) || l.pt || '') !== k) return;
            const t = l.date.slice(0, 7);
            theo.set(t, (theo.get(t) || 0) + dau * (n ? l.amt : -l.amt));
          });
          [...theo.keys()]
            .sort()
            .reverse()
            .forEach(t => {
              nho = Math.min(nho, Math.max(0, du));
              du -= theo.get(t);
            });
          it.set(k, it.get(k) - Math.min(nho, Math.max(0, du)));
        });
        return { it, tran };
      };
      /* tháng đã khóa sổ lỡ ghi nhận trước, nay hóa đơn mới về: hoàn nhập đúng phần đã ghi, vì tháng khóa không tự sửa được */
      const hoanNhap = (acc, m) => {
        const lk = KT.S.lockedUntil || '';
        if (!lk || to <= lk) return;
        const cu = new Map();
        Ls.forEach(l => {
          if (!/^auto-dc:/.test(l.tag || '') || !(l.no.startsWith(acc) || l.co.startsWith(acc)) || !/^(131|331)$/.test(acc)) return;
          const n = l.no.startsWith(acc),
            tk = n ? l.co : l.no,
            k = (n ? l.dn : l.dc) || l.pt || '',
            q = cu.get(k) || cu.set(k, { t: 0, tk: {}, thang: l.date.slice(0, 7), khoa: 0 }).get(k),
            v = (acc === '131') === n ? l.amt : -l.amt;
          if (l.date <= lk) q.khoa = 1;
          q.t += v;
          q.tk[tk] = (q.tk[tk] || 0) + v;
        });
        cu.forEach((q, k) => {
          const du = acc === '131' ? m.get(k) || 0 : -(m.get(k) || 0),
            v = q.khoa ? Math.min(q.t, du) : 0;
          if (v < 1) return;
          Object.entries(q.tk).forEach(([tk, st]) => {
            const s = KT.rnd((v * st) / q.t),
              dg =
                (acc === '131' ? 'Hoàn nhập doanh thu, thuế' : 'Hoàn nhập chi phí') +
                ' đã tạm ghi tháng ' +
                q.thang.slice(5) +
                '/' +
                q.thang.slice(0, 4) +
                ' của ' +
                (pn(k) || k || 'khách hàng') +
                ' vì nay đã có hóa đơn';
            if (s > 0)
              out.push(ln(maCT(k), to, acc === '131' ? tk : acc, acc === '131' ? acc : tk, s, dg, k ? { dt: k, dn: k, dc: k } : {}));
          });
        });
      };
      // (1) tiền đã chi cho nhà cung cấp nhưng chưa có hóa đơn, chưa ghi chi phí: Nợ chi phí / Có 331
      // tran: chỉ ghi nhận phần dư thật của cả tài khoản (tránh lệch do dòng chưa gắn đối tượng)
      const m331 = pbal('331'),
        t331 = conTreo('331', m331);
      let cap331 = t331.tran;
      hoanNhap('331', m331);
      const u0 = out.length;
      t331.it.forEach((v, k) => {
        if (v < 1 || cap331 < 1) return;
        v = Math.min(v, cap331);
        cap331 -= v;
        const tx = txtOf('331', 'N', k),
          t = nzs(tx);
        if (ADV.test(t) && !/(thue|phi |dich vu|tien dien|tien nuoc)/.test(t)) return;
        const exp = /(nguyen lieu|vat lieu|nvl|vat tu)/.test(t) ? '152' : /(mua hang|hang hoa)/.test(t) && lh !== 'DV' ? '156' : '6427';
        out.push(
          ln(
            maCT(k),
            to,
            okA(exp),
            '331',
            v,
            'Ghi nhận ' +
              (exp === '6427' ? 'chi phí cho khoản' : 'hàng mua cho khoản') +
              ' đã trả ' +
              (k ? pn(k) || k : 'nhà cung cấp') +
              ' chưa có hóa đơn',
            Object.assign({ _k: '331|' + k }, k ? { dt: k, dc: k } : {}),
          ),
        );
      });
      // (2) tiền đã thu của khách hàng nhưng chưa có hóa đơn, chưa ghi doanh thu: Nợ 131 / Có 511 (+ 33311)
      const rr =
          to >= ((co.legal || KT.S.legal || {}).gtgt || {}).giam2?.from && to <= ((KT.S.legal || {}).gtgt || {}).giam2?.to ? 0.08 : 0.1,
        rev = lh === 'SX' ? '5112' : lh === 'DV' || lh === 'XL' ? '5113' : '5111',
        LADV =
          /(dich vu|thiet ke|thi cong|lap dat|sua chua|bao tri|gia cong|tu van|dao tao|quang cao|dang (bai|tin)|quay (dung|phim|video)|dung phim|cho thue|tien thue|van chuyen|phi (dich vu|quan ly))/;
      const m131 = pbal('131'),
        t131 = conTreo('131', m131),
        h0 = out.length;
      hoanNhap('131', m131);
      const chacChan = new Set([...out.slice(n0, u0), ...out.slice(h0)]); // hoàn nhập là sửa số đã ghi, không phải ước tính
      let cap131 = t131.tran;
      t131.it.forEach((v, k) => {
        if (v < 1 || cap131 < 1) return;
        v = Math.min(v, cap131);
        cap131 -= v;
        const t = nzs(txtOf('131', 'C', k)),
          x = Object.assign({ _k: '131|' + k }, k ? { dt: k, dn: k } : {});
        if (ADV.test(t)) return;
        const base = KT.tax.khauTru(to) ? KT.rnd(v / (1 + rr)) : v,
          vat = KT.rnd(v - base);
        out.push(
          ln(
            maCT(k),
            to,
            '131',
            okA(LADV.test(t) ? '5113' : rev),
            base,
            'Ghi nhận doanh thu ' +
              (k ? pn(k) || k : 'khách hàng') +
              ' đã thu tiền, chưa xuất hóa đơn' +
              (vat ? ' (giá đã gồm VAT ' + Math.round(rr * 100) + '%)' : ''),
            x,
          ),
        );
        revAdd += base;
        if (vat > 0)
          out.push(
            ln(maCT(k), to, '131', '33311', vat, 'Thuế GTGT đầu ra ' + Math.round(rr * 100) + '% của khoản đã thu, chưa xuất hóa đơn', x),
          );
      });
      // (3) giá vốn hàng hóa khi chưa có mã hàng, số lượng: ước tính = hàng mua trong tháng (giả định bán hết), tối đa số dư TK 156
      if (KT.acc.has('156') && /^(TM|TH)$/.test(lh) && !(co.gvSkip || {})[ym]) {
        const inM = l => l.date >= from && l.date <= to;
        const revM = Ls.filter(l => inM(l) && String(l.co).startsWith('511')).reduce((x, l) => x + l.amt, 0) + revAdd;
        const hasVt = Ls.some(l => inM(l) && String(l.co).startsWith('511') && l.vt),
          cogsM = Ls.filter(l => inM(l) && String(l.no).startsWith('632') && /^15/.test(String(l.co))).reduce((x, l) => x + l.amt, 0);
        const purM = Ls.filter(l => inM(l) && String(l.no).startsWith('156') && !String(l.co).startsWith('15')).reduce(
            (x, l) => x + l.amt,
            0,
          ),
          bal =
            L.bal('156', to) -
            own.reduce((x, l) => x + (String(l.no).startsWith('156') ? l.st : 0) - (String(l.co).startsWith('156') ? l.st : 0), 0);
        const est = KT.rnd(Math.min(bal, purM));
        if (revM > 0 && !hasVt && !cogsM && est > 0)
          out.push(
            ln(
              cn + '-GV',
              to,
              okA('632'),
              '156',
              est,
              'Giá vốn hàng bán ước tính tháng ' +
                ym.slice(5) +
                '/' +
                ym.slice(0, 4) +
                ' (giả định bán hết hàng mua trong tháng vì chưa có mã hàng, số lượng xuất kho)',
            ),
          );
      }
      // ước tính, chưa có chứng từ chứng minh: chỉ ghi khi người dùng đồng ý
      out.slice(n0).forEach(l => {
        if (chacChan.has(l)) return;
        l._u = 1;
        l._k = l._k || 'gv';
      });
    } catch (e) {
      console.error('accrue+', e);
    }
    return {
      tag,
      lines: out,
      note: 'Chỉ ghi nhận số dư Nợ của khoản phải trả. Nếu có bảng lương thì sinh “Lương, BHXH, thuế TNCN” trước, bút toán này sẽ tự gọn lại.',
    };
  };
  /** Thuế GTGT trực tiếp trên doanh thu: Nợ 511 / Có 33311 phần chưa tách lúc bán (Thông tư 99/2025/TT-BTC, TK 3331) */
  A.vatTruc = r => {
    const { from, to, label, key } = r.per,
      tag = A.tagOf('gtgt', key),
      cn = 'KT' + to.slice(2, 4) + '-' + to.slice(5, 7) + 'G',
      thu = /^(11|131|3387|511|515|711)/;
    let da = 0;
    for (const l of KT.compute().lines) {
      if (l.date < from || l.date > to || l.close || l.tag === tag) continue;
      if (l.co.startsWith('3331') && !l.co.startsWith('33312') && thu.test(l.no)) da += l.amt;
      if (l.no.startsWith('3331') && !l.no.startsWith('33312') && /^(131|511|521|711)/.test(l.co)) da -= l.amt;
    }
    const lech = r.c[31] - KT.rnd(da),
      tks = Object.entries(r.tk).filter(x => x[1] > 0),
      lines = [];
    if (lech > 0 && tks.length) {
      let con = lech;
      tks
        .sort((a, b) => a[1] - b[1])
        .forEach(([a, t], i) => {
          const v = i === tks.length - 1 ? con : KT.rnd((lech * t) / r.c[31]);
          con -= v;
          if (v > 0) lines.push(ln(cn, to, a, '33311', v, 'Thuế GTGT trực tiếp trên doanh thu ' + label));
        });
    } else if (lech < 0)
      lines.push(ln(cn, to, '33311', (tks.sort((a, b) => b[1] - a[1])[0] || ['511'])[0], -lech, 'Giảm thuế GTGT đã ghi thừa ' + label));
    return { tag, lines };
  };
  /** Khấu trừ thuế GTGT: Nợ 3331 / Có 133. Công ty tính trực tiếp thì ghi thuế phải nộp */
  A.vatOffset = perKey => {
    const s = KT.tax.vatSeries(KT.compute().last || D.today());
    const r = s.find(x => x.per.key === perKey);
    const tag = A.tagOf('gtgt', perKey);
    if (!r) return { tag, lines: [] };
    if (r.truc)
      return A.vatTruc(KT.dd.coRieng() ? KT.tax.vatCua((KT.compute().last || D.today()) + '|*').find(x => x.per.key === perKey) : r);
    if (KT.dd.coRieng()) return KT.dd.khauTru(perKey, tag, ln);
    const L = KT.compute();
    const to = r.per.to;
    const old = A.lines(tag);
    const oldBy = a => old.filter(l => l.co === a).reduce((x, l) => x + l.st, 0);
    const gl3331 = -(L.bal('3331', to) - L.bal('33312', to)) + old.reduce((x, l) => x + l.st, 0);
    const b1 = L.bal('1331', to) + oldBy('1331'),
      b2 = L.bal('1332', to) + oldBy('1332'),
      b0 = L.bal('133', to) - L.bal('1331', to) - L.bal('1332', to) + oldBy('133'),
      choHoan = Math.max(0, s.filter(x => x.per.to <= to).reduce((q, x) => q + (x.v[42] || 0), 0) - KT.tax.daHoan(to)); // đã đề nghị hoàn, chờ tiền về: không dùng để khấu trừ nữa
    let rest = Math.max(
      0,
      Math.min(
        gl3331,
        Math.max(0, b1) + Math.max(0, b2) + Math.max(0, b0) - choHoan,
        Math.max(
          0,
          (r.v[22] || 0) + (r.v[25] || 0),
          b1 +
            b2 +
            b0 -
            choHoan -
            Math.max(
              0,
              s.filter(x => x.per.to <= to).reduce((q, x) => q + (x.v[24] || 0) - (x.v[25] || 0), 0),
            ),
        ),
      ),
    ); // chỉ bù trừ phần thuế đầu vào đủ điều kiện khấu trừ
    const lines = [];
    const cn = 'KT' + to.slice(2, 4) + '-' + to.slice(5, 7) + 'G';
    for (const [acc, av] of [
      ['1331', b1],
      ['1332', b2],
      ['133', b0],
    ]) {
      const t = Math.min(rest, Math.max(0, av));
      if (t > 0) {
        lines.push(ln(cn, to, '33311', acc, t, 'Khấu trừ thuế GTGT ' + r.per.label));
        rest -= t;
      }
    }
    return { tag, lines };
  };
  /** Chi phí thuế TNDN hiện hành */
  A.citExpense = KT.lop(year => {
    const c = KT.tax.cit(year),
      tag = A.tagOf('tndn', String(year)),
      [y0, y1] = D.yRange(year);
    const da = KT.compute().lines.reduce(
        (s, l) =>
          l.close || l.tag === tag || l.date < y0 || l.date > y1 ? s : s + l.amt * (/^821(1|$)/.test(l.no) - /^821(1|$)/.test(l.co)),
        0,
      ),
      amt = KT.rnd(c.v.C12 - da),
      ct = 'KT' + String(year).slice(2) + '-TNDN';
    return {
      tag,
      lines:
        amt > 0
          ? [ln(ct, y1, '8211', '3334', amt, (da ? 'Bổ sung chi phí' : 'Chi phí') + ' thuế TNDN hiện hành năm ' + year)]
          : amt < 0
            ? [ln(ct, y1, '3334', '8211', -amt, 'Giảm chi phí thuế TNDN đã ghi thừa năm ' + year)]
            : [],
    };
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
