// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== NGHIỆP VỤ: tìm các dòng của một lỗi · tên dùng riêng có đuôi 102 =====
   KT.vet(i)   i là một mục của KT.compute().issues hoặc KT.audit()
   KT.vetDC(c) c là một phép so của KT.recon()
   Trả về {
     chinh: [dòng Sổ PS gây ra lỗi], sai: [ô cần xem của các dòng đó], kem: [dòng liên quan, để đối chiếu],
     dk: [vị trí dòng trong số dư đầu kỳ], ho: [{ loai: 'nv'|'dt'|'ts'|'cp', x: hồ sơ, o: [ô còn thiếu, sai] }],
     so: { tk } hoặc { vt } khi cần hiện số dư sau từng dòng, vi: lời giải thích ngắn }
   Chỉ đọc sổ, không sửa. */
(function (G) {
  'use strict';
  const KT = G.KT,
    D = KT.d,
    S = () => KT.S,
    num = KT.num,
    nz = KT.imp.norm,
    ngay = l => D.parse(l.ng) || '',
    thang = l => ngay(l).slice(0, 7),
    la = (a, ...ds) => ds.some(x => String(a || '').startsWith(x)),
    cham = (l, ...ds) => la(l.no, ...ds) || la(l.co, ...ds);

  /* mục lục theo tài khoản cấp 1 và theo tháng, dựng một lần cho mỗi phiên bản dữ liệu */
  const muc = KT.nho(() => {
    const m = { tk: new Map(), ym: new Map() },
      them = (o, k, l) => k && (o.get(k) || o.set(k, []).get(k)).push(l);
    S()
      .journal.map((l, i) => [ngay(l), i, l])
      .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]))
      .forEach(([d, , l]) => {
        const a = String(l.no || '').slice(0, 3),
          b = String(l.co || '').slice(0, 3);
        them(m.tk, a, l);
        if (b !== a) them(m.tk, b, l);
        them(m.ym, d.slice(0, 7), l);
      });
    return m;
  });
  const theoTk = (...ds) => [...new Set(ds.flatMap(t => (muc().tk.get(t.slice(0, 3)) || []).filter(l => cham(l, t))))],
    theoThang = ym => muc().ym.get(ym) || [],
    theoCt = (ct, ng) => (KT.mucLuc().ct.get(ct) || []).filter(l => !ng || ngay(l) === ng),
    theoTag = t => S().journal.filter(l => l.tag === t),
    theoId = id => KT.mucLuc().id.get(id);

  /* ================= Ô NÀO SAI ================= */
  const O_SAI = [
    [/^(E01|E02|D0|D1|D2[0-2]|D3[0-4]|D37|D39|D41|D43|D47|K0|F01|X05)/, ['no', 'co']],
    [/^(E03|D23|D25)$/, ['sl', 'gia', 'st']],
    [/^(E04|E05|D36|W33|K05)$/, ['ng']],
    [/^(I01|D24|W37|D35)$/, ['st']],
    [/^(W09|W21|W30|H04)$/, ['dt']],
    [/^(W10|W31|E08|T01)$/, ['vt', 'sl']],
    [/^W11$/, ['vt', 'no', 'co']],
    [/^(W12|D38|T09)$/, ['dh']],
    [/^(W13|W34)$/, ['co', 'st']],
    [/^W14$/, ['st', 'thue']],
    [/^(W15|W32)$/, ['ct']],
    [/^(W17|W19|D26|T02|T07)$/, ['thue']],
    [/^(W18|W20|W29|H0[1-3])$/, ['hd', 'kh', 'nhd']],
    [/^(D42|T13)$/, ['no']],
  ];
  const oSai = (i, l) => {
    if (i.code === 'E10') return [i.vt ? 'vt' : 'dt'];
    if (i.code === 'E01' && i.acc) return [l.no === i.acc ? 'no' : 'co'];
    if (i.code === 'E01') return ['no', 'co'].filter(k => !l[k]);
    if (i.code === 'W20') return ['hd', 'kh', 'nhd'].filter(k => !l[k]);
    return (O_SAI.find(x => x[0].test(i.code)) || [0, []])[1];
  };

  /* ================= ĐỌC LỜI BÁO ================= */
  /** tài khoản, tháng, số chứng từ, nhân viên, đối tượng được nhắc trong lời báo */
  const doc = t => {
    t = String(t || '');
    const tk = [...t.matchAll(/(?:TK|Nợ|Có|tài khoản|chuyển|thừa)\s+(\d{3,5})\b/gi)].map(x => x[1]).filter(a => KT.acc.has(a)),
      ym = [...t.replace(/\d\d\/\d\d\/\d{4}/g, ' ').matchAll(/\b(\d\d)\/(20\d\d)\b/g)].map(x => x[2] + '-' + x[1]),
      ct = [...new Set(t.split(/[\s,;:()“”"]+/))].filter(w => /\d/.test(w) && KT.mucLuc().ct.has(w.replace(/\.$/, ''))),
      chu = ' ' + nz(t) + ' ',
      co = x => (x.code && t.split(/[\s,;:()“”"]+/).includes(x.code)) || (nz(x.name).length > 5 && chu.includes(' ' + nz(x.name) + ' '));
    return {
      tk: [...new Set(tk)],
      ym: [...new Set(ym)],
      ct: ct.map(w => w.replace(/\.$/, '')),
      nv: S().employees.filter(co),
      dt: S().partners.filter(co),
    };
  };

  /* ================= SỐ DƯ SAU TỪNG DÒNG ================= */
  /** Map dòng → số dư sau dòng đó. Cùng ngày thì tính cả ngày như lúc soát quỹ âm */
  KT.vetSoDu = so => {
    const m = new Map(),
      dau = S().opening;
    if (so.vt) {
      let q = dau.filter(o => o.vt === so.vt).reduce((s, o) => s + num(o.sl), 0);
      theoTk('152', '153', '155', '156', '157', '158')
        .filter(l => l.vt === so.vt)
        .forEach(l => {
          q += (la(l.no, '15') ? num(l.sl) : 0) - (la(l.co, '15') ? num(l.sl) : 0);
          m.set(l, q);
        });
      return m;
    }
    let v = dau.filter(o => la(o.tk, so.tk)).reduce((s, o) => s + num(o.no) - num(o.co), 0);
    theoTk(so.tk).forEach(l => {
      v += (la(l.no, so.tk) ? num(l.st) : 0) - (la(l.co, so.tk) ? num(l.st) : 0);
      m.set(l, v);
    });
    return m;
  };
  /** các dòng quanh chỗ số dư đổi sang bên sai: am = true là dư Có thành sai */
  const quanhCho = (so, am, dem) => {
    const M = [...KT.vetSoDu(so)],
      sai = v => (am ? v < -0.5 : v > 0.5);
    let k = M.length;
    while (k > 0 && sai(M[k - 1][1])) k--;
    if (k >= M.length) k = M.findIndex(x => sai(x[1]));
    if (k < 0) return { chinh: [], kem: M.slice(-8).map(x => x[0]) };
    return { chinh: [M[k][0]], kem: M.slice(Math.max(0, k - (dem || 4)), k + (dem || 4) + 1).map(x => x[0]) };
  };

  /* ================= TÌM THEO TỪNG LOẠI LỖI ================= */
  const hoNV = (ds, ...o) => ds.map(x => ({ loai: 'nv', x, o })),
    hoDT = (ds, ...o) => ds.map(x => ({ loai: 'dt', x, o })),
    O_NV = {
      W23: ['cccd'],
      W24: ['soBHXH'],
      W25: ['mst'],
      W26: ['luongCB', 'ngach', 'bac'],
      I29: ['luongDongBH'],
      I30: ['luongDongBH'],
      I32: ['soHD', 'hanHD'],
      I33: ['loaiHD', 'vao'],
      H14: ['tkChiPhi'],
      H15: ['vao', 'nghi'],
      X10: ['luongCB', 'cccd', 'soBHXH'],
    },
    O_SO_LD = ['gioiTinh', 'ngaySinh', 'cuTru', 'loaiHD', 'soHD'];
  const DUOI = 40; // số dòng liên quan nhiều nhất lấy từ một tài khoản

  /** mỗi mục: [mã, (i, dòng, lời báo đã đọc) → phần ghi thêm vào kết quả] */
  const TIM = [
    [/^W15$/, i => ({ chinh: S().journal.filter(l => KT.vkey(l.ct) === i.ct), vi: 'Cùng một số chứng từ nhưng khác ngày.' })],
    [
      /^(E06|W07)$/,
      i => {
        const M = KT.vetSoDu({ tk: i.tk }),
          ds = [...M.keys()],
          k = ds.findIndex(l => ngay(l) === i.date);
        return {
          chinh: ds.filter(l => ngay(l) === i.date && la(l.co, i.tk)),
          kem: ds.slice(Math.max(0, k - 5), k + 10),
          so: { tk: i.tk },
          vi: 'Cột cuối là số dư sau từng dòng. Số âm là lúc đã chi mà chưa có tiền.',
        };
      },
    ],
    [
      /^E08$/,
      (i, l) => {
        const ds = [...KT.vetSoDu({ vt: i.vt }).keys()],
          k = ds.indexOf(l);
        return { kem: ds.slice(Math.max(0, k - 6), k + 7), so: { vt: i.vt }, vi: 'Cột cuối là số lượng tồn sau từng dòng.' };
      },
    ],
    [
      /^(W16|W28)$/,
      (i, l, d) => {
        const tk = i.code === 'W28' ? '334' : d.tk[0];
        return tk ? Object.assign({ so: { tk } }, quanhCho({ tk }, !/dư Nợ|số dư Nợ/.test(i.msg))) : {};
      },
    ],
    [
      /^W22$/,
      (i, l, d) => {
        const ds = theoTk(d.tk[0]).slice(-DUOI);
        return { chinh: ds.filter(x => la(x.co, d.tk[0])).slice(-3), kem: ds, so: { tk: d.tk[0] }, sai: ['st'] };
      },
    ],
    [
      /^(T0[345]|I27)$/,
      (i, l, d) => ({
        ho: /^(T03|I27)$/.test(i.code)
          ? hoNV(S().employees.filter(e => !e.tapThe && KT.hr.activeIn(e, d.ym[0] || '')))
          : S()[i.code === 'T04' ? 'assets' : 'prepaids'].map(x => ({ loai: i.code === 'T04' ? 'ts' : 'cp', x, o: [] })),
        kem: theoThang(d.ym[0]).filter(x => cham(x, ...({ T04: ['211', '213', '214'], T05: ['242'] }[i.code] || ['334', '338']))),
        vi: 'Tháng này chưa có dòng nào của bút toán đó. Dưới đây là chỗ lấy số để ghi.',
      }),
    ],
    [
      /^T06$/,
      (i, l, d) => ({
        kem: theoThang(d.ym[0]).filter(x => cham(x, '5', '6', '7', '8') && !cham(x, '911')),
        vi: 'Đây là doanh thu, chi phí của kỳ đang chờ kết chuyển sang 911.',
      }),
    ],
    [
      /^W35$/,
      i => ({
        chinh: theoTk(String(i.lno), String(i.lco))
          .filter(x => /^(131|331)/.test(x.no + '') || /^(131|331)/.test(x.co + ''))
          .filter(x => [x.dt, x.dn, x.dc].includes(i.pt) && thang(x) <= i.ym),
        vi: 'Các lần thu, trả tiền và hóa đơn của đối tượng này đến hết tháng.',
      }),
    ],
    [
      /^T11$/,
      i => {
        const m = String(i.date || '').slice(0, 7),
          truoc = [3, 2, 1].map(n => D.addMonths(m, -n)),
          k = KT.dinhKy(String(i.tag || '').slice(0, -7));
        return {
          kem: k ? truoc.flatMap(theoThang).filter(k) : [],
          vi: 'Tháng này chưa có dòng nào. Đây là các dòng cùng loại của ba tháng trước.',
        };
      },
    ],
    [/^T12$/, () => ({ kem: theoTk('341').slice(-DUOI), so: { tk: '341' }, vi: 'Các lần vay và trả nợ gốc.' })],
    [
      /^T14$/,
      i => ({
        kem: S().journal.filter(
          l => ngay(l) >= i.per.from && ngay(l) <= i.per.to && cham(l, ...(i.loai === 'gtgt' ? ['133', '3331'] : ['3335', '3338'])),
        ),
        vi: 'Các dòng thuế của kỳ này trong sổ. So với tờ đã nộp để biết dòng nào thêm, bớt.',
      }),
    ],
    [
      /^X0[689]$/,
      i => {
        const h = (i.hits || []).map(theoId).filter(Boolean);
        return {
          chinh: h.length ? h : theoTag(i.tag).slice(0, 1),
          kem: theoTag(i.tag),
          vi: h.length ? 'Dòng tô đậm là dòng nhập tay, các dòng còn lại do phần mềm tự ghi.' : '',
        };
      },
    ],
    [
      /^X0[1-7]$/,
      (i, l) => ({
        kem: theoThang(thang(l)).filter(x => x.tag && la(x.no, l.no.slice(0, 3)) && la(x.co, l.co.slice(0, 3))),
        vi: 'Dòng tô đậm nhập tay, dòng còn lại do phần mềm tự ghi cho cùng khoản này.',
      }),
    ],
    [
      /^(W18|H01)$/,
      (i, l) => ({
        kem: S().journal.filter(x => x.hd && x.hd === l.hd && (x.kh || '') === (l.kh || '')),
        vi: 'Mọi dòng đang dùng số hóa đơn này.',
      }),
    ],
    [
      /^D47$/,
      i => ({
        chinh: S().journal.filter(l => !l.tag && (l.no === i.tkMe || l.co === i.tkMe)),
        vi: 'Các dòng đang ghi ở tài khoản mẹ ' + i.tkMe + '.',
      }),
    ],
    [
      /^D38$/,
      i => ({ chinh: KT.cp.canGan(D.bom(i.date.slice(0, 7)), i.date).map(x => theoId(x.l.id)), vi: 'Các dòng chi phí chưa có mã đơn.' }),
    ],
    [/^D30$/, i => ((i.quy || []).length ? { chinh: i.quy.map(q => theoId(q.id || q)) } : {})],
    [/^W32$/, () => ({ chinh: S().journal.filter(l => !l.tag && !l.ct && l.no && l.co && num(l.st)) })],
    [/^W33$/, () => ({ chinh: S().journal.filter(l => !l.tag && !ngay(l) && l.no && l.co && num(l.st)) })],
    [
      /^K03$/,
      (i, l, d) => {
        const ky = KT.auto.kyKC(i.kcm),
          tk = [...i.msg.matchAll(/\b([5-9]\d\d)(?= (?:còn|kết chuyển))/g)].map(x => x[1]),
          ds = theoTk(...tk).filter(x => ngay(x) >= ky.from && ngay(x) <= ky.to);
        return {
          chinh: ds.filter(x => cham(x, '911')),
          kem: ds.slice(-DUOI * 2),
          sai: ['st'],
          so: tk.length === 1 ? { tk: tk[0] } : null,
          vi: 'Dòng tô đậm là dòng kết chuyển, các dòng còn lại là phát sinh của ' + tk.join(', ') + '.',
        };
      },
    ],
    [
      /^K05$/,
      i => {
        const ds = theoThang(i.kcm),
          kc = ds.filter(l => !l.tag && cham(l, '911'));
        return {
          chinh: kc,
          kem: ds.filter(l => kc.length && ngay(l) > ngay(kc[0]) && cham(l, '5', '6', '7', '8') && !cham(l, '911')),
          vi: 'Dòng tô đậm là dòng kết chuyển, các dòng còn lại ghi sau ngày đó nên chưa được tính.',
        };
      },
    ],
    [
      /^C01$/,
      (i, l, d) => {
        const p = KT.perOf(i.ckey),
          t = String(((S().closes || {})[i.ckey] || {}).t || '').slice(0, 10),
          ds = theoTk(...d.tk).filter(x => ngay(x) <= p.to);
        return {
          chinh: ds.filter(x => x.mod && x.mod >= t),
          kem: ds.slice(-DUOI),
          vi: 'Dòng tô đậm là dòng thêm hoặc sửa từ ngày chốt' + (t ? ' ' + D.fmt(t) : '') + '.',
        };
      },
    ],
    [
      /^L01$/,
      () => ({
        chinh: KT.lg
          .nguoiMoi()
          .flatMap(x => theoTk('334').filter(l => la(l.co, '334') && KT.lg.noiVe(l.dg, x.ten)))
          .slice(0, DUOI),
        sai: ['dt'],
        vi: 'Các dòng tính lương của người chưa có hồ sơ.',
      }),
    ],
    [
      /^L0[234]$/,
      (i, l, d) => {
        const nv = i.nv ? S().employees.filter(e => e.code === i.nv) : d.nv,
          ten = nv.length ? nv.map(e => e.name) : [i.msg.split(':')[0]], // người chưa có hồ sơ: tên đứng đầu lời báo
          ym = i.tru ? [i.tru.ym] : d.ym.length ? d.ym : [String(i.date).slice(0, 7)];
        return {
          ho: hoNV(nv, 'luongCB', 'luongDongBH'),
          chinh: d.ct.flatMap(c => theoCt(c)),
          kem: ym
            .flatMap(theoThang)
            .filter(
              x =>
                cham(x, '334', '3383', '3384', '3386') &&
                (nv.some(e => [x.dt, x.dn, x.dc].includes(e.code)) || ten.some(t => KT.lg.noiVe(x.dg, t))),
            ),
          vi: i.code === 'L04' ? 'Dòng tô đậm là lần nộp bảo hiểm, các dòng còn lại là lương và phần trừ của các tháng đó.' : '',
        };
      },
    ],
    [
      /^I31$/,
      () => ({
        ho: hoNV(
          S().employees.filter(e => !e.nghi && O_SO_LD.some(k => !e[k])),
          ...O_SO_LD,
        ),
      }),
    ],
    [/^(W2[3-6]|I29|I3[023]|H1[0-5]|X10)$/, (i, l, d) => ({ ho: coNguoi(i, d) })],
    [/^(H13|H16|W30)$/, (i, l, d) => ({ ho: hoDT(d.dt, 'name', 'mst') })],
    [
      /^W21$/,
      (i, l) => ({
        ho: hoDT(
          S().partners.filter(p => p.code === (l.dt || l.dc || l.dn)),
          'mst',
        ),
      }),
    ],
    [
      /^G01$/,
      i => {
        const o = KT.lk.doan(String(i.date).slice(0, 4)).find(q => q.p.code === i.lkp);
        return o ? { chinh: o.dong.map(l => theoId(l.id)), vi: 'Các lần vay, cho vay, cho mượn trong năm.' } : {};
      },
    ],
    [
      /^G02$/,
      i => ({
        kem: theoTk('635').filter(l => ngay(l).slice(0, 4) === String(i.date).slice(0, 4)),
        vi: 'Chi phí tài chính trong năm, gồm lãi vay.',
      }),
    ],
    [/^G04$/, () => ({ chinh: S().journal.filter(KT.tax.laHoan), sai: ['st'], vi: 'Các lần cơ quan thuế hoàn tiền trong Sổ PS.' })],
    [
      /^G03$/,
      i => ({
        kem: S().journal.filter(l => l.thue === '0' && la(l.co, '511') && ngay(l) <= i.date),
        vi: 'Doanh thu thuế suất 0% làm phát sinh quyền hoàn thuế.',
      }),
    ],
    [
      /^V0/,
      () => ({
        dk: S()
          .opening.map((o, k) => (la(o.tk, '411') ? k : -1))
          .filter(k => k >= 0),
        kem: theoTk('411'),
        vi: 'Mọi khoản vốn góp đang có trong sổ.',
      }),
    ],
    [
      /^U0/,
      i => {
        const g = KT.thua.ds().find(x => x.key === i.thua);
        return g ? { chinh: g.dong.slice(), kem: g.chinh ? [g.chinh] : [], sai: [] } : {};
      },
    ],
    [
      /^N0/,
      i => {
        const x = KT.trung.ds().find(q => q.key === i.trung);
        return x
          ? {
              chinh: x.l.map(theoId).filter(Boolean),
              dk: x.dk,
              ho: x.ho.map(([loai, h]) => ({ loai, x: h, o: loai === 'ts' ? ['nguyenGia'] : ['name', 'mst', 'cccd'] })),
              kem: [],
            }
          : {};
      },
    ],
    [/^R/, i => KT.vetDC(KT.recon().checks.find(c => !c.ok && c.code === i.code && i.msg.startsWith(c.name)))],
  ];
  const coNguoi = (i, d) => {
    const ds = i.emp ? S().employees.filter(e => e.code === i.emp) : d.nv;
    return ds.length ? hoNV(ds, ...(O_NV[i.code] || [])) : hoDT(d.dt, 'name', 'mst');
  };

  /** chưa có cách tìm riêng: theo số chứng từ, rồi tài khoản và tháng được nhắc trong lời báo */
  const doan = (i, d) => {
    if (d.ct.length) return { chinh: d.ct.flatMap(c => theoCt(c)) };
    const ym = d.ym.length ? d.ym : [];
    if (d.tk.length) {
      const ds = theoTk(...d.tk).filter(l => !ym.length || ym.includes(thang(l)));
      return { kem: ds.slice(-DUOI), so: d.tk.length === 1 && !ym.length ? { tk: d.tk[0] } : null };
    }
    const nguoi = d.nv.concat(d.dt);
    if (nguoi.length)
      return {
        kem: nguoi
          .flatMap(p => KT.mucLuc().dt.get(p.code) || [])
          .filter(l => !ym.length || ym.includes(thang(l)))
          .slice(-DUOI),
        ho: hoNV(d.nv).concat(hoDT(d.dt)),
      };
    return {};
  };

  /* ================= KẾT QUẢ ================= */
  const gon = r => {
    const c = [...new Set(r.chinh)].filter(Boolean),
      thu = l => ngay(l) || '9999';
    r.chinh = c;
    r.kem = [...new Set(r.kem)].filter(l => l && !c.includes(l));
    r.ds = c.concat(r.kem);
    if (r.so || r.kem.length) r.ds.sort((a, b) => (thu(a) < thu(b) ? -1 : thu(a) > thu(b) ? 1 : 0));
    if (r.so) {
      const M = KT.vetSoDu(r.so),
        th = new Map([...M.keys()].map((l, k) => [l, k]));
      r.du = M;
      r.ds.sort((a, b) => (th.has(a) ? th.get(a) : 1e9) - (th.has(b) ? th.get(b) : 1e9));
    }
    return r;
  };
  const rong = () => ({ chinh: [], sai: [], kem: [], dk: [], ho: [], so: null, vi: '' });
  const dungLai = KT.nho(() => new Map());
  KT.vet = i => {
    const nho = dungLai(),
      k = [i.code, i.id, i.date, i.tag, i.msg].join('|');
    if (nho.has(k)) return nho.get(k);
    const r = rong(),
      l = i.id ? theoId(i.id) : null,
      d = doc(i.msg);
    if (l) {
      r.chinh = [l];
      r.sai = oSai(i, l);
      if (l.ct) r.kem = theoCt(l.ct, ngay(l));
    } else r.sai = oSai(i, {});
    const t = TIM.find(x => x[0].test(i.code));
    try {
      const x = t ? t[1](i, l, d) || {} : {};
      Object.keys(x).forEach(q => {
        r[q] = q === 'kem' ? r.kem.concat(x.kem) : x[q];
      });
      if (!r.chinh.length && !r.kem.length && !r.dk.length && !r.ho.length) Object.assign(r, doan(i, d));
    } catch (e) {
      console.error('vet', i.code, e);
    }
    nho.set(k, gon(r));
    return r;
  };

  /* ================= ĐỐI CHIẾU SỔ VỚI BÁO CÁO ================= */
  const dkCo = t =>
    S()
      .opening.map((o, k) => (o.tk && t(o) ? k : -1)) // giữ cả dòng đang để trống số để sửa tiếp sang bên kia
      .filter(k => k >= 0);
  const KHO = ['152', '153', '155', '156', '157', '158'];
  const TIM_DC = [
    [
      /^R0[134]$/,
      () => ({
        dk: dkCo(() => true),
        vi: 'Số dư đầu kỳ đang khai. Dòng tô đậm có số tiền bằng đúng, hoặc bằng một nửa phần lệch.',
      }),
    ],
    [/^R02$/, () => ({ chinh: S().journal.filter(l => !l.no || !l.co || !KT.acc.has(l.no) || !KT.acc.has(l.co)), sai: ['no', 'co'] })],
    [
      /^(R05|R10)$/,
      (c, tu, den) => {
        const ds = theoTk('111', '112', '113').filter(l => ngay(l) >= tu && ngay(l) <= den),
          biet = new Set(KT.LCTT.map(x => x.code));
        return {
          chinh: ds.filter(l => l.lc && (!biet.has(l.lc) || /-T$/.test(l.lc) !== la(l.no, '11'))),
          kem: ds.slice(-DUOI),
          sai: ['lc'],
          vi: 'Dòng tô đậm có mã luồng tiền gõ tay không đúng chiều thu, chi.',
        };
      },
    ],
    [
      /^R07b?$/,
      c => {
        const tk = c.code === 'R07' ? '511' : '632';
        return {
          chinh: theoTk(tk).filter(l => (tk === '511' ? la(l.no, tk) && !la(l.co, '911') : la(l.co, tk) && !la(l.no, '911'))),
          kem: theoTk(tk).slice(-DUOI),
          sai: ['no', 'co'],
        };
      },
    ],
    [
      /^R0[89]$/,
      (c, tu, den) => {
        const tk = c.causes.map(t => (/^TK (\d+)/.exec(t) || [])[1]).filter(Boolean),
          kc = theoTk('911').filter(l => ngay(l) >= tu && ngay(l) <= den),
          cuoi = kc.length ? ngay(kc[kc.length - 1]) : '';
        const ds = tk.length ? theoTk(...tk).filter(l => ngay(l) >= tu && ngay(l) <= den) : kc;
        return {
          chinh: tk.length ? ds.filter(l => ngay(l) > cuoi || (la(l.no, '911') && !l.tag)) : [],
          kem: ds.slice(-DUOI),
          so: tk.length === 1 ? { tk: tk[0] } : null,
        };
      },
    ],
    [
      /^R1[12]$/,
      (c, tu, den) => {
        const tk = c.code === 'R11' ? '131' : '331';
        return {
          chinh: theoTk(tk).filter(l => ngay(l) >= tu && ngay(l) <= den && !l.dt && !l.dn && !l.dc),
          dk: dkCo(o => la(o.tk, tk) && !o.dt),
          sai: ['dt'],
          vi: 'Các dòng này chưa ghi của ai nên không vào sổ chi tiết.',
        };
      },
    ],
    [
      /^(R13|R05b)$/,
      () => ({
        chinh: theoTk(...KHO).filter(l => !l.vt),
        dk: dkCo(o => la(o.tk, ...KHO) && !o.vt),
        sai: ['vt', 'sl'],
        vi: 'Các dòng kho này chưa có mã hàng nên không vào thẻ kho.',
      }),
    ],
    [
      /^R14b?$/,
      c => ({
        kem: theoTk(...(c.code === 'R14' ? ['211', '212', '213'] : ['214'])),
        dk: dkCo(o => la(o.tk, ...(c.code === 'R14' ? ['211', '212', '213'] : ['214']))),
        ho: S().assets.map(x => ({ loai: 'ts', x, o: ['nguyenGia'] })),
        vi: 'Tài sản trong danh mục ở dưới phải cộng lại bằng số trong sổ.',
      }),
    ],
    [
      /^R15$/,
      c => {
        const tk = (/^TK (\d+)[^]*? dư (Nợ|Có)/.exec(c.causes[0] || '') || []).slice(1);
        return tk[0] ? Object.assign({ so: { tk: tk[0] } }, quanhCho({ tk: tk[0] }, tk[1] === 'Có')) : {};
      },
    ],
  ];
  KT.vetDC = c => {
    const r = rong();
    if (!c || c.ok) return gon(r);
    const t = TIM_DC.find(x => x[0].test(c.code)),
      p = KT.recon();
    try {
      if (t) Object.assign(r, t[1](c, p.from, p.to));
    } catch (e) {
      console.error('vet', c.code, e);
    }
    if (r.dk.length) {
      const lech = Math.abs(c.diff);
      r.dkSai = r.dk.filter(k => {
        const v = Math.abs(num(S().opening[k].no) - num(S().opening[k].co));
        return Math.abs(v - lech) < 1 || Math.abs(v * 2 - lech) < 1;
      });
    }
    return gon(r);
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
