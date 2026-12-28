// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== NHẬP TỪ BẢNG BẤT KỲ: sổ phụ ngân hàng, sổ quỹ tiền mặt, danh sách thu chi, bảng PS =====
   KT.imp.table(text)            tách văn bản dán thành bảng, tự tìm dòng tiêu đề và vai trò từng cột
   KT.imp.build(tbl, roles, opt) dựng danh sách bút toán thu/chi (mỗi dòng một chứng từ)
   KT.imp.suggest(e, opt)        gợi ý tài khoản đối ứng và đối tượng từ lịch sử, danh sách đối tượng, từ khóa
   Không ghi sổ; phần giao diện (phần 35) hiển thị để người dùng soát rồi mới ghi. */
(function (G) {
  'use strict';
  const KT = G.KT,
    D = KT.d;
  const imp = (KT.imp = {});
  /* bỏ dấu, viết thường. Cùng một câu được hỏi nhiều lần nên nhớ lại kết quả */
  const daBo = new Map(),
    nz = s => {
      s = String(s == null ? '' : s);
      let r = daBo.get(s);
      if (r === undefined) {
        r = s
          .toLowerCase()
          .normalize('NFD')
          .replace(/[̀-ͯ]/g, '')
          .replace(/đ/g, 'd')
          .replace(/[^a-z0-9 ]/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
        if (daBo.size > 60000) daBo.clear();
        daBo.set(s, r);
      }
      return r;
    };
  imp.norm = nz;

  /* vai trò cột: [mã, tên hiển thị, kiểm tra theo tiêu đề đã chuẩn hóa] */
  imp.ROLES = [
    ['', 'Bỏ qua'],
    ['ng', 'Ngày'],
    ['ct', 'Số chứng từ'],
    ['dg', 'Diễn giải'],
    ['in', 'Thu / tiền vào'],
    ['out', 'Chi / tiền ra'],
    ['amt', 'Số tiền (+ thu, − chi)'],
    ['sgn', 'Loại: DR/CR hoặc Nợ/Có'],
    ['dt', 'Đối tượng'],
    ['hd', 'Số hóa đơn'],
    ['du', 'TK đối ứng'],
    ['ref', 'Mã giao dịch (gộp vào diễn giải)'],
  ];
  const TEST = [
    ['bal', n => /(^| )(so du|ton quy|ton|balance|luy ke)( |$)/.test(n)],
    [
      'ng',
      n =>
        /^(ngay|date)( (gd|giao dich|chung tu|hach toan|ghi so|ct|hieu luc|thang|giao dich|ghi nhan|thuc hien|ghi no|ghi co))?$/.test(n) ||
        /^(transaction|posting|booking|trans|value|effective) date$/.test(n) ||
        /^ngay thang/.test(n) ||
        /^thoi gian( giao dich| gd| thuc hien)?$/.test(n) ||
        /^(txn date|trans time|date time)$/.test(n),
    ],
    ['hd', n => /(so (hoa don|hd)|invoice)/.test(n)],
    ['ct', n => /^(so )?(ct|chung tu|phieu|phieu thu chi|so phieu|but toan)$/.test(n) || /^so (ct|chung tu|phieu)/.test(n)],
    [
      'ref',
      n =>
        /(tham chieu|ma gd|ma giao dich|ref|reference|so giao dich|so gd|so but toan|ma but toan|trace|so ft|transaction no|txn no|seq)/.test(
          n,
        ),
    ],
    [
      'dg',
      n =>
        /(dien giai|noi dung|mo ta|description|narrative|details|noi dung gd|content|ly do|ghi chu|remark|transaction detail|chi tiet giao dich|payment detail)/.test(
          n,
        ),
    ],
    ['du', n => /(tk doi ung|tai khoan doi ung|tk co|tk no|tai khoan co|tai khoan no)$/.test(n) && !/ngan hang|nhan|so tai khoan/.test(n)],
    [
      'in',
      n =>
        /^(thu|tien thu|so tien thu|thu tien|ghi co|co|credit|tien vao|phat sinh co|so tien co|deposit|deposits|nhap|ps co|gui vao|tien gui vao|so tien gui vao|nop vao|tien nop vao|co tktt|credit amount|cr amount|so tien ghi co|tang|phat sinh tang|money in|in)$/.test(
          n,
        ),
    ],
    [
      'out',
      n =>
        /^(chi|tien chi|so tien chi|chi tien|ghi no|no|debit|tien ra|phat sinh no|so tien no|withdrawal|withdrawals|xuat|ps no|rut ra|tien rut ra|so tien rut ra|rut tien|no tktt|debit amount|dr amount|so tien ghi no|giam|phat sinh giam|money out|out)$/.test(
          n,
        ),
    ],
    ['amt', n => /^(so tien|st|gia tri|amount|so tien gd|so tien giao dich|so tien phat sinh)$/.test(n)],
    [
      'dt',
      n =>
        /(doi tuong|doi tac|khach hang|nha cung cap|ten kh|ten ncc|nguoi nop|nguoi nhan|ten tai khoan|counterparty|beneficiary|ben name|remitter|ten doi ung|nguoi chuyen|nguoi huong|ten nguoi|don vi thu huong|partner)/.test(
          n,
        ) && !/(ngan hang|bank|so tai khoan|account no|^nh | nh )/.test(n),
    ],
  ];
  const roleOf = h => {
    const raw = String(h == null ? '' : h);
    if (!nz(raw)) return '';
    // tiêu đề song ngữ / có đơn vị: "Số tiền ghi nợ/Debit", "Ghi có (VND)", "Nội dung giao dịch / Description" → thử từng phần
    const parts = [nz(raw)].concat(
      raw
        .split(/[\/()|]/)
        .map(nz)
        .filter(Boolean),
    );
    const cand = [];
    parts.forEach(p => {
      cand.push(p);
      const q = p
        .replace(/^so tien /, '')
        .replace(/ (vnd|vnđ|vnd|dong|d)$/, '')
        .trim();
      if (q && q !== p) cand.push(q);
    });
    for (const n of cand) for (const [r, f] of TEST) if (f(n)) return r;
    return '';
  };
  /* ngân hàng phổ biến: tên nhận ra trong phần đầu sổ phụ / sao kê */
  imp.BANKS = [
    ['Vietcombank', /(vietcombank|ngoai thuong|\bvcb\b)/],
    ['VietinBank', /(vietinbank|cong thuong viet nam|\bctg\b)/],
    ['BIDV', /(\bbidv\b|dau tu va phat trien)/],
    ['Agribank', /(agribank|nong nghiep va phat trien nong thon)/],
    ['Techcombank', /(techcombank|ky thuong viet nam|\btcb\b)/],
    ['MB Bank', /(mbbank|mb bank|\bmb\b|quan doi)/],
    ['ACB', /(\bacb\b|a chau)/],
    ['VPBank', /(vpbank|viet nam thinh vuong)/],
    ['TPBank', /(tpbank|tien phong)/],
    ['Sacombank', /(sacombank|sai gon thuong tin)/],
    ['VIB', /(\bvib\b|quoc te viet nam)/],
    ['SHB', /(\bshb\b|sai gon - ha noi|sai gon ha noi)/],
    ['HDBank', /(hdbank|phat trien thanh pho)/],
    ['OCB', /(\bocb\b|phuong dong)/],
    ['SeABank', /(seabank|dong nam a)/],
    ['MSB', /(\bmsb\b|hang hai)/],
    ['Eximbank', /(eximbank|xuat nhap khau)/],
    ['LPBank', /(lpbank|loc phat|lienvietpostbank)/],
  ];
  const BANK_HDR = /(ghi no|ghi co|debit|credit|so phu|sao ke|so du kha dung)/,
    CASH_HDR = /(quy|tien mat|phieu thu|phieu chi)/;

  /* tách văn bản thành các ô */
  const splitLine = line => {
    if (line.includes('\t')) return line.split('\t');
    if ((line.match(/;/g) || []).length >= 2) return line.split(';');
    if ((line.match(/","|",/g) || []).length >= 1 || ((line.match(/,/g) || []).length >= 3 && /"/.test(line))) {
      const out = [];
      let cur = '',
        q = false;
      for (const ch of line) {
        if (ch === '"') q = !q;
        else if (ch === ',' && !q) {
          out.push(cur);
          cur = '';
        } else cur += ch;
      }
      out.push(cur);
      return out;
    }
    if (/\s{2,}/.test(line.trim())) return line.trim().split(/\s{2,}/);
    return [line];
  };
  const num = v => {
    let s = String(v == null ? '' : v).trim();
    if (!s || /^[-–—]+$/.test(s)) return 0;
    let neg = /^\(.*\)$/.test(s) || /^-/.test(s) || /(DR|Dr)$/.test(s);
    s = s.replace(/[()\-–+]/g, '').replace(/(VND|VNĐ|đ|₫|CR|DR|Cr|Dr)/gi, '');
    const n = Math.abs(KT.num(s));
    return neg ? -n : n;
  };
  imp.num = num;
  const dateOf = v => {
    let s = String(v == null ? '' : v).trim();
    if (!s) return '';
    if (/^\d{5}(\.\d+)?$/.test(s)) return D.parse(Math.floor(+s));
    s = s.replace(/[T\s]+\d{1,2}:\d{2}(:\d{2})?.*$/, '').replace(/^[^\d]*(\d)/, '$1');
    const m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/);
    if (m) return D.parse(m[1] + '/' + m[2] + '/' + m[3]);
    return D.parse(s) || '';
  };
  imp.dateOf = dateOf;

  /** Sao kê dạng chữ (copy từ PDF, trang web): cột cách nhau bằng khoảng trắng, một giao dịch có thể xuống nhiều dòng.
    Gom mỗi giao dịch về một dòng: [ngày, diễn giải, tiền 1, tiền 2, (tiền 3), mã tham chiếu …] rồi nối bằng tab. */
  const MONEY = /^\(?-?\d{1,3}(?:[.,]\d{3})+(?:[.,]\d{1,2})?\)?$|^\(?-?\d+[.,]\d{2}\)?$|^0$/;
  const DATE0 = /^\s*(\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4})(\s+\d{1,2}:\d{2}(?::\d{2})?)?\s+/;
  imp.textStatement = text => {
    const ls = String(text || '')
      .replace(/\r/g, '')
      .split('\n')
      .filter(l => l.trim());
    if (ls.some(l => l.includes('\t'))) return null;
    const nd = ls.filter(l => DATE0.test(l)).length;
    if (nd < 2) return null;
    const pre = [],
      recs = [];
    ls.forEach(l => {
      if (DATE0.test(l)) recs.push(l.trim());
      else if (recs.length) recs[recs.length - 1] += ' ' + l.trim();
      else pre.push(l);
    });
    const out = recs
      .map(r => {
        const m = DATE0.exec(r + ' ');
        const d = m[1] + (m[2] || '');
        const tk = (r + ' ').slice(m[0].length).trim().split(/\s+/);
        let best = null;
        for (let i = 0; i < tk.length; i++) {
          if (!MONEY.test(tk[i])) continue;
          let j = i;
          while (j + 1 < tk.length && MONEY.test(tk[j + 1])) j++;
          if (j - i >= 1 && (!best || j >= best[1])) best = [i, j];
          i = j;
        }
        if (!best) return null;
        return { d, dg: tk.slice(0, best[0]).join(' '), mn: tk.slice(best[0], best[1] + 1), ref: tk.slice(best[1] + 1).join(' ') };
      })
      .filter(Boolean);
    if (out.length < 2) return null;
    const cnt = {};
    out.forEach(o => (cnt[o.mn.length] = (cnt[o.mn.length] || 0) + 1));
    const k = +Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0];
    return pre.concat(out.filter(o => o.mn.length === k).map(o => [o.d, o.dg].concat(o.mn, [o.ref]).join('\t'))).join('\n');
  };
  /** đoán vai trò các cột tiền bằng cột số dư: thử mọi cách gán (vào, ra, số dư) / (số tiền, số dư), sổ xếp ngày tăng hoặc giảm */
  imp.sig = (rows, head) => {
    if (head >= 0) return 'H:' + rows[head].map(nz).join('|');
    const w = Math.max(...rows.map(r => r.length)),
      b = rows.filter(r => r.length === w).slice(0, 30);
    return (
      'C' +
      w +
      ':' +
      Array.from({ length: w }, (_, c) => {
        const v = b.map(r => String(r[c] || '').trim()).filter(Boolean);
        if (!v.length) return '-';
        if (v.filter(x => dateOf(x)).length >= v.length * 0.7) return 'd';
        if (v.filter(x => MONEY.test(x.replace(/\s/g, '')) || /^\d+$/.test(x)).length >= v.length * 0.7) return 'n';
        return 't';
      }).join('')
    );
  };
  imp.solveMoney = (rows, cols, dcol) => {
    const body = rows.filter(r => dateOf(r[dcol]));
    if (body.length < 3 || cols.length < 2) return null;
    let best = null;
    const tryIt = (B, I, O, A) => {
      const net = r => (A != null ? num(r[A]) : (I != null ? num(r[I]) : 0) - (O != null ? num(r[O]) : 0));
      let s = [0, 0],
        tot = 0;
      for (let k = 1; k < body.length; k++) {
        const b0 = num(body[k - 1][B]),
          b1 = num(body[k][B]);
        if (!b0 && !b1) continue;
        tot++;
        if (Math.abs(b1 - b0 - net(body[k])) < 1) s[0]++;
        if (Math.abs(b0 - b1 - net(body[k - 1])) < 1) s[1]++;
      }
      const sc = Math.max(...s);
      if (tot && sc >= Math.max(2, tot * 0.6) && (!best || sc > best.sc)) best = { sc, B, I, O, A };
    };
    for (const B of cols) {
      const o = cols.filter(c => c !== B);
      for (const I of o) for (const O of o) if (I !== O) tryIt(B, I, O, null);
      for (const A of o) tryIt(B, null, null, A);
    }
    return best;
  };
  /** phân tích văn bản dán: {rows, head, roles, kind, hint} */
  imp.table = text => {
    const ts = imp.textStatement(text);
    if (ts) text = ts;
    const rows = String(text || '')
      .replace(/\r/g, '')
      .split('\n')
      .filter(l => l.trim())
      .map(splitLine)
      .map(r => r.map(c => String(c).trim().replace(/^"|"$/g, '')));
    if (!rows.length) return { rows: [], head: -1, roles: [], kind: '', hint: '' };
    const w = Math.max(...rows.map(r => r.length));
    let head = -1,
      roles = [];
    for (let i = 0; i < Math.min(rows.length, 30); i++) {
      const rr = rows[i].map(roleOf);
      const real = rr.filter(x => x && x !== 'bal');
      const hasMoney = rr.some(x => x === 'in' || x === 'out' || x === 'amt');
      if (real.length >= 2 && hasMoney) {
        head = i;
        roles = [];
        for (let c = 0; c < w; c++) roles.push(rr[c] === 'bal' ? '' : rr[c] || '');
        break;
      }
    }
    {
      /* cột "Loại" chỉ chứa DR/CR hoặc Nợ/Có: dùng làm dấu cho cột Số tiền duy nhất */
      const SG = /^(dr|cr|d|c|debit|credit|no|co|ghi no|ghi co)$/;
      if (roles.includes('amt') && !roles.includes('in') && !roles.includes('out'))
        for (let c = 0; c < w; c++) {
          if (roles[c]) continue;
          const v = rows
            .slice(head + 1, head + 41)
            .map(r => nz(r[c]))
            .filter(Boolean);
          if (v.length >= 2 && v.every(x => SG.test(x))) {
            roles[c] = 'sgn';
            break;
          }
        }
    }
    const joined = nz(
      rows
        .slice(0, Math.max(head + 1, 3))
        .map(r => r.join(' '))
        .join(' '),
    );
    let solved = null;
    if (head < 0) {
      /* không có tiêu đề: đoán theo nội dung từng cột */
      const body = rows.slice(0, 40);
      roles = new Array(w).fill('');
      const col = c => body.map(r => r[c]).filter(x => x != null && String(x).trim() !== '');
      const stat = c => {
        const v = col(c);
        return {
          n: v.length,
          date: v.filter(x => dateOf(x)).length,
          num: v.filter(x => /^[-(]?[\d.,]+\)?$/.test(String(x).replace(/\s|VND|đ/gi, '')) && num(x) !== 0).length,
          len: v.reduce((s, x) => s + String(x).length, 0) / Math.max(1, v.length),
        };
      };
      const st = [];
      for (let c = 0; c < w; c++) st.push(stat(c));
      const dcol = st.findIndex(s => s.n && s.date / s.n > 0.6);
      if (dcol >= 0) roles[dcol] = 'ng';
      const tcol = st
        .map((s, c) => [s.len, c])
        .filter(([, c]) => c !== dcol && st[c].num < st[c].n * 0.4)
        .sort((a, b) => b[0] - a[0])[0];
      if (tcol) roles[tcol[1]] = 'dg';
      const accCol = c => {
        const v = col(c);
        return v.length > 0 && v.filter(isAccCode).length >= v.length * 0.7;
      };
      const ncols = st
        .map((s, c) => c)
        .filter(c => c !== dcol && roles[c] === '' && !accCol(c) && st[c].num >= Math.max(2, st[c].n * 0.25));
      const mcols = st
        .map((s, c) => c)
        .filter(
          c =>
            c !== dcol &&
            roles[c] !== 'dg' &&
            !accCol(c) &&
            col(c).length &&
            col(c).filter(
              x => MONEY.test(String(x).replace(/\s|VND|đ/gi, '')) || (/^\d+$/.test(String(x).trim()) && String(x).trim().length < 13),
            ).length >=
              col(c).length * 0.8,
        );
      const sv = dcol >= 0 ? imp.solveMoney(rows, mcols, dcol) : null;
      if (sv) {
        if (sv.A != null) roles[sv.A] = 'amt';
        else {
          roles[sv.I] = 'in';
          roles[sv.O] = 'out';
        }
        solved = sv;
      } else if (ncols.length === 1) roles[ncols[0]] = 'amt';
      else if (ncols.length >= 2) {
        roles[ncols[0]] = 'in';
        roles[ncols[1]] = 'out';
      }
    }
    ['ng', 'dt'].forEach(k => {
      let seen = false;
      roles = roles.map(r => {
        if (r !== k) return r;
        if (seen) return '';
        seen = true;
        return r;
      });
    }); // nhiều cột ngày / đối tác: lấy cột đầu   // nhiều cột ngày (ngày giao dịch, ngày hiệu lực): lấy cột đầu
    roles = roles.map((r, c) => {
      if (r !== 'du') return r;
      const v = rows
        .slice(head + 1, head + 41)
        .map(x => String(x[c] || '').replace(/\s/g, ''))
        .filter(Boolean);
      return v.length && v.filter(x => /^\d{6,}$/.test(x)).length >= v.length * 0.5 ? '' : r;
    }); // số tài khoản ngân hàng đối ứng, không phải TK kế toán
    const fdr = rows.findIndex(r => r.some(x => dateOf(x))),
      topTxt = nz(
        rows
          .slice(0, head > 0 ? head : Math.max(0, fdr))
          .map(r => r.join(' '))
          .join(' '),
      ),
      bk = (imp.BANKS.find(([, re]) => re.test(topTxt)) || [])[0] || ''; // tên ngân hàng lấy ở phần thông tin phía trên tiêu đề
    const kind =
      bk || BANK_HDR.test(joined) || /(ngan hang|bank statement|account statement)/.test(topTxt)
        ? 'bank'
        : CASH_HDR.test(joined)
          ? 'cash'
          : '';
    const bankView = /(ghi no|ghi co|debit|credit|withdrawal|deposit)/.test(joined); // góc nhìn ngân hàng: Ghi nợ = tiền ra, Ghi có = tiền vào
    let hint2 = '';
    if (head >= 0 && !bankView && kind !== 'bank') {
      const hn = rows[head].map(nz);
      const plain =
        hn.some(x => /^(no|ps no|phat sinh no|so tien no)$/.test(x)) && hn.some(x => /^(co|ps co|phat sinh co|so tien co)$/.test(x));
      if (plain) {
        roles = roles.map(r => (r === 'in' ? 'out' : r === 'out' ? 'in' : r));
        hint2 = ' Cột Nợ được hiểu là tiền vào (sổ của doanh nghiệp), cột Có là tiền ra. Nếu ngược lại, bấm “Đảo thu/chi”.';
      }
    }
    /* xác định chiều tiền vào/ra bằng cột Số dư: số dư sau = số dư trước + vào − ra (sổ xếp tăng hoặc giảm dần theo ngày) */
    let autoFlip = false,
      dirNote = '';
    const bcol = head >= 0 ? rows[head].map(roleOf).indexOf('bal') : -1,
      ci = roles.indexOf('in'),
      co = roles.indexOf('out'),
      ca = roles.indexOf('amt'),
      cs = roles.indexOf('sgn'),
      cd = roles.indexOf('ng');
    if (bcol >= 0 && cd >= 0 && (ci >= 0 || co >= 0 || ca >= 0)) {
      const net = r =>
        ci >= 0 || co >= 0
          ? (ci >= 0 ? num(r[ci]) : 0) - (co >= 0 ? num(r[co]) : 0)
          : (cs >= 0 && /^(dr|d|debit|no|ghi no)$/.test(nz(r[cs])) ? -1 : 1) * num(r[ca]);
      const body = rows.slice(head + 1).filter(r => dateOf(r[cd]) && String(r[bcol] || '').trim() !== '' && net(r) !== 0);
      const s = [0, 0, 0, 0];
      for (let k = 1; k < body.length; k++) {
        const b0 = num(body[k - 1][bcol]),
          b1 = num(body[k][bcol]),
          n1 = net(body[k]),
          n0 = net(body[k - 1]);
        if (Math.abs(b1 - b0 - n1) < 1) s[0]++;
        if (Math.abs(b1 - b0 + n1) < 1) s[1]++;
        if (Math.abs(b0 - b1 - n0) < 1) s[2]++;
        if (Math.abs(b0 - b1 + n0) < 1) s[3]++;
      }
      const best = Math.max(...s);
      if (best >= Math.max(2, (body.length - 1) * 0.6)) {
        const ok = s[0] === best || s[2] === best;
        if (!ok) {
          if (ci >= 0 || co >= 0) roles = roles.map(r => (r === 'in' ? 'out' : r === 'out' ? 'in' : r));
          else autoFlip = true;
          dirNote = ' Chiều tiền vào/ra đã được tự xác định lại theo cột Số dư.';
          hint2 = '';
        } else dirNote = ' Chiều tiền vào/ra đã đối chiếu khớp với cột Số dư.';
      }
    }
    return {
      rows,
      head,
      roles,
      kind,
      bankView,
      bank: bk,
      autoFlip,
      bcol: bcol >= 0 ? bcol : solved && solved.bal != null ? solved.bal : -1,
      hasBal: roles.includes('bal') || !!solved || bcol >= 0,
      noAcc: !roles.includes('du'),
      hint:
        (ts ? 'Nhận dạng sao kê dạng chữ (copy từ PDF/trang web), đã gom mỗi giao dịch về một dòng. ' : '') +
        (bk ? 'Nhận dạng sổ phụ ' + bk + '. ' : kind === 'bank' ? 'Nhận dạng sổ phụ ngân hàng. ' : '') +
        (head >= 0
          ? 'Dòng tiêu đề ở dòng ' + (head + 1) + '.' + hint2 + dirNote
          : solved
            ? 'Không có dòng tiêu đề; đã xác định cột Thu, Chi, Số dư bằng cách đối chiếu số dư từng dòng (' + solved.sc + ' dòng khớp).'
            : 'Không thấy dòng tiêu đề, phần mềm đoán theo nội dung từng cột. Hãy kiểm tra lại cột bên dưới.'),
      sig: imp.sig(rows, head),
    };
  };

  /** Nhận bảng PS (TK Nợ, TK Có, Số tiền nằm liền nhau) dù người dùng chỉ copy một phần cột.
    Trả về độ lệch so với bố cục chuẩn C → W (TK Nợ ở chỉ số 9): 0 = đúng chuẩn, âm = copy từ cột sau C (thiếu cột đầu), dương = copy từ cột trước C (thừa cột đầu). Không nhận ra thì trả null. */
  const isAccCode = x =>
    /^\d{3,5}$/.test(String(x || '').trim()) &&
    (!KT.acc || !KT.acc.has || !(KT.S && KT.S.accounts && KT.S.accounts.length) || KT.acc.has(String(x).trim()));
  /** Đọc bảng nhật ký theo TÊN cột (không theo vị trí). Cần có cột TK Nợ, TK Có và Số tiền; thứ tự cột bất kỳ.
    Trả về {rows:[{ct,ng,dg,no,co,st,…}], map} hoặc null. Tiêu đề chỉ ghi “Nợ”, “Có” chỉ được nhận khi ô bên dưới là mã tài khoản
    (sao kê VietinBank, Techcombank cũng dùng “Nợ”, “Có” nhưng bên dưới là số tiền). */
  const PSH = [
    ['no', n => /^((so hieu )?(tk|tai khoan)( ghi)? no|no( tk| tai khoan)|ghi no (tk|tai khoan)|debit account)$/.test(n)],
    ['co', n => /^((so hieu )?(tk|tai khoan)( ghi)? co|co( tk| tai khoan)|ghi co (tk|tai khoan)|credit account)$/.test(n)],
    [
      'st',
      n => /^(so tien|st|thanh tien|so tien (phat sinh|vnd|dong|hach toan)|so phat sinh|phat sinh|gia tri|amount)( vnd| dong)?$/.test(n),
    ],
    ['nhd', n => /^ngay (hd|hoa don)$/.test(n)],
    ['ng', n => /^(ngay|ngay (ct|chung tu|ghi so|hach toan|hach toan ghi so|thang|thang ghi so|phat sinh|lap)|date)$/.test(n)],
    ['hd', n => /^(so )?(hd|hoa don)$/.test(n)],
    ['kh', n => /^(ky hieu|ky hieu (hd|hoa don))$/.test(n)],
    ['ct', n => /^(so )?(ct|chung tu|phieu)$/.test(n) || /^(so hieu|so hieu (ct|chung tu)|ma (ct|chung tu)|so ct goc)$/.test(n)],
    ['dg', n => /^(dien giai|noi dung|mo ta|trich yeu|ly do|description|dien giai chung|noi dung nghiep vu)$/.test(n)],
    ['dn', n => /^doi tuong no$/.test(n)],
    ['dc', n => /^doi tuong co$/.test(n)],
    ['dt', n => /^(ma )?(doi tuong|dt|kh ncc|khach hang|nha cung cap)$/.test(n)],
    ['vt', n => /^(ma hang|ma (vt|vat tu)|ma hang hoa)$/.test(n)],
    ['sl', n => /^(sl|so luong)$/.test(n)],
    ['gia', n => /^don gia$/.test(n)],
    ['dh', n => /^(ma )?(don hang|cong trinh)$/.test(n)],
    ['thue', n => /^(thue suat|thue suat gtgt|ts)$/.test(n)],
    ['gt', n => /^gia tri chua thue$/.test(n)],
    ['lc', n => /^ma lctt$/.test(n)],
    ['tn', n => /^dieu chinh tndn$/.test(n)],
    ['nth', n => /^(nguoi nhan nop|nguoi thuc hien)$/.test(n)],
    ['dvth', n => /^(don vi|don vi thuc hien)$/.test(n)],
  ];
  const csvLine = (l, sep) => {
    const o = [];
    let c = '',
      q = false;
    for (let i = 0; i < l.length; i++) {
      const x = l[i];
      if (x === '"') {
        if (q && l[i + 1] === '"') {
          c += '"';
          i++;
        } else q = !q;
      } else if (x === sep && !q) {
        o.push(c);
        c = '';
      } else c += x;
    }
    o.push(c);
    return o;
  };
  imp.psByHeader = text => {
    const ls = String(text || '')
      .normalize('NFC')
      .replace(/^\uFEFF/, '')
      .replace(/\r/g, '')
      .split('\n')
      .filter(l => l.trim());
    for (const sep of ['\t', ';', ',', '|']) {
      const rows = ls
        .filter(l => l.includes(sep))
        .map(l => (sep === '\t' ? l.split('\t') : csvLine(l, sep)).map(x => x.trim().replace(/^"([^]*)"$/, '$1')));
      for (let h = 0; h < Math.min(rows.length, 30); h++) {
        const m = {},
          bare = {};
        rows[h].forEach((x, c) => {
          const n = nz(x);
          if (!n) return;
          if (n === 'no' || n === 'co') {
            if (bare[n] == null) bare[n] = c;
            return;
          }
          const r = PSH.find(a => a[1](n));
          if (r && m[r[0]] == null) m[r[0]] = c;
        });
        const body = rows.slice(h + 1),
          isTk = c => {
            const v = body.map(r => String(r[c] || '').trim()).filter(Boolean);
            return v.length > 0 && v.filter(x => /^[1-9]\d{2,5}$/.test(x)).length >= v.length * 0.6;
          };
        if (m.no == null && m.co == null && bare.no != null && bare.co != null && isTk(bare.no) && isTk(bare.co)) {
          m.no = bare.no;
          m.co = bare.co;
        }
        if (m.no == null || m.co == null || m.st == null) continue;
        const out = body.map(r => {
          const o = {};
          Object.keys(m).forEach(k => {
            const v = String(r[m[k]] == null ? '' : r[m[k]]).trim();
            if (v) o[k] = v;
          });
          ['ng', 'nhd'].forEach(k => {
            if (o[k]) o[k] = dateOf(o[k]) || '';
          });
          return o;
        });
        return { rows: out, map: m };
      }
    }
    return null;
  };
  const isAmt = x => {
    const s = String(x == null ? '' : x).trim();
    return /^[-–—]+$/.test(s) || num(s) !== 0;
  };
  imp.psShift = (text, force) => {
    const rows = String(text || '')
      .replace(/\r/g, '')
      .split('\n')
      .filter(l => l.trim() && l.includes('\t'))
      .map(l => l.split('\t'));
    if (!rows.length) return null;
    const cnt = {};
    let ok = 0;
    rows.forEach(c => {
      for (let p = 0; p + 2 < c.length; p++)
        if (isAccCode(c[p]) && isAccCode(c[p + 1]) && isAmt(c[p + 2])) {
          cnt[p] = (cnt[p] || 0) + 1;
          ok++;
          break;
        }
    });
    if (!ok) {
      /* bảng chỉ gồm dòng số dư đầu kỳ (không ngày, một TK, hoặc “… N154” / “… C334” cuối diễn giải): nhận theo vị trí cột số tiền */
      const c2 = {};
      let n2 = 0;
      rows.forEach(c => {
        for (let p = 0; p + 2 < c.length; p++) {
          const a = String(c[p] || '').trim(),
            b = String(c[p + 1] || '').trim(),
            m = c[p + 2];
          if (
            isAmt(m) &&
            String(m).trim() !== '' &&
            ((isAccCode(a) && !b) || (!a && isAccCode(b)) || (!a && !b && /(?:^|\s)[NC]\s?\d{3,5}\s*$/.test(String(c[p - 1] || ''))))
          ) {
            c2[p] = (c2[p] || 0) + 1;
            n2++;
            break;
          }
        }
      });
      if (!n2) return null;
      const bp = Object.keys(c2).sort((a, b) => c2[b] - c2[a])[0];
      return force || c2[bp] >= rows.length * 0.5 ? +bp - 9 : null;
    }
    const best = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0];
    return cnt[best] >= 1 && (force || cnt[best] >= rows.length * 0.5 || (cnt[best] >= 3 && cnt[best] >= rows.length * 0.2))
      ? +best - 9
      : null;
  };
  imp.looksPS = text => !!imp.psByHeader(text) || imp.psShift(text) !== null;
  /** đưa văn bản PS bị lệch cột về đúng bố cục C → W */
  /** bảng dán gọn: vài cột đầu (Số chứng từ, Ngày, Diễn giải… theo thứ tự bất kỳ, không cứ phải Ngày ở cột đầu) rồi tới
    TK Nợ, TK Có, Số tiền, Đối tượng: tự tìm cột Ngày trong các cột đầu (cột khớp dd/mm/yyyy nhiều nhất), cột Diễn giải
    (cột chữ dài nhất), cột còn lại coi là Số chứng từ (và Số HĐ nếu còn dư một cột), rồi xếp cả bảng về đúng vị trí C → W */
  const compactPS = (text, p) => {
    const DT = /^\s*\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}\s*$/,
      ls = String(text).replace(/\r/g, '').split('\n'),
      rows = ls.filter(l => l.includes('\t')).map(l => l.split('\t'));
    if (p < 2 || p > 5) return null;
    const pre = [];
    for (let c = 0; c < p; c++) pre.push(c);
    const dfrac = c => {
      const v = rows.map(r => r[c]).filter(x => x != null && String(x).trim() !== '');
      return v.length ? v.filter(x => DT.test(x) || dateOf(x)).length / v.length : 0;
    };
    const dcol = pre.map(c => [dfrac(c), c]).sort((a, b) => b[0] - a[0])[0];
    if (!dcol || dcol[0] < 0.5) return null;
    const ngc = dcol[1],
      len = c => rows.reduce((s, r) => s + String(r[c] || '').length, 0);
    const rest = pre.filter(c => c !== ngc),
      dg = rest.slice().sort((a, b) => len(b) - len(a))[0],
      rest2 = rest.filter(c => c !== dg),
      ct = rest2[0],
      hd = rest2[1];
    return ls
      .map(l => {
        if (!l.includes('\t')) return l;
        const c = l.split('\t'),
          o = new Array(21).fill('');
        o[2] = dateOf(c[ngc]) || c[ngc] || '';
        o[8] = c[dg] || '';
        if (ct != null) o[0] = c[ct] || '';
        if (hd != null) o[3] = c[hd] || '';
        o[9] = c[p] || '';
        o[10] = c[p + 1] || '';
        o[11] = c[p + 2] || '';
        o[14] = c[p + 3] || '';
        return o.join('\t');
      })
      .join('\n');
  };
  imp.alignPS = (text, force) => {
    const sh = imp.psShift(text, force);
    if (!sh) return text;
    if (sh < 0) {
      const q = compactPS(text, 9 + sh);
      if (q) return q;
    }
    return String(text)
      .replace(/\r/g, '')
      .split('\n')
      .map(l => {
        if (!l.includes('\t')) return l;
        const c = l.split('\t');
        return (sh > 0 ? c.slice(sh) : new Array(-sh).fill('').concat(c)).join('\t');
      })
      .join('\n');
  };

  /** dựng bút toán. opt: {tk, flip}. Trả về mảng {i, ng, dg, ct, st, dir, dt, hd, du, use, dup} */
  /** đoán chiều thu/chi của dòng chưa định khoản và chỉ có một cột số tiền dương: theo đuôi/đầu mã chứng từ (-T thu, -C chi; PT/PC/BC/BN) rồi theo diễn giải. Trả { dir, why } hoặc null */
  imp.dirGuess = (ct, dg) => {
    const c = String(ct || '')
        .trim()
        .toUpperCase(),
      t = nz(dg);
    if (c) {
      if (/(^|[-_\/. ])(C|CHI)$|^(PC|BN|CHI)\d*([-_\/. ]|$)/.test(c)) return { dir: 'out', why: 'chiều chi theo mã chứng từ ' + ct };
      if (/(^|[-_\/. ])(T|THU)$|^(PT|BC|THU)\d*([-_\/. ]|$)/.test(c)) return { dir: 'in', why: 'chiều thu theo mã chứng từ ' + ct };
    }
    if (/(^| )(tra luong|tra tien|thanh toan|chi |chi$|mua |nop |tam ung|hoan ung|phi |mua$)/.test(' ' + t + ' '))
      return { dir: 'out', why: 'chiều chi theo diễn giải' };
    if (/(^| )(thu |thu$|lai tien gui|lai nhap goc|khach tra|nhan tien|rut tien|gop von|ban hang|chuyen tien mat)/.test(' ' + t + ' '))
      return { dir: 'in', why: 'chiều thu theo diễn giải' };
    return null;
  };
  /** dòng cộng, số dư trong sao kê. “Công ty…”, “Tổng công ty…”, “Tôn…” là giao dịch thật, không được bỏ */
  imp.isTotal = x => {
    const n = nz(x);
    return (
      !/^(tong )?cong ty/.test(n) &&
      (/^(tong|cong|ton|total)$/.test(n) ||
        /^(tong cong|tong so|tong (phat sinh|thu|chi|tien)|cong (so )?phat sinh|cong (trang|don|ngay|thang|quy|nam|ky|chuyen)|so du|ton (quy|dau|cuoi)|total (debit|credit|amount)|opening|closing)( |$)/.test(
          n,
        ))
    );
  };
  imp.build = (tbl, roles, opt) => {
    opt = opt || {};
    const skip = (tbl.skip = []),
      out = [];
    const col = r => roles.indexOf(r);
    const cg = (r, role) => {
      const c = roles.indexOf(role);
      return c >= 0 ? r[c] : '';
    };
    const dgCols = roles.map((x, c) => (x === 'dg' ? c : -1)).filter(c => c >= 0);
    tbl.rows.forEach((r, i) => {
      if (i <= tbl.head) return;
      const ng = dateOf(cg(r, 'ng'));
      if (!ng) return;
      if (imp.isTotal(cg(r, 'dg') || r[1] || '')) {
        skip.push(r.filter(Boolean).join(' ').slice(0, 90));
        return;
      }
      let dg = dgCols
        .map(c => r[c])
        .filter(Boolean)
        .join(' – ')
        .replace(/\s+/g, ' ')
        .trim();
      const ref = cg(r, 'ref');
      if (ref) dg += (dg ? ' ' : '') + '[' + ref + ']';
      const mk = (st, dir, dw) => {
        if (!st) return;
        if (opt.flip) dir = dir === 'in' ? 'out' : 'in';
        if (opt.rowFlip && opt.rowFlip.has(i)) {
          dir = dir === 'in' ? 'out' : 'in';
          dw = 'đã đảo chiều theo ý bạn';
        }
        out.push({
          i,
          dirWhy: dw || '',
          ng,
          dg,
          ct: cg(r, 'ct'),
          st: Math.round(Math.abs(st)),
          dir,
          dt: cg(r, 'dt'),
          hd: cg(r, 'hd'),
          du: String(cg(r, 'du') || '').replace(/\D/g, ''),
          use: true,
          dup: false,
        });
      };
      const a = num(cg(r, 'in')),
        b = num(cg(r, 'out'));
      if (col('in') >= 0 || col('out') >= 0) {
        mk(a < 0 ? -a : a, a < 0 ? 'out' : 'in');
        mk(b < 0 ? -b : b, b < 0 ? 'in' : 'out');
      } else if (col('amt') >= 0) {
        const s = num(cg(r, 'amt'));
        const g = col('sgn') >= 0 ? nz(cg(r, 'sgn')) : '';
        if (g) mk(s, /^(dr|d|debit|no|ghi no)$/.test(g) ? 'out' : 'in');
        else if (s < 0) mk(s, 'out');
        else {
          const gu = tbl.hasBal ? null : imp.dirGuess(cg(r, 'ct'), dg);
          mk(s, gu ? gu.dir : 'in', gu ? gu.why : '');
        }
      }
    });
    return out;
  };

  /* ---------- gợi ý tài khoản đối ứng ---------- */
  const histCache = {};
  const hist = tk => {
    const key = KT.version + '|' + tk;
    if (histCache.k === key) return histCache.m;
    const m = {};
    KT.S.journal.forEach(l => {
      let o = '';
      if (String(l.no).startsWith(tk) && l.co) o = l.co;
      else if (String(l.co).startsWith(tk) && l.no) o = l.no;
      else return;
      if (/^(111|112)/.test(o)) return;
      const k = nz(l.dg).replace(/\d+/g, '').slice(0, 24);
      if (k.length >= 5) (m[k] = m[k] || {})[o + '|' + (l.dt || '')] = (m[k][o + '|' + (l.dt || '')] || 0) + 1;
    });
    histCache.k = key;
    histCache.m = m;
    return m;
  };

  imp.suggest = (e, opt) => {
    const t = nz(e.dg + ' ' + (e.dt || ''));
    const res = { du: '', dt: e.dt || '', why: '' };
    /* 1. đối tượng có trong danh mục (tên hoặc mã xuất hiện trong diễn giải) */
    const P = KT.S.partners.filter(
      p =>
        (p.name && nz(p.name).length >= 4 && (t.includes(nz(p.name)) || new RegExp('(^| )' + nz(p.code) + '( |$)').test(t))) ||
        (p.mst && String(p.mst).length >= 8 && t.includes(String(p.mst))),
    );
    if (P.length) {
      const p = P[0];
      res.dt = p.code;
      // nhân viên, chủ sở hữu: tùy việc (lương, tạm ứng, góp vốn, vay) nên để quy tắc theo diễn giải quyết định
      if (/^(KH|NCC)$/.test(p.type || 'KH')) {
        res.du = p.type === 'NCC' ? '331' : '131';
        res.why = 'Khớp đối tượng ' + p.code;
      }
    }
    /* 2. lịch sử: dòng cũ có diễn giải giống */
    if (!res.du) {
      const k = nz(e.dg).replace(/\d+/g, '').slice(0, 24),
        h = hist(opt.tk)[k];
      if (k.length >= 5 && h) {
        const best = Object.entries(h)
          .sort((a, b) => b[1] - a[1])[0][0]
          .split('|');
        res.du = best[0];
        res.dt = res.dt || best[1];
        res.why = 'Giống chứng từ đã nhập trước đó';
      }
    }
    /* 2b. tiền quẹt thẻ, QR, ứng dụng giao đồ ăn chuyển về: thu khoản đang treo của bán lẻ */
    if (!res.du && e.dir === 'in' && KT.bl) {
      const c = KT.bl.tienVe(e.dg);
      if (c) Object.assign(res, { du: '131', dt: c, why: 'Tiền bán lẻ chờ về' });
    }
    /* 3. quy tắc theo diễn giải, dùng chung với Sổ PS (KT.sugAcc) */
    if (!res.du) {
      const s = KT.sugAcc({ dg: e.dg, dt: res.dt, st: e.st, no: e.dir === 'in' ? opt.tk : '', co: e.dir === 'out' ? opt.tk : '' });
      if (s && !s.skip) {
        res.du = e.dir === 'in' ? s.co : s.no;
        res.why = s.why;
      }
    }
    if (res.du && !KT.acc.has(res.du)) {
      const alt = ['6427', '6428', '3338', '3383', '3331'].includes(res.du) ? res.du.slice(0, -1) : res.du;
      res.du = KT.acc.has(alt) ? alt : KT.acc.has(res.du.slice(0, 3)) ? res.du.slice(0, 3) : '';
    }
    return res;
  };

  /** tìm dòng có thể đã nhập rồi (cùng ngày, cùng số tiền, chạm TK tiền) */
  /** đánh dấu dòng nhật ký đã có trong sổ: cùng ngày, TK Nợ, TK Có, số tiền; hai bên đều có số chứng từ thì phải cùng số. Mỗi dòng trong sổ chỉ khớp một lần */
  imp.markDupPS = list => {
    const m = new Map(),
      key = l => [D.parse(l.ng) || '', l.no || '', l.co || '', Math.round(KT.num(l.st))].join('|');
    KT.S.journal.forEach(l => {
      const k = key(l);
      if (!m.has(k)) m.set(k, []);
      m.get(k).push(l);
    });
    list.forEach(o => {
      if (o._open) return;
      const a = m.get(key(o)) || [],
        i = a.findIndex(l => !o.ct || !l.ct || KT.vkey(o.ct) === KT.vkey(l.ct));
      o._dup = i >= 0;
      o._use = i < 0;
      if (i >= 0) a.splice(i, 1);
    });
    return list;
  };
  imp.markDup = (list, tk) => {
    if (KT.xc) return KT.xc.dupMark(list, tk);
    const idx = {};
    KT.S.journal.forEach(l => {
      if ((String(l.no).startsWith(tk) || String(l.co).startsWith(tk)) && l.ng) {
        const k = l.ng + '|' + Math.round(KT.num(l.st));
        idx[k] = (idx[k] || 0) + 1;
      }
    });
    list.forEach(e => {
      const k = e.ng + '|' + e.st;
      if (idx[k]) {
        e.dup = true;
        e.use = false;
        idx[k]--;
      }
    });
  };

  /** số chứng từ tiếp theo theo tiền tố; giữ bộ đếm trong một lần ghi */
  imp.ctMaker = () => {
    const cnt = {};
    return (pre, y) => {
      const k = pre + y;
      if (cnt[k] == null) {
        const s = KT.auto.nextCt(pre, y),
          m = /-(\d+)$/.exec(s);
        cnt[k] = m ? +m[1] : 1;
      } else cnt[k]++;
      return pre + String(y).slice(2) + '-' + String(cnt[k]).padStart(3, '0');
    };
  };

  /** chuyển danh sách đã soát thành dòng sổ */
  imp.toLines = (list, opt) => {
    const mk = imp.ctMaker(),
      tk = opt.tk,
      lines = [];
    const cash = tk.startsWith('111');
    list
      .filter(e => e.use && e.du)
      .forEach(e => {
        const pre = cash ? (e.dir === 'in' ? 'PT' : 'PC') : e.dir === 'in' ? 'BC' : 'BN';
        const ct = e.ct || mk(pre, +e.ng.slice(0, 4));
        const l = {
          ct,
          ng: e.ng,
          dg: e.dg || (e.dir === 'in' ? 'Thu tiền' : 'Chi tiền'),
          no: e.dir === 'in' ? tk : e.du,
          co: e.dir === 'in' ? e.du : tk,
          st: e.st,
          nth: 'Dán từ bảng',
        };
        if (e.dt) l.dt = e.dt;
        if (e.hd) l.hd = e.hd;
        if (e._kem) l._kem = e._kem;
        if (e._hs) l._hs = e._hs;
        lines.push(l);
      });
    return lines;
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
