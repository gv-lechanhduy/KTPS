// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== GIAO DIỆN: THEO VIỆC CẦN LÀM · tên dùng riêng có đuôi 25 =====
   Menu là các việc người dùng cần xong, không phải tên phân hệ. Mỗi việc một trang: các bước, tình trạng thật tính từ sổ, một nút làm tiếp.
   Mọi màn hình cũ vẫn mở được từ trang việc, từ "Tất cả chức năng", hoặc đổi kiểu menu về phân hệ, đầy đủ. */
(function (G) {
  'use strict';
  const KT = G.KT,
    UI = KT.ui,
    LS = KT.ls,
    D = KT.d,
    E = KT.esc,
    $ = UI.$,
    S = () => KT.S,
    f = KT.f,
    num = KT.num,
    nz = KT.imp.norm,
    A = KT.auto,
    muc = KT.muc24;
  const svg = p =>
    '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
    p +
    '"/></svg>';
  const nam = () =>
    (UI.sub.lsY = UI.sub.lsY || +(KT.compute().last || (LS.dl().sp[0] || {}).to || (LS.dl().inv[0] || {}).ng || D.today()).slice(0, 4));
  const go = (id, x) => {
    if (x) Object.assign(UI.sub, x);
    UI.go(id);
  };
  const F = n => f(n) || '0';

  /* ================= CÁC VIỆC ================= */
  const VIEC = [
    ['viec', 'Việc cần làm', 'M3 11l9-7 9 7v9H3zM10 20v-5h4v5', []],
    ['lamso', 'Làm sổ từ sổ phụ, hóa đơn', 'M4 5h16v14H4zM4 10h16M10 10v9', []],
    ['ghi', 'Ghi một việc mới', 'M12 5v14M5 12h14', ['r:lap', 'r:nn', 'r:nhap', 'r:maytt', 'r:ps', 'r:ctu', 'r:sodo']],
    [
      'luong',
      'Trả lương, bảo hiểm',
      'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.500 20c.5-4 3-6 6.500-6s6 2 6.500 6M17 11a3 3 0 0 0 0-6',
      ['r:dm_nv', 'r:luong', 'r:bhxh', 'r:chungtuluong', 'r:solaodong'],
    ],
    [
      'thue',
      'Khai và nộp thuế',
      'M6 3h9l4 4v14H6zM9.500 17l5-6',
      [
        'r:hoadon',
        'r:xcheck',
        'r:gtgt',
        'r:hoanthue',
        'r:tncn',
        'r:tndn',
        'r:gdlk',
        'r:nhathau',
        'r:khbs',
        'r:diadiem',
        'r:thuehk',
        'r:lich',
      ],
    ],
    [
      'xem',
      'Xem tiền, công nợ, lãi lỗ',
      'M4 20V10M10 20V4M16 20v-8M21 20H3',
      ['r:dash', 's:quy', 's:nh', 'r:kh', 's:kho', 'r:don', 'r:dinhmuc', 'r:bcky', 'r:soql'],
    ],
    ['chot', 'Chốt tháng, chốt năm', 'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3', ['r:chot34', 'r:chk', 'r:tudong', 'r:doichieu', 'r:khoaso']],
    ['inso', 'In sổ, nộp hồ sơ', 'M7 9V4h10v5M7 17H4v-7h16v7h-3M7 14h10v6H7z', ['r:in', 'r:sach', 'r:bctc', 'r:mauct', 'r:luat']],
    [
      'bd',
      'Khai báo ban đầu',
      'M4 6h.01M4 12h.01M4 18h.01M8 6h12M8 12h12M8 18h12',
      ['r:khai', 'r:ht', 'r:diadiem', 'r:dm_dt', 'r:dm_vt', 'r:dm_dk', 'r:vongop', 'r:huongdan'],
    ],
  ];
  KT.VIEC = VIEC;
  const TRANG = ['luong', 'thue', 'xem', 'chot', 'inso', 'bd'];
  const nha = {
    viec: 'viec',
    lamso: 'lamso',
    ghi: 'ghi',
    tatca: '',
    pb: '',
    nghiavu: 'thue',
    monbai: 'thue',
    bangmuc: 'luong',
    thangluong: 'luong',
    phanloai: 'luong',
    dm: 'bd',
    dm_dh: 'bd',
    dm_ts: 'bd',
    dm_tk: 'bd',
    dm_tl: 'luong',
    quyuoc: 'bd',
    viettat: 'bd',
    thietke: 'bd',
  };
  const viecCua = at => {
    if (at === 'cv') return UI.sub.cv;
    const m = UI.mucDang || 'r:' + at;
    const c = VIEC.find(v => v[0] === UI.viec && (v[3].includes(m) || (CV[v[0]] && CV[v[0]].co(m))));
    return c ? c[0] : nha[at] != null ? nha[at] : (VIEC.find(v => v[3].includes('r:' + at)) || [''])[0];
  };
  const dongMenu = () => {
    const a = $('#app');
    if (a) a.classList.remove('menu');
  };
  UI.act.vc = el => {
    const v = el.dataset.v;
    UI.viec = v;
    UI.mucDang = '';
    dongMenu();
    if (v === 'chot' && muc('r:chot34')) {
      UI.thangChot();
      UI.go('chot34');
    } else if (TRANG.includes(v)) go('cv', { cv: v });
    else UI.go(v);
  };
  UI.act.vm = el => {
    const v = el.dataset.v;
    UI.act.mo24(el);
    if (v) {
      UI.viec = v;
    }
    UI.render();
  };
  UI.chg.nav24 = el => UI.act.nav24({ dataset: { k: el.value } });
  KT.navViec = () => {
    const at = viecCua(UI.at),
      is = KT.compute().issues.filter(i => i.sev !== 'info'),
      loi = is.some(i => i.sev === 'err');
    UI.viec = at;
    return (
      VIEC.map(v => {
        const on = v[0] === at,
          con = on ? v[3].map(muc).filter(Boolean) : [],
          dg = UI.mucDang || 'r:' + UI.at,
          cc = con.some(x => x.m === dg);
        return (
          '<a data-a="vc" data-v="' +
          v[0] +
          '" class="v25' +
          (on ? (cc ? ' mo' : ' on') : '') +
          '" tabindex="0" role="link">' +
          svg(v[2]) +
          '<span>' +
          E(v[1]) +
          '</span>' +
          (v[0] === 'chot' && is.length ? '<span class="bd' + (loi ? '' : ' w') + '">' + is.length + '</span>' : '') +
          '</a>' +
          con
            .map(
              x =>
                '<a data-a="vm" data-m="' +
                x.m +
                '" data-v="' +
                v[0] +
                '" class="c25' +
                (x.m === dg ? ' on' : '') +
                '" tabindex="0" role="link" title="' +
                E(x.d || x.full) +
                '">' +
                E(x.t) +
                '</a>',
            )
            .join('')
        );
      }).join('') +
      '<a data-a="go" data-id="tatca" class="v25 cuoi' +
      (UI.at === 'tatca' ? ' on' : '') +
      '" tabindex="0" role="link">' +
      svg('M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z') +
      '<span>Tất cả chức năng</span></a>'
    );
  };

  /* ================= TRANG CHỦ ================= */
  const tien = B =>
    '<div class="tb25" role="img" aria-label="Đã xong ' +
    B.filter(b => b.xong).length +
    ' trên 8 bước">' +
    B.map(b => '<i class="' + (b.xong ? 'x' : '') + '"></i>').join('') +
    '</div>';
  const tt = t => {
    try {
      return t();
    } catch (e) {
      console.error(e);
      return ['', ''];
    }
  };
  const hang = (tieu, phu, kq, a, cls) =>
    '<button class="h25 ' +
    (cls || '') +
    '" ' +
    a +
    '><span class="m"><b>' +
    E(tieu) +
    '</b>' +
    (phu ? '<span>' + E(phu) + '</span>' : '') +
    '</span>' +
    (kq && kq[1] ? '<span class="kq ' + (kq[0] || '') + '">' + E(kq[1]) + '</span>' : '') +
    '<span class="di" aria-hidden="true">›</span></button>';
  const hanNop = () => {
    const t = D.today(),
      y = +t.slice(0, 4),
      a = KT.tax
        .calendar((KT.compute().first || t).slice(0, 4) < y ? y - 1 : y, y)
        .filter(i => i.state !== 'done' && !i.done)
        .sort((x, z) => (x.deadline < z.deadline ? -1 : 1));
    return { qua: a.filter(i => i.state === 'late'), toi: a.filter(i => i.deadline >= t) };
  };
  const MOTA = {
    luong: 'Bảng lương, trả lương, nộp bảo hiểm',
    thue: 'Tờ khai GTGT, TNCN, TNDN và hạn nộp',
    xem: 'Còn bao nhiêu tiền, ai nợ, lãi hay lỗ',
    chot: 'Tìm chỗ thiếu, sai, trích thuế phí, khóa sổ',
    inso: 'Sổ sách, báo cáo tài chính, phiếu thu chi',
    bd: 'Công ty, chế độ kế toán, danh mục, số dư đầu',
    ghi: 'Thu, chi, mua, bán, nhập, xuất từng chứng từ',
  };
  const xongKhai = () => {
    const L = KT.khai.buoc(),
      n = L.filter(b => b.xong).length;
    return n === L.length ? ['ok', 'Đã khai đủ'] : [S().company.mst ? '' : 'can', 'Xong ' + n + '/' + L.length + ' mục'];
  };
  UI.route('viec', 'Việc cần làm', 'Tổng quan', false, () => {
    const y = nam(),
      B = LS.buoc(y),
      co = S().journal.some(l => !l.tag),
      kt = B.find(b => !b.xong) || B[7],
      n = B.filter(b => b.xong).length,
      h = tt(() => {
        const x = hanNop();
        return x;
      }),
      is = KT.compute().issues;
    const TT = {
      luong: () => {
        const v = -KT.compute().bal('334', D.iso(y, 12, 31));
        return v > 1
          ? ['can', 'Còn phải trả ' + F(v)]
          : ['', S().employees.length ? S().employees.length + ' nhân viên' : 'Chưa khai nhân viên'];
      },
      thue: () =>
        h.qua && h.qua.length && co
          ? ['loi', h.qua.length + ' việc quá hạn']
          : h.toi && h.toi[0]
            ? ['', 'Sắp tới: ' + D.fmt(h.toi[0].deadline).slice(0, 5)]
            : ['', ''],
      xem: () => {
        const L = KT.compute();
        return ['', co ? 'Tiền hiện có ' + F(L.bal('111', D.iso(y, 12, 31)) + L.bal('112', D.iso(y, 12, 31))) : ''];
      },
      chot: () => {
        const e = is.filter(i => i.sev === 'err').length,
          w = is.filter(i => i.sev === 'warn').length;
        return e ? ['loi', e + ' lỗi cần sửa'] : w ? ['can', w + ' chỗ cần xem'] : co ? ['ok', 'Không có lỗi'] : ['', ''];
      },
      inso: () => ['', B[6].xong ? 'Sẵn sàng in' : ''],
      bd: () => xongKhai(),
      ghi: () => ['', ''],
    };
    return (
      '<div class="ph"><div><h1>Bạn cần làm gì?</h1></div></div>' +
      UI.the106() +
      '<section class="chinh25"><div><h2>Làm sổ năm ' +
      y +
      ' từ sổ phụ và hóa đơn</h2><p>' +
      (co || LS.dl().inv.length || LS.dl().bank.length
        ? 'Xong ' +
          n +
          '/8 bước. Tiếp theo: <b>' +
          E(kt.t.toLowerCase()) +
          '</b>' +
          (kt.viec && kt.viec !== 'Chưa đến' ? ' (' + E(kt.viec.charAt(0).toLowerCase() + kt.viec.slice(1)) + ')' : '') +
          '.'
        : 'Chỉ cần sao kê ngân hàng và hóa đơn VAT. Phần mềm ghép khoản trùng, hỏi chỗ còn thiếu, kết chuyển rồi ra bộ sổ để in.') +
      '</p>' +
      tien(B) +
      '</div><button class="btn pri" data-a="lsb" data-k="' +
      kt.k +
      '">' +
      (co || LS.dl().inv.length || LS.dl().bank.length ? 'Làm tiếp' : 'Bắt đầu') +
      '</button></section><div class="ds25">' +
      ['ghi']
        .concat(TRANG)
        .map(k => {
          const v = VIEC.find(x => x[0] === k);
          return hang(v[1], MOTA[k], tt(TT[k]), 'data-a="vc" data-v="' + k + '"');
        })
        .join('') +
      '</div>' +
      (h.toi && co && (h.qua.length || h.toi.length)
        ? '<h2 class="t25">Hạn khai, nộp gần nhất</h2><div class="ds25">' +
          h.qua
            .slice(-2)
            .concat(h.toi.slice(0, 3))
            .map(i =>
              hang(
                i.name,
                '',
                [i.state === 'late' ? 'loi' : '', (i.state === 'late' ? 'Quá hạn ' : '') + D.fmt(i.deadline)],
                'data-a="go" data-id="lich"',
              ),
            )
            .join('') +
          '</div>'
        : '')
    );
  });

  /* ================= GHI MỘT VIỆC MỚI ================= */
  const GHI = [
    [
      'Tiền vào',
      [
        ['thu_kh', 'Khách trả tiền'],
        ['kh_ung', 'Khách ứng trước, đặt cọc'],
        ['gop_von', 'Chủ sở hữu góp vốn'],
        ['lai_nh', 'Ngân hàng trả lãi, thu phí'],
        ['thu_nhap_tc', 'Nhận cổ tức, lãi cho vay'],
        ['nhan_truoc', 'Nhận tiền cho nhiều kỳ, ký quỹ'],
      ],
    ],
    [
      'Tiền ra',
      [
        ['chi_ncc', 'Trả tiền nhà cung cấp'],
        ['chi_phi', 'Trả chi phí ngay'],
        ['nop_thue', 'Nộp thuế'],
        ['tra_luong', 'Trả lương'],
        ['nop_bh', 'Nộp bảo hiểm, công đoàn'],
        ['tam_ung', 'Tạm ứng, hoàn ứng cho nhân viên'],
        ['rut_nop', 'Rút hoặc nộp tiền ngân hàng'],
        ['vay', 'Vay, trả nợ vay, trả lãi'],
        ['thu_chi_ho', 'Thu hộ, chi hộ, cho mượn'],
        ['dau_tu', 'Gửi tiết kiệm, đầu tư'],
        ['phan_phoi', 'Chia lợi nhuận, trích quỹ'],
      ],
    ],
    [
      'Mua',
      [
        ['mua_hang', 'Mua hàng nhập kho'],
        ['mua_cp', 'Mua dịch vụ có hóa đơn'],
        ['mua_dung', 'Mua đồ dùng, con dấu, thiết bị'],
        ['mua_tscd', 'Mua tài sản cố định'],
        ['thue_nha', 'Thuê nhà, xe của cá nhân'],
        ['nhap_khau', 'Nhập khẩu hàng'],
        ['nha_thau', 'Mua dịch vụ nước ngoài'],
        ['tra_hang_mua', 'Trả lại hàng đã mua, được giảm giá'],
        ['hang_ve', 'Hàng đi đường đã về'],
      ],
    ],
    [
      'Bán',
      [
        ['ban_hang', 'Bán hàng, dịch vụ'],
        ['giam_tru_dt', 'Khách trả hàng, giảm giá cho khách'],
        ['ck_tt', 'Chiết khấu vì trả sớm'],
        ['bieu_tang', 'Biếu, tặng hàng'],
      ],
    ],
    [
      'Kho, sản xuất, tài sản',
      [
        ['xuat_sx', 'Xuất nguyên liệu làm hàng'],
        ['nhap_tp', 'Nhập kho hàng làm xong'],
        ['xuat_ccdc', 'Xuất công cụ ra dùng'],
        ['kiem_ke', 'Kiểm kê thừa, thiếu'],
        ['thanh_ly', 'Bán, thanh lý tài sản'],
      ],
    ],
    [
      'Người lao động',
      [
        ['luong_ht', 'Tính lương vào chi phí'],
        ['luong_khoan', 'Thuê khoán cá nhân bên ngoài'],
        ['che_do_bh', 'Ốm đau, thai sản'],
      ],
    ],
    [
      'Khác',
      [
        ['khac', 'Thu nhập, chi phí khác, tiền phạt'],
        ['du_phong', 'Dự phòng, nợ khó đòi'],
        ['dau_ky', 'Số dư đầu kỳ'],
        ['but_toan', 'Tự ghi Nợ, Có'],
      ],
    ],
  ];
  KT.GHI25 = GHI;
  UI.route('ghi', 'Ghi một việc mới', 'Nhập liệu', false, () => {
    const q = nz(UI.sub.ghiq || '');
    const h = GHI.map(g => {
      const a = g[1].filter(x => KT.tpl(x[0]) && (!q || nz(x[1] + ' ' + KT.tpl(x[0]).name + ' ' + g[0]).includes(q)));
      return a.length
        ? '<section><h2>' +
            E(g[0]) +
            '</h2>' +
            a
              .map(
                x =>
                  '<button data-a="vm" data-m="t:' + x[0] + '" data-v="ghi" title="' + E(KT.tpl(x[0]).name) + '">' + E(x[1]) + '</button>',
              )
              .join('') +
            '</section>'
        : '';
    }).join('');
    return (
      '<div class="ph"><div><h1>Chuyện gì vừa xảy ra?</h1><div class="sub">Chọn đúng việc, phần mềm tự định khoản và nhắc giấy tờ cần có.</div></div><span class="sp"></span><input id="ghiq" type="search" data-i="ghiq" value="' +
      E(UI.sub.ghiq || '') +
      '" placeholder="Gõ để tìm: tiền điện, con dấu, tạm ứng" aria-label="Tìm việc cần ghi" style="width:290px"></div><div class="ghi25">' +
      (h || '<p class="muted">Không thấy việc nào khớp. Thử từ ngắn hơn, hoặc dùng “Tự ghi Nợ, Có”.</p>') +
      '</div><h2 class="t25">Có nhiều chứng từ một lúc</h2><div class="ds25">' +
      hang('Có cả sổ phụ và hóa đơn VAT', 'Đưa vào một lần, tự ghép khoản trùng', null, 'data-a="vc" data-v="lamso"') +
      hang('Một hóa đơn nhiều dòng hàng', 'Mua, bán có nhiều mặt hàng, tính luôn kho', null, 'data-a="vm" data-m="r:nn" data-v="ghi"') +
      hang('Dán bảng từ Excel', 'Sổ quỹ, danh sách thu chi, nhật ký đã định khoản', null, 'data-a="vm" data-m="r:nhap" data-v="ghi"') +
      hang('Sửa thẳng trên bảng Sổ PS', 'Toàn bộ bút toán, sửa từng ô', null, 'data-a="vm" data-m="r:ps" data-v="ghi"') +
      '</div>'
    );
  });
  UI.chg.ghiq = el => {
    UI.sub.ghiq = el.value;
    const p = el.selectionStart;
    UI.render();
    const x = $('#ghiq');
    if (x) {
      x.focus();
      x.setSelectionRange(p, p);
    }
  };

  /* ================= TRANG MỘT VIỆC ================= */
  const bal = t => {
    const L = KT.compute();
    return L.bal(t, L.last > D.today() ? L.last : D.today());
  };
  const no = (t, x) => {
    const v = -bal(t);
    return v > 1 ? ['can', (x || 'Còn phải nộp ') + F(v)] : ['ok', 'Không còn nợ'];
  };
  const iss = s => KT.compute().issues.filter(i => i.sev === s).length;
  const CV = {
    luong: {
      h: 'Trả lương, bảo hiểm',
      s: [
        [
          'Khai nhân viên và mức lương',
          'r:dm_nv',
          () => (S().employees.length ? ['ok', S().employees.length + ' người'] : ['can', 'Chưa có ai']),
        ],
        ['Nhập ngày công, thưởng trong tháng', 'r:luong'],
        [
          'Ghi lương vào sổ',
          'r:tudong',
          () => {
            const m = (KT.compute().last || D.today()).slice(0, 7);
            return !S().employees.length
              ? ['', '']
              : A.exists(A.tagOf('bl', m))
                ? ['ok', 'Tháng ' + m.slice(5) + ' đã ghi']
                : ['can', 'Tháng ' + m.slice(5) + ' chưa ghi'];
          },
        ],
        ['Trả lương', 't:tra_luong', () => no('334', 'Còn phải trả ')],
        [
          'Nộp bảo hiểm',
          't:nop_bh',
          () => {
            const v = -(bal('3383') + bal('3384') + bal('3386'));
            return v > 1 ? ['can', 'Còn phải nộp ' + F(v)] : ['ok', 'Không còn nợ'];
          },
        ],
        ['Khai thuế thu nhập cá nhân', 'r:tncn', () => no('3335')],
      ],
      k: ['luong'],
    },
    thue: {
      h: 'Khai và nộp thuế',
      s: [
        ['Kiểm hóa đơn mua vào, bán ra', 'r:hoadon', () => ['', KT.invList().length + ' hóa đơn']],
        ['So với bảng kê của cơ quan thuế', 'r:xcheck'],
        [
          'Tờ khai GTGT',
          'r:gtgt',
          () => {
            const v = -bal('3331');
            return v > 1 ? ['can', 'Còn phải nộp ' + F(v)] : ['', 'Được khấu trừ ' + F(bal('133'))];
          },
        ],
        ['Tờ khai TNCN', 'r:tncn', () => no('3335')],
        ['Quyết toán TNDN', 'r:tndn', () => no('3334')],
        ['Thuế hộ kinh doanh', 'r:thuehk'],
        ['Ghi tiền nộp thuế', 't:nop_thue'],
        [
          'Hạn khai, nộp',
          'r:lich',
          () => {
            const h = hanNop();
            return h.qua.length ? ['loi', h.qua.length + ' việc quá hạn'] : ['ok', 'Không quá hạn'];
          },
        ],
      ],
      k: ['thue'],
    },
    xem: {
      h: 'Xem tiền, công nợ, lãi lỗ',
      hoi: 1,
      s: [
        ['Trong két còn bao nhiêu tiền?', 's:quy', () => ['so', F(bal('111'))]],
        ['Trong ngân hàng còn bao nhiêu?', 's:nh', () => ['so', F(bal('112'))]],
        ['Khách còn nợ mình bao nhiêu?', 'r:kh', () => ['so', F(KT.rep.b01(KT.compute().last || D.today()).cur[131])]],
        ['Mình còn nợ nhà cung cấp bao nhiêu?', 's:ptra', () => ['so', F(KT.rep.b01(KT.compute().last || D.today()).cur[311])]],
        ['Hàng trong kho đáng giá bao nhiêu?', 's:kho', () => ['so', F(KT.rep.b01(KT.compute().last || D.today()).cur[140])]],
        [
          'Năm nay lãi hay lỗ?',
          'r:bctc',
          () => {
            const y = nam(),
              v = KT.rep.b02(D.iso(y, 1, 1), D.iso(y, 12, 31)).cur[60];
            return ['so', (v < 0 ? 'Lỗ ' : 'Lãi ') + F(Math.abs(v))];
          },
        ],
        ['Các tháng tăng giảm ra sao?', 'r:bcky'],
        ['Biểu đồ và chỉ số tổng quan', 'r:dash'],
      ],
      k: ['tien', 'mua', 'ban', 'kho', 'bc'],
      loc: m => m[0] === 's' || /^r:(soql|bcky)$/.test(m),
    },
    chot: {
      h: 'Chốt tháng, chốt năm',
      s: [
        ['Chốt tháng theo sáu bước', 'r:chot34'],
        [
          'Tìm và sửa lỗi',
          'r:chk',
          () => (iss('err') ? ['loi', iss('err') + ' lỗi'] : iss('warn') ? ['can', iss('warn') + ' chỗ cần xem'] : ['ok', 'Không có lỗi']),
        ],
        [
          'Chạy bút toán cuối kỳ',
          'r:tudong',
          () => {
            const n = KT.kcTable().filter(r => r.st === 'chưa' || r.st === 'lệch').length;
            return n ? ['can', n + ' tháng chưa kết chuyển'] : ['ok', 'Đã kết chuyển'];
          },
        ],
        [
          'Đối chiếu các sổ với nhau',
          'r:doichieu',
          () => {
            const n = S().journal.length ? KT.recon().bad.length : 0;
            return n ? ['loi', n + ' chỗ lệch'] : ['ok', 'Khớp'];
          },
        ],
        [
          'Khóa sổ, chuyển số dư',
          'r:khoaso',
          () => (S().lockedUntil ? ['ok', 'Đã khóa đến ' + D.fmt(S().lockedUntil)] : ['', 'Chưa khóa']),
        ],
      ],
      k: ['th', 'ts'],
    },
    inso: {
      h: 'In sổ, nộp hồ sơ',
      s: [
        ['In hoặc tải Excel cả bộ sổ', 'r:in'],
        ['Xem từng sổ', 'r:sach'],
        [
          'Báo cáo tài chính',
          'r:bctc',
          () => {
            const b = KT.rep.b01(KT.compute().last || D.today());
            return Math.abs(b.diff) > 0.5 ? ['loi', 'Chưa cân'] : ['ok', 'Đã cân'];
          },
        ],
        ['In phiếu thu, chi, nhập, xuất', 'r:mauct'],
        [
          'Giấy tờ còn thiếu',
          'r:ctu',
          () => {
            const n = LS.giayTo(...D.yRange(nam())).reduce((s, x) => s + x.bb, 0);
            return n ? ['can', 'Thiếu ' + n + ' giấy bắt buộc'] : ['ok', 'Đủ'];
          },
        ],
        ['Soát hồ sơ theo quy định', 'r:luat'],
      ],
      k: ['bc'],
    },
    bd: {
      h: 'Khai báo ban đầu',
      s: [
        ['Khai lần lượt chín bước, tự lọc trùng với Sổ PS', 'r:khai', () => xongKhai()],
        ['Tên công ty, mã số thuế, người ký', 'r:ht', () => (S().company.mst ? ['ok', 'Đã khai'] : ['can', 'Chưa có mã số thuế'])],
        ['Chế độ kế toán', 'r:ht', () => ['', KT.CHEDO[KT.cheDo(nam())].d]],
        ['Khách hàng, nhà cung cấp', 'r:dm_dt', () => ['', S().partners.length + ' đối tượng']],
        ['Hàng hóa, nguyên liệu', 'r:dm_vt', () => ['', S().items.length + ' mặt hàng']],
        ['Nhân viên', 'r:dm_nv', () => ['', S().employees.length + ' người']],
        ['Tài sản, đồ dùng phân bổ', 'r:dm_ts', () => ['', S().assets.length + S().prepaids.length + ' món']],
        [
          'Số dư đầu kỳ',
          'r:dm_dk',
          () => {
            const d = S().opening.reduce((s, o) => s + num(o.no) - num(o.co), 0);
            return Math.abs(d) > 0.5 ? ['loi', 'Lệch ' + F(Math.abs(d))] : S().opening.length ? ['ok', 'Đã cân'] : ['', 'Chưa khai'];
          },
        ],
        ['Vốn điều lệ, góp vốn', 'r:vongop'],
      ],
      k: ['dm', 'tl'],
    },
  };
  Object.values(CV).forEach(c => {
    c.them = () => {
      const da = new Set(c.s.map(x => x[1])),
        out = [];
      c.k.forEach(k => {
        const p = KT.PH.find(x => x[0] === k);
        p[4].forEach(g =>
          g[1].forEach(m => {
            if (!da.has(m) && (!c.loc || c.loc(m))) {
              da.add(m);
              out.push(m);
            }
          }),
        );
      });
      return out;
    };
    c.co = m => c.s.some(x => x[1] === m) || c.them().includes(m);
  });
  KT.CV25 = CV;
  UI.route('cv', 'Việc', 'Tổng quan', false, () => {
    const k = CV[UI.sub.cv] ? UI.sub.cv : (UI.sub.cv = 'chot'),
      c = CV[k],
      s = c.s.map(x => [x[0], muc(x[1]), x[2] ? tt(x[2]) : ['', ''], x[1]]).filter(x => x[1]),
      t = c.them().map(muc).filter(Boolean);
    return (
      '<div class="ph"><div><h1>' +
      E(c.h) +
      '</h1></div></div><div class="ds25' +
      (c.hoi ? '' : ' so25') +
      '">' +
      s.map(x => hang(x[0], '', x[2], 'data-a="vm" data-m="' + x[3] + '" data-v="' + k + '"', x[2][0] === 'so' ? 'lon' : '')).join('') +
      '</div>' +
      (t.length
        ? '<h2 class="t25">Việc khác liên quan</h2><div class="lk25">' +
          t
            .map(x => '<button data-a="vm" data-m="' + x.m + '" data-v="' + k + '" title="' + E(x.d || '') + '">' + E(x.t) + '</button>')
            .join('') +
          '</div>'
        : '')
    );
  });
  ['viec', 'lamso', 'ghi', 'cv'].forEach(r => {
    if (UI.routes[r]) UI.routes[r].show = () => false;
  });

  /* ================= LÀM SỔ: 8 BƯỚC ================= */
  const st = () => (UI.sub.lamso = UI.sub.lamso || { k: 'dua' });
  UI.act.lsb = el => {
    st().k = el.dataset.k;
    st().dkSua = 0;
    UI.viec = 'lamso';
    UI.go('lamso');
  };
  const tiep = (k, t, phu) =>
    '<div class="chan25">' +
    (phu || '') +
    '<span class="sp"></span><button class="btn pri" data-a="lsb" data-k="' +
    k +
    '">' +
    E(t) +
    '</button></div>';
  const xong = t => '<div class="notice ok">' + t + '</div>';
  const chon = (o, v) =>
    o.map(x => '<option value="' + E(x[0]) + '"' + (String(v) === String(x[0]) ? ' selected' : '') + '>' + E(x[1]) + '</option>').join('');
  const tenTk = () =>
    S()
      .accounts.filter(a => /^112/.test(a.code))
      .map(a => [a.code, a.code === '112' ? 'Tài khoản ngân hàng chính' : a.code + ' ' + a.name])
      .concat([['+', 'Thêm ngân hàng khác…']]);
  const BUOC = {};
  /* 1. đưa dữ liệu vào */
  BUOC.dua = y => {
    const o = LS.dl(),
      u = st(),
      I = d => o.inv.filter(x => x.dir === d),
      sum = l => F(l.reduce((s, x) => s + x.tt, 0)),
      la = o.inv.filter(x => S().company.mst && x.mstB !== S().company.mst && x.mstM !== S().company.mst && (x.mstB || x.mstM)).length,
      md = !S().company.mst && LS.doanMst(o.inv);
    const o1 = (slot, t, d, ds) =>
      '<section class="card hop25" data-tha="' +
      slot +
      '"><h2>' +
      t +
      '</h2><p class="muted">' +
      d +
      '</p><div class="row"><button class="btn pri" data-a="lsfile" data-k="' +
      slot +
      '">Chọn file</button><button class="btn" data-a="lsdan" data-k="' +
      slot +
      '">Dán bảng</button></div>' +
      ds +
      '</section>';
    return (
      (md
        ? '<div class="notice warn">Mọi hóa đơn đều có mã số thuế <b>' +
          E(md) +
          '</b>. Đây là mã số thuế của công ty bạn? <button class="btn sm" data-a="lsmst" data-v="' +
          E(md) +
          '">Đúng, dùng mã này</button></div>'
        : '') +
      (la
        ? '<div class="notice warn">' +
          la +
          ' hóa đơn không ghi mã số thuế công ty ' +
          E(S().company.mst) +
          '. Kiểm tra có lấy nhầm file công ty khác không.</div>'
        : '') +
      '<div class="ba25">' +
      o1(
        'sp',
        'Sổ phụ ngân hàng',
        'Sao kê tải từ ngân hàng: Excel (.xlsx, .xls), PDF, CSV. Kéo file thả vào ô này cũng được.',
        '<label class="f">Ghi vào<select data-c="lstk">' +
          chon(tenTk(), u.tk || '112') +
          '</select></label>' +
          (o.sp.length
            ? '<ul class="da25">' +
              o.sp
                .map(
                  s =>
                    '<li>' +
                    E(s.ten || 'Ngân hàng') +
                    ': ' +
                    s.n +
                    ' dòng, ' +
                    D.fmt(s.from) +
                    ' đến ' +
                    D.fmt(s.to) +
                    (s.open != null
                      ? '<br><span class="muted">Dư đầu ' + F(s.open) + ', dư cuối ' + F(s.close) + '</span>'
                      : '<br><span class="muted">Không đọc được số dư, sẽ hỏi ở bước Số dư đầu kỳ</span>') +
                    '</li>',
                )
                .join('') +
              '</ul>'
            : ''),
      ) +
      o1(
        'in',
        'Hóa đơn mua vào',
        'Bảng kê tải từ trang hóa đơn điện tử của thuế (Excel), hoặc file XML, ZIP. Kéo thả được.',
        I('in').length ? '<ul class="da25"><li>' + I('in').length + ' hóa đơn chờ ghi, tổng ' + sum(I('in')) + '</li></ul>' : '',
      ) +
      o1(
        'out',
        'Hóa đơn bán ra',
        'Cùng loại file. Đưa nhầm ô cũng được, phần mềm tự xếp theo mã số thuế.',
        I('out').length ? '<ul class="da25"><li>' + I('out').length + ' hóa đơn chờ ghi, tổng ' + sum(I('out')) + '</li></ul>' : '',
      ) +
      '</div>' +
      '<p class="muted">Thiếu một trong hai vẫn làm tiếp được: không có sổ phụ thì hỏi cách trả từng hóa đơn, không có hóa đơn thì hỏi nội dung từng dòng sổ phụ. Đưa thêm lúc nào cũng được, dòng trùng tự bỏ.</p><section class="card row"><div style="flex:1"><b>Đã có bảng ghi sẵn TK Nợ, TK Có?</b><div class="muted">Ghi thẳng vào sổ, nhận cả số dư đầu kỳ nằm trong bảng.</div></div><button class="btn" data-a="lsdan" data-k="ps">Dán bảng định khoản</button></section>' +
      (o.inv.length || o.bank.length
        ? tiep('ghep', 'Tiếp: ghép và ghi sổ', '<button class="btn" data-a="lsbo">Bỏ các dòng chờ ghi</button>')
        : S().journal.some(l => !l.tag)
          ? tiep(
              (
                LS.buoc(y)
                  .slice(2)
                  .find(b => !b.xong) || { k: 'in' }
              ).k,
              'Đã có số liệu trong sổ, làm tiếp',
              '',
            )
          : '')
    );
  };
  const nhanHD = r => {
    const may = UI.nhanMTT(r, ''); // hóa đơn máy tính tiền ghi gộp theo ngày ở màn riêng
    if (may && !r.out.length) {
      UI.go('maytt', { maytt: { tab: 'nhan' } });
      UI.toast('Đã nhận ' + F(may) + ' hóa đơn máy tính tiền, ghi gộp theo ngày ở đây');
      return;
    }
    const kh = r.out.filter(x => !x.dir).length,
      q = LS.themHD(r.out);
    UI.toast(
      (r.out.length
        ? 'Đã nhận ' + q.n + ' hóa đơn' + (q.tr ? ', bỏ ' + q.tr + ' tờ trùng' : '')
        : 'Không thấy hóa đơn nào. File cần có cột số hóa đơn, ngày lập, tiền chưa thuế, tiền thuế') +
        (kh ? '. ' + kh + ' tờ chưa rõ mua hay bán' : '') +
        (r.bad.length ? '. ' + r.bad.length + ' dòng không đọc được ngày' : '') +
        (may ? '. ' + F(may) + ' hóa đơn máy tính tiền chờ ở màn Bán lẻ, máy tính tiền' : ''),
    );
  };
  const luu = () => {
    KT.touch(true);
    UI.render();
  };
  UI.act.lsfile = el => UI.chonTep(true, fs => UI.nhanTep(fs, el.dataset.k));
  /** hóa đơn trong các file: xlsx, xls, xml, zip, csv */
  UI.nhanTepHD = async (fs, k) => {
    KT.snapshot();
    const r = { out: [], bad: [] };
    for (const x of fs)
      try {
        const q = await LS.docFile(x.name, await x.arrayBuffer(), k);
        r.out.push(...q.out);
        r.bad.push(...q.bad);
      } catch (e) {
        console.warn(e);
        UI.toast('Không đọc được ' + x.name + ': ' + e.message);
      }
    nhanHD(r);
    luu();
  };
  UI.act.lsdan = el => {
    const k = el.dataset.k;
    UI.modal(
      k === 'ps'
        ? 'Dán bảng đã có TK Nợ, TK Có'
        : k === 'sp'
          ? 'Dán sổ phụ ngân hàng'
          : k === 'in'
            ? 'Dán bảng hóa đơn mua vào'
            : 'Dán bảng hóa đơn bán ra',
      '<p>Chép cả bảng trong Excel, gồm dòng tiêu đề, rồi dán vào ô dưới.' +
        (k === 'sp'
          ? ''
          : k === 'ps'
            ? ' Cần có ngày, diễn giải, TK Nợ, TK Có, số tiền. Dòng đầu kỳ chỉ cần một tài khoản và số tiền.'
            : ' Cần có cột số hóa đơn, ngày, tiền chưa thuế, tiền thuế; nên có tên và mã số thuế.') +
        '</p><textarea id="lstxt" rows="12" style="width:100%" aria-label="Bảng cần dán"></textarea>',
      '<button class="btn" data-a="close">Hủy</button><button class="btn pri" data-a="lsdanok" data-k="' + k + '">Nhận bảng này</button>',
      true,
    );
    const t = $('#lstxt');
    if (t) t.focus();
  };
  UI.act.lsdanok = el => {
    const t = $('#lstxt').value,
      k = el.dataset.k;
    if (!t.trim()) return;
    if (UI.laPS(t)) {
      UI.nhanPSLamSo(t);
      return;
    }
    if (k === 'ps') {
      UI.toast('Không thấy cột TK Nợ, TK Có trong bảng này');
      return;
    }
    if (k === 'sp') {
      UI.docSP({ text: t, noi: 'lamso', tk: st().tk });
      return;
    }
    KT.snapshot();
    nhanHD(LS.docDan(t, k));
    UI.closeModal();
    luu();
  };
  UI.chg.lstk = el => {
    if (el.value !== '+') {
      st().tk = el.value;
      return;
    }
    UI.modal(
      'Thêm ngân hàng',
      '<div class="form"><label class="f">Tên ngân hàng<input id="lsnh" placeholder="Ví dụ: BIDV"></label></div>',
      '<button class="btn" data-a="close">Hủy</button><button class="btn pri" data-a="lsnhok">Thêm</button>',
    );
  };
  UI.act.lsnhok = () => {
    const t = $('#lsnh').value.trim();
    if (!t) return;
    let i = 1,
      c;
    do {
      c = '1121' + i++;
    } while (KT.acc.has(c));
    KT.snapshot();
    S().accounts.push({ code: c, name: 'Tiền gửi ' + t, type: 'A' });
    S().accounts.sort((a, b) => (a.code < b.code ? -1 : 1));
    st().tk = c;
    UI.closeModal();
    luu();
  };
  UI.act.lsmst = el => {
    KT.snapshot();
    S().company.mst = el.dataset.v;
    LS.dl().inv.forEach(x => {
      x.dir = x.mstB === el.dataset.v ? 'out' : 'in';
      x.mst = x.dir === 'out' ? x.mstM : x.mstB;
      x.ten = String((x.dir === 'out' ? x.tenM : x.tenB) || '').trim();
      const t = x.dir === 'out' ? x.tenB : x.tenM;
      if (t && /TNHH ABC$/.test(S().company.name)) S().company.name = t;
    });
    luu();
  };
  UI.act.lsbo = () =>
    UI.ask('Bỏ ' + (LS.dl().inv.length + LS.dl().bank.length) + ' dòng đang chờ ghi? Sổ đã ghi không đổi.', 'Bỏ', () => {
      UI.closeModal();
      KT.snapshot();
      LS.dl().inv = [];
      LS.dl().bank = [];
      luu();
    });
  /* 2. ghép */
  BUOC.ghep = y => {
    const o = LS.dl();
    if (!o.inv.length && !o.bank.length)
      return (
        xong('Mọi sổ phụ, hóa đơn đã đưa vào đều đã ghi sổ.') +
        tiep('dauky', 'Tiếp: số dư đầu kỳ', '<button class="btn" data-a="lsb" data-k="dua">Đưa thêm dữ liệu</button>')
      );
    LS.ghep();
    const B = o.bank,
      N = new Map(o.inv.concat(LS.daGhi()).map(x => [x.id, x])),
      idx = b => B.indexOf(b),
      xem = B.filter(b => b.m && b.m.k !== 'chac' && !b.tay),
      kh = B.filter(b => !b.m),
      chac = B.filter(b => b.m && (b.m.k === 'chac' || b.tay)),
      hd = x => (x ? 'HĐ ' + x.so + ' ' + (x.ten || '') : '');
    const dungHD = new Set(B.flatMap(b => (b.m ? b.m.inv : []))),
      roi = [...N.values()].filter(x => !dungHD.has(x.id) && !x.bo && x.tt > 1),
      nh = new Map();
    o.inv
      .filter(x => !x.bo && !LS.trung(x))
      .forEach(x => {
        const k = x.dir + '|' + (x.mst || nz(x.ten));
        (nh.get(k) || nh.set(k, []).get(k)).push(x);
      });
    const dc = o.inv.filter(x => LS.daChiThang(x)),
      bo = o.inv.filter(x => x.bo || LS.trung(x)),
      ghi = o.inv.length - bo.length;
    const mua = [...nh].filter(e => e[0].startsWith('in')),
      ban = [...nh].filter(e => e[0].startsWith('out')),
      nhomHD = (t, l, O) =>
        l.length
          ? '<section class="card"><h2>' +
            t +
            '</h2><table class="t"><tbody>' +
            l
              .map(([k, xs]) => {
                const c = LS.cach(xs[0]),
                  ly = xs[0].dir === 'in' ? LS.doanMua(xs[0])[1] : '',
                  to = xs.reduce((s, x) => s + x.ck, 0);
                return (
                  '<tr><td><b>' +
                  E(xs[0].ten || 'Khách lẻ') +
                  '</b><div class="muted small">' +
                  xs.length +
                  ' hóa đơn' +
                  (xs[0].hh ? ': ' + E(String(xs[0].hh).slice(0, 70)) : '') +
                  (xs[0].luu ? '. ' + E(xs[0].luu) : '') +
                  '</div></td><td class="r nw">' +
                  F(to) +
                  '</td><td style="width:300px"><select data-c="lscach" data-k="' +
                  E(k) +
                  '" aria-label="Ghi hóa đơn của ' +
                  E(xs[0].ten) +
                  ' vào">' +
                  chon(O.some(q => q[0] === c) ? O : O.concat([[c, 'Tài khoản ' + c]]), c) +
                  '</select>' +
                  (ly && xs[0].dir === 'in' && !xs[0].cach ? '<div class="muted small">' + E(ly) + '</div>' : '') +
                  '</td></tr>'
                );
              })
              .join('') +
            '</tbody></table></section>'
          : '';
    return (
      '<p class="tom25">Ghép được <b>' +
      chac.length +
      '</b> khoản có ở cả hai nơi, các khoản này chỉ ghi một lần. ' +
      (xem.length ? '<b>' + xem.length + '</b> khoản cần bạn xem lại. ' : '') +
      (kh.length ? '<b>' + kh.length + '</b> dòng sổ phụ không có hóa đơn.' : '') +
      '</p>' +
      (dc.length
        ? '<div class="notice">Sổ đã có sẵn ' +
          dc.length +
          ' khoản trả tiền ghi thẳng vào chi phí hoặc doanh thu, nay có hóa đơn. Khi ghi, phần mềm nối lại nên không bị ghi hai lần.</div>'
        : '') +
      (xem.length
        ? '<section class="card"><h2>Có phải cùng một khoản không?</h2><table class="t"><tbody>' +
          xem
            .map(
              b =>
                '<tr><td class="nw">' +
                D.fmt(b.ng) +
                '</td><td>' +
                E(b.dg) +
                '<div class="muted small">' +
                E(b.m.why) +
                '</div></td><td class="r nw">' +
                F(b.st) +
                '</td><td>' +
                b.m.inv
                  .map(i => {
                    const x = N.get(i);
                    return E(hd(x)) + ' <span class="muted nw">' + F(x.tt) + '</span>';
                  })
                  .join('<br>') +
                '</td><td class="nw"><button class="btn sm" data-a="lsdung" data-i="' +
                idx(b) +
                '">Đúng</button> <button class="btn sm" data-a="lskhong" data-i="' +
                idx(b) +
                '">Không phải</button></td></tr>',
            )
            .join('') +
          '</tbody></table>' +
          (xem.length > 3
            ? '<div class="row"><button class="btn sm" data-a="lsdunghet">Đúng cả ' + xem.length + ' khoản</button></div>'
            : '') +
          '</section>'
        : '') +
      UI.hopChu() +
      (kh.length
        ? '<section class="card"><h2>Các dòng này là tiền gì?</h2><table class="t"><tbody>' +
          kh
            .map(b => {
              const O = b.dir === 'in' ? LS.THU() : LS.CHI(),
                hop = roi.filter(x => (b.dir === 'in') === (x.dir === 'out')).slice(0, 60);
              return (
                '<tr class="' +
                (b.ro === 0 ? 'chua' : '') +
                '"><td class="nw">' +
                D.fmt(b.ng) +
                '</td><td>' +
                E(b.dg) +
                '</td><td class="r nw">' +
                (b.dir === 'in' ? '+' : '−') +
                F(b.st) +
                '</td><td style="width:300px"><select data-c="lsdu" data-i="' +
                idx(b) +
                '" aria-label="Nội dung khoản tiền"><optgroup label="Nội dung">' +
                chon(O.some(q => q[0] === b.du) || !b.du ? O : O.concat([[b.du, b.du + ' ' + KT.acc.name(b.du)]]), b.du) +
                '</optgroup>' +
                (hop.length
                  ? '<optgroup label="Là tiền của hóa đơn">' +
                    hop.map(x => '<option value="hd:' + E(x.id) + '">' + E(hd(x).slice(0, 60)) + ' – ' + F(x.tt) + '</option>').join('') +
                    '</optgroup>'
                  : '') +
                '<option value="?">Tài khoản khác…</option></select>' +
                (/^(131|331)$/.test(b.du)
                  ? '<input data-c="lsten" data-i="' +
                    idx(b) +
                    '" value="' +
                    E(b.dt ? (S().partners.find(p => p.code === b.dt) || {}).name || b.dt : b.tenm || '') +
                    '" placeholder="Của ai? (để trống nếu chưa rõ)" aria-label="Tên người ' +
                    (b.dir === 'in' ? 'trả' : 'nhận') +
                    '" list="lsdt">'
                  : '') +
                '</td></tr>'
              );
            })
            .join('') +
          '</tbody></table><datalist id="lsdt">' +
          S()
            .partners.map(p => '<option value="' + E(p.name) + '">')
            .join('') +
          '</datalist></section>'
        : '') +
      nhomHD(
        'Mua của từng nơi là để làm gì?',
        mua,
        LS.MUA.map(x => [x[0], x[1]]),
      ) +
      nhomHD('Bán gì cho từng khách?', ban, LS.BAN) +
      (chac.length
        ? '<details class="card"><summary>Xem ' +
          chac.length +
          ' khoản đã ghép</summary><table class="t"><tbody>' +
          chac
            .map(
              b =>
                '<tr><td class="nw">' +
                D.fmt(b.ng) +
                '</td><td>' +
                E(b.dg) +
                '</td><td class="r nw">' +
                F(b.st) +
                '</td><td>' +
                b.m.inv.map(i => E(hd(N.get(i)))).join('<br>') +
                '<div class="muted small">' +
                E(b.m.why) +
                '</div></td><td><button class="btn sm" data-a="lskhong" data-i="' +
                idx(b) +
                '">Bỏ ghép</button></td></tr>',
            )
            .join('') +
          '</tbody></table></details>'
        : '') +
      (bo.length
        ? '<details class="card"><summary>' +
          bo.length +
          ' hóa đơn sẽ không ghi</summary><table class="t"><tbody>' +
          bo
            .map(
              x =>
                '<tr><td>' +
                E(hd(x)) +
                '</td><td class="nw">' +
                D.fmt(x.ng) +
                '</td><td class="r">' +
                F(x.tt) +
                '</td><td>' +
                E(x.bo || 'Đã có trong sổ') +
                '</td></tr>',
            )
            .join('') +
          '</tbody></table></details>'
        : '') +
      '<div class="chan25"><button class="btn" data-a="lsb" data-k="dua">Đưa thêm dữ liệu</button><span class="sp"></span><button class="btn pri" data-a="lsghi">Ghi ' +
      [ghi ? ghi + ' hóa đơn' : '', B.length ? B.length + ' dòng sổ phụ' : ''].filter(Boolean).join(' và ') +
      ' vào sổ</button></div>'
    );
  };
  const bk = el => LS.dl().bank[+el.dataset.i],
    giuCho = () => {
      const y = scrollY,
        p = $('#page'),
        t = p ? p.scrollTop : 0;
      luu();
      const q = $('#page');
      if (q) q.scrollTop = t;
      scrollTo(0, y);
    };
  UI.act.lsdung = el => {
    bk(el).tay = 1;
    giuCho();
  };
  UI.act.lsdunghet = () => {
    LS.dl().bank.forEach(b => {
      if (b.m) b.tay = 1;
    });
    giuCho();
  };
  UI.act.lskhong = el => {
    const b = bk(el);
    b.m = null;
    const g = LS.doanSP(b);
    b.du = g.du;
    b.dt = g.dt || '';
    b.tay = 1;
    giuCho();
  };
  UI.chg.lsdu = el => {
    const b = bk(el),
      v = el.value;
    if (v === '?') {
      UI.modal(
        'Chọn tài khoản khác',
        '<label class="f">Số tài khoản hoặc tên<input id="lsac" list="dl-acc" data-i="none"></label><datalist id="dl-acc">' +
          S()
            .accounts.map(a => '<option value="' + E(a.code) + '">' + E(a.name) + '</option>')
            .join('') +
          '</datalist>',
        '<button class="btn" data-a="close">Hủy</button><button class="btn pri" data-a="lsacok" data-i="' +
          el.dataset.i +
          '">Dùng tài khoản này</button>',
      );
      return;
    }
    b.tay = 1;
    if (v.startsWith('hd:')) {
      const id = v.slice(3),
        x = LS.dl()
          .inv.concat(LS.daGhi())
          .find(q => q.id === id);
      b.m = { inv: [id], k: 'chac', why: 'Bạn chọn', ten: x ? x.ten : '' };
    } else {
      b.m = null;
      b.du = v;
      if (!/^(131|331)$/.test(v)) {
        b.dt = '';
        b.tenm = '';
      }
    }
    giuCho();
  };
  UI.act.lsacok = el => {
    let v = $('#lsac').value.trim();
    if (KT.cheDo(nam()) === '133') v = KT.tkVao(v);
    if (!KT.acc.has(v)) {
      UI.toast('Không có tài khoản ' + v);
      return;
    }
    const b = bk(el);
    b.m = null;
    b.du = v;
    b.tay = 1;
    UI.closeModal();
    luu();
  };
  UI.chg.none = () => {};
  UI.chg.lsten = el => {
    const b = bk(el),
      t = el.value.trim(),
      p = S().partners.find(x => nz(x.name) === nz(t) || x.code === t);
    b.dt = p ? p.code : '';
    b.tenm = p ? '' : t;
    b.tay = 1;
    KT.touch(true);
  };
  UI.chg.lscach = el => {
    const [d, ...r] = el.dataset.k.split('|'),
      k = r.join('|');
    LS.dl().inv.forEach(x => {
      if (x.dir === d && (x.mst || nz(x.ten)) === k) x.cach = el.value;
    });
    giuCho();
  };
  UI.act.lsghi = () => {
    if (KT.readOnly) {
      UI.toast('Bạn chỉ có quyền xem.');
      return;
    }
    const r = LS.ghi();
    UI.sub.lsY = 0;
    const y = nam();
    UI.per = Object.assign(UI.per || {}, { k: 'year', y });
    st().k = 'dauky';
    UI.render();
    UI.toast(
      'Đã ghi ' +
        r.hd +
        ' hóa đơn, ' +
        r.sp +
        ' dòng sổ phụ' +
        (r.noi ? ', nối ' + r.noi + ' khoản đã ghi trước' : '') +
        (r.giu ? '. Còn ' + r.giu + ' dòng chưa ghi được (kỳ đã khóa hoặc thiếu tài khoản)' : '') +
        '.',
    );
  };
  /* 3. đầu kỳ */
  BUOC.dauky = y => {
    const r = LS.dauKy(),
      o = LS.dl(),
      fy = +(S().company.fyStart || y + '-01-01').slice(0, 4),
      qua = fy < y;
    if (!S().journal.some(l => !l.tag)) return chuaDen();
    if (qua)
      return (
        xong('Sổ đã có từ năm ' + fy + ' nên số dư đầu năm ' + y + ' lấy từ cuối năm trước.') +
        tiep('tien', 'Tiếp: tiền mặt', '<button class="btn" data-a="go" data-id="dm_dk">Xem số dư đầu năm ' + fy + '</button>')
      );
    if (KT.dk.du() && !o.bo.moi && !st().dkSua) return KT.ui.dkTom(y, dtTruoc(y));
    const u = (st().dk = st().dk || {}),
      val = x =>
        u[x.k] != null
          ? u[x.k]
          : x.da
            ? Math.abs(x.da)
            : x.chac || (x.k === '4111' && r.rows.some(q => q.chac && q.de) && !o.bo.moi && !S().opening.length)
              ? x.de
              : 0;
    const v = r.rows.map(x => [x, val(x)]),
      con = v.reduce((s, [x, a]) => s + (x.co === 'N' ? 1 : -1) * num(a), 0),
      dong = ([x, a]) =>
        '<tr><td><label for="dk_' +
        E(x.k) +
        '"><b>' +
        E(x.t) +
        '</b></label><div class="muted small">' +
        E(x.vi) +
        '</div></td><td class="r" style="width:210px">' +
        (x.ts
          ? F(Math.abs(x.da)) + '<div class="muted small">Đã khai theo mặt hàng</div>'
          : '<input id="dk_' +
            E(x.k) +
            '" class="num" inputmode="numeric" data-c="lsdk" data-k="' +
            E(x.k) +
            '" value="' +
            (a ? f(a) : '') +
            '" placeholder="0">' +
            (x.de && !a && !x.chac
              ? '<button class="lk" data-a="lsde" data-k="' + E(x.k) + '" data-v="' + x.de + '">Dùng ' + F(x.de) + '</button>'
              : '')) +
        '</td></tr>';
    const TS = v.filter(q => q[0].co === 'N'),
      NV = v.filter(q => q[0].co === 'C');
    return (
      '<label class="chk25"><input type="checkbox" data-c="lsmoi"' +
      (o.bo.moi ? ' checked' : '') +
      '> Công ty mới thành lập trong năm ' +
      y +
      ', chưa có gì từ trước</label>' +
      (o.bo.moi
        ? '<p class="muted">Không có số dư đầu kỳ. Tiền góp vốn ghi theo ngày góp thật.</p>' + tiep('tien', 'Tiếp: tiền mặt', '')
        : '<p class="tom25">Nhập số có vào ngày ' +
          D.fmt(D.addDays(y + '-01-01', -1)) +
          '. Có báo cáo tài chính năm trước thì chép từ đó. Ô nào không có thì để trống.</p><div class="hai25"><section class="card"><h2>Lúc đó công ty có</h2><table class="t"><tbody>' +
          TS.map(dong).join('') +
          '</tbody></table></section><section class="card"><h2>Lúc đó công ty nợ và vốn</h2><table class="t"><tbody>' +
          NV.map(dong).join('') +
          '<tr><td><b>Lợi nhuận các năm trước</b><div class="muted small">Phần mềm tự tính để hai bên bằng nhau' +
          (con > 1 && !num((v.find(q => q[0].k === '4111') || [0, 0])[1])
            ? '. <b class="neg">Chưa nhập vốn góp</b>, nên cả số này đang thành lợi nhuận'
            : con < -1
              ? '. Đang lỗ: kiểm tra vốn góp, tài sản đã nhập đủ chưa'
              : '') +
          '</div></td><td class="r"><b class="' +
          (con < 0 ? 'neg' : '') +
          '">' +
          F(con) +
          '</b></td></tr></tbody></table></section></div>' +
          dtTruoc(y) +
          '<div class="chan25"><button class="btn" data-a="go" data-id="dm_dk">Khai chi tiết: tài sản, vay, từng mặt hàng</button><button class="btn" data-a="go" data-id="dksoat">Soát, tìm khoản còn thiếu</button><span class="sp"></span><button class="btn pri" data-a="lsdkok">Ghi số dư đầu kỳ</button></div>')
    );
  };
  const dtTruoc = y =>
    KT.cheDo(y) === '152'
      ? ''
      : '<section class="card"><h2>Doanh thu cả năm ' +
        (y - 1) +
        '</h2><p class="muted">Dùng để chọn thuế suất TNDN: đến 3 tỷ là 15%, trên 3 đến 50 tỷ là 17%, chưa khai thì tạm tính 20%. Lấy ở báo cáo kết quả kinh doanh năm trước.</p><label class="f" style="max-width:240px"><input class="num" data-c="lsdt" aria-label="Doanh thu năm ' +
        (y - 1) +
        '" value="' +
        f(num(S().company.doanhThuNamTruoc)) +
        '" placeholder="Chưa khai"></label></section>';
  UI.chg.lsdt = el => {
    KT.snapshot();
    S().company.doanhThuNamTruoc = num(el.value);
    giuCho();
  };
  UI.chg.lsdk = el => {
    st().dk[el.dataset.k] = num(el.value);
    giuCho();
  };
  UI.act.lsde = el => {
    st().dk[el.dataset.k] = +el.dataset.v;
    giuCho();
  };
  UI.chg.lsmoi = el => {
    KT.snapshot();
    LS.dl().bo.moi = el.checked ? 1 : 0;
    luu();
  };
  UI.act.lsdkok = () => {
    const v = {};
    document.querySelectorAll('[data-c=lsdk]').forEach(x => {
      v[x.dataset.k] = num(x.value);
    });
    LS.ghiDauKy(v);
    st().dk = null;
    st().dkSua = 0;
    st().k = 'tien';
    UI.render();
    UI.toast('Đã ghi số dư đầu kỳ, hai bên đã cân.');
  };
  /* 4. tiền mặt */
  const chuaDen = () =>
    '<div class="notice">Chưa có số liệu để làm bước này. <button class="lk" data-a="lsb" data-k="dua">Đưa sổ phụ, hóa đơn vào trước</button></div>';
  BUOC.tien = y => {
    if (!S().journal.some(l => !l.tag)) return chuaDen();
    const T = LS.tienMat().filter(x => !x.tl),
      q = LS.quy(),
      u = (st().tm = st().tm || {}),
      tr = T.filter(x => x.dir === 'in'),
      th = T.filter(x => x.dir === 'out'),
      v = x => u[x.key] || x.goi,
      O = d =>
        d === 'in'
          ? [
              ['no', 'Chưa trả, còn nợ'],
              ['tm', 'Đã trả tiền mặt'],
              ['ho', 'Chủ sở hữu trả hộ'],
            ]
          : [
              ['no', 'Khách còn nợ'],
              ['tm', 'Đã thu tiền mặt'],
            ];
    const bang = (t, l, d) =>
      l.length
        ? '<section class="card"><h2>' +
          t +
          '</h2><table class="t"><tbody>' +
          l
            .map(
              x =>
                '<tr><td class="nw">' +
                D.fmt(x.ng) +
                '</td><td>HĐ ' +
                E(x.hd) +
                ' ' +
                E(x.ten) +
                (x.lon && v(x) === 'tm'
                  ? '<div class="neg small">Từ ' +
                    F(LS.nguong()) +
                    ' trở lên mà trả tiền mặt thì không được khấu trừ GTGT và không tính vào chi phí được trừ</div>'
                  : '') +
                '</td><td class="r nw">' +
                F(x.con) +
                (x.con < x.tt ? '<div class="muted small">của ' + F(x.tt) + '</div>' : '') +
                '</td><td style="width:210px"><select data-c="lstm" data-k="' +
                E(x.key) +
                '" aria-label="Cách trả hóa đơn ' +
                E(x.hd) +
                '">' +
                chon(O(d), v(x)) +
                '</select></td></tr>',
            )
            .join('') +
          '</tbody></table>' +
          (l.length > 4
            ? '<div class="row">' +
              O(d)
                .map(
                  o =>
                    '<button class="btn sm" data-a="lstmall" data-d="' +
                    d +
                    '" data-v="' +
                    o[0] +
                    '">Tất cả: ' +
                    E(o[1].toLowerCase()) +
                    '</button>',
                )
                .join('') +
              '</div>'
            : '') +
          '</section>'
        : '';
    return T.length
      ? '<p class="tom25"><b>' +
          T.length +
          '</b> hóa đơn không thấy tiền ở sổ phụ. Chọn đúng việc đã xảy ra, phần mềm ghi phiếu thu, phiếu chi theo lựa chọn này.</p>' +
          bang('Hóa đơn mua: đã trả bằng cách nào?', tr, 'in') +
          bang('Hóa đơn bán: đã thu tiền chưa?', th, 'out') +
          '<div class="chan25"><span class="sp"></span><button class="btn pri" data-a="lstmok">Ghi theo lựa chọn này</button></div>'
      : q.min < -0.5
        ? '<section class="card"><h2>Quỹ tiền mặt thiếu ' +
          F(-q.min) +
          '</h2><p>Từ ngày ' +
          D.fmt(q.dau) +
          ' quỹ chi nhiều hơn số tiền có, thấp nhất vào ' +
          D.fmt(q.at) +
          '. Sổ quỹ không được âm, nên phải có một nguồn tiền chưa ghi. Chọn nguồn đúng với thực tế:</p><div class="form"><label class="f">Số tiền<input id="lsbt" class="num" value="' +
          f(-q.min) +
          '"></label><label class="f">Ngày nhận<input id="lsbn" value="' +
          D.fmt(q.dau) +
          '"></label></div><div class="ds25">' +
          hang('Chủ sở hữu cho công ty mượn', 'Ghi nợ phải trả chủ sở hữu, cần giấy mượn tiền', null, 'data-a="lsbu" data-k="muon"') +
          hang('Chủ sở hữu góp thêm vốn', 'Tính vào vốn góp, không vượt vốn điều lệ đã đăng ký', null, 'data-a="lsbu" data-k="von"') +
          hang('Đã có sẵn trong két từ đầu kỳ', 'Cộng vào số dư đầu kỳ, cần biên bản kiểm quỹ', null, 'data-a="lsbu" data-k="dau"') +
          hang('Ghi nhầm: hóa đơn chưa trả hoặc người khác trả', 'Mở lại danh sách để chọn lại', null, 'data-a="lstmlai"') +
          '</div></section>'
        : xong('Quỹ tiền mặt không ngày nào bị âm. ' + (q.co ? 'Cuối kỳ còn ' + F(q.cuoi) + '.' : 'Không có thu chi tiền mặt.')) +
          tiep('giay', 'Tiếp: chứng từ bổ sung', '<button class="btn" data-a="lstmlai">Chọn lại cách trả hóa đơn</button>');
  };
  UI.chg.lstm = el => {
    st().tm[el.dataset.k] = el.value;
    giuCho();
  };
  UI.act.lstmall = el => {
    LS.tienMat().forEach(x => {
      if (x.dir === el.dataset.d) st().tm[x.key] = el.dataset.v;
    });
    giuCho();
  };
  UI.act.lstmok = () => {
    const c = {};
    document.querySelectorAll('[data-c=lstm]').forEach(x => {
      c[x.dataset.k] = x.value;
    });
    const r = LS.ghiTienMat(c);
    st().tm = null;
    UI.render();
    UI.toast(
      'Đã ghi ' + r.tm + ' phiếu tiền mặt' + (r.ho ? ', ' + r.ho + ' khoản trả hộ' : '') + (r.no ? ', ' + r.no + ' hóa đơn còn nợ' : ''),
    );
  };
  UI.act.lsbu = el => {
    const e = LS.buQuy(el.dataset.k, $('#lsbt').value, $('#lsbn').value);
    UI.render();
    UI.toast(e || 'Đã bù quỹ. Nhớ lập giấy tờ của khoản này.');
  };
  UI.act.lstmlai = () => {
    KT.snapshot();
    const o = LS.dl(),
      n = S().journal.length;
    S().journal = S().journal.filter(l => l.nth !== 'Trả hóa đơn');
    o.tm = {};
    KT.logAct('Bỏ các phiếu trả hóa đơn để chọn lại', n - S().journal.length, true);
    st().tm = null;
    luu();
  };
  /* 5. giấy tờ */
  BUOC.giay = y => {
    if (!S().journal.some(l => !l.tag)) return chuaDen();
    const [a, b] = D.yRange(y),
      G1 = LS.giayTo(a, b),
      bb = G1.filter(x => x.bb),
      kh = G1.filter(x => !x.bb),
      n = k => (UI.printVouchers ? KT.compute().vouchers.filter(v => v.date >= a && v.date <= b && UI.voucherKind(v) === k).length : 0),
      P = [
        ['thu', 'phiếu thu'],
        ['chi', 'phiếu chi'],
        ['nhap', 'phiếu nhập kho'],
        ['xuat', 'phiếu xuất kho'],
      ]
        .map(x => [x[0], x[1], n(x[0])])
        .filter(x => x[2]);
    const bang = l =>
      '<table class="t"><tbody>' +
      l
        .map(
          x =>
            '<tr><td>' +
            E(x.t) +
            '</td><td class="r nw">' +
            x.n +
            ' chứng từ</td><td class="r nw"><button class="btn sm" data-a="lsxemg" data-t="' +
            E(x.t) +
            '">Xem</button> <button class="btn sm" data-a="lsco" data-t="' +
            E(x.t) +
            '">Đã có đủ</button></td></tr>',
        )
        .join('') +
      '</tbody></table>';
    return (
      (P.length
        ? '<section class="card"><h2>Phần mềm lập sẵn, bạn in và ký</h2><p>' +
          P.map(x => x[2] + ' ' + x[1]).join(', ') +
          '.</p><div class="row"><button class="btn pri" data-a="lsinp">Xem và in các phiếu</button></div></section>'
        : '') +
      (bb.length ? '<section class="card"><h2>Giấy bắt buộc, bạn phải có</h2>' + bang(bb) + '</section>' : xong('Đủ giấy tờ bắt buộc.')) +
      (kh.length ? '<details class="card"><summary>' + kh.length + ' loại giấy nên có thêm</summary>' + bang(kh) + '</details>' : '') +
      '<p class="muted">Thiếu giấy vẫn làm tiếp được. Phần còn thiếu nằm ở Sổ theo dõi chứng từ.</p>' +
      tiep('trong', 'Tiếp: kết chuyển trong kỳ', '')
    );
  };
  UI.act.lsco = el => {
    const t = el.dataset.t,
      [a, b] = D.yRange(nam()),
      x = LS.giayTo(a, b).find(q => q.t === t);
    UI.ask('Xác nhận đang giữ đủ “' + E(t) + '” của ' + (x ? x.n : 0) + ' chứng từ?', 'Có đủ', () => {
      UI.closeModal();
      LS.danhDau(t, a, b);
      UI.render();
    });
  };
  UI.act.lsxemg = el => {
    const [a, b] = D.yRange(nam()),
      x = LS.giayTo(a, b).find(q => q.t === el.dataset.t);
    if (!x) return;
    const R = new Map(KT.rep.dangKy(a, b).rows.map(r => [r.id, r]));
    UI.modal(
      E(x.t),
      '<div class="tw" style="max-height:60vh"><table class="t"><tbody>' +
        x.ds
          .map(i => R.get(i))
          .filter(Boolean)
          .map(
            r =>
              '<tr><td class="nw">' +
              E(r.key) +
              '</td><td class="nw">' +
              D.fmt(r.date) +
              '</td><td>' +
              E(r.dg) +
              '</td><td class="r nw">' +
              F(r.tot) +
              '</td></tr>',
          )
          .join('') +
        '</tbody></table></div>',
      '<button class="btn" data-a="close">Đóng</button><button class="btn" data-a="go" data-id="ctu">Mở Sổ theo dõi chứng từ</button>',
      true,
    );
  };
  UI.act.lsinp = () => {
    const y = nam();
    UI.per = Object.assign(UI.per || {}, { k: 'year', y });
    const s = UI.printSel(),
      giu = Object.assign({}, s);
    Object.keys(s).forEach(k => delete s[k]);
    ['cthu', 'cchi', 'cnhap', 'cxuat'].forEach(k => {
      s[k] = true;
    });
    UI.act.pcgo();
    Object.keys(s).forEach(k => delete s[k]);
    Object.assign(s, giu);
  };
  /* 6. trong kỳ */
  BUOC.trong = y => {
    if (!S().journal.some(l => !l.tag)) return chuaDen();
    const T = LS.taiSan(),
      K = LS.kho(y),
      o = LS.dl(),
      g = st().gv || o.gv[y] || { k: '' },
      r = o.gv[y] ? LS.giaVon(y) : null,
      hh = K.find(k => k.t === '156'),
      nl = K.find(k => k.t === '152'),
      vt = K.some(k => k.vt),
      uoc = KT.uocList()
        .map(x => ({ m: x.m, a: x.a.filter(l => !/^632/.test(l.no)) }))
        .filter(x => x.a.length),
      ban = S().journal.some(l => /^511[12]?$/.test(l.co) || /^511/.test(l.co));
    const ro = (k, t, d) =>
        '<label class="ro25"><input type="radio" name="lsgv" data-c="lsgv" value="' +
        k +
        '"' +
        (g.k === k ? ' checked' : '') +
        '><span><b>' +
        t +
        '</b><br><span class="muted">' +
        d +
        '</span></span></label>',
      nh = (k, t, v) =>
        '<label class="f" style="max-width:260px">' +
        t +
        '<input class="num" data-c="lsgvs" data-k="' +
        k +
        '" value="' +
        (v ? f(v) : '') +
        '" placeholder="0"></label>';
    return (
      (T.length
        ? '<section class="card"><h2>Tài sản, đồ dùng dùng được bao lâu?</h2><p class="muted">Phần mềm chia đều giá mua vào chi phí từng tháng theo thời gian này.</p><table class="t"><tbody>' +
          T.map(
            x =>
              '<tr><td>' +
              E(x.dg) +
              '<div class="muted small">' +
              D.fmt(x.ng) +
              '</div></td><td class="r nw">' +
              F(x.st) +
              '</td><td class="nw" style="width:170px"><input class="num ts25" data-id="' +
              E(x.id) +
              '" value="' +
              x.thang +
              '" style="width:80px" aria-label="Số tháng sử dụng"> tháng</td></tr>',
          ).join('') +
          '</tbody></table><div class="row"><button class="btn pri" data-a="lsts">Lưu thời gian dùng</button></div></section>'
        : '') +
      (K.length && ban
        ? '<section class="card"><h2>Cuối năm ' +
          y +
          ' còn tồn bao nhiêu hàng?</h2><p class="muted">Cần biết để tính giá vốn. ' +
          K.map(k => (k.t === '156' ? 'Hàng hóa' : 'Nguyên liệu') + ': đầu kỳ ' + F(k.dau) + ', mua thêm ' + F(k.vao)).join('. ') +
          '.</p>' +
          (vt ? ro('hang', 'Theo từng mặt hàng đã nhập, xuất', 'Có mã hàng, số lượng. Giá vốn tính bình quân khi xuất') : '') +
          ro('ton', 'Còn tồn, tôi có số kiểm kê', 'Nhập giá trị hàng còn lại') +
          (g.k === 'ton'
            ? '<div class="form trong25">' +
              (hh ? nh('v156', 'Hàng hóa còn lại', g.v156) : '') +
              (nl ? nh('v152', 'Nguyên liệu còn lại', g.v152) : '') +
              '</div>'
            : '') +
          ro('het', 'Bán hết, không còn tồn', 'Toàn bộ hàng mua tính vào giá vốn') +
          ro('tyle', 'Chưa kiểm kê, tạm tính theo tỷ lệ lãi', 'Dùng tạm, phải sửa lại khi có số kiểm kê') +
          (g.k === 'tyle' ? '<div class="form trong25">' + nh('p', 'Lãi gộp trên doanh thu (%)', g.p) + '</div>' : '') +
          (r && r.loi ? '<div class="notice warn">' + E(r.loi) + '</div>' : '') +
          (r && r.lines.length
            ? '<p>Giá vốn đã ghi: <b>' + F(r.lines.reduce((s, l) => s + l.st, 0)) + '</b>, chia theo doanh thu từng tháng.</p>'
            : '') +
          '<div class="row"><button class="btn pri" data-a="lsgvok"' +
          (g.k ? '' : ' disabled') +
          '>' +
          (o.gv[y] ? 'Tính lại giá vốn' : 'Tính giá vốn') +
          '</button></div></section>'
        : '') +
      (uoc.length
        ? '<section class="card"><h2>' +
          uoc.reduce((s, x) => s + x.a.length, 0) +
          ' khoản đã thu, đã chi mà chưa có hóa đơn</h2><p>Nếu hàng đã giao hoặc dịch vụ đã xong thì vẫn phải ghi doanh thu, chi phí. Nếu là tiền ứng trước thì để nguyên.</p><div class="row"><button class="btn" data-a="lsuoc">Xem và quyết định</button></div></section>'
        : '') +
      (S().journal.some(l => !l.tag && /^334/.test(l.no)) && !S().employees.length
        ? '<section class="card"><h2>Có trả lương nhưng chưa có bảng lương</h2><p>Phần mềm sẽ tính số lương đã trả vào chi phí của tháng. Muốn có bảng lương, bảo hiểm, thuế TNCN thì khai nhân viên trước.</p><div class="row"><button class="btn" data-a="vm" data-m="r:dm_nv" data-v="luong">Khai nhân viên</button></div></section>'
        : '') +
      '<p class="muted">Khấu hao, phân bổ, lương và khấu trừ thuế GTGT từng tháng do phần mềm tự tính ở bước sau.</p>' +
      tiep('cuoi', 'Tiếp: kết chuyển cuối kỳ', '')
    );
  };
  UI.act.lsts = () => {
    const ds = [...document.querySelectorAll('.ts25')].map(x => ({ id: x.dataset.id, thang: +x.value }));
    LS.ghiTaiSan(ds);
    UI.render();
    UI.toast('Đã lưu ' + ds.length + ' tài sản, đồ dùng');
  };
  UI.chg.lsgv = el => {
    st().gv = Object.assign({}, LS.dl().gv[nam()], st().gv, { k: el.value });
    giuCho();
  };
  UI.chg.lsgvs = el => {
    st().gv = Object.assign({}, LS.dl().gv[nam()], st().gv, { [el.dataset.k]: num(el.value) });
  };
  UI.act.lsgvok = () => {
    const g = Object.assign({}, LS.dl().gv[nam()], st().gv);
    if (g.k === 'tyle' && !(num(g.p) > 0 && num(g.p) < 100)) {
      UI.toast('Nhập tỷ lệ lãi gộp từ 1 đến 99');
      return;
    }
    const r = LS.datGV(nam(), g);
    st().gv = null;
    UI.render();
    UI.toast(r.loi || (r.lines.length ? 'Đã ghi giá vốn ' + F(r.lines.reduce((s, l) => s + l.st, 0)) : 'Không có giá vốn cần ghi'));
  };
  UI.act.lsuoc = () => UI.uocAsk();
  /* 7. cuối kỳ */
  BUOC.cuoi = y => {
    if (!S().journal.some(l => !l.tag)) return chuaDen();
    const k = LS.tinhKC(y),
      L = KT.compute(),
      [a, b] = D.yRange(y),
      v = KT.rep.b02(a, b).cur,
      rc = KT.recon(L.last && L.last.slice(0, 4) === String(y) ? L.last : b, a),
      het = LS.thang(y).slice(-1)[0],
      thue = v[51] + v[52];
    const ts = KT.tax.rateTNDN(y);
    return (
      (KT.cheDo(y) !== '152' && ts.known === false && v[50] > 0
        ? '<div class="notice warn">Chưa khai doanh thu năm ' +
          (y - 1) +
          ' nên thuế TNDN tạm tính mức 20%, có thể cao hơn số phải nộp.</div>' +
          dtTruoc(y)
        : '') +
      (k.chua.length
        ? '<section class="card"><h2>' +
          k.chua.length +
          ' tháng chưa kết chuyển</h2><p>Bấm một lần, phần mềm chạy lần lượt từng tháng: lương, khấu hao, phân bổ, giá vốn, khấu trừ thuế GTGT, rồi chuyển doanh thu và chi phí để ra lãi lỗ' +
          (het && het.slice(5) === '12' ? ', cuối cùng là thuế TNDN' : '') +
          '. Sau này sửa số liệu, các bút toán này tự tính lại.</p><div class="row"><button class="btn pri" data-a="lskc">Kết chuyển ' +
          k.n +
          ' tháng</button></div></section>'
        : k.cho
          ? '<div class="notice">Doanh thu và chi phí của ' +
            k.cho.ten +
            ' sẽ kết chuyển vào ngày ' +
            D.fmt(k.cho.to) +
            '. Lãi lỗ bên dưới vẫn tính đủ.</div>'
          : xong('Đã kết chuyển đủ ' + k.n + ' tháng có phát sinh.')) +
      '<div class="sl24"><div><span>Doanh thu</span><b>' +
      F(v[10]) +
      '</b></div><div><span>Lãi trước thuế</span><b class="' +
      (v[50] < 0 ? 'neg' : '') +
      '">' +
      F(v[50]) +
      '</b></div><div><span>Thuế TNDN</span><b>' +
      F(thue) +
      '</b></div><div><span>Lãi sau thuế</span><b class="' +
      (v[60] < 0 ? 'neg' : '') +
      '">' +
      F(v[60]) +
      '</b></div></div>' +
      (!k.chua.length && k.n && !k.tndn && KT.cheDo(y) !== '152' && KT.tax.cit(y).v.C12 > 0
        ? '<section class="card"><h2>Tính thuế TNDN cả năm?</h2><p>Số liệu mới đến tháng ' +
          (het || '').slice(5) +
          '. Chỉ tính khi năm ' +
          y +
          ' không còn phát sinh nào nữa. Thuế ước tính ' +
          F(KT.tax.cit(y).v.C12) +
          '.</p><div class="row"><button class="btn" data-a="lstndn">Năm này đã đủ, tính thuế TNDN</button></div></section>'
        : '') +
      (k.chua.length
        ? ''
        : rc.bad.length
          ? '<section class="card"><h2>' +
            rc.bad.length +
            ' chỗ các sổ chưa khớp nhau</h2><ul>' +
            rc.bad
              .slice(0, 6)
              .map(c => '<li>' + E(c.name) + ': lệch ' + F(Math.abs(c.diff)) + '</li>')
              .join('') +
            '</ul><div class="row"><button class="btn" data-a="vm" data-m="r:doichieu" data-v="chot">Xem cách xử lý</button></div></section>'
          : xong('Các sổ và báo cáo khớp nhau: ' + rc.checks.length + ' phép đối chiếu.')) +
      (k.chua.length ? '' : loi()) +
      (k.chua.length
        ? ''
        : '<details class="card"><summary>Lãi lỗ từng tháng</summary><table class="t"><thead><tr><th>Tháng</th><th class="r">Doanh thu, thu nhập</th><th class="r">Chi phí</th><th class="r">Lãi, lỗ</th></tr></thead><tbody>' +
          k.rows
            .map(
              x =>
                '<tr><td>' +
                x.m.slice(5) +
                '/' +
                x.m.slice(0, 4) +
                '</td><td class="r">' +
                F(x.rev) +
                '</td><td class="r">' +
                F(x.cost) +
                '</td><td class="r">' +
                F(x.pl) +
                '</td></tr>',
            )
            .join('') +
          '</tbody></table></details>') +
      tiep('in', 'Tiếp: in bộ sổ', '')
    );
  };
  const loi = () => {
    const e = KT.compute().issues.filter(i => i.sev === 'err').length,
      w = KT.compute().issues.filter(i => i.sev === 'warn').length;
    return e + w
      ? '<section class="card"><h2>' +
          (e ? e + ' lỗi' : '') +
          (e && w ? ', ' : '') +
          (w ? w + ' chỗ cần xem' : '') +
          '</h2><div class="row"><button class="btn" data-a="vm" data-m="r:chk" data-v="chot">Xem và sửa</button></div></section>'
      : '';
  };
  UI.act.lskc = () => {
    if (KT.readOnly) return;
    const d = LS.ketChuyen();
    UI.render();
    UI.toast(d.length ? 'Đã ghi ' + d.reduce((s, x) => s + x.n, 0) + ' bút toán' : 'Không còn bút toán nào thiếu');
    if (KT.uocList().length) UI.uocAsk();
  };
  UI.act.lstndn = () => {
    const y = nam();
    KT.autoHold(() => {
      const r = A.citExpense(y);
      if (r.lines.length) A.apply(r.tag, r.lines);
      const c = A.ketChuyen(y + '-12');
      if (c.lines.length) A.apply(c.tag, c.lines);
    });
    UI.render();
    UI.toast('Đã ghi chi phí thuế TNDN năm ' + y);
  };
  /* 8. in */
  BUOC.in = y => {
    if (!S().journal.some(l => !l.tag)) return chuaDen();
    UI.per = Object.assign(UI.per || {}, { k: 'year', y });
    const C = UI.printCat(),
      ds = LS.boSo(y)
        .map(k => C.find(x => x.id === k))
        .filter(Boolean),
      c = S().company,
      t = [
        ['name', 'tên công ty'],
        ['address', 'địa chỉ'],
        ['mst', 'mã số thuế'],
        ['giamDoc', 'giám đốc'],
        ['nguoiLap', 'người lập'],
      ]
        .filter(x => !c[x[0]] || (x[0] === 'name' && /TNHH ABC$/.test(c.name)))
        .map(x => x[1]),
      chua = LS.buoc(y)
        .slice(0, 7)
        .filter(b => !b.xong && b.k !== 'giay'),
      rong = ds.filter(x => UI.printEmpty(x));
    return (
      (chua.length
        ? '<div class="notice warn">Còn bước chưa xong: ' +
          chua.map(b => '<button class="lk" data-a="lsb" data-k="' + b.k + '">' + E(b.t) + '</button>').join(', ') +
          '. In bây giờ số liệu có thể còn thay đổi.</div>'
        : '') +
      (t.length
        ? '<div class="notice warn">Trên sổ sẽ trống: ' +
          t.join(', ') +
          '. <button class="lk" data-a="vm" data-m="r:ht" data-v="bd">Điền thông tin công ty</button></div>'
        : '') +
      '<section class="card"><h2>Bộ sổ tối thiểu năm ' +
      y +
      ', theo ' +
      E(KT.CHEDO[KT.cheDo(y)].n) +
      '</h2><table class="t"><tbody>' +
      ds
        .map(
          x =>
            '<tr><td>' +
            E(x.name) +
            (x.mau ? '<div class="muted small">Mẫu ' + E(x.mau) + '</div>' : '') +
            '</td><td class="r nw">' +
            (rong.includes(x)
              ? '<span class="muted">Không có số liệu</span>'
              : '<button class="btn sm" data-a="pcview" data-k="' +
                x.id +
                '">Xem</button> <button class="btn sm" data-a="pcxls" data-k="' +
                x.id +
                '">Excel</button>') +
            '</td></tr>',
        )
        .join('') +
      '</tbody></table></section><div class="chan25"><button class="btn" data-a="vm" data-m="r:in" data-v="inso">Chọn thêm sổ khác</button><span class="sp"></span><button class="btn" data-a="lsin" data-k="x">Tải Excel cả bộ</button><button class="btn pri" data-a="lsin" data-k="p">Xem và in cả bộ</button></div>'
    );
  };
  UI.act.lsin = el => {
    const s = UI.printSel(),
      giu = Object.assign({}, s);
    Object.keys(s).forEach(k => delete s[k]);
    LS.boSo(nam()).forEach(k => {
      s[k] = true;
    });
    el.dataset.k === 'x' ? UI.act.pcxlsall() : UI.act.pcgo();
    Object.keys(s).forEach(k => delete s[k]);
    Object.assign(s, giu);
  };
  const HOI = {
    dua: 'Đưa sổ phụ và hóa đơn vào',
    ghep: 'Ghép khoản trùng rồi ghi sổ',
    dauky: 'Đầu kỳ công ty có gì?',
    tien: 'Tiền mặt',
    giay: 'Chứng từ bổ sung',
    trong: 'Kết chuyển trong kỳ',
    cuoi: 'Kết chuyển cuối kỳ',
    in: 'In bộ sổ',
  };
  UI.route('lamso', 'Làm sổ từ sổ phụ, hóa đơn', 'Nhập liệu', false, () => {
    const y = nam(),
      B = LS.buoc(y),
      k = BUOC[st().k] ? st().k : (st().k = 'dua'),
      ys = [
        ...new Set(
          S()
            .journal.concat(LS.dl().inv, LS.dl().bank)
            .map(l => +(D.parse(l.ng) || '').slice(0, 4))
            .filter(Boolean)
            .concat(y),
        ),
      ].sort();
    return (
      '<div class="ph"><div><h1>' +
      E(HOI[k]) +
      '</h1></div><span class="sp"></span>' +
      (ys.length > 1
        ? '<label class="row small">Năm <select data-c="lsnam">' +
          chon(
            ys.map(x => [x, x]),
            y,
          ) +
          '</select></label>'
        : '') +
      '</div><nav class="b25" aria-label="Các bước làm sổ">' +
      B.map(
        (b, j) =>
          '<button data-a="lsb" data-k="' +
          b.k +
          '" class="' +
          (b.k === k ? 'on' : '') +
          (b.xong ? ' x' : '') +
          '"' +
          (b.k === k ? ' aria-current="step"' : '') +
          ' title="' +
          E(b.xong ? 'Đã xong' : b.viec) +
          '"><i>' +
          (b.xong ? '✓' : j + 1) +
          '</i><span>' +
          E(b.t.replace('Đưa sổ phụ và hóa đơn vào', 'Đưa dữ liệu vào').replace(' và ghi sổ', '')) +
          '</span></button>',
      ).join('') +
      '</nav><div class="lam25">' +
      BUOC[k](y) +
      '</div>'
    );
  });
  UI.routes.lamso.show = () => false;
  UI.chg.lsnam = el => {
    UI.sub.lsY = +el.value;
    UI.per = Object.assign(UI.per || {}, { k: 'year', y: +el.value });
    st().dk = st().tm = st().gv = null;
    UI.render();
  };
  {
    const r = UI.routes.huongdan,
      f0 = r.fn;
    r.fn = function () {
      const h = f0.apply(this, arguments),
        t =
          '<div class="card"><h2>Chỉ có sổ phụ và hóa đơn VAT thì làm thế nào?</h2><ol><li>Mở <b>Làm sổ từ sổ phụ, hóa đơn</b>, đưa sao kê ngân hàng và bảng kê hóa đơn tải từ trang thuế vào.</li><li>Trả lời các khoản phần mềm chưa chắc: có phải cùng một khoản không, tiền này là gì, mua để làm gì.</li><li>Khai số dư đầu kỳ, cách trả từng hóa đơn không thấy ở ngân hàng, nguồn bù khi quỹ tiền mặt thiếu.</li><li>In phiếu còn thiếu, nhập hàng tồn cuối kỳ, bấm Kết chuyển, rồi in bộ sổ.</li></ol><p class="muted">Dừng ở bước nào cũng được, mở lại phần mềm chỉ đúng bước đang dở. Phần mềm chỉ ghi việc bạn xác nhận là có thật.</p><button class="btn pri" data-a="vc" data-v="lamso">Bắt đầu làm sổ</button></div>',
        i = h.indexOf('<div class="card');
      return i < 0 ? h + t : h.slice(0, i) + t + h.slice(i);
    };
  }
  /* đang làm từng bước thì bước Tiền mặt, Đầu kỳ sẽ hỏi: không báo chen ngang */
  UI.toast.boc((tiep, m) => {
    if (UI.at === 'lamso' && /^Cảnh báo: /.test(String(m))) return;
    return tiep();
  });
})(window);
