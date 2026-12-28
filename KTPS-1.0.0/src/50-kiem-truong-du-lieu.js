// © 2026 ciro4c · KTPS · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* ===== KIỂM TRA ĐỒNG BỘ TRƯỜNG DỮ LIỆU (có đề xuất sửa) =====
   W32 dòng chưa có số chứng từ → đề xuất số theo loại (PT/PC/BC/BN/PKT), dòng thuế đi theo chứng từ gốc
   W33 dòng chưa có ngày hạch toán → lấy ngày dòng liền trước
   H10 khoản phụ cấp đã thêm cho nhân viên nhưng chưa có số tiền
   H11 “Lương đóng BH” ghi cố định nhưng nhỏ hơn lương + phụ cấp + khoản tính BH → khoản đã tick không được tính vào BH
   H12 trùng CCCD / MST cá nhân / mã sổ BHXH giữa các nhân viên; H13 trùng MST giữa các đối tượng
   H14 TK chi phí của nhân viên không hợp lệ; H15 ngày nghỉ việc trước ngày vào làm; H16 khoản khác phân loại danh mục (đã ghi đè) */
(function (G) {
  'use strict';
  const KT = G.KT,
    D = KT.d,
    f = KT.f,
    S = () => KT.S,
    num = KT.num;
  const C = {};
  const kind = l => (/^111/.test(l.no) ? 'PT' : /^111/.test(l.co) ? 'PC' : /^112/.test(l.no) ? 'BC' : /^112/.test(l.co) ? 'BN' : 'PKT');
  /** gán số chứng từ cho các dòng nhập tay chưa có số; trả về số dòng đã gán */
  C.fixCt = () => {
    const J = S().journal;
    const byId = new Map(J.map(l => [l.id, l]));
    let n = 0;
    const used = new Map();
    const todo = J.filter(l => !l.ct && !l.tag && l.no && l.co);
    todo
      .filter(l => !l.vatOf)
      .concat(todo.filter(l => l.vatOf))
      .forEach(l => {
        const par = l.vatOf && byId.get(l.vatOf);
        if (par && par.ct) {
          l.ct = par.ct;
          n++;
          return;
        }
        const ng = D.parse(l.ng) || D.today(),
          y = +ng.slice(0, 4),
          k = kind(l),
          key = k + '|' + ng + '|' + (l.hd || '') + '|' + (l.dt || l.dn || l.dc || '');
        l.ct = used.get(key) || KT.auto.nextCt(k, y);
        used.set(key, l.ct);
        n++;
      });
    return n;
  };
  C.fixNg = () => {
    const J = S().journal;
    let prev = '',
      n = 0;
    J.forEach(l => {
      if (D.parse(l.ng)) {
        prev = l.ng;
        return;
      }
      if (l.no && l.co && prev) {
        l.ng = prev;
        n++;
      }
    });
    return n;
  };
  const lbl = e => (e.code || '') + ' ' + (e.name || '');
  KT.soat.push(out => {
    const add = (sev, code, group, msg, fix, go, x) =>
      out.push(Object.assign({ sev, code, group, msg, fix, id: '', ct: '', date: '', go: go || '' }, x || {}));
    try {
      const J = S().journal.filter(l => !l.tag && l.no && l.co && num(l.st));
      const nc = J.filter(l => !l.ct),
        nd = J.filter(l => !D.parse(l.ng));
      if (nc.length)
        add(
          'warn',
          'W32',
          'Chứng từ',
          nc.length +
            ' dòng chưa có số chứng từ (ví dụ: “' +
            String(nc[0].dg || '').slice(0, 40) +
            '”). Sổ sách, công nợ, biên bản đối chiếu sẽ thiếu số chứng từ.',
          'Đánh số tự động theo loại: PT phiếu thu, PC phiếu chi, BC giấy báo có, BN giấy báo nợ, PKT phiếu kế toán; dòng thuế lấy theo chứng từ gốc.',
          'ps',
          { id: nc[0].id, n: nc.length },
        );
      if (nd.length)
        add(
          'err',
          'W33',
          'Chứng từ',
          nd.length + ' dòng chưa có ngày hạch toán (ví dụ: “' + String(nd[0].dg || '').slice(0, 40) + '”).',
          'Điền ngày theo chứng từ gốc; đề xuất lấy ngày dòng liền trước.',
          'ps',
          { id: nd[0].id, n: nd.length },
        );
    } catch (e) {}
    try {
      const H = KT.hr,
        ym = (KT.compute().last || D.today()).slice(0, 7);
      const seen = { cccd: new Map(), mst: new Map(), so: new Map() };
      S().employees.forEach((e, i) => {
        if (e.tapThe) return;
        const ex = { pt: e.code, date: '' };
        (e.khoan || []).forEach(k => {
          if (!num(k.so) && (!k.den || k.den >= D.bom(ym)))
            add(
              'info',
              'H10',
              'Lao động',
              'Nhân viên ' + lbl(e) + ': khoản “' + (k.ten || k.loai) + '” đã thêm nhưng chưa có số tiền nên chưa được tính vào lương.',
              'Nhập số tiền ở Phụ cấp, hỗ trợ của nhân viên hoặc xóa khoản.',
              'luong',
              Object.assign({ k: k.ten }, ex),
            );
        });
        try {
          if (num(e.luongDongBH) && e.thamGiaBH !== false) {
            const c = H.calcEmp(e, ym, {}),
              want = num(e.luongCB) + num(e.phuCap) + H.khoanSum(e, ym).bh;
            if (want - num(e.luongDongBH) > 1 && want > c.san)
              add(
                'warn',
                'H11',
                'Lao động',
                'Nhân viên ' +
                  lbl(e) +
                  ': “Lương đóng BH” ghi cố định ' +
                  f(e.luongDongBH) +
                  ' nhưng lương cơ bản + phụ cấp + khoản tính BH là ' +
                  f(want) +
                  '. Các khoản đã tick tính BH không được đưa vào mức đóng.',
                'Xóa số cố định để phần mềm tự cộng lương + phụ cấp + khoản đã tick, hoặc đặt bằng ' + f(want) + '.',
                'bhxh',
                Object.assign({ want }, ex),
              );
          }
        } catch (er) {}
        [
          ['cccd', e.cccd],
          ['mst', e.mst],
          ['so', e.soBHXH],
        ].forEach(([k, v]) => {
          v = String(v || '').replace(/\s/g, '');
          if (!v) return;
          const o = seen[k].get(v);
          if (o)
            add(
              'warn',
              'H12',
              'Lao động',
              'Nhân viên ' +
                lbl(e) +
                ' trùng ' +
                { cccd: 'CCCD', mst: 'MST cá nhân', so: 'số sổ BHXH' }[k] +
                ' ' +
                v +
                ' với ' +
                lbl(o) +
                '.',
              'Kiểm tra lại số trên hồ sơ; một người chỉ có một số.',
              'dm',
              Object.assign({ fld: k, v }, ex),
            );
          else seen[k].set(v, e);
        });
        if (e.tkChiPhi && !KT.acc.has(e.tkChiPhi))
          add(
            'warn',
            'H14',
            'Lao động',
            'Nhân viên ' + lbl(e) + ': TK chi phí “' + e.tkChiPhi + '” chưa có trong hệ thống tài khoản.',
            'Chọn 622, 627, 641 hoặc 642 theo bộ phận.',
            'dm',
            ex,
          );
        if (e.vao && e.nghi && D.parse(e.vao) && D.parse(e.nghi) && e.nghi < e.vao && e.nghi > '1900-01-02')
          add(
            'warn',
            'H15',
            'Lao động',
            'Nhân viên ' + lbl(e) + ': ngày nghỉ việc ' + D.fmt(e.nghi) + ' trước ngày vào làm ' + D.fmt(e.vao) + '.',
            'Sửa lại ngày vào làm hoặc ngày nghỉ.',
            'dm',
            ex,
          );
      });
    } catch (e) {}
    try {
      const m = new Map();
      S().partners.forEach(p => {
        const v = String(p.mst || '').replace(/[\s.]/g, '');
        if (!v || /^00000000\d\d$/.test(v)) return;
        const o = m.get(v);
        if (o && o.type === p.type)
          add(
            'warn',
            'H13',
            'Đối tượng',
            'Đối tượng ' + lbl(p) + ' trùng MST ' + v + ' với ' + lbl(o) + '.',
            'Gộp hai đối tượng làm một (Danh mục đối tượng) hoặc sửa MST.',
            'dm',
            { pt: p.code, with: o.code },
          );
        else if (!o) m.set(v, p);
      });
    } catch (e) {}
    return out;
  });

  KT.fix.propose.boc((tiep, i) => {
    if (i.code === 'W32')
      return {
        key: 'W32',
        desc: 'Đánh số chứng từ tự động cho ' + (i.n || 'các') + ' dòng chưa có số (PT, PC, BC, BN, PKT).',
        fields: [],
        apply: () => {
          const n = C.fixCt();
          return n ? '' : 'Không có dòng nào cần đánh số';
        },
      };
    if (i.code === 'W33')
      return {
        key: 'W33',
        desc: 'Lấy ngày của dòng liền trước cho ' + (i.n || 'các') + ' dòng chưa có ngày.',
        fields: [],
        apply: () => {
          const n = C.fixNg();
          return n ? '' : 'Không có dòng nào để gán ngày';
        },
      };
    if (i.code === 'H11' && i.pt) {
      const e = S().employees.find(x => x.code === i.pt);
      if (e)
        return {
          key: 'H11|' + e.code,
          desc: 'Xóa mức “Lương đóng BH” cố định của ' + e.code + ' để tự tính theo lương + phụ cấp + khoản tính BH (' + f(i.want) + ').',
          fields: [],
          apply: () => {
            e.luongDongBH = 0;
            return '';
          },
        };
    }
    if (i.code === 'H10' && i.pt) {
      const e = S().employees.find(x => x.code === i.pt);
      if (e)
        return {
          key: 'H10|' + e.code + '|' + i.k,
          desc: 'Nhập số tiền cho khoản “' + i.k + '” của ' + e.code + ' (để 0 sẽ xóa khoản).',
          fields: [{ k: 'so', label: 'Số tiền/tháng', value: '', w: 120, ph: 'số tiền' }],
          apply: v => {
            const k = (e.khoan || []).find(x => x.ten === i.k);
            if (!k) return '';
            const a = num(v.so);
            if (a > 0) k.so = a;
            else e.khoan.splice(e.khoan.indexOf(k), 1);
            return '';
          },
        };
    }
    if (i.code === 'H14' && i.pt) {
      const e = S().employees.find(x => x.code === i.pt);
      if (e)
        return {
          key: 'H14|' + e.code,
          desc: 'Đặt TK chi phí của ' + e.code + ' thành 642.',
          fields: [{ k: 'tk', label: 'TK chi phí', value: '642', list: 'fx-acc', w: 80 }],
          apply: v => {
            if (!KT.acc.has((v.tk || '').trim())) return 'TK chưa có trong hệ thống';
            e.tkChiPhi = v.tk.trim();
            return '';
          },
        };
    }
    return tiep(i);
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
