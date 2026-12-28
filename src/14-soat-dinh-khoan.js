// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== SOÁT ĐỊNH KHOẢN: định khoản bất thường · thiếu bút toán đi kèm · xung đột với bút toán tự động =====
   KT.audit() trả về danh sách {sev, code, group, msg, fix, id, ct, date, go}. Chỉ đọc dữ liệu, không sửa.
   Các quy tắc là gợi ý nghiệp vụ theo hệ thống tài khoản; cảnh báo không có nghĩa là chắc chắn sai. */
(function (G) {
  'use strict';
  const KT = G.KT,
    D = KT.d,
    A = KT.auto,
    f = KT.f;
  const ym = l => (/^\d{4}-\d{2}/.test(l.ng || '') ? l.ng.slice(0, 7) : '');
  const has = (t, ...p) => p.some(x => String(t || '').startsWith(x));
  const man = l => !l.tag; // dòng nhập tay (không phải bút toán tự sinh)
  const mlab = m => m.slice(5) + '/' + m.slice(0, 4);

  /* cặp tài khoản đáng ngờ: [Nợ bắt đầu bằng, Có bắt đầu bằng, mã, mức, vấn đề, cách sửa] */
  const SUSP = [
    [
      ['211', '213'],
      ['511', '515', '711'],
      'D05',
      'warn',
      'Tài sản cố định ghi đối ứng với doanh thu.',
      'Mua TSCĐ ghi Nợ 211/213, Có 111/112/331. Bán TSCĐ thì ghi Nợ 811 (giá trị còn lại) và Có 211, thu nhập ghi Có 711.',
    ],
    [
      ['152', '153', '155', '156'],
      ['511', '515', '711'],
      'D06',
      'warn',
      'Nhập kho nhưng đối ứng với doanh thu.',
      'Nhập kho ghi Nợ 152/156, Có 111/112/331. Doanh thu chỉ ghi khi bán hàng (Nợ 131/111, Có 511).',
    ],
    [
      ['111', '112'],
      ['334'],
      'D07',
      'warn',
      'Thu tiền nhưng đối ứng Có 334 (phải trả người lao động).',
      'Trả lương ghi Nợ 334, Có 111/112. Người lao động hoàn ứng hoặc trả lại tiền ghi Có 141/138, không ghi Có 334.',
    ],
    [
      ['133'],
      ['511', '515', '711'],
      'D08',
      'warn',
      'Thuế GTGT đầu vào (133) đối ứng với doanh thu.',
      'Thuế đầu vào ghi Nợ 133, Có 111/112/331. Thuế đầu ra ghi Có 3331.',
    ],
    [
      ['621', '622', '627', '641', '642'],
      ['511', '515', '711'],
      'D09',
      'warn',
      'Chi phí đối ứng trực tiếp với doanh thu.',
      'Chi phí ghi Nợ 6xx, Có 111/112/331/334/152. Doanh thu ghi riêng Nợ 131/111, Có 511.',
    ],
    [
      ['214'],
      ['111', '112'],
      'D12',
      'warn',
      'Hao mòn TSCĐ (214) ghi giảm đối ứng với tiền.',
      'Hao mòn chỉ ghi Có 214 khi trích khấu hao (Nợ 6xx) và ghi Nợ 214 khi thanh lý (Có 211/213).',
    ],
    [
      ['334'],
      ['511', '515', '711'],
      'D14',
      'warn',
      'Phải trả người lao động đối ứng với doanh thu.',
      'Trả lương ghi Nợ 334, Có 111/112. Doanh thu ghi Có 511 đối ứng tiền hoặc 131.',
    ],
    [
      ['331'],
      ['511', '515', '711'],
      'D15',
      'warn',
      'Trả nợ người bán đối ứng với doanh thu.',
      'Trả nợ người bán ghi Nợ 331, Có 111/112. Nếu là bù trừ công nợ với khách hàng thì ghi Nợ 331 / Có 131.',
    ],
    [
      ['4111', '411'],
      ['111', '112'],
      'D13',
      'info',
      'Rút vốn góp bằng tiền.',
      'Chỉ ghi khi có quyết định giảm vốn hoặc hoàn vốn cho thành viên; nếu là chi tiền thông thường thì xem lại TK Nợ.',
    ],
    [
      ['3331'],
      ['6'],
      'D10',
      'info',
      'Có chi phí đối ứng với thuế GTGT phải nộp.',
      'Thuế không được khấu trừ đưa vào chi phí ghi Nợ 6xx, Có 133 (không phải Có 3331).',
    ],
  ];

  /* Cặp tài khoản chỉ dùng cho một nghiệp vụ riêng (đã chọn đúng tài khoản đó thì không so với cách ghi thông thường):
     trả lại, giảm giá, chiết khấu; hàng đi đường, gửi bán; thừa thiếu; ký quỹ; nhận trước; dự phòng; quỹ; đầu tư; nộp thuế thay */
  const RIENG = /^(121|128|1381|151|157|22[1289]|241|244|3338|3339|3381|3387|344|352|353|356|414|418|419|521)/,
    TRA_LAI = /tra lai|giam gia|chiet khau/;
  KT.capRieng = l => {
    const no = String(l.no || ''),
      co = String(l.co || ''),
      dg = KT.imp.norm(l.dg || '');
    if (RIENG.test(no) || RIENG.test(co)) return true;
    if (/^(6|154)/.test(no) && /^334/.test(co)) return true; // tiền công, tiền thuê cá nhân
    // bán chính thứ mà công ty khác mua về làm chi phí (phần mềm, quảng cáo, vận chuyển): chỉ nghi khi diễn giải nói rõ là chi
    if (/^(11|131)/.test(no) && /^511/.test(co)) return !/^(chi|tra|thanh toan|mua|nop|phi|luong|tien (dien|nuoc|thue|cong))\b/.test(dg);
    if (/^(331|11)/.test(no) && /^(15[2-6]|133|632|515|711)/.test(co)) return TRA_LAI.test(dg);
    return /^15[2-6]/.test(no) && /^(632|711)/.test(co) && /thua|kiem ke|den bu|giao bu/.test(dg);
  };

  /* các phần khác góp phần soát của mình vào KT.soat; mỗi phần nhận danh sách đang có, thêm vào hoặc trả danh sách đã lọc. Kết quả nhớ tới khi dữ liệu đổi */
  KT.soat = [];
  KT.audit = KT.nho(() =>
    KT.soat.reduce((out, f) => {
      try {
        return f(out) || out;
      } catch (e) {
        console.error(e);
        return out;
      }
    }, soatDinhKhoan()),
  );
  const soatDinhKhoan = () => {
    const S = KT.S,
      J = S.journal,
      out = [],
      daNhac = new Map(),
      nhacKC = new Set();
    const add = (sev, code, group, msg, fix, l, go) =>
      out.push({ sev, code, group, msg, fix, id: l ? l.id : '', ct: l ? l.ct : '', date: l ? l.ng : '', go: go || '' });
    const lines = J.filter(l => l.no && l.co && (KT.num(l.st) !== 0 || l.vt)); // dòng giá vốn không có st: phần mềm tự tính theo kho
    const mo = l => (l.st ? f(l.st) : 'tự tính');

    /* ---------- 1. ĐỊNH KHOẢN BẤT THƯỜNG ---------- */
    lines.filter(man).forEach(l => {
      const no = String(l.no),
        co = String(l.co);
      if (
        has(no, '5', '7') &&
        !has(no, '521') &&
        !has(co, '911', '521', '5', '7') &&
        !(has(co, '3331') && !KT.tax.khauTru(D.parse(l.ng) || ''))
      )
        add(
          'warn',
          'D01',
          'Định khoản',
          'Doanh thu (TK ' + no + ') ghi bên Nợ, đối ứng ' + co + ' với số tiền ' + mo(l) + '.',
          'Giảm doanh thu, hàng bán trả lại, chiết khấu thương mại ghi Nợ 521, Có 111/112/131. Chỉ kết chuyển cuối kỳ mới ghi Nợ 511, Có 911 (để phần mềm sinh ở mục Bút toán tự động).',
          l,
        );
      if (has(co, '6', '8') && !has(no, '911') && !(/^62[1237]/.test(co) && has(no, '154', '632')))
        add(
          'info',
          'D02',
          'Định khoản',
          'Chi phí (TK ' + co + ') ghi bên Có, đối ứng ' + no + ' với số tiền ' + mo(l) + '.',
          'Nếu là hoàn nhập, giảm chi phí do trả lại hàng, được giảm giá thì giữ nguyên và ghi rõ trong diễn giải. Nếu là nhập nhầm bên thì đổi Nợ, Có cho đúng.',
          l,
        );
      if (has(no, '632') && has(co, '111', '112', '331', '141') && !l.vt)
        add(
          'warn',
          'D17',
          'Định khoản',
          'Giá vốn 632 ghi thẳng đối ứng ' + co + ', số tiền ' + mo(l) + '.',
          'Giá vốn thường ghi Có 155/156 (xuất kho) hoặc Có 154 (dịch vụ). Mua hàng, dịch vụ thì ghi Nợ 156/152/154 hoặc chi phí 6xx.',
          l,
        );
      if (has(no, '632') && has(co, '111', '112', '331', '141') && l.vt)
        add(
          'warn',
          'D04',
          'Định khoản',
          'Mua hàng mã ' + l.vt + ' ghi thẳng vào giá vốn 632 (Có ' + co + ').',
          'Hàng mua về nhập kho ghi Nợ 156 (hoặc 152, 153), Có 111/112/331. Khi bán, ghi giá vốn Nợ 632, Có 156 theo mẫu Xuất bán hoặc Nhập nhanh hóa đơn.',
          l,
        );
      if (has(no, '2') && has(co, '2') && no !== co && has(no, '214') && has(co, '211', '213'))
        add(
          'info',
          'D11',
          'Định khoản',
          'Ghi Nợ hao mòn 214, Có tài sản 211/213.',
          'Giảm tài sản do thanh lý ghi Nợ 214 (hao mòn), Nợ 811 (còn lại), Có 211 (nguyên giá). Kiểm tra đã đủ ba dòng chưa.',
          l,
        );
      SUSP.forEach(([ns, cs, code, sev, msg, fix]) => {
        if (has(no, ...ns) && has(co, ...cs) && !KT.capRieng(l))
          add(sev, code, 'Định khoản', msg + ' Nợ ' + no + ' / Có ' + co + ', số tiền ' + mo(l) + '.', fix, l);
      });
    });

    /* ---------- 1a. CẶP TÀI KHOẢN KHÔNG CÓ NGHIỆP VỤ THÔNG THƯỜNG (theo nhóm tài khoản) ---------- */
    {
      const CL = a => {
        a = String(a || '');
        return /^11/.test(a)
          ? 'TIEN'
          : /^15/.test(a)
            ? 'KHO'
            : /^214/.test(a)
              ? 'HM'
              : /^(211|212|213|215|217)/.test(a)
                ? 'TSCD'
                : /^22[128]/.test(a)
                  ? 'DTDH'
                  : /^241/.test(a)
                    ? 'XDCB'
                    : /^242/.test(a)
                      ? 'CPTT'
                      : /^41/.test(a)
                        ? 'VON'
                        : /^42/.test(a)
                          ? 'LN'
                          : /^911/.test(a)
                            ? 'KQ'
                            : /^521/.test(a)
                              ? 'GT'
                              : /^(5|7)/.test(a)
                                ? 'DT'
                                : /^(6|8)/.test(a)
                                  ? 'CP'
                                  : '';
      };
      const NM = {
        TIEN: 'tiền',
        KHO: 'hàng tồn kho',
        HM: 'hao mòn TSCĐ',
        TSCD: 'tài sản dài hạn (TSCĐ, tài sản sinh học, BĐS đầu tư)',
        DTDH: 'đầu tư dài hạn',
        XDCB: 'xây dựng dở dang',
        CPTT: 'chi phí trả trước',
        VON: 'vốn chủ sở hữu',
        LN: 'lợi nhuận chưa phân phối',
        KQ: 'xác định kết quả',
        DT: 'doanh thu, thu nhập',
        CP: 'chi phí',
      };
      const BAD = {
        KHO: ['TSCD', 'HM', 'DTDH', 'LN', 'KQ', 'CPTT', 'XDCB'],
        TSCD: ['CP', 'LN', 'KQ', 'TIEN', 'DT'],
        TIEN: ['TSCD', 'HM', 'KHO', 'KQ', 'LN', 'XDCB', 'CPTT'],
        CP: ['TSCD', 'VON', 'LN', 'DTDH', 'XDCB'],
        XDCB: ['DT', 'CP', 'KQ', 'LN', 'HM'],
        HM: ['KHO', 'DT', 'CP', 'CPTT', 'XDCB'],
        VON: ['KHO', 'TSCD', 'CP', 'DT', 'HM'],
        DTDH: ['KHO', 'CP', 'DT', 'HM'],
        CPTT: ['DT', 'HM', 'KQ', 'TSCD'],
        DT: ['KHO', 'TSCD', 'HM', 'CPTT'],
      };
      const seen = new Set(out.filter(x => /^D/.test(x.code)).map(x => x.id));
      lines.filter(man).forEach(l => {
        if (seen.has(l.id)) return;
        const a = CL(l.no),
          b = CL(l.co);
        if (a && b && (BAD[a] || []).includes(b) && !(b === 'TIEN' && /^21[13]/.test(l.no)))
          add(
            'warn',
            'D18',
            'Định khoản',
            'Cặp tài khoản bất thường: Nợ ' +
              l.no +
              ' (' +
              NM[a] +
              ') / Có ' +
              l.co +
              ' (' +
              NM[b] +
              '), số tiền ' +
              mo(l) +
              '. Không có nghiệp vụ thông thường nào ghi như vậy.',
            'Kiểm tra lại chứng từ: thường là gõ nhầm số tài khoản (vd 153 ↔ 331, 215 ↔ 112).',
            l,
          );
      });
      // thuế suất không hợp lệ
      lines.filter(man).forEach(l => {
        const t = l.thue == null ? '' : String(l.thue).replace('%', '').trim().toUpperCase();
        if (!t) return;
        if (!['0', '5', '8', '10', 'KCT', 'KKKNT', 'KKK', 'KHAC', 'KHD'].includes(t))
          add(
            'warn',
            'D26',
            'Định khoản',
            'Thuế suất “' + l.thue + '” không hợp lệ (chỉ có 0%, 5%, 8%, 10%, KCT, KKKNT, khác).',
            'Chọn lại thuế suất đúng; dòng thuế sẽ tự tính lại.',
            l,
          );
      });
    }
    /* ---------- 1b. ĐỊNH KHOẢN KHÁC NGHIỆP VỤ / THÓI QUEN, SỐ TIỀN KHÔNG PHÙ HỢP (dòng nhập tay) ---------- */
    {
      const GRP = a => {
        a = String(a || '');
        return /^11[123]/.test(a)
          ? 'tien'
          : /^21[1-3]/.test(a)
            ? 'ts'
            : /^15[1-8]/.test(a)
              ? 'kho'
              : /^(621|622|623|627|641|642|154|241|242)/.test(a)
                ? 'cp'
                : /^(511|515|711)/.test(a)
                  ? 'dt'
                  : /^(331|131|138|338|141|334)/.test(a)
                    ? a.slice(0, 3)
                    : a.slice(0, 3);
      };
      const sx = a => /^(154|62[1237])/.test(a); // Thông tư 133 ghi thẳng 154, không có 621, 622, 627
      const same = (a, b) =>
        (GRP(a) === GRP(b) || (la133 && sx(a) && sx(b))) &&
        !(GRP(a) === 'tien' && String(a).slice(0, 3) !== String(b).slice(0, 3) && /^11/.test(a) && /^11/.test(b) && cashPair);
      let cashPair = false,
        la133 = false;
      const ck = KT._dchk && KT._dchk.v === KT.version ? KT._dchk : (KT._dchk = { v: KT.version, m: new Map() });
      const ms = lines.filter(man);
      // định khoản khác nghiệp vụ theo diễn giải / khác cách bạn thường ghi
      const flagged = new Set(out.filter(x => /^D/.test(x.code)).map(x => x.id));
      ms.forEach(l => {
        const t = KT.imp.norm(l.dg || '');
        if (/(tra|chi|thanh toan) (tien )?luong/.test(t) && /^(6|154|241|242|627|622)/.test(l.no) && /^11/.test(l.co)) {
          add(
            'warn',
            'D22',
            'Định khoản',
            'Trả lương ghi thẳng Nợ ' + l.no + ' / Có ' + l.co + ' (' + f(l.st) + '), không qua TK 334 phải trả người lao động.',
            'Ghi nhận lương: Nợ ' +
              l.no +
              ' / Có 334; khi trả: Nợ 334 / Có ' +
              l.co +
              '. Cần để lên sổ lương, quyết toán thuế TNCN và BHXH.',
            l,
          );
          flagged.add(l.id);
        }
      });
      if (KT.sugAcc)
        ms.forEach(l => {
          if (
            String(l.dg || '').trim().length < 6 ||
            l.no === l.co ||
            /^133/.test(l.no) ||
            /^3331/.test(l.co) ||
            (/^33[1458]/.test(l.no) && /^333/.test(l.co)) ||
            (/^811/.test(l.no) && /(^| )(cham (dong|nop)|phat)( |$)/.test(KT.imp.norm(l.dg || ''))) || // tách từ một lần nộp thuế, bảo hiểm
            (l.src || l).tp ||
            (KT.sodoHop && KT.sodoHop(l))
          )
            return;
          let s = ck.m.get(l.id + '|' + l.no + '|' + l.co + '|' + l.dg);
          if (s === undefined) {
            s = KT.sugAcc(Object.assign({}, l, { no: '', co: '' }), { self: l }) || null;
            ck.m.set(l.id + '|' + l.no + '|' + l.co + '|' + l.dg, s);
          }
          if (!s || s.skip || !s.no || !s.co) return;
          const all = s.all || [s].concat(s.alts || []);
          const lead = all.find(x => (x.src === 'hx' && x.n >= 2) || x.src === 'rule' || x.src === 'lib');
          if (!lead) return;
          s = lead;
          if (/^(chi|tra|thanh toan|mua|nop)\b/.test(KT.imp.norm(l.dg || '')) && /^(51|52|71)/.test(s.co)) return; // diễn giải bắt đầu bằng chi/trả/mua: không phải doanh thu
          cashPair = /^11/.test(l.no) && /^11/.test(l.co);
          la133 = KT.cheDo(+String(l.date || l.ng).slice(0, 4)) === '133';
          if (all.some(x => same(x.no, l.no) && same(x.co, l.co))) return;
          // thanh toán/thu nợ và mua bán chịu là cách ghi hợp lệ của cùng nghiệp vụ (chi phí, doanh thu được ghi nhận theo hóa đơn hoặc bút toán tự động)
          if (
            (/^331/.test(l.no) && /^11/.test(l.co) && all.some(x => same(x.co, l.co))) ||
            (/^11/.test(l.no) && /^131/.test(l.co) && all.some(x => same(x.no, l.no))) ||
            (/^131/.test(l.no) && /^(51|71)/.test(l.co) && all.some(x => same(x.co, l.co))) ||
            (/^(15|2|6)/.test(l.no) && /^(331|141)/.test(l.co) && all.some(x => same(x.no, l.no)))
          )
            return;
          if (all.some(x => same(x.no, l.co) && same(x.co, l.no)) && !KT.capRieng(l)) {
            add(
              'err',
              'D20',
              'Định khoản',
              'Có thể ghi ngược chiều: “' +
                String(l.dg).slice(0, 60) +
                '” ghi Nợ ' +
                l.no +
                ' / Có ' +
                l.co +
                ', theo nghiệp vụ phải là Nợ ' +
                s.no +
                ' / Có ' +
                s.co +
                '.',
              'Đảo Nợ/Có nếu đúng là ghi ngược.',
              l,
            );
            return;
          }
          if (
            !flagged.has(l.id) &&
            !(s.src !== 'hx' && KT.capRieng(l)) &&
            !(/^11/.test(l.no) && !/^11/.test(l.co) && /^11/.test(s.co) && !/^11/.test(s.no)) &&
            !(/^11/.test(l.co) && !/^11/.test(l.no) && /^11/.test(s.no) && !/^11/.test(s.co))
          ) {
            add(
              'warn',
              'D21',
              'Định khoản',
              '“' +
                String(l.dg).slice(0, 60) +
                '” ghi Nợ ' +
                l.no +
                ' / Có ' +
                l.co +
                ' nhưng ' +
                (s.src === 'hx'
                  ? 'các lần trước bạn ghi'
                  : s.src === 'lib'
                    ? 'theo sơ đồ hạch toán thường ghi'
                    : 'theo nghiệp vụ thường ghi') +
                ' Nợ ' +
                s.no +
                ' / Có ' +
                s.co +
                ' (' +
                s.why +
                ').',
              'Sửa theo đề xuất nếu nhập nhầm; nếu đúng là trường hợp đặc biệt thì tick ✓ đã kiểm tra.',
              l,
            );
            Object.assign(out[out.length - 1], { sgNo: s.no, sgCo: s.co, sgWhy: s.why });
          }
        });
      // số tiền âm, số lẻ, số lượng × đơn giá ≠ số tiền
      ms.forEach(l => {
        const st = KT.num(l.st),
          sl = KT.num(l.sl),
          g = KT.num(l.gia);
        if (st < 0)
          add(
            'warn',
            'D24',
            'Định khoản',
            'Số tiền âm ' + f(st) + ' (Nợ ' + l.no + ' / Có ' + l.co + ').',
            'Ghi số dương và đảo Nợ/Có; số âm làm sai sổ chi tiết và báo cáo.',
            l,
          );
        else if (st && Math.abs(st - Math.round(st)) > 0.001)
          add('info', 'D24', 'Định khoản', 'Số tiền có số lẻ thập phân ' + st + ' (VND không có số lẻ).', 'Làm tròn về đồng.', l);
        if (st > 0 && sl > 0 && g > 0 && Math.abs(sl * g - st) > Math.max(2, st * 0.005))
          add(
            'warn',
            'D25',
            'Định khoản',
            'Số lượng × đơn giá = ' + f(KT.rnd(sl * g)) + ' khác số tiền ' + f(st) + '.',
            'Sửa số tiền hoặc đơn giá cho khớp.',
            l,
          );
      });
      // số tiền khác thường so với các lần ghi cùng loại (cùng cặp TK, diễn giải gần giống)
      const SW = new Set(['thanh', 'toan', 'tien', 'chi', 'tra', 'thu', 'ngay', 'thang', 'nam', 'cho', 'so', 'hd', 'ct', 'mua', 'ban']);
      const key = l =>
        l.no +
        '/' +
        l.co +
        '|' +
        KT.imp
          .norm(l.dg || '')
          .replace(/\d+/g, ' ')
          .split(/[^a-z]+/)
          .filter(x => x.length > 1 && !SW.has(x))
          .slice(0, 4)
          .join(' ');
      const by = new Map();
      ms.forEach(l => {
        const v = KT.num(l.st);
        if (!(v > 0)) return;
        const k = key(l);
        const a = by.get(k) || [];
        a.push(l);
        by.set(k, a);
      });
      by.forEach(a => {
        if (a.length < 4) return;
        const vs = a.map(l => KT.num(l.st)).sort((x, y) => x - y),
          md = vs[Math.floor(vs.length / 2)];
        if (!(md > 0)) return;
        if (vs.filter(v => v >= md / 2 && v <= md * 2).length < vs.length * 0.7) return; // chỉ xét khoản lặp lại đều đặn (thuê, lương, phí…)
        a.forEach(l => {
          const v = KT.num(l.st),
            r = v / md,
            lr = Math.log10(r),
            p10 = Math.round(lr),
            typo = Math.abs(p10) >= 1 && Math.abs(lr - p10) < 0.12;
          if (!typo && r < 50 && r > 1 / 50) return;
          add(
            'warn',
            'D23',
            'Định khoản',
            'Số tiền ' +
              f(v) +
              ' khác thường so với ' +
              (a.length - 1) +
              ' lần ghi cùng loại (thường khoảng ' +
              f(md) +
              ')' +
              (typo ? ', có thể gõ ' + (p10 > 0 ? 'thừa' : 'thiếu') + ' ' + Math.abs(p10) + ' chữ số 0' : '') +
              '.',
            'Kiểm tra lại chứng từ gốc.',
            l,
          );
          Object.assign(out[out.length - 1], { md, p10: typo ? p10 : 0 });
        });
      });
    }

    /* ---------- 2. THIẾU BÚT TOÁN ĐI KÈM ---------- */
    // 2a. bán hàng có mã hàng nhưng thiếu giá vốn (so số lượng theo tháng, theo mã)
    const sold = {},
      cogs = {},
      itemTk = {};
    S.items.forEach(i => {
      itemTk[i.code] = String(i.tk || '156');
    });
    lines.forEach(l => {
      const m = ym(l);
      if (!m || !l.vt) return;
      const q = KT.num(l.sl);
      if (!q) return;
      const k = m + '|' + l.vt;
      if (has(l.co, '511') && has(l.no, '131', '111', '112')) sold[k] = (sold[k] || 0) + q;
      else if (has(l.no, '632') && has(l.co, '15')) cogs[k] = (cogs[k] || 0) + q;
    });
    Object.keys(sold).forEach(k => {
      const [m, vt] = k.split('|');
      if (!has(itemTk[vt] || '156', '155', '156')) return;
      const miss = sold[k] - (cogs[k] || 0);
      if (miss > 0.0001)
        add(
          'warn',
          'T01',
          'Thiếu bút toán',
          'Tháng ' + mlab(m) + ' bán ' + sold[k] + ' ' + vt + ' nhưng giá vốn mới ghi ' + (cogs[k] || 0) + ' (thiếu ' + miss + ').',
          'Ghi giá vốn Nợ 632, Có 155/156 cho phần thiếu, kèm mã hàng và số lượng. Cách nhanh: dùng Nhập nhanh hóa đơn bán hàng để phần mềm ghi doanh thu, thuế và giá vốn cùng lúc.',
          null,
          'ps',
        );
    });
    // 2b. chứng từ có thuế suất nhưng không có dòng thuế GTGT (kể cả thuế giảm theo hàng trả lại)
    const dongThue = l => [l.no, l.co].some(a => has(a, '133', '3331'));
    const byCt = {};
    lines.forEach(l => {
      if (l.ct) (byCt[l.ct] = byCt[l.ct] || []).push(l);
    });
    Object.keys(byCt).forEach(ct => {
      const g = byCt[ct];
      if (g.some(l => l.tag)) return;
      const rated = g.find(l => /^\d+(\.\d+)?$/.test(String(l.thue || '').trim()) && KT.num(l.thue) > 0 && !dongThue(l));
      if (rated && KT.tax.khauTru(D.parse(rated.ng) || '') && !g.some(dongThue))
        add(
          'warn',
          'T02',
          'Thiếu bút toán',
          'Chứng từ ' + ct + ' khai thuế suất ' + rated.thue + '% nhưng không có dòng thuế GTGT (Nợ 133 hoặc Có 3331).',
          'Hóa đơn mua: thêm dòng Nợ 133, Có 111/112/331. Hóa đơn bán: thêm dòng Nợ 131/111, Có 3331. Hoặc dùng Nhập nhanh để thuế tự tách.',
          rated,
        );
    });
    // 2c. bút toán tự động của từng tháng
    const mons = [...new Set(J.map(ym).filter(Boolean))].sort();
    const last = mons[mons.length - 1];
    mons.forEach(m => {
      const hasPay = S.payroll && S.payroll[m] && Object.keys((S.payroll[m] || {}).rows || {}).length;
      if (!J.some(l => !l.tag && ym(l) === m)) return; // tháng không có nghiệp vụ nhập tay: không nhắc sinh bút toán tự động
      const manM = (...cs) => J.some(l => !l.tag && ym(l) === m && has(l.co, ...cs));
      if (hasPay && !A.exists(A.tagOf('bl', m)) && !manM('334'))
        add(
          'warn',
          'T03',
          'Thiếu bút toán',
          'Tháng ' + mlab(m) + ' có bảng lương nhưng chưa có bút toán lương, bảo hiểm, thuế TNCN.',
          'Vào Bút toán tự động, chọn tháng ' + m.slice(5) + ', bấm Xem trước rồi Ghi sổ ở mục Lương, BHXH, thuế TNCN.',
          null,
          'tudong',
        );
      try {
        if (!manM('214') && A.depreciation(m).lines.length && !A.exists(A.tagOf('kh', m)))
          add(
            'warn',
            'T04',
            'Thiếu bút toán',
            'Tháng ' + mlab(m) + ' có TSCĐ phải khấu hao nhưng chưa ghi bút toán khấu hao.',
            'Vào Bút toán tự động, mục Khấu hao TSCĐ, bấm Xem trước rồi Ghi sổ.',
            null,
            'tudong',
          );
      } catch (e) {}
      try {
        if (!manM('242') && A.prepaid(m).lines.length && !A.exists(A.tagOf('pb', m)))
          add(
            'info',
            'T05',
            'Thiếu bút toán',
            'Tháng ' + mlab(m) + ' có chi phí trả trước cần phân bổ nhưng chưa ghi.',
            'Vào Bút toán tự động, mục Phân bổ chi phí chờ phân bổ.',
            null,
            'tudong',
          );
      } catch (e) {}
      try {
        const daCo = A.exists(A.tagOf('dc', m));
        A.accrue(m).lines.forEach(l => {
          if (l._u ? A.uocDuoc(m, l) && daCo : daCo) return;
          if (l._u) {
            const k = l.no + l.co + (l.dt || '');
            if (daNhac.get(k) === l.st) return;
            daNhac.set(k, l.st);
          }
          l._u
            ? add(
                'info',
                'W35',
                'Thiếu bút toán',
                'Tháng ' +
                  mlab(m) +
                  ': ' +
                  l.dg +
                  ' (' +
                  KT.f(l.st) +
                  '). Nếu hàng đã giao, dịch vụ đã xong thì phải lập hoặc nhận hóa đơn; nếu là ứng trước thì để ở 131, 331, chưa phải doanh thu, chi phí.',
                'Chỉ khi chắc chắn đã hoàn thành: vào Bút toán tự động, mục Ghi nhận chi phí còn thiếu, xem trước rồi ghi.',
                null,
                'tudong',
              )
            : add(
                'warn',
                'T10',
                'Thiếu bút toán',
                'Tháng ' +
                  mlab(m) +
                  ': ' +
                  l.dg.replace(/^Ghi nhận /, 'cần ghi nhận ').replace(/ \(TK/, ' (TK') +
                  '. Phải ghi Nợ ' +
                  l.no +
                  ' / Có ' +
                  l.co +
                  ' trước khi kết chuyển 911, nếu không chi phí không vào kết quả kinh doanh.',
                'Vào Bút toán tự động, mục Ghi nhận chi phí còn thiếu, bấm Xem trước rồi Ghi sổ (làm sau Lương, trước Kết chuyển 911).',
                null,
                'tudong',
              );
          if (l._u) Object.assign(out[out.length - 1], { ym: m, pt: l.dt || '', lno: l.no, lco: l.co });
        });
      } catch (e) {}
      const ky = A.kyKC(m);
      if (!nhacKC.has(ky.key) && A.hetKyKC(ky, last)) {
        const kc = J.some(l => ym(l) >= ky.dau && ym(l) <= ky.cuoi && (has(l.no, '911') || has(l.co, '911')));
        const act = J.some(l => ym(l) === m && has(l.co, '511') && !l.tag);
        if (act && !kc && nhacKC.add(ky.key))
          add(
            'info',
            'T06',
            'Thiếu bút toán',
            'Tháng ' +
              mlab(m) +
              ' có doanh thu nhưng chưa kết chuyển xác định kết quả (911)' +
              (ky.dau === ky.cuoi ? '' : ' của ' + ky.ten) +
              '.',
            'Cuối kỳ vào Bút toán tự động, mục Kết chuyển xác định kết quả (911). Làm sau khi đã ghi lương, khấu hao, phân bổ.',
            null,
            'tudong',
          );
      }
    });

    /* ---------- 3. XUNG ĐỘT VỚI BÚT TOÁN TỰ ĐỘNG ---------- */
    const manual = lines.filter(man);
    mons.forEach(m => {
      const mm = manual.filter(l => ym(l) === m);
      const dup = (code, kind, test, what, fix) => {
        const hit = mm.filter(test);
        if (hit.length && A.exists(A.tagOf(kind, m)))
          hit.forEach(l =>
            add(
              'warn',
              code,
              'Xung đột',
              'Tháng ' +
                mlab(m) +
                ': dòng nhập tay ' +
                what +
                ' (' +
                l.no +
                '/' +
                l.co +
                ', ' +
                mo(l) +
                ') trùng với bút toán tự động đã sinh, chi phí bị ghi hai lần.',
              fix,
              l,
            ),
          );
      };
      dup(
        'X01',
        'bl',
        l =>
          (has(l.no, '622', '627', '641', '642', '334') && has(l.co, '334', '3383', '3384', '3386', '3382', '3335') && !has(l.no, '334')) ||
          (has(l.no, '334') && has(l.co, '3383', '3384', '3386')),
        'về lương, bảo hiểm, thuế TNCN',
        'Xóa dòng nhập tay (hoặc xóa bút toán tự động của tháng này rồi sinh lại). Mỗi tháng chỉ để một nguồn. Số liệu lương sửa ở bảng lương, không sửa ở sổ.',
      );
      dup(
        'X03',
        'kh',
        l => has(l.co, '214') && has(l.no, '627', '641', '642', '622'),
        'khấu hao TSCĐ',
        'Xóa dòng nhập tay. Khấu hao khai ở Danh mục TSCĐ và để phần mềm tự sinh.',
      );
      dup(
        'X04',
        'pb',
        l => has(l.co, '242') && has(l.no, '627', '641', '642'),
        'phân bổ chi phí trả trước',
        'Xóa dòng nhập tay. Khai chi phí trả trước ở danh mục và để phần mềm tự phân bổ.',
      );
      const kcT = [...new Set(J.filter(l => l.tag && l.tag.startsWith('auto-kc:') && l.ng && ym(l) === m).map(l => l.tag))];
      if (kcT.length)
        mm.filter(l => has(l.no, '911') || has(l.co, '911')).forEach(l =>
          add(
            'warn',
            'X05',
            'Xung đột',
            'Tháng ' +
              mlab(m) +
              ': có kết chuyển nhập tay (' +
              l.no +
              '/' +
              l.co +
              ', ' +
              mo(l) +
              ') bên cạnh bút toán kết chuyển tự động.',
            'Xóa dòng nhập tay để doanh thu, chi phí không bị kết chuyển hai lần.',
            l,
          ),
        );
      const gt = J.some(l => l.tag && l.tag.startsWith('auto-gtgt:') && ym(l) === m);
      if (gt)
        mm.filter(l => has(l.no, '3331') && has(l.co, '133')).forEach(l =>
          add(
            'warn',
            'X07',
            'Xung đột',
            'Tháng ' + mlab(m) + ': có dòng khấu trừ thuế GTGT nhập tay (Nợ 3331 / Có 133) bên cạnh bút toán khấu trừ tự động.',
            'Xóa dòng nhập tay, dùng mục Khấu trừ thuế GTGT ở Bút toán tự động.',
            l,
          ),
        );
    });
    // 3k. soát bút toán kết chuyển (nhập tay hoặc tự động): ngược chiều, bỏ qua 911, ghi trước nghiệp vụ, lệch số dư
    {
      const st = x => String(x || ''),
        isRev = a => /^(5|7)/.test(a) && !/^521/.test(a),
        isExp = a => /^(6|8)/.test(a) && !/^8212/.test(a) && !/^(621|622|623|627)/.test(a);
      J.forEach(l => {
        const no = st(l.no),
          co = st(l.co);
        if (!no || !co) return;
        /* dòng phần mềm tự tính (thuế trực tiếp cuối quý trừ vào 5111 của tháng không bán hàng) và thuế TNDN ghi giảm nhiều hơn ghi tăng thì chiều ngược là đúng */
        if (
          !/^auto-kc/.test(l.tag || '') &&
          ((no.startsWith('911') && isRev(co)) || (co.startsWith('911') && isExp(no) && !/^821/.test(no)))
        ) {
          add(
            'err',
            'K01',
            'Kết chuyển',
            'Kết chuyển ngược chiều: Nợ ' +
              no +
              ' / Có ' +
              co +
              ' – ' +
              (isRev(co) ? 'doanh thu kết chuyển phải là Nợ ' + co + ' / Có 911' : 'chi phí kết chuyển phải là Nợ 911 / Có ' + no) +
              '.',
            'Đảo Nợ/Có của dòng này (trừ khi cố ý ghi điều chỉnh giảm).',
            l,
            'ps',
          );
        } else if ((no.startsWith('421') && (isExp(co) || isRev(co))) || (co.startsWith('421') && (isExp(no) || isRev(no))))
          add(
            'err',
            'K02',
            'Kết chuyển',
            'Kết chuyển thẳng ' + (no.startsWith('421') ? co : no) + ' sang 421, bỏ qua TK 911 xác định kết quả.',
            'Đổi TK 421 thành 911; lãi/lỗ sẽ kết chuyển từ 911 sang 421.',
            l,
            'ps',
          );
      });
      const L = KT.compute(),
        ymOf = l => String(D.parse(l.ng) || '').slice(0, 7);
      const nhacDu = new Set(),
        mons = [...new Set(J.filter(l => st(l.no).startsWith('911') || st(l.co).startsWith('911')).map(ymOf))].filter(Boolean).sort();
      mons.forEach(m => {
        const to = D.eom(m),
          inM = J.filter(l => ymOf(l) === m);
        const kc = inM.filter(l => st(l.no).startsWith('911') || st(l.co).startsWith('911')),
          biz = inM.filter(
            l =>
              !(st(l.no).startsWith('911') || st(l.co).startsWith('911')) &&
              (/^[5-8]/.test(st(l.no)) || /^[5-8]/.test(st(l.co))) &&
              !st(l.no).startsWith('421') &&
              !st(l.co).startsWith('421'),
          );
        const lastBiz =
            biz
              .map(l => D.parse(l.ng))
              .sort()
              .pop() || '',
          firstKc =
            kc
              .filter(l => !l.tag)
              .map(l => D.parse(l.ng))
              .sort()[0] || '';
        if (firstKc && lastBiz && firstKc < lastBiz) {
          add(
            'warn',
            'K05',
            'Kết chuyển',
            'Tháng ' +
              mlab(m) +
              ': kết chuyển nhập tay ghi ngày ' +
              D.fmt(firstKc) +
              ' nhưng sau đó còn nghiệp vụ doanh thu/chi phí đến ngày ' +
              D.fmt(lastBiz) +
              ', các nghiệp vụ sau ngày kết chuyển chưa được tính.',
            'Đổi ngày các dòng kết chuyển về cuối tháng rồi kết chuyển bổ sung phần còn thiếu.',
            null,
            'ps',
          );
          Object.assign(out[out.length - 1], { date: to, kcm: m });
        }
        const ky = A.kyKC(m);
        if (nhacDu.has(ky.key) || (ky.dau !== ky.cuoi && !A.hetKyKC(ky, String(L.last).slice(0, 7)) && ky.cuoi !== m)) return;
        nhacDu.add(ky.key);
        const sx = A.kySX(ky.cuoi),
          left = ['511', '515', '711', '632', '635', '641', '642', '811', '821']
            .concat(sx.cuoi === ky.cuoi ? ['621', '622', '623', '627'] : [], '911')
            .map(a => {
              if (/^62/.test(a)) return [a, A.du62(a, sx.from < ky.from ? sx.from : ky.from, ky.to)];
              const x = L.mov(a, ky.from, ky.to);
              return [a, x.n - x.c];
            })
            .filter(x => Math.abs(x[1]) > 1);
        if (left.length) {
          const txt = left
            .map(([a, v]) => {
              const rev = /^[57]/.test(a),
                over = a === '911' ? null : rev ? v > 0 : v < 0;
              return (
                a +
                (a === '911' ? ' còn dư ' + (v > 0 ? 'Nợ ' : 'Có ') : over ? ' kết chuyển thừa ' : ' còn chưa kết chuyển ') +
                KT.f(Math.abs(v))
              );
            })
            .join('; ');
          const over = left.some(([a, v]) => a !== '911' && (/^[57]/.test(a) ? v > 0 : v < 0));
          add(
            'warn',
            'K03',
            'Kết chuyển',
            ky.ten[0].toUpperCase() +
              ky.ten.slice(1) +
              ': kết chuyển chưa khớp số dư – ' +
              txt +
              (over ? ' (thường do kết chuyển hai lần hoặc sai số tiền).' : '.'),
            'Điều chỉnh bằng bút toán tự động phần chênh lệch, hoặc thay toàn bộ kết chuyển tay bằng bút toán tự động.',
            null,
            'tudong',
          );
          Object.assign(out[out.length - 1], { date: ky.to, kcm: ky.cuoi, over });
        }
      });
    }
    // 3v. mua/bán chưa tách thuế GTGT (không có dòng thuế, chưa khai thuế suất)
    if (KT.vatCand) {
      const daTach = new Set(J.map(x => x.vatOf).filter(Boolean)),
        dongThue = new Map();
      J.forEach(x => {
        if (x.vatOf || !(/^133/.test(x.no) || /^(3331|333$)/.test(x.co))) return;
        const d = D.parse(x.ng) || '';
        if (!dongThue.has(d)) dongThue.set(d, []);
        dongThue.get(d).push(x);
      });
      const hasV = j =>
        daTach.has(j.id) ||
        (dongThue.get(D.parse(j.ng) || '') || []).some(
          x =>
            x !== j &&
            ((j.ct && x.ct === j.ct) ||
              (j.hd && x.hd === j.hd) ||
              [0.1, 0.08, 0.05].some(r => Math.abs(KT.num(x.st) - KT.rnd(KT.num(j.st) * r)) <= 1)),
        );
      J.forEach(j => {
        if (!KT.vatCand(j) || (j.thue != null && j.thue !== '' && KT.vatRate(j.thue) === 0) || hasV(j)) return;
        const out1 = KT.vatKind(j) === 'out';
        add(
          out1 ? 'warn' : 'info',
          'T07',
          'Thiếu bút toán',
          (out1 ? 'Bán ra' : 'Mua vào') +
            ' “' +
            String(j.dg || '').slice(0, 60) +
            '” ' +
            f(j.st) +
            ' chưa tách thuế GTGT' +
            (out1 ? ' (doanh thu chịu thuế phải có thuế đầu ra 3331)' : ' (nếu có hóa đơn GTGT thì được khấu trừ thuế đầu vào 133)') +
            '.',
          'Chọn thuế suất và số tiền đã gồm thuế hay chưa; phần mềm tự thêm dòng thuế. Không có hóa đơn GTGT thì chọn “Không có hóa đơn”.',
          j,
        );
      });
    }
    // 3h. hóa đơn: trùng số bán ra, đầu vào rủi ro chưa xử lý thuế, đang chờ xử lý sai sót
    if (KT.invList) {
      const iv = KT.invList();
      const dup = new Map();
      iv.filter(x => x.dir === 'out').forEach(x => {
        const k = x.kh + '|' + x.hd;
        dup.set(k, (dup.get(k) || 0) + 1);
      });
      iv.forEach(x => {
        const l0 = x.lines[0] || null,
          t = (x.dir === 'out' ? 'HĐ bán ra ' : 'HĐ mua vào ') + (x.kh ? x.kh + ' ' : '') + 'số ' + x.hd;
        if (x.dir === 'out' && dup.get(x.kh + '|' + x.hd) > 1)
          add(
            'warn',
            'H01',
            'Hóa đơn',
            t + ' xuất hiện cho nhiều người mua / chứng từ khác nhau.',
            'Mỗi số hóa đơn bán ra chỉ dùng một lần: kiểm tra nhập sai số hoặc hóa đơn thay thế chưa đổi số.',
            l0,
            'hoadon',
          );
        if (x.st === 'rui_ro' && x.vat > 0.5)
          add(
            'warn',
            'H02',
            'Hóa đơn',
            t + ' đánh dấu rủi ro nhưng thuế đầu vào ' + KT.f(x.vat) + ' vẫn đang được khấu trừ.',
            'Nếu không được khấu trừ, mở Quản lý hóa đơn → Xử lý → Không đủ điều kiện khấu trừ.',
            l0,
            'hoadon',
          );
        if (x.st === 'cho_xl' || (x.st === 'tralai' && x.dir === 'out' && !(x.rec && x.rec.ref)))
          add(
            'warn',
            'H03',
            'Hóa đơn',
            t + ' đang chờ xử lý sai sót / trả lại, chưa có hóa đơn điều chỉnh.',
            'Lập hóa đơn điều chỉnh hoặc thay thế trong Quản lý hóa đơn.',
            l0,
            'hoadon',
          );
        if (
          x.dir === 'in' &&
          x.vat > 0.5 &&
          KT.tax.khauTru(D.parse(l0 && l0.ng) || D.today()) &&
          x.lines.some(l => /^133/.test(l.no)) &&
          !x.lines.some(l => l.dt || l.dc || l.dn)
        )
          add(
            'info',
            'H04',
            'Hóa đơn',
            t + ' có thuế đầu vào ' + KT.f(x.vat) + ' nhưng chưa gắn người bán (MST) nên khó đối chiếu, khấu trừ.',
            'Gắn đối tượng người bán có MST cho các dòng của hóa đơn.',
            l0,
            'hoadon',
          );
      });
    }
    // 3c. kỳ đã chốt số dư mà số liệu bị thay đổi
    if (KT.closeDiff)
      Object.keys(S.closes || {})
        .sort()
        .forEach(key => {
          const d = KT.closeDiff(key);
          if (!d.length) return;
          const pp = KT.perOf(key);
          add(
            'err',
            'C01',
            'Kết chuyển',
            pp.label +
              ' đã chốt số dư nhưng số liệu đã thay đổi: ' +
              d
                .slice(0, 4)
                .map(x => 'TK ' + x[0] + ' chốt ' + KT.f(x[1]) + ', nay ' + KT.f(x[2]))
                .join('; ') +
              (d.length > 4 ? '…' : '') +
              '. Số dư đầu kỳ của kỳ sau không còn khớp.',
            'Chốt lại theo số hiện tại nếu thay đổi là đúng, hoặc hoàn tác thay đổi.',
            null,
            'khoaso',
          );
          Object.assign(out[out.length - 1], { date: pp.to, ckey: key });
        });
    // 3a0. nhân viên do phần mềm tự tạo khi gán đối tượng (không lương, không CCCD/BHXH) nhưng vẫn được tính lương, bảo hiểm tự động
    (S.employees || []).forEach(e => {
      if (e.tapThe || KT.num(e.luongCB) || KT.num(e.luongDongBH) || e.cccd || e.soBHXH || e.mst || e.chucDanh) return;
      const tg = [...new Set(J.filter(l => l.tag && /^auto-bl:/.test(l.tag)).map(l => l.tag))];
      add(
        'warn',
        'X10',
        'Xung đột',
        'Nhân viên ' +
          e.code +
          ' ' +
          (e.name || '') +
          ' chưa có lương, CCCD, sổ BHXH (thường do gán đối tượng TK 334/141 tự tạo) nhưng vẫn được tính bảo hiểm, lương tự động theo mức sàn' +
          (tg.length ? ' (' + tg.length + ' tháng đã sinh bút toán)' : '') +
          '.',
        'Chuyển thành “tập thể” (không tính lương) và sinh lại bút toán lương, kết chuyển; hoặc khai đủ lương, CCCD nếu là nhân viên thật.',
        null,
        'nv',
      );
      Object.assign(out[out.length - 1], { emp: e.code });
    });
    // 3a. bút toán tự động trùng với dòng nhập tay (cùng tháng, cùng cặp TK) hoặc nằm ở tháng không có nghiệp vụ nhập tay nào
    const tags = [...new Set(J.filter(l => l.tag).map(l => l.tag))],
      dupT = new Set(),
      tre = A.ketTre();
    const KIND = {
      bl: 'lương, bảo hiểm, thuế TNCN',
      kh: 'khấu hao',
      pb: 'phân bổ chi phí trả trước',
      sx: 'kết chuyển chi phí sản xuất',
      gtgt: 'khấu trừ thuế GTGT',
      kc: 'kết chuyển 911',
    }; // thuế TNDN chỉ ghi phần chênh với số nhập tay nên không trùng
    const pair = l => String(l.no).slice(0, 3) + '/' + String(l.co).slice(0, 3);
    tags.forEach(tg => {
      const mt = /^auto-([a-z]+):/.exec(tg);
      if (!mt || !KIND[mt[1]]) return;
      const al = J.filter(l => l.tag === tg);
      if (!al.length) return;
      const ms = new Set(al.map(ym)),
        mon = [...ms].filter(Boolean).map(mlab).join(', '),
        manIn = J.filter(l => !l.tag && ms.has(ym(l))),
        ps = new Set(al.map(pair)),
        aS = {},
        mS = {};
      al.forEach(l => {
        aS[pair(l)] = (aS[pair(l)] || 0) + Math.abs(KT.num(l.st));
      });
      manIn.forEach(l => {
        mS[pair(l)] = (mS[pair(l)] || 0) + Math.abs(KT.num(l.st));
      });
      /* chỉ coi là trùng khi số tiền hai bên tương đương; bút toán tự động chỉ bù phần chênh lệch nhỏ so với số nhập tay thì không phải trùng */
      const hit = manIn.filter(l => ps.has(pair(l)) && !(mt[1] === 'sx' && tre.has(l.id)) && aS[pair(l)] >= 0.5 * (mS[pair(l)] || 0));
      if (hit.length) {
        dupT.add(tg);
        add(
          'warn',
          'X08',
          'Xung đột',
          'Bút toán tự động ' +
            KIND[mt[1]] +
            ' tháng ' +
            mon +
            ' (' +
            (al[0].ct || '') +
            ', ' +
            al.length +
            ' dòng, ' +
            f(al.reduce((x, l) => x + KT.num(l.st), 0)) +
            ') trùng với ' +
            hit.length +
            ' dòng nhập tay cùng cặp tài khoản: số liệu đang bị ghi hai lần.',
          'Giữ dòng nhập tay và bỏ bút toán tự động, hoặc thay các dòng nhập tay bằng bút toán tự động.',
          al[0],
          'tudong',
        );
        Object.assign(out[out.length - 1], { tag: tg, hits: hit.map(l => l.id), kind: mt[1] });
      } else if (!manIn.length) {
        dupT.add(tg);
        add(
          'warn',
          'X09',
          'Xung đột',
          'Bút toán tự động ' +
            KIND[mt[1]] +
            ' tháng ' +
            mon +
            ' (' +
            (al[0].ct || '') +
            ', ' +
            al.length +
            ' dòng) nằm ở tháng không có nghiệp vụ nhập tay nào, có thể sinh nhầm kỳ.',
          'Bỏ bút toán tự động này nếu tháng đó doanh nghiệp chưa hoạt động.',
          al[0],
          'tudong',
        );
        Object.assign(out[out.length - 1], { tag: tg, kind: mt[1] });
      }
    });
    // 3b. bút toán tự động đã lệch so với dữ liệu gốc (sửa bảng lương, TSCĐ sau khi ghi sổ)
    tags.forEach(tg => {
      const mt = /^auto-(bl|kh|pb):(\d{4}-\d{2})$/.exec(tg);
      if (!mt || dupT.has(tg)) return;
      let now;
      try {
        now = mt[1] === 'bl' ? A.payroll(mt[2]) : mt[1] === 'kh' ? A.depreciation(mt[2]) : A.prepaid(mt[2]);
      } catch (e) {
        return;
      }
      const a = A.lines(tg).reduce((s, l) => s + KT.num(l.st), 0),
        b = now.lines.reduce((s, l) => s + KT.num(l.st), 0);
      if (Math.abs(a - b) > 1)
        add(
          'warn',
          'X06',
          'Xung đột',
          'Bút toán tự động ' +
            { bl: 'lương', kh: 'khấu hao', pb: 'phân bổ' }[mt[1]] +
            ' tháng ' +
            mlab(mt[2]) +
            ' đã ghi ' +
            f(a) +
            ' nhưng dữ liệu gốc hiện cho ' +
            f(b) +
            ' (lệch ' +
            f(b - a) +
            ').',
          'Dữ liệu gốc (bảng lương, TSCĐ, chi phí trả trước) đã thay đổi sau khi ghi sổ. Vào Bút toán tự động, bấm Xem trước rồi Ghi sổ lại để cập nhật. Phần mềm sẽ thay toàn bộ dòng cũ.',
          null,
          'tudong',
        );
    });
    {
      const dm = new Set(J.filter(l => dupT.has(l.tag)).map(ym));
      for (let k = out.length - 1; k >= 0; k--)
        if (
          (/^X0[123457]$/.test(out[k].code) && dm.has(String(out[k].date || '').slice(0, 7))) ||
          (out[k].code === 'K03' && dm.has(out[k].kcm))
        )
          out.splice(k, 1);
    } // xử lý trùng trước, kiểm tra lệch kết chuyển sau   // đã gom vào X08
    const rank = { err: 0, warn: 1, info: 2 };
    return out.sort((x, y) => rank[x.sev] - rank[y.sev] || (x.date < y.date ? -1 : 1));
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
