// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== THUẾ: GTGT (01/GTGT, 04/GTGT), TNDN (tạm nộp quý + quyết toán 03/TNDN), môn bài, lịch nghĩa vụ ===== */
(function (G) {
  'use strict';
  const KT = G.KT,
    D = KT.d;
  const T = (KT.tax = {});
  const isRev = a => /^(5|711)/.test(a);
  const RATES = { 10: 0.1, 8: 0.08, 5: 0.05, 0: 0 };
  const nearestRate = (tax, base) => {
    if (!base || !tax) return null;
    const r = tax / base;
    let best = null,
      d = 1;
    for (const k of ['10', '8', '5', '0']) {
      const e = Math.abs(r - RATES[k]);
      if (e < d) {
        d = e;
        best = k;
      }
    }
    return d < 0.012 ? best : null;
  };

  /* ---------- kỳ khai ---------- */
  T.periods = (kind, from, to) => {
    // danh sách kỳ liên tiếp phủ [from,to]
    const out = [];
    let cur = from;
    while (cur <= to) {
      const ym = D.ym(cur);
      let a, b, label, key;
      if (kind === 'quy') {
        const y = D.year(cur),
          q = D.quarter(ym);
        [a, b] = D.qRange(y, q);
        label = 'Quý ' + q + '/' + y;
        key = y + '-Q' + q;
      } else {
        a = D.bom(ym);
        b = D.eom(ym);
        label = 'Tháng ' + ym.slice(5) + '/' + ym.slice(0, 4);
        key = ym;
      }
      out.push({ from: a, to: b, label, key });
      cur = D.addDays(b, 1);
    }
    if (!out.length && D.parse(to || from)) return T.periods(kind, to || from, to || from); // khoảng ngược (from > to): trả về kỳ chứa ngày cuối, tránh lỗi đọc .from
    return out;
  };
  T.deadline = (kind, per, type) => {
    // hạn nộp hồ sơ khai thuế theo kỳ
    if (kind === 'quy') {
      const m = D.addMonths(D.ym(per.to), 1);
      return D.nextWorkday(D.eom(m));
    }
    return D.nextWorkday(D.addDays(per.to, 20));
  };

  /* TNCN (Luật QLT 108/2025 + TT 89/2026): từ 01/07/2026 khai TNCN của người khấu trừ theo QUÝ; trước đó theo tháng/quý tùy lựa chọn */
  T.periodsTN = (from, to) => {
    const cut = (KT.S.legal.tncn || {}).quyTu || '2026-07-01',
      kind = KT.S.company.kyTNCN;
    const out = [];
    if (from < cut) out.push(...T.periods(kind, from, to < cut ? to : D.addDays(cut, -1)));
    if (to >= cut) out.push(...T.periods('quy', from > cut ? from : cut, to));
    return out.length ? out : T.periods('quy', to || from, to || from);
  };
  T.deadlineTN = per => T.deadline(D.diff(per.from, per.to) > 45 ? 'quy' : 'thang', per);

  /* ---------- GTGT ---------- */
  /** tiền cơ quan thuế hoàn (Có 133): đã trừ ở chỉ tiêu [42] của kỳ đề nghị, không phải điều chỉnh giảm thuế đầu vào */
  T.laHoan = l => {
    if (!/^133/.test(l.co || '') || !/^(11|1388)/.test(l.no || '') || l.hd) return false;
    const t = KT.imp.norm(l.dg || '');
    return /hoan .*(thue|gtgt|vat)|kho bac|ngan sach|co quan thue|\bnsnn\b/.test(t) && !/tra (lai )?hang|giam gia/.test(t);
  };
  T.daHoan = to => KT.compute().lines.reduce((s, l) => s + (l.date <= to && T.laHoan(l) ? l.amt : 0), 0);
  function vatLines(L, from, to) {
    const out = [],
      inn = [],
      zero = [];
    const th = KT.S.legal.gtgt.nguongTienMat;
    // tiền mặt theo chứng từ
    const cashBy = new Map();
    for (const l of L.lines)
      if (l.co.startsWith('111') && l.date >= from && l.date <= to)
        cashBy.set(l.vk + '|' + l.date, (cashBy.get(l.vk + '|' + l.date) || 0) + l.amt);
    for (const l of L.lines) {
      if (l.date < from || l.date > to) continue;
      const isOutL = l.co.startsWith('3331') && !l.co.startsWith('33312') && !l.no.startsWith('133');
      const isOutR = l.no.startsWith('3331') && /^(131|511|521|338|331|5)/.test(l.co) && !l.co.startsWith('133');
      if (isOutL || isOutR) {
        out.push({ l, tax: isOutL ? l.amt : -l.amt });
        continue;
      }
      const isInL = l.no.startsWith('133') && (!l.co.startsWith('3331') || l.co.startsWith('33312')); // gồm GTGT hàng nhập khẩu
      const isInR = l.co.startsWith('133') && !l.no.startsWith('3331') && !T.laHoan(l);
      if (isInL || isInR) {
        inn.push({ l, tax: isInL ? l.amt : -l.amt });
        continue;
      }
      if ((l.thue === 'KCT' || l.thue === '0' || l.thue === 'KKK') && (isRev(l.co) || l.no.startsWith('521')))
        zero.push({ l, base: isRev(l.co) ? l.amt : -l.amt, code: l.thue });
    }
    const dayBy = new Map();
    inn.forEach(r => {
      if (r.tax <= 0 || !r.l.pt) return;
      const k = r.l.pt + '|' + r.l.date,
        x = dayBy.get(k) || { g: 0, c: 0, vk: new Set() };
      const b0 = r.l.gt || (RATES[r.l.thue] > 0 ? r.tax / RATES[r.l.thue] : r.tax * 10);
      x.g += b0 + r.tax;
      if (!x.vk.has(r.l.vk)) {
        x.vk.add(r.l.vk);
        x.c += cashBy.get(r.l.vk + '|' + r.l.date) || 0;
      }
      dayBy.set(k, x);
    }); // mua nhiều lần trong ngày của một người bán
    const enrich = (r, kind) => {
      const l = r.l,
        p = L.pm.get(l.pt) || {};
      let rate = RATES[l.thue] !== undefined ? l.thue : null;
      let base = l.gt || 0;
      if (!rate) rate = nearestRate(Math.abs(r.tax), Math.abs(base)) || null;
      if (!rate) rate = '10';
      if (!base && RATES[rate] > 0) base = KT.rnd(Math.abs(r.tax) / RATES[rate]);
      if (r.tax < 0) base = -Math.abs(base);
      Object.assign(r, { rate, base, hd: l.hd, kh: l.kh, date: l.nhd || l.date, pt: l.pt, name: p.name || '', mst: p.mst || '', ct: l.ct });
      if (kind === 'in') {
        const gross = Math.abs(r.base) + Math.abs(r.tax);
        const cash = cashBy.get(l.vk + '|' + l.date) || 0;
        const dy = dayBy.get(l.pt + '|' + l.date);
        r.cashDay = !(gross >= th && cash >= th) && !!dy && cash > 0 && dy.g >= th && dy.c >= th;
        r.cashFlag = r.tax > 0 && ((cash > 0 && gross >= th && cash >= th) || r.cashDay);
        r.eligible = true;
        r.reason = '';
        if (l.kt === 'N') {
          r.eligible = false;
          r.reason = 'Đánh dấu không khấu trừ';
        } else if (!l.hd && l.kt !== 'Y') {
          r.eligible = false;
          r.reason = 'Thiếu số hóa đơn';
        } else if (r.cashFlag && l.kt !== 'Y') {
          r.eligible = false;
          r.reason = r.cashDay
            ? 'Mua nhiều lần trong ngày của một người bán, tổng từ ' + KT.f(th) + ', trả tiền mặt'
            : 'Hóa đơn ≥ ' + KT.f(th) + ' thanh toán tiền mặt';
        }
      }
      return r;
    };
    out.forEach(r => enrich(r, 'out'));
    inn.forEach(r => enrich(r, 'in'));
    return { out, inn, zero };
  }
  function vatCalc(L, per, carry, adj) {
    const { out, inn, zero } = vatLines(L, per.from, per.to);
    const v = {};
    const sum = (arr, f) => arr.reduce((s, x) => s + f(x), 0);
    v[23] = sum(inn, r => r.base);
    v[24] = sum(inn, r => r.tax);
    v[25] = sum(
      inn.filter(r => r.eligible),
      r => r.tax,
    );
    v[26] = sum(
      zero.filter(z => z.code === 'KCT'),
      z => z.base,
    );
    v[29] = sum(
      zero.filter(z => z.code === '0'),
      z => z.base,
    );
    v['32a'] = sum(
      zero.filter(z => z.code === 'KKK'),
      z => z.base,
    );
    const byRate = r => out.filter(x => x.rate === r);
    v[30] = sum(byRate('5'), x => x.base);
    v[31] = sum(byRate('5'), x => x.tax);
    const o10 = out.filter(x => x.rate === '10' || x.rate === '8');
    v[32] = sum(o10, x => x.base);
    v[33] = sum(o10, x => x.tax);
    v[29] += sum(byRate('0'), x => x.base);
    const nf = per.to >= '2026-07-01',
      nz = k => KT.num(adj[k] || 0); // mẫu 01/GTGT theo TT 89/2026/TT-BTC từ kỳ 01/07/2026
    v['32b'] = nf ? nz('32b') : 0;
    v['34a'] = nf ? nz('34a') : 0;
    v[27] = v[29] + v[30] + v[32] + v['32a'] - v['32b'];
    v[28] = v[31] + v[33];
    v[34] = v[26] + v[27] + v['34a'];
    v[35] = v[28];
    v[22] = carry;
    v[36] = v[35] - v[25];
    v[37] = adj.a37 || 0;
    v[38] = adj.a38 || 0;
    v[39] = adj.a39 || 0;
    v['39a'] = nf ? nz('39a') : 0;
    const k = v[36] - v[22] + v[37] - v[38] - v[39] - v['39a'];
    v['40a'] = Math.max(0, k);
    v['40b'] = adj.a40b || 0;
    v[40] = Math.max(0, v['40a'] - v['40b']);
    v[41] = k < 0 ? -k : 0;
    v[42] = Math.min(adj.a42 || 0, v[41]);
    v[43] = v[41] - v[42];
    v.giam2 =
      sum(
        out.filter(x => x.rate === '8'),
        x => x.base,
      ) * 0.02;
    v.none = !out.length && !inn.length && !zero.length;
    return { v, out, inn, zero };
  }
  /* ----- tính trực tiếp trên doanh thu (Điều 12 khoản 2 Luật Thuế GTGT 48/2024/QH15) ----- */
  /** đơn vị khấu trừ thuế đầu vào ở ngày d hay không. company.ppNamGTGT: { năm bắt đầu áp dụng: 'khautru' | 'trucTiep' } */
  T.khauTru = d => {
    const c = KT.S.company || {},
      y = +d.slice(0, 4),
      cd = KT.cheDo ? KT.cheDo(y) : '99';
    if (cd === '152') return false;
    if (cd === '58') return !/^[56]$/.test(c.pp58 || '8');
    const m = c.ppNamGTGT || {},
      k = Object.keys(m)
        .filter(x => +x <= y)
        .sort()
        .pop();
    return (k ? m[k] : c.ppGTGT) !== 'trucTiep';
  };
  /** công ty khai 04/GTGT. Hộ kinh doanh có tờ khai riêng nên không tính vào đây */
  T.trucTiep = d => !T.khauTru(d) && !(KT.cheDo && KT.cheDo(+d.slice(0, 4)) === '152');
  /** nhóm ngành của 04/GTGT: k chỉ tiêu doanh thu, th chỉ tiêu thuế, r tỷ lệ */
  T.NHOM04 = [
    { k: '22', th: '23', r: 0.01, t: 'Phân phối, cung cấp hàng hóa' },
    { k: '24', th: '25', r: 0.05, t: 'Dịch vụ, xây dựng không bao thầu nguyên vật liệu' },
    { k: '26', th: '27', r: 0.03, t: 'Sản xuất, vận tải, dịch vụ có gắn với hàng hóa, xây dựng có bao thầu nguyên vật liệu' },
    { k: '28', th: '29', r: 0.02, t: 'Hoạt động kinh doanh khác' },
  ];
  /** nhóm ngành của một tài khoản doanh thu: theo lựa chọn company.nhom04, không chọn thì theo tên tài khoản, loại hình */
  T.nhom04 = tk => {
    const c = KT.S.company || {},
      a = String(tk).slice(0, 4),
      chon = (c.nhom04 || {})[a];
    return (
      chon ||
      { 5111: '22', 5112: '26', 5113: '24', 5118: '28' }[a] ||
      (/^711/.test(a) ? '22' : { SX: '26', XL: '26', DV: '24' }[c.loaiHinh] || '22')
    );
  };
  /** nhóm k có được giảm 20% mức tỷ lệ ở ngày d không (Nghị quyết 204/2025/QH15); company.khongGiam04: { nhóm: 1 } là không */
  T.giam04 = (k, d) => {
    const g = KT.S.legal.gtgt.giam2;
    return !!g && d >= g.from && d <= g.to && !((KT.S.company || {}).khongGiam04 || {})[k];
  };
  /** tờ khai 04/GTGT một kỳ. c: chỉ tiêu; tk: { tài khoản: thuế }; v[40], v[43] để lịch nghĩa vụ và chốt tháng dùng chung với 01/GTGT */
  function calc04(L, per, adj) {
    const nhap = k => KT.num(adj['t' + k] || 0),
      tag = 'auto-gtgt:' + per.key,
      out = [],
      tien = /^(11|131|3387)/;
    for (const l of L.lines) {
      if (l.date < per.from || l.date > per.to || l.close || l.tag === tag) continue;
      const thue = l.co.startsWith('3331') && !l.co.startsWith('33312') && tien.test(l.no); // người dùng đã tách thuế lúc bán
      let tk = '',
        v = 0;
      if (/^511/.test(l.co) || (/^711/.test(l.co) && l.hd)) [tk, v] = [l.co, l.amt];
      else if (thue) {
        const me = L.lines.find(x => x.vk === l.vk && x.date === l.date && /^(511|711)/.test(x.co));
        [tk, v] = [me ? me.co : '511', l.amt];
      } else if (/^511/.test(l.no) && !/^(911|3331|521)/.test(l.co)) [tk, v] = [l.no, -l.amt];
      else if (/^521/.test(l.no) && !/^3331/.test(l.co)) [tk, v] = ['', -l.amt];
      if (!v) continue;
      const p = L.pm.get(l.pt) || {};
      out.push({
        l,
        tk,
        base: v,
        loai: l.thue === 'KCT' || l.thue === 'KKK' ? '21a' : l.thue === '0' ? '21b' : '',
        hd: l.hd,
        kh: l.kh,
        date: l.nhd || l.date,
        pt: l.pt,
        name: p.name || '',
        mst: p.mst || '',
        ct: l.ct,
      });
    }
    /* hàng trả lại, chiết khấu trừ vào loại doanh thu của cùng hóa đơn, mã hàng hoặc khách đó;
       không rõ thì hàng trả lại trừ vào doanh thu bán hàng, còn lại trừ vào tài khoản có doanh thu lớn nhất */
    const banTruoc = x =>
      out
        .filter(
          y =>
            y.tk &&
            !y.loai &&
            y.l.date <= x.l.date &&
            ((x.hd && y.hd === x.hd) || (x.l.vt && y.l.vt === x.l.vt) || (x.pt && y.pt === x.pt)),
        )
        .pop();
    const theoTK = new Map();
    out.forEach(x => x.tk && !x.loai && theoTK.set(x.tk, (theoTK.get(x.tk) || 0) + x.base));
    const lon = (loc = /./) => ([...theoTK].filter(x => loc.test(x[0])).sort((a, b) => b[1] - a[1])[0] || [''])[0],
      doanTK = x => (banTruoc(x) || {}).tk || (/^5212/.test(x.l.no) && lon(/^511[12]/)) || lon() || '511',
      c = { '21a': nhap('21a'), '21b': nhap('21b') },
      nhom = new Map(T.NHOM04.map(n => [n.k, { n, dt: nhap(n.k), giam: 0, tk: new Map() }]));
    out.forEach(x => {
      if (!x.tk) x.tk = doanTK(x);
      if (x.loai) {
        c[x.loai] += x.base;
        return;
      }
      const k = (x.nhom = T.nhom04(x.tk)),
        g = nhom.get(k);
      x.giam = T.giam04(k, x.l.date) && !/^(10|5)$/.test(x.l.thue || '');
      x.tyLe = g.n.r * (x.giam ? 0.8 : 1);
      g.dt += x.base;
      if (x.giam) g.giam += x.base;
      const q = g.tk.get(x.tk) || g.tk.set(x.tk, [0]).get(x.tk);
      q[0] += x.base * x.tyLe;
    });
    nhom.forEach(g => (g.giam += T.giam04(g.n.k, per.to) ? nhap(g.n.k) : 0)); // phần điều chỉnh nhập tay theo cùng mức giảm
    const tk = {},
      dong = [...nhom.values()].map(g => {
        const thue0 = KT.rnd(g.dt * g.n.r),
          bot = KT.rnd(g.giam * g.n.r * 0.2),
          thue = thue0 - bot;
        c[g.n.k] = KT.rnd(g.dt);
        c[g.n.th] = thue;
        /* chia thuế về từng tài khoản doanh thu, phần lẻ dồn vào tài khoản lớn nhất */
        const L1 = [...g.tk].sort((a, b) => b[1][0] - a[1][0]);
        let con = thue;
        L1.slice(1).forEach(([a, q]) => {
          const t = KT.rnd(q[0]);
          tk[a] = (tk[a] || 0) + t;
          con -= t;
        });
        if (con) tk[L1.length ? L1[0][0] : '511'] = (tk[L1.length ? L1[0][0] : '511'] || 0) + con;
        return Object.assign({ dt: c[g.n.k], dtGiam: KT.rnd(g.giam), thue0, bot, thue }, g.n);
      });
    c['21a'] = KT.rnd(c['21a']);
    c['21b'] = KT.rnd(c['21b']);
    c[21] = c['21a'] + c['21b'];
    c[30] = dong.reduce((s, x) => s + x.dt, 0);
    c[31] = dong.reduce((s, x) => s + x.thue, 0);
    c['30a'] = c['21b'] + c[30];
    c[32] = c['21a'] + c['30a'];
    c[33] = KT.num(adj.b33 || 0);
    c[34] = KT.num(adj.b34 || 0);
    c[35] = KT.rnd((c[33] * c[34]) / 100);
    c[36] = c[33];
    c[37] = c[35];
    return { truc: 1, c, dong, tk, out, inn: [], zero: [], v: { 22: 0, 24: 0, 25: 0, 40: c[31], 43: 0, none: !out.length && !c[32] } };
  }
  /** Chuỗi kỳ GTGT từ kỳ đầu có dữ liệu tới kỳ chứa `to` — để chuyển [43] → [22]. Kỳ tính trực tiếp có truc: 1 */
  /** sổ chỉ gồm các dòng của một nơi khai thuế: '' là trụ sở và các nơi khai chung, mã địa điểm là nơi khai riêng (KT.dd) */
  const soCua = noi => {
    const L = KT.compute();
    if (!KT.dd.coRieng()) return L;
    const x = Object.assign(Object.create(L), { lines: L.lines.filter(l => KT.dd.noiKhai(l) === noi) });
    if (noi) x.balBefore = () => 0; // số dư 133 đầu sổ là của trụ sở
    return x;
  };
  T.vatSeries = to => T.vatCua(to + '|');
  /** khoa: “ngày|mã nơi khai”; “ngày|*” là toàn công ty, không tách nơi khai riêng */
  T.vatCua = KT.nhoTheo(khoa => {
    const [to, noi] = khoa.split('|'),
      L = noi === '*' ? KT.compute() : soCua(noi),
      duoi = noi && noi !== '*' ? '@' + noi : '';
    if (!L.first) return [];
    const kind = KT.S.company.kyGTGT;
    const first = L.first;
    const pers = T.periods(kind, first, to);
    if (!pers.length) return []; // kỳ xem trước ngày bắt đầu sổ
    let carry = Math.max(0, L.balBefore('133', pers[0].from) - Math.max(0, 0)); // số dư 133 chuyển vào kỳ đầu
    const res = [];
    for (const per of pers) {
      const adj = KT.S.filings['gtgt:' + per.key + duoi] || {};
      if (T.trucTiep(per.to)) {
        res.push(Object.assign({ per }, calc04(L, per, adj)));
        carry = 0;
        continue;
      }
      if (res.length && res[res.length - 1].truc) carry = Math.max(0, L.balBefore('133', per.from));
      const r = vatCalc(L, per, adj.c22 != null && adj.c22 !== '' ? KT.num(adj.c22) : carry, adj);
      res.push(Object.assign({ per }, r));
      carry = r.v[43];
    }
    return res;
  });
  T.vat = periodKey => {
    const L = KT.compute();
    const s = T.vatSeries(L.last || D.today());
    return s.find(x => x.per.key === periodKey) || null;
  };
  T.vatReconcile = r => {
    const L = KT.compute(),
      to = r.per.to,
      from = r.per.from;
    const gl3331 = -L.bal('3331', to),
      gl133 = L.bal('133', to),
      paid = L.mov('3331', from, D.addDays(to, 28), { counter: '11' }).n;
    const rieng = KT.dd.rieng().map(o => T.vatCua(L.last + '|' + o.code).find(x => x.per.key === r.per.key)),
      tru = k => rieng.reduce((s, x) => s + (x ? KT.num(x.v[k]) : 0), 0); // phần của nơi khai riêng không nằm trên tờ khai này
    return {
      gl3331,
      gl133,
      paid,
      vatOut: L.mov('3331', from, to, { only: 'C', notCounter: '133' }).c - tru(35),
      vatIn: L.mov('133', from, to, { only: 'N' }).n - tru(24),
    };
  };

  /* ---------- TNDN ---------- */
  KT.TN_CATS = [
    { c: 'KHL', n: 'Chi phí không có hóa đơn, chứng từ hợp pháp', up: 1 },
    { c: 'PHAT', n: 'Phạt vi phạm hành chính, tiền chậm nộp', up: 1 },
    { c: 'KPV', n: 'Chi không phục vụ hoạt động sản xuất, kinh doanh', up: 1 },
    { c: 'KHVUOT', n: 'Khấu hao TSCĐ vượt mức khống chế (xe > 1,6 tỷ…)', up: 1 },
    { c: 'LAIVUOT', n: 'Lãi vay vượt mức khống chế / không đúng mục đích', up: 1 },
    { c: 'PLVUOT', n: 'Chi phúc lợi, thưởng không theo quy chế / vượt mức', up: 1 },
    { c: 'TIENMAT', n: 'Chi từ 5 triệu không thanh toán không dùng tiền mặt', up: 1 },
    { c: 'LUONG', n: 'Chi lương, thưởng không có trong HĐLĐ/quy chế', up: 1 },
    { c: 'KHAC', n: 'Khoản điều chỉnh tăng khác', up: 1 },
    { c: 'TNGIAM', n: 'Thu nhập được miễn thuế (cổ tức, lãi…)', up: 0 },
    { c: 'OK', n: 'Đã kiểm tra – được trừ (bỏ cảnh báo tiền mặt)', up: 0, ok: 1 },
  ];
  const EXP = a => /^(621|622|623|627|632|635|641|642|811)/.test(a);
  T.pretax = (from, to) => {
    const L = KT.compute();
    const m = a => L.mov(a, from, to, { noClose: true });
    const cr = a => {
        const x = m(a);
        return x.c - x.n;
      },
      dr = a => {
        const x = m(a);
        return x.n - x.c;
      };
    const rev = cr('511') - dr('521') + cr('515') + cr('711'),
      exp = dr('632') + dr('635') + dr('641') + dr('642') + dr('811');
    return { rev, exp, lnt: rev - exp, doanhThu: cr('511') - dr('521') + cr('515') + cr('711') };
  };
  /** giảm 30% thuế TNDN: doanh thu bán hàng (chưa trừ các khoản giảm trừ) + tài chính + thu nhập khác không quá hạn mức. f.tat30 = người dùng tắt */
  T.dtNam = (a, b) => {
    const L = KT.compute();
    return ['511', '515', '711'].reduce((s, k) => {
      const x = L.mov(k, a, b, { noClose: true });
      return s + x.c - (k === '511' ? 0 : x.n);
    }, 0);
  }; // không trừ các khoản giảm trừ
  T.dtThuan = (a, b) => {
    const x = KT.compute().mov('521', a, b, { noClose: true });
    return T.dtNam(a, b) - (x.n - x.c);
  }; // NĐ 320/2025: không gồm các khoản giảm trừ doanh thu
  T.giam30 = (year, f) => {
    const g = KT.S.legal.tndn.giam30;
    if (!g || year < +g.from.slice(0, 4) || year > +g.to.slice(0, 4)) return { ap: false, on: false, v: 0 };
    const [a, b] = D.yRange(year),
      dt = T.dtNam(a, b);
    const ok = dt <= g.tran;
    return { ap: true, dt, tran: g.tran, v: g.v, ok, tat: !!(f && f.tat30), on: ok && !(f && f.tat30) };
  };
  /** thuế suất theo doanh thu năm trước liền kề (Điều 11 NĐ 320/2025): năm trước hoạt động dưới 12 tháng thì quy đổi đủ 12 tháng; doanh nghiệp mới thành lập trong năm xét theo doanh thu năm nay.
    mien = doanh thu không quá 1 tỷ, thu nhập được miễn thuế từ kỳ 2026 (khoản 15 Điều 4 NĐ 320/2025, bổ sung bởi NĐ 141/2026) */
  T.rateTNDN = year => {
    const lg = KT.S.legal.tndn;
    if (year < 2025) return { r: 0.2, why: 'thuế suất phổ thông 20%' };
    const L = KT.compute(),
      c = KT.S.company,
      reg = D.parse(c.ngayDangKy) || '',
      ry = reg ? +reg.slice(0, 4) : 0,
      [a, b] = D.yRange(year - 1);
    let prev = 0,
      src = '',
      known = true;
    if (ry === year) {
      const [y0, y1] = D.yRange(year);
      prev = T.dtThuan(y0, y1);
      src = 'doanh nghiệp mới thành lập, xét theo doanh thu năm nay';
    } else {
      if (L.first && L.first <= b) {
        prev = T.dtThuan(a, b);
        src = 'doanh thu năm ' + (year - 1);
      }
      if (!prev && KT.num(c.doanhThuNamTruoc)) {
        prev = KT.num(c.doanhThuNamTruoc);
        src = 'doanh thu năm trước đã khai';
      }
      if (!prev && !src) known = false;
      if (known && ry === year - 1) {
        const n = 13 - +reg.slice(5, 7);
        if (n < 12) {
          prev = KT.rnd((prev / n) * 12);
          src += ' quy đổi 12 tháng';
        }
      }
    }
    if (!known)
      return { r: lg.thueSuatChung, prev: 0, known, why: 'chưa khai doanh thu năm trước, tạm tính ' + KT.pct(lg.thueSuatChung, 0) };
    const lien = c.lienKet === '1',
      r = lien ? lg.thueSuatChung : prev <= lg.ts15.tran ? lg.ts15.v : prev <= lg.ts17.tran ? lg.ts17.v : lg.thueSuatChung,
      m = lg.mien1ty;
    return {
      r,
      prev,
      known,
      mien: !!(m && year >= +m.from.slice(0, 4) && prev <= m.tran),
      why: src + ' ' + KT.f(prev, 1) + (lien ? ', là công ty con hoặc có quan hệ liên kết' : ''),
    };
  };
  T.cashFlags = (from, to, Lx) => {
    // chi từ 5 triệu bằng tiền mặt (mua hàng hóa, dịch vụ) — cảnh báo loại khỏi chi phí được trừ
    const L = Lx || KT.compute();
    const th = KT.S.legal.tndn.nguongTienMat;
    const res = [];
    const by = new Map();
    for (const l of L.lines) {
      if (l.date < from || l.date > to) continue;
      const k = l.vk + '|' + l.date;
      const x = by.get(k) || { cash: 0, ex: [], hd: '' };
      if (l.co.startsWith('111') && !/^(334|333|338|141|3335|3383|3384|3386)/.test(l.no)) x.cash += l.amt;
      if (EXP(l.no) && l.tn !== 'OK') x.ex.push(l);
      by.set(k, x);
    }
    for (const [k, x] of by)
      if (x.cash >= th && x.ex.length)
        res.push({
          vk: k.split('|')[0],
          date: k.split('|')[1],
          cash: x.cash,
          amt: x.ex.filter(l => !l.tn).reduce((s, l) => s + l.amt, 0),
          lines: x.ex,
        });
    // nhiều chứng từ dưới ngưỡng, cùng người bán, cùng ngày
    {
      const seen = new Set(res.map(r => r.vk + '|' + r.date)),
        day = new Map();
      for (const [k, x] of by) {
        if (seen.has(k) || !x.cash || !x.ex.length || !x.ex[0].pt) continue;
        const d = x.ex[0].pt + '|' + k.split('|')[1];
        if (!day.has(d)) day.set(d, []);
        day.get(d).push([k, x]);
      }
      for (const a of day.values())
        if (a.length > 1 && a.reduce((s, y) => s + y[1].cash, 0) >= th)
          a.forEach(([k, x]) =>
            res.push({
              vk: k.split('|')[0],
              date: k.split('|')[1],
              cash: x.cash,
              amt: x.ex.filter(l => !l.tn).reduce((s, l) => s + l.amt, 0),
              lines: x.ex,
              ngay: 1,
            }),
          );
    }
    return res.filter(r => r.amt > 0);
  };
  /** hạn tạm nộp TNDN quý: ngày cuối tháng đầu quý sau (Điều 24 NĐ 252/2026, từ 01/07/2026); trước đó là ngày 30 */
  T.hanTamNop = to => {
    const e = D.eom(D.addMonths(D.ym(to), 1));
    return D.nextWorkday(e >= '2026-07-01' ? e : e.slice(0, 8) + '30');
  };
  T.cit = KT.nhoTheo(year => {
    const L = KT.compute(),
      S = KT.S,
      f = S.filings['tndn:' + year] || {};
    const [y0, y1] = D.yRange(year);
    const rate = T.rateTNDN(year);
    const pt = T.pretax(y0, y1),
      A1 = pt.lnt;
    // điều chỉnh tăng từ dòng PS gắn nhãn
    const adj = {};
    let B4 = 0,
      tnMien = 0;
    for (const l of L.lines) {
      if (l.date < y0 || l.date > y1 || !l.tn) continue;
      const cat = KT.TN_CATS.find(c => c.c === l.tn);
      if (!cat || cat.ok) continue;
      if (cat.c === 'TNGIAM') {
        if (isRev(l.co)) tnMien += l.amt;
        continue;
      }
      if (EXP(l.no)) {
        adj[l.tn] = (adj[l.tn] || 0) + l.amt;
        B4 += l.amt;
      }
    }
    const cash = T.cashFlags(y0, y1);
    const cashAmt = cash.reduce((s, r) => s + r.amt, 0);
    if (cashAmt) {
      adj.TIENMAT = (adj.TIENMAT || 0) + cashAmt;
      B4 += cashAmt;
    }
    /* giao dịch liên kết: lãi vay vượt mức cộng vào thu nhập (trừ phần người dùng đã tự gắn nhãn), chênh lệch giá, lãi vay năm trước được trừ bù */
    const lk = KT.lk.quyetToan(year),
      laiThem = Math.max(0, lk.tang - (adj.LAIVUOT || 0));
    if (laiThem) {
      adj.LAIVUOT = (adj.LAIVUOT || 0) + laiThem;
      B4 += laiThem;
    }
    const v = {};
    v.A1 = A1;
    v.B2 = KT.num(f.B2);
    v.B3 = KT.num(f.B3);
    v.B4 = B4;
    v.B5 = KT.num(f.B5);
    v.B6 = KT.num(f.B6);
    v.B7 = KT.num(f.B7) + lk.gia;
    v.B1 = v.B2 + v.B3 + v.B4 + v.B5 + v.B6 + v.B7;
    v.B9 = KT.num(f.B9);
    v.B10 = KT.num(f.B10);
    v.B11 = KT.num(f.B11) + lk.giam;
    v.B8 = v.B9 + v.B10 + v.B11;
    v.B12 = v.A1 + v.B1 - v.B8;
    v.B14 = KT.num(f.B14);
    v.B13 = v.B12 - v.B14;
    v.C1 = v.B13;
    v.C2 = tnMien + KT.num(f.C2);
    const mien1 = !!rate.mien && !f.tatMien;
    v.mien1 = mien1 ? Math.max(0, v.C1 - v.C2) : 0;
    v.C2 += v.mien1;
    // lỗ chuyển (tối đa 5 năm)
    const losses = (f.loss || []).filter(x => year - x.y >= 1 && year - x.y <= 5).map(x => ({ y: x.y, amt: KT.num(x.amt), used: 0 }));
    let room = Math.max(0, v.C1 - v.C2);
    const used = [];
    for (const x of losses.sort((a, b) => a.y - b.y)) {
      const u = Math.min(room, x.amt);
      x.used = u;
      room -= u;
      if (u) used.push(x);
    }
    v.C3a = used.reduce((s, x) => s + x.used, 0);
    v.C3b = 0;
    v.C3 = v.C3a + v.C3b;
    v.C4 = Math.max(0, v.C1 - v.C2 - v.C3);
    v.C5 = Math.min(KT.num(f.C5), v.C4 * 0.2);
    v.C6 = v.C4 - v.C5;
    const lgT = S.legal.tndn,
      m3 = T.mien3(year),
      KM = Math.max(0, KT.num(f.KM)),
      km = Math.min(KM, v.C6);
    v.KM = km;
    v.rate = rate.r;
    v.C8u = KT.rnd((v.C6 - km) * rate.r);
    v.C8 = v.C8u + KT.rnd(km * lgT.thueSuatChung);
    v.C9n = KT.num(f.C9);
    v.C11 = KT.num(f.C11);
    v.mien3 = m3.on ? Math.max(0, v.C8u - v.C9n) : 0;
    const g30 = T.giam30(year, f);
    v.g30 = g30.on ? KT.rnd(Math.max(0, v.C8 - v.C9n - v.mien3) * g30.v) : 0;
    v.C9 = v.C9n + v.mien3 + v.g30;
    v.C12 = Math.max(0, v.C8 - v.C9 - v.C11);
    v.loss = v.C1 - v.C2 < 0 ? -(v.C1 - v.C2) : 0;
    // đã nộp
    const paidInYear = L.mov('3334', y0, y1, { counter: '11' }).n;
    v.G = paidInYear;
    v.G1 = KT.num(f.G1);
    v.H = v.C12 - v.G - v.G1;
    v.expense = L.mov('8211', y0, y1, { noClose: true }).n + L.mov('821', y0, y1, { noClose: true, counter: '3334' }).n;
    // tạm tính từng quý (lũy kế)
    const q = [];
    for (let i = 1; i <= 4; i++) {
      const [a, b] = D.qRange(year, i);
      const pt2 = T.pretax(y0, b);
      let inc = 0;
      for (const l of L.lines)
        if (l.date >= y0 && l.date <= b && l.tn && EXP(l.no)) {
          const c = KT.TN_CATS.find(x => x.c === l.tn);
          if (c && c.up && !c.ok) inc += l.amt;
        }
      const cf = T.cashFlags(y0, b).reduce((s, r) => s + r.amt, 0);
      inc += cf;
      const base = Math.max(0, pt2.lnt + inc - (i === 4 ? v.C2 + v.C3a : 0));
      const kq = Math.min(KM, base),
        cum = mien1 ? 0 : KT.rnd(((m3.on ? 0 : (base - kq) * rate.r) + kq * lgT.thueSuatChung) * (g30.on ? 1 - g30.v : 1));
      const paidQ = L.mov('3334', a, b, { counter: '11' }).n;
      const paidCum = L.mov('3334', y0, b, { counter: '11' }).n;
      q.push({
        q: i,
        from: a,
        to: b,
        lnt: pt2.lnt,
        adjUp: inc,
        taxable: base,
        cum,
        paidQ,
        paidCum,
        deadline: T.hanTamNop(b),
        due: Math.max(0, cum - (q[i - 2] ? q[i - 2].cum : 0)),
      });
    }
    const total4 = q.reduce((s, x) => s + x.paidQ, 0);
    v.pct80 = v.C12 > 0 ? total4 / v.C12 : null;
    v.under80 = v.C12 > 0 && total4 < v.C12 * S.legal.tndn.tamNopTyLeToiThieu;
    return { year, v, rate, adj, cash, q, losses, filing: f, g30 };
  });

  /* ---------- môn bài ---------- */
  T.monBai = year => {
    const S = KT.S,
      lg = S.legal.monBai;
    const von = KT.num(S.company.vonDieuLe);
    const muc = von > 10e9 ? lg.von10ty : lg.duoi10ty;
    const reg = S.company.ngayDangKy;
    const auto = !!(reg && D.year(reg) === year);
    const L = KT.compute();
    if (year >= +String(S.legal.monBai.baiBoTu || '2026-01-01').slice(0, 4))
      return {
        year,
        muc: 0,
        mucTheoVon: 0,
        mienNamDau: false,
        mien: true,
        lyDo: 'Đã bãi bỏ lệ phí môn bài từ 01/01/2026 (Nghị quyết 198/2025/QH15, Nghị định 362/2025/NĐ-CP)',
        baiBo: true,
        tuChinh: false,
        hanNop: D.iso(year, 1, 30),
        paid: 0,
        von,
      };
    const ov = (S.company.mbOv || {})[year] || {}; // điều chỉnh của người dùng theo năm: { mien: 'yes'|'no'|'', ly, muc }
    const mien = ov.mien === 'yes' ? true : ov.mien === 'no' ? false : auto;
    const ly =
      ov.mien === 'yes'
        ? ov.ly || 'Thuộc đối tượng được miễn'
        : mien && auto
          ? 'Doanh nghiệp mới thành lập, miễn lệ phí môn bài năm đầu'
          : '';
    const mucOv = ov.muc !== undefined && ov.muc !== '' && !isNaN(+ov.muc) ? +ov.muc : null;
    const paid =
      L.mov('3338', D.iso(year, 1, 1), D.iso(year, 12, 31), { counter: '11' }).n || L.mov('6425', D.iso(year, 1, 1), D.iso(year, 12, 31)).n;
    return {
      year,
      muc: mien ? 0 : mucOv != null ? mucOv : muc,
      mucTheoVon: muc,
      mienNamDau: auto,
      mien,
      lyDo: ly,
      tuChinh: !!(ov.mien || mucOv != null),
      hanNop: D.iso(year, 1, 30),
      paid,
      von,
    };
  };

  /* ---------- thuế nhà thầu nước ngoài ---------- */
  KT.nt = {
    /** [mã, tên, % thuế GTGT, % thuế TNDN] trên doanh thu: Điều 9 Thông tư 69/2025/TT-BTC, khoản 3 Điều 12 Nghị định 320/2025/NĐ-CP */
    LOAI: [
      ['so', 'Dịch vụ qua nền tảng số (Facebook, Google, phần mềm thuê bao)', 10, 5],
      ['dv', 'Dịch vụ khác: tư vấn, thiết kế, quảng cáo, thuê máy móc', 5, 5],
      ['bq', 'Tiền bản quyền', 0, 10],
      ['lai', 'Lãi tiền vay', 0, 5],
      ['hh', 'Hàng hóa giao tại Việt Nam', 1, 1],
      ['hhdv', 'Hàng hóa kèm dịch vụ, không tách riêng được', 3, 2],
      ['xd', 'Xây dựng, lắp đặt không bao thầu vật tư', 5, 2],
      ['xdv', 'Xây dựng, lắp đặt có bao thầu vật tư; vận tải, sản xuất', 3, 2],
      ['tau', 'Thuê máy bay, tàu biển', 5, 2],
      ['ks', 'Quản lý nhà hàng, khách sạn, casino', 5, 10],
      ['von', 'Chuyển nhượng vốn, tài chính phái sinh', 0, 2],
      ['khac', 'Hoạt động khác', 2, 2],
    ],
    tyLe(loai, ngay) {
      const x = KT.nt.LOAI.find(q => q[0] === loai) || KT.nt.LOAI[0];
      return { rg: x[0] === 'so' && ngay && ngay < '2025-07-01' ? 5 : x[2], rt: x[3] };
    },
    /** 'chung': thuế TNDN tính trên doanh thu gồm cả thuế GTGT (khoản 3 Điều 7 Thông tư 20/2026/TT-BTC); 'tru': trừ thuế GTGT trước (Thông tư 103/2014/TT-BTC) */
    cach: ngay => KT.S.company.ntCach || (ngay >= '2026-03-12' ? 'chung' : 'tru'),
    /** o: tien, gia ('net' chưa gồm thuế | 'gross' đã gồm), rg, rt (%), hd (% TNDN theo hiệp định thuế, để trống là không áp dụng), ngay
        trả về G doanh thu tính thuế GTGT, dt doanh thu tính thuế TNDN, v thuế GTGT, c thuế TNDN phải nộp, mien TNDN được miễn giảm, tra số nhà thầu nhận */
    tinh(o) {
      const a = KT.num(o.tien),
        g = KT.num(o.rg) / 100,
        t0 = KT.num(o.rt) / 100,
        t = o.hd == null || o.hd === '' ? t0 : Math.min(t0, KT.num(o.hd) / 100),
        chung = KT.nt.cach(o.ngay || D.today()) === 'chung',
        G1 = o.gia === 'gross' ? a : chung ? a / (1 - g - t) : a / (1 - t) / (1 - g),
        dt = chung ? G1 : G1 * (1 - g),
        v = KT.rnd(G1 * g),
        c = KT.rnd(dt * t);
      return { G: KT.rnd(G1), dt: KT.rnd(dt), v, c, mien: KT.rnd(dt * t0) - c, tra: o.gia === 'gross' ? a - v - c : a, chung };
    },
  };

  /* ---------- lịch nghĩa vụ ---------- */
  T.calendar = (fromY, toY) => {
    const S = KT.S,
      L = KT.compute();
    const items = [];
    const today = D.today();
    const paidIn = (acc, from, to) => L.mov(acc, from, to, { counter: '11', only: 'N' }).n;
    const chuaDung = !S.journal.length && !S.opening.length; // sổ còn trống: hạn đã qua là việc của lúc chưa dùng phần mềm, không báo quá hạn
    const addI = o => {
      o.done = !!S.filings['done:' + o.key];
      if (chuaDung && !o.done && o.deadline < today) return;
      o.paid = o.amount > 0 ? o.paidAmt >= o.amount * 0.95 : null;
      if (o.done && (o.amount <= 0 || o.paid || o.noPay)) o.state = 'done';
      else if (o.done) o.state = 'unpaid';
      else if (o.paid && o.noFile) o.state = 'done';
      else o.state = o.deadline < today ? 'late' : D.diff(today, o.deadline) <= 10 ? 'soon' : 'open';
      items.push(o);
    };
    for (let y = fromY; y <= toY; y++) {
      for (const per of T.periods(S.company.kyGTGT, D.iso(y, 1, 1), D.iso(y, 12, 31))) {
        const r = T.vatSeries(per.to).find(x => x.per.key === per.key);
        const dl = T.deadline(S.company.kyGTGT, per);
        addI({
          key: 'gtgt:' + per.key,
          type: 'GTGT',
          name: 'Tờ khai ' + (r && r.truc ? '04' : '01') + '/GTGT – ' + per.label,
          deadline: dl,
          amount: r ? r.v[40] : 0,
          paidAmt: paidIn('3331', D.addDays(per.to, 1), D.addDays(dl, 7)),
          nav: 'gtgt:' + per.key,
          note: r
            ? r.v[40] > 0
              ? 'Phải nộp'
              : r.v[43] > 0
                ? 'Còn được khấu trừ chuyển kỳ sau ' + KT.f(r.v[43])
                : 'Không phát sinh nộp'
            : '',
        });
      }
      for (const per of T.periodsTN(D.iso(y, 1, 1), D.iso(y, 12, 31))) {
        const tn = KT.hr ? KT.hr.pitPeriod(per.from, per.to, '') : { withheld: 0 };
        const dl = T.deadlineTN(per);
        addI({
          key: 'tncn:' + per.key,
          type: 'TNCN',
          name: 'Tờ khai 05/KK-TNCN – ' + per.label,
          deadline: dl,
          amount: tn.withheld,
          paidAmt: paidIn('3335', D.addDays(per.to, 1), D.addDays(dl, 7)),
          nav: 'tncn:' + per.key,
          note: 'Thuế TNCN đã khấu trừ',
        });
      }
      for (let m = 1; m <= 12; m++) {
        const ym = y + '-' + String(m).padStart(2, '0');
        const bh = KT.hr ? KT.hr.bhMonth(ym) : null;
        if (bh && bh.total) {
          const dl = T.hanBH(ym);
          addI({
            key: 'bhxh:' + ym,
            type: 'BHXH',
            name: 'Nộp BHXH, BHYT, BHTN – tháng ' + m + '/' + y,
            deadline: dl,
            amount: bh.total,
            paidAmt: T.daNopBH('bh', ym),
            noFile: true,
            nav: 'bhxh:' + ym,
            note: 'Phần NLĐ + NSDLĐ (không gồm KPCĐ)',
          });
        }
      }
      for (let m = 1; m <= 12; m++) {
        const ym = y + '-' + String(m).padStart(2, '0');
        const bh = KT.hr ? KT.hr.bhMonth(ym) : null;
        if (bh && bh.kpcd) {
          const dl = D.nextWorkday(D.eom(D.addMonths(ym, 1)));
          addI({
            key: 'kpcd:' + ym,
            type: 'BHXH',
            name: 'Nộp kinh phí công đoàn 2% – tháng ' + m + '/' + y,
            deadline: dl,
            amount: bh.kpcd,
            paidAmt: T.daNopBH('cd', ym),
            noFile: true,
            nav: 'bhxh:' + ym,
            note: 'Bắt buộc kể cả khi chưa có công đoàn cơ sở; hạn cuối tháng sau (Nghị định 105/2026/NĐ-CP; nếu đăng ký đóng 3 tháng một lần thì hạn là cuối tháng sau quý)',
          });
        }
      }
      const cit = T.cit(y);
      for (const q of cit.q)
        addI({
          key: 'tndnq:' + y + '-Q' + q.q,
          type: 'TNDN',
          name: 'Tạm nộp thuế TNDN quý ' + q.q + '/' + y + ' (chỉ nộp tiền, không nộp tờ khai)',
          deadline: q.deadline,
          amount: q.due,
          paidAmt: paidIn('3334', D.addDays(q.to, 1), D.addDays(q.deadline, 7)),
          noFile: true,
          nav: 'tndn:' + y,
          note: 'Thuế lũy kế ' + KT.f(q.cum),
        });
      addI({
        key: 'tndnqt:' + y,
        type: 'TNDN',
        name: 'Quyết toán thuế TNDN (03/TNDN) năm ' + y,
        deadline: D.nextWorkday(D.iso(y + 1, 3, 31)),
        amount: cit.v.H > 0 ? cit.v.H : 0,
        paidAmt: 0,
        nav: 'tndn:' + y,
        note: 'Còn phải nộp theo quyết toán',
      });
      addI({
        key: 'qttncn:' + y,
        type: 'TNCN',
        name: 'Quyết toán thuế TNCN (05/QTT-TNCN) năm ' + y,
        deadline: D.nextWorkday(D.iso(y + 1, 3, 31)),
        amount: 0,
        paidAmt: 0,
        nav: 'tncn:' + y,
        note: 'Tổ chức trả thu nhập quyết toán',
      });
      addI({
        key: 'bctc:' + y,
        type: 'BCTC',
        name: 'Nộp báo cáo tài chính năm ' + y,
        deadline: D.nextWorkday(D.iso(y + 1, 3, 31)),
        amount: 0,
        paidAmt: 0,
        nav: 'b01',
        note: 'Trong 90 ngày kể từ ngày kết thúc năm tài chính',
      });
      KT.dd.lich(y, addI);
      KT.nt.lich(y, addI, paidIn);
      const mb = T.monBai(y);
      if (!mb.baiBo)
        addI({
          key: 'monbai:' + y,
          type: 'MÔN BÀI',
          name: 'Lệ phí môn bài năm ' + y,
          deadline: mb.hanNop,
          amount: mb.muc,
          paidAmt: mb.paid,
          nav: 'monbai',
          note: mb.mienNamDau ? 'Miễn năm đầu thành lập' : '',
        });
    }
    items.sort((a, b) => (a.deadline < b.deadline ? -1 : 1));
    return items;
  };

  /* ---------- kiểm tra hóa đơn / thuế khi nhập PS ---------- */
  KT.extraChecks.push((L, add) => {
    const th = KT.S.legal.gtgt.nguongTienMat;
    for (const l of L.lines)
      if (/^331/.test(l.no) && /^111/.test(l.co) && l.amt >= th && l.date >= '2025-07-01' && l.tn !== 'OK')
        add(
          'warn',
          'W34',
          'Trả người bán ' +
            KT.f(l.amt) +
            ' bằng tiền mặt: hóa đơn từ ' +
            KT.f(th) +
            ' phải thanh toán không dùng tiền mặt mới được khấu trừ GTGT và tính chi phí được trừ',
          l,
        );
  });
  KT.extraChecks.push((L, add) => {
    const seen = new Map();
    const lg = KT.S.legal.gtgt;
    for (const l of L.lines) {
      if (!T.khauTru(l.date)) continue; // không khấu trừ: hóa đơn, thuế kiểm theo cách riêng (D43)
      const isIn = l.no.startsWith('133') && !l.co.startsWith('3331'),
        isOut = l.co.startsWith('3331') && !l.no.startsWith('133');
      if (isIn || isOut) {
        if (!l.hd)
          add(
            'warn',
            'W20',
            'Dòng thuế GTGT ' + (isIn ? 'đầu vào' : 'đầu ra') + ' thiếu số hóa đơn' + (isIn ? ' – sẽ không được khấu trừ' : ''),
            l,
          );
        else if (!l.kh || !l.nhd) add('info', 'W20', 'Hóa đơn ' + l.hd + ' thiếu ký hiệu hoặc ngày hóa đơn', l);
        const p = L.pm.get(l.pt);
        if (!l.pt) add('warn', 'W21', 'Dòng thuế GTGT chưa gắn đối tượng (người bán/người mua)', l);
        else if (p && !p.mst && p.type !== 'NV' && isIn) add('info', 'W21', 'Đối tượng ' + l.pt + ' chưa có mã số thuế', l);
        if (l.thue && RATES[l.thue] !== undefined && l.gt) {
          const exp = KT.rnd(l.gt * RATES[l.thue]);
          if (Math.abs(exp - Math.abs(l.amt)) > 2)
            add('warn', 'W14', 'Thuế ' + KT.f(l.amt) + ' khác giá trị chưa thuế × thuế suất (' + KT.f(exp) + ')', l, { exp });
        }
        if (l.thue === '8' && (l.date < lg.giam2.from || l.date > lg.giam2.to))
          add('warn', 'W19', 'Thuế suất 8% ngoài thời hạn giảm thuế (' + D.fmt(lg.giam2.from) + ' – ' + D.fmt(lg.giam2.to) + ')', l);
        if (isIn && l.hd) {
          const k = l.hd + '|' + l.kh + '|' + l.pt;
          if (seen.has(k) && seen.get(k) !== l.vk)
            add('warn', 'W18', 'Hóa đơn ' + l.hd + ' của ' + (l.pt || '?') + ' đã được ghi ở chứng từ ' + seen.get(k), l);
          else seen.set(k, l.vk);
        }
      }
      if (isRev(l.co) && ['5', '8', '10'].includes(l.thue)) {
        const v = L.voucherOf(l);
        if (v && !v.lines.some(x => x.co.startsWith('3331')))
          add('warn', 'W17', 'Doanh thu chịu thuế ' + l.thue + '% nhưng chứng từ chưa có dòng thuế GTGT đầu ra (Có 33311)', l);
      }
    }
    for (const r of T.cashFlags(L.first || '1900-01-01', L.last || '2100-01-01', L).slice(0, 30))
      add(
        'warn',
        'W13',
        'Chi ' +
          KT.f(r.cash) +
          ' đ tiền mặt cho hóa đơn ≥ ' +
          KT.f(KT.S.legal.tndn.nguongTienMat) +
          ' đ: không được khấu trừ GTGT và (theo Luật TNDN mới) không được tính chi phí hợp lý – dùng chuyển khoản hoặc gắn nhãn "Đã kiểm tra – được trừ" nếu thuộc diện ngoại lệ',
        { ct: r.vk, id: r.lines[0].id, date: r.date, cash: r.cash },
      );
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
