// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== ĐỌC DIỄN GIẢI, NHẬN THUẾ SUẤT, ĐỀ XUẤT SỬA CHO MỌI LỖI, NGƯỜI KÝ TRÙNG · tên dùng riêng có đuôi 35 ===== */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    S = () => KT.S,
    f = KT.f,
    num = KT.num,
    rnd = KT.rnd,
    fix = KT.fix,
    st = v => String(v == null ? '' : v),
    nz = s => KT.imp.norm(st(s)),
    co = () => S().company;
  const ngay = l => D.parse(l.ng) || '',
    khoa = l => S().lockedUntil && ngay(l) && ngay(l) <= S().lockedUntil,
    pOf = l => l.dt || l.dn || l.dc || '';
  const nho = KT.nho;
  const moiNguoi = () => S().partners.concat(S().employees);

  /* ================= 1. THUẾ SUẤT TỪ DÒNG THUẾ CÙNG CHỨNG TỪ ================= */
  const TS = [
    ['10', 0.1],
    ['8', 0.08],
    ['5', 0.05],
  ];
  const laThue = l =>
    /^133/.test(st(l.no)) && !/^3331/.test(st(l.co)) ? 'in' : /^3331/.test(st(l.co)) && !/^133/.test(st(l.no)) ? 'out' : '';
  const laGoc = (l, k, t) =>
    !laThue(l) &&
    num(l.st) > 0 &&
    (k === 'in'
      ? /^(15|21|24|6|81)/.test(st(l.no)) && st(l.co).slice(0, 3) === st(t.co).slice(0, 3)
      : /^(511|711)/.test(st(l.co)) && st(l.no).slice(0, 3) === st(t.no).slice(0, 3));
  /** dòng hàng nào, thuế suất nào cho ra đúng số thuế này: thử dòng liền trên, các dòng liền nhau, rồi cả chứng từ */
  const khop = (goc, thue, viTri) => {
    const v = Math.abs(num(thue.st)),
      n = goc.length;
    if (!v || !n) return null;
    const nhom = [];
    for (let e = n; e > 0; e--) for (let a = e - 1; a >= 0; a--) nhom.push(goc.slice(a, e));
    nhom.sort(
      (x, y) => Math.abs(viTri(x[x.length - 1]) - viTri(thue)) - Math.abs(viTri(y[y.length - 1]) - viTri(thue)) || x.length - y.length,
    );
    for (const g of nhom) {
      const s = g.reduce((q, l) => q + num(l.st), 0),
        t = TS.find(q => Math.abs(rnd(s * q[1]) - v) <= Math.max(1, g.length - 1));
      if (t) return { g, s, ts: t[0] };
    }
    return null;
  };
  /** các dòng còn trống thuế suất hoặc giá trị chưa thuế mà tính ra được: [{ l, thue, gt }] */
  const tinhThue = (m, viTri) => {
    const out = [];
    m.forEach(ls => {
      const T = ls.filter(laThue);
      if (!T.length || ls.every(l => st(l.thue) && (!laThue(l) || num(l.gt)))) return;
      const dung = new Set();
      T.forEach(t => {
        const k = laThue(t),
          r = khop(
            ls.filter(l => laGoc(l, k, t) && !dung.has(l)),
            t,
            viTri,
          );
        if (!r) return;
        r.g.forEach(l => dung.add(l));
        r.g.forEach(l => {
          if (!st(l.thue)) out.push({ l, thue: r.ts });
        });
        if (!st(t.thue) || !num(t.gt)) out.push({ l: t, thue: st(t.thue) || r.ts, gt: num(t.gt) || r.s });
      });
    });
    return out;
  };
  KT.thue35 = nho(() => {
    const J = S().journal,
      m = new Map(),
      vt = new Map(J.map((l, i) => [l, i]));
    J.forEach((l, i) => {
      if (l.tag) return;
      const k = l.ct ? st(l.ct) + '|' + ngay(l) : '';
      if (k) (m.get(k) || m.set(k, []).get(k)).push(l);
      else if (laThue(l) && i && !J[i - 1].ct && ngay(J[i - 1]) === ngay(l)) m.set('#' + i, [J[i - 1], l]);
    });
    return tinhThue(m, l => vt.get(l));
  });
  /** như trên, chỉ xét chứng từ của dòng vừa sửa */
  const thueCua = l => {
    if (!l || l.tag) return [];
    const J = S().journal,
      ls = l.ct
        ? J.filter(x => !x.tag && x.ct === l.ct && ngay(x) === ngay(l))
        : (i => J.slice(Math.max(0, i - 1), i + 2).filter(x => !x.tag && !x.ct && ngay(x) === ngay(l)))(J.indexOf(l));
    return ls.length > 1 ? tinhThue([ls], x => ls.indexOf(x)) : [];
  };

  /* ================= 2. SỐ HÓA ĐƠN TRONG DIỄN GIẢI ================= */
  const HD1 =
      /(?:h[oóò][aáà]\s*[dđ][oơ]n|\bh[dđ])\s*(?:gtgt|vat|điện tử|đầu vào|đầu ra)?\s*(?:ký hiệu|ky hieu)?[:\s]*([1-6]?[CK]\d{2}[TDLMNBGHX][A-Z]{2})\s*[,;-]?\s*(?:số|so|#)\s*[:.]?\s*(\d{1,8})\b/i,
    HD2 =
      /(?:h[oóò][aáà]\s*[dđ][oơ]n|\bh[dđ])\s*(?:gtgt|vat|điện tử)?\s*(?:số|so|#)\s*[:.]?\s*(\d{1,8})\s*,?\s*(?:ký hiệu|ky hieu)\s*[:.]?\s*([1-6]?[CK]\d{2}[TDLMNBGHX][A-Z]{2})\b/i;
  {
    const g = fix.hdRef;
    fix.hdRef = dg => {
      if (!/[CK]\d\d[TDLMNBGHX]/i.test(st(dg))) return g(dg);
      const t = st(dg).normalize('NFC');
      let m = HD1.exec(t);
      if (m) return { kh: m[1].toUpperCase(), hd: m[2] };
      m = HD2.exec(t);
      return m ? { kh: m[2].toUpperCase(), hd: m[1] } : g(dg);
    };
  }
  /* diễn giải ghi số hóa đơn thì đó là khoản có hóa đơn, dù ô Số HĐ còn trống */
  KT.nvClassify.boc((tiep, l) => {
    if (!l || l.hd || l.tag) return tiep();
    const r = fix.hdRef(l.dg);
    return r && r.kh ? tiep(Object.assign({}, l, { hd: r.hd, kh: r.kh })) : tiep();
  });
  /** dòng thuế và dòng hàng cùng hóa đơn đang trống số, hoặc đang dùng số tạm, mà diễn giải có ghi */
  KT.hd35 = nho(() =>
    S()
      .journal.filter(
        l =>
          !l.tag &&
          (laThue(l) || /^(511|711)/.test(st(l.co)) || (/^(331|111|112|141)/.test(st(l.co)) && /^(15|21|24|6|81)/.test(st(l.no)))) &&
          (!st(l.hd) || /^TAM/i.test(l.hd) || !st(l.kh)),
      )
      .map(l => {
        const r = fix.hdRef(l.dg);
        return r && r.kh && r.hd ? { l, hd: r.hd, kh: r.kh } : null;
      })
      .filter(Boolean),
  );

  /* ================= 3. TÊN NGƯỜI, TÊN CÔNG TY TRONG DIỄN GIẢI ================= */
  const HO =
    'Nguyễn|Trần|Lê|Phạm|Hoàng|Huỳnh|Phan|Vũ|Võ|Đặng|Bùi|Đỗ|Hồ|Ngô|Dương|Lý|Đinh|Đoàn|Lâm|Trịnh|Mai|Cao|Tô|Trương|Hà|Lương|Thái|Châu|Tạ|Tống|Quách|Kiều|Triệu|Vương|Đào|Phùng|Nghiêm|Lưu|Diệp|Tăng|Từ|Thạch|Danh';
  const NG = new RegExp('(?:^|[^\\p{L}])((?:' + HO + ')(?:\\s+\\p{Lu}\\p{Ll}+){1,4})(?![\\p{L}])', 'u'),
    DIA =
      /^(ho chi minh|ha noi|ha nam|ha tinh|ha giang|cao bang|lam dong|thai nguyen|thai binh|ha long|ha tien|chau doc|mai chau|da nang|hai phong|can tho|hue|vinh long|dong nai|dong thap|an giang|ca mau|nghe an|khanh hoa|sai gon|viet nam)\b/;
  const HO0 = [...new Set(HO.split('|').map(nz))].join('|'),
    DUNG0 = '(?= (?:chuyen|thang|t\\d|ung|nop|nhan|ngay|ck|tt|thanh|tra|gui|rut|gop|tien|toi|den|tai|cho|ct|mbvcb|\\d)|$)';
  const NG0 = [
    new RegExp('\\b(?:nhan su|nhan vien|ong|ba|anh|chi) ((?:' + HO0 + ')(?: [a-z]+){1,3}?)' + DUNG0),
    new RegExp('(?:^|\\d |ngan hang )((?:' + HO0 + ')(?: [a-z]+){1,3}?) (?:chuyen|ck|gop|nop|ung)(?: |$)'),
  ];
  const LOAICT =
    'công ty|cty|chi nhánh|ngân hàng|cửa hàng|hộ kinh doanh|nhà hàng|cơ sở|doanh nghiệp|dntn|htx|văn phòng|trung tâm|siêu thị|khách sạn|điện lực|bưu điện';
  const HET =
    '(?=\\s*(?:$|[,;(–]| - |hóa đơn|hoá đơn|HĐ|HD|HOA DON|hoa don |số |tháng |ngày |theo |để |kỳ |quý |năm |vào |chuyển |chuyen |CHUYEN |CHUYỂN |ck |CK |thanh toan |THANH TOAN |bằng |\\d{1,2}\\/\\d))';
  const TC1 = new RegExp(
      '(?:^|[\\s,(])(?:của|cho|với|từ|khách hàng|khách|nhà cung cấp|NCC)\\s+((?:(?:' + LOAICT + ')\\s+)*[\\p{Lu}\\d][^,;(–]*?)' + HET,
      'u',
    ),
    TC2 = new RegExp('((?:Công ty|CÔNG TY|Cty|CTY|Ngân hàng|Điện lực|Hộ kinh doanh|Cửa hàng|Siêu thị)\\s+[^,;(–]*?)' + HET, 'u');
  const CHUHOA = '[\\p{Lu}\\d][\\p{Lu}\\d&.\\-]*',
    DV1 = new RegExp(
      '^(' +
        CHUHOA +
        '(?:\\s+' +
        CHUHOA +
        '){0,5})\\s+(?:chuyển|chuyen|CHUYEN|CHUYỂN|trả|thanh toán|thanh toan|THANH TOAN|nộp|mua|đặt|ck|CK|gửi)(?=\\s)',
      'u',
    ),
    DV2 = new RegExp(
      '(?:[Tt]rả trước|[Tt]rả tiền|[Tt]hanh toán|[Tt]ạm ứng|[Mm]ua|[Tt]huê)\\s+(?:cho\\s+)?([\\p{Lu}][\\p{Lu}\\d&.\\-]{2,}(?:\\s+[\\p{Lu}][\\p{Lu}\\d&.\\-]+)*)(?=\\s|,|\\(|$)',
      'u',
    );
  /* mở đầu bằng việc, không phải tên: “PHI CHUYEN TIEN” */
  const VIEC0 =
    /^(phi|tien|thu|chi|tt|tra|lenh|gd|giao dich|nhan|rut|nop|vay|lai|khach|noi dung|nd|ib|ibft|ft\d*|mbvcb|luong|thue|ung|tam ung|hoan|dat coc|hop dong|hd|so)( |$)/;
  const KHONG =
    /^(vat|gtgt|bhxh|bhyt|bhtn|bhtnld|tncn|tndn|kpcd|kpcđ|hd|hđ|sms|atm|tk|nh|ck|tt|tscd|tscđ|ccdc|nld|nsnn|ubnd|vnd|usd|pc|laptop|t\d+|q\d|\d.*)$/i;
  /** đọc tên trong một diễn giải: { ten, nguoi } hoặc null */
  KT.ten35 = dg => {
    const t = st(dg)
      .normalize('NFC')
      .replace(/^\s*Thuế GTGT[^–-]*[–-]\s*/i, '')
      .trim();
    if (!t) return null;
    if (/khách lẻ/i.test(t)) return { ten: 'Khách lẻ', nguoi: false };
    let m = NG.exec(t);
    if (m && !DIA.test(nz(m[1]))) return { ten: m[1].replace(/\s+/g, ' '), nguoi: true };
    const kd = nz(t);
    for (const r of NG0) {
      const q = r.exec(kd);
      if (q && !DIA.test(q[1]) && t.toLowerCase().includes(q[1]))
        return { ten: q[1].replace(/\b[a-z]/g, c => c.toUpperCase()), nguoi: true, kd: true };
    }
    const cuoi = /[-–]\s*([A-Z]+(?: [A-Z]+){1,4})\s*$/.exec(t);
    if (cuoi && new RegExp('^(?:' + HO0 + ') ').test(nz(cuoi[1])))
      return { ten: nz(cuoi[1]).replace(/\b[a-z]/g, c => c.toUpperCase()), nguoi: true, kd: true };
    m = TC1.exec(t) || TC2.exec(t) || (VIEC0.test(kd) ? null : DV1.exec(t)) || (/[a-zà-ỹ]/.test(t) ? DV2.exec(t) : null);
    let ten = m ? m[1].trim() : '';
    if (!ten) {
      const dau = t
        .split(/[,;(–]| - |hóa đơn|hoá đơn/i)[0]
        .trim()
        .split(/\s+/);
      let e = dau.length,
        i = e;
      while (i > 0 && /^[\p{Lu}]/u.test(dau[i - 1]) && !KHONG.test(dau[i - 1])) i--;
      if (i < e && (i > 0 || (/^[\p{Lu}\d]{3,}$/u.test(dau[0]) && e - i <= 4)) && i > 0) ten = dau.slice(i, e).join(' ');
    }
    ten = ten.replace(/\s+/g, ' ').replace(/[.\s]+$/, '');
    if (!ten.includes('(')) ten = ten.replace(/[)\]”"\s]+$/, '');
    return ten.length >= 2 &&
      ten.length <= 80 &&
      !KHONG.test(ten) &&
      !DIA.test(nz(ten)) &&
      !/^(tập thể|người lao động|công ty|ngân hàng)$/i.test(ten)
      ? { ten, nguoi: false }
      : null;
  };
  const CANDT = /^(131|331|141|334|341|411|136|138|3388|244|344|332)/,
    CANCT = /^(338(?!8)|3382|3383|3384|3386)/;
  const vaiCua = (l, r) => {
    const no = st(l.no),
      c = st(l.co),
      k = laThue(l);
    if (/^411|^4111/.test(c + '') || /gop von|von gop/.test(nz(l.dg))) return 'CSH';
    if (r.nguoi && (/^(334|141)/.test(no) || /^(334|141)/.test(c) || /luong|nhan su|nhan vien|bhxh|bhyt|bhtn/.test(nz(l.dg)))) return 'NV';
    if (k === 'out' || /^131/.test(no) || /^131/.test(c) || /^(511|711)/.test(c)) return 'KH';
    if (k === 'in' || /^331/.test(no) || /^331/.test(c) || /^(15|21|24|6)/.test(no)) return 'NCC';
    return 'KHAC';
  };
  const TIENTO = { KH: 'KH', NCC: 'NCC', NV: 'NV', CSH: 'CSH', KHAC: 'DT' },
    THUTU = ['NV', 'CSH', 'KH', 'NCC', 'KHAC'];
  const canDT = l => {
    const N = st(l.no),
      C = st(l.co),
      k = a => CANDT.test(a) && !CANCT.test(a);
    return k(N) || k(C) || !!laThue(l) || (/^(15|21|24|6)/.test(N) && !!fix.hdRef(l.dg)) || /^(511|711)/.test(C);
  };
  /** danh bạ đọc từ sổ: { ds: [{ ten, loai, code, moi, dong: [bút toán chưa gắn], vd }], theo: Map(id dòng → mục) } */
  KT.dt35 = nho(() => {
    const m = new Map(),
      J = S().journal.filter(l => !l.tag || /^auto-dc/.test(l.tag)),
      co0 = new Map(moiNguoi().map(p => [nz(p.name), p]));
    const doc = J.map(l => {
      const r = KT.ten35(l.dg);
      return r ? { l, r, k: nz(r.ten) } : null;
    }).filter(Boolean);
    doc.forEach(x => {
      const o =
        m.get(x.k) || m.set(x.k, { k: x.k, ten: x.r.ten, kd: x.r.kd, nguoi: x.r.nguoi, vai: {}, dong: [], vd: st(x.l.dg) }).get(x.k);
      if (o.kd && !x.r.kd) {
        o.ten = x.r.ten;
        o.kd = 0;
      }
      if (!canDT(x.l)) {
        if (vaiCua(x.l, x.r) === 'CSH') o.vai.CSH = 1;
        return;
      }
      const v = vaiCua(x.l, x.r);
      o.vai[v] = (o.vai[v] || 0) + 1;
      if (!pOf(x.l) || pOf(x.l) === 'TAPTHE') o.dong.push(x.l);
    });
    const dem = {},
      dung = new Set(moiNguoi().map(p => p.code)),
      ma = t => {
        let c;
        do {
          dem[t] = (dem[t] || 0) + 1;
          c = TIENTO[t] + String(dem[t]).padStart(3, '0');
        } while (dung.has(c));
        return c;
      },
      theo = new Map(),
      ds = [];
    m.forEach(o => {
      if (!o.dong.length) return;
      const cu =
        co0.get(o.k) ||
        (o.k.length >= 4
          ? moiNguoi().find(p => {
              const n = nz(p.name);
              return n.length >= 4 && ((' ' + n + ' ').includes(' ' + o.k + ' ') || (' ' + o.k + ' ').includes(' ' + n + ' '));
            })
          : null);
      o.loai = cu ? (S().employees.includes(cu) ? 'NV' : cu.type) : THUTU.find(t => o.vai[t]) || 'KHAC';
      o.code = cu ? cu.code : o.k === 'khach le' && !dung.has('KHLE') ? 'KHLE' : ma(o.loai);
      o.moi = !cu;
      if (cu) o.ten = cu.name;
      ds.push(o);
      o.dong.forEach(l => theo.set(l.id, o));
    });
    return { ds: ds.sort((a, b) => b.dong.length - a.dong.length), theo };
  });
  /** gắn đối tượng vào một dòng; hai vế đều theo dõi đối tượng thì ghi vào vế còn trống */
  const gan = (l, code) => {
    const p = a => KT.acc.flag(a, 'p');
    if (p(l.no) && p(l.co) && CANDT.test(st(l.no)) && CANDT.test(st(l.co))) {
      if (!l.dn) l.dn = code;
      if (!l.dc) l.dc = code;
    } else l.dt = code;
  };
  const taoDT = o => {
    if (moiNguoi().some(p => p.code === o.code)) return;
    if (o.loai === 'NV') {
      const n = KT.lg && KT.lg.nguoiMoi().find(x => nz(x.ten) === nz(o.ten));
      if (n) {
        KT.lg.taoNguoi(n);
        const e = S().employees.find(x => nz(x.name) === nz(o.ten));
        if (e) {
          o.code = e.code;
          return;
        }
      }
      S().employees.push({
        code: o.code,
        name: o.ten,
        chucDanh: '',
        cccd: '',
        mst: '',
        soBHXH: '',
        vao: (o.dong[0] && ngay(o.dong[0])) || D.today(),
        luongCB: 0,
        phuCap: 0,
        anTrua: 0,
        luongDongBH: 0,
        tkChiPhi: '642',
        thueKieu: 'luytien',
        npt: [],
      });
      return;
    }
    S().partners.push({
      code: o.code,
      name: o.ten,
      type: o.loai,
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
    });
  };

  /* ================= 4. ĐIỀN VÀO SỔ ================= */
  /** chỉ điền ô đang trống, bỏ qua kỳ đã khóa. k: { thue, hd, nhd, dt: [mục danh bạ] } → số dòng đã điền */
  KT.dien35 = k => {
    const r = { thue: 0, hd: 0, dt: 0 },
      t = k.thue ? KT.thue35() : [],
      h = k.hd ? KT.hd35() : [],
      n = D.today();
    t.concat(k.chi || []).forEach(x => {
      if (khoa(x.l)) return;
      x.l.thue = x.thue;
      if (x.gt) x.l.gt = x.gt;
      x.l.mod = n;
      r.thue++;
    });
    h.forEach(x => {
      if (khoa(x.l)) return;
      x.l.hd = x.hd;
      x.l.kh = x.kh;
      if (k.nhd && !x.l.nhd) x.l.nhd = ngay(x.l);
      x.l.mod = n;
      r.hd++;
    });
    (k.dt || []).forEach(o => {
      taoDT(o);
      o.dong.forEach(l => {
        if (khoa(l)) return;
        gan(l, o.code);
        l.mod = n;
        r.dt++;
      });
    });
    return r;
  };
  /** thuế suất tính ra từ chính số tiền trong sổ nên tự điền khi nhập bảng, khi sửa dòng, khi mở file cũ */
  KT.nhanThue35 = () => {
    const n = KT.thue35().filter(x => !khoa(x.l)).length;
    if (!n) return 0;
    KT.dien35({ thue: 1 });
    return n;
  };
  {
    UI.act.impgo.boc((tiep, ...a) => {
      const r = tiep();
      const n = KT.nhanThue35();
      if (n) {
        KT.touch(true);
        UI.render();
      }
      return r;
    });
    UI.chg.psf.boc((tiep, el) => {
      const tr = el.closest('tr'),
        l = tr && S().journal[+tr.dataset.i],
        r = tiep(),
        T = /^(no|co|st|ct|ng)$/.test(el.dataset.k) ? thueCua(l).filter(x => !khoa(x.l)) : [];
      if (T.length) {
        KT.dien35({ chi: T });
        KT.touch(true);
        UI.render();
      }
      return r;
    });
    UI.initPer.boc((tiep, ...a) => {
      const r = tiep();
      try {
        if (S().journal.length && KT.nhanThue35()) KT.touch(true);
      } catch (e) {
        console.error(e);
      }
      return r;
    });
  }

  /* ================= 5. SOÁT THÊM ================= */
  /* tên lấy nguyên từ sao kê: “LOTUS chuyển dịch vụ đăng bài” */
  const CHUYEN =
    /\s+(?:chuy[eể]n\s+(?:ti[eề]n|kho[aả]n|tr[aả]|thanh|d[iị]ch|ph[ií]|cho|n[oố]p)|ck\s|thanh\s+to[aá]n(?:\s|$)|chuy[eể]n$|ck$).*$/i;
  const RAC = /h[oó][aá] [dđ][oơ]n|\bs[oố]$|\b[CK] ?\d{0,2} ?T[A-Z]{2}\b/i;
  /** tên gõ lẫn: chữ hoa nằm giữa từ, tên người khác lọt vào giữa. KT.tenLan(ten) trả tên đoán đúng, hoặc '' khi tên bình thường */
  KT.tenLan = ten => {
    const t = st(ten);
    if (!/\p{Ll}\p{Lu}/u.test(t)) return '';
    const nguoi = S()
      .employees.map(e => st(e.name))
      .concat([co().giamDoc, co().ktt, co().nguoiLap].map(st))
      .filter(n => n.length > 5 && n !== t && t.includes(n))
      .sort((a, b) => b.length - a.length)[0];
    return nguoi ? t.replace(nguoi, '').replace(/\s+/g, ' ').trim() : t.replace(/(\p{Ll})(\p{Lu})/gu, '$1 $2');
  };
  KT.soat.push(out => {
    S().employees.forEach(e => {
      const d = KT.tenLan(e.name);
      if (d)
        out.push({
          sev: 'warn',
          code: 'H17',
          group: 'Đối tượng',
          msg: 'Tên nhân viên ' + e.code + ' “' + st(e.name) + '” bị gõ lẫn.',
          fix: 'Sửa lại tên để bảng lương, quyết định in đúng người.',
          id: '',
          ct: '',
          date: '',
          go: 'dm_nv',
          nv: e.code,
          ten: d,
        });
    });
  });
  KT.soat.push(out => {
    try {
      S().partners.forEach(p => {
        const lan = CHUYEN.test(st(p.name)) && !/^kh[aá]ch /i.test(st(p.name));
        if (!RAC.test(st(p.name)) && !lan) return;
        const r = lan ? { ten: st(p.name).replace(CHUYEN, '').trim() } : KT.ten35(p.name);
        if (lan && !r.ten) return;
        out.push({
          sev: 'warn',
          code: 'H16',
          group: 'Đối tượng',
          msg: 'Tên đối tượng ' + p.code + ' “' + st(p.name).slice(0, 70) + '” lẫn nội dung ' + (lan ? 'chuyển tiền.' : 'hóa đơn.'),
          fix: 'Sửa thành tên thật của khách, nhà cung cấp.',
          id: '',
          ct: '',
          date: '',
          go: 'dm_dt',
          pt: p.code,
          ten: r
            ? r.ten
            : st(p.name)
                .split(/,|h[oó][aá] [dđ][oơ]n/i)[0]
                .trim(),
        });
      });
    } catch (e) {
      console.error(e);
    }
    return out.filter(i => !(i.code === 'T07' && i.id && /chua co hoa don/.test(nz((dongId(i.id) || {}).dg))));
  });

  /* ================= 6. ĐỀ XUẤT SỬA CHO CÁC LỖI CÒN TRỐNG ================= */
  const tk = (k, label, value) => ({ k, label, value: value || '', list: 'fx-acc', w: 80 }),
    so = (k, label, value, w) => ({ k, label, value: value ? f(value) : '', w: w || 110 }),
    chon = (k, label, opts, value) => ({ k, label, ty: 'sel', opts, value });
  const them = l => S().journal.push(Object.assign({ id: KT.newId(), mod: D.today() }, l)),
    sodong = nho(() => new Map(S().journal.map(l => [l.id, l]))),
    dongId = id => {
      const l = sodong().get(id);
      return l || null;
    },
    coTK = a => KT.acc.has(st(a).trim()),
    xoa = l => {
      const J = S().journal,
        i = J.indexOf(l);
      if (i < 0) return 'Không tìm thấy dòng';
      J.splice(i, 1);
      return '';
    };
  /** tháng nào làm tài khoản chi phí sản xuất còn dư */
  const duTu = a => {
    const L = KT.compute(),
      het = L.last.slice(0, 7);
    let out = null,
      tr = 0;
    for (let m = L.first.slice(0, 7); m <= het; m = D.addMonths(m, 1)) {
      if (/^62/.test(a) && m < het && KT.auto.kySX(m).cuoi !== m) continue;
      const b = rnd(L.bal(a, D.eom(m)));
      if (Math.abs(b - tr) > 0.5) out = Math.abs(b) > 0.5 ? { m, v: b - tr, du: b } : null;
      tr = b;
    }
    return out;
  };
  /** đưa số còn dư của 621, 622, 627 qua 154 rồi vào giá vốn, và kết chuyển tiếp nếu tháng đó kết chuyển bằng tay */
  const dayGiaVon = (a, m, v, dv) => {
    const e = D.eom(m),
      t = m.slice(5) + '/' + m.slice(0, 4),
      ct = 'BS' + m.slice(2, 4) + '-' + m.slice(5),
      d = (no, c, dg) => them({ ct, ng: e, no, co: c, st: Math.abs(v), dg: dg + ' tháng ' + t }),
      am = v < 0;
    am ? d(a, '154', 'Giảm chi phí sản xuất') : d('154', a, 'Kết chuyển chi phí sản xuất chung còn sót');
    if (!dv) return;
    am ? d('154', '632', 'Giảm giá vốn dịch vụ') : d('632', '154', 'Giá vốn dịch vụ hoàn thành');
    KT.version++;
    KT._cache = null;
    if (S().journal.some(l => l.tag === KT.auto.tagOf('kc', KT.auto.kyKC(m).key))) {
      KT.autoResync();
      return;
    }
    if (S().journal.some(l => ngay(l).slice(0, 7) === m && !l.tag && (/^911/.test(st(l.no)) || /^911/.test(st(l.co))))) {
      const ln = S().journal.find(l => ngay(l).slice(0, 7) === m && (/^421/.test(st(l.no)) || /^421/.test(st(l.co)))),
        t421 = ln ? (/^421/.test(st(ln.no)) ? ln.no : ln.co) : coTK('4212') ? '4212' : '421';
      am ? d('632', '911', 'Giảm kết chuyển giá vốn') : d('911', '632', 'Kết chuyển giá vốn bổ sung');
      am ? d('911', t421, 'Điều chỉnh kết quả kinh doanh') : d(t421, '911', 'Điều chỉnh kết quả kinh doanh');
    }
  };
  /** gộp đối tượng p vào o: mọi bút toán, số dư, đơn hàng chuyển sang mã o */
  const gop = (p, o) => {
    S()
      .journal.concat(S().opening, S().orders)
      .forEach(l =>
        ['dt', 'dn', 'dc', 'kh'].forEach(k => {
          if (l[k] === p.code) l[k] = o.code;
        }),
      );
    S().partners = S().partners.filter(x => x !== p);
  };
  const HAM = {
    E02: (i, j) => ({
      key: 'E02|' + i.id,
      desc: 'Tài khoản Nợ và Có đang trùng nhau. Chọn lại một vế.',
      fields: [tk('no', 'TK Nợ', i.sgNo || ''), tk('co', 'TK Có', i.sgCo || j.co)],
      apply: v => haiVe(j, v),
    }),
    D11: (i, j) => ({
      key: 'D11|' + i.id,
      desc: 'Đúng nếu là thanh lý, nhượng bán, chuyển mục đích. Nhập nhầm thì sửa tài khoản.',
      fields: [tk('no', 'TK Nợ', j.no), tk('co', 'TK Có', j.co)],
      apply: v => haiVe(j, v),
    }),
    D33: (i, j) => {
      const c = st(j.co);
      return /^154/.test(c)
        ? {
            key: 'D33|' + i.id,
            desc: 'Đổi thành Nợ 632 / Có 154, phần 632 sẽ kết chuyển sang 911.',
            fields: [],
            apply: () => {
              j.no = '632';
              KT.version++;
              KT._cache = null;
              them({ ct: j.ct, ng: j.ng, no: '911', co: '632', st: j.st, dg: 'Kết chuyển giá vốn' });
              return '';
            },
          }
        : {
            key: 'D33|' + i.id,
            desc: 'Tách thành Nợ 154 / Có ' + c + ', Nợ 632 / Có 154, Nợ 911 / Có 632.',
            fields: [],
            apply: () => {
              j.no = '154';
              them({ ct: j.ct, ng: j.ng, no: '632', co: '154', st: j.st, dg: 'Giá vốn dịch vụ hoàn thành' });
              them({ ct: j.ct, ng: j.ng, no: '911', co: '632', st: j.st, dg: 'Kết chuyển giá vốn' });
              return '';
            },
          };
    },
    D34: (i, j) => ({
      key: 'D34|' + i.id,
      desc: 'Tách thành Nợ 154 / Có ' + j.co + ' và Nợ 155 / Có 154.',
      fields: [],
      apply: () => {
        const n = j.no;
        j.no = '154';
        const q = {
          ct: j.ct,
          ng: j.ng,
          no: n,
          co: '154',
          st: j.st,
          dg: 'Nhập kho thành phẩm',
          vt: j.vt || '',
          sl: j.sl || '',
          dh: j.dh || '',
        };
        j.vt = '';
        j.sl = '';
        them(q);
        return '';
      },
    }),
    D35: i => {
      const m = st(i.date).slice(0, 7);
      return {
        key: 'D35|' + m,
        desc: 'Nhập giá vốn của hàng đã bán trong tháng. Chỉ bán dịch vụ thì bấm Bỏ qua.',
        fields: [so('st', 'Giá vốn', 0), tk('co', 'Lấy từ kho', coTK('156') ? '156' : '155')],
        apply: v => {
          const a = rnd(num(v.st));
          if (!(a > 0)) return 'Chưa nhập giá vốn';
          if (!coTK(v.co)) return 'Tài khoản kho chưa có trong hệ thống';
          them({
            ct: 'GV' + m.slice(2, 4) + '-' + m.slice(5),
            ng: D.eom(m),
            no: '632',
            co: v.co.trim(),
            st: a,
            dg: 'Giá vốn hàng bán tháng ' + m.slice(5) + '/' + m.slice(0, 4),
          });
          return '';
        },
      };
    },
    D36: (i, j) => {
      const J = S().journal,
        k = J.indexOf(j),
        g = J.slice(Math.max(0, k - 5), k + 6).filter(l => l !== j && ngay(l) && ngay(l) <= D.today()),
        y = g.length ? ngay(g[0]).slice(0, 4) : D.today().slice(0, 4),
        d = ngay(j);
      return {
        key: 'D36|' + i.id,
        desc: 'Các dòng bên cạnh thuộc năm ' + y + ', nhiều khả năng gõ nhầm năm.',
        fields: [{ k: 'ng', label: 'Ngày', value: D.fmt(y + d.slice(4)), w: 90 }],
        apply: v => {
          const x = D.parse(v.ng);
          if (!x) return 'Ngày không hợp lệ';
          j.ng = x;
          return '';
        },
      };
    },
    D37: (i, j) => ({
      key: 'D37|' + i.id,
      desc: 'Một giao dịch nhập hai lần thì xóa dòng này. Hai giao dịch thật thì đổi số chứng từ.',
      fields: [
        chon(
          'act',
          'Cách xử lý',
          [
            ['', 'Chọn…'],
            ['xoa', 'Xóa dòng trùng'],
            ['so', 'Hai giao dịch, đổi số chứng từ'],
          ],
          '',
        ),
        { k: 'ct', label: 'Số mới', value: st(j.ct) + 'B', w: 100 },
      ],
      apply: v =>
        v.act === 'xoa'
          ? xoa(j)
          : v.act === 'so'
            ? v.ct && v.ct.trim()
              ? ((j.ct = v.ct.trim()), '')
              : 'Chưa có số chứng từ'
            : 'Chọn cách xử lý',
    }),
    F01: (i, j) => ({
      key: 'F01|' + i.id,
      desc: 'Xóa dòng thuế ' + f(j.st) + ' vì lãi tiền gửi, cổ tức không chịu thuế GTGT.',
      fields: [],
      apply: () => xoa(j),
    }),
    H01: (i, j) => ({
      key: 'H01|' + i.id,
      desc: 'Mỗi số hóa đơn bán ra chỉ dùng một lần. Nhập lại số đúng cho dòng ' + st(j.ct) + '.',
      fields: [{ k: 'hd', label: 'Số hóa đơn đúng', value: '', w: 110, ph: 'số trên HĐ' }],
      apply: v => {
        const h = st(v.hd).trim(),
          c = j.hd;
        if (!h || h === st(c)) return 'Nhập số khác số đang trùng';
        S().journal.forEach(l => {
          if (l.ct === j.ct && ngay(l) === ngay(j) && l.hd === c) l.hd = h;
        });
        return '';
      },
    }),
    H02: (i, j) => ({
      key: 'H02|' + i.id,
      desc: 'Hóa đơn rủi ro: bỏ khấu trừ, đưa tiền thuế vào chi phí không được trừ.',
      fields: [],
      apply: () => {
        S()
          .journal.filter(l => !l.tag && l.hd === j.hd && l.kh === j.kh && /^133/.test(st(l.no)))
          .forEach(l => {
            l.kt = 'N';
          });
        return '';
      },
    }),
    H03: () => ({ key: 'H03', link: 'gohd', desc: 'Lập hóa đơn điều chỉnh hoặc thay thế.' }),
    H04: (i, j) => {
      const o = KT.dt35().theo.get(j.id);
      return {
        key: 'D|H04|' + i.id,
        desc: o ? 'Người bán đọc được trong diễn giải: ' + o.ten + '.' : 'Gắn người bán ghi trên hóa đơn.',
        fields: [
          { k: 'dt', label: 'Mã', value: o ? o.code : '', list: 'fx-pt', w: 100 },
          { k: 'name', label: 'Tên (nếu là mã mới)', value: o ? o.ten : '', w: 170 },
        ],
        apply: v => {
          const c = st(v.dt).trim();
          if (!c) return 'Chưa có mã đối tượng';
          taoDT({ code: c, ten: st(v.name).trim() || c, loai: 'NCC', dong: [j] });
          S().journal.forEach(l => {
            if (l.hd === j.hd && l.kh === j.kh && !pOf(l)) gan(l, c);
          });
          return '';
        },
      };
    },
    H12: () => ({ key: 'H12', link: 'mo35nv', desc: 'Sửa lại số giấy tờ của một trong hai người.' }),
    H15: i => ngayNghi(i),
    H13: i => {
      const p = S().partners.find(x => x.code === i.pt),
        o =
          p && S().partners.find(x => x !== p && x.type === p.type && st(x.mst).replace(/[\s.]/g, '') === st(p.mst).replace(/[\s.]/g, ''));
      return o
        ? {
            key: 'H13|' + p.code,
            desc: 'Cùng mã số thuế là cùng một đơn vị: gộp ' + p.code + ' (' + p.name + ') vào ' + o.code + ' (' + o.name + ').',
            fields: [],
            apply: () => {
              gop(p, o);
              return '';
            },
          }
        : null;
    },
    H16: i => {
      const p = S().partners.find(x => x.code === i.pt);
      return p
        ? {
            key: 'H16|' + i.pt,
            desc: 'Đổi tên đối tượng ' + i.pt + '.',
            fields: [{ k: 'name', label: 'Tên đúng', value: i.ten, w: 240 }],
            apply: v => {
              const n = st(v.name).trim();
              if (n.length < 2) return 'Chưa có tên';
              const cu = S().partners.find(x => x !== p && x.type === p.type && nz(x.name) === nz(n));
              if (cu) gop(p, cu);
              else p.name = n;
              return '';
            },
          }
        : null;
    },
    H17: i => {
      const e = S().employees.find(x => x.code === i.nv);
      return e
        ? {
            key: 'H17|' + i.nv,
            desc: 'Sửa tên nhân viên ' + i.nv + '.',
            fields: [{ k: 'name', label: 'Tên đúng', value: i.ten, w: 240 }],
            apply: v => {
              const n = st(v.name).trim();
              if (n.length < 2) return 'Chưa có tên';
              e.name = n;
              if (/^tap the/.test(nz(n))) e.tapThe = true;
              return '';
            },
          }
        : null;
    },
    W30: i => {
      const p = S().partners.find(x => x.code === i.pt);
      return p
        ? {
            key: 'MSTT|' + i.pt,
            desc:
              '“' +
              p.mst +
              '” là số điền tạm, không phải mã số thuế của ' +
              p.name +
              '. Nhập số thật; chưa có thì để trống rồi bấm Chấp nhận để bỏ số tạm.',
            fields: [{ k: 'mst', label: 'MST thật', value: '', w: 130, ph: '10 hoặc 13 số' }],
            tay: true,
            apply: v => {
              const m = st(v.mst).replace(/[\s.]/g, '');
              if (m && !/^\d{10}(-?\d{3})?$/.test(m) && !/^\d{12}$/.test(m)) return 'MST phải gồm 10 hoặc 13 số';
              if (/^00000000\d\d$/.test(m)) return 'Đây vẫn là số tạm';
              p.mst = m;
              return '';
            },
          }
        : null;
    },
    I01: (i, j) => ({
      key: 'I01|' + i.id,
      desc: 'Ghi số dương và đảo Nợ, Có sẽ dễ đọc hơn. Cố ý ghi đỏ để giảm thì bấm Bỏ qua.',
      fields: [],
      apply: () => {
        const t = j.no;
        j.no = j.co;
        j.co = t;
        j.st = Math.abs(num(j.st));
        return '';
      },
    }),
    I27: i => {
      const q = /(\d{2})\/(\d{4})/.exec(i.msg || '');
      if (!q) return null;
      const m = q[2] + '-' + q[1];
      return {
        key: 'G|bl|' + m,
        desc: 'Ghi bút toán lương, bảo hiểm tháng ' + q[1] + '/' + q[2] + ' theo bảng lương.',
        fields: [],
        apply: () => {
          const r = KT.auto.payroll(m);
          if (!r.lines.length) return 'Bảng lương tháng này chưa có số';
          KT.auto.apply(r.tag, r.lines);
          return '';
        },
      };
    },
    T12: i => {
      const y = st(i.date || KT.compute().last).slice(0, 4),
        e = KT.compute().last;
      return {
        key: 'T12|' + y,
        desc: 'Ghi lãi vay phải trả theo hợp đồng hoặc bảng tính lãi của ngân hàng.',
        fields: [so('st', 'Tiền lãi', 0), { k: 'ng', label: 'Ngày', value: D.fmt(D.eom(e.slice(0, 7))), w: 90 }, tk('co', 'TK Có', '335')],
        apply: v => {
          const a = rnd(num(v.st)),
            d = D.parse(v.ng);
          if (!(a > 0)) return 'Chưa nhập tiền lãi';
          if (!d) return 'Ngày không hợp lệ';
          if (!coTK(v.co)) return 'TK Có chưa có trong hệ thống';
          them({ ct: 'LV' + d.slice(2, 4) + '-' + d.slice(5, 7), ng: d, no: '635', co: v.co.trim(), st: a, dg: 'Lãi vay phải trả' });
          return '';
        },
      };
    },
    W18: (i, j) => ({
      key: 'W18|' + i.id,
      desc: 'Hóa đơn này đã ghi ở chứng từ khác. Nhập hai lần thì xóa cả chứng từ này; hóa đơn khác thì sửa số.',
      fields: [
        chon(
          'act',
          'Cách xử lý',
          [
            ['', 'Chọn…'],
            ['xoa', 'Xóa chứng từ ' + st(j.ct)],
            ['so', 'Sửa số hóa đơn'],
          ],
          '',
        ),
        { k: 'hd', label: 'Số đúng', value: st(j.hd), w: 100 },
      ],
      apply: v => {
        const c = S().journal.filter(l => !l.tag && l.ct === j.ct && ngay(l) === ngay(j));
        if (v.act === 'xoa') {
          S().journal = S().journal.filter(l => !c.includes(l));
          return '';
        }
        if (v.act !== 'so') return 'Chọn cách xử lý';
        const h = st(v.hd).trim(),
          cu = j.hd;
        if (!h || h === st(cu)) return 'Nhập số hóa đơn khác';
        c.forEach(l => {
          if (l.hd === cu) l.hd = h;
        });
        return '';
      },
    }),
    W22: i => {
      const a = (/TK (\d+)/.exec(i.msg) || [])[1],
        r = a && duTu(a);
      if (!r) return null;
      const t = r.m.slice(5) + '/' + r.m.slice(0, 4),
        L = KT.compute(),
        dt = L.lines.some(l => l.date.slice(0, 7) === r.m && /^511/.test(l.co)),
        goc = S().journal.filter(l => !l.tag && ngay(l).slice(0, 7) === r.m && st(l.no).startsWith(a));
      return {
        key: 'W22|' + a,
        desc:
          'Phát sinh từ tháng ' +
          t +
          ': ' +
          f(Math.abs(r.v)) +
          ' của TK ' +
          a +
          ' chưa kết chuyển' +
          (goc.length === 1 ? ' (“' + st(goc[0].dg).slice(0, 60) + '”)' : '') +
          '.',
        fields: [
          chon(
            'act',
            'Cách xử lý',
            [
              ['dv', 'Dịch vụ đã xong: vào giá vốn 632'],
              ['dd', 'Chưa xong: để dở dang 154'],
              ['ql', 'Là chi phí văn phòng: đổi sang 6428'],
            ],
            dt || co().loaiHinh === 'DV' ? 'dv' : 'dd',
          ),
        ],
        apply: v => {
          if (v.act === 'ql') {
            const ls = goc.filter(l => num(l.st));
            if (!ls.length) return 'Không thấy dòng gốc trong tháng ' + t;
            const t6 = coTK('6428') ? '6428' : '642';
            ls.forEach(l => {
              l.no = t6;
            });
            KT.version++;
            KT._cache = null;
            KT.autoResync();
            return '';
          }
          dayGiaVon(a, r.m, r.v, v.act === 'dv');
          return '';
        },
      };
    },
    W28: () => {
      const L = KT.compute(),
        v = rnd(L.bal('334', L.last));
      return v > 0
        ? {
            key: 'W28',
            desc:
              'Đã trả vượt lương phải trả ' +
              f(v) +
              '. Trả trước cho kỳ sau thì chuyển sang tạm ứng; thiếu bút toán lương thì ghi bảng lương trước.',
            fields: [
              chon(
                'act',
                'Cách xử lý',
                [
                  ['', 'Chọn…'],
                  ['tu', 'Chuyển sang tạm ứng 141'],
                  ['cp', 'Trích thêm lương vào chi phí'],
                ],
                '',
              ),
              so('st', 'Số tiền', v),
              tk('cp', 'TK chi phí', coTK('6421') ? '6421' : '642'),
            ],
            apply: w => {
              const a = rnd(num(w.st));
              if (!(a > 0)) return 'Chưa có số tiền';
              const t334 = coTK('3341') ? '3341' : '334',
                x = { ct: 'DC' + L.last.slice(2, 4) + '-' + L.last.slice(5, 7) + 'L', ng: L.last, co: t334, st: a };
              if (w.act === 'tu') them(Object.assign(x, { no: '141', dg: 'Chuyển lương trả trước sang tạm ứng' }));
              else if (w.act === 'cp') {
                if (!coTK(w.cp)) return 'TK chi phí chưa có trong hệ thống';
                them(Object.assign(x, { no: w.cp.trim(), dg: 'Trích bổ sung tiền lương' }));
              } else return 'Chọn cách xử lý';
              return '';
            },
          }
        : null;
    },
    W34: (i, j) => ({
      key: 'W34|' + i.id,
      desc: 'Thực tế đã chuyển khoản thì đổi sang tài khoản ngân hàng. Đúng là trả tiền mặt thì đánh dấu để loại khi tính thuế.',
      fields: [
        chon(
          'act',
          'Cách xử lý',
          [
            ['', 'Chọn…'],
            ['nh', 'Đổi 111 thành 112'],
            ['loai', 'Trả tiền mặt thật, không được trừ'],
          ],
          '',
        ),
      ],
      apply: v => {
        if (v.act === 'nh') {
          j.co = coTK('112' + st(j.co).slice(3)) ? '112' + st(j.co).slice(3) : '112';
          return '';
        }
        if (v.act === 'loai') {
          S().reviewed = S().reviewed || {};
          S().reviewed[UI.rvKey(i)] = new Date().toISOString();
          return '';
        }
        return 'Chọn cách xử lý';
      },
    }),
    W37: (i, j) => {
      const t = rnd(num(j.st) * 0.1);
      return {
        key: 'W37|' + i.id,
        desc: 'Khấu trừ 10% thuế TNCN khi trả thù lao từ mức quy định.',
        fields: [so('st', 'Thuế khấu trừ', t)],
        apply: v => {
          const a = rnd(num(v.st));
          if (!(a > 0) || a >= num(j.st)) return 'Số thuế chưa hợp lý';
          const c = j.co;
          j.st = num(j.st) - a;
          them({
            ct: j.ct,
            ng: j.ng,
            no: j.no,
            co: coTK('3335') ? '3335' : '333',
            st: a,
            dg: 'Thuế TNCN 10% khấu trừ – ' + st(j.dg).slice(0, 60),
            dt: j.dt || '',
            lc: j.lc || '',
          });
          return c ? '' : '';
        },
      };
    },
    W43: () => ({ key: 'W43', link: 'mo35tndn', desc: 'Phần vượt một tháng lương bình quân không được trừ khi tính thuế TNDN.' }),
    V05: () => ({ key: 'V05', link: 'mo35von', desc: 'Sửa số cam kết hoặc ghi tăng vốn.' }),
    Y01: () => ({ key: 'Y01', link: 'mo35khoa', desc: 'Đóng sổ năm cũ để chuyển số dư sang năm mới.' }),
    R: () => ({
      key: 'R',
      link: 'mo35dc',
      desc: 'Hai số này lệch do lỗi khác trong sổ. Sửa các lỗi còn lại trước, vẫn lệch thì xem chi tiết ở Đối chiếu số liệu.',
    }),
    I31: () => ({ key: 'I31', link: 'mo35nv', desc: 'Bổ sung thông tin nhân viên.' }),
    I32: () => ({ key: 'I32', link: 'mo35nv', desc: 'Sửa hạn hợp đồng hoặc soạn hợp đồng mới.' }),
    I33: () => ({ key: 'I33', link: 'mo35nv', desc: 'Kiểm lại ngày thử việc.' }),
  };
  /** cụm từ đọc nhầm thành tên; đối tượng chung khi không có tên */
  const RONG = /^(dịch vụ|mua|bán|trả|nhận|chuyển|thuế|phí|nộp|hoàn|chưa|website|tiền|thu|chi|nhầm|cài đặt)(\s|$)|h[oó][aá] [dđ][oơ]n/i,
    LE = { 131: ['KHLE', 'Khách lẻ', 'KH'], 331: ['NCCLE', 'Nhà cung cấp lẻ', 'NCC'] };
  /** mã số thuế không đoán được: để trống cho người dùng nhập, không điền số mẫu */
  const mstTrong = p => {
    const x = (p.fields || []).find(q => /^00000000\d\d$/.test(st(q.value)));
    if (x) {
      x.value = '';
      x.ph = '10 hoặc 13 số';
      p.desc = p.desc.replace(/ \(đề xuất:.*$/, '') + '. Lấy trên hóa đơn hoặc tra ở trang của cơ quan thuế.';
    }
    return p;
  };
  const dt35Loai = j => {
    const o = KT.dt35().theo.get(j.id);
    return o ? o.loai : laThue(j) === 'out' ? 'KH' : laThue(j) === 'in' ? 'NCC' : 'KHAC';
  };
  const haiVe = (j, v) => {
    const a = st(v.no).trim(),
      b = st(v.co).trim();
    if (!coTK(a) || !coTK(b)) return 'Tài khoản chưa có trong hệ thống';
    if (a === b) return 'Hai tài khoản vẫn trùng nhau';
    j.no = a;
    j.co = b;
    return '';
  };
  const ngayNghi = i => {
    const e = S().employees.find(x => x.code === i.pt);
    return e
      ? {
          key: 'H15|' + i.pt,
          desc: 'Sửa ngày vào làm hoặc ngày nghỉ.',
          fields: [
            { k: 'vao', label: 'Vào làm', value: D.fmt(e.vao), w: 90 },
            { k: 'nghi', label: 'Nghỉ việc', value: '', w: 90, ph: 'trống = đang làm' },
          ],
          apply: v => {
            const a = D.parse(v.vao),
              b = D.parse(v.nghi);
            if (!a) return 'Ngày vào chưa hợp lệ';
            if (b && b < a) return 'Ngày nghỉ vẫn trước ngày vào';
            e.vao = a;
            e.nghi = b || '';
            return '';
          },
        }
      : null;
  };
  /** ai có thể là đối tượng của dòng này: người trùng một phần tên, người hay đi với tài khoản này */
  fix.ungVien = (l, acc) => {
    const k = ' ' + nz(l.dg) + ' ',
      a = st(acc).slice(0, 3),
      dem = {};
    S().journal.forEach(x => {
      const c = pOf(x);
      if (c && (st(x.no).startsWith(a) || st(x.co).startsWith(a))) dem[c] = (dem[c] || 0) + 1;
    });
    return moiNguoi()
      .map(p => {
        const w = nz(p.name)
            .split(' ')
            .filter(t => t.length > 2),
          h = w.filter(t => k.includes(' ' + t + ' ')).length;
        return {
          p,
          d:
            (w.length ? (h / w.length) * 10 : 0) +
            Math.min(3, dem[p.code] || 0) +
            ({ 131: 'KH', 331: 'NCC', 334: 'NV', 141: 'NV', 411: 'CSH' }[a] === (p.type || 'NV') ? 1 : 0),
        };
      })
      .filter(x => x.d >= 1)
      .sort((x, y) => y.d - x.d)
      .slice(0, 5)
      .map(x => x.p);
  };
  fix.propose.boc((tiep, i) => {
    const j = i.id ? dongId(i.id) : null;
    let p = null;
    if (i.code === 'W29' && j) {
      p = tiep(i);
      const r = p && (fix.hdRef(j.dg) || (j.vatOf && fix.hdRef((dongId(j.vatOf) || {}).dg)));
      if (r) {
        p.desc = 'Diễn giải có ghi hóa đơn ' + (r.kh ? r.kh + ' ' : '') + 'số ' + r.hd + ': thay số tạm “' + j.hd + '”.';
        p.fields[0].value = r.hd;
        if (r.kh) p.fields[1].value = r.kh;
      }
      return p;
    }
    const ham = HAM[i.code] || (/^R\d/.test(i.code) ? HAM.R : null);
    if (ham && (j || !i.id)) {
      try {
        p = ham(i, j || {});
      } catch (e) {
        console.error(e);
      }
      if (p) return p;
    }
    p = tiep(i);
    if (p && i.code === 'W21' && i.sev === 'info') return mstTrong(p);
    if (p && i.code === 'W20' && i.sev === 'warn' && /^TAM/i.test(st((p.fields.find(x => x.k === 'hd') || {}).value))) {
      p.fields[0].value = '';
      p.fields[0].ph = 'số trên HĐ';
      p.desc = 'Diễn giải không ghi số hóa đơn. Nhập số in trên hóa đơn của nhà cung cấp.';
    }
    const dt = p && p.fields && p.fields.find(x => x.k === 'dt');
    if (dt && j) {
      const ap = p.apply;
      p.apply = v => {
        const q = { code: st(v.dt).trim(), ten: st(v.name).trim(), loai: v.type || dt35Loai(j), dong: [j] };
        if (q.code && q.ten && !moiNguoi().some(x => x.code === q.code) && q.code !== 'TAPTHE') {
          taoDT(q);
          v = Object.assign({}, v, { dt: q.code });
        }
        return ap(v);
      };
      const o = KT.dt35().theo.get(j.id),
        ten = p.fields.find(x => x.k === 'name'),
        lo = p.fields.find(x => x.k === 'type');
      if (o) {
        dt.value = o.code;
        if (ten) ten.value = o.ten;
        if (lo) lo.value = o.loai;
        p.desc =
          'Diễn giải có tên “' + o.ten + '”' + (o.moi ? ', chưa có trong danh mục nên tạo mã ' + o.code : ', đã có mã ' + o.code) + '.';
      } else if (/hay dùng nhất|đối tượng lẻ mặc định/.test(p.desc)) {
        dt.value = '';
        if (ten) ten.value = '';
        p.desc = 'Diễn giải không ghi tên. Chọn hoặc nhập ' + (laThue(j) === 'out' ? 'người mua' : 'người bán') + ' ghi trên hóa đơn.';
      } else if (/đoán từ diễn giải/.test(p.desc) && RONG.test(st(ten && ten.value))) {
        const q = LE[st(i.acc).slice(0, 3)] || ['CHUARO', 'Chưa rõ tên', 'KHAC'];
        dt.value = q[0];
        if (ten) ten.value = q[1];
        if (lo) lo.value = q[2];
        p.desc = 'Diễn giải không ghi tên. Tạm gắn “' + q[1] + '”, biết đúng người thì sửa lại.';
      }
      p.goiY = () => fix.ungVien(j, i.acc || (laThue(j) === 'out' ? '131' : '331')).filter(q => q.code !== dt.value);
    }
    /* lỗi gắn với một dòng mà chưa có cách sửa riêng: sửa thẳng dòng đó tại chỗ */
    if (!p && j && !j.tag && !khoa(j) && i.sev !== 'info')
      p = {
        key: 'DONG|' + i.id,
        desc: 'Sửa lại dòng này cho đúng rồi bấm Chấp nhận.',
        fields: [
          { k: 'ng', label: 'Ngày', value: D.fmt(ngay(j)), w: 90 },
          tk('no', 'Nợ', j.no),
          tk('co', 'Có', j.co),
          so('st', 'Số tiền', num(j.st)),
        ],
        apply: v => {
          const d = D.parse(v.ng),
            a = rnd(num(v.st));
          if (!d) return 'Ngày không hợp lệ';
          if (!a) return 'Chưa có số tiền';
          const r = haiVe(j, v);
          if (r) return r;
          j.ng = d;
          j.st = a;
          return '';
        },
      };
    return p;
  });

  /** đề xuất còn ô phải nhập tay thì không nằm trong “Chấp nhận tất cả” */
  const TUY = /^(unit|nghi|name|kh|nhd|hd2)$/;
  fix.canTay = p => {
    const v = UI.fx.vals[p.key] || {};
    return (
      (!!p.tay && !Object.keys(v).length) ||
      (p.fields || []).some(x => !TUY.test(x.k) && !st(v[x.k] !== undefined ? v[x.k] : x.value).trim())
    );
  };
})(window);
