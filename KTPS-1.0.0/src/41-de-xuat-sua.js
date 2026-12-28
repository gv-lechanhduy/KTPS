// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== ĐỀ XUẤT SỬA TỪNG LỖI + XÓA DỮ LIỆU CÓ CHỌN PHẠM VI =====
   KT.fix.propose(issue) → {key, desc, fields[], apply(values)}: đề xuất điền sẵn để người dùng sửa hoặc chấp nhận.
   Không tự ghi: chỉ ghi khi bấm Chấp nhận (từng lỗi) hoặc Chấp nhận tất cả; hoàn tác được phần bút toán. */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    D = KT.d,
    E = KT.esc,
    $ = UI.$,
    S = () => KT.S,
    num = KT.num,
    f = KT.f;
  const fix = (KT.fix = {});
  const fx = (UI.fx = { vals: {}, skip: {}, sel: {}, whole: false, err: {} });
  const nz = s => KT.imp.norm(s);
  const TYPES = [
    ['KH', 'Khách hàng'],
    ['NCC', 'Nhà cung cấp'],
    ['CSH', 'Chủ sở hữu / cổ đông'],
    ['KHAC', 'Khác'],
    ['NV', 'Nhân viên'],
  ];
  const STOP = [
    'chưa thanh toán',
    'chưa thu tiền',
    'tiền chuyển khoản',
    'bằng tiền mặt',
    'bán hàng',
    'mua hàng',
    'thu tiền',
    'trả tiền',
    'thanh toán',
    'công nợ',
    'đặt phòng',
    'lưu trú',
    'nhà cung cấp',
    'khách hàng',
    'chuyển khoản',
    'tiền mặt',
    'góp vốn',
    'tạm ứng',
    'ứng trước',
    'trả lại',
    'hóa đơn',
    'khách',
    'cọc',
    'vốn',
    'tiền',
  ];
  const STOPRE = new RegExp('(^|\\s)(?:' + STOP.join('|') + ')(?=\\s|$)', 'gi');
  /** đoán tên đối tượng từ diễn giải: "MUA HÀNG AN CƯỜNG (CÔNG NỢ) 2" → "AN CƯỜNG" */
  fix.guessName = dg => {
    let prev = '',
      t = String(dg || '')
        .normalize('NFC')
        .replace(/^\s*thuế gtgt[^–-]*[–-]\s*/i, '');
    if (/\S\s*\(/.test(t)) t = t.slice(0, t.indexOf('('));
    t = t
      .replace(/\([^)]*\)/g, ' ')
      .replace(/\d+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    while (t !== prev) {
      prev = t;
      t = t.replace(STOPRE, ' ').replace(/\s+/g, ' ').trim();
    }
    return t;
  };
  const allP = () => S().partners.concat(S().employees);
  const hasCode = c => allP().some(x => x.code === c);
  fix.codeFrom = (name, fallback) => {
    let b = nz(name).replace(/ /g, '').toUpperCase().slice(0, 10) || fallback || 'DT';
    let c = b,
      n = 1;
    while (hasCode(c)) c = b + ++n;
    return c;
  };
  fix.matchPartner = dg => {
    const nd = ' ' + nz(dg) + ' ';
    let best = null;
    allP().forEach(p => {
      const n = nz(p.name);
      if (n.length >= 3 && nd.includes(' ' + n + ' ') && (!best || n.length > nz(best.name).length)) best = p;
    });
    return best;
  };
  const tyOf = a => (/^131/.test(a) ? 'KH' : /^331/.test(a) ? 'NCC' : /^411/.test(a) ? 'CSH' : /^(141|334)/.test(a) ? 'NV' : 'KHAC');
  const createPartner = (code, name, type) => {
    if (hasCode(code)) return;
    if (type === 'NV' && code === 'TAPTHE') {
      S().employees.push({
        code,
        name: name || 'Tập thể người lao động',
        tapThe: true,
        chucDanh: '',
        cccd: '',
        mst: '',
        soBHXH: '',
        vao: '1900-01-01',
        nghi: '1900-01-01',
        luongCB: 0,
        phuCap: 0,
        anTrua: 0,
        luongDongBH: 0,
        tkChiPhi: '642',
        thueKieu: 'khongkhautru',
        thamGiaBH: false,
        npt: [],
      });
      return;
    }
    if (type === 'NV')
      S().employees.push({
        code,
        name: name || code,
        chucDanh: '',
        cccd: '',
        mst: '',
        soBHXH: '',
        vao: D.today(),
        luongCB: 0,
        phuCap: 0,
        anTrua: 0,
        luongDongBH: 0,
        tkChiPhi: '642',
        thueKieu: 'luytien',
        npt: [],
      });
    else
      S().partners.push({
        code,
        name: name || code,
        type: type || 'KHAC',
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
  const soTam = KT.nho(() => S().journal.filter(x => /^TAM/i.test(String(x.hd || ''))).length);
  /** đối tượng dùng nhiều nhất của từng loại, ít nhất hai lần: { NCC: mã, KH: mã… } */
  const hayDung = KT.nho(() => {
    const loai = new Map(allP().map(p => [p.code, p.type])),
      dem = {},
      R = {};
    S().journal.forEach(x => {
      const q = x.dt || x.dn || x.dc || '',
        t = loai.get(q);
      if (t) {
        const d = (dem[t] = dem[t] || {});
        d[q] = (d[q] || 0) + 1;
      }
    });
    Object.keys(dem).forEach(t => {
      const k = Object.keys(dem[t]).sort((a, b) => dem[t][b] - dem[t][a])[0];
      if (dem[t][k] >= 2) R[t] = k;
    });
    return R;
  });
  const ctx = () => {
    if (fix._c && fix._c.ver === KT.version) return fix._c;
    const L = KT.compute(),
      J = new Map(S().journal.map(j => [j.id, j])),
      N = new Map(L.all.map(l => [l.id, l])),
      miss = new Map();
    let adds = [];
    try {
      const o = KT.fill.missing().out;
      o.filter(e => e.type === 'edit').forEach(e => miss.set(e.id, e));
      adds = o.filter(e => e.type === 'add' && e.grp === 'Thuế GTGT còn thiếu');
    } catch (e) {}
    return (fix._c = { ver: KT.version, L, J, N, miss, adds });
  };

  /** đọc số hóa đơn / ký hiệu ghi trong diễn giải: “(HD C26TDL-109)”, “HD C26TDL 109”, “HD dau ra so 2” → { kh, hd } hoặc null */
  fix.hdRef = dg => {
    const t = String(dg || '');
    let m = /\bH[ĐD]\s*[:#]?\s*([1-9]?[CK]\d{2}[A-Z]{1,4})\s*[-\/ ]?\s*(\d{1,8})\b/i.exec(t);
    if (m) return { kh: m[1].toUpperCase(), hd: m[2].padStart(7, '0') };
    m = /\bH[ĐD]\s*(?:đầu ra|dau ra|đầu vào|dau vao)?\s*(?:số|so)\s*(\d{1,8})\b/i.exec(t);
    return m ? { kh: '', hd: m[1].padStart(7, '0') } : null;
  };
  fix.propose = KT.lop(i => {
    if (i.thua) return KT.thua.deXuat(i);
    const c = ctx(),
      j = i.id ? c.J.get(i.id) : null,
      nl = i.id ? c.N.get(i.id) : null;
    let p = null;
    if (i.code === 'E10' && i.p && nl) {
      p = {
        key: 'P|' + i.p,
        desc: 'Tạo đối tượng “' + i.p + '” (đối ứng TK ' + i.acc + ') trong danh mục',
        fields: [
          { k: 'name', label: 'Tên', value: fix.guessName(nl.dg) || i.p, w: 190 },
          { k: 'type', label: 'Loại', ty: 'sel', opts: TYPES, value: tyOf(i.acc) },
        ],
        apply: v => {
          createPartner(i.p, v.name, v.type);
          return '';
        },
      };
    } else if (i.code === 'E10' && i.vt && nl) {
      const tk = /^15\d/.test(i.acc || '') ? i.acc.slice(0, 3) : '156',
        lo = { 152: 'NVL', 153: 'CCDC', 155: 'TP', 156: 'HH' }[tk] || 'HH';
      p = {
        key: 'I|' + i.vt,
        desc: 'Tạo mã hàng “' + i.vt + '” (kho TK ' + tk + ') trong danh mục',
        fields: [
          { k: 'name', label: 'Tên hàng', value: nl.dg || i.vt, w: 190 },
          { k: 'unit', label: 'ĐVT', value: '', w: 60 },
        ],
        apply: v => {
          if (!S().items.some(x => x.code === i.vt))
            S().items.push({
              code: i.vt,
              name: v.name || i.vt,
              unit: v.unit || '',
              tk,
              loai: lo,
              nhom: '',
              tkDT: '5111',
              thue: '10',
              giaMua: 0,
              giaBan: 0,
              tonMin: 0,
            });
          return '';
        },
      };
    } else if (i.code === 'W12' && i.dh) {
      p = {
        key: 'O|' + i.dh,
        desc: 'Tạo đơn hàng “' + i.dh + '” trong danh mục',
        fields: [
          { k: 'name', label: 'Tên', value: i.dh, w: 160 },
          {
            k: 'loai',
            label: 'Loại',
            ty: 'sel',
            opts: [
              ['SX', 'Sản xuất'],
              ['BH', 'Bán hàng'],
              ['DV', 'Dịch vụ'],
              ['XD', 'Công trình'],
            ],
            value: 'SX',
          },
        ],
        apply: v => {
          if (!S().orders.some(x => x.code === i.dh)) S().orders.push({ code: i.dh, name: v.name || i.dh, loai: v.loai || 'SX' });
          return '';
        },
      };
    } else if (i.code === 'W09' && nl && j && j.vatOf && S().journal.some(x => x.id === j.vatOf)) {
      p = {
        key: 'VS|' + i.id,
        desc: 'Dòng thuế tự trích: đối tượng lấy theo dòng hàng gốc (gán đối tượng cho dòng gốc là dòng thuế tự cập nhật).',
        fields: [],
        apply: () => {
          const b = S().journal.find(x => x.id === j.vatOf);
          if (!b || !(b.dt || b.dn || b.dc)) return 'Dòng gốc chưa có đối tượng';
          KT.vatSync(b);
          return '';
        },
      };
    } else if (i.code === 'W09' && nl && j) {
      const sb = KT.mucLuc()
          .cung(j)
          .find(x => x !== j && (x.dt || x.dn || x.dc) && hasCode(x.dt || x.dn || x.dc)),
        sbc = sb ? sb.dt || sb.dn || sb.dc : '';
      const m0 = sbc ? allP().find(x => x.code === sbc) : fix.matchPartner(nl.dg),
        isNV = tyOf(i.acc) === 'NV' && !(m0 && S().employees.includes(m0));
      const m = isNV ? S().employees.find(x => x.code === 'TAPTHE') || null : m0,
        nm = m
          ? m.name
          : isNV
            ? 'Tập thể người lao động'
            : fix.guessName(nl.dg) ||
              (tyOf(i.acc) === 'CSH'
                ? 'Chủ sở hữu'
                : tyOf(i.acc) === 'KH'
                  ? 'Khách lẻ'
                  : tyOf(i.acc) === 'NCC'
                    ? 'Nhà cung cấp lẻ'
                    : 'Đối tượng chung');
      p = {
        key: 'D|' + i.id + '|' + i.side,
        desc:
          'Gán đối tượng cho TK ' +
          i.acc +
          ' (' +
          i.side +
          ')' +
          (isNV
            ? ': chưa nhận ra nhân viên cụ thể nên gán cho “Tập thể người lao động” (không tính lương, không sinh bút toán lương); muốn chi tiết thì đổi sang mã nhân viên có sẵn'
            : sbc
              ? ' theo dòng cùng chứng từ'
              : m
                ? ' theo tên trong diễn giải'
                : ', đoán từ diễn giải (sẽ tạo đối tượng mới, sửa mã/tên nếu cần)'),
        fields: [
          { k: 'dt', label: 'Mã đối tượng', value: m ? m.code : isNV ? 'TAPTHE' : fix.codeFrom(nm, 'DT'), list: 'fx-pt', w: 100 },
          { k: 'name', label: 'Tên (nếu tạo mới)', value: nm, w: 170 },
          { k: 'type', label: 'Loại', ty: 'sel', opts: TYPES, value: tyOf(i.acc) },
        ],
        apply: v => {
          const code = (v.dt || '').trim();
          if (!code) return 'Chưa có mã đối tượng';
          createPartner(code, v.name, v.type);
          const both = KT.acc.flag(nl.no, 'p') && KT.acc.flag(nl.co, 'p');
          if (both) {
            j.dn = i.side === 'Nợ' ? code : nl.dn || '';
            j.dc = i.side === 'Có' ? code : nl.dc || '';
          } else j.dt = code;
          return '';
        },
      };
    } else if (i.code === 'E01' && i.acc && j) {
      let g = '';
      for (let n = String(i.acc).length - 1; n >= 3; n--)
        if (KT.acc.has(i.acc.slice(0, n))) {
          g = i.acc.slice(0, n);
          break;
        }
      if (g)
        p = {
          key: 'A|' + i.id + '|' + i.fld,
          desc: 'TK ' + i.acc + ' chưa có trong hệ thống tài khoản; đề xuất dùng TK gần nhất (' + g + ' ' + KT.acc.name(g) + ')',
          fields: [{ k: 'acc', label: 'TK ' + (i.fld === 'no' ? 'Nợ' : 'Có'), value: g, list: 'fx-acc', w: 80 }],
          apply: v => {
            if (!KT.acc.has((v.acc || '').trim())) return 'Tài khoản không có trong hệ thống';
            j[i.fld] = v.acc.trim();
            return '';
          },
        };
    } else if (i.code === 'D21' && j && i.sgNo && i.sgCo) {
      p = {
        key: 'S|' + i.id,
        desc:
          (i.sgWhy || 'Theo cách hạch toán thông thường').replace(/^(?!Theo )(.)/, m => 'Theo ' + m.toLowerCase()) +
          ', đề xuất đổi Nợ ' +
          j.no +
          ' / Có ' +
          j.co +
          ' thành Nợ ' +
          i.sgNo +
          ' / Có ' +
          i.sgCo +
          '. Nếu định khoản hiện tại đúng (trường hợp đặc biệt) thì bấm Bỏ qua.',
        fields: [
          { k: 'no', label: 'TK Nợ', value: i.sgNo, list: 'fx-acc', w: 80 },
          { k: 'co', label: 'TK Có', value: i.sgCo, list: 'fx-acc', w: 80 },
        ],
        apply: v => {
          const a = (v.no || '').trim(),
            b = (v.co || '').trim();
          if (!KT.acc.has(a) || !KT.acc.has(b)) return 'TK chưa có trong hệ thống';
          if (a === b) return 'TK Nợ và TK Có trùng nhau';
          j.no = a;
          j.co = b;
          return '';
        },
      };
    } else if (i.code === 'D17' && j) {
      const L0 = KT.compute(),
        sg = Math.abs(L0.bal('155', '9999-12-31')) > 0 || !KT.acc.has('156') ? '155' : '156';
      p = {
        key: 'S|' + i.id,
        desc:
          'Giá vốn phải lấy từ kho: đề xuất Nợ 632 / Có ' +
          sg +
          ' (thay Có ' +
          j.co +
          '). Phần tiền mua hàng ghi riêng: Nợ ' +
          sg +
          ' / Có ' +
          j.co +
          ' khi nhập kho. Nếu là dịch vụ không qua kho thì dùng Nợ 154 rồi kết chuyển sang 632.',
        fields: [{ k: 'co', label: 'TK Có', value: sg, list: 'fx-acc', w: 80 }],
        apply: v => {
          const b = (v.co || '').trim();
          if (!KT.acc.has(b)) return 'TK chưa có trong hệ thống';
          j.co = b;
          return '';
        },
      };
    } else if (i.code === 'D02' && j && num(j.st) > 0) {
      p = {
        key: 'S|' + i.id,
        desc:
          'Chi phí ghi bên Có thường là nhập nhầm chiều: đề xuất đảo thành Nợ ' +
          j.co +
          ' / Có ' +
          j.no +
          '. Nếu là hoàn nhập, giảm chi phí hợp lệ thì bấm Bỏ qua.',
        fields: [],
        apply: () => {
          const t = j.no;
          j.no = j.co;
          j.co = t;
          const d = j.dn;
          j.dn = j.dc;
          j.dc = d;
          return '';
        },
      };
    } else if (i.code === 'W31' && i.ym) {
      const ym = i.ym,
        est = j ? KT.num(j.st) : 0;
      p = {
        key: 'GV|' + ym,
        desc: 'Nhập giá vốn thực tế tháng ' + ym.slice(5) + '/' + ym.slice(0, 4) + ' theo kiểm kê (đang ước tính ' + f(est) + ').',
        fields: [{ k: 'gv', label: 'Giá vốn thực tế', value: String(est), w: 130, ph: 'số tiền' }],
        apply: v => {
          const a = KT.rnd(num(v.gv));
          if (a < 0) return 'Giá vốn không âm';
          const e = D.eom(ym);
          if (a > 0)
            S().journal.push({
              id: KT.newId(),
              ct: 'GV-' + ym.slice(2, 4) + ym.slice(5),
              ng: e,
              dg: 'Giá vốn hàng bán tháng ' + ym.slice(5) + '/' + ym.slice(0, 4) + ' theo kiểm kê tồn kho',
              no: '632',
              co: '156',
              st: a,
            });
          S().company.gvSkip = Object.assign({}, S().company.gvSkip, { [ym]: true });
          return '';
        },
      };
    } else if (i.code === 'W30' && i.pt) {
      const pt = S().partners.find(x => x.code === i.pt);
      if (pt)
        p = {
          key: 'MSTT|' + i.pt,
          desc: 'Thay MST mẫu “' + pt.mst + '” của ' + pt.code + ' ' + (pt.name || '') + ' bằng MST thật.',
          fields: [{ k: 'mst', label: 'MST thật', value: '', w: 130, ph: '10 hoặc 13 số' }],
          apply: v => {
            const m = (v.mst || '').replace(/[\s.]/g, '');
            if (!/^\d{10}(-?\d{3})?$/.test(m) && !/^\d{12}$/.test(m)) return 'MST phải gồm 10 hoặc 13 số';
            if (/^00000000\d\d$/.test(m)) return 'Đây vẫn là MST mẫu, nhập MST thật';
            pt.mst = m;
            return '';
          },
        };
    } else if (i.code === 'W29' && j) {
      p = {
        key: 'T|' + i.id,
        desc: 'Thay số hóa đơn tạm “' + j.hd + '” bằng số thật in trên hóa đơn.',
        fields: [
          { k: 'hd', label: 'Số HĐ thật', value: '', w: 110, ph: 'số trên HĐ' },
          { k: 'kh', label: 'Ký hiệu', value: j.kh || '', w: 90 },
        ],
        apply: v => {
          const h = (v.hd || '').trim();
          if (!h || /^TAM/i.test(h)) return 'Chưa nhập số hóa đơn thật';
          j.hd = h;
          if ((v.kh || '').trim()) j.kh = v.kh.trim();
          const b = j.vatOf ? S().journal.find(x => x.id === j.vatOf) : null;
          if (b) {
            b.hd = h;
            if (j.kh) b.kh = j.kh;
          }
          return '';
        },
      };
    } else if (i.code === 'D30' && i.quy) {
      const von = KT.acc.has('4111') ? '4111' : '411',
        vay = KT.acc.has('3411') ? '3411' : '341';
      p = {
        key: 'G|' + i.id + '|quy',
        desc: 'Tiền đó là tiền gì? Áp dụng cho cả ' + i.quy.length + ' dòng.',
        fields: [
          {
            k: 'act',
            label: 'Chọn',
            ty: 'sel',
            opts: [
              ['', 'Chọn…'],
              ['giu', 'Tiền quỹ của công ty, giữ Có 111'],
              [von, 'Chủ góp vốn, đổi Có ' + von],
              [vay, 'Chủ cho công ty mượn, đổi Có ' + vay],
            ],
            value: '',
          },
        ],
        apply: v => {
          if (!v.act) return 'Chọn tiền đó là tiền gì';
          const ds = new Set(i.quy);
          S().journal.forEach(l => {
            if (ds.has(l.id)) v.act === 'giu' ? (l.giu = 'D30') : (l.co = v.act);
          });
          return '';
        },
      };
    } else if (i.code === 'D30' && j && i.sg) {
      p = {
        key: 'G|' + i.id,
        desc:
          'Tiền góp vốn / chuyển vào ngân hàng không phải từ quỹ tiền mặt: đề xuất đổi TK Có ' +
          j.co +
          ' thành ' +
          i.sg +
          ' (' +
          (KT.acc.name ? KT.acc.name(i.sg) : '') +
          '). Nếu thật sự là rút tiền mặt gửi ngân hàng thì bỏ qua.',
        fields: [{ k: 'co', label: 'TK Có', value: i.sg, list: 'fx-acc', w: 80 }],
        apply: v => {
          const a = (v.co || '').trim();
          if (!KT.acc.has(a)) return 'TK ' + a + ' chưa có trong hệ thống';
          j.co = a;
          return '';
        },
      };
    } else if (i.code === 'D31' && j && i.fld) {
      const t = nz(j.dg || ''),
        sg = /\b(tndn|thu nhap doanh nghiep)\b/.test(t)
          ? '3334'
          : /\btncn\b|thu nhap ca nhan/.test(t)
            ? '3335'
            : /mon bai|le phi|\bphi\b/.test(t)
              ? '3338'
              : KT.acc.has('33311')
                ? '33311'
                : '3331';
      p = {
        key: 'V|' + i.id,
        desc: 'TK 333 là tài khoản tổng hợp; đề xuất ghi vào ' + sg + ' (' + (KT.acc.name ? KT.acc.name(sg) : '') + ') theo diễn giải.',
        fields: [{ k: 'acc', label: 'TK ' + (i.fld === 'no' ? 'Nợ' : 'Có'), value: sg, list: 'fx-acc', w: 80 }],
        apply: v => {
          const a = (v.acc || '').trim();
          if (!KT.acc.has(a) || a === '333') return 'Chọn TK chi tiết của 333';
          j[i.fld] = a;
          return '';
        },
      };
    } else if (i.code === 'T11' && i.exp) {
      p = {
        key: 'L|' + i.ym,
        desc:
          'Trích bổ sung chi phí lương tháng ' +
          i.ym.slice(5) +
          '/' +
          i.ym.slice(0, 4) +
          ': Nợ ' +
          i.cpAcc +
          ' / Có 334, ngày cuối tháng (đã trả ' +
          f(i.paid) +
          ', đã trích ' +
          f(i.accd) +
          ').',
        fields: [
          { k: 'amt', label: 'Số tiền', value: f(i.exp), w: 110 },
          { k: 'tk', label: 'TK chi phí', value: i.cpAcc, list: 'fx-acc', w: 80 },
        ],
        apply: v => {
          const a = KT.rnd(num(v.amt)),
            tk = (v.tk || '').trim();
          if (!a) return 'Chưa nhập số tiền';
          if (!KT.acc.has(tk)) return 'TK chi phí chưa có trong hệ thống';
          S().journal.push({
            id: KT.newId(),
            ct: 'TL' + i.ym.slice(2, 4) + '-' + i.ym.slice(5) + 'B',
            ng: D.eom(i.ym),
            dg: 'Trích bổ sung lương tháng ' + i.ym.slice(5) + '/' + i.ym.slice(0, 4),
            no: tk,
            co: '334',
            st: a,
          });
          return '';
        },
      };
    } else if (i.code === 'E04' && j) {
      const raw = String(j.ng || '')
          .replace(/[T\s]+\d{1,2}:\d{2}.*$/, '')
          .trim(),
        JJ = S().journal,
        ix = JJ.indexOf(j);
      const y2 = /^(\d{1,2})[-\/. ](\d{1,2})[-\/. ](\d{2})$/.exec(raw),
        dY2 = y2 ? D.parse(y2[1] + '/' + y2[2] + '/20' + y2[3]) : ''; // 28-02-26 → 28/02/2026
      const nb = JJ.find(x => x.ct && x.ct === j.ct && x !== j && D.parse(x.ng)),
        prev =
          ix > 0
            ? JJ.slice(0, ix)
                .reverse()
                .find(x => D.parse(x.ng))
            : null,
        next = JJ.slice(ix + 1).find(x => D.parse(x.ng));
      const g =
        D.parse(raw) || dY2 || (nb ? D.parse(nb.ng) : '') || (prev ? D.parse(prev.ng) : '') || (next ? D.parse(next.ng) : '') || D.today();
      const why = D.parse(raw)
        ? 'chuẩn hóa lại'
        : dY2
          ? 'đọc năm 2 chữ số (' + raw + ')'
          : nb
            ? 'lấy ngày của chứng từ ' + j.ct
            : prev
              ? 'lấy ngày của dòng liền trước (đang trống/sai: “' + raw + '”)'
              : next
                ? 'lấy ngày của dòng liền sau'
                : 'lấy ngày hôm nay';
      p = {
        key: 'N|' + i.id,
        desc: 'Ngày chứng từ chưa hợp lệ; đề xuất ' + why + '. Kiểm tra lại cho đúng ngày thực tế.',
        fields: [{ k: 'ng', label: 'Ngày', value: D.fmt(g), w: 90 }],
        apply: v => {
          const d = D.parse(v.ng);
          if (!d) return 'Ngày không hợp lệ';
          j.ng = d;
          return '';
        },
      };
    } else if (i.code === 'E03' && j && c.miss.has(i.id)) {
      const e = c.miss.get(i.id);
      p = {
        key: 'M|' + i.id,
        desc: 'Kết chuyển chưa có số tiền; theo phát sinh thực tế của tháng là ' + e.now.no + '/' + e.now.co,
        fields: [{ k: 'amt', label: 'Số tiền', value: f(e.now.st), w: 120 }],
        apply: v => {
          j.no = e.now.no;
          j.co = e.now.co;
          j.st = KT.rnd(num(v.amt));
          return '';
        },
      };
    } else if (i.code === 'W14' && j && i.exp) {
      p = {
        key: 'T|' + i.id,
        desc: 'Số thuế khác giá trị chưa thuế × thuế suất; đề xuất sửa theo công thức',
        fields: [{ k: 'amt', label: 'Số thuế', value: f(i.exp), w: 110 }],
        apply: v => {
          j.st = KT.rnd(num(v.amt));
          return '';
        },
      };
    } else if (i.code === 'W10' && j && nl) {
      const na = x =>
        String(x || '')
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/đ/gi, 'd')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, ' ')
          .trim();
      const dgn = ' ' + na(nl.dg) + ' ',
        tkw = /^15\d/.test(nl.no) ? nl.no.slice(0, 3) : nl.co.slice(0, 3);
      const its = S().items.filter(x => x.code);
      const hit = its.filter(x => dgn.includes(' ' + na(x.code) + ' ') || (na(x.name).length > 2 && dgn.includes(' ' + na(x.name) + ' ')));
      const it = hit.find(x => x.tk === tkw) || hit[0] || its.find(x => x.tk === tkw && its.filter(y => y.tk === tkw).length === 1) || null;
      const q = it && +it.giaMua > 0 ? KT.rnd((nl.amt / it.giaMua) * 100) / 100 : 1;
      const pf = { 152: 'NVL', 153: 'CCDC', 155: 'SP', 156: 'HH' }[tkw] || 'HH';
      const spm = /\b(?:sp|san pham|ma hang|ma)\s+([a-z0-9][a-z0-9\-]{1,14})\b/.exec(KT.imp.norm(nl.dg || ''));
      let nc = spm && !/^(hoa|ban|mua|nhap|xuat)$/.test(spm[1]) ? spm[1].toUpperCase() : pf + '01',
        nn = 1;
      while (S().items.some(x => x.code === nc)) nc = pf + String(++nn).padStart(2, '0');
      p = {
        key: 'W|' + i.id,
        desc:
          'Bút toán kho TK ' +
          tkw +
          ' thiếu mã hàng / số lượng' +
          (it
            ? '; đoán mã “' + it.code + '” theo diễn giải'
            : '; chưa đoán được mã hàng nên điền mẫu mã mới “' + nc + '” (sẽ tạo trong danh mục, bạn sửa mã/tên nếu cần)') +
          (it && q !== 1 ? ', số lượng ước tính theo giá mua' : ', số lượng mẫu = 1, bạn sửa nếu khác'),
        fields: [
          { k: 'vt', label: 'Mã hàng', value: j.vt || (it ? it.code : nc), list: 'fx-it', w: 110 },
          { k: 'sl', label: 'Số lượng', value: j.sl ? String(j.sl) : String(q), w: 80 },
          ...(it ? [] : [{ k: 'name', label: 'Tên hàng', value: (nl.dg || nc).slice(0, 60), w: 160 }]),
        ],
        apply: v => {
          const code = (v.vt || '').trim(),
            sl = num(v.sl);
          if (!code) return 'Chưa có mã hàng';
          if (!(sl > 0)) return 'Chưa có số lượng';
          if (!S().items.some(x => x.code === code))
            S().items.push({
              code,
              name: v.name || code,
              unit: '',
              tk: tkw,
              loai: { 152: 'NVL', 153: 'CCDC', 155: 'TP', 156: 'HH' }[tkw] || 'HH',
              nhom: '',
              tkDT: '5111',
              thue: '10',
              giaMua: 0,
              giaBan: 0,
              tonMin: 0,
            });
          j.vt = code;
          j.sl = sl;
          return '';
        },
      };
    } else if (i.code === 'W13' && i.ct) {
      const ids = c.L.lines.filter(l => l.vk === i.ct && l.date === i.date).map(l => l.id);
      p = {
        key: 'C|' + i.ct + '|' + i.date,
        desc:
          'Chi tiền mặt ≥ ngưỡng: đổi TK Có 111 thành 112 nếu thực tế đã chuyển khoản; chọn “Được trừ” nếu thuộc diện ngoại lệ' +
          (c.L.bal('112', i.date) > 0 ? '' : ' (ngân hàng chưa có số dư nên chưa điền sẵn)'),
        fields: [
          {
            k: 'act',
            label: 'Cách xử lý',
            ty: 'sel',
            opts: [
              ['', 'Chọn cách xử lý…'],
              ['tk', 'Đổi 111 → 112'],
              ['ok', 'Gắn nhãn Được trừ'],
            ],
            value: c.L.bal('112', i.date) >= (i.cash || 0) - 0.5 && c.L.bal('112', i.date) > 0 ? 'tk' : '',
          },
        ],
        apply: v => {
          if (!v.act) return 'W13: chưa chọn cách xử lý (tài khoản ngân hàng không đủ số dư để đổi sang 112)';
          const set = new Set(ids);
          let n = 0;
          S().journal.forEach(x => {
            if (!set.has(x.id)) return;
            if (v.act === 'ok') {
              if (/^(15|2[1-4]|6|8)/.test(x.no)) {
                x.tn = 'OK';
                n++;
              }
            } else if (String(x.co).startsWith('111')) {
              x.co = '112' + String(x.co).slice(3);
              n++;
            }
          });
          return n ? '' : 'Không tìm thấy dòng cần sửa';
        },
      };
    } else if (/^(T03|T04|T05|T06|T10|X06)$/.test(i.code)) {
      const mm = /[Tt]háng (\d{2})\/(\d{4})/.exec(i.msg || '');
      const m = mm ? mm[2] + '-' + mm[1] : '';
      const kind =
        { T03: 'bl', T04: 'kh', T05: 'pb', T06: 'kc', T10: 'dc' }[i.code] ||
        (/lương/.test(i.msg) ? 'bl' : /khấu hao/.test(i.msg) ? 'kh' : 'pb');
      const nm = {
        bl: 'lương, BHXH, thuế TNCN',
        kh: 'khấu hao TSCĐ',
        pb: 'phân bổ chi phí trả trước',
        kc: 'kết chuyển chi phí dịch vụ/sản xuất (154 → 632) và xác định kết quả (911)',
        dc: 'ghi nhận chi phí còn thiếu (khoản đã chi nhưng chưa trích chi phí)',
      }[kind];
      if (m)
        p = {
          key: 'G|' + kind + '|' + m,
          desc:
            (i.code === 'X06' ? 'Sinh lại' : 'Sinh') +
            ' bút toán tự động ' +
            nm +
            ' ' +
            (kind === 'kc' ? KT.auto.kyKC(m).ten : 'tháng ' + m.slice(5) + '/' + m.slice(0, 4)) +
            ' theo dữ liệu hiện tại',
          fields: [],
          apply: () => {
            const A = KT.auto;
            if (kind === 'kc') {
              const pr = A.giaThanh(m),
                pl = A.boTrung(pr.lines);
              if (pl.length) {
                A.apply(pr.tag, pl);
                KT.touch(true);
              }
            }
            const r =
              kind === 'bl'
                ? A.payroll(m)
                : kind === 'kh'
                  ? A.depreciation(m)
                  : kind === 'pb'
                    ? A.prepaid(m)
                    : kind === 'dc'
                      ? A.accrue(m)
                      : A.ketChuyen(m);
            if (kind === 'dc') r.lines = r.lines.filter(l => A.uocDuoc(m, l));
            if (!r.lines.length) return 'Không có số liệu để sinh ' + nm;
            A.apply(r.tag, r.lines);
            return '';
          },
        };
    } else if (i.code === 'X10' && i.emp) {
      const e = S().employees.find(x => x.code === i.emp),
        tuSo = e && KT.lg.hoSoTrai().find(n => n.code === e.code);
      if (tuSo)
        p = {
          key: 'NVX|' + e.code,
          desc: e.name + ' có lương trong Sổ PS: lấy mức lương, tháng vào làm từ sổ để đủ hồ sơ',
          fields: [],
          apply: () => {
            KT.lg.chinhHoSo(tuSo);
            KT.touch(true);
            return '';
          },
        };
      else if (e)
        p = {
          key: 'NVX|' + e.code,
          desc:
            'Chuyển ' +
            e.code +
            ' thành đối tượng tập thể (không tính lương), sau đó sinh lại bút toán lương và kết chuyển của các tháng bị ảnh hưởng',
          fields: [
            {
              k: 'act',
              label: 'Xử lý',
              ty: 'sel',
              opts: [
                ['tap', 'Chuyển thành tập thể, sinh lại bút toán'],
                ['del', 'Xóa hẳn nhân viên, sinh lại bút toán'],
              ],
              value: 'tap',
            },
          ],
          apply: v => {
            const A = KT.auto;
            if (v.act === 'del') {
              S().employees = S().employees.filter(x => x !== e);
              S().journal.forEach(l => {
                ['dt', 'dn', 'dc', 'dt2'].forEach(k => {
                  if (l[k] === e.code) l[k] = '';
                });
              });
            } else Object.assign(e, { tapThe: true, vao: '1900-01-01', nghi: '1900-01-01', thamGiaBH: false, thueKieu: 'khongkhautru' });
            KT.touch(true);
            const tags = [
              ...new Set(
                S()
                  .journal.filter(l => l.tag && /^auto-bl:/.test(l.tag))
                  .map(l => l.tag),
              ),
            ];
            tags.forEach(tg => {
              const m = tg.slice(8),
                r = A.payroll(m);
              KT.S.journal = KT.S.journal.filter(l => l.tag !== tg);
              KT.touch(true);
              if (r.lines.length) A.apply(tg, A.payroll(m).lines);
            });
            [
              ...new Set(
                S()
                  .journal.filter(l => l.tag && /^auto-kc:/.test(l.tag))
                  .map(l => l.tag),
              ),
            ].forEach(tg => {
              const k = /^auto-kc:(\d{4}-\d{2}-\d{2})_(\d{4}-\d{2}-\d{2})$/.exec(tg);
              if (!k) return;
              KT.S.journal = KT.S.journal.filter(l => l.tag !== tg);
              KT.touch(true);
              const r = A.closing(k[1], k[2], KT.tenKy(k[1], k[2]));
              if (r.lines.length) A.apply(tg, r.lines);
            });
            KT.touch(true);
            return '';
          },
        };
    } else if (i.code === 'T07' && i.per) {
      p = {
        key: 'G|gtgt|' + i.per,
        desc: 'Ghi bút toán thuế GTGT kỳ ' + (i.label || i.per) + ' theo số liệu hiện tại',
        fields: [],
        apply: () => {
          const r = KT.auto.vatOffset(i.per);
          if (!r.lines.length) return 'Không có số thuế để ghi';
          KT.auto.apply(r.tag, r.lines);
          return '';
        },
      };
    } else if (i.code === 'T08' && i.yr) {
      p = {
        key: 'G|tndn|' + i.yr,
        desc: 'Ghi chi phí thuế TNDN hiện hành năm ' + i.yr + ' (Nợ 8211 / Có 3334)',
        fields: [],
        apply: () => {
          const r = KT.auto.citExpense(i.yr);
          if (!r.lines.length) return 'Không có thuế TNDN phải nộp';
          KT.auto.apply(r.tag, r.lines);
          return '';
        },
      };
    } else if ((i.code === 'X08' || i.code === 'X09') && i.tag) {
      const tg = i.tag,
        nh = (i.hits || []).length;
      p = {
        key: 'X8|' + tg,
        desc:
          i.code === 'X08'
            ? 'Bút toán tự động trùng với ' + nh + ' dòng nhập tay; chọn cách xử lý'
            : 'Bút toán tự động ở tháng không có nghiệp vụ; đề xuất bỏ',
        fields: [
          {
            k: 'act',
            label: 'Xử lý',
            ty: 'sel',
            opts:
              i.code === 'X08'
                ? [
                    ['drop', 'Giữ nhập tay, bỏ bút toán tự động'],
                    ['replace', 'Thay ' + nh + ' dòng nhập tay bằng bút toán tự động'],
                  ]
                : [['drop', 'Bỏ bút toán tự động này']],
            value: 'drop',
          },
        ],
        apply: v => {
          const n0 = S().journal.length;
          if (v.act === 'replace') {
            const set = new Set(i.hits);
            S().journal = S().journal.filter(l => !set.has(l.id));
          } else S().journal = S().journal.filter(l => l.tag !== tg);
          return S().journal.length < n0 || !S().journal.some(l => l.tag === tg) ? '' : 'Không còn gì để xử lý';
        },
      };
    } else if (i.code === 'D01' && j && /^511/.test(j.no) && /^(111|112|131)/.test(j.co)) {
      const g = KT.acc.has('5211') ? '5211' : '521';
      p = {
        key: 'A|' + i.id + '|no',
        desc: 'Giảm trừ doanh thu ghi Nợ ' + g + ' thay vì Nợ ' + j.no,
        fields: [{ k: 'acc', label: 'TK Nợ', value: g, list: 'fx-acc', w: 80 }],
        apply: v => {
          if (!KT.acc.has((v.acc || '').trim())) return 'Tài khoản không có trong hệ thống';
          j.no = v.acc.trim();
          return '';
        },
      };
    } else if (i.code === 'D04' && j) {
      const it = S().items.find(x => x.code === j.vt),
        g = (it && it.tk) || '156';
      p = {
        key: 'A|' + i.id + '|no',
        desc: 'Hàng mua về ghi nhập kho Nợ ' + g + ' thay vì Nợ 632',
        fields: [{ k: 'acc', label: 'TK Nợ', value: g, list: 'fx-acc', w: 80 }],
        apply: v => {
          if (!KT.acc.has((v.acc || '').trim())) return 'Tài khoản không có trong hệ thống';
          j.no = v.acc.trim();
          return '';
        },
      };
    } else if (i.code === 'W11' && j) {
      const it = S().items.find(x => x.code === j.vt),
        fl = /^15/.test(j.no) ? 'no' : 'co';
      if (it && it.tk)
        p = {
          key: 'A|' + i.id + '|' + fl,
          desc: 'Mã hàng ' + j.vt + ' thuộc kho TK ' + it.tk + '; đề xuất đổi TK ' + (fl === 'no' ? 'Nợ' : 'Có'),
          fields: [{ k: 'acc', label: 'TK ' + (fl === 'no' ? 'Nợ' : 'Có'), value: it.tk, list: 'fx-acc', w: 80 }],
          apply: v => {
            if (!KT.acc.has((v.acc || '').trim())) return 'Tài khoản không có trong hệ thống';
            j[fl] = v.acc.trim();
            return '';
          },
        };
    } else if ((i.code === 'W17' || i.code === 'T02') && i.ct) {
      const e = (c.adds || []).find(x => x.line.ct === i.ct);
      if (e)
        p = {
          key: 'V|' + i.ct,
          desc: 'Thêm dòng thuế GTGT Nợ ' + e.line.no + ' / Có ' + e.line.co + ' (' + e.line.thue + '% × ' + f(e.line.gt) + ')',
          fields: [{ k: 'amt', label: 'Số thuế', value: f(e.line.st), w: 110 }],
          apply: v => {
            const a = KT.rnd(num(v.amt));
            if (!a) return 'Chưa có số thuế';
            S().journal.push(Object.assign({}, e.line, { st: a, id: KT.newId(), mod: D.today() }));
            return '';
          },
        };
    } else if (i.code === 'W19' && j) {
      p = {
        key: 'R|' + i.id,
        desc: 'Ngoài thời hạn giảm thuế: đề xuất thuế suất 10% và tính lại số thuế',
        fields: [{ k: 'amt', label: 'Số thuế 10%', value: f(KT.rnd((num(j.st) * 10) / 8)), w: 110 }],
        apply: v => {
          j.thue = '10';
          j.st = KT.rnd(num(v.amt));
          return '';
        },
      };
    } else if (i.code === 'W20' && j) {
      const tgt = KT.mucLuc().id.get(j.vatOf) || j; // dòng thuế tự trích: sửa ở dòng hàng gốc rồi đồng bộ lại, kẻo bị ghi đè
      // số, ký hiệu lấy ở dòng cùng chứng từ, rồi mới đến dòng cùng đối tượng
      const co = them => x => x !== j && x !== tgt && x.hd && them(x),
        cung = KT.mucLuc().cung(j),
        s1 = cung.find(co(() => true)) || {},
        s2 = cung.find(co(x => x.kh)) || (KT.mucLuc().dt.get(j.dt) || []).find(co(x => x.kh)) || {};
      const isOut = (/^(3331|333$)/.test(j.co || '') || /^(511|711)/.test(tgt.co || '')) && !/^133/.test(tgt.no),
        sg = KT.invSuggest ? KT.invSuggest(isOut ? 'BAN' : 'MUA', tgt.dt || j.dt) : { hd: '', kh: '' },
        yy = String(D.parse(j.nhd) || D.parse(j.ng) || D.today()).slice(2, 4);
      const rf = (() => {
        const cand = [tgt, j].concat(
          (KT.mucLuc().ngay.get(D.parse(j.ng)) || []).filter(
            x =>
              x !== j &&
              x !== tgt &&
              !x.vatOf &&
              ((j.ct && x.ct === j.ct) || [0.05, 0.08, 0.1].some(r => Math.abs(num(x.st) * r - num(j.st)) <= 1)),
          ),
        );
        for (const x of cand) {
          const r = fix.hdRef(x.dg);
          if (r) return r;
        }
        return null;
      })();
      const khMau = (rf && rf.kh) || j.kh || s1.kh || s2.kh || sg.kh || '1C' + yy + 'TAA',
        hdMau =
          (rf && rf.hd) ||
          s1.hd ||
          (isOut
            ? sg.hd || '0000001'
            : (() => {
                /* hóa đơn mua vào: số thật chỉ có trên hóa đơn của nhà cung cấp; đề xuất số kế tiếp của chính nhà cung cấp đó, nếu chưa có thì số tạm TAM… (cảnh báo W29 nhắc thay bằng số thật) */
                const pt = tgt.dt || j.dt || '',
                  hs = (KT.mucLuc().dt.get(pt) || []).filter(x => x.hd && /^\d+$/.test(String(x.hd).trim())).map(x => String(x.hd).trim()),
                  mx = hs.sort((a, b) => a.length - b.length || (a < b ? -1 : 1)).pop();
                if (mx) return String(+mx + 1).padStart(mx.length, '0');
                const nt = soTam() + 1;
                return 'TAM' + String(nt).padStart(4, '0');
              })());
      const nhd = { k: 'nhd', label: 'Ngày HĐ', value: D.fmt(D.parse(j.nhd) || D.parse(j.ng) || ''), w: 90 },
        kh = { k: 'kh', label: 'Ký hiệu', value: khMau, w: 90, ph: 'vd 1C' + yy + 'TAA' };
      if (i.sev === 'warn')
        p = {
          key: 'H|' + i.id,
          desc:
            'Điền số hóa đơn cho dòng thuế' +
            (rf
              ? ' (đọc từ diễn giải: ' + (rf.kh ? rf.kh + ' ' : '') + 'số ' + rf.hd + ')'
              : s1.hd
                ? ' (lấy theo dòng cùng chứng từ)'
                : isOut
                  ? ' (đề xuất số kế tiếp theo ký hiệu dùng gần nhất, sửa nếu khác hóa đơn đã phát hành)'
                  : ' (số thật chỉ có trên hóa đơn nhà cung cấp: đề xuất số kế tiếp của nhà cung cấp này hoặc số tạm TAM…; nhớ thay bằng số thật trước khi kê khai)'),
          fields: [{ k: 'hd', label: 'Số HĐ', value: hdMau, w: 100, ph: isOut ? '0000001' : 'số trên HĐ' }, kh, nhd],
          apply: v => {
            if (!(v.hd || '').trim()) return 'Chưa nhập số hóa đơn';
            tgt.hd = v.hd.trim();
            if (v.kh) tgt.kh = v.kh.trim();
            if (D.parse(v.nhd)) tgt.nhd = D.parse(v.nhd);
            if (tgt !== j) KT.vatSync(tgt);
            return '';
          },
        };
      else
        p = {
          key: 'H|' + i.id,
          desc: 'Điền ký hiệu và ngày hóa đơn (mẫu: ngày hóa đơn = ngày chứng từ)',
          fields: [kh, nhd],
          apply: v => {
            if (!(v.kh || '').trim()) return 'Chưa nhập ký hiệu hóa đơn';
            tgt.kh = v.kh.trim();
            if (D.parse(v.nhd)) tgt.nhd = D.parse(v.nhd);
            if (tgt !== j) KT.vatSync(tgt);
            return '';
          },
        };
    } else if (i.code === 'W21' && j && i.sev === 'warn') {
      /* đề xuất đối tượng: (1) dòng cùng chứng từ, (2) tên trong diễn giải khớp danh mục, (3) đối tượng hay dùng với TK đối ứng, (4) đối tượng lẻ mặc định (tự tạo) */
      const base = KT.mucLuc().id.get(j.vatOf) || null,
        ref = base || j,
        pOf = x => x.dt || x.dn || x.dc || '';
      const isOut = /^3331/.test(j.co || (c.N.get(j.id) || {}).co || '') || /^3331/.test((c.N.get(j.id) || {}).co || ''),
        typ = isOut ? 'KH' : 'NCC';
      const sib = KT.mucLuc()
          .cung(j)
          .find(x => x !== j && x !== ref && pOf(x) && hasCode(pOf(x))),
        own = pOf(ref) && hasCode(pOf(ref)) ? pOf(ref) : '';
      const mp = fix.matchPartner((ref.dg || '') + ' ' + (j.dg || '')),
        fav = hayDung()[typ] || '';
      const dfl = isOut ? { code: 'KHLE', name: 'Khách lẻ' } : { code: 'NCCLE', name: 'Nhà cung cấp lẻ' };
      const code = own || (sib ? pOf(sib) : '') || (mp ? mp.code : '') || fav || dfl.code,
        known = hasCode(code),
        nm = known ? (allP().find(x => x.code === code) || {}).name : dfl.name;
      const src = own
        ? 'theo dòng hàng gốc'
        : sib
          ? 'theo dòng cùng chứng từ'
          : mp
            ? 'theo tên trong diễn giải'
            : fav
              ? 'theo đối tượng hay dùng nhất'
              : 'đối tượng lẻ mặc định (chưa nhận ra tên; sẽ tự tạo trong danh mục, đổi sang mã đúng nếu biết)';
      p = {
        key: 'D|' + i.id + '|vat',
        desc: 'Gắn đối tượng cho ' + (base ? 'dòng hàng gốc và dòng thuế tự trích' : 'dòng thuế') + ': ' + src + '.',
        fields: [
          { k: 'dt', label: 'Mã đối tượng', value: code, list: 'fx-pt', w: 110 },
          { k: 'name', label: 'Tên (nếu là mã mới)', value: nm || code, w: 170 },
        ],
        apply: v => {
          const cd = (v.dt || '').trim();
          if (!cd) return 'Chưa có mã đối tượng';
          if (!hasCode(cd)) createPartner(cd, (v.name || '').trim() || cd, typ);
          if (base) {
            if (!pOf(base)) base.dt = cd;
            KT.vatSync(base);
            if (!pOf(j)) j.dt = cd;
          } else j.dt = cd;
          return '';
        },
      };
    } else if (i.code === 'W21' && i.sev === 'info') {
      const cd = (/Đối tượng (\S+)/.exec(i.msg) || [])[1],
        pt = cd && S().partners.find(x => x.code === cd);
      if (pt) {
        /* đề xuất MST: (1) ghi trong diễn giải các dòng của đối tượng, (2) đối tượng cùng tên đã có MST, (3) số CCCD 12 số (cá nhân), (4) để trống kèm hướng dẫn tra cứu */
        const rx = /(?:\bmst\b|ma so thue|mã số thuế)[\s:#.\-]*([0-9]{10}(?:[\s\-]?[0-9]{3})?)\b/i,
          norm = x => nz(x || '');
        let sg = '',
          src = '';
        for (const x of S().journal) {
          if (![x.dt, x.dn, x.dc].includes(cd)) continue;
          const m = rx.exec(String(x.dg || '') + ' ' + String(x.nhd || '')) || rx.exec(String(x.dg || ''));
          if (m) {
            sg = m[1].replace(/\s/g, '');
            src = 'đọc từ diễn giải “' + String(x.dg).slice(0, 40) + '”';
            break;
          }
        }
        if (!sg) {
          const q = S().partners.find(x => x !== pt && x.mst && norm(x.name) && norm(x.name) === norm(pt.name));
          if (q) {
            sg = q.mst;
            src = 'đối tượng ' + q.code + ' cùng tên đã có MST';
          }
        }
        if (!sg && /^\d{12}$/.test(String(pt.cccd || '').trim())) {
          sg = String(pt.cccd).trim();
          src = 'cá nhân: dùng số CCCD làm mã số thuế';
        }
        const tmpN = S().partners.filter(x => /^00000000\d\d$/.test(String(x.mst || ''))).length + 1,
          isRetail0 = /\b(khach le|le)\b/.test(norm(pt.name));
        if (!sg && !isRetail0) {
          sg = '00000000' + String(tmpN).padStart(2, '0');
          src = 'MST mẫu tạm, thay bằng MST thật in trên hóa đơn; cảnh báo W30 sẽ nhắc cho đến khi thay';
        }
        const isRetail = /\b(khach le|le)\b/.test(norm(pt.name));
        p = {
          key: 'MST|' + cd,
          desc:
            'Nhập mã số thuế cho ' +
            cd +
            ' ' +
            (pt.name || '') +
            (sg
              ? ' (đề xuất: ' + src + ')'
              : isRetail
                ? ' (khách lẻ không có MST: có thể Bỏ qua)'
                : ' (chưa tìm thấy trong sổ; tra cứu tại tracuunnt.gdt.gov.vn theo tên hoặc số điện thoại, hoặc Bỏ qua nếu là cá nhân không kinh doanh)'),
          fields: [{ k: 'mst', label: 'MST', value: sg, w: 130, ph: '10 hoặc 13 số' }],
          apply: v => {
            const m = (v.mst || '').replace(/[\s.]/g, '');
            if (!m) return 'Chưa nhập MST';
            if (!/^\d{10}(-?\d{3})?$/.test(m) && !/^\d{12}$/.test(m)) return 'MST phải gồm 10 hoặc 13 số (cá nhân có thể dùng 12 số CCCD)';
            pt.mst = m;
            return '';
          },
        };
      }
    } else if (/^(W23|W24|W25|W26)$/.test(i.code)) {
      const cd = (/Nhân viên (\S+)/.exec(i.msg) || [])[1],
        e = cd && S().employees.find(x => x.code === cd);
      const fd = { W23: ['cccd', 'Số CCCD'], W24: ['soBHXH', 'Số sổ BHXH'], W25: ['mst', 'MST cá nhân'], W26: ['luongCB', 'Lương cơ bản'] }[
        i.code
      ];
      if (e)
        p = {
          key: 'NV|' + cd + '|' + fd[0],
          desc:
            'Nhập ' + fd[1].toLowerCase() + ' cho ' + cd + ' ' + e.name + (i.code === 'W25' ? ' (mẫu: dùng số CCCD làm MST cá nhân)' : ''),
          fields: [{ k: 'v', label: fd[1], value: i.code === 'W25' ? e.cccd || '' : '', w: 130 }],
          apply: v => {
            const x = (v.v || '').trim();
            if (!x) return 'Chưa nhập ' + fd[1].toLowerCase() + ' của ' + cd;
            e[fd[0]] = fd[0] === 'luongCB' ? num(x) : x;
            return '';
          },
        };
    } else if (i.code === 'K01' && j) {
      p = {
        key: 'K1|' + i.id,
        desc: 'Đảo chiều thành Nợ ' + j.co + ' / Có ' + j.no,
        fields: [],
        apply: () => {
          const t = j.no;
          j.no = j.co;
          j.co = t;
          return '';
        },
      };
    } else if (i.code === 'K02' && j) {
      const fl = String(j.no).startsWith('421') ? 'no' : 'co';
      p = {
        key: 'K2|' + i.id,
        desc: 'Đổi TK ' + (fl === 'no' ? 'Nợ' : 'Có') + ' 421 thành 911 (lãi/lỗ kết chuyển từ 911 sang 421 sau)',
        fields: [{ k: 'acc', label: 'TK ' + (fl === 'no' ? 'Nợ' : 'Có'), value: '911', list: 'fx-acc', w: 80 }],
        apply: v => {
          const a = (v.acc || '').trim();
          if (!KT.acc.has(a)) return 'Tài khoản không có trong hệ thống';
          j[fl] = a;
          return '';
        },
      };
    } else if (i.code === 'K05' && i.kcm) {
      const m = i.kcm,
        to = D.eom(m);
      p = {
        key: 'K5|' + m,
        desc:
          'Chuyển ngày các dòng kết chuyển nhập tay tháng ' +
          m.slice(5) +
          '/' +
          m.slice(0, 4) +
          ' về ' +
          D.fmt(to) +
          ', sau đó kết chuyển bổ sung phần còn thiếu',
        fields: [],
        apply: () => {
          S().journal.forEach(l => {
            if (
              !l.tag &&
              String(D.parse(l.ng) || '').slice(0, 7) === m &&
              (String(l.no).startsWith('911') || String(l.co).startsWith('911'))
            )
              l.ng = to;
          });
          KT.touch(true);
          fix.kcFix(m, 'auto');
          return '';
        },
      };
    } else if (i.code === 'K03' && i.kcm) {
      const m = i.kcm;
      p = {
        key: 'K3|' + m,
        desc: 'Điều chỉnh kết chuyển ' + KT.auto.kyKC(m).ten + ' cho khớp số dư',
        fields: [
          {
            k: 'act',
            label: 'Cách',
            ty: 'sel',
            opts: [
              ['auto', 'Ghi bút toán tự động phần chênh lệch (giữ dòng tay)'],
              ['replace', 'Xóa kết chuyển tay của kỳ này, sinh lại toàn bộ tự động'],
            ],
            value: i.over ? 'replace' : 'auto',
          },
        ],
        apply: v => fix.kcFix(m, v.act),
      };
    } else if (i.code === 'D24' && j && KT.num(j.st) < 0) {
      p = {
        key: 'DN|' + i.id,
        desc: 'Bỏ số âm',
        fields: [
          {
            k: 'act',
            label: 'Cách',
            ty: 'sel',
            opts: [
              ['abs', 'Giữ Nợ ' + j.no + ' / Có ' + j.co + ', số tiền ' + f(-KT.num(j.st))],
              ['swap', 'Đảo thành Nợ ' + j.co + ' / Có ' + j.no + ', số tiền ' + f(-KT.num(j.st))],
            ],
            value: 'abs',
          },
        ],
        apply: v => {
          if (v.act === 'swap') {
            const t = j.no;
            j.no = j.co;
            j.co = t;
          }
          j.st = -KT.num(j.st);
          return '';
        },
      };
    } else if (i.code === 'D20' && j) {
      p = {
        key: 'DS|' + i.id,
        desc: 'Đảo thành Nợ ' + j.co + ' / Có ' + j.no + (KT.num(j.st) < 0 ? ', số tiền ' + f(-KT.num(j.st)) : ''),
        fields: [],
        apply: () => {
          const t = j.no;
          j.no = j.co;
          j.co = t;
          if (KT.num(j.st) < 0) j.st = -KT.num(j.st);
          return '';
        },
      };
    } else if (i.code === 'D24' && j) {
      p = {
        key: 'DR|' + i.id,
        desc: 'Làm tròn thành ' + f(Math.round(KT.num(j.st))),
        fields: [],
        apply: () => {
          j.st = Math.round(KT.num(j.st));
          return '';
        },
      };
    } else if (i.code === 'D25' && j) {
      const a = KT.rnd(KT.num(j.sl) * KT.num(j.gia)),
        g2 = KT.num(j.sl) ? Math.round((KT.num(j.st) / KT.num(j.sl)) * 100) / 100 : 0;
      p = {
        key: 'DQ|' + i.id,
        desc: 'Cho khớp số lượng × đơn giá với số tiền',
        fields: [
          {
            k: 'act',
            label: 'Sửa',
            ty: 'sel',
            opts: [
              ['st', 'Số tiền thành ' + f(a)],
              ['gia', 'Đơn giá thành ' + f(g2)],
            ],
            value: 'st',
          },
        ],
        apply: v => {
          if (v.act === 'gia') j.gia = g2;
          else j.st = a;
          return '';
        },
      };
    } else if (i.code === 'D23' && j && i.p10) {
      const nv = KT.rnd(KT.num(j.st) / Math.pow(10, i.p10));
      p = {
        key: 'DT|' + i.id,
        desc: 'Có thể gõ ' + (i.p10 > 0 ? 'thừa' : 'thiếu') + ' ' + Math.abs(i.p10) + ' chữ số 0; đề xuất số tiền',
        fields: [{ k: 'st', label: 'Số tiền', value: f(nv), w: 120 }],
        apply: v => {
          const x = KT.rnd(num(v.st));
          if (!(x > 0)) return 'Chưa có số tiền';
          j.st = x;
          return '';
        },
      };
    } else if (i.code === 'T07' && j && KT.vatSync) {
      const gr = !!(UI.ps && UI.ps.gross);
      p = {
        key: 'VX|' + i.id,
        desc:
          'Tách thuế GTGT cho dòng ' +
          (KT.vatKind(j) === 'out' ? 'bán ra (Nợ ' + j.no + ' / Có 33311)' : 'mua vào (Nợ 1331 / Có ' + j.co + ')'),
        fields: [
          {
            k: 'r',
            label: 'Thuế suất',
            ty: 'sel',
            opts: [
              ['10', '10%'],
              ['8', '8%'],
              ['5', '5%'],
              ['0', '0%'],
              ['KCT', 'Không chịu thuế'],
              ['KHD', 'Không có hóa đơn GTGT'],
            ],
            value: '10',
          },
          {
            k: 'm',
            label: 'Số tiền ' + f(j.st) + ' là',
            ty: 'sel',
            opts: [
              ['gross', 'Đã gồm thuế (tách ngược)'],
              ['net', 'Giá chưa thuế'],
            ],
            value: gr ? 'gross' : 'net',
          },
        ],
        apply: v => {
          j.thue = v.r;
          const r = KT.vatRate(v.r);
          if (r) {
            if (v.m === 'gross') j.st = KT.rnd(KT.num(j.st) / (1 + r));
            KT.vatSync(j);
          }
          j.mod = D.today();
          return '';
        },
      };
    } else if (i.code === 'D22' && j) {
      const t334 = KT.acc.has('3341') ? '3341' : '334';
      p = {
        key: 'SL|' + i.id,
        desc: 'Lương phải qua TK 334: ghi nhận lương (Nợ ' + j.no + ' / Có ' + t334 + ') rồi trả lương (Nợ ' + t334 + ' / Có ' + j.co + ')',
        fields: [
          {
            k: 'act',
            label: 'Cách',
            ty: 'sel',
            opts: [
              ['split', 'Tách 2 bút toán: Nợ ' + j.no + '/Có ' + t334 + ' và Nợ ' + t334 + '/Có ' + j.co],
              ['pay', 'Chỉ đổi thành trả lương Nợ ' + t334 + ' / Có ' + j.co + ' (đã ghi nhận lương ở dòng khác)'],
            ],
            value: 'split',
          },
        ],
        apply: v => {
          const J = S().journal;
          if (v.act === 'split')
            J.splice(
              J.indexOf(j),
              0,
              Object.assign({}, j, { id: KT.newId(), co: t334, dg: 'Ghi nhận lương – ' + String(j.dg || ''), mod: D.today() }),
            );
          j.no = t334;
          j.mod = D.today();
          return '';
        },
      };
    } else if (i.code === 'D26' && j) {
      p = {
        key: 'TS|' + i.id,
        desc: 'Chọn thuế suất đúng (dòng thuế GTGT sẽ tự tính lại)',
        fields: [
          {
            k: 'r',
            label: 'Thuế suất',
            ty: 'sel',
            opts: [
              ['10', '10%'],
              ['8', '8%'],
              ['5', '5%'],
              ['0', '0%'],
              ['KCT', 'KCT – không chịu thuế'],
              ['KKKNT', 'KKKNT – không kê khai, tính nộp'],
            ],
            value: /^0?\.1$|10/.test(String(j.thue)) ? '10' : /0?\.08|8/.test(String(j.thue)) ? '8' : '10',
          },
        ],
        apply: v => {
          j.thue = v.r;
          if (KT.vatSync) KT.vatSync(j);
          return '';
        },
      };
    } else if (/^H0\d$/.test(i.code)) {
      p = { key: 'L|' + i.code + i.id, link: 'gohd', desc: 'Xử lý trong Quản lý hóa đơn.' };
    } else if (/^D(0[25-9]|1[0-8]|21)$/.test(i.code) && j && KT.sugAcc) {
      const s = KT.sugAcc(Object.assign({}, j, { no: '', co: '' }), { self: j });
      if (!(s && !s.skip && s.no && s.co && !(s.no === j.no && s.co === j.co)) && i.code === 'D18')
        p = {
          key: 'DA|' + i.id,
          desc: 'Sửa lại TK Nợ / TK Có cho đúng chứng từ (chưa đoán được từ diễn giải). Nếu đúng là trường hợp đặc biệt, tick ✓ đã kiểm tra.',
          fields: [
            { k: 'no', label: 'TK Nợ', value: j.no, list: 'fx-acc', w: 80 },
            { k: 'co', label: 'TK Có', value: j.co, list: 'fx-acc', w: 80 },
          ],
          apply: v => {
            const a = (v.no || '').trim(),
              b = (v.co || '').trim();
            if (!KT.acc.has(a) || !KT.acc.has(b)) return 'TK chưa có trong hệ thống';
            if (a === j.no && b === j.co) return 'Chưa sửa TK nào';
            j.no = a;
            j.co = b;
            return '';
          },
        };
      if (s && !s.skip && s.no && s.co && !(s.no === j.no && s.co === j.co))
        p = {
          key: 'DA|' + i.id,
          desc:
            'Định khoản lại theo ' +
            (s.conf === 'cao' ? 'cách bạn đã ghi trước đây' : 'nghiệp vụ') +
            ' (' +
            s.why +
            ')' +
            (s.alts && s.alts.length ? '. Lựa chọn khác: ' + s.alts.map(a => a.no + '/' + a.co).join(', ') : '') +
            '. Nếu dòng hiện tại là đúng, tick ✓ đã kiểm tra.',
          fields: [
            { k: 'no', label: 'TK Nợ', value: s.no, list: 'fx-acc', w: 80 },
            { k: 'co', label: 'TK Có', value: s.co, list: 'fx-acc', w: 80 },
          ],
          apply: v => {
            const a = (v.no || '').trim(),
              b = (v.co || '').trim();
            if (!KT.acc.has(a) || !KT.acc.has(b)) return 'TK chưa có trong hệ thống';
            if (a === b) return 'TK Nợ trùng TK Có';
            j.no = a;
            j.co = b;
            return '';
          },
        };
    } else if (i.code === 'E01' && j && /^Thiếu TK/.test(i.msg) && KT.sugAcc) {
      const s = KT.sugAcc(j) || { no: '', co: '', why: 'chưa đoán được', alts: [] };
      p = {
        key: 'A|' + i.id + '|both',
        desc:
          'Gợi ý định khoản (' +
          (s.conf ? 'tin cậy ' + s.conf + ': ' : '') +
          s.why +
          ')' +
          (s.alts && s.alts.length ? '. Lựa chọn khác: ' + s.alts.map(a => a.no + '/' + a.co).join(', ') : ''),
        fields: [
          { k: 'no', label: 'TK Nợ', value: j.no || s.no, list: 'fx-acc', w: 80 },
          { k: 'co', label: 'TK Có', value: j.co || s.co, list: 'fx-acc', w: 80 },
        ],
        apply: v => {
          const a = (v.no || '').trim(),
            b = (v.co || '').trim();
          if (!KT.acc.has(a) || !KT.acc.has(b))
            return 'TK chưa có trong hệ thống (' + (!KT.acc.has(a) ? a || 'Nợ trống' : b || 'Có trống') + ')';
          if (a === b) return 'TK Nợ trùng TK Có';
          j.no = a;
          j.co = b;
          return '';
        },
      };
    } else if (i.code === 'E05' && j) {
      p = {
        key: 'LK|' + i.id,
        desc: 'Dòng này được thêm/sửa sau khi khóa sổ. Nếu thay đổi là đúng: xác nhận (kỳ đã chốt sẽ cần chốt lại). Nếu không: xóa dòng hoặc chuyển sang ngày đầu kỳ chưa khóa',
        fields: [
          {
            k: 'act',
            label: 'Xử lý',
            ty: 'sel',
            opts: [
              ['ok', 'Xác nhận thay đổi là đúng'],
              ['move', 'Chuyển sang ngày ' + D.fmt(D.addDays(S().lockedUntil, 1))],
              ['del', 'Xóa dòng này'],
            ],
            value: 'ok',
          },
        ],
        apply: v => {
          if (v.act === 'del') {
            S().journal = S().journal.filter(l => l !== j);
            return '';
          }
          if (v.act === 'move') {
            j.ng = D.addDays(S().lockedUntil, 1);
            j.mod = D.today();
            return '';
          }
          j.lockOk = new Date().toISOString();
          return '';
        },
        unlock: true,
      };
    } else if (i.code === 'E08' && i.vt && i.need > 0) {
      const it = S().items.find(x => x.code === i.vt) || {},
        tk = it.tk || (j && /^15/.test(j.co) ? String(j.co).slice(0, 3) : '152'),
        q = Math.ceil(i.need * 1000) / 1000;
      const L0 = c.L,
        ev = (L0.stockEv.get(i.vt) || []).filter(e => e.dq > 0 && e.dv > 0),
        avg = ev.length ? ev.reduce((s, e) => s + e.dv, 0) / ev.reduce((s, e) => s + e.dq, 0) : 0;
      const cost = KT.rnd(+it.giaMua || avg || (j && KT.num(j.sl) && KT.num(j.st) ? KT.num(j.st) / KT.num(j.sl) : 0));
      const hasDk = S().opening.some(o => o.vt === i.vt),
        jsl = j ? KT.num(j.sl) : 0;
      const opts = [
        ['dk', 'Thêm tồn đầu kỳ mã ' + i.vt + ' (TK ' + tk + ', đối ứng Có 4111 đầu kỳ)'],
        ['nhap', 'Thêm phiếu nhập mua chưa trả ngày ' + D.fmt(i.date) + ' (Nợ ' + tk + ' / Có 331)'],
      ];
      if (j && jsl > 0 && String(j.co).startsWith('15'))
        opts.push(['giam', 'Giảm số lượng xuất của dòng này (' + KT.fq(jsl) + ' → ' + KT.fq(Math.max(0, jsl - q)) + ')']);
      p = {
        key: 'STK|' + i.vt,
        desc:
          'Kho “' +
          i.vt +
          (it.name ? ' – ' + it.name : '') +
          '” xuất khi chưa đủ hàng, thiếu ' +
          KT.fq(q) +
          (it.unit ? ' ' + it.unit : '') +
          '. Đề xuất bổ sung (đơn giá ' +
          (it.giaMua ? 'theo giá mua trong danh mục' : avg ? 'theo giá nhập bình quân' : cost ? 'theo dòng xuất' : 'chưa có, hãy nhập') +
          ')',
        fields: [
          { k: 'act', label: 'Cách xử lý', ty: 'sel', opts, value: hasDk ? 'nhap' : 'dk' },
          { k: 'sl', label: 'Số lượng', value: String(q), w: 70 },
          { k: 'gia', label: 'Đơn giá', value: cost ? f(cost) : '', w: 100 },
        ],
        apply: v => {
          const sl = num(v.sl),
            g = num(v.gia),
            val = KT.rnd(sl * g);
          if (!(sl > 0)) return 'Chưa có số lượng';
          if (v.act === 'giam') {
            if (!j) return 'Không tìm thấy dòng';
            const o = KT.num(j.sl),
              n = Math.max(0, o - sl);
            if (KT.num(j.st) && o) j.st = KT.rnd((KT.num(j.st) * n) / o);
            j.sl = n;
            return '';
          }
          if (!(g > 0)) return 'Chưa có đơn giá cho mã ' + i.vt;
          if (v.act === 'dk') {
            S().opening.push(
              { tk, dt: '', vt: i.vt, sl, no: val, co: 0 },
              { tk: KT.acc.has('4111') ? '4111' : '411', dt: '', vt: '', sl: '', no: 0, co: val },
            );
            return '';
          }
          S().journal.push({
            ct: '',
            ng: i.date,
            no: tk,
            co: '331',
            st: val,
            vt: i.vt,
            sl,
            dg: 'Nhập kho ' + i.vt + (it.name ? ' ' + it.name : '') + ' (bổ sung theo kiểm tra)',
            id: KT.newId(),
            mod: D.today(),
          });
          return '';
        },
      };
    } else if (i.code === 'W15' && i.ct) {
      const k = i.ct,
        ls = S().journal.filter(l => !l.tag && KT.vkey(l.ct) === k),
        ds = [...new Set(ls.map(l => D.parse(l.ng) || ''))].filter(Boolean).sort();
      if (ds.length > 1) {
        const used = new Set(S().journal.map(l => KT.vkey(l.ct)));
        const nm = d => {
          let s = k + '-' + d.slice(8, 10) + d.slice(5, 7),
            n = 2;
          while (used.has(s)) s = k + '-' + d.slice(8, 10) + d.slice(5, 7) + '.' + n++;
          return s;
        };
        p = {
          key: 'CT|' + k,
          desc:
            'Số chứng từ “' +
            k +
            '” dùng cho ' +
            ds.length +
            ' ngày. Giữ số cũ cho ngày ' +
            D.fmt(ds[0]) +
            ', đánh số mới cho các ngày sau (sửa lại nếu muốn)',
          fields: ds.slice(1).map((d, x) => ({ k: 'n' + x, label: 'Ngày ' + D.fmt(d).slice(0, 5), value: nm(d), w: 110 })),
          apply: v => {
            const nv = ds.slice(1).map((d, x) => (v['n' + x] || '').trim());
            if (nv.some(x => !x)) return 'Còn ngày chưa có số chứng từ mới';
            if (new Set(nv).size < nv.length || nv.includes(k)) return 'Số chứng từ mới bị trùng';
            const other = new Set(
              S()
                .journal.filter(l => KT.vkey(l.ct) !== k)
                .map(l => KT.vkey(l.ct)),
            );
            const cl = nv.find(x => other.has(x));
            if (cl) return 'Số “' + cl + '” đã dùng cho chứng từ khác';
            ds.slice(1).forEach((d, x) =>
              ls.forEach(l => {
                if ((D.parse(l.ng) || '') === d) {
                  const sf = String(l.ct || '').indexOf('/') >= 0 ? String(l.ct).slice(String(l.ct).indexOf('/')) : '';
                  l.ct = nv[x] + sf;
                }
              }),
            );
            return '';
          },
        };
      }
    } else if (i.code === 'C01' && i.ckey) {
      const pp = KT.perOf(i.ckey);
      p = {
        key: 'C1|' + i.ckey,
        desc:
          'Số liệu ' +
          pp.label.toLowerCase() +
          ' đã đổi sau khi chốt. Nếu thay đổi là đúng, chốt lại để số dư đầu kỳ kỳ sau theo số mới; nếu sai, xem lịch sử sửa xóa để hoàn tác',
        fields: [],
        apply: () => {
          KT.closePeriod(i.ckey, {});
          return '';
        },
      };
    } else if ((i.code === 'E06' || i.code === 'W07') && i.tk && i.need > 0) {
      const tk = i.tk,
        d = i.date,
        need = Math.ceil(i.need),
        cap = acc => (KT.acc.has(acc) ? acc : acc.slice(0, 3));
      const bank = tk === '111' ? c.L.bal('112', D.addDays(d, -1)) : 0;
      const dkRow = S().opening.find(o => String(o.tk) === tk && !o.dt && !o.vt && !o.auto),
        hasDk = S().opening.some(o => String(o.tk).startsWith(tk) && (KT.num(o.no) || KT.num(o.co)));
      const opts = [
        [
          'dk',
          dkRow
            ? 'Tăng số dư đầu kỳ TK ' +
              tk +
              ' đã nhập (' +
              f(KT.num(dkRow.no) - KT.num(dkRow.co)) +
              ' đ → ' +
              f(KT.num(dkRow.no) - KT.num(dkRow.co) + need) +
              ' đ) – không phát sinh giao dịch mới, dùng khi số thực tế đã có nhưng nhập thiếu'
            : 'Thêm số dư đầu kỳ TK ' + tk + ' (Có 411 đầu kỳ) – dùng khi chưa khai báo đầu kỳ hoặc khai thiếu',
        ],
        [
          'gop',
          'Ghi phiếu thu góp vốn mới ngày ' +
            D.fmt(d) +
            ' (Nợ ' +
            tk +
            ' / Có 4111) – chỉ dùng khi thực sự có khoản góp vốn mới chưa ghi sổ',
        ],
        ['ung', 'Chủ DN ứng tiền ngày ' + D.fmt(d) + ' (Nợ ' + tk + ' / Có 3388) – chỉ dùng khi thực sự có khoản ứng tiền mới'],
      ];
      if (tk === '111')
        opts.unshift([
          'rut',
          'Rút tiền gửi nhập quỹ ngày ' + D.fmt(d) + ' (Nợ 111 / Có 112)' + (bank >= need ? '' : ' – ngân hàng không đủ số dư'),
        ]);
      else opts.unshift(['nop', 'Nộp tiền mặt vào ngân hàng ngày ' + D.fmt(d) + ' (Nợ 112 / Có 111)']);
      const def = tk === '111' && bank >= need ? 'rut' : 'dk';
      p = {
        key: 'CASH|' + tk,
        desc:
          (tk === '111' ? 'Quỹ tiền mặt' : 'Tiền gửi ngân hàng') +
          ' bị chi khi chưa có tiền, thiếu nhiều nhất ' +
          f(need) +
          ' đ.' +
          (hasDk
            ? ' Đã có số dư đầu kỳ TK ' +
              tk +
              ' nhưng vẫn chưa đủ ở ngày này – có thể do nhập thiếu đầu kỳ (chọn “Tăng số dư đầu kỳ”), hoặc đúng là tiền phát sinh sau đó (chọn góp vốn/ứng tiền với ngày thực tế).'
            : '') +
          ' Sửa số tiền hoặc cách xử lý nếu khác thực tế.',
        fields: [
          { k: 'act', label: 'Cách xử lý', ty: 'sel', opts, value: def },
          { k: 'amt', label: 'Số tiền', value: f(need), w: 110 },
        ],
        apply: v => {
          const a = KT.rnd(num(v.amt));
          if (!(a > 0)) return 'Chưa có số tiền';
          if (v.act === 'dk') {
            const row = S().opening.find(o => String(o.tk) === tk && !o.dt && !o.vt && !o.auto);
            if (row) row.no = KT.rnd(KT.num(row.no) + a);
            else S().opening.push({ tk, dt: '', vt: '', sl: '', no: a, co: 0 });
            const eq = S().opening.find(o => String(o.tk) === cap('4111') && !o.dt && !o.vt && !o.auto);
            if (eq) eq.co = KT.rnd(KT.num(eq.co) + a);
            else S().opening.push({ tk: cap('4111'), dt: '', vt: '', sl: '', no: 0, co: a });
            return '';
          }
          const m = {
            rut: ['111', '112', 'Rút tiền gửi ngân hàng nhập quỹ'],
            nop: ['112', '111', 'Nộp tiền mặt vào tài khoản ngân hàng'],
            gop: [tk, cap('4111'), 'Thu tiền góp vốn chủ sở hữu'],
            ung: [tk, cap('3388'), 'Chủ doanh nghiệp ứng tiền cho công ty'],
          }[v.act];
          if (!m) return 'Chưa chọn cách xử lý';
          S().journal.push({
            ct: '',
            ng: d,
            no: m[0],
            co: m[1],
            st: a,
            dg: m[2] + ' (bổ sung theo kiểm tra)',
            id: KT.newId(),
            mod: D.today(),
          });
          return '';
        },
      };
    } else if (/^(E06|E08|W07|W16)$/.test(i.code))
      p = { key: 'L|' + i.code, link: 'filldk', desc: 'Tiền hoặc tồn kho bị âm thường là do thiếu số dư đầu kỳ.' };
    return p;
  });
  const valOf = p => Object.assign(Object.fromEntries((p.fields || []).map(x => [x.k, x.value])), fx.vals[p.key] || {});
  fix.all = () => {
    const m = new Map();
    KT.compute()
      .issues.concat(KT.audit())
      .forEach(i => {
        const p = fix.propose(i);
        if (p && p.apply && !fix.canTay(p) && !fx.skip[p.key] && !m.has(p.key)) m.set(p.key, p);
      });
    return m;
  };
  const fld = (p, x) => {
    const v = valOf(p)[x.k],
      empty = x.ty !== 'sel' && !String(v == null ? '' : v).trim();
    return (
      '<label class="small muted" style="display:inline-flex;gap:4px;align-items:center">' +
      E(x.label) +
      (empty ? ' <span style="color:var(--bad)">*</span>' : '') +
      (x.ty === 'sel'
        ? '<select data-c="fxf" data-key="' +
          E(p.key) +
          '" data-k="' +
          x.k +
          '">' +
          x.opts.map(o => '<option value="' + o[0] + '"' + (v === o[0] ? ' selected' : '') + '>' + E(o[1]) + '</option>').join('') +
          '</select>'
        : '<input data-c="fxf" data-key="' +
          E(p.key) +
          '" data-k="' +
          x.k +
          '" value="' +
          E(v) +
          '" placeholder="' +
          (empty ? x.ph || 'Bắt buộc' : '') +
          '"' +
          (x.list ? ' list="' + x.list + '"' : '') +
          ' style="width:' +
          (x.w || 100) +
          'px' +
          (empty ? ';border-color:var(--bad)' : '') +
          '" autocomplete="off">') +
      '</label>'
    );
  };
  fix._reg = new Map();
  /** điều chỉnh kết chuyển một tháng: auto = ghi phần chênh lệch; replace = xóa kết chuyển tay và tự động của tháng rồi sinh lại */
  fix.kcFix = (m, act) => {
    const A = KT.auto,
      ky = A.kyKC(m),
      in911 = l => String(l.no).startsWith('911') || String(l.co).startsWith('911'),
      inM = l => {
        const d = String(D.parse(l.ng) || '');
        return d >= ky.from && d <= ky.to;
      };
    if (act === 'replace') {
      S().journal = S().journal.filter(l => !(inM(l) && in911(l) && (!l.tag || l.tag.startsWith('auto-kc:'))));
      KT.touch(true);
    }
    const pr = A.giaThanh(m);
    if (pr.lines.length) {
      A.apply(pr.tag, pr.lines);
      KT.touch(true);
    }
    const r = A.ketChuyen(m);
    if (r.lines.length) A.apply(r.tag, r.lines);
    KT.touch(true);
    return '';
  };
  fix.html = i => {
    const p = fix.propose(i);
    if (!p || fx.skip[p.key]) return '';
    if (p.apply) fix._reg.set(p.key, p);
    if (p.link)
      return (
        '<div class="small muted" style="margin-top:4px">' +
        E(p.desc) +
        ' <button class="btn sm" data-a="' +
        p.link +
        '">' +
        ({ filldk: 'Xem gợi ý số dư đầu kỳ', gohd: 'Mở Quản lý hóa đơn', l28mo: 'Mở Lương khớp với sổ' }[p.link] || 'Mở') +
        '</button></div>'
      );
    const err = fx.err[p.key];
    return (
      '<div class="notice small' +
      (err ? ' bad' : '') +
      '" style="margin-top:6px"><div><b>Đề xuất:</b> ' +
      E(p.desc) +
      '</div><div class="row" style="gap:10px;margin-top:5px;flex-wrap:wrap;align-items:center">' +
      p.fields.map(x => fld(p, x)).join('') +
      '<button class="btn sm pri" data-a="fxok" data-key="' +
      E(p.key) +
      '">Chấp nhận</button>' +
      (p.xem ? '<button class="btn sm" data-a="thuaxem" data-k="' + E(p.xem) + '">Xem trước, xem sau</button>' : '') +
      '<button class="btn sm" data-a="fxno" data-key="' +
      E(p.key) +
      '">Bỏ qua</button></div>' +
      (err
        ? '<div class="small fxerr" style="color:var(--bad);margin-top:5px">⚠ Chưa áp dụng được: ' +
          E(err) +
          '. Điền ô còn thiếu ở trên rồi bấm lại “Chấp nhận”.</div>'
        : '') +
      '</div>'
    );
  };
  fix.goiY = () =>
    '<datalist id="fx-acc">' +
    S()
      .accounts.map(a => '<option value="' + E(a.code) + '">' + E(a.name) + '</option>')
      .join('') +
    '</datalist><datalist id="fx-it">' +
    S()
      .items.map(x => '<option value="' + E(x.code) + '">' + E(x.name) + '</option>')
      .join('') +
    '</datalist><datalist id="fx-pt">' +
    allP()
      .map(p => '<option value="' + E(p.code) + '">' + E(p.name) + '</option>')
      .join('') +
    '</datalist>';
  fix.bar = () => {
    const n = fix.all().size,
      dl = fix.goiY();
    const iss = KT.compute().issues.filter(i => i.id),
      codes = {};
    iss.forEach(i => {
      (codes[i.code] = codes[i.code] || new Set()).add(i.id);
    });
    const opts = Object.keys(codes)
      .sort()
      .map(c => '<option value="' + c + '">' + c + ' (' + codes[c].size + ' dòng)</option>')
      .join('');
    const nsel = Object.keys(fx.sel).length;
    return (
      dl +
      '<div class="card" style="padding:10px 14px"><div class="row"><div style="flex:1"><b>Đề xuất sửa lỗi</b><div class="muted small">Dưới mỗi lỗi có đề xuất điền sẵn: bạn sửa lại ô nếu chưa đúng rồi bấm Chấp nhận, hoặc Bỏ qua. ' +
      (n ? 'Hiện có <b>' + n + '</b> đề xuất.' : 'Hiện không có đề xuất nào.') +
      '</div></div>' +
      (n ? '<button class="btn pri" data-a="fxall">Chấp nhận tất cả (' + n + ')</button>' : '') +
      '<button class="btn" data-a="autorunall" title="Tự sinh lương, khấu hao, phân bổ, chi phí còn thiếu, giá thành, khấu trừ GTGT, kết chuyển 911 cho tất cả các tháng đã có dữ liệu">Tự động hạch toán mọi tháng</button><button class="btn" data-a="fillmiss">Dò bút toán thiếu</button>' +
      (Object.keys(fx.skip).length ? '<button class="btn" data-a="fxreset">Hiện lại đề xuất đã bỏ qua</button>' : '') +
      '</div>' +
      '<div class="row" style="margin-top:10px;padding-top:10px;border-top:1px solid var(--line,#e3e3e3);gap:8px;flex-wrap:wrap;align-items:center"><b class="small">Xóa dòng có lỗi</b><span class="muted small">Tick ô đầu mỗi lỗi, hoặc chọn nhanh:</span><select data-c="fxbycode"><option value="">Chọn theo mã lỗi…</option>' +
      opts +
      '</select><button class="btn sm" data-a="fxselall">Chọn tất cả đang hiển thị</button><button class="btn sm" data-a="fxselclr">Bỏ chọn</button><label class="small muted" style="display:inline-flex;gap:4px;align-items:center"><input type="checkbox" data-c="fxwhole"' +
      (fx.whole ? ' checked' : '') +
      '> Xóa cả chứng từ (mọi dòng cùng số chứng từ)</label><span class="sp" style="flex:1"></span><span class="small" id="fxcnt">Đã chọn ' +
      nsel +
      ' dòng</span><button class="btn dng" data-a="fxdel">Xóa các dòng đã chọn</button><button class="btn" data-a="clrdata">Xóa dữ liệu…</button></div></div>'
    );
  };
  const run = (fix.run = keys => {
    const m = fix.all();
    const ps = keys.map(k => m.get(k) || fix._reg.get(k)).filter(Boolean);
    fix._reg.clear();
    if (!ps.length) {
      UI.toast('Đề xuất này không còn áp dụng được');
      UI.render();
      return;
    }
    let ok = 0;
    const bad = [],
      done = [],
      lk = S().lockedUntil,
      lockedNow = () =>
        lk
          ? S()
              .journal.filter(l => (D.parse(l.ng) || '') <= lk)
              .map(l => l.id + l.st + l.no + l.co + l.ng + l.ct)
              .join()
          : '';
    KT.motBuoc(() => {
      ps.forEach(p => {
        const before = !p.unlock && lk ? lockedNow() : '',
          bj = before ? JSON.stringify(S().journal) : '';
        const r = p.unlock ? KT.quaKhoa(() => p.apply(valOf(p))) : p.apply(valOf(p));
        if (!r && before && lockedNow() !== before) {
          S().journal = JSON.parse(bj);
          const msg = 'Kỳ đến ' + D.fmt(lk) + ' đã khóa sổ, không sửa vào kỳ đã khóa (mở khóa ở Công ty & hệ thống hoặc Khóa sổ)';
          bad.push(msg);
          fx.err[p.key] = msg;
          return;
        }
        if (r) {
          bad.push(r);
          fx.err[p.key] = r;
        } else {
          ok++;
          done.push(p.desc);
          delete fx.err[p.key];
        }
      });
      KT.version++;
      KT._cache = null;
    }, true);
    if (ok && KT.vatSync)
      S()
        .journal.filter(x => x.vatOf)
        .map(x => S().journal.find(b => b.id === x.vatOf))
        .filter(Boolean)
        .forEach(b => KT.vatSync(b));
    if (ok)
      KT.logAct('Chấp nhận ' + ok + ' đề xuất: ' + done.slice(0, 3).join(' · ').slice(0, 300) + (done.length > 3 ? ' …' : ''), ok, true);
    KT.touch(true);
    UI.render();
    if (bad.length && !ok) UI.toast('Chưa áp dụng được: ' + bad[0] + '. Xem ô màu đỏ bên dưới đề xuất.');
    else
      UI.toast(
        'Đã áp dụng ' +
          ok +
          ' đề xuất' +
          (bad.length ? ', ' + bad.length + ' đề xuất chưa áp dụng được (' + bad[0] + ') – xem ô màu đỏ bên dưới' : '') +
          '. Bút toán sửa xong có thể hoàn tác.',
      );
  });
  UI.chg.fxf = el => {
    const k = el.dataset.key;
    (fx.vals[k] = fx.vals[k] || {})[el.dataset.k] = el.value.trim();
    delete fx.err[k];
    const n = el.closest('.notice');
    if (n) {
      n.classList.remove('bad');
      const e = n.querySelector('.fxerr');
      if (e) e.remove();
    }
    if (el.tagName === 'SELECT') UI.render();
  };
  UI.act.fxok = el => run([el.dataset.key]);
  UI.act.fxno = el => {
    fx.skip[el.dataset.key] = 1;
    delete fx.err[el.dataset.key];
    UI.render();
  };
  UI.act.fxreset = () => {
    fx.skip = {};
    UI.render();
  };
  const shownIds = () => {
    const f = UI.sub.chk || '';
    return KT.compute()
      .issues.filter(i => i.id && (!f || i.sev === f))
      .map(i => i.id);
  };
  UI.chg.fxsel = el => {
    if (el.checked) fx.sel[el.dataset.id] = 1;
    else delete fx.sel[el.dataset.id];
    /* một dòng có nhiều lỗi thì có nhiều ô chọn cho cùng dòng đó */
    document.querySelectorAll('[data-c=fxsel]').forEach(x => {
      if (x.dataset.id === el.dataset.id) x.checked = el.checked;
    });
    const c = $('#fxcnt');
    if (c) c.textContent = 'Đã chọn ' + Object.keys(fx.sel).length + ' dòng';
  };
  UI.chg.fxwhole = el => {
    fx.whole = el.checked;
  };
  UI.chg.fxbycode = el => {
    if (!el.value) return;
    KT.compute()
      .issues.filter(i => i.id && i.code === el.value)
      .forEach(i => {
        fx.sel[i.id] = 1;
      });
    UI.render();
  };
  UI.act.fxselall = () => {
    shownIds().forEach(id => {
      fx.sel[id] = 1;
    });
    UI.render();
  };
  UI.act.fxselclr = () => {
    fx.sel = {};
    UI.render();
  };
  const delLines = ids => {
    const J = S().journal;
    let set = new Set(ids);
    if (fx.whole) {
      const cts = new Set(J.filter(l => set.has(l.id) && l.ct).map(l => l.ct));
      J.forEach(l => {
        if (l.ct && cts.has(l.ct)) set.add(l.id);
      });
    }
    const n = J.filter(l => set.has(l.id)).length;
    if (!n) {
      UI.toast('Không có dòng nào để xóa');
      return;
    }
    UI.ask(
      'Xóa <b>' + n + '</b> dòng bút toán' + (fx.whole ? ' (gồm cả các dòng cùng số chứng từ)' : '') + '? Có thể bấm Hoàn tác sau khi xóa.',
      'Xóa',
      () => {
        KT.snapshot();
        KT.logAct('Xóa ' + n + ' dòng bút toán từ Kiểm tra dữ liệu', n, true);
        S().journal = S().journal.filter(l => !set.has(l.id));
        fx.sel = {};
        KT.touch(true);
        UI.render();
        UI.toast('Đã xóa ' + n + ' dòng. Bấm Hoàn tác nếu nhầm.');
      },
      true,
    );
  };
  UI.act.fxdel = () => delLines(Object.keys(fx.sel));
  UI.act.fxdel1 = el => delLines([el.dataset.id]);
  UI.act.fxall = () => {
    const n = fix.all().size;
    UI.ask(
      'Chấp nhận <b>' +
        n +
        '</b> đề xuất sửa với đúng các giá trị đang điền sẵn? Hãy xem lại các ô đã điền; có thể bấm Hoàn tác sau khi áp dụng (phần bút toán).',
      'Chấp nhận tất cả',
      () => {
        UI.closeModal();
        run([...fix.all().keys()]);
      },
    );
  };

  /* ---------- Xóa dữ liệu có chọn phạm vi ---------- */
  UI.act.clrdata = () => {
    const J = S().journal,
      auto = J.filter(l => l.tag).length,
      mons = [...new Set(J.map(l => D.ym(D.parse(l.ng) || '')).filter(Boolean))].sort();
    UI.modal(
      'Xóa dữ liệu',
      '<div class="notice warn small">Ba lựa chọn đầu chỉ xóa <b>bút toán</b> (và số dư đầu kỳ nếu bạn tick); <b>danh mục</b> (đối tượng, hàng hóa, nhân viên, TSCĐ…), hồ sơ công ty, hệ thống tài khoản được giữ nguyên và xóa xong bấm <b>Hoàn tác</b> ở góc trên được. Nên bấm “Xuất sao lưu trước” nếu dữ liệu quan trọng.</div>' +
        '<div class="form" style="grid-template-columns:1fr;gap:8px;margin-top:10px"><label class="row" style="gap:8px"><input type="radio" name="clrscope" value="all" checked> Toàn bộ bút toán trong Sổ PS (' +
        J.length +
        ' dòng)</label>' +
        '<label class="row" style="gap:8px"><input type="radio" name="clrscope" value="auto"> Chỉ bút toán tự sinh (' +
        auto +
        ' dòng: lương, khấu hao, kết chuyển…)</label>' +
        '<label class="row" style="gap:8px"><input type="radio" name="clrscope" value="month"> Chỉ một tháng: <select id="clrm">' +
        mons
          .map(
            m =>
              '<option value="' +
              m +
              '">' +
              m.slice(5) +
              '/' +
              m.slice(0, 4) +
              ' (' +
              J.filter(l => D.ym(D.parse(l.ng) || '') === m).length +
              ' dòng)</option>',
          )
          .join('') +
        '</select></label>' +
        '<label class="row" style="gap:8px;margin-top:6px"><input type="checkbox" id="clropen"> Xóa cả <b>số dư đầu kỳ</b> (' +
        S().opening.length +
        ' dòng) <span class="muted small">(áp dụng cho ba lựa chọn trên)</span></label>' +
        '<hr style="width:100%;border:0;border-top:1px solid var(--line,#ddd)"><label style="display:flex;gap:8px;align-items:flex-start"><input type="radio" name="clrscope" value="everything" style="margin-top:3px"> <span style="flex:1"><b>Toàn bộ sổ, bắt đầu trống</b>: xóa cả bút toán, số dư đầu kỳ, danh mục, nhân viên, TSCĐ, bảng lương. <b>Không hoàn tác được</b>.</span></label></div>',
      '<button class="btn" data-a="backup">Xuất sao lưu trước</button><span class="sp"></span><button class="btn" data-a="close">Hủy</button><button class="btn dng" data-a="clrgo">Xóa</button>',
    );
  };
  UI.act.clrgo = () => {
    const sc = (document.querySelector('input[name=clrscope]:checked') || {}).value || 'all',
      mo = ($('#clrm') || {}).value || '',
      op = !!($('#clropen') || {}).checked;
    if (sc === 'everything') {
      UI.act.wipe();
      return;
    }
    const test = l => (sc === 'all' ? true : sc === 'auto' ? !!l.tag : D.ym(D.parse(l.ng) || '') === mo);
    const n = S().journal.filter(test).length;
    if (!n && !op) {
      UI.toast('Không có dòng nào để xóa');
      return;
    }
    UI.ask(
      'Xóa <b>' +
        n +
        '</b> dòng bút toán' +
        (sc === 'month' ? ' của tháng ' + mo.slice(5) + '/' + mo.slice(0, 4) : sc === 'auto' ? ' tự sinh' : '') +
        (op ? ' và toàn bộ số dư đầu kỳ' : '') +
        '? Có thể hoàn tác.',
      'Xóa',
      () => {
        KT.snapshot();
        KT.logAct(
          'Xóa dữ liệu: ' +
            n +
            ' dòng bút toán' +
            (sc === 'month' ? ' tháng ' + mo.slice(5) + '/' + mo.slice(0, 4) : sc === 'auto' ? ' tự sinh' : '') +
            (op ? ' và số dư đầu kỳ' : ''),
          n,
          true,
        );
        S().journal = S().journal.filter(l => !test(l));
        if (op) S().opening = [];
        KT.touch(true);
        UI.closeModal();
        UI.locPs();
        fx.skip = {};
        fx.vals = {};
        fx.sel = {};
        UI.render();
        UI.toast('Đã xóa ' + n + ' dòng' + (op ? ' và số dư đầu kỳ' : '') + '. Bấm Hoàn tác nếu nhầm.');
      },
      true,
    );
  };
})(window);
