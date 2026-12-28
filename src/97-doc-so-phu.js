// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== HIỂU CẤU TRÚC SỔ PHỤ NGÂN HÀNG (phần tính, không có giao diện) · tên dùng riêng: KT.sk =====
   KT.sk.hieu({ rows, gop }, { mau, dau, vai, dao, tyGia }) → kết quả đọc, xem KQ ở dưới
     mau: '' tự nhận, mã trong KT.sk.MAU, hoặc 'luu:tên' mẫu người dùng đã lưu; dau: dòng tiêu đề (−1: không có); vai: vai trò từng cột người dùng chọn
     KQ: { gd: [{ r, ng, dg, ref, dt, ct, vao, ra, du, sai }], bo: [{ r, t }], dau, soDau, vai, nhan, dauKy, cuoiKy, tu, den, nh, stk, tien, mau, khop, kiem, tin }
     tin: 'chac' số dư hoặc tổng khớp; 'lech' có số để kiểm nhưng không khớp; 'chua' sao kê không có số để kiểm
   Cách làm: thử đọc theo tên cột, theo tên cột đổi chiều, theo phép tính số dư, rồi lấy cách khớp số dư nhất. Không đoán khi không đủ cột. */
(function (G) {
  'use strict';
  const KT = G.KT,
    D = KT.d,
    nz = KT.imp.norm,
    SK = (KT.sk = {});
  const rnd = KT.rnd;

  /* ================= 1. VAI TRÒ CỘT ================= */
  SK.VAI = [
    ['', 'Bỏ qua'],
    ['ng', 'Ngày'],
    ['dg', 'Nội dung'],
    ['out', 'Tiền ra (ghi nợ)'],
    ['in', 'Tiền vào (ghi có)'],
    ['amt', 'Số tiền, một cột'],
    ['sgn', 'Chiều: Nợ/Có, D/C, +/−'],
    ['bal', 'Số dư'],
    ['ref', 'Mã giao dịch'],
    ['dt', 'Tên đối ứng'],
    ['fee', 'Phí, thuế tính thêm'],
  ];
  const RA =
      /(ghi no|phat sinh no|ps no|ps giam|phat sinh giam|rut ra|tien ra|no tktt|\bdebits?\b|withdraw|paid out|money out|so tien no|so tien rut|chuyen di)/,
    VAO =
      /(ghi co|phat sinh co|ps co|ps tang|phat sinh tang|gui vao|nop vao|tien vao|co tktt|\bcredits?\b|deposit|paid in|money in|so tien co|so tien gui|chuyen den)/;
  const phan = raw =>
    [raw]
      .concat(String(raw).split(/[\/()|\n]|\s[-–]\s/))
      .map(x => nz(x).replace(/ (vnd|dong|usd|d)$/, ''))
      .filter(Boolean);
  /** vai trò của một tiêu đề cột; 'bo': cột có tên nhưng không dùng; '': không phải tiêu đề */
  SK.vai = raw => {
    const s = String(raw == null ? '' : raw)
        .normalize('NFC')
        .trim(),
      n = nz(s);
    if (!n || n.length > 90 || !/[a-z]/.test(n)) return s === '+/-' || s === '±' ? 'sgn' : s === '#' ? 'bo' : '';
    const p = phan(s),
      co = re => p.some(x => re.test(x)),
      dung = re => p.some(x => new RegExp('^(?:' + re.source + ')$').test(x));
    if (
      dung(
        /(no co|d c|dr cr|cr dr|debit credit|credit debit|ghi no co|no hoac co|thu chi|loai d c|chieu( giao dich)?|dau|loai (gd|giao dich|gd no co)|transaction type|type)/,
      )
    )
      return 'sgn';
    if (co(/(loai tien|currency|\bccy\b|tien te|ty gia|exchange rate)/)) return 'bo';
    if (co(/(^| )(so du|balance|ton quy|du cuoi)( |$)/)) return 'bal';
    if (dung(/(stt|tt|so tt|so thu tu|sr( no)?|s no|serial( no)?|index)/) || /^no\.?$/i.test(s)) return 'bo';
    if (co(/(^| )(ngay|date|thoi gian|time)( |$)/) && !co(/(sinh nhat|so ngay)/)) return 'ng';
    if (co(/(chi nhanh|branch|teller|giao dich vien|nhan vien|kenh|channel|dia chi|address|swift|citad|ma ngan hang)/)) return 'bo';
    if (dung(/(phi( gd| giao dich| dich vu)?|fees?|charges?|thue( gtgt| vat)?|vat( amount)?|phi va thue|phi vat)/)) return 'fee';
    const ra = co(RA) || /^nợ$/i.test(s) || p.some((x, i) => i && x === 'no' && /nợ/i.test(s)),
      vao = co(VAO) || /^có$/i.test(s) || p.some((x, i) => i && x === 'co' && /có/i.test(s));
    if (ra && vao) return 'sgn';
    if (ra) return 'out';
    if (vao) return 'in';
    if (dung(/((so )?tien chi|chi( tien)?)/)) return 'out';
    if (dung(/((so )?tien thu|thu( tien)?)/)) return 'in';
    if (
      co(
        /(noi dung|dien giai|mo ta|description|narrative|details?|particulars|remarks?|ly do|ghi chu|chi tiet|content|thong tin giao dich)/,
      ) &&
      !co(/(chi tiet tai khoan)/)
    )
      return 'dg';
    if (
      co(
        /(tham chieu|reference|\bref\b|ma (gd|giao dich|but toan)|so (gd|giao dich|but toan|ct|chung tu|hieu|ft|lenh)|trace|transaction (no|id|number|code)|txn|doc no|\bseq|so sec|cheque)/,
      )
    )
      return 'ref';
    if (
      co(/(so tk|so tai khoan|tai khoan doi ung|tk doi ung|account (no|number)|corresponsive account|ngan hang|\bbank\b)/) &&
      !co(/(ten tai khoan|ten tk|account name)/)
    )
      return 'bo';
    if (
      co(
        /(doi tac|doi ung|doi tuong|nguoi (chuyen|huong|nhan|nop|thu huong)|don vi (thu )?huong|remitter|beneficiary|counterparty|corresponsive|ten (tk|tai khoan|nguoi|don vi)|account name|partner|payer|payee)/,
      )
    )
      return 'dt';
    if (co(/(^| )(so tien|amount|gia tri|thay doi|phat sinh|doanh so)( |$)/)) return 'amt';
    return p.some(x => x.length > 1) && n.split(' ').length <= 8 ? 'bo?' : '';
  };

  /* ================= 2. ĐỌC Ô ================= */
  const THANG = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 },
    GIO = '(?:\\s*[ T,]?\\s*\\d{1,2}:\\d{2}(?::\\d{2})?(?:\\.\\d+)?(?:\\s*[AP]M)?(?:Z|[+-]\\d\\d:?\\d\\d)?)?',
    N1 = new RegExp('^(?:\\d{1,2}:\\d{2}(?::\\d{2})?\\s+)?(\\d{4})[/.-](\\d{1,2})[/.-](\\d{1,2})' + GIO),
    N2 = new RegExp('^(?:\\d{1,2}:\\d{2}(?::\\d{2})?\\s+)?(\\d{1,2})[/.-](\\d{1,2})[/.-](\\d{4}|\\d{2})(?!\\d)' + GIO),
    N3 = new RegExp('^(\\d{1,2})[ /.-]?([A-Za-z]{3})[a-z]*[ /.,-]*(\\d{4}|\\d{2})(?!\\d)' + GIO),
    N4 = /^(20\d\d)(0[1-9]|1[0-2])([0-2]\d|3[01])(?:\d{6})?$/,
    N5 = /^(\d{1,2})[/.-](\d{1,2})(?=\s|$)/;
  /** đầu ô là ngày: { a, b, y, k: kiểu, con: chữ còn lại }, không phải thì null. a, b là hai số đầu khi chưa rõ ngày hay tháng trước */
  const docNgay = s => {
    s = String(s).trim();
    let m;
    if ((m = N1.exec(s))) return { a: +m[3], b: +m[2], y: +m[1], k: 'ymd', con: s.slice(m[0].length).trim() };
    if ((m = N2.exec(s))) return { a: +m[1], b: +m[2], y: +m[3] < 100 ? 2000 + +m[3] : +m[3], k: 'dmy', con: s.slice(m[0].length).trim() };
    if ((m = N3.exec(s)) && THANG[m[2].toLowerCase()])
      return { a: +m[1], b: THANG[m[2].toLowerCase()], y: +m[3] < 100 ? 2000 + +m[3] : +m[3], k: 'chu', con: s.slice(m[0].length).trim() };
    if ((m = N4.exec(s))) return { a: +m[3], b: +m[2], y: +m[1], k: 'lien', con: '' };
    if ((m = N5.exec(s))) return { a: +m[1], b: +m[2], y: 0, k: 'dm', con: s.slice(m[0].length).trim() };
    return null;
  };
  const dungNgay = (x, mdy, nam) => {
    const [d, m] = mdy && x.k === 'dmy' ? [x.b, x.a] : [x.a, x.b],
      y = x.y || nam;
    if (!y || y < 1990 || y > 2100 || m < 1 || m > 12 || d < 1 || d > new Date(Date.UTC(y, m, 0)).getUTCDate()) return '';
    return y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  };
  /** ô tiền: số có dấu (âm: trừ, ngoặc, DR), không phải tiền thì null. chat: chỉ nhận ô có dạng tiền rõ ràng */
  const docTien = (v, chat) => {
    if (typeof v === 'number') return isFinite(v) ? v : null;
    let s = String(v == null ? '' : v)
      .replace(/[\u00a0\u202f]/g, ' ')
      .trim()
      .replace(/^'/, '');
    if (!s) return null;
    if (/^[-–—]+$/.test(s)) return 0;
    let am = false;
    const m = /\s*\b(DR|CR|D|C|N|NO|CO)\.?$/i.exec(s);
    if (m && /\d/.test(s.slice(0, m.index).slice(-1))) {
      am = /^(D|N)/i.test(m[1]);
      s = s.slice(0, m.index);
    }
    s = s.replace(/(VND|VNĐ|USD|EUR|JPY|đồng|đ|₫|\$)/gi, '').trim();
    if (/^\(.*\)$/.test(s)) {
      am = true;
      s = s.slice(1, -1);
    }
    if (/^[-–−]|[-–−]$/.test(s)) am = true;
    s = s.replace(/^[+\-–−]\s*|\s*[+\-–−]$/g, '').trim();
    if (/^\d{1,3}( \d{3})+([.,]\d{1,2})?$/.test(s)) s = s.replace(/ /g, '');
    s = s.replace(/'/g, '');
    if (!/^(\d{1,3}([.,]\d{3})+([.,]\d{1,4})?|\d+([.,]\d{1,4})?|[.,]\d{1,2})$/.test(s)) return null;
    if (chat && /^\d{1,3}$|^\d{9,}$|^0\d/.test(s)) return s === '0' ? 0 : null;
    if (/^\d{1,3}([.,]\d{3})+$/.test(s)) s = s.replace(/[.,]/g, '');
    else {
      const p = Math.max(s.lastIndexOf('.'), s.lastIndexOf(','));
      if (p >= 0) s = s.slice(0, p).replace(/[.,]/g, '') + '.' + s.slice(p + 1);
    }
    return am ? -s : +s;
  };
  SK.docTien = docTien;
  SK.docNgay = s => {
    const x = docNgay(s);
    return x ? dungNgay(x) : '';
  };
  const chu = v =>
    v == null
      ? ''
      : String(v)
          .replace(/[\s\u00a0]+/g, ' ')
          .replace(/^'/, '')
          .trim();

  /* ================= 3. MẪU ================= */
  const M = (id, ten, nh, kieu, cot) => ({ id, ten, nh, kieu, cot: cot.split('|').map(x => x.trim()) });
  /** kieu: 2 hai cột tiền ra, tiền vào · 1 một cột có dấu · dc một cột kèm Nợ/Có · cty Nợ là tiền vào · khong không có tiêu đề */
  SK.MAU = [
    M('vcb', 'Vietcombank', 'Vietcombank', '2', 'Ngày giao dịch|Số tham chiếu|Số tiền ghi nợ|Số tiền ghi có|Mô tả'),
    M('vcb2', 'Vietcombank, có số dư', 'Vietcombank', '2', 'Ngày giao dịch|Số CT|Số tiền ghi nợ|Số tiền ghi có|Số dư|Nội dung chi tiết'),
    M(
      'ctg',
      'VietinBank',
      'VietinBank',
      '2',
      'STT|Ngày giao dịch|Mô tả giao dịch|Nợ|Có|Số dư tài khoản|Mã giao dịch|Tên tài khoản đối ứng',
    ),
    M('bidv', 'BIDV, hai cột', 'BIDV', '2', 'Ngày hiệu lực|Ngày giao dịch|Số bút toán|Ghi nợ|Ghi có|Số dư|Mô tả'),
    M('bidv1', 'BIDV, một cột có dấu', 'BIDV', '1', 'Ngày giao dịch|Số tiền|Số dư|Mô tả'),
    M('agb', 'Agribank, một cột có dấu', 'Agribank', '1', 'No.|Ngày giao dịch|Số tiền giao dịch|Số dư sau giao dịch|Nội dung'),
    M('agb2', 'Agribank, hai cột', 'Agribank', '2', 'Ngày giao dịch|Số tiền rút ra|Số tiền gửi vào|Số dư|Nội dung'),
    M('tcb', 'Techcombank', 'Techcombank', '2', 'Ngày giao dịch|Đối tác|Diễn giải|Số bút toán|Nợ TKTT|Có TKTT|Số dư'),
    M('mb', 'MB Bank', 'MB Bank', '2', 'Ngày bút toán|Ngày giao dịch|Số bút toán|Phát sinh nợ|Phát sinh có|Số dư khả dụng|Nội dung'),
    M('acb', 'ACB', 'ACB', '2', 'Ngày hiệu lực|Ngày giao dịch|Số GD|Nội dung giao dịch|Rút ra|Gửi vào|Số dư'),
    M('vpb', 'VPBank', 'VPBank', '2', 'Ngày giao dịch|Ngày hiệu lực|Nội dung|Ghi nợ|Ghi có|Số dư'),
    M('tpb', 'TPBank', 'TPBank', '2', 'Thời gian|Số bút toán|Nội dung|Ghi nợ|Ghi có|Số dư'),
    M('stb', 'Sacombank', 'Sacombank', '2', 'Ngày giao dịch|Ngày hiệu lực|Diễn giải|Phát sinh nợ|Phát sinh có|Số dư'),
    M('ocb', 'OCB', 'OCB', '2', 'Ngày giao dịch|Nội dung|PS giảm (Nợ)|PS tăng (Có)|Số dư'),
    M('hdb', 'HDBank', 'HDBank', '2', 'Ngày giao dịch|Diễn giải|Ghi nợ|Ghi có|Số dư'),
    M('nn', 'Ngân hàng nước ngoài, tiếng Anh', '', '2', 'Date|Description|Withdrawal|Deposit|Balance'),
  ];
  SK.DANG = [
    ['d2', 'Hai cột: Nợ là tiền ra, Có là tiền vào', '2'],
    ['dcty', 'Hai cột, sổ của công ty: Nợ là tiền vào', 'cty'],
    ['d1', 'Một cột số tiền có dấu + −', '1'],
    ['ddc', 'Một cột số tiền, kèm cột Nợ/Có hoặc D/C', 'dc'],
    ['dk', 'Không có dòng tiêu đề', 'khong'],
  ];
  /** nội dung kèm tên bên đối ứng khi ngân hàng để ở cột riêng */
  const dayDu = t => {
    const a = t.dg || '',
      b = t.dt || '';
    return !b || nz(a).includes(nz(b)) ? a : a ? a + ' – ' + b : b;
  };
  const kieuCua = m => (SK.MAU.find(x => x.id === m) || {}).kieu || (SK.DANG.find(x => x[0] === m) || [])[2] || '';
  SK.NH = KT.imp.BANKS.concat([
    ['Shinhan Bank', /shinhan/],
    ['Woori Bank', /woori/],
    ['HSBC', /\bhsbc\b/],
    ['Standard Chartered', /standard chartered/],
    ['UOB', /\buob\b|united overseas/],
    ['ABBANK', /abbank|\ban binh\b/],
    ['Nam A Bank', /nam a bank|ngan hang( tmcp)? nam a/],
    ['Bac A Bank', /bac a bank|ngan hang( tmcp)? bac a/],
    ['PVcomBank', /pvcombank|dai chung/],
    ['Kienlongbank', /kien ?long/],
    ['NCB', /\bncb\b|quoc dan/],
    ['SCB', /\bscb\b/],
    ['VietABank', /viet ?a bank|ngan hang( tmcp)? viet a/],
    ['VietBank', /vietbank|viet nam thuong tin/],
    ['BaoViet Bank', /baoviet|bao viet/],
    ['Saigonbank', /saigonbank|sai gon cong thuong/],
    ['PGBank', /pgbank|thinh vuong va phat trien/],
    ['BVBank', /bvbank|ban viet/],
    ['Co-opBank', /co ?opbank|ngan hang hop tac xa/],
    ['Public Bank', /public bank/],
    ['CIMB', /\bcimb\b/],
    ['Indovina Bank', /indovina/],
  ]);
  /** chữ ký bố cục: tên các cột theo thứ tự, để lần sau gặp lại thì dùng mẫu đã lưu */
  const chuKy = q => 'SK:' + (q.dau >= 0 ? q.nhan.map(x => nz(x)).join('|') : 'khong|' + q.vai.length);

  /* ================= 4. TÌM DÒNG TIÊU ĐỀ ================= */
  const laSo = v => docTien(v, true) != null,
    laNgay = v => typeof v !== 'number' && !!docNgay(v);
  /** ghép tối đa ba dòng thành tên cột; ô gộp ngang ở dòng trên (Phát sinh | Nợ, Có) được trải ra các cột con */
  const ghepNhan = (R, gop, i, k, w) => {
    const ls = Array.from({ length: k }, (_, j) => Array.from({ length: w }, (_, c) => chu((R[i + j] || [])[c])));
    for (let j = 0; j + 1 < k; j++) {
      const l = ls[j],
        d = ls[j + 1];
      gop
        .filter(g => g[0] <= i + j && g[2] >= i + j && g[3] > g[1] && l[g[1]])
        .forEach(g => {
          for (let c = g[1] + 1; c <= g[3] && c < w; c++) if (!l[c] && d[c]) l[c] = l[g[1]];
        });
      for (let c = 1; c < w; c++)
        if (!l[c] && d[c] && l[c - 1] && d[c - 1] && /^(nợ|có|no|co|debit|credit|vào|ra|thu|chi|tăng|giảm)\b/i.test(d[c])) l[c] = l[c - 1];
    }
    return Array.from({ length: w }, (_, c) =>
      ls
        .map(l => l[c])
        .filter(Boolean)
        .filter((x, j, a) => a.indexOf(x) === j)
        .join(' / '),
    );
  };
  const nhanVai = (nhan, coTien) => {
    const v = nhan.map(SK.vai),
      n = nhan.map(nz);
    // tiêu đề không dấu “No”, “Co” đi thành cặp
    if (
      !v.includes('out') &&
      !v.includes('in') &&
      n.includes('no') &&
      n.includes('co') &&
      (!coTien || (coTien(n.indexOf('no')) && coTien(n.indexOf('co'))))
    ) {
      v[n.indexOf('no')] = 'out';
      v[n.indexOf('co')] = 'in';
    }
    return v;
  };
  const DUNG = ['ng', 'in', 'out', 'amt', 'bal', 'dg', 'ref', 'dt'];
  const timTieuDe = (R, gop, w) => {
    let tot = null;
    const cuoi = Math.min(R.length, 120);
    for (let i = 0; i < cuoi; i++) {
      const o = (R[i] || []).filter(x => chu(x));
      if (o.length < 2) continue;
      for (let k = 1; k <= 3 && i + k <= R.length; k++) {
        const l = R[i + k - 1] || [],
          co = l.filter(x => chu(x));
        if (!co.length || co.some(x => laSo(x) || laNgay(x) || chu(x).length > 90)) break;
        const nhan = ghepNhan(R, gop, i, k, w),
          v = nhanVai(nhan),
          s = new Set(v.filter(x => DUNG.includes(x)));
        if (!(s.has('ng') || s.has('dg')) || !(s.has('in') || s.has('out') || s.has('amt'))) continue;
        const d =
          s.size * 10 +
          (s.has('ng') ? 8 : 0) +
          (s.has('in') && s.has('out') ? 6 : 0) -
          v.filter(x => x === '' || x === 'bo?').length -
          i * 0.05;
        // dòng thêm chỉ nhận khi nó cũng là tên cột (tiếng Anh, hoặc Nợ, Có nằm dưới Phát sinh)
        const them = k === 1 || co.filter(x => SK.vai(x) && SK.vai(x) !== 'bo?').length >= Math.max(1, co.length * 0.5);
        if (!them) break;
        if (!tot || d > tot.d + 0.01 || (tot.i === i && d >= tot.d - 0.5 && k > tot.k)) tot = { d, i, k, nhan, v };
      }
    }
    return tot;
  };

  /* ================= 5. ĐỌC THEO MỘT CÁCH ================= */
  const CHAN =
      /^(tran trong|xin cam on|ghi chu|luu y|note|nguoi lap|lap bieu|ke toan|kiem soat|giao dich vien|giam doc|trang \d|page \d|so trang|chu ky|dai dien|hotline|website|day la|chung tu nay|this is|please|ngay in|print|khach hang$|nguoi in|tong so (giao dich|gd|mon|but toan))/,
    TONG = t =>
      KT.imp.isTotal(t) ||
      /^(mang sang|cong mang sang|so mang sang|chuyen trang|doanh so|phat sinh trong ky|tong doanh so|tong no|tong co|total|sub ?total|so du|du (dau|cuoi)|balance (b f|c f|brought|carried)|brought forward|carried forward)( |$)/.test(
        nz(t),
      );
  const DAUKY =
      /(so du dau( ky| ngay| kỳ)?|du dau( ky)?|so du truoc|opening balance|beginning balance|balance b f|brought forward|so du ky truoc|start balance)/,
    CUOIKY = /(so du cuoi( ky| ngay)?|du cuoi( ky)?|closing balance|ending balance|balance c f|end balance|so du hien tai)/;
  const lamDoc = (R, q) => {
    const v = q.vai,
      cot = r => v.map((x, c) => (x === r ? c : -1)).filter(c => c >= 0),
      cN = cot('ng'),
      cI = cot('in'),
      cO = cot('out'),
      cA = cot('amt'),
      cB = cot('bal'),
      cS = cot('sgn'),
      cF = cot('fee'),
      cD = cot('dg'),
      cR = cot('ref'),
      cT = cot('dt'),
      tien = (r, cs) => {
        for (const c of cs) {
          const x = docTien(r[c]);
          if (x != null && x !== 0) return x;
        }
        for (const c of cs) if (docTien(r[c]) != null) return 0;
        return null;
      },
      lay = (r, cs) =>
        cs
          .map(c => chu(r[c]))
          .filter(Boolean)
          .join(' ');
    const gd = [],
      bo = [],
      tong = [];
    let cho = null,
      trong = 0;
    // cột một số tiền có số âm ở bất kỳ dòng nào thì số dương chắc chắn là tiền vào
    const coAm = cA.length && R.some((r, i) => i > q.het && r && tien(r, cA) < 0);
    // cột tiền ra có nơi in số âm: đa số âm là quy ước, số trái dấu là bút toán đảo
    const dau = cs => {
      let a = 0,
        b = 0;
      R.forEach((r, i) => {
        if (i <= q.het) return;
        const x = tien(r || [], cs);
        x < 0 ? a++ : x > 0 && b++;
      });
      return a > b ? -1 : 1;
    };
    const dO = dau(cO),
      dI = dau(cI);
    for (let i = q.het + 1; i < R.length; i++) {
      const r = R[i] || [];
      if (!r.some(x => chu(x))) {
        trong++;
        continue;
      }
      let ng = '',
        nx = null;
      for (const c of cN) {
        const o = r[c];
        if (typeof o === 'number') ng = o > 36525 && o < 73051 ? SK.docNgay(KT.xc.chuNgay(o)) : '';
        else {
          const x = docNgay(chu(o));
          if (x) {
            ng = dungNgay(x, q.mdy, q.nam);
            nx = x;
          }
        }
        if (ng) break;
      }
      const vI = tien(r, cI),
        vO = tien(r, cO),
        vA = tien(r, cA),
        du = tien(r, cB),
        ts = r.map(chu).filter(Boolean),
        dauDong = ts.filter(x => !laSo(x) && !laNgay(x))[0] || '',
        dg = lay(r, cD),
        coTien = !!(vI || vO || vA);
      // dòng cộng, dòng số dư: nhận theo chữ đầu dòng hoặc nội dung
      if (TONG(dg || dauDong) || (!ng && TONG(dauDong))) {
        bo.push({ r: i, t: ts.join(' ').slice(0, 120) });
        if (coTien && !DAUKY.test(nz(dauDong)) && !CUOIKY.test(nz(dauDong)) && !/mang sang|chuyen trang/.test(nz(dauDong)))
          tong.push({ r: i, vao: vI, ra: vO });
        cho = null;
        continue;
      }
      // tiêu đề lặp lại ở trang sau
      if (q.dau >= 0 && !coTien && ts.filter(x => SK.vai(x) && !/^bo/.test(SK.vai(x))).length >= 3) continue;
      let sg = 0;
      if (cS.length) {
        const g = nz(lay(r, cS)),
          k = lay(r, cS);
        sg =
          /^(dr|d|debit|no|ghi no|n|chi|rut|tien ra|ra|giam|out|chuyen di)( |$)/.test(g) || /^[-–−]$/.test(k)
            ? -1
            : /^(cr|c|credit|co|ghi co|thu|gui|nop|tien vao|vao|tang|in|chuyen den)( |$)/.test(g) || k === '+'
              ? 1
              : 0;
      }
      let vao = 0,
        ra = 0,
        doan = false;
      if (cI.length || cO.length) {
        const a = (vI || 0) * dI,
          b = (vO || 0) * dO;
        a >= 0 ? (vao += a) : (ra -= a);
        b >= 0 ? (ra += b) : (vao -= b);
      } else if (vA) {
        if (sg) sg > 0 ? (vao = Math.abs(vA)) : (ra = Math.abs(vA));
        else if (vA < 0) ra = -vA;
        else {
          vao = vA;
          doan = !coAm;
        }
      }
      if (q.dao) [vao, ra] = [ra, vao];
      const phi = cF.reduce((s, c) => s + Math.abs(docTien(r[c]) || 0), 0),
        con = [nx && nx.con, lay(r, cR)].filter(Boolean).join(' '),
        moi = () => ({ r: i, ng, dg, ref: con, dt: lay(r, cT), vao, ra, phi, du, doan });
      if (coTien && ng) {
        gd.push(moi());
        cho = null;
      } else if (coTien && cho) {
        // ngày ở dòng trên, tiền ở dòng dưới
        const t = moi();
        t.ng = cho.ng;
        t.dg = [cho.dg, t.dg].filter(Boolean).join(' ');
        t.ref = [cho.ref, t.ref].filter(Boolean).join(' ');
        gd.push(t);
        cho = null;
      } else if (coTien && gd.length && (dg || du != null) && !CHAN.test(nz(dauDong))) {
        // ngày chỉ ghi một lần cho nhiều giao dịch trong ngày
        const t = moi();
        t.ng = gd[gd.length - 1].ng;
        t.theo = 1;
        gd.push(t);
      } else if (ng && !coTien) {
        if (cho) bo.push({ r: cho.r, t: cho.t });
        cho = { r: i, ng, dg, ref: con, t: ts.join(' ').slice(0, 120) };
      } else if (
        !coTien &&
        !ng &&
        gd.length &&
        !trong &&
        !CHAN.test(nz(ts[0])) &&
        !DAUKY.test(nz(ts.join(' '))) &&
        !CUOIKY.test(nz(ts.join(' ')))
      ) {
        // nội dung xuống dòng
        const g = cho || gd[gd.length - 1],
          c = (cD.length ? lay(r, cD) : '') || (ts.length <= 2 && !lay(r, cR.concat(cT)) ? ts.join(' ') : ''),
          c2 = lay(r, cR),
          c3 = lay(r, cT);
        if (c) g.dg = (g.dg ? g.dg + ' ' : '') + c;
        if (c2) g.ref = (g.ref ? g.ref + ' ' : '') + c2;
        if (c3) g.dt = (g.dt ? g.dt + ' ' : '') + c3;
      } else if (coTien) bo.push({ r: i, t: ts.join(' ').slice(0, 120) });
      trong = 0;
    }
    if (cho) bo.push({ r: cho.r, t: cho.t });
    return { gd, bo, tong };
  };
  /** kiểm chuỗi số dư: số dư sau = số dư trước + vào − ra, theo cả hai chiều sắp xếp */
  const kiemDu = gd => {
    const c = gd.filter(t => t.du != null),
      ket = (lat, phi) => {
        const a = lat ? c.slice().reverse() : c,
          sai = [];
        let n = 0;
        for (let i = 1; i < a.length; i++) {
          n++;
          if (Math.abs(a[i].du - a[i - 1].du - a[i].vao + a[i].ra + (phi ? a[i].phi : 0)) >= 1) sai.push(a[i]);
        }
        return { lat, phi, n, dung: n - sai.length, sai };
      },
      phi = c.some(t => t.phi),
      ks = [ket(false, false), ket(true, false)].concat(phi ? [ket(false, true), ket(true, true)] : []);
    return ks.reduce((p, q) => (q.dung > p.dung ? q : p));
  };
  /** một cột tiền không dấu: chiều lấy theo số dư tăng hay giảm */
  const chieuTheoDu = gd => {
    if (!gd.some(t => t.doan) || gd.filter(t => t.du != null).length < 2) return 0;
    let tot = null;
    for (const lat of [false, true]) {
      const a = lat ? gd.slice().reverse() : gd,
        kq = new Map();
      let n = 0;
      for (let i = 1; i < a.length; i++) {
        const st = a[i].vao || a[i].ra,
          d = a[i].du - a[i - 1].du;
        if (Math.abs(Math.abs(d) - st) < 1) {
          kq.set(a[i], d > 0 ? 1 : -1);
          n++;
        }
      }
      if (!tot || n > tot.n) tot = { n, kq };
    }
    if (tot.n < (gd.length - 1) * 0.6) return 0;
    // giao dịch đầu tiên không có số dư trước nó: đoán theo nội dung
    gd.forEach(t => {
      const g = !tot.kq.has(t) && t.doan && KT.imp.dirGuess('', t.dg);
      if (g) [t.vao, t.ra] = g.dir === 'in' ? [t.vao || t.ra, 0] : [0, t.vao || t.ra];
    });
    tot.kq.forEach((s, t) => {
      const st = t.vao || t.ra;
      t.vao = s > 0 ? st : 0;
      t.ra = s < 0 ? st : 0;
      t.doan = false;
    });
    return tot.n;
  };

  /* ================= 6. HIỂU CẢ TRANG TÍNH ================= */
  SK.hieu = (sheet, cfg) => {
    cfg = cfg || {};
    const R = sheet.rows.map(r => r || []),
      gop = sheet.gop || [],
      w = Math.min(60, Math.max(1, ...R.map(r => r.length))),
      luu = /^luu:/.test(cfg.mau || '') ? ((KT.S || {}).impTpl || []).find(x => x.sk && x.name === cfg.mau.slice(4)) : null,
      kieu = luu ? luu.kieu || '' : kieuCua(cfg.mau);
    const het = R.length;
    // a. tiêu đề
    let td = null;
    if (kieu !== 'khong' && cfg.dau !== -1) {
      if (cfg.dau != null) {
        const i = cfg.dau;
        let k = 1;
        while (
          k < 3 &&
          (R[i + k] || []).some(x => chu(x)) &&
          !(R[i + k] || []).some(x => laSo(x) || laNgay(x)) &&
          (R[i + k] || []).filter(x => SK.vai(x) && SK.vai(x) !== 'bo?').length >= 2
        )
          k++;
        const nhan = ghepNhan(R, gop, i, k, w);
        td = { i, k, nhan, v: nhanVai(nhan) };
      } else td = timTieuDe(R, gop, w);
    }
    const dau = td ? td.i : -1,
      cuoiTD = td ? td.i + td.k - 1 : -1,
      than = R.slice(cuoiTD + 1),
      nhan = td ? td.nhan : Array(w).fill(''),
      dem = (c, f) => than.reduce((n, r) => n + (chu(r[c]) && f(r[c]) ? 1 : 0), 0),
      nNgay = Array.from({ length: w }, (_, c) => dem(c, laNgay)),
      nTien = Array.from({ length: w }, (_, c) => dem(c, v => docTien(v) != null)),
      nChu = Array.from({ length: w }, (_, c) => dem(c, v => !laSo(v) && !laNgay(v) && /[a-zà-ỹ]/i.test(chu(v)))),
      TIEN = ['in', 'out', 'amt', 'bal', 'fee'];
    // b. gắn cột dữ liệu với tên cột; dữ liệu lệch sang cột không tên bên cạnh (ô gộp) thì nối về cột có tên
    let vai = Array(w).fill('');
    if (td) {
      vai = td.v.map(x => (x === 'bo' || x === 'bo?' ? '' : x));
      const hopVai = (c, r) => (TIEN.includes(r) ? nTien[c] : r === 'ng' ? nNgay[c] : nChu[c] + nTien[c]);
      for (let c = 0; c < w; c++) {
        if (nhan[c] || !(nTien[c] || nNgay[c] || nChu[c])) continue;
        const g = gop.find(m => m[0] <= cuoiTD && m[2] >= dau && m[1] <= c && m[3] >= c);
        let t = c - 1,
          p = c + 1;
        while (t >= 0 && !nhan[t]) t--;
        while (p < w && !nhan[p]) p++;
        const ung = (g && nhan[g[1]] ? [g[1]] : []).concat(t >= 0 ? [t] : [], p < w ? [p] : []).filter(x => vai[x] && hopVai(c, vai[x]));
        // ưu tiên cột có tên mà chính nó không có dữ liệu đúng loại
        const x = ung.find(y => !hopVai(y, vai[y])) != null ? ung.find(y => !hopVai(y, vai[y])) : ung[0];
        if (x != null && (!TIEN.includes(vai[x]) || nTien[c]) && (vai[x] !== 'ng' || nNgay[c])) vai[c] = vai[x];
      }
      // nhiều cột ngày: lấy ngày giao dịch, không lấy ngày hiệu lực
      const ns = vai.map((x, c) => (x === 'ng' && nNgay[c] ? c : -1)).filter(c => c >= 0);
      if (ns.length > 1) {
        const diem = c =>
            /(hieu luc|value|effective)/.test(nz(nhan[c]))
              ? 0
              : /(giao dich|transaction|gd|tnx|posting|but toan|hach toan)/.test(nz(nhan[c]))
                ? 2
                : 1,
          x = ns.slice().sort((p, q) => diem(q) - diem(p) || p - q)[0];
        ns.forEach(c => c !== x && nhan[c] && (vai[c] = ''));
      }
      // hai cột cùng vai trò, cùng có tên: số dư lấy cột “sau”, cột tiền lấy cột có dữ liệu đứng trước
      ['bal', 'in', 'out', 'amt'].forEach(r => {
        const cs = vai.map((x, c) => (x === r && nhan[c] ? c : -1)).filter(c => c >= 0);
        if (cs.length < 2) return;
        const diem = c =>
            (nTien[c] ? 4 : 0) +
            (r === 'bal'
              ? /(cuoi|sau|closing|after|running|ending)/.test(nz(nhan[c]))
                ? 2
                : /(dau|truoc|opening|before)/.test(nz(nhan[c]))
                  ? 0
                  : 1
              : 0),
          x = cs.slice().sort((p, q) => diem(q) - diem(p) || p - q)[0];
        cs.forEach(c => c !== x && (vai[c] = ''));
      });
      if (vai.includes('sgn')) {
        // cột “loại giao dịch” chỉ dùng khi bên dưới đúng là Nợ/Có
        vai = vai.map((x, c) => {
          if (x !== 'sgn') return x;
          const a = than.map(r => nz(r[c]) || chu(r[c])).filter(Boolean);
          return a.length && a.filter(t => /^(dr|cr|d|c|debit|credit|no|co|ghi no|ghi co|n|thu|chi|\+|-)$/.test(t)).length >= a.length * 0.6
            ? 'sgn'
            : nTien[c] >= a.length * 0.6 && a.length
              ? 'amt'
              : '';
        });
      }
      if (vai.includes('in') || vai.includes('out')) vai = vai.map(x => (x === 'amt' ? '' : x));
      if (!vai.includes('dg')) {
        const c = nhan
          .map((_, i) => i)
          .filter(i => !vai[i] && nChu[i])
          .sort((p, q) => nChu[q] - nChu[p])[0];
        if (c != null) vai[c] = 'dg';
      }
    }
    // c. ngày trước hay tháng trước, năm thiếu lấy ở kỳ sao kê
    const gd1 = R.findIndex(r => r.some(laNgay) && r.some(x => laSo(x) && docTien(x))),
      truoc = R.slice(0, dau >= 0 ? dau : Math.min(15, gd1 < 0 ? het : gd1)),
      chuTren = truoc.map(r => r.map(chu).filter(Boolean).join(' ')).join(' \n '),
      kyM = /(?:từ|from|ky|kỳ|period)[^\d\n]{0,25}(\d{1,4}[/.-]\d{1,2}[/.-]\d{2,4})[^\d]{1,40}(\d{1,4}[/.-]\d{1,2}[/.-]\d{2,4})/i.exec(
        chuTren,
      ),
      kyNgay = kyM ? [SK.docNgay(kyM[1]), SK.docNgay(kyM[2])] : ['', ''],
      nam = +(kyNgay[1] || '').slice(0, 4) || +(/20\d\d/.exec(chuTren) || [0])[0] || 0;
    const laMdy = cs => {
      let a = 0,
        b = 0;
      const ds = [];
      than.forEach(r =>
        cs.forEach(c => {
          const x = typeof r[c] === 'number' ? null : docNgay(chu(r[c]));
          if (!x || x.k !== 'dmy') return;
          if (x.a > 12) a++;
          if (x.b > 12) b++;
          ds.push(x);
        }),
      );
      if (b && !a) return true;
      if (a || !ds.length || !kyNgay[0] || !kyNgay[1]) return false;
      const trong = m => ds.filter(x => (d => d >= kyNgay[0] && d <= kyNgay[1])(dungNgay(x, m, nam))).length;
      return trong(true) > trong(false);
    };
    // d. các cách đọc
    const cach = [];
    const thu = (v, t, them) => {
      const cs = v.map((x, c) => (x === 'ng' ? c : -1)).filter(c => c >= 0);
      if (!cs.length || !v.some(x => x === 'in' || x === 'out' || x === 'amt')) return null;
      const q = Object.assign({ vai: v, dau, het: cuoiTD, mdy: laMdy(cs), nam }, them),
        k = lamDoc(R, q);
      const theoDu = !v.includes('in') && !v.includes('out') ? chieuTheoDu(k.gd) : 0,
        lat = new Set(cfg.lat || []);
      k.gd.forEach(t => {
        if (!lat.has(t.r)) return;
        [t.vao, t.ra] = [t.ra, t.vao];
        t.doan = false;
      });
      const du = kiemDu(k.gd);
      const o = Object.assign(k, { q, t, k: du, theoDu, tl: du.n ? du.dung / du.n : 0 });
      cach.push(o);
      return o;
    };
    if (cfg.vai) thu(cfg.vai.slice(0, w).concat(Array(Math.max(0, w - cfg.vai.length)).fill('')), 'tay', { dao: !!cfg.dao });
    else {
      let v = luu ? luu.roles.slice(0, w).concat(Array(Math.max(0, w - luu.roles.length)).fill('')) : vai;
      if (kieu === '1' || kieu === 'dc') v = v.map(x => (x === 'in' || x === 'out' ? 'amt' : x));
      if (luu) thu(v, 'luu', { dao: !!luu.dao });
      else if (td) {
        thu(v, 'ten', { dao: kieu === 'cty' });
        const c0 = cach[0];
        if (!kieu && c0 && c0.k.n >= 2 && c0.tl < 0.6) thu(v, 'dao', { dao: true });
      }
      const tot = cach.reduce((m, x) => Math.max(m, x.gd.length ? x.tl : 0), 0);
      // tên cột không đủ hoặc số dư không khớp: tìm cột bằng chính phép tính số dư
      if (!luu && (!cach.length || !cach[0].gd.length || (cach[0].k.n >= 2 && tot < 0.6) || kieu === 'khong')) {
        const cN = nNgay.map((n, c) => [n, c]).sort((p, q) => q[0] - p[0] || p[1] - q[1])[0],
          so = nTien
            .map((n, c) => c)
            .filter(
              c =>
                c !== cN[1] &&
                than.filter(r => chu(r[c]) && (typeof r[c] === 'number' || docTien(r[c]) != null) && docNgay(chu(r[cN[1]]))).length >= 1 &&
                nTien[c] >= nChu[c],
            );
        if (cN[0] >= 1 && so.length && so.length <= 9) {
          const A = than.map(r =>
              Array.from({ length: w }, (_, c) =>
                c === cN[1]
                  ? (x => (x ? dungNgay(x, laMdy([c]), nam) : ''))(docNgay(chu(r[c])))
                  : chu(docTien(r[c]) == null ? r[c] : docTien(r[c])),
              ),
            ),
            s = KT.imp.solveMoney(A.slice(0, 400), so, cN[1]);
          const v2 = Array(w).fill('');
          v2[cN[1]] = 'ng';
          const c = nChu
            .map((n, i) => [than.reduce((t, r) => t + (laNgay(r[i]) || laSo(r[i]) ? 0 : chu(r[i]).length), 0), i])
            .filter(x => x[1] !== cN[1] && !(s && [s.B, s.I, s.O, s.A].includes(x[1])))
            .sort((p, q) => q[0] - p[0])[0];
          if (c && c[0]) v2[c[1]] = 'dg';
          if (s) {
            v2[s.B] = 'bal';
            if (s.A != null) v2[s.A] = 'amt';
            else {
              v2[s.I] = 'in';
              v2[s.O] = 'out';
            }
            vai.forEach((x, i) => !v2[i] && (x === 'ref' || x === 'dt') && (v2[i] = x));
            thu(v2, 'du', {});
          } else if (!td && so.length <= 3) {
            // không tiêu đề, không số dư để dò: một cột là số tiền có dấu, hai cột là ra và vào
            const t = so.filter(x => !v2[x]);
            if (t.length === 1) v2[t[0]] = 'amt';
            else {
              v2[t[0]] = 'out';
              v2[t[1]] = 'in';
              if (t[2] != null) v2[t[2]] = 'bal';
            }
            thu(v2, 'doan', {});
          }
        }
      }
    }
    const diem = x =>
      (x.gd.length ? 1 : 0) + (x.k.n >= 1 ? x.tl * 4 * Math.min(1, x.k.n / 2) : 0) + (x.t === 'ten' || x.t === 'luu' ? 0.3 : 0);
    const X = cach.slice().sort((p, q) => diem(q) - diem(p))[0];
    // e. thông tin tài khoản, ngân hàng
    const cuoiChu = R.slice(-25)
        .filter((_, i, a) => !X || R.length - a.length + i > (X.gd.length ? X.gd[X.gd.length - 1].r : 0))
        .map(r => r.map(chu).filter(Boolean).join(' '))
        .join(' '),
      // bỏ dòng tên chủ tài khoản, vì tên công ty có thể trùng tên ngân hàng
      nTren = truoc
        .map(r => nz(r.map(chu).join(' ')))
        .filter(x => !/(chu tai khoan|ten tai khoan|khach hang|account name|customer|cong ty)/.test(x) || /ngan hang|\bbank/.test(x))
        .join(' '),
      nh = (SK.NH.find(([, re]) => re.test(nTren)) ||
        SK.NH.find(([, re]) => re.test(nz(sheet.ten || ''))) ||
        SK.NH.find(([, re]) => re.test(nz(cuoiChu))) || [''])[0],
      sM = /(?:số tài khoản|số tk|tài khoản số|stk|account\s*(?:no|number)?\.?|a\/c(?: no)?)[^\d\n]{0,40}(\d[\d .-]{4,24}\d)/i.exec(
        chuTren,
      ),
      stk = sM ? sM[1].replace(/\D/g, '') : '',
      tien =
        /\bUSD\b/.test(chuTren) && !/\bVN[DĐ]\b/i.test(chuTren)
          ? 'USD'
          : (/(?:loại tiền|tiền tệ|currency)[^A-Z\n]{0,30}\b(USD|EUR|JPY|CNY|KRW|GBP|AUD|SGD|THB|HKD)\b/i.exec(chuTren) || [
              ,
              'VND',
            ])[1].toUpperCase();
    const KQ = {
      dau,
      soDau: td ? td.k : 0,
      nhan,
      vai: X ? X.q.vai : cfg.vai ? Array.from({ length: w }, (_, c) => cfg.vai[c] || '') : vai,
      gd: [],
      bo: X ? X.bo : [],
      dauKy: null,
      cuoiKy: null,
      tu: '',
      den: '',
      nh,
      stk,
      tien,
      kyNgay,
      cach: X ? X.t : '',
      dao: X ? !!X.q.dao : false,
      kiem: [],
      tin: 'khong',
      rong: w,
    };
    KQ.sig = chuKy(KQ);
    const m0 = [...SK.MAU].map(m => {
      const n = KQ.nhan.map(nz).filter(Boolean),
        d = m.cot.filter(c =>
          n.some(x => x === nz(c) || x.includes(nz(c)) || (nz(c).length > 4 && x.split(' ').length > 1 && nz(c).includes(x))),
        ).length;
      return { m, d, tl: d / m.cot.length + (m.nh && m.nh === nh ? 0.5 : 0) };
    });
    const chon = m0.find(x => x.m.id === cfg.mau),
      tuNhan = m0.filter(x => (x.m.nh === nh || !x.m.nh) && x.tl >= 0.5).sort((p, q) => q.tl - p.tl)[0];
    KQ.mau = chon ? chon.m : tuNhan ? tuNhan.m : null;
    if (KQ.mau) {
      const x = chon || tuNhan;
      KQ.khop = [x.d, x.m.cot.length];
      const n = KQ.nhan.map(nz).filter(Boolean);
      KQ.thieu = x.m.cot.filter(
        c => !n.some(y => y === nz(c) || y.includes(nz(c)) || (nz(c).length > 4 && y.split(' ').length > 1 && nz(c).includes(y))),
      );
    }
    if (!X || !X.gd.length) {
      KQ.loi =
        !td && !X
          ? 'Không thấy dòng tiêu đề và không đủ cột ngày, số tiền để đọc.'
          : !KQ.vai.includes('ng')
            ? 'Chưa có cột Ngày.'
            : !KQ.vai.some(x => /^(in|out|amt)$/.test(x))
              ? 'Chưa có cột số tiền.'
              : 'Không dòng nào có đủ ngày và số tiền.';
      return KQ;
    }
    // f. sắp theo thời gian, đầu kỳ, cuối kỳ
    let gd = X.gd;
    const K = X.k,
      ngs = gd.map(t => t.ng),
      giam = ngs.length > 1 && ngs[0] > ngs[ngs.length - 1];
    if (K.n && K.dung ? K.lat && (K.dung > 0 || giam) : giam) gd = gd.slice().reverse();
    const tg = cfg.tyGia > 0 ? cfg.tyGia : 1;
    const tim = (re, cuoi) => {
      const ra = [];
      R.forEach((r, i) => {
        for (let c = 0; c < r.length; c++) {
          const s = chu(r[c]),
            m = re.exec(nz(s));
          if (!m || s.length > 160) continue;
          if (i === dau || (dau >= 0 && i > dau && i <= cuoiTD)) continue;
          // số ngay trong ô, sau nhãn
          const p = [...s.matchAll(/[+-]?\d[\d.,]*\d|\b0\b/g)].map(x => x[0]).filter(x => !/^\d{1,2}[.]\d{1,2}[.]\d{4}$/.test(x));
          const trongO =
            /[:=]/.test(s) || /\d[.,]\d{3}/.test(s)
              ? p.map(x => docTien(x)).filter(x => x != null && !(x > 1900 && x < 2100 && /ngay|\//.test(nz(s) + s)))[0]
              : null;
          if (trongO != null && /[.,]\d{3}|: *0\b|\d{5}/.test(s)) {
            ra.push({ i, v: trongO });
            break;
          }
          // số ở ô bên phải, dừng khi gặp nhãn khác
          let v = null;
          for (let k = c + 1; k < r.length; k++) {
            if (!chu(r[k])) continue;
            const x = docTien(r[k]);
            if (x != null) {
              v = x;
              if (dau < 0 || i < dau) break;
            } else if (!laNgay(r[k]) && (dau < 0 || i < dau) && /[a-z]{3}/i.test(nz(r[k])) && !/^(vnd|usd)$/i.test(nz(r[k]))) break;
          }
          if (v == null && (dau < 0 || i < dau)) for (let k = 1; k <= 2 && v == null; k++) v = docTien((R[i + k] || [])[c], true);
          if (v != null) {
            ra.push({ i, v });
            break;
          }
        }
      });
      return ra.length ? (cuoi ? ra[ra.length - 1] : ra[0]).v : null;
    };
    const iDau = tim(DAUKY, false),
      iCuoi = tim(CUOIKY, true),
      net = t => t.vao - t.ra - (K.phi ? t.phi : 0),
      coDu = gd.filter(t => t.du != null),
      cVN = x => (Math.abs(x) >= 1000 || Number.isInteger(x) ? KT.f(x, true) : String(x));
    // dòng đầu chưa rõ chiều: số dư đầu in trên sao kê cho biết
    gd.forEach(t => {
      if (!t.doan || t.du == null || iDau == null || t !== gd[0]) return;
      const st = t.vao + t.ra;
      if (Math.abs(iDau + st - t.du) < 1) [t.vao, t.ra, t.doan] = [st, 0, false];
      else if (Math.abs(iDau - st - t.du) < 1) [t.vao, t.ra, t.doan] = [0, st, false];
    });
    const sV = gd.reduce((s, t) => s + t.vao, 0),
      sR = gd.reduce((s, t) => s + t.ra + (K.phi ? t.phi : 0), 0);
    let dK = null,
      cK = null;
    if (coDu.length && (K.n === 0 || K.dung >= K.n * 0.6)) {
      const a = gd[0],
        z = gd[gd.length - 1];
      if (a.du != null) dK = a.du - net(a);
      if (z.du != null) cK = z.du;
    }
    if (dK == null) dK = iDau;
    if (cK == null) cK = iCuoi;
    if (dK == null && cK != null) dK = cK - sV + sR;
    else if (cK == null && dK != null) cK = dK + sV - sR;
    const kiem = KQ.kiem;
    if (K.n) kiem.push({ t: 'Số dư từng dòng', ok: K.dung === K.n, ct: K.dung + '/' + K.n + ' dòng khớp', nang: K.dung < K.n * 0.9 });
    if (iDau != null && iCuoi != null) {
      const l = iDau + sV - sR - iCuoi;
      kiem.push({
        t: 'Số dư đầu + vào − ra = số dư cuối',
        ok: Math.abs(l) < 1,
        ct: Math.abs(l) < 1 ? 'khớp ' + cVN(iCuoi) : 'lệch ' + cVN(l),
        nang: true,
      });
    } else if (iDau != null && coDu.length && gd[0].du != null)
      kiem.push({ t: 'Số dư đầu ghi trên sao kê', ok: Math.abs(iDau - (gd[0].du - net(gd[0]))) < 1, ct: cVN(iDau) });
    const tV = X.tong.find(t => t.vao && Math.abs(Math.abs(t.vao) - sV) < 1),
      tR = X.tong.find(t => t.ra && Math.abs(Math.abs(t.ra) - sR) < 1);
    if (X.tong.some(t => t.vao || t.ra) && (((tV || !sV) && (tR || !sR)) || !K.n || K.dung < K.n))
      kiem.push({
        t: 'Tổng vào, tổng ra ghi trên sao kê',
        ok: !!((tV || !sV) && (tR || !sR)),
        ct: tV && tR ? 'khớp' : 'không thấy dòng tổng nào bằng số đọc được',
      });
    if (kyNgay[0] && kyNgay[1]) {
      const n = gd.filter(t => t.ng < kyNgay[0] || t.ng > kyNgay[1]).length;
      if (n)
        kiem.push({
          t: 'Ngày trong kỳ sao kê',
          ok: false,
          ct: n + ' dòng ngoài kỳ ' + D.fmt(kyNgay[0]) + ' – ' + D.fmt(kyNgay[1]),
          nang: n > gd.length * 0.3,
        });
    }
    if (gd.some(t => t.doan))
      kiem.push({
        t: 'Chiều tiền',
        ok: false,
        ct: gd.filter(t => t.doan).length + ' dòng chưa chắc thu hay chi',
        nang: gd.filter(t => t.doan).length > 1,
      });
    const manh = kiem.filter(x => x.t !== 'Ngày trong kỳ sao kê' && x.t !== 'Chiều tiền');
    KQ.tin = kiem.some(x => !x.ok && x.nang)
      ? 'lech'
      : manh.some(x => x.ok)
        ? kiem.every(x => x.ok)
          ? 'chac'
          : 'xem'
        : manh.length
          ? 'lech'
          : 'chua';
    const sai = new Set(K.sai);
    gd.forEach(t => {
      const o = {
        r: t.r,
        ng: t.ng,
        dg: t.dg,
        ref: t.ref,
        dt: t.dt,
        vao: rnd(t.vao * tg),
        ra: rnd(t.ra * tg),
        du: t.du == null ? null : t.du,
        sai: sai.has(t) && K.dung > 0,
        doan: t.doan,
      };
      if (!o.vao && !o.ra) return;
      KQ.gd.push(o);
      if (K.phi && t.phi) KQ.gd.push(Object.assign({}, o, { dg: 'Phí giao dịch: ' + t.dg, vao: 0, ra: rnd(t.phi * tg), kemPhi: 1 }));
    });
    KQ.dauKy = dK == null ? null : rnd(dK * tg);
    KQ.cuoiKy = cK == null ? null : rnd(cK * tg);
    KQ.tu = KQ.gd.reduce((m, t) => (t.ng < m ? t.ng : m), KQ.gd[0].ng);
    KQ.den = KQ.gd.reduce((m, t) => (t.ng > m ? t.ng : m), KQ.gd[0].ng);
    KQ.vao = KQ.gd.reduce((s, t) => s + t.vao, 0);
    KQ.ra = KQ.gd.reduce((s, t) => s + t.ra, 0);
    return KQ;
  };
  /** đọc tự động: gặp bố cục đã lưu mẫu thì dùng mẫu đó. Trả { q, cfg } */
  SK.tuDoc = sheet => {
    const q = SK.hieu(sheet, {}),
      ds = ((KT.S || {}).impTpl || []).filter(x => x.sk);
    let m = ds.find(x => x.sig === q.sig && (q.dau >= 0 || !q.gd.length || q.tin !== 'chac')),
      dau = null;
    // tên cột lạ, phần mềm không tự thấy dòng tiêu đề: tìm đúng dòng đã nhớ
    if (!m && q.tin !== 'chac')
      for (let i = 0; i < Math.min(120, sheet.rows.length) && !m; i++) {
        const t = SK.dongTen(sheet.rows[i]);
        if (t && (m = ds.find(x => x.td === t))) dau = i;
      }
    if (!m) return { q, cfg: { mau: '' } };
    const cfg = { mau: 'luu:' + m.name };
    if (dau != null) cfg.dau = dau;
    return { q: SK.hieu(sheet, cfg), cfg };
  };
  /** các ô của một dòng, bỏ dấu, nối lại để so dòng tiêu đề */
  SK.dongTen = r => {
    const a = (r || []).map(x => nz(chu(x)));
    return a.filter(Boolean).length >= 2 ? a.join('|').replace(/\|+$/, '') : '';
  };
  /** trang tính đáng đọc nhất trong file: nhiều giao dịch nhất */
  SK.chonTrang = ds => {
    const a = ds.map((s, i) => [SK.tuDoc(s), i]);
    return a.sort((p, q) => q[0].q.gd.length - p[0].q.gd.length || p[1] - q[1])[0][1];
  };
  /** có phải sổ phụ không (khác danh sách thu chi, sổ quỹ, bảng định khoản) */
  SK.laSoPhu = q => {
    if (!q || !q.gd.length || q.dau < 0) return !!(q && q.gd.length > 2 && q.kiem.length && q.tin === 'chac');
    const n = nz(q.nhan.join(' '));
    return (
      !!q.nh ||
      /(ghi no|ghi co|debit|credit|withdraw|deposit|rut ra|gui vao|tham chieu|but toan)/.test(n) ||
      (/(^| )no( |$)/.test(n) && /(^| )co( |$)/.test(n) && q.vai.includes('bal'))
    );
  };
  /** kết quả → danh sách cho phần Làm sổ (cùng dạng KT.imp.build) */
  SK.danhSach = q =>
    q.gd.map(t => ({
      i: t.r,
      ng: t.ng,
      dg: [dayDu(t), t.ref ? '[' + t.ref + ']' : ''].filter(Boolean).join(' '),
      ct: '',
      st: t.vao || t.ra,
      dir: t.vao ? 'in' : 'out',
      dt: '',
      hd: '',
      du: '',
      use: true,
      dup: false,
    }));
  /** kết quả → bảng chuẩn, để dán vào phần Nhập từ sổ phụ, Excel */
  SK.bangChuan = q =>
    [['Ngày giao dịch', 'Số tham chiếu', 'Nội dung', 'Ghi nợ', 'Ghi có']]
      .concat(q.gd.map(t => [D.fmt(t.ng), t.ref, dayDu(t), t.ra || '', t.vao || '']))
      .map(r => r.map(x => String(x == null ? '' : x).replace(/[\t\r\n]+/g, ' ')).join('\t'))
      .join('\n');
  /** chữ dán → trang tính */
  SK.tuChu = txt => ({ name: 'Bảng dán', rows: KT.tep.tach(KT.imp.textStatement(txt) || txt), gop: [] });
})(typeof globalThis !== 'undefined' ? globalThis : window);
