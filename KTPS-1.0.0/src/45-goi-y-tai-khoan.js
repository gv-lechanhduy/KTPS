// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
const ghost = ({ placeholder: g }) => g;
/* ===== GỢI Ý ĐỊNH KHOẢN KHI THIẾU TK NỢ / TK CÓ =====
   Nguồn (ưu tiên giảm dần): 1) lịch sử của chính sổ: diễn giải giống/gần giống → cặp Nợ/Có đã dùng; 2) quy tắc nghiệp vụ theo từ khóa;
   3) thông tin trên dòng: mã hàng (TK kho), đối tượng (KH → 131, NCC → 331, NV → 334/141), mã LCTT (chiều tiền); 4) thiếu một vế: vế đối ứng hay đi cùng.
   Chỉ điền sẵn để người dùng nhận; không tự ghi sổ. Dùng ở: Sổ PS (gợi ý trong ô, Enter/Tab để nhận), cửa sổ dán, Kiểm tra dữ liệu (E01), dán sao kê. */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    E = KT.esc,
    S = () => KT.S;
  const nz = s => KT.imp.norm(s || '');
  const STOP = new Set([
    'ngay',
    'thang',
    'nam',
    't',
    'so',
    'hd',
    'ct',
    'cho',
    'cua',
    'va',
    'cac',
    'theo',
    'tai',
    'tu',
    'den',
    'le',
    'k',
    'tien',
    'chi',
    'thu',
    'ket',
    'chuyen',
  ]);
  const toks = s =>
    nz(s)
      .replace(/\d+/g, ' ')
      .split(/[^a-z]+/)
      .filter(x => x.length > 1 && !STOP.has(x));
  const ok = a => {
    a = String(a || '');
    if (!a) return '';
    if (KT.acc.has(a)) return a;
    for (let n = a.length - 1; n >= 3; n--) if (KT.acc.has(a.slice(0, n))) return a.slice(0, n);
    const ch = (S().accounts || []).find(x => String(x.code).startsWith(a));
    return ch ? ch.code : '';
  };
  /* chỉ mục lịch sử theo phiên bản dữ liệu */
  const H = { v: -1 };
  const hist = () => {
    if (H.v === KT.version) return H;
    H.v = KT.version;
    H.exact = new Map();
    H.list = [];
    H.side = { no: new Map(), co: new Map() };
    const J = S().journal;
    for (let i = J.length - 1, n = 0; i >= 0 && n < 4000; i--) {
      const l = J[i];
      if (l.tag || !l.no || !l.co || !KT.acc.has(l.no) || !KT.acc.has(l.co) || /^133/.test(l.no) || /^3331/.test(l.co)) continue;
      n++;
      const t = toks(l.dg),
        k = t.slice(0, 6).join(' '),
        pr = l.no + '|' + l.co;
      if (k) {
        const m = H.exact.get(k) || new Map();
        m.set(pr, (m.get(pr) || 0) + 1);
        H.exact.set(k, m);
        if (H.list.length < 1500) H.list.push({ set: new Set(t), pr, ng: l.ng, id: l.id });
      }
      [
        ['no', l.no, l.co],
        ['co', l.co, l.no],
      ].forEach(([s, a, b]) => {
        const m = H.side[s].get(a) || new Map();
        m.set(b, (m.get(b) || 0) + 1);
        H.side[s].set(a, m);
      });
    }
    return H;
  };
  const top = m => (m ? [...m.entries()].sort((a, b) => b[1] - a[1]) : []);
  /* Bộ phận chịu chi phí đọc từ diễn giải → 627 (làm ra sản phẩm, dịch vụ), 641 (bán hàng), 642 (quản lý) */
  const BP_SX =
      /san xuat|phan xuong|\bxuong\b|nha may|cong nhan|truc tiep|don hang|du an|cong trinh|che bien|nha hang|khach san|\bbep\b|quay phim|dung phim|dien vien/,
    BP_BH =
      /ban hang|hang ban|nhan vien kinh doanh|phong kinh doanh|bo phan kinh doanh|cua hang|giao hang|\bship\b|\bsales?\b|showroom|marketing/;
  const cp = c => t => (/cong tac|tiep khach|van phong/.test(t) ? '642' : BP_BH.test(t) ? '641' : BP_SX.test(t) ? '627' : '642') + c;
  const luong = t =>
    /quan ly (phan )?xuong|quan doc/.test(t) ? '6271' : BP_BH.test(t) ? '6411' : BP_SX.test(t) || /buong phong/.test(t) ? '622' : '6421';
  const doanhThu = t =>
    /(dich vu|luu tru|phong|an uong|cho thue|thiet ke|quay phim|dung phim|chup anh|tu van|sua chua|van chuyen|thi cong)/.test(t)
      ? '5113'
      : '5111';
  const kho = t => (/(nvl|nguyen|vat lieu|vat tu|thuc pham)/.test(t) ? '152' : /(ccdc|cong cu)/.test(t) ? '153' : '156');
  const thanhPham = t => (/(thanh pham|san pham|\bsp\b)/.test(t) ? '155' : '156');
  /* bảo hiểm: nói riêng loại nào thì vào đúng tài khoản loại đó, nói chung thì 3383 */
  const baoHiem = t => (/bhxh|xa hoi/.test(t) ? '3383' : /bhyt|y te/.test(t) ? '3384' : /bhtn|that nghiep/.test(t) ? '3386' : '3383');
  /* dòng chép từ sao kê: viết không dấu, thường là chữ in hoa */
  const saoKe = j => /[a-z]{3}/i.test(j.dg || '') && !/[\u00c0-\u1ef9]/.test(j.dg);
  /* đồ dùng, máy móc: dưới 5 triệu vào chi phí, dưới 30 triệu là công cụ, từ 30 triệu là tài sản cố định; chưa biết số tiền thì theo loại đồ */
  const doDung = (t, j) =>
    KT.num(j.st) > 0 && KT.num(j.st) < 3e7
      ? KT.num(j.st) < 5e6
        ? cp('3')(t)
        : '242'
      : /(o to|xe (tai|may|ban tai|con|khach)|\bxe\b)/.test(t)
        ? '2113'
        : /(ban ghe|\btu\b|\bke\b|may in|dien thoai|camera)/.test(t)
          ? '242'
          : /(may tinh|laptop|van phong|dieu hoa|may chieu|tivi)/.test(t)
            ? '2114'
            : '2112';
  const HOA_DON = /(\btra|thanh toan|\btt)\b .*(hoa don|\bhd\b|hop dong|tien hang)/;
  /* Quy tắc theo diễn giải: [mẫu, Nợ, Có, lý do, cặp khác cũng thường gặp]. Xét từ trên xuống, việc hẹp đứng trước việc rộng.
     '$' tiền (111, 112 theo diễn giải); '#' tiền, không nói gì thì là ngân hàng; '@' tiền, hoặc công nợ 131, 331 nếu mua bán chịu */
  const RULE = [
    [/ket chuyen (doanh thu|gia von|chi phi|lai|lo)|xac dinh ket qua/, null, null, 'Bút toán kết chuyển: dùng mục Bút toán tự động'],

    // lương, bảo hiểm, công đoàn
    [/(khau tru|\btru\b|giu lai).*(tncn|thu nhap ca nhan)|thue tncn .*(nhan vien|khau tru)/, '334', '3335', 'Khấu trừ thuế TNCN vào lương'],
    [/cham (nop|dong) .*(bhxh|bhyt|bhtn|bao hiem)|lai cham dong/, '811', '3383', 'Tiền chậm đóng bảo hiểm'],
    [
      /(khau tru|\btru\b|giu lai).*(bhxh|bhyt|bhtn|bao hiem)|(bhxh|bhyt|bhtn|bao hiem) .*\btru (vao )?luong/,
      '334',
      baoHiem,
      'Trừ bảo hiểm vào lương',
    ],
    [
      /^(?!luong|thuong).*(nop|\bdong|chuyen|\bchi) .*(kpcd|kinh phi cong doan|phi cong doan|doan phi)/,
      '3382',
      '#',
      'Nộp kinh phí công đoàn',
    ],
    [
      /(nop|dong|chuyen|thanh toan) .*(bhxh|bhyt|bhtn|bao hiem (xa hoi|y te|that nghiep|bat buoc))|nop bao hiem/,
      '3383',
      '#',
      'Nộp bảo hiểm xã hội',
    ],
    [/^(?!luong|thuong).*(kpcd|kinh phi cong doan)/, luong, '3382', 'Trích kinh phí công đoàn vào chi phí'],
    [
      /(trich|tinh) .*(bhxh|bhyt|bhtn|bao hiem)|(bhxh|bhyt|bhtn) .*(cong ty|doanh nghiep|chi phi)/,
      luong,
      baoHiem,
      'Trích bảo hiểm tính vào chi phí',
    ],
    [
      /(\btra|\bchi|thanh toan|\bung|\bphat|chuyen( khoan)?|\btt) (tien |truoc )?(luong|thuong (tet|le|nhan vien|cho nhan vien|nong|cuoi nam|thang 13|kpi|doanh so))/,
      '334',
      '$',
      'Trả lương người lao động',
    ],
    [/\bluong\b|\bsalary\b|\bpayroll\b/, '334', '$', 'Trả lương người lao động', (t, loai, j) => /salary|payroll/.test(t) || saoKe(j)],
    [
      /(?<!(khoi|so|chat|trong|dung|nang|san|luu|dinh) )\bluong\b|\bthuong (tet|le|nhan vien|cho nhan vien|cuoi nam|thang 13|kpi|doanh so)/,
      luong,
      '334',
      'Tính lương vào chi phí',
    ],

    // phạt, bồi thường, thuế
    [
      /(\bthu|\bnhan|\bduoc) .*(tien phat|phat (vi pham|hop dong)|boi thuong|den bu)|(tien phat|boi thuong|den bu) .*(\bdo|\btu|\bcua) (khach|kh\b|ncc|nha cung cap|bao hiem|doi tac)|^(khach|ncc|nha cung cap|doi tac|bao hiem) .*(boi thuong|den bu|nop phat)/,
      '$',
      '711',
      'Thu tiền phạt, bồi thường',
    ],
    [/tien phat|nop phat|\bphat (vi pham|cham|hanh chinh|thue|hop dong)|cham nop|boi thuong|den bu/, '811', '$', 'Tiền phạt, bồi thường'],
    [/hoan (thue )?(gtgt|vat)/, '$', '1331', 'Được hoàn thuế GTGT'],
    [/hoan (thue )?(tndn|tncn)/, '$', t => (/tndn/.test(t) ? '3334' : '3335'), 'Được hoàn thuế'],
    [/nop .*thue .*(gtgt|vat) .*nhap khau/, '33312', '#', 'Nộp thuế GTGT hàng nhập khẩu'],
    [/nop .*thue .*nhap khau/, '3333', '#', 'Nộp thuế nhập khẩu'],
    [/nop .*(thue )?(gtgt|vat)\b/, '33311', '#', 'Nộp thuế GTGT'],
    [/nop .*(tndn|thu nhap doanh nghiep)/, '3334', '#', 'Nộp thuế TNDN'],
    [/nop .*(tncn|thu nhap ca nhan)/, '3335', '#', 'Nộp thuế TNCN'],
    [/nop .*mon bai|nop le phi/, '3338', '#', 'Nộp lệ phí môn bài'],
    [/mon bai|le phi/, '6425', '3338', 'Ghi nhận lệ phí môn bài phải nộp'],
    [/nop (tien )?thue|nop ngan sach|\bnsnn\b|kho bac|tong cuc thue/, '3338', '#', 'Nộp thuế khác'],
    [/thue (gtgt|vat) .*nhap khau/, '1331', '33312', 'Thuế GTGT hàng nhập khẩu được khấu trừ'],
    [/thue (tieu thu dac biet|ttdb) .*nhap khau/, kho, '3332', 'Thuế tiêu thụ đặc biệt tính vào giá hàng nhập khẩu'],
    [/thue nhap khau/, kho, '3333', 'Thuế nhập khẩu tính vào giá hàng'],
    [/thue (tndn|thu nhap doanh nghiep)/, '8211', '3334', 'Chi phí thuế TNDN'],

    // tiền gửi, vốn, vay
    [
      /lai (tien gui|tiet kiem|suat|khong ky han|nhap (von|goc)|so du)|\binterest\b|tra lai tai khoan|tien lai nhap goc/,
      '112',
      '515',
      'Lãi tiền gửi',
    ],
    [/(tat toan|\brut|dao han) .*(tiet kiem|(?<!khong )ky han)/, '112', '1281', 'Tất toán tiền gửi có kỳ hạn'],
    [/(\bgui|\bmo\b|chuyen) .*(tiet kiem|(?<!khong )ky han)/, '1281', '#', 'Gửi tiền có kỳ hạn'],
    [/(\brut|\bhoan|tra lai) .*von( gop)?\b/, '4111', '$', 'Trả lại vốn góp', t => !/vay/.test(t)],
    [/(gop von|dau tu) .*(vao cong ty|cong ty con|lien doanh|lien ket)/, '2281', '$', 'Góp vốn vào đơn vị khác'],
    [/nop tien (mat )?(vao|len) (tai khoan|ngan hang|tk)|nop tien vao|nop tien mat/, '112', '111', 'Nộp tiền mặt vào ngân hàng'],
    [/gop von|von gop|nop von/, '$', '4111', 'Góp vốn chủ sở hữu'],
    [/rut (tien )?(mat|gui|tgnh|tai khoan|ngan hang|sec|atm)|rut tien|rut sec/, '111', '112', 'Rút tiền gửi nhập quỹ'],
    [/lai vay|tra lai (ngan hang|khoan vay)/, '635', '$', 'Trả lãi vay'],
    [/(\btra|\bthu) (tien )?(no )?(goc )?(khoan )?vay|(\btra|\bthu) (no )?goc/, '3411', '$', 'Trả nợ vay'],
    [/^(cho|chi cho) .*(vay|muon)/, '1388', '$', 'Cho vay, cho mượn tiền'],
    [/vay .*(giam doc|ca nhan|chu so huu|thanh vien|tien mat)|(muon tien|vay tien) (giam doc|chu)/, '$', '3411', 'Vay cá nhân'],
    [/(nhan|giai ngan) .*vay|vay (von |tien |ngan han )?(ngan hang|ca nhan|ngan han|dai han)|^vay\b/, '112', '3411', 'Nhận tiền vay'],
    [/(\bnhan|\bduoc|\bthu) .*(co tuc|loi nhuan)/, '$', '515', 'Được chia cổ tức, lợi nhuận'],
    [/(\bchi|\btra|chuyen|thanh toan) .*(co tuc|loi nhuan)/, '3388', '$', 'Chi trả cổ tức, lợi nhuận'],

    // đặt cọc, ứng trước, tạm ứng
    [
      /\bhoan (lai )?tien .*(nhan vien|nguoi) .*(ung truoc|chi ho|tra ho)|hoan tien chi ho/,
      cp('8'),
      '$',
      'Hoàn tiền nhân viên đã chi hộ',
      ['3388', '$'],
    ],
    [/(chuyen|ket chuyen) (tien )?coc .*doanh thu|coc thanh doanh thu/, '3388', '5113', 'Chuyển tiền cọc thành doanh thu'],
    [/(\bnhan|\bthu|\bduoc) (lai|hoan|tra).*(\bcoc|ky quy|ky cuoc)/, '$', '244', 'Nhận lại tiền đặt cọc, ký quỹ'],
    [/(\btra|\bhoan) (lai )?(tien )?(dat )?(coc|ky quy|ky cuoc)/, '3388', '$', 'Trả lại tiền cọc cho khách'],
    [/\bhoan .*(\bcoc|ky quy|ky cuoc)/, '$', '244', 'Nhận lại tiền đặt cọc, ký quỹ'],
    [
      /^(?!(khach|nhan|thu)\b).*(\bcoc|ky quy|ky cuoc) .*(thue|mat bang|van phong|du thau|bao lanh|dien luc)/,
      '244',
      '$',
      'Đặt cọc, ký quỹ cho bên khác',
    ],
    [
      /^(?!(khach|nhan|thu)\b).*(ung truoc|tra truoc|dat coc|\bcoc|dat truoc|tam ung) .*(ncc|nha cung cap|nguoi ban|nha thau|mua (hang|may|xe|vat|nguyen))/,
      t => (/tam ung .*mua/.test(t) && !/(ncc|nha cung cap|nguoi ban|nha thau)/.test(t) ? '141' : '331'),
      '$',
      'Ứng trước cho người bán',
    ],
    [
      /(khach|\bkh\b|\bnhan|\bthu) .*(ung truoc|tra truoc|thanh toan truoc|tam ung (hop dong|hd|dot))|(khach|\bkh\b) .*tam ung/,
      '$',
      '131',
      'Khách ứng trước tiền',
    ],
    [
      /(\bthu|\bnhan|\bnop) .*(tam ung|\bung) .*(thua|con lai|khong het)|(\bthu|\bnop) .*(thua|con lai) .*tam ung|thu hoi tam ung|hoan (tra )?(lai )?(tien )?tam ung/,
      '111',
      '141',
      'Hoàn tạm ứng',
    ],
    [
      /(hoan ung|quyet toan (tam )?ung|thanh toan (tam )?ung) .*(cong tac|tiep khach|mua|phi|xang|\bve\b)/,
      cp('8'),
      '141',
      'Quyết toán tạm ứng vào chi phí',
    ],
    [/hoan ung/, '111', '141', 'Hoàn tạm ứng', ['6428', '141']],
    [/tam ung/, '141', '$', 'Tạm ứng cho nhân viên'],
    [/tam ung/, '$', '131', 'Khách tạm ứng theo hợp đồng'],
    [/(dat coc|nhan coc|tien coc|dat phong|dat truoc|khach coc)/, '$', '3388', 'Nhận tiền đặt cọc của khách', ['$', '131']],
    [/chuyen (tien |khoan )?nham|(tra lai|\bhoan) .*nham/, '3388', '$', 'Trả lại tiền chuyển nhầm'],
    [/chuyen (tien |khoan )?nham/, '$', '3388', 'Nhận tiền chuyển nhầm'],
    [/(\bcoc\b|ky quy|ky cuoc)/, '244', '$', 'Đặt cọc, ký quỹ cho bên khác'],
    [/(\bcoc\b|ky quy|ky cuoc)/, '$', '244', 'Nhận lại tiền đặt cọc, ký quỹ'],
    [/ung truoc|^(tra|chi|thanh toan) truoc(?!.*(\bthue\b|bao hiem))/, '331', '$', 'Ứng trước cho người bán'],

    // trả lại, giảm giá, chiết khấu
    [
      /(duoc|ncc|nha cung cap|nguoi ban|\bnhan|huong) .*chiet khau thanh toan|chiet khau thanh toan .*(duoc huong|\btu\b|cua ncc)/,
      '331',
      '515',
      'Được hưởng chiết khấu thanh toán',
    ],
    [/chiet khau thanh toan/, '635', '$', 'Chiết khấu thanh toán cho người mua (chi phí tài chính)'],
    [/(tra lai|xuat tra|tra hang) .*(ncc|nha cung cap|nguoi ban)|hang mua (bi )?tra lai/, '331', kho, 'Trả lại hàng mua'],
    [
      /(ncc|nha cung cap|nguoi ban|duoc) .*(giam gia|chiet khau)|(giam gia|chiet khau) hang mua/,
      '331',
      kho,
      'Được giảm giá, chiết khấu hàng mua',
    ],
    [
      /(tra lai|hoan( lai)?|chuyen tra) (tien )?(thua )?.*(khach|\bkh\b)(?!.*hang)|hoan tien .*(khach|\bkh\b)/,
      '131',
      '$',
      'Trả lại tiền cho khách',
    ],
    [/(khach|hang ban) .*tra lai|nhan lai hang|hang ban (bi )?tra lai/, '5212', '131', 'Hàng bán bị trả lại'],
    [/giam gia/, '5213', '131', 'Giảm giá hàng bán', t => /(hang ban|khach|\bkh\b|hoa don)/.test(t)],
    [/chiet khau/, '5211', '131', 'Chiết khấu thương mại'],
    [
      /(ncc|nha cung cap|nguoi ban) .*(\bhoan|tra lai|chuyen tra)|(\bhoan|tra lai) tien .*(ncc|nha cung cap)/,
      '$',
      '331',
      'Người bán hoàn tiền',
    ],

    // kho, phân bổ, khấu hao, tài sản
    [/phan bo .*(ccdc|cong cu|dung cu)/, cp('3'), '242', 'Phân bổ công cụ dụng cụ'],
    [/phan bo/, cp('7'), '242', 'Phân bổ chi phí trả trước'],
    [/khau hao/, cp('4'), '214', 'Khấu hao TSCĐ'],
    [/xuat (kho )?.*(ccdc|cong cu)/, '242', '153', 'Xuất công cụ dụng cụ dùng nhiều kỳ', [cp('3'), '153']],
    [
      /xuat (kho )?.*(san xuat|nvl|nguyen|vat lieu|vat tu|che bien|\bcham\b|dung cho|phuc vu)/,
      '621',
      '152',
      'Xuất nguyên vật liệu cho sản xuất / dịch vụ',
    ],
    [/xuat (kho )?(ban|gia von)|gia von/, '632', thanhPham, 'Giá vốn hàng xuất bán'],
    [/nhap kho (thanh pham|sp)|hoan thanh san xuat/, '155', '154', 'Nhập kho thành phẩm'],
    [/hoan thanh (xay dung|xdcb|cong trinh)/, '211', '241', 'Hoàn thành xây dựng, đưa vào sử dụng'],
    [/chi phi (thanh ly|nhuong ban)/, '811', '$', 'Chi phí thanh lý tài sản'],
    [/(ghi giam|xoa so) .*(tai san|tscd|\bxe\b|may)/, '214', '211', 'Ghi giảm tài sản cố định'],
    [/(thanh ly|nhuong ban) (?!hop dong|hd\b)/, '@', '711', 'Thu thanh lý tài sản', ['214', '211']],
    [
      /(van chuyen|boc xep|\bcuoc|\bship) .*(hang mua|mua hang|nhap kho|ve kho|hang nhap|mua ve)/,
      kho,
      '@',
      'Chi phí mua hàng tính vào giá nhập kho',
    ],
    [
      /(xay dung|xdcb|thi cong) (?!phan mem)/,
      '241',
      '$',
      'Chi xây dựng cơ bản',
      t => !/(khach|doanh thu|\bthu\b|san xuat|cho don)/.test(t),
    ],

    // mua sắm
    [
      /mua .*bao hiem .*(\bxe\b|o to|chay no|tai san|hang hoa|\bkho\b)/,
      '242',
      '@',
      'Mua bảo hiểm tài sản, phân bổ theo kỳ',
      [cp('7'), '@'],
    ],
    [/mua .*bao hiem/, '6428', '@', 'Mua bảo hiểm cho người lao động'],
    [
      /(phan mem|ten mien|hosting|chu ky so|hoa don dien tu|token|ban quyen)/,
      cp('7'),
      '@',
      'Phần mềm, dịch vụ số',
      ['242', '@'],
      t => !/(khach|doanh thu|\bthu\b|\bban (phan mem|ban quyen)|.\btra tien)/.test(t),
    ],
    [/mua (hang|nvl|nguyen|vat lieu|vat tu|ccdc|cong cu|thuc pham|do uong)|nhap (hang|kho)|mua .*nhap kho/, kho, '@', 'Mua hàng nhập kho'],
    [/mua .*(qua\b|qua tang)|qua tang|tang khach/, '6418', '@', 'Quà tặng khách hàng'],
    [
      /(\bmua|trang bi) .*(tscd|tai san|\bmay\b(?! bay)|thiet bi|\bxe\b|o to|laptop|dieu hoa|ban ghe|\btu\b|camera|dien thoai|tivi)(?!.*(\bve\b|van phong pham))/,
      doDung,
      '@',
      'Mua đồ dùng, tài sản',
      ['153', '@'],
      t => !/\bve (may|xe|tau)/.test(t),
    ],

    // thu tiền, bán hàng
    // “Công ty An Bình trả tiền…”: người khác trả cho mình
    [
      /^(?!(chi|tra|thanh toan|mua|nop|phi|hoan|tien|chuyen|cong ty (tra|thanh toan|chuyen)|nhan vien|giam doc)\b).+ (tra|thanh toan|chuyen|tt) tien\b/,
      '$',
      '131',
      'Thu tiền khách hàng',
    ],
    [
      /(khach|kh\b).*(chua thanh toan|chua tt|cong no|ghi no)|(ban|luu tru|tien phong|dich vu).*(chua thanh toan|chua thu|cong no)/,
      '131',
      doanhThu,
      'Bán chịu cho khách hàng',
    ],
    [
      /(khach|kh\b|nguoi mua) .*(\btra|thanh toan|chuyen|\btt)\b|thu (tien|no) .*(khach|kh\b)|khach tra|^thu (cong )?no\b/,
      '$',
      '131',
      'Thu tiền khách hàng',
    ],
    [/(\bthu|doanh thu|khach) .*cho thue|^cho thue/, '@', '5113', 'Doanh thu cho thuê'],
    [/(\bthu|\bnhan|duoc huong) .*hoa hong/, '$', '5113', 'Hoa hồng được hưởng'],

    // chi phí theo việc
    [/phi (san|ban hang san)|(shopee|lazada|tiktok|tiki) .*(\bphi|tru)/, '6417', '131', 'Phí sàn thương mại điện tử', ['6417', '$']],
    [
      /phi .*(ngan hang|chuyen (khoan|tien)|\bsms|internet banking|duy tri|quan ly tai khoan|\bthe\b|qltk)|\bphi (ck|ql tk|bsms)\b|phi van hanh|\bfees?\b|\bcharges?\b/,
      '6428',
      '112',
      'Phí ngân hàng',
      t => !/phat nhanh/.test(t),
    ],
    [/(hoa hong|quang cao|marketing|khuyen mai|facebook|google|\bads\b|tiktok)/, '6418', '@', 'Chi phí bán hàng'],
    [
      /van chuyen hang ban|giao hang|\bship\b|van chuyen|boc xep/,
      cp('7'),
      '@',
      'Vận chuyển, giao hàng',
      t => !/(doanh thu|\bthu\b|khach (tra|thanh toan))/.test(t),
    ],
    [
      /^(?!\s*(chi|tra|thanh toan|mua|nop|phi|thue|cong tac)\b).*?(ban hang|doanh thu|xuat hoa don|cung cap dich vu|luu tru|tien phong|ban le|thu tien ban)/,
      '@',
      doanhThu,
      'Bán hàng thu tiền',
    ],
    [
      /(\btra|thanh toan|chuyen|\btt)\b (tien )?(cho )?(ncc|nha cung cap|nguoi ban|cong no|no mua|tien hang)/,
      '331',
      '$',
      'Trả tiền người bán',
    ],
    [
      /chuyen phat|buu (pham|dien|chinh)|cong chung|tu van|ke toan|kiem toan|phap ly|luat su|ve sinh|bao ve\b/,
      cp('7'),
      '@',
      'Dịch vụ mua ngoài',
    ],
    [
      /(\btra truoc|\b([2-9]|1[0-2]) thang\b|ca nam|nguyen nam) .*thue|thue .*(\b([2-9]|1[0-2]) thang\b|ca nam|nguyen nam)/,
      '242',
      '@',
      'Tiền thuê trả trước nhiều kỳ',
      [cp('7'), '@'],
    ],
    [
      /\bthue (ngoai |nguoi |them )?.*(dien vien|quay phim|dung phim|ekip|studio|nhan cong|tho\b|thiet bi|may moc|gia cong|dao dien)/,
      '6277',
      '@',
      'Thuê ngoài để làm sản phẩm, dịch vụ',
      ['6427', '@'],
    ],
    [/\bthue (van phong|nha\b|mat bang|kho\b|cua hang|xuong|xe|o to)|tien thue/, cp('7'), '@', 'Tiền thuê văn phòng, mặt bằng, xe'],
    [
      /\bdien\b(?! (vien|dan|tich|hinh|gia|tu))|\bnuoc\b(?! (ngoai|uong|giai khat|suoi))|internet|\bcuoc\b|vien thong|dien thoai|wifi|\b(evn|vnpt|viettel|mobifone|vinaphone|fpt)\b/,
      cp('7'),
      '@',
      'Điện, nước, viễn thông',
    ],
    [/van phong pham|\bvpp\b|giay in|\bmuc in|but viet/, '6423', '@', 'Đồ dùng văn phòng'],
    [/ung ho|tu thien|tai tro/, '811', '$', 'Ủng hộ, tài trợ'],
    [
      /(tiep khach|cong tac|xang|dau xe|giay phep|khac dau|dang ky kinh doanh|in an|name ?card|photo|sua chua|bao duong|\bve (may bay|xe|tau)|khach san|taxi|grab|gui xe|cau duong|do xe|nuoc uong|an uong|\ban (trua|ca)|dong phuc|dao tao|tuyen dung|thanh lap|lap dat)/,
      cp('8'),
      '@',
      'Chi phí chung',
    ],
    [/\bphi (dich vu|quan ly)/, cp('7'), '@', 'Dịch vụ mua ngoài'],

    // chỉ nói thanh toán hóa đơn, hợp đồng: theo loại đối tượng, chưa có đối tượng thì theo chiều tiền
    [HOA_DON, '$', '131', 'Thu tiền khách hàng', (t, loai) => loai === 'KH'],
    [HOA_DON, '331', '$', 'Trả tiền người bán'],
    [HOA_DON, '$', '131', 'Thu tiền khách hàng'],
  ];
  const cashOf = (t, j) =>
    saoKe(j) ||
    /(chuyen khoan|\bck\b|ngan hang|\bunc\b|bao no|bao co|qua tk|internet banking|tgnh|\bstk\b|vietcombank|vietinbank|bidv|techcombank|agribank|mb bank|acb)/.test(
      t,
    )
      ? '112'
      : '111';
  const credit = t =>
    /(chua thanh toan|chua tt|cong no|ghi no|mua chiu|ban chiu|tra sau|chua tra|chua thu|cho no)/.test(t) ||
    (/hoa don .*\bso\b/.test(t) && !/(tien mat|chuyen khoan|\btra\b|thanh toan|da thu)/.test(t));
  const ptOf = c => (c ? S().partners.find(p => p.code === c) || (S().employees.find(e => e.code === c) ? { type: 'NV' } : null) : null);
  const LC = {
    'TL-C': ['334', '$'],
    'THT-T': ['$', '131'],
    'TT-C': ['331', '$'],
    'TV-C': ['635', '$'],
    'TTH-C': ['3334', '$'],
    'TTS-C': ['2112', '$'],
    'BHK-T': ['$', '711'],
    'TTK-C': ['6428', '$'],
  };
  /** gợi ý cho một dòng: { no, co, why, conf, alts: [{no, co, why}] } — chỉ điền vế còn thiếu */
  KT.sugAcc = (j, o) => {
    const self = o && o.self,
      tien = a => /^11/.test(a || '');
    const hasNo = j.no && KT.acc.has(j.no),
      hasCo = j.co && KT.acc.has(j.co);
    if (hasNo && hasCo) return null;
    const t = nz((j.dg || '') + ' ' + (j.nth || '')),
      cash = cashOf(t, j),
      cand = [],
      la133 = KT.cheDo(+(D.parse(j.ng) || D.today()).slice(0, 4)) === '133',
      gop154 = a => (la133 && /^62[1237]/.test(a || '') ? '154' : a), // Thông tư 133 không có 621, 622, 627
      push = (no, co, why, conf, src, n) => {
        if (hasNo) no = j.no;
        if (hasCo) co = j.co;
        no = ok(src === 'hx' ? no : KT.tkCon(gop154(no)));
        co = ok(src === 'hx' ? co : KT.tkCon(gop154(co)));
        /* soát lại dòng đã ghi: dòng đó trả bằng quỹ nào thì đề xuất giữ đúng quỹ đó */
        if (self && tien(no) && tien(self.no)) no = self.no;
        if (self && tien(co) && tien(self.co)) co = self.co;
        if (!no || !co || no === co) return;
        if (cand.some(c => c.no === no && c.co === co)) return;
        cand.push({ no, co, why, conf, src: src || '', n: n || 0 });
      };
    if (RULE[0][0].test(t)) return { no: '', co: '', why: RULE[0][3], conf: 'thấp', alts: [], skip: 1 };
    const h = hist(),
      tk = toks(j.dg);
    // 1. lịch sử giống hệt
    if (tk.length) {
      const m = H.exact.get(tk.slice(0, 6).join(' '));
      top(m)
        .map(([pr, n]) => [pr, self && pr === self.no + '|' + self.co ? n - 1 : n])
        .filter(x => x[1] > 0)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 2)
        .forEach(([pr, n]) => {
          const [a, b] = pr.split('|');
          push(a, b, 'Giống ' + n + ' dòng đã nhập trước (cùng diễn giải)', 'cao', 'hx', n);
        });
    }
    // 2. lịch sử gần giống (trùng từ)
    if (tk.length >= 2 && cand.length < 2) {
      const s = new Set(tk);
      let best = [];
      for (const x of h.list) {
        if (self && x.id === self.id) continue;
        let c = 0;
        s.forEach(w => {
          if (x.set.has(w)) c++;
        });
        const sc = c / Math.max(s.size, x.set.size);
        if (sc >= 0.5) best.push([sc, x]);
      }
      best
        .sort((a, b) => b[0] - a[0])
        .slice(0, 3)
        .forEach(([sc, x]) => {
          const [a, b] = x.pr.split('|');
          push(
            a,
            b,
            'Gần giống dòng ngày ' + D.fmt(D.parse(x.ng) || '') + ' (' + Math.round(sc * 100) + '% từ trùng)',
            sc >= 0.75 ? 'cao' : 'vừa',
            'hs',
          );
        });
    }
    // 3. quy tắc nghiệp vụ + thư viện sơ đồ hạch toán (ưu tiên sơ đồ riêng của loại hình công ty)
    const it = j.vt ? S().items.find(x => x.code === j.vt) : null;
    const lib = () => {
      const lh = (S().company || {}).loaiHinh || 'TH';
      (KT.sodoFind ? KT.sodoFind(t) : []).slice(0, 3).forEach(sd => {
        // đã biết một vế là tiền (sao kê, sổ quỹ) thì chỉ lấy bước có tiền ở đúng vế đó
        const hop = (co1, tk, o) => !co1 || !/^11/.test(tk) || /^([$@]|11)/.test(o);
        const sp = sd.steps.find(
          x => !/^(133|3331)/.test(x[0]) && !/^(133|3331)/.test(x[1]) && hop(hasNo, j.no, x[0]) && hop(hasCo, j.co, x[1]),
        );
        if (!sp) return;
        let no = sp[0].split(' / ')[0],
          co = sp[1].split(' / ')[0];
        if (/^(621|622|627|154)/.test(no) && lh === 'TM') return;
        const sell = /^(13|51)/.test(no) || /^(51|131)/.test(co);
        const cv = x => (x === '$' ? cash : x === '@' ? (credit(t) ? (sell ? '131' : '331') : cash) : x);
        no = cv(no);
        co = cv(co);
        if (it && it.tk) {
          if (/^15/.test(no)) no = it.tk;
          if (/^15/.test(co)) co = it.tk;
        }
        push(no, co, 'Theo sơ đồ hạch toán: ' + sd.name, 'vừa', 'lib');
      });
    };
    const lhS = (S().company || {}).loaiHinh || 'TH',
      spec = KT.sodoFind && KT.sodoFind(t)[0];
    if (spec && spec.mdl !== '*' && lhS !== 'TH' && spec.mdl.split(' ').includes(lhS)) lib();
    /* đổi ký hiệu của quy tắc thành tài khoản thật cho dòng này */
    const doi = (a, b, no) => {
      const [x, y] = [a, b].map(z => (typeof z === 'function' ? z(t, j) : z)),
        ban = /^(13|51|711)/.test(y);
      const tk = z =>
        z === '$'
          ? cash
          : z === '#'
            ? /tien mat/.test(t)
              ? '111'
              : '112'
            : z === '@'
              ? no
                ? ban
                  ? '131'
                  : '331'
                : cash
              : it && it.tk && /^(15|242|211)/.test(z)
                ? it.tk
                : z;
      return [tk(x), tk(y)];
    };
    // chuyển giữa tiền mặt và ngân hàng: đã biết một bên thì bên kia là loại tiền còn lại
    const haiQuy = cap => {
      const biet = hasNo ? j.no : hasCo ? j.co : '';
      if (!biet || !tien(cap[0]) || !tien(cap[1])) return cap;
      const kia = cap.find(a => a.slice(0, 3) !== biet.slice(0, 3)) || cap[0];
      return hasNo ? [biet, kia] : [kia, biet];
    };
    const loai = (ptOf(j.dt) || {}).type;
    for (const [re, a, b, why, ...them] of RULE) {
      const khac = them.find(Array.isArray),
        khi = them.find(x => typeof x === 'function');
      if (!re.test(t) || (khi && !khi(t, loai, j))) continue;
      if (a == null) {
        if (!cand.length) return { no: '', co: '', why, conf: 'thấp', alts: [], skip: 1 };
        break;
      }
      const cap = haiQuy(doi(a, b, credit(t)));
      // đã biết chiều tiền (sao kê, sổ quỹ) mà quy tắc nói chiều ngược lại thì xét quy tắc sau
      if ((hasCo && tien(j.co) && tien(cap[0]) && !tien(cap[1])) || (hasNo && tien(j.no) && tien(cap[1]) && !tien(cap[0]))) continue;
      push(...cap, 'Theo nghiệp vụ: ' + why, 'vừa', 'rule');
      if ((a === '@' || b === '@') && !credit(t)) push(...doi(a, b, true), 'Theo nghiệp vụ: ' + why + ' (mua/bán chịu)', 'vừa', 'rule');
      if (khac) push(...doi(khac[0], khac[1], credit(t)), 'Theo nghiệp vụ: ' + why + ' (cách ghi khác)', 'vừa', 'rule');
      break;
    }
    lib();
    // 4. đối tượng, mã hàng, mã LCTT
    const pn = ptOf(j.dn || (hasCo ? j.dt : '')),
      pc = ptOf(j.dc || (hasNo ? j.dt : '')),
      lc = LC[String(j.lc || '').toUpperCase()];
    if (lc) push(lc[0] === '$' ? cash : lc[0], lc[1] === '$' ? cash : lc[1], 'Theo mã LCTT ' + j.lc, 'vừa');
    if (pn || pc) {
      const side = (p, s) => (!p ? '' : p.type === 'NV' ? (s === 'no' ? '334' : '141') : p.type === 'NCC' ? '331' : '131');
      const a = side(pn, 'no'),
        b = side(pc, 'co');
      if (a || b)
        push(
          a || (b === '331' ? (it && it.tk) || '156' : cash),
          b || (a === '131' ? '5111' : cash),
          'Theo loại đối tượng ' + ((pn || pc).type || ''),
          'thấp',
        );
    }
    if (it && it.tk && !hasNo && !hasCo) push(it.tk, credit(t) ? '331' : cash, 'Theo mã hàng ' + j.vt + ' (TK kho ' + it.tk + ')', 'thấp');
    // 5. thiếu một vế: vế đối ứng hay dùng
    if (hasNo || hasCo) {
      const m = hasNo ? H.side.no.get(j.no) : H.side.co.get(j.co);
      top(m)
        .slice(0, 3)
        .forEach(([o, n]) =>
          push(hasNo ? j.no : o, hasNo ? o : j.co, 'TK ' + (hasNo ? j.no : j.co) + ' thường đối ứng với ' + o + ' (' + n + ' lần)', 'vừa'),
        );
      if (!cand.length) {
        const a = hasNo ? j.no : j.co;
        push(
          hasNo ? a : /^(5|7|131|3388|411|341)/.test(a) ? cash : '331',
          hasCo ? a : /^(6|8|15|211|241|331|334|141|242|133)/.test(a) ? cash : '131',
          'Đối ứng thông dụng của TK ' + a,
          'thấp',
        );
      }
    }
    if (!cand.length) {
      if (/(chi|tra|thanh toan|mua)/.test(t))
        ['6428|$', '331|$', '141|$'].forEach(x => {
          const [a, b] = x.split('|');
          push(a, b === '$' ? cash : b, 'Diễn giải chung chung, chọn một', 'thấp');
        });
      else if (/(thu|nhan|ban)/.test(t))
        ['$|131', '$|5111', '$|711'].forEach(x => {
          const [a, b] = x.split('|');
          push(a === '$' ? cash : a, b, 'Diễn giải chung chung, chọn một', 'thấp');
        });
    }
    if (!cand.length) return null;
    const c0 = cand[0];
    return { no: c0.no, co: c0.co, why: c0.why, conf: c0.conf, src: c0.src, n: c0.n, alts: cand.slice(1, 4), all: cand };
  };
  const fmtS = s => s.no + ' / ' + s.co;

  /* ---- Sổ PS: gợi ý mờ trong ô TK còn trống; Enter hoặc Tab để nhận ---- */
  const hintRow = tr => {
    if (!tr || !tr.dataset || tr.dataset.i == null) return;
    const j = S().journal[+tr.dataset.i];
    if (!j || j.tag) return;
    const ni = tr.querySelector('[data-k="no"]'),
      ci = tr.querySelector('[data-k="co"]');
    if (!ni || !ci) return;
    [ni, ci].forEach(x => {
      x.placeholder = '';
      x.classList.remove('sug');
    });
    if ((j.no && j.co) || !(j.dg || j.vt || j.lc)) return;
    const s = KT.sugAcc(j);
    if (!s || s.skip) return;
    const tip =
      'Gợi ý: Nợ ' +
      s.no +
      ' / Có ' +
      s.co +
      ' – ' +
      s.why +
      (s.alts.length ? '. Khác: ' + s.alts.map(fmtS).join('; ') : '') +
      '. Bấm Enter hoặc Tab ở ô trống để nhận.';
    if (!j.no) {
      ni.placeholder = s.no;
      ni.classList.add('sug');
      ni.title = tip;
    }
    if (!j.co) {
      ci.placeholder = s.co;
      ci.classList.add('sug');
      ci.title = tip;
    }
  };
  const hintAll = () => {
    if (UI.cur && UI.cur.id && UI.cur.id !== 'ps') return;
    document.querySelectorAll('#psb tr[data-i]').forEach(hintRow);
  };
  document.addEventListener(
    'keydown',
    e => {
      const el = e.target;
      if (!el || !el.matches || !el.matches('input[data-c="psf"][data-k="no"], input[data-c="psf"][data-k="co"]')) return;
      if ((e.key === 'Enter' || e.key === 'Tab') && !el.value && ghost(el)) {
        el.value = ghost(el);
        el.dispatchEvent(new Event('change', { bubbles: true }));
        if (e.key === 'Enter') e.preventDefault();
      }
    },
    true,
  );
  UI.sauVe.push(() => {
    if (document.getElementById('psb')) hintAll();
  });
  UI.chg.psf.boc((tiep, el) => {
    tiep(el);
    try {
      const tr = el.closest('tr');
      if (tr) hintRow(tr);
    } catch (er) {}
  });
  const st = document.createElement('style');
  st.textContent = 'input.sug::' + 'place' + 'holder{color:var(--ok);font-style:italic;opacity:.9}';
  document.head.appendChild(st);

  /* ---- Sổ PS: điền gợi ý hàng loạt cho các dòng thiếu TK ---- */
  const missing = () => {
    const lk = S().lockedUntil;
    return S().journal.filter(
      j => !j.tag && (!j.no || !j.co || !KT.acc.has(j.no) || !KT.acc.has(j.co)) && (j.dg || j.vt) && !(lk && (D.parse(j.ng) || '') <= lk),
    );
  };
  const sugTable = (list, pre) =>
    '<div class="tw" style="max-height:52vh"><table class="t" id="sgtb"><thead><tr><th><input type="checkbox" checked data-c="sgall"></th><th>Ngày</th><th>Diễn giải</th><th>TK Nợ</th><th>TK Có</th><th class="r">Số tiền</th><th>Căn cứ</th></tr></thead><tbody>' +
    list
      .map((j, k) => {
        const s = KT.sugAcc(j) || { no: '', co: '', why: 'Chưa đoán được, nhập tay', alts: [] };
        return (
          '<tr data-k="' +
          k +
          '"><td><input type="checkbox" class="sgck"' +
          (s.no && s.co && !s.skip ? ' checked' : '') +
          '></td><td class="nw">' +
          D.fmt(D.parse(j.ng) || '') +
          '</td><td>' +
          E(String(j.dg || '').slice(0, 70)) +
          '</td><td><input class="sgno" size="6" list="dl-acc" value="' +
          E(j.no && KT.acc.has(j.no) ? j.no : s.no) +
          '"' +
          (j.no && KT.acc.has(j.no) ? ' disabled' : '') +
          '></td><td><input class="sgco" size="6" list="dl-acc" value="' +
          E(j.co && KT.acc.has(j.co) ? j.co : s.co) +
          '"' +
          (j.co && KT.acc.has(j.co) ? ' disabled' : '') +
          '></td><td class="r">' +
          KT.f(KT.num(j.st)) +
          '</td><td class="small"><span class="pill ' +
          (s.conf === 'cao' ? 'ok' : s.conf === 'vừa' ? 'info' : 'warn') +
          '">' +
          (s.conf || '–') +
          '</span> ' +
          E(s.why) +
          (s.alts.length
            ? '<div class="muted">Khác: ' +
              s.alts.map(a => '<a href="#" data-a="sgalt" data-no="' + a.no + '" data-co="' + a.co + '">' + fmtS(a) + '</a>').join(' · ') +
              '</div>'
            : '') +
          '</td></tr>'
        );
      })
      .join('') +
    '</tbody></table></div>' +
    (pre || '');
  const dlAcc = () =>
    document.getElementById('dl-acc')
      ? ''
      : '<datalist id="dl-acc">' +
        S()
          .accounts.map(a => '<option value="' + E(a.code) + '">' + E(a.name) + '</option>')
          .join('') +
        '</datalist>';
  let SG = [];
  UI.act.psfillsug = () => {
    SG = missing();
    if (!SG.length) {
      UI.toast('Không có dòng nào thiếu TK Nợ/TK Có');
      return;
    }
    UI.modal(
      'Gợi ý định khoản cho ' + SG.length + ' dòng thiếu tài khoản',
      dlAcc() +
        '<p class="small muted">Mức tin cậy: <b>cao</b> = giống dòng bạn đã nhập trước; <b>vừa</b> = theo nghiệp vụ, mã LCTT; <b>thấp</b> = đoán theo đối tượng hoặc diễn giải chung chung. Sửa ô TK nếu chưa đúng, bỏ chọn dòng không muốn nhận.</p>' +
        sugTable(SG),
      '<button class="btn" data-a="close">Hủy</button><button class="btn pri" data-a="sgok">Nhận các dòng đã chọn</button>',
      true,
    );
  };
  UI.chg.sgall = el =>
    document.querySelectorAll('.sgck').forEach(x => {
      x.checked = el.checked;
    });
  UI.act.sgalt = el => {
    const tr = el.closest('tr');
    const a = tr.querySelector('.sgno'),
      b = tr.querySelector('.sgco');
    if (!a.disabled) a.value = el.dataset.no;
    if (!b.disabled) b.value = el.dataset.co;
    tr.querySelector('.sgck').checked = true;
  };
  UI.act.sgok = () => {
    let n = 0,
      bad = 0;
    KT.snapshot();
    document.querySelectorAll('#sgtb tr[data-k]').forEach(tr => {
      if (!tr.querySelector('.sgck') || !tr.querySelector('.sgck').checked) return;
      const j = SG[+tr.dataset.k];
      if (!j) return;
      const a = tr.querySelector('.sgno').value.trim(),
        b = tr.querySelector('.sgco').value.trim();
      if (!KT.acc.has(a) || !KT.acc.has(b) || a === b) {
        bad++;
        return;
      }
      j.no = a;
      j.co = b;
      j.mod = D.today();
      n++;
    });
    if (n) KT.logAct && KT.logAct('Nhận gợi ý định khoản cho ' + n + ' dòng', n, true);
    KT.touch(true);
    UI.closeModal();
    UI.render();
    UI.toast('Đã điền định khoản cho ' + n + ' dòng' + (bad ? ', ' + bad + ' dòng TK chưa hợp lệ nên bỏ qua' : ''));
  };

  /* ---- dùng chung cho cửa sổ dán PS ---- */
  KT.sugFill = rows => {
    let n = 0;
    rows.forEach(o => {
      if (o.no && o.co && KT.acc.has(o.no) && KT.acc.has(o.co)) return;
      const s = KT.sugAcc(o);
      if (!s || s.skip) return;
      if (!o.no || !KT.acc.has(o.no)) o.no = s.no;
      if (!o.co || !KT.acc.has(o.co)) o.co = s.co;
      o._sug = s.why;
      n++;
    });
    return n;
  };
})(window);
