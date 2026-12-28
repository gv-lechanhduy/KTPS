// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== LÀM SỔ: từ sổ phụ ngân hàng và hóa đơn VAT ra bộ sổ hoàn chỉnh (phần tính, không có giao diện) · tên dùng riêng có đuôi 25 =====
   Nguyên tắc nối: hóa đơn luôn ghi qua công nợ (131, 331); dòng sổ phụ đã ghép hóa đơn thì chỉ trả, thu công nợ đó.
   Nhờ vậy một khoản có ở cả hai nơi không bị ghi chi phí, doanh thu hai lần.
   Mọi thứ ghi ra là dòng Sổ PS bình thường nên sổ, thuế, kho, công nợ, báo cáo và các màn hình khác tự nhận. Không ghi gì khi người dùng chưa bấm. */
(function (G) {
  'use strict';
  const KT = G.KT,
    D = KT.d,
    S = () => KT.S,
    num = KT.num,
    rnd = KT.rnd,
    f = KT.f,
    nz = KT.imp.norm,
    xc = KT.xc,
    A = KT.auto;
  const LS = (KT.ls = {});
  const has = c => KT.acc.has(c),
    tk = (...a) => a.find(has) || a[a.length - 1];
  const dl = (LS.dl = () => {
    const s = S();
    s.ls = s.ls || {};
    const o = s.ls;
    o.inv = o.inv || [];
    o.bank = o.bank || [];
    o.sp = o.sp || [];
    o.qt = o.qt || {};
    o.gv = o.gv || {};
    o.tm = o.tm || {};
    o.bo = o.bo || {};
    return o;
  });
  const ngayCach = (a, b) => Math.abs(D.diff(a, b));

  /* ================= 1. ĐỌC HÓA ĐƠN: bảng kê .xlsx, bảng dán, XML hóa đơn điện tử, ZIP ================= */
  const HD = {
    ng: /^(ngay lap|ngay hoa don|ngay hd|ngay ky|ngay)$/,
    mau: /^(ky hieu mau|mau so)/,
    kh: /^(ky hieu hd|ky hieu hoa don|ky hieu$)/,
    so: /^(so hd|so hoa don)/,
    mstB: /^(mst|ma so thue)( cua)? (nguoi|ben|don vi) ban/,
    tenB: /^ten (nguoi|ben|don vi) ban/,
    mstM: /^(mst|ma so thue)( cua)? (nguoi|ben|don vi) mua/,
    tenM: /^ten (nguoi|ben|don vi) mua/,
    ck: /^(tong )?(tien chua thue|gia tri (hang hoa|hhdv)|doanh (so|thu)( ban)?( chua (co )?thue)?|tien hang|thanh tien chua thue|gia tri chua thue)/,
    th: /^(tong )?(tien thue|thue gtgt|tien thue gtgt)/,
    tt: /^(tong )?(tien )?thanh toan|^tong tien( thanh toan)?$|^tong cong/,
    ts: /^thue suat/,
    tg: /^ty gia/,
    tte: /^(don vi tien te|loai tien|ma tien te)/,
    ch: /^(ma |ten )?(cua hang|chi nhanh|diem ban|co so|quay)( ban( hang)?)?$/,
    httt: /^((hinh|phuong) thuc (thanh toan|tt)|httt|pttt|loai thanh toan)$/,
    gui: /^(trang thai|ket qua|tinh trang) (gui|truyen|xu ly|tiep nhan|kiem tra)/,
    tthai: /^(trang thai|trang thai hoa don|trang thai hd|tinh trang hoa don)$/,
    hh: /^(ten hang|mat hang|hang hoa|noi dung|dien giai)/,
    mst: /^(mst|ma so thue)$/,
    ten: /^(ten doi tuong|ten nguoi|ten don vi|doi tuong|khach hang|nha cung cap)/,
  };
  const rateOf = (ck, th) => {
    if (!ck) return '';
    const r = Math.abs(th / ck);
    for (const x of [10, 8, 5])
      if (Math.abs(r - x / 100) < 0.0006 || Math.abs(Math.abs(th) - (Math.abs(ck) * x) / 100) <= 5) return String(x);
    return Math.abs(th) < 1 ? '' : 'gop';
  };
  const chieu = (x, slot) => {
    const m = String(S().company.mst || '').replace(/\s/g, '');
    if (m && x.mstB && x.mstB === m && x.mstM !== m) return 'out';
    if (m && x.mstM && x.mstM === m) return 'in';
    return slot || '';
  };
  const hoan = (x, slot, nguon) => {
    x.dir = x.dir || chieu(x, slot);
    x.mst = x.dir === 'out' ? x.mstM : x.mstB;
    x.ten = String((x.dir === 'out' ? x.tenM : x.tenB) || '').trim();
    x.ck = rnd(x.ck);
    x.th = rnd(x.th);
    if (!x.tt) x.tt = x.ck + x.th;
    x.tt = rnd(x.tt);
    if (!x.ck && x.tt) x.ck = x.tt - x.th;
    if (!x.ts || !/^\d+$/.test(x.ts)) x.ts = rateOf(x.ck, x.th);
    x.nguon = nguon || '';
    const t = nz(x.tthai);
    x.bo = /huy|bi thay the/.test(t) ? 'Hóa đơn đã hủy hoặc bị thay thế, không ghi sổ' : '';
    x.luu = !x.bo && /dieu chinh|thay the/.test(t) ? 'Trạng thái “' + x.tthai + '”: kiểm tra hóa đơn gốc' : '';
    return x;
  };
  /** đọc các trang tính (hoặc bảng dán) có cột số hóa đơn. slot: 'in' | 'out' khi không suy ra được từ mã số thuế */
  LS.docBang = (sheets, slot, nguon) => {
    const out = [],
      bad = [];
    for (const sh of sheets) {
      let hi = -1,
        col = {};
      for (let i = 0; i < Math.min(sh.rows.length, 40) && hi < 0; i++) {
        const c = {};
        (sh.rows[i] || []).forEach((v, k) => {
          const n = nz(v)
            .replace(/[^a-z0-9 ]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
          if (!n) return;
          for (const q in HD)
            if (c[q] == null && HD[q].test(n)) {
              c[q] = k;
              break;
            }
        });
        if (c.so != null && c.ng != null && (c.ck != null || c.tt != null)) {
          hi = i;
          col = c;
        }
      }
      if (hi < 0) continue;
      const sn = nz(sh.name),
        ss = /(^| )ra$|dau ra|ban ra|output/.test(sn) ? 'out' : /vao$|dau vao|mua vao|input/.test(sn) ? 'in' : '';
      const cs = r => {
          for (const s of sh.rows.slice(0, hi)) {
            const t = nz((s || []).join(' '));
            if (/hoa don.*(ban ra|dau ra)/.test(t)) return 'out';
            if (/hoa don.*(mua vao|dau vao)/.test(t)) return 'in';
          }
          return '';
        },
        st = cs();
      sh.rows.slice(hi + 1).forEach((r, i) => {
        const g = k => (col[k] == null || !r ? null : r[col[k]]);
        if (!r || g('so') == null || String(g('so')).trim() === '' || !/\d/.test(String(g('so')))) return;
        const ng = xc.vnDate(g('ng')) || D.parse(g('ng'));
        if (!ng) {
          if (num(g('tt')) || num(g('ck'))) bad.push('Dòng ' + (hi + 2 + i) + ': ngày không đọc được');
          return;
        }
        const s = k => String(g(k) == null ? '' : g(k)).trim(),
          tg = num(g('tg')) > 1 && s('tte') && !/^VND$/i.test(s('tte')) ? num(g('tg')) : 1;
        const x = {
          ng,
          kh: (s('mau') && !/^\d/.test(s('kh')) && s('mau').length === 1 ? s('mau') : '') + s('kh').toUpperCase(),
          so: s('so').replace(/\.0$/, ''),
          mstB: s('mstB'),
          tenB: s('tenB'),
          mstM: s('mstM'),
          tenM: s('tenM'),
          ck: num(g('ck')) * tg,
          th: num(g('th')) * tg,
          tt: num(g('tt')) * tg,
          ts: s('ts').replace(/[%\s]/g, ''),
          tthai: s('tthai'),
          hh: s('hh'),
        };
        ['ch', 'httt', 'gui'].forEach(k => {
          if (col[k] != null) x[k] = s(k);
        });
        if (x.ts && +x.ts > 0 && +x.ts < 1) x.ts = String(Math.round(+x.ts * 100));
        const d = st || ss || slot;
        if (!x.mstB && !x.mstM) {
          x.mstB = x.mstM = s('mst');
        }
        if (!x.tenB && !x.tenM) x.tenB = x.tenM = s('ten');
        x.dir = col.mst != null || (!s('mstB') && !s('mstM')) ? d : '';
        out.push(hoan(x, d, nguon));
      });
    }
    return { out, bad };
  };
  /** một file XML hóa đơn điện tử (chuẩn dữ liệu của Tổng cục Thuế) */
  LS.docXml = (txt, slot, nguon) => {
    const d = new DOMParser().parseFromString(txt, 'text/xml');
    if (d.getElementsByTagName('parsererror').length) return [];
    const all = (n, t) => [...n.getElementsByTagName('*')].filter(e => e.localName === t),
      v = (n, ...p) => {
        let c = n;
        for (const t of p) {
          c = c && all(c, t)[0];
        }
        return c ? c.textContent.trim() : '';
      };
    return all(d, 'DLHDon')
      .map(h => {
        const tg = num(v(h, 'TTChung', 'TGia')) > 1 && v(h, 'TTChung', 'DVTTe') !== 'VND' ? +v(h, 'TTChung', 'TGia') : 1,
          n = t => +(v(h, 'TToan', t) || 0) * tg,
          tc = v(h, 'TTChung', 'TTHDLQuan', 'TCHDon');
        const items = all(h, 'HHDVu')
          .map(i => ({
            ten: v(i, 'THHDVu'),
            dvt: v(i, 'DVTinh'),
            sl: +v(i, 'SLuong') || 0,
            gia: (+v(i, 'DGia') || 0) * tg,
            tien: rnd((+v(i, 'ThTien') || 0) * tg),
            ts: v(i, 'TSuat').replace(/%/g, ''),
            tc: v(i, 'TChat'),
          }))
          .filter(i => i.ten);
        const ts = [
          ...new Set(
            all(h, 'LTSuat')
              .map(x => v(x, 'TSuat').replace('%', ''))
              .concat(),
          ),
        ];
        const ltp = all(h, 'LTSuat').map(x => ({
          ts: v(x, 'TSuat').replace('%', ''),
          ck: rnd(+v(x, 'ThTien') * tg || 0),
          th: rnd(+v(x, 'TThue') * tg || 0),
        }));
        return hoan(
          {
            ng: xc.vnDate(v(h, 'TTChung', 'NLap')),
            kh: v(h, 'TTChung', 'KHMSHDon') + v(h, 'TTChung', 'KHHDon'),
            so: v(h, 'TTChung', 'SHDon'),
            mstB: v(h, 'NBan', 'MST'),
            tenB: v(h, 'NBan', 'Ten'),
            mstM: v(h, 'NMua', 'MST'),
            tenM: v(h, 'NMua', 'Ten') || v(h, 'NMua', 'HVTNMHang'),
            ck: n('TgTCThue') || n('TgTTTBSo') - n('TgTThue'),
            th: n('TgTThue'),
            tt: n('TgTTTBSo'),
            ts: ts.length === 1 ? ts[0] : '',
            phan: ltp.length > 1 ? ltp : null,
            items,
            hh: items
              .slice(0, 3)
              .map(i => i.ten)
              .join(', '),
            tthai: tc === '2' ? 'Hóa đơn điều chỉnh' : tc === '1' ? 'Hóa đơn thay thế' : '',
          },
          slot,
          nguon,
        );
      })
      .filter(x => x.ng && x.so);
  };
  /** đọc file bất kỳ: xlsx, xml, zip, csv, txt → { out, bad } */
  LS.docFile = async (name, buf, slot) => {
    const u = new Uint8Array(buf),
      t = () => new TextDecoder().decode(u);
    if (/\.xml$/i.test(name)) return { out: LS.docXml(t(), slot, name), bad: [] };
    if (/\.zip$/i.test(name)) {
      const z = await xc.unzip(u),
        r = { out: [], bad: [] };
      for (const [n, b] of z)
        if (/\.(xml|xlsx)$/i.test(n)) {
          const q = await LS.docFile(n, b, slot);
          r.out.push(...q.out);
          r.bad.push(...q.bad);
        }
      return r;
    }
    if (/\.xlsx$/i.test(name)) return LS.docBang(await xc.readXlsx(u), slot, name);
    if (/\.(xls|xlsm|html?|pdf)$/i.test(name)) return LS.docBang(await KT.tep.doc(name, u), slot, name);
    return LS.docDan(t(), slot, name);
  };
  LS.docDan = (txt, slot, nguon) => {
    if (/^\s*(<\?xml|<HDon|<TDiep)/.test(txt)) return { out: LS.docXml(txt, slot, nguon), bad: [] };
    const sep = txt.includes('\t') ? '\t' : txt.includes(';') ? ';' : ',';
    return LS.docBang(
      [
        {
          name: '',
          rows: txt
            .replace(/\r/g, '')
            .split('\n')
            .map(l => l.split(sep).map(c => c.trim().replace(/^"(.*)"$/, '$1'))),
        },
      ],
      slot,
      nguon || 'Bảng dán',
    );
  };
  const khoa = x =>
    (x.dir === 'out' ? 'out' : 'in') +
    '|' +
    (x.dir === 'out' ? '' : String(x.mst || nz(x.ten))) +
    '|' +
    xc.normKh(x.kh) +
    '|' +
    xc.normSo(x.so);
  LS.khoa = khoa;
  /** thêm hóa đơn vào danh sách chờ ghi; bỏ tờ trùng trong danh sách */
  LS.themHD = list => {
    const o = dl(),
      c = new Map(o.inv.map(x => [khoa(x), x]));
    let n = 0,
      tr = 0;
    list.forEach(x => {
      if (!x.dir) return;
      const k = khoa(x),
        y = c.get(k);
      if (y) {
        tr++;
        if (!y.items && x.items) {
          y.items = x.items;
          y.hh = x.hh;
        }
        return;
      }
      x.id = KT.newId();
      o.inv.push(x);
      c.set(k, x);
      n++;
    });
    return { n, tr };
  };
  /** mã số thuế xuất hiện ở mọi hóa đơn: chính là công ty */
  LS.doanMst = list => {
    if (list.length < 2) return '';
    const c = {};
    list.forEach(x =>
      new Set([x.mstB, x.mstM].filter(Boolean)).forEach(m => {
        c[m] = (c[m] || 0) + 1;
      }),
    );
    const a = Object.entries(c).filter(e => e[1] === list.length);
    return a.length === 1 ? a[0][0] : '';
  };

  /* ================= 1b. ĐỌC SỔ PHỤ ================= */
  LS.docSaoKe = (text, tkn) => {
    const { q } = KT.sk.tuDoc(KT.sk.tuChu(text));
    if (q.gd.length && q.tin !== 'lech') return LS.tuSoPhu(q);
    const t = KT.imp.table(text),
      list = KT.imp.build(t, t.roles, { tk: tkn, flip: !!t.autoFlip }),
      b = t.bcol == null ? -1 : t.bcol;
    let open = null,
      close = null;
    if (!list.length) return { list, open, close, hint: t.hint };
    if (b >= 0) {
      const bal = e => KT.imp.num(t.rows[e.i][b]),
        net = e => (e.dir === 'in' ? e.st : -e.st),
        n = list.length;
      let xuoi = 0,
        nguoc = 0;
      for (let i = 1; i < n; i++) {
        if (Math.abs(bal(list[i]) - bal(list[i - 1]) - net(list[i])) < 1) xuoi++;
        if (Math.abs(bal(list[i - 1]) - bal(list[i]) - net(list[i - 1])) < 1) nguoc++;
      }
      const lat = nguoc > xuoi || (n > 1 && xuoi === nguoc && list[0].ng > list[n - 1].ng),
        a = lat ? list[n - 1] : list[0],
        z = lat ? list[0] : list[n - 1];
      if (n === 1 || Math.max(xuoi, nguoc) >= (n - 1) * 0.6) {
        open = rnd(bal(a) - net(a));
        close = rnd(bal(z));
      }
      if (lat) list.reverse();
    }
    if (open == null)
      for (const r of t.rows) {
        const s = nz(r.filter(Boolean).join(' '));
        if (/so du dau|du dau ky|opening/.test(s)) {
          const v = r.map(c => KT.imp.num(c)).filter(x => x);
          if (v.length) {
            open = rnd(v[v.length - 1]);
            break;
          }
        }
      }
    return {
      list,
      open,
      close,
      bank: t.bank || '',
      hint: t.hint,
      from: list.reduce((m, e) => (e.ng < m ? e.ng : m), list[0].ng),
      to: list.reduce((m, e) => (e.ng > m ? e.ng : m), list[0].ng),
    };
  };
  /** kết quả của KT.sk.hieu → dạng LS.themSP nhận */
  LS.tuSoPhu = q => ({ list: KT.sk.danhSach(q), open: q.dauKy, close: q.cuoiKy, bank: q.nh, hint: '', from: q.tu, to: q.den });
  LS.themSP = (r, tkn, ten) => {
    const o = dl();
    const cu = o.bank.filter(e => e.tk === tkn).map(e => e.ng + '|' + e.dir + '|' + e.st + '|' + nz(e.dg)),
      ls = r.list.map(e => ({ id: KT.newId(), ng: e.ng, dg: e.dg, ct: e.ct || '', st: e.st, dir: e.dir, tk: tkn, use: true }));
    KT.imp.markDup(ls, tkn);
    let tr = 0,
      n = 0;
    ls.forEach(e => {
      const i = cu.indexOf(e.ng + '|' + e.dir + '|' + e.st + '|' + nz(e.dg));
      if (i >= 0) {
        cu.splice(i, 1);
        tr++;
        return;
      }
      if (e.dup) {
        tr++;
        return;
      }
      delete e.dup;
      o.bank.push(e);
      n++;
    });
    if (r.list.length) {
      const k = o.sp.find(x => x.tk === tkn && x.from === r.from && x.to === r.to);
      const m = { tk: tkn, ten: ten || r.bank || '', from: r.from, to: r.to, open: r.open, close: r.close, n: r.list.length };
      if (k) Object.assign(k, m);
      else o.sp.push(m);
    }
    return { n, tr };
  };

  /* ================= 2. PHÂN LOẠI ================= */
  /** cách ghi hóa đơn mua: [mã, lời thường, tài khoản] */
  LS.MUA = [
    ['hh', 'Hàng mua về để bán', ['156']],
    ['nvl', 'Nguyên liệu để sản xuất', ['152']],
    ['ql', 'Chi phí văn phòng, điện nước, dịch vụ', ['6427', '642']],
    ['bh', 'Chi phí bán hàng, vận chuyển, quảng cáo', ['6417', '641']],
    ['tt', 'Chi phí trực tiếp của công trình, dịch vụ', ['6277', '627']],
    ['cc', 'Đồ dùng xài nhiều tháng (phân bổ dần)', ['242']],
    ['ts', 'Tài sản cố định (từ 30 triệu, trên 1 năm)', ['2114', '211']],
  ];
  LS.BAN = [
    ['5111', 'Bán hàng hóa'],
    ['5112', 'Bán thành phẩm tự làm'],
    ['5113', 'Cung cấp dịch vụ, công trình'],
  ];
  const tkMua = k => {
    const m = LS.MUA.find(x => x[0] === k);
    return m ? tk(...m[2]) : k;
  };
  LS.tkMua = tkMua;
  const LH = () => (S().company || {}).loaiHinh || 'TH';
  const KW = [
    [
      'ql',
      /(dien luc|cap nuoc|vien thong|vnpt|viettel|mobifone|vinaphone|fpt|internet|xang dau|petrol|khach san|nha hang|an uong|taxi|grab|ke toan|kiem toan|luat|van phong pham|phan mem|chu ky so|hoa don dien tu|bao hiem|ngan hang|buu chinh|cong chung|dao tao|hoc vien|dich vu bao ve|ve sinh|thue van phong|bat dong san|toa nha)/,
    ],
    ['bh', /(van tai|giao hang|giao nhan|logistics|chuyen phat|quang cao|truyen thong|marketing|google|facebook|meta|su kien)/],
  ];
  LS.doanMua = x => {
    const o = dl(),
      k = x.mst || nz(x.ten);
    if (o.qt['in|' + k]) return [o.qt['in|' + k], 'Như lần bạn đã chọn'];
    const p = LS.timDT(x);
    if (p) {
      const c = {};
      S().journal.forEach(l => {
        if (!l.tag && l.hd && (l.dt === p.code || l.dc === p.code) && /^331/.test(l.co) && !/^133/.test(l.no)) c[l.no] = (c[l.no] || 0) + 1;
      });
      const b = Object.entries(c).sort((a, z) => z[1] - a[1])[0];
      if (b) {
        const m = LS.MUA.find(q => tkMua(q[0]) === b[0]);
        return [m ? m[0] : b[0], 'Như hóa đơn trước của bên này'];
      }
    }
    if (x.sdg && /(may (photo|tinh|in|lanh|chu|moc|han|cat|xuc)|o to|xe (tai|nang|ban tai)|dieu hoa|tai san)/.test(nz(x.sdg)))
      return [x.ck >= (num(S().legal.tscdTu) || 30e6) ? 'ts' : 'cc', 'Theo nội dung chuyển khoản'];
    const t = nz(x.ten + ' ' + (x.hh || ''));
    for (const [c, re] of KW) if (re.test(t)) return [c, 'Đoán theo tên'];
    const l = LH();
    return [l === 'SX' ? 'nvl' : l === 'DV' ? 'ql' : l === 'XL' ? 'tt' : 'hh', 'Theo loại hình công ty'];
  };
  LS.doanBan = x => {
    const o = dl(),
      k = x.mst || nz(x.ten);
    if (o.qt['out|' + k]) return o.qt['out|' + k];
    const l = LH();
    return l === 'SX' ? '5112' : l === 'DV' || l === 'XL' ? '5113' : '5111';
  };
  LS.cach = x => x.cach || (x.dir === 'in' ? LS.doanMua(x)[0] : LS.doanBan(x));
  /** dòng sổ phụ không có hóa đơn: [mã TK, lời thường] theo chiều */
  LS.CHI = () =>
    [
      ['331', 'Trả nhà cung cấp, chưa có hóa đơn'],
      ['334', 'Trả lương'],
      ['3383', 'Nộp bảo hiểm'],
      [tk('33311', '3331'), 'Nộp thuế GTGT'],
      ['3334', 'Nộp thuế TNDN'],
      ['3335', 'Nộp thuế TNCN'],
      ['3338', 'Nộp lệ phí, thuế khác'],
      [tk('6428', '642'), 'Phí ngân hàng'],
      ['111', 'Rút tiền mặt về quỹ'],
      ['141', 'Tạm ứng nhân viên'],
      [tk('34111', '3411', '341'), 'Trả gốc vay'],
      [tk('6351', '635'), 'Trả lãi vay'],
      ['113', 'Chuyển sang ngân hàng khác của công ty'],
      [tk('1388', '138'), 'Chi hộ, cho mượn, chờ hoàn lại'],
      [tk('3388', '338'), 'Trả lại tiền đã mượn'],
      [tk('6427', '642'), 'Chi phí khác, không có hóa đơn'],
      ['131', 'Trả lại tiền cho khách'],
    ].filter(x => has(x[0]));
  LS.THU = () =>
    [
      ['131', 'Khách trả, chưa có hóa đơn'],
      ['111', 'Nộp tiền mặt vào ngân hàng'],
      [tk('4111', '411'), 'Chủ sở hữu góp vốn'],
      [tk('3388', '338'), 'Mượn tiền của chủ, người khác'],
      [tk('34111', '3411', '341'), 'Vay ngân hàng'],
      ['515', 'Lãi tiền gửi'],
      ['113', 'Từ ngân hàng khác của công ty'],
      ['141', 'Nhân viên hoàn ứng'],
      [tk('1388', '138'), 'Thu lại tiền đã cho mượn'],
      ['331', 'Nhà cung cấp trả lại tiền'],
      ['711', 'Thu nhập khác'],
    ].filter(x => has(x[0]));

  /* ================= 2b. GHÉP HÓA ĐƠN VỚI SỔ PHỤ ================= */
  const BOTEN =
    /\b(cong ty|tong cong ty|chi nhanh|tnhh|mtv|mot thanh vien|hai thanh vien|co phan|cp|tm|dv|sx|xnk|thuong mai|dich vu|san xuat|xuat nhap khau|dau tu|phat trien|xay dung|va|ho kinh doanh|hkd|cua hang|doanh nghiep tu nhan|dntn|viet nam|vn|tap doan|ngan hang)\b/g;
  const ruot = t =>
    nz(t)
      .replace(/[^a-z0-9 ]/g, ' ')
      .replace(BOTEN, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  const coTen = (dg, ten) => {
    const r = ruot(ten);
    if (r.length < 3) return false;
    const t =
        ' ' +
        nz(dg)
          .replace(/[^a-z0-9 ]/g, ' ')
          .replace(/\s+/g, ' ') +
        ' ',
      c = t.replace(/ /g, ''),
      w = r.split(' ');
    if (t.includes(' ' + r + ' ') || (r.length >= 6 && c.includes(r.replace(/ /g, '')))) return true;
    const h = w.slice(0, 2).join(' ');
    return w.length > 2 && h.length >= 6 && t.includes(' ' + h + ' ');
  };
  const coSo = (dg, so) => {
    const s = xc.normSo(so),
      t = nz(dg);
    if (!/^\d+$/.test(s)) return false;
    const m = new RegExp('(^|[^0-9])0*' + s + '([^0-9]|$)').test(t);
    return m && (s.length >= 3 || new RegExp('(hd|hoa don|so|inv)[^0-9]{0,6}0*' + s + '([^0-9]|$)').test(t));
  };
  LS.timDT = x => {
    const P = S().partners,
      m = String(x.mst || '').trim();
    return (
      (m && P.find(p => String(p.mst || '').trim() === m)) ||
      (x.ten && ruot(x.ten) && P.find(p => nz(p.name) === nz(x.ten) && (!m || !p.mst))) ||
      null
    );
  };
  /** hóa đơn đã ghi sổ nhưng chưa thanh toán hết: để ghép với sổ phụ đưa vào sau */
  LS.daGhi = () =>
    LS.congNo()
      .filter(x => x.con > 1)
      .map(x => ({ ghi: 1, id: x.key, dir: x.dir, so: x.hd, kh: x.kh, ng: x.ng, ten: x.ten, mst: x.mst, tt: x.con, pt: x.pt }));
  LS.ghep = () => {
    const o = dl(),
      B = o.bank.filter(b => b.use !== false),
      I = o.inv.filter(x => !x.bo && !LS.trung(x) && x.tt > 0).concat(LS.daGhi()),
      con = new Map(I.map(x => [x.id, x.tt]));
    B.forEach(b => {
      if (!b.tay) b.m = null;
    });
    B.forEach(b => {
      if (b.tay && b.m) b.m.inv.forEach(i => con.set(i, 0));
    });
    const mo = (b, x) => b.dir !== x.dir && (b.dir === 'in') === (x.dir === 'out') && (con.get(x.id) || 0) > 1,
      gan = (b, xs, k, why) => {
        b.m = { inv: xs.map(x => x.id), k, why, ten: xs[0].ten };
        let v = b.st;
        xs.forEach(x => {
          const u = Math.min(v, con.get(x.id));
          con.set(x.id, con.get(x.id) - u);
          v -= u;
        });
      };
    B.forEach(b => {
      b.c = nz(b.dg);
    });
    const free = () => B.filter(b => !b.m);
    // a. đúng tiền và có tên hoặc số hóa đơn
    free().forEach(b => {
      const c = I.filter(x => mo(b, x) && Math.abs(con.get(x.id) - b.st) <= 1)
        .map(x => [
          (coSo(b.dg, x.so) ? 2 : 0) + (coTen(b.dg, x.ten) ? 2 : 0) + (x.mst && b.c.includes(x.mst) ? 2 : 0),
          -ngayCach(x.ng, b.ng),
          x,
        ])
        .filter(q => q[0])
        .sort((p, q) => q[0] - p[0] || q[1] - p[1])[0];
      if (c)
        gan(
          b,
          [c[2]],
          'chac',
          c[0] >= 4 ? 'Đúng số tiền, đúng tên và số hóa đơn' : coSo(b.dg, c[2].so) ? 'Đúng số tiền và số hóa đơn' : 'Đúng số tiền và tên',
        );
    });
    // b. một lần trả nhiều hóa đơn của cùng một bên
    free().forEach(b => {
      const by = new Map();
      I.forEach(x => {
        if (mo(b, x) && x.ng <= D.addDays(b.ng, 31) && (coTen(b.dg, x.ten) || (x.mst && b.c.includes(x.mst)) || coSo(b.dg, x.so))) {
          const k = x.pt || x.mst || nz(x.ten);
          (by.get(k) || by.set(k, []).get(k)).push(x);
        }
      });
      for (const [k] of by) {
        const l = I.filter(x => mo(b, x) && (x.pt || x.mst || nz(x.ten)) === k && x.ng <= D.addDays(b.ng, 31))
          .sort((p, q) => (p.ng < q.ng ? -1 : 1))
          .slice(0, 14);
        let hit = null;
        const di = (i, v, a) => {
          if (hit || v < -1) return;
          if (Math.abs(v) <= 1 && a.length > 1) {
            hit = a;
            return;
          }
          for (let j = i; j < l.length && !hit; j++) di(j + 1, v - con.get(l[j].id), a.concat(l[j]));
        };
        di(0, b.st, []);
        if (hit) {
          gan(b, hit, 'chac', 'Cộng ' + hit.length + ' hóa đơn đúng bằng số tiền');
          return;
        }
      }
    });
    // c. một hóa đơn trả nhiều lần, gồm hóa đơn phí của chính ngân hàng
    I.filter(x => x.dir === 'in' && /ngan hang|bank/.test(nz(x.ten)) && con.get(x.id) > 1).forEach(x => {
      const l = free().filter(b => b.dir === 'out' && b.ng.slice(0, 7) === x.ng.slice(0, 7) && /(phi|fee|vat|sms|charge)/.test(b.c));
      if (l.length && Math.abs(l.reduce((s, b) => s + b.st, 0) - con.get(x.id)) <= 1)
        l.forEach(b => gan(b, [x], 'chac', 'Phí trong tháng đúng bằng hóa đơn của ngân hàng'));
    });
    // d. đúng tiền, chỉ có một khả năng
    free().forEach(b => {
      const c = I.filter(x => mo(b, x) && Math.abs(con.get(x.id) - b.st) <= 1 && ngayCach(x.ng, b.ng) <= 60);
      if (
        c.length === 1 &&
        free().filter(q => q.dir === b.dir && q.st === b.st && ngayCach(c[0].ng, q.ng) <= 60).length === 1 &&
        !LUONG.test(b.c)
      )
        gan(b, c, 'cothe', 'Chỉ đúng số tiền, nội dung không ghi tên hay số hóa đơn');
    });
    // e. có tên hoặc số hóa đơn, trả một phần hoặc trả gộp
    free().forEach(b => {
      const l = I.filter(x => mo(b, x) && x.ng <= D.addDays(b.ng, 31) && (coTen(b.dg, x.ten) || (coSo(b.dg, x.so) && x.tt > b.st))).sort(
        (p, q) => (p.ng < q.ng ? -1 : 1),
      );
      if (!l.length) return;
      const k = l[0].pt || l[0].mst || nz(l[0].ten),
        a = [];
      let v = b.st;
      for (const x of l)
        if ((x.pt || x.mst || nz(x.ten)) === k && v > 1) {
          a.push(x);
          v -= con.get(x.id);
        }
      gan(b, a, 'phan', v > 1 ? 'Đúng tên, trả nhiều hơn hóa đơn ' + f(v) : 'Đúng tên, trả một phần hoặc gộp nhiều lần');
    });
    const IX = new Map(o.inv.map(x => [x.id, x]));
    B.forEach(b => {
      if (b.m)
        b.m.inv.forEach(i => {
          const x = IX.get(i);
          if (x) x.sdg = b.dg;
        });
    });
    // f. còn lại: đoán theo nội dung
    B.forEach(b => {
      delete b.c;
      if (b.m || b.tay) return;
      const g = LS.doanSP(b);
      b.du = g.du;
      b.dt = g.dt || '';
      b.why = g.why;
      b.tenm = !b.dt && /^(131|331|141)$/.test(b.du) ? tenTu(b.dg) : '';
    });
    return LS.tomGhep();
  };
  const tenTu = dg => {
    let t = String(dg || '')
      .replace(/\[[^\]]*\]/g, ' ')
      .replace(/\b(FT|MB|IBFT|REF|TRACE|ND)[\w.:-]*\d[\w.:-]*/gi, ' ');
    const h = t.search(/\b(chuyen (khoan|tien)|ck|tt|thanh toan|tra (tien|no)|gui)\b/i),
      a = /\b(?:cho|tra|cua)\s+((?:ong|ba|anh|chi|cty|cong ty)\s+.+)$/i.exec(nz(t));
    t = a ? a[1] : h > 4 ? t.slice(0, h) : '';
    t = (KT.fix && KT.fix.guessName ? KT.fix.guessName(t) : t).replace(/^(ong|ba|anh|chi)\s+/i, '').trim();
    const w = t.split(/\s+/);
    if (w.length >= 2 && w.length <= 8 && !/\d/.test(t)) return t;
    // tên một chữ hoặc viết hoa đứng trước việc: “LOTUS chuyển dịch vụ đăng bài”
    const r = KT.ten35(dg);
    return r && !r.nguoi && r.ten.length >= 3 && !/\d/.test(r.ten) ? r.ten : '';
  };
  const LUONG = /(luong|salary|payroll|bhxh|bao hiem xa hoi|nop thue|nsnn|lai tien gui|vay)/;
  LS.doanSP = b => {
    const o = dl(),
      t = nz(b.dg),
      h = o.qt['sp|' + b.dir + '|' + t.replace(/\d+/g, '').slice(0, 24)];
    if (h) return { du: h, why: 'Như lần bạn đã chọn' };
    const Q =
      b.dir === 'out'
        ? [
            [/(tam ung)/, '141'],
            [/(luong|salary|payroll)/, '334'],
            [/(bhxh|bao hiem xa hoi|bhyt|bhtn)/, '3383'],
            [/(kinh phi cong doan|kpcd)/, '3382'],
            [/(gtgt|thue vat)/, tk('33311', '3331')],
            [/(tndn)/, '3334'],
            [/(tncn)/, '3335'],
            [/(nsnn|kho bac|mon bai|le phi|nop thue)/, '3338'],
            [/(tra lai vay|lai vay|thu lai)/, tk('6351', '635')],
            [/(goc vay|tra no vay|tra goc|thu no)/, tk('34111', '3411', '341')],
            [/(rut tien|rut tm|rut sec|atm|cash withdrawal)/, '111'],
            [/(^|[^a-z])(phi|fee|sms|charge)([^a-z]|$)/, tk('6428', '642')],
          ]
        : [
            [/(gop von|von gop)/, tk('4111', '411')],
            [/(lai tien gui|lai nhap goc|tra lai|interest|lai suat)/, '515'],
            [/(giai ngan|khe uoc|vay)/, tk('34111', '3411', '341')],
            [/(nop tien mat|nop tm|nop tien vao|nop tien)/, '111'],
            [/(hoan ung)/, '141'],
          ];
    for (const [re, a] of Q) if (re.test(t) && has(a)) return { du: a, why: 'Đoán theo nội dung' };
    const s = KT.imp.suggest(b, { tk: b.tk });
    if (s.du && !/^(64|6[23])/.test(s.du)) return s;
    return {
      du: b.dir === 'in' ? '131' : '331',
      dt: s.dt,
      why: 'Chưa rõ, tạm coi là ' + (b.dir === 'in' ? 'khách trả' : 'trả nhà cung cấp'),
      ro: 0,
    };
  };
  LS.tomGhep = () => {
    const o = dl(),
      B = o.bank.filter(b => b.use !== false);
    return {
      chac: B.filter(b => b.m && (b.m.k === 'chac' || b.tay)).length,
      xem: B.filter(b => b.m && b.m.k !== 'chac' && !b.tay).length,
      khong: B.filter(b => !b.m).length,
      bo: o.inv.filter(x => x.bo).length,
      tr: o.inv.filter(x => LS.trung(x)).length,
    };
  };
  /** hóa đơn đã có trong sổ (cùng chiều, ký hiệu, số) */
  let ck = null;
  const trongSo = () => {
    if (ck && ck.v === KT.version && ck.s === S()) return ck.m;
    const m = new Map();
    KT.invList().forEach(x => {
      const p = S().partners.find(q => q.code === x.pt),
        b = x.dir + '|' + xc.normKh(x.kh) + '|' + xc.normSo(x.hd);
      (m.get(b) || m.set(b, []).get(b)).push({ x, mst: p ? String(p.mst || '') : '', ten: p ? nz(p.name) : '' });
    });
    ck = { v: KT.version, s: S(), m };
    return m;
  };
  LS.trung = x => {
    const a = trongSo().get(x.dir + '|' + xc.normKh(x.kh) + '|' + xc.normSo(x.so));
    if (!a) return null;
    if (x.dir === 'out') return a[0].x;
    const h = a.find(q => (x.mst && q.mst === x.mst) || (q.ten && q.ten === nz(x.ten)) || (!q.mst && !q.ten));
    return h ? h.x : null;
  };
  /** sổ đã ghi thẳng chi phí, doanh thu bằng tiền cho đúng khoản này, chưa gắn hóa đơn: nếu ghi thêm hóa đơn sẽ thành hai lần */
  LS.daChiThang = x => {
    if (x.bo || LS.trung(x)) return null;
    const p = LS.timDT(x);
    return (
      S().journal.find(l => {
        if (l.tag || l.hd || l.vatOf || Math.abs(num(l.st) - x.tt) > 1) return false;
        const d = D.parse(l.ng);
        if (!d || ngayCach(d, x.ng) > 60) return false;
        const no = String(l.no),
          co = String(l.co),
          hop = x.dir === 'in' ? /^11/.test(co) && /^(15[236]|21|242|62|64)/.test(no) : /^11/.test(no) && /^(511|711)/.test(co);
        return hop && ((p && l.dt === p.code) || coTen(l.dg, x.ten) || coSo(l.dg, x.so));
      }) || null
    );
  };

  /* ================= 2c. GHI SỔ ================= */
  const LE = /(khach le|nguoi mua khong|khong lay hoa don|khong cung cap thong tin|ban le)/;
  const themDT = x => {
    let p = LS.timDT(x);
    if (p) {
      if (!p.mst && x.mst) p.mst = x.mst;
      return p.code;
    }
    const loai = x.dir === 'in' ? 'NCC' : 'KH',
      le = !x.mst && (!ruot(x.ten) || LE.test(nz(x.ten)));
    if (le) {
      p = S().partners.find(q => q.code === (loai === 'KH' ? 'KHLE' : 'NCCLE'));
      if (p) return p.code;
    }
    let code = le ? (loai === 'KH' ? 'KHLE' : 'NCCLE') : '';
    if (!code) {
      let i = 1;
      do {
        code = loai + String(i++).padStart(3, '0');
      } while (S().partners.some(q => q.code === code) || S().employees.some(q => q.code === code));
    }
    S().partners.push({
      code,
      name: (!le && x.ten) || (loai === 'KH' ? 'Khách lẻ' : 'Người bán lẻ'),
      type: loai,
      mst: x.mst || '',
      address: '',
      phone: '',
      lienHe: '',
      email: '',
      stk: '',
      nganHang: '',
      dieuKhoan: 0,
      hanMuc: 0,
      nhom: '',
    });
    return code;
  };
  const khauTru = (LS.khauTru = d => KT.tax.khauTru(d));
  /** tiền hàng, tiền thuế của một hóa đơn chia theo thuế suất: [{ ts, ck, th }] */
  LS.phanThue = (x, kt) => {
    let P = x.phan ? x.phan.map(q => ({ ts: /^\d+$/.test(q.ts) ? q.ts : 'KCT', ck: q.ck, th: q.th })) : null;
    if (!P) {
      if (x.ts === 'gop') {
        const r = x.th / x.ck;
        if (r > 0.08 && r < 0.1) {
          const b = rnd((x.th - 0.08 * x.ck) / 0.02);
          P = [{ ts: '10', ck: b, th: rnd(b * 0.1) }];
          P.push({ ts: '8', ck: x.ck - b, th: x.th - P[0].th });
        } else if (r > 0 && r < 0.1) {
          const t = r > 0.05 ? 10 : 8,
            b = Math.min(x.ck, rnd((x.th / t) * 100));
          P = [
            { ts: String(t), ck: b, th: x.th },
            { ts: 'KCT', ck: x.ck - b, th: 0 },
          ];
        } else P = [{ ts: '10', ck: x.ck, th: x.th }];
      } else P = [{ ts: x.th ? x.ts : x.ts === '0' ? '0' : kt ? 'KCT' : '', ck: x.ck, th: x.th }];
    }
    const sum = P.reduce((q, a) => [q[0] + a.ck, q[1] + a.th], [0, 0]);
    P[0].ck += x.ck - sum[0];
    P[0].th += x.th - sum[1];
    return P;
  };
  /** các dòng Sổ PS của một hóa đơn */
  LS.dongHD = (x, ct, pt) => {
    const c = LS.cach(x),
      kt = khauTru(x.ng),
      am = x.ck < 0 || (x.ck === 0 && x.th < 0),
      s = am ? -1 : 1,
      base = { ct, ng: x.ng, hd: x.so, kh: x.kh, nhd: x.ng, dt: pt, nth: 'Từ hóa đơn' },
      out = [],
      mua = x.dir === 'in',
      T = mua ? tkMua(c) : tk(c, '511'),
      no = mua ? '331' : '131',
      nd =
        (mua ? (am ? 'Giảm giá, trả lại hàng mua' : 'Mua') : am ? 'Giảm giá, trả lại hàng bán' : 'Bán') +
        ' ' +
        (x.hh ? String(x.hh).slice(0, 70) : mua ? 'theo hóa đơn' : 'theo hóa đơn') +
        ' – ' +
        (x.ten || 'khách lẻ');
    const P = LS.phanThue(x, kt);
    const them = x.tt - x.ck - x.th;
    const put = (a, b, v, dg, m) => {
      v = rnd(v * s);
      if (!v) return;
      if (v < 0) {
        [a, b] = [b, a];
        v = -v;
      }
      if (am) [a, b] = [b, a];
      out.push(Object.assign({}, base, { no: a, co: b, st: v, dg }, m));
    };
    P.forEach(q => {
      const m = { thue: q.ts, gt: Math.abs(q.ck) };
      if (mua) {
        put(T, no, q.ck + (kt ? 0 : q.th), nd, kt ? m : { thue: '' });
        if (kt)
          put(
            /^21/.test(T) ? tk('1332', '133') : tk('1331', '133'),
            no,
            q.th,
            'Thuế GTGT ' + (q.ts === 'KCT' ? '' : q.ts + '%') + ' – ' + nd,
            m,
          );
      } else {
        put(no, am ? tk('5213', '521') : T, q.ck, nd, m);
        put(no, tk('33311', '3331'), q.th, 'Thuế GTGT ' + (q.ts === 'KCT' ? '' : q.ts + '%') + ' – ' + nd, m);
      }
    });
    if (them && Math.abs(them) <= Math.max(2, Math.abs(x.tt) * 0.1))
      put(mua ? no && T : no, mua ? no : T, them, 'Phí, lệ phí, làm tròn trên hóa đơn – ' + nd, { thue: kt ? 'KCT' : '' });
    return out;
  };
  /** ghi mọi hóa đơn và dòng sổ phụ đang chờ. Trả { hd, sp, dong, noi } */
  LS.ghi = () => {
    const o = dl(),
      J = S().journal,
      r = { hd: 0, sp: 0, noi: 0, dong: 0 },
      lk = S().lockedUntil || '',
      mk = KT.imp.ctMaker(),
      so = new Map(),
      giu = [],
      n0 = J.length;
    KT.snapshot();
    LS.daGhi().forEach(x => so.set(x.id, x));
    o.inv
      .slice()
      .sort((a, b) => (a.ng < b.ng ? -1 : a.ng > b.ng ? 1 : 0))
      .forEach(x => {
        if (x.bo) return;
        if (lk && x.ng <= lk) {
          giu.push(x);
          return;
        }
        const cu = LS.trung(x);
        if (cu) {
          so.set(x.id, { pt: cu.pt, so: cu.hd, kh: cu.kh, tt: x.tt });
          return;
        }
        const c = LS.cach(x);
        if (x.cach) o.qt[x.dir + '|' + (x.mst || nz(x.ten))] = c;
        const th = x.noi === false ? null : LS.daChiThang(x),
          pt = themDT(x),
          ct = mk(x.dir === 'in' ? 'MH' : 'HD', +x.ng.slice(0, 4)),
          ls = LS.dongHD(x, ct, pt);
        if (th) {
          if (x.dir === 'in') th.no = '331';
          else th.co = '131';
          th.dt = pt;
          th.hd = x.so;
          th.kh = x.kh;
          th.thue = '';
          th.mod = D.today();
          r.noi++;
        }
        ls.forEach(l => {
          l.id = KT.newId();
          l.mod = D.today();
          J.push(l);
        });
        r.dong += ls.length;
        r.hd++;
        so.set(x.id, { pt, so: x.so, kh: x.kh, tt: x.tt });
      });
    const b2 = [];
    o.bank
      .slice()
      .sort((a, b) => (a.ng < b.ng ? -1 : a.ng > b.ng ? 1 : 0))
      .forEach(b => {
        if (b.use === false) return;
        if (lk && b.ng <= lk) {
          b2.push(b);
          return;
        }
        const xs = b.m ? b.m.inv.map(i => so.get(i)).filter(Boolean) : [];
        const du = b.m ? (b.dir === 'in' ? '131' : '331') : b.du;
        if (!du || !has(du)) {
          b2.push(b);
          return;
        }
        if (b.tay && !b.m) o.qt['sp|' + b.dir + '|' + nz(b.dg).replace(/\d+/g, '').slice(0, 24)] = du;
        const l = {
          id: KT.newId(),
          ct: b.ct && !J.some(q => q.ct === b.ct) ? b.ct : mk(b.dir === 'in' ? 'BC' : 'BN', +b.ng.slice(0, 4)),
          ng: b.ng,
          dg: b.dg || (b.dir === 'in' ? 'Thu tiền' : 'Chi tiền'),
          no: b.dir === 'in' ? b.tk : du,
          co: b.dir === 'in' ? du : b.tk,
          st: b.st,
          dt: xs.length
            ? xs[0].pt
            : b.dt || (b.tenm && /^(131|331)/.test(du) ? themDT({ dir: du[0] === '1' ? 'out' : 'in', ten: b.tenm, mst: '' }) : ''),
          nth: 'Từ sổ phụ',
          mod: D.today(),
        };
        if (xs.length) {
          l.hd = xs.map(x => x.so).join(', ');
          l.kh = [...new Set(xs.map(x => x.kh))].join(', ');
        }
        J.push(l);
        r.sp++;
        r.dong++;
      });
    {
      const sp = /(sao ke|giay bao (co|no)|uy nhiem chi|giay rut tien|danh sach chuyen khoan)/,
        hd = /(hoa don)/,
        tt = /(chung tu thanh toan|uy nhiem chi, giay bao no hoac sao ke)/,
        tra = new Set(
          J.slice(n0)
            .filter(l => (l.hd && /^112/.test(l.no + '|')) || (l.hd && /^112/.test(l.co)))
            .flatMap(l =>
              String(l.hd)
                .split(/\s*,\s*/)
                .map(h => l.dt + '|' + h),
            ),
        ),
        g = new Map();
      J.slice(n0).forEach(l => (g.get(l.ct + '|' + l.ng) || g.set(l.ct + '|' + l.ng, []).get(l.ct + '|' + l.ng)).push(l));
      const vd = (S().vdoc = S().vdoc || {});
      g.forEach(ls => {
        const l0 = ls[0],
          nh = l0.nth === 'Từ sổ phụ',
          kem = [];
        ls.forEach(l => {
          const id = KT.nvClassify(l);
          if (id)
            KT.nvDocs(id).forEach(x => {
              if (!kem.some(y => y.t === x.t)) {
                const t = nz(x.t);
                kem.push({
                  t: x.t,
                  r: !!x.r,
                  ok: nh ? sp.test(t) : (hd.test(t) && !/hop dong/.test(t)) || (tt.test(t) && tra.has(l.dt + '|' + l.hd)),
                });
              }
            });
        });
        if (kem.length) vd[KT.vdk(l0.ct, l0.ng)] = { kem, goc: kem.some(k => k.r) && kem.every(k => !k.r || k.ok) };
      });
    }
    if (J.slice(n0).some(l => /^156/.test(l.no))) {
      const c = S().company;
      c.gvSkip = c.gvSkip || {};
      J.slice(n0).forEach(l => {
        c.gvSkip[l.ng.slice(0, 7)] = 1;
      });
    } // giá vốn hỏi ở bước Kết chuyển trong kỳ, không ước tính bán hết
    o.inv = giu;
    o.bank = b2;
    KT.logAct('Ghi sổ từ sổ phụ và hóa đơn: ' + r.hd + ' hóa đơn, ' + r.sp + ' dòng sổ phụ', r.dong, true);
    KT.touch(true);
    r.giu = giu.length + b2.length;
    return r;
  };

  /* ================= 3. CÔNG NỢ TỪNG HÓA ĐƠN ================= */
  /** hóa đơn đã ghi và số còn phải trả, phải thu. Dòng thu, chi có số hóa đơn thì trừ đúng tờ đó; còn lại trừ vào tờ cũ trước */
  LS.congNo = () => {
    const P = new Map(S().partners.map(p => [p.code, p])),
      IV = KT.invList().filter(x => !/^(tuchoi_ma|bithaythe)$/.test(x.st)),
      out = IV.map(x => {
        const p = P.get(x.pt) || {},
          t = x.lines.reduce((s, l) => {
            const a = x.dir === 'in' ? '331' : '131',
              no = String(l.no),
              co = String(l.co);
            return (
              s +
              (x.dir === 'in' ? (co.startsWith(a) ? 1 : no.startsWith(a) ? -1 : 0) : no.startsWith(a) ? 1 : co.startsWith(a) ? -1 : 0) *
                num(l.st)
            );
          }, 0);
        return {
          key: x.key,
          dir: x.dir,
          hd: x.hd,
          kh: x.kh,
          ng: x.ng,
          pt: x.pt,
          ten: p.name || '',
          mst: String(p.mst || ''),
          tt: rnd(t),
          con: rnd(t),
          pay: [],
        };
      });
    const by = new Map();
    out.forEach(x => {
      const k = x.dir + '|' + x.pt;
      (by.get(k) || by.set(k, []).get(k)).push(x);
    });
    by.forEach(l => l.sort((a, b) => (a.ng < b.ng ? -1 : 1)));
    const du = new Map();
    KT.compute().lines.forEach(l => {
      const s = l.src || l;
      if (l.no.startsWith('331') && !l.co.startsWith('331') && !IVdong(s)) tru('in', l.dn || l.pt, l.amt, s, l);
      if (l.co.startsWith('131') && !l.no.startsWith('131') && !IVdong(s)) tru('out', l.dc || l.pt, l.amt, s, l);
    });
    function IVdong(s) {
      return IVset.has(s.id);
    }
    function tru(d, pt, v, s, l) {
      const a = by.get(d + '|' + (pt || '')) || [];
      if (s.hd)
        String(s.hd)
          .split(/\s*,\s*/)
          .forEach(h =>
            a.forEach(x => {
              if (v > 0 && x.con > 0 && xc.normSo(x.hd) === xc.normSo(h)) {
                const u = Math.min(v, x.con);
                x.con -= u;
                v -= u;
                x.pay.push([l.ct, u]);
              }
            }),
          );
      if (v > 0) du.set(d + '|' + (pt || ''), (du.get(d + '|' + (pt || '')) || 0) + v);
    }
    du.forEach((v, k) => {
      (by.get(k) || []).forEach(x => {
        if (v > 0 && x.con > 0) {
          const u = Math.min(v, x.con);
          x.con -= u;
          v -= u;
          x.pay.push(['', u]);
        }
      });
    });
    return out;
  };
  let ivs = null;
  const IVset = {
    has: id => {
      if (!ivs || ivs.v !== KT.version || ivs.s !== S()) {
        const s = new Set();
        KT.invList().forEach(x => x.lines.forEach(l => s.add(l.id)));
        ivs = { v: KT.version, s: S(), set: s };
      }
      return ivs.set.has(id);
    },
  };

  /* ================= 4. SỐ DƯ ĐẦU KỲ ================= */
  const op = (t, dt) =>
    S()
      .opening.filter(o => String(o.tk).startsWith(t) && (dt == null || (o.dt || '') === dt))
      .reduce((s, o) => s + num(o.no) - num(o.co), 0);
  LS.duDau = op;
  LS.dauKy = KT.lop(() => {
    const o = dl(),
      c = S().company,
      fy = c.fyStart || '',
      ngay = D.parse(c.ngayDangKy) || '',
      moi = o.bo.moi || (ngay && fy && ngay >= fy),
      R = [],
      tien = new Map();
    o.sp
      .slice()
      .sort((a, b) => (a.from < b.from ? -1 : 1))
      .forEach(s => {
        if (s.open != null && !tien.has(s.tk) && s.from.slice(0, 4) === fy.slice(0, 4)) tien.set(s.tk, s);
      });
    const add = (k, t, de, vi, x) =>
      R.push(
        Object.assign({ k, t, de: rnd(de || 0), vi, co: 'N', da: op(k.split('|')[0], k.includes('|') ? k.split('|')[1] : null) }, x || {}),
      );
    if (!tien.size) add('112', 'Tiền gửi ngân hàng', 0, 'Lấy số dư đầu trên sổ phụ');
    tien.forEach((s, t) =>
      add(
        t,
        'Tiền gửi ' + (s.ten || 'ngân hàng') + (tien.size > 1 ? ' (TK ' + t + ')' : ''),
        s.open,
        'Sổ phụ từ ' + D.fmt(s.from) + ' bắt đầu với số này',
        { chac: 1 },
      ),
    );
    const q = LS.quy();
    add(
      '111',
      'Tiền mặt trong két',
      Math.max(0, op('111') - Math.min(0, q.min)) || op('111'),
      q.min < -0.5
        ? 'Để trống thì quỹ thiếu ' + f(-q.min) + ' vào ' + D.fmt(q.at) + '. Chỉ nhập nếu lúc đó thật sự có tiền'
        : 'Số tiền đếm được cuối kỳ trước',
    );
    add('133', 'Thuế GTGT còn được khấu trừ', 0, 'Chỉ tiêu [43] của tờ khai kỳ cuối năm trước', { tk: tk('1331', '133') });
    add('156', 'Hàng còn trong kho', 0, 'Theo biên bản kiểm kê cuối kỳ trước', { ts: S().opening.some(x => /^156/.test(x.tk) && x.vt) });
    const F = KT.fill.opening().filter(e => e.kind === 'Công nợ' || e.kind === 'Khác'),
      pn = d =>
        (
          S()
            .partners.concat(S().employees)
            .find(p => p.code === d) || {}
        ).name || d;
    S()
      .opening.filter(x => /^(131|331|334|141)/.test(x.tk) && num(x.no) - num(x.co))
      .forEach(x => {
        if (!F.some(e => e.tk === x.tk && (e.dt || '') === (x.dt || '')))
          F.push({ tk: x.tk, dt: x.dt || '', amt: 0, side: num(x.no) > num(x.co) ? 'N' : 'C' });
      });
    F.forEach(e => {
      if (/^(133|111|112)/.test(e.tk) || !(e.dt || e.kind === 'Khác' || e.tk === '334')) return;
      const no =
        e.tk === '131'
          ? 'Khách nợ từ trước: '
          : e.tk === '331'
            ? 'Nợ nhà cung cấp từ trước: '
            : e.tk === '334'
              ? 'Còn nợ lương '
              : e.tk === '141'
                ? 'Tạm ứng chưa hoàn '
                : 'Từ kỳ trước, ' + KT.acc.name(e.tk).toLowerCase() + ' ';
      const cu = Math.abs(op(e.tk, e.kind === 'Khác' ? null : e.dt || ''));
      add(
        e.tk + (e.kind === 'Khác' ? '' : '|' + (e.dt || '')),
        (no + (e.dt ? pn(e.dt) : '')).trim().replace(/:$/, ''),
        e.tk === '334' ? cu : cu + (e.amt || 0),
        e.amt
          ? e.tk === '334'
            ? 'Đã trả ' + f(e.amt) + ' tiền lương. Chỉ nhập phần lương của năm trước trả sang năm nay'
            : e.tk === '131'
              ? 'Khách trả ' + f(e.amt) + ' nhưng không có hóa đơn trong kỳ. Để trống nếu là tiền ứng trước'
              : e.tk === '331'
                ? 'Đã trả ' + f(e.amt) + ' nhưng không có hóa đơn trong kỳ. Để trống nếu là ứng trước hoặc chưa nhận hóa đơn'
                : 'Đã chi nhiều hơn phát sinh ' + f(e.amt)
          : 'Đã khai',
        { co: e.side, hoi: 1 },
      );
    });
    add('4111', 'Vốn chủ sở hữu đã góp', -op('411') || num(c.vonDieuLe), 'Vốn thực góp tính đến đầu kỳ', {
      co: 'C',
      tk: tk('4111', '411'),
    });
    return { moi, rows: R, lech: rnd(S().opening.reduce((s, x) => s + num(x.no) - num(x.co), 0)) };
  });
  /** ghi số dư đầu kỳ: v = { khóa dòng: số tiền }. Phần chênh lệch đưa vào lợi nhuận năm trước */
  LS.ghiDauKy = v => {
    KT.snapshot();
    const R = LS.dauKy().rows;
    let O = S().opening;
    R.forEach(r => {
      if (v[r.k] == null || r.ts) return;
      if (r.da && Math.abs(num(v[r.k]) - Math.abs(r.da)) < 0.5) return;
      /* không đổi số thì giữ nguyên tài khoản chi tiết đã khai */ const [t, dt] = r.k.includes('|') ? r.k.split('|') : [r.k, null],
        a = rnd(num(v[r.k])),
        T =
          r.tk ||
          (O.filter(o => String(o.tk).startsWith(t) && !o.vt).length === 1 ? O.find(o => String(o.tk).startsWith(t) && !o.vt).tk : t);
      O = O.filter(o => !(String(o.tk).startsWith(t) && (dt == null || (o.dt || '') === dt) && !o.vt));
      if (a) O.push({ tk: T, dt: dt || '', vt: '', sl: '', no: r.co === 'N' ? a : 0, co: r.co === 'C' ? a : 0 });
    });
    const ln = tk('4211', '421');
    O = O.filter(o => !String(o.tk).startsWith('421'));
    const d = rnd(O.reduce((s, x) => s + num(x.no) - num(x.co), 0));
    if (d) O.push({ tk: ln, dt: '', vt: '', sl: '', no: d < 0 ? -d : 0, co: d > 0 ? d : 0 });
    S().opening = O;
    dl().bo.dauky = 1;
    KT.logAct('Ghi số dư đầu kỳ', O.length, true);
    KT.touch(true);
    return d;
  };

  /* ================= 5. TIỀN MẶT ================= */
  /** quỹ tiền mặt thấp nhất trong thời gian đã có số liệu */
  LS.quy = () => {
    const L = KT.compute(),
      a = L.byAcc.get('111') || [],
      q = L.openTbl('111');
    let b = q.n - q.c,
      min = b,
      at = L.first || '',
      dau = '';
    for (let i = 0; i < a.length;) {
      const d = a[i].l.date;
      for (; i < a.length && a[i].l.date === d; i++) b += a[i].s === 'N' ? a[i].l.amt : -a[i].l.amt;
      if (b < -0.5 && !dau) dau = d;
      if (b < min) {
        min = b;
        at = d;
      }
    }
    return { min: rnd(min), at, dau, cuoi: rnd(b), co: a.length > 0 };
  };
  LS.nguong = () => num(((S().legal || {}).tndn || {}).nguongTienMat) || 5e6;
  /** hóa đơn chưa thấy tiền ở ngân hàng: hỏi trả cách nào. goi = gợi ý */
  LS.tienMat = () => {
    const o = dl(),
      ng = LS.nguong(),
      ngày = {},
      A1 = LS.congNo().filter(x => x.con > 1 && x.tt > 0);
    A1.forEach(x => {
      if (x.dir === 'in') {
        const k = x.pt + '|' + x.ng;
        ngày[k] = (ngày[k] || 0) + x.con;
      }
    });
    return A1.map(x => {
      const lon = x.dir === 'in' && ngày[x.pt + '|' + x.ng] >= ng,
        le = x.dir === 'out' && (x.pt === 'KHLE' || !x.mst);
      return Object.assign(x, { lon, goi: x.dir === 'in' ? (lon ? 'no' : 'tm') : le ? 'tm' : 'no', tl: o.tm[x.key] || '' });
    });
  };
  /** chủ sở hữu trong danh mục; chưa có thì tạo để sổ chi tiết có tên */
  const chuSH = () => {
    const p = S().partners.find(x => x.type === 'CSH');
    if (p) return p.code;
    let i = 1,
      c;
    do {
      c = 'CSH' + String(i++).padStart(2, '0');
    } while (S().partners.some(x => x.code === c));
    S().partners.push({
      code: c,
      name: 'Chủ sở hữu',
      type: 'CSH',
      mst: '',
      address: '',
      phone: '',
      lienHe: '',
      email: '',
      stk: '',
      nganHang: '',
      dieuKhoan: 0,
      hanMuc: 0,
      nhom: '',
      vonCK: 0,
    });
    return c;
  };
  /** ghi cách trả: chon = { khóa hóa đơn: 'tm' tiền mặt | 'ho' người khác trả hộ | 'no' còn nợ } */
  LS.ghiTienMat = chon => {
    const o = dl(),
      mk = KT.imp.ctMaker(),
      r = { tm: 0, ho: 0, no: 0, tien: 0 };
    KT.snapshot();
    LS.tienMat().forEach(x => {
      const c = chon[x.key];
      if (!c) return;
      o.tm[x.key] = c;
      r[c]++;
      if (c === 'no') return;
      const y = +x.ng.slice(0, 4),
        mua = x.dir === 'in',
        l = { id: KT.newId(), ng: x.ng, hd: x.hd, kh: x.kh, dt: x.pt, st: x.con, nth: 'Trả hóa đơn', mod: D.today() };
      if (c === 'tm') {
        l.ct = mk(mua ? 'PC' : 'PT', y);
        l.dg = (mua ? 'Trả tiền mặt hóa đơn ' : 'Thu tiền mặt hóa đơn ') + x.hd + ' – ' + x.ten;
        l.no = mua ? '331' : '111';
        l.co = mua ? '111' : '131';
      } else {
        l.ct = mk('BT', y);
        l.dg = 'Chủ sở hữu trả hộ hóa đơn ' + x.hd + ' – ' + x.ten;
        l.no = '331';
        l.co = tk('3388', '338');
        l.dn = x.pt;
        l.dc = chuSH();
      }
      r.tien += x.con;
      S().journal.push(l);
    });
    KT.logAct('Ghi cách trả tiền của hóa đơn', r.tm + r.ho, true);
    KT.touch(true);
    return r;
  };
  /** bù quỹ thiếu: cach = 'von' góp vốn | 'muon' mượn chủ sở hữu | 'dau' có sẵn đầu kỳ */
  LS.buQuy = (cach, st, ngay) => {
    const q = LS.quy();
    st = rnd(num(st)) || -q.min;
    if (!(st > 0)) return 'Chưa có số tiền';
    KT.snapshot();
    if (cach === 'dau') {
      const O = S().opening,
        x = O.find(o => String(o.tk).startsWith('111'));
      if (x) x.no = num(x.no) + st;
      else O.push({ tk: '111', dt: '', vt: '', sl: '', no: st, co: 0 });
      const l = O.find(o => String(o.tk).startsWith('421'));
      if (l) {
        const d = num(l.co) - num(l.no) + st;
        l.co = Math.max(0, d);
        l.no = Math.max(0, -d);
      } else O.push({ tk: tk('4211', '421'), dt: '', vt: '', sl: '', no: 0, co: st });
    } else {
      const ng = D.parse(ngay) || q.dau || q.at,
        chu = chuSH();
      S().journal.push({
        id: KT.newId(),
        ct: A.nextCt('PT', +ng.slice(0, 4)),
        ng,
        dg: cach === 'von' ? 'Chủ sở hữu góp vốn bằng tiền mặt' : 'Mượn tiền chủ sở hữu nhập quỹ',
        no: '111',
        co: cach === 'von' ? tk('4111', '411') : tk('3388', '338'),
        st,
        dt: chu,
        nth: 'Bù quỹ',
        mod: D.today(),
      });
    }
    KT.logAct('Bù quỹ tiền mặt ' + f(st), 1, true);
    KT.touch(true);
    return '';
  };

  /* ================= 6. TRONG KỲ: giá vốn, tài sản ================= */
  /** hàng, nguyên liệu mua trong năm không theo mã hàng */
  LS.kho = y => {
    const L = KT.compute(),
      [a, b] = D.yRange(y),
      T = A.tagOf('gv', String(y));
    return ['156', '152']
      .map(t => {
        let vao = 0,
          ra = 0,
          vt = 0;
        L.lines.forEach(l => {
          if (l.date < a || l.date > b || l.tag === T) return;
          if (l.no.startsWith(t)) {
            vao += l.amt;
            if (l.vt) vt++;
          }
          if (l.co.startsWith(t)) ra += l.amt;
        });
        const dau = L.balBefore(t, a);
        return { t, dau: rnd(dau), vao: rnd(vao), ra: rnd(ra), vt, co: Math.abs(dau) + vao > 0.5 };
      })
      .filter(x => x.co);
  };
  /** giá vốn cả năm chia về từng tháng theo doanh thu, không để kho âm ở tháng nào. S.ls.gv[y] = { k: 'het' | 'ton' | 'tyle' | 'hang', v156, v152, p } */
  LS.giaVon = y => {
    const g = dl().gv[y],
      tag = A.tagOf('gv', String(y)),
      out = { tag, lines: [], loi: '' };
    if (!g || g.k === 'hang') return out;
    const L = KT.compute(),
      J0 = l => l.tag !== tag,
      ms = Array.from({ length: 12 }, (_, i) => y + '-' + String(i + 1).padStart(2, '0')),
      rev = ms.map(m => {
        let s = 0;
        L.lines.forEach(l => {
          if (l.date.slice(0, 7) !== m || l.close) return;
          if (/^511/.test(l.co)) s += l.amt;
          if (/^(511|521)/.test(l.no) && !/^(911|521)/.test(l.co)) s -= l.amt;
        });
        return Math.max(0, s);
      }),
      R = rev.reduce((a, b) => a + b, 0),
      cuoi = L.last || '';
    if (!R) {
      out.loi = 'Chưa có doanh thu trong năm nên chưa có giá vốn';
      return out;
    }
    LS.kho(y).forEach(k => {
      const net = ms.map(m => {
          let v = 0;
          L.lines.forEach(l => {
            if (l.date.slice(0, 7) !== m || !J0(l)) return;
            if (l.no.startsWith(k.t)) v += l.amt;
            if (l.co.startsWith(k.t)) v -= l.amt;
          });
          return v;
        }),
        co = k.dau + net.reduce((a, b) => a + b, 0),
        con = g.k === 'ton' ? num(g['v' + k.t]) : 0,
        C = g.k === 'tyle' && k.t === '156' ? Math.min(co, R * (1 - num(g.p) / 100)) : co - con;
      if (C < -0.5) {
        out.loi = 'Hàng tồn cuối kỳ ' + f(con) + ' lớn hơn tổng hàng có trong kỳ ' + f(co);
        return;
      }
      if (C <= 0.5) return;
      let ton = k.dau,
        da = 0,
        dich = 0;
      const iz = rev.reduce((z, r, i) => (r > 0 ? i : z), 0);
      ms.forEach((m, i) => {
        ton += net[i];
        dich += (C * rev[i]) / R;
        let min = ton;
        let s = ton;
        for (let j = i + 1; j < 12; j++) {
          s += net[j];
          if (s < min) min = s;
        }
        let v = Math.min(dich - da, Math.max(0, min));
        if (i === iz) v = Math.min(C - da, Math.max(0, min));
        v = rnd(v);
        if (v <= 0 || !rev[i]) return;
        da += v;
        ton -= v;
        out.lines.push({
          ct: 'GV' + String(y).slice(2) + '-' + m.slice(5),
          ng: D.eom(m) > cuoi && cuoi.slice(0, 7) === m ? D.eom(m) : D.eom(m),
          no: k.t === '152' ? '621' : '632',
          co: k.t,
          st: v,
          dg: (k.t === '152' ? 'Nguyên liệu đã dùng' : 'Giá vốn hàng bán') + ' tháng ' + m.slice(5) + '/' + y,
          nth: 'Tự động',
        });
      });
      const thieu = rnd(C - da);
      if (thieu > 1) out.loi = 'Còn ' + f(thieu) + ' chưa phân được: hàng mua sau tháng bán cuối cùng, coi như còn tồn';
    });
    return out;
  };
  LS.datGV = (y, g) => {
    const o = dl();
    KT.snapshot();
    o.gv[y] = g;
    const c = S().company;
    c.gvSkip = c.gvSkip || {};
    for (let i = 1; i <= 12; i++) c.gvSkip[y + '-' + String(i).padStart(2, '0')] = 1;
    if (g.k === 'hang') for (let i = 1; i <= 12; i++) delete c.gvSkip[y + '-' + String(i).padStart(2, '0')];
    const t = A.tagOf('gv', String(y));
    S().journal = S().journal.filter(l => l.tag !== t);
    KT.touch(true);
    const r = LS.giaVon(y);
    r.lines.forEach(l => {
      l.tag = t;
      l.id = KT.newId();
      l.mod = D.today();
      S().journal.push(l);
    });
    KT.logAct('Tính giá vốn năm ' + y, r.lines.length, true);
    KT.touch(true);
    KT.autoResync();
    return r;
  };
  /** tài sản, đồ dùng đã ghi 211, 242 mà chưa khai thời gian dùng nên chưa khấu hao, phân bổ được */
  LS.taiSan = () => {
    const as = S().assets,
      pp = S().prepaids,
      dung = new Set();
    return S()
      .journal.filter(l => !l.tag && num(l.st) > 0 && /^(21[123]|242)/.test(l.no) && !/^(21|242|24)/.test(l.co))
      .filter(l => {
        const a = /^242/.test(l.no) ? pp : as,
          st = num(l.st),
          h = a.find(
            x =>
              !dung.has(x) &&
              ((l.ts && x.code === l.ts) || (x.ct && KT.vkey(x.ct) === KT.vkey(l.ct)) || Math.abs(num(x.nguyenGia || x.gia) - st) < 1),
          );
        if (h) {
          dung.add(h);
          return false;
        }
        return true;
      })
      .map(l => ({
        id: l.id,
        ct: l.ct,
        ng: D.parse(l.ng),
        dg: l.dg,
        st: num(l.st),
        no: l.no,
        ts: /^21/.test(l.no),
        thang: /^21/.test(l.no) ? 60 : 12,
      }));
  };
  LS.ghiTaiSan = ds => {
    KT.snapshot();
    const ma = (a, p) => {
      let i = 1,
        c;
      do {
        c = p + String(i++).padStart(3, '0');
      } while (a.some(x => x.code === c));
      return c;
    };
    ds.forEach(d => {
      const l = S().journal.find(x => x.id === d.id);
      if (!l || !(d.thang > 0)) return;
      const ten = String(l.dg || '')
        .replace(/^Mua /, '')
        .slice(0, 90);
      if (/^21/.test(l.no)) {
        const c = ma(S().assets, 'TS');
        S().assets.push({
          code: c,
          name: ten,
          nhom: l.no.slice(0, 3),
          nguyenGia: num(l.st),
          thang: d.thang,
          batDau: D.parse(l.ng),
          tkChiPhi: d.cp || '642',
          ct: l.ct,
        });
        l.ts = c;
      } else
        S().prepaids.push({
          code: ma(S().prepaids, 'CP'),
          name: ten,
          gia: num(l.st),
          thang: d.thang,
          tu: D.parse(l.ng),
          tkChiPhi: d.cp || '642',
          ct: l.ct,
        });
    });
    KT.logAct('Khai tài sản, đồ dùng để khấu hao, phân bổ', ds.length, true);
    KT.touch(true);
  };

  /* ================= 7. CUỐI KỲ ================= */
  LS.thang = y =>
    [
      ...new Set(
        S()
          .journal.filter(l => !l.tag)
          .map(l => (D.parse(l.ng) || '').slice(0, 7)),
      ),
    ]
      .filter(m => m.slice(0, 4) === String(y))
      .sort();
  /** chạy đủ bút toán trong kỳ và cuối kỳ, lặp đến khi số không đổi */
  LS.ketChuyen = () => {
    const d = KT.autoRunAll();
    KT.autoHold(() => {
      for (let i = 0; i < 4; i++) if (!KT.autoResync().length) break;
    });
    return d;
  };
  LS.tinhKC = y => {
    const ms = LS.thang(y),
      r = KT.kcTable().filter(x => x.m.slice(0, 4) === String(y) && ms.includes(x.m));
    return {
      n: ms.length,
      chua: r.filter(x => x.st === 'chưa' || x.st === 'lệch').map(x => x.m),
      cho: r.filter(x => x.st === 'chờ').map(x => x.ky)[0] || null,
      rows: r,
      tndn: A.exists(A.tagOf('tndn', String(y))),
    };
  };

  /* ================= 8. CHỨNG TỪ CÒN THIẾU ================= */
  const TUIN =
    /(phieu thu|phieu chi|phieu nhap|phieu xuat|bang (thanh toan|tinh|phan bo|cham cong)|chung tu ke toan|phieu ke toan|giay de nghi)/;
  /** gom giấy tờ còn thiếu theo tên giấy: { t, n, bb, in: phần mềm in được, ds: [khóa chứng từ] } */
  LS.giayTo = (a, b) => {
    const r = KT.rep.dangKy(a, b).rows,
      m = new Map();
    r.filter(x => !x.auto).forEach(x =>
      (x.kem || []).forEach(k => {
        if (k.ok) return;
        const g = m.get(k.t) || m.set(k.t, { t: k.t, n: 0, bb: 0, in: TUIN.test(nz(k.t)), ds: [] }).get(k.t);
        g.n++;
        if (k.r) g.bb++;
        g.ds.push(x.id);
      }),
    );
    return [...m.values()].sort((p, q) => q.bb - p.bb || q.n - p.n);
  };
  LS.danhDau = (t, a, b) => {
    KT.snapshot();
    let n = 0;
    KT.rep.dangKy(a, b).rows.forEach(x => {
      if (x.auto || !x.kem || !x.kem.some(k => k.t === t && !k.ok)) return;
      KT.datGiay(x.id, t, true);
      n++;
    });
    KT.logAct('Đánh dấu đã có: ' + t, n);
    KT.touch(true);
    return n;
  };
  /** bộ sổ tối thiểu phải in: mã mục của Trung tâm in */
  LS.boSo = y => {
    const c = KT.cheDo(y),
      L = KT.compute(),
      [a, b] = D.yRange(y),
      co = t => L.lines.some(l => l.date >= a && l.date <= b && (l.no.startsWith(t) || l.co.startsWith(t))) || Math.abs(op(t)) > 0.5;
    if (KT.SOCD[c])
      return KT.soPhaiMo(c, y)
        .can.map(k => 'cd_' + k)
        .concat(c === '58' ? ['b01', 'b02'] : [], co('211') && c === '58' ? ['cd_S4b'] : []);
    return ['nk', 'sc'].concat(
      co('111') ? 'qt' : [],
      co('112') ? 'qg' : [],
      co('131') || co('331') ? 'cn' : [],
      co('15') ? 'nxt' : [],
      co('211') || co('213') ? 'tscd' : [],
      c === '133' ? ['f01'] : ['tk'],
      'b01',
      'b02',
      'b03',
      'b09',
      'tn',
    );
  };
  /** trạng thái 8 bước, luôn tính lại từ sổ nên việc làm ở màn hình khác cũng được nhận */
  LS.buoc = y => {
    const o = dl(),
      J = S().journal,
      co = J.some(l => !l.tag),
      g = o.bank.length + o.inv.filter(x => !x.bo).length,
      kho = LS.kho(y),
      kc = co ? LS.tinhKC(y) : { chua: [], n: 0 },
      q = co ? LS.quy() : { min: 0 },
      tm = co ? LS.tienMat().filter(x => !x.tl) : [],
      ts = LS.taiSan(),
      lech = Math.abs(S().opening.reduce((s, x) => s + num(x.no) - num(x.co), 0)) > 0.5,
      gt = co ? LS.giayTo(...D.yRange(y)).reduce((s, x) => s + x.bb, 0) : 0,
      thieuGV = kho.some(k => !k.vt && k.dau + k.vao - k.ra > 0.5 && !o.gv[y]) && J.some(l => /^511/.test(l.co));
    const B = [];
    const b = (k, t, xong, viec, cho) => B.push({ k, t, xong, viec, cho });
    b('dua', 'Đưa sổ phụ và hóa đơn vào', co || g > 0, co || g ? '' : 'Chưa có dữ liệu');
    b('ghep', 'Ghép trùng và ghi sổ', co && !g, g ? g + ' dòng chờ ghi' : co ? '' : 'Chưa đến');
    b(
      'dauky',
      'Số dư đầu kỳ',
      co && !lech && !!(o.bo.dauky || o.bo.moi || S().opening.length || +(S().company.fyStart || '').slice(0, 4) < y),
      lech ? 'Số dư đầu kỳ chưa cân' : co ? 'Chưa khai' : 'Chưa đến',
    );
    b(
      'tien',
      'Tiền mặt',
      co && !tm.length && q.min > -0.5,
      q.min < -0.5 ? 'Quỹ thiếu ' + f(-q.min) : tm.length ? tm.length + ' hóa đơn chưa rõ cách trả' : 'Chưa đến',
    );
    b('giay', 'Chứng từ bổ sung', co && !gt, gt ? 'Thiếu ' + gt + ' giấy bắt buộc' : 'Chưa đến');
    b(
      'trong',
      'Kết chuyển trong kỳ',
      co && !ts.length && !thieuGV,
      thieuGV ? 'Chưa có giá vốn' : ts.length ? ts.length + ' tài sản chưa khai thời gian dùng' : 'Chưa đến',
    );
    b(
      'cuoi',
      'Kết chuyển cuối kỳ',
      co && kc.n > 0 && !kc.chua.length,
      kc.chua.length ? kc.chua.length + ' tháng chưa kết chuyển' : 'Chưa đến',
      kc.cho,
    );
    b('in', 'In bộ sổ', false, co && kc.n && !kc.chua.length ? 'Sẵn sàng in' : 'Chưa đến');
    return B;
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
