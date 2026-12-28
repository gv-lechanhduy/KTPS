// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== MANG DỮ LIỆU SANG MÁY KHÁC =====
   KT.portable.goc(src)           mã nguồn trang đã bỏ phần dữ liệu kèm theo
   KT.portable.make(src, state)   từ mã nguồn trang (HTML) và dữ liệu → một file HTML duy nhất mang theo dữ liệu (thẻ <script id="ktps-seed">)
   KT.portable.read(text)         đọc lại: nhận file sao lưu .json hoặc file HTML kèm dữ liệu → { data, t, n } hoặc ném lỗi
   Mở file HTML kèm dữ liệu trên máy mới: phần mềm hỏi có nạp dữ liệu vào máy đó không (phần 38). */
(function (G) {
  'use strict';
  const KT = G.KT,
    P = (KT.portable = {});
  /* dấu mốc ghép lúc chạy: viết liền, hoặc cộng chuỗi để công cụ nén gộp lại, thì chính đoạn mã này chứa dấu mốc và bị cắt nhầm */
  const A = ['<!--ktps', '-seed-->'].join(''),
    Z = ['<!--/ktps', '-seed-->'].join('');
  const cut = t => {
    const i = t.indexOf(A),
      j = i < 0 ? -1 : t.indexOf(Z, i);
    return j < 0 ? null : [i, j + Z.length];
  };
  P.goc = src => {
    const t = String(src || ''),
      c = cut(t);
    return c ? t.slice(0, c[0]) + t.slice(c[1]).replace(/^\n/, '') : t;
  };
  P.make = (src, state) => {
    const base = P.goc(src),
      i = base.indexOf('<script>');
    if (i < 0) throw new Error('Không tìm thấy mã chương trình trong trang');
    const seed = { t: new Date().toISOString(), n: (state.journal || []).length, name: (state.company || {}).name || '', data: state };
    const js = JSON.stringify(seed)
      .replace(/</g, '\\u003c')
      .split(String.fromCharCode(0x2028))
      .join('\\u2028')
      .split(String.fromCharCode(0x2029))
      .join('\\u2029');
    return base.slice(0, i) + A + '<script type="application/json" id="ktps-seed">' + js + '<' + '/script>' + Z + '\n' + base.slice(i);
  };
  P.read = text => {
    text = String(text || '');
    let seed;
    if (/^\s*\{/.test(text)) {
      const s = JSON.parse(text);
      seed = s && s.data && s.t ? s : { t: '', n: (s.journal || []).length, name: (s.company || {}).name || '', data: s };
    } else {
      const c1 = cut(text);
      const m = c1 && /<script[^>]*>([^]*)<\/script>/.exec(text.slice(c1[0], c1[1]));
      if (!m)
        throw new Error(
          'File này chỉ có phần mềm, không có dữ liệu. Chọn file .json hoặc file HTML kèm dữ liệu đã xuất ở Công ty và hệ thống, Khóa sổ và sao lưu',
        );
      seed = JSON.parse(m[1]);
    }
    if (!seed.data || !Array.isArray(seed.data.journal)) throw new Error('File không đúng định dạng dữ liệu kế toán');
    return seed;
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
